import { Activity, Layers } from 'lucide-react';
import type { LiveResultMessage } from '../types/system';

interface AnalyticsPanelProps {
  result: LiveResultMessage | null;
  clientSkippedFrames: number;
}

export function AnalyticsPanel({ result, clientSkippedFrames }: AnalyticsPanelProps) {
  const metrics = result?.metrics;
  const classCounts = result ? Object.entries(result.class_counts) : [];
  const maxClassCount = classCounts.reduce((max, [, count]) => Math.max(max, count), 1);
  const detections = result?.detections ?? [];

  return (
    <section
      aria-label="Live analytics"
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Activity className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h3>Live Analytics</h3>
        </div>
        {result && (
          <span className="font-mono text-[11px] text-slate-500">
            Seq #{result.sequence}
          </span>
        )}
      </div>

      {metrics ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-[11px] text-slate-400">Active Tracks (Frame)</p>
              <p className="mt-1 font-mono text-lg font-semibold text-emerald-300">
                {metrics.active_tracks}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-[11px] text-slate-400">Cumulative Session IDs</p>
              <p className="mt-1 font-mono text-lg font-semibold text-cyan-300">
                {metrics.cumulative_tracks}
              </p>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500">
            Track IDs are temporary within this session and are not identity information.
          </p>

          <dl className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
              <dt className="text-slate-400">End-to-End FPS</dt>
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
              <dt className="text-slate-400">Total Backend Frame</dt>
              <dd className="font-mono text-slate-100">{metrics.total_ms.toFixed(1)} ms</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Skipped (Backpressure)</dt>
              <dd className="font-mono text-slate-300">
                {metrics.dropped_frames + clientSkippedFrames}
              </dd>
            </div>
          </dl>

          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Layers className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              <h4>Object Counts by Class</h4>
            </div>
            {classCounts.length > 0 ? (
              <ul className="space-y-1.5">
                {classCounts.map(([clsName, count]) => (
                  <li key={clsName} className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-200">
                      <span>{clsName}</span>
                      <span className="font-mono text-cyan-300">{count}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-cyan-400/80"
                        style={{ width: `${Math.round((count / maxClassCount) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">No confirmed tracks in current frame.</p>
            )}
          </div>

          {detections.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <h4 className="text-xs font-medium text-slate-300">Active Track List</h4>
              <ul className="max-h-32 space-y-1 overflow-y-auto pr-1 text-[11px]">
                {detections.map((det, idx) => (
                  <li
                    key={`${det.track_id ?? 'untracked'}-${idx}`}
                    className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/60 px-2 py-1 text-slate-300"
                  >
                    <span>
                      <span className="font-mono text-cyan-300">
                        #{det.track_id ?? '—'}
                      </span>{' '}
                      {det.class_name}
                    </span>
                    <span className="font-mono text-slate-400">
                      {(det.confidence * 100).toFixed(0)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-slate-500">
          Start the camera to stream live frames and view real-time detection and tracking
          analytics.
        </p>
      )}
    </section>
  );
}
