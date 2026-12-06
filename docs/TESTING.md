# Testing Strategy

## Backend unit tests

Test:
- Detection result normalization.
- Bounding-box coordinate conversion.
- Confidence filtering.
- Class filtering.
- Invalid frame handling.
- Tracker state reset.
- Session isolation.
- Video metadata validation.
- Temporary file cleanup.

Mock model inference in ordinary unit tests so the test suite does not require downloading model weights.

## API tests

Use FastAPI's test client or HTTPX to test:
- Health endpoint.
- Safe public configuration.
- Invalid uploads.
- Oversized uploads.
- Unsupported/corrupt media.
- Job status transitions.
- Download before completion.
- Unknown job IDs.

## WebSocket tests

Test:
- Valid frame message.
- Invalid payload.
- Oversized frame.
- Disconnect cleanup.
- Tracker isolation between clients.
- Stale sequence handling.
- Processing overload behavior.

## Frontend tests

Test:
- Start/stop camera state.
- Permission denied state.
- Camera unavailable state.
- WebSocket connected/disconnected states.
- Upload validation feedback.
- Progress display.
- Empty analytics state.
- Error messages.
- Accessible controls.

## Manual acceptance tests

1. Start the app locally.
2. Open live mode and grant camera permission.
3. Confirm detections appear over the live image.
4. Confirm track IDs persist in ordinary motion.
5. Stop the camera and verify cleanup.
6. Upload a permitted test video.
7. Confirm processing progress.
8. Download and play the annotated output.
9. Try an invalid file and an oversized file.
10. Confirm errors are understandable and no temporary files are left behind.

## Reporting

For each test run, record the command, date, environment, pass/fail result, and relevant output. Never report tests as passing unless they were run.

### Recorded Test & CPU Benchmark Run (2026-12-06)

- **Environment:** Windows 11 (64-bit), CPU-only (`cuda: False`), Python `3.13.12`, `torch==2.15.0+cpu`, `ultralytics==8.4.227`, `deep-sort-realtime==1.3.2`, `opencv-python==5.1.0.95`, Node `v24.18.1`.
- **Backend unit/API/WS suite:** `backend\.venv\Scripts\python.exe -m pytest -v -m "not integration" tests` → **26 passed, 1 deselected** (`4.40s`).
- **Backend real-model integration test:** `backend\.venv\Scripts\python.exe -m pytest -v -m integration tests` → **1 passed, 26 deselected** (`11.97s`).
- **Frontend lint/tests/build:** `npm run lint` (`0 errors, 5 warnings`), `npm test` (**6 passed** in `3.20s`), `npm run build` (**passed** in `1.68s`).
- **CPU pipeline benchmark (`scripts/benchmark_cpu.py`, 640×480 JPEG, 15 frames, `embedder=None`):**
  - `YOLO_IMGSZ=640`: Decode `2.55 ms` · YOLO `187.48 ms` · Deep SORT `0.10 ms` · Render+Encode `2.35 ms` · Total `192.48 ms` (**~5.20 FPS**).
  - `YOLO_IMGSZ=320`: Decode `1.99 ms` · YOLO `75.04 ms` · Deep SORT `0.10 ms` · Render+Encode `2.30 ms` · Total `79.42 ms` (**~12.59 FPS**).
- **Bottleneck & Optimization:** YOLO CPU inference accounts for >94% of total per-frame latency. Reducing `YOLO_IMGSZ` from `640` to `320` more than doubles CPU throughput (`5.20` → `12.59` FPS), and the single-slot bounded WebSocket queue (`maxsize=1`) prevents latency buildup under CPU load.

### Verified Test & CPU Benchmark Record (2026-12-06)

- **Environment:** Windows 11 (64-bit), Intel64 Family 6 Model 142 Stepping 12 (CPU-only, no CUDA), Python `3.13.12`, PyTorch `2.15.0+cpu`, Ultralytics `8.4.227`, `deep-sort-realtime==1.3.2`, OpenCV `5.1.0.95`, Node `v24.18.1`.
- **Backend unit/API/WebSocket suite:** `backend\.venv\Scripts\python.exe -m pytest -v -m "not integration" tests` → **26 passed, 1 deselected** (`4.40s`).
- **Frontend tests & build:** `npm run lint` (0 errors, 5 React Compiler warnings), `npm test` (6 passed), `npm run build` (passed).
- **CPU stage benchmark (`scripts/benchmark_cpu.py`, `yolo11n.pt`, 640×480 JPEG, `n=15`, `embedder=None`):**
  - `imgsz=640`: Decode `2.55 ms`, YOLO inference `187.48 ms`, Deep SORT `0.10 ms`, Render+Encode `2.35 ms`, Total `192.48 ms` (**5.20 FPS**).
  - `imgsz=320`: Decode `1.99 ms`, YOLO inference `75.04 ms`, Deep SORT `0.10 ms`, Render+Encode `2.30 ms`, Total `79.42 ms` (**12.59 FPS**).
- **Bottleneck & limitation:** YOLO CPU inference accounts for >94% of total per-frame latency. Reducing `YOLO_IMGSZ` from `640` to `320` increases single-stream CPU throughput from 5.20 FPS to 12.59 FPS. Live WebSocket mode uses a single-slot bounded queue (`maxsize=1`) to drop stale frames rather than accumulating latency.
