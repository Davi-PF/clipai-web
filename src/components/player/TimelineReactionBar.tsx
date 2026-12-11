'use client';

import { formatTimelineSecond, TIMELINE_REACTION_EMOJIS } from '@/hooks/useClipTimelineReactions';
import type { TimelineReactionEmoji } from '@/types/api';

const EMOJI_LABELS: Record<TimelineReactionEmoji, string> = {
  '🔥': 'Fogo',
  '💀': 'Caveira',
  '😂': 'Risada',
  '🎯': 'Precisão',
};

export interface TimelineReactionBarProps {
  currentSecond: number;
  emojiTotals: Record<TimelineReactionEmoji, number>;
  activeEmojisAtSecond: ReadonlySet<TimelineReactionEmoji>;
  isPending: (timestampSeconds: number, emoji: TimelineReactionEmoji) => boolean;
  onReact: (emoji: TimelineReactionEmoji) => void;
}

export function TimelineReactionBar({
  currentSecond,
  emojiTotals,
  activeEmojisAtSecond,
  isPending,
  onReact,
}: Readonly<TimelineReactionBarProps>) {
  const formattedSecond = formatTimelineSecond(currentSecond);

  return (
    <div
      data-testid="timeline-reaction-bar"
      className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border-muted bg-bg-surface px-3 py-2"
    >
      <span className="font-mono text-mono-badge text-text-muted">
        Reagir em{' '}
        <strong className="font-semibold tabular-nums text-text-primary">{formattedSecond}</strong>
      </span>

      <div
        role="group"
        aria-label="Reações rápidas na timeline"
        className="flex items-center gap-1.5"
      >
        {TIMELINE_REACTION_EMOJIS.map((emoji) => {
          const isActive = activeEmojisAtSecond.has(emoji);
          const count = emojiTotals[emoji] ?? 0;
          const disabled = isPending(currentSecond, emoji);

          return (
            <button
              key={emoji}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              aria-label={`Reagir com ${EMOJI_LABELS[emoji]} (${emoji}) em ${formattedSecond}`}
              data-testid={`timeline-reaction-btn-${emoji}`}
              onClick={() => onReact(emoji)}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-control border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 disabled:opacity-60 ${
                isActive
                  ? 'border-[#2EB886] bg-[#2EB886]/15 font-semibold text-[#2EB886]'
                  : 'border-border-muted bg-bg-deep text-text-secondary hover:border-[#2EB886]/60 hover:text-text-primary'
              }`}
            >
              <span aria-hidden="true" className="text-sm leading-none">
                {emoji}
              </span>
              <span>{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
