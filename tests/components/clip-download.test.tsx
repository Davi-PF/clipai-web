import { createRef } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

describe('Watermarked Clip Download HUD Popover & Live Preview (HeroPlayerBento & ClipDetailView)', () => {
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

  it('opens tactical HUD popover with 16:9 minimap, visual style cards, creator signature switch, live preview sync, and closes on close button / Escape / click outside / completion', async () => {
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

    const videoEl = screen.getByLabelText('Player de vídeo: Clutch Mirage AWP') as HTMLVideoElement;
    expect(videoEl).toHaveAttribute('src', SAMPLE_CLIP_SUMMARY.video_url);

    const watermark = screen.getByTestId('clip-watermark-overlay');
    expect(watermark).toHaveAttribute('data-position', 'bottom-left');
    expect(watermark).toHaveAttribute('data-variant', 'full');

    const triggerBtn = screen.getByTestId('hero-clip-download-button');
    expect(triggerBtn).toHaveTextContent('Baixar');
    expect(triggerBtn).toHaveAttribute('aria-expanded', 'false');

    // Open popover and verify tactical header + close button + Escape + outside click
    await user.click(triggerBtn);
    const popover = screen.getByTestId('clip-download-popover');
    expect(popover).toHaveClass('w-[320px]', 'sm:w-[340px]', 'backdrop-blur-md');
    expect(within(popover).getByText('PREVIEW AO VIVO')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "Fechar opções de marca d'água" }));
    expect(screen.queryByTestId('clip-download-popover')).not.toBeInTheDocument();

    await user.click(triggerBtn);
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('clip-download-popover')).not.toBeInTheDocument();

    await user.click(triggerBtn);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId('clip-download-popover')).not.toBeInTheDocument();

    // Re-open popover and test 16:9 HUD minimap + visual style cards + creator signature
    await user.click(triggerBtn);

    const hudMinimap = screen.getByTestId('watermark-position-hud');
    expect(hudMinimap).toHaveClass('aspect-video');
    expect(screen.getByTestId('watermark-hud-status')).toHaveTextContent('POS: INF. ESQ.');
    expect(screen.getByTestId('watermark-hud-preview')).toHaveTextContent('CLIPAÍ');
    expect(screen.getByTestId('watermark-variant-full-active')).toBeInTheDocument();

    // Switch to top-right in HUD minimap -> both HUD status and live player preview update
    await user.click(screen.getByTestId('watermark-position-top-right'));
    expect(screen.getByTestId('watermark-hud-status')).toHaveTextContent('POS: SUP. DIR.');
    expect(watermark).toHaveAttribute('data-position', 'top-right');
    expect(watermark).toHaveClass('right-4', 'top-4');

    // Switch to icon-only visual style card -> active dot moves and mini-preview hides wordmark
    await user.click(screen.getByTestId('watermark-variant-icon'));
    expect(screen.getByTestId('watermark-variant-icon-active')).toBeInTheDocument();
    expect(screen.queryByTestId('watermark-variant-full-active')).not.toBeInTheDocument();
    expect(watermark).toHaveAttribute('data-variant', 'icon');
    expect(screen.queryByTestId('clip-watermark-wordmark')).not.toBeInTheDocument();
    expect(screen.getByTestId('watermark-hud-preview')).not.toHaveTextContent('CLIPAÍ');

    // Toggle creator signature card -> @lgods appears in both HUD mini-preview and player watermark
    const usernameSwitch = screen.getByTestId('watermark-include-username-switch');
    expect(usernameSwitch).toHaveTextContent('Assinatura do criador');
    expect(usernameSwitch).toHaveTextContent('@lgods');
    expect(usernameSwitch).toHaveAttribute('aria-checked', 'false');
    await user.click(usernameSwitch);
    expect(usernameSwitch).toHaveAttribute('aria-checked', 'true');
    const hudPreview = screen.getByTestId('watermark-hud-preview');
    expect(hudPreview).toHaveClass('flex-col', 'items-end', 'text-right');
    expect(hudPreview).toHaveTextContent('@lgods');
    expect(screen.getByTestId('clip-watermark-username')).toHaveTextContent('@lgods');

    // Confirm download inside popover -> PREPARANDO MP4... loading state + duplicate click guard
    const confirmBtn = screen.getByTestId('clip-download-confirm-button');
    expect(confirmBtn).toHaveTextContent('BAIXAR MP4');
    await user.click(confirmBtn);
    expect(confirmBtn).toBeDisabled();
    expect(confirmBtn).toHaveAttribute('aria-busy', 'true');
    expect(confirmBtn).toHaveTextContent('PREPARANDO MP4...');

    await user.click(confirmBtn);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [requestedUrl, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(requestedUrl).toContain(
      '/clips/clip-dl-1/download?position=top-right&variant=icon&include_username=true',
    );
    expect(requestedUrl).not.toContain('raw-original.mp4');
    expect(new Headers(requestInit.headers).get('Authorization')).toBe('Bearer jwt_hero_download');

    // Complete download -> popover closes automatically and blob download executes
    resolveDownload(
      new Response(new Blob(['watermarked-video'], { type: 'video/mp4' }), {
        status: 200,
        headers: { 'Content-Type': 'video/mp4' },
      }),
    );

    await waitFor(() => {
      expect(screen.queryByTestId('clip-download-popover')).not.toBeInTheDocument();
    });
    expect(triggerBtn).toHaveTextContent('Baixar');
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

    const triggerBtn = await screen.findByTestId('clip-download-button');
    await user.click(triggerBtn);

    await user.click(screen.getByTestId('watermark-position-bottom-right'));
    expect(screen.getByTestId('watermark-hud-status')).toHaveTextContent('POS: INF. DIR.');

    const confirmBtn = screen.getByTestId('clip-download-confirm-button');
    await user.click(confirmBtn);

    expect(await screen.findByText('Erro ao gerar vídeo com marca d’água.')).toBeInTheDocument();
    expect(confirmBtn).not.toBeDisabled();
    expect(confirmBtn).toHaveTextContent('BAIXAR MP4');
    expect(
      fetchMock.mock.calls.some(([url]) =>
        String(url).includes(
          '/clips/clip-dl-1/download?position=bottom-right&variant=full&include_username=false',
        ),
      ),
    ).toBe(true);
  });
});
