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

  // 1. Try exact facingMode without resolution constraints (best compatibility on Android/iOS)
  try {
    return await mediaDevices.getUserMedia({
      video: { facingMode: { exact: mode } },
      audio: false,
    });
  } catch (err: unknown) {
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      throw err;
    }

    // Android camera HAL can take ~500ms to release the previous sensor
    if (name === 'NotReadableError' || name === 'AbortError') {
      await sleep(500);
      try {
        return await mediaDevices.getUserMedia({
          video: { facingMode: { exact: mode } },
          audio: false,
        });
      } catch {
        // Continue to device enumeration fallback
      }
    }
  }

  // 2. Try matching videoinput devices in order (avoid picking rear depth/macro sensors last)
  if (typeof mediaDevices.enumerateDevices === 'function') {
    try {
      const devices = await mediaDevices.enumerateDevices();
      const cameras = devices.filter((d) => d.kind === 'videoinput');
      const pattern =
        mode === 'environment'
          ? /back|rear|environment/i
          : /front|user|selfie|facetime/i;

      const prioritized = [
        ...cameras.filter((d) => pattern.test(d.label)),
        ...cameras.filter((d) => !pattern.test(d.label)),
      ];

      for (const device of prioritized) {
        if (!device.deviceId) {
          continue;
        }
        try {
          return await mediaDevices.getUserMedia({
            video: { deviceId: { exact: device.deviceId } },
            audio: false,
          });
        } catch {
          // Try next camera sensor
        }
      }
    } catch {
      // Fall through to non-exact facingMode
    }
  }

  // 3. Non-exact facingMode fallback
  try {
    return await mediaDevices.getUserMedia({
      video: { facingMode: mode },
      audio: false,
    });
  } catch {
    // 4. Final generic fallback
    return await mediaDevices.getUserMedia({
      video: true,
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
      if (typeof videoRef.current.load === 'function') {
        videoRef.current.load();
      }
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
        // Allow Android camera HAL to release the active sensor before opening the other one
        await sleep(500);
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
        } else if (name === 'NotReadableError') {
          setStatus('error');
          setErrorMessage(
            'Could not start video source. Close any other app or PC link (like Phone Link) using your camera, then try again.',
          );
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
