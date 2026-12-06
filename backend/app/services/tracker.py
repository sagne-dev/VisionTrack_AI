"""Per-session Deep SORT multi-object tracking service."""

from __future__ import annotations

import threading
from collections import deque
from dataclasses import dataclass, field

import numpy as np
from deep_sort_realtime.deepsort_tracker import DeepSort

from app.schemas.detection import BoundingBox, Detection


@dataclass(frozen=True, slots=True)
class TrackerConfig:
    """Configuration for an isolated Deep SORT tracker instance."""

    max_age: int = 30
    n_init: int = 3
    max_iou_distance: float = 0.7
    max_cosine_distance: float = 0.2
    embedder: str | None = "mobilenet"
    embedder_gpu: bool = False
    half: bool = False
    bgr: bool = True


@dataclass(frozen=True, slots=True)
class TrackingResult:
    """Output of a single tracking update step."""

    tracks: list[Detection]
    active_confirmed_tracks: int
    tentative_tracks: int
    cumulative_unique_tracks: int
    trails: dict[int, list[tuple[int, int]]] = field(default_factory=dict)


def detections_to_deepsort_input(
    detections: list[Detection],
) -> list[tuple[list[float], float, str]]:
    """Convert normalized Detection objects to deep-sort-realtime input tuples.

    deep-sort-realtime expects: ([left, top, width, height], confidence, class_name).
    """
    raw: list[tuple[list[float], float, str]] = []
    for det in detections:
        width = float(det.bbox.x2 - det.bbox.x1)
        height = float(det.bbox.y2 - det.bbox.y1)
        if width <= 0.0 or height <= 0.0:
            continue
        raw.append(
            (
                [float(det.bbox.x1), float(det.bbox.y1), width, height],
                float(det.confidence),
                det.class_name,
            )
        )
    return raw


