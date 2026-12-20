"""Fire and smoke detection on report photos.

A YOLO detector trained on the D-Fire dataset (de Venancio et al., 2022, 21,527 images,
classes smoke and fire), exported to ONNX and run on the CPU with onnxruntime. Training
is reproducible with backend/scripts/train_vision.py; the measured validation numbers
sit next to the model in data/models/dfire.json.
"""

from __future__ import annotations

import io
import json
from functools import lru_cache
from pathlib import Path
from typing import Literal

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps
from pydantic import BaseModel, ConfigDict

Label = Literal["smoke", "fire"]
LABELS: tuple[Label, ...] = ("smoke", "fire")
CONF_THRESHOLD = 0.25
IOU_THRESHOLD = 0.45
MAX_SIDE = 4096


class Detection(BaseModel):
    model_config = ConfigDict(frozen=True)

    label: Label
    confidence: float
    # Box in fractions of the original image: left, top, right, bottom in [0, 1].
    box: tuple[float, float, float, float]


class VisionResult(BaseModel):
    model_config = ConfigDict(frozen=True)

    model: str
    width: int
    height: int
    detections: list[Detection]

    @property
    def fire(self) -> bool:
        return any(d.label == "fire" for d in self.detections)

    @property
    def smoke(self) -> bool:
        return any(d.label == "smoke" for d in self.detections)


class Detector:
    """Letterboxed YOLO inference with per-class non-maximum suppression."""

    def __init__(self, model_path: Path) -> None:
        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        options.enable_cpu_mem_arena = False
        self._session = ort.InferenceSession(
            str(model_path), options, providers=["CPUExecutionProvider"]
        )
        inp = self._session.get_inputs()[0]
        self._input = inp.name
        self._size = int(inp.shape[2]) if isinstance(inp.shape[2], int) else 640
        self.name = model_path.stem

    def detect(self, image_bytes: bytes) -> VisionResult:
        image = load_image(image_bytes)
        width, height = image.size
        tensor, scale, pad_x, pad_y = _letterbox(image, self._size)
        (raw,) = self._session.run(None, {self._input: tensor})
        detections = _decode(np.asarray(raw)[0], scale, pad_x, pad_y, width, height)
        return VisionResult(model=self.name, width=width, height=height, detections=detections)


def load_image(image_bytes: bytes) -> Image.Image:
    """Decode, honour EXIF orientation, convert to RGB. Raises ValueError on bad input."""
    try:
        image = Image.open(io.BytesIO(image_bytes))
        if image.format not in {"JPEG", "PNG", "WEBP"} or image.width * image.height > 24_000_000:
            raise ValueError("Unsupported or oversized image.")
        image.load()
    except Exception as exc:  # Pillow raises several unrelated types for bad files
        raise ValueError("Not a readable image.") from exc
    if max(image.size) > MAX_SIDE:
        image.thumbnail((MAX_SIDE, MAX_SIDE))
    return ImageOps.exif_transpose(image).convert("RGB")


def _letterbox(image: Image.Image, size: int) -> tuple[np.ndarray, float, int, int]:
    width, height = image.size
    scale = min(size / width, size / height)
    new_w, new_h = round(width * scale), round(height * scale)
    canvas = Image.new("RGB", (size, size), (114, 114, 114))
    pad_x, pad_y = (size - new_w) // 2, (size - new_h) // 2
    canvas.paste(image.resize((new_w, new_h), Image.Resampling.BILINEAR), (pad_x, pad_y))
    array = np.asarray(canvas, dtype=np.float32) / 255.0
    return array.transpose(2, 0, 1)[None], scale, pad_x, pad_y


def _decode(
    raw: np.ndarray, scale: float, pad_x: int, pad_y: int, width: int, height: int
) -> list[Detection]:
    # raw: (4 + classes, anchors) with centre x, centre y, width, height in input pixels.
    preds = raw.T
    scores = preds[:, 4:]
    classes = scores.argmax(axis=1)
    confidence = scores.max(axis=1)
    keep = confidence >= CONF_THRESHOLD
    preds, classes, confidence = preds[keep], classes[keep], confidence[keep]
    if preds.size == 0:
        return []
    cx, cy, bw, bh = preds[:, 0], preds[:, 1], preds[:, 2], preds[:, 3]
    x1 = np.clip((cx - bw / 2 - pad_x) / scale, 0, width)
    y1 = np.clip((cy - bh / 2 - pad_y) / scale, 0, height)
    x2 = np.clip((cx + bw / 2 - pad_x) / scale, 0, width)
    y2 = np.clip((cy + bh / 2 - pad_y) / scale, 0, height)
    boxes = np.stack([x1, y1, x2, y2], axis=1)

    out: list[Detection] = []
    for cls in np.unique(classes):
        idx = np.where(classes == cls)[0]
        for i in _nms(boxes[idx], confidence[idx]):
            j = idx[i]
            out.append(
                Detection(
                    label=LABELS[int(cls)],
                    confidence=round(float(confidence[j]), 3),
                    box=(
                        round(float(x1[j]) / width, 4),
                        round(float(y1[j]) / height, 4),
                        round(float(x2[j]) / width, 4),
                        round(float(y2[j]) / height, 4),
                    ),
                )
            )
    out.sort(key=lambda d: d.confidence, reverse=True)
    return out[:20]


def _nms(boxes: np.ndarray, scores: np.ndarray) -> list[int]:
    order = scores.argsort()[::-1]
    areas = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
    kept: list[int] = []
    while order.size:
        i = int(order[0])
        kept.append(i)
        rest = order[1:]
        xx1 = np.maximum(boxes[i, 0], boxes[rest, 0])
        yy1 = np.maximum(boxes[i, 1], boxes[rest, 1])
        xx2 = np.minimum(boxes[i, 2], boxes[rest, 2])
        yy2 = np.minimum(boxes[i, 3], boxes[rest, 3])
        inter = np.clip(xx2 - xx1, 0, None) * np.clip(yy2 - yy1, 0, None)
        iou = inter / (areas[i] + areas[rest] - inter + 1e-9)
        order = rest[iou <= IOU_THRESHOLD]
    return kept


@lru_cache(maxsize=2)
def get_detector(model_path: Path) -> Detector | None:
    """The detector, or None when the model file is absent (the vision agent then abstains)."""
    if not model_path.is_file():
        return None
    return Detector(model_path)


def model_card(model_path: Path) -> dict[str, object] | None:
    """Measured validation metrics written by the training script, if present."""
    card = model_path.with_suffix(".json")
    if not card.is_file():
        return None
    data: dict[str, object] = json.loads(card.read_text(encoding="utf-8"))
    return data
