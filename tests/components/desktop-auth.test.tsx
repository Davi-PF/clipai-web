import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DesktopAuthPage from '@/app/auth/desktop/page';
import DiscordCallbackPage from '@/app/auth/discord/callback/page';
import { LoginForm } from '@/components/auth/LoginForm';
import { ToastViewport } from '@/components/ui/Toast';
import { AuthProvider } from '@/contexts/auth-context';
import { ToastProvider } from '@/contexts/toast-context';
import { clearAccessToken } from '@/lib/api-client';
import * as authRedirect from '@/lib/auth-redirect';

const pushMock = vi.fn();
const replaceMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
  useSearchParams: () => currentSearchParams,
}));

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <ToastProvider>
      <AuthProvider>
        {ui}
        <ToastViewport />
      </AuthProvider>
    </ToastProvider>,
  );
}

const LOGGED_USER = {
  id: 'u1',
  username: 'fallen_br',
  email: 'gabriel@clipai.com.br',
  display_name: 'Gabriel Toledo',
  avatar_url: null,
  discord_linked: true,
  discord_username: 'fallen_disc',
  is_email_verified: true,
  is_2fa_enabled: false,
};

function mockAuthenticatedSession(userPayload = LOGGED_USER) {
  return vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ access_token: 'valid_jwt', token_type: 'bearer', expires_in: 900 }),
        { status: 200 },
      ),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify(userPayload), { status: 200 }));
}

