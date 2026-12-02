'use client';

import { AlertTriangle } from 'lucide-react';
import { PrivacySelector } from '@/components/upload/PrivacySelector';
import { TagsChipInput } from '@/components/upload/TagsChipInput';
import { Input } from '@/components/ui/Input';
import { formatFileSizeMb } from '@/lib/validators';
import { CLIP_EXPORT_PRESETS } from '@/lib/video-editor-utils';
import type { ClipEditEstimate, ClipExportPreset, Game, PrivacyLevel } from '@/types/clip';

export interface UploadFormErrors {
  file?: string;
  title?: string;
  description?: string;
  gameId?: string;
}

export interface UploadMetadataColumnProps {
  title: string;
  description: string;
  gameId: string;
  tags: string[];
  privacy: PrivacyLevel;
  qualityPreset: ClipExportPreset;
  hasVideoSelected: boolean;
  editEstimate: ClipEditEstimate | null;
  games: Game[];
  isLoadingGames: boolean;
  isUploading: boolean;
  formErrors: UploadFormErrors;
  onChangeTitle: (value: string) => void;
  onChangeDescription: (value: string) => void;
  onChangeGameId: (value: string) => void;
  onChangeTags: (tags: string[]) => void;
  onChangeQualityPreset: (preset: ClipExportPreset) => void;
  onChangePrivacy: (privacy: PrivacyLevel) => void;
}

const QUALITY_SHORT_LABELS: Record<ClipExportPreset, string> = {
  original: 'Original',
  '720p': '720p',
  '480p': '480p',
};

interface QualitySelectorPillsProps {
  value: ClipExportPreset;
  disabled: boolean;
  editEstimate: ClipEditEstimate | null;
  onChange: (preset: ClipExportPreset) => void;
}

function QualitySelectorPills({
  value,
  disabled,
  editEstimate,
  onChange,
}: Readonly<QualitySelectorPillsProps>) {
  return (
    <fieldset className="space-y-1.5" disabled={disabled}>
      <legend className="font-mono text-mono-meta font-medium text-text-secondary">
        Qualidade
      </legend>

      <div className="grid grid-cols-3 gap-2">
        {CLIP_EXPORT_PRESETS.map((option) => {
          const isSelected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              data-testid={`export-preset-${option.id}`}
              title={option.description}
              onClick={() => onChange(option.id)}
              className={`inline-flex min-h-10 items-center justify-center gap-1 rounded-control border px-2 font-mono text-mono-badge font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-55 ${
                isSelected
                  ? 'border-success bg-bg-elevated text-text-primary'
                  : 'border-border-muted bg-bg-deep text-text-secondary hover:border-text-secondary hover:text-text-primary'
              }`}
            >
              <span>{QUALITY_SHORT_LABELS[option.id]}</span>
              {option.id === '720p' && (
                <span className="rounded-[4px] bg-warning px-1 py-0.5 font-mono text-[9px] font-bold uppercase leading-none text-bg-deep">
                  REC.
                </span>
              )}
            </button>
          );
        })}
      </div>

      {editEstimate?.exceedsMaxSize && (
        <p
          role="alert"
          data-testid="quality-size-warning"
          className="flex items-start gap-1.5 rounded-control border border-danger bg-danger-surface px-2.5 py-1.5 font-mono text-mono-badge text-danger-text"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            ~{formatFileSizeMb(editEstimate.estimatedBytes)} acima de 100 MB — reduza o corte ou
            escolha 480p.
          </span>
        </p>
      )}
    </fieldset>
  );
}

export function UploadMetadataColumn({
  title,
  description,
  gameId,
  tags,
  privacy,
  qualityPreset,
  hasVideoSelected,
  editEstimate,
  games,
  isLoadingGames,
  isUploading,
  formErrors,
  onChangeTitle,
  onChangeDescription,
  onChangeGameId,
  onChangeTags,
  onChangeQualityPreset,
  onChangePrivacy,
}: Readonly<UploadMetadataColumnProps>) {
  return (
    <div data-testid="upload-metadata-column" className="min-w-0 space-y-3.5 lg:col-span-5">
      <Input
        label="Título do clipe"
        name="title"
        placeholder="Ex: Clutch 1v4 de AWP na Mirage"
        value={title}
        onChange={(event) => onChangeTitle(event.target.value)}
        error={formErrors.title}
        disabled={isUploading}
      />

      <div className="space-y-1.5">
        <label
          htmlFor="clip-description-input"
          className="block font-mono text-mono-meta font-medium text-text-secondary"
        >
          Descrição (opcional)
        </label>
        <textarea
          id="clip-description-input"
          rows={2}
          value={description}
          disabled={isUploading}
          onChange={(event) => onChangeDescription(event.target.value)}
          placeholder="Conte o contexto da jogada..."
          className="w-full resize-none rounded-control border border-border-muted bg-bg-elevated px-3 py-2 font-mono text-mono-body text-text-primary placeholder:text-text-muted focus:border-success focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
        {formErrors.description && (
          <p role="alert" className="font-mono text-mono-meta text-danger-text">
            {formErrors.description}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="clip-game-select"
          className="block font-mono text-mono-meta font-medium text-text-secondary"
        >
          Jogo
        </label>
        <select
          id="clip-game-select"
          value={gameId}
          disabled={isUploading || isLoadingGames}
          onChange={(event) => onChangeGameId(event.target.value)}
          className="h-10 w-full rounded-control border border-border-muted bg-bg-elevated px-3 font-mono text-mono-body text-text-primary focus:border-success focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="">{isLoadingGames ? 'Carregando jogos...' : 'Selecione o jogo'}</option>
          {games.map((game) => (
            <option key={game.id} value={game.id}>
              {game.name}
            </option>
          ))}
        </select>
        {formErrors.gameId && (
          <p role="alert" className="font-mono text-mono-meta text-danger-text">
            {formErrors.gameId}
          </p>
        )}
      </div>

      <TagsChipInput tags={tags} onChange={onChangeTags} disabled={isUploading} />

      <QualitySelectorPills
        value={qualityPreset}
        disabled={isUploading || !hasVideoSelected}
        editEstimate={editEstimate}
        onChange={onChangeQualityPreset}
      />

      <PrivacySelector value={privacy} onChange={onChangePrivacy} disabled={isUploading} />
    </div>
  );
}
