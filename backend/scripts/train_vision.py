"""Train the fire and smoke detector on D-Fire and export it to ONNX.

D-Fire (Pedro Vinicius A. B. de Venancio et al., "An automatic fire detection system
based on deep convolutional neural networks for low-power, resource-constrained
devices", Neural Computing and Applications, 2022) holds 21,527 images with YOLO labels,
class 0 smoke and class 1 fire. This script reads the Hugging Face parquet mirror
(badsaarow/d-fire), writes a YOLO folder layout, trains with Ultralytics on the first
CUDA device, validates on the D-Fire test split, exports ONNX and writes a model card
with the measured numbers.

Run it in an environment with CUDA PyTorch, Ultralytics and pyarrow:

    python scripts/train_vision.py --parquet D:/datasets/dfire_dl/data \
        --work D:/datasets/dfire_yolo --epochs 40

The model and card land in data/models/dfire.onnx and data/models/dfire.json.
"""

from __future__ import annotations

import argparse
import json
import shutil
from datetime import UTC, datetime
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "data" / "models"
NAMES = {0: "smoke", 1: "fire"}


def convert(parquet_dir: Path, work: Path) -> Path:
    import pyarrow.parquet as pq

    for split, prefix in (("train", "train-"), ("val", "test-")):
        images = work / "images" / split
        labels = work / "labels" / split
        if images.is_dir() and any(images.iterdir()):
            continue
        images.mkdir(parents=True, exist_ok=True)
        labels.mkdir(parents=True, exist_ok=True)
        for shard in sorted(parquet_dir.glob(f"{prefix}*.parquet")):
            table = pq.read_table(shard)
            for row in table.to_pylist():
                stem = Path(row["filename"]).stem
                image = row["image"]
                data = image["bytes"] if isinstance(image, dict) else image
                suffix = ".png" if data[:4] == b"\x89PNG" else ".jpg"
                (images / f"{stem}{suffix}").write_bytes(data)
                (labels / f"{stem}.txt").write_text(row["label"] or "", encoding="utf-8")
    yaml = work / "dfire.yaml"
    yaml.write_text(
        f"path: {work.as_posix()}\ntrain: images/train\nval: images/val\n"
        f"names:\n  0: smoke\n  1: fire\n",
        encoding="utf-8",
    )
    return yaml


def count(work: Path) -> dict[str, int]:
    return {s: sum(1 for _ in (work / "images" / s).iterdir()) for s in ("train", "val")}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--parquet", type=Path, required=True)
    parser.add_argument("--work", type=Path, required=True)
    parser.add_argument("--model", default="yolo11n.pt")
    parser.add_argument("--epochs", type=int, default=40)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=16)
    # Each Windows DataLoader worker loads its own copy of torch, and Ultralytics gives the
    # validation loader twice the training count. On a 16 GB machine 2 (+4 for validation)
    # exhausted the commit limit at the first validation pass, so one is the default.
    parser.add_argument("--workers", type=int, default=1)
    args = parser.parse_args()

    from ultralytics import YOLO

    yaml = convert(args.parquet, args.work)
    model = YOLO(args.model)
    model.train(
        data=str(yaml),
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        device=0,
        workers=args.workers,
        project=str(args.work / "runs"),
        name="dfire",
        exist_ok=True,
        seed=0,
        deterministic=True,
    )
    best = YOLO(str(args.work / "runs" / "dfire" / "weights" / "best.pt"))
    metrics = best.val(data=str(yaml), imgsz=args.imgsz, device=0, split="val")
    per_class = {
        NAMES[int(c)]: {
            "precision": round(float(metrics.box.p[i]), 4),
            "recall": round(float(metrics.box.r[i]), 4),
            "map50": round(float(metrics.box.ap50[i]), 4),
            "map50_95": round(float(metrics.box.ap[i]), 4),
        }
        for i, c in enumerate(metrics.box.ap_class_index)
    }
    onnx = Path(best.export(format="onnx", imgsz=args.imgsz, simplify=True, opset=17))

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(onnx, OUT_DIR / "dfire.onnx")
    card = {
        "model": "dfire",
        "architecture": Path(args.model).stem,
        "dataset": "D-Fire (de Venancio et al., 2022), Hugging Face mirror badsaarow/d-fire",
        "images": count(args.work),
        "classes": list(NAMES.values()),
        "epochs": args.epochs,
        "imgsz": args.imgsz,
        "validated_on": "D-Fire test split",
        "precision": round(float(metrics.box.mp), 4),
        "recall": round(float(metrics.box.mr), 4),
        "map50": round(float(metrics.box.map50), 4),
        "map50_95": round(float(metrics.box.map), 4),
        "per_class": per_class,
        "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
    }
    (OUT_DIR / "dfire.json").write_text(json.dumps(card, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(card, indent=2))


if __name__ == "__main__":
    main()
