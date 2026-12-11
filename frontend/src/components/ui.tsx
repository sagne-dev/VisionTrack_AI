import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ElementType,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';

/* ------------------------------------------------------------------ */
/* Motion                                                              */
/* ------------------------------------------------------------------ */

/** Fades content up the first time it scrolls into view. Renders visible when
 *  IntersectionObserver is unavailable (SSR / tests) so nothing is ever hidden. */
export function Reveal({
  as: Tag = 'div',
  delay = 0,
  className = '',
  children,
}: {
  as?: ElementType;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(
    () => typeof window === 'undefined' || !('IntersectionObserver' in window),
  );

  useEffect(() => {
    const node = ref.current;
    if (!node || visible) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <Tag
      ref={ref}
      data-visible={visible}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
      className={`reveal ${className}`}
    >
      {children}
    </Tag>
  );
}

/* ------------------------------------------------------------------ */
/* Typography                                                          */
/* ------------------------------------------------------------------ */

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={`font-mono text-[11px] font-medium tracking-[0.18em] text-white/45 uppercase ${className}`}
    >
      {children}
    </p>
  );
}

export function PageHeader({
  index,
  section,
  title,
  description,
  aside,
}: {
  index: string;
  section: string;
  title: ReactNode;
  description: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className="border-b border-white/10 pb-10">
      <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.18em] text-white/45 uppercase">
        <span className="text-white">{index}</span>
        <span className="h-px w-8 bg-white/25" aria-hidden="true" />
        <span>{section}</span>
      </div>
      <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <h2 className="animate-rise text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[0.98] font-medium tracking-[-0.04em] text-white">
            {title}
          </h2>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/55">
            {description}
          </p>
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Surfaces                                                            */
/* ------------------------------------------------------------------ */

export function Panel({
  title,
  meta,
  children,
  className = '',
  as: Tag = 'section',
  ...rest
}: {
  title?: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
  as?: ElementType;
  'aria-label'?: string;
}) {
  return (
    <Tag className={`border-t border-white/10 pt-5 ${className}`} {...rest}>
      {(title || meta) && (
        <div className="mb-6 flex items-center justify-between gap-3">
          {title && (
            <h3 className="font-mono text-[11px] font-medium tracking-[0.18em] text-white/70 uppercase">
              {title}
            </h3>
          )}
          {meta && <div className="font-mono text-[11px] text-white/40">{meta}</div>}
        </div>
      )}
      {children}
    </Tag>
  );
}

/** Camera-style frame: four corner brackets around arbitrary content. */
export function Viewfinder({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const corner = 'pointer-events-none absolute h-5 w-5 border-white/80';
  return (
    <div className={`relative ${className}`}>
      {children}
      <span aria-hidden="true" className={`${corner} top-3 left-3 border-t border-l`} />
      <span aria-hidden="true" className={`${corner} top-3 right-3 border-t border-r`} />
      <span aria-hidden="true" className={`${corner} bottom-3 left-3 border-b border-l`} />
      <span aria-hidden="true" className={`${corner} right-3 bottom-3 border-r border-b`} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

export function Stat({
  label,
  value,
  unit,
  hint,
  size = 'md',
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  size?: 'md' | 'lg';
}) {
  return (
    <div>
      <p className="font-mono text-[10.5px] tracking-[0.14em] text-white/45 uppercase">{label}</p>
      <p
        className={`mt-2 font-medium tracking-[-0.03em] text-white tabular-nums ${
          size === 'lg' ? 'text-5xl' : 'text-3xl'
        }`}
      >
        {value}
        {unit && <span className="ml-1 text-base font-normal tracking-normal text-white/40">{unit}</span>}
      </p>
      {hint && <p className="mt-1.5 text-xs text-white/40">{hint}</p>}
    </div>
  );
}

export function StatusDot({ tone }: { tone: 'live' | 'pending' | 'idle' | 'error' }) {
  const cls =
    tone === 'live'
      ? 'bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.15)]'
      : tone === 'pending'
        ? 'animate-pulse bg-white/60'
        : tone === 'error'
          ? 'bg-[#ff3b30]'
          : 'bg-white/25';
  return <span aria-hidden="true" className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${cls}`} />;
}

/* ------------------------------------------------------------------ */
/* Controls                                                            */
/* ------------------------------------------------------------------ */

import { buttonClass, type ButtonVariant } from './buttonClass';


export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'sm' | 'md' }) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} {...props}>
      {children}
    </button>
  );
}


export function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = (v) => v.toFixed(2),
  hint,
}: {
  id: string;
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  hint?: ReactNode;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm text-white/80">
          {label}
        </label>
        <span className="font-mono text-sm text-white tabular-nums">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--pct': `${pct}%` } as CSSProperties}
        className="range mt-3"
      />
      <div className="mt-1 flex justify-between font-mono text-[10px] text-white/30">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
      {hint && <p className="mt-3 text-xs leading-relaxed text-white/40">{hint}</p>}
    </div>
  );
}

export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="group flex cursor-pointer items-center justify-between gap-6">
      <span>
        <span className="block text-sm text-white/80">{label}</span>
        {description && (
          <span className="mt-1 block text-xs leading-relaxed text-white/40">{description}</span>
        )}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full border border-white/30 transition duration-300 group-hover:border-white/40 group-has-[:checked]:border-white group-has-[:checked]:bg-white group-has-[:focus-visible]:ring-2 group-has-[:focus-visible]:ring-white group-has-[:focus-visible]:ring-offset-2 group-has-[:focus-visible]:ring-offset-[#050505]"
      >
        <span className="absolute top-1 left-1 h-3.5 w-3.5 rounded-full bg-white/70 transition duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-has-[:checked]:translate-x-5 group-has-[:checked]:bg-black" />
      </span>
    </label>
  );
}

export function TextField({
  id,
  label,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { id: string; label: ReactNode; hint?: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm text-white/80">
        {label}
      </label>
      {hint && <p className="mt-1 text-xs leading-relaxed text-white/40">{hint}</p>}
      <input
        id={id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        className="mt-3 w-full border-b border-white/20 bg-transparent pb-2.5 font-mono text-sm text-white placeholder:text-white/25 transition focus:border-white focus:outline-none"
        {...props}
      />
    </div>
  );
}

export function Alert({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 border border-white/15 bg-white/[0.03] px-5 py-4"
    >
      <div className="flex items-start gap-3 text-sm text-white/85">
        <span className="mt-[7px]">
          <StatusDot tone="error" />
        </span>
        <span>{children}</span>
      </div>
      {action}
    </div>
  );
}
