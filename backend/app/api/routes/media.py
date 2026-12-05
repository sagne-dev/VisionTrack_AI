"""Phase 2 media validation API routes for frames and uploaded videos."""

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.api.routes.health import SUPPORTED_VIDEO_EXTENSIONS
from app.core.config import Settings, get_settings
from app.schemas.media import (
    ErrorDetail,
    ErrorResponse,
    FrameValidationRequest,
    FrameValidationResponse,
    VideoValidationResponse,
)
from app.services.frame_decoder import MediaValidationError, decode_base64_frame
from app.services.temp_storage import cleanup_temp_file, stream_upload_to_temp
from app.services.video_validator import validate_video_file

router = APIRouter(prefix="/api/media", tags=["media"])


def _error_response(exc: MediaValidationError) -> JSONResponse:
    payload = ErrorResponse(error=ErrorDetail(code=exc.code, message=exc.message))  # type: ignore[arg-type]
    return JSONResponse(status_code=exc.status_code, content=payload.model_dump())


@router.post("/validate-frame", response_model=FrameValidationResponse)
async def validate_frame(
    payload: FrameValidationRequest,
    settings: Settings = Depends(get_settings),
) -> FrameValidationResponse | JSONResponse:
    """Decode and validate a single browser-captured frame into BGR NumPy format."""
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
        return FrameValidationResponse(
            sequence=decoded.sequence,
            timestamp_ms=decoded.timestamp_ms,
            width=decoded.width,
            height=decoded.height,
            channels=decoded.channels,
            size_bytes=decoded.size_bytes,
        )
    except MediaValidationError as exc:
        return _error_response(exc)


@router.post("/validate-video", response_model=VideoValidationResponse)
async def validate_video(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
) -> VideoValidationResponse | JSONResponse:
    """Stream an uploaded video to temp storage, validate decoding, and clean up."""
    temp_path = None
    try:
        temp_path, size_bytes, safe_name = await stream_upload_to_temp(
            upload_file=file,
            temp_dir=settings.resolved_temp_media_dir,
            allowed_extensions=set(SUPPORTED_VIDEO_EXTENSIONS),
            max_upload_bytes=settings.max_upload_bytes,
            chunk_bytes=settings.upload_chunk_bytes,
        )

        result = await run_in_threadpool(
            validate_video_file,
            file_path=temp_path,
            original_filename=safe_name,
            size_bytes=size_bytes,
            max_seconds=settings.max_video_seconds,
            max_frames=settings.max_video_frames,
            temp_cleaned=False,
        )
        cleaned = cleanup_temp_file(temp_path)
        temp_path = None
        return result.model_copy(update={"temp_cleaned": cleaned})
    except MediaValidationError as exc:
        return _error_response(exc)
    finally:
        cleanup_temp_file(temp_path)
        await file.close()
