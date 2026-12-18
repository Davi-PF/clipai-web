'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { formatAdminDatePtBr } from '@/components/admin/admin-formatters';
import { Button } from '@/components/ui/Button';
import { CLIP_REPORT_REASON_LABELS, CLIP_REPORT_STATUS_META } from '@/lib/report-labels';
import type { AdminUserReportDirection, AdminUserReportItem, PaginatedResponse } from '@/types/api';

function resolveOtherParty(
  report: AdminUserReportItem,
  direction: AdminUserReportDirection,
): { prefix: string; username: string | null } {
  if (direction === 'received') {
    return {
      prefix: 'Denunciado por',
      username: report.reporter?.username ?? null,
    };
  }
  const author = report.clip?.author ?? report.clip_author ?? null;
  return {
    prefix: 'Autor do clipe',
    username: author?.username ?? null,
  };
}

interface UserReportRowProps {
  report: AdminUserReportItem;
  direction: AdminUserReportDirection;
}

function UserReportRow({ report, direction }: Readonly<UserReportRowProps>) {
  const statusMeta = CLIP_REPORT_STATUS_META[report.status];
  const reasonLabel = CLIP_REPORT_REASON_LABELS[report.reason];
  const isClipDeleted = report.clip === null || (report.clip === undefined && !report.clip_id);
  const clipTitle = report.clip?.title ?? report.clip_title_snapshot;
  const clipSlug = report.clip?.slug ?? report.clip_slug_snapshot;
  const otherParty = resolveOtherParty(report, direction);

  return (
    <article
      data-testid={`admin-user-report-item-${report.id}`}
      className="space-y-2 rounded-card border border-border-muted bg-bg-deep p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-control border px-2 py-0.5 font-mono text-mono-badge font-semibold ${statusMeta.className}`}
          >
            {statusMeta.label}
          </span>
          <span className="inline-flex items-center gap-1 rounded-control border border-border-muted bg-bg-surface px-2 py-0.5 font-mono text-mono-badge text-text-primary">
            <Flag className="h-3 w-3 text-danger-text" aria-hidden="true" />
            {reasonLabel}
          </span>
        </div>

        <span className="font-mono text-mono-badge text-text-muted">
          {formatAdminDatePtBr(report.created_at)}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!isClipDeleted && clipSlug ? (
          <Link
            href={`/c/${clipSlug}`}
            className="truncate font-mono text-mono-meta font-semibold text-text-primary transition-colors hover:text-success"
          >
            {clipTitle}
          </Link>
        ) : (
          <span className="truncate font-mono text-mono-meta font-semibold text-text-primary">
            {clipTitle}
          </span>
        )}
        {isClipDeleted && (
          <span className="rounded-control border border-danger bg-danger-surface px-1.5 py-0.5 font-mono text-[10px] text-danger-text">
            Clipe excluído
          </span>
        )}
      </div>

      <p className="font-mono text-mono-badge text-text-secondary">
        {otherParty.prefix}:{' '}
        <span className="font-semibold text-text-primary">
          {otherParty.username ? `@${otherParty.username}` : '—'}
        </span>
      </p>

      {report.description && (
        <p className="rounded-control border border-border-muted/60 bg-bg-surface px-2.5 py-1.5 font-mono text-mono-badge text-text-secondary">
          {report.description}
        </p>
      )}
    </article>
  );
}

export interface AdminUserReportsTabProps {
  direction: AdminUserReportDirection;
  data: PaginatedResponse<AdminUserReportItem> | null;
  page: number;
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onPageChange: (nextPage: number) => void;
}

export function AdminUserReportsTab({
  direction,
  data,
  page,
  isLoading,
  errorMessage,
  onRetry,
  onPageChange,
}: Readonly<AdminUserReportsTabProps>) {
  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Carregando denúncias do usuário"
        data-testid={`admin-user-reports-skeleton-${direction}`}
        className="space-y-2.5"
      >
        <div className="h-24 animate-pulse rounded-card border border-border-muted bg-bg-deep" />
        <div className="h-24 animate-pulse rounded-card border border-border-muted bg-bg-deep" />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div
        role="alert"
        data-testid={`admin-user-reports-error-${direction}`}
        className="flex flex-col items-center gap-3 rounded-card border border-danger bg-danger-surface p-6 text-center"
      >
        <p className="font-mono text-mono-meta text-danger-text">{errorMessage}</p>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  const items = data?.items ?? [];
  const totalPages = Math.max(1, data?.total_pages ?? 1);

  if (items.length === 0) {
    return (
      <div
        data-testid={`admin-user-reports-empty-${direction}`}
        className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border-muted bg-bg-deep p-8 text-center"
      >
        <Flag className="h-6 w-6 text-text-muted" aria-hidden="true" />
        <p className="font-mono text-mono-meta text-text-secondary">
          {direction === 'received'
            ? 'Nenhuma denúncia recebida por este usuário.'
            : 'Nenhuma denúncia feita por este usuário.'}
        </p>
      </div>
    );
  }

  return (
    <div data-testid={`admin-user-reports-list-${direction}`} className="space-y-3">
      <div className="space-y-2.5">
        {items.map((report) => (
          <UserReportRow key={report.id} report={report} direction={direction} />
        ))}
      </div>

      {totalPages > 1 && (
        <div
          data-testid={`admin-user-reports-pagination-${direction}`}
          className="flex items-center justify-between gap-2 border-t border-border-muted pt-3"
        >
          <span className="font-mono text-mono-badge text-text-muted">
            Página {page} de {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              aria-label="Página anterior de denúncias"
              leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
              onClick={() => onPageChange(page - 1)}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              aria-label="Próxima página de denúncias"
              rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
              onClick={() => onPageChange(page + 1)}
            >
              Próxima
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
