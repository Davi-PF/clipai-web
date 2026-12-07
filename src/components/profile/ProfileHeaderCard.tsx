'use client';

import Link from 'next/link';
import { Settings } from 'lucide-react';
import { FriendshipActionButton } from '@/components/profile/FriendshipActionButton';
import { Button } from '@/components/ui/Button';
import { DiscordBadge } from '@/components/ui/DiscordBadge';
import { UserAvatar } from '@/components/ui/UserAvatar';
import type { FriendshipStatus } from '@/types/friendship';
import { getUserDisplayName, type PublicUserProfile } from '@/types/user';

export interface ProfileHeaderCardProps {
  profile: PublicUserProfile;
  isOwnProfile: boolean;
  isAuthenticated: boolean;
  clipsCount: number;
  totalViews: number;
  totalLikes: number;
  onFriendshipStatusChange: (nextStatus: FriendshipStatus, nextFriendshipId: string | null) => void;
}

interface ProfileStatsGridProps {
  clipsCount: number;
  totalViews: number;
  totalLikes: number;
}

function ProfileStatsGrid({ clipsCount, totalViews, totalLikes }: Readonly<ProfileStatsGridProps>) {
  return (
    <div
      data-testid="public-profile-stats"
      className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:gap-3"
    >
      <div className="rounded-card border border-border-muted bg-bg-deep px-2.5 py-2.5 text-center sm:min-w-[88px] sm:px-4">
        <span className="block font-display text-display-md text-text-primary">{clipsCount}</span>
        <span className="font-mono text-mono-badge uppercase text-text-muted">Clipes</span>
      </div>
      <div className="rounded-card border border-border-muted bg-bg-deep px-2.5 py-2.5 text-center sm:min-w-[88px] sm:px-4">
        <span className="block font-display text-display-md text-text-primary">{totalViews}</span>
        <span className="font-mono text-mono-badge uppercase text-text-muted">Views</span>
      </div>
      <div className="rounded-card border border-border-muted bg-bg-deep px-2.5 py-2.5 text-center sm:min-w-[88px] sm:px-4">
        <span className="block font-display text-display-md text-danger">{totalLikes}</span>
        <span className="font-mono text-mono-badge uppercase text-text-muted">Likes</span>
      </div>
    </div>
  );
}

export function ProfileHeaderCard({
  profile,
  isOwnProfile,
  isAuthenticated,
  clipsCount,
  totalViews,
  totalLikes,
  onFriendshipStatusChange,
}: Readonly<ProfileHeaderCardProps>) {
  const displayName = getUserDisplayName(profile);
  const bioText = profile.bio || 'Jogador da comunidade CLIPAÍ.';
  const friendshipStatus = profile.friendship_status ?? 'none';
  const showInlineAcceptedControl = !isOwnProfile && friendshipStatus === 'accepted';
  const showDedicatedFriendshipSlot = !isOwnProfile && friendshipStatus !== 'accepted';

  return (
    <section
      data-testid="public-profile-header"
      className="rounded-bento border-[1.5px] border-border-muted bg-bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:gap-5 lg:flex-row lg:items-center lg:gap-6">
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-2.5 sm:gap-x-5 sm:gap-y-2">
            <div className="shrink-0 sm:row-span-3 sm:self-center">
              <UserAvatar
                username={profile.username}
                displayName={profile.display_name}
                avatarUrl={profile.avatar_url}
                size="xl"
              />
            </div>

            <div data-testid="public-profile-identity-header" className="min-w-0 space-y-1.5">
              <div
                data-testid="public-profile-name-row"
                className="flex flex-wrap items-center gap-2"
              >
                <h1 className="break-words font-display text-display-lg uppercase leading-none text-text-primary sm:text-display-hero">
                  {displayName}
                </h1>
                {showInlineAcceptedControl && (
                  <FriendshipActionButton
                    targetUserId={profile.id}
                    targetUsername={profile.username}
                    targetDisplayName={displayName}
                    isAuthenticated={isAuthenticated}
                    status={friendshipStatus}
                    friendshipId={profile.friendship_id ?? null}
                    onStatusChange={onFriendshipStatusChange}
                  />
                )}
              </div>

              <div
                data-testid="public-profile-identity-badges"
                className="flex flex-wrap items-center gap-1.5"
              >
                <span className="inline-flex h-6 items-center rounded-control border border-border-muted bg-bg-deep px-2.5 font-mono text-mono-badge/none text-text-secondary">
                  @{profile.username}
                </span>
                {profile.discord_linked && (
                  <DiscordBadge discordUsername={profile.discord_username} />
                )}
              </div>
            </div>

            <p className="col-span-2 max-w-2xl font-mono text-mono-body text-text-secondary sm:col-span-1 sm:col-start-2">
              {bioText}
            </p>

            {showDedicatedFriendshipSlot && (
              <div
                data-testid="public-profile-friendship-slot"
                className="col-span-2 w-full sm:col-span-1 sm:col-start-2 sm:w-auto"
              >
                <FriendshipActionButton
                  targetUserId={profile.id}
                  targetUsername={profile.username}
                  targetDisplayName={displayName}
                  isAuthenticated={isAuthenticated}
                  status={friendshipStatus}
                  friendshipId={profile.friendship_id ?? null}
                  onStatusChange={onFriendshipStatusChange}
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto lg:shrink-0">
          <ProfileStatsGrid
            clipsCount={clipsCount}
            totalViews={totalViews}
            totalLikes={totalLikes}
          />

          {isOwnProfile && (
            <Link href="/settings" className="w-full sm:w-auto">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth
                leftIcon={<Settings className="h-4 w-4" />}
                className="sm:w-auto"
              >
                Editar perfil
              </Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
