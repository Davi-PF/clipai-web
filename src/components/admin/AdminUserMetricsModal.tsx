'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Shield, X } from 'lucide-react';
import { formatAdminDatePtBr } from '@/components/admin/admin-formatters';
import { AdminUserMetricsGrid } from '@/components/admin/AdminUserMetricsGrid';
import { AdminUserReportsTab } from '@/components/admin/AdminUserReportsTab';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import type {
  AdminUserItem,
  AdminUserMetricsResponse,
  AdminUserReportDirection,
  AdminUserReportItem,
  PaginatedResponse,
} from '@/types/api';

type UserModalTab = 'metrics' | 'received' | 'made';

const REPORTS_PAGE_SIZE = 10;

type ReportsPageCache = Record<
  AdminUserReportDirection,
  Record<number, PaginatedResponse<AdminUserReportItem>>
>;

function createEmptyReportsCache(): ReportsPageCache {
  return { received: {}, made: {} };
}

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiClientError && err.message ? err.message : fallback;
}

export interface AdminUserMetricsModalProps {
  user: AdminUserItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AdminUserMetricsModal({
  user,
  isOpen,
  onClose,
}: Readonly<AdminUserMetricsModalProps>) {
  const [activeTab, setActiveTab] = useState<UserModalTab>('metrics');
  const [metrics, setMetrics] = useState<AdminUserMetricsResponse | null>(null);
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(false);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  const [reportsCache, setReportsCache] = useState<ReportsPageCache>(createEmptyReportsCache);
  const [reportsPage, setReportsPage] = useState<Record<AdminUserReportDirection, number>>({
    received: 1,
    made: 1,
  });
  const [reportsLoading, setReportsLoading] = useState<Record<AdminUserReportDirection, boolean>>({
    received: false,
    made: false,
  });
  const [reportsError, setReportsError] = useState<Record<AdminUserReportDirection, string | null>>(
    { received: null, made: null },
  );

  const requestVersionRef = useRef(0);
  const reportsCacheRef = useRef<ReportsPageCache>(createEmptyReportsCache());

  const loadMetrics = useCallback(async (userId: string, version: number) => {
    setIsLoadingMetrics(true);
    setMetricsError(null);
    try {
      const data = await adminService.getUserMetrics(userId);
      if (requestVersionRef.current !== version) {
        return;
      }
      setMetrics(data);
    } catch (err: unknown) {
      if (requestVersionRef.current !== version) {
        return;
      }
      setMetrics(null);
      setMetricsError(getErrorMessage(err, 'Não foi possível carregar as métricas do usuário.'));
    } finally {
      if (requestVersionRef.current === version) {
        setIsLoadingMetrics(false);
      }
    }
  }, []);

  const loadReports = useCallback(
    async (userId: string, direction: AdminUserReportDirection, page: number) => {
      const version = requestVersionRef.current;
      setReportsLoading((prev) => ({ ...prev, [direction]: true }));
      setReportsError((prev) => ({ ...prev, [direction]: null }));
      try {
        const response = await adminService.listUserReports(userId, {
          direction,
          page,
          page_size: REPORTS_PAGE_SIZE,
        });
        if (requestVersionRef.current !== version) {
          return;
        }
        reportsCacheRef.current = {
          ...reportsCacheRef.current,
          [direction]: { ...reportsCacheRef.current[direction], [page]: response },
        };
        setReportsCache(reportsCacheRef.current);
      } catch (err: unknown) {
        if (requestVersionRef.current !== version) {
          return;
        }
        const label = direction === 'received' ? 'recebidas' : 'feitas';
        setReportsError((prev) => ({
          ...prev,
          [direction]: getErrorMessage(err, `Não foi possível carregar as denúncias ${label}.`),
        }));
      } finally {
        if (requestVersionRef.current === version) {
          setReportsLoading((prev) => ({ ...prev, [direction]: false }));
        }
      }
    },
    [],
  );

  const userId = user?.id ?? null;

  useEffect(() => {
    requestVersionRef.current += 1;
    const version = requestVersionRef.current;
    const emptyCache = createEmptyReportsCache();
    reportsCacheRef.current = emptyCache;
    setActiveTab('metrics');
    setMetrics(null);
    setMetricsError(null);
    setReportsCache(emptyCache);
    setReportsPage({ received: 1, made: 1 });
    setReportsLoading({ received: false, made: false });
    setReportsError({ received: null, made: null });

    if (!isOpen || !userId) {
      setIsLoadingMetrics(false);
      return;
    }

    void loadMetrics(userId, version);
  }, [isOpen, userId, loadMetrics]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !user) {
    return null;
  }

  const handleSelectTab = (tab: UserModalTab) => {
    setActiveTab(tab);
    if (tab === 'metrics') {
      return;
    }
    const currentPage = reportsPage[tab];
    const isCached = Boolean(reportsCacheRef.current[tab][currentPage]);
    if (!isCached && !reportsLoading[tab]) {
      void loadReports(user.id, tab, currentPage);
    }
  };

  const handlePageChange = (direction: AdminUserReportDirection, nextPage: number) => {
    setReportsPage((prev) => ({ ...prev, [direction]: nextPage }));
    const isCached = Boolean(reportsCacheRef.current[direction][nextPage]);
    if (!isCached) {
      void loadReports(user.id, direction, nextPage);
    }
  };

  const tabItems: readonly { id: UserModalTab; label: string; badge?: number }[] = [
    { id: 'metrics', label: 'Métricas' },
    { id: 'received', label: 'Recebidas', badge: metrics?.reports_received_count },
    { id: 'made', label: 'Feitas', badge: metrics?.reports_made_count },
  ];

  const modalNode = (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="admin-user-metrics-modal-title"
      data-testid="admin-user-metrics-modal"
      className="fixed inset-0 z-50 !m-0 flex h-full max-h-none w-full max-w-none items-end justify-center border-0 bg-transparent p-0 text-text-primary backdrop-blur-sm sm:items-center sm:p-4"
    >
      <button
        type="button"
        tabIndex={-1}
        data-testid="admin-user-metrics-modal-backdrop"
        aria-label="Fechar modal de métricas do usuário ao clicar fora"
        onClick={onClose}
        style={{ background: 'rgba(6, 28, 44, 0.78)' }}
        className="fixed inset-0"
      />

      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-bento border border-border-muted bg-bg-surface shadow-2xl sm:rounded-bento">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border-muted p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar
              username={user.username}
              displayName={user.display_name}
              avatarUrl={user.avatar_url}
              size="md"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="admin-user-metrics-modal-title"
                  className="truncate font-display text-display-md uppercase leading-none tracking-[0.06em] text-text-primary"
                >
                  {user.display_name}
                </h2>
                {user.is_admin ? (
                  <span className="inline-flex items-center gap-1 rounded-control border border-success bg-success-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-text-primary">
                    <Shield className="h-3 w-3 text-success" aria-hidden="true" />
                    ADMIN
                  </span>
                ) : (
                  <span className="rounded-control border border-border-muted bg-bg-deep px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                    Usuário
                  </span>
                )}
                {!user.is_active && (
                  <span className="rounded-control border border-danger bg-danger-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-danger-text">
                    Suspenso
                  </span>
                )}
              </div>
              <p className="truncate font-mono text-mono-badge text-text-muted">
                @{user.username} • Cadastro: {formatAdminDatePtBr(user.created_at)}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="admin-user-metrics-modal-close"
            aria-label="Fechar modal de métricas do usuário"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div
          role="tablist"
          aria-label="Detalhes do usuário"
          className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-border-muted bg-bg-deep/50 px-4 py-2.5 sm:px-5"
        >
          {tabItems.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`admin-user-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`admin-user-panel-${tab.id}`}
                data-testid={`admin-user-tab-${tab.id}`}
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-control border px-2.5 font-mono text-mono-badge transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success ${
                  isSelected
                    ? 'border-[#2EB886]/60 bg-[#2EB886]/15 font-semibold text-text-primary'
                    : 'border-transparent bg-bg-deep text-text-secondary hover:border-border-muted hover:text-text-primary'
                }`}
              >
                <span className="truncate">{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span
                    data-testid={`admin-user-tab-${tab.id}-badge`}
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                      tab.id === 'received' && tab.badge > 0
                        ? 'bg-danger-surface text-danger-text'
                        : 'bg-bg-elevated text-text-secondary'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`admin-user-panel-${activeTab}`}
          aria-labelledby={`admin-user-tab-${activeTab}`}
          className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5"
        >
          {activeTab === 'metrics' && (
            <AdminUserMetricsGrid
              metrics={metrics}
              fallbackClipsCount={user.clips_count}
              isLoading={isLoadingMetrics}
              errorMessage={metricsError}
              onRetry={() => void loadMetrics(user.id, requestVersionRef.current)}
            />
          )}

          {activeTab === 'received' && (
            <AdminUserReportsTab
              direction="received"
              data={reportsCache.received[reportsPage.received] ?? null}
              page={reportsPage.received}
              isLoading={reportsLoading.received}
              errorMessage={reportsError.received}
              onRetry={() => void loadReports(user.id, 'received', reportsPage.received)}
              onPageChange={(nextPage) => handlePageChange('received', nextPage)}
            />
          )}

          {activeTab === 'made' && (
            <AdminUserReportsTab
              direction="made"
              data={reportsCache.made[reportsPage.made] ?? null}
              page={reportsPage.made}
              isLoading={reportsLoading.made}
              errorMessage={reportsError.made}
              onRetry={() => void loadReports(user.id, 'made', reportsPage.made)}
              onPageChange={(nextPage) => handlePageChange('made', nextPage)}
            />
          )}
        </div>
      </div>
    </dialog>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : null;
}
