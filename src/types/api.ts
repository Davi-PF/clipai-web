// ============================================================================
// 1. Enums & Literal Types
// ============================================================================

export type PrivacyLevel = 'public' | 'unlisted' | 'friends';

export type CollectionVisibility = 'public' | 'friends' | 'private';

export type CollectionPrivacy = CollectionVisibility | 'unlisted';

export type ClipStatus = 'pending_upload' | 'ready' | 'failed';

export type VideoMimeType = 'video/mp4' | 'video/webm';

export type ThumbnailMimeType = 'image/webp' | 'image/jpeg' | 'image/png';

export type AvatarMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export type AvatarSource = 'custom' | 'discord' | 'none';

export type DiscordAuthMode = 'login' | 'link';

export type ClipSortOption = 'recent' | 'popular' | 'featured' | 'most_viewed';

export type ClipPeriod = '7d' | '30d' | 'all';

export type FriendshipStatus = 'self' | 'none' | 'pending_sent' | 'pending_received' | 'accepted';

export type SearchFriendshipStatus = Exclude<FriendshipStatus, 'self'>;

export type FriendRequestDirection = 'received' | 'sent';

export type NotificationType = 'friend_request' | 'friend_accepted';

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UPLOAD_VERIFICATION_FAILED'
  | 'INVALID_2FA_CODE'
  | 'ADMIN_2FA_NOT_ENABLED'
  | 'INVALID_ADMIN_2FA_CODE'
  | 'ADMIN_STEP_UP_REQUIRED'
  | 'INVALID_DESKTOP_CODE'
  | 'DISCORD_OAUTH_FAILED'
  | 'PASSWORD_REQUIRED_BEFORE_UNLINK'
  | 'INVALID_CREDENTIALS'
  | 'TOKEN_EXPIRED'
  | 'INVALID_TOKEN'
  | 'EMAIL_NOT_VERIFIED'
  | 'FORBIDDEN'
  | 'RESOURCE_NOT_FOUND'
  | 'CONFLICT'
  | 'COLLECTION_LIMIT_REACHED'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMIT_EXCEEDED'
  | 'INTERNAL_SERVER_ERROR';

// ============================================================================
// 2. Envelope de Paginação, Healthcheck e Erros Padronizados
// ============================================================================

export interface HealthCheckResponse {
  status: 'ok' | string;
  version: string;
  database: 'connected' | string;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface ApiErrorDetail {
  field: string;
  message: string; // Em PT-BR
}

export interface ApiError {
  error: {
    code: ApiErrorCode;
    message: string; // Em PT-BR
    details?: ApiErrorDetail[];
    request_id: string;
  };
}

// ============================================================================
// 3. Usuário e Autenticação (User & Auth)
// ============================================================================

export interface User {
  id: string;
  username: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  avatar_source?: AvatarSource;
  has_custom_avatar?: boolean;
  bio?: string | null;
  collections_visibility?: CollectionVisibility;
  discord_linked?: boolean;
  discord_username?: string | null;
  discord_avatar_url?: string | null;
  discord_linked_at?: string | null;
  is_email_verified: boolean;
  is_2fa_enabled: boolean;
  is_admin?: boolean;
  has_password?: boolean;
  created_at?: string;
}

export interface UserPublicStats {
  clips_count: number;
  total_views: number;
  total_likes: number;
  collections_count: number;
}

export interface PublicUserProfile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  avatar_source?: AvatarSource;
  bio: string | null;
  collections_visibility?: CollectionVisibility;
  discord_linked?: boolean;
  discord_username?: string | null;
  friendship_status?: FriendshipStatus;
  friendship_id?: string | null;
  stats?: UserPublicStats;
  clips_count?: number;
  total_views?: number;
  total_likes?: number;
  collections_count?: number;
  created_at: string;
}

export type PublicProfile = PublicUserProfile;

export interface ClipAuthorSummary {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  discord_linked?: boolean;
  discord_username?: string | null;
  is_2fa_enabled?: boolean;
  has_password?: boolean;
}

export interface UserUpdateRequest {
  display_name?: string | null;
  bio?: string | null;
  avatar_source?: AvatarSource;
  collections_visibility?: CollectionVisibility;
}

export interface AvatarUploadUrlRequest {
  mime_type: AvatarMimeType;
  size_bytes: number;
}

export interface AvatarPresignedTarget {
  url: string;
  method: 'PUT';
  headers: Record<string, string>;
}

export interface AvatarUploadUrlResponse {
  avatar_key: string;
  object_key: string;
  upload_url: string;
  expires_in: number;
  avatar_upload: AvatarPresignedTarget;
}

export interface AvatarConfirmRequest {
  avatar_key: string;
}

