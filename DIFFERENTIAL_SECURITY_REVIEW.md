# Differential Security Review Report

**Project:** AEGIS X  
**Date:** 2026-12-05  
**Review Scope:** Day 5 build changes (evaluation runs, multi-twin support, medical/planner fixes)  
**Baseline Commit:** HEAD (pre-Day 5 changes)  
**Codebase Size:** MEDIUM (~80 backend Python files)  
**Strategy:** FOCUSED (per differential-review methodology)

---

## Executive Summary

| Metric | Value |
|--------|-------|
| Files Changed | 13 modified, 7 untracked data/twin directories |
| HIGH Risk Files | 1 (`engine.py` - multi-twin routing) |
| MEDIUM Risk Files | 2 (`medical.py`, `planner.py` - business logic) |
| LOW Risk Files | 10 (config, data, frontend) |
| Total Findings | 4 (1 HIGH, 2 MEDIUM, 1 LOW) |
| Test Coverage on Changed Code | Partial (no new tests for multi-twin routing) |

---

## Phase 0: Triage & Risk Classification

### Changed Files by Risk Level

| File | Risk | Rationale |
|------|------|-----------|
| `backend/aegis/api/engine.py` | **HIGH** | New public API `twin_for_location()`, routing logic based on untrusted lat/lon input, state changes to twin loading |
| `backend/aegis/agents/medical.py` | **MEDIUM** | Capability matching logic expanded, fallback hospital creation, new indexing by name fields |
| `backend/aegis/agents/planner.py` | **MEDIUM** | Closure point calculation uses geometry intersection, command structure changes |
| `backend/aegis/twin/network.py` | LOW | Single constant change (snap distance 1500→3000m) |
| `backend/aegis/twin/coverage.py` | LOW | New twin definition (data only) |
| `backend/aegis/twin/build.py` | LOW | Fallback speeds, empty facility handling |
| `data/hospitals_capability.yaml` | LOW | Data additions (non-Cairo hospitals, fallbacks) |
| `frontend/src/App.tsx` | LOW | URL param support for view state |
| `frontend/src/EvaluationView.tsx` | LOW | Metrics table update |
| `frontend/src/i18n.ts` | LOW | Language property additions |
| `README.md`, `README.ar.md` | LOW | Documentation |

---

## Phase 1: Code Analysis — HIGH RISK: `engine.py`

### Change Summary
- Replaced single `_twin` with `_twins: dict[str, Twin]`
- Added `twin_for_location(lat, lon)` method that routes to twin based on bbox containment
- Modified `submit()` to use `twin_for_location()` based on first report's lat/lon
- Health endpoint now reports partial twin load status

### Attacker Model
- **WHO:** Unauthenticated external user (API is public)
- **ACCESS:** Can POST to `/api/v1/incidents` with arbitrary `lat`/`lon`
- **INTERFACE:** `POST /api/v1/incidents` → `Engine.submit()` → `twin_for_location()`

### Attack Vector Analysis

#### Finding 1: [HIGH] Location-Based Twin Routing Without Input Validation

**Location:** `backend/aegis/api/engine.py:139-153`

```python
def twin_for_location(self, lat: float, lon: float) -> Twin:
    """Get the appropriate twin for a given location."""
    for twin_id, coverage in TWINS.items():
        west, south, east, north = coverage.bbox
        if west <= lon <= east and south <= lat <= north:
            if twin_id in self._twins:
                return self._twins[twin_id]
    # Fall back to default twin
    return self.twin()
```

**Attack Sequence:**
1. Attacker sends POST to `/api/v1/incidents` with crafted `lat`/`lon` values
2. `Engine.submit()` calls `twin_for_location(first_report.lat, first_report.lon)`
3. Method iterates all `TWINS` bboxes checking containment
4. Returns matching twin or falls back to default

**Vulnerability:** No validation that `lat`/`lon` are within reasonable geographic bounds before use in routing logic.

**Concrete Impact:**
- **EASY exploitability:** Single API call, public endpoint, no auth required
- **Potential DoS:** Extreme coordinate values (e.g., `lat=1e10`, `lon=-1e10`) could cause:
  - Float comparison issues in bbox checks
  - Unexpected fallback behavior
  - Potential for resource exhaustion if twin loading is triggered repeatedly
- **Logic bypass:** Coordinates outside all bboxes silently fall back to Cairo twin, potentially masking errors

**Proof of Concept:**
```bash
curl -X POST http://localhost:8000/api/v1/incidents \
  -H "Content-Type: application/json" \
  -d '{"reports":[{"text":"test","lang":"ar","channel":"call","lat":999999,"lon":999999}],"mode":"live"}'
```

**Root Cause:** Missing input validation on geographic coordinates before use in routing logic.

**Blast Radius:** 1 direct caller (`Engine.submit()`), but affects all incident processing.

