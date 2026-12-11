import { useEffect, useState } from 'react';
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

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'overview', label: 'Overview' },
  { id: 'live', label: 'Live Camera' },
  { id: 'upload', label: 'Video Upload' },
  { id: 'settings', label: 'Settings' },
];

export function Header({
  activeTab,
  onSelectTab,
  status,
  version,
  error,
  onRefreshHealth,
}: HeaderProps) {
  // On the landing page the header floats transparently over the hero footage.
  // Once the user scrolls past the hero top it turns solid so the nav stays readable.
  const isHome = activeTab === 'home';
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setScrolled(window.scrollY > 80);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  const overlay = isHome && !scrolled;

  return (
    <header
      className={
        `${isHome ? 'fixed inset-x-0' : 'sticky'} top-0 z-30 border-b transition-[background-color,border-color] duration-500 ${
          overlay
            ? 'border-transparent bg-transparent'
            : 'border-white/10 bg-[#050505]/95 backdrop-blur-xl'
        }`
      }
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <h1 className="text-lg font-semibold tracking-[-0.01em] text-white">
            VisionTrack<sup className="ml-0.5 text-[10px] font-medium tracking-[0.1em] text-white/70">AI</sup>
          </h1>
        </button>

        <nav
          aria-label="Workspace navigation"
          className={`order-last flex w-full items-center gap-1 overflow-x-auto rounded-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border px-2 py-1.5 lg:order-none lg:w-auto ${
            overlay ? 'border-white/30 bg-black/10 backdrop-blur-sm' : 'border-white/10 bg-white/[0.03]'
          }`}
        >
          {NAV_ITEMS.map(({ id, label }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-medium tracking-[0.16em] whitespace-nowrap uppercase transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isActive ? 'bg-white text-black' : 'text-white/75 hover:text-white'
                }`}
              >
                {label}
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
