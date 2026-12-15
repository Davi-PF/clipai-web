'use client';

import { WatermarkBrandEmblem } from '@/components/player/ClipWatermarkOverlay';
import type { WatermarkPosition, WatermarkVariant } from '@/types/api';

interface HudCornerConfig {
  value: WatermarkPosition;
  statusLabel: string;
  ariaLabel: string;
  quadrantAlign: string;
  bracketPosition: string;
  bracketBorders: string;
}

const HUD_CORNERS: readonly HudCornerConfig[] = [
  {
    value: 'top-left',
    statusLabel: 'SUP. ESQ.',
    ariaLabel: 'superior esquerdo',
    quadrantAlign: 'items-start justify-start',
    bracketPosition: 'left-2 top-2',
    bracketBorders: 'border-l-2 border-t-2',
  },
  {
    value: 'top-right',
    statusLabel: 'SUP. DIR.',
    ariaLabel: 'superior direito',
    quadrantAlign: 'items-start justify-end',
    bracketPosition: 'right-2 top-2',
    bracketBorders: 'border-r-2 border-t-2',
  },
  {
    value: 'bottom-left',
    statusLabel: 'INF. ESQ.',
    ariaLabel: 'inferior esquerdo',
    quadrantAlign: 'items-end justify-start',
    bracketPosition: 'bottom-2 left-2',
    bracketBorders: 'border-b-2 border-l-2',
  },
  {
    value: 'bottom-right',
    statusLabel: 'INF. DIR.',
    ariaLabel: 'inferior direito',
    quadrantAlign: 'items-end justify-end',
    bracketPosition: 'bottom-2 right-2',
    bracketBorders: 'border-b-2 border-r-2',
  },
];

export interface WatermarkPositionHudProps {
  selected: WatermarkPosition;
  variant: WatermarkVariant;
  username?: string | null;
  onSelect: (position: WatermarkPosition) => void;
}

function getActiveStatusLabel(position: WatermarkPosition): string {
  return HUD_CORNERS.find((corner) => corner.value === position)?.statusLabel ?? 'INF. ESQ.';
}

function HudMiniWatermarkPreview({
  position,
  variant,
  username,
}: Readonly<{
  position: WatermarkPosition;
  variant: WatermarkVariant;
  username?: string | null;
}>) {
  const isRight = position === 'bottom-right' || position === 'top-right';
  const alignClasses = isRight ? 'items-end text-right' : 'items-start text-left';

  return (
    <span
      data-testid="watermark-hud-preview"
      className={`pointer-events-none inline-flex max-w-full flex-col gap-0.5 rounded-[4px] bg-bg-deep/75 px-1.5 py-0.5 text-text-primary shadow-sm ${alignClasses}`}
    >
      <span className="inline-flex items-center gap-1">
        <WatermarkBrandEmblem className="h-3 w-3 shrink-0" />
        {variant === 'full' && (
          <span className="font-display text-[11px] uppercase leading-none tracking-wider text-text-primary">
            CLIPAÍ
          </span>
        )}
      </span>
      {username && (
        <span className="max-w-full truncate font-mono text-[9px] leading-none text-text-secondary">
          @{username}
        </span>
      )}
    </span>
  );
}

export function WatermarkPositionHud({
  selected,
  variant,
  username,
  onSelect,
}: Readonly<WatermarkPositionHudProps>) {
  const statusLabel = getActiveStatusLabel(selected);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-text-secondary">
          Posição na tela
        </span>
        <span
          data-testid="watermark-hud-status"
          className="font-mono text-[11px] uppercase tracking-wider text-text-secondary"
        >
          POS: <strong className="font-semibold text-[#2EB886]">{statusLabel}</strong>
        </span>
      </div>

      <div
        role="group"
        aria-label="Posição da marca d'água no vídeo"
        data-testid="watermark-position-hud"
        className="relative aspect-video w-full overflow-hidden rounded-control border border-border-muted/60 bg-bg-deep"
      >
        {/* Grade HUD regra dos terços + mira central discreta */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/[0.04]" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/[0.04]" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/[0.04]" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/[0.04]" />
          <div className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-white/[0.08]" />
          <div className="absolute left-1/2 top-1/2 h-px w-3 -translate-x-1/2 -translate-y-1/2 bg-white/[0.08]" />
        </div>

        <div className="relative z-10 grid h-full w-full grid-cols-2 grid-rows-2">
          {HUD_CORNERS.map((corner) => {
            const isSelected = selected === corner.value;

            return (
              <button
                key={corner.value}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Posicionar marca d'água no canto ${corner.ariaLabel}`}
                data-testid={`watermark-position-${corner.value}`}
                onClick={() => onSelect(corner.value)}
                className={`group/quad relative flex p-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2EB886]/70 ${corner.quadrantAlign} ${
                  isSelected ? 'bg-[#2EB886]/12' : 'bg-transparent hover:bg-bg-surface/40'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute h-3 w-3 transition-colors ${corner.bracketPosition} ${corner.bracketBorders} ${
                    isSelected
                      ? 'border-[#2EB886]'
                      : 'border-border-muted/50 group-hover/quad:border-text-secondary'
                  }`}
                />
                {isSelected && (
                  <HudMiniWatermarkPreview
                    position={corner.value}
                    variant={variant}
                    username={username}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
