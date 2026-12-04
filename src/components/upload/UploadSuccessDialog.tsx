'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { getClipShareSlug, type Clip } from '@/types/clip';

type LaunchAction = 'navigate' | 'close';

const LAUNCH_DURATION_MS = 350;

interface ShockwaveParticle {
  id: string;
  tx: string;
  ty: string;
  sizeClass: string;
  colorClass: string;
}

const SHOCKWAVE_PARTICLES: readonly ShockwaveParticle[] = [
  { id: 'p-n', tx: '0px', ty: '-170px', sizeClass: 'h-2.5 w-2.5', colorClass: 'bg-[#7CE8C1]' },
  { id: 'p-ne', tx: '126px', ty: '-124px', sizeClass: 'h-2 w-2', colorClass: 'bg-[#2EB886]' },
  { id: 'p-e', tx: '176px', ty: '-8px', sizeClass: 'h-2.5 w-2.5', colorClass: 'bg-[#FFFFFF]' },
  { id: 'p-se', tx: '122px', ty: '116px', sizeClass: 'h-2 w-2', colorClass: 'bg-[#7CE8C1]' },
  { id: 'p-s', tx: '4px', ty: '164px', sizeClass: 'h-2 w-2', colorClass: 'bg-[#2EB886]' },
  { id: 'p-sw', tx: '-124px', ty: '118px', sizeClass: 'h-2.5 w-2.5', colorClass: 'bg-[#7CE8C1]' },
  { id: 'p-w', tx: '-174px', ty: '6px', sizeClass: 'h-2 w-2', colorClass: 'bg-[#FFFFFF]' },
  { id: 'p-nw', tx: '-128px', ty: '-122px', sizeClass: 'h-2.5 w-2.5', colorClass: 'bg-[#2EB886]' },
];

const ROCKET_KEYFRAME_STYLES = `
  @keyframes clipai-rocket-float {
    0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
    45% { transform: translate3d(0, -7px, 0) rotate(-1.4deg); }
    75% { transform: translate3d(0, 2px, 0) rotate(1deg); }
  }
  @keyframes clipai-rocket-blastoff {
    0% { transform: translate3d(0, 0, 0) scale(1); }
    18% { transform: translate3d(0, 7px, 0) scale(0.96); }
    100% { transform: translate3d(0, -110vh, 0) scale(1.15); }
  }
  @keyframes clipai-rocket-forward {
    0% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
    30% { transform: translate3d(0, -14px, 0) scale(1.14); opacity: 1; }
    100% { transform: translate3d(0, -48px, 0) scale(1.35); opacity: 0; }
  }
  @keyframes clipai-flame-pulse {
    0% { transform: translate3d(0, 0, 0) scaleY(0.86) scaleX(0.94); opacity: 0.88; }
    100% { transform: translate3d(0, 0, 0) scaleY(1.14) scaleX(1.06); opacity: 1; }
  }
  @keyframes clipai-flame-boost {
    0% { transform: translate3d(0, 0, 0) scaleY(1.2) scaleX(1.08); opacity: 0.95; }
    45% { transform: translate3d(0, 0, 0) scaleY(2.35) scaleX(1.32); opacity: 1; }
    100% { transform: translate3d(0, 0, 0) scaleY(2.7) scaleX(1.4); opacity: 1; }
  }
  @keyframes clipai-launch-trail-expand {
    0% { transform: translate3d(0, 0, 0) scaleY(0.2); opacity: 0; }
    25% { transform: translate3d(0, 0, 0) scaleY(1); opacity: 0.95; }
    100% { transform: translate3d(0, 0, 0) scaleY(2.6); opacity: 0; }
  }
  @keyframes clipai-star-twinkle {
    0%, 100% { opacity: 0.28; }
    50% { opacity: 0.95; }
  }
  @keyframes clipai-cloud-drift-slow {
    0%, 100% { transform: translate3d(-6px, 0, 0); }
    50% { transform: translate3d(6px, 0, 0); }
  }
  @keyframes clipai-cloud-drift-mid {
    0%, 100% { transform: translate3d(5px, 0, 0); }
    50% { transform: translate3d(-5px, 0, 0); }
  }
  .clipai-rocket-body {
    transform-origin: 200px 92px;
    animation: clipai-rocket-float 3.6s ease-in-out infinite;
  }
  .clipai-rocket-body--navigate {
    animation: clipai-rocket-blastoff 350ms cubic-bezier(0.32, 0, 0.2, 1) forwards;
  }
  .clipai-rocket-body--close {
    animation: clipai-rocket-forward 350ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .clipai-rocket-flame {
    transform-origin: 200px 128px;
    animation: clipai-flame-pulse 0.48s ease-in-out infinite alternate;
  }
  .clipai-rocket-flame--boost {
    animation: clipai-flame-boost 350ms ease-out forwards;
  }
  .clipai-launch-trail {
    transform-origin: 200px 128px;
    animation: clipai-launch-trail-expand 350ms ease-out forwards;
  }
  .clipai-star-a {
    animation: clipai-star-twinkle 2.8s ease-in-out infinite;
  }
  .clipai-star-b {
    animation: clipai-star-twinkle 3.7s ease-in-out 0.9s infinite;
  }
  .clipai-cloud-back {
    animation: clipai-cloud-drift-slow 9.5s ease-in-out infinite;
  }
  .clipai-cloud-mid {
    animation: clipai-cloud-drift-mid 7.5s ease-in-out infinite;
  }
  @media (prefers-reduced-motion: reduce) {
    .clipai-rocket-body,
    .clipai-rocket-body--navigate,
    .clipai-rocket-body--close,
    .clipai-rocket-flame,
    .clipai-rocket-flame--boost,
    .clipai-launch-trail,
    .clipai-star-a,
    .clipai-star-b,
    .clipai-cloud-back,
    .clipai-cloud-mid {
      animation: none !important;
    }
  }
`;

