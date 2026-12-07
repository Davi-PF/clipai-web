'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { friendsService } from '@/services/friends-service';
import type { FriendshipStatus } from '@/types/friendship';

const DROPDOWN_PANEL_CLASS =
  'absolute left-0 top-full z-30 mt-1 w-max overflow-hidden rounded-control border border-border-muted bg-bg-surface p-0 shadow-lg';

const DROPDOWN_DANGER_ITEM_CLASS =
  'inline-flex h-7 min-h-0 w-full items-center gap-1.5 whitespace-nowrap px-3 py-0 font-mono text-[11px] font-medium uppercase tracking-normal text-danger-text transition-colors hover:bg-danger-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-danger disabled:opacity-50';

const ICON_TOOLTIP_CLASS =
  'pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-[6px] border border-border-muted bg-bg-deep px-2 py-0.5 font-mono text-[11px] text-text-primary opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100';

const PRIMARY_COMPACT_CTA_CLASS =
  'inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-control border border-success bg-success px-3 font-display text-display-cta uppercase text-bg-deep transition-colors hover:border-success-surface hover:bg-success-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:opacity-55 sm:h-7 sm:w-auto';

const STATUS_PILL_BASE_CLASS =
  'inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-control border bg-bg-deep px-3 font-mono text-mono-badge/none font-semibold uppercase transition-colors hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 disabled:opacity-55 sm:h-6 sm:w-auto sm:px-2.5';

export interface FriendshipActionButtonProps {
  targetUserId: string;
  targetUsername: string;
  targetDisplayName: string;
  isAuthenticated: boolean;
  status: FriendshipStatus;
  friendshipId: string | null;
  onStatusChange: (nextStatus: FriendshipStatus, nextFriendshipId: string | null) => void;
}

interface UnfriendDialogProps {
  isOpen: boolean;
  targetUsername: string;
  targetDisplayName: string;
  isBusy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

function UnfriendConfirmDialog({
  isOpen,
  targetUsername,
  targetDisplayName,
  isBusy,
  onCancel,
  onConfirm,
}: Readonly<UnfriendDialogProps>) {
  if (!isOpen) {
    return null;
  }

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="unfriend-dialog-title"
      className="fixed inset-0 z-50 !m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-bg-deep/75 p-4 text-text-primary backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-bento border-[1.5px] border-danger bg-bg-surface p-6 text-text-primary shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-danger-surface text-danger-text">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <h2
              id="unfriend-dialog-title"
              className="font-display text-display-md uppercase text-text-primary"
            >
              DESFAZER AMIZADE?
            </h2>
            <p className="break-words font-mono text-mono-meta text-text-secondary">
              Tem certeza que deseja desfazer a amizade com{' '}
              <strong className="text-text-primary">{targetDisplayName}</strong> (@{targetUsername}
              )? Vocês perderão o acesso a clipes e coleções exclusivos para amigos.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isBusy}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={isBusy}
            loadingText="REMOVENDO..."
            onClick={onConfirm}
          >
            DESFAZER AMIZADE
          </Button>
        </div>
      </div>
    </dialog>
  );
}

