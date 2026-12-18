import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminIndexPage from '@/app/admin/page';
import { AdminAnalyticsView } from '@/components/admin/AdminAnalyticsView';
import { AdminDashboardView } from '@/components/admin/AdminDashboardView';
import { AdminModerationView } from '@/components/admin/AdminModerationView';
import { AdminWorkspaceShell } from '@/components/admin/AdminWorkspaceShell';
import { LiquidSidebar, type DashboardSection } from '@/components/dashboard/LiquidSidebar';
import { ToastViewport } from '@/components/ui/Toast';
import { AdminStepUpProvider } from '@/contexts/admin-step-up-context';
import { ToastProvider } from '@/contexts/toast-context';
import { ApiClientError, clearAdminStepUpSession } from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import type {
  AdminAnalyticsResponse,
  AdminClipItem,
  AdminOverviewResponse,
  AdminReportItem,
  AdminUserItem,
  User,
} from '@/types/api';

const pushMock = vi.fn();
const replaceMock = vi.fn();
let mockPathname = '/admin/dashboard';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
  usePathname: () => mockPathname,
}));

const mockAuthState: {
  user: User | null;
  isLoading: boolean;
  logout: ReturnType<typeof vi.fn>;
} = {
  user: null,
  isLoading: false,
  logout: vi.fn().mockResolvedValue(undefined),
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockAuthState.user,
    isAuthenticated: Boolean(mockAuthState.user),
    isLoading: mockAuthState.isLoading,
    logout: mockAuthState.logout,
  }),
}));

const ADMIN_USER: User = {
  id: 'admin-1',
  username: 'mod_chief',
  email: 'admin@clipai.com.br',
  display_name: 'Admin Clipai',
  avatar_url: null,
  is_email_verified: true,
  is_2fa_enabled: true,
  is_admin: true,
};

const REGULAR_USER: User = {
  id: 'user-1',
  username: 'fallen_br',
  email: 'fallen@clipai.com.br',
  display_name: 'FalleN',
  avatar_url: null,
  is_email_verified: true,
  is_2fa_enabled: false,
  is_admin: false,
};

// Fixtures espelhando 100% os schemas Pydantic de clipai-api/app/schemas/admin.py
const MOCK_OVERVIEW: AdminOverviewResponse = {
  users: {
    total: 1240,
    active: 1228,
    suspended: 12,
    verified: 1105,
    with_2fa: 280,
    with_discord: 640,
    new_last_24h: 18,
  },
  clips: {
    total: 4520,
    ready: 4480,
    pending_upload: 12,
    failed: 28,
    new_last_24h: 65,
    total_storage_bytes: 162_135_015_424,
  },
  moderation: {
    pending_reports_count: 7,
  },
  system: {
    api_status: 'ok',
    database: 'connected',
  },
};

const MOCK_ANALYTICS: AdminAnalyticsResponse = {
  period: '30d',
  summary: {
    new_users: 312,
    new_clips: 1084,
    total_views: 48920,
    total_likes: 6210,
    total_favorites: 1490,
    avg_retention_pct: 71.4,
    completion_rate_pct: 54.8,
  },
  daily_series: [
    { date: '2026-12-01', new_users: 14, new_clips: 42, views: 1840 },
    { date: '2026-12-02', new_users: 19, new_clips: 50, views: 2120 },
  ],
  by_game: [
    {
      game_id: 'g-cs2',
      game_name: 'Counter-Strike 2',
      clips_count: 480,
      total_views: 22100,
      avg_retention_pct: 74.2,
    },
    {
      game_id: null,
      game_name: 'Sem jogo',
      clips_count: 12,
      total_views: 300,
      avg_retention_pct: 61.0,
    },
  ],
  top_creators: [
    {
      user_id: 'u1',
      username: 'fallen_br',
      display_name: 'FalleN',
      avatar_url: null,
      clips_count: 42,
      total_views: 8420,
      total_likes: 1120,
    },
    {
      user_id: 'u2',
      username: 'aspas_br',
      display_name: 'aspas',
      avatar_url: null,
      clips_count: 30,
      total_views: 7100,
      total_likes: 980,
    },
  ],
};

