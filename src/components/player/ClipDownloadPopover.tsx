'use client';

import { useEffect, useRef, useState } from 'react';
import { AtSign, Download, Loader2, SlidersHorizontal, X } from 'lucide-react';
import { WatermarkPositionHud } from '@/components/player/WatermarkPositionHud';
import { WatermarkStyleSelector } from '@/components/player/WatermarkStyleSelector';
import type { WatermarkDownloadOptions } from '@/types/api';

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

function CreatorSignatureSwitch({
  username,
  checked,
  onToggle,
}: Readonly<{
  username: string;
  checked: boolean;
  onToggle: () => void;
}>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={`Assinatura do criador @${username}`}
      data-testid="watermark-include-username-switch"
      onClick={onToggle}
      className={`flex w-full items-center justify-between gap-2.5 rounded-control border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 ${
        checked
          ? 'border-[#2EB886]/60 bg-[#2EB886]/10'
          : 'border-border-muted/50 bg-bg-surface/40 hover:border-border-muted'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <AtSign className="h-4 w-4 shrink-0 text-[#2EB886]" aria-hidden="true" />
        <div className="min-w-0">
          <span className="block font-mono text-xs font-medium leading-tight text-text-primary">
            Assinatura do criador
          </span>
          <span className="mt-0.5 inline-block max-w-full truncate rounded-[4px] border border-border-muted/50 bg-bg-deep px-1.5 py-0.5 font-mono text-[10px] leading-none text-text-secondary">
            @{username}
          </span>
        </div>
      </div>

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

function getTriggerClasses(triggerVariant: 'detail' | 'hero', isOpen: boolean): string {
  const activeClasses = isOpen
    ? 'border-[#2EB886] bg-[#2EB886]/15 text-[#2EB886]'
    : 'border-border-muted bg-bg-elevated text-text-primary hover:border-[#2EB886] hover:text-[#2EB886]';

  if (triggerVariant === 'hero') {
    return `inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-2.5 font-mono text-mono-meta transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 sm:min-h-9 sm:px-3.5 ${activeClasses}`;
  }

  return `inline-flex h-11 items-center gap-2 rounded-control border px-3.5 font-mono text-mono-meta transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 ${activeClasses}`;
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

  const cleanCreatorUsername = creatorUsername?.trim().replace(/^@+/, '') || null;
  const previewUsername = options.includeUsername ? cleanCreatorUsername : null;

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
        className={getTriggerClasses(triggerVariant, isOpen)}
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
          className="timeline-popover-enter absolute bottom-full left-1/2 z-30 mb-2.5 w-[320px] max-w-[calc(100vw-2rem)] -translate-x-1/2 space-y-3 rounded-card border border-border-muted/60 border-t-[#2EB886]/50 bg-bg-deep/95 p-3.5 shadow-2xl backdrop-blur-md sm:left-auto sm:right-0 sm:w-[340px] sm:translate-x-0"
        >
          {/* Cabeçalho tático */}
          <div className="flex items-center justify-between gap-2 border-b border-border-muted/40 pb-2.5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#2EB886]" aria-hidden="true" />
              <span className="font-display text-lg uppercase leading-none tracking-wider text-text-primary">
                MARCA D&apos;ÁGUA
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2EB886]/25 bg-[#2EB886]/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#2EB886]">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2EB886]" />
                PREVIEW AO VIVO
              </span>

              <button
                type="button"
                data-testid="clip-download-popover-close"
                aria-label="Fechar opções de marca d'água"
                onClick={() => updateOpen(false)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-bg-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <WatermarkPositionHud
            selected={options.position}
            variant={options.variant}
            username={previewUsername}
            onSelect={(position) => onChangeOptions({ ...options, position })}
          />

          <WatermarkStyleSelector
            selected={options.variant}
            onSelect={(variant) => onChangeOptions({ ...options, variant })}
          />

          {cleanCreatorUsername && (
            <CreatorSignatureSwitch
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
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-control bg-[#2EB886] px-3 font-display text-display-cta font-bold uppercase tracking-[0.06em] text-bg-deep shadow-[0_0_20px_rgba(46,184,134,0.25)] transition-all hover:bg-success-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isDownloading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>PREPARANDO MP4...</span>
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
