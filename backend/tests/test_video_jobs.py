"""Tests for Phase 6 /api/video/jobs upload, sequential processing, download, and cleanup."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app
from app.services.detector import DetectionService
from app.services.tracker import TrackerConfig
from app.services.video_processor import VideoJobManager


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
            xyxy=_TensorLike([[12.0, 14.0, 64.0, 90.0]]),
            conf=_TensorLike([0.89]),
            cls=_TensorLike([0]),
        )
        return [_FakeResult(boxes=boxes, names=self.names)]


def _make_test_mp4(path: Path, frames: int = 6, width: int = 160, height: int = 120, fps: float = 10.0) -> Path:
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(path), fourcc, fps, (width, height))
    assert writer.isOpened()
    try:
        for idx in range(frames):
            frame = np.full((height, width, 3), (idx * 25) % 255, dtype=np.uint8)
            writer.write(frame)
    finally:
        writer.release()
    return path


@pytest.fixture
def job_env(tmp_path: Path):
    temp_dir = tmp_path / "tmp_media"
    settings = Settings(
        frontend_origins="http://localhost:5173",
        temp_media_dir=str(temp_dir),
        max_upload_mb=2,
        max_video_seconds=30,
        max_video_frames=60,
        job_retention_minutes=30,
    )
    detector = DetectionService(model_loader=lambda _: _FakeYOLO())
    tracker_cfg = TrackerConfig(n_init=1, max_age=5, embedder=None)
    job_manager = VideoJobManager(
        detector=detector,
        tracker_config=tracker_cfg,
        temp_dir=temp_dir,
        retention_minutes=30,
        max_seconds=30,
        max_frames=60,
    )
    app = create_app(settings=settings, detector=detector, video_jobs=job_manager)
    app.dependency_overrides[get_settings] = lambda: settings
    return TestClient(app), temp_dir, job_manager


def test_video_job_full_lifecycle_and_authorized_download(job_env, tmp_path: Path) -> None:
    client, temp_dir, job_manager = job_env
    sample_mp4 = _make_test_mp4(tmp_path / "demo.mp4", frames=6, width=160, height=120, fps=10.0)

    with sample_mp4.open("rb") as f:
        create_res = client.post(
            "/api/video/jobs",
            files={"file": ("demo.mp4", f, "video/mp4")},
            data={"confidence_threshold": "0.5", "class_filter": "person"},
        )

    assert create_res.status_code == 202
    created = create_res.json()
    job_id = created["job_id"]
    token = created["download_token"]

    # FastAPI TestClient executes BackgroundTasks synchronously after response
    status_res = client.get(f"/api/video/jobs/{job_id}")
    assert status_res.status_code == 200
    status_body = status_res.json()
    assert status_body["status"] == "completed"
    assert status_body["progress"] == 100
    assert status_body["download_ready"] is True
    assert status_body["summary"]["processed_frames"] == 6
    assert status_body["summary"]["cumulative_unique_tracks"] >= 1

    # Unauthorized download is rejected
    unauth = client.get(f"/api/video/jobs/{job_id}/download")
    assert unauth.status_code == 403
    assert unauth.json()["error"]["code"] == "UNAUTHORIZED"

    # Authorized download returns valid playable MP4
    dl_res = client.get(f"/api/video/jobs/{job_id}/download?token={token}")
    assert dl_res.status_code == 200
    assert dl_res.headers["content-type"] == "video/mp4"
    out_copy = tmp_path / "downloaded.mp4"
    out_copy.write_bytes(dl_res.content)

    cap = cv2.VideoCapture(str(out_copy))
    assert cap.isOpened()
    read_frames = 0
    while True:
        ok, _ = cap.read()
        if not ok:
            break
        read_frames += 1
    cap.release()
    assert read_frames == 6

    # Verify only 1 file (the output) remains in temp_dir before expiry, then 0 after expiry
    assert len(list(temp_dir.glob("*"))) == 1
    removed = job_manager.cleanup_expired_jobs(
        now=datetime.now(timezone.utc) + timedelta(minutes=60)
    )
    assert removed == 1
    assert list(temp_dir.glob("*")) == []


def test_video_job_not_found_and_not_ready_and_invalid_upload(job_env, tmp_path: Path) -> None:
    client, temp_dir, job_manager = job_env

    missing = client.get("/api/video/jobs/does-not-exist")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "JOB_NOT_FOUND"

    bad_upload = client.post(
        "/api/video/jobs",
        files={"file": ("corrupt.mp4", b"not a real video", "video/mp4")},
    )
    assert bad_upload.status_code == 400
    assert bad_upload.json()["error"]["code"] == "UNSUPPORTED_VIDEO"
    assert list(temp_dir.glob("*")) == []

    # Create a queued record directly without running process_job to verify JOB_NOT_READY
    sample_mp4 = _make_test_mp4(tmp_path / "queued.mp4", frames=3)
    temp_copy = temp_dir / "queued_input.mp4"
    temp_dir.mkdir(parents=True, exist_ok=True)
    temp_copy.write_bytes(sample_mp4.read_bytes())

    created = job_manager.create_job(
        input_path=temp_copy,
        original_filename="queued.mp4",
        size_bytes=temp_copy.stat().st_size,
    )
    not_ready = client.get(
        f"/api/video/jobs/{created.job_id}/download",
        headers={"X-Job-Token": created.download_token},
    )
    assert not_ready.status_code == 409
    assert not_ready.json()["error"]["code"] == "JOB_NOT_READY"
