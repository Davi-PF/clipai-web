'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export const PLAYBACK_RATES = [0.25, 0.5, 1] as const;

export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

export interface PlaybackSpeedMenuProps {
  playbackRate: PlaybackRate;
  onSelectRate: (rate: PlaybackRate) => void;
  onOpenChange?: (isOpen: boolean) => void;
}

export function formatPlaybackRateLabel(rate: PlaybackRate): string {
  return `${rate}x`;
}

export function PlaybackSpeedMenu({
  playbackRate,
  onSelectRate,
  onOpenChange,
}: Readonly<PlaybackSpeedMenuProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const updateOpen = useCallback(
    (nextOpen: boolean) => {
      setIsOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [onOpenChange],
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleMouseDown = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        updateOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        updateOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, updateOpen]);

  const isSlowMotion = playbackRate < 1;
  const triggerLabel = formatPlaybackRateLabel(playbackRate);

  return (
    <div ref={wrapperRef} className="relative flex shrink-0 items-center">
      <button
        type="button"
        data-testid="player-speed-button"
        aria-label="Velocidade de reprodução"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={`Velocidade: ${triggerLabel}`}
        onClick={() => updateOpen(!isOpen)}
        className={`inline-flex min-h-9 min-w-[44px] shrink-0 items-center justify-center rounded-control border px-2 font-mono text-mono-badge font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 sm:min-h-8 ${
          isSlowMotion
            ? 'border-[#2EB886]/50 bg-[#2EB886]/15 text-[#2EB886]'
            : 'border-transparent text-text-secondary hover:bg-bg-surface hover:text-text-primary'
        }`}
      >
        {triggerLabel}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Opções de velocidade"
          data-testid="player-speed-menu"
          className="absolute bottom-full right-0 z-30 mb-2 min-w-[84px] rounded-control border border-border-muted bg-bg-surface p-1 shadow-xl"
        >
          {PLAYBACK_RATES.map((rate) => {
            const isSelected = rate === playbackRate;
            const optionLabel = formatPlaybackRateLabel(rate);
            return (
              <button
                key={rate}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                data-testid={`player-speed-option-${rate}`}
                onClick={() => {
                  onSelectRate(rate);
                  updateOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 ${
                  isSelected
                    ? 'bg-[#2EB886]/15 font-semibold text-[#2EB886]'
                    : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                }`}
              >
                <span>{optionLabel}</span>
                {isSelected && (
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2EB886]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
