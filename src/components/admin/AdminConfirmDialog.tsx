'use client';

import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface AdminConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function AdminConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  isSubmitting,
  onCancel,
  onConfirm,
}: Readonly<AdminConfirmDialogProps>) {
  if (!isOpen) {
    return null;
  }

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="admin-confirm-dialog-title"
      data-testid="admin-confirm-dialog"
      className="fixed inset-0 z-50 !m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-4 text-text-primary backdrop-blur-sm"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Fechar confirmação ao clicar fora"
        disabled={isSubmitting}
        onClick={onCancel}
        style={{ background: 'rgba(6, 28, 44, 0.78)' }}
        className="fixed inset-0"
      />

      <div className="relative z-10 w-full max-w-md space-y-5 rounded-bento border-[1.5px] border-danger bg-bg-surface p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card border border-danger bg-danger-surface text-danger-text">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1.5">
            <h2
              id="admin-confirm-dialog-title"
              className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary"
            >
              {title}
            </h2>
            <p className="font-mono text-mono-meta text-text-secondary">{description}</p>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            isLoading={isSubmitting}
            loadingText="PROCESSANDO..."
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
