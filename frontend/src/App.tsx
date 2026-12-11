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

  useEffect(() => {
    if (typeof window.scrollTo === 'function') {
      try {
        window.scrollTo({ top: 0 });
      } catch {
        /* jsdom does not implement scrollTo */
      }
    }
  }, [activeTab]);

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
    <div className="grain relative min-h-screen bg-ink text-white">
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
        <main key={activeTab} className="mx-auto max-w-7xl animate-rise px-6 pt-14 pb-32 md:pt-20">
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
