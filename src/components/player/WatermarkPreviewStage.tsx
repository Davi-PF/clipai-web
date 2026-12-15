'use client';

import { Film } from 'lucide-react';
import { ClipWatermarkOverlay } from '@/components/player/ClipWatermarkOverlay';
import type { WatermarkPosition, WatermarkVariant } from '@/types/api';

interface PreviewCornerTarget {
  value: WatermarkPosition;
  statusLabel: string;
  ariaLabel: string;
  bracketPosition: string;
  bracketBorders: string;
}

const PREVIEW_CORNERS: readonly PreviewCornerTarget[] = [
  {
    value: 'top-left',
    statusLabel: 'SUP. ESQ.',
    ariaLabel: 'superior esquerdo',
    bracketPosition: 'left-2.5 top-2.5',
    bracketBorders: 'border-l-2 border-t-2',
  },
  {
    value: 'top-right',
    statusLabel: 'SUP. DIR.',
    ariaLabel: 'superior direito',
    bracketPosition: 'right-2.5 top-2.5',
    bracketBorders: 'border-r-2 border-t-2',
  },
  {
    value: 'bottom-left',
    statusLabel: 'INF. ESQ.',
    ariaLabel: 'inferior esquerdo',
    bracketPosition: 'bottom-2.5 left-2.5',
    bracketBorders: 'border-b-2 border-l-2',
  },
  {
    value: 'bottom-right',
    statusLabel: 'INF. DIR.',
    ariaLabel: 'inferior direito',
    bracketPosition: 'bottom-2.5 right-2.5',
    bracketBorders: 'border-b-2 border-r-2',
  },
];

export interface WatermarkPreviewStageProps {
  thumbnailUrl?: string | null;
  clipTitle?: string | null;
  position: WatermarkPosition;
  variant: WatermarkVariant;
  username?: string | null;
  onSelectPosition: (position: WatermarkPosition) => void;
}

function getStatusLabel(position: WatermarkPosition): string {
  return PREVIEW_CORNERS.find((corner) => corner.value === position)?.statusLabel ?? 'INF. ESQ.';
}

export function WatermarkPreviewStage({
  thumbnailUrl,
  clipTitle,
  position,
  variant,
  username,
  onSelectPosition,
}: Readonly<WatermarkPreviewStageProps>) {
  const statusLabel = getStatusLabel(position);

  return (
    <div className="flex flex-col justify-center gap-3 bg-bg-deep p-4 sm:p-6 lg:w-[60%]">
      <div
        data-testid="watermark-preview-stage"
        className="relative aspect-video w-full overflow-hidden rounded-card border border-border-muted bg-bg-deep shadow-inner"
      >
        {thumbnailUrl ? (
          <>
            <img
              src={thumbnailUrl}
              alt={clipTitle ? `Prévia de ${clipTitle}` : 'Prévia do clipe'}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-bg-deep/25"
            />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-bg-deep px-4 text-center">
            <Film className="h-9 w-9 text-text-muted/60" aria-hidden="true" />
            {clipTitle && (
              <span className="line-clamp-1 font-mono text-xs text-text-muted">{clipTitle}</span>
            )}
          </div>
        )}

        {/* Grade HUD sutil (regra dos terços) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/[0.06]" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/[0.06]" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/[0.06]" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/[0.06]" />
        </div>

        {/* Overlay real do ClipWatermarkOverlay em tempo real */}
        <ClipWatermarkOverlay
          controlsHidden
          position={position}
          variant={variant}
          username={username}
        />

        {/* 4 zonas clicáveis nos cantos com cantoneiras HUD */}
        <div
          role="group"
          aria-label="Selecionar canto da marca d'água na prévia"
          className="absolute inset-0 z-20 grid grid-cols-2 grid-rows-2"
        >
          {PREVIEW_CORNERS.map((corner) => {
            const isSelected = position === corner.value;

            return (
              <button
                key={corner.value}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Posicionar marca d'água no canto ${corner.ariaLabel}`}
                data-testid={`watermark-stage-corner-${corner.value}`}
                onClick={() => onSelectPosition(corner.value)}
                className={`group/corner relative transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-success ${
                  isSelected ? 'bg-success/[0.08]' : 'bg-transparent hover:bg-bg-deep/20'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute h-3.5 w-3.5 transition-colors ${corner.bracketPosition} ${corner.bracketBorders} ${
                    isSelected
                      ? 'border-success'
                      : 'border-white/25 group-hover/corner:border-white/60'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-mono-badge text-text-muted">
          Clique em qualquer canto da prévia para posicionar
        </span>
        <span
          data-testid="watermark-hud-status"
          className="font-mono text-mono-badge uppercase tracking-wider text-text-secondary"
        >
          POS: <strong className="font-semibold text-success">{statusLabel}</strong>
        </span>
      </div>
    </div>
  );
}
