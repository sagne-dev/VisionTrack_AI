import { Clock } from 'lucide-react';

interface PlannedWorkspaceNoticeProps {
  title: string;
  description: string;
  targetPhase: string;
}

export function PlannedWorkspaceNotice({
  title,
  description,
  targetPhase,
}: PlannedWorkspaceNoticeProps) {
  return (
    <section className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-10 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-cyan-400">
        <Clock className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-white">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">{description}</p>
      <p className="mt-4 inline-block rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300">
        Planned for {targetPhase}
      </p>
    </section>
  );
}
