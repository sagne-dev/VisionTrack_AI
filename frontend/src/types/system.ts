export interface HealthResponse {
  status: 'ok';
  service: string;
  version: string;
}

export interface PublicConfigResponse {
  app_name: string;
  app_version: string;
  default_confidence_threshold: number;
  max_upload_mb: number;
  max_video_seconds: number;
  max_video_frames: number;
  supported_video_extensions: string[];
}

export type ConnectionStatus = 'loading' | 'connected' | 'error';

export type WorkspaceTab = 'overview' | 'live' | 'upload';
