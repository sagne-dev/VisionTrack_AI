# Dataset and Evaluation

## Initial approach

Use a compatible pretrained YOLO checkpoint for the MVP. Do not train from scratch unless the project scope later requires a custom class.

## Possible evaluation data

Use a small set of videos or images that:
- Are owned by the project author or explicitly licensed for the intended use.
- Contain varied object sizes and movement.
- Include different lighting and camera angles.
- Include multiple objects and occasional occlusion.
- Have known provenance and permitted use.

The COCO dataset is a widely used object-detection benchmark. Verify the license and terms of the exact dataset assets before downloading, redistributing, or using them.

## Dataset records

For every evaluation asset, record:
- Filename or stable identifier.
- Source and URL if applicable.
- License/permission.
- Capture conditions.
- Classes present.
- Annotation format.
- Train/validation/test split if custom training is performed.

Do not commit private or sensitive footage.

## Detection evaluation

Where ground-truth bounding boxes exist, evaluate:
- Precision.
- Recall.
- mAP at stated IoU thresholds.

Document the evaluation script, dataset split, model checkpoint, confidence threshold, and image size.

## Tracking evaluation

Where ground-truth identities exist, consider:
- IDF1.
- MOTA.
- ID switches.
- Track fragmentation.

Do not calculate tracking accuracy from unannotated footage and present it as ground truth.

## Performance evaluation

Recorded baseline (`scripts/benchmark_cpu.py`, 2026-12-06):
- **CPU/GPU:** Intel64 CPU-only (`cuda: False`, no NVIDIA GPU)
- **Operating system:** Windows 11 (64-bit)
- **Python & library versions:** Python `3.13.12`, `torch==2.15.0+cpu`, `ultralytics==8.4.227`, `deep-sort-realtime==1.3.2`, `opencv-python==5.1.0.95`
- **Input resolution:** `640×480` JPEG frame (`YOLO_IMGSZ=640` and `YOLO_IMGSZ=320`)
- **Model checkpoint:** `yolo11n.pt`
- **Average inference time:** `187.48 ms` (`imgsz=640`), `75.04 ms` (`imgsz=320`)
- **End-to-end single-stream FPS:** `~5.20 FPS` (`imgsz=640`), `~12.59 FPS` (`imgsz=320`)
- **Number of concurrent streams:** `1` (single-stream CPU benchmark)

Model inference time is measured separately from JPEG decode, Deep SORT tracking, and annotation rendering.
