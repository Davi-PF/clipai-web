'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, ShieldCheck, X } from 'lucide-react';
import {
  createEmptyOtpDigits,
  isOtpDigitsComplete,
  OTP_DIGIT_COUNT,
  OtpDigitInputs,
  type OtpDigitInputsHandle,
} from '@/components/admin/OtpDigitInputs';
import { Button } from '@/components/ui/Button';
import { ApiClientError } from '@/lib/api-client';
import type { ApiErrorCode } from '@/types/api';

const DEFAULT_ERROR_MESSAGE = 'Não foi possível validar o código 2FA. Tente novamente.';
const ADMIN_2FA_NOT_ENABLED_FALLBACK =
  'Ative a autenticação em duas etapas (2FA) na sua conta antes de acessar o painel administrativo.';

export interface AdminStepUpModalProps {
  isOpen: boolean;
  notice: string | null;
  isOnAdminRoute: boolean;
  onSubmitCode: (code: string) => Promise<void>;
  onCancel: () => void;
  onNavigateToSecuritySettings: () => void;
}

interface ModalErrorState {
  code: ApiErrorCode | null;
  message: string;
}

export function AdminStepUpModal({
  isOpen,
  notice,
  isOnAdminRoute,
  onSubmitCode,
  onCancel,
  onNavigateToSecuritySettings,
}: Readonly<AdminStepUpModalProps>) {
  const [digits, setDigits] = useState<string[]>(createEmptyOtpDigits);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorState, setErrorState] = useState<ModalErrorState | null>(null);
  const otpRef = useRef<OtpDigitInputsHandle | null>(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      setDigits(createEmptyOtpDigits());
      setErrorState(null);
      setIsSubmitting(false);
      isSubmittingRef.current = false;
      return;
    }

    otpRef.current?.focusIndex(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmittingRef.current) {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onCancel]);

  const submitCode = useCallback(
    async (candidateCode: string) => {
      if (candidateCode.length !== OTP_DIGIT_COUNT || isSubmittingRef.current) {
        return;
      }

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setErrorState(null);

      try {
        await onSubmitCode(candidateCode);
      } catch (error) {
        if (error instanceof ApiClientError) {
          setErrorState({
            code: error.code,
            message:
              error.code === 'ADMIN_2FA_NOT_ENABLED'
                ? error.message || ADMIN_2FA_NOT_ENABLED_FALLBACK
                : error.message || DEFAULT_ERROR_MESSAGE,
          });
        } else {
          setErrorState({
            code: null,
            message: DEFAULT_ERROR_MESSAGE,
          });
        }
        setDigits(createEmptyOtpDigits());
        requestAnimationFrame(() => {
          otpRef.current?.focusIndex(0);
        });
      } finally {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [onSubmitCode],
  );

  const handleDigitsChange = (nextDigits: string[]) => {
    setDigits(nextDigits);
    if (errorState && nextDigits.some((digit) => digit !== '')) {
      setErrorState(null);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isOtpDigitsComplete(digits)) {
      void submitCode(digits.join(''));
    }
  };

  if (!isOpen) {
    return null;
  }

  const isComplete = isOtpDigitsComplete(digits);
  const is2faNotEnabled = errorState?.code === 'ADMIN_2FA_NOT_ENABLED';

  return (
    <div
      data-testid="admin-step-up-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061C2C]/80 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-step-up-title"
        data-testid="admin-step-up-modal"
        className="w-full max-w-md rounded-control border border-border-muted bg-bg-surface p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-[#2EB886]/40 bg-[#2EB886]/15 text-[#2EB886]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="admin-step-up-title"
                className="font-display text-2xl uppercase tracking-[0.06em] text-text-primary"
              >
                VERIFICAÇÃO ADMIN 2FA
              </h2>
              <p className="font-mono text-mono-badge text-text-muted">
                Acesso protegido com renovação automática de 30s
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Cancelar verificação 2FA"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control border-0 bg-transparent text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {notice && (
          <div
            role="status"
            data-testid="admin-step-up-notice"
            className="mt-4 flex items-start gap-2 rounded-control border border-[#E8B04B]/50 bg-[#E8B04B]/10 px-3 py-2.5 font-mono text-xs text-warning"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <p className="mt-4 font-mono text-xs leading-relaxed text-text-secondary">
          Digite o código de 6 dígitos gerado pelo seu aplicativo autenticador para liberar o painel
          administrativo.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            <label
              id="admin-step-up-code-label"
              htmlFor="admin-step-up-code-input"
              className="block font-mono text-mono-badge text-text-secondary"
            >
              Código 2FA (6 dígitos)
            </label>
            <OtpDigitInputs
              ref={otpRef}
              digits={digits}
              hasError={Boolean(errorState)}
              disabled={isSubmitting}
              labelId="admin-step-up-code-label"
              onDigitsChange={handleDigitsChange}
              onComplete={(completedCode) => {
                void submitCode(completedCode);
              }}
            />
          </div>

          {errorState && (
            <div
              role="alert"
              data-testid="admin-step-up-error"
              className="space-y-2.5 rounded-control border border-danger/50 bg-danger-surface px-3.5 py-3 font-mono text-xs text-danger-text"
            >
              <p>{errorState.message}</p>
              {is2faNotEnabled && (
                <button
                  type="button"
                  data-testid="admin-step-up-enable-2fa-link"
                  onClick={onNavigateToSecuritySettings}
                  className="inline-flex items-center justify-center rounded-control border border-[#2EB886]/60 bg-[#2EB886]/15 px-3 py-1.5 font-mono text-xs font-semibold text-[#2EB886] transition-colors hover:bg-[#2EB886]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60"
                >
                  Ativar 2FA nas Configurações
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onCancel}
              disabled={isSubmitting}
              data-testid="admin-step-up-cancel"
            >
              {isOnAdminRoute ? 'Cancelar e voltar' : 'Cancelar'}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              disabled={!isComplete || isSubmitting}
              data-testid="admin-step-up-confirm"
            >
              Confirmar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
