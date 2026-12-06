import { useEffect, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileVideo,
  Loader2,
  Play,
  Upload,
} from 'lucide-react';
import {
  createVideoJob,
  getVideoJobDownloadUrl,
  getVideoJobStatus,
} from '../services/api';
import type {
  DetectionSettings,
  PublicConfigResponse,
  VideoJobStatusResponse,
} from '../types/system';

interface VideoUploadWorkspaceProps {
  config: PublicConfigResponse | null;
  settings: DetectionSettings;
  onUpdateSettings: (next: DetectionSettings) => void;
}

const DEFAULT_EXTENSIONS = ['.mp4', '.mov', '.avi', '.mkv', '.webm'];

export function VideoUploadWorkspace({
  config,
  settings,
  onUpdateSettings,
}: VideoUploadWorkspaceProps) {
  const allowedExtensions = config?.supported_video_extensions ?? DEFAULT_EXTENSIONS;
  const maxUploadMb = config?.max_upload_mb ?? 100;

  const { confidenceThreshold: confidence, classFilterText: classFilter } = settings;
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [downloadToken, setDownloadToken] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<VideoJobStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setJobId(null);
    setDownloadToken(null);
    setJobStatus(null);
    setError(null);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const lowerName = file.name.toLowerCase();
    const hasAllowedExtension = allowedExtensions.some((ext) => lowerName.endsWith(ext));
    if (!hasAllowedExtension) {
      setSelectedFile(null);
      setError(`Unsupported file extension. Allowed: ${allowedExtensions.join(', ')}`);
      return;
    }

    const maxBytes = maxUploadMb * 1024 * 1024;
    if (file.size > maxBytes) {
      setSelectedFile(null);
      setError(`File exceeds maximum allowed size of ${maxUploadMb} MB.`);
      return;
    }

    setSelectedFile(file);
  };

  const handleProcessVideo = async () => {
    if (!selectedFile) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setJobStatus(null);

    try {
      const created = await createVideoJob(selectedFile, {
        confidenceThreshold: confidence,
        classFilter,
      });
      setJobId(created.job_id);
      setDownloadToken(created.download_token);
      setJobStatus({
        job_id: created.job_id,
        status: created.status,
        progress: 0,
        filename: created.filename,
        error_code: null,
        error_message: null,
        summary: null,
        download_ready: false,
        expires_at: null,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to start video job.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!jobId) {
      return;
    }
    if (jobStatus?.status === 'completed' || jobStatus?.status === 'failed') {
      return;
    }

    const controller = new AbortController();
    let active = true;

    const poll = async () => {
      try {
        const latest = await getVideoJobStatus(jobId, controller.signal);
        if (!active) {
          return;
        }
        setJobStatus(latest);
        if (latest.status === 'failed') {
          setError(latest.error_message ?? 'Video processing failed.');
        }
      } catch (err: unknown) {
        if (!controller.signal.aborted && active) {
          setError(err instanceof Error ? err.message : 'Failed to poll job status.');
        }
      }
    };

    void poll();
    const intervalId = window.setInterval(() => {
      void poll();
    }, 750);

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [jobId, jobStatus?.status]);

  const isRunning =
    isSubmitting || jobStatus?.status === 'queued' || jobStatus?.status === 'processing';
  const summary = jobStatus?.summary;
  const downloadUrl =
    jobId && downloadToken && jobStatus?.download_ready
      ? getVideoJobDownloadUrl(jobId, downloadToken)
      : null;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-2">
        <div>
          <h2 className="text-lg font-semibold text-white">Uploaded Video Processing</h2>
          <p className="mt-1 text-xs text-slate-400">
            Processes frames sequentially with YOLO + isolated Deep SORT tracking, generates an
            annotated MP4 output, and removes temporary files after retention expiry.
          </p>
        </div>

        <label
          htmlFor="video-upload-input"
          className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-8 text-center transition hover:border-cyan-500/60"
        >
          <Upload className="h-8 w-8 text-cyan-400" aria-hidden="true" />
          <span className="mt-3 text-sm font-medium text-white">
            {selectedFile ? selectedFile.name : 'Select a video file to process'}
          </span>
          <span className="mt-1 text-xs text-slate-400">
            Supported: {allowedExtensions.join(', ')} · Max {maxUploadMb} MB
          </span>
          <input
            id="video-upload-input"
            type="file"
            accept={allowedExtensions.join(',')}
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="upload-confidence-slider" className="text-slate-300">
                Confidence Threshold
              </label>
              <span className="font-mono text-cyan-300">{confidence.toFixed(2)}</span>
            </div>
            <input
              id="upload-confidence-slider"
              type="range"
              min={0.05}
              max={0.95}
              step={0.05}
              value={confidence}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  confidenceThreshold: Number(e.target.value),
                })
              }
              className="mt-2 w-full accent-cyan-400"
            />
          </div>

          <div>
            <label htmlFor="upload-class-filter" className="block text-xs text-slate-300">
              Class Filter (comma-separated, optional)
            </label>
            <input
              id="upload-class-filter"
              type="text"
              value={classFilter}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  classFilterText: e.target.value,
                })
              }
              placeholder="e.g. person, car"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        {selectedFile && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-3">
              <FileVideo className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-white">{selectedFile.name}</p>
                <p className="text-xs text-slate-400">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleProcessVideo()}
              disabled={isRunning}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {isRunning ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isRunning ? 'Processing...' : 'Process Video'}</span>
            </button>
          </div>
        )}

        {jobStatus && (
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium capitalize text-slate-200">
                Status: {jobStatus.status}
              </span>
              <span className="font-mono text-cyan-300">{jobStatus.progress}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={jobStatus.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
            >
              <div
                className="h-full bg-cyan-400 transition-all"
                style={{ width: `${jobStatus.progress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </section>

      <aside className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <h3 className="text-sm font-semibold text-white">Processing Summary</h3>

        {summary ? (
          <div className="space-y-4">
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                <dt className="flex items-center gap-1.5 text-slate-400">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Frames Processed</span>
                </dt>
                <dd className="font-mono text-emerald-300">
                  {summary.processed_frames}
                  {summary.total_frames ? ` / ${summary.total_frames}` : ''}
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
                <dt className="text-slate-400">Resolution / FPS</dt>
                <dd className="font-mono text-slate-200">
                  {summary.width} × {summary.height} · {summary.fps} fps
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
                <dt className="text-slate-400">Unique Tracks</dt>
                <dd className="font-mono text-slate-200">{summary.cumulative_unique_tracks}</dd>
              </div>
              <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
                <dt className="text-slate-400">Avg Inference</dt>
                <dd className="font-mono text-slate-200">{summary.avg_inference_ms} ms</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Avg Tracking</dt>
                <dd className="font-mono text-slate-200">{summary.avg_tracking_ms} ms</dd>
              </div>
            </dl>

            {Object.keys(summary.class_counts).length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-slate-300">Tracked Objects by Class</h4>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {Object.entries(summary.class_counts).map(([clsName, count]) => (
                    <li
                      key={clsName}
                      className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                    >
                      {clsName}: <span className="font-mono text-cyan-300">{count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {downloadUrl && (
              <a
                href={downloadUrl}
                download
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Annotated Video</span>
              </a>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Select a supported video file and click Process Video to run sequential detection,
            Deep SORT tracking, and annotated MP4 export.
          </p>
        )}
      </aside>
    </div>
  );
}
