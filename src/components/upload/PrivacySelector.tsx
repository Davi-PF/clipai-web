'use client';

import { Globe, Link2, Users } from 'lucide-react';
import type { PrivacyLevel } from '@/types/clip';

export interface PrivacyOptionMeta {
  value: PrivacyLevel;
  label: string;
  description: string;
  Icon: typeof Globe;
}

export const PRIVACY_OPTIONS: readonly PrivacyOptionMeta[] = [
  {
    value: 'public',
    label: 'Público',
    description: 'Visível nas buscas, no feed da comunidade e por link direto.',
    Icon: Globe,
  },
  {
    value: 'friends',
    label: 'Só Amigos',
    description: 'Visível apenas para quem está na sua lista de amigos.',
    Icon: Users,
  },
  {
    value: 'unlisted',
    label: 'Não-listado',
    description: 'Oculto das buscas; acessível apenas para quem tiver o link.',
    Icon: Link2,
  },
] as const;

export interface PrivacySelectorProps {
  value: PrivacyLevel;
  onChange: (value: PrivacyLevel) => void;
  disabled?: boolean;
}

export function PrivacySelector({
  value,
  onChange,
  disabled = false,
}: Readonly<PrivacySelectorProps>) {
  const selectedOption =
    PRIVACY_OPTIONS.find((option) => option.value === value) ?? PRIVACY_OPTIONS[0]!;

  return (
    <fieldset className="space-y-1.5" disabled={disabled}>
      <legend className="font-mono text-mono-meta font-medium text-text-secondary">
        Privacidade
      </legend>

      <div className="grid grid-cols-3 gap-2">
        {PRIVACY_OPTIONS.map((option) => {
          const isSelected = value === option.value;
          const Icon = option.Icon;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              data-testid={`privacy-option-${option.value}`}
              onClick={() => onChange(option.value)}
              disabled={disabled}
              className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-control border px-2 font-mono text-mono-badge font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? 'border-success bg-bg-elevated text-text-primary'
                  : 'border-border-muted bg-bg-deep text-text-secondary hover:border-text-secondary hover:text-text-primary'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-success' : 'text-text-muted'}`}
                aria-hidden="true"
              />
              <span className="truncate">{option.label}</span>
            </button>
          );
        })}
      </div>

      <p data-testid="privacy-selected-hint" className="font-mono text-mono-badge text-text-muted">
        {selectedOption.description}
      </p>
    </fieldset>
  );
}
