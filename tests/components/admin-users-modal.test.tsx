import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AdminUsersPage from '@/app/admin/users/page';
import { AdminUserMetricsModal } from '@/components/admin/AdminUserMetricsModal';
import { ToastViewport } from '@/components/ui/Toast';
import { ToastProvider } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import type { AdminUserItem, AdminUserMetricsResponse, AdminUserReportItem } from '@/types/api';

const USER_ONE: AdminUserItem = {
  id: 'u-1',
  username: 'player_one',
  email: 'player1@clipai.com.br',
  display_name: 'Player One',
  avatar_url: null,
  is_active: true,
  is_email_verified: true,
  is_2fa_enabled: false,
  is_admin: false,
  discord_linked: true,
  discord_username: 'player_one',
  clips_count: 14,
  reports_count: 2,
  created_at: '2026-11-01T10:00:00Z',
};

const USER_TWO: AdminUserItem = {
  id: 'u-2',
  username: 'second_player',
  email: 'second@clipai.com.br',
  display_name: 'Second Player',
  avatar_url: null,
  is_active: false,
  is_email_verified: true,
  is_2fa_enabled: true,
  is_admin: true,
  discord_linked: false,
  discord_username: null,
  clips_count: 3,
  reports_count: 0,
  created_at: '2026-10-15T12:00:00Z',
};

const MOCK_METRICS: AdminUserMetricsResponse = {
  user_id: 'u-1',
  username: 'player_one',
  clips_count: 14,
  total_views: 3420,
  total_likes: 510,
  total_favorites: 88,
  collections_count: 4,
  friends_count: 9,
  total_storage_bytes: 524_288_000,
  reports_made_count: 3,
  reports_received_count: 2,
  reports_received_pending_count: 1,
};

const RECEIVED_REPORT: AdminUserReportItem = {
  id: 'rep-rec-1',
  clip_id: 'clip-1',
  clip_title_snapshot: 'Ace na Inferno',
  clip_slug_snapshot: 'ace-inferno',
  reason: 'hate_speech',
  description: 'Comentário ofensivo no chat.',
  status: 'pending',
  created_at: '2026-12-10T18:00:00Z',
  clip: {
    id: 'clip-1',
    slug: 'ace-inferno',
    title: 'Ace na Inferno',
    video_url: 'https://cdn.clipai.com.br/v.mp4',
    thumbnail_url: null,
    privacy: 'public',
    author: {
      id: 'u-1',
      username: 'player_one',
      display_name: 'Player One',
      avatar_url: null,
    },
  },
  reporter: {
    id: 'u-9',
    username: 'denunciante_x',
    display_name: 'Denunciante X',
    avatar_url: null,
  },
};

