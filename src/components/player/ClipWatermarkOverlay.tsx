export interface ClipWatermarkOverlayProps {
  controlsHidden?: boolean;
}

function WatermarkBrandEmblem() {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      data-testid="clip-watermark-emblem"
      className="h-6 w-6 shrink-0 sm:h-7 sm:w-7"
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
}: Readonly<ClipWatermarkOverlayProps>) {
  const verticalPositionClasses = controlsHidden
    ? 'bottom-7 sm:bottom-9 group-hover:bottom-16 sm:group-hover:bottom-20 group-focus-within:bottom-16 sm:group-focus-within:bottom-20'
    : 'bottom-16 sm:bottom-20';

  return (
    <div
      aria-hidden="true"
      data-testid="clip-watermark-overlay"
      data-controls-hidden={controlsHidden ? 'true' : 'false'}
      className={`pointer-events-none absolute left-6 z-10 inline-flex select-none items-center gap-2 text-white/85 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] transition-all duration-200 sm:left-8 ${verticalPositionClasses}`}
    >
      <WatermarkBrandEmblem />
      <span className="font-display text-lg uppercase leading-none tracking-wider sm:text-xl">
        CLIPAÍ
      </span>
    </div>
  );
}
