"""Uploaded video decoding and metadata reliability validation using OpenCV."""

from __future__ import annotations

import math
from pathlib import Path

import cv2

from app.schemas.media import VideoValidationResponse
from app.services.frame_decoder import MediaValidationError

MAX_PROBE_FRAMES = 10


def _is_valid_positive_float(value: float) -> bool:
    return math.isfinite(value) and value > 0.0 and value <= 240.0


def validate_video_file(
    *,
    file_path: Path,
    original_filename: str,
    size_bytes: int,
    max_seconds: int,
    max_frames: int,
    temp_cleaned: bool = False,
) -> VideoValidationResponse:
    """Open a video file with OpenCV and validate actual frame decodability beyond frame 1."""
    cap = cv2.VideoCapture(str(file_path))
    if not cap.isOpened():
        cap.release()
        raise MediaValidationError(
            "UNSUPPORTED_VIDEO",
            "Unable to open uploaded file as a supported video.",
        )

    try:
        raw_fps = float(cap.get(cv2.CAP_PROP_FPS))
        fps_reliable = _is_valid_positive_float(raw_fps)
        fps = round(raw_fps, 3) if fps_reliable else None

        raw_frame_count = float(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        reported_frames: int | None = (
            int(raw_frame_count)
            if math.isfinite(raw_frame_count) and raw_frame_count > 0
            else None
        )

        if reported_frames is not None and reported_frames > max_frames:
            raise MediaValidationError(
                "UNSUPPORTED_VIDEO",
                f"Video frame count ({reported_frames}) exceeds maximum ({max_frames}).",
                status_code=413,
            )

        duration_seconds: float | None = None
        if fps is not None and reported_frames is not None:
            duration_seconds = round(reported_frames / fps, 3)
            if duration_seconds > max_seconds:
                raise MediaValidationError(
                    "UNSUPPORTED_VIDEO",
                    f"Video duration ({duration_seconds:.1f}s) exceeds maximum ({max_seconds}s).",
                    status_code=413,
                )

        # Decode multiple frames sequentially rather than trusting header metadata alone.
        sampled_frames = 0
        width = 0
        height = 0

        for idx in range(MAX_PROBE_FRAMES):
            ok, frame = cap.read()
            if not ok or frame is None or frame.size == 0:
                if idx == 0:
                    raise MediaValidationError(
                        "UNSUPPORTED_VIDEO",
                        "Video contains no decodable frames or uses an unsupported codec.",
                    )
                # If metadata claims more frames than we were able to read, fail on premature decode error
                if reported_frames is not None and idx < reported_frames:
                    raise MediaValidationError(
                        "UNSUPPORTED_VIDEO",
                        "Video decoding failed mid-stream; file may be corrupt or truncated.",
                    )
                break

            if frame.ndim != 3 or frame.shape[2] != 3:
                raise MediaValidationError(
                    "UNSUPPORTED_VIDEO",
                    "Decoded video frames must be 3-channel color images.",
                )

            frame_h, frame_w, _ = frame.shape
            if frame_w <= 0 or frame_h <= 0:
                raise MediaValidationError(
                    "UNSUPPORTED_VIDEO",
                    "Decoded video frame has invalid dimensions.",
                )

            if idx == 0:
                width, height = int(frame_w), int(frame_h)
            elif frame_w != width or frame_h != height:
                raise MediaValidationError(
                    "UNSUPPORTED_VIDEO",
                    "Video frame dimensions changed unexpectedly during decoding.",
                )

            sampled_frames += 1

        # When frame count metadata is missing/unreliable, verify the stream does not exceed max_frames
        if reported_frames is None:
            extra_frames = 0
            while sampled_frames + extra_frames <= max_frames:
                ok, frame = cap.read()
                if not ok or frame is None or frame.size == 0:
                    break
                extra_frames += 1
            actual_total = sampled_frames + extra_frames
            if actual_total > max_frames:
                raise MediaValidationError(
                    "UNSUPPORTED_VIDEO",
                    f"Video exceeds maximum allowed frame limit ({max_frames}).",
                    status_code=413,
                )
            reported_frames = actual_total
            if fps is not None:
                duration_seconds = round(reported_frames / fps, 3)
                if duration_seconds > max_seconds:
                    raise MediaValidationError(
                        "UNSUPPORTED_VIDEO",
                        f"Video duration ({duration_seconds:.1f}s) exceeds maximum ({max_seconds}s).",
                        status_code=413,
                    )

        return VideoValidationResponse(
            filename=original_filename,
            size_bytes=size_bytes,
            width=width,
            height=height,
            fps=fps,
            fps_reliable=fps_reliable,
            frame_count=reported_frames,
            sampled_frames=sampled_frames,
            duration_seconds=duration_seconds,
            temp_cleaned=temp_cleaned,
        )
    finally:
        cap.release()
