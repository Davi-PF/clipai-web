import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClipPlayer } from '@/components/player/ClipPlayer';

function setupVideoElement(video: HTMLVideoElement, duration = 30) {
  let paused = true;
  Object.defineProperty(video, 'duration', { value: duration, configurable: true });
  Object.defineProperty(video, 'paused', {
    get: () => paused,
    configurable: true,
  });

  const playMock = vi.fn().mockImplementation(async () => {
    paused = false;
    fireEvent.play(video);
  });
  const pauseMock = vi.fn().mockImplementation(() => {
    paused = true;
    fireEvent.pause(video);
  });

  video.play = playMock;
  video.pause = pauseMock;
  fireEvent.loadedMetadata(video);

  return { playMock, pauseMock };
}

afterEach(() => {
  vi.restoreAllMocks();
  Object.defineProperty(document, 'fullscreenElement', {
    value: null,
    configurable: true,
  });
});

describe('ClipPlayer — Replay Analysis Controls & Keyboard Shortcuts', () => {
  it('switches playback speed between 0.25x, 0.5x, and 1x, highlights slow motion in #2EB886, and closes popover on selection, outside click, and Escape', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <button type="button">Fora do player</button>
        <ClipPlayer
          src="https://cdn.clipai.com.br/clutch.mp4"
          title="Clutch 1v4 na Mirage"
          initialDuration={30}
        />
      </div>,
    );

    const video = screen.getByLabelText(
      'Player de vídeo: Clutch 1v4 na Mirage',
    ) as HTMLVideoElement;
    setupVideoElement(video, 30);

    const speedBtn = screen.getByTestId('player-speed-button');
    expect(speedBtn).toHaveTextContent('1x');
    expect(speedBtn).not.toHaveClass('text-[#2EB886]');
    expect(screen.queryByTestId('player-speed-menu')).not.toBeInTheDocument();

    // Select 0.25x -> updates playbackRate & defaultPlaybackRate, highlights button, closes menu
    await user.click(speedBtn);
    expect(screen.getByTestId('player-speed-menu')).toBeInTheDocument();
    await user.click(screen.getByTestId('player-speed-option-0.25'));

    expect(video.playbackRate).toBe(0.25);
    expect(video.defaultPlaybackRate).toBe(0.25);
    expect(speedBtn).toHaveTextContent('0.25x');
    expect(speedBtn).toHaveClass('text-[#2EB886]');
    expect(screen.queryByTestId('player-speed-menu')).not.toBeInTheDocument();

    // Select 0.5x -> updates playbackRate and keeps slow-motion highlight
    await user.click(speedBtn);
    await user.click(screen.getByTestId('player-speed-option-0.5'));
    expect(video.playbackRate).toBe(0.5);
    expect(video.defaultPlaybackRate).toBe(0.5);
    expect(speedBtn).toHaveTextContent('0.5x');
    expect(speedBtn).toHaveClass('text-[#2EB886]');

    // Select 1x -> restores default speed and neutral button style
    await user.click(speedBtn);
    await user.click(screen.getByTestId('player-speed-option-1'));
    expect(video.playbackRate).toBe(1);
    expect(video.defaultPlaybackRate).toBe(1);
    expect(speedBtn).toHaveTextContent('1x');
    expect(speedBtn).not.toHaveClass('text-[#2EB886]');

    // Clicking outside closes the speed popover
    await user.click(speedBtn);
    expect(screen.getByTestId('player-speed-menu')).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Fora do player' }));
    expect(screen.queryByTestId('player-speed-menu')).not.toBeInTheDocument();

    // Pressing Escape closes the speed popover
    await user.click(speedBtn);
    expect(screen.getByTestId('player-speed-menu')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('player-speed-menu')).not.toBeInTheDocument();
  });

  it('toggles video.loop and highlights the Loop button in #2EB886 when active', async () => {
    const user = userEvent.setup();
    render(
      <ClipPlayer
        src="https://cdn.clipai.com.br/ace.mp4"
        title="Ace na Ascent"
        initialDuration={25}
      />,
    );

    const video = screen.getByLabelText('Player de vídeo: Ace na Ascent') as HTMLVideoElement;
    const loopBtn = screen.getByTestId('player-loop-button');

    expect(loopBtn).toHaveAttribute('aria-label', 'Loop');
    expect(loopBtn).toHaveAttribute('aria-pressed', 'false');
    expect(loopBtn).not.toHaveClass('text-[#2EB886]');
    expect(video.loop).toBe(false);

    await user.click(loopBtn);
    expect(loopBtn).toHaveAttribute('aria-pressed', 'true');
    expect(loopBtn).toHaveClass('bg-[#2EB886]/15', 'text-[#2EB886]');
    expect(video.loop).toBe(true);

    await user.click(loopBtn);
    expect(loopBtn).toHaveAttribute('aria-pressed', 'false');
    expect(loopBtn).not.toHaveClass('text-[#2EB886]');
    expect(video.loop).toBe(false);
  });

  it('handles Space, M, F, ArrowLeft (-5s), and ArrowRight (+5s) keyboard shortcuts safely', () => {
    render(
      <ClipPlayer
        src="https://cdn.clipai.com.br/highlight.mp4"
        title="Highlight na Inferno"
        initialDuration={24}
      />,
    );

    const video = screen.getByLabelText(
      'Player de vídeo: Highlight na Inferno',
    ) as HTMLVideoElement;
    const { playMock, pauseMock } = setupVideoElement(video, 24);
    const container = video.parentElement!;
    const requestFullscreenMock = vi.fn().mockResolvedValue(undefined);
    const exitFullscreenMock = vi.fn().mockResolvedValue(undefined);
    container.requestFullscreen = requestFullscreenMock;
    Object.defineProperty(document, 'exitFullscreen', {
      value: exitFullscreenMock,
      configurable: true,
    });

    // Space toggles play and prevents page scroll
    const spacePlayEvent = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      cancelable: true,
      bubbles: true,
    });
    act(() => {
      window.dispatchEvent(spacePlayEvent);
    });
    expect(spacePlayEvent.defaultPrevented).toBe(true);
    expect(playMock).toHaveBeenCalledTimes(1);

    // Space again pauses
    const spacePauseEvent = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      cancelable: true,
      bubbles: true,
    });
    act(() => {
      window.dispatchEvent(spacePauseEvent);
    });
    expect(spacePauseEvent.defaultPrevented).toBe(true);
    expect(pauseMock).toHaveBeenCalledTimes(1);

    // M toggles mute/unmute
    expect(video.muted).toBe(false);
    fireEvent.keyDown(window, { key: 'm' });
    expect(video.muted).toBe(true);
    fireEvent.keyDown(window, { key: 'M' });
    expect(video.muted).toBe(false);

    // F toggles fullscreen enter and exit
    fireEvent.keyDown(window, { key: 'f' });
    expect(requestFullscreenMock).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'fullscreenElement', {
      value: container,
      configurable: true,
    });
    fireEvent.keyDown(window, { key: 'F' });
    expect(exitFullscreenMock).toHaveBeenCalledTimes(1);

    // Fullscreen rejection does not throw unhandled errors
    Object.defineProperty(document, 'fullscreenElement', {
      value: null,
      configurable: true,
    });
    container.requestFullscreen = vi.fn().mockRejectedValue(new Error('Fullscreen blocked'));
    expect(() => fireEvent.keyDown(window, { key: 'f' })).not.toThrow();

    // ArrowRight advances +5s (clamped to duration) and prevents default
    video.currentTime = 20;
    const rightEvent = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      cancelable: true,
      bubbles: true,
    });
    act(() => {
      window.dispatchEvent(rightEvent);
    });
    expect(rightEvent.defaultPrevented).toBe(true);
    expect(video.currentTime).toBe(24);

    // ArrowLeft rewinds -5s (clamped to 0) and prevents default
    video.currentTime = 12;
    const leftEvent = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      cancelable: true,
      bubbles: true,
    });
    act(() => {
      window.dispatchEvent(leftEvent);
    });
    expect(leftEvent.defaultPrevented).toBe(true);
    expect(video.currentTime).toBe(7);

    video.currentTime = 2;
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(video.currentTime).toBe(0);

    // Modifier combos (Ctrl+M, Meta+F) are ignored
    fireEvent.keyDown(window, { key: 'm', ctrlKey: true });
    expect(video.muted).toBe(false);
  });

  it('ignores keyboard shortcuts when focus is in an input, textarea, select, contentEditable, or when a modal dialog is open', () => {
    const { rerender } = render(
      <div>
        <input aria-label="Campo de busca" type="text" />
        <textarea aria-label="Descrição do clipe" />
        <select aria-label="Filtro de jogo">
          <option value="cs2">CS2</option>
        </select>
        <div aria-label="Editor rico" contentEditable suppressContentEditableWarning />
        <ClipPlayer
          src="https://cdn.clipai.com.br/guarded.mp4"
          title="Clipe protegido"
          initialDuration={30}
        />
      </div>,
    );

    const video = screen.getByLabelText('Player de vídeo: Clipe protegido') as HTMLVideoElement;
    const { playMock } = setupVideoElement(video, 30);
    video.currentTime = 10;

    for (const label of ['Campo de busca', 'Descrição do clipe', 'Filtro de jogo', 'Editor rico']) {
      const target = screen.getByLabelText(label);
      fireEvent.keyDown(target, { key: ' ', code: 'Space' });
      fireEvent.keyDown(target, { key: 'm' });
      fireEvent.keyDown(target, { key: 'ArrowRight' });
      fireEvent.keyDown(target, { key: 'ArrowLeft' });
    }

    expect(playMock).not.toHaveBeenCalled();
    expect(video.muted).toBe(false);
    expect(video.currentTime).toBe(10);

    // Open modal overlay (e.g., 2FA / auth dialog) -> shortcuts are completely ignored
    rerender(
      <div>
        <div role="dialog" aria-modal="true" aria-label="Modal 2FA">
          Verificação 2FA
        </div>
        <ClipPlayer
          src="https://cdn.clipai.com.br/guarded.mp4"
          title="Clipe protegido"
          initialDuration={30}
        />
      </div>,
    );

    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    fireEvent.keyDown(window, { key: 'm' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });

    expect(playMock).not.toHaveBeenCalled();
    expect(video.muted).toBe(false);
    expect(video.currentTime).toBe(10);
  });

  it('routes keyboard shortcuts only to the active player when multiple ClipPlayer instances are mounted', () => {
    render(
      <div>
        <div data-testid="player-one">
          <ClipPlayer
            src="https://cdn.clipai.com.br/clip-1.mp4"
            title="Clipe Um"
            initialDuration={30}
          />
        </div>
        <div data-testid="player-two">
          <ClipPlayer
            src="https://cdn.clipai.com.br/clip-2.mp4"
            title="Clipe Dois"
            initialDuration={30}
          />
        </div>
      </div>,
    );

    const videoOne = within(screen.getByTestId('player-one')).getByLabelText(
      'Player de vídeo: Clipe Um',
    ) as HTMLVideoElement;
    const videoTwo = within(screen.getByTestId('player-two')).getByLabelText(
      'Player de vídeo: Clipe Dois',
    ) as HTMLVideoElement;

    const { playMock: playOne } = setupVideoElement(videoOne, 30);
    const { playMock: playTwo } = setupVideoElement(videoTwo, 30);

    // Player two mounted last -> responds by default
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    expect(playTwo).toHaveBeenCalledTimes(1);
    expect(playOne).not.toHaveBeenCalled();

    // Interacting with player one makes it the active shortcut target
    fireEvent.mouseDown(videoOne.parentElement!);
    fireEvent.keyDown(window, { key: 'm' });
    expect(videoOne.muted).toBe(true);
    expect(videoTwo.muted).toBe(false);
  });

  it('respects enableKeyboardShortcuts={false} and keeps playbackRate/loop synced across src changes', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ClipPlayer
        src="https://cdn.clipai.com.br/first.mp4"
        title="Primeiro Clipe"
        initialDuration={20}
        enableKeyboardShortcuts={false}
      />,
    );

    const video = screen.getByLabelText('Player de vídeo: Primeiro Clipe') as HTMLVideoElement;
    const { playMock } = setupVideoElement(video, 20);

    // Shortcuts disabled -> Space and M do nothing
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    fireEvent.keyDown(window, { key: 'm' });
    expect(playMock).not.toHaveBeenCalled();
    expect(video.muted).toBe(false);

    // Enable 0.5x speed and loop, then switch src -> both stay synced
    await user.click(screen.getByTestId('player-speed-button'));
    await user.click(screen.getByTestId('player-speed-option-0.5'));
    await user.click(screen.getByTestId('player-loop-button'));

    rerender(
      <ClipPlayer
        src="https://cdn.clipai.com.br/second.mp4"
        title="Segundo Clipe"
        initialDuration={35}
        enableKeyboardShortcuts={false}
      />,
    );

    const updatedVideo = screen.getByLabelText(
      'Player de vídeo: Segundo Clipe',
    ) as HTMLVideoElement;
    fireEvent.loadedMetadata(updatedVideo);
    expect(updatedVideo.playbackRate).toBe(0.5);
    expect(updatedVideo.defaultPlaybackRate).toBe(0.5);
    expect(updatedVideo.loop).toBe(true);
  });
});
