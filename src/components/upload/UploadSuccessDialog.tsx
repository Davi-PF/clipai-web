'use client';

import Link from 'next/link';
import { CheckCircle2, X } from 'lucide-react';
import { getClipShareSlug, type Clip } from '@/types/clip';

export interface UploadSuccessDialogProps {
  uploadedClip: Clip;
  onClose: () => void;
}

export function UploadSuccessDialog({ uploadedClip, onClose }: Readonly<UploadSuccessDialogProps>) {
  const clipHref = `/c/${getClipShareSlug(uploadedClip)}`;

  return (
    <div data-testid="upload-success-dialog" className="w-full">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#2EB886]/40 bg-[#2EB886]/15 text-success">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar modal de envio"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <h2
        id="upload-modal-title"
        className="mt-4 font-display text-2xl uppercase tracking-[0.06em] text-text-primary"
      >
        SEU CLIPE ESTÁ NO AR!
      </h2>

      <p className="mt-1.5 break-words font-mono text-xs leading-relaxed text-text-secondary">
        &ldquo;{uploadedClip.title}&rdquo; foi processado e já pode ser reproduzido e compartilhado.
      </p>

      <div className="mt-6 flex flex-col gap-2.5">
        <Link
          href={clipHref}
          className="inline-flex h-11 w-full items-center justify-center rounded-control bg-success px-4 font-display text-base uppercase tracking-[0.06em] text-bg-deep transition-colors hover:bg-success-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
        >
          IR PARA O CLIPE
        </Link>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-10 w-full items-center justify-center rounded-control bg-[#334B60]/65 px-4 font-mono text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
        >
          Fechar e atualizar lista
        </button>
      </div>
    </div>
  );
}