const SHOCKWAVE_KEYFRAME_STYLES = `
  @keyframes clipai-shockwave-outer {
    0% { transform: translate3d(0, 0, 0) scale(0.2); opacity: 0.92; }
    100% { transform: translate3d(0, 0, 0) scale(3.4); opacity: 0; }
  }
  @keyframes clipai-shockwave-inner {
    0% { transform: translate3d(0, 0, 0) scale(0.15); opacity: 0.85; }
    100% { transform: translate3d(0, 0, 0) scale(2.6); opacity: 0; }
  }
  @keyframes clipai-particle-burst {
    0% { transform: translate3d(0, 0, 0) scale(1.1); opacity: 1; }
    100% { transform: translate3d(var(--tx), var(--ty), 0) scale(0.15); opacity: 0; }
  }
  .clipai-shockwave-outer {
    animation: clipai-shockwave-outer 350ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  .clipai-shockwave-inner {
    animation: clipai-shockwave-inner 320ms cubic-bezier(0.16, 1, 0.3, 1) 30ms forwards;
  }
  .clipai-shockwave-particle {
    animation: clipai-particle-burst 340ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  @media (prefers-reduced-motion: reduce) {
    .clipai-shockwave-outer,
    .clipai-shockwave-inner,
    .clipai-shockwave-particle {
      animation: none !important;
    }
  }
`;

