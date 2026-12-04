import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UploadClipModal } from '@/components/upload/UploadClipModal';
import { UploadSuccessDialog } from '@/components/upload/UploadSuccessDialog';
import { ToastViewport } from '@/components/ui/Toast';
import { ToastProvider } from '@/contexts/toast-context';
import * as ffmpegProcessor from '@/lib/ffmpeg-processor';
import * as r2Upload from '@/lib/r2-upload';
import * as videoUtils from '@/lib/video-utils';
import { clipsService } from '@/services/clips-service';
import type { Clip } from '@/types/clip';

const routerPushMock = vi.fn();
const routerPrefetchMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPushMock,
    prefetch: routerPrefetchMock,
  }),
}));

const MOCK_GAMES = [
  { id: 'g-cs2', name: 'Counter-Strike 2', slug: 'counter-strike-2' },
  { id: 'g-val', name: 'Valorant', slug: 'valorant' },
];

const MOCK_EXTRACTED = {
  durationSeconds: 34.5,
  width: 1920,
  height: 1080,
  resolutionLabel: '1080p',
  aspectRatio: '16:9',
  bitrateKbps: 11180,
  container: 'mp4' as const,
  videoMimeType: 'video/mp4' as const,
  videoSizeBytes: 48_234_496,
  thumbnailBlob: new Blob(['thumb'], { type: 'image/webp' }),
  thumbnailMimeType: 'image/webp' as const,
  thumbnailSizeBytes: 184_320,
  thumbnailPreviewUrl: 'blob:preview-webp',
  technicalMetadata: {
    container: 'mp4' as const,
    width: 1920,
    height: 1080,
    resolution_label: '1080p',
    bitrate_kbps: 11180,
    aspect_ratio: '16:9',
  },
};

const MOCK_CONFIRMED_CLIP: Clip = {
  id: 'clip-uuid-1',
  title: 'Clutch 1v4 de AWP na Mirage',
  description: 'Round decisivo.',
  status: 'ready',
  privacy: 'friends',
  video_url: 'https://cdn.clipai.com.br/video.mp4',
  thumbnail_url: 'https://cdn.clipai.com.br/thumb.webp',
  file_size_bytes: 48_234_496,
  duration_seconds: 34.5,
  mime_type: 'video/mp4',
  technical_metadata: MOCK_EXTRACTED.technicalMetadata,
  views_count: 0,
  likes_count: 0,
  favorites_count: 0,
  is_liked_by_me: false,
  is_favorited_by_me: false,
  author: {
    id: 'u1',
    username: 'fallen_br',
    display_name: 'Gabriel Toledo',
    avatar_url: null,
  },
  game: MOCK_GAMES[0]!,
  tags: ['clutch', 'awp'],
  created_at: '2026-11-21T22:05:00Z',
  updated_at: '2026-11-21T22:06:00Z',
};

