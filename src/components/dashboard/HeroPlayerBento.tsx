'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  Film,
  Flag,
  Gamepad2,
  Heart,
  Plus,
  Star,
} from 'lucide-react';
import { ClipDownloadPopover } from '@/components/player/ClipDownloadPopover';
import { ClipPlayer } from '@/components/player/ClipPlayer';
import { ReportClipModal } from '@/components/player/ReportClipModal';
import { TimelineSocialReactions } from '@/components/player/TimelineSocialReactions';
import { Button } from '@/components/ui/Button';
import { DiscordBadge } from '@/components/ui/DiscordBadge';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useOptionalAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';
import { useClipDownload } from '@/hooks/useClipDownload';
import { useClipTimelineReactions } from '@/hooks/useClipTimelineReactions';
import { useLShapePath } from '@/hooks/useLShapePath';
import { DEFAULT_WATERMARK_DOWNLOAD_OPTIONS, type WatermarkDownloadOptions } from '@/types/api';
import { getClipShareSlug, isClipFavorited, isClipLiked, type ClipSummary } from '@/types/clip';
import { getUserDisplayName } from '@/types/user';

export interface HeroPlayerBentoProps {
  clip: ClipSummary | null;
  isLoading: boolean;
  isFeaturedHighlight?: boolean;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  isSidebarCollapsed: boolean;
  isLikePending: boolean;
  isFavoritePending: boolean;
  onToggleSidebar: () => void;
  onPlayStart: (clip: ClipSummary) => void;
  onToggleLike: (clip: ClipSummary) => void;
  onToggleFavorite: (clip: ClipSummary) => void;
  onOpenSaveCollection: (clip: ClipSummary) => void;
  onCopyLink: (clip: ClipSummary) => void;
  onOpenUpload: () => void;
  quickFiltersSlot: ReactNode;
  cutoutRef: React.RefObject<HTMLDivElement | null>;
}

interface HeroLoadingSkeletonProps {
  isReady: boolean;
  cutoutHeight: number;
}

function HeroLoadingSkeleton({ isReady, cutoutHeight }: Readonly<HeroLoadingSkeletonProps>) {
  return (
    <div
      aria-busy="true"
      aria-label="Carregando player em destaque"
      className="flex min-h-[380px] flex-col justify-between p-5 lg:min-h-[540px]"
    >
      <div className="aspect-video w-full animate-pulse rounded-card bg-bg-elevated" />
      <div
        style={isReady && cutoutHeight > 0 ? { minHeight: `${cutoutHeight + 20}px` } : undefined}
        className={`mt-4 space-y-2.5 ${isReady ? 'max-w-[calc(100%-340px)] pr-4' : 'max-w-md'}`}
      >
        <div className="h-7 w-3/4 animate-pulse rounded-control bg-bg-elevated" />
        <div className="h-4 w-1/2 animate-pulse rounded-control bg-bg-elevated" />
        <div className="flex gap-2 pt-2">
          <div className="h-9 w-24 animate-pulse rounded-full bg-bg-elevated" />
          <div className="h-9 w-24 animate-pulse rounded-full bg-bg-elevated" />
        </div>
      </div>
    </div>
  );
}

interface HeroEmptyStateProps {
  isReady: boolean;
  cutoutHeight: number;
  title?: string;
  description?: string;
  onOpenUpload: () => void;
}

function HeroEmptyState({
  isReady,
  cutoutHeight,
  title = 'NENHUM CLIPE ENCONTRADO',
  description = 'Não há clipes para o filtro atual. Envie sua primeira jogada ou ajuste os filtros ao lado.',
  onOpenUpload,
}: Readonly<HeroEmptyStateProps>) {
  return (
    <div
      style={isReady && cutoutHeight > 0 ? { paddingBottom: `${cutoutHeight + 28}px` } : undefined}
      className="flex min-h-[380px] flex-col items-center justify-center gap-4 p-6 text-center sm:p-8 lg:min-h-[540px]"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-card border border-border-muted bg-bg-deep">
        <Film className="h-7 w-7 text-text-muted" aria-hidden="true" />
      </div>
      <div className="max-w-md space-y-1.5">
        <h2 className="font-display text-display-hero uppercase text-text-primary">{title}</h2>
        <p className="font-mono text-mono-body text-text-secondary">{description}</p>
      </div>
      <Button
        type="button"
        variant="primary"
        leftIcon={<Plus className="h-4 w-4" />}
        onClick={onOpenUpload}
      >
        ENVIAR PRIMEIRO CLIPE
      </Button>
    </div>
  );
}

