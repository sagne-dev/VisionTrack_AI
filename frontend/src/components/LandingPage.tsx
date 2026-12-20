import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Upload } from 'lucide-react';
import type { BackendHealthState } from '../hooks/useBackendHealth';
import type { WorkspaceTab } from '../types/system';
import { BrandMark } from './BrandMark';
import { buttonClass } from './buttonClass';
import { CabinRail, CabinWindow, Scene, type DetectionBoxSpec } from './Cabin';
import { Reticle } from './Reticle';
import { Reveal } from './ui';

interface LandingPageProps {
  healthState: BackendHealthState;
  onNavigate: (tab: Exclude<WorkspaceTab, 'home'>) => void;
}

const HERO_SRC = '/hero-times-square.gif';

const YEAR = new Date().getFullYear();

const DAY = { src: '/scenery/balloons-day.webp', ratio: 1.5 };
const DAWN = { src: '/scenery/balloons-dawn.webp', ratio: 0.75 };

// Box positions are percentages of the source photo.
const DAY_BOXES: DetectionBoxSpec[] = [
  { x: 76.3, y: 23.8, w: 16.7, h: 31.0, label: 'track', conf: '0.97', id: '01' },
  { x: 12.4, y: 38.3, w: 8.6, h: 15.6, label: 'track', conf: '0.95', id: '04' },
  { x: 20.6, y: 45.8, w: 5.8, h: 10.9, label: 'track', conf: '0.92', id: '05' },
  { x: 53.6, y: 50.1, w: 3.4, h: 6.4, label: 'track', conf: '0.84', id: '09' },
  { x: 72.0, y: 50.3, w: 6.3, h: 10.9, label: 'track', conf: '0.90', id: '11' },
  { x: 78.5, y: 60.2, w: 4.3, h: 5.5, label: 'track', conf: '0.81', id: '12' },
];

const DAWN_BOXES: DetectionBoxSpec[] = [
  { x: 6.1, y: 40.7, w: 24.6, h: 23.5, label: 'track', conf: '0.98', id: '21' },
  { x: 29.1, y: 42.8, w: 12.1, h: 10.9, label: 'track', conf: '0.93', id: '22' },
  { x: 39.5, y: 42.9, w: 11.6, h: 12.4, label: 'track', conf: '0.95', id: '23' },
  { x: 50.1, y: 32.6, w: 11.5, h: 11.2, label: 'track', conf: '0.91', id: '24' },
  { x: 71.6, y: 42.6, w: 12.8, h: 8.5, label: 'track', conf: '0.89', id: '26' },
  { x: 64.3, y: 50.7, w: 27.4, h: 23.3, label: 'track', conf: '0.97', id: '27' },
  { x: 90.6, y: 35.8, w: 9.4, h: 11.1, label: 'track', conf: '0.86', id: '25' },
];

type FooterLink = { label: string; tab?: Exclude<WorkspaceTab, 'home'>; href?: string };

const FOOTER_COLUMNS: Array<{ title: string; links: FooterLink[] }> = [
  {
    title: 'Workspaces',
    links: [
      { label: 'Live detection', tab: 'live' },
      { label: 'Upload a clip', tab: 'upload' },
      { label: 'System status', tab: 'overview' },
      { label: 'Detection settings', tab: 'settings' },
    ],
  },
  {
    title: 'Under the hood',
    links: [
      { label: 'YOLO11n detector' },
      { label: 'Deep SORT tracker' },
      { label: 'FastAPI backend' },
      { label: 'React frontend' },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'Source on GitHub', href: 'https://github.com/sagne-dev/VisionTrack_AI' },
      { label: 'Privacy notes', href: 'https://github.com/sagne-dev/VisionTrack_AI/blob/main/docs/PRIVACY.md' },
      { label: 'Model card', href: 'https://github.com/sagne-dev/VisionTrack_AI/blob/main/docs/MODEL_CARD.md' },
    ],
  },
];

