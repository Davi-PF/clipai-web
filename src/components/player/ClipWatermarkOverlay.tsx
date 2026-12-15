import type { WatermarkPosition, WatermarkVariant } from '@/types/api';

export interface ClipWatermarkOverlayProps {
  controlsHidden?: boolean;
  position?: WatermarkPosition;
  variant?: WatermarkVariant;
  username?: string | null;
}

const HORIZONTAL_POSITION_CLASSES: Record<WatermarkPosition, string> = {
  'top-left': 'left-4 sm:left-6 items-start text-left',
  'middle-left': 'left-4 sm:left-6 items-start text-left',
  'bottom-left': 'left-4 sm:left-6 items-start text-left',
  'top-center': 'left-1/2 -translate-x-1/2 items-center text-center',
  center: 'left-1/2 -translate-x-1/2 items-center text-center',
  'bottom-center': 'left-1/2 -translate-x-1/2 items-center text-center',
  'top-right': 'right-4 sm:right-6 items-end text-right',
  'middle-right': 'right-4 sm:right-6 items-end text-right',
  'bottom-right': 'right-4 sm:right-6 items-end text-right',
};

const STATIC_VERTICAL_CLASSES: Partial<Record<WatermarkPosition, string>> = {
  'top-left': 'top-4 sm:top-5',
  'top-center': 'top-4 sm:top-5',
  'top-right': 'top-4 sm:top-5',
  'middle-left': 'top-1/2 -translate-y-1/2',
  center: 'top-1/2 -translate-y-1/2',
  'middle-right': 'top-1/2 -translate-y-1/2',
};

function normalizeWatermarkUsername(username?: string | null): string | null {
  if (!username) {
    return null;
  }
  const trimmed = username.trim().replace(/^@+/, '');
  return trimmed.length > 0 ? trimmed : null;
}

function getWatermarkPositionClasses(position: WatermarkPosition, controlsHidden: boolean): string {
  const horizontal = HORIZONTAL_POSITION_CLASSES[position];
  const staticVertical = STATIC_VERTICAL_CLASSES[position];

  if (staticVertical) {
    return `${horizontal} ${staticVertical}`;
  }

  const bottomVertical = controlsHidden
    ? 'bottom-4 sm:bottom-5 group-hover:bottom-14 sm:group-hover:bottom-16 group-focus-within:bottom-14 sm:group-focus-within:bottom-16'
    : 'bottom-14 sm:bottom-16';

  return `${horizontal} ${bottomVertical}`;
}

export interface WatermarkBrandEmblemProps {
  className?: string;
  testId?: string;
}

export function WatermarkBrandEmblem({
  className = 'h-5 w-5 shrink-0 sm:h-6 sm:w-6',
  testId,
}: Readonly<WatermarkBrandEmblemProps>) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      data-testid={testId}
      className={className}
    >
      {/* Moldura de recorte de câmera */}
      <path
        d="M 32 14 L 91 14 L 91 44 L 84 44 L 84 21 L 44 21 Z"
        fill="currentColor"
        fillOpacity="0.8"
      />
      <path
        d="M 84 63 L 91 63 L 91 92 L 42 92 L 52 85 L 84 85 Z"
        fill="currentColor"
        fillOpacity="0.8"
      />

      {/* Ponto REC */}
      <circle cx="71.5" cy="31.5" r="6.2" fill="currentColor" />

      {/* Fita externa do símbolo Play */}
      <path
        d="M 12 9 L 88 52 L 75 52 L 19 20.5 L 19 77 L 24 73.5 L 24 81.5 L 12 89 Z"
        fill="currentColor"
      />

      {/* Fita verde entrelaçada (#2EB886) do símbolo Play */}
      <path
        d="M 27.5 30.5 L 66 52.2 L 53.5 52.2 L 34.5 41.5 L 34.5 81.5 L 75.5 52 L 88 52 L 27.5 95 Z"
        fill="var(--color-success-primary, #2EB886)"
      />

      {/* Fita interna concluindo o entrelaçamento */}
      <path d="M 38.5 63 L 54.5 51.6 L 66 52.2 L 38.5 71.5 Z" fill="currentColor" />
    </svg>
  );
}

export function ClipWatermarkOverlay({
  controlsHidden = false,
  position = 'bottom-left',
  variant = 'full',
  username = null,
}: Readonly<ClipWatermarkOverlayProps>) {
  const positionClasses = getWatermarkPositionClasses(position, controlsHidden);
  const normalizedUsername = normalizeWatermarkUsername(username);

  return (
    <div
      aria-hidden="true"
      data-testid="clip-watermark-overlay"
      data-controls-hidden={controlsHidden ? 'true' : 'false'}
      data-position={position}
      data-variant={variant}
      className={`pointer-events-none absolute z-10 flex select-none flex-col gap-0.5 text-white opacity-40 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] transition-all duration-200 ${positionClasses}`}
    >
      <div data-testid="clip-watermark-brand-row" className="inline-flex items-center gap-1.5">
        <WatermarkBrandEmblem testId="clip-watermark-emblem" />
        {variant === 'full' && (
          <span
            data-testid="clip-watermark-wordmark"
            className="font-display text-base uppercase leading-none tracking-wider sm:text-lg"
          >
            CLIPAÍ
          </span>
        )}
      </div>
      {normalizedUsername && (
        <span
          data-testid="clip-watermark-username"
          className="font-mono text-[11px] leading-none tracking-normal sm:text-xs"
        >
          @{normalizedUsername}
        </span>
      )}
    </div>
  );
}
