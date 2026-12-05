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
