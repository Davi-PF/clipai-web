'use client';

import Link from 'next/link';
import { ExternalLink, UserMinus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DiscordBadge } from '@/components/ui/DiscordBadge';
import { UserAvatar } from '@/components/ui/UserAvatar';
import type { FriendItem } from '@/types/friendship';
import { getUserDisplayName } from '@/types/user';

export interface FriendCardProps {
  item: FriendItem;
  isPending: boolean;
  isConfirming: boolean;
  onStartConfirmRemove: () => void;
  onCancelConfirmRemove: () => void;
  onConfirmRemove: () => void;
}

function formatSinceDatePtBr(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) {
    return '';
  }
  return new Date(parsed).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function FriendCard({
  item,
  isPending,
  isConfirming,
  onStartConfirmRemove,
  onCancelConfirmRemove,
  onConfirmRemove,
}: Readonly<FriendCardProps>) {
  const displayName = getUserDisplayName(item.user);
  const profileHref = `/u/${encodeURIComponent(item.user.username)}`;
  const sinceLabel = formatSinceDatePtBr(item.since);

  return (
    <article
      data-testid={`friend-card-${item.user.username}`}
      className="flex flex-col justify-between gap-3.5 rounded-card border border-border-muted bg-bg-surface p-3.5 transition-colors hover:border-text-secondary sm:flex-row sm:items-center sm:gap-4 sm:p-4"
    >
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        <Link href={profileHref} className="shrink-0">
          <UserAvatar
            username={item.user.username}
            displayName={item.user.display_name}
            avatarUrl={item.user.avatar_url}
            size="md"
          />
        </Link>

        <div className="min-w-0 flex-1 space-y-1">
          <Link
            href={profileHref}
            className="block truncate font-mono text-mono-body font-semibold text-text-primary transition-colors hover:text-success"
          >
            {displayName}
          </Link>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate font-mono text-mono-badge text-text-secondary">
              @{item.user.username}
            </span>
            {item.user.discord_linked && (
              <DiscordBadge discordUsername={item.user.discord_username} />
            )}
          </div>
          {sinceLabel && (
            <p className="font-mono text-mono-badge text-text-muted">Amigos desde {sinceLabel}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 items-center gap-2 border-t border-border-muted/50 pt-3 sm:flex sm:shrink-0 sm:flex-wrap sm:border-t-0 sm:pt-0">
        {isConfirming ? (
          <>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={isPending}
              loadingText="REMOVENDO..."
              onClick={onConfirmRemove}
              className="min-h-[36px] w-full sm:w-auto"
            >
              CONFIRMAR
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isPending}
              onClick={onCancelConfirmRemove}
              className="min-h-[36px] w-full sm:w-auto"
            >
              Cancelar
            </Button>
          </>
        ) : (
          <>
            <Link
              href={profileHref}
              className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-control border border-border-muted bg-bg-elevated px-3 py-1.5 font-mono text-mono-badge text-text-primary transition-colors hover:border-success sm:w-auto"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Ver perfil</span>
            </Link>

            <button
              type="button"
              disabled={isPending}
              aria-label={`Desfazer amizade com @${item.user.username}`}
              onClick={onStartConfirmRemove}
              className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-control border border-border-muted bg-bg-deep px-3 py-1.5 font-mono text-mono-badge text-danger-text transition-colors hover:border-danger hover:bg-danger-surface hover:text-text-primary disabled:opacity-50 sm:w-auto"
            >
              <UserMinus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Remover</span>
            </button>
          </>
        )}
      </div>
    </article>
  );
}
