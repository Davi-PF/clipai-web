'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, EyeOff, Film, Flag, Trash2 } from 'lucide-react';
import { AdminConfirmDialog } from '@/components/admin/AdminConfirmDialog';
import {
  ADMIN_PRIVACY_LABELS,
  CLIP_REPORT_REASON_LABELS,
  CLIP_REPORT_STATUS_META,
  formatAdminDatePtBr,
} from '@/components/admin/admin-formatters';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import type { AdminReportItem, AdminReportStatusFilter, ClipReportAction } from '@/types/api';

const REPORT_STATUS_FILTERS: readonly { id: AdminReportStatusFilter; label: string }[] = [
  { id: 'pending', label: 'Pendentes' },
  { id: 'resolved', label: 'Resolvidas' },
  { id: 'dismissed', label: 'Descartadas' },
  { id: 'all', label: 'Todas' },
] as const;

interface ReportCardProps {
  report: AdminReportItem;
  noteValue: string;
  isPendingAction: boolean;
  onChangeNote: (value: string) => void;
  onAction: (report: AdminReportItem, action: ClipReportAction) => void;
}

function ReportItemCard({
  report,
  noteValue,
  isPendingAction,
  onChangeNote,
  onAction,
}: Readonly<ReportCardProps>) {
  const statusMeta = CLIP_REPORT_STATUS_META[report.status];
  const reasonLabel = CLIP_REPORT_REASON_LABELS[report.reason];
  const isPending = report.status === 'pending';
  const isClipDeleted = report.clip === null;
  const clipTitle = report.clip?.title ?? report.clip_title_snapshot;
  const clipSlug = report.clip?.slug ?? report.clip_slug_snapshot;

  return (
    <article
      data-testid={`admin-report-card-${report.id}`}
      className="space-y-4 rounded-bento border border-border-muted bg-bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-control border px-2 py-0.5 font-mono text-mono-badge font-semibold ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-control border border-border-muted bg-bg-deep px-2 py-0.5 font-mono text-mono-badge text-text-primary">
              <Flag className="h-3 w-3 text-danger-text" aria-hidden="true" />
              {reasonLabel}
            </span>
            <span className="font-mono text-mono-badge text-text-muted">
              {formatAdminDatePtBr(report.created_at)}
            </span>
          </div>

          <p className="font-mono text-mono-meta text-text-secondary">
            Denunciado por{' '}
            <span className="font-semibold text-text-primary">@{report.reporter.username}</span>
            {report.reviewed_by ? (
              <span className="text-text-muted">
                {' '}
                • Revisado por @{report.reviewed_by.username}
              </span>
            ) : null}
          </p>
        </div>
      </div>

      {/* Snapshot do clipe (preservado mesmo quando clip === null) */}
      <div className="flex flex-col gap-3 rounded-card border border-border-muted bg-bg-deep p-3 sm:flex-row sm:items-center">
        <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-control bg-bg-elevated">
          {report.clip?.thumbnail_url ? (
            <img
              src={report.clip.thumbnail_url}
              alt={`Miniatura de ${clipTitle}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <Film className="h-5 w-5 text-text-muted" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {!isClipDeleted && clipSlug ? (
              <Link
                href={`/c/${clipSlug}`}
                className="truncate font-mono text-mono-body font-semibold text-text-primary hover:text-success"
              >
                {clipTitle}
              </Link>
            ) : (
              <span className="truncate font-mono text-mono-body font-semibold text-text-primary">
                {clipTitle}
              </span>
            )}

            {isClipDeleted && (
              <span className="rounded-control border border-danger bg-danger-surface px-2 py-0.5 font-mono text-mono-badge text-danger-text">
                Clipe excluído
              </span>
            )}
          </div>

          <p className="font-mono text-mono-badge text-text-muted">
            {report.clip
              ? `Autor: @${report.clip.author.username} • Privacidade: ${ADMIN_PRIVACY_LABELS[report.clip.privacy]}`
              : `Slug original: /c/${clipSlug}`}
          </p>
        </div>
      </div>

      {report.description && (
        <p className="rounded-control bg-bg-deep px-3 py-2 font-mono text-mono-meta text-text-secondary">
          “{report.description}”
        </p>
      )}

      {report.resolution_note && !isPending && (
        <p className="font-mono text-mono-badge text-text-muted">
          Nota da moderação: <span className="text-text-secondary">{report.resolution_note}</span>
        </p>
      )}

      {isPending && (
        <div className="space-y-3 border-t border-border-muted pt-3">
          <div>
            <label htmlFor={`report-note-${report.id}`} className="sr-only">
              Nota opcional da moderação
            </label>
            <input
              id={`report-note-${report.id}`}
              type="text"
              value={noteValue}
              disabled={isPendingAction}
              maxLength={500}
              onChange={(event) => onChangeNote(event.target.value)}
              placeholder="Nota interna opcional da moderação..."
              className="h-10 w-full rounded-control border border-border-muted bg-bg-deep px-3 font-mono text-mono-meta text-text-primary placeholder:text-text-muted focus:border-success focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isPendingAction}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              onClick={() => onAction(report, 'dismiss')}
            >
              Descartar denúncia
            </Button>

            {!isClipDeleted && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isPendingAction}
                  leftIcon={<EyeOff className="h-3.5 w-3.5 text-warning" />}
                  onClick={() => onAction(report, 'resolve_hide_clip')}
                >
                  Ocultar clipe (Não-listado)
                </Button>

                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={isPendingAction}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => onAction(report, 'resolve_delete_clip')}
                >
                  Excluir clipe definitivamente
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

export interface AdminReportsTabProps {
  onPendingCountChange?: (count: number) => void;
}

export function AdminReportsTab({ onPendingCountChange }: Readonly<AdminReportsTabProps>) {
  const { success, error: showErrorToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<AdminReportStatusFilter>('pending');
  const [reports, setReports] = useState<AdminReportItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [processingReportId, setProcessingReportId] = useState<string | null>(null);
  const [pendingDeleteReport, setPendingDeleteReport] = useState<AdminReportItem | null>(null);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminService.listReports({
        status: statusFilter,
        page: 1,
        page_size: 30,
      });
      setReports(res.items);
      if (statusFilter === 'pending') {
        onPendingCountChange?.(res.total);
      }
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError ? err.message : 'Erro ao carregar a fila de denúncias.';
      showErrorToast(message);
      setReports([]);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, onPendingCountChange, showErrorToast]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const executeResolution = async (report: AdminReportItem, action: ClipReportAction) => {
    setProcessingReportId(report.id);
    try {
      const rawNote = notesById[report.id]?.trim();
      await adminService.resolveReport(report.id, {
        action,
        resolution_note: rawNote && rawNote.length > 0 ? rawNote : null,
      });

      const successMessageMap: Record<ClipReportAction, string> = {
        dismiss: 'Denúncia descartada com sucesso.',
        resolve_hide_clip: 'Clipe movido para Não-listado e denúncia resolvida.',
        resolve_delete_clip: 'Clipe excluído definitivamente e denúncia resolvida.',
      };
      success(successMessageMap[action]);
      setPendingDeleteReport(null);
      await loadReports();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError ? err.message : 'Não foi possível julgar esta denúncia.';
      showErrorToast(message);
    } finally {
      setProcessingReportId(null);
    }
  };

  const handleActionClick = (report: AdminReportItem, action: ClipReportAction) => {
    if (action === 'resolve_delete_clip') {
      setPendingDeleteReport(report);
      return;
    }
    void executeResolution(report, action);
  };

  const pendingDeleteTitle = pendingDeleteReport
    ? (pendingDeleteReport.clip?.title ?? pendingDeleteReport.clip_title_snapshot)
    : '';

  return (
    <section aria-label="Fila de denúncias" className="space-y-4">
      <div
        role="group"
        aria-label="Filtrar denúncias por status"
        className="flex flex-wrap items-center gap-2"
      >
        {REPORT_STATUS_FILTERS.map((filter) => {
          const isActive = statusFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={isActive}
              data-testid={`reports-filter-${filter.id}`}
              onClick={() => setStatusFilter(filter.id)}
              className={`min-h-9 rounded-control border px-3 font-mono text-mono-meta transition-colors ${
                isActive
                  ? 'border-success bg-bg-elevated font-semibold text-text-primary'
                  : 'border-border-muted bg-bg-surface text-text-secondary hover:text-text-primary'
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {isLoading && (
        <div aria-busy="true" className="space-y-3">
          <div className="h-44 animate-pulse rounded-bento bg-bg-surface" />
          <div className="h-44 animate-pulse rounded-bento bg-bg-surface" />
        </div>
      )}

      {!isLoading && reports.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-bento border border-dashed border-border-muted bg-bg-surface p-8 text-center">
          <Flag className="h-7 w-7 text-text-muted" aria-hidden="true" />
          <p className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary">
            NENHUMA DENÚNCIA NESTE FILTRO
          </p>
          <p className="font-mono text-mono-meta text-text-secondary">
            A fila está limpa para o status selecionado.
          </p>
        </div>
      )}

      {!isLoading && reports.length > 0 && (
        <div className="space-y-3">
          {reports.map((report) => (
            <ReportItemCard
              key={report.id}
              report={report}
              noteValue={notesById[report.id] ?? ''}
              isPendingAction={processingReportId === report.id}
              onChangeNote={(value) =>
                setNotesById((prev) => ({
                  ...prev,
                  [report.id]: value,
                }))
              }
              onAction={handleActionClick}
            />
          ))}
        </div>
      )}

      <AdminConfirmDialog
        isOpen={Boolean(pendingDeleteReport)}
        title="EXCLUIR CLIPE DEFINITIVAMENTE?"
        description={
          pendingDeleteReport
            ? `O clipe "${pendingDeleteTitle}" será removido do banco de dados e do Cloudflare R2, e a denúncia será marcada como resolvida.`
            : ''
        }
        confirmLabel="EXCLUIR CLIPE"
        isSubmitting={Boolean(pendingDeleteReport && processingReportId === pendingDeleteReport.id)}
        onCancel={() => setPendingDeleteReport(null)}
        onConfirm={() => {
          if (pendingDeleteReport) {
            void executeResolution(pendingDeleteReport, 'resolve_delete_clip');
          }
        }}
      />
    </section>
  );
}
