'use client';

import { AtSign, Download, Loader2 } from 'lucide-react';
import { WatermarkBrandEmblem } from '@/components/player/ClipWatermarkOverlay';
import { WATERMARK_GRID_CELLS } from '@/components/player/WatermarkPreviewStage';
import type { WatermarkDownloadOptions, WatermarkVariant } from '@/types/api';

const VARIANT_OPTIONS: readonly {
  value: WatermarkVariant;
  label: string;
}[] = [
  { value: 'full', label: 'Logo completa' },
  { value: 'icon', label: 'Só ícone' },
];

export interface WatermarkControlsPanelProps {
  creatorUsername: string | null;
  thumbnailUrl?: string | null;
  clipTitle?: string | null;
  options: WatermarkDownloadOptions;
  isDownloading: boolean;
  onChangeOptions: (next: WatermarkDownloadOptions) => void;
  onCancel: () => void;
  onConfirmDownload: () => void;
}

export function WatermarkControlsPanel({
  creatorUsername,
  thumbnailUrl,
  clipTitle,
  options,
  isDownloading,
  onChangeOptions,
  onCancel,
  onConfirmDownload,
}: Readonly<WatermarkControlsPanelProps>) {
  return (
    <div className="flex flex-col justify-between gap-5 bg-bg-surface p-4 sm:p-6 lg:w-[40%] lg:border-l lg:border-border-muted">
      <div className="space-y-4 rounded-card bg-[#061C2C]/65 p-3.5">
        {/* Posição no vídeo — mini-quadro 16:9 com capa e grade 3×3 sem legendas */}
        <fieldset className="space-y-1.5" disabled={isDownloading}>
          <legend className="font-mono text-mono-badge font-medium text-text-secondary">
            Posição no vídeo
          </legend>

          <div
            data-testid="watermark-position-mini-stage"
            className="relative aspect-video w-full overflow-hidden rounded-control border border-border-muted bg-bg-deep"
          >
            {thumbnailUrl && (
              <>
                <img
                  src={thumbnailUrl}
                  alt={clipTitle ? `Capa de ${clipTitle}` : 'Capa do clipe'}
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-bg-deep/45"
                />
              </>
            )}

            <div
              role="group"
              aria-label="Posição da marca d'água no vídeo"
              data-testid="watermark-position-grid-controls"
              className="absolute inset-0 z-10 grid grid-cols-3 grid-rows-3"
            >
              {WATERMARK_GRID_CELLS.map((cell) => {
                const isSelected = options.position === cell.value;

                return (
                  <button
                    key={cell.value}
                    type="button"
                    disabled={isDownloading}
                    aria-pressed={isSelected}
                    aria-label={cell.ariaLabel}
                    data-testid={`watermark-position-${cell.value}`}
                    onClick={() => onChangeOptions({ ...options, position: cell.value })}
                    className={`flex cursor-pointer items-center justify-center border border-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2EB886] disabled:cursor-not-allowed disabled:opacity-55 ${
                      isSelected
                        ? 'bg-[#2EB886]/25 ring-1 ring-inset ring-[#2EB886]'
                        : 'bg-transparent hover:bg-white/10'
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        data-testid={`watermark-position-${cell.value}-dot`}
                        className="h-2.5 w-2.5 rounded-full bg-[#2EB886] shadow-[0_0_8px_rgba(46,184,134,0.85)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </fieldset>

        {/* Estilo da marca */}
        <fieldset className="space-y-1.5" disabled={isDownloading}>
          <legend className="font-mono text-mono-badge font-medium text-text-secondary">
            Estilo da marca
          </legend>

          <div className="grid grid-cols-2 gap-1 rounded-control bg-[#193347]/80 p-1">
            {VARIANT_OPTIONS.map((item) => {
              const isSelected = options.variant === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={isDownloading}
                  aria-pressed={isSelected}
                  data-testid={`watermark-variant-${item.value}`}
                  onClick={() => onChangeOptions({ ...options, variant: item.value })}
                  className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-control px-2 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-55 ${
                    isSelected
                      ? 'bg-bg-elevated text-text-primary shadow-sm'
                      : 'bg-transparent text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <WatermarkBrandEmblem className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Assinatura do criador */}
        {creatorUsername && (
          <button
            type="button"
            role="switch"
            aria-checked={options.includeUsername}
            aria-label={`Incluir @${creatorUsername}`}
            data-testid="watermark-include-username-switch"
            disabled={isDownloading}
            onClick={() =>
              onChangeOptions({ ...options, includeUsername: !options.includeUsername })
            }
            className="flex min-h-10 w-full items-center justify-between gap-3 rounded-control py-0.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-55"
          >
            <span className="flex min-w-0 items-center gap-2 font-mono text-xs text-text-primary">
              <AtSign
                className={`h-4 w-4 shrink-0 ${
                  options.includeUsername ? 'text-success' : 'text-text-secondary'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">Incluir @{creatorUsername}</span>
            </span>

            <span
              aria-hidden="true"
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                options.includeUsername ? 'bg-success' : 'bg-bg-elevated'
              }`}
            >
              <span
                className={`h-3.5 w-3.5 rounded-full transition-transform ${
                  options.includeUsername
                    ? 'translate-x-4 bg-bg-deep'
                    : 'translate-x-1 bg-text-secondary'
                }`}
              />
            </span>
          </button>
        )}
      </div>

      {/* Rodapé de ações */}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          data-testid="clip-download-cancel-button"
          disabled={isDownloading}
          onClick={onCancel}
          className="inline-flex h-10 items-center justify-center rounded-control border border-border-muted bg-bg-elevated px-4 font-mono text-mono-meta text-text-primary transition-colors hover:border-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-55"
        >
          Cancelar
        </button>

        <button
          type="button"
          data-testid="clip-download-confirm-button"
          disabled={isDownloading}
          aria-busy={isDownloading}
          onClick={onConfirmDownload}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-control bg-success px-4 font-display text-display-cta uppercase tracking-[0.06em] text-bg-deep transition-colors hover:bg-success-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isDownloading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>BAIXANDO...</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>BAIXAR MP4</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