export interface AuthLoginResponse {
  access_token: string | null;
  token_type: 'bearer';
  expires_in: number;
  requires_2fa: boolean;
  challenge_token?: string | null;
  temp_2fa_token: string | null;
  user: User;
}

export interface AuthRefreshResponse {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  display_name: string;
  invite_code?: string | null;
}

export interface RegisterResponse {
  message: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
  remember_me?: boolean;
}

export interface ResetPasswordRequest {
  token: string;
  new_password: string;
}

export interface TwoFactorSetupResponse {
  otpauth_uri: string;
  manual_secret: string;
  secret: string;
  issuer: string;
}

export interface TwoFactorEnableRequest {
  code: string;
}

export interface TwoFactorEnableResponse {
  is_2fa_enabled: boolean;
  backup_codes: string[];
  message: string;
}

export interface TwoFactorDisableRequest {
  code: string;
  password?: string | null;
}

export interface TwoFactorVerifyLoginRequest {
  challenge_token: string;
  code: string;
}

export interface DiscordAuthUrlResponse {
  url: string;
  authorization_url: string;
  state: string;
  mode: DiscordAuthMode;
}

export interface DiscordCallbackRequest {
  code: string;
  state: string;
}

export interface DiscordCallbackResponse extends AuthLoginResponse {
  mode: DiscordAuthMode;
  linked: boolean;
  message?: string | null;
}

export interface ApiMessageResponse {
  message: string;
}

export interface DesktopAuthCodeResponse {
  code: string;
  expires_in: number;
}

export interface DesktopAuthExchangeRequest {
  code: string;
}

export interface DesktopAuthExchangeResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in: number;
  user: User;
}

export interface DesktopRefreshRequest {
  refresh_token: string;
}

export interface DesktopRefreshResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in: number;
}

export interface DesktopLogoutRequest {
  refresh_token: string;
}

// ============================================================================
// 4. Catálogo: Jogos e Tags
// ============================================================================

export interface Game {
  id: string;
  name: string;
  slug: string;
  cover_url?: string | null;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
}

// ============================================================================
// 5. Clipes e Fluxo de Upload via Presigned URL
// ============================================================================

export interface ClipTechnicalMetadata {
  codec?: string;
  container: 'mp4' | 'webm';
  width: number;
  height: number;
  resolution_label: string;
  fps?: number;
  bitrate_kbps?: number;
  audio_codec?: string;
  audio_channels?: number;
  aspect_ratio: string;
}

export interface PresignedUploadRequest {
  title: string;
  description?: string | null;
  game_id?: string | null;
  privacy: PrivacyLevel;
  tags: string[];
  video_mime_type: VideoMimeType;
  video_size_bytes: number;
  duration_seconds: number;
  thumbnail_mime_type?: ThumbnailMimeType | null;
  thumbnail_size_bytes?: number | null;
  technical_metadata: ClipTechnicalMetadata;
}

export interface PresignedPutTarget {
  url: string;
  method: 'PUT';
  headers: {
    'Content-Type': string;
    'Content-Length': string;
  };
}

export interface PresignedUploadResponse {
  clip_id: string;
  slug?: string;
  status: 'pending_upload';
  expires_in: number;
  video_upload: PresignedPutTarget;
  thumbnail_upload: PresignedPutTarget | null;
}

export interface ClipSummary {
  id: string;
  slug?: string;
  title: string;
  privacy: PrivacyLevel;
  video_url: string;
  thumbnail_url: string | null;
  file_size_bytes?: number | null;
  duration_seconds: number;
  technical_metadata?: ClipTechnicalMetadata | null;
  views_count: number;
  likes_count: number;
  favorites_count: number;
  is_liked?: boolean;
  is_favorited?: boolean;
  is_liked_by_me: boolean;
  is_favorited_by_me: boolean;
  is_top_highlight?: boolean;
  author: ClipAuthorSummary;
  game: Game | null;
  tags: string[];
  created_at: string;
}

export interface Clip extends ClipSummary {
  description: string | null;
  status: ClipStatus;
  file_size_bytes?: number | null;
  mime_type: VideoMimeType;
  video_width?: number | null;
  video_height?: number | null;
  technical_metadata?: ClipTechnicalMetadata | null;
  updated_at: string;
}

export interface ClipLikeResponse {
  clip_id: string;
  liked?: boolean;
  likes_count: number;
  is_liked_by_me: boolean;
}

export interface ClipFavoriteResponse {
  clip_id: string;
  favorited?: boolean;
  favorites_count: number;
  is_favorited_by_me: boolean;
}

export interface ClipViewResponse {
  clip_id: string;
  views_count: number;
}

export type WatermarkPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type WatermarkVariant = 'full' | 'icon';

export interface WatermarkDownloadOptions {
  position: WatermarkPosition;
  variant: WatermarkVariant;
  includeUsername: boolean;
}

