/** Viewfinder glyph + wordmark. The glyph is a lens inside detection-box corners. */
export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 28 28" aria-hidden="true" className="h-7 w-7 shrink-0">
        <path
          d="M2 9V5a3 3 0 0 1 3-3h4M19 2h4a3 3 0 0 1 3 3v4M26 19v4a3 3 0 0 1-3 3h-4M9 26H5a3 3 0 0 1-3-3v-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="14" cy="14" r="5.5" fill="currentColor" />
        <circle cx="12.2" cy="12.2" r="1.6" fill="#fff" opacity="0.55" />
      </svg>
      <span className="text-[17px] font-medium tracking-[-0.02em]">VisionTrack.ai</span>
    </span>
  );
}
