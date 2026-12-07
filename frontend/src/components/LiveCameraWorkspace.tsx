import { useEffect, useMemo } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  SwitchCamera,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useLiveWebSocket } from '../hooks/useLiveWebSocket';
import { useWebcam } from '../hooks/useWebcam';
import type { DetectionSettings, PublicConfigResponse } from '../types/system';
import { AnalyticsPanel } from './AnalyticsPanel';

interface LiveCameraWorkspaceProps {
  config: PublicConfigResponse | null;
  settings: DetectionSettings;
  onUpdateSettings: (next: DetectionSettings) => void;
}

export function LiveCameraWorkspace({
  config,
  settings,
  onUpdateSettings,
}: LiveCameraWorkspaceProps) {
  const {
    videoRef,
    status,
    facingMode,
    errorMessage,
    startCamera,
    stopCamera,
    flipCamera,
    captureJpegFrame,
  } = useWebcam();

  const { confidenceThreshold: confidence, classFilterText, showTrails } = settings;

  const classFilter = useMemo(
    () =>
      classFilterText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [classFilterText],
  );

  const isCameraBusy = status === 'active' || status === 'switching';

  const { wsStatus, latestResult, wsError, clientSkippedFrames, sendFrame, reconnect } =
    useLiveWebSocket({
      enabled: isCameraBusy,
      confidenceThreshold: confidence,
      classFilter,
      showTrails,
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

            <button
              type="button"
              onClick={() => void flipCamera()}
              disabled={status === 'requesting' || status === 'switching'}
              aria-label={`Flip camera (currently ${facingMode === 'user' ? 'front' : 'back'})`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <SwitchCamera className="h-4 w-4" aria-hidden="true" />
              <span>{facingMode === 'user' ? 'Front' : 'Back'}</span>
            </button>

            {!isCameraBusy ? (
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
              isCameraBusy && !latestResult ? 'block' : 'hidden'
            }`}
          />

          {isCameraBusy && latestResult && (
            <img
              src={`data:image/jpeg;base64,${latestResult.annotated_frame}`}
              alt="Live annotated camera output"
              className="h-full w-full object-contain"
            />
          )}

          {!isCameraBusy && (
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
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  confidenceThreshold: Number(e.target.value),
                })
              }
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
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  classFilterText: e.target.value,
                })
              }
              placeholder="e.g. person, car, bottle"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-300">
            <span>Show Trajectory Trails</span>
            <input
              type="checkbox"
              checked={showTrails}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  showTrails: e.target.checked,
                })
              }
              className="h-4 w-4 accent-cyan-400"
            />
          </label>
        </section>

        <AnalyticsPanel
          result={latestResult}
          clientSkippedFrames={clientSkippedFrames}
        />
      </aside>
    </div>
  );
}
