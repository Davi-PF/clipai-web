'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, ExternalLink, Loader2 } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { DiscordBadge } from '@/components/ui/DiscordBadge';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/lib/api-client';
import {
  buildDesktopCallbackUrl,
  isValidDesktopState,
  launchDesktopDeepLink,
  sanitizeInternalRedirect,
  savePendingAuthRedirect,
} from '@/lib/auth-redirect';
import { authService } from '@/services/auth-service';
import type { User } from '@/types/api';
import { getUserDisplayName } from '@/types/user';

function DesktopAuthShell({
  title,
  children,
}: Readonly<{
  title?: string;
  children: ReactNode;
}>) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg-deep px-4 py-10 text-text-primary">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-control px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
          >
            <BrandLogo variant="icon" size="md" />
            <span className="font-display text-display-lg uppercase leading-none tracking-[0.06em]">
              <span className="text-text-primary">CLIP</span>
              <span className="text-success">AÍ</span>{' '}
              <span className="text-text-primary">DESKTOP</span>
            </span>
            <span className="rounded-control bg-warning px-1.5 py-0.5 font-mono text-mono-badge font-bold uppercase text-bg-deep">
              BETA
            </span>
          </Link>
        </div>

        <section
          aria-labelledby={title ? 'desktop-auth-title' : undefined}
          className="rounded-bento border-[1.5px] border-border-muted bg-bg-surface p-6 sm:p-8"
        >
          {title && (
            <h1
              id="desktop-auth-title"
              className="mb-5 font-display text-display-lg uppercase tracking-[0.06em] text-text-primary"
            >
              {title}
            </h1>
          )}
          {children}
        </section>
      </div>
    </main>
  );
}

function DesktopAuthInvalidStateView() {
  return (
    <DesktopAuthShell title="SOLICITAÇÃO INVÁLIDA">
      <div className="space-y-5">
        <div
          role="alert"
          data-testid="desktop-auth-state-error"
          className="flex items-start gap-3 rounded-card border border-danger bg-danger-surface/30 p-4"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger-text" aria-hidden="true" />
          <p className="font-mono text-mono-body text-danger-text">
            Parâmetro de segurança (state) ausente ou inválido. Inicie o login novamente pelo
            aplicativo CLIPAÍ Desktop.
          </p>
        </div>

        <Link href="/dashboard" className="block">
          <Button type="button" variant="secondary" fullWidth>
            VOLTAR PARA O INÍCIO
          </Button>
        </Link>
      </div>
    </DesktopAuthShell>
  );
}

function DesktopAuthAccountSummary({ user }: Readonly<{ user: User }>) {
  const displayName = getUserDisplayName(user);
  const showDiscordBadge = Boolean(user.discord_linked || user.discord_username);

  return (
    <div
      data-testid="desktop-auth-account-card"
      className="flex items-center gap-3.5 rounded-card border border-border-muted bg-bg-deep p-4"
    >
      <UserAvatar
        username={user.username}
        displayName={user.display_name}
        avatarUrl={user.avatar_url}
        size="lg"
        showOnlineStatus
      />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate font-mono text-mono-body font-semibold text-text-primary">
          {displayName}
        </p>
        <p className="truncate font-mono text-mono-meta text-text-secondary">@{user.username}</p>
        {showDiscordBadge && (
          <div className="pt-0.5">
            <DiscordBadge discordUsername={user.discord_username} />
          </div>
        )}
      </div>
    </div>
  );
}

function DesktopAuthSuccessView({ deepLinkUrl }: Readonly<{ deepLinkUrl: string }>) {
  return (
    <DesktopAuthShell title="CONTA CONECTADA">
      <div className="space-y-5">
        <div
          data-testid="desktop-auth-success"
          className="flex items-start gap-3 rounded-card border border-success bg-success-surface/35 p-4"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
          <p className="font-mono text-mono-body text-text-primary">
            Autorização enviada! Você já pode voltar para o CLIPAÍ Desktop.
          </p>
        </div>

        <a
          href={deepLinkUrl}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control border border-border-muted bg-bg-elevated px-5 py-2.5 font-mono text-mono-body font-medium text-text-primary transition-colors hover:border-success hover:bg-bg-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
        >
          <ExternalLink className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          <span>Abrir aplicativo novamente</span>
        </a>
      </div>
    </DesktopAuthShell>
  );
}

