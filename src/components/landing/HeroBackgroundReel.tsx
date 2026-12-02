'use client';

import { HERO_REEL_ROWS } from '@/components/landing/landing-clips';

interface ReelStripProps {
  images: readonly string[];
  trackClassName: string;
  rowIndex: number;
}

function ReelStrip({ images, trackClassName, rowIndex }: Readonly<ReelStripProps>) {
  return (
    <div
      data-testid={`hero-reel-row-${rowIndex + 1}`}
      className="h-full overflow-hidden opacity-65"
    >
      <div className={`${trackClassName} flex h-full w-max`}>
        {(['first', 'second'] as const).map((copyKey) => (
          <div key={copyKey} className="flex h-full shrink-0 gap-5 pr-5">
            {images.map((src) => (
              <div
                key={`${rowIndex}-${copyKey}-${src}`}
                className="aspect-video h-full w-auto shrink-0 overflow-hidden rounded-card border border-border-muted bg-bg-surface"
              >
                <img
                  src={src}
                  alt=""
                  loading="eager"
                  decoding="async"
                  className="h-full w-full scale-[1.03] object-cover brightness-75 saturate-75 blur-[3px]"
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HeroBackgroundReel() {
  return (
    <div
      aria-hidden="true"
      data-testid="hero-background-reel"
      className="pointer-events-none absolute inset-0 h-full select-none overflow-hidden"
    >
      {/* 3 fileiras amplas com desfoque óptico e dessaturação leve para profundidade */}
      <div className="grid h-full grid-rows-3 gap-5 py-3">
        {HERO_REEL_ROWS.map((images, idx) => (
          <ReelStrip
            key={`reel-row-${idx}`}
            rowIndex={idx}
            images={images}
            trackClassName={idx % 2 === 1 ? 'hero-reel-track-right' : 'hero-reel-track-left'}
          />
        ))}
      </div>

      {/* Degradê horizontal escuro nas extremidades esquerda e direita */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(6, 28, 44, 0.95) 0%, rgba(6, 28, 44, 0) 24%, rgba(6, 28, 44, 0) 76%, rgba(6, 28, 44, 0.95) 100%)',
        }}
      />

      {/* Degradê vertical sutil no topo e rodapé para transição com o Dark Mode Frio */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6, 28, 44, 0.85) 0%, rgba(6, 28, 44, 0) 22%, rgba(6, 28, 44, 0) 78%, rgba(6, 28, 44, 0.96) 100%)',
        }}
      />

      {/* Halo central sutil para contraste limpo do título e palco principal */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(6, 28, 44, 0.72) 0%, rgba(6, 28, 44, 0.25) 55%, rgba(6, 28, 44, 0.92) 100%)',
        }}
      />
    </div>
  );
}
