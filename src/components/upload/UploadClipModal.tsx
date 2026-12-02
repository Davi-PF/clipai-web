'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type SubmitEvent,
} from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, RotateCcw, X } from 'lucide-react';
import { CancelUploadConfirmDialog } from '@/components/upload/CancelUploadConfirmDialog';
import {
  UploadMetadataColumn,
  type UploadFormErrors,
} from '@/components/upload/UploadMetadataColumn';
import { UploadModalFooter } from '@/components/upload/UploadModalFooter';
import { UploadStudioPreviewColumn } from '@/components/upload/UploadStudioPreviewColumn';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/toast-context';
import { useClipUpload } from '@/hooks/useClipUpload';
import { validateClipDescription, validateClipTitle } from '@/lib/validators';
import { clipsService } from '@/services/clips-service';
import {
  getClipShareSlug,
  type Clip,
  type ClipUploadStage,
  type Game,
  type PrivacyLevel,
} from '@/types/clip';

export interface UploadClipModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess?: (clip: Clip) => void;
}

const UPLOAD_FORM_ID = 'upload-clip-form';

function getStageStatusLabel(stage: ClipUploadStage): string {
  switch (stage) {
    case 'rendering':
      return 'Renderizando clipe no navegador';
    case 'preparing':
      return 'Preparando envio';
    case 'uploading_video':
      return 'Enviando clipe';
    case 'uploading_thumbnail':
      return 'Enviando capa';
    case 'confirming':
      return 'Confirmando envio';
    default:
      return '';
  }
}

function getUploadProgressPercent(
  stage: ClipUploadStage,
  renderProgress: number,
  videoProgress: number,
): number {
  switch (stage) {
    case 'rendering':
      return Math.max(2, renderProgress);
    case 'preparing':
      return 5;
    case 'uploading_video':
      return Math.max(8, Math.round(videoProgress * 0.85));
    case 'uploading_thumbnail':
      return 92;
    case 'confirming':
      return 98;
    default:
      return 100;
  }
}

function isActiveUploadStage(stage: ClipUploadStage): boolean {
  return (
    stage === 'rendering' ||
    stage === 'preparing' ||
    stage === 'uploading_video' ||
    stage === 'uploading_thumbnail' ||
    stage === 'confirming'
  );
}

function resolveNextTitleOnFilePick(currentTitle: string, fileName: string): string {
  if (currentTitle.trim()) {
    return currentTitle;
  }
  const baseName = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return baseName.length >= 3 ? baseName.slice(0, 120) : currentTitle;
}

function buildUploadFormErrors(params: {
  hasValidMedia: boolean;
  title: string;
  description: string;
  gameId: string;
}): UploadFormErrors {
  const nextErrors: UploadFormErrors = {};
  if (!params.hasValidMedia) {
    nextErrors.file = 'Selecione um vídeo MP4 ou WebM válido para continuar.';
  }

  const titleCheck = validateClipTitle(params.title);
  if (!titleCheck.valid && titleCheck.errorMessage) {
    nextErrors.title = titleCheck.errorMessage;
  }

  const descCheck = validateClipDescription(params.description);
  if (!descCheck.valid && descCheck.errorMessage) {
    nextErrors.description = descCheck.errorMessage;
  }

  if (!params.gameId) {
    nextErrors.gameId = 'Selecione o jogo do clipe.';
  }

  return nextErrors;
}

async function fetchAvailableGames(): Promise<Game[]> {
  try {
    const res = await clipsService.listGames({ page_size: 50 });
    return res.items;
  } catch {
    return [];
  }
}

function useAvailableGames(isOpen: boolean): { games: Game[]; isLoadingGames: boolean } {
  const [games, setGames] = useState<Game[]>([]);
  const [isLoadingGames, setIsLoadingGames] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let isActive = true;
    setIsLoadingGames(true);
    void fetchAvailableGames().then((items) => {
      if (isActive) {
        setGames(items);
        setIsLoadingGames(false);
      }
    });

    return () => {
      isActive = false;
    };
  }, [isOpen]);

  return { games, isLoadingGames };
}

interface UploadSuccessPanelProps {
  uploadedClip: Clip;
  onClose: () => void;
}

