'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { FriendCard } from '@/components/friends/FriendCard';
import { Button } from '@/components/ui/Button';
import type { FriendItem } from '@/types/friendship';

export interface FriendsListTabProps {
  friends: FriendItem[];
  isLoading: boolean;
  pendingFriendshipId: string | null;
  onRemoveFriend: (item: FriendItem) => Promise<void>;
  onSwitchToSearch: () => void;
}

export function FriendsListTab({
  friends,
  isLoading,
  pendingFriendshipId,
  onRemoveFriend,
  onSwitchToSearch,
}: Readonly<FriendsListTabProps>) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div aria-busy="true" className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-card border border-border-muted bg-bg-surface"
          />
        ))}
      </div>
    );
  }

  if (friends.length === 0) {
    return (
      <div
        data-testid="friends-empty-state"
        className="flex flex-col items-center gap-3 rounded-bento border-[1.5px] border-dashed border-border-muted bg-bg-surface p-8 text-center sm:p-10"
      >
        <Users className="h-10 w-10 text-text-muted" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary">
            VOCÊ AINDA NÃO TEM AMIGOS ADICIONADOS
          </h3>
          <p className="font-mono text-mono-meta text-text-secondary">
            Compartilhe seu link de convite acima ou busque jogadores pelo @username ou Discord.
          </p>
        </div>
        <Button type="button" variant="primary" onClick={onSwitchToSearch}>
          BUSCAR PESSOAS
        </Button>
      </div>
    );
  }

  return (
    <div data-testid="friends-list-grid" className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {friends.map((item) => (
        <FriendCard
          key={item.friendship_id}
          item={item}
          isPending={pendingFriendshipId === item.friendship_id}
          isConfirming={confirmingId === item.friendship_id}
          onStartConfirmRemove={() => setConfirmingId(item.friendship_id)}
          onCancelConfirmRemove={() => setConfirmingId(null)}
          onConfirmRemove={() => {
            void onRemoveFriend(item).finally(() => setConfirmingId(null));
          }}
        />
      ))}
    </div>
  );
}