const MOCK_PENDING_REPORT: AdminReportItem = {
  id: 'rep-1',
  clip_id: 'clip-1',
  clip_title_snapshot: 'Clutch suspeito na Mirage',
  clip_slug_snapshot: 'clutch-mirage',
  reason: 'inappropriate_content',
  description: 'Conteúdo impróprio no meio da jogada.',
  status: 'pending',
  resolution_note: null,
  resolved_at: null,
  created_at: '2026-12-03T12:00:00Z',
  updated_at: '2026-12-03T12:00:00Z',
  clip: {
    id: 'clip-1',
    slug: 'clutch-mirage',
    title: 'Clutch suspeito na Mirage',
    video_url: 'https://cdn.clipai.com.br/video.mp4',
    thumbnail_url: 'https://cdn.clipai.com.br/thumb.webp',
    privacy: 'public',
    author: {
      id: 'u-author',
      username: 'autor_br',
      display_name: 'Autor BR',
      avatar_url: null,
    },
  },
  reporter: {
    id: 'u-rep',
    username: 'denunciante_br',
    display_name: 'Denunciante',
    avatar_url: null,
  },
  reviewed_by: null,
};

const MOCK_DELETED_CLIP_REPORT: AdminReportItem = {
  id: 'rep-2',
  clip_id: null,
  clip_title_snapshot: 'Clipe já removido',
  clip_slug_snapshot: 'clipe-removido',
  reason: 'spam',
  description: 'Clipe duplicado várias vezes.',
  status: 'resolved',
  resolution_note: 'Removido pela moderação.',
  resolved_at: '2026-12-03T13:00:00Z',
  created_at: '2026-12-03T12:05:00Z',
  updated_at: '2026-12-03T13:00:00Z',
  clip: null,
  reporter: {
    id: 'u-rep',
    username: 'denunciante_br',
    display_name: 'Denunciante',
    avatar_url: null,
  },
  reviewed_by: {
    id: 'admin-1',
    username: 'mod_chief',
    display_name: 'Admin Clipai',
    avatar_url: null,
  },
};

const MOCK_ADMIN_CLIP: AdminClipItem = {
  id: 'clip-1',
  slug: 'clutch-mirage',
  title: 'Clutch suspeito na Mirage',
  status: 'ready',
  privacy: 'public',
  video_url: 'https://cdn.clipai.com.br/video.mp4',
  thumbnail_url: 'https://cdn.clipai.com.br/thumb.webp',
  file_size_bytes: 48_234_496,
  duration_seconds: 34.5,
  views_count: 250,
  likes_count: 40,
  favorites_count: 12,
  pending_reports_count: 2,
  author: {
    id: 'u2',
    username: 'autor_br',
    display_name: 'Autor BR',
    avatar_url: null,
  },
  game: { id: 'g-cs2', name: 'Counter-Strike 2', slug: 'counter-strike-2' },
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:05:00Z',
};

const MOCK_ADMIN_USERS: AdminUserItem[] = [
  {
    id: 'u-regular',
    username: 'player_one',
    email: 'player1@clipai.com.br',
    display_name: 'Player One',
    avatar_url: null,
    is_active: true,
    is_email_verified: true,
    is_2fa_enabled: false,
    is_admin: false,
    discord_linked: true,
    discord_username: 'player_one#0001',
    clips_count: 14,
    reports_count: 1,
    created_at: '2026-11-01T10:00:00Z',
  },
  {
    id: 'u-admin',
    username: 'mod_chief',
    email: 'admin@clipai.com.br',
    display_name: 'Admin Clipai',
    avatar_url: null,
    is_active: true,
    is_email_verified: true,
    is_2fa_enabled: true,
    is_admin: true,
    discord_linked: false,
    discord_username: null,
    clips_count: 3,
    reports_count: 0,
    created_at: '2026-10-01T10:00:00Z',
  },
];

