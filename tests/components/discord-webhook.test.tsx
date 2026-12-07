import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SettingsPage from '@/app/settings/page';
import { CreateCollectionModal } from '@/components/collections/CreateCollectionModal';
import { ToastViewport } from '@/components/ui/Toast';
import { AuthProvider } from '@/contexts/auth-context';
import { ToastProvider } from '@/contexts/toast-context';
import { ApiClientError, clearAccessToken } from '@/lib/api-client';
import { collectionsService } from '@/services/collections-service';
import { userService } from '@/services/user-service';
import type { User } from '@/types/api';
import type { Collection } from '@/types/collection';

let currentSearchParams = new URLSearchParams('tab=connections');

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => currentSearchParams,
}));

const VALID_WEBHOOK_URL = 'https://discord.com/api/webhooks/123456789012345678/abc_DEF-987654321';

const BASE_USER: User = {
  id: 'u1',
  username: 'fallen_br',
  email: 'gabriel@clipai.com.br',
  display_name: 'Gabriel Toledo',
  avatar_url: null,
  discord_linked: true,
  discord_username: 'fallen_disc',
  discord_webhook_url: null,
  collections_visibility: 'public',
  is_email_verified: true,
  is_2fa_enabled: false,
  has_password: true,
};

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

describe('Discord Webhook UI (/settings & Collections)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    clearAccessToken();
    currentSearchParams = new URLSearchParams('tab=connections');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
  });

  function mockAuthenticatedBoot(userOverride: Partial<User> = {}) {
    const bootUser: User = { ...BASE_USER, ...userOverride };
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ access_token: 'webhook_jwt', token_type: 'bearer', expires_in: 900 }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(bootUser), { status: 200 }));
  }

  it('validates invalid URL, saves, tests and removes Discord webhook in /settings Connections tab', async () => {
    const user = userEvent.setup();
    mockAuthenticatedBoot();

    const updateSpy = vi
      .spyOn(userService, 'updateProfile')
      .mockResolvedValueOnce({
        ...BASE_USER,
        discord_webhook_url: VALID_WEBHOOK_URL,
      })
      .mockResolvedValueOnce({
        ...BASE_USER,
        discord_webhook_url: null,
      });

    const testSpy = vi
      .spyOn(userService, 'testDiscordWebhook')
      .mockResolvedValueOnce({
        ok: true,
        message: 'Mensagem de teste enviada com sucesso para o canal do Discord.',
      })
      .mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'DISCORD_WEBHOOK_FAILED',
          message:
            'O Discord recusou o webhook informado. Verifique se a URL está ativa e correta.',
        }),
      );

    renderWithProviders(<SettingsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('discord-webhook-card')).toBeInTheDocument();
    });

    expect(screen.getByTestId('discord-webhook-status-badge')).toHaveTextContent('Não configurado');
    expect(screen.queryByRole('button', { name: 'Remover' })).not.toBeInTheDocument();

    const input = screen.getByLabelText('URL do Webhook do Discord');
    await user.type(input, 'https://evil.site/webhook');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(screen.getByText(/URL de webhook do Discord inválida/i)).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();

    // Save valid webhook
    await user.clear(input);
    await user.type(input, VALID_WEBHOOK_URL);
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({ discord_webhook_url: VALID_WEBHOOK_URL });
    });
    expect(screen.getByTestId('discord-webhook-status-badge')).toHaveTextContent('Ativo');
    expect(screen.getByText('Webhook do Discord salvo com sucesso!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remover' })).toBeInTheDocument();

    // Test webhook (success then error)
    await user.click(screen.getByRole('button', { name: 'Testar Webhook' }));
    await waitFor(() => {
      expect(testSpy).toHaveBeenCalledWith(VALID_WEBHOOK_URL);
    });
    expect(
      screen.getByText('Mensagem de teste enviada com sucesso para o canal do Discord.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Testar Webhook' }));
    await waitFor(() => {
      expect(
        screen.getByText(
          'O Discord recusou o webhook informado. Verifique se a URL está ativa e correta.',
        ),
      ).toBeInTheDocument();
    });

    // Remove webhook
    await user.click(screen.getByRole('button', { name: 'Remover' }));
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({ discord_webhook_url: null });
    });
    expect(screen.getByTestId('discord-webhook-status-badge')).toHaveTextContent('Não configurado');
    expect(screen.queryByRole('button', { name: 'Remover' })).not.toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(screen.getByText('Webhook do Discord removido com sucesso.')).toBeInTheDocument();
  });

  it('supports optional Discord webhook field, validation, test button and null clearing in CreateCollectionModal', async () => {
    const user = userEvent.setup();
    mockAuthenticatedBoot();

    const createSpy = vi.spyOn(collectionsService, 'createCollection').mockResolvedValue({
      id: 'col-1',
      title: 'Clutches CS2',
      description: null,
      privacy: 'public',
      discord_webhook_url: VALID_WEBHOOK_URL,
      clips_count: 0,
      owner: { id: 'u1', username: 'fallen_br', display_name: 'Gabriel Toledo' },
      created_at: '2026-12-07T00:00:00Z',
      updated_at: '2026-12-07T00:00:00Z',
    });

    const updateSpy = vi.spyOn(collectionsService, 'updateCollection').mockResolvedValue({
      id: 'col-1',
      title: 'Clutches CS2',
      description: null,
      privacy: 'public',
      discord_webhook_url: null,
      clips_count: 0,
      owner: { id: 'u1', username: 'fallen_br', display_name: 'Gabriel Toledo' },
      created_at: '2026-12-07T00:00:00Z',
      updated_at: '2026-12-07T00:00:00Z',
    });

    const testSpy = vi.spyOn(userService, 'testDiscordWebhook').mockResolvedValue({
      ok: true,
      message: 'Mensagem de teste enviada com sucesso para o canal do Discord.',
    });

    const onClose = vi.fn();
    const onSaved = vi.fn();

    const { rerender } = renderWithProviders(
      <CreateCollectionModal isOpen onClose={onClose} onSaved={onSaved} />,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'NOVA COLEÇÃO' })).toBeInTheDocument();
    });

    const webhookInput = screen.getByLabelText('Webhook do Discord (opcional)');
    expect(screen.queryByRole('button', { name: 'Testar' })).not.toBeInTheDocument();

    // Invalid URL blocks creation
    await user.type(screen.getByLabelText('Nome da coleção'), 'Clutches CS2');
    await user.type(webhookInput, 'http://invalido.local/hook');
    expect(screen.getByRole('button', { name: 'Testar' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'CRIAR COLEÇÃO' }));
    expect(screen.getByText(/URL de webhook do Discord inválida/i)).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();

    // Valid URL allows testing and saving
    await user.clear(webhookInput);
    await user.type(webhookInput, VALID_WEBHOOK_URL);

    await user.click(screen.getByRole('button', { name: 'Testar' }));
    await waitFor(() => {
      expect(testSpy).toHaveBeenCalledWith(VALID_WEBHOOK_URL);
    });
    expect(
      screen.getByText('Mensagem de teste enviada com sucesso para o canal do Discord.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'CRIAR COLEÇÃO' }));
    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Clutches CS2',
          discord_webhook_url: VALID_WEBHOOK_URL,
        }),
      );
    });

    // Edit mode pre-fills and clears to null when emptied
    const initialCollection: Collection = {
      id: 'col-1',
      title: 'Clutches CS2',
      description: null,
      privacy: 'public',
      discord_webhook_url: VALID_WEBHOOK_URL,
      clips_count: 0,
      owner: { id: 'u1', username: 'fallen_br', display_name: 'Gabriel Toledo' },
      created_at: '2026-12-07T00:00:00Z',
      updated_at: '2026-12-07T00:00:00Z',
    };

    rerender(
      <ToastProvider>
        <AuthProvider>
          <CreateCollectionModal
            isOpen
            initialCollection={initialCollection}
            onClose={onClose}
            onSaved={onSaved}
          />
          <ToastViewport />
        </AuthProvider>
      </ToastProvider>,
    );

    const editWebhookInput = screen.getByLabelText('Webhook do Discord (opcional)');
    expect(editWebhookInput).toHaveValue(VALID_WEBHOOK_URL);

    await user.clear(editWebhookInput);
    await user.click(screen.getByRole('button', { name: 'SALVAR ALTERAÇÕES' }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        'col-1',
        expect.objectContaining({
          discord_webhook_url: null,
        }),
      );
    });
  });
});
