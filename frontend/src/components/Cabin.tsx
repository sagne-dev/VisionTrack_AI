import type { CSSProperties, ReactNode } from 'react';

/**
 * The "observation car" kit used by the landing hero and footer.
 *
 * A brushed-aluminium window frame set into a cabin wall, looking out on a
 * scene. Detection boxes live inside the scene's own coordinate space, so they
 * stay locked to the objects in the photo whatever the window's crop.
 */

export interface DetectionBoxSpec {
  /** Position and size as percentages of the source photo. */
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  conf: string;
  id: string;
}

interface SceneProps {
  src: string;
  alt: string;
  /** Source photo aspect ratio (width / height). */
  ratio: number;
  /** Focal point 0–1, like object-position. */
  focusX?: number;
  focusY?: number;
  /** Extra magnification beyond cover, to push subjects toward the edges. */
  zoom?: number;
  boxes?: DetectionBoxSpec[];
  /** Slow lateral drift, as if the car is moving. */
  drift?: boolean;
  /** Delay before the boxes lock on, ms. */
  boxDelay?: number;
  imgClassName?: string;
  /** Root classes. Set --scene-zoom / --scene-fx / --scene-fy here to vary them per breakpoint. */
  className?: string;
  priority?: boolean;
  /** Show track IDs on the labels (off = raw detections, before the tracker runs). */
  showIds?: boolean;
  /** Draw a short motion trail behind each box. */
  trails?: boolean;
  /** Label text override, e.g. "det" before tracking. */
  labelOverride?: string;
}

/** An object-fit: cover image whose overlay shares the photo's coordinates. */
export function Scene({
  src,
  alt,
  ratio,
  focusX = 0.5,
  focusY = 0.5,
  zoom = 1,
  boxes = [],
  drift = false,
  boxDelay = 900,
  imgClassName = '',
  className = '',
  priority = false,
  showIds = true,
  trails = false,
  labelOverride,
}: SceneProps) {
  const z = `var(--scene-zoom, ${zoom})`;
  const coverW = `max(100cqw, 100cqh * ${ratio}) * ${z}`;
  const coverH = `max(100cqw / ${ratio}, 100cqh) * ${z}`;
  const frameStyle: CSSProperties = {
    width: `calc(${coverW})`,
    height: `calc(${coverH})`,
    left: `calc((100cqw - ${coverW}) * var(--scene-fx, ${focusX}))`,
    top: `calc((100cqh - ${coverH}) * var(--scene-fy, ${focusY}))`,
  };

  return (
    <div className={`absolute inset-0 overflow-hidden [container-type:size] ${className}`}>
      <div className="absolute" style={frameStyle}>
        <div className={`absolute inset-0 ${drift ? 'animate-drift' : ''}`}>
          <img
            src={src}
            alt={alt}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            className={`h-full w-full select-none ${imgClassName}`}
            draggable={false}
          />
          {trails && (
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="trail-svg absolute inset-0 h-full w-full overflow-visible"
            >
              {boxes.map((b) => {
                const cx = b.x + b.w / 2;
                const cy = b.y + b.h / 2;
                return (
                  <path
                    key={b.id}
                    d={`M ${cx} ${cy} C ${cx + b.w * 0.8} ${cy - b.h * 0.25}, ${cx + b.w * 1.4} ${cy + b.h * 0.3}, ${cx + b.w * 2.1} ${cy + b.h * 0.1}`}
                  />
                );
              })}
            </svg>
          )}
          {boxes.map((box, i) => (
            <DetectionBox
              key={box.id}
              {...box}
              label={labelOverride ?? box.label}
              showId={showIds}
              delay={boxDelay + i * 140}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function DetectionBox({
  x, y, w, h, label, conf, id, delay, showId,
}: DetectionBoxSpec & { delay: number; showId: boolean }) {
  return (
    <div
      aria-hidden="true"
      data-track={id}
      data-conf={conf}
      className="det absolute animate-lock-on"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: `${w}%`,
        height: `${h}%`,
        animationDelay: `${delay}ms`,
      }}
    >
      <span className="det-box absolute inset-0" />
      <span className="absolute bottom-full left-[-1px] mb-1 flex items-center gap-1 rounded-[3px] bg-white/95 px-1 py-px font-mono text-[9px] leading-tight font-medium whitespace-nowrap text-[#11191b] shadow-[0_2px_8px_rgba(0,0,0,0.2)] md:text-[10px]">
        {label}
        <span className="text-[#11191b]/50">{conf}</span>
        {showId && <span className="hidden text-[#11191b]/50 lg:inline">#{id}</span>}
      </span>
    </div>
  );
}

/** A dotted ring of rivets running round the middle of the frame. */
function Rivets() {
  return (
    <svg aria-hidden="true" className="rivets pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      <rect className="rivets-shadow" />
      <rect className="rivets-head" />
    </svg>
  );
}

interface CabinWindowProps {
  children?: ReactNode;
  className?: string;
  glassClassName?: string;
  style?: CSSProperties;
}

/** Aluminium frame + rubber gasket + glass. Children render behind the glass sheen. */
export function CabinWindow({ children, className = '', glassClassName = '', style }: CabinWindowProps) {
  return (
    <div className={`win ${className}`} style={style}>
      <Rivets />
      <div className={`win-glass ${glassClassName}`}>{children}</div>
    </div>
  );
}

/** A horizontal brushed-steel rail with rivets, the seam of the cabin wall. */
export function CabinRail({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`cabin-rail ${className}`} />;
}