export const DEFAULT_WATERMARK_DOWNLOAD_OPTIONS: Readonly<WatermarkDownloadOptions> = {
  position: 'bottom-left',
  variant: 'full',
  includeUsername: false,
};

export const TIMELINE_REACTION_EMOJIS = [
  '🔥',
  '💀',
  '😂',
  '🎯',
  '🤯',
  '👏',
  '👑',
  '😱',
  '😭',
  '💯',
] as const;

export type TimelineReactionEmoji = (typeof TIMELINE_REACTION_EMOJIS)[number];

export interface TimelineReactionItem {
  timestampSeconds: number;
  emoji: TimelineReactionEmoji;
  count: number;
  reactedByMe?: boolean;
}

export interface TimelineReactionsResponse {
  clipId?: string;
  reactions: TimelineReactionItem[];
}

export interface ToggleTimelineReactionRequest {
  timestampSeconds: number;
  emoji: TimelineReactionEmoji;
}

export interface ToggleTimelineReactionResponse {
  clipId?: string;
  timestampSeconds: number;
  emoji: TimelineReactionEmoji;
  reacted: boolean;
  count: number;
}

// ============================================================================
// 6. Coleções (Playlists)
// ============================================================================

export interface CollectionOwnerSummary {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string | null;
  discord_linked?: boolean;
  discord_username?: string | null;
}

export interface Collection {
  id: string;
  title: string;
  name?: string;
  description: string | null;
  privacy: CollectionPrivacy;
  effective_privacy?: CollectionVisibility;
  show_on_profile?: boolean;
  accent_color?: string | null;
  clips_count: number;
  cover_thumbnail_url?: string | null;
  preview_thumbnails?: string[];
  owner: CollectionOwnerSummary;
  created_at: string;
  updated_at: string;
}

export interface CollectionClipItem {
  position: number;
  added_at: string;
  clip: {
    id: string;
    slug?: string;
    title: string;
    video_url?: string;
    thumbnail_url: string | null;
    file_size_bytes?: number | null;
    duration_seconds: number;
    technical_metadata?: ClipTechnicalMetadata | null;
    views_count: number;
    likes_count: number;
    is_liked?: boolean;
    is_favorited?: boolean;
    is_liked_by_me?: boolean;
    is_favorited_by_me?: boolean;
    game?: Game | null;
  };
}

export interface CollectionDetail extends Collection {
  clips: CollectionClipItem[];
  page?: number;
  page_size?: number;
  total_pages?: number;
}

// ============================================================================
// 7. Amizades, Notificações e Convites
// ============================================================================

export interface FriendUser {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  discord_linked?: boolean;
  discord_username?: string | null;
}

export interface FriendItem {
  friendship_id: string;
  since: string;
  user: FriendUser;
}

export interface FriendRequest {
  friendship_id: string;
  direction: FriendRequestDirection;
  created_at: string;
  user: FriendUser;
}

export interface FriendRequestsResponse {
  received: FriendRequest[];
  sent: FriendRequest[];
}

export interface FriendshipActionResponse {
  friendship_id: string;
  status: 'pending' | 'accepted';
  auto_accepted?: boolean;
  message: string;
  user: FriendUser;
}

export interface UserSearchItem {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  discord_linked: boolean;
  discord_username: string | null;
  friendship_status: SearchFriendshipStatus;
  friendship_id: string | null;
}

export interface NotificationActor {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  entity_id: string;
  is_read: boolean;
  created_at: string;
  actor: NotificationActor;
}

export interface NotificationListResponse extends PaginatedResponse<NotificationItem> {
  unread_count: number;
}

export interface MarkAllNotificationsReadResponse {
  updated_count: number;
  message: string;
}

export interface MyInviteResponse {
  invite_code: string;
  invite_url: string;
}

export interface InvitePreview {
  invite_code: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  discord_username: string | null;
}

export interface InviteAcceptResponse {
  friendship_id: string;
  status: 'accepted';
  already_friends: boolean;
  message: string;
  inviter: FriendUser;
}

// ============================================================================
// 8. Denúncias de Clipes e Painel Administrativo (/api/v1/admin)
// ============================================================================

export type ClipReportReason =
  'spam' | 'harassment' | 'hate_speech' | 'inappropriate_content' | 'copyright' | 'other';

export type ClipReportStatus = 'pending' | 'resolved' | 'dismissed';

export type AdminReportStatusFilter = ClipReportStatus | 'all';

export type ClipReportAction = 'dismiss' | 'resolve_hide_clip' | 'resolve_delete_clip';

export interface CreateClipReportRequest {
  reason: ClipReportReason;
  description?: string | null;
}

