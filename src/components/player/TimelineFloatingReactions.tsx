'use client';

import type { FloatingReactionBubble } from '@/hooks/useClipTimelineReactions';

export interface TimelineFloatingReactionsProps {
  bubbles: readonly FloatingReactionBubble[];
}

export function TimelineFloatingReactions({ bubbles }: Readonly<TimelineFloatingReactionsProps>) {
  if (bubbles.length === 0) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      data-testid="timeline-floating-reactions"
      className="pointer-events-none absolute bottom-16 right-3 z-20 h-32 w-24 overflow-visible sm:bottom-20 sm:right-4"
    >
      {bubbles.map((bubble) => (
        <span
          key={bubble.id}
          data-testid="timeline-floating-bubble"
          data-emoji={bubble.emoji}
          style={{
            right: `${bubble.offsetIndex * 18}px`,
            animationDelay: `${bubble.offsetIndex * 90}ms`,
          }}
          className="timeline-reaction-float absolute bottom-0 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-muted/70 bg-[#061C2C]/80 text-base shadow-md"
        >
          {bubble.emoji}
        </span>
      ))}
    </div>
  );
}
