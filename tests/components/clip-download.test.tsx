import { createRef } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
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
  thumbnail_url: null,
  description: 'Jogada com AWP no bomb A.',
  status: 'ready',
  mime_type: 'video/mp4',
  updated_at: '2026-12-10T20:05:00Z',
};

describe('Watermarked Clip Download Modal — Two-Column Clean Preview & Cover-Backed 3x3 Mini Selector', () => {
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

  it('opens two-column modal with clean main preview (optional cover toggle) and cover-backed label-free 3x3 mini selector, syncs both grids, and downloads with query params', async () => {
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

    const triggerBtn = screen.getByTestId('hero-clip-download-button');
    expect(triggerBtn).toHaveTextContent('Baixar');
    expect(triggerBtn).toHaveAttribute('aria-expanded', 'false');

    // Open two-column modal and verify backdrop + header + close paths
    await user.click(triggerBtn);
    const modal = screen.getByTestId('clip-download-modal');
    expect(modal).toHaveAttribute('aria-modal', 'true');
    expect(modal).toHaveClass('fixed', 'inset-0', 'z-50', 'backdrop-blur-sm');
    expect(screen.getByTestId('clip-download-modal-surface')).toHaveClass(
      'max-w-4xl',
      'bg-bg-surface',
    );
    expect(within(modal).getByText("CONFIGURAR MARCA D'ÁGUA")).toBeInTheDocument();
    expect(within(modal).getByText('PREVIEW AO VIVO')).toBeInTheDocument();

    // Close via X, Cancelar, backdrop click, and Escape
    await user.click(screen.getByTestId('clip-download-modal-close'));
    expect(screen.queryByTestId('clip-download-modal')).not.toBeInTheDocument();

    await user.click(triggerBtn);
    await user.click(screen.getByTestId('clip-download-cancel-button'));
    expect(screen.queryByTestId('clip-download-modal')).not.toBeInTheDocument();

    await user.click(triggerBtn);
    await user.click(screen.getByTestId('clip-download-modal-backdrop'));
    expect(screen.queryByTestId('clip-download-modal')).not.toBeInTheDocument();

    await user.click(triggerBtn);
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('clip-download-modal')).not.toBeInTheDocument();

    // Re-open modal: left main preview opens CLEAN (no cover img by default)
    await user.click(triggerBtn);
    const mainPreviewStage = screen.getByTestId('watermark-preview-stage');
    expect(mainPreviewStage).toHaveClass('aspect-video');
    expect(within(mainPreviewStage).queryByRole('img')).not.toBeInTheDocument();

    // Optional toggle shows/hides clip cover in the main left preview stage
    const coverToggleBtn = screen.getByTestId('watermark-preview-cover-toggle');
    expect(coverToggleBtn).toHaveTextContent('Ver com capa');
    expect(coverToggleBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(coverToggleBtn);
    expect(coverToggleBtn).toHaveTextContent('Ocultar capa');
    expect(coverToggleBtn).toHaveAttribute('aria-pressed', 'true');
    expect(within(mainPreviewStage).getByAltText('Prévia de Clutch Mirage AWP')).toHaveAttribute(
      'src',
      SAMPLE_CLIP_SUMMARY.thumbnail_url,
    );

    await user.click(coverToggleBtn);
    expect(coverToggleBtn).toHaveTextContent('Ver com capa');
    expect(within(mainPreviewStage).queryByRole('img')).not.toBeInTheDocument();

    // Right column mini-selector displays clip cover + label-free 3x3 grid
    const miniStage = screen.getByTestId('watermark-position-mini-stage');
    expect(miniStage).toHaveClass('aspect-video');
    expect(within(miniStage).getByAltText('Capa de Clutch Mirage AWP')).toHaveAttribute(
      'src',
      SAMPLE_CLIP_SUMMARY.thumbnail_url,
    );
    const miniGrid = screen.getByTestId('watermark-position-grid-controls');
    expect(miniGrid).toHaveClass('grid-cols-3', 'grid-rows-3');
    for (const removedLabel of ['Sup. Esq.', 'Meio Esq.', 'Inf. Dir.', 'Inf. Esq.', 'Centro']) {
      expect(within(miniGrid).queryByText(removedLabel)).not.toBeInTheDocument();
    }

    const stageWatermark = within(mainPreviewStage).getByTestId('clip-watermark-overlay');
    expect(stageWatermark).toHaveAttribute('data-position', 'bottom-left');
    expect(screen.getByTestId('watermark-hud-status')).toHaveTextContent('POS: INF. ESQ.');

    // Selecting positions in the right cover-backed mini-grid syncs left main preview
    const miniGridChecks = [
      { label: 'Superior centro', pos: 'top-center', status: 'POS: SUP. CENTRO' },
      { label: 'Meio esquerdo', pos: 'middle-left', status: 'POS: MEIO ESQ.' },
      { label: 'Centro', pos: 'center', status: 'POS: CENTRO' },
      { label: 'Meio direito', pos: 'middle-right', status: 'POS: MEIO DIR.' },
      { label: 'Inferior centro', pos: 'bottom-center', status: 'POS: INF. CENTRO' },
    ] as const;

    for (const check of miniGridChecks) {
      const miniBtn = within(miniGrid).getByRole('button', { name: check.label });
      await user.click(miniBtn);
      expect(miniBtn).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByTestId(`watermark-position-${check.pos}-dot`)).toBeInTheDocument();
      expect(screen.getByTestId(`watermark-stage-cell-${check.pos}`)).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(stageWatermark).toHaveAttribute('data-position', check.pos);
      expect(screen.getByTestId('watermark-hud-status')).toHaveTextContent(check.status);
    }

    // Clicking a square in the left main preview syncs the right mini-grid
    await user.click(screen.getByTestId('watermark-stage-cell-top-right'));
    expect(screen.getByTestId('watermark-position-top-right')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(stageWatermark).toHaveAttribute('data-position', 'top-right');
    expect(screen.getByTestId('watermark-hud-status')).toHaveTextContent('POS: SUP. DIR.');

    // Switch style to Só ícone -> wordmark disappears from main preview watermark
    await user.click(screen.getByTestId('watermark-variant-icon'));
    expect(stageWatermark).toHaveAttribute('data-variant', 'icon');
    expect(
      within(mainPreviewStage).queryByTestId('clip-watermark-wordmark'),
    ).not.toBeInTheDocument();

    // Toggle @lgods switch -> @lgods stacks below logo in main preview
    const usernameSwitch = screen.getByTestId('watermark-include-username-switch');
    expect(usernameSwitch).toHaveTextContent('Incluir @lgods');
    expect(usernameSwitch).toHaveAttribute('aria-checked', 'false');
    await user.click(usernameSwitch);
    expect(usernameSwitch).toHaveAttribute('aria-checked', 'true');
    expect(within(mainPreviewStage).getByTestId('clip-watermark-username')).toHaveTextContent(
      '@lgods',
    );

    // Confirm download -> BAIXANDO... loading state + duplicate click guard
    const confirmBtn = screen.getByTestId('clip-download-confirm-button');
    expect(confirmBtn).toHaveTextContent('BAIXAR MP4');
    await user.click(confirmBtn);
    expect(confirmBtn).toBeDisabled();
    expect(confirmBtn).toHaveAttribute('aria-busy', 'true');
    expect(confirmBtn).toHaveTextContent('BAIXANDO...');

    await user.click(confirmBtn);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [requestedUrl, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(requestedUrl).toContain(
      '/clips/clip-dl-1/download?position=top-right&variant=icon&include_username=true',
    );
    expect(requestedUrl).not.toContain('raw-original.mp4');
    expect(new Headers(requestInit.headers).get('Authorization')).toBe('Bearer jwt_hero_download');

    // Complete download -> modal closes automatically and blob download executes
    resolveDownload(
      new Response(new Blob(['watermarked-video'], { type: 'video/mp4' }), {
        status: 200,
        headers: { 'Content-Type': 'video/mp4' },
      }),
    );

    await waitFor(() => {
      expect(screen.queryByTestId('clip-download-modal')).not.toBeInTheDocument();
    });
    expect(triggerBtn).toHaveTextContent('Baixar');
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:https://clipai.com.br/clip-dl-1');
  });

  it('hides cover toggle and mini cover image when thumbnail is null, syncs center position, and shows PT-BR error toast on failure in ClipDetailView', async () => {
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

    expect(screen.queryByTestId('watermark-preview-cover-toggle')).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId('watermark-position-mini-stage')).queryByRole('img'),
    ).not.toBeInTheDocument();

    const miniCenterBtn = within(screen.getByTestId('watermark-position-grid-controls')).getByRole(
      'button',
      { name: 'Centro' },
    );
    await user.click(miniCenterBtn);
    expect(screen.getByTestId('watermark-stage-cell-center')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByTestId('watermark-hud-status')).toHaveTextContent('POS: CENTRO');

    const confirmBtn = screen.getByTestId('clip-download-confirm-button');
    await user.click(confirmBtn);

    expect(await screen.findByText('Erro ao gerar vídeo com marca d’água.')).toBeInTheDocument();
    expect(confirmBtn).not.toBeDisabled();
    expect(confirmBtn).toHaveTextContent('BAIXAR MP4');
    expect(
      fetchMock.mock.calls.some(([url]) =>
        String(url).includes(
          '/clips/clip-dl-1/download?position=center&variant=full&include_username=false',
        ),
      ),
    ).toBe(true);
  });
});