interface HeroClipActionBarProps {
  clip: ClipSummary;
  liked: boolean;
  favorited: boolean;
  isLikePending: boolean;
  isFavoritePending: boolean;
  isDownloadPending: boolean;
  watermarkOptions: WatermarkDownloadOptions;
  onChangeWatermarkOptions: (next: WatermarkDownloadOptions) => void;
  isOwner: boolean;
  onToggleLike: (clip: ClipSummary) => void;
  onToggleFavorite: (clip: ClipSummary) => void;
  onOpenSaveCollection: (clip: ClipSummary) => void;
  onDownloadClip: (clip: ClipSummary, options: WatermarkDownloadOptions) => Promise<boolean>;
  onCopyLink: (clip: ClipSummary) => void;
  onReportClip: () => void;
}

function HeroClipActionBar({
  clip,
  liked,
  favorited,
  isLikePending,
  isFavoritePending,
  isDownloadPending,
  watermarkOptions,
  isOwner,
  onChangeWatermarkOptions,
  onToggleLike,
  onToggleFavorite,
  onOpenSaveCollection,
  onDownloadClip,
  onCopyLink,
  onReportClip,
}: Readonly<HeroClipActionBarProps>) {
  return (
    <div
      data-testid="hero-clip-action-bar"
      className="flex flex-nowrap items-center gap-2 pt-1 sm:flex-wrap"
    >
      <button
        type="button"
        disabled={isLikePending}
        aria-pressed={liked}
        aria-label={liked ? 'Remover curtida' : 'Curtir clipe'}
        onClick={() => onToggleLike(clip)}
        className={`inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 font-mono text-mono-meta transition-colors sm:min-h-9 sm:px-3.5 ${
          liked
            ? 'border-danger bg-danger-surface text-text-primary'
            : 'border-border-muted bg-bg-elevated text-text-primary hover:border-danger'
        }`}
      >
        <Heart
          className={`h-4 w-4 shrink-0 ${liked ? 'fill-danger text-danger' : 'text-text-secondary'}`}
          aria-hidden="true"
        />
        <span>{clip.likes_count}</span>
      </button>

      <button
        type="button"
        disabled={isFavoritePending}
        aria-pressed={favorited}
        aria-label={favorited ? 'Remover dos favoritos' : 'Favoritar clipe'}
        onClick={() => onToggleFavorite(clip)}
        className={`inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-2.5 font-mono text-mono-meta transition-colors sm:min-h-9 sm:px-3.5 ${
          favorited
            ? 'border-warning bg-bg-deep text-warning'
            : 'border-border-muted bg-bg-elevated text-text-primary hover:border-warning'
        }`}
      >
        <Star
          className={`h-4 w-4 shrink-0 ${favorited ? 'fill-warning text-warning' : 'text-text-secondary'}`}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{favorited ? 'Favorito' : 'Favoritar'}</span>
      </button>

      <button
        type="button"
        aria-label="Salvar em coleção"
        onClick={() => onOpenSaveCollection(clip)}
        className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border-muted bg-bg-elevated px-2.5 font-mono text-mono-meta text-text-primary transition-colors hover:border-success hover:text-success sm:min-h-9 sm:px-3.5"
      >
        <BookmarkPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Salvar</span>
      </button>

      <ClipDownloadPopover
        creatorUsername={clip.author.username}
        thumbnailUrl={clip.thumbnail_url}
        clipTitle={clip.title}
        options={watermarkOptions}
        isDownloading={isDownloadPending}
        triggerVariant="hero"
        triggerTestId="hero-clip-download-button"
        onChangeOptions={onChangeWatermarkOptions}
        onDownload={(options) => onDownloadClip(clip, options)}
      />

      <button
        type="button"
        aria-label="Copiar link do clipe"
        onClick={() => onCopyLink(clip)}
        className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border-muted bg-bg-elevated px-3 font-mono text-mono-meta text-text-primary transition-colors hover:border-success hover:bg-success-surface sm:min-h-9 sm:px-3.5"
      >
        <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Copiar</span>
      </button>

      {!isOwner && (
        <button
          type="button"
          data-testid="hero-clip-report-button"
          aria-label="Denunciar clipe"
          title="Denunciar clipe"
          onClick={onReportClip}
          className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border-muted bg-bg-elevated px-2.5 font-mono text-mono-meta text-text-secondary transition-colors hover:border-danger hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger sm:min-h-9 sm:px-3.5"
        >
          <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Denunciar</span>
        </button>
      )}

      <Link
        href={`/c/${getClipShareSlug(clip)}`}
        aria-label="Abrir página dedicada do clipe"
        className="hidden min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-border-muted bg-bg-deep px-3.5 font-mono text-mono-meta text-text-secondary transition-colors hover:border-success hover:text-text-primary sm:inline-flex"
      >
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Abrir</span>
      </Link>
    </div>
  );
}