function UploadSuccessPanel({ uploadedClip, onClose }: Readonly<UploadSuccessPanelProps>) {
  return (
    <div className="mx-auto max-w-xl space-y-5 py-4">
      <div className="flex items-start gap-3 rounded-card border border-success bg-success-surface p-4">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1 font-mono text-mono-body text-text-primary">
          <p className="font-semibold">Seu clipe está no ar!</p>
          <p className="break-words text-mono-meta">
            <strong className="break-words">{uploadedClip.title}</strong> foi processado e já pode
            ser reproduzido e compartilhado.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link href={`/c/${getClipShareSlug(uploadedClip)}`} className="block">
          <Button type="button" variant="primary" fullWidth>
            IR PARA O CLIPE
          </Button>
        </Link>
        <Button type="button" variant="secondary" fullWidth onClick={onClose}>
          Fechar e atualizar lista
        </Button>
      </div>
    </div>
  );
}

interface UploadErrorBannerProps {
  message: string;
  onRetry: () => void;
}

function UploadErrorBanner({ message, onRetry }: Readonly<UploadErrorBannerProps>) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-card border border-danger bg-danger-surface p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 flex-1 items-start gap-2 font-mono text-mono-meta text-danger-text">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 break-words">{message}</span>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
        onClick={onRetry}
      >
        Tentar novamente
      </Button>
    </div>
  );
}

