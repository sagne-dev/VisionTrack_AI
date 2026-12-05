"""Safe temporary media storage with streaming upload size enforcement."""

from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator
from uuid import uuid4

from fastapi import UploadFile

from app.services.frame_decoder import MediaValidationError


def sanitize_extension(filename: str | None, allowed_extensions: set[str]) -> str:
    """Validate and return a safe lowercase file extension without path components."""
    if not filename:
        raise MediaValidationError("UNSUPPORTED_VIDEO", "Missing uploaded filename.")

    # Path(filename).name strips directory traversal attempts; suffix extracts extension
    ext = Path(Path(filename).name).suffix.lower()
    if ext not in allowed_extensions:
        raise MediaValidationError(
            "UNSUPPORTED_VIDEO",
            f"Unsupported video extension '{ext or 'none'}'.",
        )
    return ext


def generate_safe_temp_path(temp_dir: Path, extension: str) -> Path:
    """Create a unique server-generated path inside temp_dir."""
    temp_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"vt_{uuid4().hex}{extension}"
    return temp_dir / safe_name


def cleanup_temp_file(path: Path | None) -> bool:
    """Delete a temporary file if it exists. Returns True when absent after call."""
    if path is None:
        return True
    try:
        if path.exists():
            path.unlink()
        return not path.exists()
    except OSError:
        return False


async def stream_upload_to_temp(
    *,
    upload_file: UploadFile,
    temp_dir: Path,
    allowed_extensions: set[str],
    max_upload_bytes: int,
    chunk_bytes: int,
) -> tuple[Path, int, str]:
    """Stream an UploadFile to disk in chunks while enforcing max_upload_bytes.

    Deletes the partial file immediately if the upload exceeds max_upload_bytes or is empty.
    Caller owns cleanup of the returned Path via cleanup_temp_file().
    """
    ext = sanitize_extension(upload_file.filename, allowed_extensions)
    safe_name = Path(upload_file.filename or f"upload{ext}").name
    temp_path = generate_safe_temp_path(temp_dir, ext)
    total_bytes = 0

    try:
        with temp_path.open("wb") as out_file:
            while True:
                chunk = await upload_file.read(chunk_bytes)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > max_upload_bytes:
                    raise MediaValidationError(
                        "UPLOAD_TOO_LARGE",
                        f"Upload exceeds maximum allowed size of {max_upload_bytes} bytes.",
                        status_code=413,
                    )
                out_file.write(chunk)

        if total_bytes == 0:
            raise MediaValidationError("UNSUPPORTED_VIDEO", "Uploaded file is empty.")

        return temp_path, total_bytes, safe_name
    except Exception:
        cleanup_temp_file(temp_path)
        raise


@asynccontextmanager
async def managed_temp_upload(
    *,
    upload_file: UploadFile,
    temp_dir: Path,
    allowed_extensions: set[str],
    max_upload_bytes: int,
    chunk_bytes: int,
) -> AsyncIterator[tuple[Path, int, str]]:
    """Context manager for validation-only uploads that always deletes the temp file."""
    temp_path: Path | None = None
    try:
        temp_path, size_bytes, safe_name = await stream_upload_to_temp(
            upload_file=upload_file,
            temp_dir=temp_dir,
            allowed_extensions=allowed_extensions,
            max_upload_bytes=max_upload_bytes,
            chunk_bytes=chunk_bytes,
        )
        yield temp_path, size_bytes, safe_name
    finally:
        cleanup_temp_file(temp_path)
