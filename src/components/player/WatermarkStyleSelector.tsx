'use client';

import { WatermarkBrandEmblem } from '@/components/player/ClipWatermarkOverlay';
import type { WatermarkVariant } from '@/types/api';

interface StyleCardOption {
  value: WatermarkVariant;
  label: string;
  showWordmark: boolean;
}

const STYLE_CARD_OPTIONS: readonly StyleCardOption[] = [
  { value: 'full', label: 'Logo completa', showWordmark: true },
  { value: 'icon', label: 'Só ícone', showWordmark: false },
];

export interface WatermarkStyleSelectorProps {
  selected: WatermarkVariant;
  onSelect: (variant: WatermarkVariant) => void;
}

export function WatermarkStyleSelector({
  selected,
  onSelect,
}: Readonly<WatermarkStyleSelectorProps>) {
  return (
    <div className="space-y-1.5">
      <span className="block font-mono text-[10px] uppercase tracking-wider text-text-secondary">
        Estilo da marca
      </span>
      <div role="group" aria-label="Estilo da marca d'água" className="grid grid-cols-2 gap-2">
        {STYLE_CARD_OPTIONS.map((option) => {
          const isSelected = selected === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              data-testid={`watermark-variant-${option.value}`}
              onClick={() => onSelect(option.value)}
              className={`relative flex flex-col items-center justify-center gap-1.5 rounded-control border px-2.5 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 ${
                isSelected
                  ? 'border-[#2EB886] bg-[#2EB886]/10 text-text-primary'
                  : 'border-border-muted/50 bg-bg-surface/40 text-text-secondary hover:border-border-muted hover:text-text-primary'
              }`}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  data-testid={`watermark-variant-${option.value}-active`}
                  className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#2EB886]"
                />
              )}

              <span
                aria-hidden="true"
                className="inline-flex h-6 items-center justify-center gap-1.5 text-text-primary"
              >
                <WatermarkBrandEmblem className="h-5 w-5 shrink-0" />
                {option.showWordmark && (
                  <span className="font-display text-base uppercase leading-none tracking-wider">
                    CLIPAÍ
                  </span>
                )}
              </span>

              <span className="font-mono text-[11px] font-medium leading-none">{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
