'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

export function DiscordShareSection() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.pause();
      setIsPaused(true);
    }
  }, []);

  const handleTogglePlayback = () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    if (isPaused) {
      setIsPaused(false);
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        void playPromise.catch(() => {
          setIsPaused(true);
        });
      }
      return;
    }

    video.pause();
    setIsPaused(true);
  };

  return (
    <section
      id="como-funciona"
      data-testid="landing-discord-share-section"
      className="scroll-mt-20 border-b border-border-muted px-4 py-14 md:px-8 lg:py-20"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Texto curto e concreto à esquerda */}
        <div className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-display-hero uppercase text-text-primary">
            RECORTE A JOGADA E PUBLIQUE DIRETO NO NAVEGADOR.
          </h2>
          <p className="font-mono text-mono-body text-text-secondary">
            Marque o trecho exato da jogada na timeline, coloque o título, o jogo e as tags antes de
            publicar.
          </p>
          <p className="font-mono text-mono-body text-text-secondary">
            Escolha se o clipe fica público, só para amigos ou privado e solte o link direto no
            Discord.
          </p>
        </div>

        {/* Player real em autoplay exibindo o fluxo de edição e envio */}
        <div className="overflow-hidden rounded-card border border-border-muted bg-bg-surface shadow-[0_32px_90px_-12px_rgba(0,0,0,0.95),0_0_48px_-12px_rgba(46,184,134,0.22)] ring-1 ring-white/10 lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-border-muted bg-bg-deep px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-danger" />
                <span className="h-2.5 w-2.5 rounded-full bg-warning" />
                <span className="h-2.5 w-2.5 rounded-full bg-success" />
              </div>
              <span className="font-mono text-mono-badge uppercase text-text-secondary">
                EDITOR DE CLIPE • CLIPAÍ
              </span>
            </div>

            <span className="font-mono text-mono-badge uppercase text-text-muted">
              {isPaused ? 'PAUSADO' : 'EM REPRODUÇÃO'}
            </span>
          </div>

          <div className="relative w-full bg-bg-deep">
            <video
              ref={videoRef}
              src="/landing/editor-demo.mp4"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-label="Demonstração do editor e envio de clipe no CLIPAÍ"
              data-testid="editor-demo-video"
              className="block h-auto w-full"
            >
              <track kind="captions" label="Demonstração visual do editor de clipes do CLIPAÍ" />
            </video>

            <button
              type="button"
              data-testid="editor-demo-toggle-btn"
              aria-label={
                isPaused ? 'Reproduzir demonstração do editor' : 'Pausar demonstração do editor'
              }
              aria-pressed={isPaused}
              onClick={handleTogglePlayback}
              className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-control border border-border-muted bg-bg-deep px-2.5 py-1.5 font-mono text-mono-badge/none font-semibold text-text-primary transition-colors hover:border-success hover:text-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                  <span>Reproduzir</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                  <span>Pausar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
