import { useState, type ChangeEvent } from 'react';
import { AlertCircle, CheckCircle2, FileVideo, Loader2, Upload } from 'lucide-react';
import { validateVideo } from '../services/api';
import type { PublicConfigResponse, VideoValidationResponse } from '../types/system';

interface VideoUploadWorkspaceProps {
  config: PublicConfigResponse | null;
}

const DEFAULT_EXTENSIONS = ['.mp4', '.mov', '.avi', '.mkv', '.webm'];

export function VideoUploadWorkspace({ config }: VideoUploadWorkspaceProps) {
  const allowedExtensions = config?.supported_video_extensions ?? DEFAULT_EXTENSIONS;
  const maxUploadMb = config?.max_upload_mb ?? 100;

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<VideoValidationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setValidationResult(null);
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

  const handleValidateUpload = async () => {
    if (!selectedFile) {
      return;
    }

    setIsValidating(true);
    setError(null);
    setValidationResult(null);

    try {
      const result = await validateVideo(selectedFile);
      setValidationResult(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Video validation failed.');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-2">
        <div>
          <h2 className="text-lg font-semibold text-white">Uploaded Video Validation</h2>
          <p className="mt-1 text-xs text-slate-400">
            Phase 2 streams uploads in chunks, verifies real frame decoding with OpenCV, and
            deletes temporary files immediately after validation.
          </p>
        </div>

        <label
          htmlFor="video-upload-input"
          className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-8 text-center transition hover:border-cyan-500/60"
        >
          <Upload className="h-8 w-8 text-cyan-400" aria-hidden="true" />
          <span className="mt-3 text-sm font-medium text-white">
            {selectedFile ? selectedFile.name : 'Select a video file to validate'}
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
              onClick={() => void handleValidateUpload()}
              disabled={isValidating}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {isValidating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{isValidating ? 'Validating...' : 'Validate Video'}</span>
            </button>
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
        <h3 className="text-sm font-semibold text-white">Decoded Media Metadata</h3>

        {validationResult ? (
          <dl className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <dt className="flex items-center gap-1.5 text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>Decoding</span>
              </dt>
              <dd className="font-medium text-emerald-300">
                Verified ({validationResult.sampled_frames} frames)
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Resolution</dt>
              <dd className="font-mono text-slate-200">
                {validationResult.width} × {validationResult.height}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">FPS</dt>
              <dd className="font-mono text-slate-200">
                {validationResult.fps !== null
                  ? `${validationResult.fps}${validationResult.fps_reliable ? '' : ' (unreliable)'}`
                  : 'Unavailable'}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Frames / Duration</dt>
              <dd className="font-mono text-slate-200">
                {validationResult.frame_count ?? 'Unknown'} /{' '}
                {validationResult.duration_seconds !== null
                  ? `${validationResult.duration_seconds}s`
                  : 'Unknown'}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">Temp File Cleaned</dt>
              <dd className="font-mono text-emerald-300">
                {validationResult.temp_cleaned ? 'Yes' : 'No'}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-xs text-slate-500">
            Select a supported video file and click Validate Video to inspect decoded stream
            properties.
          </p>
        )}
      </aside>
    </div>
  );
}
