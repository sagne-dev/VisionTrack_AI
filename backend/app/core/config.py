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
    confidence_threshold: float = Field(default=0.50, ge=0.05, le=0.95)

    # Upload & processing limits
    max_upload_mb: int = Field(default=100, ge=1, le=2048)
    max_video_seconds: int = Field(default=300, ge=1, le=3600)
    max_video_frames: int = Field(default=9000, ge=1, le=216000)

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


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
