import { ADMIN_STEP_UP_HEADER, apiClient } from '@/lib/api-client';
import type { AnalyticsPeriod } from '@/types/analytics';
import type {
  AdminAnalyticsResponse,
  AdminClipItem,
  AdminOverviewResponse,
  AdminReportItem,
  AdminReportStatusFilter,
  AdminStepUpRequest,
  AdminStepUpResponse,
  AdminUserItem,
  AdminUserMetricsResponse,
  AdminUserReportDirection,
  AdminUserReportItem,
  ClipStatus,
  PaginatedResponse,
  PrivacyLevel,
  ResolveAdminReportRequest,
  UpdateAdminClipPrivacyRequest,
  UpdateAdminUserStatusRequest,
} from '@/types/api';

export interface ListAdminReportsParams {
  status?: AdminReportStatusFilter;
  page?: number;
  page_size?: number;
}

export interface ListAdminClipsParams {
  q?: string;
  privacy?: PrivacyLevel;
  status?: ClipStatus;
  page?: number;
  page_size?: number;
}

export interface ListAdminUsersParams {
  q?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}

export interface ListAdminUserReportsParams {
  direction: AdminUserReportDirection;
  page?: number;
  page_size?: number;
}

function buildAdminQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : '';
}

export const adminService = {
  async verifyStepUp(payload: AdminStepUpRequest): Promise<AdminStepUpResponse> {
    return apiClient.post<AdminStepUpResponse>('/api/v1/admin/step-up', payload);
  },

  async refreshStepUp(stepUpToken?: string): Promise<AdminStepUpResponse> {
    const headers = stepUpToken ? { [ADMIN_STEP_UP_HEADER]: stepUpToken } : undefined;
    return apiClient.post<AdminStepUpResponse>('/api/v1/admin/step-up/refresh', undefined, {
      headers,
    });
  },

  async getOverview(): Promise<AdminOverviewResponse> {
    return apiClient.get<AdminOverviewResponse>('/api/v1/admin/overview');
  },

  async getAnalytics(period: AnalyticsPeriod = '30d'): Promise<AdminAnalyticsResponse> {
    return apiClient.get<AdminAnalyticsResponse>(
      `/api/v1/admin/analytics?period=${encodeURIComponent(period)}`,
    );
  },

  async listReports(
    params: ListAdminReportsParams = {},
  ): Promise<PaginatedResponse<AdminReportItem>> {
    const query = buildAdminQuery({
      status: params.status,
      page: params.page,
      page_size: params.page_size,
    });
    return apiClient.get<PaginatedResponse<AdminReportItem>>(`/api/v1/admin/reports${query}`);
  },

  async resolveReport(
    reportId: string,
    payload: ResolveAdminReportRequest,
  ): Promise<AdminReportItem> {
    return apiClient.patch<AdminReportItem>(
      `/api/v1/admin/reports/${encodeURIComponent(reportId)}`,
      payload,
    );
  },

  async listClips(params: ListAdminClipsParams = {}): Promise<PaginatedResponse<AdminClipItem>> {
    const query = buildAdminQuery({
      q: params.q?.trim() || undefined,
      privacy: params.privacy,
      status: params.status,
      page: params.page,
      page_size: params.page_size,
    });
    return apiClient.get<PaginatedResponse<AdminClipItem>>(`/api/v1/admin/clips${query}`);
  },

  async updateClipPrivacy(
    clipId: string,
    payload: UpdateAdminClipPrivacyRequest,
  ): Promise<AdminClipItem> {
    return apiClient.patch<AdminClipItem>(
      `/api/v1/admin/clips/${encodeURIComponent(clipId)}/privacy`,
      payload,
    );
  },

  async deleteClip(clipId: string): Promise<void> {
    return apiClient.delete<void>(`/api/v1/admin/clips/${encodeURIComponent(clipId)}`);
  },

  async listUsers(params: ListAdminUsersParams = {}): Promise<PaginatedResponse<AdminUserItem>> {
    const query = buildAdminQuery({
      q: params.q?.trim() || undefined,
      is_active: params.is_active,
      page: params.page,
      page_size: params.page_size,
    });
    return apiClient.get<PaginatedResponse<AdminUserItem>>(`/api/v1/admin/users${query}`);
  },

  async updateUserStatus(
    userId: string,
    payload: UpdateAdminUserStatusRequest,
  ): Promise<AdminUserItem> {
    return apiClient.patch<AdminUserItem>(
      `/api/v1/admin/users/${encodeURIComponent(userId)}/status`,
      payload,
    );
  },

  async getUserMetrics(userId: string): Promise<AdminUserMetricsResponse> {
    return apiClient.get<AdminUserMetricsResponse>(
      `/api/v1/admin/users/${encodeURIComponent(userId)}/metrics`,
    );
  },

  async listUserReports(
    userId: string,
    params: ListAdminUserReportsParams,
  ): Promise<PaginatedResponse<AdminUserReportItem>> {
    const query = buildAdminQuery({
      direction: params.direction,
      page: params.page,
      page_size: params.page_size,
    });
    return apiClient.get<PaginatedResponse<AdminUserReportItem>>(
      `/api/v1/admin/users/${encodeURIComponent(userId)}/reports${query}`,
    );
  },
};
