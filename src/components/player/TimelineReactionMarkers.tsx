'use client';

import {
  formatTimelineSecond,
  type TimelineReactionMarker,
} from '@/hooks/useClipTimelineReactions';

export interface TimelineReactionMarkersProps {
  markers: readonly TimelineReactionMarker[];
  duration: number;
  onSeekToSecond?: (timestampSeconds: number) => void;
}

export function computeMarkerPercent(timestampSeconds: number, duration: number): number {
  if (duration <= 0) {
    return 0;
  }
  const rawPercent = (timestampSeconds / duration) * 100;
  return Math.max(0, Math.min(100, rawPercent));
}

export function TimelineReactionMarkers({
  markers,
  duration,
  onSeekToSecond,
}: Readonly<TimelineReactionMarkersProps>) {
  if (duration <= 0 || markers.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="timeline-reaction-markers"
      className="pointer-events-none absolute inset-x-0 -top-2.5 z-20 h-4"
    >
      {markers.map((marker) => {
        const percent = computeMarkerPercent(marker.timestampSeconds, duration);
        const formattedTime = formatTimelineSecond(marker.timestampSeconds);
        const summaryLabel = `${formattedTime} • ${marker.topEmoji} ${marker.topCount}`;

        return (
          <button
            key={marker.timestampSeconds}
            type="button"
            data-testid={`timeline-reaction-marker-${marker.timestampSeconds}`}
            aria-label={`Reações em ${formattedTime}: ${marker.topEmoji} ${marker.topCount}`}
            onClick={(event) => {
              event.stopPropagation();
              onSeekToSecond?.(marker.timestampSeconds);
            }}
            style={{ left: `${percent}%` }}
            className="group/marker pointer-events-auto absolute top-0 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full border border-[#2EB886]/60 bg-bg-surface text-[10px] leading-none shadow-sm transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]"
          >
            <span aria-hidden="true">{marker.topEmoji}</span>
            <span
              role="tooltip"
              data-testid={`timeline-reaction-tooltip-${marker.timestampSeconds}`}
              className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-control border border-border-muted bg-bg-deep px-2 py-1 font-mono text-[11px] font-medium text-text-primary opacity-0 shadow-lg transition-opacity group-focus-visible/marker:opacity-100 group-hover/marker:opacity-100"
            >
              {summaryLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
