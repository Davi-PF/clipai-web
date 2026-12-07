'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users } from 'lucide-react';
import {
  isAdminSection,
  LiquidSidebar,
  resolveAdminSectionPath,
  type DashboardSection,
} from '@/components/dashboard/LiquidSidebar';
import { FriendsInviteBanner } from '@/components/friends/FriendsInviteBanner';
import { FriendRequestsTab } from '@/components/friends/FriendRequestsTab';
import { FriendsListTab } from '@/components/friends/FriendsListTab';
import { FriendsTabBar, type FriendsTabId } from '@/components/friends/FriendsTabBar';
import { UserSearchTab } from '@/components/friends/UserSearchTab';
import { useSidebarState } from '@/contexts/sidebar-context';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/lib/api-client';
import { friendsService } from '@/services/friends-service';
import { invitesService } from '@/services/invites-service';
import type { FriendItem, FriendRequest } from '@/types/friendship';
import type { MyInviteResponse } from '@/types/invite';

export function FriendsWorkspace() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { success, error: showErrorToast } = useToast();
  const {
    isCollapsed: isSidebarCollapsed,
    toggleCollapsed: toggleSidebarCollapsed,
    setActiveSection,
  } = useSidebarState();

  const [activeTab, setActiveTab] = useState<FriendsTabId>('friends');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [myInvite, setMyInvite] = useState<MyInviteResponse | null>(null);
  const [isLoadingInvite, setIsLoadingInvite] = useState(true);

  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [isLoadingFriends, setIsLoadingFriends] = useState(true);

  const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(true);

  const [pendingFriendshipId, setPendingFriendshipId] = useState<string | null>(null);

  const loadMyInvite = useCallback(async () => {
    setIsLoadingInvite(true);
    try {
      const invite = await invitesService.getMyInvite();
      setMyInvite(invite);
    } catch {
      setMyInvite(null);
    } finally {
      setIsLoadingInvite(false);
    }
  }, []);

  const loadFriends = useCallback(async () => {
    setIsLoadingFriends(true);
    try {
      const res = await friendsService.listFriends({ page: 1, page_size: 50 });
      setFriends(res.items);
    } catch {
      setFriends([]);
    } finally {
      setIsLoadingFriends(false);
    }
  }, []);

  const loadRequests = useCallback(async () => {
    setIsLoadingRequests(true);
    try {
      const res = await friendsService.listRequests();
      setReceivedRequests(res.received);
      setSentRequests(res.sent);
    } catch {
      setReceivedRequests([]);
      setSentRequests([]);
    } finally {
      setIsLoadingRequests(false);
    }
  }, []);

  useEffect(() => {
    void loadMyInvite();
    void loadFriends();
    void loadRequests();
  }, [loadMyInvite, loadFriends, loadRequests]);

  const handleSelectSection = (section: DashboardSection) => {
    if (section === 'friends') {
      return;
    }
    if (section === 'studio') {
      router.push('/studio');
      return;
    }
    if (section === 'settings') {
      router.push('/settings');
      return;
    }
    if (isAdminSection(section)) {
      router.push(resolveAdminSectionPath(section));
      return;
    }
    setActiveSection(section);
    router.push(section === 'home' ? '/dashboard' : `/dashboard?section=${section}`);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      success('Você saiu da sua conta com segurança.');
      router.replace('/login');
    } catch {
      showErrorToast('Erro ao encerrar a sessão.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleRemoveFriend = async (item: FriendItem) => {
    setPendingFriendshipId(item.friendship_id);
    try {
      await friendsService.removeFriendship(item.friendship_id);
      setFriends((prev) => prev.filter((entry) => entry.friendship_id !== item.friendship_id));
      success(`Amizade com @${item.user.username} removida.`);
    } catch (err: unknown) {
      showErrorToast(
        err instanceof ApiClientError ? err.message : 'Não foi possível remover a amizade.',
      );
    } finally {
      setPendingFriendshipId(null);
    }
  };

  const handleAcceptRequest = async (req: FriendRequest) => {
    setPendingFriendshipId(req.friendship_id);
    try {
      const res = await friendsService.acceptRequest(req.friendship_id);
      setReceivedRequests((prev) =>
        prev.filter((entry) => entry.friendship_id !== req.friendship_id),
      );
      success(res.message || `Você e @${req.user.username} agora são amigos!`);
      void loadFriends();
    } catch (err: unknown) {
      showErrorToast(
        err instanceof ApiClientError ? err.message : 'Não foi possível aceitar o pedido.',
      );
    } finally {
      setPendingFriendshipId(null);
    }
  };

  const handleDeclineRequest = async (req: FriendRequest) => {
    setPendingFriendshipId(req.friendship_id);
    try {
      await friendsService.removeFriendship(req.friendship_id);
      setReceivedRequests((prev) =>
        prev.filter((entry) => entry.friendship_id !== req.friendship_id),
      );
      success(`Pedido de @${req.user.username} recusado.`);
    } catch (err: unknown) {
      showErrorToast(
        err instanceof ApiClientError ? err.message : 'Não foi possível recusar o pedido.',
      );
    } finally {
      setPendingFriendshipId(null);
    }
  };

  const handleCancelSentRequest = async (req: FriendRequest) => {
    setPendingFriendshipId(req.friendship_id);
    try {
      await friendsService.removeFriendship(req.friendship_id);
      setSentRequests((prev) => prev.filter((entry) => entry.friendship_id !== req.friendship_id));
      success(`Pedido enviado para @${req.user.username} cancelado.`);
    } catch (err: unknown) {
      showErrorToast(
        err instanceof ApiClientError ? err.message : 'Não foi possível cancelar o pedido.',
      );
    } finally {
      setPendingFriendshipId(null);
    }
  };

  if (!user) {
    return null;
  }

  const totalPendingRequests = receivedRequests.length + sentRequests.length;

  return (
    <div className="flex min-h-screen flex-col bg-bg-deep text-text-primary md:flex-row">
      <LiquidSidebar
        activeSection="friends"
        onSelectSection={handleSelectSection}
        onOpenUpload={() => router.push('/dashboard?upload=1')}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
        showInlineCollapseToggle
        user={user}
        isLoggingOut={isLoggingOut}
        onLogout={() => void handleLogout()}
      />

      <main
        data-testid="friends-main-content"
        className="min-w-0 flex-1 px-4 pb-28 pt-4 md:px-6 md:pb-10 md:pt-6 lg:px-8 lg:pt-8"
      >
        <div className="mx-auto max-w-5xl space-y-4 md:space-y-6">
          {/* Cabeçalho */}
          <header className="flex items-center gap-3 rounded-bento border-[1.5px] border-border-muted bg-bg-surface p-4 sm:gap-3.5 sm:p-5 md:p-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card border border-border-muted bg-bg-deep text-success sm:h-11 sm:w-11">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-0.5 sm:space-y-1">
              <h1 className="font-display text-display-lg uppercase tracking-[0.06em] text-text-primary sm:text-display-hero">
                AMIGOS
              </h1>
              <p className="font-mono text-mono-meta text-text-secondary">
                Conecte-se com a galera da call, gerencie pedidos pendentes e libere clipes
                exclusivos para amigos.
              </p>
            </div>
          </header>

          {/* Card de Convite Pessoal */}
          <FriendsInviteBanner
            invite={myInvite}
            isLoading={isLoadingInvite}
            onRetry={() => void loadMyInvite()}
          />

          {/* Barra de 3 Abas */}
          <FriendsTabBar
            activeTab={activeTab}
            friendsCount={friends.length}
            totalPendingRequests={totalPendingRequests}
            receivedRequestsCount={receivedRequests.length}
            onSelectTab={setActiveTab}
          />

          {/* Conteúdo da Aba */}
          {activeTab === 'friends' && (
            <FriendsListTab
              friends={friends}
              isLoading={isLoadingFriends}
              pendingFriendshipId={pendingFriendshipId}
              onRemoveFriend={handleRemoveFriend}
              onSwitchToSearch={() => setActiveTab('search')}
            />
          )}

          {activeTab === 'requests' && (
            <FriendRequestsTab
              received={receivedRequests}
              sent={sentRequests}
              isLoading={isLoadingRequests}
              pendingFriendshipId={pendingFriendshipId}
              onAcceptRequest={handleAcceptRequest}
              onDeclineRequest={handleDeclineRequest}
              onCancelSentRequest={handleCancelSentRequest}
            />
          )}

          {activeTab === 'search' && (
            <UserSearchTab
              onFriendshipMutated={() => {
                void loadFriends();
                void loadRequests();
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