interface HeroActiveClipContentProps {
  clip: ClipSummary;
  isReady: boolean;
  cutoutHeight: number;
  isFeaturedHighlight: boolean;
  isLikePending: boolean;
  isFavoritePending: boolean;
  onPlayStart: (clip: ClipSummary) => void;
  onToggleLike: (clip: ClipSummary) => void;
  onToggleFavorite: (clip: ClipSummary) => void;
  onOpenSaveCollection: (clip: ClipSummary) => void;
  onCopyLink: (clip: ClipSummary) => void;
}

function HeroActiveClipContent({
  clip,
  isReady,
  cutoutHeight,
  isFeaturedHighlight,
  isLikePending,
  isFavoritePending,
  onPlayStart,
  onToggleLike,
  onToggleFavorite,
  onOpenSaveCollection,
  onCopyLink,
}: Readonly<HeroActiveClipContentProps>) {
  const auth = useOptionalAuth();
  const { warning } = useToast();
  const { isDownloading, downloadClip } = useClipDownload();
  const [currentSecond, setCurrentSecond] = useState(0);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [watermarkOptions, setWatermarkOptions] = useState<WatermarkDownloadOptions>(() => ({
    ...DEFAULT_WATERMARK_DOWNLOAD_OPTIONS,
  }));
  const timelineReactions = useClipTimelineReactions({
    clipId: clip.id,
    enabled: true,
    isAuthenticated: Boolean(auth?.isAuthenticated),
  });

  useEffect(() => {
    setCurrentSecond(0);
    setIsReportOpen(false);
    setWatermarkOptions({ ...DEFAULT_WATERMARK_DOWNLOAD_OPTIONS });
  }, [clip.id]);

  const handlePlayerTimeChange = useCallback((nextTime: number) => {
    const floored = Math.floor(Math.max(0, nextTime));
    setCurrentSecond((prev) => (prev === floored ? prev : floored));
  }, []);

  const liked = isClipLiked(clip);
  const favorited = isClipFavorited(clip);
  const isOwner = Boolean(auth?.user && auth.user.id === clip.author.id);
  const showFeaturedBadge = isFeaturedHighlight;
  const activeEmojisAtSecond = timelineReactions.getActiveAtSecond(currentSecond);

  const handleReportClick = () => {
    if (!auth?.user) {
      warning('Faça login para denunciar clipes.');
      return;
    }
    setIsReportOpen(true);
  };

  return (
    <div className="flex flex-col">
      {/* Área do Player 16:9 limpa, sem overlays cobrindo o vídeo */}
      <div className="relative bg-bg-deep">
        <ClipPlayer
          clipId={clip.id}
          src={clip.video_url}
          poster={clip.thumbnail_url}
          title={clip.title}
          initialDuration={clip.duration_seconds}
          borderless
          timelineReactions={timelineReactions}
          watermarkPreview={{
            position: watermarkOptions.position,
            variant: watermarkOptions.variant,
            username: watermarkOptions.includeUsername ? clip.author.username : null,
          }}
          onTimeChange={handlePlayerTimeChange}
          onPlayStart={() => onPlayStart(clip)}
        />
      </div>

      {/* Perna inferior esquerda do "L": largura limitada apenas quando o recorte SVG está ativo */}
      <div
        style={isReady && cutoutHeight > 0 ? { minHeight: `${cutoutHeight + 20}px` } : undefined}
        className={`flex min-w-0 flex-col justify-center space-y-2.5 p-4 sm:p-5 ${
          isReady ? 'max-w-[calc(100%-340px)]' : 'w-full'
        }`}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="order-1 line-clamp-2 break-words font-display text-display-lg uppercase text-text-primary sm:order-2">
            <Link
              href={`/c/${getClipShareSlug(clip)}`}
              data-testid="hero-clip-title-link"
              className="transition-colors hover:text-success focus-visible:outline-none focus-visible:underline"
            >
              {clip.title}
            </Link>
          </h1>

          <div
            data-testid="hero-clip-meta-row"
            className="order-2 flex flex-wrap items-center justify-between gap-2 sm:order-1"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {showFeaturedBadge && (
                <span
                  data-testid="hero-highlight-badge"
                  className="inline-flex h-6 shrink-0 items-center gap-1 rounded-control bg-warning px-2 font-mono text-mono-badge/none font-bold uppercase text-bg-deep"
                >
                  ★ DESTAQUE
                </span>
              )}
              {clip.game && (
                <span className="inline-flex h-6 max-w-full items-center gap-1.5 rounded-control border border-border-muted bg-bg-deep px-2.5 font-mono text-mono-badge/none uppercase text-success">
                  <Gamepad2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{clip.game.name}</span>
                </span>
              )}
              <Link
                href={`/u/${clip.author.username}`}
                className="inline-flex h-6 max-w-full min-w-0 items-center gap-1.5 rounded-control border border-border-muted bg-bg-deep px-2.5 font-mono text-mono-badge/none text-text-primary transition-colors hover:border-success"
              >
                <UserAvatar
                  username={clip.author.username}
                  displayName={clip.author.display_name}
                  avatarUrl={clip.author.avatar_url}
                  size="xs"
                />
                <span className="hidden truncate sm:inline">{getUserDisplayName(clip.author)}</span>
                <span className="shrink-0 text-text-secondary sm:text-text-muted">
                  @{clip.author.username}
                </span>
              </Link>
              {clip.author.discord_linked && (
                <span data-testid="hero-discord-badge-wrapper" className="hidden sm:inline-flex">
                  <DiscordBadge discordUsername={clip.author.discord_username} compact />
                </span>
              )}
            </div>

            <TimelineSocialReactions
              currentSecond={currentSecond}
              topReactions={timelineReactions.topReactions}
              activeEmojisAtSecond={activeEmojisAtSecond}
              isPending={timelineReactions.isPending}
              onReact={(emoji) => void timelineReactions.toggleReaction(currentSecond, emoji)}
            />
          </div>

          <div className="order-3 flex flex-wrap items-center gap-2 font-mono text-mono-badge text-text-secondary">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
              {clip.views_count} views
            </span>
            {clip.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="max-w-full truncate rounded-control border border-border-muted bg-bg-deep px-2 py-0.5 text-text-secondary"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Barra de ações em pill */}
        <HeroClipActionBar
          clip={clip}
          liked={liked}
          favorited={favorited}
          isLikePending={isLikePending}
          isFavoritePending={isFavoritePending}
          isDownloadPending={isDownloading(clip.id)}
          watermarkOptions={watermarkOptions}
          isOwner={isOwner}
          onChangeWatermarkOptions={setWatermarkOptions}
          onToggleLike={onToggleLike}
          onToggleFavorite={onToggleFavorite}
          onOpenSaveCollection={onOpenSaveCollection}
          onDownloadClip={(target, options) => downloadClip(target, options)}
          onCopyLink={onCopyLink}
          onReportClip={handleReportClick}
        />

        <ReportClipModal
          clipId={clip.id}
          clipTitle={clip.title}
          isOpen={isReportOpen}
          onClose={() => setIsReportOpen(false)}
        />
      </div>
    </div>
  );
}

