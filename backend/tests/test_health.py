"""Tests for health, public config, CORS, and settings validation."""

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def client() -> TestClient:
    settings = Settings(frontend_origins="http://localhost:5173")
    app = create_app(settings=settings)
    return TestClient(app)


def test_health_endpoint(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "VisionTrack AI"
    assert "version" in data


def test_public_config_hides_private_settings(client: TestClient) -> None:
    response = client.get("/api/config")
    assert response.status_code == 200
    data = response.json()
    assert data["max_upload_mb"] == 100
    assert data["default_confidence_threshold"] == pytest.approx(0.50)
    assert isinstance(data["supported_video_extensions"], list)
    assert "model_path" not in data
    assert "temp_media_dir" not in data
    assert "frontend_origins" not in data


def test_cors_allows_configured_origin_and_blocks_unknown(client: TestClient) -> None:
    allowed = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"

    blocked = client.get("/api/health", headers={"Origin": "https://untrusted.example.com"})
    assert "access-control-allow-origin" not in blocked.headers


def test_settings_rejects_wildcard_cors() -> None:
    with pytest.raises(ValidationError):
        Settings(frontend_origins="*")


def test_settings_rejects_out_of_range_confidence() -> None:
    with pytest.raises(ValidationError):
        Settings(confidence_threshold=1.5)
