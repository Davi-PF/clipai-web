import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computePopoverPosition,
  NotificationsBell,
} from '@/components/notifications/NotificationsBell';
import { ToastViewport } from '@/components/ui/Toast';
import { ToastProvider } from '@/contexts/toast-context';
import { friendsService } from '@/services/friends-service';
import { notificationsService } from '@/services/notifications-service';
import type { NotificationListResponse } from '@/types/notification';

const SAMPLE_NOTIFICATIONS: NotificationListResponse = {
  items: [
    {
      id: 'notif-1',
      type: 'friend_request',
      entity_id: 'friendship-1',
      is_read: false,
      created_at: new Date().toISOString(),
      actor: {
        id: 'u-2',
        username: 'fer_br',
        display_name: 'Fernando',
        avatar_url: null,
      },
    },
    {
      id: 'notif-2',
      type: 'friend_accepted',
      entity_id: 'friendship-2',
      is_read: false,
      created_at: new Date(Date.now() - 3600_000).toISOString(),
      actor: {
        id: 'u-3',
        username: 'fnx_br',
        display_name: 'Lincoln',
        avatar_url: null,
      },
    },
  ],
  page: 1,
  page_size: 20,
  total: 2,
  total_pages: 1,
  unread_count: 2,
};

function renderBell() {
  return render(
    <ToastProvider>
      <NotificationsBell />
      <ToastViewport />
    </ToastProvider>,
  );
}

