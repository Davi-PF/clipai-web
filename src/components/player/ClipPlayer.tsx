'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Loader2, Maximize2, Minimize2, Pause, Play, Repeat, Volume2, VolumeX } from 'lucide-react';
import { ClipWatermarkOverlay } from '@/components/player/ClipWatermarkOverlay';
import { PlaybackSpeedMenu, type PlaybackRate } from '@/components/player/PlaybackSpeedMenu';
import { TimelineFloatingReactions } from '@/components/player/TimelineFloatingReactions';
import { TimelineReactionMarkers } from '@/components/player/TimelineReactionMarkers';
import { useOptionalAuth } from '@/contexts/auth-context';
import { useClipTelemetry } from '@/hooks/useClipTelemetry';
import {
  useClipTimelineReactions,
  type UseClipTimelineReactionsResult,
} from '@/hooks/useClipTimelineReactions';
import { usePlayerKeyboardShortcuts } from '@/hooks/usePlayerKeyboardShortcuts';
import { formatDurationBadge } from '@/lib/validators';
import type { WatermarkPosition, WatermarkVariant } from '@/types/api';

export interface ClipWatermarkPreviewConfig {
  position?: WatermarkPosition;
  variant?: WatermarkVariant;
  username?: string | null;
}

export interface ClipPlayerProps {
  clipId?: string;
  src: string;
  poster?: string | null;
  title: string;
  initialDuration?: number;
  resolutionLabel?: string;
  borderless?: boolean;
  enableKeyboardShortcuts?: boolean;
  showTimelineReactions?: boolean;
  timelineReactions?: UseClipTimelineReactionsResult;
  watermarkPreview?: ClipWatermarkPreviewConfig;
  onTimeChange?: (currentTime: number) => void;
  onRequireAuth?: () => void;
  onPlayStart?: () => void;
  onQualifiedView?: () => void;
}

function resolveEffectiveDuration(video: HTMLVideoElement, fallbackDuration: number): number {
  if (Number.isFinite(video.duration) && video.duration > 0) {
    return video.duration;
  }
  return fallbackDuration > 0 ? fallbackDuration : 0;
}

