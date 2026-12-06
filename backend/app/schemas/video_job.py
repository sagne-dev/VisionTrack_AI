"""Pydantic schemas for Phase 6 uploaded-video processing jobs."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

JobStatus = Literal["queued", "processing", "completed", "failed"]


class VideoJobCreateResponse(BaseModel):
    """Response returned when a video-processing job is created."""

    job_id: str
    status: JobStatus
    download_token: str
    filename: str


class VideoJobSummary(BaseModel):
    """Summary metrics produced from sequential video processing."""

    processed_frames: int = Field(ge=0)
    total_frames: int | None = None
    cumulative_unique_tracks: int = Field(ge=0)
    class_counts: dict[str, int]
    avg_inference_ms: float = Field(ge=0.0)
    avg_tracking_ms: float = Field(ge=0.0)
    width: int = Field(ge=1)
    height: int = Field(ge=1)
    fps: float = Field(gt=0.0)


class VideoJobStatusResponse(BaseModel):
    """Current status and progress of a video-processing job."""

    job_id: str
    status: JobStatus
    progress: int = Field(ge=0, le=100)
    filename: str
    error_code: str | None = None
    error_message: str | None = None
    summary: VideoJobSummary | None = None
    download_ready: bool = False
    expires_at: str | None = None
