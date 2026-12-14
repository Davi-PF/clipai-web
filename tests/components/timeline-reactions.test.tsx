import { createRef } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeroPlayerBento } from '@/components/dashboard/HeroPlayerBento';
import { ToastViewport } from '@/components/ui/Toast';
import { ToastProvider } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { clipsService } from '@/services/clips-service';
import { TIMELINE_REACTION_EMOJIS, type TimelineReactionsResponse } from '@/types/api';
import type { ClipSummary } from '@/types/clip';

const mockAuthState = {
  isAuthenticated: true,
};

vi.mock('@/contexts/auth-context', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/contexts/auth-context')>();
  return {
    ...actual,
    useOptionalAuth: () => ({
      isAuthenticated: mockAuthState.isAuthenticated,
      user: mockAuthState.isAuthenticated
        ? {
            id: 'user-1',
            username: 'lgods',
            email: 'lgods@clipai.com.br',
            display_name: 'Lgods',
            avatar_url: null,
            is_email_verified: true,
            is_2fa_enabled: false,
          }
        : null,
      isLoading: false,
    }),
  };
});

const SAMPLE_CLIP: ClipSummary = {
  id: 'clip-react-1',
  slug: 'clutch-mirage',
  title: 'Clutch Mirage',
  privacy: 'public',
  video_url: 'https://cdn.clipai.com.br/clutch.mp4',
  thumbnail_url: 'https://cdn.clipai.com.br/thumb.webp',
  duration_seconds: 40,
  views_count: 140,
  likes_count: 18,
  favorites_count: 5,
  is_liked: false,
  is_favorited: false,
  is_liked_by_me: false,
  is_favorited_by_me: false,
  author: {
    id: 'user-1',
    username: 'lgods',
    display_name: 'Lgods',
    avatar_url: null,
    discord_linked: true,
    discord_username: 'lgods#0001',
  },
  game: {
    id: 'game-val',
    name: 'VALORANT',
    slug: 'valorant',
  },
  tags: ['clutch'],
  created_at: '2026-12-10T20:00:00Z',
};

function renderHeroPlayer(clip: ClipSummary = SAMPLE_CLIP) {
  const cutoutRef = createRef<HTMLDivElement | null>();
  return render(
    <ToastProvider>
      <HeroPlayerBento
        clip={clip}
        isLoading={false}
        isSidebarCollapsed={false}
        isLikePending={false}
        isFavoritePending={false}
        onToggleSidebar={vi.fn()}
        onPlayStart={vi.fn()}
        onToggleLike={vi.fn()}
        onToggleFavorite={vi.fn()}
        onOpenSaveCollection={vi.fn()}
        onCopyLink={vi.fn()}
        onOpenUpload={vi.fn()}
        quickFiltersSlot={<div />}
        cutoutRef={cutoutRef}
      />
      <ToastViewport />
    </ToastProvider>,
  );
}

function setupPlayableVideo(video: HTMLVideoElement, duration = 40) {
  let paused = true;
  Object.defineProperty(video, 'duration', { value: duration, configurable: true });
  Object.defineProperty(video, 'paused', {
    get: () => paused,
    configurable: true,
  });
  Object.defineProperty(video, 'ended', {
    get: () => false,
    configurable: true,
  });

  video.play = vi.fn().mockImplementation(async () => {
    paused = false;
    fireEvent.play(video);
  });
  video.pause = vi.fn().mockImplementation(() => {
    paused = true;
    fireEvent.pause(video);
  });

  fireEvent.loadedMetadata(video);

  return {
    setPlaying: (nextPlaying: boolean) => {
      paused = !nextPlaying;
    },
  };
}

const INITIAL_REACTIONS: TimelineReactionsResponse = {
  clipId: 'clip-react-1',
  reactions: [
    { timestampSeconds: 10, emoji: '🤯', count: 5, reactedByMe: false },
    { timestampSeconds: 10, emoji: '👑', count: 4, reactedByMe: false },
    { timestampSeconds: 10, emoji: '💯', count: 3, reactedByMe: true },
    { timestampSeconds: 10, emoji: '🔥', count: 2, reactedByMe: false },
    { timestampSeconds: 10, emoji: '👏', count: 1, reactedByMe: false },
    { timestampSeconds: 20, emoji: '💀', count: 4, reactedByMe: true },
  ],
};

