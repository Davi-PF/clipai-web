'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import * as nextNavigation from 'next/navigation';
import { useRouter } from 'next/navigation';
import { AdminStepUpModal } from '@/components/admin/AdminStepUpModal';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/hooks/useAuth';
import {
  clearAdminStepUpSession,
  setAdminStepUpRequiredHandler,
  setAdminStepUpSession,
} from '@/lib/api-client';
import { adminService } from '@/services/admin-service';
import type { AdminStepUpResponse } from '@/types/api';

export const ADMIN_STEP_UP_INACTIVITY_NOTICE = 'Sessão administrativa expirada por inatividade.';
export const ADMIN_FALLBACK_INICIO_ROUTE = '/dashboard';

export interface OpenStepUpModalOptions {
  notice?: string | null;
  targetPath?: string | null;
}

export interface ClearAdminStepUpOptions {
  reopenModal?: boolean;
  redirectToInicio?: boolean;
}

export interface AdminStepUpContextValue {
  stepUpToken: string | null;
  expiresAt: number | null;
  hasValidSession: boolean;
  isExitingAdmin: boolean;
  remainingSeconds: number;
  isModalOpen: boolean;
  modalNotice: string | null;
  openStepUpModal: (options?: OpenStepUpModalOptions) => void;
  closeStepUpModal: () => void;
  verifyAdminStepUp: (code: string) => Promise<AdminStepUpResponse>;
  refreshAdminStepUp: () => Promise<AdminStepUpResponse | null>;
  getValidStepUpToken: () => string | null;
  clearAdminStepUp: (reason?: string | null, options?: ClearAdminStepUpOptions) => void;
  syncRemainingSeconds: () => number;
}

const AdminStepUpContext = createContext<AdminStepUpContextValue | null>(null);

export function parseStepUpExpiresAt(response: AdminStepUpResponse): number {
  const parsed = Date.parse(response.expiresAt);
  if (Number.isFinite(parsed) && parsed > Date.now()) {
    return parsed;
  }
  return Date.now() + Math.max(0, response.expiresInSeconds) * 1000;
}

export function computeRemainingSeconds(expiresAt: number | null, now = Date.now()): number {
  if (expiresAt === null) {
    return 0;
  }
  return Math.max(0, Math.ceil((expiresAt - now) / 1000));
}

function resolveUsePathnameHook(): () => string | null {
  if ('usePathname' in nextNavigation) {
    try {
      const candidate = nextNavigation.usePathname;
      if (typeof candidate === 'function') {
        return candidate;
      }
    } catch {
      // Fallback when next/navigation mock omits usePathname
    }
  }
  return () => (typeof window === 'undefined' ? null : window.location.pathname);
}

const usePathnameOrFallback = resolveUsePathnameHook();

