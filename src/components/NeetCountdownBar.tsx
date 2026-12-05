import { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { calculateNeetCountdown, NEET_EXAM_DATE_ISO } from '../utils/gamification';

interface NeetCountdownBarProps {
  examDate?: string;
}

export function NeetCountdownBar({ examDate = NEET_EXAM_DATE_ISO }: NeetCountdownBarProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const countdown = calculateNeetCountdown(examDate, now);

  return (
    <div
      role="region"
      aria-label="NEET UG countdown"
      className="border-b-2 border-[#111113] bg-[#111113] px-3.5 py-2 text-[#F8F7F4] sm:px-6 lg:px-10 dark:border-[#35353C] dark:bg-[#19191D]"
    >
      <div className="mx-auto flex w-full max-w-[1220px] items-center justify-between gap-3 sm:gap-5">
        <div className="flex min-w-0 items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4D4D8] sm:text-[11px]">
          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#FF551F]" aria-hidden="true" />
          <span className="truncate">NEET UG · {countdown.formattedDate}</span>
        </div>

        {/* Architectural Runway Progress Track */}
        <div
          role="progressbar"
          aria-valuenow={countdown.progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="NEET 2027 countdown progress"
          className="hidden h-1.5 flex-1 border border-[#3F3F46] bg-[#1E1E24] sm:block"
        >
          <div
            className="h-full bg-[#FF3E00] transition-all duration-300"
            style={{ width: `${countdown.progressPercent}%` }}
          />
        </div>

        <div className="flex shrink-0 items-baseline gap-2 font-mono whitespace-nowrap">
          <span
            data-testid="neet-days-left"
            className="text-xs font-bold tabular-nums uppercase tracking-[0.08em] text-[#FF551F] sm:text-sm"
          >
            {countdown.isExamDay
              ? 'EXAM DAY'
              : countdown.isPast
                ? '0 DAYS LEFT'
                : `${countdown.daysLeft} ${countdown.daysLeft === 1 ? 'DAY' : 'DAYS'} LEFT`}
          </span>
          {!countdown.isPast && !countdown.isExamDay && (
            <span className="hidden text-[10px] font-bold tabular-nums uppercase tracking-[0.12em] text-[#A1A1AA] md:inline">
              ({countdown.weeksLeft}W {countdown.remainingDaysAfterWeeks}D)
            </span>
          )}
        </div>
      </div>

      {/* Compact mobile progress track */}
      <div
        aria-hidden="true"
        className="mt-1.5 h-1 w-full border border-[#3F3F46] bg-[#1E1E24] sm:hidden"
      >
        <div
          className="h-full bg-[#FF3E00]"
          style={{ width: `${countdown.progressPercent}%` }}
        />
      </div>
    </div>
  );
}
