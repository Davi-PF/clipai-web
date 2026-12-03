'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { DiscordIcon } from '@/components/ui/DiscordBadge';
import { useToast } from '@/contexts/toast-context';
import { ApiClientError } from '@/lib/api-client';
import { getRedirectFromSearch, savePendingAuthRedirect } from '@/lib/auth-redirect';
import { authService } from '@/services/auth-service';
import type { DiscordAuthMode } from '@/types/auth';

export interface DiscordOAuthButtonProps {
  mode?: DiscordAuthMode;
  label?: string;
  showDivider?: boolean;
  pill?: boolean;
  disabled?: boolean;
  onError?: (message: string) => void;
}

export function DiscordOAuthButton({
  mode = 'login',
  label = 'ENTRAR COM DISCORD',
  showDivider = true,
  pill = false,
  disabled = false,
  onError,
}: Readonly<DiscordOAuthButtonProps>) {
  const { error: showErrorToast } = useToast();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const handleDiscordClick = async () => {
    setIsRedirecting(true);
    try {
      if (mode === 'login') {
        const redirectTarget = getRedirectFromSearch();
        if (redirectTarget) {
          savePendingAuthRedirect(redirectTarget);
        }
      }
      const response = await authService.getDiscordAuthUrl(mode);
      const targetUrl = response.url || response.authorization_url;
      if (typeof window !== 'undefined' && targetUrl) {
        window.location.assign(targetUrl);
      }
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível iniciar a autenticação com o Discord. Tente novamente.';
      onError?.(message);
      showErrorToast(message);
      setIsRedirecting(false);
    }
  };

  return (
    <div className={pill ? 'space-y-2.5 sm:space-y-3' : 'space-y-4'}>
      {showDivider && (
        <div className={`relative flex items-center ${pill ? 'py-0.5' : 'py-1'}`} role="separator">
          <div className="flex-grow border-t border-[#4F6478]/60" />
          <span className="mx-3 shrink-0 font-mono text-mono-badge uppercase text-[#6C7F91]">
            ou continue com
          </span>
          <div className="flex-grow border-t border-[#4F6478]/60" />
        </div>
      )}

      <Button
        type="button"
        variant="secondary"
        typography="display"
        rounded={pill ? 'full' : 'control'}
        fullWidth
        disabled={disabled || isRedirecting}
        isLoading={isRedirecting}
        loadingText="CONECTANDO AO DISCORD..."
        leftIcon={<DiscordIcon className="h-4 w-4 text-[#2EB886]" />}
        onClick={() => void handleDiscordClick()}
        className={
          pill
            ? 'min-h-10 border-[#4F6478] bg-[#061C2C]/85 py-2 text-[#B7C7D6] hover:border-[#2EB886] hover:bg-[#334B60]/80'
            : 'border-border-muted bg-bg-elevated text-text-primary hover:border-success hover:bg-bg-deep'
        }
      >
        {label}
      </Button>
    </div>
  );
}
