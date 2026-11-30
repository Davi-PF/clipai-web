'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Bell, Check, CheckCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useOptionalNotifications } from '@/contexts/notifications-context';
import {
  useNotificationsController,
  type NotificationResolution,
} from '@/hooks/useNotificationsController';
import type { NotificationItem } from '@/types/notification';

export type NotificationsBellPlacement = 'right-start' | 'right-end' | 'bottom-right';
export type NotificationsBellVariant = 'bordered' | 'ghost';

export interface NotificationsBellProps {
  placement?: NotificationsBellPlacement;
  variant?: NotificationsBellVariant;
  compact?: boolean;
  fullWidth?: boolean;
  disableStandaloneAutoFetch?: boolean;
}

const POPOVER_MAX_WIDTH = 360;
const POPOVER_DEFAULT_HEIGHT = 420;
const VIEWPORT_MARGIN = 12;
const DESKTOP_GAP = 20;
const SIDEBAR_EDGE_GAP = 12;
const MOBILE_GAP = 8;

export interface PopoverCoordinates {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function computePopoverPosition(params: {
  triggerRect: Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right'>;
  placement: NotificationsBellPlacement;
  viewportWidth: number;
  viewportHeight: number;
  sidebarRight?: number;
  popoverHeight?: number;
}): PopoverCoordinates {
  const {
    triggerRect,
    placement,
    viewportWidth,
    viewportHeight,
    sidebarRight,
    popoverHeight = POPOVER_DEFAULT_HEIGHT,
  } = params;

  const maxAvailableWidth = Math.max(240, viewportWidth - VIEWPORT_MARGIN * 2);
  const width = Math.min(POPOVER_MAX_WIDTH, maxAvailableWidth);
  const maxLeft = Math.max(VIEWPORT_MARGIN, viewportWidth - width - VIEWPORT_MARGIN);
  const maxHeight = Math.max(200, viewportHeight - VIEWPORT_MARGIN * 2);
  const effectiveHeight = Math.min(Math.max(120, popoverHeight), maxHeight);
  const maxTop = Math.max(VIEWPORT_MARGIN, viewportHeight - effectiveHeight - VIEWPORT_MARGIN);

  if (placement === 'right-start' || placement === 'right-end') {
    const rawLeft =
      sidebarRight === undefined
        ? triggerRect.right + DESKTOP_GAP
        : Math.max(triggerRect.right, sidebarRight) + SIDEBAR_EDGE_GAP;
    const left = Math.min(Math.max(VIEWPORT_MARGIN, rawLeft), maxLeft);

    const hasRoomBelow = triggerRect.top + effectiveHeight + VIEWPORT_MARGIN <= viewportHeight;
    const shouldAlignBottom = placement === 'right-end' || !hasRoomBelow;
    const rawTop = shouldAlignBottom ? triggerRect.bottom - effectiveHeight : triggerRect.top;
    const top = Math.min(Math.max(VIEWPORT_MARGIN, rawTop), maxTop);

    return { top, left, width, maxHeight };
  }

  const rawLeft = triggerRect.right - width;
  const left = Math.min(Math.max(VIEWPORT_MARGIN, rawLeft), maxLeft);
  const rawTop = triggerRect.bottom + MOBILE_GAP;
  const top = Math.min(Math.max(VIEWPORT_MARGIN, rawTop), maxTop);
  return { top, left, width, maxHeight };
}

function resolveTriggerSizeClass(compact: boolean, fullWidth: boolean): string {
  if (compact) {
    return 'h-10 w-10 rounded-full';
  }
  if (fullWidth) {
    return 'w-full rounded-lg py-1.5';
  }
  return 'h-9 w-9 rounded-control';
}

function resolveTriggerToneClass(variant: NotificationsBellVariant, isOpen: boolean): string {
  if (variant === 'ghost') {
    return isOpen
      ? 'border-transparent bg-[#061C2C]/80 text-success'
      : 'border-transparent bg-transparent text-text-secondary hover:bg-[#334B60]/70 hover:text-text-primary';
  }
  return isOpen
    ? 'border-success bg-bg-deep text-success'
    : 'border-border-muted bg-bg-elevated text-text-secondary hover:border-success hover:text-text-primary';
}

function formatRelativeTimePtBr(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) {
    return '';
  }
  const diffSeconds = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSeconds < 60) {
    return 'agora';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `há ${diffMinutes} min`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `há ${diffHours}h`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `há ${diffDays}d`;
  }
  return new Date(parsed).toLocaleDateString('pt-BR');
}

