'use client';

import type { ReactNode } from 'react';
import { AdminStepUpProvider } from '@/contexts/admin-step-up-context';
import { AuthProvider } from '@/contexts/auth-context';
import { NotificationsProvider } from '@/contexts/notifications-context';
import { SidebarProvider } from '@/contexts/sidebar-context';
import { ToastProvider } from '@/contexts/toast-context';
import { ToastViewport } from '@/components/ui/Toast';

export function AppProviders({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <ToastProvider>
      <AuthProvider>
        <AdminStepUpProvider>
          <NotificationsProvider>
            <SidebarProvider>
              {children}
              <ToastViewport />
            </SidebarProvider>
          </NotificationsProvider>
        </AdminStepUpProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