describe('NotificationsBell popover & quick actions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows unread badge, accepts friend_request directly in popover and marks all as read', async () => {
    const user = userEvent.setup();

    const listSpy = vi
      .spyOn(notificationsService, 'listNotifications')
      .mockResolvedValue(SAMPLE_NOTIFICATIONS);

    const acceptSpy = vi.spyOn(friendsService, 'acceptRequest').mockResolvedValueOnce({
      friendship_id: 'friendship-1',
      status: 'accepted',
      message: 'Pedido de amizade aceito com sucesso.',
      user: {
        id: 'u-2',
        username: 'fer_br',
        display_name: 'Fernando',
        avatar_url: null,
      },
    });

    const markAllSpy = vi.spyOn(notificationsService, 'markAllAsRead').mockResolvedValueOnce({
      updated_count: 1,
      message: 'Todas as notificações foram marcadas como lidas.',
    });

    renderBell();

    await waitFor(() => {
      expect(screen.getByTestId('notifications-unread-badge')).toHaveTextContent('2');
    });

    // Open popover
    await user.click(screen.getByTestId('notifications-bell-button'));
    expect(screen.getByTestId('notifications-popover')).toBeInTheDocument();
    expect(screen.getByText(/enviou um pedido de amizade/i)).toBeInTheDocument();
    expect(screen.getByText(/aceitou seu pedido de amizade/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver perfil de @fnx_br' })).toHaveAttribute(
      'href',
      '/u/fnx_br',
    );

    // Accept friend request right inside notification popover
    await user.click(screen.getByRole('button', { name: 'ACEITAR' }));

    await waitFor(() => {
      expect(acceptSpy).toHaveBeenCalledWith('friendship-1');
    });

    expect(screen.getByText('Pedido aceito ✓')).toBeInTheDocument();
    expect(screen.getByTestId('notifications-unread-badge')).toHaveTextContent('1');

    // Mark all as read
    await user.click(screen.getByRole('button', { name: 'Marcar todas como lidas' }));

    await waitFor(() => {
      expect(markAllSpy).toHaveBeenCalledOnce();
    });

    expect(screen.queryByTestId('notifications-unread-badge')).not.toBeInTheDocument();
    expect(
      screen.getByText('Todas as notificações foram marcadas como lidas.'),
    ).toBeInTheDocument();

    // Window focus triggers revalidation
    const callCountBeforeFocus = listSpy.mock.calls.length;
    fireEvent.focus(window);
    await waitFor(() => {
      expect(listSpy.mock.calls.length).toBeGreaterThan(callCountBeforeFocus);
    });
  });

  it('declines friend_request inside popover and displays empty state when list is empty', async () => {
    const user = userEvent.setup();

    vi.spyOn(notificationsService, 'listNotifications').mockResolvedValueOnce({
      items: [SAMPLE_NOTIFICATIONS.items[0]!],
      page: 1,
      page_size: 20,
      total: 1,
      total_pages: 1,
      unread_count: 1,
    });

    const removeSpy = vi.spyOn(friendsService, 'removeFriendship').mockResolvedValueOnce(undefined);

    const { unmount } = renderBell();

    await waitFor(() => {
      expect(screen.getByTestId('notifications-unread-badge')).toHaveTextContent('1');
    });

    await user.click(screen.getByTestId('notifications-bell-button'));
    await user.click(screen.getByRole('button', { name: 'RECUSAR' }));

    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith('friendship-1');
    });
    expect(screen.getByText('Pedido recusado')).toBeInTheDocument();
    unmount();

    // Empty state
    vi.spyOn(notificationsService, 'listNotifications').mockResolvedValue({
      items: [],
      page: 1,
      page_size: 20,
      total: 0,
      total_pages: 1,
      unread_count: 0,
    });

    renderBell();
    await user.click(screen.getByTestId('notifications-bell-button'));

    await waitFor(() => {
      expect(screen.getByTestId('notifications-empty-state')).toBeInTheDocument();
    });
    expect(screen.getByText('NENHUMA NOTIFICAÇÃO')).toBeInTheDocument();
  });

  it('mounts popover in a solid bg-bg-surface document.body portal above dashboard SVG layers and closes on outside click or Escape', async () => {
    const user = userEvent.setup();
    vi.spyOn(notificationsService, 'listNotifications').mockResolvedValue(SAMPLE_NOTIFICATIONS);

    render(
      <ToastProvider>
        <div data-testid="outside-area">
          <NotificationsBell placement="right-end" variant="ghost" fullWidth />
        </div>
        <ToastViewport />
      </ToastProvider>,
    );

    const bellButton = screen.getByTestId('notifications-bell-button');
    expect(bellButton).toHaveClass(
      'w-full',
      'rounded-lg',
      'py-1.5',
      'border-transparent',
      'bg-transparent',
      'hover:bg-[#334B60]/70',
    );
    expect(bellButton).toHaveAttribute('aria-expanded', 'false');

    await user.click(bellButton);
    expect(bellButton).toHaveAttribute('aria-expanded', 'true');
    expect(bellButton).toHaveClass('border-transparent', 'bg-[#061C2C]/80', 'text-success');

    const popover = screen.getByTestId('notifications-popover');
    // Portaled directly to document.body above HeroPlayerBento SVG (z-20) and sidebar toggle (z-30), below toasts/modals (z-50)
    expect(popover.parentElement).toBe(document.body);
    expect(popover).toHaveClass('fixed', 'z-40', 'isolate', 'bg-bg-surface');
    expect(popover.className).not.toMatch(/backdrop-blur|bg-bg-surface\//);

    const heading = screen.getByRole('heading', { name: 'NOTIFICAÇÕES' });
    expect(heading).toHaveClass('font-display', 'text-display-md', 'leading-none', 'uppercase');
    expect(heading).not.toHaveClass('text-display-md/none');

    const triggerRectSpy = vi.spyOn(bellButton.parentElement!, 'getBoundingClientRect');
    const notificationList = screen.getByRole('list', { name: 'Lista de notificações' });
    fireEvent.scroll(notificationList);
    expect(triggerRectSpy).not.toHaveBeenCalled();
    triggerRectSpy.mockRestore();

    // Notification rows use clean compact cards with subtle borders and clear hover state
    const unreadRow = screen.getByTestId('notification-item-notif-1');
    expect(unreadRow).toHaveClass(
      'bg-bg-deep',
      'border-border-muted/55',
      'hover:bg-bg-elevated/50',
      'hover:border-border-muted',
    );
    expect(unreadRow.querySelector('[aria-label="Não lida"]')).toHaveClass(
      'h-2',
      'w-2',
      'rounded-full',
      'bg-success',
    );

    // Clicking inside the portaled popover keeps it open
    fireEvent.mouseDown(popover);
    expect(screen.getByTestId('notifications-popover')).toBeInTheDocument();

    // Clicking outside closes it
    fireEvent.mouseDown(screen.getByTestId('outside-area'));
    expect(screen.queryByTestId('notifications-popover')).not.toBeInTheDocument();
    expect(bellButton).toHaveAttribute('aria-expanded', 'false');

    // Reopen and close via Escape key
    await user.click(bellButton);
    expect(screen.getByTestId('notifications-popover')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('notifications-popover')).not.toBeInTheDocument();
  });

  it('computes safe bottom-up, right-start and mobile viewport coordinates for the popover', () => {
    const desktopPos = computePopoverPosition({
      triggerRect: { top: 24, bottom: 60, left: 192, right: 228 },
      placement: 'right-start',
      viewportWidth: 1440,
      viewportHeight: 900,
    });
    expect(desktopPos).toEqual({ top: 24, left: 248, width: 360, maxHeight: 876 });

    // Inside LiquidSidebar (240px wide): offsets cleanly +12px past the sidebar right border
    const sidebarAnchoredPos = computePopoverPosition({
      triggerRect: { top: 24, bottom: 60, left: 162, right: 198 },
      placement: 'right-start',
      viewportWidth: 1440,
      viewportHeight: 900,
      sidebarRight: 240,
    });
    expect(sidebarAnchoredPos).toEqual({ top: 24, left: 252, width: 360, maxHeight: 876 });

    // Bottom utility bar in expanded 240px sidebar: opens upward aligned to button bottom, +12px outside sidebar border
    const bottomSidebarPos = computePopoverPosition({
      triggerRect: { top: 700, bottom: 740, left: 16, right: 80 },
      placement: 'right-end',
      viewportWidth: 1440,
      viewportHeight: 900,
      sidebarRight: 240,
      popoverHeight: 320,
    });
    expect(bottomSidebarPos).toEqual({
      top: 420,
      left: 252,
      width: 360,
      maxHeight: 876,
    });

    // Collapsed 76px sidebar near bottom of short viewport: clamps top >= 12px safely
    const shortViewportPos = computePopoverPosition({
      triggerRect: { top: 310, bottom: 350, left: 18, right: 58 },
      placement: 'right-end',
      viewportWidth: 1280,
      viewportHeight: 400,
      sidebarRight: 76,
      popoverHeight: 420,
    });
    expect(shortViewportPos).toEqual({
      top: 12,
      left: 88,
      width: 360,
      maxHeight: 376,
    });

    // Mobile header bottom-right placement stays inside viewport horizontal margins
    const mobilePos = computePopoverPosition({
      triggerRect: { top: 10, bottom: 46, left: 280, right: 316 },
      placement: 'bottom-right',
      viewportWidth: 390,
      viewportHeight: 844,
      popoverHeight: 360,
    });
    expect(mobilePos).toEqual({
      top: 54,
      left: 12,
      width: 360,
      maxHeight: 820,
    });
  });

  it('anchors the unread badge to the tight bell icon wrapper in both fullWidth and compact modes', async () => {
    vi.spyOn(notificationsService, 'listNotifications').mockResolvedValue(SAMPLE_NOTIFICATIONS);

    const { rerender } = render(
      <ToastProvider>
        <NotificationsBell placement="right-end" variant="ghost" fullWidth />
        <ToastViewport />
      </ToastProvider>,
    );

    const badge = await screen.findByTestId('notifications-unread-badge');
    const bellButton = screen.getByTestId('notifications-bell-button');
    const iconWrapper = screen.getByTestId('notifications-bell-icon-wrapper');

    expect(iconWrapper).toHaveClass('relative', 'inline-flex', 'items-center', 'justify-center');
    expect(badge.parentElement).toBe(iconWrapper);
    expect(badge.parentElement).not.toBe(bellButton);
    expect(iconWrapper.querySelector('svg')).toBeInTheDocument();
    expect(badge).toHaveClass('-top-1.5', '-right-1.5', 'bg-danger');

    rerender(
      <ToastProvider>
        <NotificationsBell placement="right-end" variant="ghost" compact />
        <ToastViewport />
      </ToastProvider>,
    );

    const compactButton = screen.getByTestId('notifications-bell-button');
    const compactWrapper = screen.getByTestId('notifications-bell-icon-wrapper');
    const compactBadge = screen.getByTestId('notifications-unread-badge');

    expect(compactButton).toHaveClass('h-10', 'w-10', 'rounded-full');
    expect(compactBadge.parentElement).toBe(compactWrapper);
    expect(compactBadge.parentElement).not.toBe(compactButton);
    expect(compactBadge).toHaveClass('-top-1.5', '-right-1.5', 'bg-danger');
  });
});
