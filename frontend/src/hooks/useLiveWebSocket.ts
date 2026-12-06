import { useCallback, useEffect, useRef, useState } from 'react';
import { getWsBaseUrl } from '../services/api';
import type { LiveResultMessage, WsConnectionStatus } from '../types/system';

interface UseLiveWebSocketOptions {
  enabled: boolean;
  confidenceThreshold: number;
  classFilter: string[];
  showTrails: boolean;
}

const MAX_RECONNECT_ATTEMPTS = 3;

export function useLiveWebSocket({
  enabled,
  confidenceThreshold,
  classFilter,
  showTrails,
}: UseLiveWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const inFlightRef = useRef(false);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const [wsStatus, setWsStatus] = useState<WsConnectionStatus>('disconnected');
  const [latestResult, setLatestResult] = useState<LiveResultMessage | null>(null);
  const [wsError, setWsError] = useState<string | null>(null);
  const [clientSkippedFrames, setClientSkippedFrames] = useState(0);
  const [connectNonce, setConnectNonce] = useState(0);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const closeSocket = useCallback(() => {
    clearReconnectTimer();
    inFlightRef.current = false;
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
  }, [clearReconnectTimer]);

  const reconnect = useCallback(() => {
    reconnectAttemptsRef.current = 0;
    setWsError(null);
    setConnectNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      closeSocket();
      setWsStatus('disconnected');
      setWsError(null);
      reconnectAttemptsRef.current = 0;
      return;
    }

    setWsStatus(reconnectAttemptsRef.current > 0 ? 'reconnecting' : 'connecting');
    const socket = new WebSocket(`${getWsBaseUrl()}/ws/live`);
    wsRef.current = socket;

    socket.onopen = () => {
      reconnectAttemptsRef.current = 0;
      inFlightRef.current = false;
      setWsStatus('connected');
      setWsError(null);
      socket.send(
        JSON.stringify({
          type: 'config',
          confidence_threshold: confidenceThreshold,
          class_filter: classFilter,
          show_trails: showTrails,
        }),
      );
    };

    socket.onmessage = (event: MessageEvent<string>) => {
      try {
        const msg = JSON.parse(event.data) as {
          type?: string;
          message?: string;
          sequence?: number;
        };
        if (msg.type === 'result') {
          inFlightRef.current = false;
          setLatestResult(msg as LiveResultMessage);
          setWsError(null);
        } else if (msg.type === 'skipped') {
          inFlightRef.current = false;
        } else if (msg.type === 'error') {
          inFlightRef.current = false;
          setWsError(msg.message ?? 'Live processing error.');
        }
      } catch {
        inFlightRef.current = false;
      }
    };

    socket.onerror = () => {
      setWsError('WebSocket connection error.');
    };

    socket.onclose = () => {
      wsRef.current = null;
      inFlightRef.current = false;
      if (!enabledRef.current) {
        setWsStatus('disconnected');
        return;
      }
      if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttemptsRef.current += 1;
        setWsStatus('reconnecting');
        const delayMs = 800 * reconnectAttemptsRef.current;
        reconnectTimerRef.current = window.setTimeout(() => {
          setConnectNonce((n) => n + 1);
        }, delayMs);
      } else {
        setWsStatus('error');
        setWsError('Lost connection to live inference WebSocket.');
      }
    };

    return () => {
      closeSocket();
    };
  }, [enabled, connectNonce, closeSocket]);

  useEffect(() => {
    const socket = wsRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(
        JSON.stringify({
          type: 'config',
          confidence_threshold: confidenceThreshold,
          class_filter: classFilter,
          show_trails: showTrails,
        }),
      );
    }
  }, [confidenceThreshold, classFilter, showTrails]);

  const sendFrame = useCallback(
    (frame: { sequence: number; timestampMs: number; dataUrl: string }) => {
      const socket = wsRef.current;
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        return false;
      }
      if (inFlightRef.current) {
        setClientSkippedFrames((prev) => prev + 1);
        return false;
      }
      inFlightRef.current = true;
      socket.send(
        JSON.stringify({
          type: 'frame',
          sequence: frame.sequence,
          timestamp_ms: frame.timestampMs,
          encoding: 'jpeg',
          data: frame.dataUrl,
        }),
      );
      return true;
    },
    [],
  );

  return {
    wsStatus,
    latestResult,
    wsError,
    clientSkippedFrames,
    sendFrame,
    reconnect,
  };
}