export function AdminStepUpProvider({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const pathname = usePathnameOrFallback();
  const { user, isLoading } = useAuth();
  const { warning } = useToast();

  const [stepUpToken, setStepUpToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalNotice, setModalNotice] = useState<string | null>(null);
  const [isExitingAdmin, setIsExitingAdmin] = useState(false);

  const tokenRef = useRef<string | null>(null);
  const expiresAtRef = useRef<number | null>(null);
  const redirectTargetRef = useRef<string | null>(null);
  const wasInAdminRouteRef = useRef(false);
  const routerRef = useRef(router);
  routerRef.current = router;

  const isOnAdminRoute = Boolean(pathname?.startsWith('/admin'));

  const applySession = useCallback((response: AdminStepUpResponse): number => {
    const nextExpiresAt = parseStepUpExpiresAt(response);
    tokenRef.current = response.stepUpToken;
    expiresAtRef.current = nextExpiresAt;
    setAdminStepUpSession(response.stepUpToken, nextExpiresAt);
    setStepUpToken(response.stepUpToken);
    setExpiresAt(nextExpiresAt);
    setRemainingSeconds(computeRemainingSeconds(nextExpiresAt));
    setIsExitingAdmin(false);
    return nextExpiresAt;
  }, []);

  const clearAdminStepUp = useCallback(
    (reason?: string | null, options?: ClearAdminStepUpOptions) => {
      tokenRef.current = null;
      expiresAtRef.current = null;
      clearAdminStepUpSession();
      setStepUpToken(null);
      setExpiresAt(null);
      setRemainingSeconds(0);

      if (options?.redirectToInicio) {
        redirectTargetRef.current = null;
        setIsModalOpen(false);
        setModalNotice(null);
        setIsExitingAdmin(true);
        routerRef.current.replace(ADMIN_FALLBACK_INICIO_ROUTE);
        warning(reason ?? ADMIN_STEP_UP_INACTIVITY_NOTICE);
        return;
      }

      if (options?.reopenModal) {
        redirectTargetRef.current = null;
        setIsExitingAdmin(false);
        setModalNotice(reason ?? null);
        setIsModalOpen(true);
      } else if (reason !== undefined) {
        setModalNotice(reason);
      }
    },
    [warning],
  );

  const openStepUpModal = useCallback((options?: OpenStepUpModalOptions) => {
    redirectTargetRef.current = options?.targetPath ?? null;
    setIsExitingAdmin(false);
    if (options?.notice !== undefined) {
      setModalNotice(options.notice);
    }
    setIsModalOpen(true);
  }, []);

  const closeStepUpModal = useCallback(() => {
    redirectTargetRef.current = null;
    setIsModalOpen(false);
    setModalNotice(null);
  }, []);

  const getValidStepUpToken = useCallback((): string | null => {
    const currentToken = tokenRef.current;
    const currentExpiresAt = expiresAtRef.current;
    if (!currentToken || currentExpiresAt === null) {
      return null;
    }
    if (currentExpiresAt <= Date.now()) {
      return null;
    }
    return currentToken;
  }, []);

  const syncRemainingSeconds = useCallback((): number => {
    const nextSeconds = computeRemainingSeconds(expiresAtRef.current);
    setRemainingSeconds(nextSeconds);
    return nextSeconds;
  }, []);

  const verifyAdminStepUp = useCallback(
    async (code: string): Promise<AdminStepUpResponse> => {
      const response = await adminService.verifyStepUp({ code });
      applySession(response);
      setIsModalOpen(false);
      setModalNotice(null);

      const targetPath = redirectTargetRef.current;
      redirectTargetRef.current = null;
      if (targetPath && pathname !== targetPath) {
        routerRef.current.push(targetPath);
      }

      return response;
    },
    [applySession, pathname],
  );

  const refreshAdminStepUp = useCallback(async (): Promise<AdminStepUpResponse | null> => {
    const activeToken = getValidStepUpToken();
    if (!activeToken) {
      return null;
    }

    const response = await adminService.refreshStepUp(activeToken);
    applySession(response);
    return response;
  }, [applySession, getValidStepUpToken]);

  const handleModalSubmitCode = useCallback(
    async (code: string): Promise<void> => {
      await verifyAdminStepUp(code);
    },
    [verifyAdminStepUp],
  );

  const handleModalCancel = useCallback(() => {
    closeStepUpModal();
    if (isOnAdminRoute && !getValidStepUpToken()) {
      setIsExitingAdmin(true);
      routerRef.current.replace(ADMIN_FALLBACK_INICIO_ROUTE);
    }
  }, [closeStepUpModal, getValidStepUpToken, isOnAdminRoute]);

  const handleNavigateToSecuritySettings = useCallback(() => {
    closeStepUpModal();
    setIsExitingAdmin(true);
    routerRef.current.push('/settings?tab=security');
  }, [closeStepUpModal]);

  // Intercepta HTTP 403 ADMIN_STEP_UP_REQUIRED em qualquer requisição /api/v1/admin/*
  useEffect(() => {
    setAdminStepUpRequiredHandler((message?: string) => {
      if (isOnAdminRoute) {
        clearAdminStepUp(message ?? ADMIN_STEP_UP_INACTIVITY_NOTICE, {
          redirectToInicio: true,
        });
        return;
      }
      clearAdminStepUp(message ?? ADMIN_STEP_UP_INACTIVITY_NOTICE, { reopenModal: true });
    });

    return () => {
      setAdminStepUpRequiredHandler(null);
    };
  }, [clearAdminStepUp, isOnAdminRoute]);

  // Limpa sessão administrativa se o usuário fizer logout ou perder permissão admin
  useEffect(() => {
    if (isLoading) {
      return;
    }
    if (!user || user.is_admin !== true) {
      clearAdminStepUp(null, { reopenModal: false });
      closeStepUpModal();
    }
  }, [clearAdminStepUp, closeStepUpModal, isLoading, user]);

  // Limpa sessão administrativa imediatamente ao sair das rotas /admin/*
  useEffect(() => {
    if (isOnAdminRoute) {
      wasInAdminRouteRef.current = true;
      return;
    }
    setIsExitingAdmin(false);
    if (wasInAdminRouteRef.current) {
      wasInAdminRouteRef.current = false;
      clearAdminStepUp(null, { reopenModal: false });
    }
  }, [clearAdminStepUp, isOnAdminRoute]);

  const hasValidSession = Boolean(stepUpToken && expiresAt !== null && expiresAt > Date.now());

  const value = useMemo<AdminStepUpContextValue>(
    () => ({
      stepUpToken,
      expiresAt,
      hasValidSession,
      isExitingAdmin,
      remainingSeconds,
      isModalOpen,
      modalNotice,
      openStepUpModal,
      closeStepUpModal,
      verifyAdminStepUp,
      refreshAdminStepUp,
      getValidStepUpToken,
      clearAdminStepUp,
      syncRemainingSeconds,
    }),
    [
      stepUpToken,
      expiresAt,
      hasValidSession,
      isExitingAdmin,
      remainingSeconds,
      isModalOpen,
      modalNotice,
      openStepUpModal,
      closeStepUpModal,
      verifyAdminStepUp,
      refreshAdminStepUp,
      getValidStepUpToken,
      clearAdminStepUp,
      syncRemainingSeconds,
    ],
  );

  return (
    <AdminStepUpContext.Provider value={value}>
      {children}
      <AdminStepUpModal
        isOpen={isModalOpen}
        notice={modalNotice}
        isOnAdminRoute={isOnAdminRoute}
        onSubmitCode={handleModalSubmitCode}
        onCancel={handleModalCancel}
        onNavigateToSecuritySettings={handleNavigateToSecuritySettings}
      />
    </AdminStepUpContext.Provider>
  );
}

export function useAdminStepUp(): AdminStepUpContextValue {
  const context = useContext(AdminStepUpContext);
  if (!context) {
    throw new Error('useAdminStepUp deve ser utilizado dentro de um AdminStepUpProvider.');
  }
  return context;
}

export function useOptionalAdminStepUp(): AdminStepUpContextValue | null {
  return useContext(AdminStepUpContext);
}