beforeEach(() => {
  mockAuthState.isAuthenticated = true;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('TimelineSocialReactions & ClipPlayer — 10-Emoji Badge Row Popover', () => {
  it('renders only the compact Reagir button in the clip badge row when there are 0 reactions, with no wide bar below the player', async () => {
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce({
      clipId: 'clip-react-1',
      reactions: [],
    });

    renderHeroPlayer();

    await waitFor(() => {
      expect(clipsService.fetchClipTimelineReactions).toHaveBeenCalledWith('clip-react-1');
    });

    // Old wide bar below the player must no longer exist
    expect(screen.queryByTestId('timeline-reaction-bar')).not.toBeInTheDocument();

    const metaRow = screen.getByTestId('hero-clip-meta-row');
    expect(metaRow).toHaveClass('justify-between');
    expect(within(metaRow).getByText('VALORANT')).toBeInTheDocument();
    expect(within(metaRow).getByText('@lgods')).toBeInTheDocument();

    const socialContainer = within(metaRow).getByTestId('timeline-social-reactions');
    const trigger = within(socialContainer).getByTestId('timeline-reaction-trigger');
    expect(trigger).toHaveTextContent('Reagir');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // No zero-count reaction pills should clutter the badge row
    for (const emoji of TIMELINE_REACTION_EMOJIS) {
      expect(screen.queryByTestId(`timeline-reaction-pill-${emoji}`)).not.toBeInTheDocument();
    }
  });

  it('opens the 10-emoji social popover with live current time, closes on Escape and click outside', async () => {
    const user = userEvent.setup();
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce({
      clipId: 'clip-react-1',
      reactions: [],
    });

    renderHeroPlayer();

    const video = screen.getByLabelText('Player de vídeo: Clutch Mirage') as HTMLVideoElement;
    setupPlayableVideo(video, 40);

    video.currentTime = 14.7;
    fireEvent.timeUpdate(video);

    const trigger = screen.getByTestId('timeline-reaction-trigger');
    await user.click(trigger);

    const popover = screen.getByTestId('timeline-reaction-popover');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('timeline-reaction-popover-time')).toHaveTextContent(
      'Reagir em 0:14',
    );

    const expectedEmojis = ['🔥', '💀', '😂', '🎯', '🤯', '👏', '👑', '😱', '😭', '💯'];
    for (const emoji of expectedEmojis) {
      expect(within(popover).getByTestId(`timeline-reaction-option-${emoji}`)).toBeInTheDocument();
    }

    // Pressing Escape closes the popover
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('timeline-reaction-popover')).not.toBeInTheDocument();

    // Re-open and close via clicking outside
    await user.click(trigger);
    expect(screen.getByTestId('timeline-reaction-popover')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId('timeline-reaction-popover')).not.toBeInTheDocument();
  });

  it('applies optimistic updates with Math.floor(currentTime) for any of the 10 emojis, shows compact pills only for count > 0, and rolls back on API failure', async () => {
    const user = userEvent.setup();
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce({
      clipId: 'clip-react-1',
      reactions: [],
    });

    const toggleSpy = vi
      .spyOn(clipsService, 'toggleClipTimelineReaction')
      .mockResolvedValueOnce({
        clipId: 'clip-react-1',
        timestampSeconds: 12,
        emoji: '🤯',
        reacted: true,
        count: 1,
      })
      .mockResolvedValueOnce({
        clipId: 'clip-react-1',
        timestampSeconds: 12,
        emoji: '👑',
        reacted: true,
        count: 1,
      })
      .mockResolvedValueOnce({
        clipId: 'clip-react-1',
        timestampSeconds: 12,
        emoji: '👑',
        reacted: false,
        count: 0,
      })
      .mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Falha ao salvar reação.',
        }),
      );

    renderHeroPlayer();

    const video = screen.getByLabelText('Player de vídeo: Clutch Mirage') as HTMLVideoElement;
    setupPlayableVideo(video, 40);

    video.currentTime = 12.87;
    fireEvent.timeUpdate(video);

    // Open popover and react with 🤯
    await user.click(screen.getByTestId('timeline-reaction-trigger'));
    await user.click(screen.getByTestId('timeline-reaction-option-🤯'));

    // Popover closes after picking an emoji
    expect(screen.queryByTestId('timeline-reaction-popover')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith('clip-react-1', {
        timestampSeconds: 12,
        emoji: '🤯',
      });
    });

    const mindBlownPill = screen.getByTestId('timeline-reaction-pill-🤯');
    expect(mindBlownPill).toHaveTextContent('🤯1');
    expect(mindBlownPill).toHaveClass('border-[#2EB886]', 'text-[#2EB886]');
    expect(screen.getByTestId('timeline-floating-reactions')).toBeInTheDocument();

    // React with 👑
    await user.click(screen.getByTestId('timeline-reaction-trigger'));
    expect(screen.getByTestId('timeline-reaction-option-🤯')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByTestId('timeline-reaction-option-👑'));
    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith('clip-react-1', {
        timestampSeconds: 12,
        emoji: '👑',
      });
    });
    expect(screen.getByTestId('timeline-reaction-pill-👑')).toHaveTextContent('👑1');

    // Clicking an existing compact reaction pill also toggles that emoji at the current second
    await user.click(screen.getByTestId('timeline-reaction-pill-👑'));
    await waitFor(() => {
      expect(screen.queryByTestId('timeline-reaction-pill-👑')).not.toBeInTheDocument();
    });

    // React with 💯 failing -> optimistic pill rolls back and disappears (count returns to 0)
    await user.click(screen.getByTestId('timeline-reaction-trigger'));
    await user.click(screen.getByTestId('timeline-reaction-option-💯'));

    await waitFor(() => {
      expect(screen.getByText('Falha ao salvar reação.')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('timeline-reaction-pill-💯')).not.toBeInTheDocument();
  });

  it('shows login warning without calling API when an unauthenticated visitor picks a reaction', async () => {
    const user = userEvent.setup();
    mockAuthState.isAuthenticated = false;
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce({
      clipId: 'clip-react-1',
      reactions: [],
    });
    const toggleSpy = vi.spyOn(clipsService, 'toggleClipTimelineReaction');

    renderHeroPlayer();

    await user.click(screen.getByTestId('timeline-reaction-trigger'));
    await user.click(screen.getByTestId('timeline-reaction-option-🔥'));

    expect(toggleSpy).not.toHaveBeenCalled();
    expect(
      screen.getByText('Faça login para reagir aos momentos deste clipe.'),
    ).toBeInTheDocument();
  });

  it('displays up to 4 sorted compact pills (> 0), renders proportional timeline markers with tooltips, and seeks on click', async () => {
    const user = userEvent.setup();
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce(INITIAL_REACTIONS);

    renderHeroPlayer();

    const video = screen.getByLabelText('Player de vídeo: Clutch Mirage') as HTMLVideoElement;
    setupPlayableVideo(video, 40);

    const marker10 = await screen.findByTestId('timeline-reaction-marker-10');
    const marker20 = screen.getByTestId('timeline-reaction-marker-20');

    expect(marker10).toHaveStyle({ left: '25%' });
    expect(marker20).toHaveStyle({ left: '50%' });
    expect(screen.getByTestId('timeline-reaction-tooltip-10')).toHaveTextContent('0:10 • 🤯 5');
    expect(screen.getByTestId('timeline-reaction-tooltip-20')).toHaveTextContent('0:20 • 💀 4');

    // Only top 4 reactions (> 0) are rendered as compact pills, ordered by count descending: 🤯(5), 💀(4), 👑(4), 💯(3)
    const socialContainer = screen.getByTestId('timeline-social-reactions');
    const pillButtons = within(socialContainer)
      .getAllByRole('button')
      .filter((btn) => btn.getAttribute('data-testid')?.startsWith('timeline-reaction-pill-'));
    expect(pillButtons).toHaveLength(4);
    expect(pillButtons.map((btn) => btn.getAttribute('data-testid'))).toEqual([
      'timeline-reaction-pill-🤯',
      'timeline-reaction-pill-💀',
      'timeline-reaction-pill-👑',
      'timeline-reaction-pill-💯',
    ]);
    // Reacted pills (💀 and 💯) highlighted with #2EB886
    expect(screen.getByTestId('timeline-reaction-pill-💀')).toHaveClass('border-[#2EB886]');
    expect(screen.getByTestId('timeline-reaction-pill-💯')).toHaveClass('border-[#2EB886]');
    expect(screen.getByTestId('timeline-reaction-pill-🤯')).not.toHaveClass('border-[#2EB886]');

    // Clicking marker seeks video to second 20
    await user.click(marker20);
    expect(video.currentTime).toBe(20);
    await user.click(screen.getByTestId('timeline-reaction-trigger'));
    expect(screen.getByTestId('timeline-reaction-popover-time')).toHaveTextContent(
      'Reagir em 0:20',
    );
    expect(screen.getByTestId('timeline-reaction-option-💀')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('triggers up to 3 floating reaction icons (from the 10-emoji set) once per second during playback, clears after ~1.65s, and re-triggers after seek', async () => {
    vi.useFakeTimers();
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce(INITIAL_REACTIONS);

    renderHeroPlayer();

    const video = screen.getByLabelText('Player de vídeo: Clutch Mirage') as HTMLVideoElement;
    const { setPlaying } = setupPlayableVideo(video, 40);

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId('timeline-reaction-marker-10')).toBeInTheDocument();

    setPlaying(true);
    video.currentTime = 10.2;
    act(() => {
      fireEvent.timeUpdate(video);
    });

    const floatingOverlay = screen.getByTestId('timeline-floating-reactions');
    expect(floatingOverlay).toHaveClass('pointer-events-none');
    const firstPassBubbles = screen.getAllByTestId('timeline-floating-bubble');
    expect(firstPassBubbles).toHaveLength(3);
    expect(firstPassBubbles.map((el) => el.getAttribute('data-emoji'))).toEqual(['🤯', '👑', '💯']);

    // Same second must not duplicate bubbles
    video.currentTime = 10.8;
    act(() => {
      fireEvent.timeUpdate(video);
    });
    expect(screen.getAllByTestId('timeline-floating-bubble')).toHaveLength(3);

    // Bubbles unmount after ~1.65s
    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(screen.queryByTestId('timeline-floating-reactions')).not.toBeInTheDocument();

    // Seek resets triggered seconds
    video.currentTime = 5;
    act(() => {
      fireEvent.seeked(video);
    });

    video.currentTime = 10.1;
    act(() => {
      fireEvent.timeUpdate(video);
    });
    expect(screen.getAllByTestId('timeline-floating-bubble')).toHaveLength(3);
  });
});
