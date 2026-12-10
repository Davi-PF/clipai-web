'use client';

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertTriangle, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ApiClientError } from '@/lib/api-client';
import type { ApiErrorCode } from '@/types/api';

const CODE_LENGTH = 6;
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

function sanitizeDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, CODE_LENGTH);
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
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorState, setErrorState] = useState<ModalErrorState | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      setCode('');
      setErrorState(null);
      setIsSubmitting(false);
      isSubmittingRef.current = false;
      return;
    }

    inputRef.current?.focus();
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
      if (candidateCode.length !== CODE_LENGTH || isSubmittingRef.current) {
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
        setCode('');
        requestAnimationFrame(() => {
          inputRef.current?.focus();
        });
      } finally {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [onSubmitCode],
  );

  const handleCodeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextCode = sanitizeDigits(event.target.value);
    setCode(nextCode);

    if (errorState && nextCode.length > 0) {
      setErrorState(null);
    }

    if (nextCode.length === CODE_LENGTH) {
      void submitCode(nextCode);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitCode(code);
  };

  if (!isOpen) {
    return null;
  }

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
          <div className="space-y-1.5">
            <label
              htmlFor="admin-step-up-code-input"
              className="block font-mono text-mono-badge text-text-secondary"
            >
              Código 2FA (6 dígitos)
            </label>
            <input
              ref={inputRef}
              id="admin-step-up-code-input"
              data-testid="admin-step-up-code-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={CODE_LENGTH}
              autoFocus
              value={code}
              onChange={handleCodeChange}
              disabled={isSubmitting}
              placeholder="000000"
              aria-label="Código 2FA de 6 dígitos"
              className="w-full rounded-control border border-border-muted bg-bg-deep px-4 py-3 text-center font-mono text-2xl font-semibold tracking-[0.45em] text-text-primary placeholder:text-text-muted/50 focus:border-[#2EB886] focus:outline-none focus:ring-2 focus:ring-[#2EB886]/40 disabled:opacity-50"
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
              disabled={code.length !== CODE_LENGTH || isSubmitting}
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
