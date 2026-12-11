import type { LiveResultMessage } from '../types/system';
import { Panel, Stat } from './ui';

interface AnalyticsPanelProps {
  result: LiveResultMessage | null;
  clientSkippedFrames: number;
}

export function AnalyticsPanel({ result, clientSkippedFrames }: AnalyticsPanelProps) {
  const metrics = result?.metrics;
  const classCounts = result ? Object.entries(result.class_counts) : [];
  const maxClassCount = classCounts.reduce((max, [, count]) => Math.max(max, count), 1);
  const detections = result?.detections ?? [];

  const timings = metrics
    ? [
        { label: 'YOLO Inference', ms: metrics.inference_ms },
        { label: 'Deep SORT Tracking', ms: metrics.tracking_ms },
        { label: 'Total Backend Frame', ms: metrics.total_ms },
      ]
    : [];
  const maxMs = Math.max(...timings.map((t) => t.ms), 1);

  return (
    <Panel
      aria-label="Live analytics"
      title="Telemetry"
      meta={result ? `Seq #${result.sequence}` : 'Idle'}
    >
      {metrics ? (
        <div className="space-y-10">
          <div className="grid grid-cols-2 gap-6">
            <Stat label="Active Tracks (Frame)" value={metrics.active_tracks} size="lg" />
            <Stat label="Cumulative Session IDs" value={metrics.cumulative_tracks} size="lg" />
          </div>

          <div className="flex items-end justify-between border-y border-white/10 py-5">
            <div>
              <p className="font-mono text-[10.5px] tracking-[0.14em] text-white/45 uppercase">
                End-to-End FPS
              </p>
              <p className="mt-2 text-3xl font-medium tracking-[-0.03em] text-white tabular-nums">
                {metrics.fps.toFixed(1)}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-[10.5px] tracking-[0.14em] text-white/45 uppercase">
                Skipped (Backpressure)
              </p>
              <p className="mt-2 font-mono text-lg text-white/70 tabular-nums">
                {metrics.dropped_frames + clientSkippedFrames}
              </p>
            </div>
          </div>

          <dl className="space-y-4">
            {timings.map(({ label, ms }) => (
              <div key={label}>
                <div className="flex justify-between text-xs">
                  <dt className="text-white/50">{label}</dt>
                  <dd className="font-mono text-white tabular-nums">{ms.toFixed(1)} ms</dd>
                </div>
                <div className="mt-2 h-px w-full bg-white/10">
                  <div
                    className="h-px bg-white transition-[width] duration-500 ease-out"
                    style={{ width: `${Math.round((ms / maxMs) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </dl>

          <div>
            <h4 className="font-mono text-[10.5px] tracking-[0.14em] text-white/45 uppercase">
              Object Counts by Class
            </h4>
            {classCounts.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {classCounts.map(([clsName, count]) => (
                  <li key={clsName} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-3 text-sm">
                    <span className="truncate text-white/80">{clsName}</span>
                    <span className="h-1.5 bg-white/10">
                      <span
                        className="block h-full bg-white transition-[width] duration-500 ease-out"
                        style={{ width: `${Math.round((count / maxClassCount) * 100)}%` }}
                      />
                    </span>
                    <span className="text-right font-mono text-white tabular-nums">{count}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-white/40">No confirmed tracks in current frame.</p>
            )}
          </div>

          {detections.length > 0 && (
            <div>
              <h4 className="font-mono text-[10.5px] tracking-[0.14em] text-white/45 uppercase">
                Active Track List
              </h4>
              <ul className="no-scrollbar mt-4 max-h-44 divide-y divide-white/[0.07] overflow-y-auto border-y border-white/10 font-mono text-xs">
                {detections.map((det, idx) => (
                  <li
                    key={`${det.track_id ?? 'untracked'}-${idx}`}
                    className="flex items-center justify-between py-2.5"
                  >
                    <span className="flex items-center gap-3">
                      <span className="border border-white/25 px-1.5 text-white">
                        #{det.track_id ?? '—'}
                      </span>
                      <span className="text-white/70">{det.class_name}</span>
                    </span>
                    <span className="text-white/45 tabular-nums">
                      {(det.confidence * 100).toFixed(0)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs leading-relaxed text-white/35">
            Track IDs are temporary within this session and are not identity information.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-6 opacity-40">
            <Stat label="Active tracks" value="—" size="lg" />
            <Stat label="Session IDs" value="—" size="lg" />
          </div>
          <p className="text-sm leading-relaxed text-white/40">
            Start the camera to stream frames and see detection and tracking telemetry here in
            real time.
          </p>
        </div>
      )}
    </Panel>
  );
}
