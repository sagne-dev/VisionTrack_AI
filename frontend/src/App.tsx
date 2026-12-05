import { useState } from 'react';
import { Header } from './components/Header';
import { OverviewPanel } from './components/OverviewPanel';
import { PlannedWorkspaceNotice } from './components/PlannedWorkspaceNotice';
import { useBackendHealth } from './hooks/useBackendHealth';
import type { WorkspaceTab } from './types/system';

export function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const healthState = useBackendHealth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        status={healthState.status}
        version={healthState.health?.version}
        error={healthState.error}
        onRefreshHealth={healthState.refresh}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeTab === 'overview' && (
          <OverviewPanel healthState={healthState} onNavigate={setActiveTab} />
        )}

        {activeTab === 'live' && (
          <PlannedWorkspaceNotice
            title="Live Webcam Workspace"
            description="Browser camera permission, frame capture, WebSocket streaming, and real-time Deep SORT annotations will be implemented in Phases 2–5."
            targetPhase="Phases 2–5"
          />
        )}

        {activeTab === 'upload' && (
          <PlannedWorkspaceNotice
            title="Video Upload Workspace"
            description="Multipart video upload validation, sequential YOLO + Deep SORT processing, progress tracking, and annotated video export will be implemented in Phases 2–6."
            targetPhase="Phases 2–6"
          />
        )}
      </main>
    </div>
  );
}

export default App;
