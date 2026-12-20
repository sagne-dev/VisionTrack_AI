import { useEffect, useState } from 'react';
import type { ConnectionStatus, WorkspaceTab } from '../types/system';
import { BrandMark } from './BrandMark';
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
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5 lg:px-8 lg:py-6">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <h1 className={`text-white ${overlay ? '[filter:drop-shadow(0_1px_10px_rgba(10,30,40,0.35))]' : ''}`}>
            <BrandMark />
          </h1>
        </button>

        <nav
          aria-label="Workspace navigation"
          className={`order-last flex w-full items-center gap-1 overflow-x-auto rounded-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border px-2 py-1.5 lg:order-none lg:w-auto ${
            overlay ? 'glass border-white/50 lg:px-2.5' : 'border-white/10 bg-white/[0.03]'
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
                className={`shrink-0 rounded-full px-4 py-1.5 text-[13px] whitespace-nowrap transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white lg:px-5 ${
                  isActive
                    ? overlay
                      ? 'bg-white/90 text-slate shadow-[0_2px_10px_-2px_rgba(0,0,0,0.25)]'
                      : 'bg-white text-black'
                    : overlay
                      ? 'text-white [text-shadow:0_1px_8px_rgba(10,30,40,0.35)] hover:bg-white/15'
                      : 'text-white/70 hover:text-white'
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
