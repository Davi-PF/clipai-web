'use client';

import { useEffect, useRef, useState } from 'react';
import { SmilePlus } from 'lucide-react';
import {
  formatTimelineSecond,
  TIMELINE_REACTION_EMOJIS,
  type TimelineReactionSummary,
} from '@/hooks/useClipTimelineReactions';
import type { TimelineReactionEmoji } from '@/types/api';

export const TIMELINE_REACTION_LABELS: Record<TimelineReactionEmoji, string> = {
  '🔥': 'Jogada insana',
  '💀': 'Amassou',
  '😂': 'Engraçado',
  '🎯': 'Mira cirúrgica',
  '🤯': 'Inacreditável',
  '👏': 'Aplausos',
  '👑': 'Rei do round',
  '😱': 'Chocado',
  '😭': 'Triste demais',
  '💯': 'Perfeito',
};

export interface TimelineSocialReactionsProps {
  currentSecond: number;
  topReactions: readonly TimelineReactionSummary[];
  activeEmojisAtSecond: ReadonlySet<TimelineReactionEmoji>;
  isPending: (timestampSeconds: number, emoji: TimelineReactionEmoji) => boolean;
  onReact: (emoji: TimelineReactionEmoji) => void;
}

interface ReactionPickerPopoverProps {
  currentSecond: number;
  formattedSecond: string;
  activeEmojisAtSecond: ReadonlySet<TimelineReactionEmoji>;
  isPending: (timestampSeconds: number, emoji: TimelineReactionEmoji) => boolean;
  onSelectEmoji: (emoji: TimelineReactionEmoji) => void;
}

function ReactionPickerPopover({
  currentSecond,
  formattedSecond,
  activeEmojisAtSecond,
  isPending,
  onSelectEmoji,
}: Readonly<ReactionPickerPopoverProps>) {
  return (
    <div
      role="dialog"
      aria-label="Escolher reação na timeline"
      data-testid="timeline-reaction-popover"
      className="timeline-popover-enter absolute bottom-full right-0 z-30 mb-2 w-max max-w-[calc(100vw-2rem)] rounded-xl border border-border-muted bg-bg-surface p-2.5 shadow-xl"
    >
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-border-muted/60 pb-1.5">
        <span
          data-testid="timeline-reaction-popover-time"
          className="font-mono text-mono-badge text-text-secondary"
        >
          Reagir em{' '}
          <strong className="font-semibold tabular-nums text-text-primary">
            {formattedSecond}
          </strong>
        </span>
      </div>

      <div role="group" aria-label="Opções de reação" className="grid grid-cols-5 gap-1.5">
        {TIMELINE_REACTION_EMOJIS.map((emoji) => {
          const label = TIMELINE_REACTION_LABELS[emoji];
          const isActive = activeEmojisAtSecond.has(emoji);
          const disabled = isPending(currentSecond, emoji);

          return (
            <button
              key={emoji}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              aria-label={`${label} (${emoji}) em ${formattedSecond}`}
              title={label}
              data-testid={`timeline-reaction-option-${emoji}`}
              onClick={() => onSelectEmoji(emoji)}
              className={`group/emoji relative inline-flex h-9 w-9 items-center justify-center rounded-control border text-lg leading-none transition-transform duration-150 hover:scale-125 focus-visible:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 disabled:opacity-60 ${
                isActive
                  ? 'border-[#2EB886] bg-[#2EB886]/15'
                  : 'border-transparent bg-bg-deep/70 hover:border-[#2EB886]/50 hover:bg-bg-elevated'
              }`}
            >
              <span aria-hidden="true">{emoji}</span>
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-control border border-border-muted bg-bg-deep px-1.5 py-0.5 font-mono text-[10px] font-medium text-text-primary opacity-0 shadow-lg transition-opacity group-focus-visible/emoji:opacity-100 group-hover/emoji:opacity-100"
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TimelineSocialReactions({
  currentSecond,
  topReactions,
  activeEmojisAtSecond,
  isPending,
  onReact,
}: Readonly<TimelineSocialReactionsProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const formattedSecond = formatTimelineSecond(currentSecond);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectEmoji = (emoji: TimelineReactionEmoji) => {
    onReact(emoji);
    setIsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      data-testid="timeline-social-reactions"
      className="relative ml-auto flex max-w-full flex-wrap items-center justify-end gap-1.5"
    >
      {topReactions.map((item) => {
        const label = TIMELINE_REACTION_LABELS[item.emoji];
        const disabled = isPending(currentSecond, item.emoji);
        const isHighlighted = item.reactedByMe || activeEmojisAtSecond.has(item.emoji);

        return (
          <button
            key={item.emoji}
            type="button"
            disabled={disabled}
            aria-pressed={isHighlighted}
            aria-label={`Reagir com ${label} (${item.emoji}) em ${formattedSecond} (${item.count})`}
            title={`${label} • ${item.count}`}
            data-testid={`timeline-reaction-pill-${item.emoji}`}
            onClick={() => onReact(item.emoji)}
            className={`inline-flex h-6 items-center gap-1 rounded-control border px-2 font-mono text-mono-badge/none tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 disabled:opacity-60 ${
              isHighlighted
                ? 'border-[#2EB886] bg-[#2EB886]/15 font-semibold text-[#2EB886]'
                : 'border-border-muted bg-bg-surface text-text-secondary hover:border-[#2EB886] hover:text-text-primary'
            }`}
          >
            <span aria-hidden="true" className="text-xs leading-none">
              {item.emoji}
            </span>
            <span>{item.count}</span>
          </button>
        );
      })}

      <button
        type="button"
        data-testid="timeline-reaction-trigger"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Reagir a este momento do clipe"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-control border px-2.5 font-mono text-mono-badge/none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 ${
          isOpen
            ? 'border-[#2EB886] bg-[#2EB886]/15 text-[#2EB886]'
            : 'border-border-muted bg-bg-surface text-text-secondary hover:border-[#2EB886] hover:text-text-primary'
        }`}
      >
        <SmilePlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Reagir</span>
      </button>

      {isOpen && (
        <ReactionPickerPopover
          currentSecond={currentSecond}
          formattedSecond={formattedSecond}
          activeEmojisAtSecond={activeEmojisAtSecond}
          isPending={isPending}
          onSelectEmoji={handleSelectEmoji}
        />
      )}
    </div>
  );
}
