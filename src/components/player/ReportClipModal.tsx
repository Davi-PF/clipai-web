'use client';

import { useEffect, useState, type SubmitEvent } from 'react';
import { createPortal } from 'react-dom';
import { Flag, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { CLIP_REPORT_REASON_OPTIONS } from '@/lib/report-labels';
import { clipsService } from '@/services/clips-service';
import type { ClipReportReason } from '@/types/api';

const MAX_REPORT_DETAILS_LENGTH = 500;
const MIN_OTHER_DETAILS_LENGTH = 5;
const CONFLICT_MESSAGE = 'Você já possui uma denúncia pendente para este clipe.';
const SUCCESS_MESSAGE = 'Denúncia enviada para análise.';
const GENERIC_ERROR_MESSAGE = 'Não foi possível enviar a denúncia. Tente novamente.';

function validateReportForm(
  reason: ClipReportReason | null,
  trimmedDescription: string,
): string | null {
  if (!reason) {
    return 'Selecione um motivo para a denúncia.';
  }
  if (reason === 'other' && trimmedDescription.length < MIN_OTHER_DETAILS_LENGTH) {
    return `Descreva o motivo com pelo menos ${MIN_OTHER_DETAILS_LENGTH} caracteres.`;
  }
  return null;
}

function resolveReportError(err: unknown): { message: string; isConflict: boolean } {
  if (err instanceof ApiClientError) {
    if (err.status === 409 || err.code === 'CONFLICT') {
      return { message: CONFLICT_MESSAGE, isConflict: true };
    }
    return { message: err.message || GENERIC_ERROR_MESSAGE, isConflict: false };
  }
  return { message: GENERIC_ERROR_MESSAGE, isConflict: false };
}

export interface ReportClipModalProps {
  clipId: string;
  clipTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ReportClipModal({
  clipId,
  clipTitle,
  isOpen,
  onClose,
}: Readonly<ReportClipModalProps>) {
  const { success, warning, error: showErrorToast } = useToast();
  const [reason, setReason] = useState<ClipReportReason | null>(null);
  const [description, setDescription] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setReason(null);
      setDescription('');
      setInlineError(null);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) {
    return null;
  }

  const isOtherSelected = reason === 'other';

  const handleSelectReason = (nextReason: ClipReportReason) => {
    setReason(nextReason);
    if (inlineError) {
      setInlineError(null);
    }
  };

  const handleChangeDescription = (nextValue: string) => {
    setDescription(nextValue);
    if (inlineError) {
      setInlineError(null);
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = description.trim();
    const validationError = validateReportForm(reason, trimmed);
    if (validationError || !reason) {
      setInlineError(validationError);
      return;
    }

    setInlineError(null);
    setIsSubmitting(true);
    try {
      await clipsService.reportClip(clipId, {
        reason,
        description: trimmed.length > 0 ? trimmed : null,
      });
      setReason(null);
      setDescription('');
      setInlineError(null);
      success(SUCCESS_MESSAGE);
      onClose();
    } catch (err: unknown) {
      const { message, isConflict } = resolveReportError(err);
      setInlineError(message);
      if (isConflict) {
        warning(message);
      } else {
        showErrorToast(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalNode = (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="report-clip-modal-title"
      data-testid="report-clip-modal"
      className="fixed inset-0 z-50 !m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-4 text-text-primary backdrop-blur-sm"
    >
      <button
        type="button"
        tabIndex={-1}
        data-testid="report-clip-modal-backdrop"
        aria-label="Fechar modal de denúncia ao clicar fora"
        disabled={isSubmitting}
        onClick={onClose}
        style={{ background: 'rgba(6, 28, 44, 0.78)' }}
        className="fixed inset-0"
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-bento border border-border-muted bg-bg-surface p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 shrink-0 text-danger-text" aria-hidden="true" />
              <h2
                id="report-clip-modal-title"
                className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary"
              >
                DENUNCIAR CLIPE
              </h2>
            </div>
            <p className="truncate font-mono text-mono-badge text-text-muted">{clipTitle}</p>
          </div>

          <button
            type="button"
            data-testid="report-clip-modal-close"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Fechar modal de denúncia"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 space-y-4" noValidate>
          <fieldset className="space-y-2" disabled={isSubmitting}>
            <legend className="font-mono text-mono-meta font-medium text-text-secondary">
              Motivo da denúncia
            </legend>

            <div className="space-y-1.5">
              {CLIP_REPORT_REASON_OPTIONS.map((option) => {
                const isSelected = reason === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex min-h-10 cursor-pointer items-center gap-2.5 rounded-control border px-3 py-2 font-mono text-mono-meta transition-colors ${
                      isSelected
                        ? 'border-danger bg-bg-deep text-text-primary'
                        : 'border-border-muted bg-bg-elevated text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={option.value}
                      checked={isSelected}
                      onChange={() => handleSelectReason(option.value)}
                      className="h-4 w-4 accent-[#D93848]"
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="report-clip-description"
                className="font-mono text-mono-meta font-medium text-text-secondary"
              >
                Detalhes adicionais{' '}
                <span className="text-text-muted">
                  {isOtherSelected ? '(obrigatório)' : '(opcional)'}
                </span>
              </label>
              <span className="font-mono text-mono-badge tabular-nums text-text-muted">
                {description.length}/{MAX_REPORT_DETAILS_LENGTH}
              </span>
            </div>

            <textarea
              id="report-clip-description"
              rows={3}
              maxLength={MAX_REPORT_DETAILS_LENGTH}
              disabled={isSubmitting}
              aria-invalid={Boolean(inlineError && isOtherSelected)}
              value={description}
              onChange={(event) => handleChangeDescription(event.target.value)}
              placeholder={
                isOtherSelected
                  ? 'Explique o motivo da denúncia (mínimo de 5 caracteres)...'
                  : 'Descreva o problema encontrado neste clipe...'
              }
              className="w-full resize-none rounded-control border border-border-muted bg-bg-deep px-3 py-2 font-mono text-mono-meta text-text-primary placeholder:text-text-muted focus:border-success focus:outline-none disabled:opacity-60"
            />
          </div>

          {inlineError && (
            <p
              role="alert"
              data-testid="report-clip-error"
              className="rounded-control border border-danger bg-danger-surface px-3 py-2 font-mono text-mono-badge text-danger-text"
            >
              {inlineError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              isLoading={isSubmitting}
              loadingText="Enviando..."
            >
              Enviar denúncia
            </Button>
          </div>
        </form>
      </div>
    </dialog>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : null;
}
