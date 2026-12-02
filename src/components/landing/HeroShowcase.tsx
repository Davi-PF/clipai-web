'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy, Eye, Gamepad2, Heart, Pause, Play } from 'lucide-react';
import { HeroBackgroundReel } from '@/components/landing/HeroBackgroundReel';
import { LANDING_CLIPS } from '@/components/landing/landing-clips';
import { useAutoRotateIndex } from '@/components/landing/useAutoRotateIndex';
import { Button } from '@/components/ui/Button';
import { DiscordBadge, DiscordIcon } from '@/components/ui/DiscordBadge';
import { UserAvatar } from '@/components/ui/UserAvatar';

const HERO_AUTO_ROTATE_MS = 25_000;

interface HeroShowcaseProps {
  isAuthenticated: boolean;
}

export function HeroShowcase({ isAuthenticated }: Readonly<HeroShowcaseProps>) {
  const { selectedIndex, selectIndex } = useAutoRotateIndex(
    LANDING_CLIPS.length,
    HERO_AUTO_ROTATE_MS,
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeClip = LANDING_CLIPS[selectedIndex] ?? LANDING_CLIPS[0]!;
  const isCopied = copiedId === activeClip.id;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleSelectClip = (index: number) => {
    selectIndex(index);
    setIsPlaying(false);
  };

  const handleCopyShortLink = async () => {
    const fullUrl = `https://${activeClip.shortPath}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
      }
    } catch {
      // Fallback visual caso a API de clipboard não esteja disponível.
    }

    setCopiedId(activeClip.id);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedId(null);
    }, 2200);
  };

  return (
    <section className="relative overflow-hidden border-b border-border-muted px-4 pb-16 pt-24 md:px-8 sm:pt-28 lg:pb-20">
      {/* Fundo animado com prints reais de gameplay */}
      <HeroBackgroundReel />

      <div className="relative z-10 mx-auto max-w-6xl space-y-8">
        {/* Cabeçalho compacto diretamente sobre o fundo com contraste tipográfico limpo */}
        <div
          data-testid="hero-header-bar"
          className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-xl space-y-2.5 text-left">
            <h1 className="font-display text-[2.5rem] uppercase leading-[0.98] tracking-[0.06em] text-text-primary drop-shadow-[0_2px_12px_rgba(6,28,44,0.95)] sm:text-[3.35rem]">
              ONDE AS MELHORES JOGADAS <span className="text-success">FICAM GUARDADAS.</span>
            </h1>

            <p className="font-mono text-mono-body text-text-primary drop-shadow-[0_2px_10px_rgba(6,28,44,0.95)]">
              Suba suas jogadas, copie o link limpo pro Discord e organize tudo com a sua galera.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  ABRIR DASHBOARD
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  leftIcon={<DiscordIcon className="h-4 w-4" />}
                >
                  ENTRAR COM DISCORD
                </Button>
              </Link>
            )}

            <a href="#galeria">
              <Button type="button" variant="secondary" typography="display" size="md">
                EXPLORAR CLIPES
              </Button>
            </a>
          </div>
        </div>

        {/* Palco central de vídeo gamer com gameplay limpa */}
        <div id="clipes" data-testid="hero-stage-showcase" className="scroll-mt-24 space-y-4">
          <div className="overflow-hidden rounded-bento border-[1.5px] border-border-muted bg-bg-surface shadow-2xl">
            {/* Barra superior do player: jogo + autor */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-muted bg-bg-deep px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-control border border-success bg-bg-surface px-2.5 py-1 font-mono text-mono-badge/none font-semibold uppercase text-success">
                  <Gamepad2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{activeClip.game}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2">
                  <UserAvatar
                    username={activeClip.authorUsername}
                    displayName={activeClip.authorDisplayName}
                    size="sm"
                  />
                  <span className="font-mono text-mono-meta text-text-primary">
                    @{activeClip.authorUsername}
                  </span>
                </div>
                <DiscordBadge discordUsername={activeClip.discordHandle} />
              </div>
            </div>

            {/* Frame real limpo sem texto sobreposto no centro */}
            <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-bg-deep p-4 sm:aspect-[16/8.5] sm:min-h-0 sm:p-5">
              <img
                src={activeClip.thumbnail}
                alt={activeClip.title}
                data-testid="hero-stage-image"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(6, 28, 44, 0.35) 0%, rgba(6, 28, 44, 0) 34%, rgba(6, 28, 44, 0) 68%, rgba(6, 28, 44, 0.8) 100%)',
                }}
              />

              {/* Badges discretas no topo do frame */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="rounded-control border border-border-muted bg-bg-deep px-2.5 py-1 font-mono text-mono-badge/none text-text-primary">
                  {activeClip.mapContext}
                </span>
                <span className="rounded-control border border-border-muted bg-bg-deep px-2.5 py-1 font-mono text-mono-badge/none font-semibold text-warning">
                  {activeClip.duration}
                </span>
              </div>

              {/* Botão central limpo de play/pause */}
              <div className="relative z-10 flex items-center justify-center">
                <button
                  type="button"
                  aria-label={isPlaying ? 'Pausar prévia do clipe' : 'Reproduzir prévia do clipe'}
                  aria-pressed={isPlaying}
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-success bg-bg-deep text-success shadow-2xl transition-colors hover:bg-success hover:text-bg-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success sm:h-16 sm:w-16"
                >
                  {isPlaying ? (
                    <Pause className="h-6 w-6 fill-current sm:h-7 sm:w-7" aria-hidden="true" />
                  ) : (
                    <Play
                      className="ml-0.5 h-6 w-6 fill-current sm:h-7 sm:w-7"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>

              {/* Barra de progresso na base do frame */}
              <div className="relative z-10 space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-surface">
                  <div
                    className={`h-full rounded-full bg-success transition-all ${
                      isPlaying ? 'w-5/6' : activeClip.progressWidthClass
                    }`}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-mono-badge text-text-primary">
                  <span>
                    {isPlaying ? 'REPRODUZINDO' : activeClip.currentTime} / {activeClip.duration}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {activeClip.views}
                    </span>
                    <span className="inline-flex items-center gap-1 text-danger-text">
                      <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      {activeClip.likes}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Rodapé do card: título do clipe + link curto + botão copiar */}
            <div className="flex flex-col gap-3 border-t border-border-muted bg-bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="min-w-0 space-y-0.5">
                <h2 className="truncate font-display text-display-lg uppercase text-text-primary">
                  {activeClip.title}
                </h2>
                <p className="truncate font-mono text-mono-badge text-text-secondary">
                  {activeClip.shortPath}
                </p>
              </div>

              <button
                type="button"
                data-testid="stage-copy-link-btn"
                onClick={() => void handleCopyShortLink()}
                className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control border px-3.5 py-2 font-mono text-mono-badge/none font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success ${
                  isCopied
                    ? 'border-success bg-success-surface text-text-primary'
                    : 'border-border-muted bg-bg-elevated text-text-primary hover:border-success'
                }`}
              >
                {isCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                    <span>Copiar link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Seletor interativo com mini-thumbnails reais dos 4 clipes em destaque */}
          <div
            role="group"
            aria-label="Alternar clipe em destaque"
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            {LANDING_CLIPS.map((clip, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={clip.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectClip(index)}
                  className={`overflow-hidden rounded-card border-[1.5px] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success ${
                    isSelected
                      ? 'border-success bg-bg-surface'
                      : 'border-border-muted bg-bg-deep hover:border-text-secondary hover:bg-bg-surface'
                  }`}
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-bg-deep">
                    <img
                      src={clip.thumbnail}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 rounded-control bg-bg-deep px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-text-primary">
                      {clip.duration}
                    </span>
                  </div>
                  <div className="px-2.5 py-2">
                    <p
                      className={`truncate font-mono text-mono-badge font-semibold ${
                        isSelected ? 'text-success' : 'text-text-primary'
                      }`}
                    >
                      {clip.selectorLabel}
                    </p>
                    <p className="truncate font-mono text-mono-badge text-text-secondary">
                      @{clip.authorUsername}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
