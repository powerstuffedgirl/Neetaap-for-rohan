import { AlertTriangle, RotateCcw, X } from 'lucide-react';

interface ResetDataModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetDataModal({ open, onCancel, onConfirm }: ResetDataModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-data-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111113]/75 p-4"
    >
      <div className="ed-card relative w-full max-w-md p-7">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close reset dialog"
          className="ed-btn absolute top-5 right-5 p-1.5 text-[#111113] dark:text-[#F8F7F4]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 text-[#FF3E00]">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em]">
            Fresh Start
          </span>
        </div>

        <h2
          id="reset-data-title"
          className="mt-3 pr-10 font-display text-xl font-extrabold leading-tight uppercase tracking-tight text-[#111113] sm:text-2xl dark:text-[#F8F7F4]"
        >
          Reset Data to 0?
        </h2>

        <p className="mt-3 font-mono text-xs leading-relaxed text-[#45454C] dark:text-zinc-300">
          This clears all study progress back to zero so you can start tracking fresh from Day 1:
        </p>

        <ul className="mt-3 space-y-1.5 border-y border-[#111113]/20 py-3 font-mono text-xs text-[#111113] dark:border-zinc-700 dark:text-zinc-200">
          <li>• XP, Pulse Coins, Streak &amp; Combo → 0</li>
          <li>• Today&apos;s Focus, MCQs, NCERT &amp; Quests → 0</li>
          <li>• Syllabus Chapter Progress (PCB) → 0%</li>
          <li>• Mock Test Scores, Weekly Rhythm &amp; Activity Log → Cleared</li>
        </ul>

        <p className="mt-3 font-mono text-[11px] text-[#5C5C63] dark:text-zinc-400">
          Your NEET exam date (2 May 2027), target score, reward list, and chapter list stay ready
          to use.
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="ed-btn px-4 py-2.5 text-xs whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="ed-btn-accent inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Everything to 0
          </button>
        </div>
      </div>
    </div>
  );
}
