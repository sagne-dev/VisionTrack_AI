"""Pydantic schemas for Phase 2 frame and uploaded-video validation."""

from typing import Literal
from pydantic import BaseModel, Field

ErrorCode = Literal[
    "INVALID_FRAME",
    "FRAME_TOO_LARGE",
    "UNSUPPORTED_VIDEO",
    "UPLOAD_TOO_LARGE",
    "JOB_NOT_FOUND",
    "JOB_NOT_READY",
    "UNAUTHORIZED",
    "PROCESSING_FAILED",
]


class ErrorDetail(BaseModel):
    """Safe error payload returned to clients."""

    code: ErrorCode
    message: str


class ErrorResponse(BaseModel):
    """Wrapper for structured API error responses."""

    error: ErrorDetail


class FrameValidationRequest(BaseModel):
    """Frame message schema aligned with the live WebSocket contract."""

    sequence: int = Field(ge=0)
    timestamp_ms: int = Field(ge=0)
    encoding: Literal["jpeg"] = "jpeg"
    data: str = Field(min_length=1)


class FrameValidationResponse(BaseModel):
    """Result of decoding and validating a single frame."""

    valid: Literal[True] = True
    sequence: int
    timestamp_ms: int
    width: int
    height: int
    channels: int
    color_format: Literal["BGR"] = "BGR"
    size_bytes: int


class VideoValidationResponse(BaseModel):
    """Result of streaming and decoding an uploaded video file."""

    valid: Literal[True] = True
    filename: str
    size_bytes: int
    width: int
    height: int
    fps: float | None
    fps_reliable: bool
    frame_count: int | None
    sampled_frames: int
    duration_seconds: float | None
    temp_cleaned: bool
