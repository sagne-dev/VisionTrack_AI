"""FastAPI application entry point for VisionTrack AI."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.detect import router as detect_router
from app.api.routes.health import router as health_router
from app.api.routes.live import router as live_router
from app.api.routes.media import router as media_router
from app.api.routes.video_jobs import router as video_jobs_router
from app.core.config import Settings, get_settings
from app.services.detector import DetectionService
from app.services.tracker import TrackerConfig, TrackerSessionManager
from app.services.video_processor import VideoJobManager


def create_app(
    settings: Settings | None = None,
    detector: DetectionService | None = None,
    tracker_sessions: TrackerSessionManager | None = None,
    video_jobs: VideoJobManager | None = None,
) -> FastAPI:
    """Create and configure the FastAPI application."""
    resolved_settings = settings or get_settings()

    app = FastAPI(
        title=resolved_settings.app_name,
        version=resolved_settings.app_version,
    )

    app.state.settings = resolved_settings
    resolved_detector = detector or DetectionService(
        model_path=resolved_settings.model_path,
        default_confidence=resolved_settings.confidence_threshold,
        imgsz=resolved_settings.yolo_imgsz,
    )
    resolved_tracker_config = TrackerConfig(
        max_age=resolved_settings.tracker_max_age,
        n_init=resolved_settings.tracker_n_init,
        max_iou_distance=resolved_settings.tracker_max_iou_distance,
        embedder=resolved_settings.tracker_embedder,
        embedder_gpu=resolved_settings.tracker_embedder_gpu,
    )

    app.state.detector = resolved_detector
    app.state.tracker_sessions = tracker_sessions or TrackerSessionManager(
        default_config=resolved_tracker_config
    )
    app.state.video_jobs = video_jobs or VideoJobManager(
        detector=resolved_detector,
        tracker_config=resolved_tracker_config,
        temp_dir=resolved_settings.resolved_temp_media_dir,
        retention_minutes=resolved_settings.job_retention_minutes,
        max_seconds=resolved_settings.max_video_seconds,
        max_frames=resolved_settings.max_video_frames,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "X-Job-Token"],
    )

    app.include_router(health_router)
    app.include_router(media_router)
    app.include_router(detect_router)
    app.include_router(live_router)
    app.include_router(video_jobs_router)
    return app


app = create_app()
