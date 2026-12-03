'use client';

import { HardDrive } from 'lucide-react';
import { UploadProgressBar } from '@/components/upload/UploadProgressBar';
import { Button } from '@/components/ui/Button';
import { formatFileSizeMb } from '@/lib/validators';
import type { ClipEditEstimate } from '@/types/clip';

export interface UploadModalFooterProps {
  formId: string;
  fileName: string | null;
  editEstimate: ClipEditEstimate | null;
  isRendering: boolean;
  isUploading: boolean;
  isInspecting: boolean;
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
  fileName,
  editEstimate,
  isRendering,
  isUploading,
  isInspecting,
  stageLabel,
  progressPercent,
  onCancel,
}: Readonly<UploadModalFooterProps>) {
  if (isUploading) {
    return (
      <footer
        aria-live="polite"
        data-testid={isRendering ? 'render-progress-panel' : 'upload-progress-panel'}
        className="flex shrink-0 flex-col gap-3 border-t border-border-muted bg-bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 sm:px-6"
      >
        <UploadProgressBar statusLabel={stageLabel} progress={progressPercent} />

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onCancel}
          className="w-full shrink-0 sm:w-auto"
        >
          {getCancelButtonLabel(isRendering, isUploading)}
        </Button>
      </footer>
    );
  }

  const exceedsMaxSize = Boolean(editEstimate?.exceedsMaxSize);

  return (
    <footer
      data-testid="upload-modal-footer"
      className="flex shrink-0 flex-col-reverse gap-3 border-t border-border-muted bg-bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div
        data-testid="footer-file-summary"
        className="hidden min-w-0 items-center gap-2 font-mono text-mono-badge text-text-secondary sm:flex"
      >
        {fileName && editEstimate ? (
          <>
            <HardDrive
              className={`h-4 w-4 shrink-0 ${exceedsMaxSize ? 'text-danger-text' : 'text-success'}`}
              aria-hidden="true"
            />
            <span className="max-w-[200px] truncate text-text-primary">{fileName}</span>
            <span className="text-text-muted">•</span>
            <span
              className={
                exceedsMaxSize
                  ? 'font-semibold text-danger-text'
                  : 'font-semibold text-text-primary'
              }
            >
              ~{formatFileSizeMb(editEstimate.estimatedBytes)}
            </span>
            {editEstimate.savingsPercent > 0 && !exceedsMaxSize && (
              <span className="rounded-control bg-success-surface px-1.5 py-0.5 font-semibold text-success">
                -{editEstimate.savingsPercent}%
              </span>
            )}
          </>
        ) : (
          <span className="text-text-muted">Nenhum vídeo selecionado</span>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          type="submit"
          form={formId}
          variant="primary"
          disabled={isInspecting || exceedsMaxSize}
        >
          ENVIAR CLIPE
        </Button>
      </div>
    </footer>
  );
}
