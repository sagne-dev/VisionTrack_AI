import { useCallback, useEffect, useState } from 'react';
import { fetchHealth, fetchPublicConfig } from '../services/api';
import type {
  ConnectionStatus,
  HealthResponse,
  PublicConfigResponse,
} from '../types/system';

export interface BackendHealthState {
  status: ConnectionStatus;
  health: HealthResponse | null;
  config: PublicConfigResponse | null;
  error: string | null;
  lastCheckedAt: string | null;
  refresh: () => void;
}

export function useBackendHealth(): BackendHealthState {
  const [status, setStatus] = useState<ConnectionStatus>('loading');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [config, setConfig] = useState<PublicConfigResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const refresh = useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setError(null);

    Promise.all([
      fetchHealth(controller.signal),
      fetchPublicConfig(controller.signal),
    ])
      .then(([healthData, configData]) => {
        setHealth(healthData);
        setConfig(configData);
        setStatus('connected');
        setLastCheckedAt(new Date().toLocaleTimeString());
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setHealth(null);
        setConfig(null);
        setStatus('error');
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to reach the VisionTrack AI backend.',
        );
        setLastCheckedAt(new Date().toLocaleTimeString());
      });

    return () => {
      controller.abort();
    };
  }, [attempt]);

  return { status, health, config, error, lastCheckedAt, refresh };
}
