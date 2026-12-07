import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateMetadata, viewport } from '@/app/c/[slug]/page';

describe('Clip Share Page (/c/[slug]) OpenGraph Metadata & Viewport', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exports themeColor #2EB886 on viewport for Discord embed accent', () => {
    expect(viewport.themeColor).toBe('#2EB886');
  });

  it('generates video.other OpenGraph metadata for horizontal 16:9 public clip', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'clip-1',
          slug: 'clutch-mirage',
          title: 'Clutch 1v4 de AWP na Mirage',
          privacy: 'public',
          video_url: 'https://cdn.clipai.com.br/clips/u1/c1/video.mp4',
          thumbnail_url: 'https://cdn.clipai.com.br/clips/u1/c1/thumb.webp',
          video_width: 1920,
          video_height: 1080,
          duration_seconds: 34.5,
          author: {
            id: 'u1',
            username: 'fallen_br',
            display_name: 'FalleN',
            avatar_url: null,
          },
          game: {
            id: 'g1',
            name: 'CS2',
            slug: 'cs2',
          },
        }),
        { status: 200 },
      ),
    );

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'clutch-mirage' }),
    });

    expect(metadata.title).toBe('Clutch 1v4 de AWP na Mirage — CLIPAÍ');
    expect(metadata.description).toBe('CS2 • Clipe de FalleN no CLIPAÍ');

    const og = metadata.openGraph as
      | {
          type?: string;
          siteName?: string;
          title?: string;
          description?: string;
          images?: Array<{ url: string; width?: number; height?: number; alt?: string }>;
          videos?: Array<{
            url: string;
            secureUrl?: string;
            type?: string;
            width?: number;
            height?: number;
          }>;
        }
      | undefined;

    expect(og?.type).toBe('video.other');
    expect(og?.siteName).toBe('CLIPAÍ');
    expect(og?.title).toBe('Clutch 1v4 de AWP na Mirage');
    expect(og?.description).toBe('CS2 • Clipe de FalleN no CLIPAÍ');
    expect(og?.images?.[0]).toEqual({
      url: 'https://cdn.clipai.com.br/clips/u1/c1/thumb.webp',
      width: 1920,
      height: 1080,
      alt: 'Clutch 1v4 de AWP na Mirage',
    });
    expect(og?.videos?.[0]).toEqual({
      url: 'https://cdn.clipai.com.br/clips/u1/c1/video.mp4',
      secureUrl: 'https://cdn.clipai.com.br/clips/u1/c1/video.mp4',
      type: 'video/mp4',
      width: 1920,
      height: 1080,
    });

    const twitter = metadata.twitter as
      { card?: string; title?: string; description?: string; images?: string[] } | undefined;
    expect(twitter?.card).toBe('summary_large_image');
    expect(twitter?.title).toBe('Clutch 1v4 de AWP na Mirage');
    expect(twitter?.description).toBe('CS2 • Clipe de FalleN no CLIPAÍ');
    expect(twitter?.images).toEqual(['https://cdn.clipai.com.br/clips/u1/c1/thumb.webp']);
  });

  it('preserves vertical 9:16 portrait dimensions (1080x1920) and fallbacks for game/author', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'clip-vertical',
          slug: 'shorts-clip',
          title: 'Flick Vertical Insano',
          privacy: 'unlisted',
          video_url: 'https://cdn.clipai.com.br/clips/u1/c2/vertical.mp4',
          thumbnail_url: 'https://cdn.clipai.com.br/clips/u1/c2/vertical.webp',
          video_width: 1080,
          video_height: 1920,
          duration_seconds: 15,
          author: {
            id: 'u1',
            username: 'aspas_br',
            display_name: '',
            avatar_url: null,
          },
          game: null,
        }),
        { status: 200 },
      ),
    );

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'shorts-clip' }),
    });

    expect(metadata.description).toBe('Jogada • Clipe de aspas_br no CLIPAÍ');
    const og = metadata.openGraph as
      | {
          images?: Array<{ url: string; width?: number; height?: number }>;
          videos?: Array<{ url: string; width?: number; height?: number }>;
        }
      | undefined;
    expect(og?.videos?.[0]?.width).toBe(1080);
    expect(og?.videos?.[0]?.height).toBe(1920);
    expect(og?.images?.[0]?.width).toBe(1080);
    expect(og?.images?.[0]?.height).toBe(1920);
  });

  it('falls back to 1280x720 when video dimensions are missing and omits images when thumbnail is null', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'clip-nodims',
          slug: 'no-dims',
          title: 'Clipe Sem Dimensões',
          privacy: 'public',
          video_url: 'https://cdn.clipai.com.br/clips/u1/c3/video.mp4',
          thumbnail_url: null,
          video_width: null,
          video_height: null,
          duration_seconds: 20,
          author: {
            id: 'u1',
            username: 'coldzera',
            display_name: 'Marcelo David',
            avatar_url: null,
          },
          game: { id: 'g1', name: 'Valorant', slug: 'valorant' },
        }),
        { status: 200 },
      ),
    );

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'no-dims' }),
    });

    const og = metadata.openGraph as
      | {
          images?: unknown[];
          videos?: Array<{ width?: number; height?: number }>;
        }
      | undefined;
    expect(og?.videos?.[0]?.width).toBe(1280);
    expect(og?.videos?.[0]?.height).toBe(720);
    expect(og?.images).toBeUndefined();
  });

  it('returns safe generic metadata without og:video on 401, 403, 404 or network failure', async () => {
    for (const status of [401, 403, 404]) {
      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({}), { status }));

      const metadata = await generateMetadata({
        params: Promise.resolve({ slug: `restricted-${status}` }),
      });

      expect(metadata.title).toBe('Clipe — CLIPAÍ');
      const og = metadata.openGraph as { type?: string; videos?: unknown[] } | undefined;
      expect(og?.type).toBe('website');
      expect(og?.videos).toBeUndefined();
    }

    fetchMock.mockRejectedValueOnce(new Error('Network timeout'));
    const errorMetadata = await generateMetadata({
      params: Promise.resolve({ slug: 'timeout-clip' }),
    });
    const errorOg = errorMetadata.openGraph as { videos?: unknown[] } | undefined;
    expect(errorMetadata.title).toBe('Clipe — CLIPAÍ');
    expect(errorOg?.videos).toBeUndefined();
  });
});
