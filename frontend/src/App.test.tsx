import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('App Phase 1 health indicator and navigation', () => {
  it('displays connected status and public config when backend responds', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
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
          new Response(
            JSON.stringify({
              app_name: 'VisionTrack AI',
              app_version: '0.1.0',
              default_confidence_threshold: 0.5,
              max_upload_mb: 100,
              max_video_seconds: 300,
              max_video_frames: 9000,
              supported_video_extensions: ['.mp4', '.mov', '.avi', '.mkv', '.webm'],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(screen.getByText(/Checking API/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/API Connected · v0\.1\.0/i)).toBeInTheDocument();
    });

    expect(screen.getByText('100 MB')).toBeInTheDocument();
    expect(screen.getByText('0.50')).toBeInTheDocument();
  });

  it('displays offline error state and allows retry when backend is unreachable', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValue(new Error('Network error'));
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

  it('switches between overview and planned workspace tabs', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Offline')),
    );

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Live Camera/i }));
    expect(screen.getByText(/Live Webcam Workspace/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Video Upload/i }));
    expect(screen.getByText(/Video Upload Workspace/i)).toBeInTheDocument();
  });
});
