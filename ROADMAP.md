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

- [ ] Implement browser camera permission flow.
- [ ] Implement explicit start/stop camera controls.
- [ ] Capture frames in the browser.
- [ ] Convert frames to JPEG or another agreed transport format.
- [ ] Implement backend frame decoding and validation.
- [ ] Implement uploaded-video validation.
- [ ] Add frame-size and upload limits.

**Exit criteria:** backend receives valid frames and can read an allowed uploaded video.

## Phase 3 — YOLO detection

- [ ] Select a small pretrained YOLO checkpoint compatible with the installed Ultralytics version.
- [ ] Load model once at application startup or through a managed model service.
- [ ] Implement detector service independent of API routes.
- [ ] Return class name, class ID, confidence, and bounding-box coordinates.
- [ ] Add configurable confidence threshold.
- [ ] Add class filtering.
- [ ] Add unit tests using controlled sample images.

**Exit criteria:** valid detections are returned and visualized on test images.

## Phase 4 — Deep SORT tracking

- [ ] Integrate `deep-sort-realtime` or a documented compatible Deep SORT implementation.
- [ ] Convert detector output into the tracker's expected input format.
- [ ] Maintain a separate tracker per live session or video job.
- [ ] Return temporary track IDs and bounding boxes.
- [ ] Handle tracks that are tentative, confirmed, or lost.
- [ ] Reset tracker state when a session ends.
- [ ] Test multiple objects and temporary occlusion.

**Exit criteria:** IDs persist across ordinary consecutive frames in test clips; known ID-switch limitations are documented.

## Phase 5 — Live WebSocket pipeline

- [ ] Define WebSocket message format.
- [ ] Validate frame payloads and message sizes.
- [ ] Associate each connection with isolated tracking state.
- [ ] Process frames with backpressure or bounded queues.
- [ ] Return annotated frame and metrics.
- [ ] Handle disconnects and cleanup.
- [ ] Add frontend reconnect and error states.
- [ ] Measure end-to-end FPS and latency.

**Exit criteria:** user can start webcam processing, see annotated frames, and stop cleanly.

## Phase 6 — Uploaded-video processing

- [ ] Create video-processing service.
- [ ] Process frames sequentially with one tracker per job.
- [ ] Write annotated output using a verified codec/container combination.
- [ ] Return job status and progress.
- [ ] Provide a safe download route for completed output.
- [ ] Clean temporary files after expiry.
- [ ] Test malformed, oversized, and unsupported videos.

**Exit criteria:** valid uploaded video can be processed and exported.

## Phase 7 — Analytics

- [ ] Show current active tracks.
- [ ] Show current object counts by class.
- [ ] Show FPS and inference time.
- [ ] Distinguish current active count from cumulative unique tracks.
- [ ] Add optional trajectory trails.
- [ ] Add optional line-crossing counts only if clearly defined and tested.
- [ ] Avoid presenting estimates as ground truth.

**Exit criteria:** displayed analytics are derived from actual processing output and clearly labeled.

## Phase 8 — Product-quality frontend

- [ ] Build responsive dashboard.
- [ ] Build live camera workspace.
- [ ] Build upload and processing workspace.
- [ ] Add settings panel.
- [ ] Add empty, loading, success, and error states.
- [ ] Add keyboard accessibility and visible focus.
- [ ] Add mobile-friendly layout, while documenting mobile performance constraints.

**Exit criteria:** core flows are usable without developer tools.

## Phase 9 — Testing and optimization

- [ ] Run backend unit and API tests.
- [ ] Run frontend component tests.
- [ ] Test WebSocket lifecycle.
- [ ] Test session isolation.
- [ ] Test resource cleanup.
- [ ] Benchmark CPU inference.
- [ ] Profile frame transfer, inference, tracking, and rendering separately.
- [ ] Optimize only after measuring bottlenecks.

**Exit criteria:** documented tests pass and known limitations are recorded.

## Phase 10 — Documentation and release

- [ ] Complete README.
- [ ] Complete architecture and API documentation.
- [ ] Document model provenance and license.
- [ ] Document dataset and evaluation method.
- [ ] Add screenshots and a short demo.
- [ ] Verify `.env` and secrets are not committed.
- [ ] Tag a release.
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
