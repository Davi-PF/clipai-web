'use client';

import { useCallback, useEffect, useRef, useState, type SubmitEvent } from 'react';
import { AlertTriangle, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DiscordIcon } from '@/components/ui/DiscordBadge';
import { Input } from '@/components/ui/Input';
import { OtpInput, type OtpInputHandle } from '@/components/ui/OtpInput';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/lib/api-client';
import { validateTwoFactorCode } from '@/lib/validators';

export type TwoFactorAuthProvider = 'email' | 'discord';

export interface TwoFactorChallengeStepProps {
  challengeToken: string;
  userEmail?: string | null;
  authProvider?: TwoFactorAuthProvider;
  onSuccess: () => void;
  onCancel?: () => void;
}

const TOTP_SUBTITLE = 'Digite o código de 6 dígitos do seu aplicativo autenticador.';
const BACKUP_SUBTITLE = 'Digite um dos seus códigos de backup de uso único (ex.: 7K4M-9P2X).';

export function TwoFactorChallengeStep({
  challengeToken,
  userEmail,
  authProvider = 'email',
  onSuccess,
  onCancel,
}: Readonly<TwoFactorChallengeStepProps>) {
  const { verify2faLogin } = useAuth();
  const { success, error: showErrorToast } = useToast();

  const [code, setCode] = useState('');
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSubmittingRef = useRef(false);
  const lastFailedCodeRef = useRef<string | null>(null);
  const otpInputRef = useRef<OtpInputHandle | null>(null);

  useEffect(() => {
    if (!isSubmitting && formError && !useBackupCode) {
      otpInputRef.current?.focusSlot(5);
    }
  }, [isSubmitting, formError, useBackupCode]);

  const handleToggleMode = () => {
    setUseBackupCode((prev) => !prev);
    setCode('');
    setCodeError(null);
    setFormError(null);
    lastFailedCodeRef.current = null;
  };

  const submitVerification = useCallback(
    async (rawCode: string, isAutoSubmit: boolean) => {
      const trimmed = rawCode.trim();
      if (isSubmittingRef.current) {
        return;
      }
      if (isAutoSubmit && lastFailedCodeRef.current === trimmed) {
        return;
      }

      const validation = validateTwoFactorCode(trimmed, useBackupCode);
      if (!validation.valid) {
        setCodeError(validation.errorMessage);
        return;
      }

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setCodeError(null);
      setFormError(null);

      try {
        await verify2faLogin({
          challenge_token: challengeToken,
          code: trimmed,
        });
        success('Verificação em duas etapas concluída! Bem-vindo de volta.');
        onSuccess();
      } catch (err: unknown) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : 'Código de verificação 2FA ou código de backup inválido.';
        lastFailedCodeRef.current = trimmed;
        setFormError(message);
        showErrorToast(message);
      } finally {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [challengeToken, onSuccess, showErrorToast, success, useBackupCode, verify2faLogin],
  );

  const handleOtpChange = (nextCode: string) => {
    setCode(nextCode);
    if (nextCode !== lastFailedCodeRef.current) {
      lastFailedCodeRef.current = null;
      if (codeError) {
        setCodeError(null);
      }
      if (formError) {
        setFormError(null);
      }
    }
  };

  const handleOtpComplete = (completedCode: string) => {
    void submitVerification(completedCode, true);
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    await submitVerification(code, false);
  };

  const activeOtpError = codeError ?? formError;
  const isCodeComplete = useBackupCode ? code.trim().length >= 6 : /^\d{6}$/.test(code);
  const showAccountPill = Boolean(userEmail) || authProvider === 'discord';

  return (
    <div data-testid="two-factor-challenge-step" className="space-y-6">
      <header className="space-y-3 text-center">
        <div
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#2EB886]/30 bg-[#2EB886]/10"
        >
          <ShieldCheck className="h-6 w-6 text-[#2EB886]" />
        </div>

        <div className="space-y-1.5">
          <h1
            id="auth-card-title"
            className="font-display text-display-lg uppercase tracking-[0.06em] text-text-primary"
          >
            VERIFICAÇÃO EM 2 ETAPAS
          </h1>
          <p className="font-mono text-sm text-[#91A1B2]">
            {useBackupCode ? BACKUP_SUBTITLE : TOTP_SUBTITLE}
          </p>
        </div>

        {showAccountPill && (
          <div className="flex justify-center pt-0.5">
            <span
              data-testid="two-factor-account-pill"
              className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#4F6478]/40 bg-[#061C2C]/70 px-3 py-1 font-mono text-xs text-[#B7C7D6]"
            >
              {authProvider === 'discord' ? (
                <DiscordIcon className="h-3.5 w-3.5 shrink-0 text-[#2EB886]" />
              ) : (
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#91A1B2]" aria-hidden="true" />
              )}
              <span className="truncate">{userEmail ?? 'Conta Discord autenticada'}</span>
            </span>
          </div>
        )}
      </header>

      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-5">
        {useBackupCode ? (
          <div className="space-y-4">
            {formError && (
              <div
                role="alert"
                data-testid="two-factor-error"
                className="flex items-start gap-2.5 rounded-card border border-[#F06A76] bg-danger-surface p-3 font-mono text-mono-meta text-[#F06A76]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <Input
              label="Código de backup"
              type="text"
              name="two_factor_code"
              autoComplete="off"
              autoFocus
              maxLength={16}
              placeholder="7K4M-9P2X"
              value={code}
              onChange={(event) => {
                setCode(event.target.value.toUpperCase());
                if (codeError) {
                  setCodeError(null);
                }
                if (formError) {
                  setFormError(null);
                }
              }}
              error={codeError}
              leftIcon={<KeyRound className="h-4 w-4" />}
              disabled={isSubmitting}
            />
          </div>
        ) : (
          <div className="space-y-3">
            <OtpInput
              ref={otpInputRef}
              value={code}
              onChange={handleOtpChange}
              onComplete={handleOtpComplete}
              hasError={Boolean(activeOtpError)}
              disabled={isSubmitting}
              autoFocus
            />

            {activeOtpError && (
              <p
                role="alert"
                data-testid="two-factor-error"
                className="flex items-center justify-center gap-1.5 text-center font-mono text-xs text-[#F06A76]"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{activeOtpError}</span>
              </p>
            )}
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={!isCodeComplete}
          isLoading={isSubmitting}
          loadingText="VERIFICANDO..."
        >
          CONFIRMAR VERIFICAÇÃO
        </Button>

        <div
          data-testid="two-factor-footer-actions"
          className={`mt-2 flex flex-col items-center gap-2 border-t border-[#4F6478]/25 pt-4 sm:flex-row ${
            onCancel ? 'justify-between' : 'justify-center'
          }`}
        >
          <button
            type="button"
            onClick={handleToggleMode}
            disabled={isSubmitting}
            className="font-mono text-mono-meta text-success transition-colors hover:underline disabled:opacity-50"
          >
            {useBackupCode ? 'Usar código do autenticador' : 'Usar código de backup'}
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="font-mono text-mono-meta text-text-secondary transition-colors hover:text-text-primary disabled:opacity-50"
            >
              Voltar para o login
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
