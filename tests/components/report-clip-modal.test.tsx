import { createRef } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeroPlayerBento } from '@/components/dashboard/HeroPlayerBento';
import { ClipDetailView } from '@/components/player/ClipDetailView';
import { ReportClipModal } from '@/components/player/ReportClipModal';
import { ToastViewport } from '@/components/ui/Toast';
import { ToastProvider } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { clipsService } from '@/services/clips-service';
import type { User } from '@/types/api';
import type { Clip } from '@/types/clip';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

const mockAuth: { user: User | null; isLoading: boolean } = {
  user: null,
  isLoading: false,
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockAuth.user,
    isAuthenticated: Boolean(mockAuth.user),
    isLoading: mockAuth.isLoading,
  }),
}));

vi.mock('@/contexts/auth-context', () => ({
  useOptionalAuth: () => ({
    user: mockAuth.user,
    isAuthenticated: Boolean(mockAuth.user),
    isLoading: mockAuth.isLoading,
  }),
}));

const SAMPLE_CLIP: Clip = {
  id: 'clip-report-1',
  slug: 'ace-ascent',
  title: 'Ace de Vandal na Ascent',
  description: 'Round eco perfeito.',
  status: 'ready',
  privacy: 'public',
  video_url: 'https://cdn.clipai.com.br/video.mp4',
  thumbnail_url: 'https://cdn.clipai.com.br/thumb.webp',
  file_size_bytes: null,
  duration_seconds: 28,
  mime_type: 'video/mp4',
  technical_metadata: null,
  views_count: 42,
  likes_count: 9,
  favorites_count: 3,
  is_liked_by_me: false,
  is_favorited_by_me: false,
  author: {
    id: 'owner-1',
    username: 'aspas_br',
    display_name: 'Erick Santos',
    avatar_url: null,
  },
  game: {
    id: 'g-val',
    name: 'Valorant',
    slug: 'valorant',
  },
  tags: ['ace'],
  created_at: '2026-11-21T20:00:00Z',
  updated_at: '2026-11-21T20:00:00Z',
};

const OTHER_USER: User = {
  id: 'viewer-2',
  username: 'viewer_br',
  email: 'viewer@clipai.com.br',
  display_name: 'Viewer BR',
  avatar_url: null,
  is_email_verified: true,
  is_2fa_enabled: false,
};

const OWNER_USER: User = {
  id: 'owner-1',
  username: 'aspas_br',
  email: 'aspas@clipai.com.br',
  display_name: 'Erick Santos',
  avatar_url: null,
  is_email_verified: true,
  is_2fa_enabled: false,
};

