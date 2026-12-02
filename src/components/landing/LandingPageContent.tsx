'use client';

import { ClipGallerySection } from '@/components/landing/ClipGallerySection';
import { ClosingCtaBanner } from '@/components/landing/ClosingCtaBanner';
import { DiscordShareSection } from '@/components/landing/DiscordShareSection';
import { HeroShowcase } from '@/components/landing/HeroShowcase';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { useAuth } from '@/hooks/useAuth';

export function LandingPageContent() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-bg-deep text-text-primary">
      <LandingNavbar />

      <main className="flex-1">
        <HeroShowcase isAuthenticated={isAuthenticated} />
        <DiscordShareSection />
        <ClipGallerySection />
      </main>

      <ClosingCtaBanner isAuthenticated={isAuthenticated} />
    </div>
  );
}
