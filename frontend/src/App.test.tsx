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
    if (url.endsWith('/api/media/validate-video')) {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            valid: true,
            filename: 'clip.mp4',
            size_bytes: 2048,
            width: 320,
            height: 240,
            fps: 30,
            fps_reliable: true,
            frame_count: 60,
            sampled_frames: 10,
            duration_seconds: 2.0,
            temp_cleaned: true,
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
  it('displays connected status and public config when backend responds', async () => {
    vi.stubGlobal('fetch', stubHealthyBackend());

    render(<App />);

    expect(screen.getByText(/Checking API/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/API Connected · v0\.1\.0/i)).toBeInTheDocument();
    });

    expect(screen.getByText('100 MB')).toBeInTheDocument();
    expect(screen.getByText('0.50')).toBeInTheDocument();
  });

  it('displays offline error state and allows retry when backend is unreachable', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network error'));
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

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
    fireEvent.click(screen.getByRole('button', { name: /Live Camera/i }));

    fireEvent.click(screen.getByRole('button', { name: /Start Camera/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Camera permission was denied/i);
    });
  });

  it('validates uploaded video extension client-side and displays server metadata on valid upload', async () => {
    vi.stubGlobal('fetch', stubHealthyBackend());

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Video Upload/i }));

    const fileInput = screen.getByLabelText(/Select a video file to validate/i);

    const badFile = new File(['abc'], 'malware.exe', { type: 'application/octet-stream' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent(/Unsupported file extension/i);

    const goodFile = new File(['video-bytes'], 'clip.mp4', { type: 'video/mp4' });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });

    fireEvent.click(screen.getByRole('button', { name: /Validate Video/i }));

    await waitFor(() => {
      expect(screen.getByText(/Verified \(10 frames\)/i)).toBeInTheDocument();
    });
    expect(screen.getByText('320 × 240')).toBeInTheDocument();
  });
});
