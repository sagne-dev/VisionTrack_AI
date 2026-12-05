# Master AI Coding-Agent Prompt — VisionTrack AI

You are a senior full-stack engineer and computer-vision engineer. Build **VisionTrack AI**, a professional web application for CodeAlpha Artificial Intelligence Internship Task 4: Object Detection and Tracking.

## 1. Mission

Build a working web application that detects and tracks multiple objects in:
1. A live webcam stream captured by the user's browser.
2. A video file explicitly uploaded by the user.

The application must use a Python computer-vision backend. Do not fake detections, simulate tracking, or use hardcoded analytics.

## 2. Required stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- A suitable accessible component/icon library if useful
- WebSocket browser API for live processing
- Browser `getUserMedia` for webcam access, only after user action and browser permission

### Backend
- Python
- FastAPI
- Uvicorn
- OpenCV
- Ultralytics YOLO
- PyTorch (as required by the selected YOLO implementation)
- `deep-sort-realtime` for Deep SORT tracking
- NumPy
- Pytest and HTTPX for backend tests

Use compatible, currently installable package versions. Verify imports and runtime behavior. Do not invent package APIs. Record tested versions. If a package or model name is incompatible, investigate and explain before changing the architecture.

## 3. Architecture

Use a monorepo:

```text
visiontrack-ai/
  frontend/
  backend/
    app/
      api/
      core/
      schemas/
      services/
      main.py
    tests/
    requirements.txt
  docs/
  scripts/
  .env.example
  .gitignore
  README.md
  ROADMAP.md
  TASKS.md
  PROMPT.md
  CONTRIBUTING.md
```

Keep responsibilities separate:
- API routes handle transport and validation.
- Detector service handles YOLO inference.
- Tracker service handles Deep SORT state.
- Video services handle decoding and writing.
- Renderer handles annotation.
- Schemas define API messages.
- Configuration reads environment variables.
- Frontend components handle presentation and user interaction.

Do not put the entire application in one file.

## 4. Required workflows

### Live webcam
1. User opens live mode.
2. User clicks Start Camera.
3. Browser requests camera permission.
4. Browser captures frames and sends them to the backend over a WebSocket.
5. Backend validates and decodes each frame.
6. YOLO detects objects.
7. Deep SORT associates detections across frames.
8. Backend returns annotated frame data and metrics.
9. Frontend displays annotated output and current statistics.
10. User can stop the camera; the socket and tracker state are cleaned up.

Use a bounded frame queue or another backpressure strategy. Avoid unbounded queues and unlimited frame accumulation. Isolate tracker state per connection/session. Do not share a single mutable tracker across users.

### Uploaded video
1. User selects a supported video file.
2. Frontend shows file name and validation feedback.
3. Backend validates file size, extension, actual decodability, and duration/frame limits.
4. Backend processes the video sequentially with one tracker per job.
5. Backend creates an annotated output file.
6. Frontend displays job status/progress and provides a download when complete.
7. Temporary input and output files are removed according to documented retention rules.

Do not load an unlimited video into memory. Use streaming/sequential frame processing.

## 5. Detection requirements

Use a small pretrained YOLO model as the initial default. Make the model path configurable. Load the model once per worker/process where practical, not once per frame.

Return structured detections containing:
- `class_id`
- `class_name`
- `confidence`
- `bbox` with clearly documented coordinate convention

Support:
- Configurable confidence threshold.
- Optional class filters.
- Bounding-box drawing.
- Class label and confidence display.

Do not claim the model recognizes every object. Document the pretrained model's class coverage and provenance. Do not train a custom model unless explicitly requested.

## 6. Tracking requirements

Use Deep SORT, as specified by the internship task. Convert YOLO detections into the exact input format expected by the installed tracker library.

Return:
- Temporary `track_id`
- Class label when available
- Bounding box
- Track state if available and meaningful

Important:
- Tracker IDs are temporary within a session, not identity information.
- Reset tracker state when the session/job ends.
- Document ID switches, missed detections, occlusion, and track re-entry limitations.
- Do not implement facial recognition, person identification, or identity profiling.

Keep detector and tracker interfaces independent so a different tracker can be evaluated later, but do not add multiple trackers to the MVP.

## 7. API and transport

Create a documented API contract. At minimum:
- `GET /api/health`
- `GET /api/config` for safe public configuration only
- `POST /api/video/jobs` to upload/create a video-processing job
- `GET /api/video/jobs/{job_id}` for job status
- `GET /api/video/jobs/{job_id}/download` for completed output
- `WS /ws/live` for live frame processing

