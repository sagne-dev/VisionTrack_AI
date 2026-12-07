"""Phase 5 WebSocket route (/ws/live) with bounded queue backpressure and per-session tracking."""

from __future__ import annotations

import asyncio
import json
import time
from collections import deque
from dataclasses import dataclass, field
from uuid import uuid4

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status
from fastapi.concurrency import run_in_threadpool
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.schemas.live import (
    LiveConfigAckMessage,
    LiveConfigMessage,
    LiveErrorMessage,
    LiveFrameMessage,
    LiveMetrics,
    LiveResultMessage,
    LiveSkippedMessage,
)
from app.services.detector import DetectionService, count_detections_by_class
from app.services.frame_decoder import MediaValidationError, decode_base64_frame
from app.services.renderer import annotate_frame, encode_jpeg_base64
from app.services.tracker import ObjectTracker, TrackerSessionManager

router = APIRouter(tags=["live"])


@dataclass
class _SessionState:
    confidence_threshold: float
    class_filter: list[str] = field(default_factory=list)
    show_trails: bool = False
    last_sequence: int = -1
    dropped_frames: int = 0
    frame_times: deque[float] = field(default_factory=lambda: deque(maxlen=20))


def _is_origin_allowed(origin: str | None, settings: Settings) -> bool:
    if origin is None:
        return True
    return origin in settings.cors_origins


async def _send_json_safe(websocket: WebSocket, payload: dict) -> bool:
    try:
        await websocket.send_json(payload)
        return True
    except (WebSocketDisconnect, RuntimeError):
        return False


