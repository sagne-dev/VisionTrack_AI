import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { LiveCameraWorkspace } from './components/LiveCameraWorkspace';
import { OverviewPanel } from './components/OverviewPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { VideoUploadWorkspace } from './components/VideoUploadWorkspace';
import { useBackendHealth } from './hooks/useBackendHealth';
import type { DetectionSettings, WorkspaceTab } from './types/system';

const DEFAULT_SETTINGS: DetectionSettings = {
  confidenceThreshold: 0.5,
  classFilterText: '',
  showTrails: false,
};

export function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('home');
  const healthState = useBackendHealth();
  const [settings, setSettings] = useState<DetectionSettings>(DEFAULT_SETTINGS);
  const [hasCustomizedConfidence, setHasCustomizedConfidence] = useState(false);

  useEffect(() => {
    if (healthState.config && !hasCustomizedConfidence) {
      setSettings((prev) => ({
        ...prev,
        confidenceThreshold: healthState.config!.default_confidence_threshold,
      }));
    }
  }, [healthState.config, hasCustomizedConfidence]);

  const handleUpdateSettings = (next: DetectionSettings) => {
    if (next.confidenceThreshold !== settings.confidenceThreshold) {
      setHasCustomizedConfidence(true);
    }
    setSettings(next);
  };

  const handleResetSettings = () => {
    setHasCustomizedConfidence(false);
    setSettings({
      confidenceThreshold: healthState.config?.default_confidence_threshold ?? 0.5,
      classFilterText: '',
      showTrails: false,
    });
  };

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

      {activeTab === 'home' ? (
        <main>
          <LandingPage healthState={healthState} onNavigate={setActiveTab} />
        </main>
      ) : (
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          {activeTab === 'overview' && (
            <OverviewPanel healthState={healthState} onNavigate={setActiveTab} />
          )}

          {activeTab === 'live' && (
            <LiveCameraWorkspace
              config={healthState.config}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
            />
          )}

          {activeTab === 'upload' && (
            <VideoUploadWorkspace
              config={healthState.config}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPanel
              settings={settings}
              config={healthState.config}
              onChange={handleUpdateSettings}
              onReset={handleResetSettings}
            />
          )}
        </main>
      )}
    </div>
  );
}

export default App;