Define and validate WebSocket message types, payload sizes, and errors. Do not expose server file paths, stack traces, secrets, or internal exception messages to clients.

For live mode, document frame encoding and response format. Include timestamps or sequence numbers so stale frames can be identified. Keep only a bounded number of frames in flight.

## 8. Frontend requirements

Create a polished, responsive, professional dark-first computer-vision dashboard. Visual style should be clean and restrained, with strong hierarchy, readable typography, clear spacing, subtle borders, and accessible contrast. Avoid excessive gradients, clutter, fake terminal effects, and decorative elements that distract from the video.

Required pages/areas:
- Dashboard overview
- Live detection workspace
- Video upload/analysis workspace
- Settings for confidence threshold and class filters
- Processing/error states

Required UI:
- Start/stop camera controls.
- Camera permission and unavailable-device states.
- Video upload with file validation feedback.
- Live annotated video display.
- Object count by class.
- Current active track count.
- FPS and inference-time metrics, labeled accurately.
- Confidence threshold control.
- Class filter.
- Processed-video download.
- Empty, loading, disconnected, and error states.

Do not display fake sample metrics as if they were live. If demo data is used in a design preview, label it clearly as sample data and remove it from production behavior.

## 9. Performance and reliability

- Start with a lightweight YOLO model.
- Make input size configurable.
- Measure end-to-end FPS and inference time separately.
- Do not promise real-time performance before benchmarking.
- Use bounded queues and clear overload behavior.
- Avoid blocking the FastAPI event loop with long CPU-bound inference; use an appropriate worker/thread/process strategy and document it.
- Ensure cleanup on disconnect, cancellation, and failed uploads.
- Avoid loading the model repeatedly.
- Handle CPU-only execution; GPU acceleration is optional.

## 10. Security and privacy

- Webcam use must be user initiated and permission based.
- Provide a visible stop control.
- Do not store webcam frames by default.
- Validate uploads by size, actual media decoding, duration, and allowed formats.
- Use generated safe filenames; never trust user-supplied paths.
- Prevent path traversal.
- Restrict CORS to configured frontend origins.
- Configure request and WebSocket message limits.
- Do not expose secrets in frontend environment variables.
- Clean up temporary media.
- Do not add facial recognition or identify people.
- Document what is processed, stored, and deleted.

## 11. Testing

Write tests for:
- Health endpoint.
- Detection output schema and coordinate conversion.
- Confidence filtering.
- Tracker state isolation.
- Tracker reset/cleanup.
- Invalid and oversized uploads.
- Malformed frames.
- WebSocket disconnect.
- Job status and download permissions.
- Frontend loading/error states and controls.

Use small fixtures or mocked model outputs for ordinary unit tests so tests do not require downloading a large model. Add a separate opt-in integration test using a real model and sample media.

## 12. Documentation files

Create and maintain:
- `README.md`
- `ROADMAP.md`
- `TASKS.md`
- `PROMPT.md`
- `CONTRIBUTING.md`
- `docs/ARCHITECTURE.md`
- `docs/API.md`
- `docs/MODEL_CARD.md`
- `docs/DATASET.md`
- `docs/TESTING.md`
- `docs/PRIVACY.md`
- `docs/DEPLOYMENT.md`

Documentation must describe actual implemented behavior. Mark planned features as planned; never document an unimplemented feature as complete.

## 13. Development method — mandatory

Work phase by phase:
1. Inspect the existing repository before changing anything.
2. Summarize its current state and identify conflicts.
3. Propose the smallest safe implementation plan.
4. Implement only Phase 1 first.
5. Run tests and report exact commands/results.
6. Show changed files and explain important decisions.
7. Wait for the user to approve the next phase.

If starting from an empty repository, scaffold it cleanly. Do not overwrite existing work without explaining the impact and receiving approval.

Do not:
- Generate the whole project in one unreviewed operation.
- silently delete files or change dependencies.
- invent successful test results.
- commit secrets, model weights, uploaded videos, or generated output.
- claim a benchmark without measuring it.
- add authentication, a database, cloud deployment, or extra features unless required by the agreed scope.

## 14. First response

Before coding:
- Inspect the repository.
- Identify the current OS, Python version, and Node version if available.
- Check whether the repository is empty or contains existing code.
- Present the proposed directory structure and Phase 1 commands.
- Identify compatibility risks for the selected model and tracker.
- Do not install packages or modify files until the user approves the Phase 1 plan.

The final goal is a reliable, understandable, demonstrable object detection and tracking web application that genuinely satisfies CodeAlpha Task 4.