const MADE_REPORT: AdminUserReportItem = {
  id: 'rep-made-1',
  clip_id: null,
  clip_title_snapshot: 'Clipe removido',
  clip_slug_snapshot: 'clipe-removido',
  reason: 'spam',
  description: null,
  status: 'dismissed',
  created_at: '2026-12-09T14:30:00Z',
  clip: null,
  clip_author: {
    id: 'u-8',
    username: 'spammer_br',
    display_name: 'Spammer BR',
    avatar_url: null,
  },
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AdminUsersPage & AdminUserMetricsModal', () => {
  it('supports debounced search, pagination, and 403 error retry on users list', async () => {
    const user = userEvent.setup();
    const listUsersSpy = vi
      .spyOn(adminService, 'listUsers')
      .mockRejectedValueOnce(
        new ApiClientError({
          status: 403,
          code: 'FORBIDDEN',
          message: 'Acesso restrito a administradores.',
        }),
      )
      .mockResolvedValueOnce({
        items: [USER_ONE],
        page: 1,
        page_size: 20,
        total: 25,
        total_pages: 2,
      })
      .mockResolvedValueOnce({
        items: [USER_TWO],
        page: 2,
        page_size: 20,
        total: 25,
        total_pages: 2,
      })
      .mockResolvedValueOnce({
        items: [USER_ONE],
        page: 1,
        page_size: 20,
        total: 1,
        total_pages: 1,
      });

    render(
      <ToastProvider>
        <AdminUsersPage />
        <ToastViewport />
      </ToastProvider>,
    );

    expect(screen.getByText('PAINEL ADMIN • USUÁRIOS')).toBeInTheDocument();

    // 403 error state + retry
    await waitFor(() => {
      expect(screen.getByTestId('admin-users-error')).toHaveTextContent(
        'Acesso restrito a administradores.',
      );
    });
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await waitFor(() => {
      expect(screen.getByTestId('admin-user-row-u-1')).toBeInTheDocument();
    });
    expect(screen.getByTestId('admin-users-pagination')).toHaveTextContent('Página 1 de 2');

    // Navigate to page 2
    await user.click(screen.getByRole('button', { name: 'Próxima página de usuários' }));
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-row-u-2')).toBeInTheDocument();
    });
    expect(listUsersSpy).toHaveBeenLastCalledWith({
      q: undefined,
      is_active: undefined,
      page: 2,
      page_size: 20,
    });

    // Debounced search resets page to 1
    await user.type(screen.getByLabelText(/Buscar usuários/i), 'player_one');
    await waitFor(() => {
      expect(listUsersSpy).toHaveBeenLastCalledWith({
        q: 'player_one',
        is_active: undefined,
        page: 1,
        page_size: 20,
      });
    });
  });

  it('loads metrics on demand, lazily fetches received/made reports with in-memory cache, and supports pagination & close paths', async () => {
    const user = userEvent.setup();
    vi.spyOn(adminService, 'listUsers').mockResolvedValue({
      items: [USER_ONE],
      page: 1,
      page_size: 20,
      total: 1,
      total_pages: 1,
    });
    const metricsSpy = vi.spyOn(adminService, 'getUserMetrics').mockResolvedValue(MOCK_METRICS);
    const reportsSpy = vi
      .spyOn(adminService, 'listUserReports')
      .mockImplementation(async (_userId, params) => {
        if (params.direction === 'received' && (params.page ?? 1) === 1) {
          return {
            items: [RECEIVED_REPORT],
            page: 1,
            page_size: 10,
            total: 12,
            total_pages: 2,
          };
        }
        if (params.direction === 'received' && params.page === 2) {
          return {
            items: [
              {
                ...RECEIVED_REPORT,
                id: 'rep-rec-2',
                clip_title_snapshot: 'Página 2 Clipe',
                clip: null,
              },
            ],
            page: 2,
            page_size: 10,
            total: 12,
            total_pages: 2,
          };
        }
        return {
          items: [MADE_REPORT],
          page: 1,
          page_size: 10,
          total: 1,
          total_pages: 1,
        };
      });

    render(
      <ToastProvider>
        <AdminUsersPage />
        <ToastViewport />
      </ToastProvider>,
    );

    const avatarBtn = await screen.findByRole('button', {
      name: 'Ver métricas e denúncias de @player_one',
    });
    expect(metricsSpy).not.toHaveBeenCalled();

    // Open modal -> fetches metrics ONLY (not reports)
    await user.click(avatarBtn);
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-metrics-grid')).toBeInTheDocument();
    });
    expect(metricsSpy).toHaveBeenCalledTimes(1);
    expect(metricsSpy).toHaveBeenCalledWith('u-1');
    expect(reportsSpy).not.toHaveBeenCalled();

    expect(screen.getByTestId('admin-user-metric-reports_made_count')).toHaveTextContent('3');
    expect(screen.getByTestId('admin-user-metric-reports_received_count')).toHaveTextContent('2');
    expect(
      screen.getByTestId('admin-user-metric-reports_received_pending_count'),
    ).toHaveTextContent('1');
    expect(screen.getByTestId('admin-user-tab-received-badge')).toHaveTextContent('2');
    expect(screen.getByTestId('admin-user-tab-made-badge')).toHaveTextContent('3');

    // Switch to Recebidas -> fetches page 1 lazily
    await user.click(screen.getByTestId('admin-user-tab-received'));
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-report-item-rep-rec-1')).toBeInTheDocument();
    });
    expect(reportsSpy).toHaveBeenCalledTimes(1);
    expect(reportsSpy).toHaveBeenCalledWith('u-1', {
      direction: 'received',
      page: 1,
      page_size: 10,
    });
    expect(screen.getByText('Discurso de ódio')).toBeInTheDocument();
    expect(screen.getByText('Pendente')).toBeInTheDocument();
    expect(screen.getByText('@denunciante_x')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ace na Inferno' })).toHaveAttribute(
      'href',
      '/c/ace-inferno',
    );

    // Go to page 2 of Recebidas
    await user.click(screen.getByRole('button', { name: 'Próxima página de denúncias' }));
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-report-item-rep-rec-2')).toBeInTheDocument();
    });
    expect(reportsSpy).toHaveBeenCalledTimes(2);

    // Go back to page 1 of Recebidas -> served from cache!
    await user.click(screen.getByRole('button', { name: 'Página anterior de denúncias' }));
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-report-item-rep-rec-1')).toBeInTheDocument();
    });
    expect(reportsSpy).toHaveBeenCalledTimes(2);

    // Switch to Feitas -> fetches lazily
    await user.click(screen.getByTestId('admin-user-tab-made'));
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-report-item-rep-made-1')).toBeInTheDocument();
    });
    expect(reportsSpy).toHaveBeenCalledTimes(3);
    expect(reportsSpy).toHaveBeenLastCalledWith('u-1', {
      direction: 'made',
      page: 1,
      page_size: 10,
    });
    expect(screen.getByText('Dispensada')).toBeInTheDocument();
    expect(screen.getByText('Spam')).toBeInTheDocument();
    expect(screen.getByText('Clipe excluído')).toBeInTheDocument();
    expect(screen.getByText('@spammer_br')).toBeInTheDocument();

    // Switch back to Recebidas and Métricas -> served from cache (no extra calls)
    await user.click(screen.getByTestId('admin-user-tab-received'));
    expect(screen.getByTestId('admin-user-report-item-rep-rec-1')).toBeInTheDocument();
    await user.click(screen.getByTestId('admin-user-tab-metrics'));
    expect(screen.getByTestId('admin-user-metrics-grid')).toBeInTheDocument();
    expect(metricsSpy).toHaveBeenCalledTimes(1);
    expect(reportsSpy).toHaveBeenCalledTimes(3);

    // Close via Escape
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('admin-user-metrics-modal')).not.toBeInTheDocument();
  });

  it('handles empty reports state and retry on metrics/reports errors', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const metricsSpy = vi
      .spyOn(adminService, 'getUserMetrics')
      .mockRejectedValueOnce(new Error('Falha de rede'))
      .mockResolvedValueOnce({
        reports_made_count: 0,
        reports_received_count: 0,
        reports_received_pending_count: 0,
      });

    const reportsSpy = vi
      .spyOn(adminService, 'listUserReports')
      .mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro ao buscar recebidas.',
        }),
      )
      .mockResolvedValueOnce({
        items: [],
        page: 1,
        page_size: 10,
        total: 0,
        total_pages: 1,
      });

    render(<AdminUserMetricsModal user={USER_TWO} isOpen onClose={onClose} />);

    // Admin badge & suspended badge rendered in header
    expect(screen.getByText('ADMIN')).toBeInTheDocument();
    expect(screen.getByText('Suspenso')).toBeInTheDocument();

    // Metrics error + retry
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-metrics-error')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-metrics-grid')).toBeInTheDocument();
    });
    expect(metricsSpy).toHaveBeenCalledTimes(2);
    // Fallback clips_count from user item
    expect(screen.getByTestId('admin-user-metric-clips_count')).toHaveTextContent('3');

    // Recebidas error + retry -> empty state
    await user.click(screen.getByTestId('admin-user-tab-received'));
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-reports-error-received')).toHaveTextContent(
        'Erro ao buscar recebidas.',
      );
    });
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-reports-empty-received')).toHaveTextContent(
        'Nenhuma denúncia recebida por este usuário.',
      );
    });
    expect(reportsSpy).toHaveBeenCalledTimes(2);

    // Close via backdrop and X button
    await user.click(screen.getByTestId('admin-user-metrics-modal-backdrop'));
    await user.click(screen.getByTestId('admin-user-metrics-modal-close'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
