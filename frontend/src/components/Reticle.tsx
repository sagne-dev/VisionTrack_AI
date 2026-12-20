import { useEffect, useRef, useState } from 'react';

/**
 * The hero's signature moment: a tracker reticle that follows the pointer
 * across the window and snaps onto the nearest tracked balloon, reading out
 * its ID and confidence. Also feeds pointer depth (--px / --py) to the hero.
 *
 * Mount it inside a positioned element that contains `.det` boxes. It listens
 * on the closest <section>. Pointer-only: hidden on touch and does nothing
 * without hover support.
 */

const SNAP_RADIUS = 150;
const PAD = 8;

type ReticleState =
  | { mode: 'hidden' }
  | { mode: 'free'; x: number; y: number }
  | { mode: 'lock'; x: number; y: number; w: number; h: number; id: string; conf: string };

export function Reticle() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<ReticleState>({ mode: 'hidden' });

  useEffect(() => {
    const root = ref.current?.parentElement;
    const section = root?.closest('section');
    if (!root || !section || !window.matchMedia?.('(hover: hover)').matches) return;

    let frame = 0;
    let locked: HTMLElement | null = null;
    const setLocked = (el: HTMLElement | null) => {
      if (locked === el) return;
      locked?.removeAttribute('data-locked');
      el?.setAttribute('data-locked', '');
      locked = el;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const s = section.getBoundingClientRect();
        section.style.setProperty('--px', ((e.clientX - s.left) / s.width - 0.5).toFixed(3));
        section.style.setProperty('--py', ((e.clientY - s.top) / s.height - 0.5).toFixed(3));

        const r = root.getBoundingClientRect();
        const inside =
          e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!inside) {
          setLocked(null);
          setState({ mode: 'hidden' });
          return;
        }

        let best: { el: HTMLElement; d: number; rect: DOMRect } | null = null;
        root.querySelectorAll<HTMLElement>('.det').forEach((el) => {
          if (getComputedStyle(el).opacity === '0') return;
          const b = el.getBoundingClientRect();
          // Ignore boxes cropped out of the window.
          if (b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom) return;
          // Ignore boxes hidden behind the headline or buttons.
          const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          if (hit && !el.contains(hit) && hit.tagName !== 'IMG') return;
          const d = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2));
          if (d < SNAP_RADIUS + Math.max(b.width, b.height) / 2 && (!best || d < best.d)) {
            best = { el, d, rect: b };
          }
        });

        if (best) {
          const { el, rect } = best as { el: HTMLElement; rect: DOMRect };
          setLocked(el);
          setState({
            mode: 'lock',
            x: rect.left - r.left - PAD,
            y: rect.top - r.top - PAD,
            w: rect.width + PAD * 2,
            h: rect.height + PAD * 2,
            id: el.dataset.track ?? '',
            conf: el.dataset.conf ?? '',
          });
        } else {
          setLocked(null);
          setState({ mode: 'free', x: e.clientX - r.left, y: e.clientY - r.top });
        }
      });
    };

    const onLeave = () => {
      cancelAnimationFrame(frame);
      setLocked(null);
      setState({ mode: 'hidden' });
      section.style.setProperty('--px', '0');
      section.style.setProperty('--py', '0');
    };

    section.addEventListener('pointermove', onMove);
    section.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      setLocked(null);
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const FREE = 44;
  const box =
    state.mode === 'lock'
      ? { x: state.x, y: state.y, w: state.w, h: state.h }
      : state.mode === 'free'
        ? { x: state.x - FREE / 2, y: state.y - FREE / 2, w: FREE, h: FREE }
        : null;

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15]">
      <div
        className="reticle"
        data-mode={state.mode}
        style={
          box
            ? { transform: `translate3d(${box.x}px, ${box.y}px, 0)`, width: box.w, height: box.h }
            : undefined
        }
      >
        <i /><i /><i /><i />
        <span className="reticle-label">
          {state.mode === 'lock' ? (
            <>
              <b>Locked</b> #{state.id} · {state.conf}
            </>
          ) : (
            'Scanning'
          )}
        </span>
      </div>
    </div>
  );
}
