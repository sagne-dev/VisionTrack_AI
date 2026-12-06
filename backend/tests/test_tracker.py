"""Unit tests for Phase 4 Deep SORT tracking, occlusion handling, and session isolation."""

from __future__ import annotations

import numpy as np

from app.schemas.detection import BoundingBox, Detection
from app.services.tracker import (
    ObjectTracker,
    TrackerConfig,
    TrackerSessionManager,
    detections_to_deepsort_input,
)


def _det(x1: int, y1: int, x2: int, y2: int, cls_name: str = "person", conf: float = 0.9) -> Detection:
    return Detection(
        class_id=0,
        class_name=cls_name,
        confidence=conf,
        bbox=BoundingBox(x1=x1, y1=y1, x2=x2, y2=y2),
    )


def test_detections_to_deepsort_input_converts_xyxy_to_ltwh() -> None:
    raw = detections_to_deepsort_input(
        [
            _det(10, 20, 60, 100, "person", 0.85),
            _det(50, 50, 50, 80, "car", 0.9),  # degenerate width=0
        ]
    )
    assert len(raw) == 1
    ltwh, conf, cls_name = raw[0]
    assert ltwh == [10.0, 20.0, 50.0, 80.0]
    assert conf == 0.85
    assert cls_name == "person"


def test_tracker_persists_ids_across_multiple_moving_objects() -> None:
    tracker = ObjectTracker(
        config=TrackerConfig(n_init=2, max_age=5, embedder=None)
    )
    frame = np.zeros((240, 320, 3), dtype=np.uint8)

    # Frame 1 & 2: two objects appear and move slightly; after n_init=2 they confirm
    for step in range(4):
        dets = [
            _det(20 + step * 4, 30, 60 + step * 4, 90, "person", 0.92),
            _det(180 + step * 3, 100, 240 + step * 3, 150, "car", 0.88),
        ]
        result = tracker.update(frame, dets)

    assert result.active_confirmed_tracks == 2
    assert result.cumulative_unique_tracks == 2
    assert len(result.tracks) == 2

    ids_frame4 = {t.class_name: t.track_id for t in result.tracks}

    # Frame 5: continued motion keeps the exact same track IDs
    result_next = tracker.update(
        frame,
        [
            _det(36, 30, 76, 90, "person", 0.91),
            _det(192, 100, 252, 150, "car", 0.89),
        ],
    )
    ids_frame5 = {t.class_name: t.track_id for t in result_next.tracks}
    assert ids_frame5 == ids_frame4
    assert len(result_next.trails) == 2
    for points in result_next.trails.values():
        assert len(points) >= 2


def test_tracker_survives_brief_occlusion_and_resets_cleanly() -> None:
    tracker = ObjectTracker(
        config=TrackerConfig(n_init=2, max_age=5, embedder=None)
    )
    frame = np.zeros((240, 320, 3), dtype=np.uint8)

    # Confirm track on frames 1-3
    for step in range(3):
        res = tracker.update(frame, [_det(40 + step * 2, 40, 90 + step * 2, 110, "person", 0.9)])
    assert len(res.tracks) == 1
    original_id = res.tracks[0].track_id

    # Brief occlusion: 2 frames with no detections
    occ1 = tracker.update(frame, [])
    occ2 = tracker.update(frame, [])
    assert occ1.tracks == []
    assert occ2.tracks == []

    # Reappears nearby -> retains same track_id
    reappear = tracker.update(frame, [_det(46, 40, 96, 110, "person", 0.9)])
    assert len(reappear.tracks) == 1
    assert reappear.tracks[0].track_id == original_id

    # Reset clears state and cumulative IDs
    tracker.reset()
    assert tracker.cumulative_unique_tracks == 0
    after_reset = tracker.update(frame, [_det(46, 40, 96, 110, "person", 0.9)])
    assert after_reset.active_confirmed_tracks == 0
    assert after_reset.tentative_tracks == 1


def test_session_manager_isolates_concurrent_trackers() -> None:
    manager = TrackerSessionManager(
        default_config=TrackerConfig(n_init=1, max_age=5, embedder=None)
    )
    frame = np.zeros((240, 320, 3), dtype=np.uint8)

    tracker_a = manager.create_session("session-a")
    tracker_b = manager.create_session("session-b")
    assert manager.active_session_count == 2
    assert tracker_a is not tracker_b

    for _ in range(2):
        res_a = tracker_a.update(
            frame, [_det(10, 10, 50, 50, "person"), _det(100, 10, 140, 50, "car")]
        )
        res_b = tracker_b.update(frame, [_det(20, 20, 60, 60, "dog")])

    assert res_a.active_confirmed_tracks == 2
    assert res_b.active_confirmed_tracks == 1

    assert manager.close_session("session-a") is True
    assert manager.active_session_count == 1
    assert manager.get_session("session-a") is None
    assert manager.get_session("session-b") is tracker_b
    assert manager.close_session("non-existent") is False
