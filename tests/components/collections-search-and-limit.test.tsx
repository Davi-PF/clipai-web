import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AddToCollectionModal } from '@/components/collections/AddToCollectionModal';
import { CreateCollectionModal } from '@/components/collections/CreateCollectionModal';
import { CollectionsFanWidget } from '@/components/dashboard/CollectionsFanWidget';
import { ToastViewport } from '@/components/ui/Toast';
import { AuthProvider } from '@/contexts/auth-context';
import { ToastProvider } from '@/contexts/toast-context';
import { clearAccessToken, setAccessToken } from '@/lib/api-client';
import { MAX_COLLECTIONS_PER_USER } from '@/lib/validators';
import { collectionsService } from '@/services/collections-service';
import type { Collection } from '@/types/collection';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

function makeCollection(index: number, titleOverride?: string): Collection {
  return {
    id: `col-${index}`,
    title: titleOverride ?? `Coleção Tática #${index}`,
    description: `Descrição da coleção ${index}`,
    privacy: 'public',
    accent_color: '#2EB886',
    clips_count: index % 4,
    owner: { id: 'u1', username: 'fallen_br', display_name: 'Gabriel Toledo' },
    created_at: '2026-11-21T18:00:00Z',
    updated_at: '2026-11-21T18:00:00Z',
  };
}

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <ToastProvider>
      <AuthProvider>
        {ui}
        <ToastViewport />
      </AuthProvider>
    </ToastProvider>,
  );
}

describe('Collections Search & Per-User Limit', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    setAccessToken('jwt_collections_test');
    fetchMock.mockImplementation(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith('/users/me')) {
        return new Response(
          JSON.stringify({
            id: 'u1',
            username: 'fallen_br',
            email: 'gabriel@clipai.com.br',
            display_name: 'Gabriel Toledo',
            avatar_url: null,
            is_email_verified: true,
            is_2fa_enabled: false,
            collections_visibility: 'public',
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
  });

  it('filters collections by name in AddToCollectionModal and supports empty search clear', async () => {
    const user = userEvent.setup();
    const collections: Collection[] = [
      makeCollection(1, 'Clutches de CS2'),
      makeCollection(2, 'Aces de Valorant'),
      makeCollection(3, 'Jogadas de Mirage'),
    ];

    vi.spyOn(collectionsService, 'listCollections').mockResolvedValue({
      items: collections,
      page: 1,
      page_size: 50,
      total: 3,
      total_pages: 1,
    });
    vi.spyOn(collectionsService, 'getCollection').mockImplementation(async (id) => ({
      ...collections.find((c) => c.id === id)!,
      clips: [],
    }));

    renderWithProviders(
      <AddToCollectionModal
        clipId="clip-1"
        clipTitle="Clutch 1v4 na Mirage"
        isOpen
        onClose={vi.fn()}
      />,
    );

    const searchInput = await screen.findByLabelText('Buscar coleção por nome');
    expect(screen.getByText('Clutches de CS2')).toBeInTheDocument();
    expect(screen.getByText('Aces de Valorant')).toBeInTheDocument();
    expect(screen.getByText('Jogadas de Mirage')).toBeInTheDocument();
    expect(screen.getByText(`3/${MAX_COLLECTIONS_PER_USER} coleções`)).toBeInTheDocument();

    await user.type(searchInput, 'valorant');
    expect(screen.getByText('Aces de Valorant')).toBeInTheDocument();
    expect(screen.queryByText('Clutches de CS2')).not.toBeInTheDocument();
    expect(screen.queryByText('Jogadas de Mirage')).not.toBeInTheDocument();
    expect(screen.getByText('1 de 3 coleções')).toBeInTheDocument();

    // Non-matching search shows dedicated empty state with clear button
    await user.clear(searchInput);
    await user.type(searchInput, 'overwatch');
    expect(screen.getByTestId('add-to-collection-empty-search')).toHaveTextContent(
      'Nenhuma coleção encontrada para "overwatch".',
    );

    await user.click(screen.getByRole('button', { name: 'Limpar busca' }));
    await waitFor(() => {
      expect(screen.getByText('Clutches de CS2')).toBeInTheDocument();
    });
    expect(screen.getByText('Aces de Valorant')).toBeInTheDocument();
  });

  it('enforces the 20-collection limit in AddToCollectionModal, CreateCollectionModal, and CollectionsFanWidget', async () => {
    const maxedCollections = Array.from({ length: MAX_COLLECTIONS_PER_USER }, (_, idx) =>
      makeCollection(idx + 1),
    );

    vi.spyOn(collectionsService, 'listCollections').mockResolvedValue({
      items: maxedCollections,
      page: 1,
      page_size: 50,
      total: MAX_COLLECTIONS_PER_USER,
      total_pages: 1,
    });
    vi.spyOn(collectionsService, 'getCollection').mockImplementation(async (id) => ({
      ...maxedCollections.find((c) => c.id === id)!,
      clips: [],
    }));

    renderWithProviders(
      <>
        <AddToCollectionModal
          clipId="clip-1"
          clipTitle="Clutch 1v4 na Mirage"
          isOpen
          onClose={vi.fn()}
        />
        <CollectionsFanWidget
          collections={maxedCollections}
          activeCollectionId={null}
          isLoading={false}
          onOpenCreate={vi.fn()}
          onSelectCollection={vi.fn()}
        />
      </>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(`${MAX_COLLECTIONS_PER_USER}/${MAX_COLLECTIONS_PER_USER} coleções`),
      ).toBeInTheDocument();
    });

    expect(screen.getByText('Limite máximo atingido')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nova coleção' })).toBeDisabled();
    expect(screen.getByTestId('collections-limit-counter')).toHaveTextContent(
      `${MAX_COLLECTIONS_PER_USER}/${MAX_COLLECTIONS_PER_USER}`,
    );
    expect(screen.getByRole('button', { name: 'Criar nova coleção' })).toBeDisabled();
  });

  it('blocks new creation in CreateCollectionModal at limit while keeping edit mode enabled', () => {
    const existing = makeCollection(1, 'Coleção Editável');
    const { rerender } = renderWithProviders(
      <CreateCollectionModal
        isOpen
        currentCollectionsCount={MAX_COLLECTIONS_PER_USER}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    expect(screen.getByTestId('collection-limit-warning')).toHaveTextContent(
      `Você atingiu o limite máximo de ${MAX_COLLECTIONS_PER_USER} coleções.`,
    );
    expect(screen.getByRole('button', { name: 'CRIAR COLEÇÃO' })).toBeDisabled();

    rerender(
      <ToastProvider>
        <AuthProvider>
          <CreateCollectionModal
            isOpen
            initialCollection={existing}
            currentCollectionsCount={MAX_COLLECTIONS_PER_USER}
            onClose={vi.fn()}
            onSaved={vi.fn()}
          />
          <ToastViewport />
        </AuthProvider>
      </ToastProvider>,
    );

    expect(screen.queryByTestId('collection-limit-warning')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'SALVAR ALTERAÇÕES' })).toBeEnabled();
  });
});
