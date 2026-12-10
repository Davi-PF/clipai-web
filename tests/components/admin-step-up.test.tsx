import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminWorkspaceShell } from '@/components/admin/AdminWorkspaceShell';
import { LiquidSidebar } from '@/components/dashboard/LiquidSidebar';
import { ToastViewport } from '@/components/ui/Toast';
import {
  ADMIN_FALLBACK_INICIO_ROUTE,
  ADMIN_STEP_UP_INACTIVITY_NOTICE,
  AdminStepUpProvider,
} from '@/contexts/admin-step-up-context';
import { ToastProvider } from '@/contexts/toast-context';
import {
  ADMIN_STEP_UP_HEADER,
  ApiClientError,
  apiClient,
  clearAccessToken,
  clearAdminStepUpSession,
  getAdminStepUpToken,
  setAccessToken,
} from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import type { AdminStepUpResponse, User } from '@/types/api';

const pushMock = vi.fn();
const replaceMock = vi.fn();
let mockPathname = '/dashboard';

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

function makeStepUpResponse(token: string, seconds = 30): AdminStepUpResponse {
  return {
    stepUpToken: token,
    expiresInSeconds: seconds,
    expiresAt: new Date(Date.now() + seconds * 1000).toISOString(),
  };
}

function setDocumentVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: state,
  });
}

beforeEach(() => {
  pushMock.mockReset();
  replaceMock.mockReset();
  mockPathname = '/dashboard';
  mockAuthState.user = ADMIN_USER;
  mockAuthState.isLoading = false;
  clearAccessToken();
  clearAdminStepUpSession();
  setDocumentVisibility('visible');
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  clearAccessToken();
  clearAdminStepUpSession();
  setDocumentVisibility('visible');
});

