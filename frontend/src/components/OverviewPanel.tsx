import { ArrowUpRight } from 'lucide-react';
import type { BackendHealthState } from '../hooks/useBackendHealth';
import { getApiBaseUrl } from '../services/api';
import { Alert, Button, PageHeader, Reveal, StatusDot } from './ui';

interface OverviewPanelProps {
  healthState: BackendHealthState;
  onNavigate: (tab: 'live' | 'upload' | 'settings') => void;
}

const DESTINATIONS = [
  {
    tab: 'live' as const,
    index: '02',
    title: 'Live Webcam Detection',
    cta: 'Open Live Workspace',
    body: 'Browser camera over WebSockets with per-session Deep SORT tracking.',
  },
  {
    tab: 'upload' as const,
    index: '03',
    title: 'Uploaded Video Analysis',
    cta: 'Open Upload Workspace',
    body: 'Sequential processing, annotated MP4 export, automatic cleanup.',
  },
  {
    tab: 'settings' as const,
    index: '04',
    title: 'Detection Settings',
    cta: 'Configure Settings',
    body: 'Confidence threshold, COCO class filters and trajectory trails.',
  },
];

export function OverviewPanel({ healthState, onNavigate }: OverviewPanelProps) {
  const { status, health, config, error, lastCheckedAt, refresh } = healthState;

  const headline =
    status === 'connected'
      ? 'All systems operational.'
      : status === 'loading'
        ? 'Checking the pipeline…'
        : 'Pipeline offline.';

  return (
    <div className="space-y-20">
      <PageHeader
        index="01"
        section="System"
        title={
          <>
            System
            <br />
            <span className="text-white/35">overview.</span>
          </>
        }
        description="Live health of the inference backend and the limits it enforces on every session and upload."
        aside={
          <div className="space-y-1.5 text-right font-mono text-[11px] text-white/40">
            <p>
              API <span className="text-white/80">{getApiBaseUrl()}</span>
            </p>
            {lastCheckedAt && <p>Last checked {lastCheckedAt}</p>}
          </div>
        }
      />

      {/* Status band */}
      <section className="space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <StatusDot
              tone={status === 'connected' ? 'live' : status === 'loading' ? 'pending' : 'error'}
            />
            <p className="text-2xl font-medium tracking-[-0.02em] text-white md:text-3xl">
              {headline}
            </p>
          </div>
          {status === 'connected' && health && (
            <p className="font-mono text-[11px] tracking-[0.14em] text-white/45 uppercase">
              {health.service} · v{health.version} · {health.status}
            </p>
          )}
        </div>

        {status === 'loading' && (
          <div
            aria-label="Loading backend configuration"
            className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4"
          >
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-44 animate-pulse bg-ink p-8">
                <div className="h-2 w-20 bg-white/10" />
                <div className="mt-8 h-10 w-24 bg-white/[0.06]" />
              </div>
            ))}
          </div>
        )}

        {status === 'error' && (
          <Alert
            action={
              <Button size="sm" onClick={refresh}>
                Retry
              </Button>
            }
          >
            Backend unreachable ({error ?? 'Connection error'}). Ensure FastAPI is running.
          </Alert>
        )}

        {status === 'connected' && health && config && (
          <dl className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Default confidence',
                value: config.default_confidence_threshold.toFixed(2),
                note: 'Adjustable per session',
              },
              {
                label: 'Upload limit',
                value: `${config.max_upload_mb} MB`,
                note: `Max ${config.max_video_seconds}s · ${config.max_video_frames.toLocaleString()} frames`,
              },
              {
                label: 'Live frame rate',
                value: `${config.max_live_fps} fps`,
                note: `Frames up to ${Math.round(config.max_frame_bytes / 1024)} KB`,
              },
              {
                label: 'Allowed formats',
                value: config.supported_video_extensions.length.toString(),
                note: config.supported_video_extensions.join(' · '),
              },
            ].map(({ label, value, note }, i) => (
              <Reveal key={label} delay={i * 70} className="bg-ink p-8">
                <dt className="font-mono text-[10.5px] tracking-[0.16em] text-white/45 uppercase">
                  {label}
                </dt>
                <dd className="mt-8 text-5xl font-light tracking-[-0.05em] text-white tabular-nums">
                  {value}
                </dd>
                <dd className="mt-4 font-mono text-[11px] text-white/40">{note}</dd>
              </Reveal>
            ))}
          </dl>
        )}
      </section>

      {/* Destinations */}
      <section>
        <p className="font-mono text-[11px] tracking-[0.18em] text-white/40 uppercase">
          ( Workspaces )
        </p>
        <ul className="mt-8 border-b border-white/10">
          {DESTINATIONS.map(({ tab, index, title, cta, body }, i) => (
            <Reveal as="li" key={tab} delay={i * 60} className="border-t border-white/10">
              <button
                type="button"
                onClick={() => onNavigate(tab)}
                aria-label={cta}
                className="group grid w-full grid-cols-[auto_1fr_auto] items-center gap-6 py-8 text-left transition focus:outline-none focus-visible:bg-white/[0.03] md:grid-cols-[4rem_1fr_1fr_auto] md:py-10"
              >
                <span className="font-mono text-sm text-white/35">{index}</span>
                <span className="text-2xl font-medium tracking-[-0.03em] text-white transition duration-500 group-hover:translate-x-2 md:text-4xl">
                  {title}
                </span>
                <span className="hidden text-sm text-white/45 md:block">{body}</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition duration-500 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-black">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </Reveal>
          ))}
        </ul>
      </section>
    </div>
  );
}
