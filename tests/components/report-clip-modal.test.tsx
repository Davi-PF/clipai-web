import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ReportClipModal & ClipDetailView Report Trigger', () => {
  it('shows Denunciar button only for authenticated non-owners and submits a report with PT-BR toast', async () => {
    const user = userEvent.setup();
    const reportSpy = vi.spyOn(clipsService, 'reportClip').mockResolvedValue({
      id: 'rep-99',
      clip_id: SAMPLE_CLIP.id,
      clip_title_snapshot: SAMPLE_CLIP.title,
      clip_slug_snapshot: SAMPLE_CLIP.slug!,
      reason: 'harassment',
      description: 'Linguagem ofensiva no áudio.',
      status: 'pending',
      created_at: '2026-12-03T16:10:00Z',
      message: 'Denúncia enviada para análise da moderação.',
    });

    // 1. Anonymous visitor does not see Denunciar
    const { rerender } = render(
      <ToastProvider>
        <ClipDetailView slug={SAMPLE_CLIP.slug!} />
        <ToastViewport />
      </ToastProvider>,
    );
    await waitFor(() => {
      expect(screen.getByText(SAMPLE_CLIP.title)).toBeInTheDocument();
    });
    expect(screen.queryByTestId('report-clip-button')).not.toBeInTheDocument();

    // 2. Clip owner does not see Denunciar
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

    const reportBtn = screen.getByTestId('report-clip-button');
    await user.click(reportBtn);
    expect(screen.getByTestId('report-clip-modal')).toBeInTheDocument();

    await user.click(screen.getByLabelText('Assédio ou discurso de ódio'));
    await user.type(screen.getByLabelText('Detalhes (opcional)'), 'Linguagem ofensiva no áudio.');
    expect(screen.getByText('28/500')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ENVIAR DENÚNCIA' }));

    await waitFor(() => {
      expect(reportSpy).toHaveBeenCalledWith(SAMPLE_CLIP.id, {
        reason: 'harassment',
        description: 'Linguagem ofensiva no áudio.',
      });
      expect(screen.getByText('Denúncia enviada para análise da moderação.')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('report-clip-modal')).not.toBeInTheDocument();
  });

  it('handles 409 conflict toast cleanly when user already has a pending report', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    vi.spyOn(clipsService, 'reportClip').mockRejectedValueOnce(
      new ApiClientError({
        status: 409,
        code: 'CONFLICT',
        message: 'Você já possui uma denúncia pendente para este clipe.',
      }),
    );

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

    await user.click(screen.getByLabelText('Spam ou enganoso'));
    await user.click(screen.getByRole('button', { name: 'ENVIAR DENÚNCIA' }));

    await waitFor(() => {
      expect(
        screen.getByText('Você já possui uma denúncia pendente para este clipe.'),
      ).toBeInTheDocument();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
