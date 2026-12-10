'use client';

import { useRouter } from 'next/navigation';
import { useOptionalAdminStepUp } from '@/hooks/useAdminStepUp';

const TOOLTIP_BASE_CLASS =
  'pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-[6px] border border-border-muted bg-bg-deep px-2 py-0.5 font-mono text-[11px] text-text-primary opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100';

function ShieldUserIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <circle cx="12" cy="10.5" r="2.2" />
      <path d="M8.5 16.8a4.2 4.2 0 0 1 7 0" />
    </svg>
  );
}

export interface AdminShortcutLinkProps {
  isActive: boolean;
  testId?: string;
  tooltipPlacement?: 'top' | 'bottom';
}

export function AdminShortcutLink({
  isActive,
  testId = 'sidebar-admin-shortcut',
  tooltipPlacement = 'top',
}: Readonly<AdminShortcutLinkProps>) {
  const router = useRouter();
  const adminStepUp = useOptionalAdminStepUp();
  const tooltipOffsetClass =
    tooltipPlacement === 'bottom' ? 'top-full mt-1.5' : 'bottom-full mb-1.5';

  const handleClick = () => {
    if (!adminStepUp) {
      router.push('/admin/dashboard');
      return;
    }

    if (adminStepUp.getValidStepUpToken()) {
      router.push('/admin/dashboard');
      return;
    }

    adminStepUp.openStepUpModal({ targetPath: '/admin/dashboard' });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      data-testid={testId}
      aria-label="Painel Admin"
      title="Painel Admin"
      aria-current={isActive ? 'page' : undefined}
      className="group relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border-0 bg-transparent text-[#2EB886] transition-colors hover:bg-[#334B60]/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]/60"
    >
      <ShieldUserIcon />
      <span role="tooltip" className={`${TOOLTIP_BASE_CLASS} ${tooltipOffsetClass}`}>
        Painel Admin
      </span>
    </button>
  );
}
