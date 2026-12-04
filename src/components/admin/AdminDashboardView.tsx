'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Database,
  Film,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { formatAdminNumber, formatStorageBytes } from '@/components/admin/admin-formatters';
import { Button } from '@/components/ui/Button';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import type { AdminOverviewResponse } from '@/types/api';

function StatusBadge({
  label,
  value,
  isHealthy,
}: Readonly<{ label: string; value: string; isHealthy: boolean }>) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-control border px-2.5 py-1 font-mono text-mono-badge ${
        isHealthy
          ? 'border-success bg-success-surface text-text-primary'
          : 'border-danger bg-danger-surface text-danger-text'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${isHealthy ? 'bg-success' : 'bg-danger'}`}
      />
      <span>
        {label}: {value}
      </span>
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {['users', 'clips', 'storage', 'moderation'].map((slot) => (
        <div
          key={slot}
          className="h-44 animate-pulse rounded-bento border border-border-muted bg-bg-surface p-5"
        />
      ))}
    </div>
  );
}

export function AdminDashboardView() {
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await adminService.getOverview();
      setOverview(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível carregar o panorama administrativo.';
      setErrorMessage(message);
      setOverview(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const isApiHealthy = overview?.system.api_status === 'ok';
  const isDbHealthy = overview?.system.database === 'connected';
  const pendingReportsCount = overview?.moderation.pending_reports_count ?? 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-bento border border-border-muted bg-bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0 space-y-2">
          <h1 className="font-display text-display-hero uppercase tracking-[0.06em] text-text-primary">
            PAINEL ADMIN • DASHBOARD
          </h1>

          {overview && (
            <div className="flex flex-wrap items-center gap-2" data-testid="admin-health-badges">
              <StatusBadge
                label="API"
                value={overview.system.api_status}
                isHealthy={isApiHealthy}
              />
              <StatusBadge label="Banco" value={overview.system.database} isHealthy={isDbHealthy} />
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            disabled={isLoading}
            onClick={() => void loadOverview()}
          >
            Atualizar
          </Button>
        </div>
      </header>

      {isLoading && <DashboardSkeleton />}

      {!isLoading && errorMessage && (
        <section
          role="alert"
          className="flex flex-col items-center gap-3 rounded-bento border border-danger bg-danger-surface p-6 text-center"
        >
          <p className="font-mono text-mono-body text-danger-text">{errorMessage}</p>
          <Button type="button" variant="secondary" size="sm" onClick={() => void loadOverview()}>
            Tentar novamente
          </Button>
        </section>
      )}

      {!isLoading && overview && (
        <section
          aria-label="Indicadores operacionais da plataforma"
          data-testid="admin-kpi-grid"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {/* Card 1: Usuários totais */}
          <article className="flex flex-col justify-between gap-4 rounded-bento border border-border-muted bg-bg-surface p-5">
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-mono-meta text-text-secondary">Usuários totais</span>
              <Users className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <p className="font-mono text-3xl font-semibold tabular-nums text-text-primary">
                {formatAdminNumber(overview.users.total)}
              </p>
              <p className="font-mono text-mono-badge text-success">
                +{formatAdminNumber(overview.users.new_last_24h)} nas últimas 24h
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-border-muted pt-3 font-mono text-mono-badge text-text-secondary">
              <div className="flex justify-between gap-1">
                <dt className="text-text-muted">Ativos</dt>
                <dd className="tabular-nums text-text-primary">
                  {formatAdminNumber(overview.users.active)}
                </dd>
              </div>
              <div className="flex justify-between gap-1">
                <dt className="text-text-muted">Verif.</dt>
                <dd className="tabular-nums text-text-primary">
                  {formatAdminNumber(overview.users.verified)}
                </dd>
              </div>
              <div className="flex justify-between gap-1">
                <dt className="text-text-muted">2FA</dt>
                <dd className="tabular-nums text-text-primary">
                  {formatAdminNumber(overview.users.with_2fa)}
                </dd>
              </div>
              <div className="flex justify-between gap-1">
                <dt className="text-text-muted">Discord</dt>
                <dd className="tabular-nums text-text-primary">
                  {formatAdminNumber(overview.users.with_discord)}
                </dd>
              </div>
            </dl>
          </article>

          {/* Card 2: Clipes totais */}
          <article className="flex flex-col justify-between gap-4 rounded-bento border border-border-muted bg-bg-surface p-5">
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-mono-meta text-text-secondary">Clipes totais</span>
              <Film className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <p className="font-mono text-3xl font-semibold tabular-nums text-text-primary">
                {formatAdminNumber(overview.clips.total)}
              </p>
              <p className="font-mono text-mono-badge text-success">
                +{formatAdminNumber(overview.clips.new_last_24h)} nas últimas 24h
              </p>
            </div>

            <dl className="grid grid-cols-3 gap-2 border-t border-border-muted pt-3 font-mono text-mono-badge">
              <div>
                <dt className="text-text-muted">Prontos</dt>
                <dd className="tabular-nums text-text-primary">
                  {formatAdminNumber(overview.clips.ready)}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">Pendentes</dt>
                <dd className="tabular-nums text-warning">
                  {formatAdminNumber(overview.clips.pending_upload)}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">Falhos</dt>
                <dd className="tabular-nums text-danger-text">
                  {formatAdminNumber(overview.clips.failed)}
                </dd>
              </div>
            </dl>
          </article>

          {/* Card 3: Armazenamento R2 */}
          <article className="flex flex-col justify-between gap-4 rounded-bento border border-border-muted bg-bg-surface p-5">
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-mono-meta text-text-secondary">Armazenamento R2</span>
              <HardDrive className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <p
                data-testid="admin-storage-kpi"
                className="font-mono text-3xl font-semibold tabular-nums text-text-primary"
              >
                {formatStorageBytes(overview.clips.total_storage_bytes)}
              </p>
              <p className="font-mono text-mono-badge text-text-muted">
                Vídeos e capas armazenados no bucket
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-border-muted pt-3 font-mono text-mono-badge text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
                <span>Status DB</span>
              </span>
              <span className={isDbHealthy ? 'text-success' : 'text-danger-text'}>
                {overview.system.database}
              </span>
            </div>
          </article>

          {/* Card 4: Denúncias pendentes */}
          <article className="flex flex-col justify-between gap-4 rounded-bento border border-border-muted bg-bg-surface p-5">
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-mono-meta text-text-secondary">
                Denúncias pendentes
              </span>
              <ShieldAlert
                className={`h-4 w-4 shrink-0 ${
                  pendingReportsCount > 0 ? 'text-danger-text' : 'text-success'
                }`}
                aria-hidden="true"
              />
            </div>

            <div className="space-y-1">
              <p
                data-testid="admin-pending-reports-kpi"
                className={`font-mono text-3xl font-semibold tabular-nums ${
                  pendingReportsCount > 0 ? 'text-warning' : 'text-text-primary'
                }`}
              >
                {formatAdminNumber(pendingReportsCount)}
              </p>
              <p className="font-mono text-mono-badge text-text-muted">
                {pendingReportsCount > 0
                  ? 'Aguardando revisão na moderação'
                  : 'Nenhuma denúncia pendente na fila'}
              </p>
            </div>

            <div className="border-t border-border-muted pt-3">
              <Link
                href="/admin/moderation"
                data-testid="admin-go-to-moderation-link"
                className="inline-flex items-center gap-1.5 font-mono text-mono-meta font-semibold text-success transition-colors hover:text-text-primary"
              >
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Abrir fila de moderação</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        </section>
      )}
    </div>
  );
}
