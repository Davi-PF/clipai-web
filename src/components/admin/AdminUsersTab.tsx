'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search, Shield, UserCheck, UserX, Users } from 'lucide-react';
import { formatAdminNumber } from '@/components/admin/admin-formatters';
import { AdminUserMetricsModal } from '@/components/admin/AdminUserMetricsModal';
import { Button } from '@/components/ui/Button';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import type { AdminUserItem } from '@/types/api';

type UserActiveFilter = 'all' | 'active' | 'suspended';

const SEARCH_DEBOUNCE_MS = 250;
const USERS_PAGE_SIZE = 20;

function resolveIsActiveParam(filter: UserActiveFilter): boolean | undefined {
  if (filter === 'active') {
    return true;
  }
  if (filter === 'suspended') {
    return false;
  }
  return undefined;
}

function resolveListUsersError(err: unknown): string {
  if (err instanceof ApiClientError) {
    if (err.status === 403 || err.code === 'FORBIDDEN') {
      return err.message || 'Você não tem permissão para visualizar a lista de usuários.';
    }
    return err.message || 'Erro ao carregar usuários para gestão.';
  }
  return 'Erro ao carregar usuários para gestão.';
}

interface AdminUserRowProps {
  item: AdminUserItem;
  isBusy: boolean;
  onInspect: (user: AdminUserItem) => void;
  onToggleActive: (user: AdminUserItem) => void;
}

