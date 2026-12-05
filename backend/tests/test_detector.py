"""Unit tests for YOLO DetectionService, renderer, and /api/detect/frame."""

from __future__ import annotations

import base64
from dataclasses import dataclass

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.services.detector import DetectionService, count_detections_by_class
from app.services.renderer import annotate_frame, encode_jpeg_base64


class _TensorLike:
    def __init__(self, rows: list) -> None:
        self._rows = rows

    def tolist(self) -> list:
        return self._rows


@dataclass
class _FakeBoxes:
    xyxy: _TensorLike
    conf: _TensorLike
    cls: _TensorLike

    def __len__(self) -> int:
        return len(self.conf.tolist())


class _FakeResult:
    def __init__(self, boxes: _FakeBoxes, names: dict[int, str]) -> None:
        self.boxes = boxes
        self.names = names


class _FakeYOLO:
    def __init__(self) -> None:
        self.names = {0: "person", 2: "car", 16: "dog"}
        self.predict_calls = 0

    def predict(self, source, conf: float, imgsz: int, verbose: bool = False):
        self.predict_calls += 1
        boxes = _FakeBoxes(
            xyxy=_TensorLike(
                [
                    [-10.4, 5.2, 50.6, 80.1],   # valid, clamped x1->0
                    [20.0, 30.0, 200.0, 150.0], # valid, clamped x2->160, y2->120
                    [10.0, 10.0, 10.0, 40.0],   # degenerate (x2 == x1), should be dropped
                    [5.0, 5.0, 30.0, 30.0],     # low confidence (0.35)
                ]
            ),
            conf=_TensorLike([0.92, 0.74, 0.99, 0.35]),
            cls=_TensorLike([0, 2, 16, 2]),
        )
        return [_FakeResult(boxes=boxes, names=self.names)]


def _make_jpeg_base64(width: int = 160, height: int = 120) -> str:
    img = np.zeros((height, width, 3), dtype=np.uint8)
    ok, encoded = cv2.imencode(".jpg", img)
    assert ok
    return base64.b64encode(encoded.tobytes()).decode("ascii")


def test_detector_loads_once_clamps_boxes_and_filters_confidence() -> None:
    fake_model = _FakeYOLO()
    loader_calls = 0

    def _loader(_path: str):
        nonlocal loader_calls
        loader_calls += 1
        return fake_model

    service = DetectionService(
        model_path="yolo11n.pt",
        default_confidence=0.50,
        imgsz=640,
        model_loader=_loader,
    )

    frame = np.zeros((120, 160, 3), dtype=np.uint8)
    detections, inference_ms = service.detect(frame)
    service.detect(frame)

    assert loader_calls == 1
    assert fake_model.predict_calls == 2
    assert inference_ms >= 0.0
    assert len(detections) == 2

    assert detections[0].class_name == "person"
    assert detections[0].bbox.x1 == 0
    assert detections[0].bbox.y1 == 5
    assert detections[0].bbox.x2 == 51
    assert detections[0].bbox.y2 == 80

    assert detections[1].class_name == "car"
    assert detections[1].bbox.x2 == 160
    assert detections[1].bbox.y2 == 120


def test_detector_class_filter_is_case_insensitive() -> None:
    service = DetectionService(model_loader=lambda _: _FakeYOLO())
    frame = np.zeros((120, 160, 3), dtype=np.uint8)

    detections, _ = service.detect(frame, class_filter=["CAR"])
    assert len(detections) == 1
    assert detections[0].class_name == "car"
    assert count_detections_by_class(detections) == {"car": 1}


def test_renderer_annotates_without_mutating_input() -> None:
    service = DetectionService(model_loader=lambda _: _FakeYOLO())
    frame = np.zeros((120, 160, 3), dtype=np.uint8)
    original_copy = frame.copy()

    detections, _ = service.detect(frame)
    annotated = annotate_frame(frame, detections)

    assert np.array_equal(frame, original_copy)
    assert not np.array_equal(annotated, original_copy)
    b64 = encode_jpeg_base64(annotated)
    assert len(b64) > 100


def test_detect_frame_endpoint_returns_detections_and_annotated_frame() -> None:
    service = DetectionService(model_loader=lambda _: _FakeYOLO())
    app = create_app(
        settings=Settings(frontend_origins="http://localhost:5173"),
        detector=service,
    )
    client = TestClient(app)

    response = client.post(
        "/api/detect/frame",
        json={
            "sequence": 7,
            "timestamp_ms": 500,
            "encoding": "jpeg",
            "data": _make_jpeg_base64(160, 120),
            "confidence_threshold": 0.60,
            "include_annotated_frame": True,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["sequence"] == 7
    assert body["width"] == 160
    assert body["height"] == 120
    assert body["class_counts"] == {"car": 1, "person": 1}
    assert len(body["detections"]) == 2
    assert isinstance(body["annotated_frame"], str) and len(body["annotated_frame"]) > 50


@pytest.mark.integration
def test_real_yolo11n_inference_opt_in() -> None:
    """Opt-in integration test: run with `pytest -m integration`."""
    service = DetectionService(model_path="yolo11n.pt", default_confidence=0.25, imgsz=320)
    frame = np.zeros((240, 320, 3), dtype=np.uint8)
    detections, inference_ms = service.detect(frame)
    assert isinstance(detections, list)
    assert inference_ms >= 0.0
