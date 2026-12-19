'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Clock, LayoutDashboard, LineChart, Lock, ShieldAlert, Users } from 'lucide-react';
import {
  isAdminSection,
  LiquidSidebar,
  resolveAdminSectionPath,
  type AdminSection,
  type DashboardSection,
} from '@/components/dashboard/LiquidSidebar';
import { Button } from '@/components/ui/Button';
import { ADMIN_FALLBACK_INICIO_ROUTE } from '@/contexts/admin-step-up-context';
import { useSidebarState } from '@/contexts/sidebar-context';
import { useToast } from '@/contexts/toast-context';
import { useAdminStepUp, useAdminStepUpInactivity } from '@/hooks/useAdminStepUp';
import { useAuth } from '@/hooks/useAuth';

interface AdminTabItem {
  id: AdminSection;
  href: string;
  label: string;
  Icon: typeof LayoutDashboard;
}

const ADMIN_TABS: readonly AdminTabItem[] = [
  { id: 'admin_dashboard', href: '/admin/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'admin_analytics', href: '/admin/analytics', label: 'Analytics', Icon: LineChart },
  { id: 'admin_moderation', href: '/admin/moderation', label: 'Moderação', Icon: ShieldAlert },
  { id: 'admin_users', href: '/admin/users', label: 'Usuários', Icon: Users },
] as const;

const SESSION_WARNING_THRESHOLD_SECONDS = 10;

export function resolveAdminSectionFromPathname(pathname: string | null): AdminSection {
  if (pathname?.startsWith('/admin/analytics')) {
    return 'admin_analytics';
  }
  if (pathname?.startsWith('/admin/moderation')) {
    return 'admin_moderation';
  }
  if (pathname?.startsWith('/admin/users')) {
    return 'admin_users';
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

interface AdminStepUpLockedGateProps {
  onOpenModal: () => void;
  onBackHome: () => void;
}

function AdminStepUpLockedGate({ onOpenModal, onBackHome }: Readonly<AdminStepUpLockedGateProps>) {
  return (
    <main
      data-testid="admin-step-up-locked-gate"
      aria-label="Acesso administrativo bloqueado aguardando verificação 2FA"
      className="flex min-h-screen items-center justify-center bg-bg-deep p-6 text-text-primary"
    >
      <div className="w-full max-w-sm space-y-4 rounded-control border border-border-muted bg-bg-surface p-6 text-center">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-control border border-[#2EB886]/40 bg-[#2EB886]/15 text-[#2EB886]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl uppercase tracking-[0.06em] text-text-primary">
            ÁREA ADMINISTRATIVA BLOQUEADA
          </h1>
          <p className="font-mono text-xs text-text-secondary">
            Confirme seu código 2FA para desbloquear o painel administrativo.
          </p>
        </div>
        <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-center">
          <Button type="button" variant="primary" size="sm" onClick={onOpenModal}>
            Verificar 2FA
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={onBackHome}>
            Voltar ao início
          </Button>
        </div>
      </div>
    </main>
  );
}

interface AdminSessionTimerBadgeProps {
  remainingSeconds: number;
}

function AdminSessionTimerBadge({ remainingSeconds }: Readonly<AdminSessionTimerBadgeProps>) {
  const isWarning = remainingSeconds <= SESSION_WARNING_THRESHOLD_SECONDS;

  return (
    <div
      data-testid="admin-session-timer-badge"
      data-warning={isWarning ? 'true' : 'false'}
      aria-live="polite"
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-control border px-2.5 py-1.5 font-mono text-xs tabular-nums transition-colors ${
        isWarning
          ? 'border-[#E8B04B]/60 bg-[#E8B04B]/15 font-semibold text-warning'
          : 'border-border-muted bg-[#061C2C]/80 text-text-secondary'
      }`}
    >
      <Clock
        className={`h-3.5 w-3.5 shrink-0 ${isWarning ? 'text-warning' : 'text-[#2EB886]'}`}
        aria-hidden="true"
      />
      <span>{`Sessão: ${remainingSeconds}s`}</span>
    </div>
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
  const {
    hasValidSession,
    isExitingAdmin,
    remainingSeconds,
    isModalOpen,
    openStepUpModal,
    clearAdminStepUp,
  } = useAdminStepUp();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const hasAutoPromptedRef = useRef(false);

  const isAuthorizedAdmin = Boolean(user && user.is_admin === true);

  useAdminStepUpInactivity(isAuthorizedAdmin && hasValidSession);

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

  useEffect(() => {
    if (!isAuthorizedAdmin) {
      hasAutoPromptedRef.current = false;
      return;
    }
    if (hasValidSession) {
      hasAutoPromptedRef.current = false;
      return;
    }
    if (!isModalOpen && !isExitingAdmin && !hasAutoPromptedRef.current) {
      hasAutoPromptedRef.current = true;
      openStepUpModal({ targetPath: null });
    }
  }, [hasValidSession, isAuthorizedAdmin, isExitingAdmin, isModalOpen, openStepUpModal]);

  if (isLoading) {
    return <AdminLoadingSkeleton />;
  }

  if (!isAuthorizedAdmin || !user) {
    return null;
  }

  if (!hasValidSession) {
    return (
      <AdminStepUpLockedGate
        onOpenModal={() => openStepUpModal({ targetPath: null })}
        onBackHome={() => router.replace(ADMIN_FALLBACK_INICIO_ROUTE)}
      />
    );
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
      clearAdminStepUp(null, { reopenModal: false });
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
        {/* Navegação interna horizontal entre as visões administrativas (mobile e desktop) */}
        <nav
          aria-label="Sub-abas do painel administrativo"
          data-testid="admin-subtabs-nav"
          className="border-b border-border-muted bg-bg-surface px-4 py-2.5 md:px-6 lg:px-8"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="grid flex-1 grid-cols-2 gap-1.5 sm:inline-grid sm:w-auto sm:flex-none sm:grid-cols-4 sm:gap-2">
              {ADMIN_TABS.map(({ id, href, label, Icon }) => {
                const isActive = activeAdminSection === id;
                return (
                  <Link
                    key={id}
                    href={href}
                    data-testid={`admin-subtab-${id}`}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-control border px-3 py-1.5 font-mono text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60 ${
                      isActive
                        ? 'border-[#2EB886]/60 bg-[#2EB886]/15 font-semibold text-text-primary'
                        : 'border-transparent bg-[#061C2C]/60 text-text-secondary hover:border-border-muted hover:bg-[#334B60]/60 hover:text-text-primary'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-[#2EB886]' : 'text-text-muted'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>

            <AdminSessionTimerBadge remainingSeconds={remainingSeconds} />
          </div>
        </nav>

        <main className="min-w-0 flex-1 p-4 pb-24 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