@router.websocket("/ws/live")
async def live_websocket(websocket: WebSocket) -> None:
    """Process live browser webcam frames with isolated YOLO + Deep SORT state."""
    settings: Settings = getattr(websocket.app.state, "settings", None) or get_settings()
    origin = websocket.headers.get("origin")
    if not _is_origin_allowed(origin, settings):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await websocket.accept()

    detector: DetectionService = websocket.app.state.detector
    session_manager: TrackerSessionManager = websocket.app.state.tracker_sessions
    session_id = f"ws_{uuid4().hex}"
    try:
        tracker: ObjectTracker = await run_in_threadpool(
            session_manager.create_session, session_id
        )
    except Exception:
        await _send_json_safe(
            websocket,
            LiveErrorMessage(
                code="PROCESSING_FAILED",
                message="Unable to initialize live tracking session.",
            ).model_dump(),
        )
        await websocket.close(code=status.WS_1011_INTERNAL_ERROR)
        return

    state = _SessionState(confidence_threshold=settings.confidence_threshold)
    # Bounded single-slot queue: latest-frame-wins prevents unbounded backlog under CPU load.
    frame_queue: asyncio.Queue[LiveFrameMessage | None] = asyncio.Queue(maxsize=1)
    max_ws_chars = ((settings.max_frame_bytes + 2) // 3) * 4 + 4096

    async def _receive_loop() -> None:
        try:
            while True:
                raw_text = await websocket.receive_text()
                if len(raw_text) > max_ws_chars:
                    err = LiveErrorMessage(
                        code="FRAME_TOO_LARGE",
                        message="WebSocket message exceeds maximum allowed frame payload size.",
                    )
                    await _send_json_safe(websocket, err.model_dump())
                    continue

                try:
                    raw_obj = json.loads(raw_text)
                except json.JSONDecodeError:
                    err = LiveErrorMessage(
                        code="INVALID_FRAME",
                        message="WebSocket payload must be valid JSON.",
                    )
                    await _send_json_safe(websocket, err.model_dump())
                    continue

                msg_type = raw_obj.get("type") if isinstance(raw_obj, dict) else None
                if msg_type == "config":
                    try:
                        cfg = LiveConfigMessage.model_validate(raw_obj)
                    except ValidationError:
                        err = LiveErrorMessage(
                            code="INVALID_CONFIG",
                            message="Invalid live configuration update.",
                        )
                        await _send_json_safe(websocket, err.model_dump())
                        continue

                    if cfg.confidence_threshold is not None:
                        state.confidence_threshold = cfg.confidence_threshold
                    if cfg.class_filter is not None:
                        state.class_filter = [
                            c.strip() for c in cfg.class_filter if c.strip()
                        ]
                    if cfg.show_trails is not None:
                        state.show_trails = cfg.show_trails
                    ack = LiveConfigAckMessage(
                        confidence_threshold=state.confidence_threshold,
                        class_filter=state.class_filter,
                        show_trails=state.show_trails,
                    )
                    await _send_json_safe(websocket, ack.model_dump())
                    continue

                if msg_type != "frame":
                    err = LiveErrorMessage(
                        code="INVALID_MESSAGE",
                        message="Unsupported WebSocket message type.",
                    )
                    await _send_json_safe(websocket, err.model_dump())
                    continue

                try:
                    frame_msg = LiveFrameMessage.model_validate(raw_obj)
                except ValidationError:
                    err = LiveErrorMessage(
                        code="INVALID_FRAME",
                        message="Invalid frame message fields.",
                    )
                    await _send_json_safe(websocket, err.model_dump())
                    continue

                if frame_msg.sequence <= state.last_sequence:
                    skipped = LiveSkippedMessage(
                        sequence=frame_msg.sequence,
                        reason="stale_sequence",
                    )
                    await _send_json_safe(websocket, skipped.model_dump())
                    continue

                state.last_sequence = frame_msg.sequence

                if frame_queue.full():
                    try:
                        dropped = frame_queue.get_nowait()
                        if dropped is not None:
                            state.dropped_frames += 1
                            skipped = LiveSkippedMessage(
                                sequence=dropped.sequence,
                                reason="queue_full",
                            )
                            await _send_json_safe(websocket, skipped.model_dump())
                    except asyncio.QueueEmpty:
                        pass

                await frame_queue.put(frame_msg)
        except WebSocketDisconnect:
            pass
        finally:
            if frame_queue.full():
                try:
                    frame_queue.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            await frame_queue.put(None)

    def _process_single_frame(msg: LiveFrameMessage) -> LiveResultMessage:
        total_start = time.perf_counter()
        decoded = decode_base64_frame(
            data=msg.data,
            sequence=msg.sequence,
            timestamp_ms=msg.timestamp_ms,
            encoding=msg.encoding,
            max_frame_bytes=settings.max_frame_bytes,
            max_width=settings.max_frame_width,
            max_height=settings.max_frame_height,
        )

        conf = (
            msg.confidence_threshold
            if msg.confidence_threshold is not None
            else state.confidence_threshold
        )
        cls_filter = (
            msg.class_filter if msg.class_filter is not None else state.class_filter
        )

        detections, inference_ms = detector.detect(
            decoded.image,
            confidence_threshold=conf,
            class_filter=cls_filter or None,
        )

        track_start = time.perf_counter()
        tracking_res = tracker.update(decoded.image, detections)
        tracking_ms = round((time.perf_counter() - track_start) * 1000.0, 2)

        annotated = annotate_frame(
            decoded.image,
            tracking_res.tracks or detections,
            trails=tracking_res.trails if state.show_trails else None,
        )
        annotated_b64 = encode_jpeg_base64(annotated)
        total_ms = round((time.perf_counter() - total_start) * 1000.0, 2)

        now = time.perf_counter()
        state.frame_times.append(now)
        fps = 0.0
        if len(state.frame_times) >= 2:
            elapsed = state.frame_times[-1] - state.frame_times[0]
            if elapsed > 0:
                fps = round((len(state.frame_times) - 1) / elapsed, 2)

        return LiveResultMessage(
            sequence=decoded.sequence,
            timestamp_ms=decoded.timestamp_ms,
            width=decoded.width,
            height=decoded.height,
            annotated_frame=annotated_b64,
            metrics=LiveMetrics(
                fps=fps,
                inference_ms=inference_ms,
                tracking_ms=tracking_ms,
                total_ms=total_ms,
                active_tracks=tracking_res.active_confirmed_tracks,
                cumulative_tracks=tracking_res.cumulative_unique_tracks,
                dropped_frames=state.dropped_frames,
            ),
            detections=tracking_res.tracks,
            class_counts=count_detections_by_class(tracking_res.tracks),
        )

    async def _process_loop() -> None:
        while True:
            msg = await frame_queue.get()
            if msg is None:
                break
            try:
                result = await run_in_threadpool(_process_single_frame, msg)
                sent = await _send_json_safe(websocket, result.model_dump())
                if not sent:
                    break
            except MediaValidationError as exc:
                err = LiveErrorMessage(
                    code=exc.code,
                    message=exc.message,
                    sequence=msg.sequence,
                )
                await _send_json_safe(websocket, err.model_dump())
            except Exception:
                err = LiveErrorMessage(
                    code="PROCESSING_FAILED",
                    message="Failed to process live frame.",
                    sequence=msg.sequence,
                )
                await _send_json_safe(websocket, err.model_dump())

    try:
        await asyncio.gather(_receive_loop(), _process_loop())
    finally:
        session_manager.close_session(session_id)
