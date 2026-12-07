'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/toast-context';
import type { MyInviteResponse } from '@/types/invite';

const COPY_FEEDBACK_MS = 2500;

export interface FriendsInviteBannerProps {
  invite: MyInviteResponse | null;
  isLoading: boolean;
  onRetry?: () => void;
}

export function resolveDisplayInviteUrl(invite: MyInviteResponse): string {
  const inviteCode = invite.invite_code.trim();
  if (
    inviteCode &&
    typeof window !== 'undefined' &&
    window.location.origin &&
    window.location.origin !== 'null'
  ) {
    return `${window.location.origin}/invite/${inviteCode}`;
  }
  if (invite.invite_url?.trim()) {
    return invite.invite_url.trim();
  }
  return `/invite/${inviteCode}`;
}

export function FriendsInviteBanner({
  invite,
  isLoading,
  onRetry,
}: Readonly<FriendsInviteBannerProps>) {
  const { success, error: showErrorToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [isMobileDetailsOpen, setIsMobileDetailsOpen] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const inviteUrl = invite ? resolveDisplayInviteUrl(invite) : '';

  const handleCopyInvite = async () => {
    if (!inviteUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      success('Link copiado! Mande na call ou DM do Discord.');
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        copyTimerRef.current = null;
        setCopied(false);
      }, COPY_FEEDBACK_MS);
    } catch {
      showErrorToast('Não foi possível copiar o link de convite automaticamente.');
    }
  };

  return (
    <section
      data-testid="invite-friends-card"
      className="rounded-bento border-[1.5px] border-border-muted bg-bg-surface px-3.5 py-3 md:p-6"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2.5 md:grid-cols-1 md:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(460px,auto)] lg:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-2 md:gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control border border-success/60 bg-bg-deep text-success md:h-9 md:w-9 md:rounded-card">
              <Link2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="truncate font-display text-display-md uppercase tracking-[0.06em] text-text-primary md:text-display-lg">
              <span className="md:hidden">CONVIDAR AMIGOS</span>
              <span className="hidden md:inline">CONVIDAR AMIGOS PARA O CLIPAÍ</span>
            </h2>
          </div>

          <p className="mt-1.5 hidden font-mono text-mono-meta text-text-secondary md:block">
            Compartilhe seu link pessoal. Quem entrar ou criar conta pelo convite vira seu amigo
            automaticamente para ver clipes e coleções exclusivos.
          </p>
        </div>

        <div className="flex items-center justify-end gap-1.5 md:w-full md:flex-row md:gap-2.5">
          {isLoading ? (
            <div className="h-9 w-28 animate-pulse rounded-control border border-border-muted bg-bg-elevated md:h-11 md:w-full" />
          ) : invite ? (
            <>
              <div
                data-testid="personal-invite-url"
                className="hidden min-h-11 min-w-0 flex-1 items-center rounded-control border border-border-muted bg-bg-deep px-3.5 py-2 font-mono text-mono-meta text-text-primary md:flex"
              >
                <span className="truncate">{inviteUrl}</span>
              </div>

              <button
                type="button"
                data-testid="copy-invite-link-btn"
                onClick={() => void handleCopyInvite()}
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control border border-success bg-success px-3 py-1.5 font-display text-display-cta uppercase tracking-[0.06em] text-bg-deep transition-colors hover:border-success-surface hover:bg-success-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success md:min-h-11 md:gap-2 md:px-5 md:py-2.5"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 shrink-0 md:h-4 md:w-4" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 shrink-0 md:h-4 md:w-4" aria-hidden="true" />
                )}
                <span className="md:hidden">{copied ? 'Copiado' : 'Copiar link'}</span>
                <span className="hidden md:inline">
                  {copied ? 'LINK COPIADO' : 'COPIAR LINK DE CONVITE'}
                </span>
              </button>

              <button
                type="button"
                aria-expanded={isMobileDetailsOpen}
                aria-controls="mobile-invite-details"
                aria-label={
                  isMobileDetailsOpen
                    ? 'Ocultar detalhes do convite'
                    : 'Mostrar detalhes do convite'
                }
                onClick={() => setIsMobileDetailsOpen((prev) => !prev)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-border-muted bg-bg-deep text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success md:hidden"
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    isMobileDetailsOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2 rounded-control border border-danger bg-danger-surface px-3 py-1.5 font-mono text-mono-badge text-danger-text md:w-full md:justify-between md:px-3.5 md:py-2.5 md:text-mono-meta">
              <span className="hidden md:inline">
                Não foi possível carregar seu link de convite.
              </span>
              <span className="md:hidden">Erro no convite</span>
              {onRetry && (
                <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                  Tentar novamente
                </Button>
              )}
            </div>
          )}
        </div>

        {invite && isMobileDetailsOpen && (
          <div
            id="mobile-invite-details"
            data-testid="mobile-invite-details"
            className="col-span-2 space-y-2 border-t border-border-muted/60 pt-2.5 md:hidden"
          >
            <p className="font-mono text-mono-meta text-text-secondary">
              Compartilhe seu link pessoal. Quem entrar ou criar conta pelo convite vira seu amigo
              automaticamente para ver clipes e coleções exclusivos.
            </p>
            <div className="flex min-h-9 items-center rounded-control border border-border-muted bg-bg-deep px-3 py-1.5 font-mono text-mono-badge text-text-primary">
              <span className="truncate">{inviteUrl}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
