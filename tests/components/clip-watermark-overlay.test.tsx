import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClipPlayer } from '@/components/player/ClipPlayer';
import { ClipWatermarkOverlay } from '@/components/player/ClipWatermarkOverlay';

function setupPlayableVideo(video: HTMLVideoElement, duration = 30) {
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
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ClipWatermarkOverlay & ClipPlayer integration', () => {
  it('renders the ClipAI SVG emblem and Bebas Neue wordmark with non-intrusive accessibility attributes', () => {
    render(<ClipWatermarkOverlay />);

    const watermark = screen.getByTestId('clip-watermark-overlay');
    const emblem = screen.getByTestId('clip-watermark-emblem');

    expect(watermark).toBeInTheDocument();
    expect(emblem).toBeInTheDocument();
    expect(watermark).toHaveTextContent('CLIPAÍ');
    expect(watermark).toHaveAttribute('aria-hidden', 'true');
    expect(watermark).toHaveClass(
      'pointer-events-none',
      'select-none',
      'left-6',
      'sm:left-8',
      'bottom-16',
      'sm:bottom-20',
      'gap-2',
      'text-white/85',
      'drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]',
      'transition-all',
      'duration-200',
    );
    expect(emblem).toHaveClass('h-6', 'w-6', 'sm:h-7', 'sm:w-7');
    expect(watermark.querySelector('span')).toHaveClass(
      'font-display',
      'text-lg',
      'sm:text-xl',
      'tracking-wider',
    );
  });

  it('mounts inside ClipPlayer fullscreen container and adjusts vertical offset as controls hide and reappear', async () => {
    const user = userEvent.setup();

    render(
      <ClipPlayer
        src="https://cdn.clipai.com.br/highlight.mp4"
        title="Ace na Mirage"
        initialDuration={30}
        showTimelineReactions={false}
      />,
    );

    const video = screen.getByLabelText('Player de vídeo: Ace na Mirage') as HTMLVideoElement;
    setupPlayableVideo(video, 30);

    const watermark = screen.getByTestId('clip-watermark-overlay');

    // Mounted directly inside the player's relative container (fullscreen target)
    expect(watermark.parentElement).toBe(video.parentElement);
    expect(watermark).toHaveAttribute('aria-hidden', 'true');
    expect(watermark).toHaveClass('pointer-events-none', 'select-none');

    // Initial paused state: controls visible -> watermark sits above the control bar
    expect(watermark).toHaveAttribute('data-controls-hidden', 'false');
    expect(watermark).toHaveClass('bottom-16', 'sm:bottom-20');

    // Start playback: control bar auto-hides -> watermark settles into inset lower-left position
    await user.click(video);
    expect(video.play).toHaveBeenCalledTimes(1);
    expect(watermark).toHaveAttribute('data-controls-hidden', 'true');
    expect(watermark).toHaveClass('bottom-7', 'sm:bottom-9');

    // Opening the playback speed menu keeps controls visible -> watermark rises back above controls
    await user.click(screen.getByTestId('player-speed-button'));
    expect(watermark).toHaveAttribute('data-controls-hidden', 'false');
    expect(watermark).toHaveClass('bottom-16', 'sm:bottom-20');

    // Closing speed menu via Escape returns watermark to lower position while still playing
    await user.keyboard('{Escape}');
    expect(watermark).toHaveAttribute('data-controls-hidden', 'true');
    expect(watermark).toHaveClass('bottom-7', 'sm:bottom-9');

    // Pausing video keeps controls visible again -> watermark stays above control bar
    await user.click(video);
    expect(video.pause).toHaveBeenCalledTimes(1);
    expect(watermark).toHaveAttribute('data-controls-hidden', 'false');
    expect(watermark).toHaveClass('bottom-16', 'sm:bottom-20');
  });
});
