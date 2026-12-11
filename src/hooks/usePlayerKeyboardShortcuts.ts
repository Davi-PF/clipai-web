'use client';

import { useCallback, useEffect, useRef } from 'react';

const EDITABLE_TAG_NAMES = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const SEEK_STEP_SECONDS = 5;

const registeredPlayers: symbol[] = [];
let activePlayerId: symbol | null = null;

function registerPlayer(playerId: symbol): void {
  if (!registeredPlayers.includes(playerId)) {
    registeredPlayers.push(playerId);
  }
  activePlayerId = playerId;
}

function unregisterPlayer(playerId: symbol): void {
  const index = registeredPlayers.indexOf(playerId);
  if (index !== -1) {
    registeredPlayers.splice(index, 1);
  }
  if (activePlayerId === playerId) {
    activePlayerId = registeredPlayers.at(-1) ?? null;
  }
}

function setActivePlayer(playerId: symbol): void {
  if (registeredPlayers.includes(playerId)) {
    activePlayerId = playerId;
  }
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (EDITABLE_TAG_NAMES.has(target.tagName)) {
    return true;
  }
  if (target.isContentEditable) {
    return true;
  }
  return target.closest('[contenteditable="true"]') !== null;
}

function hasOpenModalOverlay(): boolean {
  return document.querySelector('[role="dialog"][aria-modal="true"]') !== null;
}

function hasModifierKeys(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}

export interface UsePlayerKeyboardShortcutsOptions {
  enabled?: boolean;
  onTogglePlay: () => void | Promise<void>;
  onToggleMute: () => void;
  onToggleFullscreen: () => void | Promise<void>;
  onSeekRelative: (deltaSeconds: number) => void;
}

export interface UsePlayerKeyboardShortcutsResult {
  markPlayerActive: () => void;
}

export function usePlayerKeyboardShortcuts({
  enabled = true,
  onTogglePlay,
  onToggleMute,
  onToggleFullscreen,
  onSeekRelative,
}: Readonly<UsePlayerKeyboardShortcutsOptions>): UsePlayerKeyboardShortcutsResult {
  const playerIdRef = useRef<symbol | null>(null);
  playerIdRef.current ??= Symbol('clipai-player');

  const handlersRef = useRef({
    onTogglePlay,
    onToggleMute,
    onToggleFullscreen,
    onSeekRelative,
  });
  handlersRef.current = {
    onTogglePlay,
    onToggleMute,
    onToggleFullscreen,
    onSeekRelative,
  };

  const markPlayerActive = useCallback(() => {
    if (playerIdRef.current) {
      setActivePlayer(playerIdRef.current);
    }
  }, []);

  useEffect(() => {
    const playerId = playerIdRef.current;
    if (!enabled || !playerId) {
      return;
    }

    registerPlayer(playerId);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (activePlayerId !== playerId) {
        return;
      }
      if (hasModifierKeys(event) || isEditableElement(event.target) || hasOpenModalOverlay()) {
        return;
      }

      const lowerKey = event.key.toLowerCase();

      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        void handlersRef.current.onTogglePlay();
        return;
      }

      if (lowerKey === 'm') {
        handlersRef.current.onToggleMute();
        return;
      }

      if (lowerKey === 'f') {
        void handlersRef.current.onToggleFullscreen();
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlersRef.current.onSeekRelative(-SEEK_STEP_SECONDS);
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        handlersRef.current.onSeekRelative(SEEK_STEP_SECONDS);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      unregisterPlayer(playerId);
    };
  }, [enabled]);

  return { markPlayerActive };
}
