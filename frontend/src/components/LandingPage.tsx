import { ArrowRight, CheckCircle2, Eye, Shield, Upload, Video } from 'lucide-react';
import type { BackendHealthState } from '../hooks/useBackendHealth';
import type { WorkspaceTab } from '../types/system';

interface LandingPageProps {
  healthState: BackendHealthState;
  onNavigate: (tab: Exclude<WorkspaceTab, 'home'>) => void;
}

export function LandingPage({ healthState, onNavigate }: LandingPageProps) {
  const { status, health } = healthState;

  return (
    <div>
      {/* Full-bleed Hero Section with Computer Vision Video/GIF Background */}
      <section className="relative flex min-h-[76vh] items-center overflow-hidden border-b border-slate-800/80 bg-slate-950">
        <img
          src="/hero-times-square.gif"
          alt="Computer vision object detection and tracking walk through Times Square"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Dark scrim for accessible text contrast over busy street footage */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/65 to-slate-950"
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-slate-950/75 px-3.5 py-1 text-xs font-medium text-cyan-300 backdrop-blur">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>YOLO11n + Deep SORT · Real-Time Inference</span>
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Object Detection &amp; Multi-Object Tracking
            </h2>

            <p className="text-base leading-relaxed text-slate-200 sm:text-lg">
              Stream live webcam frames over WebSockets or process uploaded videos
              sequentially with isolated Deep SORT tracking, live analytics, and
              annotated MP4 export.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('live')}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <Video className="h-4 w-4" aria-hidden="true" />
                <span>Launch Live Camera</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-900/80 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:border-slate-500 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Analyze Uploaded Video</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-slate-200 backdrop-blur transition hover:border-slate-600 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span>System Dashboard</span>
              </button>
            </div>

            <div className="flex items-center gap-2 pt-2 text-xs text-slate-300">
              <CheckCircle2
                className={`h-4 w-4 ${
                  status === 'connected'
                    ? 'text-emerald-400'
                    : status === 'loading'
                      ? 'text-amber-400'
                      : 'text-rose-400'
                }`}
                aria-hidden="true"
              />
              <span>
                {status === 'connected' && health
                  ? `Backend online (${health.service} v${health.version})`
                  : status === 'loading'
                    ? 'Connecting to inference backend...'
                    : 'Backend currently offline — check System Dashboard for status'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <Video className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">
              Live WebSocket Pipeline
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Permission-gated webcam capture with front/back mobile camera switching,
              bounded frame backpressure, and optional trajectory trails.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <Upload className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">
              Uploaded Video Processing
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Chunked streaming uploads validated by OpenCV decoding, processed
              sequentially per job, and exported as annotated MP4 files.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">
              Isolated &amp; Privacy-First
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Each session owns an isolated Deep SORT tracker with temporary IDs only —
              no facial recognition and no stored webcam frames.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
