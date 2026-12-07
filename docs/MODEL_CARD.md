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

VisionTrack AI uses `deep-sort-realtime` (`1.3.2`) for multi-object tracking with isolated per-session/per-job state:
- **Temporary IDs only:** `track_id` values are short-lived session identifiers and do not represent real-world identities.
- **ID switches:** Crowded scenes, crossing paths, or visually similar objects can cause ID swaps.
- **Missed detections & occlusion:** Brief occlusions (`<= TRACKER_MAX_AGE`, default `30` frames) may recover the original ID; longer occlusions or fast erratic motion beyond Kalman predictions cause the track to expire.
- **Track re-entry:** Objects leaving the frame and re-entering later are assigned a new `track_id`.
- **Tentative warmup:** New objects require `TRACKER_N_INIT` consecutive matched frames (default `3`) before transitioning from `tentative` to `confirmed`.

## Evaluation

Recorded CPU-only benchmark (`scripts/benchmark_cpu.py`, 2026-12-06, Windows 11, Python `3.13.12`, `torch==2.15.0+cpu`, `yolo11n.pt`, 640×480 JPEG, 15 frames, `embedder=None`):
- `YOLO_IMGSZ=640`: Decode `2.55 ms` · YOLO `187.48 ms` · Deep SORT `0.10 ms` · Render+Encode `2.35 ms` · Total `192.48 ms` (**~5.20 FPS** single-stream).
- `YOLO_IMGSZ=320`: Decode `1.99 ms` · YOLO `75.04 ms` · Deep SORT `0.10 ms` · Render+Encode `2.30 ms` · Total `79.42 ms` (**~12.59 FPS** single-stream).

Accuracy metrics (mAP, IDF1, MOTA) are not reported because no ground-truth annotated evaluation dataset was run.
