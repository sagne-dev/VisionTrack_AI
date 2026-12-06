# VisionTrack AI — Task Checklist

Use this as the implementation tracker. Check an item only after it has been implemented and tested.

## Project foundation
- [x] Repository initialized
- [x] Frontend scaffolded
- [x] Backend scaffolded
- [x] Python virtual environment created
- [x] Dependency versions recorded
- [x] Environment example added
- [x] Health endpoint implemented
- [x] Frontend health indicator implemented

## Computer vision
- [x] OpenCV frame decoding
- [x] YOLO model loading
- [x] Detection result schema
- [x] Confidence threshold
- [x] Class filtering
- [x] Bounding-box coordinate conversion
- [x] Annotation renderer
- [x] Detector unit tests

## Tracking
- [x] Deep SORT integration
- [x] Per-session tracker state
- [x] Track ID output
- [x] Track lifecycle handling
- [x] Tracker reset and cleanup
- [x] Multi-object test clip
- [x] Occlusion test clip
- [x] Tracking limitations documented

## Live mode
- [x] Browser camera permission
- [x] Start/stop controls
- [x] Frame capture
- [ ] WebSocket connection
- [x] Frame validation
- [ ] Annotated frame response
- [ ] FPS and inference time
- [ ] Disconnect cleanup
- [ ] Reconnect/error handling

## Uploaded video mode
- [x] File picker
- [x] File validation
- [ ] Upload endpoint
- [ ] Processing job state
- [ ] Progress reporting
- [ ] Annotated video output
- [ ] Download endpoint
- [x] Temporary-file cleanup

## Dashboard
- [ ] Responsive layout
- [ ] Live video panel
- [ ] Upload panel
- [ ] Detection overlays
- [ ] Object counts by class
- [ ] Active tracks
- [ ] FPS display
- [ ] Inference-time display
- [ ] Confidence control
- [ ] Class filter
- [ ] Loading and empty states
- [ ] Error states
- [ ] Accessible controls

## Quality
- [ ] Backend tests
- [ ] Frontend tests
- [ ] WebSocket tests
- [ ] Upload security tests
- [ ] Session isolation tests
- [ ] CPU benchmark
- [ ] README verified from a clean setup
- [ ] No secrets committed
- [ ] Demo video recorded
- [ ] GitHub repository ready
- [ ] CodeAlpha submission completed
