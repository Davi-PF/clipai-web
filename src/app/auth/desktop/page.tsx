import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DesktopAuthContent } from '@/components/auth/DesktopAuthContent';

export const metadata: Metadata = {
  title: 'Autorizar CLIPAÍ Desktop | CLIPAÍ',
};

function DesktopAuthFallback() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg-deep px-4 py-10 text-text-primary">
      <div className="w-full max-w-md rounded-bento border-[1.5px] border-border-muted bg-bg-surface p-6 sm:p-8">
        <p className="font-mono text-mono-body text-text-secondary">
          Carregando autorização desktop...
        </p>
      </div>
    </main>
  );
}

export default function DesktopAuthPage() {
  return (
    <Suspense fallback={<DesktopAuthFallback />}>
      <DesktopAuthContent />
    </Suspense>
  );
}
