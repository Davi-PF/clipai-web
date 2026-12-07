'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { validateDiscordWebhookUrl } from '@/lib/validators';
import { userService } from '@/services/user-service';

export interface CollectionWebhookFieldProps {
  value: string;
  error: string | null;
  disabled: boolean;
  onChange: (nextValue: string) => void;
  onErrorChange: (nextError: string | null) => void;
}

export function CollectionWebhookField({
  value,
  error,
  disabled,
  onChange,
  onErrorChange,
}: Readonly<CollectionWebhookFieldProps>) {
  const { success, error: showErrorToast } = useToast();
  const [isTesting, setIsTesting] = useState(false);

  const hasUrl = value.trim().length > 0;

  const handleTest = async () => {
    const trimmed = value.trim();
    const validation = validateDiscordWebhookUrl(trimmed, { allowEmpty: false });
    if (!validation.valid) {
      onErrorChange(validation.errorMessage);
      return;
    }

    onErrorChange(null);
    setIsTesting(true);
    try {
      const res = await userService.testDiscordWebhook(trimmed);
      success(res.message || 'Mensagem de teste enviada com sucesso para o canal do Discord.');
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível testar o webhook do Discord.';
      showErrorToast(message);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="collection-discord-webhook"
          className="block font-mono text-mono-meta font-medium text-text-secondary"
        >
          Webhook do Discord (opcional)
        </label>

        {hasUrl && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            typography="mono"
            leftIcon={<Send className="h-3 w-3" />}
            isLoading={isTesting}
            loadingText="Testando..."
            disabled={disabled || isTesting}
            onClick={() => void handleTest()}
            className="!min-h-7 !px-2.5 !py-1 !text-mono-badge"
          >
            Testar
          </Button>
        )}
      </div>

      <Input
        id="collection-discord-webhook"
        name="collection_discord_webhook_url"
        type="url"
        autoComplete="off"
        placeholder="https://discord.com/api/webhooks/..."
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          if (error) {
            onErrorChange(null);
          }
        }}
        error={error}
        hint="Opcional: envia clipes públicos adicionados nesta coleção para um canal específico."
        disabled={disabled || isTesting}
      />
    </div>
  );
}
