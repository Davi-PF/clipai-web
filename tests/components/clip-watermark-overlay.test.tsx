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
  it('renders subtle opacity-40 default watermark with emblem, wordmark, and non-intrusive accessibility attributes', () => {
    render(<ClipWatermarkOverlay />);

    const watermark = screen.getByTestId('clip-watermark-overlay');
    const emblem = screen.getByTestId('clip-watermark-emblem');
    const wordmark = screen.getByTestId('clip-watermark-wordmark');

    expect(watermark).toBeInTheDocument();
    expect(emblem).toBeInTheDocument();
    expect(wordmark).toHaveTextContent('CLIPAÍ');
    expect(screen.queryByTestId('clip-watermark-username')).not.toBeInTheDocument();
    expect(watermark).toHaveAttribute('aria-hidden', 'true');
    expect(watermark).toHaveAttribute('data-position', 'bottom-left');
    expect(watermark).toHaveAttribute('data-variant', 'full');
    expect(watermark).toHaveClass(
      'pointer-events-none',
      'select-none',
      'flex',
      'flex-col',
      'gap-0.5',
      'items-start',
      'text-left',
      'opacity-40',
      'left-4',
      'sm:left-6',
      'bottom-14',
      'sm:bottom-16',
      'transition-all',
      'duration-200',
    );
    expect(wordmark).toHaveClass('font-display', 'tracking-wider');
  });

  it('supports all 9 grid positions with row/column alignment, icon-only variant, and stacked @username below the logo', () => {
    const { rerender } = render(
      <ClipWatermarkOverlay position="top-left" variant="icon" username="@lgods" />,
    );

    const watermark = screen.getByTestId('clip-watermark-overlay');
    const brandRow = screen.getByTestId('clip-watermark-brand-row');
    const usernameEl = screen.getByTestId('clip-watermark-username');

    expect(watermark).toHaveAttribute('data-position', 'top-left');
    expect(watermark).toHaveAttribute('data-variant', 'icon');
    expect(watermark).toHaveClass(
      'flex-col',
      'items-start',
      'text-left',
      'left-4',
      'sm:left-6',
      'top-4',
      'sm:top-5',
    );
    expect(screen.queryByTestId('clip-watermark-wordmark')).not.toBeInTheDocument();
    expect(screen.getByTestId('clip-watermark-emblem')).toBeInTheDocument();
    expect(brandRow.nextElementSibling).toBe(usernameEl);
    expect(usernameEl).toHaveTextContent('@lgods');
    expect(usernameEl).toHaveClass(
      'font-mono',
      'text-[11px]',
      'sm:text-xs',
      'leading-none',
      'tracking-normal',
    );

    rerender(<ClipWatermarkOverlay position="top-center" variant="full" username="fallen_br" />);
    expect(watermark).toHaveClass(
      'left-1/2',
      '-translate-x-1/2',
      'items-center',
      'text-center',
      'top-4',
      'sm:top-5',
    );
    expect(screen.getByTestId('clip-watermark-wordmark')).toHaveTextContent('CLIPAÍ');
    expect(screen.getByTestId('clip-watermark-username')).toHaveTextContent('@fallen_br');

    rerender(<ClipWatermarkOverlay position="top-right" variant="full" username="fallen_br" />);
    expect(watermark).toHaveClass(
      'items-end',
      'text-right',
      'right-4',
      'sm:right-6',
      'top-4',
      'sm:top-5',
    );

    rerender(<ClipWatermarkOverlay position="middle-left" />);
    expect(watermark).toHaveClass(
      'left-4',
      'sm:left-6',
      'items-start',
      'text-left',
      'top-1/2',
      '-translate-y-1/2',
    );

    rerender(<ClipWatermarkOverlay position="center" />);
    expect(watermark).toHaveClass(
      'left-1/2',
      '-translate-x-1/2',
      'items-center',
      'text-center',
      'top-1/2',
      '-translate-y-1/2',
    );

    rerender(<ClipWatermarkOverlay position="middle-right" />);
    expect(watermark).toHaveClass(
      'right-4',
      'sm:right-6',
      'items-end',
      'text-right',
      'top-1/2',
      '-translate-y-1/2',
    );

    rerender(<ClipWatermarkOverlay position="bottom-center" controlsHidden />);
    expect(watermark).toHaveClass(
      'left-1/2',
      '-translate-x-1/2',
      'items-center',
      'text-center',
      'bottom-4',
      'sm:bottom-5',
    );

    rerender(<ClipWatermarkOverlay position="bottom-center" controlsHidden={false} />);
    expect(watermark).toHaveClass('bottom-14', 'sm:bottom-16');

    rerender(<ClipWatermarkOverlay position="bottom-right" controlsHidden username="   " />);
    expect(watermark).toHaveClass(
      'items-end',
      'text-right',
      'right-4',
      'sm:right-6',
      'bottom-4',
      'sm:bottom-5',
    );
    expect(screen.queryByTestId('clip-watermark-username')).not.toBeInTheDocument();

    rerender(<ClipWatermarkOverlay position="bottom-right" controlsHidden={false} />);
    expect(watermark).toHaveClass(
      'items-end',
      'text-right',
      'right-4',
      'sm:right-6',
      'bottom-14',
      'sm:bottom-16',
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

    expect(watermark.parentElement).toBe(video.parentElement);
    expect(watermark).toHaveAttribute('aria-hidden', 'true');
    expect(watermark).toHaveClass('pointer-events-none', 'select-none', 'opacity-40');

    // Initial paused state: controls visible -> watermark sits above control bar
    expect(watermark).toHaveAttribute('data-controls-hidden', 'false');
    expect(watermark).toHaveClass('bottom-14', 'sm:bottom-16');

    // Start playback: control bar auto-hides -> watermark drops to bottom-4
    await user.click(video);
    expect(video.play).toHaveBeenCalledTimes(1);
    expect(watermark).toHaveAttribute('data-controls-hidden', 'true');
    expect(watermark).toHaveClass('bottom-4', 'sm:bottom-5');

    // Opening playback speed menu keeps controls visible -> watermark rises back
    await user.click(screen.getByTestId('player-speed-button'));
    expect(watermark).toHaveAttribute('data-controls-hidden', 'false');
    expect(watermark).toHaveClass('bottom-14', 'sm:bottom-16');

    // Closing speed menu via Escape returns watermark to lower position
    await user.keyboard('{Escape}');
    expect(watermark).toHaveAttribute('data-controls-hidden', 'true');
    expect(watermark).toHaveClass('bottom-4', 'sm:bottom-5');

    // Pausing video keeps controls visible again
    await user.click(video);
    expect(video.pause).toHaveBeenCalledTimes(1);
    expect(watermark).toHaveAttribute('data-controls-hidden', 'false');
    expect(watermark).toHaveClass('bottom-14', 'sm:bottom-16');
  });
});