describe('Admin 2FA Step-Up Flow & 30s Inactivity Lock', () => {
  it('opens 2FA modal on shield click without navigating to /admin, submits 6 digits, stores token in memory only, and redirects', async () => {
    const user = userEvent.setup();
    const storageSetItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const verifySpy = vi
      .spyOn(adminService, 'verifyStepUp')
      .mockResolvedValueOnce(makeStepUpResponse('step-up-jwt-001', 30));

    render(
      <ToastProvider>
        <AdminStepUpProvider>
          <LiquidSidebar
            activeSection="home"
            onSelectSection={vi.fn()}
            isCollapsed={false}
            onToggleCollapse={vi.fn()}
            user={ADMIN_USER}
            isLoggingOut={false}
            onLogout={vi.fn()}
          />
        </AdminStepUpProvider>
      </ToastProvider>,
    );

    const shieldButton = screen.getByTestId('sidebar-admin-shortcut');
    await user.click(shieldButton);

    // Must NOT navigate to /admin before 2FA confirmation
    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('admin-step-up-modal')).toBeInTheDocument();
    expect(screen.getByText('VERIFICAÇÃO ADMIN 2FA')).toBeInTheDocument();

    const codeInput = screen.getByTestId('admin-step-up-code-input');
    // Strips non-numeric characters and auto-submits once 6 digits are entered
    await user.type(codeInput, '12a34b56');

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith({ code: '123456' });
    });

    await waitFor(() => {
      expect(screen.queryByTestId('admin-step-up-modal')).not.toBeInTheDocument();
    });

    expect(pushMock).toHaveBeenCalledWith('/admin/dashboard');
    expect(getAdminStepUpToken()).toBe('step-up-jwt-001');
    expect(storageSetItemSpy).not.toHaveBeenCalled();

    // Clicking shield again while step-up session is valid navigates directly without opening modal
    pushMock.mockReset();
    await user.click(shieldButton);
    expect(pushMock).toHaveBeenCalledWith('/admin/dashboard');
    expect(screen.queryByTestId('admin-step-up-modal')).not.toBeInTheDocument();
  });

  it('handles INVALID_ADMIN_2FA_CODE and ADMIN_2FA_NOT_ENABLED errors, and closes on Cancel / Escape', async () => {
    const user = userEvent.setup();
    const verifySpy = vi
      .spyOn(adminService, 'verifyStepUp')
      .mockRejectedValueOnce(
        new ApiClientError({
          status: 403,
          code: 'INVALID_ADMIN_2FA_CODE',
          message: 'Código 2FA inválido ou expirado.',
        }),
      )
      .mockRejectedValueOnce(
        new ApiClientError({
          status: 403,
          code: 'ADMIN_2FA_NOT_ENABLED',
          message: 'Ative o 2FA na sua conta antes de acessar o painel administrativo.',
        }),
      );

    render(
      <ToastProvider>
        <AdminStepUpProvider>
          <LiquidSidebar
            activeSection="home"
            onSelectSection={vi.fn()}
            isCollapsed={false}
            onToggleCollapse={vi.fn()}
            user={ADMIN_USER}
            isLoggingOut={false}
            onLogout={vi.fn()}
          />
        </AdminStepUpProvider>
      </ToastProvider>,
    );

    await user.click(screen.getByTestId('sidebar-admin-shortcut'));
    const codeInput = screen.getByTestId('admin-step-up-code-input');

    // 1. Invalid code -> shows error, clears input, keeps modal open
    await user.type(codeInput, '000000');

    await waitFor(() => {
      expect(screen.getByTestId('admin-step-up-error')).toHaveTextContent(
        'Código 2FA inválido ou expirado.',
      );
    });
    expect(codeInput).toHaveValue('');
    expect(screen.getByTestId('admin-step-up-modal')).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();

    // 2. 2FA not enabled -> shows warning and direct button to /settings?tab=security
    await user.type(codeInput, '654321');
    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByTestId('admin-step-up-error')).toHaveTextContent(
      'Ative o 2FA na sua conta antes de acessar o painel administrativo.',
    );
    const enable2faBtn = screen.getByTestId('admin-step-up-enable-2fa-link');
    await user.click(enable2faBtn);
    expect(pushMock).toHaveBeenCalledWith('/settings?tab=security');
    expect(screen.queryByTestId('admin-step-up-modal')).not.toBeInTheDocument();

    // 3. Reopen and close via Escape without navigating
    pushMock.mockReset();
    await user.click(screen.getByTestId('sidebar-admin-shortcut'));
    expect(screen.getByTestId('admin-step-up-modal')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('admin-step-up-modal')).not.toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('hides /admin menu and content until verified, cancels back to /dashboard, refreshes every 12s on visible activity, and redirects to /dashboard on 30s AFK expiration', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T14:00:00.000Z'));

    mockPathname = '/admin/dashboard';

    const verifySpy = vi
      .spyOn(adminService, 'verifyStepUp')
      .mockImplementation(async () => makeStepUpResponse('step-up-initial', 30));

    const refreshSpy = vi
      .spyOn(adminService, 'refreshStepUp')
      .mockImplementation(async () => makeStepUpResponse('step-up-refreshed', 30));

    render(
      <ToastProvider>
        <AdminStepUpProvider>
          <AdminWorkspaceShell>
            <div data-testid="secret-admin-page">Painel Secreto</div>
          </AdminWorkspaceShell>
        </AdminStepUpProvider>
        <ToastViewport />
      </ToastProvider>,
    );

    // Menu and content are completely hidden without step-up token
    expect(screen.queryByTestId('admin-subtabs-nav')).not.toBeInTheDocument();
    expect(screen.queryByTestId('secret-admin-page')).not.toBeInTheDocument();
    expect(screen.getByTestId('admin-step-up-locked-gate')).toBeInTheDocument();
    expect(screen.getByTestId('admin-step-up-modal')).toBeInTheDocument();

    // Canceling direct /admin access redirects to sidebar Início (/dashboard), never to /
    fireEvent.click(screen.getByTestId('admin-step-up-cancel'));
    expect(replaceMock).toHaveBeenCalledWith(ADMIN_FALLBACK_INICIO_ROUTE);
    expect(replaceMock).not.toHaveBeenCalledWith('/');
    expect(screen.queryByTestId('admin-step-up-modal')).not.toBeInTheDocument();

    // Reopen modal from locked gate and verify 6-digit code
    replaceMock.mockReset();
    fireEvent.click(screen.getByRole('button', { name: 'Verificar 2FA' }));
    expect(screen.getByTestId('admin-step-up-modal')).toBeInTheDocument();

    const codeInput = screen.getByTestId('admin-step-up-code-input');
    fireEvent.change(codeInput, { target: { value: '123456' } });

    await act(async () => {
      await Promise.resolve();
    });

    expect(verifySpy).toHaveBeenCalledWith({ code: '123456' });
    expect(screen.getByTestId('secret-admin-page')).toBeInTheDocument();
    expect(screen.getByTestId('admin-subtabs-nav')).toBeInTheDocument();
    expect(screen.getByTestId('admin-session-timer-badge')).toHaveTextContent('Sessão: 30s');
    expect(screen.getByTestId('admin-session-timer-badge')).toHaveAttribute(
      'data-warning',
      'false',
    );

    // Simulate user activity at t = 5s while tab is visible
    await act(async () => {
      vi.advanceTimersByTime(5_000);
    });
    fireEvent.mouseMove(window);

    // Advance to t = 12s -> silent refresh fires with X-Admin-Step-Up token
    await act(async () => {
      vi.advanceTimersByTime(7_000);
      await Promise.resolve();
    });

    expect(refreshSpy).toHaveBeenCalledWith('step-up-initial');
    expect(getAdminStepUpToken()).toBe('step-up-refreshed');
    expect(screen.getByTestId('admin-session-timer-badge')).toHaveTextContent('Sessão: 30s');

    // Now user goes AFK (no interaction) for 20s -> badge hits 10s warning threshold
    await act(async () => {
      vi.advanceTimersByTime(20_000);
    });
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('admin-session-timer-badge')).toHaveTextContent('Sessão: 10s');
    expect(screen.getByTestId('admin-session-timer-badge')).toHaveAttribute('data-warning', 'true');

    // Advance final 10s (total 30s AFK) -> clears token, closes modal, redirects to /dashboard with toast
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });

    expect(getAdminStepUpToken()).toBeNull();
    expect(screen.queryByTestId('secret-admin-page')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-subtabs-nav')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-step-up-modal')).not.toBeInTheDocument();
    expect(replaceMock).toHaveBeenCalledWith(ADMIN_FALLBACK_INICIO_ROUTE);
    expect(replaceMock).not.toHaveBeenCalledWith('/');
    expect(screen.getByText(ADMIN_STEP_UP_INACTIVITY_NOTICE)).toBeInTheDocument();
  });

  it('stops refreshing when tab becomes hidden, redirects to /dashboard on expiration or 403 ADMIN_STEP_UP_REQUIRED, and sends X-Admin-Step-Up header', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T15:00:00.000Z'));
    setAccessToken('admin_bearer_jwt');
    mockPathname = '/admin/analytics';

    const fetchMock = vi.fn().mockImplementation(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith('/admin/step-up')) {
        return new Response(JSON.stringify(makeStepUpResponse('step-up-tab-test', 30)), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/admin/overview')) {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({
          error: {
            code: 'ADMIN_STEP_UP_REQUIRED',
            message: 'Confirme novamente o 2FA administrativo.',
            request_id: 'req_403',
          },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <ToastProvider>
        <AdminStepUpProvider>
          <AdminWorkspaceShell>
            <div data-testid="analytics-secret">Analytics Admin</div>
          </AdminWorkspaceShell>
        </AdminStepUpProvider>
        <ToastViewport />
      </ToastProvider>,
    );

    // Unlock via 2FA modal
    fireEvent.change(screen.getByTestId('admin-step-up-code-input'), {
      target: { value: '246810' },
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByTestId('analytics-secret')).toBeInTheDocument();

    // Verify protected admin request carries X-Admin-Step-Up header
    await apiClient.get('/api/v1/admin/overview');
    const overviewCall = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith('/admin/overview'),
    );
    const overviewHeaders = (overviewCall?.[1] as RequestInit).headers as Headers;
    expect(overviewHeaders.get(ADMIN_STEP_UP_HEADER)).toBe('step-up-tab-test');

    // User interacts at 4s, then hides the tab at 5s -> refresh MUST NOT run while hidden
    await act(async () => {
      vi.advanceTimersByTime(4_000);
    });
    fireEvent.keyDown(window, { key: 'ArrowDown' });

    setDocumentVisibility('hidden');
    fireEvent(document, new Event('visibilitychange'));

    await act(async () => {
      vi.advanceTimersByTime(26_000);
    });

    const refreshCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).endsWith('/admin/step-up/refresh'),
    );
    expect(refreshCalls).toHaveLength(0);

    // Returning to visible tab after 30s confirms redirect to /dashboard with toast and closed modal
    setDocumentVisibility('visible');
    fireEvent(document, new Event('visibilitychange'));

    expect(screen.queryByTestId('analytics-secret')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-step-up-modal')).not.toBeInTheDocument();
    expect(replaceMock).toHaveBeenCalledWith(ADMIN_FALLBACK_INICIO_ROUTE);
    expect(replaceMock).not.toHaveBeenCalledWith('/');
    expect(screen.getByText(ADMIN_STEP_UP_INACTIVITY_NOTICE)).toBeInTheDocument();

    // 403 ADMIN_STEP_UP_REQUIRED on /admin/* also clears session and redirects to /dashboard
    replaceMock.mockReset();
    await act(async () => {
      await expect(apiClient.get('/api/v1/admin/users')).rejects.toMatchObject({
        status: 403,
        code: 'ADMIN_STEP_UP_REQUIRED',
      });
    });
    expect(replaceMock).toHaveBeenCalledWith(ADMIN_FALLBACK_INICIO_ROUTE);
    expect(replaceMock).not.toHaveBeenCalledWith('/');
  });

  it('clears the in-memory step-up token immediately when navigating away from /admin/*', async () => {
    mockPathname = '/admin/dashboard';
    vi.spyOn(adminService, 'verifyStepUp').mockResolvedValue(
      makeStepUpResponse('step-up-route-leave', 30),
    );

    const renderView = () => (
      <ToastProvider>
        <AdminStepUpProvider>
          <AdminWorkspaceShell>
            <div>Conteúdo Admin</div>
          </AdminWorkspaceShell>
        </AdminStepUpProvider>
      </ToastProvider>
    );

    const { rerender } = render(renderView());

    fireEvent.change(screen.getByTestId('admin-step-up-code-input'), {
      target: { value: '999888' },
    });

    await waitFor(() => {
      expect(getAdminStepUpToken()).toBe('step-up-route-leave');
    });

    // Leave /admin/* route -> token must be purged immediately
    mockPathname = '/dashboard';
    rerender(renderView());

    await waitFor(() => {
      expect(getAdminStepUpToken()).toBeNull();
    });
  });
});
