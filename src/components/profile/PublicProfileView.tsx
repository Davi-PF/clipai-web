'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronLeft, ChevronRight, Film, UserX } from 'lucide-react';
import { ProfileClipCard } from '@/components/profile/ProfileClipCard';
import {
  ProfileCollectionsSection,
  type ProfileCollectionsLoadState,
} from '@/components/profile/ProfileCollectionsSection';
import { ProfileHeaderCard } from '@/components/profile/ProfileHeaderCard';
import { ProfileTabBar, type ProfileTabId } from '@/components/profile/ProfileTabBar';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/lib/api-client';
import { normalizeCollectionVisibility } from '@/lib/collection-privacy';
import { userService } from '@/services/user-service';
import type { ClipSummary } from '@/types/clip';
import type { Collection } from '@/types/collection';
import type { FriendshipStatus } from '@/types/friendship';
import type { PublicUserProfile } from '@/types/user';

type ProfileLoadState = 'loading' | 'ready' | 'not_found' | 'error';

const CLIPS_PAGE_SIZE = 12;
const COLLECTIONS_PAGE_SIZE = 12;

export function PublicProfileView({ username }: Readonly<{ username: string }>) {
  const { user: currentUser, isLoading: isAuthLoading } = useAuth();

  const [loadState, setLoadState] = useState<ProfileLoadState>('loading');
  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTabId>('clips');

  const [clips, setClips] = useState<ClipSummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [collections, setCollections] = useState<Collection[]>([]);
  const [collectionsLoadState, setCollectionsLoadState] =
    useState<ProfileCollectionsLoadState>('idle');
  const [collectionsPage, setCollectionsPage] = useState(1);
  const [collectionsTotalPages, setCollectionsTotalPages] = useState(1);
  const [collectionsTotal, setCollectionsTotal] = useState<number | null>(null);
  const [collectionsError, setCollectionsError] = useState<string | null>(null);

  const fetchProfileAndClips = useCallback(async () => {
    setLoadState('loading');
    setErrorMessage(null);

    try {
      const [profileRes, clipsRes] = await Promise.all([
        userService.getPublicProfile(username),
        userService.listUserClips(username, { page, page_size: CLIPS_PAGE_SIZE }),
      ]);

      setProfile(profileRes);
      setClips(clipsRes.items);
      setTotalPages(Math.max(1, clipsRes.total_pages));
      setLoadState('ready');
    } catch (err: unknown) {
      setProfile(null);
      setClips([]);
      if (
        err instanceof ApiClientError &&
        (err.status === 404 || err.code === 'RESOURCE_NOT_FOUND')
      ) {
        setLoadState('not_found');
        return;
      }
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível carregar o perfil solicitado.',
      );
      setLoadState('error');
    }
  }, [username, page]);

  useEffect(() => {
    if (!isAuthLoading) {
      void fetchProfileAndClips();
    }
  }, [fetchProfileAndClips, isAuthLoading]);

  const normalizedCurrentUsername = currentUser?.username.trim().toLowerCase();
  const normalizedProfileUsername = profile?.username.trim().toLowerCase();
  const isOwnProfile = Boolean(
    normalizedCurrentUsername && normalizedCurrentUsername === normalizedProfileUsername,
  );

  const globalVisibility = normalizeCollectionVisibility(profile?.collections_visibility);
  const canShowCollectionsTab = isOwnProfile || globalVisibility !== 'private';
  const isAnonymousFriendsGate = !isOwnProfile && !currentUser && globalVisibility === 'friends';
  const resolvedTab: ProfileTabId =
    activeTab === 'collections' && canShowCollectionsTab ? 'collections' : 'clips';

  const fetchProfileCollections = useCallback(async () => {
    setCollectionsLoadState('loading');
    setCollectionsError(null);

    try {
      const res = await userService.listUserCollections(username, {
        page: collectionsPage,
        page_size: COLLECTIONS_PAGE_SIZE,
      });
      setCollections(res.items);
      setCollectionsTotal(res.total);
      setCollectionsTotalPages(Math.max(1, res.total_pages));
      setCollectionsLoadState('ready');
    } catch (err: unknown) {
      setCollections([]);
      setCollectionsError(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível carregar as coleções deste perfil.',
      );
      setCollectionsLoadState('error');
    }
  }, [username, collectionsPage]);

  useEffect(() => {
    if (
      loadState === 'ready' &&
      resolvedTab === 'collections' &&
      canShowCollectionsTab &&
      !isAnonymousFriendsGate
    ) {
      void fetchProfileCollections();
    }
  }, [
    loadState,
    resolvedTab,
    canShowCollectionsTab,
    isAnonymousFriendsGate,
    fetchProfileCollections,
  ]);

  const handleFriendshipStatusChange = (
    nextStatus: FriendshipStatus,
    nextFriendshipId: string | null,
  ) => {
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            friendship_status: nextStatus,
            friendship_id: nextFriendshipId,
          }
        : prev,
    );
  };

  const clipsCount = profile?.stats?.clips_count ?? profile?.clips_count ?? clips.length;
  const totalViews = profile?.stats?.total_views ?? profile?.total_views ?? 0;
  const totalLikes = profile?.stats?.total_likes ?? profile?.total_likes ?? 0;
  const collectionsCount =
    collectionsTotal ?? profile?.stats?.collections_count ?? profile?.collections_count ?? 0;

  return (
    <main
      data-testid="public-profile-main"
      className="min-h-screen bg-bg-deep px-4 pb-24 pt-6 text-text-primary md:px-8 md:pb-10 md:pt-8"
    >
      <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={currentUser ? '/dashboard' : '/'}
            className="inline-flex items-center gap-2 rounded-control border border-border-muted bg-bg-surface px-3.5 py-2 font-mono text-mono-meta text-text-primary transition-colors hover:border-success"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar
          </Link>

          <Link href="/" className="inline-flex items-center">
            <BrandLogo variant="horizontal" size="md" showBeta />
          </Link>
        </header>

        {loadState === 'loading' && (
          <section aria-busy="true" aria-label="Carregando perfil" className="space-y-6">
            <div className="h-44 w-full animate-pulse rounded-bento border border-border-muted bg-bg-surface" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-card border border-border-muted bg-bg-surface"
                />
              ))}
            </div>
          </section>
        )}

        {loadState === 'not_found' && (
          <section className="flex flex-col items-center gap-4 rounded-bento border-[1.5px] border-dashed border-border-muted bg-bg-surface p-10 text-center">
            <UserX className="h-12 w-12 text-text-muted" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="font-display text-display-hero uppercase tracking-[0.06em] text-text-primary">
                PERFIL NÃO ENCONTRADO
              </h1>
              <p className="font-mono text-mono-body text-text-secondary">
                O jogador <strong>@{username}</strong> não foi encontrado no CLIPAÍ.
              </p>
            </div>
            <Link href={currentUser ? '/dashboard' : '/'}>
              <Button type="button" variant="primary">
                VOLTAR PARA O INÍCIO
              </Button>
            </Link>
          </section>
        )}

        {loadState === 'error' && (
          <section
            role="alert"
            className="flex flex-col items-center gap-4 rounded-bento border-[1.5px] border-danger bg-danger-surface p-8 text-center"
          >
            <p className="font-mono text-mono-body text-danger-text">{errorMessage}</p>
            <Button type="button" variant="secondary" onClick={() => void fetchProfileAndClips()}>
              Tentar novamente
            </Button>
          </section>
        )}

        {loadState === 'ready' && profile && (
          <>
            {/* Card Principal do Perfil Público */}
            <ProfileHeaderCard
              profile={profile}
              isOwnProfile={isOwnProfile}
              isAuthenticated={Boolean(currentUser)}
              clipsCount={clipsCount}
              totalViews={totalViews}
              totalLikes={totalLikes}
              onFriendshipStatusChange={handleFriendshipStatusChange}
            />

            {/* Barra de Abas: Clipes & Coleções */}
            <ProfileTabBar
              activeTab={resolvedTab}
              clipsCount={clipsCount}
              collectionsCount={collectionsCount}
              canShowCollectionsTab={canShowCollectionsTab}
              isAnonymousFriendsGate={isAnonymousFriendsGate}
              onSelectTab={setActiveTab}
            />

            {resolvedTab === 'clips' ? (
              <section
                id="profile-tabpanel-clips"
                role="tabpanel"
                aria-labelledby="profile-tab-clips"
                className="space-y-4"
              >
                <div className="flex items-center justify-between border-b border-border-muted pb-3">
                  <h2 className="font-display text-display-lg uppercase tracking-[0.06em] text-text-primary">
                    CLIPES DE @{profile.username}
                  </h2>

                  {totalPages > 1 && (
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-mono-badge text-text-muted">
                        Página {page} de {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                        aria-label="Página anterior de clipes"
                        className="flex h-8 w-8 items-center justify-center rounded-control border border-border-muted bg-bg-surface text-text-secondary hover:border-success hover:text-text-primary disabled:opacity-45"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        aria-label="Próxima página de clipes"
                        className="flex h-8 w-8 items-center justify-center rounded-control border border-border-muted bg-bg-surface text-text-secondary hover:border-success hover:text-text-primary disabled:opacity-45"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {clips.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 rounded-bento border-[1.5px] border-dashed border-border-muted bg-bg-surface p-10 text-center">
                    <Film className="h-10 w-10 text-text-muted" aria-hidden="true" />
                    <div className="space-y-1">
                      <h3 className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary">
                        NENHUM CLIPE PÚBLICO ENCONTRADO
                      </h3>
                      <p className="font-mono text-mono-meta text-text-secondary">
                        Este jogador ainda não publicou clipes públicos.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div
                    data-testid="public-profile-clips-grid"
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {clips.map((clip) => (
                      <ProfileClipCard
                        key={clip.id}
                        id={clip.id}
                        slug={clip.slug}
                        title={clip.title}
                        thumbnailUrl={clip.thumbnail_url}
                        durationSeconds={clip.duration_seconds}
                        viewsCount={clip.views_count}
                        likesCount={clip.likes_count}
                        gameName={clip.game?.name}
                      />
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <ProfileCollectionsSection
                username={profile.username}
                isOwnProfile={isOwnProfile}
                isAuthenticated={Boolean(currentUser)}
                globalVisibility={globalVisibility}
                loadState={collectionsLoadState}
                collections={collections}
                page={collectionsPage}
                totalPages={collectionsTotalPages}
                errorMessage={collectionsError}
                onPageChange={setCollectionsPage}
                onRetry={() => void fetchProfileCollections()}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}
