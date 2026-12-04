'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BarChart3, Eye, Film, Gamepad2, Heart, Star, TrendingUp, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatAdminNumber } from '@/components/admin/admin-formatters';
import { Button } from '@/components/ui/Button';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import { formatPercentage, formatShortDatePtBr, type AnalyticsPeriod } from '@/types/analytics';
import type {
  AdminAnalyticsResponse,
  AdminAnalyticsSummary,
  AdminDailySeriesPoint,
  AdminGameAnalyticsItem,
  AdminTopCreatorItem,
} from '@/types/api';

const PERIOD_OPTIONS: readonly { id: AnalyticsPeriod; label: string }[] = [
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: 'all', label: 'TUDO' },
] as const;

interface DailyChartPoint extends AdminDailySeriesPoint {
  date_label: string;
}

interface DailyTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: DailyChartPoint }>;
}

function DailySeriesTooltip({ active, payload }: Readonly<DailyTooltipProps>) {
  const point = payload?.[0]?.payload;
  if (!active || !point) {
    return null;
  }

  return (
    <div className="rounded-card border border-border-muted bg-bg-surface px-3 py-2 font-mono text-mono-meta shadow-lg">
      <p className="font-semibold text-text-primary">{formatShortDatePtBr(point.date)}</p>
      <p className="mt-1 text-success">Visualizações: {formatAdminNumber(point.views)}</p>
      <p className="text-warning">Novos clipes: {formatAdminNumber(point.new_clips)}</p>
      <p className="text-text-secondary">Novos usuários: {formatAdminNumber(point.new_users)}</p>
    </div>
  );
}

function GlobalSummaryCards({ summary }: Readonly<{ summary: AdminAnalyticsSummary }>) {
  const cards = [
    { label: 'Novos usuários', value: formatAdminNumber(summary.new_users), Icon: Users },
    { label: 'Novos clipes', value: formatAdminNumber(summary.new_clips), Icon: Film },
    { label: 'Visualizações', value: formatAdminNumber(summary.total_views), Icon: Eye },
    { label: 'Curtidas', value: formatAdminNumber(summary.total_likes), Icon: Heart },
    { label: 'Favoritos', value: formatAdminNumber(summary.total_favorites), Icon: Star },
    {
      label: 'Retenção média',
      value: formatPercentage(summary.avg_retention_pct),
      Icon: TrendingUp,
    },
    {
      label: 'Taxa de conclusão',
      value: formatPercentage(summary.completion_rate_pct),
      Icon: BarChart3,
    },
  ];

  return (
    <section
      aria-label="Resumo global de métricas"
      data-testid="admin-analytics-summary"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7"
    >
      {cards.map(({ label, value, Icon }) => (
        <article
          key={label}
          className="flex flex-col justify-between gap-2 rounded-card border border-border-muted bg-bg-surface p-3.5"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate font-mono text-mono-badge text-text-secondary">{label}</span>
            <Icon className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
          </div>
          <p className="font-mono text-xl font-semibold tabular-nums text-text-primary">{value}</p>
        </article>
      ))}
    </section>
  );
}

