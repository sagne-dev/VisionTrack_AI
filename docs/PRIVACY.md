# Privacy and Security

## Webcam processing

- Camera access begins only after an explicit user action.
- The browser must request permission through its standard camera permission mechanism.
- Show a clear camera-active state.
- Provide a visible stop control.
- Do not store webcam frames by default.
- Close media tracks and WebSocket connections when the user stops or leaves the live workspace.

## Video uploads

- Enforce maximum file size, duration, frame count, and allowed media formats.
- Validate actual media decoding rather than trusting filename extensions or MIME type alone.
- Generate server-side filenames.
- Prevent path traversal and arbitrary file access.
- Store temporary media outside public static directories.
- Delete temporary input/output files according to a documented retention period.
- Restrict downloads to the job owner/session or another explicit authorization mechanism.

## Data minimization

Collect only what is needed to operate the application. Do not add accounts, analytics tracking, or persistent video storage unless there is a clear requirement and a documented privacy design.

## People in video

This project performs generic object detection and short-lived object tracking. It must not implement facial recognition, person identification, or identity profiling. Obtain permission before recording or processing other people's footage.

## Application security

- Use HTTPS/WSS in production.
- Restrict CORS to known frontend origins.
- Validate REST and WebSocket payloads.
- Apply rate limits and processing limits.
- Avoid exposing stack traces and filesystem paths.
- Keep secrets in backend environment variables.
- Do not put private secrets in frontend variables.
- Keep dependencies updated after compatibility testing.

## Retention

Document exactly how long uploaded files and processed outputs remain available. Prefer automatic cleanup and short retention for temporary media.
