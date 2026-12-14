'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOptionalToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { clipsService } from '@/services/clips-service';
import {
  TIMELINE_REACTION_EMOJIS,
  type TimelineReactionEmoji,
  type TimelineReactionItem,
  type ToggleTimelineReactionResponse,
} from '@/types/api';

const MAX_FLOATING_PER_SECOND = 3;
const MAX_VISIBLE_BUBBLES = 9;
const FLOATING_BUBBLE_LIFETIME_MS = 1650;

export interface FloatingReactionBubble {
  id: string;
  emoji: TimelineReactionEmoji;
  offsetIndex: number;
}

export interface TimelineReactionMarker {
  timestampSeconds: number;
  topEmoji: TimelineReactionEmoji;
  topCount: number;
  totalCount: number;
  items: TimelineReactionItem[];
}

export interface TimelineReactionSummary {
  emoji: TimelineReactionEmoji;
  count: number;
  reactedByMe: boolean;
}

export function formatTimelineSecond(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function groupReactionsBySecond(
  reactions: readonly TimelineReactionItem[],
): TimelineReactionMarker[] {
  const bucketMap = new Map<number, TimelineReactionItem[]>();

  for (const item of reactions) {
    if (item.count <= 0) {
      continue;
    }
    const bucket = bucketMap.get(item.timestampSeconds) ?? [];
    bucket.push(item);
    bucketMap.set(item.timestampSeconds, bucket);
  }

  const markers: TimelineReactionMarker[] = [];

  for (const [timestampSeconds, items] of bucketMap.entries()) {
    const sorted = [...items].sort((a, b) => b.count - a.count);
    const primary = sorted[0];
    if (!primary) {
      continue;
    }
    const totalCount = sorted.reduce((sum, item) => sum + item.count, 0);
    markers.push({
      timestampSeconds,
      topEmoji: primary.emoji,
      topCount: primary.count,
      totalCount,
      items: sorted,
    });
  }

  return markers.sort((a, b) => a.timestampSeconds - b.timestampSeconds);
}

export function getEmojiTotals(
  reactions: readonly TimelineReactionItem[],
): Record<TimelineReactionEmoji, number> {
  const totals = {} as Record<TimelineReactionEmoji, number>;
  for (const emoji of TIMELINE_REACTION_EMOJIS) {
    totals[emoji] = 0;
  }
  for (const item of reactions) {
    if (item.count > 0) {
      totals[item.emoji] += item.count;
    }
  }
  return totals;
}

export function getTopClipReactions(
  reactions: readonly TimelineReactionItem[],
  maxItems = 4,
): TimelineReactionSummary[] {
  const summaryMap = new Map<TimelineReactionEmoji, TimelineReactionSummary>();

  for (const item of reactions) {
    if (item.count <= 0) {
      continue;
    }
    const existing = summaryMap.get(item.emoji);
    if (existing) {
      existing.count += item.count;
      if (item.reactedByMe === true) {
        existing.reactedByMe = true;
      }
    } else {
      summaryMap.set(item.emoji, {
        emoji: item.emoji,
        count: item.count,
        reactedByMe: item.reactedByMe === true,
      });
    }
  }

  return Array.from(summaryMap.values())
    .sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count;
      }
      return TIMELINE_REACTION_EMOJIS.indexOf(a.emoji) - TIMELINE_REACTION_EMOJIS.indexOf(b.emoji);
    })
    .slice(0, maxItems);
}

export function getActiveEmojisAtSecond(
  reactions: readonly TimelineReactionItem[],
  currentSecond: number,
): Set<TimelineReactionEmoji> {
  const active = new Set<TimelineReactionEmoji>();
  for (const item of reactions) {
    if (item.timestampSeconds === currentSecond && item.reactedByMe === true && item.count > 0) {
      active.add(item.emoji);
    }
  }
  return active;
}

