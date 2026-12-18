'use client';

import {
  BarChart3,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Flame,
  FolderKanban,
  LogOut,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { AdminShortcutLink } from '@/components/dashboard/AdminShortcutLink';
import { MobileFloatingDock } from '@/components/dashboard/MobileFloatingDock';
import { NotificationsBell } from '@/components/notifications/NotificationsBell';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useOptionalNotifications } from '@/contexts/notifications-context';
import type { User } from '@/types/api';
import { getUserDisplayName } from '@/types/user';

export type AdminSection =
  'admin_dashboard' | 'admin_analytics' | 'admin_moderation' | 'admin_users';

export type DashboardSection =
  | 'home'
  | 'recent'
  | 'featured'
  | 'most_viewed'
  | 'favorites'
  | 'collections'
  | 'friends'
  | 'studio'
  | 'settings'
  | AdminSection;

export function isAdminSection(section: DashboardSection): section is AdminSection {
  return (
    section === 'admin_dashboard' ||
    section === 'admin_analytics' ||
    section === 'admin_moderation' ||
    section === 'admin_users'
  );
}

export function resolveAdminSectionPath(section: AdminSection): string {
  switch (section) {
    case 'admin_analytics':
      return '/admin/analytics';
    case 'admin_moderation':
      return '/admin/moderation';
    case 'admin_users':
      return '/admin/users';
    default:
      return '/admin/dashboard';
  }
}

interface NavItemConfig {
  id: DashboardSection;
  label: string;
  Icon: typeof Compass;
}

const NAV_ITEMS: readonly NavItemConfig[] = [
  { id: 'home', label: 'Início', Icon: Compass },
  { id: 'recent', label: 'Novos Clipes', Icon: Sparkles },
  { id: 'featured', label: 'Destaques', Icon: Flame },
  { id: 'most_viewed', label: 'Mais Vistos', Icon: Eye },
  { id: 'favorites', label: 'Favoritos', Icon: Bookmark },
  { id: 'collections', label: 'Coleções', Icon: FolderKanban },
  { id: 'studio', label: 'Estúdio', Icon: BarChart3 },
] as const;

interface SidebarUtilityBarProps {
  activeSection: DashboardSection;
  isCollapsed: boolean;
  hasNotificationsContext: boolean;
  isLoggingOut: boolean;
  onSelectSection: (section: DashboardSection) => void;
  onLogout: () => void;
}

function SidebarUtilityBar({
  activeSection,
  isCollapsed,
  hasNotificationsContext,
  isLoggingOut,
  onSelectSection,
  onLogout,
}: Readonly<SidebarUtilityBarProps>) {
  const isFriendsActive = activeSection === 'friends';
  const isSettingsActive = activeSection === 'settings';
  const shapeClass = isCollapsed ? 'h-10 w-10 rounded-full' : 'w-full rounded-lg py-1.5';

  const getUtilityButtonClass = (isActive: boolean): string =>
    `inline-flex items-center justify-center border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success ${shapeClass} ${
      isActive
        ? 'bg-[#061C2C]/80 text-success'
        : 'bg-transparent text-text-secondary hover:bg-[#334B60]/70 hover:text-text-primary'
    }`;

  return (
    <div
      data-testid="sidebar-utility-bar"
      aria-label="Ações da conta"
      className={isCollapsed ? 'flex flex-col items-center gap-2 pb-3' : 'grid grid-cols-4 gap-1'}
    >
      <NotificationsBell
        placement="right-end"
        variant="ghost"
        compact={isCollapsed}
        fullWidth={!isCollapsed}
        disableStandaloneAutoFetch={!hasNotificationsContext}
      />

      <button
        type="button"
        data-testid="sidebar-utility-friends"
        onClick={() => onSelectSection('friends')}
        aria-label="Amigos"
        aria-current={isFriendsActive ? 'page' : undefined}
        title="Amigos"
        className={getUtilityButtonClass(isFriendsActive)}
      >
        <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>

      <button
        type="button"
        data-testid="sidebar-utility-settings"
        onClick={() => onSelectSection('settings')}
        aria-label="Configurações"
        aria-current={isSettingsActive ? 'page' : undefined}
        title="Configurações"
        className={getUtilityButtonClass(isSettingsActive)}
      >
        <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>

      {!isCollapsed && (
        <SidebarLogoutButton isCollapsed={false} isLoggingOut={isLoggingOut} onLogout={onLogout} />
      )}
    </div>
  );
}

interface SidebarProfileButtonProps {
  user: User;
  displayName: string;
  isCollapsed: boolean;
  onSelectSection: (section: DashboardSection) => void;
}