describe('Desktop Auth Bridge (/auth/desktop & safe post-login redirect)', () => {
  beforeEach(() => {
    clearAccessToken();
    authRedirect.clearPendingAuthRedirect();
    pushMock.mockReset();
    replaceMock.mockReset();
    currentSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    authRedirect.clearPendingAuthRedirect();
  });

  it('shows error state when state param is missing or too short without redirecting', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    const { unmount } = renderWithProviders(<DesktopAuthPage />);

    expect(screen.getByRole('heading', { name: 'SOLICITAÇÃO INVÁLIDA' })).toBeInTheDocument();
    expect(screen.getByTestId('desktop-auth-state-error')).toHaveTextContent(
      'Parâmetro de segurança (state) ausente ou inválido. Inicie o login novamente pelo aplicativo CLIPAÍ Desktop.',
    );
    expect(replaceMock).not.toHaveBeenCalled();
    unmount();

    currentSearchParams = new URLSearchParams('state=abc');
    renderWithProviders(<DesktopAuthPage />);
    expect(screen.getByTestId('desktop-auth-state-error')).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated users to /login preserving internal /auth/desktop?state=...', async () => {
    currentSearchParams = new URLSearchParams('state=desktop_state_99');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    renderWithProviders(<DesktopAuthPage />);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        '/login?redirect=%2Fauth%2Fdesktop%3Fstate%3Ddesktop_state_99',
      );
    });
  });

  it('blocks external open redirects and returns to /auth/desktop?state=... after email, 2FA and Discord login', async () => {
    const user = userEvent.setup();

    // 1. External redirect is rejected -> falls back to /dashboard
    currentSearchParams = new URLSearchParams('redirect=https://evil.com/steal');
    const fetchExternalMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 401 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: 'jwt_ok',
            token_type: 'bearer',
            expires_in: 900,
            requires_2fa: false,
            temp_2fa_token: null,
            user: LOGGED_USER,
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal('fetch', fetchExternalMock);

    const { unmount: unmountExternal } = renderWithProviders(<LoginForm />);
    await user.type(screen.getByLabelText('E-mail'), 'gabriel@clipai.com.br');
    await user.type(screen.getByLabelText('Senha'), 'StrongPassword!2026');
    await user.click(screen.getByRole('button', { name: 'ENTRAR' }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/dashboard');
    });
    unmountExternal();

    // 2. Valid internal redirect survives 2FA challenge step
    replaceMock.mockReset();
    clearAccessToken();
    currentSearchParams = new URLSearchParams('redirect=/auth/desktop?state=desktop_state_99');
    const fetch2faMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 401 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: null,
            token_type: 'bearer',
            expires_in: 300,
            requires_2fa: true,
            challenge_token: 'challenge_2fa_desk',
            temp_2fa_token: 'challenge_2fa_desk',
            user: { ...LOGGED_USER, is_2fa_enabled: true },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: 'jwt_2fa_ok',
            token_type: 'bearer',
            expires_in: 900,
            requires_2fa: false,
            temp_2fa_token: null,
            user: { ...LOGGED_USER, is_2fa_enabled: true },
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal('fetch', fetch2faMock);

    const { unmount: unmount2fa } = renderWithProviders(<LoginForm />);
    await user.type(screen.getByLabelText('E-mail'), 'gabriel@clipai.com.br');
    await user.type(screen.getByLabelText('Senha'), 'StrongPassword!2026');
    await user.click(screen.getByRole('button', { name: 'ENTRAR' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'VERIFICAÇÃO EM 2 ETAPAS' })).toBeInTheDocument();
    });
    await user.keyboard('482910');

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/auth/desktop?state=desktop_state_99');
    });
    unmount2fa();

    // 3. Valid internal redirect saved before Discord OAuth2 is restored on DiscordCallbackPage
    replaceMock.mockReset();
    clearAccessToken();
    authRedirect.savePendingAuthRedirect('/auth/desktop?state=desktop_state_99');
    currentSearchParams = new URLSearchParams('code=discord_code&state=discord_state');
    const fetchDiscordMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 401 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: 'discord_jwt',
            token_type: 'bearer',
            expires_in: 900,
            requires_2fa: false,
            temp_2fa_token: null,
            mode: 'login',
            linked: true,
            message: 'Login com Discord realizado com sucesso!',
            user: LOGGED_USER,
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal('fetch', fetchDiscordMock);

    renderWithProviders(<DiscordCallbackPage />);
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/auth/desktop?state=desktop_state_99');
    });
  });

  it('displays account details, authorizes desktop via code exchange, handles errors and allows switching account', async () => {
    const user = userEvent.setup();
    const launchSpy = vi
      .spyOn(authRedirect, 'launchDesktopDeepLink')
      .mockImplementation(() => undefined);

    currentSearchParams = new URLSearchParams('state=desktop_state_99');
    const fetchMock = mockAuthenticatedSession()
      // First authorize attempt fails with 429
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'RATE_LIMIT_EXCEEDED',
              message:
                'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.',
              request_id: 'req_rl',
            },
          }),
          { status: 429 },
        ),
      )
      // Second authorize attempt succeeds
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: 'code_xyz_123',
            expires_in: 60,
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const { unmount } = renderWithProviders(<DesktopAuthPage />);

    await waitFor(() => {
      expect(screen.getByTestId('desktop-auth-account-card')).toBeInTheDocument();
    });

    expect(screen.getByText('BETA')).toBeInTheDocument();
    expect(screen.getByText('Gabriel Toledo')).toBeInTheDocument();
    expect(screen.getByText('@fallen_br')).toBeInTheDocument();
    expect(screen.getByTestId('discord-badge')).toHaveTextContent('@fallen_disc');
    expect(
      screen.getByText(
        'O aplicativo CLIPAÍ Desktop terá acesso para enviar clipes e gerenciar sua conta.',
      ),
    ).toBeInTheDocument();

    // Error on first attempt stays on page
    await user.click(screen.getByRole('button', { name: 'AUTORIZAR CLIPAÍ DESKTOP' }));
    await waitFor(() => {
      expect(screen.getByTestId('desktop-auth-error')).toHaveTextContent(
        'Muitas tentativas em sequência.',
      );
    });
    expect(launchSpy).not.toHaveBeenCalled();

    // Retry succeeds -> launches deep link and transitions to success view
    await user.click(screen.getByRole('button', { name: 'AUTORIZAR CLIPAÍ DESKTOP' }));

    const expectedDeepLink = 'clipai://auth/callback?code=code_xyz_123&state=desktop_state_99';
    await waitFor(() => {
      expect(launchSpy).toHaveBeenCalledWith(expectedDeepLink);
    });
    expect(screen.getByTestId('desktop-auth-success')).toHaveTextContent(
      'Autorização enviada! Você já pode voltar para o CLIPAÍ Desktop.',
    );
    expect(screen.getByRole('link', { name: 'Abrir aplicativo novamente' })).toHaveAttribute(
      'href',
      expectedDeepLink,
    );
    unmount();

    // Switch account logs out and redirects to /login with safe return target
    replaceMock.mockReset();
    clearAccessToken();
    const switchFetchMock = mockAuthenticatedSession().mockResolvedValueOnce(
      new Response(null, { status: 204 }),
    );
    vi.stubGlobal('fetch', switchFetchMock);

    renderWithProviders(<DesktopAuthPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'TROCAR DE CONTA' })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'TROCAR DE CONTA' }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        '/login?redirect=%2Fauth%2Fdesktop%3Fstate%3Ddesktop_state_99',
      );
    });
  });
});
