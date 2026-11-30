import Link from 'next/link';
import type { ReactNode } from 'react';
import { User } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';

export interface AuthCardShellProps {
  title?: string;
  subtitle?: string;
  hideHeader?: boolean;
  showEmblem?: boolean;
  emblemIcon?: ReactNode;
  dockedFooter?: ReactNode;
  children: ReactNode;
}

export function AuthCardShell({
  title,
  subtitle,
  hideHeader = false,
  showEmblem = true,
  emblemIcon,
  dockedFooter,
  children,
}: Readonly<AuthCardShellProps>) {
  const hasCardTitle = Boolean(title && !hideHeader);

  return (
    <main className="custom-scrollbar relative flex h-dvh flex-col overflow-y-auto overflow-x-hidden bg-[#061C2C] text-[#B7C7D6] [scrollbar-gutter:auto]">
      {/* Fundo atmosférico limpo: iluminação radial difusa e ondas sutis */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-[#2EB886]/12 blur-[140px]" />
        <div className="absolute -bottom-36 -right-28 h-[460px] w-[460px] rounded-full bg-[#1D6F56]/20 blur-[140px]" />
        <div className="absolute left-1/2 top-1/3 h-[340px] w-[540px] -translate-x-1/2 rounded-full bg-[#193347]/35 blur-[120px]" />

        <svg
          className="absolute inset-0 h-full w-full opacity-35"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M-80 650 C 260 520, 560 760, 920 620 C 1180 520, 1340 580, 1520 490"
            stroke="#2EB886"
            strokeOpacity="0.18"
            strokeWidth="1.5"
          />
          <path
            d="M-80 710 C 300 590, 620 810, 980 680 C 1220 595, 1370 645, 1520 570"
            stroke="#4F6478"
            strokeOpacity="0.28"
            strokeWidth="1.25"
          />
          <path
            d="M-60 220 C 280 130, 580 280, 960 160 C 1200 85, 1360 145, 1520 95"
            stroke="#4F6478"
            strokeOpacity="0.2"
            strokeWidth="1.25"
          />
        </svg>
      </div>

      <div className="relative z-10 mx-auto my-auto w-full max-w-md px-4 pb-5 pt-4 sm:px-6 sm:py-10">
        <div className={`relative ${showEmblem ? 'pt-7 sm:pt-9' : ''}`}>
          {showEmblem && (
            <div
              data-testid="auth-top-emblem"
              aria-hidden="true"
              className="absolute left-1/2 top-0 z-20 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border border-[#4F6478]/70 bg-[#061C2C] shadow-[0_0_24px_rgba(46,184,134,0.18)] sm:h-[72px] sm:w-[72px]"
            >
              <svg
                viewBox="0 0 56 56"
                fill="none"
                className="h-11 w-11 drop-shadow-[0_0_6px_rgba(46,184,134,0.45)] sm:h-14 sm:w-14"
              >
                <polygon
                  points="28,3 50,15.5 50,40.5 28,53 6,40.5 6,15.5"
                  stroke="#2EB886"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[#B7C7D6]">
                {emblemIcon ?? <User className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.75} />}
              </span>
            </div>
          )}

          <section
            aria-labelledby={hasCardTitle ? 'auth-card-title' : undefined}
            className={`relative overflow-hidden rounded-2xl border border-[#4F6478]/60 bg-[#193347]/75 px-5 pb-5 shadow-[0_24px_60px_rgba(6,28,44,0.65),0_0_32px_rgba(46,184,134,0.08)] backdrop-blur-md sm:px-8 sm:pb-7 ${
              showEmblem ? 'pt-9 sm:pt-12' : 'pt-6 sm:pt-8'
            }`}
          >
            {/* Moldura interna HUD discreta com cantos chanfrados */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-2.5">
              <svg
                viewBox="0 0 400 500"
                fill="none"
                preserveAspectRatio="none"
                className="h-full w-full"
              >
                <polygon
                  points="14,1 386,1 399,14 399,486 386,499 14,499 1,486 1,14"
                  stroke="#4F6478"
                  strokeOpacity="0.3"
                  strokeWidth="1"
                />
                <polyline
                  points="1,34 1,14 14,1 34,1"
                  stroke="#2EB886"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
                <polyline
                  points="366,1 386,1 399,14 399,34"
                  stroke="#2EB886"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
                <polyline
                  points="1,466 1,486 14,499 34,499"
                  stroke="#2EB886"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
                <polyline
                  points="366,499 386,499 399,486 399,466"
                  stroke="#2EB886"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
              </svg>
            </div>

            <div className="relative z-10">
              {!hideHeader && (
                <header className="mb-3.5 flex flex-col items-center space-y-1 text-center sm:mb-6 sm:space-y-2.5">
                  <Link
                    href="/"
                    className="inline-flex items-center rounded-control px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EB886]"
                  >
                    <BrandLogo variant="horizontal" size="md" showBeta />
                  </Link>

                  {title && (
                    <h1
                      id="auth-card-title"
                      className="font-display text-display-lg uppercase tracking-[0.06em] text-[#B7C7D6]"
                    >
                      {title}
                    </h1>
                  )}

                  {subtitle && (
                    <p className="font-mono text-mono-meta text-[#91A1B2]">{subtitle}</p>
                  )}
                </header>
              )}

              {children}
            </div>
          </section>

          {dockedFooter && (
            <footer
              data-testid="auth-docked-tab"
              className="mx-auto -mt-px w-[86%] rounded-b-xl border border-t-0 border-[#4F6478]/50 bg-[#193347]/65 px-4 py-2.5 text-center font-mono text-mono-meta text-[#91A1B2] backdrop-blur-md sm:py-3"
            >
              {dockedFooter}
            </footer>
          )}
        </div>
      </div>
    </main>
  );
}
