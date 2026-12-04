'use client';

import { useEffect, useState, type SubmitEvent } from 'react';
import { Flag, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { clipsService } from '@/services/clips-service';
import type { ClipReportReason } from '@/types/api';

const MAX_REPORT_DETAILS_LENGTH = 500;

interface ReportReasonOption {
  value: ClipReportReason;
  label: string;
}

const REPORT_REASON_OPTIONS: readonly ReportReasonOption[] = [
  { value: 'spam', label: 'Spam ou enganoso' },
  { value: 'inappropriate_content', label: 'Conteúdo impróprio' },
  { value: 'harassment', label: 'Assédio ou discurso de ódio' },
  { value: 'copyright', label: 'Direitos autorais' },
  { value: 'other', label: 'Outro' },
] as const;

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
  const [reason, setReason] = useState<ClipReportReason>('inappropriate_content');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setReason('inappropriate_content');
      setDescription('');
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

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const trimmed = description.trim();
      const response = await clipsService.reportClip(clipId, {
        reason,
        description: trimmed.length > 0 ? trimmed : null,
      });
      success(response.message ?? 'Denúncia enviada para análise da moderação.');
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiClientError && (err.status === 409 || err.code === 'CONFLICT')) {
        warning(err.message || 'Você já possui uma denúncia pendente para este clipe.');
        onClose();
        return;
      }
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível enviar a denúncia. Tente novamente.';
      showErrorToast(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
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
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Fechar modal de denúncia"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 space-y-4">
          <fieldset className="space-y-2" disabled={isSubmitting}>
            <legend className="font-mono text-mono-meta font-medium text-text-secondary">
              Motivo da denúncia
            </legend>

            <div className="space-y-1.5">
              {REPORT_REASON_OPTIONS.map((option) => {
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
                      onChange={() => setReason(option.value)}
                      className="h-4 w-4 accent-[#D93848]"
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="report-clip-description"
                className="font-mono text-mono-meta font-medium text-text-secondary"
              >
                Detalhes (opcional)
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
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Descreva o problema encontrado neste clipe..."
              className="w-full resize-none rounded-control border border-border-muted bg-bg-deep px-3 py-2 font-mono text-mono-meta text-text-primary placeholder:text-text-muted focus:border-success focus:outline-none disabled:opacity-60"
            />
          </div>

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
              loadingText="ENVIANDO..."
            >
              ENVIAR DENÚNCIA
            </Button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
