'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { WatermarkDownloadOptions, WatermarkPosition, WatermarkVariant } from '@/types/api';

interface PositionCell {
  value: WatermarkPosition;
  label: string;
  alignClasses: string;
}

const POSITION_CELLS: readonly PositionCell[] = [
  { value: 'top-left', label: 'Sup. Esq.', alignClasses: 'items-start justify-start text-left' },
  { value: 'top-right', label: 'Sup. Dir.', alignClasses: 'items-start justify-end text-right' },
  {
    value: 'bottom-left',
    label: 'Inf. Esq.',
    alignClasses: 'items-end justify-start text-left',
  },
  {
    value: 'bottom-right',
    label: 'Inf. Dir.',
    alignClasses: 'items-end justify-end text-right',
  },
];

const VARIANT_OPTIONS: readonly { value: WatermarkVariant; label: string }[] = [
  { value: 'full', label: 'Logo completa' },
  { value: 'icon', label: 'Só ícone' },
];

export interface ClipDownloadPopoverProps {
  creatorUsername?: string | null;
  options: WatermarkDownloadOptions;
  isDownloading: boolean;
  triggerVariant?: 'detail' | 'hero';
  triggerTestId?: string;
  onChangeOptions: (next: WatermarkDownloadOptions) => void;
  onDownload: (options: WatermarkDownloadOptions) => Promise<boolean>;
  onOpenChange?: (isOpen: boolean) => void;
}

