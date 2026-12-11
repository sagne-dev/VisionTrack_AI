import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import type { ConnectionStatus } from '../types/system';

interface HealthBadgeProps {
  status: ConnectionStatus;
  version?: string | null;
  error?: string | null;
  onRefresh: () => void;
}

export function HealthBadge({
  status,
  version,
  error,
  onRefresh,
}: HealthBadgeProps) {
  const badgeStyles =
    status === 'connected'
      ? 'border-white/30 text-white'
      : status === 'loading'
        ? 'border-white/20 text-white/70'
        : 'border-white/20 text-white/50';

  return (
    <div className="flex items-center gap-2">
      <div
        role="status"
        aria-live="polite"
        title={error ?? undefined}
        className={`inline-flex items-center gap-2 rounded-full border bg-black/20 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.08em] backdrop-blur-sm ${badgeStyles}`}
      >
        {status === 'connected' && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
        {status === 'loading' && (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        )}
        {status === 'error' && <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />}
        <span>
          {status === 'connected' && `API Connected${version ? ` · v${version}` : ''}`}
          {status === 'loading' && 'Checking API...'}
          {status === 'error' && 'API Offline'}
        </span>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        aria-label="Refresh backend health"
        className="inline-flex items-center justify-center rounded-full border border-white/20 bg-black/20 p-2 text-white/70 backdrop-blur-sm transition hover:border-white/50 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
