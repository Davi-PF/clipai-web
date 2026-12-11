'use client';

import { useEffect, useRef } from 'react';
import {
  ADMIN_STEP_UP_INACTIVITY_NOTICE,
  useAdminStepUp,
  useOptionalAdminStepUp,
  type AdminStepUpContextValue,
} from '@/contexts/admin-step-up-context';

export {
  ADMIN_STEP_UP_INACTIVITY_NOTICE,
  useAdminStepUp,
  useOptionalAdminStepUp,
  type AdminStepUpContextValue,
};

const ACTIVITY_EVENTS: readonly (keyof WindowEventMap)[] = [
  'mousemove',
  'mousedown',
  'keydown',
  'scroll',
  'touchstart',
];

export const ADMIN_STEP_UP_REFRESH_INTERVAL_MS = 12_000;
const TIMER_TICK_MS = 1_000;

export function useAdminStepUpInactivity(enabled: boolean): void {
  const { expiresAt, clearAdminStepUp, refreshAdminStepUp, syncRemainingSeconds } =
    useAdminStepUp();

  const lastActivityAtRef = useRef<number>(Date.now());
  const lastRefreshAtRef = useRef<number>(Date.now());
  const isRefreshingRef = useRef(false);
  const callbacksRef = useRef({ clearAdminStepUp, refreshAdminStepUp, syncRemainingSeconds });
  callbacksRef.current = { clearAdminStepUp, refreshAdminStepUp, syncRemainingSeconds };

  useEffect(() => {
    if (!enabled || expiresAt === null) {
      return;
    }

    const now = Date.now();
    lastActivityAtRef.current = now;
    lastRefreshAtRef.current = now;
    callbacksRef.current.syncRemainingSeconds();

    const expireSession = () => {
      callbacksRef.current.clearAdminStepUp(ADMIN_STEP_UP_INACTIVITY_NOTICE, {
        redirectToInicio: true,
      });
    };

    const handleActivity = () => {
      if (document.visibilityState === 'visible') {
        lastActivityAtRef.current = Date.now();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        return;
      }
      if (Date.now() >= expiresAt) {
        expireSession();
        return;
      }
      callbacksRef.current.syncRemainingSeconds();
    };

    const attemptSilentRefresh = async () => {
      if (isRefreshingRef.current) {
        return;
      }
      isRefreshingRef.current = true;
      try {
        const refreshed = await callbacksRef.current.refreshAdminStepUp();
        if (refreshed) {
          lastRefreshAtRef.current = Date.now();
        }
      } catch {
        // Erros 403 ADMIN_STEP_UP_REQUIRED já limpam a sessão no api-client
      } finally {
        isRefreshingRef.current = false;
      }
    };

    const handleTick = () => {
      const currentNow = Date.now();
      if (currentNow >= expiresAt) {
        expireSession();
        return;
      }

      callbacksRef.current.syncRemainingSeconds();

      const isVisible = document.visibilityState === 'visible';
      const hasRecentInteraction = lastActivityAtRef.current > lastRefreshAtRef.current;
      const isRefreshDue =
        currentNow - lastRefreshAtRef.current >= ADMIN_STEP_UP_REFRESH_INTERVAL_MS;

      if (isVisible && hasRecentInteraction && isRefreshDue) {
        void attemptSilentRefresh();
      }
    };

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, handleActivity, { passive: true });
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    const intervalId = window.setInterval(handleTick, TIMER_TICK_MS);

    return () => {
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, handleActivity);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [enabled, expiresAt]);
}
