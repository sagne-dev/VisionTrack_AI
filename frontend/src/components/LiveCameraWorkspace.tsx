import { useEffect, useMemo } from 'react';
import { Camera, CameraOff, Loader2, RefreshCw, SwitchCamera } from 'lucide-react';
import { useLiveWebSocket } from '../hooks/useLiveWebSocket';
import { useWebcam } from '../hooks/useWebcam';
import type { DetectionSettings, PublicConfigResponse } from '../types/system';
import { AnalyticsPanel } from './AnalyticsPanel';
import { Alert, Button, PageHeader, Panel, Slider, StatusDot, TextField, Toggle, Viewfinder } from './ui';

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

  const metrics = latestResult?.metrics;
  const isLive = isCameraBusy && wsStatus === 'connected';
  const cameraLabel = facingMode === 'user' ? 'Front' : 'Back';
  const errorText =
    ((status === 'permission_denied' || status === 'unavailable' || status === 'error') &&
      errorMessage) ||
    wsError;

  return (
    <div className="space-y-14">
      <PageHeader
        index="02"
        section="Live"
        title={
          <>
            Live detection
            <br />
            <span className="text-white/35">&amp; tracking.</span>
          </>
        }
        description={
          <>
            Frames stream over <code className="font-mono text-white/75">/ws/live</code> to YOLO11n
            and an isolated Deep SORT tracker, capped at {targetFps} fps. Nothing is written to disk.
          </>
        }
        aside={
          <span className="inline-flex items-center gap-2.5 rounded-full border border-white/15 px-4 py-2 font-mono text-[11px] tracking-[0.12em] text-white/70 uppercase">
            <StatusDot
              tone={
                wsStatus === 'connected'
                  ? 'live'
                  : wsStatus === 'connecting' || wsStatus === 'reconnecting'
                    ? 'pending'
                    : wsStatus === 'error'
                      ? 'error'
                      : 'idle'
              }
            />
            <span>WS: {wsStatus}</span>
          </span>
        }
      />

      {errorText ? <Alert>{errorText}</Alert> : null}

      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Stage */}
        <section className="min-w-0">
          <Viewfinder className="aspect-video overflow-hidden border border-white/10 bg-[#0b0b0b]">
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
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
                />
                <span
                  aria-hidden="true"
                  className="relative h-14 w-14 rounded-full border border-white/25 after:absolute after:top-1/2 after:left-1/2 after:h-1.5 after:w-1.5 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:bg-white"
                />
                <p className="relative mt-8 text-xl font-medium tracking-[-0.02em] text-white">
                  {status === 'requesting' ? 'Waiting for permission…' : 'Camera is inactive'}
                </p>
                <p className="relative mt-2 max-w-sm text-sm leading-relaxed text-white/45">
                  Start the camera to grant access and begin streaming frames for detection and
                  tracking.
                </p>
              </div>
            )}

            {/* HUD */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-7 flex justify-between font-mono text-[10px] tracking-[0.16em] text-white/85 uppercase [text-shadow:0_1px_6px_rgba(0,0,0,0.6)]"
            >
              <span className="flex items-center gap-2">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${isLive ? 'animate-blink bg-[#ff3b30]' : 'bg-white/30'}`}
                />
                {isLive ? 'Live' : 'Standby'}
              </span>
              <span>Cam · {cameraLabel}</span>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 bottom-7 flex justify-between font-mono text-[10px] tracking-[0.16em] text-white/85 uppercase [text-shadow:0_1px_6px_rgba(0,0,0,0.6)]"
            >
              <span>
                {metrics
                  ? `${metrics.fps.toFixed(1)} fps · ${metrics.total_ms.toFixed(0)} ms`
                  : `— fps · ${targetFps} max`}
              </span>
              <span>Seq {String(latestResult?.sequence ?? 0).padStart(6, '0')}</span>
            </div>
          </Viewfinder>

          {/* Transport bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {!isCameraBusy ? (
                <Button
                  variant="primary"
                  onClick={() => void startCamera()}
                  disabled={status === 'requesting'}
                >
                  {status === 'requesting' ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{status === 'requesting' ? 'Requesting...' : 'Start Camera'}</span>
                </Button>
              ) : (
                <Button variant="primary" onClick={stopCamera}>
                  <CameraOff className="h-4 w-4" aria-hidden="true" />
                  <span>Stop Camera</span>
                </Button>
              )}

              <Button
                onClick={() => void flipCamera()}
                disabled={status === 'requesting' || status === 'switching'}
                aria-label={`Flip camera (currently ${facingMode === 'user' ? 'front' : 'back'})`}
              >
                <SwitchCamera className="h-4 w-4" aria-hidden="true" />
                <span>{cameraLabel}</span>
              </Button>

              {status === 'active' && wsStatus === 'error' && (
                <Button variant="ghost" onClick={reconnect}>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Reconnect</span>
                </Button>
              )}
            </div>

            <p className="font-mono text-[11px] tracking-[0.12em] text-white/35 uppercase">
              Capture {captureIntervalMs} ms · JPEG 0.75
            </p>
          </div>
        </section>

        {/* Rail */}
        <aside className="space-y-12">
          <Panel title="Detection controls">
            <div className="space-y-8">
              <Slider
                id="confidence-slider"
                label="Confidence Threshold"
                value={confidence}
                min={0.05}
                max={0.95}
                step={0.05}
                onChange={(v) => onUpdateSettings({ ...settings, confidenceThreshold: v })}
              />
              <TextField
                id="class-filter-input"
                label="Class Filter (comma-separated, optional)"
                value={classFilterText}
                onChange={(e) => onUpdateSettings({ ...settings, classFilterText: e.target.value })}
                placeholder="person, car, bottle"
              />
              <Toggle
                label="Show Trajectory Trails"
                checked={showTrails}
                onChange={(checked) => onUpdateSettings({ ...settings, showTrails: checked })}
              />
            </div>
          </Panel>

          <AnalyticsPanel result={latestResult} clientSkippedFrames={clientSkippedFrames} />
        </aside>
      </div>
    </div>
  );
}
