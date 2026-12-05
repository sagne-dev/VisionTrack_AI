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

Returns safe client-visible configuration, such as supported classes or maximum upload size. Never return secrets, filesystem paths, or private server configuration.

### `POST /api/video/jobs`

Creates a video-processing job using multipart form upload.

Expected behavior:
- Validate file size and media decoding.
- Enforce configured duration/frame limits.
- Create an isolated tracker for the job.
- Return a job identifier.

Example response:

```json
{
  "job_id": "generated-job-id",
  "status": "queued"
}
```

### `GET /api/video/jobs/{job_id}`

Returns status and progress.

Example response:

```json
{
  "job_id": "generated-job-id",
  "status": "processing",
  "progress": 35
}
```

Progress is an estimate based on processed frames and total frames when total frame count is reliable.

### `GET /api/video/jobs/{job_id}/download`

Returns the completed annotated video only when the job is complete and the requester is authorized to access it.

## WebSocket

### `WS /ws/live`

The browser sends frames for live analysis. The exact encoding should be chosen during implementation and documented consistently on both sides.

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
