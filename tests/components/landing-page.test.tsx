import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/page';
import { HeroShowcase } from '@/components/landing/HeroShowcase';
import { AppProviders } from '@/components/providers/AppProviders';
import { clearAccessToken } from '@/lib/api-client';

const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
}));

describe('Public Landing Page (/) — Medal.tv + Multi-Game Gameplay Reel', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    clearAccessToken();
    pushMock.mockReset();
    replaceMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    clearAccessToken();
  });

  it('renders clear multi-game background reel (clip-1..clip-10), left-aligned hero bar, clean player stage, and filterable gallery', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 401 }));

    render(
      <AppProviders>
        <HomePage />
      </AppProviders>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: /ONDE AS MELHORES JOGADAS FICAM GUARDADAS\./i,
        }),
      ).toBeInTheDocument();
    });

    // 3-strip depth background marquee reel with optical blur, desaturation, and all 10 clips
    const backgroundReel = screen.getByTestId('hero-background-reel');
    expect(backgroundReel).toHaveAttribute('aria-hidden', 'true');
    expect(backgroundReel).toHaveClass('absolute', 'inset-0', 'h-full', 'overflow-hidden');
    expect(screen.getByTestId('hero-reel-row-1')).toHaveClass('opacity-65');
    expect(screen.getByTestId('hero-reel-row-2')).toHaveClass('opacity-65');
    expect(screen.getByTestId('hero-reel-row-3')).toHaveClass('opacity-65');
    expect(screen.queryByTestId('hero-reel-row-4')).not.toBeInTheDocument();
    const reelImgElements = Array.from(backgroundReel.querySelectorAll('img'));
    expect(reelImgElements[0]).toHaveClass('blur-[3px]', 'saturate-75', 'brightness-75');
    const reelImages = reelImgElements.map((img) => img.getAttribute('src'));
    for (let idx = 1; idx <= 10; idx += 1) {
      expect(reelImages).toContain(`/landing/clip-${idx}.jpg`);
    }

    // Left-aligned compact hero header bar directly over background (no blur box) + safe top padding
    const heroHeaderBar = screen.getByTestId('hero-header-bar');
    expect(heroHeaderBar).toBeInTheDocument();
    expect(heroHeaderBar).not.toHaveClass('backdrop-blur-md');
    const heroSection = backgroundReel.closest('section');
    expect(heroSection).toHaveClass('pt-24', 'sm:pt-28');

    // Medal-style clean navbar & hero CTAs (real anchors without dead # links)
    expect(screen.getByRole('link', { name: 'Clipes' })).toHaveAttribute('href', '#clipes');
    expect(screen.getByRole('link', { name: 'Como funciona' })).toHaveAttribute(
      'href',
      '#como-funciona',
    );
    const nav = screen.getByRole('navigation', { name: 'Navegação da landing page' });
    expect(nav.querySelector('a[href="#galeria"]')).toHaveTextContent('Estúdio');
    expect(screen.getByRole('button', { name: 'EXPLORAR CLIPES' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'ENTRAR COM DISCORD' }).length).toBe(3);

    // Hero Stage: default clip-5 (CS2 Dust II), 4 thumbnail selectors, and copy short link action
    expect(screen.getByTestId('hero-stage-showcase')).toBeInTheDocument();
    const stageSelectorGroup = screen.getByRole('group', { name: 'Alternar clipe em destaque' });
    expect(stageSelectorGroup.querySelectorAll('button').length).toBe(4);
    expect(screen.getByTestId('hero-stage-image')).toHaveAttribute('src', '/landing/clip-5.jpg');
    expect(
      screen.getByRole('heading', { name: 'AWP SEGURANDO A PORTA DO MEIO' }),
    ).toBeInTheDocument();

    const copyBtn = screen.getByTestId('stage-copy-link-btn');
    expect(copyBtn).toHaveTextContent('Copiar link');
    await user.click(copyBtn);
    expect(writeTextMock).toHaveBeenCalledWith('https://clipai.com.br/c/cs2-awp5');
    expect(copyBtn).toHaveTextContent('Copiado');

    // Switch featured clip on stage to Rocket League (clip-7) and copy its short link
    await user.click(screen.getByRole('button', { name: /Rocket League/i }));
    expect(screen.getByTestId('hero-stage-image')).toHaveAttribute('src', '/landing/clip-7.jpg');
    expect(
      screen.getByRole('heading', { name: 'AÉREO NO ÂNGULO NA PRORROGAÇÃO' }),
    ).toBeInTheDocument();
    expect(copyBtn).toHaveTextContent('Copiar link');
    await user.click(copyBtn);
    expect(writeTextMock).toHaveBeenCalledWith('https://clipai.com.br/c/rl-aer7');
    expect(copyBtn).toHaveTextContent('Copiado');

    // Switch to Path of Exile 2 (clip-10)
    await user.click(screen.getByRole('button', { name: /PoE 2 • Boss/i }));
    expect(screen.getByTestId('hero-stage-image')).toHaveAttribute('src', '/landing/clip-10.jpg');
    expect(
      screen.getByRole('heading', { name: 'MIGHTY SILVERFIST SEM TOMAR HIT' }),
    ).toBeInTheDocument();

    // Split Section 1: Autoplay editor demo video with pause/play control
    expect(screen.getByTestId('landing-discord-share-section')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /RECORTE A JOGADA E PUBLIQUE DIRETO NO NAVEGADOR\./i }),
    ).toBeInTheDocument();
    expect(screen.getByText('EDITOR DE CLIPE • CLIPAÍ')).toBeInTheDocument();

    const demoVideo = screen.getByTestId('editor-demo-video') as HTMLVideoElement;
    expect(demoVideo).toHaveAttribute('src', '/landing/editor-demo.mp4');
    expect(demoVideo).toHaveClass('block', 'h-auto', 'w-full');
    expect(demoVideo).not.toHaveClass('aspect-video', 'object-cover', 'h-full');
    expect(demoVideo).toHaveAttribute('preload', 'metadata');
    expect(demoVideo).toHaveAttribute(
      'aria-label',
      'Demonstração do editor e envio de clipe no CLIPAÍ',
    );
    expect(demoVideo.loop).toBe(true);
    expect(demoVideo.muted).toBe(true);
    expect(demoVideo.autoplay).toBe(true);
    expect(demoVideo.querySelector('track[kind="captions"]')).toBeInTheDocument();

    const pauseSpy = vi.spyOn(demoVideo, 'pause').mockImplementation(() => undefined);
    const playSpy = vi.spyOn(demoVideo, 'play').mockResolvedValue(undefined);
    const toggleBtn = screen.getByTestId('editor-demo-toggle-btn');
    expect(toggleBtn).toHaveTextContent('Pausar');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggleBtn);
    expect(pauseSpy).toHaveBeenCalledTimes(1);
    expect(toggleBtn).toHaveTextContent('Reproduzir');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(toggleBtn);
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(toggleBtn).toHaveTextContent('Pausar');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

    // Split Section 2: Balanced 4-card Medal-style clip gallery without repeating default Hero clip
    const gallery = screen.getByTestId('landing-clip-gallery');
    expect(gallery).toBeInTheDocument();
    expect(screen.getByText('4 clipes')).toBeInTheDocument();
    expect(screen.getByText('CLUTCH NO BOMBSITE A')).toBeInTheDocument();
    expect(screen.queryByText('AWP NA PORTA DO MEIO')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Amigos' }));
    expect(screen.getByText('1 clipe')).toBeInTheDocument();
    expect(screen.getByText('ECONÔMICO NO DEFUSE')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Privado' }));
    expect(screen.getByText('1 clipe')).toBeInTheDocument();
    expect(screen.getByText('MIGHTY SILVERFIST')).toBeInTheDocument();

    // Closing banner
    expect(
      screen.getByRole('heading', { name: 'PRONTO PARA GUARDAR SUAS JOGADAS?' }),
    ).toBeInTheDocument();

    // Anti-AI & non-technical copy guardrails
    expect(screen.queryByTestId('landing-hero-pill')).not.toBeInTheDocument();
    expect(screen.queryByText(/Retenção/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/CONSTRUÍDO COMO UM ESTÚDIO TÁTICO/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/100 MB/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/1080p/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/60 FPS/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/MP4 ou WebM/i)).not.toBeInTheDocument();
  });

  it('renders authenticated state with user avatar and ABRIR DASHBOARD without forced redirect', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ access_token: 'landing_jwt', token_type: 'bearer', expires_in: 900 }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'u1',
            username: 'fallen_br',
            email: 'gabriel@clipai.com.br',
            display_name: 'FalleN',
            avatar_url: 'https://cdn.clipai.com.br/avatars/u1.webp',
            is_email_verified: true,
            is_2fa_enabled: false,
          }),
          { status: 200 },
        ),
      );

    render(
      <AppProviders>
        <HomePage />
      </AppProviders>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('landing-nav-user')).toBeInTheDocument();
    });

    const userPill = screen.getByTestId('landing-nav-user');
    expect(userPill).toHaveAttribute('href', '/settings');
    expect(userPill).toHaveAttribute('title', 'fallen_br');
    expect(userPill).toHaveAttribute('aria-label', 'Abrir configurações da conta (fallen_br)');
    expect(userPill).toHaveClass(
      'inline-flex',
      'h-10',
      'w-10',
      'items-center',
      'justify-center',
      'rounded-full',
      'border-border-muted',
      'hover:border-success',
    );
    expect(screen.getByAltText('Avatar de FalleN')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Navegação da landing page' });
    expect(nav.querySelector('a[href="/studio"]')).toHaveTextContent('Estúdio');

    const dashboardButtons = screen.getAllByRole('button', { name: 'ABRIR DASHBOARD' });
    expect(dashboardButtons.length).toBe(3);
    expect(dashboardButtons[0]).toHaveClass(
      'h-10',
      'inline-flex',
      'items-center',
      'justify-center',
    );
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('auto-rotates the Hero stage clip every 25s and resets the timer on manual thumbnail click', () => {
    vi.useFakeTimers();

    render(<HeroShowcase isAuthenticated={false} />);

    // Starts on clip 0 (CS2 • Dust II)
    expect(screen.getByTestId('hero-stage-image')).toHaveAttribute('src', '/landing/clip-5.jpg');

    // Advances to clip 1 (Valorant • Lotus) after 25 seconds
    act(() => {
      vi.advanceTimersByTime(25_000);
    });
    expect(screen.getByTestId('hero-stage-image')).toHaveAttribute('src', '/landing/clip-1.jpg');

    // Wait 20 seconds, then click Rocket League (clip 2) manually -> should reset 25s timer
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    fireEvent.click(screen.getByRole('button', { name: /Rocket League/i }));
    expect(screen.getByTestId('hero-stage-image')).toHaveAttribute('src', '/landing/clip-7.jpg');

    // After another 20 seconds (< 25s since manual click), must STILL stay on Rocket League
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(screen.getByTestId('hero-stage-image')).toHaveAttribute('src', '/landing/clip-7.jpg');

    // After 5 more seconds (25s total since manual click), advances to PoE 2 (clip 3)
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(screen.getByTestId('hero-stage-image')).toHaveAttribute('src', '/landing/clip-10.jpg');

    // After another 25 seconds, wraps circularly back to CS2 (clip 0)
    act(() => {
      vi.advanceTimersByTime(25_000);
    });
    expect(screen.getByTestId('hero-stage-image')).toHaveAttribute('src', '/landing/clip-5.jpg');
  });
});
