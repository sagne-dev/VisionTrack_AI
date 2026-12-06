# API Contract

This document defines the intended API. Update it when implementation details are finalized.

## REST endpoints

### `GET /api/health`

Returns service health.

Example response:

```json
{
  "status": "ok"
}
```

### `GET /api/config`

Returns safe client-visible configuration, such as maximum upload size, frame limits, and supported video extensions. Never return secrets, filesystem paths, or private server configuration.

### `POST /api/media/validate-frame`

Phase 2 endpoint that validates a base64 JPEG frame (`sequence`, `timestamp_ms`, `encoding`, `data`) and decodes it into a BGR NumPy array in memory without storing it on disk.

### `POST /api/media/validate-video`

Phase 2 endpoint that streams a multipart video upload to temporary storage in chunks, enforces `MAX_UPLOAD_MB` while receiving data, verifies multi-frame decoding with OpenCV, and deletes the temporary file immediately after validation.

### `POST /api/detect/frame`

Phase 3 endpoint that decodes a base64 JPEG frame, runs `DetectionService` (YOLO inference in a worker thread), applies optional `confidence_threshold` and `class_filter`, and returns normalized detections (`class_id`, `class_name`, `confidence`, `bbox` in absolute top-left pixel coordinates), `class_counts`, `inference_ms`, and an optional annotated JPEG frame.

### `POST /api/video/jobs`

Creates a video-processing job using multipart form upload (`file`, optional `confidence_threshold`, optional comma-separated `class_filter`). Streams the upload to disk in chunks, validates media decoding, creates an isolated Deep SORT tracker for the job, queues sequential processing, and returns `202 Accepted` with `job_id`, `status: "queued"`, `download_token`, and `filename`.

### `GET /api/video/jobs/{job_id}`

Returns current `status` (`queued`, `processing`, `completed`, `failed`), `progress` (`0`–`100`), `download_ready`, `expires_at`, and `summary` (frames processed, unique tracks, class counts, average inference/tracking latency) when complete.

### `GET /api/video/jobs/{job_id}/download`

Returns the completed annotated `.mp4` (`mp4v` codec) only when `status == "completed"` and the caller supplies the matching `download_token` (via `?token=` query parameter or `X-Job-Token` header). Returns `403 UNAUTHORIZED`, `404 JOB_NOT_FOUND`, or `409 JOB_NOT_READY` otherwise.

## WebSocket

### `WS /ws/live`

Full-duplex WebSocket endpoint for live browser webcam analysis:
- **Origin & size validation:** Rejects untrusted `Origin` headers with `1008` and rejects oversized messages with `FRAME_TOO_LARGE`.
- **Inbound messages:**
  - `{"type": "frame", "sequence": int, "timestamp_ms": int, "encoding": "jpeg", "data": "<base64>", "confidence_threshold"?: float, "class_filter"?: string[]}`
  - `{"type": "config", "confidence_threshold"?: float, "class_filter"?: string[]}` (updates session settings mid-stream and replies with `type: "config_ack"`).
- **Backpressure & isolation:** Each connection owns an isolated `ObjectTracker` via `TrackerSessionManager` (reset and removed on disconnect) and uses a single-slot bounded queue (`maxsize=1`, latest-frame-wins) plus stale-sequence rejection (`type: "skipped"`).
- **Outbound `result` message:** Returns `annotated_frame` (base64 JPEG), `metrics` (`fps`, `inference_ms`, `tracking_ms`, `total_ms`, `active_tracks`, `cumulative_tracks`, `dropped_frames`), `detections`, and `class_counts`.

Illustrative JSON message:

```json
{
  "type": "frame",
  "sequence": 12,
  "timestamp_ms": 123456,
  "encoding": "jpeg",
  "data": "base64-encoded-frame"
}
```

Illustrative response:

```json
{
  "type": "result",
  "sequence": 12,
  "annotated_frame": "base64-encoded-jpeg",
  "metrics": {
    "fps": 0,
    "inference_ms": 0,
    "active_tracks": 0
  },
  "detections": [
    {
      "class_id": 2,
      "class_name": "car",
      "confidence": 0.91,
      "track_id": 4,
      "bbox": {
        "x1": 10,
        "y1": 20,
        "x2": 100,
        "y2": 90
      }
    }
  ]
}
```

The example numbers are illustrative, not benchmark results.

## Coordinate convention

Document whether coordinates are absolute pixels or normalized values. The recommended internal convention is absolute pixel coordinates relative to the decoded frame, with origin at the top-left. Validate that coordinates are within frame bounds before rendering.

## Error handling

Use stable error codes, for example:
- `INVALID_FRAME`
- `FRAME_TOO_LARGE`
- `UNSUPPORTED_VIDEO`
- `UPLOAD_TOO_LARGE`
- `JOB_NOT_FOUND`
- `JOB_NOT_READY`
- `PROCESSING_FAILED`

Do not send stack traces, filesystem paths, or secret values to clients.
