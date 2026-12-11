import type { ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import type { DetectionSettings, PublicConfigResponse } from '../types/system';
import { Button, PageHeader, Slider, TextField, Toggle } from './ui';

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

function Row({
  index,
  title,
  description,
  children,
}: {
  index: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-8 border-t border-white/10 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-16">
      <div>
        <p className="font-mono text-[11px] text-white/35">{index}</p>
        <h3 className="mt-3 text-xl font-medium tracking-[-0.02em] text-white">{title}</h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/45">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function SettingsPanel({ settings, config, onChange, onReset }: SettingsPanelProps) {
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

  const backendDefault = (config?.default_confidence_threshold ?? 0.5).toFixed(2);

  return (
    <div className="space-y-6">
      <PageHeader
        index="04"
        section="Settings"
        title={
          <>
            Detection &amp; Tracking{' '}
            <br className="hidden sm:block" />
            Settings
          </>
        }
        description="Shared across the Live Camera and Video Upload workspaces. Changes apply to the next frame or job."
        aside={
          <Button onClick={onReset}>
            <RotateCcw
              className="h-4 w-4 transition-transform duration-500 group-hover:-rotate-180"
              aria-hidden="true"
            />
            <span>Reset Defaults</span>
          </Button>
        }
      />

      <div className="border-b border-white/10">
        <Row
          index="01"
          title="Confidence"
          description={
            <>
              Higher values cut false positives; lower values catch small or partly hidden
              objects. Backend default <span className="font-mono text-white/70">{backendDefault}</span>.
            </>
          }
        >
          <Slider
            id="settings-confidence"
            label="Confidence Threshold"
            value={settings.confidenceThreshold}
            min={0.05}
            max={0.95}
            step={0.05}
            onChange={(v) => onChange({ ...settings, confidenceThreshold: v })}
          />
        </Row>

        <Row
          index="02"
          title="Classes"
          description="Leave empty to detect all 80 COCO classes, or narrow the detector to the objects you care about."
        >
          <div className="space-y-8">
            <TextField
              id="settings-class-filter"
              label="Class Filter (optional)"
              value={settings.classFilterText}
              onChange={(e) => onChange({ ...settings, classFilterText: e.target.value })}
              placeholder="person, car, bottle"
            />
            <div>
              <p className="font-mono text-[10.5px] tracking-[0.14em] text-white/40 uppercase">
                Quick presets
              </p>
              <div
                className="mt-4 flex flex-wrap gap-2"
                role="group"
                aria-label="Common COCO class presets"
              >
                {COMMON_COCO_CLASSES.map((clsName) => {
                  const selected = activeClasses.includes(clsName);
                  return (
                    <button
                      key={clsName}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleClassChip(clsName)}
                      className={`h-9 rounded-full border px-4 text-[13px] transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        selected
                          ? 'border-white bg-white text-black'
                          : 'border-white/15 text-white/60 hover:border-white/40 hover:text-white'
                      }`}
                    >
                      {clsName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Row>

        <Row
          index="03"
          title="Trails"
          description="Draw the recent motion path behind each confirmed track in live mode — up to 25 points."
        >
          <Toggle
            label="Live Trajectory Trails"
            description="Applies to the live workspace only."
            checked={settings.showTrails}
            onChange={(checked) => onChange({ ...settings, showTrails: checked })}
          />
        </Row>

        <Row
          index="04"
          title="Hardware"
          description="Notes on running the pipeline across devices."
        >
          <ul className="space-y-5 text-sm leading-relaxed text-white/55">
            <li className="flex gap-4">
              <span className="font-mono text-white/30">—</span>
              Inference runs on the backend. On CPU-only hosts, single-slot backpressure bounds
              the frame rate so queues never build up.
            </li>
            <li className="flex gap-4">
              <span className="font-mono text-white/30">—</span>
              Mobile browsers need HTTPS for camera access (localhost excepted). Continuous JPEG
              streaming costs battery and bandwidth.
            </li>
          </ul>
        </Row>
      </div>
    </div>
  );
}