function DailySeriesCard({ series }: Readonly<{ series: AdminDailySeriesPoint[] }>) {
  const chartData: DailyChartPoint[] = series.map((item) => ({
    ...item,
    date_label: formatShortDatePtBr(item.date),
  }));
  const hasActivity = series.some(
    (item) => item.views > 0 || item.new_clips > 0 || item.new_users > 0,
  );

  return (
    <section className="space-y-4 rounded-bento border border-border-muted bg-bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary">
          ATIVIDADE DIÁRIA
        </h2>
        <div className="flex items-center gap-3 font-mono text-mono-badge text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
            Visualizações
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
            Novos clipes
          </span>
        </div>
      </div>

      {!hasActivity ? (
        <div className="flex h-[240px] flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border-muted bg-bg-deep p-6 text-center">
          <BarChart3 className="h-7 w-7 text-text-muted" aria-hidden="true" />
          <p className="font-mono text-mono-meta text-text-secondary">
            Sem atividade registrada no período selecionado.
          </p>
        </div>
      ) : (
        <div className="h-[240px] w-full" data-testid="admin-daily-series-chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="adminViewsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2EB886" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#2EB886" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#334B60" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date_label"
                stroke="#91A1B2"
                tick={{ fill: '#91A1B2', fontSize: 11, fontFamily: 'var(--font-jetbrains-mono)' }}
                tickLine={false}
                axisLine={{ stroke: '#4F6478' }}
              />
              <YAxis
                allowDecimals={false}
                stroke="#91A1B2"
                tick={{ fill: '#91A1B2', fontSize: 11, fontFamily: 'var(--font-jetbrains-mono)' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<DailySeriesTooltip />} />
              <Area
                type="monotone"
                dataKey="views"
                name="Visualizações"
                stroke="#2EB886"
                strokeWidth={2}
                fill="url(#adminViewsGradient)"
              />
              <Area
                type="monotone"
                dataKey="new_clips"
                name="Novos clipes"
                stroke="#E8B04B"
                strokeWidth={1.75}
                fill="none"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

function GamesRankingCard({ games }: Readonly<{ games: AdminGameAnalyticsItem[] }>) {
  const maxViews = Math.max(1, ...games.map((g) => g.total_views));

  return (
    <section
      data-testid="admin-games-ranking"
      className="space-y-4 rounded-bento border border-border-muted bg-bg-surface p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary">
          JOGOS MAIS CLIPADOS E ASSISTIDOS
        </h2>
        <Gamepad2 className="h-4 w-4 text-success" aria-hidden="true" />
      </div>

      {games.length === 0 ? (
        <p className="rounded-card border border-dashed border-border-muted bg-bg-deep p-5 text-center font-mono text-mono-meta text-text-secondary">
          Nenhum dado por jogo disponível neste período.
        </p>
      ) : (
        <div className="space-y-3">
          {games.map((game) => {
            const widthPct = Math.max(4, Math.round((game.total_views / maxViews) * 100));
            return (
              <div key={game.game_id ?? game.game_name} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-mono-meta">
                  <span className="font-semibold text-text-primary">{game.game_name}</span>
                  <span className="tabular-nums text-text-secondary">
                    {formatAdminNumber(game.clips_count)} clipes •{' '}
                    {formatAdminNumber(game.total_views)} views •{' '}
                    {formatPercentage(game.avg_retention_pct)} ret.
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-bg-deep">
                  <div
                    className="h-full rounded-full bg-success transition-all"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function TopCreatorsSection({ creators }: Readonly<{ creators: AdminTopCreatorItem[] }>) {
  return (
    <section
      data-testid="admin-top-creators"
      className="space-y-4 rounded-bento border border-border-muted bg-bg-surface p-5"
    >
      <h2 className="font-display text-display-md uppercase tracking-[0.06em] text-text-primary">
        TOP 10 CRIADORES
      </h2>

      {creators.length === 0 ? (
        <p className="rounded-card border border-dashed border-border-muted bg-bg-deep p-5 text-center font-mono text-mono-meta text-text-secondary">
          Nenhum criador ranqueado no período selecionado.
        </p>
      ) : (
        <>
          {/* Cards mobile (< md) */}
          <div className="space-y-2.5 md:hidden">
            {creators.map((creator, index) => (
              <article
                key={creator.user_id || creator.username}
                className="space-y-2.5 rounded-card border border-border-muted bg-bg-deep p-3.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-mono-badge font-semibold text-warning">
                    #{index + 1}
                  </span>
                  <UserAvatar
                    username={creator.username}
                    displayName={creator.display_name}
                    avatarUrl={creator.avatar_url}
                    size="xs"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/u/${creator.username}`}
                      className="block truncate font-mono text-mono-body font-semibold text-text-primary hover:text-success"
                    >
                      {creator.display_name}
                    </Link>
                    <p className="truncate font-mono text-mono-badge text-text-muted">
                      @{creator.username}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-mono-badge text-text-secondary">
                  <span>Clipes: {formatAdminNumber(creator.clips_count)}</span>
                  <span>Views: {formatAdminNumber(creator.total_views)}</span>
                  <span>Curtidas: {formatAdminNumber(creator.total_likes)}</span>
                </div>
              </article>
            ))}
          </div>

          {/* Tabela limpa desktop (>= md) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left font-mono text-mono-meta">
              <thead>
                <tr className="border-b border-border-muted text-mono-badge uppercase text-text-muted">
                  <th className="py-2.5 pr-3 font-medium">#</th>
                  <th className="py-2.5 pr-4 font-medium">Criador</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Clipes</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Views</th>
                  <th className="py-2.5 text-right font-medium">Curtidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-muted">
                {creators.map((creator, index) => (
                  <tr
                    key={creator.user_id || creator.username}
                    className="transition-colors hover:bg-bg-elevated"
                  >
                    <td className="py-3 pr-3 font-semibold tabular-nums text-warning">
                      #{index + 1}
                    </td>
                    <td className="py-3 pr-4">
                      <Link
                        href={`/u/${creator.username}`}
                        className="inline-flex items-center gap-2.5 hover:text-success"
                      >
                        <UserAvatar
                          username={creator.username}
                          displayName={creator.display_name}
                          avatarUrl={creator.avatar_url}
                          size="xs"
                        />
                        <span className="font-semibold text-text-primary">
                          {creator.display_name}
                        </span>
                        <span className="text-text-muted">@{creator.username}</span>
                      </Link>
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-text-primary">
                      {formatAdminNumber(creator.clips_count)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-text-primary">
                      {formatAdminNumber(creator.total_views)}
                    </td>
                    <td className="py-3 text-right tabular-nums text-success">
                      {formatAdminNumber(creator.total_likes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

export function AdminAnalyticsView() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('30d');
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await adminService.getAnalytics(period);
      setAnalytics(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível carregar os dados analíticos.';
      setErrorMessage(message);
      setAnalytics(null);
    } finally {
      setIsLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-bento border border-border-muted bg-bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-display-hero uppercase tracking-[0.06em] text-text-primary">
            PAINEL ADMIN • ANALYTICS
          </h1>
          <p className="font-mono text-mono-meta text-text-secondary">
            Crescimento, engajamento global, jogos populares e criadores em destaque.
          </p>
        </div>

        <div
          role="group"
          aria-label="Selecionar período de análise"
          data-testid="admin-analytics-period-selector"
          className="inline-flex shrink-0 items-center gap-1 rounded-control border border-border-muted bg-bg-deep p-1"
        >
          {PERIOD_OPTIONS.map((option) => {
            const isSelected = period === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                data-testid={`admin-period-${option.id}`}
                onClick={() => setPeriod(option.id)}
                className={`min-h-9 rounded-control px-3 font-mono text-mono-badge font-semibold transition-colors ${
                  isSelected
                    ? 'bg-bg-elevated text-success'
                    : 'bg-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </header>

      {isLoading && (
        <div aria-busy="true" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {['s1', 's2', 's3', 's4'].map((slot) => (
              <div key={slot} className="h-24 animate-pulse rounded-card bg-bg-surface" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-bento bg-bg-surface" />
        </div>
      )}

      {!isLoading && errorMessage && (
        <section
          role="alert"
          className="flex flex-col items-center gap-3 rounded-bento border border-danger bg-danger-surface p-6 text-center"
        >
          <p className="font-mono text-mono-body text-danger-text">{errorMessage}</p>
          <Button type="button" variant="secondary" size="sm" onClick={() => void loadAnalytics()}>
            Tentar novamente
          </Button>
        </section>
      )}

      {!isLoading && analytics && (
        <div className="space-y-6">
          <GlobalSummaryCards summary={analytics.summary} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <DailySeriesCard series={analytics.daily_series} />
            <GamesRankingCard games={analytics.by_game} />
          </div>

          <TopCreatorsSection creators={analytics.top_creators} />
        </div>
      )}
    </div>
  );
}
