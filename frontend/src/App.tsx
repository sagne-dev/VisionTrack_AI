import { useState } from 'react';
import { Header } from './components/Header';
import { LiveCameraWorkspace } from './components/LiveCameraWorkspace';
import { OverviewPanel } from './components/OverviewPanel';
import { VideoUploadWorkspace } from './components/VideoUploadWorkspace';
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

        {activeTab === 'live' && <LiveCameraWorkspace config={healthState.config} />}

        {activeTab === 'upload' && <VideoUploadWorkspace config={healthState.config} />}
      </main>
    </div>
  );
}

export default App;