export function applyOptimisticReactionToggle(
  prev: readonly TimelineReactionItem[],
  timestampSeconds: number,
  emoji: TimelineReactionEmoji,
): { next: TimelineReactionItem[]; added: boolean } {
  const index = prev.findIndex(
    (item) => item.timestampSeconds === timestampSeconds && item.emoji === emoji,
  );

  if (index === -1) {
    return {
      next: [...prev, { timestampSeconds, emoji, count: 1, reactedByMe: true }],
      added: true,
    };
  }

  const existing = prev[index]!;
  const nextReacted = !existing.reactedByMe;
  const nextCount = Math.max(0, existing.count + (nextReacted ? 1 : -1));
  const next = prev.filter((_, idx) => idx !== index);

  if (nextCount > 0) {
    next.push({
      timestampSeconds,
      emoji,
      count: nextCount,
      reactedByMe: nextReacted,
    });
  }

  return { next, added: nextReacted };
}

export function applyServerReactionResult(
  prev: readonly TimelineReactionItem[],
  result: ToggleTimelineReactionResponse,
): TimelineReactionItem[] {
  const filtered = prev.filter(
    (item) => !(item.timestampSeconds === result.timestampSeconds && item.emoji === result.emoji),
  );
  if (result.count <= 0) {
    return filtered;
  }
  return [
    ...filtered,
    {
      timestampSeconds: result.timestampSeconds,
      emoji: result.emoji,
      count: result.count,
      reactedByMe: result.reacted,
    },
  ];
}

export interface UseClipTimelineReactionsOptions {
  clipId?: string;
  enabled?: boolean;
  isAuthenticated: boolean;
  onRequireAuth?: () => void;
}

export interface UseClipTimelineReactionsResult {
  reactions: TimelineReactionItem[];
  markers: TimelineReactionMarker[];
  emojiTotals: Record<TimelineReactionEmoji, number>;
  topReactions: TimelineReactionSummary[];
  floatingBubbles: FloatingReactionBubble[];
  isPending: (timestampSeconds: number, emoji: TimelineReactionEmoji) => boolean;
  getActiveAtSecond: (second: number) => Set<TimelineReactionEmoji>;
  toggleReaction: (timestampSeconds: number, emoji: TimelineReactionEmoji) => Promise<void>;
  handlePlaybackTimeUpdate: (currentTime: number, isPlaying: boolean) => void;
  resetTriggeredSeconds: () => void;
}

