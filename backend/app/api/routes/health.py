"""Health and public configuration API routes."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse, PublicConfigResponse

router = APIRouter(prefix="/api", tags=["system"])

SUPPORTED_VIDEO_EXTENSIONS = [".mp4", ".mov", ".avi", ".mkv", ".webm"]


@router.get("/health", response_model=HealthResponse)
def get_health(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return service health status."""
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
    )


@router.get("/config", response_model=PublicConfigResponse)
def get_public_config(settings: Settings = Depends(get_settings)) -> PublicConfigResponse:
    """Return safe public configuration for the frontend."""
    return PublicConfigResponse(
        app_name=settings.app_name,
        app_version=settings.app_version,
        default_confidence_threshold=settings.confidence_threshold,
        max_upload_mb=settings.max_upload_mb,
        max_video_seconds=settings.max_video_seconds,
        max_video_frames=settings.max_video_frames,
        max_frame_bytes=settings.max_frame_bytes,
        max_live_fps=settings.max_live_fps,
        supported_video_extensions=SUPPORTED_VIDEO_EXTENSIONS,
    )
