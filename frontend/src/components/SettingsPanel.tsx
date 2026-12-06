import { RotateCcw, SlidersHorizontal, Smartphone } from 'lucide-react';
import type { DetectionSettings, PublicConfigResponse } from '../types/system';

interface SettingsPanelProps {
  settings: DetectionSettings;
  config: PublicConfigResponse | null;
  onChange: (next: DetectionSettings) => void;
  onReset: () => void;
}

const COMMON_COCO_CLASSES = [
  'person',
  'car',
  'bicycle',
  'motorcycle',
  'bus',
  'dog',
  'cat',
  'chair',
  'bottle',
  'cell phone',
];

export function SettingsPanel({
  settings,
  config,
  onChange,
  onReset,
}: SettingsPanelProps) {
  const activeClasses = settings.classFilterText
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const toggleClassChip = (clsName: string) => {
    const exists = activeClasses.includes(clsName);
    const updated = exists
      ? activeClasses.filter((c) => c !== clsName)
      : [...activeClasses, clsName];
    onChange({
      ...settings,
      classFilterText: updated.join(', '),
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold text-white">
                Detection &amp; Tracking Settings
              </h2>
              <p className="text-xs text-slate-400">
                Shared across Live Camera and Video Upload workspaces.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="settings-confidence" className="font-medium text-slate-200">
              Confidence Threshold
            </label>
            <span className="font-mono text-cyan-300">
              {settings.confidenceThreshold.toFixed(2)}
            </span>
          </div>
          <input
            id="settings-confidence"
            type="range"
            min={0.05}
            max={0.95}
            step={0.05}
            value={settings.confidenceThreshold}
            onChange={(e) =>
              onChange({
                ...settings,
                confidenceThreshold: Number(e.target.value),
              })
            }
            className="w-full accent-cyan-400"
          />
          <p className="text-xs text-slate-500">
            Higher values reduce false positives; lower values increase recall on small or
            partially occluded objects. Backend default:{' '}
            {(config?.default_confidence_threshold ?? 0.5).toFixed(2)}.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="settings-class-filter"
              className="block text-sm font-medium text-slate-200"
            >
              Class Filter (optional)
            </label>
            <p className="text-xs text-slate-500">
              Leave empty to detect all 80 COCO classes, or select/enter specific classes.
            </p>
            <input
              id="settings-class-filter"
              type="text"
              value={settings.classFilterText}
              onChange={(e) =>
                onChange({ ...settings, classFilterText: e.target.value })
              }
              placeholder="e.g. person, car, bottle"
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Common COCO class presets">
            {COMMON_COCO_CLASSES.map((clsName) => {
              const selected = activeClasses.includes(clsName);
              return (
                <button
                  key={clsName}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleClassChip(clsName)}
                  className={`rounded-md border px-2.5 py-1 text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    selected
                      ? 'border-cyan-500/50 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {clsName}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-4">
          <div>
            <span className="block text-sm font-medium text-slate-200">
              Live Trajectory Trails
            </span>
            <span className="block text-xs text-slate-500">
              Draw recent motion paths for confirmed Deep SORT tracks in live mode.
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.showTrails}
            onChange={(e) =>
              onChange({ ...settings, showTrails: e.target.checked })
            }
            className="h-4 w-4 accent-cyan-400"
          />
        </label>
      </section>

      <aside className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Smartphone className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h3>Mobile &amp; Hardware Notes</h3>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          Live inference runs on the backend server. On CPU-only hosts, frame rate is
          automatically bounded by single-slot backpressure to prevent queue buildup.
        </p>
        <p className="text-xs leading-relaxed text-slate-400">
          On mobile browsers, camera access requires HTTPS (except localhost), and
          continuous JPEG streaming increases battery and bandwidth usage.
        </p>
      </aside>
    </div>
  );
}
