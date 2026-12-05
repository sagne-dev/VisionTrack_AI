"""Frame decoding and validation service producing BGR NumPy arrays."""

from __future__ import annotations

import base64
import binascii
from dataclasses import dataclass

import cv2
import numpy as np


class MediaValidationError(Exception):
    """Domain error with a stable client-safe error code and HTTP status."""

    def __init__(self, code: str, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


@dataclass(frozen=True, slots=True)
class DecodedFrame:
    """Validated frame in OpenCV/YOLO-compatible BGR uint8 format."""

    image: np.ndarray
    width: int
    height: int
    channels: int
    sequence: int
    timestamp_ms: int
    size_bytes: int


def _strip_data_url_prefix(data: str) -> str:
    stripped = data.strip()
    if stripped.startswith("data:"):
        comma_idx = stripped.find(",")
        if comma_idx == -1:
            raise MediaValidationError("INVALID_FRAME", "Malformed data URL prefix.")
        header = stripped[:comma_idx].lower()
        if ";base64" not in header:
            raise MediaValidationError("INVALID_FRAME", "Frame data URL must be base64-encoded.")
        return stripped[comma_idx + 1 :]
    return stripped


def decode_base64_frame(
    *,
    data: str,
    sequence: int,
    timestamp_ms: int,
    encoding: str,
    max_frame_bytes: int,
    max_width: int,
    max_height: int,
) -> DecodedFrame:
    """Decode and validate a base64 JPEG frame into a BGR NumPy array."""
    if sequence < 0 or timestamp_ms < 0:
        raise MediaValidationError("INVALID_FRAME", "Sequence and timestamp must be non-negative.")

    if encoding != "jpeg":
        raise MediaValidationError("INVALID_FRAME", "Only JPEG frame encoding is supported.")

    b64_payload = _strip_data_url_prefix(data)
    if not b64_payload:
        raise MediaValidationError("INVALID_FRAME", "Frame payload is empty.")

    # Fast pre-check on base64 length (~4/3 expansion) before allocating decoded bytes
    max_b64_chars = ((max_frame_bytes + 2) // 3) * 4 + 4
    if len(b64_payload) > max_b64_chars:
        raise MediaValidationError(
            "FRAME_TOO_LARGE",
            f"Frame exceeds maximum allowed size of {max_frame_bytes} bytes.",
            status_code=413,
        )

    try:
        raw_bytes = base64.b64decode(b64_payload, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise MediaValidationError("INVALID_FRAME", "Invalid base64 frame payload.") from exc

    size_bytes = len(raw_bytes)
    if size_bytes == 0:
        raise MediaValidationError("INVALID_FRAME", "Decoded frame payload is empty.")
    if size_bytes > max_frame_bytes:
        raise MediaValidationError(
            "FRAME_TOO_LARGE",
            f"Frame size ({size_bytes} bytes) exceeds limit ({max_frame_bytes} bytes).",
            status_code=413,
        )

    # Verify JPEG SOI marker (0xFF 0xD8 0xFF)
    if len(raw_bytes) < 3 or raw_bytes[:3] != b"\xff\xd8\xff":
        raise MediaValidationError("INVALID_FRAME", "Payload is not a valid JPEG image.")

    buffer = np.frombuffer(raw_bytes, dtype=np.uint8)
    image = cv2.imdecode(buffer, cv2.IMREAD_COLOR)
    if image is None or image.size == 0:
        raise MediaValidationError("INVALID_FRAME", "Unable to decode JPEG frame.")

    if image.ndim != 3 or image.shape[2] != 3:
        raise MediaValidationError("INVALID_FRAME", "Decoded frame must have 3 BGR channels.")

    height, width, channels = image.shape
    if width <= 0 or height <= 0:
        raise MediaValidationError("INVALID_FRAME", "Decoded frame has invalid dimensions.")
    if width > max_width or height > max_height:
        raise MediaValidationError(
            "FRAME_TOO_LARGE",
            f"Frame dimensions {width}x{height} exceed maximum {max_width}x{max_height}.",
            status_code=413,
        )

    return DecodedFrame(
        image=np.ascontiguousarray(image, dtype=np.uint8),
        width=int(width),
        height=int(height),
        channels=int(channels),
        sequence=sequence,
        timestamp_ms=timestamp_ms,
        size_bytes=size_bytes,
    )
