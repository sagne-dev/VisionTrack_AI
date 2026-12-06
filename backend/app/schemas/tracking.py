"""Schemas for Deep SORT multi-object tracking output."""

from typing import Literal
from pydantic import BaseModel, Field

from app.schemas.detection import BoundingBox

TrackState = Literal["tentative", "confirmed", "lost"]


class TrackedObject(BaseModel):
    """Single tracked object with temporary session-scoped track_id."""

    track_id: int = Field(ge=0)
    class_id: int | None = None
    class_name: str
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    bbox: BoundingBox
    track_state: TrackState


class TrackingSummary(BaseModel):
    """Per-frame tracking output and session counters."""

    tracks: list[TrackedObject]
    active_tracks: int = Field(ge=0)
    tentative_tracks: int = Field(ge=0)
    lost_tracks: int = Field(ge=0)
    cumulative_unique_tracks: int = Field(ge=0)
