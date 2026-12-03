'use client';

import { useState, type KeyboardEvent } from 'react';
import { AlertTriangle, Film, Hash, Plus, Volume2, VolumeX, X } from 'lucide-react';
import { UploadModalFooter } from '@/components/upload/UploadModalFooter';
import { formatFileSizeMb, MAX_TAGS_COUNT, normalizeTagSlug } from '@/lib/validators';
import { CLIP_EXPORT_PRESETS } from '@/lib/video-editor-utils';
import type {
  ClipEditEstimate,
  ClipExportPreset,
  ExtractedVideoResult,
  Game,
  PrivacyLevel,
} from '@/types/clip';

export interface UploadFormErrors {
  file?: string;
  title?: string;
  description?: string;
  gameId?: string;
}

export interface UploadInspectorSidebarProps {
  formId: string;
  fileName: string | null;
  extractedMeta: ExtractedVideoResult | null;
  title: string;
  description: string;
  gameId: string;
  tags: string[];
  privacy: PrivacyLevel;
  qualityPreset: ClipExportPreset;
  muteAudio: boolean;
  editEstimate: ClipEditEstimate | null;
  games: Game[];
  isLoadingGames: boolean;
  isInspecting: boolean;
  isRendering: boolean;
  isUploading: boolean;
  stageLabel: string;
  progressPercent: number;
  formErrors: UploadFormErrors;
  onChangeTitle: (value: string) => void;
  onChangeDescription: (value: string) => void;
  onChangeGameId: (value: string) => void;
  onChangeTags: (tags: string[]) => void;
  onChangeQualityPreset: (preset: ClipExportPreset) => void;
  onToggleMuteAudio: () => void;
  onChangePrivacy: (privacy: PrivacyLevel) => void;
  onCancel: () => void;
}

const QUALITY_SHORT_LABELS: Record<ClipExportPreset, string> = {
  original: 'Original',
  '720p': '720p',
  '480p': '480p',
};

interface InspectorPrivacyOption {
  value: PrivacyLevel;
  label: string;
  hint: string;
}

const INSPECTOR_PRIVACY_OPTIONS: readonly InspectorPrivacyOption[] = [
  {
    value: 'public',
    label: 'Público',
    hint: 'Visível nas buscas, no feed da comunidade e por link direto.',
  },
  {
    value: 'friends',
    label: 'Amigos',
    hint: 'Visível apenas para quem está na sua lista de amigos.',
  },
  {
    value: 'unlisted',
    label: 'Não-listado',
    hint: 'Oculto das buscas; acessível apenas para quem tiver o link.',
  },
] as const;

interface CoverTitleCardProps {
  fileName: string | null;
  extractedMeta: ExtractedVideoResult | null;
  editEstimate: ClipEditEstimate | null;
  title: string;
  titleError?: string;
  disabled: boolean;
  onChangeTitle: (value: string) => void;
}

