"""Phase 6 REST routes for uploaded-video processing jobs and downloads."""

from __future__ import annotations

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    Header,
    Query,
    Request,
    UploadFile,
    status,
)
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, JSONResponse

from app.api.routes.health import SUPPORTED_VIDEO_EXTENSIONS
from app.core.config import Settings, get_settings
from app.schemas.media import ErrorDetail, ErrorResponse
from app.schemas.video_job import VideoJobCreateResponse, VideoJobStatusResponse
from app.services.frame_decoder import MediaValidationError
from app.services.temp_storage import cleanup_temp_file, stream_upload_to_temp
from app.services.video_processor import VideoJobManager

router = APIRouter(prefix="/api/video/jobs", tags=["video-jobs"])


def get_video_job_manager(request: Request) -> VideoJobManager:
    """Retrieve the shared VideoJobManager from app state."""
    return request.app.state.video_jobs


def _error_response(exc: MediaValidationError) -> JSONResponse:
    payload = ErrorResponse(error=ErrorDetail(code=exc.code, message=exc.message))  # type: ignore[arg-type]
    return JSONResponse(status_code=exc.status_code, content=payload.model_dump())


@router.post("", response_model=VideoJobCreateResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_video_job(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    confidence_threshold: float | None = Form(default=None, ge=0.05, le=0.95),
    class_filter: str | None = Form(default=None),
    job_manager: VideoJobManager = Depends(get_video_job_manager),
    settings: Settings = Depends(get_settings),
) -> VideoJobCreateResponse | JSONResponse:
    """Upload a video, validate media decoding, and queue sequential processing."""
    parsed_filter: list[str] | None = None
    if class_filter:
        cleaned = [item.strip() for item in class_filter.split(",") if item.strip()]
        if cleaned:
            parsed_filter = cleaned

    temp_path = None
    try:
        temp_path, size_bytes, safe_name = await stream_upload_to_temp(
            upload_file=file,
            temp_dir=settings.resolved_temp_media_dir,
            allowed_extensions=set(SUPPORTED_VIDEO_EXTENSIONS),
            max_upload_bytes=settings.max_upload_bytes,
            chunk_bytes=settings.upload_chunk_bytes,
        )

        created = await run_in_threadpool(
            job_manager.create_job,
            input_path=temp_path,
            original_filename=safe_name,
            size_bytes=size_bytes,
            confidence_threshold=confidence_threshold,
            class_filter=parsed_filter,
        )
        # Job now owns temp_path until process_job completes/fails
        temp_path = None
        background_tasks.add_task(job_manager.process_job, created.job_id)
        return created
    except MediaValidationError as exc:
        cleanup_temp_file(temp_path)
        return _error_response(exc)
    except Exception:
        cleanup_temp_file(temp_path)
        return JSONResponse(
            status_code=500,
            content={"error": {"code": "PROCESSING_FAILED", "message": "Unable to queue video job."}},
        )
    finally:
        await file.close()


@router.get("/{job_id}", response_model=VideoJobStatusResponse)
def get_video_job_status(
    job_id: str,
    job_manager: VideoJobManager = Depends(get_video_job_manager),
) -> VideoJobStatusResponse | JSONResponse:
    """Return status, progress, and summary for a video-processing job."""
    try:
        return job_manager.get_job_status(job_id)
    except MediaValidationError as exc:
        return _error_response(exc)


@router.get("/{job_id}/download", response_model=None)
def download_video_job(
    job_id: str,
    token: str | None = Query(default=None),
    x_job_token: str | None = Header(default=None, alias="X-Job-Token"),
    job_manager: VideoJobManager = Depends(get_video_job_manager),
) -> FileResponse | JSONResponse:
    """Download the completed annotated video when authorized."""
    effective_token = token or x_job_token
    try:
        output_path, download_name = job_manager.get_download_file(job_id, effective_token)
        return FileResponse(
            path=output_path,
            media_type="video/mp4",
            filename=download_name,
        )
    except MediaValidationError as exc:
        return _error_response(exc)
