import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FriendsPage from '@/app/friends/page';
import { resolveDisplayInviteUrl } from '@/components/friends/FriendsInviteBanner';
import { AppProviders } from '@/components/providers/AppProviders';
import { clearAccessToken } from '@/lib/api-client';
import { friendsService } from '@/services/friends-service';
import { invitesService } from '@/services/invites-service';
import { notificationsService } from '@/services/notifications-service';
import type { User } from '@/types/api';

const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
  useSearchParams: () => new URLSearchParams(),
}));

const LOGGED_USER: User = {
  id: 'u1',
  username: 'fallen_br',
  email: 'gabriel@clipai.com.br',
  display_name: 'Gabriel Toledo',
  avatar_url: null,
  is_email_verified: true,
  is_2fa_enabled: false,
};

describe('FriendsPage (/friends)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    clearAccessToken();
    pushMock.mockReset();
    replaceMock.mockReset();

    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ access_token: 'friends_jwt', token_type: 'bearer', expires_in: 900 }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(LOGGED_USER), { status: 200 }));

    vi.spyOn(notificationsService, 'listNotifications').mockResolvedValue({
      items: [],
      page: 1,
      page_size: 20,
      total: 0,
      total_pages: 1,
      unread_count: 0,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
  });

  it('renders mobile-first compact tabs, invite banner with expandable details, friend actions and dock spacing', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const expectedInviteUrl = `${window.location.origin}/invite/xK9mP2qR7zAb`;

    vi.spyOn(invitesService, 'getMyInvite').mockResolvedValue({
      invite_code: 'xK9mP2qR7zAb',
      invite_url: 'https://stale-api-host.example/invite/xK9mP2qR7zAb',
    });

    vi.spyOn(friendsService, 'listFriends').mockResolvedValue({
      items: [
        {
          friendship_id: 'f-1',
          since: '2026-11-20T12:00:00Z',
          user: {
            id: 'u-fer',
            username: 'fer_br',
            display_name: 'Fernando Alvarenga',
            avatar_url: null,
            discord_linked: true,
            discord_username: 'fer_god',
          },
        },
      ],
      page: 1,
      page_size: 50,
      total: 1,
      total_pages: 1,
    });

    vi.spyOn(friendsService, 'listRequests').mockResolvedValue({
      received: [
        {
          friendship_id: 'f-req-in',
          direction: 'received',
          created_at: '2026-11-27T14:00:00Z',
          user: {
            id: 'u-taco',
            username: 'taco_br',
            display_name: 'Epitácio',
            avatar_url: null,
            discord_linked: false,
            discord_username: null,
          },
        },
      ],
      sent: [
        {
          friendship_id: 'f-req-out',
          direction: 'sent',
          created_at: '2026-11-27T14:10:00Z',
          user: {
            id: 'u-boltz',
            username: 'boltz_br',
            display_name: 'Ricardo',
            avatar_url: null,
            discord_linked: false,
            discord_username: null,
          },
        },
      ],
    });

    const removeSpy = vi.spyOn(friendsService, 'removeFriendship').mockResolvedValue(undefined);

    const searchSpy = vi.spyOn(friendsService, 'searchUsers').mockResolvedValue({
      items: [
        {
          id: 'u-kscerato',
          username: 'kscerato',
          display_name: 'Kaike Cerato',
          avatar_url: null,
          discord_linked: true,
          discord_username: 'ksc_disc',
          friendship_status: 'none',
          friendship_id: null,
        },
      ],
      page: 1,
      page_size: 20,
      total: 1,
      total_pages: 1,
    });

    const sendSpy = vi.spyOn(friendsService, 'sendRequest').mockResolvedValue({
      friendship_id: 'f-new',
      status: 'pending',
      auto_accepted: false,
      message: 'Pedido de amizade enviado com sucesso.',
      user: {
        id: 'u-kscerato',
        username: 'kscerato',
        display_name: 'Kaike Cerato',
        avatar_url: null,
      },
    });

    const acceptSpy = vi.spyOn(friendsService, 'acceptRequest').mockResolvedValue({
      friendship_id: 'f-req-in',
      status: 'accepted',
      message: 'Pedido de amizade aceito com sucesso.',
      user: {
        id: 'u-taco',
        username: 'taco_br',
        display_name: 'Epitácio',
        avatar_url: null,
      },
    });

    render(
      <AppProviders>
        <FriendsPage />
      </AppProviders>,
    );

    // Wait for invite card & friends list
    await waitFor(() => {
      expect(screen.getByTestId('personal-invite-url')).toHaveTextContent(expectedInviteUrl);
    });

    // Bottom padding reserves room for MobileFloatingDock
    expect(screen.getByTestId('friends-main-content')).toHaveClass('pb-28', 'md:pb-10');

    // Horizontal segmented 3-column tab bar with active success border and accessible roles
    const tabBar = screen.getByTestId('friends-tab-bar');
    expect(tabBar).toHaveAttribute('role', 'tablist');
    expect(tabBar).toHaveClass('grid', 'grid-cols-3');

    const friendsTab = screen.getByTestId('friends-tab-friends');
    const requestsTab = screen.getByTestId('friends-tab-requests');
    const searchTab = screen.getByTestId('friends-tab-search');

    expect(friendsTab).toHaveAttribute('aria-selected', 'true');
    expect(friendsTab).toHaveClass('min-h-[40px]', 'border-success');
    expect(friendsTab).toHaveTextContent('Amigos');
    expect(friendsTab).toHaveTextContent('Meus Amigos');
    expect(friendsTab).toHaveTextContent('1');

    expect(requestsTab).toHaveAttribute('aria-selected', 'false');
    expect(requestsTab).toHaveClass('min-h-[40px]');
    expect(requestsTab).toHaveTextContent('Pendentes');
    expect(requestsTab).toHaveTextContent('2');

    expect(searchTab).toHaveAttribute('aria-selected', 'false');
    expect(searchTab).toHaveClass('min-h-[40px]');
    expect(searchTab).toHaveTextContent('Buscar');

    // Compact mobile invite banner: copy directly + expand/collapse details
    expect(screen.queryByTestId('mobile-invite-details')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mostrar detalhes do convite' }));
    expect(screen.getByTestId('mobile-invite-details')).toHaveTextContent(expectedInviteUrl);
    await user.click(screen.getByRole('button', { name: 'Ocultar detalhes do convite' }));
    expect(screen.queryByTestId('mobile-invite-details')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('copy-invite-link-btn'));
    expect(writeTextMock).toHaveBeenCalledWith(expectedInviteUrl);
    expect(screen.getByText('Link copiado! Mande na call ou DM do Discord.')).toBeInTheDocument();

    // Friend card identity, profile link, and two-step removal (cancel then confirm)
    const friendCard = screen.getByTestId('friend-card-fer_br');
    expect(friendCard).toBeInTheDocument();
    expect(screen.getByTestId('discord-badge')).toHaveTextContent('@fer_god');

    const profileLink = screen.getByRole('link', { name: 'Ver perfil' });
    expect(profileLink).toHaveAttribute('href', '/u/fer_br');
    expect(profileLink).toHaveClass('min-h-[36px]');

    const removeBtn = screen.getByRole('button', { name: 'Desfazer amizade com @fer_br' });
    expect(removeBtn).toHaveClass('min-h-[36px]');
    await user.click(removeBtn);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(
      screen.getByRole('button', { name: 'Desfazer amizade com @fer_br' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Desfazer amizade com @fer_br' }));
    await user.click(screen.getByRole('button', { name: 'CONFIRMAR' }));
    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith('f-1');
    });
    expect(screen.getByTestId('friends-empty-state')).toBeInTheDocument();

    // Switch to Pedidos Pendentes tab
    await user.click(requestsTab);
    expect(requestsTab).toHaveAttribute('aria-selected', 'true');
    expect(friendsTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByTestId('received-request-taco_br')).toBeInTheDocument();
    expect(screen.getByTestId('sent-request-boltz_br')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ACEITAR' }));
    await waitFor(() => {
      expect(acceptSpy).toHaveBeenCalledWith('f-req-in');
    });

    // Switch to Buscar Pessoas tab
    await user.click(searchTab);
    expect(searchTab).toHaveAttribute('aria-selected', 'true');
    const searchInput = screen.getByLabelText('Buscar jogadores');
    await user.type(searchInput, 'ksc');

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith({ q: 'ksc', page: 1, page_size: 20 });
    });

    expect(await screen.findByTestId('search-result-kscerato')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ ADICIONAR AMIGO' }));
    await waitFor(() => {
      expect(sendSpy).toHaveBeenCalledWith('u-kscerato');
    });
    expect(await screen.findByRole('button', { name: 'Cancelar pedido' })).toBeInTheDocument();

    // Switch back to Amigos tab after reload
    await user.click(friendsTab);
    expect(friendsTab).toHaveAttribute('aria-selected', 'true');
  });

  it('handles invite load error with retry and clipboard write failure gracefully', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockRejectedValue(new Error('Clipboard denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const inviteSpy = vi
      .spyOn(invitesService, 'getMyInvite')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        invite_code: 'fallbackCode99',
        invite_url: '',
      });

    vi.spyOn(friendsService, 'listFriends').mockResolvedValue({
      items: [],
      page: 1,
      page_size: 50,
      total: 0,
      total_pages: 1,
    });

    vi.spyOn(friendsService, 'listRequests').mockResolvedValue({
      received: [],
      sent: [],
    });

    render(
      <AppProviders>
        <FriendsPage />
      </AppProviders>,
    );

    const retryBtn = await screen.findByRole('button', { name: 'Tentar novamente' });
    await user.click(retryBtn);

    await waitFor(() => {
      expect(inviteSpy).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId('personal-invite-url')).toHaveTextContent(
        `${window.location.origin}/invite/fallbackCode99`,
      );
    });

    await user.click(screen.getByTestId('copy-invite-link-btn'));
    expect(
      await screen.findByText('Não foi possível copiar o link de convite automaticamente.'),
    ).toBeInTheDocument();

    // Empty friends list CTA switches to Buscar tab
    await user.click(screen.getByRole('button', { name: 'BUSCAR PESSOAS' }));
    expect(screen.getByTestId('friends-tab-search')).toHaveAttribute('aria-selected', 'true');
  });
});

describe('resolveDisplayInviteUrl', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prioritizes window.location.origin over invite.invite_url', () => {
    expect(
      resolveDisplayInviteUrl({
        invite_code: 'xK9mP2qR7zAb',
        invite_url: 'https://stale-api-host.example/invite/xK9mP2qR7zAb',
      }),
    ).toBe(`${window.location.origin}/invite/xK9mP2qR7zAb`);
  });

  it('falls back to trimmed invite.invite_url when window is undefined', () => {
    vi.stubGlobal('window', undefined);

    expect(
      resolveDisplayInviteUrl({
        invite_code: 'xK9mP2qR7zAb',
        invite_url: '  https://clipai.com.br/invite/xK9mP2qR7zAb  ',
      }),
    ).toBe('https://clipai.com.br/invite/xK9mP2qR7zAb');
  });

  it('falls back to relative path when window is undefined and invite_url is empty', () => {
    vi.stubGlobal('window', undefined);

    expect(
      resolveDisplayInviteUrl({
        invite_code: 'xK9mP2qR7zAb',
        invite_url: '',
      }),
    ).toBe('/invite/xK9mP2qR7zAb');
  });
});