function renderHeroSurfaceContent(params: {
  clip: ClipSummary | null;
  isLoading: boolean;
  isReady: boolean;
  cutoutHeight: number;
  isFeaturedHighlight: boolean;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  isLikePending: boolean;
  isFavoritePending: boolean;
  onPlayStart: (clip: ClipSummary) => void;
  onToggleLike: (clip: ClipSummary) => void;
  onToggleFavorite: (clip: ClipSummary) => void;
  onOpenSaveCollection: (clip: ClipSummary) => void;
  onCopyLink: (clip: ClipSummary) => void;
  onOpenUpload: () => void;
}): ReactNode {
  if (params.isLoading) {
    return <HeroLoadingSkeleton isReady={params.isReady} cutoutHeight={params.cutoutHeight} />;
  }

  if (!params.clip) {
    return (
      <HeroEmptyState
        isReady={params.isReady}
        cutoutHeight={params.cutoutHeight}
        title={params.emptyStateTitle}
        description={params.emptyStateDescription}
        onOpenUpload={params.onOpenUpload}
      />
    );
  }

  return (
    <HeroActiveClipContent
      clip={params.clip}
      isReady={params.isReady}
      cutoutHeight={params.cutoutHeight}
      isFeaturedHighlight={params.isFeaturedHighlight}
      isLikePending={params.isLikePending}
      isFavoritePending={params.isFavoritePending}
      onPlayStart={params.onPlayStart}
      onToggleLike={params.onToggleLike}
      onToggleFavorite={params.onToggleFavorite}
      onOpenSaveCollection={params.onOpenSaveCollection}
      onCopyLink={params.onCopyLink}
    />
  );
}

