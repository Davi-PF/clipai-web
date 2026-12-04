'use client';

import { useState } from 'react';
import { Film, Flag, Users } from 'lucide-react';
import { AdminClipsTab } from '@/components/admin/AdminClipsTab';
import { AdminReportsTab } from '@/components/admin/AdminReportsTab';
import { AdminUsersTab } from '@/components/admin/AdminUsersTab';

type ModerationSubTab = 'reports' | 'clips' | 'users';

interface ModerationTabItem {
  id: ModerationSubTab;
  label: string;
  Icon: typeof Flag;
}

const MODERATION_TABS: readonly ModerationTabItem[] = [
  { id: 'reports', label: 'Fila de Denúncias', Icon: Flag },
  { id: 'clips', label: 'Clipes', Icon: Film },
  { id: 'users', label: 'Usuários', Icon: Users },
] as const;

export function AdminModerationView() {
  const [activeTab, setActiveTab] = useState<ModerationSubTab>('reports');
  const [pendingReportsCount, setPendingReportsCount] = useState<number | null>(null);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="space-y-4 rounded-bento border border-border-muted bg-bg-surface p-5 sm:p-6">
        <div className="space-y-1">
          <h1 className="font-display text-display-hero uppercase tracking-[0.06em] text-text-primary">
            PAINEL ADMIN • MODERAÇÃO
          </h1>
          <p className="font-mono text-mono-meta text-text-secondary">
            Análise de denúncias, controle de visibilidade de clipes e gestão de contas.
          </p>
        </div>

        <nav
          aria-label="Seções de moderação"
          data-testid="admin-moderation-tabs"
          className="flex flex-wrap items-center gap-2"
        >
          {MODERATION_TABS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                data-testid={`moderation-tab-${id}`}
                onClick={() => setActiveTab(id)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-control border px-3.5 font-mono text-mono-meta transition-colors ${
                  isActive
                    ? 'border-success bg-bg-deep font-semibold text-text-primary'
                    : 'border-border-muted bg-bg-elevated text-text-secondary hover:text-text-primary'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-success' : 'text-text-muted'}`}
                  aria-hidden="true"
                />
                <span>{label}</span>
                {id === 'reports' && pendingReportsCount !== null && (
                  <span
                    data-testid="moderation-pending-badge"
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      pendingReportsCount > 0
                        ? 'bg-warning text-bg-deep'
                        : 'bg-bg-surface text-text-muted'
                    }`}
                  >
                    {pendingReportsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {activeTab === 'reports' && <AdminReportsTab onPendingCountChange={setPendingReportsCount} />}
      {activeTab === 'clips' && <AdminClipsTab />}
      {activeTab === 'users' && <AdminUsersTab />}
    </div>
  );
}