beforeEach(() => {
  mockAuth.user = null;
  mockAuth.isLoading = false;
  vi.spyOn(clipsService, 'getClipBySlug').mockResolvedValue(SAMPLE_CLIP);
  vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValue({
    clipId: SAMPLE_CLIP.id,
    reactions: [],
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ReportClipModal & ClipDetailView Report Trigger', () => {
  it('warns unauthenticated users, hides button for owner, and submits report for authenticated non-owners', async () => {
    const user = userEvent.setup();
    const reportSpy = vi.spyOn(clipsService, 'reportClip').mockResolvedValue({
      id: 'rep-99',
      clip_id: SAMPLE_CLIP.id,
      clip_title_snapshot: SAMPLE_CLIP.title,
      clip_slug_snapshot: SAMPLE_CLIP.slug!,
      reason: 'hate_speech',
      description: 'Linguagem ofensiva no áudio.',
      status: 'pending',
      created_at: '2026-12-03T16:10:00Z',
    });

    // 1. Anonymous visitor sees Denunciar and gets login warning toast without opening modal
    const { rerender } = render(
      <ToastProvider>
        <ClipDetailView slug={SAMPLE_CLIP.slug!} />
        <ToastViewport />
      </ToastProvider>,
    );
    await waitFor(() => {
      expect(screen.getByText(SAMPLE_CLIP.title)).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('report-clip-button'));
    expect(screen.queryByTestId('report-clip-modal')).not.toBeInTheDocument();
    expect(
      screen.getByText('Faça login para curtir, favoritar ou salvar em coleções.'),
    ).toBeInTheDocument();

    // 2. Clip owner does NOT see Denunciar
    mockAuth.user = OWNER_USER;
    rerender(
      <ToastProvider>
        <ClipDetailView slug={SAMPLE_CLIP.slug!} />
        <ToastViewport />
      </ToastProvider>,
    );
    expect(screen.queryByTestId('report-clip-button')).not.toBeInTheDocument();

    // 3. Authenticated non-owner sees Denunciar and submits ReportClipModal
    mockAuth.user = OTHER_USER;
    rerender(
      <ToastProvider>
        <ClipDetailView slug={SAMPLE_CLIP.slug!} />
        <ToastViewport />
      </ToastProvider>,
    );

    await user.click(screen.getByTestId('report-clip-button'));
    expect(screen.getByTestId('report-clip-modal')).toBeInTheDocument();

    // Verify all 6 PT-BR reason options
    for (const label of [
      'Spam',
      'Assédio',
      'Discurso de ódio',
      'Conteúdo impróprio',
      'Direitos autorais',
      'Outro',
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }

    await user.click(screen.getByLabelText('Discurso de ódio'));
    await user.type(screen.getByLabelText(/Detalhes adicionais/i), 'Linguagem ofensiva no áudio.');
    expect(screen.getByText('28/500')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Enviar denúncia' }));

    await waitFor(() => {
      expect(reportSpy).toHaveBeenCalledWith(SAMPLE_CLIP.id, {
        reason: 'hate_speech',
        description: 'Linguagem ofensiva no áudio.',
      });
      expect(screen.getByText('Denúncia enviada para análise.')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('report-clip-modal')).not.toBeInTheDocument();
  });

  it('shows Denunciar in HeroPlayerBento for non-owners, warns when logged out, and hides for owner', async () => {
    const user = userEvent.setup();
    const cutoutRef = createRef<HTMLDivElement | null>();

    const renderHero = () => (
      <ToastProvider>
        <HeroPlayerBento
          clip={SAMPLE_CLIP}
          isLoading={false}
          isSidebarCollapsed={false}
          isLikePending={false}
          isFavoritePending={false}
          onToggleSidebar={vi.fn()}
          onPlayStart={vi.fn()}
          onToggleLike={vi.fn()}
          onToggleFavorite={vi.fn()}
          onOpenSaveCollection={vi.fn()}
          onCopyLink={vi.fn()}
          onOpenUpload={vi.fn()}
          quickFiltersSlot={<div />}
          cutoutRef={cutoutRef}
        />
        <ToastViewport />
      </ToastProvider>
    );

    const { rerender } = render(renderHero());
    await user.click(screen.getByTestId('hero-clip-report-button'));
    expect(screen.getByText('Faça login para denunciar clipes.')).toBeInTheDocument();
    expect(screen.queryByTestId('report-clip-modal')).not.toBeInTheDocument();

    mockAuth.user = OWNER_USER;
    rerender(renderHero());
    expect(screen.queryByTestId('hero-clip-report-button')).not.toBeInTheDocument();

    mockAuth.user = OTHER_USER;
    rerender(renderHero());
    await user.click(screen.getByTestId('hero-clip-report-button'));
    expect(screen.getByTestId('report-clip-modal')).toBeInTheDocument();
  });

  it('validates missing reason and requires at least 5 trimmed chars when reason is other', async () => {
    const user = userEvent.setup();
    const reportSpy = vi.spyOn(clipsService, 'reportClip');

    render(
      <ToastProvider>
        <ReportClipModal
          clipId="clip-report-1"
          clipTitle="Ace de Vandal na Ascent"
          isOpen
          onClose={vi.fn()}
        />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Enviar denúncia' }));
    expect(screen.getByTestId('report-clip-error')).toHaveTextContent(
      'Selecione um motivo para a denúncia.',
    );
    expect(reportSpy).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText('Outro'));
    expect(screen.getByText('(obrigatório)')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Detalhes adicionais/i), '  abc  ');
    await user.click(screen.getByRole('button', { name: 'Enviar denúncia' }));
    expect(screen.getByTestId('report-clip-error')).toHaveTextContent(
      'Descreva o motivo com pelo menos 5 caracteres.',
    );
    expect(reportSpy).not.toHaveBeenCalled();
  });

  it('handles 409 conflict and generic errors inline without closing the modal', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    vi.spyOn(clipsService, 'reportClip')
      .mockRejectedValueOnce(
        new ApiClientError({
          status: 409,
          code: 'CONFLICT',
          message: 'Conflito genérico',
        }),
      )
      .mockRejectedValueOnce(new Error('Network down'));

    render(
      <ToastProvider>
        <ReportClipModal
          clipId="clip-report-1"
          clipTitle="Ace de Vandal na Ascent"
          isOpen
          onClose={onClose}
        />
        <ToastViewport />
      </ToastProvider>,
    );

    await user.click(screen.getByLabelText('Spam'));
    await user.click(screen.getByRole('button', { name: 'Enviar denúncia' }));

    await waitFor(() => {
      expect(screen.getByTestId('report-clip-error')).toHaveTextContent(
        'Você já possui uma denúncia pendente para este clipe.',
      );
    });
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Enviar denúncia' }));
    await waitFor(() => {
      expect(screen.getByTestId('report-clip-error')).toHaveTextContent(
        'Não foi possível enviar a denúncia. Tente novamente.',
      );
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes via Escape, backdrop click, X button, and Cancelar', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <ToastProvider>
        <ReportClipModal
          clipId="clip-report-1"
          clipTitle="Ace de Vandal na Ascent"
          isOpen
          onClose={onClose}
        />
      </ToastProvider>,
    );

    await user.keyboard('{Escape}');
    await user.click(screen.getByTestId('report-clip-modal-backdrop'));
    await user.click(screen.getByTestId('report-clip-modal-close'));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onClose).toHaveBeenCalledTimes(4);
  });
});
