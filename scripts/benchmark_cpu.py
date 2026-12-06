"""CPU benchmark script profiling frame decode, YOLO inference, Deep SORT tracking, and rendering."""

from __future__ import annotations

import base64
import platform
import statistics
import sys
import time
from pathlib import Path

import cv2
import numpy as np

REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.detector import DetectionService  # noqa: E402
from app.services.frame_decoder import decode_base64_frame  # noqa: E402
from app.services.renderer import annotate_frame, encode_jpeg_base64  # noqa: E402
from app.services.tracker import ObjectTracker, TrackerConfig  # noqa: E402


def _make_sample_jpeg_b64(width: int = 640, height: int = 480) -> str:
    img = np.zeros((height, width, 3), dtype=np.uint8)
    cv2.rectangle(img, (80, 100), (240, 420), (200, 180, 160), -1)
    cv2.rectangle(img, (340, 140), (540, 380), (100, 160, 220), -1)
    ok, encoded = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
    if not ok:
        raise RuntimeError("Failed to encode sample frame.")
    return base64.b64encode(encoded.tobytes()).decode("ascii")


def benchmark(imgsz: int = 640, iterations: int = 15) -> None:
    detector = DetectionService(model_path="yolo11n.pt", default_confidence=0.5, imgsz=imgsz)
    tracker = ObjectTracker(config=TrackerConfig(n_init=1, max_age=30, embedder=None))
    sample_b64 = _make_sample_jpeg_b64(640, 480)

    # Warmup (includes model load)
    load_start = time.perf_counter()
    detector.load()
    load_ms = (time.perf_counter() - load_start) * 1000.0
    warmup_frame = decode_base64_frame(
        data=sample_b64,
        sequence=0,
        timestamp_ms=0,
        encoding="jpeg",
        max_frame_bytes=2_000_000,
        max_width=1920,
        max_height=1080,
    )
    detector.detect(warmup_frame.image)

    decode_times: list[float] = []
    infer_times: list[float] = []
    track_times: list[float] = []
    render_times: list[float] = []
    total_times: list[float] = []

    for i in range(1, iterations + 1):
        t0 = time.perf_counter()
        decoded = decode_base64_frame(
            data=sample_b64,
            sequence=i,
            timestamp_ms=i * 100,
            encoding="jpeg",
            max_frame_bytes=2_000_000,
            max_width=1920,
            max_height=1080,
        )
        t1 = time.perf_counter()
        detections, _ = detector.detect(decoded.image)
        t2 = time.perf_counter()
        tracking_res = tracker.update(decoded.image, detections)
        t3 = time.perf_counter()
        annotated = annotate_frame(decoded.image, tracking_res.tracks)
        _ = encode_jpeg_base64(annotated)
        t4 = time.perf_counter()

        decode_times.append((t1 - t0) * 1000.0)
        infer_times.append((t2 - t1) * 1000.0)
        track_times.append((t3 - t2) * 1000.0)
        render_times.append((t4 - t3) * 1000.0)
        total_times.append((t4 - t0) * 1000.0)

    mean_total = statistics.mean(total_times)
    fps = 1000.0 / mean_total if mean_total > 0 else 0.0

    print(f"=== CPU Benchmark (imgsz={imgsz}, frame=640x480, n={iterations}) ===")
    print(f"OS: {platform.system()} {platform.release()} | Python: {platform.python_version()}")
    print(f"Model load time: {load_ms:.1f} ms")
    print(f"Decode JPEG mean:   {statistics.mean(decode_times):.2f} ms")
    print(f"YOLO infer mean:    {statistics.mean(infer_times):.2f} ms")
    print(f"Deep SORT mean:     {statistics.mean(track_times):.2f} ms")
    print(f"Render+Encode mean: {statistics.mean(render_times):.2f} ms")
    print(f"Total frame mean:   {mean_total:.2f} ms (max {max(total_times):.2f} ms)")
    print(f"Single-stream FPS:  {fps:.2f} FPS")


if __name__ == "__main__":
    benchmark(imgsz=640, iterations=15)
    benchmark(imgsz=320, iterations=15)
