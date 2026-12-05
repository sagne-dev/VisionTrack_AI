"""FastAPI application entry point for VisionTrack AI."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.detect import router as detect_router
from app.api.routes.health import router as health_router
from app.api.routes.media import router as media_router
from app.core.config import Settings, get_settings
from app.services.detector import DetectionService


def create_app(
    settings: Settings | None = None,
    detector: DetectionService | None = None,
) -> FastAPI:
    """Create and configure the FastAPI application."""
    resolved_settings = settings or get_settings()

    app = FastAPI(
        title=resolved_settings.app_name,
        version=resolved_settings.app_version,
    )

    app.state.detector = detector or DetectionService(
        model_path=resolved_settings.model_path,
        default_confidence=resolved_settings.confidence_threshold,
        imgsz=resolved_settings.yolo_imgsz,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    app.include_router(health_router)
    app.include_router(media_router)
    app.include_router(detect_router)
    return app


app = create_app()
