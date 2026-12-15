import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken, setAccessToken } from '@/lib/api-client';
import {
  buildClipDownloadFilename,
  clipsService,
  downloadWatermarkedClip,
  fetchClipTimelineReactions,
  toggleClipTimelineReaction,
} from '@/services/clips-service';

describe('clips-service', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    clearAccessToken();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
  });

  it('lists games and tags with query parameters', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [{ id: 'g1', name: 'Counter-Strike 2', slug: 'counter-strike-2' }],
            page: 1,
            page_size: 20,
            total: 1,
            total_pages: 1,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [{ id: 't1', name: 'clutch', slug: 'clutch' }] }), {
          status: 200,
        }),
      );

    const gamesRes = await clipsService.listGames({ q: 'Counter', page_size: 20 });
    expect(gamesRes.items[0]?.slug).toBe('counter-strike-2');

    const tagsRes = await clipsService.listTags({ q: 'cl', limit: 10 });
    expect(tagsRes.items[0]?.slug).toBe('clutch');
  });

  it('requests presigned URLs, confirms upload and manages clip CRUD', async () => {
    setAccessToken('jwt_user');

    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            clip_id: 'clip-1',
            status: 'pending_upload',
            expires_in: 900,
            video_upload: {
              url: 'https://r2.example.com/v',
              method: 'PUT',
              headers: { 'Content-Type': 'video/mp4', 'Content-Length': '1000' },
            },
            thumbnail_upload: {
              url: 'https://r2.example.com/t',
              method: 'PUT',
              headers: { 'Content-Type': 'image/webp', 'Content-Length': '200' },
            },
          }),
          { status: 201 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'clip-1', status: 'ready', title: 'Ace' }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [{ id: 'clip-1', title: 'Ace' }],
            page: 1,
            page_size: 20,
            total: 1,
            total_pages: 1,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'clip-1', title: 'Ace' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'clip-1', title: 'Ace Editado' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ clip_id: 'clip-1', views_count: 10 }), { status: 200 }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const uploadRes = await clipsService.requestUploadUrl({
      title: 'Ace',
      game_id: 'g1',
      privacy: 'public',
      tags: ['ace'],
      video_mime_type: 'video/mp4',
      video_size_bytes: 1000,
      duration_seconds: 15,
      thumbnail_mime_type: 'image/webp',
      thumbnail_size_bytes: 200,
      technical_metadata: {
        container: 'mp4',
        width: 1920,
        height: 1080,
        resolution_label: '1080p',
        aspect_ratio: '16:9',
      },
    });
    expect(uploadRes.clip_id).toBe('clip-1');

    const confirmed = await clipsService.confirmUpload('clip-1');
    expect(confirmed.status).toBe('ready');

    const listed = await clipsService.listClips({ q: 'Ace', game_id: 'g1' });
    expect(listed.items).toHaveLength(1);

    const fetched = await clipsService.getClipBySlug('clip-1');
    expect(fetched.title).toBe('Ace');

    const updated = await clipsService.updateClip('clip-1', { title: 'Ace Editado' });
    expect(updated.title).toBe('Ace Editado');

    const view = await clipsService.registerView('clip-1');
    expect(view.views_count).toBe(10);

    await expect(clipsService.deleteClip('clip-1')).resolves.toBeUndefined();

    await expect(clipsService.cancelUpload('clip-1')).resolves.toBeUndefined();
    const lastCall = fetchMock.mock.calls.at(-1);
    expect(String(lastCall?.[0])).toContain('/clips/clip-1/cancel-upload');
    expect((lastCall?.[1] as RequestInit | undefined)?.method).toBe('POST');
    expect((lastCall?.[1] as RequestInit | undefined)?.keepalive).toBe(true);

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          items: [{ id: 'clip-2', title: 'Privado' }],
          page: 1,
          page_size: 20,
          total: 1,
          total_pages: 1,
        }),
        { status: 200 },
      ),
    );
    const userClips = await clipsService.listUserClips('fallen_br', { privacy: 'unlisted' });
    expect(userClips.items[0]?.id).toBe('clip-2');

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ items: [], page: 1, page_size: 4, total: 0, total_pages: 1 }), {
        status: 200,
      }),
    );
    await clipsService.listClips({ sort: 'most_viewed', period: '7d', page: 1, page_size: 4 });
    const lastUrl = String(fetchMock.mock.calls.at(-1)?.[0]);
    expect(lastUrl).toContain('sort=most_viewed');
    expect(lastUrl).toContain('period=7d');
  });

  it('fetches and toggles clip timeline reactions normalizing camelCase and snake_case payloads', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            clip_id: 'clip-77',
            reactions: [
              { timestamp_seconds: 12, emoji: '🔥', count: 5, reacted_by_me: true },
              { timestampSeconds: 24, emoji: '🤯', count: 2, reactedByMe: false },
              { timestampSeconds: 28, emoji: '💯', count: 1, reactedByMe: false },
              { timestampSeconds: 30, emoji: 'invalid', count: 1 },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            clipId: 'clip-77',
            timestampSeconds: 12,
            emoji: '🤯',
            reacted: true,
            count: 3,
          }),
          { status: 200 },
        ),
      );

    const fetched = await fetchClipTimelineReactions('clip-77');
    expect(fetched.clipId).toBe('clip-77');
    expect(fetched.reactions).toEqual([
      { timestampSeconds: 12, emoji: '🔥', count: 5, reactedByMe: true },
      { timestampSeconds: 24, emoji: '🤯', count: 2, reactedByMe: false },
      { timestampSeconds: 28, emoji: '💯', count: 1, reactedByMe: false },
    ]);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/clips/clip-77/timeline-reactions');

    const toggled = await toggleClipTimelineReaction('clip-77', {
      timestampSeconds: 12.9,
      emoji: '🤯',
    });
    expect(toggled).toEqual({
      clipId: 'clip-77',
      timestampSeconds: 12,
      emoji: '🤯',
      reacted: true,
      count: 3,
    });
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ timestampSeconds: 12, emoji: '🤯' }),
    });
  });

  it('downloads watermarked MP4 blob from /clips/{clipId}/download with Authorization header and revokes object URL', async () => {
    setAccessToken('jwt_download_token');
    const mp4Blob = new Blob(['fake-mp4-binary'], { type: 'video/mp4' });
    fetchMock.mockResolvedValueOnce(
      new Response(mp4Blob, {
        status: 200,
        headers: { 'Content-Type': 'video/mp4' },
      }),
    );

    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:https://clipai.com.br/watermarked-123');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    const filename = await downloadWatermarkedClip('clip-77', 'ace-ascent', {
      position: 'top-left',
      variant: 'icon',
      includeUsername: true,
    });

    expect(filename).toBe('clipai-ace-ascent.mp4');
    expect(buildClipDownloadFilename('  !!!  ')).toBe('clipai-clip.mp4');

    const [requestedUrl, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(requestedUrl).toContain(
      '/clips/clip-77/download?position=top-left&variant=icon&include_username=true',
    );
    const headers = new Headers(requestInit.headers);
    expect(headers.get('Authorization')).toBe('Bearer jwt_download_token');
    expect(headers.get('Accept')).toContain('video/mp4');

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    const passedBlob = createObjectUrlSpy.mock.calls[0]?.[0] as Blob | undefined;
    expect(passedBlob).toBeDefined();
    expect(Object.prototype.toString.call(passedBlob)).toBe('[object Blob]');
    expect(passedBlob?.type).toBe('video/mp4');
    expect(passedBlob?.size).toBe(13);
    expect(typeof passedBlob?.slice).toBe('function');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:https://clipai.com.br/watermarked-123');
  });
});
