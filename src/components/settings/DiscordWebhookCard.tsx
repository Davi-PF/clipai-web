'use client';

import { useEffect, useState, type SubmitEvent } from 'react';
import { Send, Trash2, Webhook } from 'lucide-react';
import { SettingsStatusBadge } from '@/components/settings/SettingsStatusBadge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { validateDiscordWebhookUrl } from '@/lib/validators';
import { userService } from '@/services/user-service';
import type { User } from '@/types/api';

export interface DiscordWebhookCardProps {
  user: User;
  onUserUpdated: (nextUser: User) => void;
}

export function DiscordWebhookCard({ user, onUserUpdated }: Readonly<DiscordWebhookCardProps>) {
  const { success, error: showErrorToast } = useToast();
  const [webhookUrl, setWebhookUrl] = useState(user.discord_webhook_url ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const hasSavedWebhook = Boolean(user.discord_webhook_url?.trim());
  const isBusy = isSaving || isTesting || isRemoving;

  useEffect(() => {
    setWebhookUrl(user.discord_webhook_url ?? '');
  }, [user.discord_webhook_url]);

  const handleSave = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateDiscordWebhookUrl(webhookUrl, { allowEmpty: false });
    if (!result.valid) {
      setValidationError(result.errorMessage);
      return;
    }

    setValidationError(null);
    setIsSaving(true);
    try {
      const updated = await userService.updateProfile({
        discord_webhook_url: webhookUrl.trim(),
      });
      onUserUpdated(updated);
      success('Webhook do Discord salvo com sucesso!');
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível salvar o webhook do Discord.';
      showErrorToast(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    const trimmed = webhookUrl.trim();
    if (trimmed) {
      const result = validateDiscordWebhookUrl(trimmed, { allowEmpty: false });
      if (!result.valid) {
        setValidationError(result.errorMessage);
        return;
      }
    } else if (!hasSavedWebhook) {
      return;
    }

    setValidationError(null);
    setIsTesting(true);
    try {
      const res = await userService.testDiscordWebhook(trimmed || undefined);
      success(res.message || 'Mensagem de teste enviada com sucesso para o canal do Discord.');
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível enviar a mensagem de teste para o Discord.';
      showErrorToast(message);
    } finally {
      setIsTesting(false);
    }
  };

  const handleRemove = async () => {
    setValidationError(null);
    setIsRemoving(true);
    try {
      const updated = await userService.updateProfile({
        discord_webhook_url: null,
      });
      setWebhookUrl('');
      onUserUpdated(updated);
      success('Webhook do Discord removido com sucesso.');
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível remover o webhook do Discord.';
      showErrorToast(message);
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <section
      data-testid="discord-webhook-card"
      className="rounded-bento border-[1.5px] border-border-muted bg-bg-surface p-5 sm:p-6"
    >
      <div className="flex items-start gap-3.5 border-b border-border-muted pb-5 sm:items-center">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-card border border-border-muted bg-bg-deep sm:h-12 sm:w-12">
          <Webhook className="h-6 w-6 text-success" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2.5 sm:items-center sm:justify-start">
            <h2 className="min-w-0 translate-y-[0.5px] font-display text-display-md uppercase leading-none text-text-primary sm:translate-y-[1.5px]">
              WEBHOOK DO DISCORD (ENVIO AUTOMÁTICO)
            </h2>
            <SettingsStatusBadge
              testId="discord-webhook-status-badge"
              tone={hasSavedWebhook ? 'success' : 'muted'}
              label={hasSavedWebhook ? 'Ativo' : 'Não configurado'}
              pulsing={hasSavedWebhook}
            />
          </div>
          <p className="mt-1.5 font-mono text-mono-meta text-text-secondary">
            No Discord, abra Configurações do Canal (ex.: #clipes) → Integrações → Webhooks, copie a
            URL do webhook e cole abaixo. Apenas clipes Públicos são enviados automaticamente.
          </p>
        </div>
      </div>

      <form onSubmit={(event) => void handleSave(event)} noValidate className="mt-5 space-y-4">
        <Input
          label="URL do Webhook do Discord"
          name="discord_webhook_url"
          type="url"
          autoComplete="off"
          placeholder="https://discord.com/api/webhooks/..."
          value={webhookUrl}
          onChange={(event) => {
            setWebhookUrl(event.target.value);
            if (validationError) {
              setValidationError(null);
            }
          }}
          error={validationError}
          disabled={isBusy}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSaving}
            loadingText="SALVANDO..."
            disabled={isBusy}
          >
            Salvar
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<Send className="h-4 w-4" />}
            isLoading={isTesting}
            loadingText="Testando..."
            disabled={isBusy || (!webhookUrl.trim() && !hasSavedWebhook)}
            onClick={() => void handleTest()}
          >
            Testar Webhook
          </Button>

          {hasSavedWebhook && (
            <Button
              type="button"
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="h-4 w-4" />}
              isLoading={isRemoving}
              loadingText="REMOVENDO..."
              disabled={isBusy}
              onClick={() => void handleRemove()}
            >
              Remover
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
