"""Pydantic schemas for the Phase 5 live WebSocket (/ws/live) contract."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

from app.schemas.detection import Detection


class LiveFrameMessage(BaseModel):
    """Inbound browser frame message over WS /ws/live."""

    type: Literal["frame"]
    sequence: int = Field(ge=0)
    timestamp_ms: int = Field(ge=0)
    encoding: Literal["jpeg"] = "jpeg"
    data: str = Field(min_length=1)
    confidence_threshold: float | None = Field(default=None, ge=0.05, le=0.95)
    class_filter: list[str] | None = None


class LiveConfigMessage(BaseModel):
    """Inbound session configuration update over WS /ws/live."""

    type: Literal["config"]
    confidence_threshold: float | None = Field(default=None, ge=0.05, le=0.95)
    class_filter: list[str] | None = None
    show_trails: bool | None = None


class LiveMetrics(BaseModel):
    """Measured live processing metrics for a single processed frame."""

    fps: float = Field(ge=0.0)
    inference_ms: float = Field(ge=0.0)
    tracking_ms: float = Field(ge=0.0)
    total_ms: float = Field(ge=0.0)
    active_tracks: int = Field(ge=0)
    cumulative_tracks: int = Field(ge=0)
    dropped_frames: int = Field(ge=0)


class LiveResultMessage(BaseModel):
    """Outbound annotated frame, tracks, and metrics over WS /ws/live."""

    type: Literal["result"] = "result"
    sequence: int
    timestamp_ms: int
    width: int
    height: int
    annotated_frame: str
    metrics: LiveMetrics
    detections: list[Detection]
    class_counts: dict[str, int]


class LiveConfigAckMessage(BaseModel):
    """Acknowledgement of updated live session settings."""

    type: Literal["config_ack"] = "config_ack"
    confidence_threshold: float
    class_filter: list[str]
    show_trails: bool = False


class LiveSkippedMessage(BaseModel):
    """Notification that a frame was skipped due to stale sequence or backpressure."""

    type: Literal["skipped"] = "skipped"
    sequence: int
    reason: Literal["stale_sequence", "queue_full"]


class LiveErrorMessage(BaseModel):
    """Safe error message over WS /ws/live without stack traces or internal paths."""

    type: Literal["error"] = "error"
    code: str
    message: str
    sequence: int | None = None
