'use client';

import { useState } from 'react';
import { Eye, Globe, Heart, Lock, Play, Users } from 'lucide-react';
import { GALLERY_CLIPS, type LandingClipData } from '@/components/landing/landing-clips';

type GalleryPrivacyFilter = 'all' | 'Público' | 'Amigos' | 'Privado';

const PRIVACY_FILTERS: readonly { id: GalleryPrivacyFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'Público', label: 'Público' },
  { id: 'Amigos', label: 'Amigos' },
  { id: 'Privado', label: 'Privado' },
] as const;

function PrivacyIcon({ privacy }: Readonly<{ privacy: LandingClipData['privacy'] }>) {
  if (privacy === 'Público') {
    return <Globe className="h-3 w-3 shrink-0 text-success" aria-hidden="true" />;
  }
  if (privacy === 'Amigos') {
    return <Users className="h-3 w-3 shrink-0 text-text-primary" aria-hidden="true" />;
  }
  return <Lock className="h-3 w-3 shrink-0 text-warning" aria-hidden="true" />;
}

export function ClipGallerySection() {
  const [privacyFilter, setPrivacyFilter] = useState<GalleryPrivacyFilter>('all');

  const visibleClips =
    privacyFilter === 'all'
      ? GALLERY_CLIPS
      : GALLERY_CLIPS.filter((clip) => clip.privacy === privacyFilter);

  return (
    <section
      id="galeria"
      data-testid="landing-clip-gallery"
      className="scroll-mt-20 border-b border-border-muted px-4 py-14 md:px-8 lg:py-20"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Galeria estilo Medal usando prints reais (7 colunas) */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Filtrar galeria por privacidade"
              className="flex flex-wrap items-center gap-1.5"
            >
              {PRIVACY_FILTERS.map((filter) => {
                const isSelected = privacyFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setPrivacyFilter(filter.id)}
                    className={`rounded-control border px-2.5 py-1 font-mono text-mono-badge/none font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success ${
                      isSelected
                        ? 'border-success bg-bg-surface text-success'
                        : 'border-border-muted bg-bg-deep text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            <span className="font-mono text-mono-badge text-text-muted">
              {visibleClips.length} {visibleClips.length === 1 ? 'clipe' : 'clipes'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {visibleClips.map((clip) => (
              <article
                key={clip.id}
                className="overflow-hidden rounded-card border-[1.5px] border-border-muted bg-bg-surface transition-colors hover:border-success"
              >
                {/* Thumbnail real com badges de jogo, privacidade e duração */}
                <div className="relative aspect-video overflow-hidden bg-bg-deep">
                  <img
                    src={clip.thumbnail}
                    alt={clip.shortTitle}
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(6, 28, 44, 0.55) 0%, rgba(6, 28, 44, 0.15) 50%, rgba(6, 28, 44, 0.78) 100%)',
                    }}
                  />

                  <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                    <span className="rounded-control border border-border-muted bg-bg-deep px-2 py-0.5 font-mono text-mono-badge/none font-semibold uppercase text-success">
                      {clip.game}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-control border border-border-muted bg-bg-deep px-2 py-0.5 font-mono text-mono-badge/none text-text-primary">
                      <PrivacyIcon privacy={clip.privacy} />
                      <span>{clip.privacy}</span>
                    </span>
                  </div>

                  <div
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border-muted bg-bg-deep text-text-primary shadow-lg">
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    </span>
                  </div>

                  <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2 font-mono text-mono-badge">
                    <span className="rounded-control bg-bg-deep px-2 py-0.5 text-text-secondary">
                      {clip.tag}
                    </span>
                    <span className="rounded-control bg-bg-deep px-2 py-0.5 font-semibold text-text-primary">
                      {clip.duration}
                    </span>
                  </div>
                </div>

                {/* Metadados do card */}
                <div className="flex items-center justify-between gap-2 px-3.5 py-3">
                  <h3 className="truncate font-display text-display-md uppercase text-text-primary">
                    {clip.shortTitle}
                  </h3>
                  <div className="flex shrink-0 items-center gap-2.5 font-mono text-mono-badge">
                    <span className="inline-flex items-center gap-1 text-text-secondary">
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      {clip.views}
                    </span>
                    <span className="inline-flex items-center gap-1 text-danger-text">
                      <Heart className="h-3 w-3 fill-current" aria-hidden="true" />
                      {clip.likes}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Texto direto à direita (5 colunas) */}
        <div className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-display-hero uppercase text-text-primary">
            ORGANIZE POR JOGO, TAGS E PRIVACIDADE.
          </h2>
          <p className="font-mono text-mono-body text-text-secondary">
            Agrupe suas jogadas em coleções por partida, mapa ou jogo e encontre qualquer clipe em
            segundos usando filtros por{' '}
            <code className="rounded-control bg-bg-surface px-1.5 py-0.5 text-text-primary">
              #tag
            </code>
            .
          </p>
          <p className="font-mono text-mono-body text-text-secondary">
            Cada vídeo pode ficar público no seu perfil, aberto apenas para a lista de amigos ou
            privado na sua conta.
          </p>
        </div>
      </div>
    </section>
  );
}