function PositionSelectorGrid({
  selected,
  onSelect,
}: Readonly<{
  selected: WatermarkPosition;
  onSelect: (position: WatermarkPosition) => void;
}>) {
  return (
    <div className="space-y-1.5">
      <span className="block font-mono text-mono-badge text-text-secondary">Posição no vídeo</span>
      <div
        role="group"
        aria-label="Posição da marca d'água"
        className="grid grid-cols-2 gap-1.5 rounded-control border border-border-muted/80 bg-bg-deep p-1.5"
      >
        {POSITION_CELLS.map((cell) => {
          const isSelected = selected === cell.value;
          return (
            <button
              key={cell.value}
              type="button"
              aria-pressed={isSelected}
              data-testid={`watermark-position-${cell.value}`}
              onClick={() => onSelect(cell.value)}
              className={`flex h-11 flex-col rounded-[6px] border px-2 py-1.5 font-mono text-[11px] leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 ${cell.alignClasses} ${
                isSelected
                  ? 'border-[#2EB886] bg-[#2EB886]/15 font-semibold text-[#2EB886]'
                  : 'border-border-muted/50 bg-bg-surface/70 text-text-secondary hover:border-[#2EB886]/50 hover:text-text-primary'
              }`}
            >
              <span>{cell.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BrandStyleSelector({
  selected,
  onSelect,
}: Readonly<{
  selected: WatermarkVariant;
  onSelect: (variant: WatermarkVariant) => void;
}>) {
  return (
    <div className="space-y-1.5">
      <span className="block font-mono text-mono-badge text-text-secondary">Estilo da marca</span>
      <div
        role="group"
        aria-label="Estilo da marca d'água"
        className="grid grid-cols-2 gap-1 rounded-control border border-border-muted/80 bg-bg-deep p-1"
      >
        {VARIANT_OPTIONS.map((item) => {
          const isSelected = selected === item.value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={isSelected}
              data-testid={`watermark-variant-${item.value}`}
              onClick={() => onSelect(item.value)}
              className={`rounded-[6px] border px-2 py-1.5 font-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 ${
                isSelected
                  ? 'border-[#2EB886] bg-[#2EB886]/15 font-semibold text-[#2EB886]'
                  : 'border-transparent text-text-secondary hover:bg-bg-surface hover:text-text-primary'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function UsernameIncludeSwitch({
  username,
  checked,
  onToggle,
}: Readonly<{
  username: string;
  checked: boolean;
  onToggle: () => void;
}>) {
  const cleanHandle = username.trim().replace(/^@+/, '');

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-testid="watermark-include-username-switch"
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-2 rounded-control border border-border-muted/70 bg-bg-deep px-2.5 py-2 text-left transition-colors hover:border-[#2EB886]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60"
    >
      <span className="truncate font-mono text-mono-badge text-text-primary">
        Incluir @{cleanHandle}
      </span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[#2EB886]' : 'bg-bg-elevated'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-bg-deep transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}

export function ClipDownloadPopover({
  creatorUsername,
  options,
  isDownloading,
  triggerVariant = 'detail',
  triggerTestId = 'clip-download-button',
  onChangeOptions,
  onDownload,
  onOpenChange,
}: Readonly<ClipDownloadPopoverProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const updateOpen = (nextOpen: boolean) => {
    setIsOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleMouseDown = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        onOpenChange?.(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        onOpenChange?.(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onOpenChange]);

  const handleConfirmDownload = async () => {
    const succeeded = await onDownload(options);
    if (succeeded) {
      updateOpen(false);
    }
  };

  const triggerClasses =
    triggerVariant === 'hero'
      ? `inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-2.5 font-mono text-mono-meta transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 sm:min-h-9 sm:px-3.5 ${
          isOpen
            ? 'border-[#2EB886] bg-[#2EB886]/15 text-[#2EB886]'
            : 'border-border-muted bg-bg-elevated text-text-primary hover:border-[#2EB886] hover:text-[#2EB886]'
        }`
      : `inline-flex h-11 items-center gap-2 rounded-control border px-3.5 font-mono text-mono-meta transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 ${
          isOpen
            ? 'border-[#2EB886] bg-[#2EB886]/15 text-[#2EB886]'
            : 'border-border-muted bg-bg-elevated text-text-primary hover:border-[#2EB886] hover:text-[#2EB886]'
        }`;

  const cleanCreatorUsername = creatorUsername?.trim().replace(/^@+/, '') || null;

  return (
    <div ref={wrapperRef} className="relative inline-flex shrink-0">
      <button
        type="button"
        data-testid={triggerTestId}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-busy={isDownloading}
        aria-label={isDownloading ? 'Baixando clipe' : 'Baixar clipe'}
        title={isDownloading ? 'Baixando clipe...' : 'Baixar clipe'}
        onClick={() => updateOpen(!isOpen)}
        className={triggerClasses}
      >
        {isDownloading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#2EB886]" aria-hidden="true" />
        ) : (
          <Download
            className={`h-4 w-4 shrink-0 ${triggerVariant === 'detail' && !isOpen ? 'text-text-secondary' : ''}`}
            aria-hidden="true"
          />
        )}
        <span className={triggerVariant === 'hero' ? 'hidden sm:inline' : ''}>
          {isDownloading ? 'Baixando...' : 'Baixar'}
        </span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Personalizar marca d'água para download"
          data-testid="clip-download-popover"
          className="timeline-popover-enter absolute bottom-full left-1/2 z-30 mb-2 w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 space-y-3 rounded-card border border-border-muted bg-bg-surface p-3 shadow-xl sm:left-auto sm:right-0 sm:translate-x-0"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-muted/60 pb-2">
            <span className="font-display text-base uppercase leading-none tracking-[0.06em] text-text-primary">
              MARCA D&apos;ÁGUA
            </span>
            <span className="rounded-control bg-[#2EB886]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#2EB886]">
              Preview ao vivo
            </span>
          </div>

          <PositionSelectorGrid
            selected={options.position}
            onSelect={(position) => onChangeOptions({ ...options, position })}
          />

          <BrandStyleSelector
            selected={options.variant}
            onSelect={(variant) => onChangeOptions({ ...options, variant })}
          />

          {cleanCreatorUsername && (
            <UsernameIncludeSwitch
              username={cleanCreatorUsername}
              checked={options.includeUsername}
              onToggle={() =>
                onChangeOptions({ ...options, includeUsername: !options.includeUsername })
              }
            />
          )}

          <button
            type="button"
            data-testid="clip-download-confirm-button"
            disabled={isDownloading}
            aria-busy={isDownloading}
            onClick={() => void handleConfirmDownload()}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-control bg-[#2EB886] px-3 font-display text-display-cta uppercase tracking-[0.06em] text-bg-deep transition-colors hover:bg-success-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886] disabled:cursor-not-allowed disabled:opacity-65"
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
      )}
    </div>
  );
}
