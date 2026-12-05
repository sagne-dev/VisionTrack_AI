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

Record:
- CPU/GPU model.
- RAM.
- Operating system.
- Python and library versions.
- Input resolution.
- Model checkpoint.
- Average inference time.
- End-to-end FPS.
- Number of concurrent streams.

Distinguish model inference time from full pipeline latency.