export interface ClipReportResponse {
  id: string;
  clip_id: string | null;
  clip_title_snapshot: string;
  clip_slug_snapshot: string;
  reason: ClipReportReason;
  description: string | null;
  status: ClipReportStatus;
  created_at: string;
  message?: string;
}

export interface AdminUsersOverview {
  total: number;
  active: number;
  suspended: number;
  verified: number;
  with_2fa: number;
  with_discord: number;
  new_last_24h: number;
}

export interface AdminClipsOverview {
  total: number;
  ready: number;
  pending_upload: number;
  failed: number;
  new_last_24h: number;
  total_storage_bytes: number;
}

export interface AdminModerationOverview {
  pending_reports_count: number;
}

export interface AdminSystemOverview {
  api_status: 'ok' | 'degraded';
  database: 'connected' | 'disconnected';
}

export interface AdminOverviewResponse {
  users: AdminUsersOverview;
  clips: AdminClipsOverview;
  moderation: AdminModerationOverview;
  system: AdminSystemOverview;
}

export interface AdminAnalyticsSummary {
  new_users: number;
  new_clips: number;
  total_views: number;
  total_likes: number;
  total_favorites: number;
  avg_retention_pct: number;
  completion_rate_pct: number;
}

export interface AdminDailySeriesPoint {
  date: string;
  new_users: number;
  new_clips: number;
  views: number;
}

export interface AdminGameAnalyticsItem {
  game_id: string | null;
  game_name: string;
  clips_count: number;
  total_views: number;
  avg_retention_pct: number;
}

export interface AdminTopCreatorItem {
  user_id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  clips_count: number;
  total_views: number;
  total_likes: number;
}

export interface AdminAnalyticsResponse {
  period: '7d' | '30d' | '90d' | 'all';
  summary: AdminAnalyticsSummary;
  daily_series: AdminDailySeriesPoint[];
  by_game: AdminGameAnalyticsItem[];
  top_creators: AdminTopCreatorItem[];
}

export interface AdminUserBrief {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
}

export interface AdminReportClipSummary {
  id: string;
  slug: string;
  title: string;
  video_url: string;
  thumbnail_url: string | null;
  privacy: PrivacyLevel;
  author: AdminUserBrief;
}

export interface AdminReportItem {
  id: string;
  clip_id: string | null;
  clip_title_snapshot: string;
  clip_slug_snapshot: string;
  reason: ClipReportReason;
  description: string | null;
  status: ClipReportStatus;
  resolution_note: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  clip: AdminReportClipSummary | null;
  reporter: AdminUserBrief;
  reviewed_by: AdminUserBrief | null;
}

export interface ResolveAdminReportRequest {
  action: ClipReportAction;
  resolution_note?: string | null;
}

export interface AdminClipItem {
  id: string;
  slug: string;
  title: string;
  status: ClipStatus;
  privacy: PrivacyLevel;
  video_url: string;
  thumbnail_url: string | null;
  file_size_bytes: number;
  duration_seconds: number;
  views_count: number;
  likes_count: number;
  favorites_count: number;
  pending_reports_count: number;
  author: AdminUserBrief;
  game: Game | null;
  created_at: string;
  updated_at: string;
}

export interface AdminUserItem {
  id: string;
  username: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  is_active: boolean;
  is_email_verified: boolean;
  is_2fa_enabled: boolean;
  is_admin: boolean;
  discord_linked: boolean;
  discord_username: string | null;
  clips_count: number;
  reports_count: number;
  created_at: string;
}

export interface UpdateAdminClipPrivacyRequest {
  privacy: PrivacyLevel;
}

export interface UpdateAdminUserStatusRequest {
  is_active: boolean;
}

export type AdminUserReportDirection = 'received' | 'made';

export interface AdminUserMetricsResponse {
  user_id?: string;
  username?: string;
  clips_count?: number;
  ready_clips_count?: number;
  total_views?: number;
  total_likes?: number;
  total_favorites?: number;
  collections_count?: number;
  friends_count?: number;
  total_storage_bytes?: number;
  reports_made_count: number;
  reports_received_count: number;
  reports_received_pending_count: number;
}

export interface AdminUserReportItem {
  id: string;
  clip_id: string | null;
  clip_title_snapshot: string;
  clip_slug_snapshot: string;
  reason: ClipReportReason;
  description: string | null;
  status: ClipReportStatus;
  resolution_note?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at?: string;
  clip?: AdminReportClipSummary | null;
  reporter?: AdminUserBrief | null;
  clip_author?: AdminUserBrief | null;
  reviewed_by?: AdminUserBrief | null;
}

export interface AdminStepUpRequest {
  code: string;
}

export interface AdminStepUpResponse {
  stepUpToken: string;
  expiresInSeconds: number;
  expiresAt: string;
}
