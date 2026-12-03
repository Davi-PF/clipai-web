'use client';

import { UploadProgressBar } from '@/components/upload/UploadProgressBar';

export interface UploadModalFooterProps {
  formId: string;
  isRendering: boolean;
  isUploading: boolean;
  isInspecting: boolean;
  exceedsMaxSize: boolean;
  stageLabel: string;
  progressPercent: number;
  onCancel: () => void;
}

function getCancelButtonLabel(isRendering: boolean, isUploading: boolean): string {
  if (isRendering) {
    return 'Cancelar renderização';
  }
  if (isUploading) {
    return 'Cancelar envio';
  }
  return 'Cancelar';
}

export function UploadModalFooter({
  formId,
  isRendering,
  isUploading,
  isInspecting,
  exceedsMaxSize,
  stageLabel,
  progressPercent,
  onCancel,
}: Readonly<UploadModalFooterProps>) {
  if (isUploading) {
    return (
      <footer
        aria-live="polite"
        data-testid={isRendering ? 'render-progress-panel' : 'upload-progress-panel'}
        className="flex shrink-0 flex-col gap-3 bg-bg-surface px-4 pb-4 pt-3"
      >
        <UploadProgressBar statusLabel={stageLabel} progress={progressPercent} />

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-10 w-full items-center justify-center rounded-control bg-[#334B60]/65 px-4 font-mono text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
        >
          {getCancelButtonLabel(isRendering, isUploading)}
        </button>
      </footer>
    );
  }

  return (
    <footer
      data-testid="upload-modal-footer"
      className="flex shrink-0 flex-col gap-2 bg-bg-surface px-4 pb-4 pt-3"
    >
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex h-10 w-full items-center justify-center rounded-control bg-[#334B60]/65 px-4 font-mono text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
      >
        Cancelar
      </button>
      <button
        type="submit"
        form={formId}
        disabled={isInspecting || exceedsMaxSize}
        className="inline-flex h-11 w-full items-center justify-center rounded-control bg-success px-4 font-display text-base uppercase tracking-[0.06em] text-bg-deep transition-colors hover:bg-success-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-50"
      >
        ENVIAR CLIPE
      </button>
    </footer>
  );
}