beforeEach(() => {
  pushMock.mockReset();
  replaceMock.mockReset();
  mockPathname = '/admin/dashboard';
  mockAuthState.user = ADMIN_USER;
  mockAuthState.isLoading = false;
  mockAuthState.logout.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  clearAdminStepUpSession();
  vi.restoreAllMocks();
});

describe('Admin Sidebar Navigation & Route Protection', () => {
  it('hides Admin shortcut for non-admin users and displays compact user-side shield icon for admins without sidebar accordion', () => {
    const onSelectSection = vi.fn();

    const { rerender } = render(
      <LiquidSidebar
        activeSection="home"
        onSelectSection={onSelectSection}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        user={REGULAR_USER}
        isLoggingOut={false}
        onLogout={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('sidebar-admin-shortcut')).not.toBeInTheDocument();
    expect(screen.queryByTestId('mobile-admin-trigger')).not.toBeInTheDocument();
    expect(screen.queryByTestId('sidebar-admin-trigger')).not.toBeInTheDocument();
    expect(screen.queryByTestId('sidebar-admin-subtabs')).not.toBeInTheDocument();

    rerender(
      <LiquidSidebar
        activeSection="home"
        onSelectSection={onSelectSection}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        user={ADMIN_USER}
        isLoggingOut={false}
        onLogout={vi.fn()}
      />,
    );

    const desktopShortcut = screen.getByTestId('sidebar-admin-shortcut');
    expect(desktopShortcut).toBeInTheDocument();
    expect(desktopShortcut.tagName).toBe('BUTTON');
    expect(desktopShortcut).toHaveAttribute('type', 'button');
    expect(desktopShortcut).toHaveAttribute('aria-label', 'Painel Admin');
    expect(desktopShortcut).toHaveAttribute('title', 'Painel Admin');
    expect(desktopShortcut).not.toHaveAttribute('aria-current');
    expect(desktopShortcut).toHaveClass('h-9', 'w-9', 'border-0', 'text-[#2EB886]');
    expect(desktopShortcut.querySelector('svg')).toHaveClass('h-5', 'w-5', 'shrink-0');
    expect(within(desktopShortcut).getByRole('tooltip')).toHaveTextContent('Painel Admin');

    const mobileShortcut = screen.getByTestId('mobile-admin-trigger');
    expect(mobileShortcut).toBeInTheDocument();
    expect(mobileShortcut.tagName).toBe('BUTTON');
    expect(mobileShortcut).toHaveAttribute('type', 'button');
    expect(mobileShortcut).toHaveAttribute('aria-label', 'Painel Admin');

    expect(screen.queryByTestId('sidebar-admin-trigger')).not.toBeInTheDocument();
    expect(screen.queryByTestId('sidebar-admin-subtabs')).not.toBeInTheDocument();

    // Active /admin/* state highlights the shortcut icon in #2EB886 on expanded and collapsed sidebar
    rerender(
      <LiquidSidebar
        activeSection={'admin_analytics' as DashboardSection}
        onSelectSection={onSelectSection}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        user={ADMIN_USER}
        isLoggingOut={false}
        onLogout={vi.fn()}
      />,
    );

    const activeExpandedShortcut = screen.getByTestId('sidebar-admin-shortcut');
    expect(activeExpandedShortcut).toHaveAttribute('aria-current', 'page');
    expect(activeExpandedShortcut).toHaveClass('border-0', 'bg-transparent', 'text-[#2EB886]');
    expect(activeExpandedShortcut).not.toHaveClass('border', 'bg-[#2EB886]/15');

    rerender(
      <LiquidSidebar
        activeSection={'admin_analytics' as DashboardSection}
        onSelectSection={onSelectSection}
        isCollapsed
        onToggleCollapse={vi.fn()}
        user={ADMIN_USER}
        isLoggingOut={false}
        onLogout={vi.fn()}
      />,
    );

    const activeCollapsedShortcut = screen.getByTestId('sidebar-admin-shortcut');
    expect(activeCollapsedShortcut.tagName).toBe('BUTTON');
    expect(activeCollapsedShortcut).toHaveAttribute('aria-current', 'page');
    expect(activeCollapsedShortcut).toHaveClass('border-0', 'bg-transparent', 'text-[#2EB886]');
  });

  it('protects /admin routes: shows skeleton while loading, redirects non-admins, locks without 2FA step-up, and unlocks after 2FA', async () => {
    const user = userEvent.setup();
    vi.spyOn(adminService, 'verifyStepUp').mockResolvedValue({
      stepUpToken: 'step-up-valid-token',
      expiresInSeconds: 30,
      expiresAt: new Date(Date.now() + 30_000).toISOString(),
    });

    const renderShell = () => (
      <ToastProvider>
        <AdminStepUpProvider>
          <AdminWorkspaceShell>
            <div>Conteúdo secreto admin</div>
          </AdminWorkspaceShell>
        </AdminStepUpProvider>
      </ToastProvider>
    );

    // 1. Loading skeleton
    mockAuthState.isLoading = true;
    mockAuthState.user = null;
    const { rerender } = render(renderShell());
    expect(screen.getByTestId('admin-loading-skeleton')).toBeInTheDocument();
    expect(screen.queryByText('Conteúdo secreto admin')).not.toBeInTheDocument();

    // 2. Non-admin authenticated -> redirects to /dashboard without rendering content
    mockAuthState.isLoading = false;
    mockAuthState.user = REGULAR_USER;
    rerender(renderShell());
    expect(replaceMock).toHaveBeenCalledWith('/dashboard');
    expect(screen.queryByText('Conteúdo secreto admin')).not.toBeInTheDocument();

    // 3. Unauthenticated -> redirects to /login
    replaceMock.mockReset();
    mockAuthState.user = null;
    rerender(renderShell());
    expect(replaceMock).toHaveBeenCalledWith('/login');
    expect(screen.queryByText('Conteúdo secreto admin')).not.toBeInTheDocument();

    // 4. Authorized admin WITHOUT step-up token -> hides admin nav & content and opens 2FA modal
    replaceMock.mockReset();
    mockAuthState.user = ADMIN_USER;
    mockPathname = '/admin/moderation';
    rerender(renderShell());
    expect(replaceMock).not.toHaveBeenCalled();
    expect(screen.queryByText('Conteúdo secreto admin')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-subtabs-nav')).not.toBeInTheDocument();
    expect(screen.getByTestId('admin-step-up-modal')).toBeInTheDocument();

    // 5. After verifying 6-digit 2FA code -> unlocks admin nav, session badge and content
    await user.type(screen.getByTestId('admin-step-up-digit-0'), '123456');

    await waitFor(() => {
      expect(screen.getByText('Conteúdo secreto admin')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('admin-step-up-modal')).not.toBeInTheDocument();

    const adminSubtabsNav = screen.getByTestId('admin-subtabs-nav');
    expect(adminSubtabsNav).toBeInTheDocument();
    expect(adminSubtabsNav).not.toHaveClass('md:hidden');
    expect(within(adminSubtabsNav).getByTestId('admin-session-timer-badge')).toHaveTextContent(
      /Sessão:\s*\d+s/,
    );

    const dashboardTab = within(adminSubtabsNav).getByTestId('admin-subtab-admin_dashboard');
    const analyticsTab = within(adminSubtabsNav).getByTestId('admin-subtab-admin_analytics');
    const moderationTab = within(adminSubtabsNav).getByTestId('admin-subtab-admin_moderation');
    const usersTab = within(adminSubtabsNav).getByTestId('admin-subtab-admin_users');

    expect(dashboardTab).toHaveAttribute('href', '/admin/dashboard');
    expect(analyticsTab).toHaveAttribute('href', '/admin/analytics');
    expect(moderationTab).toHaveAttribute('href', '/admin/moderation');
    expect(usersTab).toHaveAttribute('href', '/admin/users');
    expect(moderationTab).toHaveAttribute('aria-current', 'page');
    expect(dashboardTab).not.toHaveAttribute('aria-current');
    expect(analyticsTab).not.toHaveAttribute('aria-current');
    expect(usersTab).not.toHaveAttribute('aria-current');

    // 6. /admin index redirects to /admin/dashboard
    render(<AdminIndexPage />);
    expect(replaceMock).toHaveBeenCalledWith('/admin/dashboard');
  });
});

describe('Admin Views (Dashboard, Analytics & Moderation)', () => {
  it('renders AdminDashboardView KPIs, health status, formatted storage and handles error retry', async () => {
    const user = userEvent.setup();
    const overviewSpy = vi
      .spyOn(adminService, 'getOverview')
      .mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Falha temporária no servidor.',
        }),
      )
      .mockResolvedValueOnce(MOCK_OVERVIEW);

    render(<AdminDashboardView />);

    await waitFor(() => {
      expect(screen.getByText('Falha temporária no servidor.')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await waitFor(() => {
      expect(screen.getByTestId('admin-kpi-grid')).toBeInTheDocument();
    });

    expect(overviewSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText('PAINEL ADMIN • DASHBOARD')).toBeInTheDocument();
    expect(screen.getByTestId('admin-health-badges')).toHaveTextContent('API: ok');
    expect(screen.getByTestId('admin-health-badges')).toHaveTextContent('Banco: connected');
    expect(screen.getByTestId('admin-storage-kpi')).toHaveTextContent('151.00 GB');
    expect(screen.getByTestId('admin-pending-reports-kpi')).toHaveTextContent('7');
    expect(screen.getByTestId('admin-go-to-moderation-link')).toHaveAttribute(
      'href',
      '/admin/moderation',
    );
  });

  it('renders AdminAnalyticsView summary, games ranking and top_creators (user_id) with zero React key warnings', async () => {
    const user = userEvent.setup();
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const analyticsSpy = vi.spyOn(adminService, 'getAnalytics').mockResolvedValue(MOCK_ANALYTICS);

    render(<AdminAnalyticsView />);

    await waitFor(() => {
      expect(screen.getByTestId('admin-analytics-summary')).toBeInTheDocument();
    });

    expect(analyticsSpy).toHaveBeenCalledWith('30d');
    expect(screen.getByText('PAINEL ADMIN • ANALYTICS')).toBeInTheDocument();
    expect(screen.getByTestId('admin-analytics-summary')).toHaveTextContent('312');
    expect(screen.getByTestId('admin-analytics-summary')).toHaveTextContent('71.4%');
    expect(screen.getByTestId('admin-games-ranking')).toHaveTextContent('Counter-Strike 2');
    expect(screen.getByTestId('admin-games-ranking')).toHaveTextContent('Sem jogo');
    expect(screen.getByTestId('admin-top-creators')).toHaveTextContent('@fallen_br');
    expect(screen.getByTestId('admin-top-creators')).toHaveTextContent('@aspas_br');

    const keyWarnings = consoleErrorSpy.mock.calls.filter((args) =>
      args.some((arg) => typeof arg === 'string' && arg.includes('unique "key" prop')),
    );
    expect(keyWarnings).toHaveLength(0);

    await user.click(screen.getByTestId('admin-period-7d'));
    await waitFor(() => {
      expect(analyticsSpy).toHaveBeenCalledWith('7d');
    });
  });

  it('supports AdminModerationView workflows: reports resolution, clip privacy/delete and user suspend/admin guard', async () => {
    const user = userEvent.setup();

    const listReportsSpy = vi.spyOn(adminService, 'listReports').mockResolvedValue({
      items: [MOCK_PENDING_REPORT, MOCK_DELETED_CLIP_REPORT],
      page: 1,
      page_size: 30,
      total: 2,
      total_pages: 1,
    });
    const resolveSpy = vi
      .spyOn(adminService, 'resolveReport')
      .mockResolvedValue({ ...MOCK_PENDING_REPORT, status: 'resolved' });
    vi.spyOn(adminService, 'listClips').mockResolvedValue({
      items: [MOCK_ADMIN_CLIP],
      page: 1,
      page_size: 30,
      total: 1,
      total_pages: 1,
    });
    const updateClipPrivacySpy = vi
      .spyOn(adminService, 'updateClipPrivacy')
      .mockResolvedValue({ ...MOCK_ADMIN_CLIP, privacy: 'unlisted' });
    const deleteClipSpy = vi.spyOn(adminService, 'deleteClip').mockResolvedValue(undefined);
    const listUsersSpy = vi.spyOn(adminService, 'listUsers').mockResolvedValue({
      items: MOCK_ADMIN_USERS,
      page: 1,
      page_size: 20,
      total: 2,
      total_pages: 1,
    });
    const updateUserStatusSpy = vi
      .spyOn(adminService, 'updateUserStatus')
      .mockResolvedValue({ ...MOCK_ADMIN_USERS[0]!, is_active: false });

    render(
      <ToastProvider>
        <AdminModerationView />
        <ToastViewport />
      </ToastProvider>,
    );

    // 1. Reports queue renders pending badge, deleted clip snapshot and actions
    await waitFor(() => {
      expect(screen.getByTestId('admin-report-card-rep-1')).toBeInTheDocument();
    });
    expect(listReportsSpy).toHaveBeenCalledWith({ status: 'pending', page: 1, page_size: 30 });
    expect(screen.getByTestId('moderation-pending-badge')).toHaveTextContent('2');
    expect(screen.getByText('Clipe excluído')).toBeInTheDocument();
    expect(screen.getByText('Clipe já removido')).toBeInTheDocument();

    // Optional note + dismiss
    await user.type(
      screen.getByPlaceholderText('Nota interna opcional da moderação...'),
      'Sem violação identificada.',
    );
    await user.click(screen.getByRole('button', { name: 'Descartar denúncia' }));
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith('rep-1', {
        action: 'dismiss',
        resolution_note: 'Sem violação identificada.',
      });
    });

    // Resolve with permanent delete opens confirmation dialog first
    await user.click(screen.getByRole('button', { name: 'Excluir clipe definitivamente' }));
    expect(screen.getByTestId('admin-confirm-dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'EXCLUIR CLIPE' }));
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith('rep-1', {
        action: 'resolve_delete_clip',
        resolution_note: 'Sem violação identificada.',
      });
    });

    // Switch filter to "Todas" -> sends status='all' explicitly
    await user.click(screen.getByTestId('reports-filter-all'));
    await waitFor(() => {
      expect(listReportsSpy).toHaveBeenCalledWith({ status: 'all', page: 1, page_size: 30 });
    });

    // 2. Clips moderation tab: change privacy via /privacy endpoint and delete with confirmation
    await user.click(screen.getByTestId('moderation-tab-clips'));
    await waitFor(() => {
      expect(screen.getByTestId('admin-clip-row-clip-1')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByTestId('admin-clip-privacy-clip-1'), 'unlisted');
    await waitFor(() => {
      expect(updateClipPrivacySpy).toHaveBeenCalledWith('clip-1', { privacy: 'unlisted' });
    });

    await user.click(
      screen.getByRole('button', { name: 'Excluir clipe Clutch suspeito na Mirage' }),
    );
    expect(screen.getByTestId('admin-confirm-dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'EXCLUIR CLIPE' }));
    await waitFor(() => {
      expect(deleteClipSpy).toHaveBeenCalledWith('clip-1');
    });

    // 3. Users moderation tab: filter with is_active and suspend via /status endpoint
    await user.click(screen.getByTestId('moderation-tab-users'));
    await waitFor(() => {
      expect(screen.getByTestId('admin-user-row-u-regular')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText('Filtrar usuários por status'), 'suspended');
    await waitFor(() => {
      expect(listUsersSpy).toHaveBeenCalledWith({
        q: undefined,
        is_active: false,
        page: 1,
        page_size: 20,
      });
    });

    expect(screen.getByTestId('admin-user-toggle-u-admin')).toBeDisabled();
    await user.click(screen.getByTestId('admin-user-toggle-u-regular'));
    await waitFor(() => {
      expect(updateUserStatusSpy).toHaveBeenCalledWith('u-regular', { is_active: false });
    });
  });
});
