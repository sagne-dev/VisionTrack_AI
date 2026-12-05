import { Activity, AlertTriangle, CheckCircle2, ShieldCheck, Upload, Video } from 'lucide-react';
import type { BackendHealthState } from '../hooks/useBackendHealth';
import { getApiBaseUrl } from '../services/api';

interface OverviewPanelProps {
  healthState: BackendHealthState;
  onNavigate: (tab: 'live' | 'upload') => void;
}

export function OverviewPanel({ healthState, onNavigate }: OverviewPanelProps) {
  const { status, health, config, error, lastCheckedAt, refresh } = healthState;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-xs font-medium text-cyan-300">
              Phase 1 — Foundation
            </span>
            <h2 className="text-xl font-semibold text-white">
              System Connectivity &amp; Public Configuration
            </h2>
            <p className="text-sm text-slate-400">
              Verifying FastAPI backend availability at{' '}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-slate-200">
                {getApiBaseUrl()}
              </code>
            </p>
          </div>
          {lastCheckedAt && (
            <span className="text-xs text-slate-500">
              Last checked: {lastCheckedAt}
            </span>
          )}
        </div>

        {status === 'error' && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>
                Backend unreachable ({error ?? 'Connection error'}). Ensure FastAPI is running.
              </span>
            </div>
            <button
              type="button"
              onClick={refresh}
              className="rounded-md border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-xs font-medium text-rose-100 transition hover:bg-rose-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              Retry
            </button>
          </div>
        )}

        {status === 'connected' && health && config && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Service Status</span>
              </div>
              <p className="mt-2 text-lg font-semibold text-white uppercase">
                {health.status}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {health.service} v{health.version}
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Activity className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                <span>Default Confidence</span>
              </div>
              <p className="mt-2 text-lg font-semibold text-white">
                {config.default_confidence_threshold.toFixed(2)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Configurable per session in later phases
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                <span>Upload Limits</span>
              </div>
              <p className="mt-2 text-lg font-semibold text-white">
                {config.max_upload_mb} MB
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Max {config.max_video_seconds}s / {config.max_video_frames} frames
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Upload className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>Allowed Formats</span>
              </div>
              <p className="mt-2 text-sm font-medium text-white">
                {config.supported_video_extensions.join(', ')}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Validated on server before decoding
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
          <div className="flex items-center gap-2.5 text-white">
            <Video className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            <h3 className="font-medium">Live Webcam Detection</h3>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Browser camera capture over WebSockets with isolated per-session Deep SORT
            tracking. Scheduled for Phases 2–5.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('live')}
            className="mt-4 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            View Live Workspace Status
          </button>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
          <div className="flex items-center gap-2.5 text-white">
            <Upload className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            <h3 className="font-medium">Uploaded Video Analysis</h3>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Sequential frame processing, annotated video export, and automatic temporary
            file cleanup. Scheduled for Phases 2–6.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="mt-4 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            View Upload Workspace Status
          </button>
        </div>
      </section>
    </div>
  );
}
