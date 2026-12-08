import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const MOCK_CONFIG = {
  app_name: 'VisionTrack AI',
  app_version: '0.1.0',
  default_confidence_threshold: 0.5,
  max_upload_mb: 100,
  max_video_seconds: 300,
  max_video_frames: 9000,
  max_frame_bytes: 1048576,
  max_live_fps: 15,
  supported_video_extensions: ['.mp4', '.mov', '.avi', '.mkv', '.webm'],
};

function stubHealthyBackend() {
  return vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('/api/health')) {
      return Promise.resolve(
        new Response(
          JSON.stringify({ status: 'ok', service: 'VisionTrack AI', version: '0.1.0' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    }
    if (url.endsWith('/api/config')) {
      return Promise.resolve(
        new Response(JSON.stringify(MOCK_CONFIG), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    }
    if (url.endsWith('/api/video/jobs')) {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            job_id: 'job-123',
            status: 'queued',
            download_token: 'tok-abc',
            filename: 'clip.mp4',
          }),
          { status: 202, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    }
    if (url.endsWith('/api/video/jobs/job-123')) {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            job_id: 'job-123',
            status: 'completed',
            progress: 100,
            filename: 'clip.mp4',
            error_code: null,
            error_message: null,
            download_ready: true,
            expires_at: null,
            summary: {
              processed_frames: 10,
              total_frames: 10,
              cumulative_unique_tracks: 2,
              class_counts: { person: 2 },
              avg_inference_ms: 28.5,
              avg_tracking_ms: 2.1,
              width: 320,
              height: 240,
              fps: 30,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    }
    return Promise.reject(new Error(`Unexpected URL: ${url}`));
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('App Phase 1 & 2 workflows', () => {
  it('renders landing page hero video background and navigates to workspaces', async () => {
    vi.stubGlobal('fetch', stubHealthyBackend());

    render(<App />);

    const heroImg = screen.getByAltText(
      /Computer vision object detection and tracking walk through Times Square/i,
    );
    expect(heroImg).toHaveAttribute('src', '/hero-times-square.gif');
    expect(screen.getByRole('button', { name: /Launch Live Camera/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Analyze Uploaded Video/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /System Dashboard/i }));
    await waitFor(() => {
      expect(screen.getByText('100 MB')).toBeInTheDocument();
    });
  }, 10000);

  it('displays connected status and public config when backend responds', async () => {
    vi.stubGlobal('fetch', stubHealthyBackend());

    render(<App />);

    expect(screen.getByText(/Checking API/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/API Connected · v0\.1\.0/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Overview' }));
    expect(screen.getByText('100 MB')).toBeInTheDocument();
    expect(screen.getByText('0.50')).toBeInTheDocument();
  });

  it('displays offline error state and allows retry when backend is unreachable', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network error'));
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Overview' }));

    await waitFor(() => {
      expect(screen.getByText(/API Offline/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/Backend unreachable/i);

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(4);
    });
  });

  it('handles camera permission denied state on explicit Start Camera click', async () => {
    vi.stubGlobal('fetch', stubHealthyBackend());
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi
          .fn()
          .mockRejectedValue(new DOMException('Denied', 'NotAllowedError')),
      },
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Live Camera' }));

    fireEvent.click(screen.getByRole('button', { name: /Start Camera/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Camera permission was denied/i);
    });
  });

  it('validates uploaded video extension client-side and completes processing job with download link', async () => {
    vi.stubGlobal('fetch', stubHealthyBackend());

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Video Upload/i }));

    const fileInput = screen.getByLabelText(/Select a video file to process/i);

    const badFile = new File(['abc'], 'malware.exe', { type: 'application/octet-stream' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent(/Unsupported file extension/i);

    const goodFile = new File(['video-bytes'], 'clip.mp4', { type: 'video/mp4' });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });

    fireEvent.click(screen.getByRole('button', { name: /Process Video/i }));

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Download Annotated Video/i })).toBeInTheDocument();
    });
    expect(screen.getByText(/10 \/ 10/)).toBeInTheDocument();
  });

  it('connects to live WebSocket and renders annotated frame and metrics when camera is active', async () => {
    vi.stubGlobal('fetch', stubHealthyBackend());

    const instances: Array<{
      onopen: (() => void) | null;
      onmessage: ((ev: MessageEvent<string>) => void) | null;
      onclose: (() => void) | null;
      readyState: number;
      send: ReturnType<typeof vi.fn>;
      close: ReturnType<typeof vi.fn>;
    }> = [];

    class MockWebSocket {
      static OPEN = 1;
      readyState = 1;
      onopen: (() => void) | null = null;
      onmessage: ((ev: MessageEvent<string>) => void) | null = null;
      onerror: (() => void) | null = null;
      onclose: (() => void) | null = null;
      send = vi.fn();
      close = vi.fn();

      constructor(_url: string) {
        instances.push(this);
        queueMicrotask(() => this.onopen?.());
      }
    }

    vi.stubGlobal('WebSocket', MockWebSocket);
    const getUserMediaMock = vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: vi.fn() }],
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: getUserMediaMock,
      },
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Live Camera' }));
    fireEvent.click(screen.getByRole('button', { name: /Start Camera/i }));

    await waitFor(() => {
      expect(screen.getByText(/WS: connected/i)).toBeInTheDocument();
    });

    const ws = instances[0];
    ws.onmessage?.(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'result',
          sequence: 1,
          timestamp_ms: 100,
          width: 160,
          height: 120,
          annotated_frame: 'AAAA',
          metrics: {
            fps: 8.5,
            inference_ms: 42.1,
            tracking_ms: 3.2,
            total_ms: 50.0,
            active_tracks: 2,
            cumulative_tracks: 3,
            dropped_frames: 0,
          },
          detections: [],
          class_counts: { person: 2 },
        }),
      }),
    );

    await waitFor(() => {
      expect(screen.getByAltText(/Live annotated camera output/i)).toBeInTheDocument();
    });
    expect(screen.getByText('42.1 ms')).toBeInTheDocument();
    expect(screen.getByText(/Active Tracks \(Frame\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Cumulative Session IDs/i)).toBeInTheDocument();
    expect(screen.getByText('person')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Show Trajectory Trails/i));
    expect(ws.send).toHaveBeenLastCalledWith(
      expect.stringContaining('"show_trails":true'),
    );

    fireEvent.click(screen.getByRole('button', { name: /Flip camera/i }));
    await waitFor(
      () => {
        expect(getUserMediaMock).toHaveBeenLastCalledWith(
          expect.objectContaining({
            video: expect.objectContaining({
              facingMode: { exact: 'environment' },
            }),
          }),
        );
      },
      { timeout: 2000 },
    );
    expect(ws.close).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Stop Camera/i }));
    expect(ws.close).toHaveBeenCalled();
  });

  it('synchronizes settings presets and resets defaults in SettingsPanel', async () => {
    vi.stubGlobal('fetch', stubHealthyBackend());

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(screen.getByText(/Detection & Tracking Settings/i)).toBeInTheDocument();
    const personChip = screen.getByRole('button', { name: 'person' });
    fireEvent.click(personChip);
    expect(personChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText(/Class Filter \(optional\)/i)).toHaveValue('person');

    fireEvent.click(screen.getByRole('button', { name: /Reset Defaults/i }));
    expect(personChip).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText(/Class Filter \(optional\)/i)).toHaveValue('');
  });
});