export function DesktopAuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading: isAuthLoading, logout } = useAuth();

  const rawState = searchParams.get('state');
  const trimmedState = rawState?.trim() ?? '';
  const hasValidState = isValidDesktopState(trimmedState);

  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deepLinkUrl, setDeepLinkUrl] = useState<string | null>(null);
  const isSwitchingRef = useRef(false);

  useEffect(() => {
    if (!hasValidState || isAuthLoading || isAuthenticated || isSwitchingRef.current) {
      return;
    }
    const returnPath =
      sanitizeInternalRedirect(`/auth/desktop?state=${encodeURIComponent(trimmedState)}`) ??
      '/dashboard';
    savePendingAuthRedirect(returnPath);
    router.replace(`/login?redirect=${encodeURIComponent(returnPath)}`);
  }, [hasValidState, isAuthLoading, isAuthenticated, trimmedState, router]);

  if (!hasValidState) {
    return <DesktopAuthInvalidStateView />;
  }

  if (isAuthLoading || !isAuthenticated || !user) {
    return (
      <DesktopAuthShell>
        <div
          aria-busy="true"
          data-testid="desktop-auth-loading"
          className="flex items-center justify-center gap-3 rounded-card border border-border-muted bg-bg-deep px-5 py-4 font-mono text-mono-body text-text-secondary"
        >
          <Loader2 className="h-4 w-4 animate-spin text-success" aria-hidden="true" />
          <span>Validando sua sessão...</span>
        </div>
      </DesktopAuthShell>
    );
  }

  if (deepLinkUrl !== null) {
    return <DesktopAuthSuccessView deepLinkUrl={deepLinkUrl} />;
  }

  const handleAuthorize = async () => {
    setIsAuthorizing(true);
    setErrorMessage(null);
    try {
      const { code } = await authService.createDesktopAuthCode();
      const callbackUrl = buildDesktopCallbackUrl(code, trimmedState);
      setDeepLinkUrl(callbackUrl);
      launchDesktopDeepLink(callbackUrl);
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível autorizar o CLIPAÍ Desktop. Tente novamente.';
      setErrorMessage(message);
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleSwitchAccount = async () => {
    isSwitchingRef.current = true;
    setIsSwitchingAccount(true);
    setErrorMessage(null);
    const returnPath =
      sanitizeInternalRedirect(`/auth/desktop?state=${encodeURIComponent(trimmedState)}`) ??
      '/dashboard';
    try {
      await logout();
    } finally {
      savePendingAuthRedirect(returnPath);
      router.replace(`/login?redirect=${encodeURIComponent(returnPath)}`);
    }
  };

  return (
    <DesktopAuthShell title="CONECTAR CONTA AO APP">
      <div className="space-y-5">
        <DesktopAuthAccountSummary user={user} />

        <p className="font-mono text-mono-body text-text-secondary">
          O aplicativo CLIPAÍ Desktop terá acesso para enviar clipes e gerenciar sua conta.
        </p>

        {errorMessage && (
          <div
            role="alert"
            data-testid="desktop-auth-error"
            className="flex items-start gap-2.5 rounded-card border border-danger bg-danger-surface p-3.5 font-mono text-mono-meta text-danger-text"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="space-y-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isAuthorizing}
            loadingText="AUTORIZANDO..."
            disabled={isSwitchingAccount}
            onClick={() => void handleAuthorize()}
          >
            AUTORIZAR CLIPAÍ DESKTOP
          </Button>

          <Button
            type="button"
            variant="secondary"
            fullWidth
            isLoading={isSwitchingAccount}
            loadingText="Saindo..."
            disabled={isAuthorizing}
            onClick={() => void handleSwitchAccount()}
          >
            TROCAR DE CONTA
          </Button>
        </div>
      </div>
    </DesktopAuthShell>
  );
}