function SidebarProfileButton({
  user,
  displayName,
  isCollapsed,
  onSelectSection,
}: Readonly<SidebarProfileButtonProps>) {
  return (
    <button
      type="button"
      onClick={() => onSelectSection('settings')}
      aria-label="Abrir configurações do usuário"
      title="Configurações do perfil"
      className={`group flex items-center gap-2.5 border-0 bg-transparent transition-colors hover:bg-[#334B60]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success ${
        isCollapsed ? 'justify-center rounded-card p-1' : 'w-full min-w-0 rounded-lg p-1 text-left'
      }`}
    >
      <UserAvatar
        username={user.username}
        displayName={user.display_name}
        avatarUrl={user.avatar_url}
        size="md"
        showOnlineStatus
      />

      {!isCollapsed && (
        <div className="flex min-w-0 flex-col justify-center leading-tight">
          <p className="truncate font-mono text-mono-body font-semibold text-text-primary group-hover:text-success">
            {displayName}
          </p>
          <p className="truncate font-mono text-mono-badge text-text-muted">@{user.username}</p>
        </div>
      )}
    </button>
  );
}

interface SidebarLogoutButtonProps {
  isCollapsed: boolean;
  isLoggingOut: boolean;
  onLogout: () => void;
}

function SidebarLogoutButton({
  isCollapsed,
  isLoggingOut,
  onLogout,
}: Readonly<SidebarLogoutButtonProps>) {
  return (
    <button
      type="button"
      data-testid="sidebar-utility-logout"
      onClick={onLogout}
      disabled={isLoggingOut}
      aria-label="Sair"
      title="Sair"
      className={`inline-flex items-center justify-center border border-transparent bg-transparent text-[#91A1B2] transition-colors hover:bg-[#8C2332]/30 hover:text-[#F06A76] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:opacity-50 ${
        isCollapsed ? 'h-10 w-10 rounded-full p-0' : 'w-full rounded-lg py-1.5'
      }`}
    >
      <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
    </button>
  );
}

interface SidebarFooterProps {
  activeSection: DashboardSection;
  isCollapsed: boolean;
  hasNotificationsContext: boolean;
  user: User;
  displayName: string;
  isLoggingOut: boolean;
  onSelectSection: (section: DashboardSection) => void;
  onLogout: () => void;
}

