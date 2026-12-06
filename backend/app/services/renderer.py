"""Frame annotation renderer for detections and tracks."""

from __future__ import annotations

import base64

import cv2
import numpy as np

from app.schemas.detection import Detection

PALETTE = [
    (235, 206, 135),  # cyan-ish BGR
    (120, 220, 90),   # green
    (90, 170, 255),   # amber
    (220, 130, 240),  # magenta
    (255, 165, 90),   # blue
]


def _color_for_id(identifier: int) -> tuple[int, int, int]:
    return PALETTE[identifier % len(PALETTE)]


def annotate_frame(
    frame_bgr: np.ndarray,
    detections: list[Detection],
    trails: dict[int, list[tuple[int, int]]] | None = None,
) -> np.ndarray:
    """Draw bounding boxes, labels, confidence, optional track IDs, and optional trails."""
    annotated = frame_bgr.copy()
    height, width, _ = annotated.shape

    if trails:
        for track_id, points in trails.items():
            if len(points) < 2:
                continue
            color = _color_for_id(track_id)
            clamped = np.array(
                [
                    [max(0, min(width - 1, px)), max(0, min(height - 1, py))]
                    for px, py in points
                ],
                dtype=np.int32,
            ).reshape((-1, 1, 2))
            cv2.polylines(annotated, [clamped], isClosed=False, color=color, thickness=2)

    for det in detections:
        x1 = max(0, min(width - 1, det.bbox.x1))
        y1 = max(0, min(height - 1, det.bbox.y1))
        x2 = max(0, min(width - 1, det.bbox.x2))
        y2 = max(0, min(height - 1, det.bbox.y2))
        if x2 <= x1 or y2 <= y1:
            continue

        color_key = det.track_id if det.track_id is not None else det.class_id
        color = _color_for_id(color_key)

        cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)

        label_parts = []
        if det.track_id is not None:
            label_parts.append(f"#{det.track_id}")
        label_parts.append(det.class_name)
        label_parts.append(f"{det.confidence:.2f}")
        label = " ".join(label_parts)

        (text_w, text_h), baseline = cv2.getTextSize(
            label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1
        )
        label_top = max(0, y1 - text_h - baseline - 6)
        label_bottom = label_top + text_h + baseline + 6
        label_right = min(width - 1, x1 + text_w + 8)

        cv2.rectangle(annotated, (x1, label_top), (label_right, label_bottom), color, -1)
        cv2.putText(
            annotated,
            label,
            (x1 + 4, label_bottom - baseline - 3),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5,
            (15, 23, 42),
            1,
            cv2.LINE_AA,
        )

    return annotated


def encode_jpeg_base64(frame_bgr: np.ndarray, quality: int = 80) -> str:
    """Encode a BGR frame to a base64 JPEG string."""
    ok, encoded = cv2.imencode(".jpg", frame_bgr, [int(cv2.IMWRITE_JPEG_QUALITY), quality])
    if not ok:
        raise ValueError("Failed to encode annotated frame as JPEG.")
    return base64.b64encode(encoded.tobytes()).decode("ascii")
