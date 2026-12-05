import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, CameraOff, CheckCircle2, Loader2 } from 'lucide-react';
import { useWebcam } from '../hooks/useWebcam';
import { validateFrame } from '../services/api';
import type { FrameValidationResponse, PublicConfigResponse } from '../types/system';

interface LiveCameraWorkspaceProps {
  config: PublicConfigResponse | null;
}

const CAPTURE_INTERVAL_MS = 500; // 2 FPS bounded validation rate for Phase 2

export function LiveCameraWorkspace({ config }: LiveCameraWorkspaceProps) {
  const { videoRef, status, errorMessage, startCamera, stopCamera, captureJpegFrame } =
    useWebcam();

  const [lastValidation, setLastValidation] = useState<FrameValidationResponse | null>(null);
  const [frameError, setFrameError] = useState<string | null>(null);
  const [skippedFrames, setSkippedFrames] = useState(0);
  const inFlightRef = useRef(false);

  const maxFps = Math.min(config?.max_live_fps ?? 15, Math.round(1000 / CAPTURE_INTERVAL_MS));

  useEffect(() => {
    if (status !== 'active') {
      inFlightRef.current = false;
      return;
    }

    const intervalId = window.setInterval(() => {
      if (inFlightRef.current) {
        setSkippedFrames((prev) => prev + 1);
        return;
      }

      const frame = captureJpegFrame(0.8);
      if (!frame) {
        return;
      }

      inFlightRef.current = true;
      validateFrame({
        sequence: frame.sequence,
        timestamp_ms: frame.timestampMs,
        encoding: 'jpeg',
        data: frame.dataUrl,
      })
        .then((res) => {
          setLastValidation(res);
          setFrameError(null);
        })
        .catch((err: unknown) => {
          setFrameError(err instanceof Error ? err.message : 'Frame validation failed.');
        })
        .finally(() => {
          inFlightRef.current = false;
        });
    }, CAPTURE_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [status, captureJpegFrame]);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Live Camera Input</h2>
            <p className="text-xs text-slate-400">
              Phase 2 frame capture &amp; backend JPEG validation (capped at {maxFps} FPS;
              detection &amp; tracking start in Phases 3–5).
            </p>
          </div>

          <div className="flex items-center gap-2">
            {status !== 'active' ? (
              <button
                type="button"
                onClick={() => void startCamera()}
                disabled={status === 'requesting'}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                {status === 'requesting' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{status === 'requesting' ? 'Requesting...' : 'Start Camera'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <CameraOff className="h-4 w-4" aria-hidden="true" />
                <span>Stop Camera</span>
              </button>
            )}
          </div>
        </div>

        {(status === 'permission_denied' || status === 'unavailable' || status === 'error') &&
          errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

        <div className="relative aspect-video overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
          <video
            ref={videoRef}
            muted
            playsInline
            className={`h-full w-full object-contain ${status === 'active' ? 'block' : 'hidden'}`}
          />
          {status !== 'active' && (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-slate-400">
              <Camera className="h-8 w-8 text-slate-600" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-300">
                Camera is inactive
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Click Start Camera to grant browser permission. Frames are validated in memory
                and are not stored on disk.
              </p>
            </div>
          )}
        </div>
      </section>

      <aside className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <h3 className="text-sm font-semibold text-white">Frame Validation Telemetry</h3>

        {frameError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            {frameError}
          </div>
        )}

        {lastValidation ? (
          <dl className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <dt className="flex items-center gap-1.5 text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>Status</span>
              </dt>
              <dd className="font-medium text-emerald-300">Valid ({lastValidation.color_format})</dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Sequence</dt>
              <dd className="font-mono text-slate-200">#{lastValidation.sequence}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Resolution</dt>
              <dd className="font-mono text-slate-200">
                {lastValidation.width} × {lastValidation.height}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">JPEG Payload</dt>
              <dd className="font-mono text-slate-200">
                {(lastValidation.size_bytes / 1024).toFixed(1)} KB
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">Skipped (Backpressure)</dt>
              <dd className="font-mono text-slate-200">{skippedFrames}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-xs text-slate-500">
            Start the camera to capture and validate live JPEG frames against the backend.
          </p>
        )}
      </aside>
    </div>
  );
}