interface PendingReceivedActionsProps {
  isBusy: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

function PendingReceivedActions({
  isBusy,
  onAccept,
  onDecline,
}: Readonly<PendingReceivedActionsProps>) {
  return (
    <div
      data-testid="friendship-received-actions"
      className="grid w-full grid-cols-2 items-center gap-2 sm:inline-flex sm:w-auto sm:flex-wrap"
    >
      <button
        type="button"
        disabled={isBusy}
        onClick={onAccept}
        className={PRIMARY_COMPACT_CTA_CLASS}
      >
        {isBusy ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{isBusy ? 'ACEITANDO...' : 'ACEITAR'}</span>
      </button>
      <button
        type="button"
        disabled={isBusy}
        onClick={onDecline}
        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-control border border-danger bg-bg-deep px-3 font-display text-display-cta uppercase text-danger-text transition-colors hover:bg-danger-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:opacity-55 sm:h-7 sm:w-auto"
      >
        <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>RECUSAR</span>
      </button>
    </div>
  );
}

interface PendingSentMenuProps {
  menuContainerRef: RefObject<HTMLDivElement | null>;
  isMenuOpen: boolean;
  isBusy: boolean;
  onToggleMenu: () => void;
  onCancelRequest: () => void;
}

function PendingSentFriendshipMenu({
  menuContainerRef,
  isMenuOpen,
  isBusy,
  onToggleMenu,
  onCancelRequest,
}: Readonly<PendingSentMenuProps>) {
  return (
    <div
      ref={menuContainerRef}
      className="relative flex w-full items-center sm:inline-flex sm:w-auto"
    >
      <button
        type="button"
        data-testid="friendship-pending-sent-btn"
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        disabled={isBusy}
        onClick={onToggleMenu}
        className={`${STATUS_PILL_BASE_CLASS} border-warning text-warning focus-visible:ring-warning`}
      >
        <Clock className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
        <span>PEDIDO ENVIADO</span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 text-text-secondary transition-transform ${
            isMenuOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isMenuOpen && (
        <div role="menu" aria-label="Opções do pedido enviado" className={DROPDOWN_PANEL_CLASS}>
          <button
            type="button"
            role="menuitem"
            disabled={isBusy}
            onClick={onCancelRequest}
            className={DROPDOWN_DANGER_ITEM_CLASS}
          >
            <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Cancelar pedido</span>
          </button>
        </div>
      )}
    </div>
  );
}

interface AcceptedFriendshipActionsProps {
  menuContainerRef: RefObject<HTMLDivElement | null>;
  isActionsOpen: boolean;
  isBusy: boolean;
  onToggleActions: () => void;
  onOpenUnfriendDialog: () => void;
}

function AcceptedFriendshipActions({
  menuContainerRef,
  isActionsOpen,
  isBusy,
  onToggleActions,
  onOpenUnfriendDialog,
}: Readonly<AcceptedFriendshipActionsProps>) {
  return (
    <div
      ref={menuContainerRef}
      data-testid="friendship-accepted-actions"
      className="inline-flex items-center gap-1.5 self-center"
    >
      <button
        type="button"
        data-testid="friendship-accepted-badge"
        disabled={isBusy}
        aria-label="Amigo"
        title="Amigo"
        aria-expanded={isActionsOpen}
        onClick={onToggleActions}
        className="group relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-control border border-[#2EB886]/60 bg-bg-deep/90 text-[#2EB886] transition-colors hover:border-[#2EB886] hover:bg-[#2EB886]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 disabled:opacity-50"
      >
        <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span role="tooltip" className={ICON_TOOLTIP_CLASS}>
          Amigo
        </span>
      </button>

      {isActionsOpen && (
        <button
          type="button"
          data-testid="friendship-unfriend-btn"
          disabled={isBusy}
          aria-label="Desfazer amizade"
          title="Desfazer amizade"
          onClick={onOpenUnfriendDialog}
          className="group relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-control border border-border-muted bg-bg-deep/90 text-text-secondary transition-colors hover:border-[#D93848]/60 hover:bg-danger-surface hover:text-danger-text focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D93848]/60 disabled:opacity-50"
        >
          <UserMinus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span role="tooltip" className={ICON_TOOLTIP_CLASS}>
            Desfazer amizade
          </span>
        </button>
      )}
    </div>
  );
}

export function FriendshipActionButton({
  targetUserId,
  targetUsername,
  targetDisplayName,
  isAuthenticated,
  status,
  friendshipId,
  onStatusChange,
}: Readonly<FriendshipActionButtonProps>) {
  const { success, error: showErrorToast } = useToast();
  const [isBusy, setIsBusy] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUnfriendOpen, setIsUnfriendOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  if (status === 'self') {
    return null;
  }

  if (!isAuthenticated) {
    const loginHref = `/login?redirect=${encodeURIComponent(`/u/${targetUsername}`)}`;
    return (
      <Link
        href={loginHref}
        data-testid="friendship-login-cta"
        className="inline-flex w-full sm:w-auto"
      >
        <button
          type="button"
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-control border border-border-muted bg-bg-deep px-3 font-display text-display-cta uppercase text-text-primary transition-colors hover:border-success hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success sm:h-7 sm:w-auto"
        >
          <UserPlus className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
          <span>ENTRAR PARA ADICIONAR</span>
        </button>
      </Link>
    );
  }

  const handleSendRequest = async () => {
    setIsBusy(true);
    try {
      const response = await friendsService.sendRequest(targetUserId);
      const nextStatus: FriendshipStatus =
        response.auto_accepted || response.status === 'accepted' ? 'accepted' : 'pending_sent';
      onStatusChange(nextStatus, response.friendship_id);
      success(
        response.message ||
          (nextStatus === 'accepted'
            ? `Você e @${targetUsername} agora são amigos!`
            : `Pedido de amizade enviado para @${targetUsername}.`),
      );
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível enviar o pedido de amizade.';
      showErrorToast(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleAcceptRequest = async () => {
    if (!friendshipId) {
      return;
    }
    setIsBusy(true);
    try {
      const response = await friendsService.acceptRequest(friendshipId);
      onStatusChange('accepted', response.friendship_id);
      success(response.message || `Pedido de @${targetUsername} aceito!`);
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível aceitar o pedido de amizade.';
      showErrorToast(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRemove = async (successMessage: string) => {
    if (!friendshipId) {
      return;
    }
    setIsBusy(true);
    try {
      await friendsService.removeFriendship(friendshipId);
      setIsMenuOpen(false);
      setIsUnfriendOpen(false);
      onStatusChange('none', null);
      success(successMessage);
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível atualizar o status de amizade.';
      showErrorToast(message);
    } finally {
      setIsBusy(false);
    }
  };

  if (status === 'none') {
    return (
      <button
        type="button"
        data-testid="friendship-add-btn"
        disabled={isBusy}
        onClick={() => void handleSendRequest()}
        className={PRIMARY_COMPACT_CTA_CLASS}
      >
        {isBusy ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{isBusy ? 'ENVIANDO...' : '+ ADICIONAR AMIGO'}</span>
      </button>
    );
  }

  if (status === 'pending_received') {
    return (
      <PendingReceivedActions
        isBusy={isBusy}
        onAccept={() => void handleAcceptRequest()}
        onDecline={() => void handleRemove('Pedido de amizade recusado.')}
      />
    );
  }

  if (status === 'pending_sent') {
    return (
      <PendingSentFriendshipMenu
        menuContainerRef={menuContainerRef}
        isMenuOpen={isMenuOpen}
        isBusy={isBusy}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        onCancelRequest={() => void handleRemove('Pedido de amizade cancelado.')}
      />
    );
  }

  return (
    <>
      <AcceptedFriendshipActions
        menuContainerRef={menuContainerRef}
        isActionsOpen={isMenuOpen}
        isBusy={isBusy}
        onToggleActions={() => setIsMenuOpen((prev) => !prev)}
        onOpenUnfriendDialog={() => {
          setIsMenuOpen(false);
          setIsUnfriendOpen(true);
        }}
      />

      <UnfriendConfirmDialog
        isOpen={isUnfriendOpen}
        targetUsername={targetUsername}
        targetDisplayName={targetDisplayName}
        isBusy={isBusy}
        onCancel={() => setIsUnfriendOpen(false)}
        onConfirm={() => void handleRemove(`Amizade com @${targetUsername} desfeita.`)}
      />
    </>
  );
}
