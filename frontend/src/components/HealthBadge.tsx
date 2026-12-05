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
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : status === 'loading'
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
        : 'border-rose-500/30 bg-rose-500/10 text-rose-300';

  return (
    <div className="flex items-center gap-2">
      <div
        role="status"
        aria-live="polite"
        title={error ?? undefined}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${badgeStyles}`}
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
        className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
