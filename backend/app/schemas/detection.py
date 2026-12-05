"""Pydantic schemas for object detection results and endpoints."""

from typing import Literal
from pydantic import BaseModel, Field


class BoundingBox(BaseModel):
    """Absolute pixel bounding box relative to the decoded frame (origin at top-left)."""

    x1: int = Field(ge=0)
    y1: int = Field(ge=0)
    x2: int = Field(ge=0)
    y2: int = Field(ge=0)


class Detection(BaseModel):
    """Structured object detection (with optional temporary tracking fields)."""

    class_id: int = Field(ge=0)
    class_name: str
    confidence: float = Field(ge=0.0, le=1.0)
    bbox: BoundingBox
    track_id: int | None = None
    track_state: str | None = None


class DetectionFrameRequest(BaseModel):
    """Request payload for single-frame detection."""

    sequence: int = Field(ge=0)
    timestamp_ms: int = Field(ge=0)
    encoding: Literal["jpeg"] = "jpeg"
    data: str = Field(min_length=1)
    confidence_threshold: float | None = Field(default=None, ge=0.05, le=0.95)
    class_filter: list[str] | None = None
    include_annotated_frame: bool = True


class DetectionFrameResponse(BaseModel):
    """Response payload for single-frame detection."""

    sequence: int
    timestamp_ms: int
    width: int
    height: int
    inference_ms: float
    detections: list[Detection]
    class_counts: dict[str, int]
    annotated_frame: str | None = None
