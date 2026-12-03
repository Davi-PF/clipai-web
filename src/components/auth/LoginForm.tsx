'use client';

import { useEffect, useState, type SubmitEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, Check, Lock, Mail, UserPlus } from 'lucide-react';
import { AuthCardShell } from '@/components/auth/AuthCardShell';
import { AuthInput } from '@/components/auth/AuthInput';
import { DiscordOAuthButton } from '@/components/auth/DiscordOAuthButton';
import { TwoFactorChallengeStep } from '@/components/auth/TwoFactorChallengeStep';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/lib/api-client';
import {
  consumePostLoginRedirect,
  getRedirectFromSearch,
  savePendingAuthRedirect,
} from '@/lib/auth-redirect';
import { acceptPendingInviteIfPresent, capturePendingInviteCode } from '@/lib/pending-invite';
import { validateEmail, validateLoginPassword } from '@/lib/validators';
import { resolveChallengeToken } from '@/types/auth';

interface LoginFieldErrors {
  email?: string;
  password?: string;
  form?: string;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { success, error: showErrorToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [challengeEmail, setChallengeEmail] = useState<string | null>(null);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(null);

  useEffect(() => {
    setPendingInviteCode(capturePendingInviteCode());
    const redirectTarget = getRedirectFromSearch(searchParams);
    if (redirectTarget) {
      savePendingAuthRedirect(redirectTarget);
    }
  }, [searchParams]);

  const finalizePostLogin = async () => {
    const accepted = await acceptPendingInviteIfPresent();
    if (accepted) {
      success(
        accepted.message ||
          `Convite aceito! Você e @${accepted.inviter.username} agora são amigos.`,
      );
    }
    router.replace(consumePostLoginRedirect(searchParams, '/dashboard'));
  };

  const validateFields = (): boolean => {
    const emailValidation = validateEmail(email);
    const passwordValidation = validateLoginPassword(password);
    const nextErrors: LoginFieldErrors = {};

    if (!emailValidation.valid && emailValidation.errorMessage) {
      nextErrors.email = emailValidation.errorMessage;
    }
    if (!passwordValidation.valid && passwordValidation.errorMessage) {
      nextErrors.password = passwordValidation.errorMessage;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateFields()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const response = await login({
        email: email.trim(),
        password,
        remember_me: rememberMe,
      });

      if (response.requires_2fa) {
        const token = resolveChallengeToken(response);
        if (!token) {
          setErrors({
            form: 'Não foi possível iniciar o desafio de verificação em duas etapas.',
          });
          return;
        }
        setChallengeToken(token);
        setChallengeEmail(response.user?.email ?? email.trim());
        return;
      }

      success('Login realizado com sucesso! Bem-vindo de volta.');
      await finalizePostLogin();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível realizar o login. Tente novamente.';
      setErrors({ form: message });
      showErrorToast(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (challengeToken) {
    return (
      <AuthCardShell hideHeader showEmblem={false}>
        <TwoFactorChallengeStep
          challengeToken={challengeToken}
          userEmail={challengeEmail}
          authProvider="email"
          onSuccess={() => void finalizePostLogin()}
          onCancel={() => {
            setChallengeToken(null);
            setChallengeEmail(null);
            setPassword('');
          }}
        />
      </AuthCardShell>
    );
  }

  return (
    <AuthCardShell
      title="ENTRAR NO CLIPAÍ"
      subtitle="Acesse sua conta para enviar, organizar e compartilhar seus clipes."
      dockedFooter={
        <p>
          Ainda não tem uma conta?{' '}
          <Link
            href={
              pendingInviteCode
                ? `/register?invite=${encodeURIComponent(pendingInviteCode)}`
                : '/register'
            }
            className="font-semibold text-[#2EB886] transition-colors hover:underline"
          >
            Criar conta
          </Link>
        </p>
      }
    >
      <div className="space-y-3.5 sm:space-y-4">
        {pendingInviteCode && (
          <div
            data-testid="login-invite-banner"
            className="flex items-start gap-2.5 rounded-xl border border-[#2EB886] bg-[#1D6F56]/50 p-3 font-mono text-mono-meta text-[#B7C7D6]"
          >
            <UserPlus className="mt-0.5 h-4 w-4 shrink-0 text-[#2EB886]" aria-hidden="true" />
            <span>
              Convite detectado! Ao entrar na sua conta, a amizade será aceita automaticamente.
            </span>
          </div>
        )}
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="space-y-3.5 sm:space-y-4"
        >
          {errors.form && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#D93848] bg-[#8C2332] p-3 font-mono text-mono-meta text-[#F06A76]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errors.form}</span>
            </div>
          )}

          <AuthInput
            label="E-mail"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="jogador@clipai.com.br"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
            leftIcon={<Mail className="h-4 w-4" />}
            disabled={isSubmitting}
          />

          <div className="space-y-2.5">
            <AuthInput
              label="Senha"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Digite sua senha"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={errors.password}
              leftIcon={<Lock className="h-4 w-4" />}
              disabled={isSubmitting}
            />
            <div className="flex items-center justify-between gap-3 pt-1">
              <label
                htmlFor="login-remember-me"
                className={`inline-flex select-none items-center gap-2 font-mono text-mono-meta text-[#91A1B2] ${
                  isSubmitting ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                }`}
              >
                <input
                  id="login-remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  disabled={isSubmitting}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 items-center justify-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#2EB886] ${
                    rememberMe
                      ? 'border-[#2EB886] bg-[#2EB886] text-[#061C2C]'
                      : 'border-[#4F6478] bg-[#061C2C]/85 text-transparent hover:border-[#2EB886]'
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
                <span>Lembrar de mim</span>
              </label>

              <Link
                href="/forgot-password"
                className="font-mono text-mono-meta text-[#91A1B2] transition-colors hover:text-[#2EB886]"
              >
                Esqueci minha senha
              </Link>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            rounded="full"
            fullWidth
            isLoading={isSubmitting}
            loadingText="ENTRANDO..."
            className="min-h-10 py-2 shadow-[0_0_20px_rgba(46,184,134,0.2)] hover:shadow-[0_0_28px_rgba(46,184,134,0.4)]"
          >
            ENTRAR
          </Button>
        </form>

        <DiscordOAuthButton
          mode="login"
          label="ENTRAR COM DISCORD"
          pill
          disabled={isSubmitting}
          onError={(msg) => setErrors({ form: msg })}
        />
      </div>
    </AuthCardShell>
  );
}
