"""YOLO object detection service independent of API transport."""

from __future__ import annotations

import threading
import time
from collections import Counter
from typing import Any, Callable

import numpy as np

from app.schemas.detection import BoundingBox, Detection


def _clamp_box(
    coords: tuple[float, float, float, float],
    frame_width: int,
    frame_height: int,
) -> BoundingBox | None:
    """Clamp xyxy float coordinates to integer frame bounds; return None if degenerate."""
    raw_x1, raw_y1, raw_x2, raw_y2 = coords
    x1 = max(0, min(frame_width, int(round(raw_x1))))
    y1 = max(0, min(frame_height, int(round(raw_y1))))
    x2 = max(0, min(frame_width, int(round(raw_x2))))
    y2 = max(0, min(frame_height, int(round(raw_y2))))
    if x2 <= x1 or y2 <= y1:
        return None
    return BoundingBox(x1=x1, y1=y1, x2=x2, y2=y2)


def count_detections_by_class(detections: list[Detection]) -> dict[str, int]:
    """Return sorted object counts grouped by class_name."""
    counts = Counter(det.class_name for det in detections)
    return dict(sorted(counts.items()))


class DetectionService:
    """Manages a single loaded YOLO model instance and normalizes predictions."""

    def __init__(
        self,
        *,
        model_path: str = "yolo11n.pt",
        default_confidence: float = 0.50,
        imgsz: int = 640,
        model_loader: Callable[[str], Any] | None = None,
    ) -> None:
        self.model_path = model_path
        self.default_confidence = default_confidence
        self.imgsz = imgsz
        self._model_loader = model_loader
        self._model: Any = None
        self._lock = threading.Lock()

    @property
    def is_loaded(self) -> bool:
        """Return True if the model has been loaded into memory."""
        return self._model is not None

    def load(self) -> None:
        """Load the YOLO model once in a thread-safe manner."""
        if self._model is not None:
            return
        with self._lock:
            if self._model is not None:
                return
            if self._model_loader is not None:
                self._model = self._model_loader(self.model_path)
            else:
                from ultralytics import YOLO

                self._model = YOLO(self.model_path)

    def get_class_names(self) -> list[str]:
        """Return known class names from the loaded model, if available."""
        if self._model is None:
            return []
        names = getattr(self._model, "names", None)
        if isinstance(names, dict):
            return [str(names[k]) for k in sorted(names.keys())]
        if isinstance(names, list):
            return [str(n) for n in names]
        return []

    def detect(
        self,
        frame_bgr: np.ndarray,
        *,
        confidence_threshold: float | None = None,
        class_filter: list[str] | None = None,
    ) -> tuple[list[Detection], float]:
        """Run object detection on a BGR uint8 frame and return normalized detections + ms."""
        if frame_bgr is None or frame_bgr.ndim != 3 or frame_bgr.shape[2] != 3:
            raise ValueError("Input frame must be a 3-channel BGR NumPy array.")

        self.load()

        threshold = (
            confidence_threshold
            if confidence_threshold is not None
            else self.default_confidence
        )
        normalized_filter: set[str] | None = None
        if class_filter:
            cleaned = {c.strip().lower() for c in class_filter if c.strip()}
            if cleaned:
                normalized_filter = cleaned

        frame_height, frame_width, _ = frame_bgr.shape

        start = time.perf_counter()
        results = self._model.predict(
            source=frame_bgr,
            conf=threshold,
            imgsz=self.imgsz,
            verbose=False,
        )
        inference_ms = round((time.perf_counter() - start) * 1000.0, 2)

        detections: list[Detection] = []
        if not results:
            return detections, inference_ms

        result = results[0]
        boxes = getattr(result, "boxes", None)
        if boxes is None or len(boxes) == 0:
            return detections, inference_ms

        names_map = getattr(result, "names", None) or getattr(self._model, "names", {}) or {}

        xyxy_list = boxes.xyxy.tolist()
        conf_list = boxes.conf.tolist()
        cls_list = boxes.cls.tolist()

        for coords, raw_conf, raw_cls in zip(xyxy_list, conf_list, cls_list):
            conf = float(raw_conf)
            if conf < threshold:
                continue

            class_id = int(raw_cls)
            if isinstance(names_map, dict):
                class_name = str(names_map.get(class_id, f"class_{class_id}"))
            elif isinstance(names_map, list) and 0 <= class_id < len(names_map):
                class_name = str(names_map[class_id])
            else:
                class_name = f"class_{class_id}"

            if normalized_filter is not None and class_name.lower() not in normalized_filter:
                continue

            bbox = _clamp_box(
                (float(coords[0]), float(coords[1]), float(coords[2]), float(coords[3])),
                frame_width=frame_width,
                frame_height=frame_height,
            )
            if bbox is None:
                continue

            detections.append(
                Detection(
                    class_id=class_id,
                    class_name=class_name,
                    confidence=round(conf, 4),
                    bbox=bbox,
                )
            )

        return detections, inference_ms
