import type {
  FrameValidationRequest,
  FrameValidationResponse,
  HealthResponse,
  PublicConfigResponse,
  VideoValidationResponse,
} from '../types/system';

const DEFAULT_API_BASE_URL = 'http://localhost:8000';

export class ApiRequestError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = 'REQUEST_FAILED', status = 500) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE_URL;
}

export function getWsBaseUrl(): string {
  const configured = import.meta.env.VITE_WS_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  const apiUrl = getApiBaseUrl();
  if (apiUrl.startsWith('https://')) {
    return `wss://${apiUrl.slice('https://'.length)}`;
  }
  if (apiUrl.startsWith('http://')) {
    return `ws://${apiUrl.slice('http://'.length)}`;
  }
  return 'ws://localhost:8000';
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let code = 'REQUEST_FAILED';
    try {
      const errBody = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      if (errBody?.error?.message) {
        message = errBody.error.message;
      }
      if (errBody?.error?.code) {
        code = errBody.error.code;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new ApiRequestError(message, code, response.status);
  }

  return (await response.json()) as T;
}

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  return parseJsonOrThrow<T>(response);
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return fetchJson<HealthResponse>('/api/health', signal);
}

export function fetchPublicConfig(signal?: AbortSignal): Promise<PublicConfigResponse> {
  return fetchJson<PublicConfigResponse>('/api/config', signal);
}

export async function validateFrame(
  payload: FrameValidationRequest,
  signal?: AbortSignal,
): Promise<FrameValidationResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/media/validate-frame`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  });
  return parseJsonOrThrow<FrameValidationResponse>(response);
}

export async function validateVideo(
  file: File,
  signal?: AbortSignal,
): Promise<VideoValidationResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${getApiBaseUrl()}/api/media/validate-video`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: formData,
    signal,
  });
  return parseJsonOrThrow<VideoValidationResponse>(response);
}
