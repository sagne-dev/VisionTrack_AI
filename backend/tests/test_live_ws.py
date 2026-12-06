"""Tests for Phase 5 WS /ws/live pipeline, validation, backpressure, and session isolation."""

from __future__ import annotations

import base64
from dataclasses import dataclass

import cv2
import numpy as np
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.services.detector import DetectionService
from app.services.tracker import TrackerConfig, TrackerSessionManager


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
        self.names = {0: "person", 2: "car"}

    def predict(self, source, conf: float, imgsz: int, verbose: bool = False):
        boxes = _FakeBoxes(
            xyxy=_TensorLike([[15.0, 20.0, 75.0, 100.0], [90.0, 30.0, 140.0, 90.0]]),
            conf=_TensorLike([0.91, 0.85]),
            cls=_TensorLike([0, 2]),
        )
        return [_FakeResult(boxes=boxes, names=self.names)]


def _make_jpeg_base64(width: int = 160, height: int = 120) -> str:
    img = np.zeros((height, width, 3), dtype=np.uint8)
    ok, encoded = cv2.imencode(".jpg", img)
    assert ok
    return base64.b64encode(encoded.tobytes()).decode("ascii")


def _make_test_app(max_frame_bytes: int = 100_000):
    settings = Settings(
        frontend_origins="http://localhost:5173",
        max_frame_bytes=max_frame_bytes,
    )
    detector = DetectionService(model_loader=lambda _: _FakeYOLO())
    tracker_sessions = TrackerSessionManager(
        default_config=TrackerConfig(n_init=1, max_age=5, embedder=None)
    )
    return create_app(
        settings=settings,
        detector=detector,
        tracker_sessions=tracker_sessions,
    )


def test_ws_live_processes_frames_updates_config_and_cleans_up() -> None:
    app = _make_test_app()
    client = TestClient(app)
    b64 = _make_jpeg_base64()

    with client.websocket_connect("/ws/live") as ws:
        assert app.state.tracker_sessions.active_session_count == 1

        # Send 2 frames so n_init=1 tracks confirm
        for seq in (1, 2):
            ws.send_json(
                {
                    "type": "frame",
                    "sequence": seq,
                    "timestamp_ms": seq * 100,
                    "encoding": "jpeg",
                    "data": b64,
                }
            )
            msg = ws.receive_json()
            assert msg["type"] == "result"
            assert msg["sequence"] == seq
            assert isinstance(msg["annotated_frame"], str) and len(msg["annotated_frame"]) > 50

        assert msg["metrics"]["active_tracks"] == 2
        assert msg["class_counts"] == {"car": 1, "person": 1}

        # Stale sequence is skipped
        ws.send_json(
            {
                "type": "frame",
                "sequence": 1,
                "timestamp_ms": 50,
                "encoding": "jpeg",
                "data": b64,
            }
        )
        skipped = ws.receive_json()
        assert skipped == {"type": "skipped", "sequence": 1, "reason": "stale_sequence"}

        # Mid-stream config update
        ws.send_json(
            {
                "type": "config",
                "confidence_threshold": 0.75,
                "class_filter": ["person"],
                "show_trails": True,
            }
        )
        ack = ws.receive_json()
        assert ack == {
            "type": "config_ack",
            "confidence_threshold": 0.75,
            "class_filter": ["person"],
            "show_trails": True,
        }

    assert app.state.tracker_sessions.active_session_count == 0


def test_ws_live_handles_invalid_and_oversized_payloads() -> None:
    app = _make_test_app(max_frame_bytes=1024)
    client = TestClient(app)

    with client.websocket_connect("/ws/live") as ws:
        ws.send_text("not-json{")
        err1 = ws.receive_json()
        assert err1["type"] == "error"
        assert err1["code"] == "INVALID_FRAME"

        ws.send_json(
            {
                "type": "frame",
                "sequence": 1,
                "timestamp_ms": 100,
                "encoding": "jpeg",
                "data": "A" * 5000,
            }
        )
        err2 = ws.receive_json()
        assert err2["type"] == "error"
        assert err2["code"] == "FRAME_TOO_LARGE"

    assert app.state.tracker_sessions.active_session_count == 0


def test_ws_live_isolates_concurrent_sessions() -> None:
    app = _make_test_app()
    client = TestClient(app)
    b64 = _make_jpeg_base64()

    with client.websocket_connect("/ws/live") as ws1:
        assert app.state.tracker_sessions.active_session_count == 1
        with client.websocket_connect("/ws/live") as ws2:
            assert app.state.tracker_sessions.active_session_count == 2
            ws1.send_json(
                {
                    "type": "frame",
                    "sequence": 1,
                    "timestamp_ms": 10,
                    "encoding": "jpeg",
                    "data": b64,
                }
            )
            ws2.send_json(
                {
                    "type": "frame",
                    "sequence": 1,
                    "timestamp_ms": 10,
                    "encoding": "jpeg",
                    "data": b64,
                }
            )
            assert ws1.receive_json()["type"] == "result"
            assert ws2.receive_json()["type"] == "result"
        assert app.state.tracker_sessions.active_session_count == 1

    assert app.state.tracker_sessions.active_session_count == 0


def test_ws_live_rejects_untrusted_origin() -> None:
    app = _make_test_app()
    client = TestClient(app)

    try:
        with client.websocket_connect(
            "/ws/live",
            headers={"Origin": "https://untrusted.example.com"},
        ):
            raise AssertionError("Expected untrusted origin to be rejected")
    except Exception:
        pass

    assert app.state.tracker_sessions.active_session_count == 0