export function HeroPlayerBento({
  clip,
  isLoading,
  isFeaturedHighlight = false,
  emptyStateTitle,
  emptyStateDescription,
  isSidebarCollapsed,
  isLikePending,
  isFavoritePending,
  onToggleSidebar,
  onPlayStart,
  onToggleLike,
  onToggleFavorite,
  onOpenSaveCollection,
  onCopyLink,
  onOpenUpload,
  quickFiltersSlot,
  cutoutRef,
}: Readonly<HeroPlayerBentoProps>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { width, height, cutoutHeight, notchY, clipPath, strokePath, isReady } = useLShapePath(
    containerRef,
    cutoutRef,
    true,
  );

  const sidebarToggleLabel = isSidebarCollapsed ? 'Expandir sidebar' : 'Recolher sidebar';

  return (
    <div className="relative flex w-full min-w-0 flex-col gap-3">
      {/* Container principal com geometria em "L" no desktop (lg+) */}
      <div
        ref={containerRef}
        className="relative w-full"
        data-lshape-ready={isReady ? 'true' : 'false'}
      >
        {/* Botão flutuante no recorte semicircular esquerdo para recolher/expandir a Sidebar Líquida */}
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarToggleLabel}
          title={sidebarToggleLabel}
          style={isReady && notchY > 0 ? { top: `${notchY}px` } : { top: '44%' }}
          className="absolute -left-4 z-30 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-border-muted bg-bg-surface text-text-primary shadow-md transition-colors hover:border-success hover:bg-bg-elevated hover:text-success md:flex"
        >
          {isSidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {/* Superfície recortada em "L" quando há largura >= 640px (ou retangular em telas menores) */}
        <div
          style={isReady ? { clipPath: `path('${clipPath}')` } : undefined}
          className={`relative overflow-hidden bg-bg-surface ${
            isReady ? '' : 'rounded-bento border-[1.5px] border-border-muted'
          }`}
        >
          {renderHeroSurfaceContent({
            clip,
            isLoading,
            isReady,
            cutoutHeight,
            isFeaturedHighlight,
            emptyStateTitle,
            emptyStateDescription,
            isLikePending,
            isFavoritePending,
            onPlayStart,
            onToggleLike,
            onToggleFavorite,
            onOpenSaveCollection,
            onCopyLink,
            onOpenUpload,
          })}
        </div>

        {/* Contorno SVG contínuo de 1.5px (#4F6478) sincronizado via ResizeObserver */}
        {isReady && width > 0 && height > 0 && (
          <svg
            aria-hidden="true"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="pointer-events-none absolute inset-0 z-20"
          >
            <path
              d={strokePath}
              fill="none"
              stroke="var(--border-muted)"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          </svg>
        )}

        {/* Encaixe do Card Filtros Rápidos 3x3: absoluto somente quando o recorte em "L" está ativo */}
        <div className={isReady ? 'absolute bottom-0 right-0 z-20 mt-0 w-[324px]' : 'mt-3 w-full'}>
          {quickFiltersSlot}
        </div>
      </div>
    </div>
  );
}
