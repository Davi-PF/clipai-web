'use client';

import type { ChangeEvent, DragEvent, RefObject } from 'react';
import { AlertCircle, Loader2, UploadCloud } from 'lucide-react';
import { ClipVideoEditor } from '@/components/upload/ClipVideoEditor';
import { Button } from '@/components/ui/Button';
import type { CapturedThumbnailResult } from '@/lib/video-utils';
import type { ClipEditEstimate, ClipEditSettings, ExtractedVideoResult } from '@/types/clip';

export interface UploadStudioPreviewColumnProps {
  fileInputRef: RefObject<HTMLInputElement | null>;
  selectedFile: File | null;
  videoPreviewUrl: string | null;
  extractedMeta: ExtractedVideoResult | null;
  editSettings: ClipEditSettings | null;
  editEstimate: ClipEditEstimate | null;
  isInspecting: boolean;
  isUploading: boolean;
  isDragging: boolean;
  inspectionError: string | null;
  fileError?: string;
  onSetDragging: (dragging: boolean) => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onFileInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUpdateEditSettings: (
    updater: Partial<ClipEditSettings> | ((prev: ClipEditSettings) => ClipEditSettings),
  ) => void;
  onCaptureThumbnail: (captured: CapturedThumbnailResult, capturedAtSeconds: number) => void;
}

function getDropzoneContainerClass(
  hasReadyEditor: boolean,
  isDragging: boolean,
  hasFileError: boolean,
): string {
  if (hasReadyEditor) {
    const dragRingClass = isDragging ? 'ring-2 ring-success' : '';
    return `rounded-card transition-colors ${dragRingClass}`.trim();
  }

  let borderStateClass = 'border-border-muted bg-bg-deep';
  if (isDragging) {
    borderStateClass = 'border-success bg-bg-elevated';
  } else if (hasFileError) {
    borderStateClass = 'border-danger bg-bg-deep';
  }

  return `flex min-h-[260px] flex-col items-center justify-center rounded-card border-[1.5px] border-dashed p-6 transition-colors lg:min-h-[420px] ${borderStateClass}`;
}

export function UploadStudioPreviewColumn({
  fileInputRef,
  selectedFile,
  videoPreviewUrl,
  extractedMeta,
  editSettings,
  editEstimate,
  isInspecting,
  isUploading,
  isDragging,
  inspectionError,
  fileError,
  onSetDragging,
  onDrop,
  onFileInputChange,
  onUpdateEditSettings,
  onCaptureThumbnail,
}: Readonly<UploadStudioPreviewColumnProps>) {
  const activeFileError = inspectionError ?? fileError;
  const hasReadyEditor = Boolean(extractedMeta && !isInspecting);
  const canRenderEditor = Boolean(
    !isInspecting &&
    extractedMeta &&
    selectedFile &&
    videoPreviewUrl &&
    editSettings &&
    editEstimate,
  );

  return (
    <div data-testid="upload-preview-column" className="min-w-0 space-y-3 lg:col-span-7">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!isUploading) {
            onSetDragging(true);
          }
        }}
        onDragLeave={() => onSetDragging(false)}
        onDrop={onDrop}
        className={getDropzoneContainerClass(hasReadyEditor, isDragging, Boolean(activeFileError))}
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

        {isInspecting && (
          <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-warning" aria-hidden="true" />
            <p className="font-mono text-mono-body text-text-primary">
              Analisando vídeo e capturando capa...
            </p>
          </div>
        )}

        {canRenderEditor &&
          extractedMeta &&
          selectedFile &&
          videoPreviewUrl &&
          editSettings &&
          editEstimate && (
            <ClipVideoEditor
              fileName={selectedFile.name}
              videoPreviewUrl={videoPreviewUrl}
              extractedMeta={extractedMeta}
              editSettings={editSettings}
              editEstimate={editEstimate}
              disabled={isUploading}
              showExportControls={false}
              onChangeFileClick={() => fileInputRef.current?.click()}
              onUpdateEditSettings={onUpdateEditSettings}
              onCaptureThumbnail={onCaptureThumbnail}
            />
          )}

        {!isInspecting && !extractedMeta && (
          <div className="flex flex-col items-center justify-center gap-3.5 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-card border border-border-muted bg-bg-surface">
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

      {activeFileError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-card border border-danger bg-danger-surface p-3 font-mono text-mono-meta text-danger-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 break-words">{activeFileError}</span>
        </div>
      )}
    </div>
  );
}
