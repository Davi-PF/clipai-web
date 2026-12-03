'use client';

import type { ChangeEvent, DragEvent, RefObject } from 'react';
import {
  AlertCircle,
  Camera,
  Gamepad2,
  Loader2,
  Pause,
  Pencil,
  Play,
  SkipBack,
  SkipForward,
  UploadCloud,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ClipTrimTimeline } from '@/components/upload/ClipTrimTimeline';
import { useStudioVideoPlayback } from '@/components/upload/useStudioVideoPlayback';
import { Button } from '@/components/ui/Button';
import { formatFileSizeMb } from '@/lib/validators';
import { formatPreciseTime } from '@/lib/video-editor-utils';
import type { CapturedThumbnailResult } from '@/lib/video-utils';
import type { ClipEditSettings, ExtractedVideoResult } from '@/types/clip';

export interface UploadStudioStageProps {
  fileInputRef: RefObject<HTMLInputElement | null>;
  title: string;
  selectedGameName: string | null;
  selectedFile: File | null;
  videoPreviewUrl: string | null;
  extractedMeta: ExtractedVideoResult | null;
  editSettings: ClipEditSettings | null;
  isInspecting: boolean;
  isUploading: boolean;
  isDragging: boolean;
  inspectionError: string | null;
  fileError?: string;
  onChangeTitle: (value: string) => void;
  onSetDragging: (dragging: boolean) => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onFileInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUpdateEditSettings: (
    updater: Partial<ClipEditSettings> | ((prev: ClipEditSettings) => ClipEditSettings),
  ) => void;
  onCaptureThumbnail: (captured: CapturedThumbnailResult, capturedAtSeconds: number) => void;
}

function getDropzoneClassName(isDragging: boolean, hasError: boolean): string {
  let stateClass = 'border-border-muted bg-bg-surface';
  if (isDragging) {
    stateClass = 'border-success bg-bg-elevated';
  } else if (hasError) {
    stateClass = 'border-danger bg-bg-surface';
  }
  return `flex min-h-[240px] w-full flex-col items-center justify-center gap-3.5 rounded-card border-[1.5px] border-dashed p-6 text-center transition-colors sm:min-h-[340px] ${stateClass}`;
}

