'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Film, Search, Trash2 } from 'lucide-react';
import { AdminConfirmDialog } from '@/components/admin/AdminConfirmDialog';
import {
  ADMIN_PRIVACY_LABELS,
  CLIP_STATUS_LABELS,
  formatAdminNumber,
  formatStorageBytes,
} from '@/components/admin/admin-formatters';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import type { AdminClipItem, ClipStatus, PrivacyLevel } from '@/types/api';

const SEARCH_DEBOUNCE_MS = 250;

export function AdminClipsTab() {
  const { success, error: showErrorToast } = useToast();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [privacyFilter, setPrivacyFilter] = useState<PrivacyLevel | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ClipStatus | 'all'>('all');
  const [clips, setClips] = useState<AdminClipItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyClipId, setBusyClipId] = useState<string | null>(null);
  const [deletingClip, setDeletingClip] = useState<AdminClipItem | null>(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedQuery) {
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedQuery]);

  const loadClips = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminService.listClips({
        q: debouncedQuery || undefined,
        privacy: privacyFilter === 'all' ? undefined : privacyFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
        page: 1,
        page_size: 30,
      });
      setClips(res.items);
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError ? err.message : 'Erro ao carregar clipes para moderação.';
      showErrorToast(message);
      setClips([]);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedQuery, privacyFilter, statusFilter, showErrorToast]);

  useEffect(() => {
    void loadClips();
  }, [loadClips]);

  const handleChangePrivacy = async (clip: AdminClipItem, nextPrivacy: PrivacyLevel) => {
    if (nextPrivacy === clip.privacy) {
      return;
    }
    setBusyClipId(clip.id);
    try {
      const updated = await adminService.updateClipPrivacy(clip.id, { privacy: nextPrivacy });
      setClips((prev) => prev.map((item) => (item.id === clip.id ? updated : item)));
      success(`Privacidade alterada para ${ADMIN_PRIVACY_LABELS[nextPrivacy]}.`);
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError ? err.message : 'Erro ao atualizar privacidade do clipe.';
      showErrorToast(message);
    } finally {
      setBusyClipId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingClip) {
      return;
    }
    setBusyClipId(deletingClip.id);
    try {
      await adminService.deleteClip(deletingClip.id);
      setClips((prev) => prev.filter((item) => item.id !== deletingClip.id));
      success('Clipe excluído definitivamente.');
      setDeletingClip(null);
    } catch (err: unknown) {
      const message = err instanceof ApiClientError ? err.message : 'Erro ao excluir o clipe.';
      showErrorToast(message);
    } finally {
      setBusyClipId(null);
    }
  };

  return (
    <section aria-label="Moderação de clipes" className="space-y-4">
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[minmax(0,1fr)_180px_180px]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <label htmlFor="admin-clips-search" className="sr-only">
            Buscar clipes por título, slug ou autor
          </label>
          <input
            id="admin-clips-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Buscar por título, slug ou @autor..."
            className="h-10 w-full rounded-control border border-border-muted bg-bg-surface pl-9 pr-3 font-mono text-mono-meta text-text-primary placeholder:text-text-muted focus:border-success focus:outline-none"
          />
        </div>

        <select
          aria-label="Filtrar clipes por privacidade"
          value={privacyFilter}
          onChange={(event) => setPrivacyFilter(event.target.value as PrivacyLevel | 'all')}
          className="h-10 rounded-control border border-border-muted bg-bg-surface px-3 font-mono text-mono-meta text-text-primary focus:border-success focus:outline-none"
        >
          <option value="all">Todas privacidades</option>
          <option value="public">Público</option>
          <option value="friends">Só Amigos</option>
          <option value="unlisted">Não-listado</option>
        </select>

        <select
          aria-label="Filtrar clipes por status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as ClipStatus | 'all')}
          className="h-10 rounded-control border border-border-muted bg-bg-surface px-3 font-mono text-mono-meta text-text-primary focus:border-success focus:outline-none"
        >
          <option value="all">Todos os status</option>
          <option value="ready">Pronto</option>
          <option value="pending_upload">Pendente</option>
          <option value="failed">Falhou</option>
        </select>
      </div>

      {isLoading && (
        <div aria-busy="true" className="space-y-3">
          <div className="h-24 animate-pulse rounded-card bg-bg-surface" />
          <div className="h-24 animate-pulse rounded-card bg-bg-surface" />
        </div>
      )}

      {!isLoading && clips.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-bento border border-dashed border-border-muted bg-bg-surface p-8 text-center">
          <Film className="h-7 w-7 text-text-muted" aria-hidden="true" />
          <p className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary">
            NENHUM CLIPE ENCONTRADO
          </p>
        </div>
      )}

      {!isLoading && clips.length > 0 && (
        <div className="space-y-2.5">
          {clips.map((clip) => {
            const statusMeta = CLIP_STATUS_LABELS[clip.status];
            const isBusy = busyClipId === clip.id;

            return (
              <article
                key={clip.id}
                data-testid={`admin-clip-row-${clip.id}`}
                className="flex flex-col justify-between gap-3 rounded-card border border-border-muted bg-bg-surface p-4 lg:flex-row lg:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-control bg-bg-deep">
                    {clip.thumbnail_url ? (
                      <img
                        src={clip.thumbnail_url}
                        alt={`Capa de ${clip.title}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Film className="h-4 w-4 text-text-muted" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/c/${clip.slug}`}
                        className="truncate font-mono text-mono-body font-semibold text-text-primary hover:text-success"
                      >
                        {clip.title}
                      </Link>
                      <span
                        className={`rounded-control border px-1.5 py-0.5 font-mono text-[10px] ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                      {clip.pending_reports_count > 0 && (
                        <span className="rounded-control border border-danger bg-danger-surface px-1.5 py-0.5 font-mono text-[10px] text-danger-text">
                          {clip.pending_reports_count} denúncia
                          {clip.pending_reports_count > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <p className="truncate font-mono text-mono-badge text-text-muted">
                      @{clip.author.username} • {clip.game?.name ?? 'Sem jogo'} •{' '}
                      {formatAdminNumber(clip.views_count)} views •{' '}
                      {formatStorageBytes(clip.file_size_bytes)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <select
                    aria-label={`Privacidade do clipe ${clip.title}`}
                    data-testid={`admin-clip-privacy-${clip.id}`}
                    value={clip.privacy}
                    disabled={isBusy}
                    onChange={(event) =>
                      void handleChangePrivacy(clip, event.target.value as PrivacyLevel)
                    }
                    className="h-9 rounded-control border border-border-muted bg-bg-deep px-2.5 font-mono text-mono-badge text-text-primary focus:border-success focus:outline-none disabled:opacity-50"
                  >
                    <option value="public">Público</option>
                    <option value="friends">Só Amigos</option>
                    <option value="unlisted">Não-listado</option>
                  </select>

                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={isBusy}
                    aria-label={`Excluir clipe ${clip.title}`}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => setDeletingClip(clip)}
                  >
                    Excluir
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AdminConfirmDialog
        isOpen={Boolean(deletingClip)}
        title="EXCLUIR CLIPE DEFINITIVAMENTE?"
        description={
          deletingClip
            ? `Tem certeza que deseja excluir "${deletingClip.title}"? O arquivo será removido do Cloudflare R2 permanentemente.`
            : ''
        }
        confirmLabel="EXCLUIR CLIPE"
        isSubmitting={Boolean(deletingClip && busyClipId === deletingClip.id)}
        onCancel={() => setDeletingClip(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </section>
  );
}
