"""Phase 3 single-frame object detection API route."""

from fastapi import APIRouter, Depends, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.core.config import Settings, get_settings
from app.schemas.detection import DetectionFrameRequest, DetectionFrameResponse
from app.schemas.media import ErrorDetail, ErrorResponse
from app.services.detector import DetectionService, count_detections_by_class
from app.services.frame_decoder import MediaValidationError, decode_base64_frame
from app.services.renderer import annotate_frame, encode_jpeg_base64

router = APIRouter(prefix="/api/detect", tags=["detection"])


def get_detector(request: Request) -> DetectionService:
    """Retrieve the shared DetectionService instance from app state."""
    return request.app.state.detector


@router.post("/frame", response_model=DetectionFrameResponse)
async def detect_frame(
    payload: DetectionFrameRequest,
    detector: DetectionService = Depends(get_detector),
    settings: Settings = Depends(get_settings),
) -> DetectionFrameResponse | JSONResponse:
    """Decode a JPEG frame, run YOLO detection, and return structured detections."""
    try:
        decoded = await run_in_threadpool(
            decode_base64_frame,
            data=payload.data,
            sequence=payload.sequence,
            timestamp_ms=payload.timestamp_ms,
            encoding=payload.encoding,
            max_frame_bytes=settings.max_frame_bytes,
            max_width=settings.max_frame_width,
            max_height=settings.max_frame_height,
        )
    except MediaValidationError as exc:
        err = ErrorResponse(error=ErrorDetail(code=exc.code, message=exc.message))  # type: ignore[arg-type]
        return JSONResponse(status_code=exc.status_code, content=err.model_dump())

    def _run_pipeline() -> DetectionFrameResponse:
        detections, inference_ms = detector.detect(
            decoded.image,
            confidence_threshold=payload.confidence_threshold,
            class_filter=payload.class_filter,
        )
        annotated_b64: str | None = None
        if payload.include_annotated_frame:
            annotated = annotate_frame(decoded.image, detections)
            annotated_b64 = encode_jpeg_base64(annotated)

        return DetectionFrameResponse(
            sequence=decoded.sequence,
            timestamp_ms=decoded.timestamp_ms,
            width=decoded.width,
            height=decoded.height,
            inference_ms=inference_ms,
            detections=detections,
            class_counts=count_detections_by_class(detections),
            annotated_frame=annotated_b64,
        )

    return await run_in_threadpool(_run_pipeline)
