# Architecture

## Overview

VisionTrack AI uses a browser frontend and Python backend. The browser handles user interaction and webcam permission. The backend performs inference, tracking, annotation, and uploaded-video processing.

## Components

### Frontend
- React/TypeScript dashboard.
- Camera capture using browser media APIs after explicit user action.
- WebSocket client for live frames.
- REST client for video jobs and health checks.
- Canvas or image element for rendering annotated output.
- Analytics components driven by backend responses.

### FastAPI backend
- REST routes for health/config (`health.py`), frame/video validation (`media.py`), single-frame detection (`detect.py`), and video jobs/downloads (`video_jobs.py`).
- WebSocket route (`live.py`, `WS /ws/live`) with origin checks, payload size limits, and a single-slot bounded `asyncio.Queue(maxsize=1)` (latest-frame-wins backpressure).
- CPU-bound inference/tracking/rendering offloaded to worker threads via `run_in_threadpool`.
- Session and job lifecycle management (`TrackerSessionManager` and `VideoJobManager`).

### Detection service (`backend/app/services/detector.py`)
- Loads a configured pretrained YOLO checkpoint (`MODEL_PATH`, default `yolo11n.pt`) once per worker under a thread lock.
- Performs inference on BGR `uint8` NumPy frames (`YOLO_IMGSZ`, default `640`).
- Normalizes detections into `Detection` schemas with clamped top-left pixel `BoundingBox` coordinates.
- Applies confidence threshold and case-insensitive class filters.

### Tracking service (`backend/app/services/tracker.py`)
- Owns one isolated `ObjectTracker` (`deep-sort-realtime`) per live WebSocket session or video job.
- Converts `[x1, y1, x2, y2]` detections to `([left, top, width, height], confidence, class_name)` tuples.
- Returns temporary `track_id`s, `track_state` (`confirmed`, `tentative`, `lost`), cumulative unique track counts, and bounded trajectory trails (`deque(maxlen=25)`).
- Resets and releases state at session/job end.

### Video & storage services (`frame_decoder.py`, `temp_storage.py`, `video_validator.py`, `video_processor.py`, `renderer.py`)
- Decode base64 JPEG frames and stream uploaded videos to disk in chunks while enforcing `MAX_UPLOAD_MB`.
- Validate multi-frame OpenCV decodability beyond frame 1.
- Process uploaded videos sequentially and write annotated `.mp4` (`mp4v`) output.
- Clean up temporary input files immediately and expire output files after `JOB_RETENTION_MINUTES`.

## Live data flow

1. User explicitly starts camera.
2. Browser obtains camera stream.
3. Browser captures a frame and assigns a sequence number.
4. Browser sends a bounded-size frame message over WebSocket.
5. Backend validates and decodes the frame.
6. Detector returns detections.
7. Session-specific tracker associates detections.
8. Renderer annotates the frame.
9. Backend returns the encoded annotated frame and metrics.
10. Frontend displays the newest valid response.

Use bounded queues and avoid processing an unlimited backlog. If processing falls behind, drop stale frames according to a documented policy.

## Uploaded-video data flow

1. User selects a file.
2. Backend validates actual media content, size, duration, and frame limits.
3. Backend creates a processing job.
4. A worker reads frames sequentially.
5. One tracker is created for the job.
6. Each frame is detected, tracked, and annotated.
7. Output is written to a temporary file.
8. Job status and progress are updated.
9. Completed output is made available through an authorized download route.
10. Temporary files expire and are deleted.

## Isolation

- Each live WebSocket connection owns independent tracker state.
- Each video job owns independent tracker state.
- No tracker object is shared across concurrent sessions.
- Model inference may be shared through a managed model instance only if the implementation is thread-safe and concurrency is controlled.

## Error handling

Return stable error codes and safe messages. Log diagnostic details on the server without returning stack traces or local paths to clients.

## Scaling considerations

A single-process development deployment is acceptable for the MVP. Multi-worker deployment requires deliberate model loading, GPU memory planning, session affinity or centralized job handling, and shared storage for job outputs. Do not scale workers blindly.
