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

## Evaluation

Record:
- Test dataset and provenance.
- Precision, recall, and mAP where ground-truth annotations are available.
- Tracking metrics such as IDF1 and ID switches where identity annotations are available.
- Hardware, input resolution, confidence threshold, and software versions.
- FPS and latency measurement method.

Do not report unsupported accuracy figures.