export function ClipPlayer({
  clipId,
  src,
  poster,
  title,
  initialDuration = 0,
  resolutionLabel,
  borderless = false,
  enableKeyboardShortcuts = true,
  showTimelineReactions,
  timelineReactions: externalTimelineReactions,
  watermarkPreview,
  onTimeChange,
  onRequireAuth,
  onPlayStart,
  onQualifiedView,
}: Readonly<ClipPlayerProps>) {
  const auth = useOptionalAuth();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasReportedViewRef = useRef(false);
  const hasReportedPlayStartRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(initialDuration);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>(1);
  const [isLooping, setIsLooping] = useState(false);
  const [isSpeedMenuOpen, setIsSpeedMenuOpen] = useState(false);

  const shouldShowTimelineReactions = showTimelineReactions ?? Boolean(clipId);
  const telemetry = useClipTelemetry(clipId, duration);
  const internalTimelineReactions = useClipTimelineReactions({
    clipId,
    enabled: shouldShowTimelineReactions && !externalTimelineReactions,
    isAuthenticated: Boolean(auth?.isAuthenticated),
    onRequireAuth,
  });
  const timelineReactions = externalTimelineReactions ?? internalTimelineReactions;

  useEffect(() => {
    setDuration(initialDuration);
  }, [initialDuration, src]);

  useEffect(() => {
    hasReportedViewRef.current = false;
    hasReportedPlayStartRef.current = false;
    setCurrentTime(0);
    setIsPlaying(false);
    onTimeChange?.(0);
  }, [src, onTimeChange]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = playbackRate;
    video.defaultPlaybackRate = playbackRate;
  }, [playbackRate, src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.loop = isLooping;
  }, [isLooping, src]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const togglePlay = async () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      try {
        await video.play();
      } catch {
        setIsPlaying(false);
      }
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleVolumeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextVolume = Number(event.target.value);
    const video = videoRef.current;
    if (!video) return;
    video.volume = nextVolume;
    video.muted = nextVolume === 0;
    setVolume(nextVolume);
    setIsMuted(nextVolume === 0);
  };

  const handleSeek = (event: ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(event.target.value);
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
    onTimeChange?.(nextTime);
    timelineReactions.resetTriggeredSeconds();
    telemetry.onSeek(nextTime);
  };

  const seekToSecond = (targetSecond: number) => {
    const video = videoRef.current;
    if (!video) return;
    const effectiveDuration = resolveEffectiveDuration(video, duration);
    const clamped = Math.max(0, Math.min(effectiveDuration || targetSecond, targetSecond));
    video.currentTime = clamped;
    setCurrentTime(clamped);
    onTimeChange?.(clamped);
    timelineReactions.resetTriggeredSeconds();
    telemetry.onSeek(clamped);
  };

  const seekRelative = (deltaSeconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const effectiveDuration = resolveEffectiveDuration(video, duration);
    const nextTime = Math.max(0, Math.min(effectiveDuration, video.currentTime + deltaSeconds));
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
    onTimeChange?.(nextTime);
    timelineReactions.resetTriggeredSeconds();
    telemetry.onSeek(nextTime);
  };

  const handleSelectPlaybackRate = (rate: PlaybackRate) => {
    setPlaybackRate(rate);
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    video.defaultPlaybackRate = rate;
  };

  const toggleLoop = () => {
    const nextLoop = !isLooping;
    setIsLooping(nextLoop);
    const video = videoRef.current;
    if (video) {
      video.loop = nextLoop;
    }
  };

  const toggleFullscreen = async () => {
    const container = containerRef.current;
    if (!container) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (typeof container.requestFullscreen === 'function') {
        await container.requestFullscreen();
      }
    } catch {
      // Fallback seguro caso o navegador bloqueie tela cheia
    }
  };

  const { markPlayerActive } = usePlayerKeyboardShortcuts({
    enabled: enableKeyboardShortcuts,
    onTogglePlay: togglePlay,
    onToggleMute: toggleMute,
    onToggleFullscreen: toggleFullscreen,
    onSeekRelative: seekRelative,
  });

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    onTimeChange?.(video.currentTime);

    const effectiveDuration = resolveEffectiveDuration(video, duration);
    const activelyPlaying = !video.paused && !video.ended;

    telemetry.onTimeUpdate(video.currentTime, activelyPlaying, effectiveDuration);
    timelineReactions.handlePlaybackTimeUpdate(video.currentTime, activelyPlaying);

    const threshold = effectiveDuration > 0 ? Math.min(3, effectiveDuration * 0.25) : 3;
    if (!hasReportedViewRef.current && video.currentTime >= threshold) {
      hasReportedViewRef.current = true;
      onQualifiedView?.();
    }
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const frameClasses = borderless
    ? 'group relative aspect-video w-full overflow-hidden bg-bg-deep'
    : 'group relative aspect-video w-full overflow-hidden rounded-bento border-[1.5px] border-border-muted bg-bg-deep';

  const shouldHideControlBar = isPlaying && !isSpeedMenuOpen;

  return (
    <div
      ref={containerRef}
      onMouseDown={markPlayerActive}
      onFocus={markPlayerActive}
      className={frameClasses}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster ?? undefined}
        loop={isLooping}
        playsInline
        preload="metadata"
        aria-label={`Player de vídeo: ${title}`}
        onClick={() => void togglePlay()}
        onPlay={() => {
          markPlayerActive();
          setIsPlaying(true);
          telemetry.onPlay(videoRef.current?.currentTime ?? 0);
          if (!hasReportedPlayStartRef.current) {
            hasReportedPlayStartRef.current = true;
            onPlayStart?.();
          }
        }}
        onPause={() => {
          setIsPlaying(false);
          telemetry.onPause();
        }}
        onEnded={() => {
          setIsPlaying(false);
          timelineReactions.resetTriggeredSeconds();
          telemetry.onEnded(videoRef.current?.duration);
        }}
        onSeeked={() => {
          timelineReactions.resetTriggeredSeconds();
        }}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onPlaying={() => setIsBuffering(false)}
        onLoadedMetadata={() => {
          const video = videoRef.current;
          if (!video) return;
          video.playbackRate = playbackRate;
          video.defaultPlaybackRate = playbackRate;
          video.loop = isLooping;
          if (Number.isFinite(video.duration) && video.duration > 0) {
            setDuration(video.duration);
          }
        }}
        onTimeUpdate={handleTimeUpdate}
        className="h-full w-full cursor-pointer object-contain"
      >
        <track kind="captions" srcLang="pt-BR" label="Português" />
      </video>

      <ClipWatermarkOverlay
        controlsHidden={shouldHideControlBar}
        position={watermarkPreview?.position}
        variant={watermarkPreview?.variant}
        username={watermarkPreview?.username}
      />

      {shouldShowTimelineReactions && (
        <TimelineFloatingReactions bubbles={timelineReactions.floatingBubbles} />
      )}

      {resolutionLabel && (
        <span className="pointer-events-none absolute right-3 top-3 rounded-control border border-border-muted bg-bg-deep/85 px-2 py-0.5 font-mono text-mono-badge uppercase text-text-primary">
          {resolutionLabel}
        </span>
      )}

      {isBuffering && (
        <div
          aria-label="Carregando vídeo"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-bg-deep/50"
        >
          <Loader2 className="h-10 w-10 animate-spin text-success" aria-hidden="true" />
        </div>
      )}

      {!isPlaying && !isBuffering && (
        <button
          type="button"
          onClick={() => void togglePlay()}
          aria-label="Reproduzir vídeo"
          className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-[65%] items-center justify-center rounded-full border-[1.5px] border-success bg-bg-surface/90 text-success transition-transform hover:scale-105 hover:bg-success hover:text-bg-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success sm:h-16 sm:w-16 sm:-translate-y-1/2"
        >
          <Play className="ml-0.5 h-5 w-5 fill-current sm:ml-1 sm:h-7 sm:w-7" aria-hidden="true" />
        </button>
      )}

      {/* Barra de controles inferiores */}
      <div
        className={`absolute inset-x-0 bottom-0 space-y-1.5 bg-bg-deep/90 px-2.5 py-2 backdrop-blur-sm transition-opacity duration-200 sm:space-y-2 sm:px-4 sm:py-3 ${
          shouldHideControlBar
            ? 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'
            : 'opacity-100'
        }`}
      >
        <div className="relative flex items-center">
          {shouldShowTimelineReactions && (
            <TimelineReactionMarkers
              markers={timelineReactions.markers}
              duration={duration}
              onSeekToSecond={seekToSecond}
            />
          )}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-surface">
            <div className="h-full bg-success" style={{ width: `${progressPercent}%` }} />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Barra de progresso do vídeo"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>

        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
              className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-control text-text-primary transition-colors hover:bg-bg-surface hover:text-success sm:min-h-8 sm:min-w-8"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div data-testid="player-volume-controls" className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Ativar som' : 'Silenciar vídeo'}
                className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-bg-surface hover:text-text-primary sm:min-h-8 sm:min-w-8"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <span data-testid="player-volume-slider" className="hidden items-center sm:flex">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  aria-label="Controle de volume"
                  className="h-1 w-20 cursor-pointer accent-success"
                />
              </span>
            </div>

            <span className="whitespace-nowrap font-mono text-mono-badge text-text-secondary sm:text-mono-meta">
              {formatDurationBadge(currentTime)} / {formatDurationBadge(duration)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <PlaybackSpeedMenu
              playbackRate={playbackRate}
              onSelectRate={handleSelectPlaybackRate}
              onOpenChange={setIsSpeedMenuOpen}
            />

            <button
              type="button"
              data-testid="player-loop-button"
              onClick={toggleLoop}
              aria-label="Loop"
              aria-pressed={isLooping}
              title={isLooping ? 'Desativar loop' : 'Loop'}
              className={`inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 sm:min-h-8 sm:min-w-8 ${
                isLooping
                  ? 'bg-[#2EB886]/15 text-[#2EB886]'
                  : 'text-text-secondary hover:bg-bg-surface hover:text-text-primary'
              }`}
            >
              <Repeat className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-bg-surface hover:text-text-primary sm:min-h-8 sm:min-w-8"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
