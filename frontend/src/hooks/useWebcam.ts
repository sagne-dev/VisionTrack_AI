import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'switching'
  | 'active'
  | 'permission_denied'
  | 'unavailable'
  | 'error';

export type CameraFacingMode = 'user' | 'environment';

export interface CapturedFrame {
  sequence: number;
  timestampMs: number;
  dataUrl: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function acquireCameraStream(mode: CameraFacingMode): Promise<MediaStream> {
  const mediaDevices = navigator.mediaDevices;
  try {
    return await mediaDevices.getUserMedia({
      video: {
        facingMode: { exact: mode },
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
  } catch (err: unknown) {
    const name = err instanceof DOMException ? err.name : '';

    // Android Chrome often throws NotReadableError if the previous camera is still releasing
    if (name === 'NotReadableError' || name === 'AbortError') {
      await sleep(350);
      try {
        return await mediaDevices.getUserMedia({
          video: { facingMode: { exact: mode } },
          audio: false,
        });
      } catch {
        // Continue to enumerateDevices / ideal fallback below
      }
    }

    if (typeof mediaDevices.enumerateDevices === 'function') {
      try {
        const devices = await mediaDevices.enumerateDevices();
        const cameras = devices.filter((d) => d.kind === 'videoinput');
        const pattern =
          mode === 'environment'
            ? /back|rear|environment/i
            : /front|user|selfie|facetime/i;
        const matched = cameras.find((d) => pattern.test(d.label));
        const fallbackDevice =
          matched ?? (mode === 'environment' && cameras.length > 1 ? cameras[cameras.length - 1] : undefined);

        if (fallbackDevice?.deviceId) {
          return await mediaDevices.getUserMedia({
            video: {
              deviceId: { exact: fallbackDevice.deviceId },
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: false,
          });
        }
      } catch {
        // Fall through to ideal facingMode fallback
      }
    }

    return await mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: mode },
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
  }
}

export function useWebcam() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sequenceRef = useRef(0);

  const [status, setStatus] = useState<CameraStatus>('idle');
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('user');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopTracks();
    sequenceRef.current = 0;
    setStatus('idle');
    setErrorMessage(null);
  }, [stopTracks]);

  const startWithMode = useCallback(
    async (mode: CameraFacingMode, isSwitch: boolean) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('unavailable');
        setErrorMessage('Camera API (getUserMedia) is not supported in this browser.');
        return;
      }

      stopTracks();
      setStatus(isSwitch ? 'switching' : 'requesting');
      setErrorMessage(null);
      if (!isSwitch) {
        sequenceRef.current = 0;
      } else {
        // Give mobile camera HAL time to release the previous sensor before opening the new one
        await sleep(250);
      }

      try {
        const stream = await acquireCameraStream(mode);

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          if (typeof videoRef.current.play === 'function') {
            const playResult = videoRef.current.play();
            if (playResult && typeof playResult.catch === 'function') {
              await playResult.catch(() => {
                // Autoplay promise may reject in headless test environments
              });
            }
          }
        }
        setStatus('active');
      } catch (err: unknown) {
        stopTracks();
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setStatus('permission_denied');
          setErrorMessage('Camera permission was denied. Allow access in your browser settings.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setStatus('unavailable');
          setErrorMessage('No camera device was found on this system.');
        } else {
          setStatus('error');
          setErrorMessage(
            err instanceof Error ? err.message : 'Unable to start the camera.',
          );
        }
      }
    },
    [stopTracks],
  );

  const startCamera = useCallback(async () => {
    await startWithMode(facingMode, false);
  }, [facingMode, startWithMode]);

  const flipCamera = useCallback(async () => {
    const nextMode: CameraFacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    if (status === 'active') {
      await startWithMode(nextMode, true);
    }
  }, [facingMode, status, startWithMode]);

  const captureJpegFrame = useCallback((quality = 0.8): CapturedFrame | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }

    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    sequenceRef.current += 1;

    return {
      sequence: sequenceRef.current,
      timestampMs: Date.now(),
      dataUrl,
    };
  }, []);

  useEffect(() => {
    return () => {
      stopTracks();
    };
  }, [stopTracks]);

  return {
    videoRef,
    status,
    facingMode,
    errorMessage,
    startCamera,
    stopCamera,
    flipCamera,
    captureJpegFrame,
  };
}
