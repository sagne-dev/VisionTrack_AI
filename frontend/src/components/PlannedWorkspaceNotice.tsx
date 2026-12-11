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
    <section className="rounded-xl border border-dashed border-neutral-800 bg-neutral-900/30 p-10 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-white">
        <Clock className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-white">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-neutral-400">{description}</p>
      <p className="mt-4 inline-block rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1 text-xs font-medium text-neutral-300">
        Planned for {targetPhase}
      </p>
    </section>
  );
}
