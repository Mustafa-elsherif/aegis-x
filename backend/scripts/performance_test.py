#!/usr/bin/env python3
"""
Performance testing for AEGIS X - measures cold start and latency.
"""

import json
import subprocess
import time
from dataclasses import asdict, dataclass
from datetime import UTC, datetime
from pathlib import Path

import requests


@dataclass
class PerfResult:
    test_name: str
    cold_start_ms: float | None
    warm_latency_ms: float
    success: bool
    error: str | None = None


def test_cold_start() -> PerfResult:
    """Test cold start by starting fresh backend process."""
    print("Testing cold start...")
    start = time.time()

    # Start backend
    proc = subprocess.Popen(
        ["python", "-m", "aegis.api.app"],
        cwd=Path(__file__).resolve().parent.parent,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    # Wait for health endpoint
    for _ in range(60):
        try:
            resp = requests.get("http://localhost:8000/health", timeout=2)
            if resp.status_code == 200:
                cold_start_ms = (time.time() - start) * 1000
                proc.terminate()
                return PerfResult(
                    test_name="cold_start",
                    cold_start_ms=cold_start_ms,
                    warm_latency_ms=0,
                    success=True,
                )
        except Exception:
            pass
        time.sleep(1)

    proc.terminate()
    return PerfResult(
        test_name="cold_start",
        cold_start_ms=None,
        warm_latency_ms=0,
        success=False,
        error="Timeout waiting for health endpoint",
    )


def test_warm_latency() -> PerfResult:
    """Test warm latency with repeated requests."""
    print("Testing warm latency...")

    latencies = []
    for _ in range(10):
        start = time.time()
        try:
            resp = requests.get("http://localhost:8000/health", timeout=5)
            if resp.status_code == 200:
                latencies.append((time.time() - start) * 1000)
        except Exception as e:
            return PerfResult(
                test_name="warm_latency",
                cold_start_ms=None,
                warm_latency_ms=0,
                success=False,
                error=str(e),
            )

    avg_latency = sum(latencies) / len(latencies) if latencies else 0
    return PerfResult(
        test_name="warm_latency",
        cold_start_ms=None,
        warm_latency_ms=avg_latency,
        success=True,
    )


def test_pipeline_latency() -> PerfResult:
    """Test full pipeline latency."""
    print("Testing pipeline latency...")

    # Submit a test report
    report = {
        "text": "حريق صهريج بنزين في الوراق، 5 مصابين",
        "lang": "ar",
        "channel": "call",
        "lat": 30.0444,
        "lon": 31.2357,
        "received_at": datetime.now(UTC).isoformat(),
    }

    try:
        start = time.time()
        resp = requests.post(
            "http://localhost:8000/api/v1/incidents",
            json={"reports": [report], "mode": "live"},
            timeout=120,
        )

        if resp.status_code == 202:
            data = resp.json()
            run_id = data.get("id")

            # Poll for completion
            for _ in range(120):
                run_resp = requests.get(f"http://localhost:8000/api/v1/incidents/{run_id}")
                if run_resp.status_code == 200:
                    run_data = run_resp.json()
                    if run_data.get("status") in ("done", "blocked", "failed"):
                        total_ms = (time.time() - start) * 1000
                        return PerfResult(
                            test_name="pipeline_latency",
                            cold_start_ms=None,
                            warm_latency_ms=total_ms,
                            success=True,
                        )
                time.sleep(1)

            return PerfResult(
                test_name="pipeline_latency",
                cold_start_ms=None,
                warm_latency_ms=0,
                success=False,
                error="Pipeline timeout",
            )
        else:
            return PerfResult(
                test_name="pipeline_latency",
                cold_start_ms=None,
                warm_latency_ms=0,
                success=False,
                error=f"HTTP {resp.status_code}: {resp.text}",
            )
    except Exception as e:
        return PerfResult(
            test_name="pipeline_latency",
            cold_start_ms=None,
            warm_latency_ms=0,
            success=False,
            error=str(e),
        )


def main():
    print("=" * 60)
    print("AEGIS X Performance Testing")
    print("=" * 60)

    results = []

    # Test cold start
    results.append(test_cold_start())
    print(
        f"  Cold start: {results[-1].cold_start_ms:.0f}ms"
        if results[-1].success
        else f"  Cold start: FAILED - {results[-1].error}"
    )

    # Wait for backend to be ready
    time.sleep(2)

    # Test warm latency
    results.append(test_warm_latency())
    print(
        f"  Warm latency: {results[-1].warm_latency_ms:.1f}ms"
        if results[-1].success
        else f"  Warm latency: FAILED - {results[-1].error}"
    )

    # Test pipeline latency
    results.append(test_pipeline_latency())
    print(
        f"  Pipeline latency: {results[-1].warm_latency_ms:.0f}ms"
        if results[-1].success
        else f"  Pipeline latency: FAILED - {results[-1].error}"
    )

    # Summary
    print("\n" + "=" * 60)
    print("PERFORMANCE SUMMARY")
    print("=" * 60)

    for r in results:
        status = "✅" if r.success else "❌"
        if r.cold_start_ms:
            print(f"  {status} {r.test_name}: cold_start={r.cold_start_ms:.0f}ms")
        else:
            print(f"  {status} {r.test_name}: avg_latency={r.warm_latency_ms:.1f}ms")

    # Save results
    output = {
        "timestamp": datetime.now(UTC).isoformat(),
        "results": [asdict(r) for r in results],
    }

    out_path = Path("backend/performance_results.json")
    out_path.parent.mkdir(exist_ok=True)
    with open(out_path, "w") as f:
        json.dump(output, f, indent=2)

    print(f"\nResults saved to {out_path}")


if __name__ == "__main__":
    main()
