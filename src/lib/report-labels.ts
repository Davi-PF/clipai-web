import type { ClipReportReason, ClipReportStatus } from '@/types/api';

export interface ClipReportReasonOption {
  value: ClipReportReason;
  label: string;
}

export const CLIP_REPORT_REASON_LABELS: Record<ClipReportReason, string> = {
  spam: 'Spam',
  harassment: 'Assédio',
  hate_speech: 'Discurso de ódio',
  inappropriate_content: 'Conteúdo impróprio',
  copyright: 'Direitos autorais',
  other: 'Outro',
};

export const CLIP_REPORT_REASON_ORDER: readonly ClipReportReason[] = [
  'spam',
  'harassment',
  'hate_speech',
  'inappropriate_content',
  'copyright',
  'other',
] as const;

export const CLIP_REPORT_REASON_OPTIONS: readonly ClipReportReasonOption[] =
  CLIP_REPORT_REASON_ORDER.map((value) => ({
    value,
    label: CLIP_REPORT_REASON_LABELS[value],
  }));

export const CLIP_REPORT_STATUS_LABELS: Record<ClipReportStatus, string> = {
  pending: 'Pendente',
  resolved: 'Resolvida',
  dismissed: 'Dispensada',
};

export const CLIP_REPORT_STATUS_META: Record<
  ClipReportStatus,
  { label: string; className: string }
> = {
  pending: {
    label: CLIP_REPORT_STATUS_LABELS.pending,
    className: 'border-warning bg-bg-deep text-warning',
  },
  resolved: {
    label: CLIP_REPORT_STATUS_LABELS.resolved,
    className: 'border-success bg-success-surface text-text-primary',
  },
  dismissed: {
    label: CLIP_REPORT_STATUS_LABELS.dismissed,
    className: 'border-border-muted bg-bg-elevated text-text-secondary',
  },
};
