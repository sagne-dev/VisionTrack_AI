import { useEffect, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowDown, Download, Loader2, Play, X } from 'lucide-react';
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
import { Alert, Button, PageHeader, Panel, Slider, Stat, StatusDot, TextField } from './ui';

interface VideoUploadWorkspaceProps {
  config: PublicConfigResponse | null;
  settings: DetectionSettings;
  onUpdateSettings: (next: DetectionSettings) => void;
}

const DEFAULT_EXTENSIONS = ['.mp4', '.mov', '.avi', '.mkv', '.webm'];
const STAGES = ['queued', 'processing', 'completed'] as const;

function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;
}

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
  const [isDragging, setIsDragging] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [downloadToken, setDownloadToken] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<VideoJobStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const acceptFile = (file: File | null) => {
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

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    acceptFile(event.target.files?.[0] ?? null);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isRunning) return;
    acceptFile(event.dataTransfer.files?.[0] ?? null);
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
  const stageIndex = jobStatus ? STAGES.indexOf(jobStatus.status as (typeof STAGES)[number]) : -1;

  return (
    <div className="space-y-14">
      <PageHeader
        index="03"
        section="Upload"
        title={
          <>
            Uploaded video
            <br />
            <span className="text-white/35">processing.</span>
          </>
        }
        description="Every frame runs through YOLO11n and an isolated Deep SORT tracker in order. You get back an annotated MP4 and a summary; temporary files are deleted automatically."
        aside={
          <p className="font-mono text-[11px] tracking-[0.12em] text-white/40 uppercase">
            Max {maxUploadMb} MB · {allowedExtensions.join(' ')}
          </p>
        }
      />

      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="min-w-0 space-y-10">
          {/* Drop zone */}
          <label
            htmlFor="video-upload-input"
            onDragOver={(e) => {
              e.preventDefault();
              if (!isRunning) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`group relative flex min-h-[22rem] cursor-pointer flex-col justify-between overflow-hidden border p-8 transition duration-500 md:p-10 ${
              isDragging
                ? 'border-white bg-white/[0.06]'
                : 'border-white/15 hover:border-white/40 hover:bg-white/[0.02]'
            }`}
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]"
            />
            <div className="relative flex items-start justify-between font-mono text-[11px] tracking-[0.14em] text-white/40 uppercase">
              <span>{selectedFile ? 'Ready' : isDragging ? 'Release to drop' : 'Source file'}</span>
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 text-white transition duration-500 group-hover:border-white group-hover:bg-white group-hover:text-black">
                <ArrowDown className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <div className="relative">
              <span className="block truncate text-[clamp(1.75rem,3.5vw,3rem)] leading-[1.05] font-medium tracking-[-0.035em] text-white">
                {selectedFile ? selectedFile.name : 'Select a video file to process'}
              </span>
              <span className="mt-4 block text-sm text-white/45">
                {selectedFile
                  ? `${formatBytes(selectedFile.size)} · click to choose a different file`
                  : 'Drag and drop a clip here, or click to browse.'}
              </span>
            </div>

            <input
              id="video-upload-input"
              type="file"
              accept={allowedExtensions.join(',')}
              onChange={handleFileChange}
              disabled={isRunning}
              className="sr-only"
            />
          </label>

          {error && <Alert>{error}</Alert>}

          {/* Action bar */}
          {selectedFile && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-white/10 py-5">
              <div className="flex items-center gap-4 font-mono text-xs text-white/50">
                <span>Confidence {confidence.toFixed(2)}</span>
                <span className="h-3 w-px bg-white/20" aria-hidden="true" />
                <span>{classFilter.trim() ? `Classes: ${classFilter}` : 'All classes'}</span>
              </div>
              <div className="flex items-center gap-2">
                {!isRunning && (
                  <Button variant="ghost" size="sm" onClick={() => acceptFile(null)}>
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Clear</span>
                  </Button>
                )}
                <Button
                  variant="primary"
                  onClick={() => void handleProcessVideo()}
                  disabled={isRunning}
                >
                  {isRunning ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isRunning ? 'Processing...' : 'Process Video'}</span>
                </Button>
              </div>
            </div>
          )}

          {/* Progress */}
          {jobStatus && (
            <section aria-label="Job progress" className="space-y-6">
              <div className="flex items-end justify-between gap-6">
                <ol className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] tracking-[0.14em] uppercase">
                  {STAGES.map((stage, i) => (
                    <li
                      key={stage}
                      className={`flex items-center gap-2 ${
                        jobStatus.status === 'failed'
                          ? 'text-white/30'
                          : i <= stageIndex
                            ? 'text-white'
                            : 'text-white/30'
                      }`}
                    >
                      <StatusDot
                        tone={
                          i < stageIndex || jobStatus.status === 'completed'
                            ? 'live'
                            : i === stageIndex
                              ? 'pending'
                              : 'idle'
                        }
                      />
                      {stage}
                    </li>
                  ))}
                  {jobStatus.status === 'failed' && (
                    <li className="flex items-center gap-2 text-white">
                      <StatusDot tone="error" />
                      failed
                    </li>
                  )}
                </ol>
                <p className="text-6xl leading-none font-light tracking-[-0.06em] text-white tabular-nums md:text-7xl">
                  {jobStatus.progress}
                  <span className="text-2xl text-white/35">%</span>
                </p>
              </div>
              <div
                role="progressbar"
                aria-label={`Status: ${jobStatus.status}`}
                aria-valuenow={jobStatus.progress}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-px w-full bg-white/15"
              >
                <div
                  className="h-px bg-white transition-[width] duration-700 ease-out"
                  style={{ width: `${jobStatus.progress}%` }}
                />
              </div>
            </section>
          )}
        </section>

        {/* Rail */}
        <aside className="space-y-12">
          <Panel title="Detection controls">
            <div className="space-y-8">
              <Slider
                id="upload-confidence-slider"
                label="Confidence Threshold"
                value={confidence}
                min={0.05}
                max={0.95}
                step={0.05}
                onChange={(v) => onUpdateSettings({ ...settings, confidenceThreshold: v })}
              />
              <TextField
                id="upload-class-filter"
                label="Class Filter (comma-separated, optional)"
                value={classFilter}
                onChange={(e) => onUpdateSettings({ ...settings, classFilterText: e.target.value })}
                placeholder="person, car"
              />
            </div>
          </Panel>

          <Panel title="Processing Summary" meta={summary ? 'Complete' : 'Awaiting job'}>
            {summary ? (
              <div className="space-y-10">
                <div className="grid grid-cols-2 gap-6">
                  <Stat
                    label="Frames processed"
                    value={`${summary.processed_frames}${summary.total_frames ? ` / ${summary.total_frames}` : ''}`}
                  />
                  <Stat label="Unique tracks" value={summary.cumulative_unique_tracks} />
                </div>

                <dl className="divide-y divide-white/[0.07] border-y border-white/10 text-xs">
                  {[
                    ['Resolution', `${summary.width} × ${summary.height}`],
                    ['Frame rate', `${summary.fps} fps`],
                    ['Avg inference', `${summary.avg_inference_ms} ms`],
                    ['Avg tracking', `${summary.avg_tracking_ms} ms`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between py-3">
                      <dt className="text-white/50">{k}</dt>
                      <dd className="font-mono text-white tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>

                {Object.keys(summary.class_counts).length > 0 && (
                  <div>
                    <h4 className="font-mono text-[10.5px] tracking-[0.14em] text-white/45 uppercase">
                      Tracked objects by class
                    </h4>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {Object.entries(summary.class_counts).map(([clsName, count]) => (
                        <li
                          key={clsName}
                          className="flex items-center gap-2 border border-white/15 px-2.5 py-1 font-mono text-xs text-white/70"
                        >
                          {clsName}
                          <span className="text-white">{count}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {downloadUrl && (
                  <a
                    href={downloadUrl}
                    download
                    className="group flex h-14 w-full items-center justify-between rounded-full bg-white pr-2 pl-6 text-sm font-medium text-black transition hover:bg-white/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505]"
                  >
                    <span>Download Annotated Video</span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white transition duration-500 group-hover:translate-y-0.5">
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </a>
                )}
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-white/40">
                Choose a supported file and press Process Video. Frame counts, timings and a
                download link appear here when the job completes.
              </p>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