export function useClipTimelineReactions({
  clipId,
  enabled = Boolean(clipId),
  isAuthenticated,
  onRequireAuth,
}: Readonly<UseClipTimelineReactionsOptions>): UseClipTimelineReactionsResult {
  const toast = useOptionalToast();
  const [reactions, setReactions] = useState<TimelineReactionItem[]>([]);
  const [floatingBubbles, setFloatingBubbles] = useState<FloatingReactionBubble[]>([]);
  const [pendingKeys, setPendingKeys] = useState<Set<string>>(() => new Set());

  const reactionsRef = useRef<TimelineReactionItem[]>(reactions);
  reactionsRef.current = reactions;

  const triggeredSecondsRef = useRef<Set<number>>(new Set());
  const lastObservedSecondRef = useRef<number>(-1);
  const bubbleCounterRef = useRef(0);
  const bubbleTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const clearAllBubbleTimers = useCallback(() => {
    for (const timer of bubbleTimersRef.current.values()) {
      clearTimeout(timer);
    }
    bubbleTimersRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      clearAllBubbleTimers();
    };
  }, [clearAllBubbleTimers]);

  useEffect(() => {
    triggeredSecondsRef.current.clear();
    lastObservedSecondRef.current = -1;
    clearAllBubbleTimers();
    setFloatingBubbles([]);
    setReactions([]);

    if (!enabled || !clipId) {
      return;
    }

    let isCancelled = false;

    void clipsService
      .fetchClipTimelineReactions(clipId)
      .then((response) => {
        if (!isCancelled) {
          setReactions(response.reactions);
        }
      })
      .catch(() => {
        // Não bloqueia reprodução se o endpoint falhar ou estiver indisponível
      });

    return () => {
      isCancelled = true;
    };
  }, [clipId, enabled, clearAllBubbleTimers]);

  const spawnFloatingBubbles = useCallback((emojis: readonly TimelineReactionEmoji[]) => {
    const selected = emojis.slice(0, MAX_FLOATING_PER_SECOND);
    if (selected.length === 0) {
      return;
    }

    const newBubbles: FloatingReactionBubble[] = selected.map((emoji, offsetIndex) => {
      bubbleCounterRef.current += 1;
      return {
        id: `bubble-${bubbleCounterRef.current}`,
        emoji,
        offsetIndex,
      };
    });

    setFloatingBubbles((prev) => [...prev, ...newBubbles].slice(-MAX_VISIBLE_BUBBLES));

    for (const bubble of newBubbles) {
      const timer = setTimeout(() => {
        bubbleTimersRef.current.delete(bubble.id);
        setFloatingBubbles((prev) => prev.filter((item) => item.id !== bubble.id));
      }, FLOATING_BUBBLE_LIFETIME_MS);
      bubbleTimersRef.current.set(bubble.id, timer);
    }
  }, []);

  const resetTriggeredSeconds = useCallback(() => {
    triggeredSecondsRef.current.clear();
    lastObservedSecondRef.current = -1;
  }, []);

  const handlePlaybackTimeUpdate = useCallback(
    (currentTime: number, isPlaying: boolean) => {
      if (!enabled || !isPlaying) {
        return;
      }

      const currentSecond = Math.floor(Math.max(0, currentTime));
      if (lastObservedSecondRef.current >= 0 && currentSecond < lastObservedSecondRef.current) {
        triggeredSecondsRef.current.clear();
      }
      lastObservedSecondRef.current = currentSecond;

      if (triggeredSecondsRef.current.has(currentSecond)) {
        return;
      }

      const matching = reactionsRef.current
        .filter((item) => item.timestampSeconds === currentSecond && item.count > 0)
        .sort((a, b) => b.count - a.count);

      if (matching.length === 0) {
        return;
      }

      triggeredSecondsRef.current.add(currentSecond);
      spawnFloatingBubbles(matching.slice(0, MAX_FLOATING_PER_SECOND).map((item) => item.emoji));
    },
    [enabled, spawnFloatingBubbles],
  );

  const toggleReaction = useCallback(
    async (rawTimestampSeconds: number, emoji: TimelineReactionEmoji) => {
      if (!enabled || !clipId) {
        return;
      }

      if (!isAuthenticated) {
        if (onRequireAuth) {
          onRequireAuth();
        } else {
          toast?.warning('Faça login para reagir aos momentos deste clipe.');
        }
        return;
      }

      const timestampSeconds = Math.max(0, Math.floor(rawTimestampSeconds));
      const key = `${timestampSeconds}:${emoji}`;
      if (pendingKeys.has(key)) {
        return;
      }

      const snapshot = reactionsRef.current;
      const { next: optimisticReactions, added } = applyOptimisticReactionToggle(
        snapshot,
        timestampSeconds,
        emoji,
      );

      setPendingKeys((prev) => new Set(prev).add(key));
      setReactions(optimisticReactions);
      if (added) {
        spawnFloatingBubbles([emoji]);
      }

      try {
        const result = await clipsService.toggleClipTimelineReaction(clipId, {
          timestampSeconds,
          emoji,
        });
        setReactions((prev) => applyServerReactionResult(prev, result));
      } catch (err: unknown) {
        setReactions(snapshot);
        const message =
          err instanceof ApiClientError
            ? err.message
            : 'Não foi possível registrar sua reação. Tente novamente.';
        toast?.error(message);
      } finally {
        setPendingKeys((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
    },
    [clipId, enabled, isAuthenticated, onRequireAuth, pendingKeys, spawnFloatingBubbles, toast],
  );

  const markers = useMemo(() => groupReactionsBySecond(reactions), [reactions]);
  const emojiTotals = useMemo(() => getEmojiTotals(reactions), [reactions]);
  const topReactions = useMemo(() => getTopClipReactions(reactions, 4), [reactions]);

  const isPending = useCallback(
    (timestampSeconds: number, emoji: TimelineReactionEmoji) =>
      pendingKeys.has(`${Math.max(0, Math.floor(timestampSeconds))}:${emoji}`),
    [pendingKeys],
  );

  const getActiveAtSecond = useCallback(
    (second: number) => getActiveEmojisAtSecond(reactions, Math.max(0, Math.floor(second))),
    [reactions],
  );

  return {
    reactions,
    markers,
    emojiTotals,
    topReactions,
    floatingBubbles,
    isPending,
    getActiveAtSecond,
    toggleReaction,
    handlePlaybackTimeUpdate,
    resetTriggeredSeconds,
  };
}

export { TIMELINE_REACTION_EMOJIS };
