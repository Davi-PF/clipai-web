'use client';

import { Clock, Search, Users } from 'lucide-react';

export type FriendsTabId = 'friends' | 'requests' | 'search';

export interface FriendsTabBarProps {
  activeTab: FriendsTabId;
  friendsCount: number;
  totalPendingRequests: number;
  receivedRequestsCount: number;
  onSelectTab: (tab: FriendsTabId) => void;
}

interface TabItemConfig {
  id: FriendsTabId;
  shortLabel: string;
  fullLabel: string;
  count?: number;
  highlightBadge?: boolean;
}

function renderTabIcon(tabId: FriendsTabId, isActive: boolean) {
  const iconClass = `hidden h-4 w-4 shrink-0 sm:inline-block ${
    isActive ? 'text-success' : 'text-text-muted'
  }`;

  if (tabId === 'friends') {
    return <Users className={iconClass} aria-hidden="true" />;
  }
  if (tabId === 'requests') {
    return <Clock className={iconClass} aria-hidden="true" />;
  }
  return <Search className={iconClass} aria-hidden="true" />;
}

export function FriendsTabBar({
  activeTab,
  friendsCount,
  totalPendingRequests,
  receivedRequestsCount,
  onSelectTab,
}: Readonly<FriendsTabBarProps>) {
  const tabs: readonly TabItemConfig[] = [
    {
      id: 'friends',
      shortLabel: 'Amigos',
      fullLabel: 'Meus Amigos',
      count: friendsCount,
    },
    {
      id: 'requests',
      shortLabel: 'Pendentes',
      fullLabel: 'Pedidos Pendentes',
      count: totalPendingRequests,
      highlightBadge: receivedRequestsCount > 0,
    },
    {
      id: 'search',
      shortLabel: 'Buscar',
      fullLabel: 'Buscar Pessoas',
    },
  ];

  return (
    <div
      role="tablist"
      aria-label="Seções de amizades"
      data-testid="friends-tab-bar"
      className="grid grid-cols-3 gap-1.5 rounded-bento border-[1.5px] border-border-muted bg-bg-surface p-1.5 sm:gap-2 sm:p-2"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const badgeClass = tab.highlightBadge
          ? 'bg-danger font-bold text-text-primary'
          : 'border border-border-muted bg-bg-surface text-text-secondary';

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            data-testid={`friends-tab-${tab.id}`}
            onClick={() => onSelectTab(tab.id)}
            className={`inline-flex min-h-[40px] min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control border px-2 py-2 font-mono text-mono-badge transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success sm:gap-2 sm:rounded-card sm:px-4 sm:py-2.5 sm:text-mono-body ${
              isActive
                ? 'border-success bg-bg-deep font-semibold text-text-primary'
                : 'border-transparent bg-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
            }`}
          >
            {renderTabIcon(tab.id, isActive)}
            <span className="truncate sm:hidden">{tab.shortLabel}</span>
            <span className="hidden truncate sm:inline">{tab.fullLabel}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`shrink-0 rounded-control px-1.5 py-0.5 font-mono text-mono-badge leading-none ${badgeClass}`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
