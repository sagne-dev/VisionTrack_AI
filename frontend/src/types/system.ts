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
  max_frame_bytes: number;
  max_live_fps: number;
  supported_video_extensions: string[];
}

export interface FrameValidationRequest {
  sequence: number;
  timestamp_ms: number;
  encoding: 'jpeg';
  data: string;
}

export interface FrameValidationResponse {
  valid: true;
  sequence: number;
  timestamp_ms: number;
  width: number;
  height: number;
  channels: number;
  color_format: 'BGR';
  size_bytes: number;
}

export interface VideoValidationResponse {
  valid: true;
  filename: string;
  size_bytes: number;
  width: number;
  height: number;
  fps: number | null;
  fps_reliable: boolean;
  frame_count: number | null;
  sampled_frames: number;
  duration_seconds: number | null;
  temp_cleaned: boolean;
}

export type ConnectionStatus = 'loading' | 'connected' | 'error';

export type WorkspaceTab = 'overview' | 'live' | 'upload';
