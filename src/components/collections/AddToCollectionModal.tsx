'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookmarkPlus, Check, FolderPlus, Loader2, Search, X } from 'lucide-react';
import { CreateCollectionModal } from '@/components/collections/CreateCollectionModal';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { MAX_COLLECTIONS_PER_USER } from '@/lib/validators';
import { collectionsService } from '@/services/collections-service';
import type { Collection } from '@/types/collection';

export interface AddToCollectionModalProps {
  clipId: string;
  clipTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onMembershipChanged?: () => void;
}

interface AddToCollectionListBodyProps {
  isLoading: boolean;
  collections: Collection[];
  totalCollectionsCount: number;
  searchQuery: string;
  memberCollectionIds: Set<string>;
  pendingId: string | null;
  onClearSearch: () => void;
  onOpenCreate: () => void;
  onToggleCollection: (collection: Collection) => void;
}

function AddToCollectionListBody({
  isLoading,
  collections,
  totalCollectionsCount,
  searchQuery,
  memberCollectionIds,
  pendingId,
  onClearSearch,
  onOpenCreate,
  onToggleCollection,
}: Readonly<AddToCollectionListBodyProps>) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 font-mono text-mono-meta text-text-secondary">
        <Loader2 className="h-4 w-4 animate-spin text-success" aria-hidden="true" />
        <span>Carregando suas coleções...</span>
      </div>
    );
  }

  if (totalCollectionsCount === 0) {
    return (
      <div className="space-y-3 rounded-card border-[1.5px] border-dashed border-border-muted bg-bg-deep p-5 text-center">
        <p className="font-mono text-mono-meta text-text-secondary">
          Você ainda não criou nenhuma coleção.
        </p>
        <Button
          type="button"
          variant="primary"
          size="sm"
          leftIcon={<FolderPlus className="h-4 w-4" />}
          onClick={onOpenCreate}
        >
          CRIAR PRIMEIRA COLEÇÃO
        </Button>
      </div>
    );
  }

  if (collections.length === 0) {
    return (
      <div
        data-testid="add-to-collection-empty-search"
        className="space-y-3 rounded-card border-[1.5px] border-dashed border-border-muted bg-bg-deep p-5 text-center"
      >
        <p className="break-words font-mono text-mono-meta text-text-secondary">
          Nenhuma coleção encontrada para &quot;{searchQuery.trim()}&quot;.
        </p>
        <Button type="button" variant="secondary" size="sm" onClick={onClearSearch}>
          Limpar busca
        </Button>
      </div>
    );
  }

  return (
    <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
      {collections.map((collection) => {
        const checked = memberCollectionIds.has(collection.id);
        const isRowPending = pendingId === collection.id;
        const checkboxId = `add-collection-checkbox-${collection.id}`;

        return (
          <li key={collection.id}>
            <label
              htmlFor={checkboxId}
              className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-card border border-border-muted bg-bg-deep px-3.5 py-2.5 transition-colors hover:border-success"
            >
              <span className="sr-only">Selecionar coleção {collection.title}</span>
              <input
                id={checkboxId}
                type="checkbox"
                checked={checked}
                disabled={Boolean(pendingId)}
                onChange={() => onToggleCollection(collection)}
                className="sr-only"
              />
              <span aria-hidden="true" className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-control border transition-colors ${
                    checked
                      ? 'border-success bg-success text-bg-deep'
                      : 'border-border-muted bg-bg-elevated text-transparent'
                  }`}
                >
                  {isRowPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-text-primary" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    title={collection.title}
                    className="block truncate font-mono text-mono-body font-semibold text-text-primary"
                  >
                    {collection.title}
                  </span>
                  <span className="block font-mono text-mono-badge text-text-muted">
                    {collection.clips_count} {collection.clips_count === 1 ? 'clipe' : 'clipes'}
                  </span>
                </span>
              </span>

              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: collection.accent_color || '#2EB886' }}
                aria-hidden="true"
              />
            </label>
          </li>
        );
      })}
    </ul>
  );
}

export function AddToCollectionModal({
  clipId,
  clipTitle,
  isOpen,
  onClose,
  onMembershipChanged,
}: Readonly<AddToCollectionModalProps>) {
  const { success, error: showErrorToast } = useToast();

  const [collections, setCollections] = useState<Collection[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [memberCollectionIds, setMemberCollectionIds] = useState<Set<string>>(() => new Set());
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadCollections = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await collectionsService.listCollections({ mine: true, page_size: 50 });
      setCollections(response.items);

      const details = await Promise.all(
        response.items.map((col) =>
          collectionsService.getCollection(col.id, { page_size: 50 }).catch(() => null),
        ),
      );

      const nextMembers = new Set<string>();
      for (const detail of details) {
        if (detail?.clips.some((item) => item.clip.id === clipId)) {
          nextMembers.add(detail.id);
        }
      }
      setMemberCollectionIds(nextMembers);
    } catch {
      setCollections([]);
    } finally {
      setIsLoading(false);
    }
  }, [clipId]);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      void loadCollections();
    }
  }, [isOpen, loadCollections]);

  const filteredCollections = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) {
      return collections;
    }
    return collections.filter((collection) => collection.title.toLowerCase().includes(normalized));
  }, [collections, searchQuery]);

  const hasReachedCollectionLimit = collections.length >= MAX_COLLECTIONS_PER_USER;

  if (!isOpen) {
    return null;
  }

  const handleToggleCollection = async (collection: Collection) => {
    if (pendingId) return;

    const isMember = memberCollectionIds.has(collection.id);
    setPendingId(collection.id);

    try {
      if (isMember) {
        await collectionsService.removeClipFromCollection(collection.id, clipId);
        setMemberCollectionIds((prev) => {
          const next = new Set(prev);
          next.delete(collection.id);
          return next;
        });
        setCollections((prev) =>
          prev.map((item) =>
            item.id === collection.id
              ? { ...item, clips_count: Math.max(0, item.clips_count - 1) }
              : item,
          ),
        );
        success(`Removido da coleção "${collection.title}".`);
      } else {
        await collectionsService.addClipToCollection(collection.id, clipId);
        setMemberCollectionIds((prev) => new Set(prev).add(collection.id));
        setCollections((prev) =>
          prev.map((item) =>
            item.id === collection.id ? { ...item, clips_count: item.clips_count + 1 } : item,
          ),
        );
        success(`Salvo na coleção "${collection.title}"!`);
      }
      onMembershipChanged?.();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível atualizar a coleção. Tente novamente.';
      showErrorToast(message);
    } finally {
      setPendingId(null);
    }
  };

  return (
    <>
      <dialog
        open
        aria-modal="true"
        aria-labelledby="add-to-collection-title"
        className="fixed inset-0 z-50 !m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-4 text-text-primary backdrop-blur-sm"
      >
        <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-bento border-[1.5px] border-border-muted bg-bg-surface text-text-primary shadow-2xl">
          <header className="flex shrink-0 items-center justify-between border-b border-border-muted px-6 py-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <BookmarkPlus className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div className="min-w-0">
                <h2
                  id="add-to-collection-title"
                  className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary"
                >
                  SALVAR EM COLEÇÃO
                </h2>
                <p className="line-clamp-1 font-mono text-mono-badge text-text-secondary">
                  {clipTitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal de salvar em coleção"
              className="shrink-0 rounded-control p-1.5 text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>

          <div className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-4">
            {!isLoading && collections.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex h-10 w-full items-center gap-2 rounded-control border border-border-muted bg-bg-elevated px-3 transition-colors focus-within:border-success">
                  <Search className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Buscar coleção por nome..."
                    aria-label="Buscar coleção por nome"
                    className="h-full min-w-0 w-full bg-transparent font-mono text-mono-meta text-text-primary placeholder:text-text-muted focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Limpar busca de coleções"
                      className="shrink-0 rounded-control p-0.5 text-text-muted transition-colors hover:text-text-primary"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between font-mono text-mono-badge text-text-muted">
                  <span>
                    {searchQuery.trim()
                      ? `${filteredCollections.length} de ${collections.length} coleções`
                      : `${collections.length}/${MAX_COLLECTIONS_PER_USER} coleções`}
                  </span>
                  {hasReachedCollectionLimit && (
                    <span className="text-warning">Limite máximo atingido</span>
                  )}
                </div>
              </div>
            )}

            <AddToCollectionListBody
              isLoading={isLoading}
              collections={filteredCollections}
              totalCollectionsCount={collections.length}
              searchQuery={searchQuery}
              memberCollectionIds={memberCollectionIds}
              pendingId={pendingId}
              onClearSearch={() => setSearchQuery('')}
              onOpenCreate={() => setIsCreateOpen(true)}
              onToggleCollection={(collection) => void handleToggleCollection(collection)}
            />
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border-muted px-6 py-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={hasReachedCollectionLimit || isLoading}
              title={
                hasReachedCollectionLimit
                  ? `Limite máximo de ${MAX_COLLECTIONS_PER_USER} coleções atingido.`
                  : undefined
              }
              leftIcon={<FolderPlus className="h-4 w-4" />}
              onClick={() => setIsCreateOpen(true)}
            >
              Nova coleção
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Concluir
            </Button>
          </div>
        </div>
      </dialog>

      <CreateCollectionModal
        isOpen={isCreateOpen}
        currentCollectionsCount={collections.length}
        onClose={() => setIsCreateOpen(false)}
        onSaved={(newCollection) => {
          setCollections((prev) => [newCollection, ...prev]);
          onMembershipChanged?.();
        }}
      />
    </>
  );
}