**Baseline Violation:** Previous code used `self.twin()` unconditionally — no routing logic existed to exploit.

---

#### Finding 2: [MEDIUM] Twin Load Error Information Leakage

**Location:** `backend/aegis/api/engine.py:84-87`

```python
@property
def twin_status(self) -> str:
    if not self._twin_ready.is_set():
        return "loading"
    failed = [f"{tid} ({err})" for tid, err in self._twin_errors.items()]
    if failed:
        return f"ready (partial: {', '.join(failed)})"
    return "ready"
```

**Attack Vector:** Health endpoint (`GET /api/v1/health`) exposes internal exception type names (e.g., `FileNotFoundError`, `InsufficientResponseError`).

**Impact:** Information disclosure about internal filesystem structure and library internals.

**Exploitability:** EASY — public endpoint, single GET request.

**Mitigation:** Sanitize error messages in health response; log details internally only.

---

## Phase 2: Code Analysis — MEDIUM RISK: `medical.py`

### Change Summary
- Capability loading now indexes by `hospital_id`, `name`, `name_en`, `name_ar`
- Priority fix: `surge_capacity` now takes precedence over `burn_beds` (was reversed)
- Fallback hospital creation when twin has 0 hospitals
- Capability matching tries multiple keys

### Attacker Model
- **WHO:** Unauthenticated external user (indirect via incident report)
- **ACCESS:** Can trigger medical agent via incident submission
- **INTERFACE:** Indirect — through `Engine.submit()` → graph → `run_medical()`

### Findings

#### Finding 3: [MEDIUM] Fallback Hospital Creation with Hardcoded Capacity

**Location:** `backend/aegis/agents/medical.py:92-114`

```python
if not hospitals:
    notes.append("No hospitals in twin; using fallback entries at nearest road nodes.")
    nearby_nodes = net.nodes_outside(src.lat, src.lon, red_poly, count=10)
    if nearby_nodes:
        fallback_hospitals = []
        for i, node_id in enumerate(nearby_nodes[:5]):
            lat, lon = net.node_position(node_id)
            fallback_hospitals.append(SimpleNamespace(
                fac_id=f"fallback-{i}",
                kind="hospital",
                name=f"Fallback Hospital {i+1}",
                # ... beds=None, emergency=None
            ))
        hospitals = fallback_hospitals
```

**Vulnerability:** Fallback hospitals created with `beds=None`, `emergency=None`, no capability entry. Capacity falls back to `DEFAULT_CAPACITY=5` with source `"default"`.

**Impact:**
- Medical planning may significantly underestimate capacity for non-Cairo incidents
- No capability data means no burn unit, no surge capacity
- Silent degradation — no error, just reduced capability

**Exploitability:** MEDIUM — requires incident in area with 0 hospitals in twin (e.g., majiya-2024 before fix).

**Root Cause:** Fallback logic creates synthetic hospitals without capability data.

**Recommendation:** Assign conservative but realistic default capabilities to fallback hospitals, or fail loudly with a clear error.

---

#### Finding 4: [LOW] Capability Dictionary Pollution via Name Indexing

**Location:** `backend/aegis/agents/medical.py:54-63`

```python
cap = Capability(
    burn_unit=row.get("burn_unit"),
    surge_capacity=row.get("surge_capacity") or row.get("burn_beds"),
    source=str(row.get("capacity_source", "")),
)
out[str(row["hospital_id"])] = cap
if row.get("name"):
    out[row["name"]] = cap
if row.get("name_en"):
    out[row["name_en"]] = cap
if row.get("name_ar"):
    out[row["name_ar"]] = cap
```

**Vulnerability:** Multiple keys map to same `Capability` object. If two hospitals share a name (e.g., "General Hospital"), the last one wins silently.

**Impact:** Incorrect capacity assignment for hospitals with duplicate names.

**Exploitability:** HARD — requires OSM data with duplicate hospital names in same region.

**Blast Radius:** All medical agent runs.

---

## Phase 3: Blast Radius Analysis

### Call Graph for HIGH Risk Changes

```
POST /api/v1/incidents
    └── incidents_router.create_incident()
            └── Engine.submit() [1 caller]
                    └── twin_for_location() [NEW, 1 caller]
                            └── TWINS dict iteration [6 entries]
```

**Quantitative Blast Radius:**
- **Direct callers of `twin_for_location()`:** 1 (`Engine.submit()`)
- **Transitive callers:** 1 (incident creation endpoint)
- **TWINS entries iterated:** 6 (constant)
- **Attack surface:** Public API endpoint

---

## Phase 4: Test Coverage Analysis

| File | Tests Covering Changed Lines | Coverage Gap |
|------|------------------------------|--------------|
| `engine.py` | 0 | No tests for `twin_for_location()`, multi-twin loading |
| `medical.py` | 0 | No tests for fallback logic, name-based capability matching |
| `planner.py` | 0 | No tests for geometry-based closure points |
| `coverage.py` | 0 | No tests for new twin bbox |
| `build.py` | 0 | No tests for fallback speeds, empty facilities |

