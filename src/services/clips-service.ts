import { apiClient, getAccessToken } from '@/lib/api-client';
import {
  DEFAULT_WATERMARK_DOWNLOAD_OPTIONS,
  TIMELINE_REACTION_EMOJIS,
  type ClipReportResponse,
  type CreateClipReportRequest,
  type TimelineReactionEmoji,
  type TimelineReactionItem,
  type TimelineReactionsResponse,
  type ToggleTimelineReactionRequest,
  type ToggleTimelineReactionResponse,
  type WatermarkDownloadOptions,
} from '@/types/api';
import type {
  Clip,
  ClipFavoriteResponse,
  ClipLikeResponse,
  ClipSummary,
  ClipViewResponse,
  Game,
  ListClipsParams,
  ListGamesParams,
  ListTagsParams,
  ListUserClipsParams,
  PaginatedResponse,
  PresignedUploadRequest,
  PresignedUploadResponse,
  TagListResponse,
  UpdateClipRequest,
} from '@/types/clip';

function buildQueryString(params: Record<string, string | number | boolean | undefined>): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  }
  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : '';
}

function isTimelineReactionEmoji(value: unknown): value is TimelineReactionEmoji {
  return (
    typeof value === 'string' && (TIMELINE_REACTION_EMOJIS as readonly string[]).includes(value)
  );
}

function readNumberField(record: Record<string, unknown>, ...keys: string[]): number {
  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === 'number' && Number.isFinite(candidate)) {
      return candidate;
    }
  }
  return 0;
}

function readBooleanField(record: Record<string, unknown>, ...keys: string[]): boolean {
  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === 'boolean') {
      return candidate;
    }
  }
  return false;
}

function normalizeTimelineReactionItem(raw: unknown): TimelineReactionItem | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const record = raw as Record<string, unknown>;
  if (!isTimelineReactionEmoji(record.emoji)) {
    return null;
  }
  const timestampSeconds = Math.max(
    0,
    Math.floor(readNumberField(record, 'timestampSeconds', 'timestamp_seconds')),
  );
  const count = Math.max(0, Math.floor(readNumberField(record, 'count')));
  const reactedByMe = readBooleanField(record, 'reactedByMe', 'reacted_by_me', 'user_reacted');

  return {
    timestampSeconds,
    emoji: record.emoji,
    count,
    reactedByMe,
  };
}

function normalizeTimelineReactionsResponse(
  raw: unknown,
  clipId: string,
): TimelineReactionsResponse {
  if (typeof raw !== 'object' || raw === null) {
    return { clipId, reactions: [] };
  }
  const record = raw as Record<string, unknown>;
  const rawList = Array.isArray(record.reactions)
    ? record.reactions
    : Array.isArray(record.items)
      ? record.items
      : [];

  const reactions: TimelineReactionItem[] = [];
  for (const entry of rawList) {
    const parsed = normalizeTimelineReactionItem(entry);
    if (parsed && parsed.count > 0) {
      reactions.push(parsed);
    }
  }

  return {
    clipId:
      typeof record.clipId === 'string'
        ? record.clipId
        : typeof record.clip_id === 'string'
          ? record.clip_id
          : clipId,
    reactions,
  };
}

function normalizeToggleTimelineReactionResponse(
  raw: unknown,
  clipId: string,
  fallback: ToggleTimelineReactionRequest,
): ToggleTimelineReactionResponse {
  if (typeof raw !== 'object' || raw === null) {
    return {
      clipId,
      timestampSeconds: fallback.timestampSeconds,
      emoji: fallback.emoji,
      reacted: true,
      count: 1,
    };
  }
  const record = raw as Record<string, unknown>;
  const emoji = isTimelineReactionEmoji(record.emoji) ? record.emoji : fallback.emoji;
  const timestampSeconds = Math.max(
    0,
    Math.floor(
      readNumberField(record, 'timestampSeconds', 'timestamp_seconds') || fallback.timestampSeconds,
    ),
  );
  const reacted = readBooleanField(record, 'reacted', 'active', 'reactedByMe', 'reacted_by_me');
  const count = Math.max(0, Math.floor(readNumberField(record, 'count')));

  return {
    clipId:
      typeof record.clipId === 'string'
        ? record.clipId
        : typeof record.clip_id === 'string'
          ? record.clip_id
          : clipId,
    timestampSeconds,
    emoji,
    reacted,
    count,
  };
}

export async function fetchClipTimelineReactions(
  clipId: string,
): Promise<TimelineReactionsResponse> {
  const raw = await apiClient.get<unknown>(
    `/api/v1/clips/${encodeURIComponent(clipId)}/timeline-reactions`,
    { skipRefresh: true },
  );
  return normalizeTimelineReactionsResponse(raw, clipId);
}

export async function toggleClipTimelineReaction(
  clipId: string,
  payload: ToggleTimelineReactionRequest,
): Promise<ToggleTimelineReactionResponse> {
  const normalizedPayload: ToggleTimelineReactionRequest = {
    timestampSeconds: Math.max(0, Math.floor(payload.timestampSeconds)),
    emoji: payload.emoji,
  };
  const raw = await apiClient.post<unknown>(
    `/api/v1/clips/${encodeURIComponent(clipId)}/timeline-reactions`,
    normalizedPayload,
  );
  return normalizeToggleTimelineReactionResponse(raw, clipId, normalizedPayload);
}

