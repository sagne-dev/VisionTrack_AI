# VisionTrack AI — Development Roadmap

## Delivery strategy

Build in small, testable milestones. Do not begin the next phase until the acceptance criteria for the current phase pass.

## Phase 0 — Requirements and design

- [ ] Confirm supported browser and operating system.
- [ ] Confirm webcam and uploaded-video use cases.
- [ ] Define maximum upload size and duration.
- [ ] Define supported file formats.
- [ ] Sketch dashboard and live-analysis states.
- [ ] Confirm no face recognition or person identification is in scope.

**Exit criteria:** agreed requirements, architecture, and UI flow are documented.

## Phase 1 — Repository and environment

- [x] Create frontend and backend folders.
- [x] Initialize React + TypeScript + Vite.
- [x] Initialize FastAPI application.
- [x] Create Python virtual environment.
- [x] Install dependencies and record tested versions.
- [x] Add `.gitignore` and `.env.example`.
- [x] Add health endpoint.
- [x] Add basic frontend-to-backend health check.

**Exit criteria:** frontend and backend run independently; health check succeeds.

## Phase 2 — Video input and frame handling

- [x] Implement browser camera permission flow.
- [x] Implement explicit start/stop camera controls.
- [x] Capture frames in the browser.
- [x] Convert frames to JPEG or another agreed transport format.
- [x] Implement backend frame decoding and validation.
- [x] Implement uploaded-video validation.
- [x] Add frame-size and upload limits.

**Exit criteria:** backend receives valid frames and can read an allowed uploaded video.

## Phase 3 — YOLO detection

- [x] Select a small pretrained YOLO checkpoint compatible with the installed Ultralytics version.
- [x] Load model once at application startup or through a managed model service.
- [x] Implement detector service independent of API routes.
- [x] Return class name, class ID, confidence, and bounding-box coordinates.
- [x] Add configurable confidence threshold.
- [x] Add class filtering.
- [x] Add unit tests using controlled sample images.

**Exit criteria:** valid detections are returned and visualized on test images.

## Phase 4 — Deep SORT tracking

- [x] Integrate `deep-sort-realtime` or a documented compatible Deep SORT implementation.
- [x] Convert detector output into the tracker's expected input format.
- [x] Maintain a separate tracker per live session or video job.
- [x] Return temporary track IDs and bounding boxes.
- [x] Handle tracks that are tentative, confirmed, or lost.
- [x] Reset tracker state when a session ends.
- [x] Test multiple objects and temporary occlusion.

**Exit criteria:** IDs persist across ordinary consecutive frames in test clips; known ID-switch limitations are documented.

## Phase 5 — Live WebSocket pipeline

- [x] Define WebSocket message format.
- [x] Validate frame payloads and message sizes.
- [x] Associate each connection with isolated tracking state.
- [x] Process frames with backpressure or bounded queues.
- [x] Return annotated frame and metrics.
- [x] Handle disconnects and cleanup.
- [x] Add frontend reconnect and error states.
- [x] Measure end-to-end FPS and latency.

**Exit criteria:** user can start webcam processing, see annotated frames, and stop cleanly.

## Phase 6 — Uploaded-video processing

- [x] Create video-processing service.
- [x] Process frames sequentially with one tracker per job.
- [x] Write annotated output using a verified codec/container combination.
- [x] Return job status and progress.
- [x] Provide a safe download route for completed output.
- [x] Clean temporary files after expiry.
- [x] Test malformed, oversized, and unsupported videos.

**Exit criteria:** valid uploaded video can be processed and exported.

## Phase 7 — Analytics

- [x] Show current active tracks.
- [x] Show current object counts by class.
- [x] Show FPS and inference time.
- [x] Distinguish current active count from cumulative unique tracks.
- [x] Add optional trajectory trails.
- [ ] Add optional line-crossing counts only if clearly defined and tested.
- [x] Avoid presenting estimates as ground truth.

**Exit criteria:** displayed analytics are derived from actual processing output and clearly labeled.

## Phase 8 — Product-quality frontend

- [x] Build responsive dashboard.
- [x] Build live camera workspace.
- [x] Build upload and processing workspace.
- [x] Add settings panel.
- [x] Add empty, loading, success, and error states.
- [x] Add keyboard accessibility and visible focus.
- [x] Add mobile-friendly layout, while documenting mobile performance constraints.

**Exit criteria:** core flows are usable without developer tools.

## Phase 9 — Testing and optimization

- [x] Run backend unit and API tests.
- [x] Run frontend component tests.
- [x] Test WebSocket lifecycle.
- [x] Test session isolation.
- [x] Test resource cleanup.
- [x] Benchmark CPU inference.
- [x] Profile frame transfer, inference, tracking, and rendering separately.
- [x] Optimize only after measuring bottlenecks.

**Exit criteria:** documented tests pass and known limitations are recorded.

## Phase 10 — Documentation and release

- [x] Complete README.
- [x] Complete architecture and API documentation.
- [x] Document model provenance and license.
- [x] Document dataset and evaluation method.
- [ ] Add screenshots and a short demo.
- [x] Verify `.env` and secrets are not committed.
- [x] Tag a release.
- [ ] Prepare CodeAlpha LinkedIn demonstration and submission.

**Exit criteria:** another developer can understand, run, test, and evaluate the project from the repository instructions.

## Phase 11 — Deployment (optional after local MVP)

- [ ] Select a host with adequate CPU/GPU resources.
- [ ] Configure HTTPS and secure WebSockets.
- [ ] Configure CORS narrowly.
- [ ] Configure upload and request limits.
- [ ] Configure temporary storage and cleanup.
- [ ] Add health checks and logs.
- [ ] Test webcam permissions on the deployed HTTPS origin.
- [ ] Document hardware and concurrency limitations.

**Exit criteria:** deployment works within documented resource limits.
