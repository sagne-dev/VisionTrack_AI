"""Sequential uploaded-video processing service with isolated per-job Deep SORT state."""

from __future__ import annotations

import secrets
import threading
import time
from collections import Counter
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import uuid4

import cv2

from app.schemas.video_job import (
    JobStatus,
    VideoJobCreateResponse,
    VideoJobStatusResponse,
    VideoJobSummary,
)
from app.services.detector import DetectionService
from app.services.frame_decoder import MediaValidationError
from app.services.renderer import annotate_frame
from app.services.temp_storage import cleanup_temp_file, generate_safe_temp_path
from app.services.tracker import ObjectTracker, TrackerConfig
from app.services.video_validator import validate_video_file

DEFAULT_OUTPUT_FPS = 25.0


@dataclass
class VideoJobRecord:
    """Internal state for a single video-processing job."""

    job_id: str
    download_token: str
    filename: str
    input_path: Path | None
    output_path: Path | None
    status: JobStatus
    progress: int
    confidence_threshold: float | None
    class_filter: list[str] | None
    reported_total_frames: int | None
    fps: float
    width: int
    height: int
    created_at: datetime
    expires_at: datetime | None = None
    summary: VideoJobSummary | None = None
    error_code: str | None = None
    error_message: str | None = None


class VideoJobManager:
    """Manages sequential video-processing jobs, isolated trackers, and file retention."""

    def __init__(
        self,
        *,
        detector: DetectionService,
        tracker_config: TrackerConfig,
        temp_dir: Path,
        retention_minutes: int = 30,
        max_seconds: int = 300,
        max_frames: int = 9000,
    ) -> None:
        self._detector = detector
        self._tracker_config = tracker_config
        self._temp_dir = temp_dir
        self._retention_minutes = retention_minutes
        self._max_seconds = max_seconds
        self._max_frames = max_frames
        self._jobs: dict[str, VideoJobRecord] = {}
        self._lock = threading.Lock()

    def cleanup_expired_jobs(self, now: datetime | None = None) -> int:
        """Delete expired job files and remove their records. Returns removed count."""
        current = now or datetime.now(timezone.utc)
        expired_records: list[VideoJobRecord] = []

        with self._lock:
            expired_ids = [
                jid
                for jid, rec in self._jobs.items()
                if rec.expires_at is not None and rec.expires_at <= current
            ]
            for jid in expired_ids:
                expired_records.append(self._jobs.pop(jid))

        for rec in expired_records:
            cleanup_temp_file(rec.input_path)
            cleanup_temp_file(rec.output_path)

        return len(expired_records)

    def create_job(
        self,
        *,
        input_path: Path,
        original_filename: str,
        size_bytes: int,
        confidence_threshold: float | None = None,
        class_filter: list[str] | None = None,
    ) -> VideoJobCreateResponse:
        """Validate uploaded video and register a queued processing job."""
        self.cleanup_expired_jobs()

        meta = validate_video_file(
            file_path=input_path,
            original_filename=original_filename,
            size_bytes=size_bytes,
            max_seconds=self._max_seconds,
            max_frames=self._max_frames,
            temp_cleaned=False,
        )

        job_id = uuid4().hex
        download_token = secrets.token_urlsafe(24)
        output_path = generate_safe_temp_path(self._temp_dir, ".mp4")
        fps = meta.fps if meta.fps is not None and meta.fps > 0 else DEFAULT_OUTPUT_FPS

        record = VideoJobRecord(
            job_id=job_id,
            download_token=download_token,
            filename=original_filename,
            input_path=input_path,
            output_path=output_path,
            status="queued",
            progress=0,
            confidence_threshold=confidence_threshold,
            class_filter=class_filter,
            reported_total_frames=meta.frame_count,
            fps=fps,
            width=meta.width,
            height=meta.height,
            created_at=datetime.now(timezone.utc),
        )

        with self._lock:
            self._jobs[job_id] = record

        return VideoJobCreateResponse(
            job_id=job_id,
            status="queued",
            download_token=download_token,
            filename=original_filename,
        )

    def process_job(self, job_id: str) -> None:
        """Process a queued video job sequentially in a worker thread."""
        with self._lock:
            record = self._jobs.get(job_id)
            if record is None:
                return
            record.status = "processing"
            record.progress = 0
            input_path = record.input_path
            output_path = record.output_path

        if input_path is None or output_path is None:
            return

        tracker = ObjectTracker(config=self._tracker_config)
        cap = cv2.VideoCapture(str(input_path))
        writer: cv2.VideoWriter | None = None

        processed_frames = 0
        total_inference_ms = 0.0
        total_tracking_ms = 0.0
        seen_track_classes: dict[int, str] = {}
        fallback_class_counts: Counter[str] = Counter()

        try:
            if not cap.isOpened():
                raise MediaValidationError(
                    "UNSUPPORTED_VIDEO",
                    "Unable to open uploaded video for processing.",
                )

            fourcc = cv2.VideoWriter_fourcc(*"mp4v")
            writer = cv2.VideoWriter(
                str(output_path),
                fourcc,
                record.fps,
                (record.width, record.height),
            )
            if not writer.isOpened():
                raise RuntimeError("Failed to initialize annotated video writer.")

            while processed_frames < self._max_frames:
                ok, frame = cap.read()
                if not ok or frame is None or frame.size == 0:
                    break

                detections, inference_ms = self._detector.detect(
                    frame,
                    confidence_threshold=record.confidence_threshold,
                    class_filter=record.class_filter,
                )
                total_inference_ms += inference_ms

                track_start = time.perf_counter()
                tracking_res = tracker.update(frame, detections)
                total_tracking_ms += (time.perf_counter() - track_start) * 1000.0

                for trk in tracking_res.tracks:
                    if trk.track_id is not None:
                        seen_track_classes[trk.track_id] = trk.class_name

                if not tracking_res.tracks and detections:
                    for det in detections:
                        fallback_class_counts[det.class_name] += 1

                annotated = annotate_frame(frame, tracking_res.tracks or detections)
                if annotated.shape[1] != record.width or annotated.shape[0] != record.height:
                    annotated = cv2.resize(annotated, (record.width, record.height))
                writer.write(annotated)

                processed_frames += 1
                if record.reported_total_frames and record.reported_total_frames > 0:
                    pct = min(99, int((processed_frames / record.reported_total_frames) * 100))
                    with self._lock:
                        record.progress = pct

            if processed_frames == 0:
                raise MediaValidationError(
                    "UNSUPPORTED_VIDEO",
                    "No decodable frames were found during video processing.",
                )

            class_counts = (
                dict(sorted(Counter(seen_track_classes.values()).items()))
                if seen_track_classes
                else dict(sorted(fallback_class_counts.items()))
            )

            expires_at = datetime.now(timezone.utc) + timedelta(
                minutes=self._retention_minutes
            )
            summary = VideoJobSummary(
                processed_frames=processed_frames,
                total_frames=record.reported_total_frames or processed_frames,
                cumulative_unique_tracks=tracker.cumulative_unique_tracks,
                class_counts=class_counts,
                avg_inference_ms=round(total_inference_ms / processed_frames, 2),
                avg_tracking_ms=round(total_tracking_ms / processed_frames, 2),
                width=record.width,
                height=record.height,
                fps=record.fps,
            )

            with self._lock:
                record.status = "completed"
                record.progress = 100
                record.summary = summary
                record.expires_at = expires_at

        except MediaValidationError as exc:
            cleanup_temp_file(output_path)
            with self._lock:
                record.status = "failed"
                record.error_code = exc.code
                record.error_message = exc.message
                record.expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)
        except Exception:
            cleanup_temp_file(output_path)
            with self._lock:
                record.status = "failed"
                record.error_code = "PROCESSING_FAILED"
                record.error_message = "Video processing failed unexpectedly."
                record.expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)
        finally:
            cap.release()
            if writer is not None:
                writer.release()
            tracker.reset()
            cleanup_temp_file(input_path)
            with self._lock:
                record.input_path = None

    def get_job_status(self, job_id: str) -> VideoJobStatusResponse:
        """Return current job status or raise MediaValidationError(JOB_NOT_FOUND)."""
        self.cleanup_expired_jobs()
        with self._lock:
            record = self._jobs.get(job_id)
            if record is None:
                raise MediaValidationError("JOB_NOT_FOUND", "Video job not found.", 404)

            download_ready = (
                record.status == "completed"
                and record.output_path is not None
                and record.output_path.exists()
            )
            return VideoJobStatusResponse(
                job_id=record.job_id,
                status=record.status,
                progress=record.progress,
                filename=record.filename,
                error_code=record.error_code,
                error_message=record.error_message,
                summary=record.summary,
                download_ready=download_ready,
                expires_at=record.expires_at.isoformat() if record.expires_at else None,
            )

    def get_download_file(self, job_id: str, token: str | None) -> tuple[Path, str]:
        """Authorize and return (output_path, safe_download_filename)."""
        self.cleanup_expired_jobs()
        with self._lock:
            record = self._jobs.get(job_id)
            if record is None:
                raise MediaValidationError("JOB_NOT_FOUND", "Video job not found.", 404)

            if not token or not secrets.compare_digest(record.download_token, token):
                raise MediaValidationError(
                    "UNAUTHORIZED",
                    "Missing or invalid job download token.",
                    403,
                )

            if record.status != "completed" or record.output_path is None or not record.output_path.exists():
                raise MediaValidationError(
                    "JOB_NOT_READY",
                    "Processed video is not ready for download.",
                    409,
                )

            stem = Path(record.filename).stem or "video"
            return record.output_path, f"annotated_{stem}.mp4"
