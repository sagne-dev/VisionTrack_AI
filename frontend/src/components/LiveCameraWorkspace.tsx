import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Camera,
  CameraOff,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useLiveWebSocket } from '../hooks/useLiveWebSocket';
import { useWebcam } from '../hooks/useWebcam';
import type { PublicConfigResponse } from '../types/system';

interface LiveCameraWorkspaceProps {
  config: PublicConfigResponse | null;
}

export function LiveCameraWorkspace({ config }: LiveCameraWorkspaceProps) {
  const { videoRef, status, errorMessage, startCamera, stopCamera, captureJpegFrame } =
    useWebcam();

  const [confidence, setConfidence] = useState<number>(
    config?.default_confidence_threshold ?? 0.5,
  );
  const [classFilterText, setClassFilterText] = useState('');

  const classFilter = useMemo(
    () =>
      classFilterText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [classFilterText],
  );

  const { wsStatus, latestResult, wsError, clientSkippedFrames, sendFrame, reconnect } =
    useLiveWebSocket({
      enabled: status === 'active',
      confidenceThreshold: confidence,
      classFilter,
    });

  const targetFps = Math.min(config?.max_live_fps ?? 10, 10);
  const captureIntervalMs = Math.max(100, Math.round(1000 / targetFps));

  useEffect(() => {
    if (status !== 'active' || wsStatus !== 'connected') {
      return;
    }

    const intervalId = window.setInterval(() => {
      const frame = captureJpegFrame(0.75);
      if (frame) {
        sendFrame(frame);
      }
    }, captureIntervalMs);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [status, wsStatus, captureIntervalMs, captureJpegFrame, sendFrame]);

  const metrics = latestResult?.metrics;
  const classCounts = latestResult ? Object.entries(latestResult.class_counts) : [];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Live Detection &amp; Tracking</h2>
            <p className="text-xs text-slate-400">
              WebSocket stream (<code className="text-slate-300">/ws/live</code>) with
              isolated Deep SORT tracking (capped at {targetFps} FPS).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                wsStatus === 'connected'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : wsStatus === 'connecting' || wsStatus === 'reconnecting'
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                    : wsStatus === 'error'
                      ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
              }`}
            >
              {wsStatus === 'connected' ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="capitalize">WS: {wsStatus}</span>
            </span>

            {status === 'active' && wsStatus === 'error' && (
              <button
                type="button"
                onClick={reconnect}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reconnect</span>
              </button>
            )}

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

        {((status === 'permission_denied' || status === 'unavailable' || status === 'error') &&
          errorMessage) ||
        wsError ? (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{errorMessage ?? wsError}</span>
          </div>
        ) : null}

        <div className="relative aspect-video overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
          {/* Hidden/fallback video element used for camera capture */}
          <video
            ref={videoRef}
            muted
            playsInline
            className={`h-full w-full object-contain ${
              status === 'active' && !latestResult ? 'block' : 'hidden'
            }`}
          />

          {status === 'active' && latestResult && (
            <img
              src={`data:image/jpeg;base64,${latestResult.annotated_frame}`}
              alt="Live annotated camera output"
              className="h-full w-full object-contain"
            />
          )}

          {status !== 'active' && (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-slate-400">
              <Camera className="h-8 w-8 text-slate-600" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-300">Camera is inactive</p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Click Start Camera to grant permission and stream frames for YOLO detection
                and Deep SORT tracking. Frames are not saved to disk.
              </p>
            </div>
          )}
        </div>
      </section>

      <aside className="space-y-4">
        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <SlidersHorizontal className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h3>Detection Controls</h3>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="confidence-slider" className="text-slate-300">
                Confidence Threshold
              </label>
              <span className="font-mono text-cyan-300">{confidence.toFixed(2)}</span>
            </div>
            <input
              id="confidence-slider"
              type="range"
              min={0.05}
              max={0.95}
              step={0.05}
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
              className="mt-2 w-full accent-cyan-400"
            />
          </div>

          <div>
            <label htmlFor="class-filter-input" className="block text-xs text-slate-300">
              Class Filter (comma-separated, optional)
            </label>
            <input
              id="class-filter-input"
              type="text"
              value={classFilterText}
              onChange={(e) => setClassFilterText(e.target.value)}
              placeholder="e.g. person, car, bottle"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </section>

        <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Activity className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h3>Live Pipeline Metrics</h3>
          </div>

          {metrics ? (
            <>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
                  <dt className="text-slate-400">Pipeline FPS</dt>
                  <dd className="font-mono text-slate-100">{metrics.fps.toFixed(1)}</dd>
                </div>
                <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
                  <dt className="text-slate-400">YOLO Inference</dt>
                  <dd className="font-mono text-slate-100">{metrics.inference_ms.toFixed(1)} ms</dd>
                </div>
                <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
                  <dt className="text-slate-400">Deep SORT Tracking</dt>
                  <dd className="font-mono text-slate-100">{metrics.tracking_ms.toFixed(1)} ms</dd>
                </div>
                <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
                  <dt className="text-slate-400">Active Tracks</dt>
                  <dd className="font-mono text-emerald-300">{metrics.active_tracks}</dd>
                </div>
                <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
                  <dt className="text-slate-400">Cumulative Session Tracks</dt>
                  <dd className="font-mono text-slate-100">{metrics.cumulative_tracks}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Skipped (Backpressure)</dt>
                  <dd className="font-mono text-slate-300">
                    {metrics.dropped_frames + clientSkippedFrames}
                  </dd>
                </div>
              </dl>

              <div className="pt-2">
                <h4 className="text-xs font-medium text-slate-300">Object Counts by Class</h4>
                {classCounts.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {classCounts.map(([clsName, count]) => (
                      <li
                        key={clsName}
                        className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                      >
                        {clsName}: <span className="font-mono text-cyan-300">{count}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">No confirmed tracks in frame.</p>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500">
              Metrics will appear once live frames are processed over WebSocket.
            </p>
          )}
        </section>
      </aside>
    </div>
  );
}