function AdminUserRow({ item, isBusy, onInspect, onToggleActive }: Readonly<AdminUserRowProps>) {
  return (
    <article
      data-testid={`admin-user-row-${item.id}`}
      className="flex flex-col justify-between gap-3 rounded-card border border-border-muted bg-bg-surface p-4 lg:flex-row lg:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          data-testid={`admin-user-avatar-${item.id}`}
          aria-label={`Ver métricas e denúncias de @${item.username}`}
          title={`Ver métricas e denúncias de @${item.username}`}
          onClick={() => onInspect(item)}
          className="shrink-0 cursor-pointer rounded-full transition-shadow hover:ring-2 hover:ring-[#2EB886] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]"
        >
          <UserAvatar
            username={item.username}
            displayName={item.display_name}
            avatarUrl={item.avatar_url}
            size="sm"
          />
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/u/${item.username}`}
              className="truncate font-mono text-mono-body font-semibold text-text-primary hover:text-success"
            >
              {item.display_name}
            </Link>
            <span className="font-mono text-mono-badge text-text-muted">@{item.username}</span>
            {item.is_admin && (
              <span className="inline-flex items-center gap-1 rounded-control border border-success bg-success-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-text-primary">
                <Shield className="h-3 w-3 text-success" aria-hidden="true" />
                ADMIN
              </span>
            )}
            {!item.is_active && (
              <span className="rounded-control border border-danger bg-danger-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-danger-text">
                Suspenso
              </span>
            )}
          </div>

          <p className="truncate font-mono text-mono-badge text-text-secondary">
            {item.email} • {formatAdminNumber(item.clips_count)} clipes •{' '}
            {formatAdminNumber(item.reports_count)} denúncias
            {item.is_2fa_enabled ? ' • 2FA' : ''}
            {item.discord_linked ? ' • Discord' : ''}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center">
        <Button
          type="button"
          variant={item.is_active ? 'danger' : 'primary'}
          size="sm"
          disabled={item.is_admin || isBusy}
          title={
            item.is_admin
              ? 'Contas administrativas não podem ser suspensas por esta tela.'
              : undefined
          }
          data-testid={`admin-user-toggle-${item.id}`}
          leftIcon={
            item.is_active ? (
              <UserX className="h-3.5 w-3.5" />
            ) : (
              <UserCheck className="h-3.5 w-3.5" />
            )
          }
          onClick={() => onToggleActive(item)}
        >
          {item.is_active ? 'Suspender' : 'Reativar'}
        </Button>
      </div>
    </article>
  );
}

export function AdminUsersTab() {
  const { success, error: showErrorToast } = useToast();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserActiveFilter>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedQuery) {
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedQuery]);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await adminService.listUsers({
        q: debouncedQuery || undefined,
        is_active: resolveIsActiveParam(statusFilter),
        page,
        page_size: USERS_PAGE_SIZE,
      });
      setUsers(res.items);
      setTotalPages(Math.max(1, res.total_pages));
      setTotalUsers(res.total);
    } catch (err: unknown) {
      const message = resolveListUsersError(err);
      setErrorMessage(message);
      showErrorToast(message);
      setUsers([]);
      setTotalPages(1);
      setTotalUsers(0);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedQuery, statusFilter, page, showErrorToast]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleStatusFilterChange = (nextFilter: UserActiveFilter) => {
    setStatusFilter(nextFilter);
    setPage(1);
  };

  const handleToggleActive = async (targetUser: AdminUserItem) => {
    if (targetUser.is_admin) {
      return;
    }
    setBusyUserId(targetUser.id);
    try {
      const nextIsActive = !targetUser.is_active;
      const updated = await adminService.updateUserStatus(targetUser.id, {
        is_active: nextIsActive,
      });
      setUsers((prev) => prev.map((item) => (item.id === targetUser.id ? updated : item)));
      success(
        nextIsActive
          ? `Conta @${targetUser.username} reativada com sucesso.`
          : `Conta @${targetUser.username} suspensa com sucesso.`,
      );
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível atualizar o status da conta.';
      showErrorToast(message);
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <section aria-label="Moderação de usuários" className="space-y-4">
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[minmax(0,1fr)_180px]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <label htmlFor="admin-users-search" className="sr-only">
            Buscar usuários por username, nome ou e-mail
          </label>
          <input
            id="admin-users-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Buscar por @username, nome ou e-mail..."
            className="h-10 w-full rounded-control border border-border-muted bg-bg-surface pl-9 pr-3 font-mono text-mono-meta text-text-primary placeholder:text-text-muted focus:border-success focus:outline-none"
          />
        </div>

        <select
          aria-label="Filtrar usuários por status"
          value={statusFilter}
          onChange={(event) => handleStatusFilterChange(event.target.value as UserActiveFilter)}
          className="h-10 rounded-control border border-border-muted bg-bg-surface px-3 font-mono text-mono-meta text-text-primary focus:border-success focus:outline-none"
        >
          <option value="all">Todos os status</option>
          <option value="active">Ativos</option>
          <option value="suspended">Suspensos</option>
        </select>
      </div>

      {isLoading && (
        <div aria-busy="true" data-testid="admin-users-skeleton" className="space-y-3">
          <div className="h-24 animate-pulse rounded-card bg-bg-surface" />
          <div className="h-24 animate-pulse rounded-card bg-bg-surface" />
        </div>
      )}

      {!isLoading && errorMessage && (
        <div
          role="alert"
          data-testid="admin-users-error"
          className="flex flex-col items-center gap-3 rounded-bento border border-danger bg-danger-surface p-6 text-center"
        >
          <p className="font-mono text-mono-body text-danger-text">{errorMessage}</p>
          <Button type="button" variant="secondary" size="sm" onClick={() => void loadUsers()}>
            Tentar novamente
          </Button>
        </div>
      )}

      {!isLoading && !errorMessage && users.length === 0 && (
        <div
          data-testid="admin-users-empty"
          className="flex flex-col items-center gap-2 rounded-bento border border-dashed border-border-muted bg-bg-surface p-8 text-center"
        >
          <Users className="h-7 w-7 text-text-muted" aria-hidden="true" />
          <p className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary">
            NENHUM USUÁRIO ENCONTRADO
          </p>
        </div>
      )}

      {!isLoading && !errorMessage && users.length > 0 && (
        <div className="space-y-3">
          <div className="space-y-2.5">
            {users.map((item) => (
              <AdminUserRow
                key={item.id}
                item={item}
                isBusy={busyUserId === item.id}
                onInspect={setSelectedUser}
                onToggleActive={(target) => void handleToggleActive(target)}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Paginação da lista de usuários"
              data-testid="admin-users-pagination"
              className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-border-muted bg-bg-surface px-4 py-2.5"
            >
              <span className="font-mono text-mono-badge text-text-secondary">
                Página {page} de {totalPages} • {formatAdminNumber(totalUsers)} usuários
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  aria-label="Página anterior de usuários"
                  leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  aria-label="Próxima página de usuários"
                  rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
                  onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                >
                  Próxima
                </Button>
              </div>
            </nav>
          )}
        </div>
      )}

      <AdminUserMetricsModal
        user={selectedUser}
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
      />
    </section>
  );
}
