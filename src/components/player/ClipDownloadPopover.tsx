'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Loader2, SlidersHorizontal, X } from 'lucide-react';
import { WatermarkControlsPanel } from '@/components/player/WatermarkControlsPanel';
import { WatermarkPreviewStage } from '@/components/player/WatermarkPreviewStage';
import type { WatermarkDownloadOptions } from '@/types/api';

export interface ClipDownloadPopoverProps {
  creatorUsername?: string | null;
  thumbnailUrl?: string | null;
  clipTitle?: string | null;
  options: WatermarkDownloadOptions;
  isDownloading: boolean;
  triggerVariant?: 'detail' | 'hero';
  triggerTestId?: string;
  onChangeOptions: (next: WatermarkDownloadOptions) => void;
  onDownload: (options: WatermarkDownloadOptions) => Promise<boolean>;
  onOpenChange?: (isOpen: boolean) => void;
}

function getTriggerClasses(triggerVariant: 'detail' | 'hero', isOpen: boolean): string {
  const activeClasses = isOpen
    ? 'border-success bg-success/15 text-success'
    : 'border-border-muted bg-bg-elevated text-text-primary hover:border-success hover:text-success';

  if (triggerVariant === 'hero') {
    return `inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-2.5 font-mono text-mono-meta transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success/60 sm:min-h-9 sm:px-3.5 ${activeClasses}`;
  }

  return `inline-flex h-11 items-center gap-2 rounded-control border px-3.5 font-mono text-mono-meta transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success/60 ${activeClasses}`;
}

export function ClipDownloadPopover({
  creatorUsername,
  thumbnailUrl,
  clipTitle,
  options,
  isDownloading,
  triggerVariant = 'detail',
  triggerTestId = 'clip-download-button',
  onChangeOptions,
  onDownload,
  onOpenChange,
}: Readonly<ClipDownloadPopoverProps>) {
  const [isOpen, setIsOpen] = useState(false);

  const updateOpen = (nextOpen: boolean) => {
    setIsOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDownloading) {
        setIsOpen(false);
        onOpenChange?.(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isDownloading, onOpenChange]);

  const handleClose = () => {
    if (isDownloading) {
      return;
    }
    updateOpen(false);
  };

  const handleConfirmDownload = async () => {
    const succeeded = await onDownload(options);
    if (succeeded) {
      updateOpen(false);
    }
  };

  const cleanCreatorUsername = creatorUsername?.trim().replace(/^@+/, '') || null;
  const previewUsername = options.includeUsername ? cleanCreatorUsername : null;

  const modalNode = isOpen ? (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="watermark-download-modal-title"
      data-testid="clip-download-modal"
      className="fixed inset-0 z-50 !m-0 flex h-full max-h-none w-full max-w-none items-end justify-center border-0 bg-transparent p-0 text-text-primary backdrop-blur-sm sm:items-center sm:p-4"
    >
      <button
        type="button"
        tabIndex={-1}
        data-testid="clip-download-modal-backdrop"
        aria-label="Fechar modal de marca d'água ao clicar fora"
        disabled={isDownloading}
        onClick={handleClose}
        style={{ background: 'rgba(6, 28, 44, 0.78)' }}
        className="fixed inset-0"
      />

      <div
        data-testid="clip-download-modal-surface"
        className="relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-bento border border-border-muted bg-bg-surface text-text-primary shadow-2xl sm:rounded-bento"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-muted px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <h2
              id="watermark-download-modal-title"
              className="font-display text-display-md uppercase leading-none tracking-[0.06em] text-text-primary"
            >
              CONFIGURAR MARCA D&apos;ÁGUA
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-success">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
              PREVIEW AO VIVO
            </span>
          </div>

          <button
            type="button"
            data-testid="clip-download-modal-close"
            disabled={isDownloading}
            aria-label="Fechar modal de marca d'água"
            onClick={handleClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="custom-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-visible">
          <WatermarkPreviewStage
            thumbnailUrl={thumbnailUrl}
            clipTitle={clipTitle}
            position={options.position}
            variant={options.variant}
            username={previewUsername}
            disabled={isDownloading}
            onSelectPosition={(position) => onChangeOptions({ ...options, position })}
          />

          <WatermarkControlsPanel
            creatorUsername={cleanCreatorUsername}
            thumbnailUrl={thumbnailUrl}
            clipTitle={clipTitle}
            options={options}
            isDownloading={isDownloading}
            onChangeOptions={onChangeOptions}
            onCancel={handleClose}
            onConfirmDownload={() => void handleConfirmDownload()}
          />
        </div>
      </div>
    </dialog>
  ) : null;

  return (
    <>
      <button
        type="button"
        data-testid={triggerTestId}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-busy={isDownloading}
        aria-label={isDownloading ? 'Baixando clipe' : 'Baixar clipe'}
        title={isDownloading ? 'Baixando clipe...' : 'Baixar clipe'}
        onClick={() => updateOpen(true)}
        className={getTriggerClasses(triggerVariant, isOpen)}
      >
        {isDownloading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-success" aria-hidden="true" />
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

      {modalNode && typeof document !== 'undefined' ? createPortal(modalNode, document.body) : null}
    </>
  );
}
