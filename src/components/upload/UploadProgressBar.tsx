'use client';

const TOTAL_SEGMENTS = 28;
const SEGMENT_SLOTS = Array.from({ length: TOTAL_SEGMENTS }, (_, idx) => idx);

export interface UploadProgressBarProps {
  statusLabel: string;
  progress: number;
}

export function UploadProgressBar({ statusLabel, progress }: Readonly<UploadProgressBarProps>) {
  const clampedProgress = Math.min(100, Math.max(0, Math.round(progress)));
  const filledSegments = Math.round((clampedProgress / 100) * TOTAL_SEGMENTS);

  return (
    <div className="min-w-0 flex-1 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="truncate font-display text-base uppercase tracking-[0.06em] text-text-primary">
          {statusLabel}
        </span>
        <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-success">
          {clampedProgress}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={clampedProgress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={statusLabel || 'Progresso do envio'}
        className="w-full rounded-[4px] border border-border-muted bg-bg-deep p-1"
      >
        <div aria-hidden="true" className="flex items-center gap-[3px]">
          {SEGMENT_SLOTS.map((index) => {
            const isFilled = index < filledSegments;
            return (
              <span
                key={index}
                data-testid="progress-segment"
                data-filled={isFilled ? 'true' : 'false'}
                className={`h-3 flex-1 rounded-[1px] transition-colors duration-150 sm:h-3.5 ${
                  isFilled ? 'bg-success shadow-[0_0_8px_rgba(46,184,134,0.35)]' : 'bg-[#334B60]/35'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