const LOG: Array<[string, string]> = [
  ['Vocabulary', '80 COCO classes'],
  ['Live stream cap', '10 fps, latest frame wins'],
  ['Trail memory', '25 points per track'],
  ['Identity', 'Temporary IDs, no faces'],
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
    title: 'Live',
    cta: 'Open live workspace',
    body: 'Point your camera at the world. Watch detections and track IDs update in place, with latency broken down per stage.',
    specs: ['WebSocket stream', 'Front / back camera', 'Trajectory trails'],
  },
  {
    tab: 'upload' as const,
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

export function LandingPage({ onNavigate }: LandingPageProps) {
  return (
    <div className="bg-ink">
      {/* ─── Hero: the view from the observation car ─────────── */}
      <section className="cabin-wall relative h-svh min-h-[680px] overflow-hidden lg:min-h-[760px]">
        {/* Side windows — the same landscape, glimpsed past the pillars. */}
        <CabinWindow className="depth-far absolute top-[9%] bottom-[24%] left-[-4vw] hidden w-[17vw] lg:block">
          <Scene src={DAY.src} alt="" ratio={DAY.ratio} focusX={0} focusY={0.3} drift />
        </CabinWindow>
        <CabinWindow className="depth-far absolute top-[9%] right-[-4vw] bottom-[24%] hidden w-[17vw] lg:block">
          <Scene src={DAY.src} alt="" ratio={DAY.ratio} focusX={1} focusY={0.3} drift />
        </CabinWindow>

        {/* Main window */}
        <CabinWindow className="absolute inset-x-2.5 top-2.5 bottom-[4%] sm:inset-x-5 sm:bottom-[8%] lg:inset-x-[18.5vw] lg:top-4 lg:bottom-[22%]">
          <Scene
            src={DAY.src}
            alt="Hot-air balloons drifting over the valleys of Cappadocia, each one followed by a live tracking box"
            ratio={DAY.ratio}
            className="[--scene-fx:0.74] [--scene-fy:0.5] [--scene-zoom:1] lg:[--scene-fx:0.5] lg:[--scene-fy:0.4] lg:[--scene-zoom:1.32]"
            boxes={DAY_BOXES}
            drift
            priority
            boxDelay={1100}
          />
          {/* Haze behind the type, like light on the glass. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(62%_42%_at_50%_36%,rgba(236,244,250,0.5)_0%,rgba(236,244,250,0.22)_45%,transparent_78%)]"
          />
          <Reticle />

          <div className="relative z-10 flex h-full flex-col items-center px-5 pt-[8.75rem] lg:pt-[clamp(5.75rem,12.5vh,8rem)] text-center sm:px-10">
            <p className="glass inline-flex animate-rise items-center gap-2 rounded-full px-3.5 py-1 text-[12px] font-medium text-slate/80">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2f9e6b] shadow-[0_0_0_3px_rgba(47,158,107,0.18)]" />
              Open source and private by design
            </p>

            <h2 className="ink-sheen mt-6 max-w-[16ch] animate-rise pb-[0.08em] text-[clamp(2.6rem,6.4vw,7rem)] leading-[0.92] font-medium tracking-[-0.055em] text-balance [animation-delay:120ms]">
              See every object. Track every move.
            </h2>

            <p className="glass relative z-20 mt-5 max-w-[36rem] animate-rise rounded-2xl px-4 py-3 text-[15px] leading-relaxed font-medium text-slate/85 [animation-delay:240ms] lg:hidden">
              Real-time detection and multi-object tracking with YOLO11n and Deep SORT, live from
              your camera or from footage you upload.
            </p>

            <div className="glass-deep mt-auto mb-[clamp(1.25rem,5.5vh,3.25rem)] flex w-full max-w-[34rem] animate-rise flex-col gap-1.5 rounded-[26px] p-1.5 [animation-delay:380ms] sm:flex-row sm:items-center sm:rounded-full">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="group inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-5 text-[14px] text-white/90 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:justify-start"
              >
                <Upload className="h-4 w-4 text-white/70" aria-hidden="true" />
                Analyze Uploaded Video
              </button>
              <button
                type="button"
                onClick={() => onNavigate('live')}
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-[14px] font-medium text-slate shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] transition hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              >
                Launch Live Camera
              </button>
            </div>
          </div>
        </CabinWindow>

        {/* Wall furniture below the windows */}
        <CabinRail className="absolute inset-x-0 bottom-[16.5%] hidden lg:block" />
        <div className="absolute inset-x-[18.5vw] bottom-[4%] hidden animate-rise items-end justify-between gap-10 [animation-delay:520ms] lg:flex">
          <p className="max-w-[34rem] text-[16px] leading-relaxed text-pretty text-white/75">
            Real-time detection and multi-object tracking with YOLO11n and Deep SORT, live from
            your camera or from footage you upload.
          </p>
          <p className="shrink-0 pb-1 text-right font-mono text-[11px] leading-relaxed text-white/45">
            No face recognition.
            <br />
            Webcam frames are never stored.
          </p>
        </div>
        <div aria-hidden="true" className="seat depth-near absolute top-[54%] bottom-[-6%] left-[-1.5vw] hidden w-[4.2vw] rounded-r-[28px] lg:block" />
        <div aria-hidden="true" className="seat depth-near absolute top-[64%] right-[-1vw] bottom-[-8%] hidden w-[5vw] rounded-l-[32px] lg:block" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-ink"
        />
      </section>
      {/* ─── Log spread: one track, the numbers behind it ─────── */}
      <section className="overflow-x-clip border-t border-white/10">
        <div className="mx-auto grid max-w-7xl grid-cols-12 gap-x-[clamp(20px,4vw,56px)] gap-y-16 px-6 py-32 md:py-44">
          <Reveal as="figure" className="col-span-12 lg:col-span-7 lg:ml-[calc((min(100vw,80rem)-100vw)/2_-_1.5rem)]">
            <div className="clip-in relative aspect-[5/4] overflow-hidden bg-sky lg:aspect-[6/5]">
              <Scene
                src={DAY.src}
                alt="One balloon in close-up, held inside its tracking box"
                ratio={DAY.ratio}
                focusX={0.92}
                focusY={0.3}
                zoom={2.3}
                boxes={DAY_BOXES.slice(0, 1)}
                boxDelay={500}
              />
            </div>
            <figcaption className="mt-4 flex flex-col justify-between gap-1 sm:flex-row sm:gap-6 px-6 font-mono text-[11px] text-white/45 lg:pl-[calc((100vw-min(100vw,80rem))/2_+_1.5rem)]">
              <span>Track #01 · confidence 0.97</span>
              <span>Same ID, frame after frame</span>
            </figcaption>
          </Reveal>

          <div className="col-span-12 flex flex-col justify-between lg:col-span-4 lg:col-start-9">
            <Reveal>
              <p className="text-[clamp(9rem,20vw,17rem)] leading-[0.8] font-light tracking-[-0.07em] text-white tabular-nums">
                0
              </p>
              <p className="mt-4 text-[clamp(1.5rem,2.4vw,2.1rem)] leading-tight font-medium tracking-[-0.03em] text-white">
                frames stored.
              </p>
              <p className="mt-8 max-w-[32ch] text-[17px] leading-relaxed text-pretty text-white/55">
                VisionTrack sees, names and follows every object in the frame, then hands you the
                numbers behind it. Webcam frames live in memory only; uploads are deleted once
                processed.
              </p>
            </Reveal>

            <Reveal delay={120} className="mt-16">
              <dl className="font-mono text-[12px]">
                {LOG.map(([term, value]) => (
                  <div key={term} className="flex justify-between gap-6 border-t border-white/10 py-3.5">
                    <dt className="text-white/40">{term}</dt>
                    <dd className="text-right text-white/85 tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ─── Pipeline: one frame, four passes ─────────────────── */}
      <PipelineStory />

      {/* ─── Workspaces ───────────────────────────────────────── */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-32">
          <Reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <h3 className="max-w-2xl text-[clamp(2.25rem,4.5vw,4rem)] leading-[1] font-medium tracking-[-0.04em] text-white">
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
            {MODES.map(({ tab, title, cta, body, specs }, i) => (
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
                  <div className="relative flex items-start justify-end">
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
            <h3 className="text-[clamp(3rem,9vw,8.5rem)] leading-[0.92] font-medium tracking-[-0.06em] text-white">
              Tracks,
              <br />
              <span className="text-white/30">not identities.</span>
            </h3>
          </Reveal>
          <div className="mt-20 grid gap-12 border-t border-white/10 pt-12 md:grid-cols-3">
            {PRIVACY.map(([title, body], i) => (
              <Reveal key={title} delay={i * 90}>
                <p className="text-lg font-medium text-white">{title}</p>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/45">{body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer: the same car, at the dawn launch ───────────────────── */}
      <footer className="cabin-wall relative overflow-hidden">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink to-transparent" />

        <div className="relative mx-auto max-w-7xl px-4 pt-24 sm:px-6 md:pt-32">
          <CabinWindow className="h-[clamp(30rem,72vh,44rem)]">
            <Scene
              src={DAWN.src}
              alt="Glowing hot-air balloons lifting off over Cappadocia at dawn, each one followed by a tracking box"
              ratio={DAWN.ratio}
              className="[--scene-fx:0.45] [--scene-fy:0] [--scene-zoom:1.8] md:[--scene-zoom:1.25] lg:[--scene-fx:0.5] lg:[--scene-fy:0.13] lg:[--scene-zoom:1]"
              boxes={DAWN_BOXES}
              boxDelay={300}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(20,22,30,0.55)_0%,rgba(20,22,30,0.25)_45%,transparent_70%)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_100%,rgba(255,150,90,0.38)_0%,rgba(255,120,80,0.12)_45%,transparent_75%)] mix-blend-soft-light"
            />
            <div className="relative z-10 flex h-full flex-col items-center px-5 pt-[clamp(2.75rem,7%,4.5rem)] text-center">
              <Reveal>
                <h3 className="max-w-[14ch] text-[clamp(2.4rem,5vw,4.75rem)] leading-[0.98] font-medium tracking-[-0.05em] text-white [text-shadow:0_2px_30px_rgba(60,20,10,0.35)]">
                  Ready when your camera is.
                </h3>
              </Reveal>
              <Reveal delay={100}>
                <p className="mt-5 max-w-[30rem] text-[15px] leading-relaxed text-white/80 md:text-[17px]">
                  Open a workspace and start detecting in seconds. Nothing to install, nothing
                  stored.
                </p>
              </Reveal>
              <div className="mt-8 w-full max-w-[30rem]">
                <div className="glass-deep flex w-full flex-col gap-1.5 rounded-[26px] p-1.5 sm:flex-row sm:items-center sm:rounded-full">
                  <button
                    type="button"
                    onClick={() => onNavigate('upload')}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-5 text-[14px] text-white/90 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:justify-start"
                  >
                    <Upload className="h-4 w-4 text-white/70" aria-hidden="true" />
                    Upload a clip
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('live')}
                    className="inline-flex h-11 items-center justify-center rounded-full bg-white px-5 text-[14px] font-medium text-slate shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] transition hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    Start detecting
                  </button>
                </div>
              </div>
            </div>
          </CabinWindow>
        </div>

        <CabinRail className="relative mt-16 md:mt-20" />

        <div className="relative mx-auto max-w-7xl px-6 pt-16">
          <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <BrandMark className="text-white" />
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/50">
                Open-source object detection and tracking for the browser. Built to show what a
                camera sees, never who.
              </p>
            </div>
            {FOOTER_COLUMNS.map(({ title, links }) => (
              <nav key={title} aria-label={title}>
                <p className="text-[13px] font-medium text-white">{title}</p>
                <ul className="mt-5 space-y-3">
                  {links.map(({ label, tab, href }) => (
                    <li key={label}>
                      {tab ? (
                        <button
                          type="button"
                          onClick={() => onNavigate(tab)}
                          className="text-sm text-white/50 transition hover:text-white focus:outline-none focus-visible:text-white focus-visible:underline"
                        >
                          {label}
                        </button>
                      ) : href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-white/50 transition hover:text-white focus:outline-none focus-visible:text-white focus-visible:underline"
                        >
                          {label}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-sm text-white/50">{label}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <div className="mt-16 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-white/40 sm:flex-row sm:items-center">
            <p>© {YEAR} VisionTrack AI</p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 self-start transition hover:text-white focus:outline-none focus-visible:text-white sm:self-auto"
            >
              Back to the top
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p
          aria-hidden="true"
          className="engraved relative mt-6 -mb-[0.2em] text-center text-[clamp(4rem,18vw,17rem)] leading-none font-semibold tracking-[-0.065em] whitespace-nowrap select-none"
        >
          VisionTrack
        </p>
      </footer>
    </div>
  );
}

/**
 * Pinned story: one balloon frame stays put while the four passes scroll by.
 * Capture shows the raw frame, Detect draws boxes, Track adds IDs and trails,
 * Measure adds the read-out. Each step is plain readable text without JS.
 */
function PipelineStory() {
  const [stage, setStage] = useState(0);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setStage(Number((entry.target as HTMLElement).dataset.stage));
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    stepRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const hud = PIPELINE[stage].hud;

  return (
    <section className="border-t border-white/10">
      <div className="mx-auto max-w-7xl px-6 pt-32 md:pt-44">
        <Reveal>
          <h3 className="text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.92] font-medium tracking-[-0.05em] text-balance text-white">
            Frame in. <span className="text-white/35">Insight out.</span>
          </h3>
        </Reveal>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-12 gap-x-[clamp(20px,4vw,56px)] px-6 pb-32">
        <div className="sticky top-28 z-10 col-span-12 self-start bg-ink pt-6 pb-4 lg:top-[calc(50svh-min(19vw,15rem))] lg:col-span-7 lg:bg-transparent lg:pt-0 lg:pb-0">
          <CabinWindow className="aspect-[3/2]">
            <Scene
              src={DAY.src}
              alt="The balloon valley as the pipeline sees it, one pass at a time"
              ratio={DAY.ratio}
                            imgClassName={`transition-[filter] duration-700 ${stage === 0 ? 'grayscale-[70%] contrast-[1.05]' : ''}`}
              boxes={stage >= 1 ? DAY_BOXES : []}
              boxDelay={0}
              showIds={stage >= 2}
              trails={stage >= 2}
              labelOverride={stage === 1 ? 'det' : undefined}
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-5 top-5 z-10 flex justify-between font-mono text-[10px] tracking-[0.08em] text-white uppercase [text-shadow:0_1px_6px_rgba(0,0,0,0.5)] md:inset-x-8 md:top-7"
            >
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 animate-blink rounded-full bg-[#ff3b30]" />
                {PIPELINE[stage].title}
              </span>
              <span className="hidden sm:inline">{hud}</span>
            </div>
            {stage === 3 && (
              <div
                aria-hidden="true"
                className="absolute bottom-5 left-5 z-10 animate-rise rounded-md bg-[#11191b]/90 px-3 py-2 font-mono text-[11px] leading-relaxed text-white md:bottom-7 md:left-8"
              >
                <p className="text-white/50">In frame</p>
                <p>
                  track <span className="text-[#ffd23f]">× {DAY_BOXES.length}</span>
                </p>
              </div>
            )}
          </CabinWindow>
        </div>

        <ol className="col-span-12 lg:col-span-4 lg:col-start-9">
          {PIPELINE.map(({ step, title, body }, i) => (
            <li
              key={step}
              ref={(el) => {
                stepRefs.current[i] = el;
              }}
              data-stage={i}
              className={`flex min-h-[55svh] flex-col justify-center border-t border-white/10 py-12 transition-opacity duration-700 lg:min-h-[80svh] ${
                stage === i ? 'opacity-100' : 'opacity-35'
              }`}
            >
              <span className="font-mono text-sm text-white/40">{step}</span>
              <h4 className="mt-4 text-[clamp(2.5rem,4vw,3.75rem)] leading-none font-medium tracking-[-0.04em] text-white">
                {title}
              </h4>
              <p className="mt-5 max-w-[34ch] text-[16px] leading-relaxed text-pretty text-white/60">
                {body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