interface NotificationRowProps {
  item: NotificationItem;
  resolution?: NotificationResolution;
  isPending: boolean;
  onAccept: (item: NotificationItem) => void;
  onDecline: (item: NotificationItem) => void;
  onNavigateProfile: (item: NotificationItem) => void;
}

function NotificationRow({
  item,
  resolution,
  isPending,
  onAccept,
  onDecline,
  onNavigateProfile,
}: Readonly<NotificationRowProps>) {
  const relativeTime = formatRelativeTimePtBr(item.created_at);
  const profileHref = `/u/${encodeURIComponent(item.actor.username)}`;
  const showFriendRequestActions = item.type === 'friend_request' && !item.is_read && !resolution;

  return (
    <li
      data-testid={`notification-item-${item.id}`}
      className={`rounded-card border p-3 transition-colors hover:border-border-muted hover:bg-bg-elevated/50 ${
        item.is_read ? 'border-border-muted/35 bg-bg-deep/70' : 'border-border-muted/55 bg-bg-deep'
      }`}
    >
      <div className="flex items-start gap-3">
        <Link
          href={profileHref}
          onClick={() => onNavigateProfile(item)}
          className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
        >
          <UserAvatar
            username={item.actor.username}
            displayName={item.actor.display_name}
            avatarUrl={item.actor.avatar_url}
            size="sm"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-mono text-mono-meta leading-snug text-text-primary">
              <Link
                href={profileHref}
                onClick={() => onNavigateProfile(item)}
                className="font-semibold text-text-primary transition-colors hover:text-success hover:underline"
              >
                @{item.actor.username}
              </Link>{' '}
              {item.type === 'friend_request'
                ? 'enviou um pedido de amizade'
                : 'aceitou seu pedido de amizade'}
            </p>
            {!item.is_read && (
              <span
                aria-label="Não lida"
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-success"
              />
            )}
          </div>

          {relativeTime && (
            <p className="mt-1 font-mono text-mono-badge text-text-muted">{relativeTime}</p>
          )}

          {showFriendRequestActions && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                isLoading={isPending}
                loadingText="ACEITANDO..."
                leftIcon={<Check className="h-3.5 w-3.5" />}
                onClick={() => onAccept(item)}
                className="min-h-8 px-3 py-1 text-mono-badge"
              >
                ACEITAR
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                typography="display"
                disabled={isPending}
                leftIcon={<X className="h-3.5 w-3.5" />}
                onClick={() => onDecline(item)}
                className="min-h-8 border border-danger/70 px-3 py-1 text-mono-badge text-danger-text hover:border-danger hover:bg-danger-surface hover:text-text-primary"
              >
                RECUSAR
              </Button>
            </div>
          )}

          {resolution === 'accepted' && (
            <p className="mt-2 font-mono text-mono-badge font-semibold text-success">
              Pedido aceito ✓
            </p>
          )}

          {resolution === 'declined' && (
            <p className="mt-2 font-mono text-mono-badge text-text-muted">Pedido recusado</p>
          )}

          {item.type === 'friend_accepted' && (
            <Link
              href={profileHref}
              onClick={() => onNavigateProfile(item)}
              className="mt-2 inline-flex items-center font-mono text-mono-badge text-success hover:underline"
            >
              Ver perfil de @{item.actor.username}
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

interface NotificationsPopoverBodyProps {
  isLoading: boolean;
  notifications: NotificationItem[];
  resolvedActions: Record<string, NotificationResolution>;
  pendingNotificationId: string | null;
  onAccept: (item: NotificationItem) => void;
  onDecline: (item: NotificationItem) => void;
  onNavigateProfile: (item: NotificationItem) => void;
}

function NotificationsPopoverBody({
  isLoading,
  notifications,
  resolvedActions,
  pendingNotificationId,
  onAccept,
  onDecline,
  onNavigateProfile,
}: Readonly<NotificationsPopoverBodyProps>) {
  if (isLoading && notifications.length === 0) {
    return (
      <div aria-busy="true" className="space-y-2.5 py-2">
        {[1, 2].map((idx) => (
          <div
            key={idx}
            className="h-16 animate-pulse rounded-card border border-border-muted bg-bg-elevated"
          />
        ))}
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div
        data-testid="notifications-empty-state"
        className="flex flex-col items-center gap-2 rounded-card border-[1.5px] border-dashed border-border-muted bg-bg-deep px-4 py-7 text-center"
      >
        <Bell className="h-7 w-7 text-text-muted" aria-hidden="true" />
        <p className="font-display text-display-md uppercase text-text-primary">
          NENHUMA NOTIFICAÇÃO
        </p>
        <p className="font-mono text-mono-badge text-text-secondary">
          Você está em dia! Pedidos de amizade e confirmações aparecerão aqui.
        </p>
      </div>
    );
  }

  return (
    <ul
      aria-label="Lista de notificações"
      className="custom-scrollbar max-h-[360px] space-y-2 overflow-y-auto pr-0.5"
    >
      {notifications.map((item) => (
        <NotificationRow
          key={item.id}
          item={item}
          resolution={resolvedActions[item.id]}
          isPending={pendingNotificationId === item.id}
          onAccept={onAccept}
          onDecline={onDecline}
          onNavigateProfile={onNavigateProfile}
        />
      ))}
    </ul>
  );
}

export function NotificationsBell({
  placement = 'bottom-right',
  variant = 'bordered',
  compact = false,
  fullWidth = false,
  disableStandaloneAutoFetch = false,
}: Readonly<NotificationsBellProps>) {
  const sharedController = useOptionalNotifications();
  const localController = useNotificationsController({
    enabled: !sharedController && !disableStandaloneAutoFetch,
  });
  const controller = sharedController ?? localController;

  const [isOpen, setIsOpen] = useState(false);
  const [popoverCoords, setPopoverCoords] = useState<PopoverCoordinates>({
    top: VIEWPORT_MARGIN,
    left: VIEWPORT_MARGIN,
    width: POPOVER_MAX_WIDTH,
    maxHeight: POPOVER_DEFAULT_HEIGHT,
  });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const updatePopoverPosition = useCallback(() => {
    if (!containerRef.current || typeof window === 'undefined') {
      return;
    }
    const triggerRect = containerRef.current.getBoundingClientRect();
    const sidebarRight = containerRef.current.closest('aside')?.getBoundingClientRect().right;
    const measuredHeight = popoverRef.current?.getBoundingClientRect().height;
    const nextCoords = computePopoverPosition({
      triggerRect,
      placement,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      sidebarRight,
      popoverHeight: measuredHeight && measuredHeight > 0 ? measuredHeight : undefined,
    });

    setPopoverCoords((prev) =>
      prev.top === nextCoords.top &&
      prev.left === nextCoords.left &&
      prev.width === nextCoords.width &&
      prev.maxHeight === nextCoords.maxHeight
        ? prev
        : nextCoords,
    );
  }, [placement]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    updatePopoverPosition();

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedInsideTrigger = Boolean(containerRef.current?.contains(target));
      const clickedInsidePopover = Boolean(popoverRef.current?.contains(target));
      if (!clickedInsideTrigger && !clickedInsidePopover) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleScroll = (event: Event) => {
      if (event.target instanceof Node && popoverRef.current?.contains(event.target)) {
        return;
      }
      updatePopoverPosition();
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePopoverPosition, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePopoverPosition);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen, updatePopoverPosition, controller.notifications.length, controller.isLoading]);

  const handleToggle = () => {
    const nextOpen = !isOpen;
    if (nextOpen) {
      updatePopoverPosition();
      void controller.refreshNotifications({ silent: controller.notifications.length > 0 });
    }
    setIsOpen(nextOpen);
  };

  const badgeLabel = controller.unreadCount > 99 ? '99+' : String(controller.unreadCount);
  const triggerSizeClass = resolveTriggerSizeClass(compact, fullWidth);
  const triggerToneClass = resolveTriggerToneClass(variant, isOpen);

  const popoverPanel = isOpen ? (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Caixa de notificações"
      data-testid="notifications-popover"
      style={{
        top: `${popoverCoords.top}px`,
        left: `${popoverCoords.left}px`,
        width: `${popoverCoords.width}px`,
        maxHeight: `${popoverCoords.maxHeight}px`,
      }}
      className="fixed z-40 isolate overflow-hidden rounded-bento border-[1.5px] border-border-muted bg-bg-surface text-text-primary shadow-[0_20px_48px_rgba(2,10,18,0.65),0_4px_16px_rgba(2,10,18,0.4)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-display-md leading-none uppercase text-text-primary">
            NOTIFICAÇÕES
          </h2>
          {controller.unreadCount > 0 && (
            <span className="inline-flex h-5 items-center rounded-control bg-danger px-1.5 font-mono text-mono-badge leading-none font-bold text-text-primary">
              {badgeLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={controller.unreadCount === 0 || controller.isMarkingAll}
          onClick={() => void controller.markAllAsRead()}
          className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 font-mono text-mono-meta leading-none text-success transition-colors hover:bg-bg-elevated/60 hover:text-text-primary disabled:cursor-not-allowed disabled:text-text-muted disabled:hover:bg-transparent"
        >
          <CheckCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Marcar todas como lidas</span>
        </button>
      </div>

      <div className="p-3">
        <NotificationsPopoverBody
          isLoading={controller.isLoading}
          notifications={controller.notifications}
          resolvedActions={controller.resolvedActions}
          pendingNotificationId={controller.pendingNotificationId}
          onAccept={(target) => void controller.acceptFriendRequest(target)}
          onDecline={(target) => void controller.declineFriendRequest(target)}
          onNavigateProfile={(target) => {
            void controller.markAsRead(target);
            setIsOpen(false);
          }}
        />
      </div>
    </div>
  ) : null;

  return (
    <div ref={containerRef} className={`relative inline-flex ${fullWidth ? 'w-full' : ''}`.trim()}>
      <button
        type="button"
        data-testid="notifications-bell-button"
        aria-label={
          controller.unreadCount > 0
            ? `Notificações (${controller.unreadCount} não lidas)`
            : 'Notificações'
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title="Notificações"
        onClick={handleToggle}
        className={`relative inline-flex items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success ${triggerToneClass} ${triggerSizeClass}`}
      >
        <span
          data-testid="notifications-bell-icon-wrapper"
          className="relative inline-flex items-center justify-center"
        >
          <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
          {controller.unreadCount > 0 && (
            <span
              data-testid="notifications-unread-badge"
              className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border border-bg-surface bg-danger px-1 font-mono text-[10px] font-bold leading-none text-text-primary"
            >
              {badgeLabel}
            </span>
          )}
        </span>
      </button>

      {popoverPanel &&
        (typeof document === 'undefined'
          ? popoverPanel
          : createPortal(popoverPanel, document.body))}
    </div>
  );
}
