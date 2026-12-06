# Model Card

Complete this document with the exact model used by the implementation.

## Model identity

- Model family: YOLO (Ultralytics YOLO11)
- Exact model/checkpoint: `yolo11n.pt` (configurable via `MODEL_PATH`)
- Model source: Ultralytics pretrained COCO checkpoint (80 COCO object classes; does not recognize arbitrary custom classes)
- Model version: YOLO11n (`ultralytics==8.4.227`)
- Framework and version: PyTorch `2.15.0+cpu` (`torchvision==0.29.2`)
- Model license: Ultralytics AGPL-3.0 / Enterprise — verify before commercial redistribution
- Checkpoint file: configured path (`MODEL_PATH`); weights are gitignored and not committed to the repository.

## Intended use

Detect common object classes in user-provided images, webcam frames, and videos for educational demonstration and object-tracking experiments.

## Out-of-scope use

- Facial recognition.
- Identifying or re-identifying real people.
- Covert surveillance.
- High-stakes decisions about individuals.
- Claims that temporary track IDs represent real identities.

## Input and output

Input: decoded image/video frame.

Output:
- Class ID and class label.
- Confidence score.
- Bounding-box coordinates.
- Temporary tracking ID from the tracker, when available.

## Limitations

Performance may vary with:
- Lighting and image quality.
- Camera angle and distance.
- Occlusion and object overlap.
- Motion blur.
- Small or unusual objects.
- Domain differences between training data and deployment footage.
- Hardware and inference settings.

A pretrained model only recognizes classes supported by its training configuration.

## Tracking limitations (Deep SORT)

- **Temporary session-scoped IDs:** Track IDs (`deep-sort-realtime==1.3.2`) are short-lived identifiers within a single live session or video job and are reset when the session ends. They are not persistent real-world identities.
- **ID switches:** Crossing paths, rapid camera motion, or visually similar overlapping objects can cause track IDs to swap.
- **Occlusion & re-entry:** Brief occlusions up to `TRACKER_MAX_AGE` (default 30 frames) can be bridged by Kalman prediction; longer occlusions or objects leaving and re-entering the frame receive new track IDs.
- **Missed detections:** Consecutive missed detections cause confirmed tracks to transition to `lost` and eventually be deleted.

## Tracking limitations (Deep SORT)

VisionTrack AI uses `deep-sort-realtime` (`1.3.2`) for multi-object tracking with isolated per-session/per-job state:
- **Temporary IDs only:** `track_id` values are short-lived session identifiers and do not represent real-world identities.
- **ID switches:** Crowded scenes, crossing paths, or visually similar objects can cause ID swaps.
- **Missed detections & occlusion:** Brief occlusions (`<= max_age` frames) mark tracks as `lost` and may recover the original ID; longer occlusions or fast erratic motion beyond Kalman filter predictions cause the track to expire.
- **Track re-entry:** Objects leaving the frame and re-entering later are assigned a new `track_id`.
- **Tentative warmup:** New objects require `n_init` consecutive matched frames (default `3`) before transitioning from `tentative` to `confirmed`.

## Evaluation

Record:
- Test dataset and provenance.
- Precision, recall, and mAP where ground-truth annotations are available.
- Tracking metrics such as IDF1 and ID switches where identity annotations are available.
- Hardware, input resolution, confidence threshold, and software versions.
- FPS and latency measurement method.

Do not report unsupported accuracy figures.