function CoverTitleCard({
  fileName,
  extractedMeta,
  editEstimate,
  title,
  titleError,
  disabled,
  onChangeTitle,
}: Readonly<CoverTitleCardProps>) {
  const exceedsMaxSize = Boolean(editEstimate?.exceedsMaxSize);

  return (
    <div className="space-y-1.5">
      <div
        data-testid="inspector-cover-card"
        className={`flex items-center gap-3 rounded-card bg-[#061C2C]/75 p-2.5 transition-shadow ${
          titleError ? 'ring-1 ring-danger' : 'focus-within:ring-1 focus-within:ring-success'
        }`}
      >
        <div className="relative flex h-11 w-20 shrink-0 items-center justify-center overflow-hidden rounded-control bg-[#334B60]/60">
          {extractedMeta ? (
            <img
              src={extractedMeta.thumbnailPreviewUrl}
              alt="Pré-visualização da capa gerada do clipe"
              className="h-full w-full object-cover"
            />
          ) : (
            <Film className="h-4 w-4 text-text-muted" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-0.5">
          <label htmlFor="inspector-clip-title" className="sr-only">
            Título do clipe
          </label>
          <input
            id="inspector-clip-title"
            name="title"
            type="text"
            value={title}
            disabled={disabled}
            placeholder="Título do clipe"
            onChange={(event) => onChangeTitle(event.target.value)}
            className="w-full bg-transparent font-mono text-xs font-medium text-text-primary placeholder:text-text-muted focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />

          {fileName && (
            <div className="flex items-center gap-1.5 truncate font-mono text-[11px] text-text-muted">
              <span className="truncate">{fileName}</span>
              {editEstimate && (
                <span
                  className={`shrink-0 ${
                    exceedsMaxSize ? 'font-semibold text-danger-text' : 'text-text-secondary'
                  }`}
                >
                  • ~{formatFileSizeMb(editEstimate.estimatedBytes)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {titleError && (
        <p role="alert" className="font-mono text-mono-badge text-danger-text">
          {titleError}
        </p>
      )}
    </div>
  );
}

interface ExpandableDescriptionRowProps {
  description: string;
  error?: string;
  disabled: boolean;
  onChangeDescription: (value: string) => void;
}

function ExpandableDescriptionRow({
  description,
  error,
  disabled,
  onChangeDescription,
}: Readonly<ExpandableDescriptionRowProps>) {
  const [isExpanded, setIsExpanded] = useState(false);
  const showEditor = isExpanded || description.trim().length > 0 || Boolean(error);

  if (!showEditor) {
    return (
      <button
        type="button"
        disabled={disabled}
        data-testid="expand-description-btn"
        onClick={() => setIsExpanded(true)}
        className="flex h-10 w-full items-center justify-between rounded-control bg-[#334B60]/55 px-3 font-mono text-xs text-text-primary transition-colors hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex items-center gap-2">
          <Plus className="h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden="true" />
          <span>Adicionar descrição</span>
        </span>
      </button>
    );
  }

  return (
    <div className="space-y-1.5 rounded-card bg-[#061C2C]/75 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="clip-description-input"
          className="font-mono text-mono-badge text-text-secondary"
        >
          Descrição (opcional)
        </label>
        {description.trim().length === 0 && !error && (
          <button
            type="button"
            disabled={disabled}
            aria-label="Recolher campo de descrição"
            onClick={() => setIsExpanded(false)}
            className="inline-flex h-6 w-6 items-center justify-center rounded-control text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <textarea
        id="clip-description-input"
        rows={2}
        value={description}
        disabled={disabled}
        onChange={(event) => onChangeDescription(event.target.value)}
        placeholder="Conte o contexto da jogada..."
        className="w-full resize-none border-0 bg-transparent font-mono text-xs text-text-primary placeholder:text-text-muted focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      />

      {error && (
        <p role="alert" className="font-mono text-mono-badge text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}

interface ExpandableTagsRowProps {
  tags: string[];
  disabled: boolean;
  onChangeTags: (tags: string[]) => void;
}

function ExpandableTagsRow({ tags, disabled, onChangeTags }: Readonly<ExpandableTagsRowProps>) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [draftTag, setDraftTag] = useState('');
  const [tagHintError, setTagHintError] = useState<string | null>(null);

  const showEditor = isExpanded || tags.length > 0;

  const addTag = (raw: string) => {
    const normalized = normalizeTagSlug(raw);
    if (!normalized || normalized.length < 2) {
      setTagHintError('Use pelo menos 2 letras ou números para a tag.');
      return;
    }
    if (tags.includes(normalized)) {
      setDraftTag('');
      setTagHintError(null);
      return;
    }
    if (tags.length >= MAX_TAGS_COUNT) {
      setTagHintError(`Limite máximo de ${MAX_TAGS_COUNT} tags atingido.`);
      return;
    }
    onChangeTags([...tags, normalized]);
    setDraftTag('');
    setTagHintError(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      if (draftTag.trim()) {
        addTag(draftTag);
      }
    } else if (event.key === 'Backspace' && !draftTag && tags.length > 0) {
      onChangeTags(tags.slice(0, -1));
    }
  };

  if (!showEditor) {
    return (
      <button
        type="button"
        disabled={disabled}
        data-testid="expand-tags-btn"
        onClick={() => setIsExpanded(true)}
        className="flex h-10 w-full items-center justify-between rounded-control bg-[#334B60]/55 px-3 font-mono text-xs text-text-primary transition-colors hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex items-center gap-2">
          <Hash className="h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden="true" />
          <span>Adicionar tags</span>
        </span>
        <span className="font-mono text-mono-badge text-text-muted">
          {tags.length}/{MAX_TAGS_COUNT}
        </span>
      </button>
    );
  }

  return (
    <div className="space-y-2 rounded-card bg-[#061C2C]/75 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="clip-tags-input" className="font-mono text-mono-badge text-text-secondary">
          Tags (opcional)
        </label>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-mono-badge text-text-muted">
            {tags.length}/{MAX_TAGS_COUNT}
          </span>
          {tags.length === 0 && (
            <button
              type="button"
              disabled={disabled}
              aria-label="Recolher campo de tags"
              onClick={() => {
                setIsExpanded(false);
                setDraftTag('');
                setTagHintError(null);
              }}
              className="inline-flex h-6 w-6 items-center justify-center rounded-control text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <div className="flex h-9 min-w-0 flex-1 items-center gap-1.5 rounded-control bg-[#334B60]/55 px-2.5 focus-within:ring-1 focus-within:ring-success">
          <Hash className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
          <input
            id="clip-tags-input"
            type="text"
            value={draftTag}
            disabled={disabled}
            placeholder="Ex: clutch, awp, ace"
            onChange={(event) => {
              setDraftTag(event.target.value);
              if (tagHintError) {
                setTagHintError(null);
              }
            }}
            onKeyDown={handleKeyDown}
            className="h-full w-full min-w-0 bg-transparent font-mono text-xs text-text-primary placeholder:text-text-muted focus:outline-none disabled:cursor-not-allowed"
          />
        </div>
        <button
          type="button"
          disabled={disabled || !draftTag.trim()}
          onClick={() => addTag(draftTag)}
          aria-label="Adicionar tag"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-[#334B60]/65 text-text-primary transition-colors hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {tagHintError && (
        <p role="alert" className="font-mono text-mono-badge text-danger-text">
          {tagHintError}
        </p>
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex max-w-full items-center gap-1 rounded-control bg-bg-surface px-2 py-0.5 font-mono text-mono-badge text-text-primary"
            >
              <span className="break-all">#{tag}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChangeTags(tags.filter((item) => item !== tag));
                  setTagHintError(null);
                }}
                aria-label={`Remover tag ${tag}`}
                className="shrink-0 text-text-muted transition-colors hover:text-danger-text disabled:cursor-not-allowed"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

interface SettingsGroupCardProps {
  qualityPreset: ClipExportPreset;
  muteAudio: boolean;
  privacy: PrivacyLevel;
  qualityDisabled: boolean;
  privacyDisabled: boolean;
  editEstimate: ClipEditEstimate | null;
  onChangeQualityPreset: (preset: ClipExportPreset) => void;
  onToggleMuteAudio: () => void;
  onChangePrivacy: (privacy: PrivacyLevel) => void;
}

function SettingsGroupCard({
  qualityPreset,
  muteAudio,
  privacy,
  qualityDisabled,
  privacyDisabled,
  editEstimate,
  onChangeQualityPreset,
  onToggleMuteAudio,
  onChangePrivacy,
}: Readonly<SettingsGroupCardProps>) {
  const isAudioEnabled = !muteAudio;

  return (
    <div
      data-testid="inspector-settings-group"
      className="space-y-3 rounded-card bg-[#061C2C]/65 p-3"
    >
      {/* Qualidade */}
      <fieldset className="space-y-1.5" disabled={qualityDisabled}>
        <legend className="font-mono text-mono-badge font-medium text-text-secondary">
          Qualidade
        </legend>

        <div className="grid grid-cols-3 gap-1 rounded-control bg-[#193347]/80 p-1">
          {CLIP_EXPORT_PRESETS.map((option) => {
            const isSelected = qualityPreset === option.id;
            return (
              <button
                key={option.id}
                type="button"
                disabled={qualityDisabled}
                aria-pressed={isSelected}
                data-testid={`export-preset-${option.id}`}
                title={option.description}
                onClick={() => onChangeQualityPreset(option.id)}
                className={`inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-control px-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-55 ${
                  isSelected
                    ? 'bg-bg-elevated text-text-primary shadow-sm'
                    : 'bg-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                <span>{QUALITY_SHORT_LABELS[option.id]}</span>
                {option.id === '720p' && (
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wide text-warning">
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
            className="flex items-start gap-1.5 rounded-control bg-danger-surface px-2.5 py-1.5 font-mono text-mono-badge text-danger-text"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              ~{formatFileSizeMb(editEstimate.estimatedBytes)} acima de 100 MB — reduza o corte ou
              escolha 480p.
            </span>
          </p>
        )}
      </fieldset>

      {/* Áudio do clipe */}
      <button
        type="button"
        role="switch"
        aria-checked={isAudioEnabled}
        aria-label="Áudio do clipe"
        data-testid="inspector-audio-switch"
        disabled={qualityDisabled}
        onClick={onToggleMuteAudio}
        className="flex min-h-10 w-full items-center justify-between gap-3 rounded-control py-0.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-55"
      >
        <span className="flex min-w-0 items-center gap-2 font-mono text-xs text-text-primary">
          {isAudioEnabled ? (
            <Volume2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          )}
          <span className="truncate">Áudio do clipe</span>
        </span>

        <span
          aria-hidden="true"
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
            isAudioEnabled ? 'bg-success' : 'bg-bg-elevated'
          }`}
        >
          <span
            className={`h-3.5 w-3.5 rounded-full transition-transform ${
              isAudioEnabled ? 'translate-x-4 bg-bg-deep' : 'translate-x-1 bg-text-secondary'
            }`}
          />
        </span>
      </button>

      {/* Privacidade */}
      <fieldset className="space-y-1.5" disabled={privacyDisabled}>
        <legend className="font-mono text-mono-badge font-medium text-text-secondary">
          Privacidade
        </legend>

        <div className="grid grid-cols-3 gap-1 rounded-control bg-[#193347]/80 p-1">
          {INSPECTOR_PRIVACY_OPTIONS.map((option) => {
            const isSelected = privacy === option.value;
            return (
              <button
                key={option.value}
                type="button"
                disabled={privacyDisabled}
                aria-pressed={isSelected}
                aria-label={`${option.label}: ${option.hint}`}
                title={option.hint}
                data-testid={`privacy-option-${option.value}`}
                onClick={() => onChangePrivacy(option.value)}
                className={`inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-control px-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success disabled:cursor-not-allowed disabled:opacity-55 ${
                  isSelected
                    ? 'bg-bg-elevated text-text-primary shadow-sm'
                    : 'bg-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

export function UploadInspectorSidebar({
  formId,
  fileName,
  extractedMeta,
  title,
  description,
  gameId,
  tags,
  privacy,
  qualityPreset,
  muteAudio,
  editEstimate,
  games,
  isLoadingGames,
  isInspecting,
  isRendering,
  isUploading,
  stageLabel,
  progressPercent,
  formErrors,
  onChangeTitle,
  onChangeDescription,
  onChangeGameId,
  onChangeTags,
  onChangeQualityPreset,
  onToggleMuteAudio,
  onChangePrivacy,
  onCancel,
}: Readonly<UploadInspectorSidebarProps>) {
  const hasVideo = Boolean(fileName && extractedMeta);

  return (
    <aside
      aria-label="Informações do clipe"
      data-testid="upload-inspector-sidebar"
      className="flex min-h-0 flex-col bg-bg-surface lg:w-[32%] lg:border-l lg:border-border-muted"
    >
      {/* Topo discreto do Inspetor (Desktop) sem linha divisória */}
      <div
        data-testid="upload-inspector-header"
        className="hidden shrink-0 items-center justify-between pb-2 pl-4 pr-14 pt-4 lg:flex"
      >
        <span className="font-display text-sm uppercase tracking-[0.06em] text-text-secondary">
          INFORMAÇÕES DO CLIPE
        </span>
      </div>

      {/* Secções roláveis minimalistas do Inspetor */}
      <div className="custom-scrollbar space-y-3 px-4 py-3 lg:flex-1 lg:overflow-y-auto">
        <CoverTitleCard
          fileName={fileName}
          extractedMeta={extractedMeta}
          editEstimate={editEstimate}
          title={title}
          titleError={formErrors.title}
          disabled={isUploading}
          onChangeTitle={onChangeTitle}
        />

        {/* Jogo + Linhas de ação expansíveis */}
        <div className="space-y-2">
          <div className="space-y-1">
            <label htmlFor="clip-game-select" className="sr-only">
              Jogo
            </label>
            <select
              id="clip-game-select"
              value={gameId}
              disabled={isUploading || isLoadingGames}
              onChange={(event) => onChangeGameId(event.target.value)}
              className={`h-10 w-full rounded-control border-0 bg-[#334B60]/55 px-3 font-mono text-xs text-text-primary transition-colors hover:bg-bg-elevated focus:outline-none focus:ring-2 focus:ring-success disabled:cursor-not-allowed disabled:opacity-60 ${
                formErrors.gameId ? 'ring-1 ring-danger' : ''
              }`}
            >
              <option value="" className="bg-bg-surface text-text-secondary">
                {isLoadingGames ? 'Carregando jogos...' : 'Selecione o jogo'}
              </option>
              {games.map((game) => (
                <option key={game.id} value={game.id} className="bg-bg-surface text-text-primary">
                  {game.name}
                </option>
              ))}
            </select>
            {formErrors.gameId && (
              <p role="alert" className="font-mono text-mono-badge text-danger-text">
                {formErrors.gameId}
              </p>
            )}
          </div>

          <ExpandableDescriptionRow
            description={description}
            error={formErrors.description}
            disabled={isUploading}
            onChangeDescription={onChangeDescription}
          />

          <ExpandableTagsRow tags={tags} disabled={isUploading} onChangeTags={onChangeTags} />
        </div>

        {/* Bloco único agrupado: Qualidade, Áudio e Privacidade */}
        <SettingsGroupCard
          qualityPreset={qualityPreset}
          muteAudio={muteAudio}
          privacy={privacy}
          qualityDisabled={isUploading || !hasVideo}
          privacyDisabled={isUploading}
          editEstimate={editEstimate}
          onChangeQualityPreset={onChangeQualityPreset}
          onToggleMuteAudio={onToggleMuteAudio}
          onChangePrivacy={onChangePrivacy}
        />
      </div>

      {/* Rodapé limpo sem border-t */}
      <UploadModalFooter
        formId={formId}
        isRendering={isRendering}
        isUploading={isUploading}
        isInspecting={isInspecting}
        exceedsMaxSize={Boolean(editEstimate?.exceedsMaxSize)}
        stageLabel={stageLabel}
        progressPercent={progressPercent}
        onCancel={onCancel}
      />
    </aside>
  );
}