export function UploadStudioStage({
  fileInputRef,
  title,
  selectedGameName,
  selectedFile,
  videoPreviewUrl,
  extractedMeta,
  editSettings,
  isInspecting,
  isUploading,
  isDragging,
  inspectionError,
  fileError,
  onChangeTitle,
  onSetDragging,
  onDrop,
  onFileInputChange,
  onUpdateEditSettings,
  onCaptureThumbnail,
}: Readonly<UploadStudioStageProps>) {
  const playback = useStudioVideoPlayback({
    videoPreviewUrl,
    extractedMeta,
    editSettings,
    disabled: isUploading,
    onCaptureThumbnail,
  });

  const activeFileError = inspectionError ?? fileError;
  const canRenderEditor = Boolean(
    !isInspecting && extractedMeta && selectedFile && videoPreviewUrl && editSettings,
  );
  const selectedDuration =
    editSettings && extractedMeta
      ? Math.max(0, editSettings.endTime - editSettings.startTime)
      : (extractedMeta?.durationSeconds ?? 0);

  return (
    <section
      aria-label="Palco de edição do clipe"
      data-testid="upload-studio-stage"
      onDragOver={(event) => {
        event.preventDefault();
        if (!isUploading) {
          onSetDragging(true);
        }
      }}
      onDragLeave={() => onSetDragging(false)}
      onDrop={onDrop}
      className="flex min-w-0 flex-col justify-between bg-bg-deep p-4 sm:p-6 lg:w-[68%]"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,.mp4,.webm"
        onChange={onFileInputChange}
        disabled={isUploading}
        data-testid="clip-file-input"
        className="sr-only"
      />

      {/* 1. Topo do Palco: título editável inline + linha de jogo e metadados */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <input
              type="text"
              value={title}
              disabled={isUploading}
              onChange={(event) => onChangeTitle(event.target.value)}
              aria-label="Editar título do clipe"
              data-testid="stage-inline-title-input"
              placeholder="SEM TÍTULO — CLIQUE PARA EDITAR"
              className="min-w-0 flex-1 border-b border-transparent bg-transparent py-0.5 font-display text-xl uppercase tracking-[0.06em] text-text-primary placeholder:text-text-muted focus:border-success focus:outline-none disabled:opacity-60 sm:text-2xl"
            />
            <Pencil className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
          </div>

          {canRenderEditor && (
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 rounded-control border border-border-muted bg-bg-surface px-2.5 py-1.5 font-mono text-mono-badge text-text-secondary transition-colors hover:border-success hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-55"
            >
              Trocar arquivo
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 rounded-control border border-border-muted bg-bg-surface px-2 py-0.5 text-mono-badge uppercase text-success">
            <Gamepad2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{selectedGameName ?? 'Selecione um jogo'}</span>
          </span>

          {extractedMeta ? (
            <>
              <span>{extractedMeta.resolutionLabel}</span>
              <span aria-hidden="true">•</span>
              <span>{formatPreciseTime(selectedDuration)}</span>
              <span aria-hidden="true">•</span>
              <span>{formatFileSizeMb(extractedMeta.videoSizeBytes)}</span>
            </>
          ) : (
            <span className="text-text-muted">MP4 ou WebM • até 100 MB e 2 min</span>
          )}
        </div>
      </div>

      {/* 2. Player Central 16:9 ou Dropzone */}
      <div className="my-3 flex min-h-[200px] flex-1 items-center justify-center sm:my-4">
        {isInspecting && (
          <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-warning" aria-hidden="true" />
            <p className="font-mono text-mono-body text-text-primary">
              Analisando vídeo e capturando capa...
            </p>
          </div>
        )}

        {canRenderEditor && videoPreviewUrl && editSettings && (
          <div
            data-testid="clip-video-editor"
            className={`relative aspect-video max-h-[380px] w-full overflow-hidden rounded-card border bg-bg-deep ${
              isDragging ? 'border-success ring-2 ring-success' : 'border-border-muted'
            }`}
          >
            <video
              ref={playback.videoRef}
              src={videoPreviewUrl}
              playsInline
              preload="metadata"
              muted={editSettings.muteAudio}
              aria-label="Pré-visualização do editor de clipe"
              onPlay={() => playback.setIsPlaying(true)}
              onPause={() => playback.setIsPlaying(false)}
              onSeeked={playback.handleSeeked}
              onEnded={playback.handleEnded}
              onTimeUpdate={playback.handleTimeUpdate}
              className="h-full w-full object-contain"
            >
              <track kind="captions" srcLang="pt-BR" label="Português" />
            </video>
          </div>
        )}

        {!isInspecting && !extractedMeta && (
          <div className={getDropzoneClassName(isDragging, Boolean(activeFileError))}>
            <div className="flex h-12 w-12 items-center justify-center rounded-card border border-border-muted bg-bg-deep">
              <UploadCloud className="h-6 w-6 text-success" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="font-mono text-mono-body text-text-primary">
                Arraste seu clipe aqui ou escolha um arquivo
              </p>
              <p className="font-mono text-mono-meta text-text-muted">
                MP4 ou WebM • até 100 MB e 2 min
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              Selecionar vídeo
            </Button>
          </div>
        )}
      </div>

      {/* 3. Dock Inferior de Transporte & Timeline (100% da largura do palco) */}
      {canRenderEditor && extractedMeta && editSettings && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="whitespace-nowrap font-mono text-xs tabular-nums text-text-secondary">
              {formatPreciseTime(playback.currentTime)} /{' '}
              {formatPreciseTime(extractedMeta.durationSeconds)}
            </span>

            {/* Controles centralizados: Retroceder, Play/Pause, Avançar */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isUploading}
                data-testid="stage-skip-back-btn"
                aria-label="Retroceder 5 segundos"
                onClick={playback.handleSkipBack}
                className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border-muted bg-bg-surface text-text-secondary transition-colors hover:border-success hover:text-text-primary disabled:opacity-50"
              >
                <SkipBack className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                disabled={isUploading}
                aria-label={
                  playback.isPlaying ? 'Pausar prévia do corte' : 'Reproduzir prévia do corte'
                }
                onClick={() => void playback.handleTogglePlay()}
                className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-success bg-bg-elevated text-success transition-colors hover:bg-success hover:text-bg-deep disabled:opacity-50"
              >
                {playback.isPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                disabled={isUploading}
                data-testid="stage-skip-forward-btn"
                aria-label="Avançar 5 segundos"
                onClick={playback.handleSkipForward}
                className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border-muted bg-bg-surface text-text-secondary transition-colors hover:border-success hover:text-text-primary disabled:opacity-50"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Direita: Mute/Áudio + Usar frame como capa */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isUploading}
                aria-pressed={editSettings.muteAudio}
                data-testid="stage-mute-toggle-btn"
                aria-label={
                  editSettings.muteAudio ? 'Ativar áudio do clipe' : 'Mutar áudio do clipe'
                }
                onClick={() => onUpdateEditSettings({ muteAudio: !editSettings.muteAudio })}
                className={`inline-flex min-h-9 items-center justify-center rounded-control border px-2.5 font-mono text-mono-badge transition-colors disabled:opacity-55 ${
                  editSettings.muteAudio
                    ? 'border-warning bg-bg-surface text-warning'
                    : 'border-border-muted bg-bg-surface text-text-secondary hover:border-text-secondary hover:text-text-primary'
                }`}
              >
                {editSettings.muteAudio ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                disabled={isUploading || playback.isCapturingThumb}
                data-testid="capture-thumbnail-frame-btn"
                onClick={() => void playback.handleCaptureCurrentFrame()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-border-muted bg-bg-surface px-2.5 font-mono text-mono-badge font-medium text-text-primary transition-colors hover:border-success hover:text-success disabled:cursor-not-allowed disabled:opacity-55"
              >
                <Camera className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                <span>{playback.isCapturingThumb ? 'Capturando...' : 'Usar frame como capa'}</span>
              </button>
            </div>
          </div>

          {playback.captureError && (
            <p
              role="alert"
              className="rounded-control border border-danger bg-danger-surface px-3 py-1.5 font-mono text-mono-badge text-danger-text"
            >
              {playback.captureError}
            </p>
          )}

          <div className="w-full overflow-hidden rounded-card border border-border-muted">
            <ClipTrimTimeline
              totalDuration={extractedMeta.durationSeconds}
              startTime={editSettings.startTime}
              endTime={editSettings.endTime}
              currentTime={playback.currentTime}
              filmstripFrames={playback.filmstripFrames}
              isLoadingFilmstrip={playback.isLoadingFilmstrip}
              disabled={isUploading}
              onChangeRange={({ startTime, endTime }) =>
                onUpdateEditSettings({ startTime, endTime })
              }
              onSeek={playback.applySafeSeek}
              onDragStart={playback.handleTimelineDragStart}
              onDragEnd={playback.handleTimelineDragEnd}
            />
          </div>
        </div>
      )}

      {activeFileError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-card border border-danger bg-danger-surface p-3 font-mono text-mono-meta text-danger-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 break-words">{activeFileError}</span>
        </div>
      )}
    </section>
  );
}
