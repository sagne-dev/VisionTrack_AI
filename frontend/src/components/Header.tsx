import { Eye, Home, LayoutDashboard, SlidersHorizontal, Upload, Video } from 'lucide-react';
import type { ConnectionStatus, WorkspaceTab } from '../types/system';
import { HealthBadge } from './HealthBadge';

interface HeaderProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  status: ConnectionStatus;
  version?: string | null;
  error?: string | null;
  onRefreshHealth: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'live', label: 'Live Camera', icon: Video },
  { id: 'upload', label: 'Video Upload', icon: Upload },
  { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
];

export function Header({
  activeTab,
  onSelectTab,
  status,
  version,
  error,
  onRefreshHealth,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-3 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Eye className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-white">
              VisionTrack AI
            </h1>
            <p className="text-xs text-slate-400">
              Object Detection &amp; Deep SORT Tracking
            </p>
          </div>
        </button>

        <nav aria-label="Workspace navigation" className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/70 p-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isActive
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <HealthBadge
          status={status}
          version={version}
          error={error}
          onRefresh={onRefreshHealth}
        />
      </div>
    </header>
  );
}
