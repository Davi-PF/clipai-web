'use client';

import { useState } from 'react';
import { EyeOff, Image as ImageIcon } from 'lucide-react';
import { ClipWatermarkOverlay } from '@/components/player/ClipWatermarkOverlay';
import type { WatermarkPosition, WatermarkVariant } from '@/types/api';

export interface WatermarkGridCell {
  value: WatermarkPosition;
  shortLabel: string;
  statusLabel: string;
  ariaLabel: string;
  bracketPosition?: string;
  bracketBorders?: string;
}

export const WATERMARK_GRID_CELLS: readonly WatermarkGridCell[] = [
  {
    value: 'top-left',
    shortLabel: 'Sup. Esq.',
    statusLabel: 'SUP. ESQ.',
    ariaLabel: 'Superior Esquerdo',
    bracketPosition: 'left-2 top-2',
    bracketBorders: 'border-l-2 border-t-2',
  },
  {
    value: 'top-center',
    shortLabel: 'Sup. Centro',
    statusLabel: 'SUP. CENTRO',
    ariaLabel: 'Superior Centro',
  },
  {
    value: 'top-right',
    shortLabel: 'Sup. Dir.',
    statusLabel: 'SUP. DIR.',
    ariaLabel: 'Superior Direito',
    bracketPosition: 'right-2 top-2',
    bracketBorders: 'border-r-2 border-t-2',
  },
  {
    value: 'middle-left',
    shortLabel: 'Meio Esq.',
    statusLabel: 'MEIO ESQ.',
    ariaLabel: 'Meio Esquerdo',
  },
  {
    value: 'center',
    shortLabel: 'Centro',
    statusLabel: 'CENTRO',
    ariaLabel: 'Centro',
  },
  {
    value: 'middle-right',
    shortLabel: 'Meio Dir.',
    statusLabel: 'MEIO DIR.',
    ariaLabel: 'Meio Direito',
  },
  {
    value: 'bottom-left',
    shortLabel: 'Inf. Esq.',
    statusLabel: 'INF. ESQ.',
    ariaLabel: 'Inferior Esquerdo',
    bracketPosition: 'bottom-2 left-2',
    bracketBorders: 'border-b-2 border-l-2',
  },
  {
    value: 'bottom-center',
    shortLabel: 'Inf. Centro',
    statusLabel: 'INF. CENTRO',
    ariaLabel: 'Inferior Centro',
  },
  {
    value: 'bottom-right',
    shortLabel: 'Inf. Dir.',
    statusLabel: 'INF. DIR.',
    ariaLabel: 'Inferior Direito',
    bracketPosition: 'bottom-2 right-2',
    bracketBorders: 'border-b-2 border-r-2',
  },
];

const STATUS_LABELS: Record<WatermarkPosition, string> = {
  'top-left': 'SUP. ESQ.',
  'top-center': 'SUP. CENTRO',
  'top-right': 'SUP. DIR.',
  'middle-left': 'MEIO ESQ.',
  center: 'CENTRO',
  'middle-right': 'MEIO DIR.',
  'bottom-left': 'INF. ESQ.',
  'bottom-center': 'INF. CENTRO',
  'bottom-right': 'INF. DIR.',
};

export interface WatermarkPreviewStageProps {
  thumbnailUrl?: string | null;
  clipTitle?: string | null;
  position: WatermarkPosition;
  variant: WatermarkVariant;
  username?: string | null;
  onSelectPosition: (position: WatermarkPosition) => void;
}

export function WatermarkPreviewStage({
  thumbnailUrl,
  clipTitle,
  position,
  variant,
  username,
  onSelectPosition,
}: Readonly<WatermarkPreviewStageProps>) {
  const [showThumbnail, setShowThumbnail] = useState(false);
  const statusLabel = STATUS_LABELS[position];
  const hasThumbnail = Boolean(thumbnailUrl);
  const isThumbnailVisible = hasThumbnail && showThumbnail;

  return (
    <div className="flex flex-col justify-center gap-3 bg-bg-deep p-4 sm:p-6 lg:w-[60%]">
      <div
        data-testid="watermark-preview-stage"
        className="relative aspect-video w-full overflow-hidden rounded-card border border-border-muted bg-bg-deep shadow-inner"
      >
        {isThumbnailVisible && thumbnailUrl && (
          <img
            src={thumbnailUrl}
            alt={clipTitle ? `Prévia de ${clipTitle}` : 'Prévia do clipe'}
            className="h-full w-full object-cover brightness-90"
          />
        )}

        {/* Overlay real do ClipWatermarkOverlay em tempo real */}
        <ClipWatermarkOverlay
          controlsHidden
          position={position}
          variant={variant}
          username={username}
        />

        {/* Grade 3×3 totalmente clicável (9 posições da matriz) */}
        <div
          role="group"
          aria-label="Selecionar posição da marca d'água na grade 3 por 3"
          data-testid="watermark-stage-grid"
          className="absolute inset-0 z-20 grid grid-cols-3 grid-rows-3"
        >
          {WATERMARK_GRID_CELLS.map((cell) => {
            const isSelected = position === cell.value;

            return (
              <button
                key={cell.value}
                type="button"
                aria-pressed={isSelected}
                aria-label={cell.ariaLabel}
                data-testid={`watermark-stage-cell-${cell.value}`}
                onClick={() => onSelectPosition(cell.value)}
                className={`group/cell relative cursor-pointer border border-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2EB886] ${
                  isSelected
                    ? 'bg-[#2EB886]/12 ring-1 ring-inset ring-[#2EB886]/70'
                    : 'bg-transparent hover:bg-[#2EB886]/10'
                }`}
              >
                {cell.bracketPosition && cell.bracketBorders ? (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute h-3 w-3 transition-colors ${cell.bracketPosition} ${cell.bracketBorders} ${
                      isSelected
                        ? 'border-[#2EB886]'
                        : 'border-white/25 group-hover/cell:border-[#2EB886]/70'
                    }`}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors ${
                      isSelected ? 'bg-[#2EB886]' : 'bg-white/15 group-hover/cell:bg-[#2EB886]/60'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-mono-badge text-text-muted">
          Clique em qualquer quadrado da prévia para posicionar
        </span>

        <div className="flex items-center gap-2.5">
          {hasThumbnail && (
            <button
              type="button"
              data-testid="watermark-preview-cover-toggle"
              aria-pressed={isThumbnailVisible}
              onClick={() => setShowThumbnail((prev) => !prev)}
              className={`inline-flex h-7 items-center gap-1.5 rounded-control border px-2.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success ${
                isThumbnailVisible
                  ? 'border-[#2EB886]/40 bg-[#2EB886]/10 text-[#2EB886]'
                  : 'border-border-muted bg-bg-surface text-text-secondary hover:border-success/50 hover:text-text-primary'
              }`}
            >
              {isThumbnailVisible ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Ocultar capa</span>
                </>
              ) : (
                <>
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Ver com capa</span>
                </>
              )}
            </button>
          )}

          <span
            data-testid="watermark-hud-status"
            className="font-mono text-mono-badge uppercase tracking-wider text-text-secondary"
          >
            POS: <strong className="font-semibold text-success">{statusLabel}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