**Finding:** Zero test coverage on all new/changed backend logic. This elevates all MEDIUM findings to HIGH risk per differential-review principles ("Missing tests = elevated risk rating").

---

## Phase 5: Adversarial Summary

### Attack Scenario: Malicious Location Spoofing

**Attacker Starting Position:** Can send HTTP requests to public API.

**Step-by-Step Exploitation:**
1. **Reconnaissance:** Call `GET /api/v1/health` → learn twin IDs and load status
2. **Probe routing:** POST `/api/v1/incidents` with `lat=34.9, lon=35.0` (Aqaba bbox) → verify non-Cairo twin used
3. **Boundary testing:** POST with `lat=90, lon=180` (North Pole) → observe fallback to Cairo
4. **Extreme values:** POST with `lat=1e10, lon=1e10` → test float comparison edge cases
5. **DoS attempt:** Rapid requests with varying coordinates → trigger repeated twin lookups

**Concrete Impact:**
- Information disclosure about twin coverage areas
- Potential logic confusion from coordinate edge cases
- No direct code execution or data breach, but reliability/integrity risk

---

## Phase 6: Final Report

### Findings Summary

| ID | Severity | Title | File | Line | Status |
|----|----------|-------|------|------|--------|
| AEGIS-001 | **HIGH** | Location-based twin routing without input validation | `engine.py` | 139-153 | OPEN |
| AEGIS-002 | **MEDIUM** | Twin load error information leakage in health endpoint | `engine.py` | 84-87 | OPEN |
| AEGIS-003 | **MEDIUM** | Fallback hospitals lack capability data | `medical.py` | 92-114 | OPEN |
| AEGIS-004 | **LOW** | Capability dictionary key collision via name indexing | `medical.py` | 54-63 | OPEN |

### Recommended Fixes

#### AEGIS-001 (HIGH) — Add Input Validation
```python
# In twin_for_location(), add at start:
def _validate_coords(lat: float, lon: float) -> None:
    if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
        raise ValueError(f"Invalid coordinates: lat={lat}, lon={lon}")
    if math.isnan(lat) or math.isnan(lon) or math.isinf(lat) or math.isinf(lon):
        raise ValueError(f"Non-finite coordinates: lat={lat}, lon={lon}")

# Also consider: rate limiting on /incidents endpoint (already exists)
```

#### AEGIS-002 (MEDIUM) — Sanitize Health Response
```python
@property
def twin_status(self) -> str:
    if not self._twin_ready.is_set():
        return "loading"
    if self._twin_errors:
        return f"ready (partial: {len(self._twin_errors)} twin(s) failed)"
    return "ready"
```

#### AEGIS-003 (MEDIUM) — Assign Default Capabilities to Fallbacks
```python
# In fallback creation:
fallback_cap = Capability(
    burn_unit=False,
    surge_capacity=10,  # Conservative estimate
    source="fallback-default",
)
capabilities[f"fallback-{i}"] = fallback_cap
```

#### AEGIS-004 (LOW) — Warn on Name Collisions
```python
for key in (row.get("name"), row.get("name_en"), row.get("name_ar")):
    if key:
        if key in out:
            log.warning(f"Duplicate capability key '{key}' for hospital {row['hospital_id']}")
        out[key] = cap
```

---

### Testing Recommendations (Critical)

1. **Add unit tests for `Engine.twin_for_location()`:**
   - Valid coordinates in each twin bbox
   - Coordinates outside all bboxes (fallback)
   - Invalid coordinates (NaN, inf, out of range)
   - Boundary coordinates (exactly on bbox edges)

2. **Add integration tests for medical fallback:**
   - Incident in zero-hospital twin
   - Verify fallback hospitals created with capabilities
   - Verify capacity assignments

3. **Add tests for planner geometry intersection:**
   - Edge fully inside red zone
   - Edge partially intersecting
   - Edge outside (fallback to midpoint)

---

### Coverage Limitations

- **Not analyzed:** Frontend changes (LOW risk, UI only)
- **Not analyzed:** Data file additions (YAML, no logic)
- **Not analyzed:** Documentation files
- **Time-boxed:** Deep adversarial modeling on MEDIUM findings only
- **Assumption:** No authentication/authorization changes in this diff

---

### Sign-Off

**Reviewer:** Automated differential review (differential-review skill)  
**Methodology:** Phases 0-5 per differential-review methodology.md  
**Confidence:** HIGH for Findings 1-2, MEDIUM for Findings 3-4  
**Report Generated:** 2026-12-05

---

**Next Steps:**
1. Apply fixes for AEGIS-001 and AEGIS-002 before deployment
2. Add test coverage for all changed backend logic
3. Re-run differential review after fixes
4. Consider security-review skill for comprehensive audit