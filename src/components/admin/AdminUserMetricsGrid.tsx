'use client';

import {
  AlertTriangle,
  Eye,
  Film,
  Flag,
  FolderKanban,
  HardDrive,
  Heart,
  ShieldAlert,
  Star,
  Users,
} from 'lucide-react';
import { formatAdminNumber, formatStorageBytes } from '@/components/admin/admin-formatters';
import { Button } from '@/components/ui/Button';
import type { AdminUserMetricsResponse } from '@/types/api';

interface MetricCardItem {
  id: string;
  label: string;
  value: string;
  Icon: typeof Film;
  valueClassName: string;
  iconClassName: string;
}

function buildMetricCards(
  metrics: AdminUserMetricsResponse,
  fallbackClipsCount: number,
): MetricCardItem[] {
  const pendingCount = metrics.reports_received_pending_count;
  const cards: MetricCardItem[] = [
    {
      id: 'reports_received_pending_count',
      label: 'Recebidas pendentes',
      value: formatAdminNumber(pendingCount),
      Icon: AlertTriangle,
      valueClassName: pendingCount > 0 ? 'text-warning' : 'text-text-primary',
      iconClassName: pendingCount > 0 ? 'text-warning' : 'text-text-muted',
    },
    {
      id: 'reports_received_count',
      label: 'Denúncias recebidas',
      value: formatAdminNumber(metrics.reports_received_count),
      Icon: ShieldAlert,
      valueClassName: metrics.reports_received_count > 0 ? 'text-danger-text' : 'text-text-primary',
      iconClassName: metrics.reports_received_count > 0 ? 'text-danger-text' : 'text-text-muted',
    },
    {
      id: 'reports_made_count',
      label: 'Denúncias feitas',
      value: formatAdminNumber(metrics.reports_made_count),
      Icon: Flag,
      valueClassName: 'text-text-primary',
      iconClassName: 'text-text-secondary',
    },
    {
      id: 'clips_count',
      label: 'Clipes',
      value: formatAdminNumber(metrics.clips_count ?? fallbackClipsCount),
      Icon: Film,
      valueClassName: 'text-text-primary',
      iconClassName: 'text-success',
    },
  ];

  const optionalCards: Array<{
    key: keyof AdminUserMetricsResponse;
    label: string;
    Icon: typeof Eye;
    format?: (val: number) => string;
  }> = [
    { key: 'total_views', label: 'Visualizações', Icon: Eye },
    { key: 'total_likes', label: 'Curtidas', Icon: Heart },
    { key: 'total_favorites', label: 'Favoritos', Icon: Star },
    { key: 'collections_count', label: 'Coleções', Icon: FolderKanban },
    { key: 'friends_count', label: 'Amigos', Icon: Users },
    {
      key: 'total_storage_bytes',
      label: 'Armazenamento',
      Icon: HardDrive,
      format: formatStorageBytes,
    },
  ];

  for (const item of optionalCards) {
    const raw = metrics[item.key];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      cards.push({
        id: item.key,
        label: item.label,
        value: item.format ? item.format(raw) : formatAdminNumber(raw),
        Icon: item.Icon,
        valueClassName: 'text-text-primary',
        iconClassName: 'text-text-muted',
      });
    }
  }

  return cards;
}

export interface AdminUserMetricsGridProps {
  metrics: AdminUserMetricsResponse | null;
  fallbackClipsCount: number;
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}

export function AdminUserMetricsGrid({
  metrics,
  fallbackClipsCount,
  isLoading,
  errorMessage,
  onRetry,
}: Readonly<AdminUserMetricsGridProps>) {
  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Carregando métricas do usuário"
        data-testid="admin-user-metrics-skeleton"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3"
      >
        {['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].map((slot) => (
          <div
            key={slot}
            className="h-24 animate-pulse rounded-card border border-border-muted bg-bg-deep"
          />
        ))}
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div
        role="alert"
        data-testid="admin-user-metrics-error"
        className="flex flex-col items-center gap-3 rounded-card border border-danger bg-danger-surface p-6 text-center"
      >
        <p className="font-mono text-mono-meta text-danger-text">{errorMessage}</p>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (!metrics) {
    return null;
  }

  const cards = buildMetricCards(metrics, fallbackClipsCount);

  return (
    <div data-testid="admin-user-metrics-grid" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {cards.map(({ id, label, value, Icon, valueClassName, iconClassName }) => (
        <article
          key={id}
          data-testid={`admin-user-metric-${id}`}
          className="flex flex-col justify-between gap-2 rounded-card border border-border-muted bg-bg-deep p-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="font-mono text-mono-badge text-text-secondary">{label}</span>
            <Icon className={`h-4 w-4 shrink-0 ${iconClassName}`} aria-hidden="true" />
          </div>
          <p className={`font-mono text-2xl font-semibold tabular-nums ${valueClassName}`}>
            {value}
          </p>
        </article>
      ))}
    </div>
  );
}