function SidebarFooter({
  activeSection,
  isCollapsed,
  hasNotificationsContext,
  user,
  displayName,
  isLoggingOut,
  onSelectSection,
  onLogout,
}: Readonly<SidebarFooterProps>) {
  if (isCollapsed) {
    return (
      <div className="w-full">
        <SidebarUtilityBar
          activeSection={activeSection}
          isCollapsed
          hasNotificationsContext={hasNotificationsContext}
          isLoggingOut={isLoggingOut}
          onSelectSection={onSelectSection}
          onLogout={onLogout}
        />

        <div className="flex w-full flex-col items-center gap-3 border-t border-border-muted pt-4">
          {user.is_admin === true && (
            <AdminShortcutLink
              isActive={isAdminSection(activeSection)}
              testId="sidebar-admin-shortcut"
            />
          )}
          <SidebarProfileButton
            user={user}
            displayName={displayName}
            isCollapsed
            onSelectSection={onSelectSection}
          />
          <SidebarLogoutButton isCollapsed isLoggingOut={isLoggingOut} onLogout={onLogout} />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full pr-4">
      <div
        data-testid="sidebar-profile-card"
        className="rounded-xl border border-[#4F6478]/40 bg-[#061C2C]/55 p-2.5"
      >
        <div data-testid="sidebar-profile-header" className="grid grid-cols-4 items-center gap-1">
          <div className={user.is_admin === true ? 'col-span-3 min-w-0' : 'col-span-4 min-w-0'}>
            <SidebarProfileButton
              user={user}
              displayName={displayName}
              isCollapsed={false}
              onSelectSection={onSelectSection}
            />
          </div>
          {user.is_admin === true && (
            <div
              data-testid="sidebar-admin-shortcut-slot"
              className="flex items-center justify-center"
            >
              <AdminShortcutLink
                isActive={isAdminSection(activeSection)}
                testId="sidebar-admin-shortcut"
              />
            </div>
          )}
        </div>

        <div
          data-testid="sidebar-profile-card-divider"
          className="my-2 border-t border-[#4F6478]/30"
          aria-hidden="true"
        />

        <SidebarUtilityBar
          activeSection={activeSection}
          isCollapsed={false}
          hasNotificationsContext={hasNotificationsContext}
          isLoggingOut={isLoggingOut}
          onSelectSection={onSelectSection}
          onLogout={onLogout}
        />
      </div>
    </div>
  );
}

export interface LiquidSidebarProps {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  onOpenUpload?: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  showInlineCollapseToggle?: boolean;
  user: User;
  isLoggingOut: boolean;
  onLogout: () => void;
}

export function LiquidSidebar({
  activeSection,
  onSelectSection,
  onOpenUpload,
  isCollapsed,
  onToggleCollapse,
  showInlineCollapseToggle = false,
  user,
  isLoggingOut,
  onLogout,
}: Readonly<LiquidSidebarProps>) {
  const displayName = getUserDisplayName(user);
  const hasNotificationsContext = Boolean(useOptionalNotifications());

  return (
    <>
      {/* Cabeçalho compacto Mobile (< 768px) */}
      <header
        data-testid="mobile-top-header"
        className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border-muted bg-bg-surface px-3 py-2.5 md:hidden"
      >
        <div className="flex min-w-0 items-center">
          <BrandLogo
            variant="horizontal"
            size="sm"
            showBeta
            betaClassName="hidden sm:inline-flex"
          />
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectSection('friends')}
            aria-label="Abrir página de amigos"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-control border transition-colors ${
              activeSection === 'friends'
                ? 'border-success bg-bg-deep text-success'
                : 'border-border-muted bg-bg-elevated text-text-secondary hover:border-success hover:text-text-primary'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
          <NotificationsBell
            placement="bottom-right"
            disableStandaloneAutoFetch={!hasNotificationsContext}
          />
          <button
            type="button"
            onClick={() => onSelectSection('settings')}
            aria-label="Abrir configurações do perfil"
            className="inline-flex h-9 w-9 items-center justify-center gap-2 rounded-control border border-border-muted bg-bg-elevated text-left transition-colors hover:border-success sm:w-auto sm:px-2"
          >
            <UserAvatar
              username={user.username}
              displayName={user.display_name}
              avatarUrl={user.avatar_url}
              size="xs"
            />
            <span className="hidden max-w-[110px] truncate font-mono text-mono-meta text-text-primary sm:inline">
              @{user.username}
            </span>
          </button>
          {user.is_admin === true && (
            <AdminShortcutLink
              isActive={isAdminSection(activeSection)}
              testId="mobile-admin-trigger"
              tooltipPlacement="bottom"
            />
          )}
          <button
            type="button"
            onClick={onLogout}
            disabled={isLoggingOut}
            aria-label="Sair da conta"
            className="inline-flex h-9 items-center gap-1 rounded-control border border-border-muted bg-bg-elevated px-2.5 font-mono text-mono-badge text-danger-text transition-colors hover:border-danger hover:bg-danger-surface"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      {/* Dock flutuante Mobile (< 768px) com recorte côncavo SVG central e menu radial */}
      <MobileFloatingDock
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        onOpenUpload={onOpenUpload}
      />

      {/* Sidebar Líquida Colapsável Tablet/Desktop (>= 768px) */}
      <aside
        aria-label="Sidebar Líquida de navegação"
        data-collapsed={isCollapsed ? 'true' : 'false'}
        className={`relative z-20 hidden shrink-0 flex-col justify-between border-r border-border-muted bg-bg-surface py-6 shadow-[10px_0_40px_-4px_rgba(2,10,18,0.10)] transition-[width] duration-300 ease-out md:flex ${
          isCollapsed ? 'w-[76px] items-center px-2' : 'w-[240px] pl-4 pr-0'
        }`}
      >
        <div className={`w-full space-y-8 ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
          {/* Logo CLIPAÍ */}
          <div
            className={`flex items-center ${
              isCollapsed ? 'justify-center' : 'justify-between gap-2 pr-4'
            }`}
          >
            {isCollapsed ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expandir sidebar"
                title="Expandir sidebar"
                className="group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-card border border-border-muted bg-bg-deep transition-colors hover:border-success hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
              >
                <BrandLogo
                  variant="icon"
                  size="xs"
                  className="transition-opacity duration-150 group-hover:opacity-0"
                />
                <ChevronRight
                  className="absolute h-5 w-5 text-success opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                  aria-hidden="true"
                />
              </button>
            ) : (
              <BrandLogo variant="horizontal" size="md" showBeta />
            )}

            {!isCollapsed && showInlineCollapseToggle && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Recolher sidebar"
                title="Recolher sidebar"
                className="rounded-control p-1 text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Lista de Itens Líquidos */}
          <nav
            aria-label="Navegação do dashboard"
            className={`w-full ${isCollapsed ? 'flex flex-col items-center gap-3' : 'space-y-2 py-2'}`}
          >
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeSection === id;

              if (isCollapsed) {
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    title={label}
                    onClick={() => onSelectSection(id)}
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                      isActive
                        ? 'bg-bg-deep text-text-primary ring-[1.5px] ring-success'
                        : 'bg-bg-elevated/60 text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${isActive ? 'text-success' : 'text-text-secondary'}`}
                      aria-hidden="true"
                    />
                  </button>
                );
              }

              return (
                <button
                  key={id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectSection(id)}
                  className={`relative flex h-11 items-center gap-3 px-4 text-left font-mono text-mono-body/5 transition-colors ${
                    isActive
                      ? 'liquid-nav-active z-30 rounded-l-[14px] bg-bg-deep font-semibold text-text-primary'
                      : 'mr-4 w-[calc(100%-1rem)] rounded-card border border-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-1.5 top-1/2 h-[22px] w-[3.5px] -translate-y-1/2 rounded-full bg-success"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-success' : 'text-text-muted'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Cartão de Perfil Unificado (expandido) / Rodapé Compacto (colapsado) */}
        <SidebarFooter
          activeSection={activeSection}
          isCollapsed={isCollapsed}
          hasNotificationsContext={hasNotificationsContext}
          user={user}
          displayName={displayName}
          isLoggingOut={isLoggingOut}
          onSelectSection={onSelectSection}
          onLogout={onLogout}
        />
      </aside>
    </>
  );
}