export function buildClipDownloadFilename(slugOrId: string): string {
  const sanitized = slugOrId
    .trim()
    .replaceAll(/[^a-zA-Z0-9_-]+/g, '-')
    .replaceAll(/^-+|-+$/g, '');
  const identifier = sanitized || 'clip';
  return `clipai-${identifier}.mp4`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function downloadWatermarkedClip(
  clipId: string,
  slugOrId?: string,
  options?: Partial<WatermarkDownloadOptions>,
): Promise<string> {
  const position = options?.position ?? DEFAULT_WATERMARK_DOWNLOAD_OPTIONS.position;
  const variant = options?.variant ?? DEFAULT_WATERMARK_DOWNLOAD_OPTIONS.variant;
  const includeUsername =
    options?.includeUsername ?? DEFAULT_WATERMARK_DOWNLOAD_OPTIONS.includeUsername;
  const query = buildQueryString({
    position,
    variant,
    include_username: includeUsername,
  });

  const blob = await apiClient.getBlob(
    `/api/v1/clips/${encodeURIComponent(clipId)}/download${query}`,
    {
      headers: { Accept: 'video/mp4, application/octet-stream, */*' },
      skipRefresh: !getAccessToken(),
    },
  );
  const filename = buildClipDownloadFilename(slugOrId || clipId);
  triggerBlobDownload(blob, filename);
  return filename;
}

export const clipsService = {
  async listGames(params: ListGamesParams = {}): Promise<PaginatedResponse<Game>> {
    const query = buildQueryString({
      q: params.q,
      page: params.page,
      page_size: params.page_size,
    });
    return apiClient.get<PaginatedResponse<Game>>(`/api/v1/games${query}`, {
      skipAuth: true,
      skipRefresh: true,
    });
  },

  async listTags(params: ListTagsParams = {}): Promise<TagListResponse> {
    const query = buildQueryString({
      q: params.q,
      limit: params.limit,
    });
    return apiClient.get<TagListResponse>(`/api/v1/tags${query}`, {
      skipAuth: true,
      skipRefresh: true,
    });
  },

  async requestUploadUrl(
    payload: PresignedUploadRequest,
    options?: { signal?: AbortSignal },
  ): Promise<PresignedUploadResponse> {
    return apiClient.post<PresignedUploadResponse>('/api/v1/clips/upload-url', payload, options);
  },

  async confirmUpload(clipId: string, options?: { signal?: AbortSignal }): Promise<Clip> {
    return apiClient.post<Clip>(
      `/api/v1/clips/${encodeURIComponent(clipId)}/confirm-upload`,
      undefined,
      options,
    );
  },

  async cancelUpload(clipId: string): Promise<void> {
    return apiClient.post<void>(
      `/api/v1/clips/${encodeURIComponent(clipId)}/cancel-upload`,
      undefined,
      { keepalive: true },
    );
  },

  async listClips(params: ListClipsParams = {}): Promise<PaginatedResponse<ClipSummary>> {
    const query = buildQueryString({
      q: params.q,
      game: params.game,
      game_slug: params.game_slug,
      game_id: params.game_id,
      tag: params.tag,
      author: params.author,
      mine: params.mine ? 'true' : undefined,
      favorited: params.favorited ? 'true' : undefined,
      collection_id: params.collection_id,
      sort: params.sort,
      period: params.period,
      page: params.page,
      page_size: params.page_size,
    });
    return apiClient.get<PaginatedResponse<ClipSummary>>(`/api/v1/clips${query}`);
  },

  async listUserClips(
    username: string,
    params: ListUserClipsParams = {},
  ): Promise<PaginatedResponse<ClipSummary>> {
    const query = buildQueryString({
      page: params.page,
      page_size: params.page_size,
      privacy: params.privacy,
    });
    return apiClient.get<PaginatedResponse<ClipSummary>>(
      `/api/v1/users/${encodeURIComponent(username)}/clips${query}`,
    );
  },

  async getClipBySlug(slug: string): Promise<Clip> {
    return apiClient.get<Clip>(`/api/v1/clips/${encodeURIComponent(slug)}`);
  },

  async updateClip(clipId: string, payload: UpdateClipRequest): Promise<Clip> {
    return apiClient.patch<Clip>(`/api/v1/clips/${encodeURIComponent(clipId)}`, payload);
  },

  async deleteClip(clipId: string): Promise<void> {
    return apiClient.delete<void>(`/api/v1/clips/${encodeURIComponent(clipId)}`);
  },

  async registerView(clipId: string): Promise<ClipViewResponse> {
    return apiClient.post<ClipViewResponse>(
      `/api/v1/clips/${encodeURIComponent(clipId)}/views`,
      undefined,
      {
        skipRefresh: true,
      },
    );
  },

  async toggleLike(clipId: string, currentlyLiked: boolean): Promise<ClipLikeResponse> {
    const path = `/api/v1/clips/${encodeURIComponent(clipId)}/like`;
    if (currentlyLiked) {
      return apiClient.delete<ClipLikeResponse>(path);
    }
    return apiClient.post<ClipLikeResponse>(path);
  },

  async toggleFavorite(clipId: string, currentlyFavorited: boolean): Promise<ClipFavoriteResponse> {
    const path = `/api/v1/clips/${encodeURIComponent(clipId)}/favorite`;
    if (currentlyFavorited) {
      return apiClient.delete<ClipFavoriteResponse>(path);
    }
    return apiClient.post<ClipFavoriteResponse>(path);
  },

  async reportClip(clipId: string, payload: CreateClipReportRequest): Promise<ClipReportResponse> {
    return apiClient.post<ClipReportResponse>(
      `/api/v1/clips/${encodeURIComponent(clipId)}/reports`,
      payload,
    );
  },

  fetchClipTimelineReactions,
  toggleClipTimelineReaction,
  downloadWatermarkedClip,
};