export function UploadClipModal({
  isOpen,
  onClose,
  onUploadSuccess,
}: Readonly<UploadClipModalProps>) {
  const { success } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    selectedFile,
    videoPreviewUrl,
    extractedMeta,
    editSettings,
    editEstimate,
    isInspecting,
    inspectionError,
    stage,
    renderProgress,
    videoProgress,
    uploadError,
    uploadedClip,
    selectVideoFile,
    updateEditSettings,
    updateThumbnailFromCapture,
    startUpload,
    cancelUpload,
    resetUploadState,
  } = useClipUpload();

  const { games, isLoadingGames } = useAvailableGames(isOpen);
  const [isDragging, setIsDragging] = useState(false);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [gameId, setGameId] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [privacy, setPrivacy] = useState<PrivacyLevel>('public');
  const [formErrors, setFormErrors] = useState<UploadFormErrors>({});

  const isRendering = stage === 'rendering';
  const isUploading = isActiveUploadStage(stage);
  const shouldConfirmClose =
    stage !== 'success' && (isUploading || isInspecting || Boolean(selectedFile));

  useEffect(() => {
    if (stage === 'success' && isCancelConfirmOpen) {
      setIsCancelConfirmOpen(false);
    }
  }, [stage, isCancelConfirmOpen]);

  const forceCloseModal = useCallback(() => {
    setIsCancelConfirmOpen(false);
    if (isUploading) {
      cancelUpload();
    }
    resetUploadState();
    setTitle('');
    setDescription('');
    setGameId('');
    setTags([]);
    setPrivacy('public');
    setFormErrors({});
    onClose();
  }, [isUploading, cancelUpload, resetUploadState, onClose]);

  const handleContinueUpload = useCallback(() => {
    setIsCancelConfirmOpen(false);
  }, []);

  const handleRequestClose = useCallback(() => {
    if (shouldConfirmClose) {
      setIsCancelConfirmOpen(true);
      return;
    }
    forceCloseModal();
  }, [shouldConfirmClose, forceCloseModal]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      event.preventDefault();
      if (isCancelConfirmOpen) {
        handleContinueUpload();
        return;
      }
      handleRequestClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isCancelConfirmOpen, handleContinueUpload, handleRequestClose]);

  if (!isOpen) {
    return null;
  }

  const handleFilePicked = (file: File | undefined) => {
    if (!file) {
      return;
    }
    setFormErrors((prev) => ({ ...prev, file: undefined }));
    setTitle((prev) => resolveNextTitleOnFilePick(prev, file.name));
    void selectVideoFile(file);
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFilePicked(event.target.files?.[0]);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (!isUploading) {
      handleFilePicked(event.dataTransfer.files[0]);
    }
  };

  const executeUpload = async () => {
    const nextErrors = buildUploadFormErrors({
      hasValidMedia: Boolean(selectedFile && extractedMeta),
      title,
      description,
      gameId,
    });
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const created = await startUpload({
      title,
      description,
      gameId,
      privacy,
      tags,
    });

    if (created) {
      success('Clipe enviado e publicado com sucesso!');
      onUploadSuccess?.(created);
    }
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void executeUpload();
  };

  const stageLabel = getStageStatusLabel(stage);
  const progressPercent = getUploadProgressPercent(stage, renderProgress, videoProgress);
  const isSuccess = stage === 'success' && Boolean(uploadedClip);

  return (
    <>
      <dialog
        open
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="fixed inset-0 z-50 !m-0 flex h-full max-h-none w-full max-w-none items-end justify-center border-0 bg-transparent p-0 text-text-primary backdrop-blur-sm sm:items-center sm:p-4"
      >
        <button
          type="button"
          tabIndex={-1}
          data-testid="upload-modal-backdrop"
          aria-label="Fechar modal de envio ao clicar fora"
          onClick={handleRequestClose}
          style={{ background: 'rgba(6, 28, 44, 0.78)' }}
          className="fixed inset-0"
        />

        <div
          data-testid="upload-modal-container"
          className="relative z-10 flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-bento border border-border-muted bg-bg-surface text-text-primary shadow-2xl sm:rounded-bento"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-muted px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card border border-border-muted bg-bg-deep">
                <BrandLogo variant="icon" size="xs" />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="upload-modal-title"
                  className="font-display text-display-lg uppercase text-text-primary"
                >
                  ENVIAR CLIPE
                </h2>
                <p className="truncate font-mono text-mono-meta text-text-secondary">
                  MP4 ou WebM • até 100 MB e 2 min
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Fechar modal de envio"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>

          {isSuccess && uploadedClip ? (
            <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
              <UploadSuccessPanel uploadedClip={uploadedClip} onClose={forceCloseModal} />
            </div>
          ) : (
            <form
              id={UPLOAD_FORM_ID}
              onSubmit={handleSubmit}
              noValidate
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
                <div
                  data-testid="upload-studio-grid"
                  className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6"
                >
                  <UploadStudioPreviewColumn
                    fileInputRef={fileInputRef}
                    selectedFile={selectedFile}
                    videoPreviewUrl={videoPreviewUrl}
                    extractedMeta={extractedMeta}
                    editSettings={editSettings}
                    editEstimate={editEstimate}
                    isInspecting={isInspecting}
                    isUploading={isUploading}
                    isDragging={isDragging}
                    inspectionError={inspectionError}
                    fileError={formErrors.file}
                    onSetDragging={setIsDragging}
                    onDrop={handleDrop}
                    onFileInputChange={handleFileInputChange}
                    onUpdateEditSettings={updateEditSettings}
                    onCaptureThumbnail={updateThumbnailFromCapture}
                  />

                  <UploadMetadataColumn
                    title={title}
                    description={description}
                    gameId={gameId}
                    tags={tags}
                    privacy={privacy}
                    qualityPreset={editSettings?.preset ?? '720p'}
                    hasVideoSelected={Boolean(selectedFile && extractedMeta)}
                    editEstimate={editEstimate}
                    games={games}
                    isLoadingGames={isLoadingGames}
                    isUploading={isUploading}
                    formErrors={formErrors}
                    onChangeTitle={setTitle}
                    onChangeDescription={setDescription}
                    onChangeGameId={setGameId}
                    onChangeTags={setTags}
                    onChangeQualityPreset={(preset) => updateEditSettings({ preset })}
                    onChangePrivacy={setPrivacy}
                  />
                </div>

                {stage === 'error' && uploadError && (
                  <UploadErrorBanner message={uploadError} onRetry={() => void executeUpload()} />
                )}
              </div>

              <UploadModalFooter
                formId={UPLOAD_FORM_ID}
                fileName={selectedFile?.name ?? null}
                editEstimate={editEstimate}
                isRendering={isRendering}
                isUploading={isUploading}
                isInspecting={isInspecting}
                stageLabel={stageLabel}
                progressPercent={progressPercent}
                onCancel={handleRequestClose}
              />
            </form>
          )}
        </div>
      </dialog>

      <CancelUploadConfirmDialog
        isOpen={isCancelConfirmOpen && stage !== 'success'}
        isRendering={isRendering}
        isUploading={isUploading}
        onContinue={handleContinueUpload}
        onConfirmCancel={forceCloseModal}
      />
    </>
  );
}
