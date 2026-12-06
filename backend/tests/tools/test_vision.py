import io

import numpy as np
import pytest
from PIL import Image

from aegis.tools.vision import _decode, _letterbox, _nms, load_image, model_card


def _jpeg(width: int, height: int) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (width, height), (200, 80, 20)).save(buf, "JPEG")
    return buf.getvalue()


def test_load_image_rejects_non_images() -> None:
    with pytest.raises(ValueError, match="Not a readable image"):
        load_image(b"not an image at all")


def test_load_image_returns_rgb() -> None:
    image = load_image(_jpeg(64, 32))
    assert image.mode == "RGB"
    assert image.size == (64, 32)


def test_letterbox_keeps_aspect_and_pads_grey() -> None:
    image = Image.new("RGB", (200, 100), (255, 0, 0))
    tensor, scale, pad_x, pad_y = _letterbox(image, 64)
    assert tensor.shape == (1, 3, 64, 64)
    assert scale == pytest.approx(0.32)
    assert (pad_x, pad_y) == (0, 16)
    assert tensor[0, 0, 0, 0] == pytest.approx(114 / 255)
    assert tensor[0, 0, 32, 32] == pytest.approx(1.0)


def test_nms_drops_overlapping_lower_scores() -> None:
    boxes = np.array([[0, 0, 10, 10], [1, 1, 10, 10], [20, 20, 30, 30]], dtype=np.float32)
    scores = np.array([0.9, 0.8, 0.7], dtype=np.float32)
    assert _nms(boxes, scores) == [0, 2]


def test_decode_maps_boxes_back_to_the_original_image() -> None:
    # Two anchors in a 64 px letterbox of a 200 x 100 image (scale 0.32, pad_y 16).
    raw = np.zeros((6, 3), dtype=np.float32)
    raw[:4, 0] = [32, 32, 32, 16]  # centre of the image, a fire box
    raw[5, 0] = 0.9
    raw[:4, 1] = [16, 24, 16, 8]  # a smoke box
    raw[4, 1] = 0.6
    raw[4, 2] = 0.1  # below the threshold
    detections = _decode(raw, 0.32, 0, 16, 200, 100)
    assert [d.label for d in detections] == ["fire", "smoke"]
    fire = detections[0]
    assert fire.confidence == pytest.approx(0.9)
    assert fire.box == pytest.approx((0.25, 0.25, 0.75, 0.75))


def test_decode_with_nothing_above_threshold() -> None:
    assert _decode(np.zeros((6, 4), dtype=np.float32), 1.0, 0, 0, 10, 10) == []


def test_model_card_absent_and_present(tmp_path) -> None:  # type: ignore[no-untyped-def]
    model = tmp_path / "dfire.onnx"
    assert model_card(model) is None
    model.with_suffix(".json").write_text('{"map50": 0.5}', encoding="utf-8")
    assert model_card(model) == {"map50": 0.5}
