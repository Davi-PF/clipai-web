'use client';

import { useEffect, useRef, useState } from 'react';
import { clampSafeSeekTime } from '@/lib/video-editor-utils';
import {
  captureThumbnailFromVideoElement,
  extractVideoFilmstripFrames,
  type CapturedThumbnailResult,
} from '@/lib/video-utils';
import type { ClipEditSettings, ExtractedVideoResult } from '@/types/clip';

const SKIP_STEP_SECONDS = 5;

export interface UseStudioVideoPlaybackParams {
  videoPreviewUrl: string | null;
  extractedMeta: ExtractedVideoResult | null;
  editSettings: ClipEditSettings | null;
  disabled: boolean;
  onCaptureThumbnail: (captured: CapturedThumbnailResult, capturedAtSeconds: number) => void;
}

export function useStudioVideoPlayback({
  videoPreviewUrl,
  extractedMeta,
  editSettings,
  disabled,
  onCaptureThumbnail,
}: Readonly<UseStudioVideoPlaybackParams>) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isDraggingRef = useRef(false);
  const pendingSeekTimeRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [filmstripFrames, setFilmstripFrames] = useState<string[]>([]);
  const [isLoadingFilmstrip, setIsLoadingFilmstrip] = useState(false);
  const [isCapturingThumb, setIsCapturingThumb] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const totalDuration = extractedMeta?.durationSeconds ?? 0;
  const muteAudio = editSettings?.muteAudio ?? false;
  const startTime = editSettings?.startTime ?? 0;
  const endTime = editSettings?.endTime ?? totalDuration;

  useEffect(() => {
    isDraggingRef.current = false;
    pendingSeekTimeRef.current = null;
    setCurrentTime(0);
    setIsPlaying(false);
    setCaptureError(null);
  }, [videoPreviewUrl]);

  useEffect(() => {
    if (!videoPreviewUrl || totalDuration <= 0) {
      setFilmstripFrames([]);
      setIsLoadingFilmstrip(false);
      return;
    }

    const controller = new AbortController();
    setFilmstripFrames([]);
    setIsLoadingFilmstrip(true);

    void extractVideoFilmstripFrames(videoPreviewUrl, totalDuration, {
      frameCount: 10,
      signal: controller.signal,
    })
      .then((frames) => {
        if (!controller.signal.aborted) {
          setFilmstripFrames(frames);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingFilmstrip(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [videoPreviewUrl, totalDuration]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.muted = muteAudio;
    }
  }, [muteAudio]);

  const getEffectiveDuration = (video: HTMLVideoElement | null): number => {
    if (video && Number.isFinite(video.duration) && video.duration > 0) {
      return video.duration;
    }
    return totalDuration;
  };

  const applySafeSeek = (rawTime: number) => {
    const video = videoRef.current;
    const clamped = clampSafeSeekTime(rawTime, getEffectiveDuration(video));
    setCurrentTime(clamped);

    if (!video) {
      return;
    }
    if (video.seeking) {
      pendingSeekTimeRef.current = clamped;
      return;
    }

    pendingSeekTimeRef.current = null;
    if (video.ended || Math.abs(video.currentTime - clamped) > 0.001) {
      video.currentTime = clamped;
    }
  };

  const handleSeeked = () => {
    const video = videoRef.current;
    const pending = pendingSeekTimeRef.current;
    if (!video || pending === null) {
      return;
    }
    pendingSeekTimeRef.current = null;
    const clamped = clampSafeSeekTime(pending, getEffectiveDuration(video));
    setCurrentTime(clamped);
    if (!video.seeking && Math.abs(video.currentTime - clamped) > 0.001) {
      video.currentTime = clamped;
    }
  };

  const handleTimelineDragStart = () => {
    isDraggingRef.current = true;
    const video = videoRef.current;
    if (video && !video.paused && !video.ended) {
      video.pause();
    }
  };

  const handleTimelineDragEnd = () => {
    isDraggingRef.current = false;
    const video = videoRef.current;
    const pending = pendingSeekTimeRef.current;
    if (video && pending !== null && !video.seeking) {
      pendingSeekTimeRef.current = null;
      const clamped = clampSafeSeekTime(pending, getEffectiveDuration(video));
      setCurrentTime(clamped);
      if (Math.abs(video.currentTime - clamped) > 0.001) {
        video.currentTime = clamped;
      }
    }
  };

  const handleSkipBy = (deltaSeconds: number) => {
    if (disabled) {
      return;
    }
    const target = Math.min(endTime, Math.max(startTime, currentTime + deltaSeconds));
    applySafeSeek(target);
  };

  const handleTogglePlay = async () => {
    const video = videoRef.current;
    if (!video || disabled) {
      return;
    }

    if (video.paused || video.ended) {
      const effectiveDuration = getEffectiveDuration(video);
      const safeStart = clampSafeSeekTime(startTime, effectiveDuration);
      const safeEnd = clampSafeSeekTime(endTime, effectiveDuration);
      if (video.currentTime < safeStart || video.currentTime >= safeEnd) {
        applySafeSeek(safeStart);
      }
      try {
        await video.play();
      } catch {
        setIsPlaying(false);
      }
    } else {
      video.pause();
    }
  };

  const handleTimeUpdate = () => {
    if (isDraggingRef.current) {
      return;
    }
    const video = videoRef.current;
    if (!video || video.seeking) {
      return;
    }
    const safeEnd = clampSafeSeekTime(endTime, getEffectiveDuration(video));
    if (video.currentTime >= safeEnd) {
      applySafeSeek(startTime);
      return;
    }
    setCurrentTime(video.currentTime);
  };

  const handleEnded = () => {
    if (isDraggingRef.current) {
      return;
    }
    setIsPlaying(false);
    applySafeSeek(startTime);
  };

  const handleCaptureCurrentFrame = async () => {
    const video = videoRef.current;
    if (!video || disabled) {
      return;
    }
    setIsCapturingThumb(true);
    setCaptureError(null);
    try {
      const captured = await captureThumbnailFromVideoElement(video);
      const timestamp = Number.isFinite(video.currentTime) ? video.currentTime : currentTime;
      onCaptureThumbnail(captured, timestamp);
    } catch {
      setCaptureError('Não foi possível capturar o frame atual. Tente outro instante do vídeo.');
    } finally {
      setIsCapturingThumb(false);
    }
  };

  return {
    videoRef,
    isPlaying,
    setIsPlaying,
    currentTime,
    filmstripFrames,
    isLoadingFilmstrip,
    isCapturingThumb,
    captureError,
    applySafeSeek,
    handleSeeked,
    handleTimelineDragStart,
    handleTimelineDragEnd,
    handleSkipBack: () => handleSkipBy(-SKIP_STEP_SECONDS),
    handleSkipForward: () => handleSkipBy(SKIP_STEP_SECONDS),
    handleTogglePlay,
    handleTimeUpdate,
    handleEnded,
    handleCaptureCurrentFrame,
  };
}
