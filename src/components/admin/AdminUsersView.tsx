'use client';

import { AdminUsersTab } from '@/components/admin/AdminUsersTab';

export function AdminUsersView() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="space-y-1 rounded-bento border border-border-muted bg-bg-surface p-5 sm:p-6">
        <h1 className="font-display text-display-hero uppercase tracking-[0.06em] text-text-primary">
          PAINEL ADMIN • USUÁRIOS
        </h1>
        <p className="font-mono text-mono-meta text-text-secondary">
          Consulte contas cadastradas e clique no avatar para inspecionar métricas e denúncias.
        </p>
      </header>

      <AdminUsersTab />
    </div>
  );
}
