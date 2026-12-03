'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { DiscordIcon } from '@/components/ui/DiscordBadge';

interface ClosingCtaBannerProps {
  isAuthenticated: boolean;
}

export function ClosingCtaBanner({ isAuthenticated }: Readonly<ClosingCtaBannerProps>) {
  return (
    <>
      <section className="border-b border-border-muted bg-bg-surface px-4 py-14 md:px-8 lg:py-16">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
          <div className="space-y-2">
            <h2 className="font-display text-display-hero uppercase text-text-primary">
              PRONTO PARA GUARDAR SUAS JOGADAS?
            </h2>
            <p className="font-mono text-mono-body text-text-secondary">
              Entre com Discord ou crie sua conta para subir seu primeiro clipe agora.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  ABRIR DASHBOARD
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    leftIcon={<DiscordIcon className="h-4 w-4" />}
                  >
                    ENTRAR COM DISCORD
                  </Button>
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center font-mono text-mono-meta text-text-secondary underline-offset-4 transition-colors hover:text-text-primary hover:underline"
                >
                  Criar conta com e-mail
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <footer className="bg-bg-deep px-4 py-7 md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <BrandLogo variant="horizontal" size="sm" showBeta />

          <div className="flex flex-wrap items-center justify-center gap-5 font-mono text-mono-badge text-text-secondary">
            <Link href="/login" className="transition-colors hover:text-success">
              Entrar
            </Link>
            <Link href="/register" className="transition-colors hover:text-success">
              Criar conta
            </Link>
            <Link href="/dashboard" className="transition-colors hover:text-success">
              Dashboard
            </Link>
            <Link href="/studio" className="transition-colors hover:text-success">
              Estúdio
            </Link>
          </div>

          <p className="font-mono text-mono-badge text-text-muted">CLIPAÍ • Beta</p>
        </div>
      </footer>
    </>
  );
}
