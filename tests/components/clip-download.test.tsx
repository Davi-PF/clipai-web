import { createRef } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeroPlayerBento } from '@/components/dashboard/HeroPlayerBento';
import { ClipDetailView } from '@/components/player/ClipDetailView';
import { ToastViewport } from '@/components/ui/Toast';
import { AuthProvider } from '@/contexts/auth-context';
import { ToastProvider } from '@/contexts/toast-context';
import { clearAccessToken, setAccessToken } from '@/lib/api-client';
import { clipsService } from '@/services/clips-service';
import type { Clip, ClipSummary } from '@/types/clip';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

const SAMPLE_CLIP_SUMMARY: ClipSummary = {
  id: 'clip-dl-1',
  slug: 'clutch-mirage-awp',
  title: 'Clutch Mirage AWP',
  privacy: 'public',
  video_url: 'https://cdn.clipai.com.br/raw-original.mp4',
  thumbnail_url: 'https://cdn.clipai.com.br/thumb.webp',
  duration_seconds: 28,
  views_count: 90,
  likes_count: 14,
  favorites_count: 3,
  is_liked: false,
  is_favorited: false,
  is_liked_by_me: false,
  is_favorited_by_me: false,
  author: {
    id: 'user-1',
    username: 'lgods',
    display_name: 'Lgods',
    avatar_url: null,
  },
  game: {
    id: 'g-cs2',
    name: 'CS2',
    slug: 'cs2',
  },
  tags: ['clutch'],
  created_at: '2026-12-10T20:00:00Z',
};

const SAMPLE_CLIP_DETAIL: Clip = {
  ...SAMPLE_CLIP_SUMMARY,
  description: 'Jogada com AWP no bomb A.',
  status: 'ready',
  mime_type: 'video/mp4',
  updated_at: '2026-12-10T20:05:00Z',
};

describe('Watermarked Clip Download Flow (HeroPlayerBento & ClipDetailView)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    clearAccessToken();
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
  });

  it('calls /api/v1/clips/{clipId}/download (not raw video_url), shows loading state, downloads MP4 blob, and preserves original video in player', async () => {
    const user = userEvent.setup();
    setAccessToken('jwt_hero_download');

    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce({
      clipId: SAMPLE_CLIP_SUMMARY.id,
      reactions: [],
    });

    let resolveDownload!: (response: Response) => void;
    const downloadPromise = new Promise<Response>((resolve) => {
      resolveDownload = resolve;
    });
    fetchMock.mockReturnValueOnce(downloadPromise);

    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:https://clipai.com.br/clip-dl-1');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    const cutoutRef = createRef<HTMLDivElement | null>();
    render(
      <ToastProvider>
        <HeroPlayerBento
          clip={SAMPLE_CLIP_SUMMARY}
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
      </ToastProvider>,
    );

    // Player keeps playing raw original video_url alongside ClipWatermarkOverlay
    const videoEl = screen.getByLabelText('Player de vídeo: Clutch Mirage AWP') as HTMLVideoElement;
    expect(videoEl).toHaveAttribute('src', SAMPLE_CLIP_SUMMARY.video_url);
    expect(screen.getByTestId('clip-watermark-overlay')).toBeInTheDocument();

    const downloadBtn = screen.getByTestId('hero-clip-download-button');
    expect(downloadBtn).toHaveTextContent('Baixar');
    expect(downloadBtn).not.toBeDisabled();

    // First click starts download and enters loading state; duplicate click is ignored
    await user.click(downloadBtn);
    expect(downloadBtn).toBeDisabled();
    expect(downloadBtn).toHaveAttribute('aria-busy', 'true');
    expect(downloadBtn).toHaveTextContent('Preparando...');

    await user.click(downloadBtn);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [requestedUrl, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(requestedUrl).toContain('/clips/clip-dl-1/download');
    expect(requestedUrl).not.toContain('raw-original.mp4');
    expect(new Headers(requestInit.headers).get('Authorization')).toBe('Bearer jwt_hero_download');

    // Finish download response
    resolveDownload(
      new Response(new Blob(['watermarked-video'], { type: 'video/mp4' }), {
        status: 200,
        headers: { 'Content-Type': 'video/mp4' },
      }),
    );

    await waitFor(() => {
      expect(downloadBtn).not.toBeDisabled();
    });
    expect(downloadBtn).toHaveTextContent('Baixar');
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:https://clipai.com.br/clip-dl-1');
  });

  it('shows friendly PT-BR error toast and resets loading state when /download fails in ClipDetailView', async () => {
    const user = userEvent.setup();

    vi.spyOn(clipsService, 'getClipBySlug').mockResolvedValueOnce(SAMPLE_CLIP_DETAIL);
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce({
      clipId: SAMPLE_CLIP_DETAIL.id,
      reactions: [],
    });

    fetchMock.mockImplementation(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) {
        return new Response(JSON.stringify({}), { status: 401 });
      }
      if (url.includes('/clips/clip-dl-1/download')) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'INTERNAL_SERVER_ERROR',
              message: 'Erro ao gerar vídeo com marca d’água.',
              request_id: 'req_dl_fail',
            },
          }),
          { status: 500, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <ClipDetailView slug="clutch-mirage-awp" />
          <ToastViewport />
        </AuthProvider>
      </ToastProvider>,
    );

    const downloadBtn = await screen.findByTestId('clip-download-button');
    await user.click(downloadBtn);

    expect(await screen.findByText('Erro ao gerar vídeo com marca d’água.')).toBeInTheDocument();
    expect(downloadBtn).not.toBeDisabled();
    expect(downloadBtn).toHaveTextContent('Baixar');
  });
});