class ObjectTracker:
    """Isolated Deep SORT tracker owning state for a single session or video job."""

    def __init__(self, config: TrackerConfig | None = None, max_trail_points: int = 25) -> None:
        self.config = config or TrackerConfig()
        self._max_trail_points = max(2, max_trail_points)
        self._tracker = self._build_tracker()
        self._seen_confirmed_ids: set[int] = set()
        self._trails: dict[int, deque[tuple[int, int]]] = {}
        self._lock = threading.Lock()

    def _build_tracker(self) -> DeepSort:
        gating_only = self.config.embedder is None
        return DeepSort(
            max_age=self.config.max_age,
            n_init=self.config.n_init,
            max_iou_distance=self.config.max_iou_distance,
            max_cosine_distance=self.config.max_cosine_distance,
            gating_only_position=gating_only,
            embedder=self.config.embedder,
            embedder_gpu=self.config.embedder_gpu,
            half=self.config.half,
            bgr=self.config.bgr,
        )

    def reset(self) -> None:
        """Reset all tracker state and clear cumulative IDs and trails."""
        with self._lock:
            self._tracker = self._build_tracker()
            self._seen_confirmed_ids.clear()
            self._trails.clear()

    @property
    def cumulative_unique_tracks(self) -> int:
        """Total distinct confirmed track IDs observed in this session."""
        return len(self._seen_confirmed_ids)

    def update(
        self,
        frame_bgr: np.ndarray,
        detections: list[Detection],
        *,
        include_tentative: bool = False,
    ) -> TrackingResult:
        """Associate detections across consecutive frames and return tracked objects."""
        if frame_bgr is None or frame_bgr.ndim != 3 or frame_bgr.shape[2] != 3:
            raise ValueError("Input frame must be a 3-channel BGR NumPy array.")

        frame_height, frame_width, _ = frame_bgr.shape
        raw_detections = detections_to_deepsort_input(detections)

        with self._lock:
            # When embedder is None, pass unit-norm vectors so cosine distance never divides by zero
            embeds = (
                [
                    np.full(128, 1.0 / np.sqrt(128.0), dtype=np.float32)
                    for _ in raw_detections
                ]
                if self.config.embedder is None
                else None
            )
            raw_tracks = self._tracker.update_tracks(
                raw_detections,
                embeds=embeds,
                frame=frame_bgr,
            )

            tracked: list[Detection] = []
            confirmed_count = 0
            tentative_count = 0

            for trk in raw_tracks:
                if trk.is_deleted():
                    continue

                is_confirmed = bool(trk.is_confirmed())
                time_since_update = int(getattr(trk, "time_since_update", 0))

                if is_confirmed:
                    track_state = "lost" if time_since_update > 0 else "confirmed"
                    confirmed_count += 1
                else:
                    track_state = "tentative"
                    tentative_count += 1
                    if not include_tentative:
                        continue

                # Skip coasting tracks that have not been matched on this frame
                if time_since_update > 0:
                    continue

                ltrb = trk.to_ltrb()
                x1 = max(0, min(frame_width, int(round(float(ltrb[0])))))
                y1 = max(0, min(frame_height, int(round(float(ltrb[1])))))
                x2 = max(0, min(frame_width, int(round(float(ltrb[2])))))
                y2 = max(0, min(frame_height, int(round(float(ltrb[3])))))
                if x2 <= x1 or y2 <= y1:
                    continue

                track_id = int(trk.track_id)
                if is_confirmed:
                    self._seen_confirmed_ids.add(track_id)
                    center = ((x1 + x2) // 2, (y1 + y2) // 2)
                    trail = self._trails.get(track_id)
                    if trail is None:
                        trail = deque(maxlen=self._max_trail_points)
                        self._trails[track_id] = trail
                    trail.append(center)

                det_class = trk.get_det_class() or "object"
                det_conf = trk.get_det_conf()
                confidence = (
                    round(max(0.0, min(1.0, float(det_conf))), 4)
                    if det_conf is not None
                    else 0.0
                )

                tracked.append(
                    Detection(
                        class_id=0,
                        class_name=str(det_class),
                        confidence=confidence,
                        bbox=BoundingBox(x1=x1, y1=y1, x2=x2, y2=y2),
                        track_id=track_id,
                        track_state=track_state,
                    )
                )

            active_ids = {t.track_id for t in tracked if t.track_id is not None}
            stale_ids = [tid for tid in self._trails if tid not in active_ids]
            for tid in stale_ids:
                # Keep trails only for non-deleted tracks; prune deleted ones
                if all(int(trk.track_id) != tid or trk.is_deleted() for trk in raw_tracks):
                    self._trails.pop(tid, None)

            active_trails = {
                tid: list(self._trails[tid])
                for tid in active_ids
                if tid in self._trails and len(self._trails[tid]) >= 2
            }

            return TrackingResult(
                tracks=tracked,
                active_confirmed_tracks=confirmed_count,
                tentative_tracks=tentative_count,
                cumulative_unique_tracks=len(self._seen_confirmed_ids),
                trails=active_trails,
            )


class TrackerSessionManager:
    """Maintains isolated ObjectTracker instances keyed by session or job ID."""

    def __init__(self, default_config: TrackerConfig | None = None) -> None:
        self._default_config = default_config or TrackerConfig()
        self._sessions: dict[str, ObjectTracker] = {}
        self._lock = threading.Lock()

    def create_session(self, session_id: str) -> ObjectTracker:
        """Create (or replace) an isolated tracker for a session or video job."""
        with self._lock:
            existing = self._sessions.pop(session_id, None)
            if existing is not None:
                existing.reset()
            tracker = ObjectTracker(config=self._default_config)
            self._sessions[session_id] = tracker
            return tracker

    def get_session(self, session_id: str) -> ObjectTracker | None:
        """Return the tracker for session_id, or None if not found."""
        with self._lock:
            return self._sessions.get(session_id)

    def close_session(self, session_id: str) -> bool:
        """Reset and remove the tracker for session_id."""
        with self._lock:
            tracker = self._sessions.pop(session_id, None)
        if tracker is None:
            return False
        tracker.reset()
        return True

    @property
    def active_session_count(self) -> int:
        """Return number of currently active tracker sessions."""
        with self._lock:
            return len(self._sessions)