describe('UploadClipModal', () => {
  beforeEach(() => {
    routerPushMock.mockClear();
    routerPrefetchMock.mockClear();
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    vi.spyOn(videoUtils, 'extractVideoFilmstripFrames').mockResolvedValue([]);
    vi.spyOn(ffmpegProcessor, 'processClipWithFfmpeg').mockImplementation(
      async ({ onProgress }) => {
        onProgress?.(45);
        onProgress?.(100);
        return {
          file: new File(['encoded-bytes'], 'clutch_mirage-edited.mp4', { type: 'video/mp4' }),
          mimeType: 'video/mp4',
          wasProcessed: true,
        };
      },
    );
    vi.spyOn(clipsService, 'listGames').mockResolvedValue({
      items: MOCK_GAMES,
      page: 1,
      page_size: 50,
      total: 2,
      total_pages: 1,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates required fields and renders preview, tags, privacy and upload completion', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onUploadSuccess = vi.fn();

    vi.spyOn(videoUtils, 'extractVideoMetadataAndThumbnail').mockResolvedValue(MOCK_EXTRACTED);
    vi.spyOn(clipsService, 'requestUploadUrl').mockResolvedValue({
      clip_id: 'clip-uuid-1',
      status: 'pending_upload',
      expires_in: 900,
      video_upload: {
        url: 'https://r2.example.com/video',
        method: 'PUT',
        headers: { 'Content-Type': 'video/mp4', 'Content-Length': '48234496' },
      },
      thumbnail_upload: {
        url: 'https://r2.example.com/thumb',
        method: 'PUT',
        headers: { 'Content-Type': 'image/webp', 'Content-Length': '184320' },
      },
    });
    vi.spyOn(r2Upload, 'uploadFileToPresignedUrl').mockImplementation(
      async (_url, _file, _ct, onProgress) => {
        onProgress(55);
        onProgress(100);
      },
    );
    vi.spyOn(clipsService, 'confirmUpload').mockResolvedValue(MOCK_CONFIRMED_CLIP);

    render(
      <ToastProvider>
        <UploadClipModal isOpen onClose={onClose} onUploadSuccess={onUploadSuccess} />
        <ToastViewport />
      </ToastProvider>,
    );

    // Verify Discord-style studio layout & responsive modal container
    const modalContainer = screen.getByTestId('upload-modal-container');
    expect(modalContainer).toHaveClass(
      'max-w-6xl',
      'max-h-[92dvh]',
      'flex-col',
      'lg:flex-row',
      'rounded-t-bento',
      'sm:rounded-bento',
    );
    expect(screen.getByTestId('upload-mobile-header')).toHaveClass('flex', 'lg:hidden');
    expect(screen.getByTestId('upload-studio-stage')).toHaveClass('bg-bg-deep', 'lg:w-[68%]');
    expect(screen.getByTestId('upload-inspector-sidebar')).toHaveClass(
      'bg-bg-surface',
      'lg:w-[32%]',
    );
    expect(screen.getByText('INFORMAÇÕES DO CLIPE')).toBeInTheDocument();
    expect(screen.getByTestId('upload-inspector-header')).not.toHaveClass('border-b');
    expect(screen.getByTestId('upload-modal-footer')).not.toHaveClass('border-t');
    expect(screen.getByTestId('inspector-settings-group')).toBeInTheDocument();
    expect(screen.getByTestId('expand-description-btn')).toHaveTextContent('Adicionar descrição');
    expect(screen.getByTestId('expand-tags-btn')).toHaveTextContent('Adicionar tags');
    expect(screen.getByTestId('expand-tags-btn')).toHaveTextContent('0/10');
    expect(screen.queryByLabelText('Descrição (opcional)')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Tags (opcional)')).not.toBeInTheDocument();

    // Submits empty form to verify PT-BR validation
    await user.click(screen.getByRole('button', { name: 'ENVIAR CLIPE' }));
    expect(
      screen.getByText('Selecione um vídeo MP4 ou WebM válido para continuar.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Informe um título entre 3 e 120 caracteres.')).toBeInTheDocument();
    expect(screen.getByText('Selecione o jogo do clipe.')).toBeInTheDocument();

    // Select video file
    const file = new File(['video-bytes'], 'clutch_mirage.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), {
      target: { files: [file] },
    });

    await waitFor(() => {
      expect(screen.getByAltText('Pré-visualização da capa gerada do clipe')).toBeInTheDocument();
    });
    expect(screen.getByText('1080p')).toBeInTheDocument();
    expect(screen.getByText('46.0 MB')).toBeInTheDocument();
    expect(screen.getByTestId('inspector-cover-card')).toHaveTextContent('clutch_mirage.mp4');

    // Capture frame button uses min-h-9 and updates thumbnail preview in inspector cover card
    vi.spyOn(videoUtils, 'captureThumbnailFromVideoElement').mockResolvedValueOnce({
      blob: new Blob(['captured-frame'], { type: 'image/webp' }),
      mimeType: 'image/webp',
      sizeBytes: 96_000,
      previewUrl: 'blob:captured-studio-frame',
    });
    const captureBtn = screen.getByTestId('capture-thumbnail-frame-btn');
    expect(captureBtn).toHaveClass('min-h-9');
    await user.click(captureBtn);
    await waitFor(() => {
      expect(screen.getByAltText('Pré-visualização da capa gerada do clipe')).toHaveAttribute(
        'src',
        'blob:captured-studio-frame',
      );
    });

    // Quality segmented track (Original, 720p REC., 480p) and Audio switch synced with stage mute button
    const preset720 = screen.getByTestId('export-preset-720p');
    const preset480 = screen.getByTestId('export-preset-480p');
    expect(preset720).toHaveAttribute('aria-pressed', 'true');
    expect(preset720).toHaveClass('min-h-10', 'bg-bg-elevated', 'text-text-primary', 'shadow-sm');
    expect(preset720).not.toHaveClass('border-success');
    await user.click(preset480);
    expect(preset480).toHaveAttribute('aria-pressed', 'true');
    expect(preset480).toHaveClass('min-h-10', 'bg-bg-elevated', 'text-text-primary', 'shadow-sm');

    const audioSwitch = screen.getByTestId('inspector-audio-switch');
    const stageMuteBtn = screen.getByTestId('stage-mute-toggle-btn');
    expect(audioSwitch).toHaveTextContent('Áudio do clipe');
    expect(audioSwitch).toHaveAttribute('aria-checked', 'true');
    expect(stageMuteBtn).toHaveAttribute('aria-pressed', 'false');
    await user.click(audioSwitch);
    expect(audioSwitch).toHaveAttribute('aria-checked', 'false');
    expect(stageMuteBtn).toHaveAttribute('aria-pressed', 'true');
    await user.click(stageMuteBtn);
    expect(audioSwitch).toHaveAttribute('aria-checked', 'true');

    // Verify inline stage title and inspector cover-card title stay synchronized both ways
    const stageInlineTitle = screen.getByTestId('stage-inline-title-input');
    const titleInput = screen.getByLabelText('Título do clipe');
    expect(stageInlineTitle).toHaveValue('clutch mirage');
    await user.clear(stageInlineTitle);
    await user.type(stageInlineTitle, 'Ace Mirage');
    expect(titleInput).toHaveValue('Ace Mirage');

    await user.clear(titleInput);
    await user.type(titleInput, 'Clutch 1v4 de AWP na Mirage');
    expect(stageInlineTitle).toHaveValue('Clutch 1v4 de AWP na Mirage');
    await user.selectOptions(screen.getByLabelText('Jogo'), 'g-cs2');

    // Expand tags row, test collapse when empty, then expand again and add/remove chips
    await user.click(screen.getByTestId('expand-tags-btn'));
    await user.click(screen.getByRole('button', { name: 'Recolher campo de tags' }));
    expect(screen.getByTestId('expand-tags-btn')).toBeInTheDocument();

    await user.click(screen.getByTestId('expand-tags-btn'));
    const tagInput = screen.getByLabelText('Tags (opcional)');
    await user.type(tagInput, 'a{Enter}');
    expect(screen.getByText('Use pelo menos 2 letras ou números para a tag.')).toBeInTheDocument();
    await user.clear(tagInput);
    await user.type(tagInput, 'clutch{Enter}awp{Enter}mirage{Enter}');
    expect(screen.getByText('#clutch')).toBeInTheDocument();
    expect(screen.getByText('#awp')).toBeInTheDocument();
    expect(screen.getByText('#mirage')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remover tag mirage' }));
    expect(screen.queryByText('#mirage')).not.toBeInTheDocument();

    // Expand description row, test collapse when empty, then expand again and type description
    await user.click(screen.getByTestId('expand-description-btn'));
    await user.click(screen.getByRole('button', { name: 'Recolher campo de descrição' }));
    expect(screen.getByTestId('expand-description-btn')).toBeInTheDocument();

    await user.click(screen.getByTestId('expand-description-btn'));
    await user.type(screen.getByLabelText('Descrição (opcional)'), 'Round decisivo na Mirage.');

    // Privacy segmented track (Público, Amigos, Não-listado) without explanatory paragraph
    const friendsPrivacyBtn = screen.getByTestId('privacy-option-friends');
    expect(friendsPrivacyBtn).toHaveClass('min-h-10');
    expect(friendsPrivacyBtn).toHaveTextContent('Amigos');
    expect(friendsPrivacyBtn).toHaveAttribute(
      'title',
      'Visível apenas para quem está na sua lista de amigos.',
    );
    await user.click(friendsPrivacyBtn);
    expect(friendsPrivacyBtn).toHaveAttribute('aria-pressed', 'true');
    expect(friendsPrivacyBtn).toHaveClass('bg-bg-elevated', 'text-text-primary', 'shadow-sm');
    expect(screen.queryByTestId('privacy-selected-hint')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ENVIAR CLIPE' }));

    await waitFor(() => {
      expect(screen.getByText('SEU CLIPE ESTÁ NO AR!')).toBeInTheDocument();
    });
    expect(onUploadSuccess).toHaveBeenCalledWith(MOCK_CONFIRMED_CLIP);

    // Compact vertical success card swaps studio width (max-w-6xl) to max-w-[420px] with rocket banner
    const successModalContainer = screen.getByTestId('upload-modal-container');
    expect(successModalContainer).toHaveClass('max-w-[420px]');
    expect(successModalContainer).not.toHaveClass('max-w-6xl');

    const successDialog = screen.getByTestId('upload-success-dialog');
    expect(successDialog).toHaveClass(
      'max-w-[420px]',
      'rounded-[26px]',
      'bg-bg-deep/85',
      'will-change-transform',
    );
    expect(successDialog).not.toHaveClass('backdrop-blur-md');
    expect(screen.getByTestId('rocket-launch-illustration')).toBeInTheDocument();
    expect(successDialog).toHaveTextContent(
      '“Clutch 1v4 de AWP na Mirage” já está disponível para assistir e compartilhar.',
    );

    expect(routerPrefetchMock).toHaveBeenCalledWith('/c/clip-uuid-1');
    expect(screen.getByRole('button', { name: 'Ir para o clipe' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fechar e atualizar lista' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Fechar modal de envio' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('displays friendly PT-BR error and supports retry on R2 upload failure', async () => {
    const user = userEvent.setup();

    vi.spyOn(videoUtils, 'extractVideoMetadataAndThumbnail').mockResolvedValue(MOCK_EXTRACTED);
    vi.spyOn(clipsService, 'requestUploadUrl').mockResolvedValue({
      clip_id: 'clip-uuid-1',
      status: 'pending_upload',
      expires_in: 900,
      video_upload: {
        url: 'https://r2.example.com/video',
        method: 'PUT',
        headers: { 'Content-Type': 'video/mp4', 'Content-Length': '48234496' },
      },
      thumbnail_upload: {
        url: 'https://r2.example.com/thumb',
        method: 'PUT',
        headers: { 'Content-Type': 'image/webp', 'Content-Length': '184320' },
      },
    });

    const uploadSpy = vi
      .spyOn(r2Upload, 'uploadFileToPresignedUrl')
      .mockRejectedValueOnce(new r2Upload.R2UploadError('Erro de rede ou CORS no R2.'))
      .mockResolvedValue(undefined);

    vi.spyOn(clipsService, 'confirmUpload').mockResolvedValue(MOCK_CONFIRMED_CLIP);

    render(
      <ToastProvider>
        <UploadClipModal isOpen onClose={vi.fn()} />
        <ToastViewport />
      </ToastProvider>,
    );

    const file = new File(['video-bytes'], 'clutch_mirage.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText('1080p')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText('Jogo'), 'g-cs2');
    await user.click(screen.getByRole('button', { name: 'ENVIAR CLIPE' }));

    await waitFor(() => {
      expect(screen.getByText('Erro de rede ou CORS no R2.')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await waitFor(() => {
      expect(screen.getByText('SEU CLIPE ESTÁ NO AR!')).toBeInTheDocument();
    });
    expect(uploadSpy).toHaveBeenCalledTimes(3);
  });

  it('keeps the video objectUrl stable across re-renders and revokes it only on file change or unmount', async () => {
    const user = userEvent.setup();
    const createUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:stable-video-url-1')
      .mockReturnValueOnce('blob:stable-video-url-2');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    vi.spyOn(videoUtils, 'extractVideoMetadataAndThumbnail').mockResolvedValue(MOCK_EXTRACTED);

    const { unmount } = render(
      <ToastProvider>
        <UploadClipModal isOpen onClose={vi.fn()} />
        <ToastViewport />
      </ToastProvider>,
    );

    const file1 = new File(['video-1'], 'clip_one.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), { target: { files: [file1] } });

    await waitFor(() => {
      expect(screen.getByTestId('clip-video-editor')).toBeInTheDocument();
    });

    const videoEl = screen.getByLabelText(
      'Pré-visualização do editor de clipe',
    ) as HTMLVideoElement;
    expect(videoEl.getAttribute('src')).toBe('blob:stable-video-url-1');
    expect(createUrlSpy).toHaveBeenCalledTimes(1);

    // Trigger multiple modal re-renders (title, description, privacy) -> objectUrl must NOT recreate or revoke
    await user.type(screen.getByLabelText('Título do clipe'), ' editado');
    await user.click(screen.getByTestId('expand-description-btn'));
    await user.type(screen.getByLabelText('Descrição (opcional)'), 'Teste de estabilidade');
    await user.click(screen.getByTestId('privacy-option-friends'));

    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrlSpy).not.toHaveBeenCalledWith('blob:stable-video-url-1');
    expect(videoEl.getAttribute('src')).toBe('blob:stable-video-url-1');

    // Selecting a new file revokes the previous objectUrl and creates a new one
    const file2 = new File(['video-2'], 'clip_two.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), { target: { files: [file2] } });

    await waitFor(() => {
      expect(screen.getByLabelText('Pré-visualização do editor de clipe').getAttribute('src')).toBe(
        'blob:stable-video-url-2',
      );
    });
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:stable-video-url-1');
    expect(createUrlSpy).toHaveBeenCalledTimes(2);

    // Unmounting modal revokes the active objectUrl
    unmount();
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:stable-video-url-2');
  });

  it('closes immediately when empty, and intercepts cancel/close during FFmpeg rendering with Continue and Confirm options', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    vi.spyOn(videoUtils, 'extractVideoMetadataAndThumbnail').mockResolvedValue(MOCK_EXTRACTED);

    let capturedSignal: AbortSignal | undefined;
    vi.spyOn(ffmpegProcessor, 'processClipWithFfmpeg').mockImplementation(
      ({ onProgress, signal }) => {
        capturedSignal = signal;
        onProgress?.(35);
        return new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(
              new ffmpegProcessor.FfmpegProcessingError('Renderização cancelada.', {
                isAborted: true,
              }),
            );
          });
        });
      },
    );

    render(
      <ToastProvider>
        <UploadClipModal isOpen onClose={onClose} />
        <ToastViewport />
      </ToastProvider>,
    );

    // 1. Before selecting a file, clicking Cancel closes immediately without confirmation
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('cancel-upload-confirm-dialog')).not.toBeInTheDocument();
    onClose.mockClear();

    // 2. Load a video file -> clicking backdrop opens confirmation dialog (loaded video guard)
    const file = new File(['video-bytes'], 'clutch_render.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), { target: { files: [file] } });
    await waitFor(() => {
      expect(screen.getByTestId('clip-video-editor')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('upload-modal-backdrop'));
    expect(screen.getByTestId('cancel-upload-confirm-dialog')).toBeInTheDocument();
    expect(screen.getByText(/Você já carregou um vídeo neste formulário/i)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // Escape closes only the confirmation dialog, keeping modal open
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('cancel-upload-confirm-dialog')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // 3. Start FFmpeg rendering
    await user.selectOptions(screen.getByLabelText('Jogo'), 'g-cs2');
    await user.click(screen.getByRole('button', { name: 'ENVIAR CLIPE' }));

    await waitFor(() => {
      expect(screen.getByTestId('render-progress-panel')).toBeInTheDocument();
    });

    // Click "Cancelar renderização" -> opens confirmation dialog instead of aborting immediately
    await user.click(screen.getByRole('button', { name: 'Cancelar renderização' }));
    const confirmDialog = screen.getByTestId('cancel-upload-confirm-dialog');
    expect(confirmDialog).toBeInTheDocument();
    expect(confirmDialog).toHaveTextContent('CANCELAR ENVIO DO CLIPE?');
    expect(confirmDialog).toHaveTextContent(
      /renderização do clipe no navegador continua em andamento/i,
    );
    expect(capturedSignal?.aborted).toBe(false);
    expect(onClose).not.toHaveBeenCalled();

    // Choose "Continuar envio" -> keeps rendering running and closes only the confirmation dialog
    await user.click(screen.getByRole('button', { name: 'Continuar envio' }));
    expect(screen.queryByTestId('cancel-upload-confirm-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('render-progress-panel')).toBeInTheDocument();
    expect(capturedSignal?.aborted).toBe(false);
    expect(onClose).not.toHaveBeenCalled();

    // Click close (X) and choose "Sim, cancelar" -> aborts FFmpeg and closes the modal
    await user.click(screen.getByRole('button', { name: 'Fechar modal de envio' }));
    expect(screen.getByTestId('cancel-upload-confirm-dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sim, cancelar' }));
    expect(capturedSignal?.aborted).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('cancel-upload-confirm-dialog')).not.toBeInTheDocument();
  });

  it('keeps real progress updating while confirmation dialog is open and closes dialog automatically if upload completes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onUploadSuccess = vi.fn();

    vi.spyOn(videoUtils, 'extractVideoMetadataAndThumbnail').mockResolvedValue(MOCK_EXTRACTED);

    let emitFfmpegProgress: ((percent: number) => void) | undefined;
    let resolveFfmpeg!: (value: ffmpegProcessor.ProcessClipResult) => void;
    vi.spyOn(ffmpegProcessor, 'processClipWithFfmpeg').mockImplementation(({ onProgress }) => {
      emitFfmpegProgress = onProgress;
      onProgress?.(53);
      return new Promise((resolve) => {
        resolveFfmpeg = resolve;
      });
    });

    const requestUrlSpy = vi.spyOn(clipsService, 'requestUploadUrl').mockResolvedValue({
      clip_id: 'clip-uuid-1',
      status: 'pending_upload',
      expires_in: 900,
      video_upload: {
        url: 'https://r2.example.com/video',
        method: 'PUT',
        headers: { 'Content-Type': 'video/mp4', 'Content-Length': '48234496' },
      },
      thumbnail_upload: null,
    });
    const r2Spy = vi.spyOn(r2Upload, 'uploadFileToPresignedUrl').mockResolvedValue(undefined);
    const confirmSpy = vi
      .spyOn(clipsService, 'confirmUpload')
      .mockResolvedValue(MOCK_CONFIRMED_CLIP);
    const cancelApiSpy = vi.spyOn(clipsService, 'cancelUpload').mockResolvedValue(undefined);

    render(
      <ToastProvider>
        <UploadClipModal isOpen onClose={onClose} onUploadSuccess={onUploadSuccess} />
        <ToastViewport />
      </ToastProvider>,
    );

    const file = new File(['video-bytes'], 'clutch_progress.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), { target: { files: [file] } });
    await waitFor(() => {
      expect(screen.getByTestId('clip-video-editor')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText('Jogo'), 'g-cs2');
    await user.click(screen.getByRole('button', { name: 'ENVIAR CLIPE' }));

    await waitFor(() => {
      expect(screen.getByTestId('render-progress-panel')).toHaveTextContent('53%');
    });

    await user.click(screen.getByRole('button', { name: 'Cancelar renderização' }));
    const confirmOverlay = screen.getByTestId('cancel-upload-confirm-dialog');
    const confirmCard = screen.getByTestId('cancel-upload-confirm-card');
    expect(confirmOverlay).toHaveClass('flex', 'items-center', 'justify-center', 'p-4');
    expect(confirmCard).toHaveClass('my-auto');
    expect(confirmOverlay.parentElement).toBe(document.body);
    expect(confirmOverlay).toHaveTextContent(/continua em andamento enquanto você decide/i);

    // Real progress continues updating transparently while user decides (segmented HUD bar, no duplicate %)
    act(() => {
      emitFfmpegProgress?.(85);
    });
    const renderPanel = screen.getByTestId('render-progress-panel');
    expect(renderPanel).toHaveTextContent('Renderizando clipe no navegador');
    expect(renderPanel).toHaveTextContent('85%');
    expect(renderPanel).not.toHaveTextContent('(85%)');
    expect(renderPanel).not.toHaveTextContent(/Etapa 1 de 2/i);

    const progressBar = screen.getByRole('progressbar', {
      name: 'Renderizando clipe no navegador',
    });
    expect(progressBar).toHaveAttribute('aria-valuenow', '85');
    expect(progressBar).toHaveAttribute('aria-valuemin', '0');
    expect(progressBar).toHaveAttribute('aria-valuemax', '100');
    const segments = screen.getAllByTestId('progress-segment');
    expect(segments).toHaveLength(28);
    expect(segments.filter((seg) => seg.getAttribute('data-filled') === 'true')).toHaveLength(24);

    // If pipeline completes while confirmation dialog is open, dialog closes cleanly on success
    await act(async () => {
      resolveFfmpeg({
        file: new File(['encoded-bytes'], 'clutch_progress-edited.mp4', { type: 'video/mp4' }),
        mimeType: 'video/mp4',
        wasProcessed: true,
      });
    });

    await waitFor(() => {
      expect(screen.getByText('SEU CLIPE ESTÁ NO AR!')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('cancel-upload-confirm-dialog')).not.toBeInTheDocument();
    expect(requestUrlSpy).toHaveBeenCalledTimes(1);
    expect(r2Spy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(cancelApiSpy).not.toHaveBeenCalled();
    expect(onUploadSuccess).toHaveBeenCalledWith(MOCK_CONFIRMED_CLIP);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('aborts FFmpeg rendering on cancel confirmation without calling backend cancel-upload', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    vi.spyOn(videoUtils, 'extractVideoMetadataAndThumbnail').mockResolvedValue(MOCK_EXTRACTED);

    let capturedSignal: AbortSignal | undefined;
    vi.spyOn(ffmpegProcessor, 'processClipWithFfmpeg').mockImplementation(
      ({ onProgress, signal }) => {
        capturedSignal = signal;
        onProgress?.(42);
        return new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(
              new ffmpegProcessor.FfmpegProcessingError('Renderização cancelada.', {
                isAborted: true,
              }),
            );
          });
        });
      },
    );

    const requestUrlSpy = vi.spyOn(clipsService, 'requestUploadUrl');
    const cancelApiSpy = vi.spyOn(clipsService, 'cancelUpload').mockResolvedValue(undefined);

    render(
      <ToastProvider>
        <UploadClipModal isOpen onClose={onClose} />
        <ToastViewport />
      </ToastProvider>,
    );

    const file = new File(['video-bytes'], 'clutch_cancel_ffmpeg.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), { target: { files: [file] } });
    await waitFor(() => {
      expect(screen.getByTestId('clip-video-editor')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText('Jogo'), 'g-cs2');
    await user.click(screen.getByRole('button', { name: 'ENVIAR CLIPE' }));

    await waitFor(() => {
      expect(screen.getByTestId('render-progress-panel')).toHaveTextContent('42%');
    });

    await user.click(screen.getByRole('button', { name: 'Cancelar renderização' }));
    await user.click(screen.getByRole('button', { name: 'Sim, cancelar' }));

    expect(capturedSignal?.aborted).toBe(true);
    expect(requestUrlSpy).not.toHaveBeenCalled();
    expect(cancelApiSpy).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('aborts R2 upload and calls backend cancel-upload to delete pending clip and R2 objects', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onUploadSuccess = vi.fn();

    vi.spyOn(videoUtils, 'extractVideoMetadataAndThumbnail').mockResolvedValue(MOCK_EXTRACTED);
    vi.spyOn(clipsService, 'requestUploadUrl').mockResolvedValue({
      clip_id: 'clip-uuid-1',
      status: 'pending_upload',
      expires_in: 900,
      video_upload: {
        url: 'https://r2.example.com/video',
        method: 'PUT',
        headers: { 'Content-Type': 'video/mp4', 'Content-Length': '48234496' },
      },
      thumbnail_upload: {
        url: 'https://r2.example.com/thumb',
        method: 'PUT',
        headers: { 'Content-Type': 'image/webp', 'Content-Length': '184320' },
      },
    });

    let capturedR2Signal: AbortSignal | undefined;
    vi.spyOn(r2Upload, 'uploadFileToPresignedUrl').mockImplementation(
      (_url, _file, _ct, onProgress, signal) => {
        capturedR2Signal = signal;
        onProgress(40);
        return new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(
              new r2Upload.R2UploadError('Envio cancelado pelo usuário.', { isAborted: true }),
            );
          });
        });
      },
    );
    const confirmSpy = vi
      .spyOn(clipsService, 'confirmUpload')
      .mockResolvedValue(MOCK_CONFIRMED_CLIP);
    const cancelApiSpy = vi.spyOn(clipsService, 'cancelUpload').mockResolvedValue(undefined);

    render(
      <ToastProvider>
        <UploadClipModal isOpen onClose={onClose} onUploadSuccess={onUploadSuccess} />
        <ToastViewport />
      </ToastProvider>,
    );

    const file = new File(['video-bytes'], 'clutch_r2_abort.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), { target: { files: [file] } });
    await waitFor(() => {
      expect(screen.getByTestId('clip-video-editor')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText('Jogo'), 'g-cs2');
    await user.click(screen.getByRole('button', { name: 'ENVIAR CLIPE' }));

    await waitFor(() => {
      expect(screen.getByTestId('upload-progress-panel')).toHaveTextContent('Enviando clipe');
    });
    const uploadPanel = screen.getByTestId('upload-progress-panel');
    expect(uploadPanel).toHaveTextContent('34%');
    expect(uploadPanel).not.toHaveTextContent(/Etapa 2 de 2/i);
    expect(screen.getByRole('progressbar', { name: 'Enviando clipe' })).toHaveAttribute(
      'aria-valuenow',
      '34',
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar envio' }));
    const confirmDialog = screen.getByTestId('cancel-upload-confirm-dialog');
    expect(confirmDialog).toHaveTextContent(/arquivos já enviados serão removidos/i);
    expect(capturedR2Signal?.aborted).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Sim, cancelar' }));
    expect(capturedR2Signal?.aborted).toBe(true);
    expect(cancelApiSpy).toHaveBeenCalledTimes(1);
    expect(cancelApiSpy).toHaveBeenCalledWith('clip-uuid-1');
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(onUploadSuccess).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('cleans up pending clip on backend if upload fails before user cancels', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    vi.spyOn(videoUtils, 'extractVideoMetadataAndThumbnail').mockResolvedValue(MOCK_EXTRACTED);
    vi.spyOn(clipsService, 'requestUploadUrl').mockResolvedValue({
      clip_id: 'clip-uuid-failed',
      status: 'pending_upload',
      expires_in: 900,
      video_upload: {
        url: 'https://r2.example.com/video',
        method: 'PUT',
        headers: { 'Content-Type': 'video/mp4', 'Content-Length': '48234496' },
      },
      thumbnail_upload: null,
    });
    vi.spyOn(r2Upload, 'uploadFileToPresignedUrl').mockRejectedValueOnce(
      new r2Upload.R2UploadError('Erro de rede ou CORS no R2.'),
    );
    const cancelApiSpy = vi.spyOn(clipsService, 'cancelUpload').mockResolvedValue(undefined);

    render(
      <ToastProvider>
        <UploadClipModal isOpen onClose={onClose} />
        <ToastViewport />
      </ToastProvider>,
    );

    const file = new File(['video-bytes'], 'clutch_r2_fail.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), { target: { files: [file] } });
    await waitFor(() => {
      expect(screen.getByTestId('clip-video-editor')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText('Jogo'), 'g-cs2');
    await user.click(screen.getByRole('button', { name: 'ENVIAR CLIPE' }));

    await waitFor(() => {
      expect(screen.getByText('Erro de rede ou CORS no R2.')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.click(screen.getByRole('button', { name: 'Sim, cancelar' }));

    expect(cancelApiSpy).toHaveBeenCalledTimes(1);
    expect(cancelApiSpy).toHaveBeenCalledWith('clip-uuid-failed');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('controls stage playback, ±5s skip, trim timeline, and current-frame thumbnail capture with error handling', async () => {
    const user = userEvent.setup();
    vi.spyOn(videoUtils, 'extractVideoMetadataAndThumbnail').mockResolvedValue(MOCK_EXTRACTED);
    vi.spyOn(videoUtils, 'extractVideoFilmstripFrames').mockResolvedValue([
      'data:image/jpeg;base64,frame1',
      'data:image/jpeg;base64,frame2',
    ]);
    const captureSpy = vi
      .spyOn(videoUtils, 'captureThumbnailFromVideoElement')
      .mockResolvedValueOnce({
        blob: new Blob(['custom-thumb'], { type: 'image/webp' }),
        mimeType: 'image/webp',
        sizeBytes: 96_000,
        previewUrl: 'blob:custom-frame-thumb',
      })
      .mockRejectedValueOnce(new Error('Canvas blocked'));

    render(
      <ToastProvider>
        <UploadClipModal isOpen onClose={vi.fn()} />
        <ToastViewport />
      </ToastProvider>,
    );

    const file = new File(['video-bytes'], 'clutch_stage_controls.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByTestId('clip-file-input'), { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByTestId('clip-video-editor')).toBeInTheDocument();
    });

    const video = screen.getByLabelText('Pré-visualização do editor de clipe') as HTMLVideoElement;
    const playSpy = vi.spyOn(video, 'play').mockImplementation(async () => {
      fireEvent.play(video);
    });
    const pauseSpy = vi.spyOn(video, 'pause').mockImplementation(() => {
      fireEvent.pause(video);
    });
    Object.defineProperty(video, 'duration', { value: 34.5, configurable: true });

    // Play & Pause controls on stage transport bar
    await user.click(screen.getByRole('button', { name: 'Reproduzir prévia do corte' }));
    expect(playSpy).toHaveBeenCalledTimes(1);
    Object.defineProperty(video, 'paused', { value: false, configurable: true });
    await user.click(screen.getByRole('button', { name: 'Pausar prévia do corte' }));
    expect(pauseSpy).toHaveBeenCalledTimes(1);

    // Skip forward (+5s) and back (-5s)
    await user.click(screen.getByTestId('stage-skip-forward-btn'));
    expect(video.currentTime).toBeCloseTo(5, 1);
    await user.click(screen.getByTestId('stage-skip-back-btn'));
    expect(video.currentTime).toBeCloseTo(0, 1);

    // Seeking queue + seeked callback
    Object.defineProperty(video, 'seeking', { value: true, configurable: true });
    await user.click(screen.getByTestId('stage-skip-forward-btn'));
    Object.defineProperty(video, 'seeking', { value: false, configurable: true });
    fireEvent.seeked(video);
    expect(video.currentTime).toBeCloseTo(5, 1);

    // Video timeUpdate and ended loop back to startTime
    video.currentTime = 12;
    fireEvent.timeUpdate(video);
    video.currentTime = 34.5;
    fireEvent.timeUpdate(video);
    expect(video.currentTime).toBeCloseTo(0, 1);
    fireEvent.ended(video);
    expect(video.currentTime).toBeCloseTo(0, 1);

    // Capture current frame as cover (success -> updates inspector thumbnail card)
    video.currentTime = 8.4;
    await user.click(screen.getByTestId('capture-thumbnail-frame-btn'));
    await waitFor(() => {
      expect(captureSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByAltText('Pré-visualização da capa gerada do clipe')).toHaveAttribute(
        'src',
        'blob:custom-frame-thumb',
      );
    });

    // Capture current frame failure -> renders friendly PT-BR alert
    await user.click(screen.getByTestId('capture-thumbnail-frame-btn'));
    await waitFor(() => {
      expect(
        screen.getByText('Não foi possível capturar o frame atual. Tente outro instante do vídeo.'),
      ).toBeInTheDocument();
    });
  });
});

describe('UploadSuccessDialog launch animations', () => {
  const originalMatchMedia = window.matchMedia;

  const mockReducedMotion = (matches: boolean) => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)' ? matches : false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  };

  beforeEach(() => {
    routerPushMock.mockClear();
    routerPrefetchMock.mockClear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
    vi.restoreAllMocks();
  });

  it('navigates immediately in parallel with 350ms GPU rocket liftoff on "Ir para o clipe"', () => {
    const onClose = vi.fn();

    render(<UploadSuccessDialog uploadedClip={MOCK_CONFIRMED_CLIP} onClose={onClose} />);

    expect(routerPrefetchMock).toHaveBeenCalledWith('/c/clip-uuid-1');

    const goToClipBtn = screen.getByRole('button', { name: 'Ir para o clipe' });
    const closeListBtn = screen.getByRole('button', { name: 'Fechar e atualizar lista' });
    const closeIconBtn = screen.getByRole('button', { name: 'Fechar modal de envio' });

    fireEvent.click(goToClipBtn);

    expect(routerPushMock).toHaveBeenCalledTimes(1);
    expect(routerPushMock).toHaveBeenCalledWith('/c/clip-uuid-1');
    expect(onClose).not.toHaveBeenCalled();

    expect(goToClipBtn).toBeDisabled();
    expect(closeListBtn).toBeDisabled();
    expect(closeIconBtn).toBeDisabled();

    expect(screen.getByTestId('rocket-banner-container')).toHaveClass('overflow-visible');
    expect(screen.getByTestId('rocket-banner-container')).toHaveAttribute(
      'data-launch-action',
      'navigate',
    );
    expect(screen.getByTestId('rocket-body')).toHaveClass(
      'clipai-rocket-body--navigate',
      'will-change-transform',
    );
    expect(screen.getByTestId('rocket-flame')).toHaveClass('clipai-rocket-flame--boost');
    expect(screen.getByTestId('rocket-launch-trail')).toBeInTheDocument();
    expect(screen.getByTestId('upload-success-dialog')).toHaveClass(
      'scale-95',
      'opacity-0',
      'pointer-events-none',
      'will-change-transform',
    );
    expect(screen.queryByTestId('launch-shockwave-effect')).not.toBeInTheDocument();
  });

  it('releases pointer events and calls onClose after 350ms shockwave on "Fechar e atualizar lista"', () => {
    mockReducedMotion(false);
    const onClose = vi.fn();

    render(<UploadSuccessDialog uploadedClip={MOCK_CONFIRMED_CLIP} onClose={onClose} />);

    const goToClipBtn = screen.getByRole('button', { name: 'Ir para o clipe' });
    const closeListBtn = screen.getByRole('button', { name: 'Fechar e atualizar lista' });
    const closeIconBtn = screen.getByRole('button', { name: 'Fechar modal de envio' });

    fireEvent.click(closeListBtn);

    expect(goToClipBtn).toBeDisabled();
    expect(closeListBtn).toBeDisabled();
    expect(closeIconBtn).toBeDisabled();

    expect(screen.getByTestId('upload-success-dialog')).toHaveClass('pointer-events-none');
    expect(screen.getByTestId('rocket-banner-container')).toHaveClass('overflow-visible');
    expect(screen.getByTestId('rocket-banner-container')).toHaveAttribute(
      'data-launch-action',
      'close',
    );
    expect(screen.getByTestId('rocket-body')).toHaveClass(
      'clipai-rocket-body--close',
      'will-change-transform',
    );
    expect(screen.getByTestId('launch-shockwave-effect')).toHaveClass('pointer-events-none');
    expect(screen.queryByTestId('rocket-launch-trail')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(349);
    });
    expect(onClose).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(routerPushMock).not.toHaveBeenCalled();
  });

  it('executes navigation and close immediately when prefers-reduced-motion is active', () => {
    mockReducedMotion(true);
    const onClose = vi.fn();

    const { unmount } = render(
      <UploadSuccessDialog uploadedClip={MOCK_CONFIRMED_CLIP} onClose={onClose} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ir para o clipe' }));
    expect(routerPushMock).toHaveBeenCalledTimes(1);
    expect(routerPushMock).toHaveBeenCalledWith('/c/clip-uuid-1');
    expect(screen.queryByTestId('rocket-launch-trail')).not.toBeInTheDocument();
    unmount();

    render(<UploadSuccessDialog uploadedClip={MOCK_CONFIRMED_CLIP} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Fechar e atualizar lista' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('launch-shockwave-effect')).not.toBeInTheDocument();
  });

  it('clears pending close timeout on unmount to prevent calling onClose after unmount', () => {
    const onClose = vi.fn();

    const { unmount } = render(
      <UploadSuccessDialog uploadedClip={MOCK_CONFIRMED_CLIP} onClose={onClose} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Fechar e atualizar lista' }));
    unmount();

    act(() => {
      vi.advanceTimersByTime(350);
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(routerPushMock).not.toHaveBeenCalled();
  });
});
