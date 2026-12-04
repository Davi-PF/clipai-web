import type { ClipReportReason, ClipReportStatus, ClipStatus, PrivacyLevel } from '@/types/api';

const BYTES_PER_KB = 1024;
const BYTES_PER_MB = 1024 * 1024;
const BYTES_PER_GB = 1024 * 1024 * 1024;

export function formatStorageBytes(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
    return '0 MB';
  }
  if (bytes >= BYTES_PER_GB) {
    return `${(bytes / BYTES_PER_GB).toFixed(2)} GB`;
  }
  if (bytes >= BYTES_PER_MB) {
    return `${(bytes / BYTES_PER_MB).toFixed(1)} MB`;
  }
  if (bytes >= BYTES_PER_KB) {
    return `${Math.max(1, Math.round(bytes / BYTES_PER_KB))} KB`;
  }
  return `${bytes} B`;
}

export function formatAdminNumber(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '0';
  }
  return new Intl.NumberFormat('pt-BR').format(value);
}

export function formatAdminDatePtBr(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '—';
  }
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export const CLIP_REPORT_REASON_LABELS: Record<ClipReportReason, string> = {
  spam: 'Spam ou enganoso',
  inappropriate_content: 'Conteúdo impróprio',
  harassment: 'Assédio ou discurso de ódio',
  copyright: 'Direitos autorais',
  other: 'Outro',
};

export const CLIP_REPORT_STATUS_META: Record<
  ClipReportStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Pendente',
    className: 'border-warning bg-bg-deep text-warning',
  },
  resolved: {
    label: 'Resolvida',
    className: 'border-success bg-success-surface text-text-primary',
  },
  dismissed: {
    label: 'Descartada',
    className: 'border-border-muted bg-bg-elevated text-text-secondary',
  },
};

export const CLIP_STATUS_LABELS: Record<ClipStatus, { label: string; className: string }> = {
  ready: {
    label: 'Pronto',
    className: 'border-success bg-success-surface text-text-primary',
  },
  pending_upload: {
    label: 'Pendente',
    className: 'border-warning bg-bg-deep text-warning',
  },
  failed: {
    label: 'Falhou',
    className: 'border-danger bg-danger-surface text-danger-text',
  },
};

export const ADMIN_PRIVACY_LABELS: Record<PrivacyLevel, string> = {
  public: 'Público',
  friends: 'Só Amigos',
  unlisted: 'Não-listado',
};
