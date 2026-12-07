'use client';

import { Film, FolderKanban } from 'lucide-react';

export type ProfileTabId = 'clips' | 'collections';

export interface ProfileTabBarProps {
  activeTab: ProfileTabId;
  clipsCount: number;
  collectionsCount: number;
  canShowCollectionsTab: boolean;
  isAnonymousFriendsGate: boolean;
  onSelectTab: (tab: ProfileTabId) => void;
}

export function ProfileTabBar({
  activeTab,
  clipsCount,
  collectionsCount,
  canShowCollectionsTab,
  isAnonymousFriendsGate,
  onSelectTab,
}: Readonly<ProfileTabBarProps>) {
  const mobileGridClass = canShowCollectionsTab ? 'grid-cols-2' : 'grid-cols-1';

  return (
    <div
      role="tablist"
      aria-label="Seções do perfil"
      data-testid="public-profile-tablist"
      className={`grid ${mobileGridClass} gap-1.5 rounded-bento border-[1.5px] border-border-muted bg-bg-surface p-1.5 sm:flex sm:flex-wrap sm:gap-2 sm:p-2`}
    >
      <button
        type="button"
        role="tab"
        id="profile-tab-clips"
        aria-selected={activeTab === 'clips'}
        aria-controls="profile-tabpanel-clips"
        onClick={() => onSelectTab('clips')}
        className={`inline-flex min-h-[40px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-control border px-3 py-2 font-mono text-mono-body transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success sm:w-auto sm:rounded-card sm:px-4 sm:py-2.5 ${
          activeTab === 'clips'
            ? 'border-success bg-bg-deep font-semibold text-text-primary'
            : 'border-transparent bg-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
        }`}
      >
        <Film
          className={`h-4 w-4 shrink-0 ${
            activeTab === 'clips' ? 'text-success' : 'text-text-muted'
          }`}
          aria-hidden="true"
        />
        <span>Clipes</span>
        <span className="rounded-control border border-border-muted bg-bg-surface px-1.5 py-0.5 font-mono text-mono-badge leading-none text-text-secondary">
          {clipsCount}
        </span>
      </button>

      {canShowCollectionsTab && (
        <button
          type="button"
          role="tab"
          id="profile-tab-collections"
          aria-selected={activeTab === 'collections'}
          aria-controls="profile-tabpanel-collections"
          onClick={() => onSelectTab('collections')}
          className={`inline-flex min-h-[40px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-control border px-3 py-2 font-mono text-mono-body transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success sm:w-auto sm:rounded-card sm:px-4 sm:py-2.5 ${
            activeTab === 'collections'
              ? 'border-success bg-bg-deep font-semibold text-text-primary'
              : 'border-transparent bg-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
          }`}
        >
          <FolderKanban
            className={`h-4 w-4 shrink-0 ${
              activeTab === 'collections' ? 'text-success' : 'text-text-muted'
            }`}
            aria-hidden="true"
          />
          <span>Coleções</span>
          {!isAnonymousFriendsGate && (
            <span className="rounded-control border border-border-muted bg-bg-surface px-1.5 py-0.5 font-mono text-mono-badge leading-none text-text-secondary">
              {collectionsCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
