"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    """Validated backend configuration."""

    model_config = SettingsConfigDict(
        env_file=(str(REPO_ROOT / ".env"), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "VisionTrack AI"
    app_version: str = "0.1.0"

    # Model & inference settings (kept private on the backend)
    model_path: str = "yolo11n.pt"
    yolo_imgsz: int = Field(default=640, ge=160, le=1280)
    confidence_threshold: float = Field(default=0.50, ge=0.05, le=0.95)

    # Deep SORT tracker settings
    tracker_max_age: int = Field(default=30, ge=1, le=300)
    tracker_n_init: int = Field(default=3, ge=1, le=20)
    tracker_max_iou_distance: float = Field(default=0.7, ge=0.1, le=1.0)
    tracker_embedder: str | None = "mobilenet"
    tracker_embedder_gpu: bool = False

    # Deep SORT tracking settings
    tracker_max_age: int = Field(default=30, ge=1, le=300)
    tracker_n_init: int = Field(default=3, ge=1, le=20)
    tracker_max_iou_distance: float = Field(default=0.7, ge=0.1, le=1.0)
    tracker_embedder: str = "mobilenet"

    # Upload & processing limits
    max_upload_mb: int = Field(default=100, ge=1, le=2048)
    max_video_seconds: int = Field(default=300, ge=1, le=3600)
    max_video_frames: int = Field(default=9000, ge=1, le=216000)
    upload_chunk_bytes: int = Field(default=1_048_576, ge=65536, le=8_388_608)

    # Live frame limits
    max_frame_bytes: int = Field(default=1_048_576, ge=1024, le=10_485_760)
    max_frame_width: int = Field(default=1920, ge=64, le=3840)
    max_frame_height: int = Field(default=1080, ge=64, le=2160)
    max_live_fps: int = Field(default=15, ge=1, le=60)

    # CORS & storage
    frontend_origins: str = "http://localhost:5173"
    temp_media_dir: str = "./tmp_media"
    job_retention_minutes: int = Field(default=30, ge=1, le=1440)

    @field_validator("frontend_origins")
    @classmethod
    def validate_frontend_origins(cls, value: str) -> str:
        origins = [item.strip() for item in value.split(",") if item.strip()]
        if not origins:
            raise ValueError("FRONTEND_ORIGINS must contain at least one origin.")
        if "*" in origins:
            raise ValueError("Wildcard '*' is not allowed in FRONTEND_ORIGINS.")
        return ",".join(origins)

    @property
    def cors_origins(self) -> list[str]:
        """Return parsed list of allowed CORS origins."""
        return [item.strip() for item in self.frontend_origins.split(",") if item.strip()]

    @property
    def max_upload_bytes(self) -> int:
        """Return maximum upload size in bytes."""
        return self.max_upload_mb * 1024 * 1024

    @property
    def resolved_temp_media_dir(self) -> Path:
        """Return resolved Path for temporary media storage."""
        path = Path(self.temp_media_dir)
        if not path.is_absolute():
            path = (REPO_ROOT / path).resolve()
        return path


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
