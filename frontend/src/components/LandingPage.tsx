import { ArrowDown, ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import type { BackendHealthState } from '../hooks/useBackendHealth';
import type { WorkspaceTab } from '../types/system';
import { buttonClass } from './buttonClass';
import { Reveal, StatusDot, Viewfinder } from './ui';

interface LandingPageProps {
  healthState: BackendHealthState;
  onNavigate: (tab: Exclude<WorkspaceTab, 'home'>) => void;
}

const HERO_SRC = '/hero-times-square.gif';

const TICKER = [
  ['014', 'person', '0.94'],
  ['027', 'car', '0.88'],
  ['031', 'bicycle', '0.81'],
  ['008', 'traffic light', '0.77'],
  ['042', 'bus', '0.91'],
  ['019', 'handbag', '0.63'],
  ['053', 'dog', '0.86'],
  ['061', 'cell phone', '0.72'],
  ['066', 'truck', '0.84'],
  ['070', 'umbrella', '0.69'],
];

const NUMBERS = [
  { value: '80', label: 'Object classes', note: 'Full COCO vocabulary, filterable per session.' },
  { value: '10', unit: 'fps', label: 'Live stream cap', note: 'Single-slot backpressure. Latest frame always wins.' },
  { value: '25', unit: 'pts', label: 'Trajectory memory', note: 'Bounded motion trail for every confirmed track.' },
  { value: '0', label: 'Frames stored', note: 'Webcam frames live in memory only, then vanish.' },
];

const PIPELINE = [
  {
    step: '01',
    title: 'Capture',
    body: 'The browser asks once, then streams compressed JPEG frames over a WebSocket — or you hand it a video file.',
    hud: 'Input · JPEG',
  },
  {
    step: '02',
    title: 'Detect',
    body: 'YOLO11n scans each 640px frame and returns every object it recognises, with a class and a confidence score.',
    hud: 'YOLO11n · 640px',
  },
  {
    step: '03',
    title: 'Track',
    body: 'Deep SORT links detections across frames, giving each object a temporary ID that survives motion and occlusion.',
    hud: 'Deep SORT · IDs',
  },
  {
    step: '04',
    title: 'Measure',
    body: 'Annotated frames return with FPS, inference time and class counts. Uploaded videos come back as an MP4.',
    hud: 'Metrics · MP4',
  },
];

const MODES = [
  {
    tab: 'live' as const,
    index: 'A',
    title: 'Live',
    cta: 'Open live workspace',
    body: 'Point your camera at the world. Watch detections and track IDs update in place, with latency broken down per stage.',
    specs: ['WebSocket stream', 'Front / back camera', 'Trajectory trails'],
  },
  {
    tab: 'upload' as const,
    index: 'B',
    title: 'Upload',
    cta: 'Open upload workspace',
    body: 'Drop in a clip. Every frame is detected and tracked in order, then returned as an annotated MP4 with a full summary.',
    specs: ['MP4 · MOV · AVI · MKV · WEBM', 'Per-class counts', 'Annotated export'],
  },
];

const PRIVACY = [
  ['No facial recognition', 'The detector names classes — “person”, “car” — never who someone is.'],
  ['Temporary IDs', 'Track numbers exist only for one session and are discarded when it ends.'],
  ['Nothing kept', 'Webcam frames are never written to disk. Uploads are deleted after processing.'],
];

function SectionTag({ children }: { children: string }) {
  return (
    <p className="font-mono text-[11px] tracking-[0.18em] text-white/40 uppercase">( {children} )</p>
  );
}

export function LandingPage({ healthState, onNavigate }: LandingPageProps) {
  const { status, health } = healthState;

  const statusText =
    status === 'connected' && health
      ? `Backend online · v${health.version}`
      : status === 'loading'
        ? 'Connecting to backend'
        : 'Backend offline';

  return (
    <div className="bg-ink">
      {/* ─── Hero ─────────────────────────────────────────────── */}
      <section className="relative flex min-h-svh items-center justify-center overflow-hidden">
        <img
          src={HERO_SRC}
          alt="Computer vision object detection and tracking walk through Times Square"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.15)_28%,rgba(0,0,0,0.2)_62%,rgba(5,5,5,1)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.35)_0%,rgba(0,0,0,0)_60%)]"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center px-6 pt-44 pb-24 text-center lg:pt-32">
          <h2 className="text-[clamp(2.75rem,8vw,6.75rem)] leading-[0.98] font-medium tracking-[-0.045em] text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.35)]">
            <span className="block animate-rise">See every object.</span>
            <span className="block animate-rise text-white/55 [animation-delay:120ms]">
              Track every move.
            </span>
          </h2>

          <p className="mt-8 max-w-2xl animate-rise text-base leading-relaxed text-white/90 [animation-delay:240ms] [text-shadow:0_1px_12px_rgba(0,0,0,0.5)] sm:text-lg">
            Real-time detection and multi-object tracking powered by YOLO11n and Deep SORT.{' '}
            <span className="text-white/60">
              Stream your webcam live or analyze uploaded footage — annotated, measured, and
              exported.
            </span>
          </p>

          <div className="mt-10 flex animate-rise flex-col items-center gap-3 [animation-delay:360ms] sm:flex-row">
            <button
              type="button"
              onClick={() => onNavigate('live')}
              className={buttonClass('primary', 'md', 'h-13 px-8 text-[15px]')}
            >
              <span>Launch Live Camera</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className={buttonClass(
                'secondary',
                'md',
                'h-13 border-white/40 bg-black/20 px-8 text-[15px] backdrop-blur-sm hover:bg-black/30',
              )}
            >
              <span>Analyze Uploaded Video</span>
            </button>
          </div>

          <div className="mt-12 flex animate-rise flex-col items-center gap-4 font-mono text-[11px] tracking-[0.18em] text-white/75 uppercase [animation-delay:480ms] sm:flex-row sm:gap-6">
            <span className="inline-flex items-center gap-2">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              No face recognition · No stored frames
            </span>
            <span aria-hidden="true" className="hidden h-3 w-px bg-white/30 sm:block" />
            <span className="inline-flex items-center gap-2">
              <StatusDot
                tone={status === 'connected' ? 'live' : status === 'loading' ? 'pending' : 'idle'}
              />
              {statusText}
            </span>
          </div>
        </div>

        <a
          href="#ticker"
          aria-label="Scroll to content"
          className="absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-white/50 uppercase transition hover:text-white md:flex"
        >
          <ArrowDown className="h-3.5 w-3.5 animate-bounce" aria-hidden="true" />
          Scroll
        </a>
      </section>

      {/* ─── Detection ticker ─────────────────────────────────── */}
      <div
        id="ticker"
        aria-hidden="true"
        className="relative overflow-hidden border-y border-white/10 py-5 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
      >
        <div className="flex w-max animate-marquee">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center">
              {TICKER.map(([id, cls, conf]) => (
                <span
                  key={`${dup}-${id}`}
                  className="flex items-center gap-3 px-8 font-mono text-[12px] tracking-[0.08em] text-white/45 uppercase"
                >
                  <span className="border border-white/25 px-1.5 py-0.5 text-white/80">#{id}</span>
                  <span className="text-white">{cls}</span>
                  <span>{conf}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ─── Manifesto + numbers ──────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-6 py-32 md:py-44">
        <Reveal>
          <SectionTag>About</SectionTag>
        </Reveal>
        <Reveal delay={80}>
          <p className="mt-10 max-w-5xl text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.12] font-normal tracking-[-0.03em] text-white">
            A vision pipeline that sees, names, and follows{' '}
            <span className="text-white/35">
              every object in the frame — then hands you the numbers behind it. No identities. No
              stored footage. Just motion, made measurable.
            </span>
          </p>
        </Reveal>

        <div className="mt-24 grid border-t border-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {NUMBERS.map(({ value, unit, label, note }, i) => (
            <Reveal
              key={label}
              delay={i * 90}
              className={`border-b border-white/10 py-10 lg:border-b-0 ${
                i % 2 === 1 ? 'sm:border-l sm:pl-8' : 'sm:pr-8'
              } ${i === 2 ? 'lg:border-l lg:pl-8' : ''} ${i > 0 ? 'lg:px-8' : 'lg:pr-8'}`}
            >
              <p className="font-mono text-[11px] tracking-[0.16em] text-white/40 uppercase">
                {label}
              </p>
              <p className="mt-6 text-[clamp(4rem,7vw,6rem)] leading-none font-light tracking-[-0.06em] text-white tabular-nums">
                {value}
                {unit && (
                  <span className="ml-2 font-mono text-base font-normal tracking-normal text-white/40">
                    {unit}
                  </span>
                )}
              </p>
              <p className="mt-6 max-w-[15rem] text-sm leading-relaxed text-white/45">{note}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ─── Pipeline ─────────────────────────────────────────── */}
      <section className="border-t border-white/10">
        <div className="mx-auto grid max-w-7xl gap-16 px-6 py-32 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
          <div className="lg:sticky lg:top-24 lg:h-fit">
            <Reveal>
              <SectionTag>Pipeline</SectionTag>
              <h3 className="mt-6 text-[clamp(2.25rem,4.5vw,4rem)] leading-[1] font-medium tracking-[-0.04em] text-white">
                Frame in.
                <br />
                <span className="text-white/40">Insight out.</span>
              </h3>
            </Reveal>
            <Reveal delay={120} className="mt-12">
              <Viewfinder className="aspect-[4/3] overflow-hidden bg-white/[0.03]">
                <img
                  src={HERO_SRC}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover grayscale-[35%]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  <div className="h-1/3 w-full animate-scan bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.12),transparent)]" />
                </div>
                <div
                  aria-hidden="true"
                  className="absolute inset-x-7 top-6 flex justify-between font-mono text-[10px] tracking-[0.16em] text-white/85 uppercase"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 animate-blink rounded-full bg-[#ff3b30]" />
                    Rec
                  </span>
                  <span>640 × 640</span>
                </div>
                <div
                  aria-hidden="true"
                  className="absolute inset-x-7 bottom-6 flex justify-between font-mono text-[10px] tracking-[0.16em] text-white/85 uppercase"
                >
                  <span>Tracks 12 · 9.6 fps</span>
                  <span>Seq 004218</span>
                </div>
              </Viewfinder>
            </Reveal>
          </div>

          <ol className="lg:pt-40">
            {PIPELINE.map(({ step, title, body, hud }, i) => (
              <Reveal
                as="li"
                key={step}
                delay={i * 60}
                className="group border-t border-white/10 py-12 lg:py-16"
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-sm text-white/35">{step}</span>
                  <span className="font-mono text-[10px] tracking-[0.16em] text-white/30 uppercase transition duration-500 group-hover:text-white/80">
                    {hud}
                  </span>
                </div>
                <h4 className="mt-6 text-4xl font-medium tracking-[-0.035em] text-white transition duration-500 group-hover:translate-x-2 md:text-5xl">
                  {title}
                </h4>
                <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/50">{body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ─── Workspaces ───────────────────────────────────────── */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-32">
          <Reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <SectionTag>Workspaces</SectionTag>
              <h3 className="mt-6 max-w-2xl text-[clamp(2.25rem,4.5vw,4rem)] leading-[1] font-medium tracking-[-0.04em] text-white">
                Two ways in.
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className={buttonClass('secondary', 'md', 'self-start md:self-auto')}
            >
              <span>System Dashboard</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          </Reveal>

          <div className="mt-16 grid gap-px border border-white/10 bg-white/10 md:grid-cols-2">
            {MODES.map(({ tab, index, title, cta, body, specs }, i) => (
              <Reveal key={tab} delay={i * 100} className="bg-ink">
                <button
                  type="button"
                  onClick={() => onNavigate(tab)}
                  className="group relative flex h-full min-h-[32rem] w-full flex-col justify-between overflow-hidden p-8 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset md:p-12"
                >
                  <img
                    src={HERO_SRC}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full scale-110 object-cover opacity-0 transition duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-100 group-hover:opacity-30"
                  />
                  <div className="relative flex items-start justify-between">
                    <span className="font-mono text-sm text-white/40">{index}</span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 text-white transition duration-500 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-black">
                      <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="relative">
                    <h4 className="text-[clamp(4.5rem,10vw,9rem)] leading-[0.85] font-medium tracking-[-0.065em] text-white">
                      {title}
                    </h4>
                    <p className="mt-8 max-w-sm text-[15px] leading-relaxed text-white/55">{body}</p>
                    <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[10.5px] tracking-[0.14em] text-white/40 uppercase">
                      {specs.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                    <span className="mt-10 inline-flex items-center gap-2 border-b border-white/30 pb-1 text-sm text-white transition group-hover:border-white">
                      {cta}
                    </span>
                  </div>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Privacy statement ────────────────────────────────── */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-32 md:py-44">
          <Reveal>
            <SectionTag>Privacy</SectionTag>
          </Reveal>
          <Reveal delay={80}>
            <h3 className="mt-8 text-[clamp(3rem,9vw,8.5rem)] leading-[0.92] font-medium tracking-[-0.06em] text-white">
              Tracks,
              <br />
              <span className="text-white/30">not identities.</span>
            </h3>
          </Reveal>
          <div className="mt-20 grid gap-12 border-t border-white/10 pt-12 md:grid-cols-3">
            {PRIVACY.map(([title, body], i) => (
              <Reveal key={title} delay={i * 90}>
                <p className="font-mono text-[11px] text-white/35">0{i + 1}</p>
                <p className="mt-4 text-lg font-medium text-white">{title}</p>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/45">{body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ───────────────────────────────────────────── */}
      <footer className="overflow-hidden border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 pt-20">
          <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
            <p className="max-w-md text-2xl leading-snug tracking-[-0.02em] text-white">
              Ready when your camera is.
            </p>
            <div className="flex flex-wrap gap-x-10 gap-y-3 font-mono text-[11px] tracking-[0.16em] text-white/45 uppercase">
              <span>YOLO11n</span>
              <span>Deep SORT</span>
              <span>FastAPI</span>
              <span>React</span>
            </div>
          </div>
          <p
            aria-hidden="true"
            className="mt-16 -mb-[0.18em] text-center text-[clamp(4rem,17.5vw,16.5rem)] leading-none font-semibold tracking-[-0.07em] whitespace-nowrap text-transparent select-none [-webkit-text-stroke:1px_rgba(255,255,255,0.2)]"
          >
            VisionTrack
          </p>
        </div>
      </footer>
    </div>
  );
}
