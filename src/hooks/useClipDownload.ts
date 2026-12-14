'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useOptionalToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { clipsService } from '@/services/clips-service';

export interface DownloadableClipTarget {
  id: string;
  slug?: string | null;
}

export interface UseClipDownloadResult {
  downloadingClipId: string | null;
  isDownloading: (clipId?: string) => boolean;
  downloadClip: (clip: DownloadableClipTarget) => Promise<boolean>;
}

export function useClipDownload(): UseClipDownloadResult {
  const toast = useOptionalToast();
  const [downloadingClipId, setDownloadingClipId] = useState<string | null>(null);
  const pendingIdsRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isDownloading = useCallback(
    (clipId?: string) => {
      if (!clipId) {
        return downloadingClipId !== null;
      }
      return downloadingClipId === clipId;
    },
    [downloadingClipId],
  );

  const downloadClip = useCallback(
    async (clip: DownloadableClipTarget): Promise<boolean> => {
      if (pendingIdsRef.current.has(clip.id)) {
        return false;
      }

      pendingIdsRef.current.add(clip.id);
      if (isMountedRef.current) {
        setDownloadingClipId(clip.id);
      }

      try {
        await clipsService.downloadWatermarkedClip(clip.id, clip.slug ?? clip.id);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : 'Não foi possível baixar o clipe agora. Tente novamente.';
        toast?.error(message);
        return false;
      } finally {
        pendingIdsRef.current.delete(clip.id);
        if (isMountedRef.current) {
          setDownloadingClipId((current) => (current === clip.id ? null : current));
        }
      }
    },
    [toast],
  );

  return {
    downloadingClipId,
    isDownloading,
    downloadClip,
  };
}
