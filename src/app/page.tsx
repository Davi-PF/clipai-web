import type { Metadata } from 'next';
import { LandingPageContent } from '@/components/landing/LandingPageContent';

export const metadata: Metadata = {
  title: 'CLIPAÍ — Onde as melhores jogadas ficam guardadas.',
  description:
    'Suba suas jogadas, gere links limpos pro Discord e organize tudo por jogo, tags e coleções com a sua galera.',
  openGraph: {
    title: 'CLIPAÍ — Onde as melhores jogadas ficam guardadas.',
    description:
      'Suba suas jogadas, compartilhe links diretos no Discord e organize coleções com a sua galera.',
    type: 'website',
    locale: 'pt_BR',
    siteName: 'CLIPAÍ',
  },
};

export default function HomePage() {
  return <LandingPageContent />;
}
