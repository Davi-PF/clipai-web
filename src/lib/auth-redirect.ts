export const PENDING_AUTH_REDIRECT_KEY = 'clipai_post_login_redirect';
export const MIN_DESKTOP_STATE_LENGTH = 8;
export const MAX_DESKTOP_STATE_LENGTH = 256;

type SearchParamLike = string | Pick<URLSearchParams, 'get'> | null | undefined;

function hasControlChar(value: string): boolean {
  for (let idx = 0; idx < value.length; idx += 1) {
    const code = value.charCodeAt(idx);
    if (code < 32 || code === 127) {
      return true;
    }
  }
  return false;
}

export function isValidDesktopState(value: string | null | undefined): value is string {
  if (!value) {
    return false;
  }
  const trimmed = value.trim();
  if (trimmed.length < MIN_DESKTOP_STATE_LENGTH || trimmed.length > MAX_DESKTOP_STATE_LENGTH) {
    return false;
  }
  return !/\s/.test(trimmed) && !hasControlChar(trimmed);
}

export function sanitizeInternalRedirect(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    hasControlChar(trimmed)
  ) {
    return null;
  }

  try {
    const parsed = new URL(trimmed, 'https://clipai.local');
    if (
      parsed.origin !== 'https://clipai.local' ||
      !parsed.pathname.startsWith('/') ||
      parsed.pathname.startsWith('//') ||
      parsed.pathname === '/login'
    ) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

function readParamCandidate(source: SearchParamLike): string | null {
  if (!source) {
    return null;
  }
  if (typeof source === 'string') {
    const params = new URLSearchParams(source);
    return params.get('redirect') ?? params.get('next');
  }
  return source.get('redirect') ?? source.get('next');
}

export function getRedirectFromSearch(search?: SearchParamLike): string | null {
  const fromArg = sanitizeInternalRedirect(readParamCandidate(search));
  if (fromArg) {
    return fromArg;
  }
  if (typeof window !== 'undefined' && window.location.search) {
    return sanitizeInternalRedirect(readParamCandidate(window.location.search));
  }
  return null;
}

export function savePendingAuthRedirect(path: string | null | undefined): string | null {
  const safePath = sanitizeInternalRedirect(path);
  if (!safePath || typeof window === 'undefined') {
    return null;
  }
  try {
    window.sessionStorage.setItem(PENDING_AUTH_REDIRECT_KEY, safePath);
  } catch {
    // Ignore storage quota or restricted context errors
  }
  return safePath;
}

export function getPendingAuthRedirect(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return sanitizeInternalRedirect(window.sessionStorage.getItem(PENDING_AUTH_REDIRECT_KEY));
  } catch {
    return null;
  }
}

export function clearPendingAuthRedirect(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.removeItem(PENDING_AUTH_REDIRECT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function consumePostLoginRedirect(
  search?: SearchParamLike,
  fallback = '/dashboard',
): string {
  const fromUrl = getRedirectFromSearch(search);
  const fromStorage = getPendingAuthRedirect();
  if (fromStorage) {
    clearPendingAuthRedirect();
  }
  return fromUrl ?? fromStorage ?? fallback;
}

export function buildDesktopCallbackUrl(code: string, state: string): string {
  return `clipai://auth/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
}

export function launchDesktopDeepLink(url: string): void {
  if (typeof window === 'undefined' || !url.startsWith('clipai://auth/callback?')) {
    return;
  }
  window.location.assign(url);
}
