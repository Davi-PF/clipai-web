import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClipPlayer } from '@/components/player/ClipPlayer';
import { ToastViewport } from '@/components/ui/Toast';
import { ToastProvider } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { clipsService } from '@/services/clips-service';
import type { TimelineReactionsResponse } from '@/types/api';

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
            username: 'fallen_br',
            email: 'fallen@clipai.com.br',
            display_name: 'FalleN',
            avatar_url: null,
            is_email_verified: true,
            is_2fa_enabled: false,
          }
        : null,
      isLoading: false,
    }),
  };
});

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
    { timestampSeconds: 10, emoji: '🔥', count: 5, reactedByMe: false },
    { timestampSeconds: 10, emoji: '🎯', count: 3, reactedByMe: false },
    { timestampSeconds: 10, emoji: '💀', count: 2, reactedByMe: false },
    { timestampSeconds: 10, emoji: '😂', count: 1, reactedByMe: false },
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

describe('ClipPlayer — SoundCloud-Style Timeline Reactions', () => {
  it('captures Math.floor(currentTime) when clicking 🔥, 💀, 😂, 🎯, applies optimistic update, sends payload, and rolls back on API failure', async () => {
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
        emoji: '🔥',
        reacted: true,
        count: 1,
      })
      .mockResolvedValueOnce({
        clipId: 'clip-react-1',
        timestampSeconds: 12,
        emoji: '💀',
        reacted: true,
        count: 1,
      })
      .mockResolvedValueOnce({
        clipId: 'clip-react-1',
        timestampSeconds: 12,
        emoji: '😂',
        reacted: true,
        count: 1,
      })
      .mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Falha ao salvar reação.',
        }),
      );

    render(
      <ToastProvider>
        <ClipPlayer
          clipId="clip-react-1"
          src="https://cdn.clipai.com.br/clutch.mp4"
          title="Clutch Mirage"
          initialDuration={40}
        />
        <ToastViewport />
      </ToastProvider>,
    );

    const video = screen.getByLabelText('Player de vídeo: Clutch Mirage') as HTMLVideoElement;
    setupPlayableVideo(video, 40);

    // Set playback time to 12.87s -> Math.floor(currentTime) must be 12
    video.currentTime = 12.87;
    fireEvent.timeUpdate(video);

    await user.click(screen.getByTestId('timeline-reaction-btn-🔥'));
    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith('clip-react-1', {
        timestampSeconds: 12,
        emoji: '🔥',
      });
    });

    const fireBtn = screen.getByTestId('timeline-reaction-btn-🔥');
    expect(fireBtn).toHaveAttribute('aria-pressed', 'true');
    expect(fireBtn).toHaveClass('border-[#2EB886]', 'text-[#2EB886]');
    expect(fireBtn).toHaveTextContent('1');
    expect(screen.getByTestId('timeline-floating-reactions')).toBeInTheDocument();

    // Test 💀 and 😂 at the same floored second (12)
    await user.click(screen.getByTestId('timeline-reaction-btn-💀'));
    await user.click(screen.getByTestId('timeline-reaction-btn-😂'));
    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith('clip-react-1', {
        timestampSeconds: 12,
        emoji: '💀',
      });
      expect(toggleSpy).toHaveBeenCalledWith('clip-react-1', {
        timestampSeconds: 12,
        emoji: '😂',
      });
    });

    // Test 🎯 failing -> optimistic state reverts to 0 and shows error toast
    await user.click(screen.getByTestId('timeline-reaction-btn-🎯'));
    await waitFor(() => {
      expect(screen.getByText('Falha ao salvar reação.')).toBeInTheDocument();
    });
    const targetBtn = screen.getByTestId('timeline-reaction-btn-🎯');
    expect(targetBtn).toHaveAttribute('aria-pressed', 'false');
    expect(targetBtn).toHaveTextContent('0');
  });

  it('shows login warning without calling API when an unauthenticated visitor clicks a reaction button', async () => {
    const user = userEvent.setup();
    mockAuthState.isAuthenticated = false;
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce({
      clipId: 'clip-anon-1',
      reactions: [],
    });
    const toggleSpy = vi.spyOn(clipsService, 'toggleClipTimelineReaction');

    render(
      <ToastProvider>
        <ClipPlayer
          clipId="clip-anon-1"
          src="https://cdn.clipai.com.br/anon.mp4"
          title="Clipe Público"
          initialDuration={30}
        />
        <ToastViewport />
      </ToastProvider>,
    );

    await user.click(screen.getByTestId('timeline-reaction-btn-🔥'));

    expect(toggleSpy).not.toHaveBeenCalled();
    expect(
      screen.getByText('Faça login para reagir aos momentos deste clipe.'),
    ).toBeInTheDocument();
  });

  it('renders timeline markers at proportional percentage positions with formatted JetBrains Mono tooltips and seeks on click', async () => {
    const user = userEvent.setup();
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce(INITIAL_REACTIONS);

    render(
      <ToastProvider>
        <ClipPlayer
          clipId="clip-react-1"
          src="https://cdn.clipai.com.br/clutch.mp4"
          title="Clutch Mirage"
          initialDuration={40}
        />
      </ToastProvider>,
    );

    const video = screen.getByLabelText('Player de vídeo: Clutch Mirage') as HTMLVideoElement;
    setupPlayableVideo(video, 40);

    const marker10 = await screen.findByTestId('timeline-reaction-marker-10');
    const marker20 = screen.getByTestId('timeline-reaction-marker-20');

    // 10 / 40 = 25%, 20 / 40 = 50%
    expect(marker10).toHaveStyle({ left: '25%' });
    expect(marker20).toHaveStyle({ left: '50%' });

    expect(screen.getByTestId('timeline-reaction-tooltip-10')).toHaveTextContent('0:10 • 🔥 5');
    expect(screen.getByTestId('timeline-reaction-tooltip-20')).toHaveTextContent('0:20 • 💀 4');

    // Clicking marker seeks video to that timestamp
    await user.click(marker20);
    expect(video.currentTime).toBe(20);
    expect(screen.getByTestId('timeline-reaction-btn-💀')).toHaveAttribute('aria-pressed', 'true');
  });

  it('triggers up to 3 floating reaction icons once per second during playback, clears after ~1.6s, and re-triggers after seek', async () => {
    vi.useFakeTimers();
    vi.spyOn(clipsService, 'fetchClipTimelineReactions').mockResolvedValueOnce(INITIAL_REACTIONS);

    render(
      <ToastProvider>
        <ClipPlayer
          clipId="clip-react-1"
          src="https://cdn.clipai.com.br/clutch.mp4"
          title="Clutch Mirage"
          initialDuration={40}
        />
      </ToastProvider>,
    );

    const video = screen.getByLabelText('Player de vídeo: Clutch Mirage') as HTMLVideoElement;
    const { setPlaying } = setupPlayableVideo(video, 40);

    // Flush initial reactions fetch
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId('timeline-reaction-marker-10')).toBeInTheDocument();

    // Playing reaches second 10 (has 4 emojis registered -> caps floating icons to top 3)
    setPlaying(true);
    video.currentTime = 10.2;
    act(() => {
      fireEvent.timeUpdate(video);
    });

    const floatingOverlay = screen.getByTestId('timeline-floating-reactions');
    expect(floatingOverlay).toHaveClass('pointer-events-none');
    const firstPassBubbles = screen.getAllByTestId('timeline-floating-bubble');
    expect(firstPassBubbles).toHaveLength(3);
    expect(firstPassBubbles.map((el) => el.getAttribute('data-emoji'))).toEqual(['🔥', '🎯', '💀']);

    // Repeated timeupdate inside same second 10 must NOT duplicate floating bubbles
    video.currentTime = 10.8;
    act(() => {
      fireEvent.timeUpdate(video);
    });
    expect(screen.getAllByTestId('timeline-floating-bubble')).toHaveLength(3);

    // After ~1.65s animation finishes, floating bubbles unmount cleanly
    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(screen.queryByTestId('timeline-floating-reactions')).not.toBeInTheDocument();

    // Seeking resets triggered seconds so hitting second 10 again re-launches floating icons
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
