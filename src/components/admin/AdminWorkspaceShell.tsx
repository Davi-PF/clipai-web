'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, LineChart, ShieldAlert } from 'lucide-react';
import {
  isAdminSection,
  LiquidSidebar,
  resolveAdminSectionPath,
  type AdminSection,
  type DashboardSection,
} from '@/components/dashboard/LiquidSidebar';
import { useSidebarState } from '@/contexts/sidebar-context';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/hooks/useAuth';

interface MobileAdminTab {
  id: AdminSection;
  href: string;
  label: string;
  Icon: typeof LayoutDashboard;
}

const MOBILE_ADMIN_TABS: readonly MobileAdminTab[] = [
  { id: 'admin_dashboard', href: '/admin/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'admin_analytics', href: '/admin/analytics', label: 'Analytics', Icon: LineChart },
  { id: 'admin_moderation', href: '/admin/moderation', label: 'Moderação', Icon: ShieldAlert },
] as const;

export function resolveAdminSectionFromPathname(pathname: string | null): AdminSection {
  if (pathname?.startsWith('/admin/analytics')) {
    return 'admin_analytics';
  }
  if (pathname?.startsWith('/admin/moderation')) {
    return 'admin_moderation';
  }
  return 'admin_dashboard';
}

function AdminLoadingSkeleton() {
  return (
    <main
      data-testid="admin-loading-skeleton"
      aria-busy="true"
      aria-label="Verificando permissões administrativas"
      className="min-h-screen bg-bg-deep p-4 md:p-8"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="h-20 w-full animate-pulse rounded-bento bg-bg-surface" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="h-32 animate-pulse rounded-bento bg-bg-surface" />
          <div className="h-32 animate-pulse rounded-bento bg-bg-surface" />
          <div className="h-32 animate-pulse rounded-bento bg-bg-surface" />
          <div className="h-32 animate-pulse rounded-bento bg-bg-surface" />
        </div>
        <div className="h-64 w-full animate-pulse rounded-bento bg-bg-surface" />
      </div>
    </main>
  );
}

export function AdminWorkspaceShell({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();
  const { success, error: showErrorToast } = useToast();
  const {
    isCollapsed: isSidebarCollapsed,
    toggleCollapsed: toggleSidebarCollapsed,
    setActiveSection,
  } = useSidebarState();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isAuthorizedAdmin = Boolean(user && user.is_admin === true);

  useEffect(() => {
    if (isLoading) {
      return;
    }
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.is_admin !== true) {
      router.replace('/dashboard');
    }
  }, [isLoading, user, router]);

  if (isLoading) {
    return <AdminLoadingSkeleton />;
  }

  if (!isAuthorizedAdmin || !user) {
    return null;
  }

  const activeAdminSection = resolveAdminSectionFromPathname(pathname);

  const handleSelectSection = (section: DashboardSection) => {
    if (isAdminSection(section)) {
      const targetPath = resolveAdminSectionPath(section);
      if (pathname !== targetPath) {
        router.push(targetPath);
      }
      return;
    }
    if (section === 'friends') {
      router.push('/friends');
      return;
    }
    if (section === 'settings') {
      router.push('/settings');
      return;
    }
    if (section === 'studio') {
      router.push('/studio');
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

  return (
    <div className="flex min-h-screen flex-col bg-bg-deep text-text-primary md:flex-row">
      <LiquidSidebar
        activeSection={activeAdminSection}
        onSelectSection={handleSelectSection}
        onOpenUpload={() => router.push('/dashboard?upload=1')}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
        showInlineCollapseToggle
        user={user}
        isLoggingOut={isLoggingOut}
        onLogout={() => void handleLogout()}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Navegação rápida das sub-abas Admin no Mobile (< 768px) */}
        <nav
          aria-label="Sub-abas do painel administrativo"
          data-testid="admin-mobile-subtabs"
          className="flex items-center gap-1.5 overflow-x-auto border-b border-border-muted bg-bg-surface px-3 py-2 md:hidden"
        >
          {MOBILE_ADMIN_TABS.map(({ id, href, label, Icon }) => {
            const isActive = activeAdminSection === id;
            return (
              <Link
                key={id}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-control px-3 py-2 font-mono text-mono-meta transition-colors ${
                  isActive
                    ? 'bg-bg-deep font-semibold text-success ring-1 ring-success'
                    : 'bg-bg-elevated text-text-secondary hover:text-text-primary'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1 p-4 pb-24 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