function prefersReducedMotion(): boolean {
  if (typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getRocketBodyClass(launchAction: LaunchAction | null): string {
  if (launchAction === 'navigate') {
    return 'clipai-rocket-body clipai-rocket-body--navigate';
  }
  if (launchAction === 'close') {
    return 'clipai-rocket-body clipai-rocket-body--close';
  }
  return 'clipai-rocket-body';
}

interface RocketLaunchIllustrationProps {
  launchAction: LaunchAction | null;
}

function RocketLaunchIllustration({ launchAction }: Readonly<RocketLaunchIllustrationProps>) {
  const isLaunching = launchAction !== null;
  const isNavigating = launchAction === 'navigate';
  const rocketBodyClass = getRocketBodyClass(launchAction);
  const flameClass = isLaunching
    ? 'clipai-rocket-flame clipai-rocket-flame--boost'
    : 'clipai-rocket-flame';

  return (
    <div
      data-testid="rocket-banner-container"
      data-launch-action={launchAction ?? 'idle'}
      className={`relative h-48 w-full rounded-t-[19px] bg-gradient-to-b from-[#071218] via-[#0B2027] to-[#102E35] ${
        isLaunching ? 'overflow-visible' : 'overflow-hidden'
      }`}
    >
      <svg
        viewBox="0 0 400 192"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        data-testid="rocket-launch-illustration"
        className={`block h-full w-full ${isLaunching ? 'overflow-visible' : ''}`.trim()}
      >
        <style>{ROCKET_KEYFRAME_STYLES}</style>

        <defs>
          <clipPath id="clipaiBannerClip">
            <rect x="0" y="0" width="400" height="192" rx="19" />
          </clipPath>

          <radialGradient id="clipaiRocketGlow" cx="50%" cy="48%" r="44%">
            <stop offset="0%" stopColor="#2EB886" stopOpacity="0.42" />
            <stop offset="52%" stopColor="#2EB886" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#2EB886" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="clipaiVisorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7CE8C1" />
            <stop offset="100%" stopColor="#2EB886" />
          </linearGradient>

          <linearGradient id="clipaiFlameOuter" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="32%" stopColor="#7CE8C1" />
            <stop offset="68%" stopColor="#2EB886" />
            <stop offset="100%" stopColor="#2EB886" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="clipaiLaunchTrailGrad" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#7CE8C1" stopOpacity="0.72" />
            <stop offset="72%" stopColor="#2EB886" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#2EB886" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="clipaiFuselageGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F2FBF8" />
            <stop offset="70%" stopColor="#E6F5F0" />
            <stop offset="100%" stopColor="#C4DDD6" />
          </linearGradient>
        </defs>

        <g clipPath="url(#clipaiBannerClip)">
          {/* Brilho radial central em esmeralda */}
          <circle cx="200" cy="94" r="118" fill="url(#clipaiRocketGlow)" />

          {/* Arcos orbitais sutis nos cantos superiores */}
          <path
            d="M -20 68 A 112 112 0 0 1 92 -18"
            fill="none"
            stroke="#7CE8C1"
            strokeOpacity="0.16"
            strokeWidth="1.2"
            strokeDasharray="4 6"
          />
          <path
            d="M -12 44 A 84 84 0 0 1 64 -16"
            fill="none"
            stroke="#2EB886"
            strokeOpacity="0.2"
            strokeWidth="1"
          />
          <path
            d="M 308 -18 A 112 112 0 0 1 420 68"
            fill="none"
            stroke="#7CE8C1"
            strokeOpacity="0.16"
            strokeWidth="1.2"
            strokeDasharray="4 6"
          />
          <path
            d="M 336 -16 A 84 84 0 0 1 412 44"
            fill="none"
            stroke="#2EB886"
            strokeOpacity="0.2"
            strokeWidth="1"
          />

          {/* Estrelas discretas com twinkle */}
          <g className="clipai-star-a">
            <circle cx="58" cy="34" r="1.4" fill="#F2FBF8" />
            <circle cx="122" cy="56" r="1.2" fill="#7CE8C1" />
            <circle cx="294" cy="36" r="1.5" fill="#F2FBF8" />
            <circle cx="342" cy="76" r="1.2" fill="#7CE8C1" />
            <path
              d="M 88 74 L 90 78 L 94 80 L 90 82 L 88 86 L 86 82 L 82 80 L 86 78 Z"
              fill="#7CE8C1"
            />
          </g>

          <g className="clipai-star-b">
            <circle cx="42" cy="96" r="1.1" fill="#B7C7D6" />
            <circle cx="148" cy="28" r="1.3" fill="#F2FBF8" />
            <circle cx="264" cy="52" r="1.2" fill="#7CE8C1" />
            <circle cx="356" cy="40" r="1.3" fill="#F2FBF8" />
            <path
              d="M 314 68 L 315.6 71.4 L 319 73 L 315.6 74.6 L 314 78 L 312.4 74.6 L 309 73 L 312.4 71.4 Z"
              fill="#F2FBF8"
            />
          </g>

          {/* Camada traseira de nuvens (deriva sutil) */}
          <g className="clipai-cloud-back">
            <path
              d="M -24 194 L -24 162 Q 16 144 56 158 Q 92 134 142 152 Q 186 138 228 154 Q 272 132 322 152 Q 368 140 424 160 L 424 194 Z"
              fill="#0E2736"
              fillOpacity="0.72"
            />
          </g>

          {/* Camada intermediária de nuvens (deriva sutil) */}
          <g className="clipai-cloud-mid">
            <path
              d="M -20 194 L -20 170 Q 24 152 72 166 Q 116 148 164 164 Q 204 148 248 166 Q 294 148 346 164 Q 384 156 420 172 L 420 194 Z"
              fill="#142C3E"
              fillOpacity="0.9"
            />
          </g>
        </g>

        {/* Foguete central livre do clip com composição dedicada na GPU */}
        <g className={`${rocketBodyClass} will-change-transform`} data-testid="rocket-body">
          {isNavigating && (
            <g
              className="clipai-launch-trail will-change-transform"
              data-testid="rocket-launch-trail"
            >
              <path
                d="M 186 128 L 214 128 L 208 260 L 192 260 Z"
                fill="url(#clipaiLaunchTrailGrad)"
              />
              <path
                d="M 195 128 L 205 128 L 202 224 L 198 224 Z"
                fill="#FFFFFF"
                fillOpacity="0.88"
              />
            </g>
          )}

          {/* Chama do propulsor */}
          <g className={`${flameClass} will-change-transform`} data-testid="rocket-flame">
            <path d="M 189 128 Q 200 172 211 128 Z" fill="url(#clipaiFlameOuter)" />
            <path d="M 193 128 Q 200 156 207 128 Z" fill="#7CE8C1" fillOpacity="0.94" />
            <path d="M 196.5 128 Q 200 146 203.5 128 Z" fill="#FFFFFF" />
          </g>

          {/* Aletas laterais */}
          <path d="M 178 96 L 160 118 L 163 127 L 180 120 Z" fill="#2EB886" />
          <path d="M 222 96 L 240 118 L 237 127 L 220 120 Z" fill="#1D6F56" />

          {/* Bocal propulsor */}
          <path d="M 186 121 L 214 121 L 210 129 L 190 129 Z" fill="#334B60" />
          <rect x="191" y="127" width="18" height="2.5" rx="1.2" fill="#061C2C" />

          {/* Fuselagem em branco-gelo */}
          <path
            d="M 200 32 C 219 48 225 76 222 121 L 178 121 C 175 76 181 48 200 32 Z"
            fill="url(#clipaiFuselageGrad)"
          />

          {/* Detalhe de ponta e faixa */}
          <path
            d="M 200 32 C 209 40 214 50 216 60 L 184 60 C 186 50 191 40 200 32 Z"
            fill="#2EB886"
          />
          <rect x="179" y="110" width="42" height="4" rx="2" fill="#334B60" fillOpacity="0.35" />

          {/* Visor esmeralda */}
          <circle cx="200" cy="84" r="13.5" fill="#061C2C" />
          <circle cx="200" cy="84" r="10.2" fill="url(#clipaiVisorGrad)" />
          <circle cx="196.2" cy="80.2" r="3" fill="#F2FBF8" fillOpacity="0.82" />
          <circle cx="204.2" cy="87.8" r="1.4" fill="#F2FBF8" fillOpacity="0.55" />
        </g>

        {/* Camada frontal de nuvens fundindo perfeitamente com bg-bg-surface */}
        <g clipPath="url(#clipaiBannerClip)">
          <path
            d="M 0 194 L 0 174 Q 34 160 72 174 Q 112 156 156 172 Q 200 156 244 172 Q 288 156 328 174 Q 366 160 400 174 L 400 194 Z"
            className="fill-bg-surface"
          />
        </g>
      </svg>
    </div>
  );
}

type ParticleStyle = CSSProperties & Record<'--tx' | '--ty', string>;

function LaunchShockwaveEffect() {
  return (
    <div
      data-testid="launch-shockwave-effect"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden"
    >
      <style>{SHOCKWAVE_KEYFRAME_STYLES}</style>
      <div className="clipai-shockwave-outer will-change-transform absolute h-40 w-40 rounded-full border-2 border-[#2EB886]" />
      <div className="clipai-shockwave-inner will-change-transform absolute h-32 w-32 rounded-full border border-[#7CE8C1] bg-[#7CE8C1]/25" />
      {SHOCKWAVE_PARTICLES.map((particle) => {
        const style: ParticleStyle = {
          '--tx': particle.tx,
          '--ty': particle.ty,
        };
        return (
          <span
            key={particle.id}
            style={style}
            className={`clipai-shockwave-particle will-change-transform absolute rounded-full ${particle.sizeClass} ${particle.colorClass}`}
          />
        );
      })}
    </div>
  );
}

export interface UploadSuccessDialogProps {
  uploadedClip: Clip;
  onClose: () => void;
}

export function UploadSuccessDialog({ uploadedClip, onClose }: Readonly<UploadSuccessDialogProps>) {
  const router = useRouter();
  const clipHref = `/c/${getClipShareSlug(uploadedClip)}`;
  const [launchAction, setLaunchAction] = useState<LaunchAction | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isLaunching = launchAction !== null;

  useEffect(() => {
    router.prefetch(clipHref);
  }, [router, clipHref]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const triggerLaunch = (action: LaunchAction) => {
    if (prefersReducedMotion()) {
      if (action === 'navigate') {
        router.push(clipHref);
        return;
      }
      onClose();
      return;
    }

    setLaunchAction(action);

    if (action === 'navigate') {
      router.push(clipHref);
      return;
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onClose();
    }, LAUNCH_DURATION_MS);
  };

  const dialogTransitionClass =
    launchAction === 'navigate' ? 'scale-95 opacity-0' : 'scale-100 opacity-100';

  return (
    <>
      {launchAction === 'close' && <LaunchShockwaveEffect />}
      <div
        data-testid="upload-success-dialog"
        data-launch-action={launchAction ?? 'idle'}
        className={`w-full max-w-[420px] rounded-[26px] border border-white/10 bg-bg-deep/85 p-2 shadow-2xl transition-[transform,opacity] duration-[350ms] ease-in will-change-transform ${dialogTransitionClass} ${
          isLaunching ? 'pointer-events-none' : ''
        }`.trim()}
      >
        <div
          className={`relative rounded-[20px] border border-border-muted bg-bg-surface/95 ${
            isLaunching ? 'overflow-visible' : 'overflow-hidden'
          }`}
        >
          <button
            type="button"
            disabled={isLaunching}
            onClick={onClose}
            aria-label="Fechar modal de envio"
            className="absolute right-3 top-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-control border border-white/10 bg-bg-deep/85 text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <RocketLaunchIllustration launchAction={launchAction} />

          <div className="px-5 pb-6 pt-3 text-center sm:px-6">
            <h2
              id="upload-modal-title"
              className="font-display text-2xl uppercase tracking-[0.06em] text-text-primary sm:text-3xl"
            >
              SEU CLIPE ESTÁ NO AR!
            </h2>

            <p className="mt-2 break-words font-mono text-xs leading-relaxed text-text-secondary">
              &ldquo;{uploadedClip.title}&rdquo; já está disponível para assistir e compartilhar.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Button
                variant="primary"
                fullWidth
                disabled={isLaunching}
                onClick={() => triggerLaunch('navigate')}
              >
                Ir para o clipe
              </Button>

              <button
                type="button"
                disabled={isLaunching}
                onClick={() => triggerLaunch('close')}
                className="inline-flex h-11 w-full items-center justify-center rounded-control bg-[#334B60]/65 px-3 font-mono text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-55"
              >
                Fechar e atualizar lista
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
