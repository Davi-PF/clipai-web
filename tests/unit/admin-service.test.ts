import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatAdminDatePtBr,
  formatAdminNumber,
  formatStorageBytes,
} from '@/components/admin/admin-formatters';
import { apiClient } from '@/lib/api-client';
import { CLIP_REPORT_REASON_LABELS, CLIP_REPORT_STATUS_LABELS } from '@/lib/report-labels';
import { adminService } from '@/services/admin-service';
import { clipsService } from '@/services/clips-service';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('adminService & clipsService.reportClip', () => {
  it('calls all /api/v1/admin/* endpoints with exact backend routes, query params and payloads', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({});
    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({});
    const deleteSpy = vi.spyOn(apiClient, 'delete').mockResolvedValue(undefined);
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({});

    await adminService.verifyStepUp({ code: '123456' });
    expect(postSpy).toHaveBeenCalledWith('/api/v1/admin/step-up', { code: '123456' });

    await adminService.refreshStepUp('step-up-token-abc');
    expect(postSpy).toHaveBeenCalledWith('/api/v1/admin/step-up/refresh', undefined, {
      headers: { 'X-Admin-Step-Up': 'step-up-token-abc' },
    });

    await adminService.refreshStepUp();
    expect(postSpy).toHaveBeenCalledWith('/api/v1/admin/step-up/refresh', undefined, {
      headers: undefined,
    });

    await adminService.getOverview();
    expect(getSpy).toHaveBeenCalledWith('/api/v1/admin/overview');

    await adminService.getAnalytics('7d');
    expect(getSpy).toHaveBeenCalledWith('/api/v1/admin/analytics?period=7d');

    await adminService.listReports({ status: 'pending', page: 2, page_size: 25 });
    expect(getSpy).toHaveBeenCalledWith('/api/v1/admin/reports?status=pending&page=2&page_size=25');

    await adminService.listReports({ status: 'all', page: 1 });
    expect(getSpy).toHaveBeenCalledWith('/api/v1/admin/reports?status=all&page=1');

    await adminService.resolveReport('rep-1', {
      action: 'resolve_hide_clip',
      resolution_note: 'Ocultado.',
    });
    expect(patchSpy).toHaveBeenCalledWith('/api/v1/admin/reports/rep-1', {
      action: 'resolve_hide_clip',
      resolution_note: 'Ocultado.',
    });

    await adminService.listClips({ q: '  mirage ', privacy: 'public', status: 'ready', page: 1 });
    expect(getSpy).toHaveBeenCalledWith(
      '/api/v1/admin/clips?q=mirage&privacy=public&status=ready&page=1',
    );

    await adminService.updateClipPrivacy('clip-1', { privacy: 'unlisted' });
    expect(patchSpy).toHaveBeenCalledWith('/api/v1/admin/clips/clip-1/privacy', {
      privacy: 'unlisted',
    });

    await adminService.deleteClip('clip-1');
    expect(deleteSpy).toHaveBeenCalledWith('/api/v1/admin/clips/clip-1');

    await adminService.listUsers({ q: '@fallen', is_active: false, page: 1, page_size: 20 });
    expect(getSpy).toHaveBeenCalledWith(
      '/api/v1/admin/users?q=%40fallen&is_active=false&page=1&page_size=20',
    );

    await adminService.updateUserStatus('user-2', { is_active: false });
    expect(patchSpy).toHaveBeenCalledWith('/api/v1/admin/users/user-2/status', {
      is_active: false,
    });

    await adminService.getUserMetrics('user-2');
    expect(getSpy).toHaveBeenCalledWith('/api/v1/admin/users/user-2/metrics');

    await adminService.listUserReports('user-2', {
      direction: 'received',
      page: 2,
      page_size: 10,
    });
    expect(getSpy).toHaveBeenCalledWith(
      '/api/v1/admin/users/user-2/reports?direction=received&page=2&page_size=10',
    );

    await adminService.listUserReports('user-2', { direction: 'made' });
    expect(getSpy).toHaveBeenCalledWith('/api/v1/admin/users/user-2/reports?direction=made');

    await clipsService.reportClip('clip-9', {
      reason: 'spam',
      description: 'Clipe repetido.',
    });
    expect(postSpy).toHaveBeenCalledWith('/api/v1/clips/clip-9/reports', {
      reason: 'spam',
      description: 'Clipe repetido.',
    });
  });

  it('maps all clip report reasons and statuses to canonical PT-BR labels', () => {
    expect(CLIP_REPORT_REASON_LABELS).toEqual({
      spam: 'Spam',
      harassment: 'Assédio',
      hate_speech: 'Discurso de ódio',
      inappropriate_content: 'Conteúdo impróprio',
      copyright: 'Direitos autorais',
      other: 'Outro',
    });
    expect(CLIP_REPORT_STATUS_LABELS).toEqual({
      pending: 'Pendente',
      resolved: 'Resolvida',
      dismissed: 'Dispensada',
    });
  });

  it('formats storage bytes, counts and dates cleanly for PT-BR UI', () => {
    expect(formatStorageBytes(0)).toBe('0 MB');
    expect(formatStorageBytes(null)).toBe('0 MB');
    expect(formatStorageBytes(512)).toBe('512 B');
    expect(formatStorageBytes(2048)).toBe('2 KB');
    expect(formatStorageBytes(50 * 1024 * 1024)).toBe('50.0 MB');
    expect(formatStorageBytes(2.5 * 1024 * 1024 * 1024)).toBe('2.50 GB');

    expect(formatAdminNumber(1240)).toMatch(/1\.240|1,240/);
    expect(formatAdminNumber(null)).toBe('0');

    expect(formatAdminDatePtBr(null)).toBe('—');
    expect(formatAdminDatePtBr('2026-12-03T15:30:00Z')).toMatch(/\d{2}\/\d{2}\/2026/);
  });
});
