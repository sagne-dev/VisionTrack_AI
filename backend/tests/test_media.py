"""Unit and API tests for Phase 2 frame decoding, video validation, and temp cleanup."""

from __future__ import annotations

import base64
from pathlib import Path

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app
from app.services.frame_decoder import decode_base64_frame


def _make_jpeg_base64(width: int = 160, height: int = 120) -> str:
    img = np.zeros((height, width, 3), dtype=np.uint8)
    img[:, :, 1] = 180  # green channel in BGR
    ok, encoded = cv2.imencode(".jpg", img)
    assert ok
    return base64.b64encode(encoded.tobytes()).decode("ascii")


def _make_test_mp4(path: Path, frames: int = 8, width: int = 160, height: int = 120, fps: float = 10.0) -> Path:
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(path), fourcc, fps, (width, height))
    assert writer.isOpened()
    try:
        for idx in range(frames):
            frame = np.full((height, width, 3), (idx * 20) % 255, dtype=np.uint8)
            writer.write(frame)
    finally:
        writer.release()
    return path


@pytest.fixture
def media_env(tmp_path: Path):
    temp_dir = tmp_path / "tmp_media"
    settings = Settings(
        frontend_origins="http://localhost:5173",
        temp_media_dir=str(temp_dir),
        max_upload_mb=1,
        max_video_seconds=10,
        max_video_frames=30,
        max_frame_bytes=50_000,
        max_frame_width=640,
        max_frame_height=480,
    )
    app = create_app(settings=settings)
    app.dependency_overrides[get_settings] = lambda: settings
    return TestClient(app), temp_dir, settings


def test_decode_base64_frame_returns_bgr_numpy_array() -> None:
    b64 = _make_jpeg_base64(width=64, height=48)
    decoded = decode_base64_frame(
        data=f"data:image/jpeg;base64,{b64}",
        sequence=5,
        timestamp_ms=1000,
        encoding="jpeg",
        max_frame_bytes=100_000,
        max_width=640,
        max_height=480,
    )
    assert decoded.image.dtype == np.uint8
    assert decoded.image.shape == (48, 64, 3)
    assert decoded.width == 64
    assert decoded.height == 48
    assert decoded.channels == 3
    assert decoded.sequence == 5


def test_validate_frame_endpoint_accepts_valid_jpeg(media_env) -> None:
    client, _, _ = media_env
    response = client.post(
        "/api/media/validate-frame",
        json={
            "sequence": 1,
            "timestamp_ms": 250,
            "encoding": "jpeg",
            "data": _make_jpeg_base64(160, 120),
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["valid"] is True
    assert body["width"] == 160
    assert body["height"] == 120
    assert body["color_format"] == "BGR"


def test_validate_frame_rejects_malformed_and_oversized(media_env) -> None:
    client, _, _ = media_env

    bad_b64 = client.post(
        "/api/media/validate-frame",
        json={"sequence": 1, "timestamp_ms": 10, "encoding": "jpeg", "data": "not-valid-base64!!!"},
    )
    assert bad_b64.status_code == 400
    assert bad_b64.json()["error"]["code"] == "INVALID_FRAME"

    non_jpeg = client.post(
        "/api/media/validate-frame",
        json={
            "sequence": 2,
            "timestamp_ms": 20,
            "encoding": "jpeg",
            "data": base64.b64encode(b"plain text not a jpeg").decode("ascii"),
        },
    )
    assert non_jpeg.status_code == 400
    assert non_jpeg.json()["error"]["code"] == "INVALID_FRAME"

    oversized_bytes = base64.b64encode(b"\xff\xd8\xff" + b"0" * 60_000).decode("ascii")
    too_large = client.post(
        "/api/media/validate-frame",
        json={"sequence": 3, "timestamp_ms": 30, "encoding": "jpeg", "data": oversized_bytes},
    )
    assert too_large.status_code == 413
    assert too_large.json()["error"]["code"] == "FRAME_TOO_LARGE"


def test_validate_video_accepts_valid_mp4_and_cleans_temp_file(media_env, tmp_path: Path) -> None:
    client, temp_dir, _ = media_env
    video_path = _make_test_mp4(tmp_path / "sample.mp4", frames=6, width=160, height=120, fps=10.0)

    with video_path.open("rb") as f:
        response = client.post(
            "/api/media/validate-video",
            files={"file": ("../traversal/sample.mp4", f, "video/mp4")},
        )

    assert response.status_code == 200
    data = response.json()
    assert data["valid"] is True
    assert data["filename"] == "sample.mp4"
    assert data["width"] == 160
    assert data["height"] == 120
    assert data["sampled_frames"] >= 2
    assert data["temp_cleaned"] is True
    assert list(temp_dir.glob("*")) == []


def test_validate_video_rejects_corrupt_disguised_mp4_and_cleans_up(media_env) -> None:
    client, temp_dir, _ = media_env
    response = client.post(
        "/api/media/validate-video",
        files={"file": ("fake.mp4", b"this is not real video content", "video/mp4")},
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "UNSUPPORTED_VIDEO"
    assert list(temp_dir.glob("*")) == []


def test_validate_video_rejects_oversized_upload_and_cleans_up(media_env) -> None:
    client, temp_dir, settings = media_env
    oversized_payload = b"\x00" * (settings.max_upload_bytes + 4096)
    response = client.post(
        "/api/media/validate-video",
        files={"file": ("huge.mp4", oversized_payload, "video/mp4")},
    )
    assert response.status_code == 413
    assert response.json()["error"]["code"] == "UPLOAD_TOO_LARGE"
    assert list(temp_dir.glob("*")) == []


def test_validate_video_rejects_unsupported_extension_and_excess_frames(media_env, tmp_path: Path) -> None:
    client, temp_dir, _ = media_env

    bad_ext = client.post(
        "/api/media/validate-video",
        files={"file": ("script.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400
    assert bad_ext.json()["error"]["code"] == "UNSUPPORTED_VIDEO"

    long_video = _make_test_mp4(tmp_path / "too_many_frames.mp4", frames=35, width=128, height=96, fps=10.0)
    with long_video.open("rb") as f:
        too_many = client.post(
            "/api/media/validate-video",
            files={"file": ("too_many_frames.mp4", f, "video/mp4")},
        )
    assert too_many.status_code == 413
    assert too_many.json()["error"]["code"] == "UNSUPPORTED_VIDEO"
    assert list(temp_dir.glob("*")) == []
