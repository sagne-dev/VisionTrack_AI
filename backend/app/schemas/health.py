"""Pydantic schemas for health and public configuration endpoints."""

from typing import Literal
from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Service health response."""

    status: Literal["ok"]
    service: str
    version: str


class PublicConfigResponse(BaseModel):
    """Safe client-visible configuration. Never includes secrets or server paths."""

    app_name: str
    app_version: str
    default_confidence_threshold: float
    max_upload_mb: int
    max_video_seconds: int
    max_video_frames: int
    max_frame_bytes: int
    max_live_fps: int
    supported_video_extensions: list[str]
