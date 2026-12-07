import type { Metadata, Viewport } from 'next';
import { ClipDetailView } from '@/components/player/ClipDetailView';
import { resolveApiUrl } from '@/lib/api-client';
import type { Clip } from '@/types/clip';

const DEFAULT_VIDEO_WIDTH = 1280;
const DEFAULT_VIDEO_HEIGHT = 720;
const METADATA_FETCH_TIMEOUT_MS = 5000;

export const viewport: Viewport = {
  themeColor: '#2EB886',
};

const FALLBACK_CLIP_METADATA: Metadata = {
  title: 'Clipe — CLIPAÍ',
  description: 'Assista e compartilhe clipes de jogadas no CLIPAÍ.',
  openGraph: {
    type: 'website',
    siteName: 'CLIPAÍ',
    title: 'CLIPAÍ — Clipes de Jogadas',
    description: 'Assista e compartilhe clipes de jogadas no CLIPAÍ.',
  },
  twitter: {
    card: 'summary',
    title: 'CLIPAÍ — Clipes de Jogadas',
    description: 'Assista e compartilhe clipes de jogadas no CLIPAÍ.',
  },
};

function resolveVideoDimensions(clip: Pick<Clip, 'video_width' | 'video_height'>): {
  width: number;
  height: number;
} {
  if (
    typeof clip.video_width === 'number' &&
    Number.isFinite(clip.video_width) &&
    clip.video_width > 0 &&
    typeof clip.video_height === 'number' &&
    Number.isFinite(clip.video_height) &&
    clip.video_height > 0
  ) {
    return {
      width: Math.round(clip.video_width),
      height: Math.round(clip.video_height),
    };
  }
  return {
    width: DEFAULT_VIDEO_WIDTH,
    height: DEFAULT_VIDEO_HEIGHT,
  };
}

function isPubliclyShareableClip(payload: unknown): payload is Clip {
  if (typeof payload !== 'object' || payload === null) {
    return false;
  }
  const candidate = payload as Partial<Clip>;
  return (
    typeof candidate.title === 'string' &&
    candidate.title.trim().length > 0 &&
    typeof candidate.video_url === 'string' &&
    candidate.video_url.trim().length > 0 &&
    candidate.privacy !== 'friends'
  );
}

async function fetchClipForMetadata(slug: string): Promise<Clip | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, METADATA_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(resolveApiUrl(`/api/v1/clips/${encodeURIComponent(slug)}`), {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data: unknown = await response.json();
    return isPubliclyShareableClip(data) ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function generateMetadata({
  params,
}: Readonly<{
  params: Promise<{ slug: string }>;
}>): Promise<Metadata> {
  const { slug } = await params;
  const clip = await fetchClipForMetadata(slug);

  if (!clip) {
    return FALLBACK_CLIP_METADATA;
  }

  const gameName = clip.game?.name?.trim() || 'Jogada';
  const authorName = clip.author?.display_name?.trim() || clip.author?.username || 'Jogador';
  const description = `${gameName} • Clipe de ${authorName} no CLIPAÍ`;
  const { width, height } = resolveVideoDimensions(clip);

  return {
    title: `${clip.title} — CLIPAÍ`,
    description,
    openGraph: {
      type: 'video.other',
      siteName: 'CLIPAÍ',
      title: clip.title,
      description,
      ...(clip.thumbnail_url
        ? {
            images: [
              {
                url: clip.thumbnail_url,
                width,
                height,
                alt: clip.title,
              },
            ],
          }
        : {}),
      videos: [
        {
          url: clip.video_url,
          secureUrl: clip.video_url,
          type: 'video/mp4',
          width,
          height,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: clip.title,
      description,
      ...(clip.thumbnail_url ? { images: [clip.thumbnail_url] } : {}),
    },
  };
}

export default async function ClipSharePage({
  params,
}: Readonly<{
  params: Promise<{ slug: string }>;
}>) {
  const { slug } = await params;
  return <ClipDetailView slug={slug} />;
}
