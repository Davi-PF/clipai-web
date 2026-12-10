import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADMIN_STEP_UP_HEADER,
  ApiClientError,
  apiClient,
  clearAccessToken,
  clearAdminStepUpSession,
  getAccessToken,
  getAdminStepUpToken,
  getApiBaseUrl,
  isApiErrorPayload,
  resolveApiUrl,
  setAccessToken,
  setAdminStepUpRequiredHandler,
  setAdminStepUpSession,
  setUnauthorizedHandler,
} from '@/lib/api-client';

describe('api-client', () => {
  const originalEnv = process.env.NEXT_PUBLIC_API_URL;
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    clearAccessToken();
    process.env.NEXT_PUBLIC_API_URL = 'http://localhost:8000/api/v1';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    clearAdminStepUpSession();
    setUnauthorizedHandler(null);
    setAdminStepUpRequiredHandler(null);
    process.env.NEXT_PUBLIC_API_URL = originalEnv;
  });

  it('manages the access token strictly in memory', () => {
    expect(getAccessToken()).toBeNull();
    setAccessToken('jwt_token_123');
    expect(getAccessToken()).toBe('jwt_token_123');
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
  });

  it('resolves relative paths and avoids duplicating /api/v1', () => {
    expect(getApiBaseUrl()).toBe('http://localhost:8000/api/v1');
    expect(resolveApiUrl('/health')).toBe('http://localhost:8000/api/v1/health');
    expect(resolveApiUrl('clips')).toBe('http://localhost:8000/api/v1/clips');
    expect(resolveApiUrl('/api/v1/health')).toBe('http://localhost:8000/api/v1/health');
    expect(resolveApiUrl('https://r2.cloudflarestorage.com/presigned')).toBe(
      'https://r2.cloudflarestorage.com/presigned',
    );
  });

  it('validates ApiError payloads with type guard', () => {
    expect(
      isApiErrorPayload({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'E-mail ou senha incorretos.',
          request_id: 'req_1',
        },
      }),
    ).toBe(true);

    expect(isApiErrorPayload(null)).toBe(false);
    expect(isApiErrorPayload({ error: 'invalid' })).toBe(false);
    expect(isApiErrorPayload({ detail: 'not matching contract' })).toBe(false);
  });

  it('sends credentials: include and Bearer token when authenticated', async () => {
    setAccessToken('valid_access_token');
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ status: 'ok', version: '1.0.0', database: 'connected' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const result = await apiClient.get<{ status: string }>('/health');
    expect(result.status).toBe('ok');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toBe('http://localhost:8000/api/v1/health');
    expect(calledInit.credentials).toBe('include');
    const headers = calledInit.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer valid_access_token');
  });

  it('supports POST, PATCH and DELETE (204 No Content)', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'clip_1' }), { status: 201 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'clip_1', title: 'Novo' }), { status: 200 }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const created = await apiClient.post<{ id: string }>('/clips', { title: 'Clutch' });
    expect(created.id).toBe('clip_1');

    const updated = await apiClient.patch<{ title: string }>('/clips/clip_1', { title: 'Novo' });
    expect(updated.title).toBe('Novo');

    const deleted = await apiClient.delete<void>('/clips/clip_1');
    expect(deleted).toBeUndefined();
  });

  it('parses standardized ApiError responses into ApiClientError with PT-BR messages', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: 'FILE_TOO_LARGE',
            message: 'O tamanho do arquivo excede o limite máximo permitido.',
            details: [{ field: 'video_size_bytes', message: 'Máximo 100 MB.' }],
            request_id: 'req_99',
          },
        }),
        { status: 413 },
      ),
    );

    await expect(apiClient.post('/clips/upload-url', {})).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 413,
      code: 'FILE_TOO_LARGE',
      message: 'O tamanho do arquivo excede o limite máximo permitido.',
      requestId: 'req_99',
    });
  });

  it('handles network errors and non-JSON error responses gracefully', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(apiClient.get('/health')).rejects.toMatchObject({
      status: 0,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Falha de conexão com a API do CLIPAÍ. Verifique se o servidor está ativo.',
    });

    fetchMock.mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }));

    await expect(apiClient.get('/health')).rejects.toBeInstanceOf(ApiClientError);
  });

  it('executes single-flight token refresh on 401 TOKEN_EXPIRED and retries original request', async () => {
    setAccessToken('expired_token');

    fetchMock
      // 1. Original request fails with 401 TOKEN_EXPIRED
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'TOKEN_EXPIRED',
              message: 'Sua sessão expirou. Faça login novamente.',
              request_id: 'req_exp',
            },
          }),
          { status: 401 },
        ),
      )
      // 2. Refresh endpoint succeeds
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: 'fresh_token_456',
            token_type: 'bearer',
            expires_in: 900,
          }),
          { status: 200 },
        ),
      )
      // 3. Retried request succeeds
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'user_1', username: 'fallen_br' }), { status: 200 }),
      );

    const user = await apiClient.get<{ username: string }>('/users/me');
    expect(user.username).toBe('fallen_br');
    expect(getAccessToken()).toBe('fresh_token_456');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('clears token, calls unauthorized handler and throws when refresh token rotation fails', async () => {
    setAccessToken('expired_token');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'TOKEN_EXPIRED',
              message: 'Sua sessão expirou. Faça login novamente.',
              request_id: 'req_exp_2',
            },
          }),
          { status: 401 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'INVALID_TOKEN',
              message: 'Token de autenticação inválido ou revogado.',
              request_id: 'req_revoked',
            },
          }),
          { status: 401 },
        ),
      );

    await expect(apiClient.get('/users/me')).rejects.toMatchObject({
      status: 401,
      code: 'TOKEN_EXPIRED',
    });
    expect(getAccessToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('deduplicates concurrent refresh requests when multiple calls receive 401 simultaneously', async () => {
    setAccessToken('stale_token');

    let refreshCallCount = 0;
    fetchMock.mockImplementation(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) {
        refreshCallCount += 1;
        return new Response(
          JSON.stringify({
            access_token: 'deduped_fresh_token',
            token_type: 'bearer',
            expires_in: 900,
          }),
          { status: 200 },
        );
      }

      const authHeader = (init?.headers as Headers).get('Authorization');
      if (authHeader === 'Bearer stale_token') {
        return new Response(
          JSON.stringify({
            error: {
              code: 'TOKEN_EXPIRED',
              message: 'Sua sessão expirou. Faça login novamente.',
              request_id: 'req_concurrent',
            },
          }),
          { status: 401 },
        );
      }

      return new Response(JSON.stringify({ ok: true, path: url }), { status: 200 });
    });

    const [r1, r2, r3] = await Promise.all([
      apiClient.get<{ ok: boolean }>('/users/me'),
      apiClient.get<{ ok: boolean }>('/clips'),
      apiClient.get<{ ok: boolean }>('/users/me/favorites'),
    ]);

    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(r3.ok).toBe(true);
    expect(refreshCallCount).toBe(1);
    expect(getAccessToken()).toBe('deduped_fresh_token');
  });

  it('does not attempt token refresh on non-refreshable auth endpoints', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'E-mail ou senha incorretos.',
            request_id: 'req_login_err',
          },
        }),
        { status: 401 },
      ),
    );

    await expect(
      apiClient.post('/api/v1/auth/login', { email: 'a@b.com', password: 'wrong' }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('attaches X-Admin-Step-Up header on protected /api/v1/admin/* requests and clears session on 403 ADMIN_STEP_UP_REQUIRED', async () => {
    setAccessToken('admin_access_jwt');
    setAdminStepUpSession('step_up_jwt_active', Date.now() + 30_000);
    expect(getAdminStepUpToken()).toBe('step_up_jwt_active');

    const onStepUpRequired = vi.fn();
    setAdminStepUpRequiredHandler(onStepUpRequired);

    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'ADMIN_STEP_UP_REQUIRED',
              message: 'Sessão administrativa expirada.',
              request_id: 'req_step_up_403',
            },
          }),
          { status: 403 },
        ),
      );

    await apiClient.get('/api/v1/admin/overview');
    const overviewHeaders = (fetchMock.mock.calls[0]?.[1] as RequestInit).headers as Headers;
    expect(overviewHeaders.get(ADMIN_STEP_UP_HEADER)).toBe('step_up_jwt_active');

    await apiClient.post('/api/v1/admin/step-up', { code: '123456' });
    const stepUpHeaders = (fetchMock.mock.calls[1]?.[1] as RequestInit).headers as Headers;
    expect(stepUpHeaders.get(ADMIN_STEP_UP_HEADER)).toBeNull();

    await apiClient.get('/api/v1/clips');
    const clipsHeaders = (fetchMock.mock.calls[2]?.[1] as RequestInit).headers as Headers;
    expect(clipsHeaders.get(ADMIN_STEP_UP_HEADER)).toBeNull();

    await expect(apiClient.get('/api/v1/admin/users')).rejects.toMatchObject({
      status: 403,
      code: 'ADMIN_STEP_UP_REQUIRED',
    });

    expect(getAdminStepUpToken()).toBeNull();
    expect(onStepUpRequired).toHaveBeenCalledWith('Sessão administrativa expirada.');
  });

  it('expires in-memory step-up tokens automatically and clears them when access token is cleared', () => {
    setAdminStepUpSession('expired_step_up', Date.now() - 1_000);
    expect(getAdminStepUpToken()).toBeNull();

    setAccessToken('active_access');
    setAdminStepUpSession('fresh_step_up', Date.now() + 30_000);
    expect(getAdminStepUpToken()).toBe('fresh_step_up');

    clearAccessToken();
    expect(getAdminStepUpToken()).toBeNull();
  });
});
