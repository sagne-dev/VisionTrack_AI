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

export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface LiveDetection {
  class_id: number;
  class_name: string;
  confidence: number;
  bbox: BoundingBox;
  track_id: number | null;
  track_state: string | null;
}

export interface LiveMetrics {
  fps: number;
  inference_ms: number;
  tracking_ms: number;
  total_ms: number;
  active_tracks: number;
  cumulative_tracks: number;
  dropped_frames: number;
}

export interface LiveResultMessage {
  type: 'result';
  sequence: number;
  timestamp_ms: number;
  width: number;
  height: number;
  annotated_frame: string;
  metrics: LiveMetrics;
  detections: LiveDetection[];
  class_counts: Record<string, number>;
}

export type WsConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export type VideoJobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface VideoJobCreateResponse {
  job_id: string;
  status: VideoJobStatus;
  download_token: string;
  filename: string;
}

export interface VideoJobSummary {
  processed_frames: number;
  total_frames: number | null;
  cumulative_unique_tracks: number;
  class_counts: Record<string, number>;
  avg_inference_ms: number;
  avg_tracking_ms: number;
  width: number;
  height: number;
  fps: number;
}

export interface VideoJobStatusResponse {
  job_id: string;
  status: VideoJobStatus;
  progress: number;
  filename: string;
  error_code: string | null;
  error_message: string | null;
  summary: VideoJobSummary | null;
  download_ready: boolean;
  expires_at: string | null;
}

export type ConnectionStatus = 'loading' | 'connected' | 'error';

export type WorkspaceTab = 'home' | 'overview' | 'live' | 'upload' | 'settings';

export interface DetectionSettings {
  confidenceThreshold: number;
  classFilterText: string;
  showTrails: boolean;
}
