import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiquidSidebar, type DashboardSection } from '@/components/dashboard/LiquidSidebar';
import { AuthProvider } from '@/contexts/auth-context';
import { NotificationsProvider } from '@/contexts/notifications-context';
import { ToastProvider } from '@/contexts/toast-context';
import { authService } from '@/services/auth-service';
import { notificationsService } from '@/services/notifications-service';
import type { User } from '@/types/api';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

const SAMPLE_USER: User = {
  id: 'u1',
  username: 'fallen_br',
  email: 'gabriel@clipai.com.br',
  display_name: 'Gabriel Toledo',
  avatar_url: null,
  is_email_verified: true,
  is_2fa_enabled: false,
};

const ADMIN_SAMPLE_USER: User = {
  ...SAMPLE_USER,
  is_admin: true,
};

function renderSidebar(overrides?: {
  activeSection?: DashboardSection;
  isCollapsed?: boolean;
  user?: User;
  onSelectSection?: (section: DashboardSection) => void;
  onOpenUpload?: () => void;
  onToggleCollapse?: () => void;
  onLogout?: () => void;
}) {
  const onSelectSection = overrides?.onSelectSection ?? vi.fn();
  const onToggleCollapse = overrides?.onToggleCollapse ?? vi.fn();
  const onLogout = overrides?.onLogout ?? vi.fn();

  const utils = render(
    <LiquidSidebar
      activeSection={overrides?.activeSection ?? 'home'}
      onSelectSection={onSelectSection}
      onOpenUpload={overrides?.onOpenUpload}
      isCollapsed={overrides?.isCollapsed ?? false}
      onToggleCollapse={onToggleCollapse}
      showInlineCollapseToggle
      user={overrides?.user ?? SAMPLE_USER}
      isLoggingOut={false}
      onLogout={onLogout}
    />,
  );

  return {
    ...utils,
    onSelectSection,
    onToggleCollapse,
    onLogout,
  };
}

describe('LiquidSidebar & MobileFloatingDock', () => {
  it('renders the 4 primary mobile dock items without truncation and highlights the active section', async () => {
    const user = userEvent.setup();
    const { onSelectSection, rerender } = renderSidebar({ activeSection: 'home' });

    const mobileDock = screen.getByTestId('mobile-floating-dock');
    const bgSvg = within(mobileDock).getByTestId('mobile-dock-bg-svg');
    expect(bgSvg).toHaveClass('h-full', 'w-full');
    expect(within(mobileDock).getByTestId('mobile-dock-bg-fill')).toHaveAttribute(
      'fill',
      'var(--bg-elevated)',
    );
    expect(within(mobileDock).getByTestId('mobile-dock-bg-stroke')).toHaveAttribute(
      'stroke',
      'var(--text-muted)',
    );

    const homeBtn = within(mobileDock).getByRole('button', { name: 'Início' });
    const exploreBtn = within(mobileDock).getByRole('button', { name: 'Explorar' });
    const collectionsBtn = within(mobileDock).getByRole('button', { name: 'Coleções' });
    const profileBtn = within(mobileDock).getByRole('button', { name: 'Perfil' });

    for (const label of ['Início', 'Explorar', 'Coleções', 'Perfil']) {
      expect(within(mobileDock).getByText(label)).toHaveClass('whitespace-nowrap');
    }

    expect(homeBtn).toHaveAttribute('aria-current', 'page');
    expect(within(mobileDock).getByTestId('mobile-dock-active-indicator-home')).toBeInTheDocument();
    expect(exploreBtn).not.toHaveAttribute('aria-current');

    await user.click(exploreBtn);
    expect(onSelectSection).toHaveBeenCalledWith('featured');

    await user.click(collectionsBtn);
    expect(onSelectSection).toHaveBeenCalledWith('collections');

    await user.click(profileBtn);
    expect(onSelectSection).toHaveBeenCalledWith('settings');

    // Rerender with 'most_viewed' active -> Explorar is highlighted and Mais Vistos nav is active
    rerender(
      <LiquidSidebar
        activeSection="most_viewed"
        onSelectSection={onSelectSection}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        user={SAMPLE_USER}
        isLoggingOut={false}
        onLogout={vi.fn()}
      />,
    );
    expect(within(mobileDock).getByRole('button', { name: 'Explorar' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(mobileDock).getByTestId('mobile-dock-active-indicator-explore'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mais Vistos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('toggles the central floating + button (rotates 45deg), opens radial actions and triggers callbacks', async () => {
    const user = userEvent.setup();
    const onOpenUpload = vi.fn();
    const { onSelectSection } = renderSidebar({
      activeSection: 'home',
      onOpenUpload,
    });

    const fab = screen.getByTestId('mobile-dock-fab');
    expect(fab).toHaveAttribute('aria-expanded', 'false');
    expect(fab.querySelector('svg')).toHaveClass('rotate-0');
    expect(screen.queryByTestId('mobile-radial-menu')).not.toBeInTheDocument();

    // Open radial menu
    await user.click(fab);
    expect(fab).toHaveAttribute('aria-expanded', 'true');
    expect(fab.querySelector('svg')).toHaveClass('rotate-45');

    const radialMenu = screen.getByTestId('mobile-radial-menu');
    const uploadItem = within(radialMenu).getByRole('menuitem', { name: 'Enviar Clipe' });
    const favoritesItem = within(radialMenu).getByRole('menuitem', { name: 'Favoritos' });
    const studioItem = within(radialMenu).getByRole('menuitem', { name: 'Estúdio' });
    expect(uploadItem).toHaveClass('rounded-full');
    expect(favoritesItem).toHaveClass('rounded-full');
    expect(studioItem).toHaveClass('rounded-full');

    // Click Enviar Clipe -> triggers onOpenUpload and closes radial menu
    await user.click(uploadItem);
    expect(onOpenUpload).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('mobile-radial-menu')).not.toBeInTheDocument();
    expect(fab).toHaveAttribute('aria-expanded', 'false');

    // Reopen and click Favoritos
    await user.click(fab);
    await user.click(screen.getByRole('menuitem', { name: 'Favoritos' }));
    expect(onSelectSection).toHaveBeenCalledWith('favorites');
    expect(screen.queryByTestId('mobile-radial-menu')).not.toBeInTheDocument();

    // Reopen and click Estúdio
    await user.click(fab);
    await user.click(screen.getByRole('menuitem', { name: 'Estúdio' }));
    expect(onSelectSection).toHaveBeenCalledWith('studio');
    expect(screen.queryByTestId('mobile-radial-menu')).not.toBeInTheDocument();
  });

  it('closes the mobile radial menu when clicking the backdrop or pressing Escape, and falls back when onOpenUpload is absent', async () => {
    const user = userEvent.setup();
    const { onSelectSection } = renderSidebar({ activeSection: 'favorites' });

    const fab = screen.getByTestId('mobile-dock-fab');

    // Open and close via backdrop click
    await user.click(fab);
    const backdrop = screen.getByTestId('mobile-dock-backdrop');
    expect(backdrop).toBeInTheDocument();

    await user.click(backdrop);
    expect(screen.queryByTestId('mobile-radial-menu')).not.toBeInTheDocument();
    expect(screen.queryByTestId('mobile-dock-backdrop')).not.toBeInTheDocument();

    // Open and close via Escape key
    await user.click(fab);
    expect(screen.getByTestId('mobile-radial-menu')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('mobile-radial-menu')).not.toBeInTheDocument();

    // Open and click Enviar Clipe without onOpenUpload -> falls back to home
    await user.click(fab);
    await user.click(screen.getByRole('menuitem', { name: 'Enviar Clipe' }));
    expect(onSelectSection).toHaveBeenCalledWith('home');
  });

  it('supports mobile header profile/logout actions with uniform h-9 sizing and desktop collapse toggle', async () => {
    const user = userEvent.setup();
    const { onSelectSection, onToggleCollapse, onLogout } = renderSidebar({
      activeSection: 'studio',
    });

    const mobileHeader = screen.getByTestId('mobile-top-header');
    expect(mobileHeader).toHaveClass(
      'sticky',
      'top-0',
      'z-30',
      'bg-bg-surface',
      'border-b',
      'border-border-muted',
      'md:hidden',
    );

    const friendsBtn = screen.getByRole('button', { name: 'Abrir página de amigos' });
    const mobileActions = friendsBtn.parentElement!;
    expect(mobileActions).toHaveClass('items-center', 'gap-1.5');
    expect(friendsBtn).toHaveClass('h-9', 'w-9', 'rounded-control');
    expect(within(mobileActions).getByTestId('notifications-bell-button')).toHaveClass(
      'h-9',
      'w-9',
      'rounded-control',
    );
    expect(
      within(mobileActions).getByRole('button', { name: 'Abrir configurações do perfil' }),
    ).toHaveClass('h-9', 'w-9', 'rounded-control', 'sm:w-auto');
    expect(within(mobileActions).getByRole('button', { name: 'Sair da conta' })).toHaveClass(
      'h-9',
      'rounded-control',
    );

    await user.click(screen.getByRole('button', { name: 'Abrir configurações do perfil' }));
    expect(onSelectSection).toHaveBeenCalledWith('settings');

    await user.click(screen.getByRole('button', { name: 'Sair da conta' }));
    expect(onLogout).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Recolher sidebar' }));
    expect(onToggleCollapse).toHaveBeenCalledTimes(1);
  });

  it('renders only the 7 primary items in main nav and unifies profile + utility dock in a Discord-style card when expanded', async () => {
    const user = userEvent.setup();
    const { onSelectSection, onLogout, rerender } = renderSidebar({
      activeSection: 'friends',
      isCollapsed: false,
    });

    const desktopSidebar = screen.getByLabelText('Sidebar Líquida de navegação');
    const desktopNav = within(desktopSidebar).getByRole('navigation', {
      name: 'Navegação do dashboard',
    });

    // Main nav contains strictly the 7 primary sections (Amigos & Configurações moved out)
    const navButtons = within(desktopNav).getAllByRole('button');
    expect(navButtons.map((btn) => btn.textContent)).toEqual([
      'Início',
      'Novos Clipes',
      'Destaques',
      'Mais Vistos',
      'Favoritos',
      'Coleções',
      'Estúdio',
    ]);
    expect(within(desktopNav).queryByRole('button', { name: 'Amigos' })).not.toBeInTheDocument();
    expect(
      within(desktopNav).queryByRole('button', { name: 'Configurações' }),
    ).not.toBeInTheDocument();

    // Expanded footer groups profile + divider + 3-column utility dock inside unified card
    const profileCard = within(desktopSidebar).getByTestId('sidebar-profile-card');
    expect(profileCard).toHaveClass(
      'bg-[#061C2C]/55',
      'border',
      'border-[#4F6478]/40',
      'rounded-xl',
      'p-2.5',
    );
    expect(profileCard).not.toHaveClass('overflow-hidden');

    const profileBtn = within(profileCard).getByRole('button', {
      name: 'Abrir configurações do usuário',
    });
    expect(within(profileBtn).getByText('Gabriel Toledo')).toBeInTheDocument();
    expect(within(profileBtn).getByText('@fallen_br')).toBeInTheDocument();
    expect(within(profileBtn).getByLabelText('Status online')).toHaveClass('bg-success');

    const cardDivider = within(profileCard).getByTestId('sidebar-profile-card-divider');
    expect(cardDivider).toHaveClass('border-t', 'border-[#4F6478]/30', 'my-2');

    // Utility bar renders icons only in exact order: Notificações -> Amigos -> Configurações -> Sair
    const utilityBar = within(profileCard).getByTestId('sidebar-utility-bar');
    expect(utilityBar).toHaveClass('grid', 'grid-cols-4', 'gap-1');

    const utilityButtons = within(utilityBar).getAllByRole('button');
    expect(utilityButtons).toHaveLength(4);
    expect(utilityButtons[0]).toHaveAttribute('data-testid', 'notifications-bell-button');
    expect(utilityButtons[0]).toHaveAttribute('title', 'Notificações');
    expect(utilityButtons[0]?.textContent?.trim()).toBe('');
    expect(utilityButtons[1]).toHaveAttribute('data-testid', 'sidebar-utility-friends');
    expect(utilityButtons[1]).toHaveAttribute('aria-label', 'Amigos');
    expect(utilityButtons[1]).toHaveAttribute('title', 'Amigos');
    expect(utilityButtons[1]?.textContent?.trim()).toBe('');
    expect(utilityButtons[2]).toHaveAttribute('data-testid', 'sidebar-utility-settings');
    expect(utilityButtons[2]).toHaveAttribute('aria-label', 'Configurações');
    expect(utilityButtons[2]).toHaveAttribute('title', 'Configurações');
    expect(utilityButtons[2]?.textContent?.trim()).toBe('');
    expect(utilityButtons[3]).toHaveAttribute('data-testid', 'sidebar-utility-logout');
    expect(utilityButtons[3]).toHaveAttribute('aria-label', 'Sair');
    expect(utilityButtons[3]).toHaveAttribute('title', 'Sair');
    expect(utilityButtons[3]?.textContent?.trim()).toBe('');

    // Resting state (Notificações & Configurações): borderless transparent icons with rounded-lg hover
    expect(utilityButtons[0]).toHaveClass(
      'w-full',
      'rounded-lg',
      'py-1.5',
      'border-transparent',
      'bg-transparent',
      'hover:bg-[#334B60]/70',
      'hover:text-text-primary',
    );
    expect(utilityButtons[0]).not.toHaveClass('bg-bg-elevated', 'border-border-muted');

    expect(utilityButtons[2]).toHaveClass(
      'w-full',
      'rounded-lg',
      'py-1.5',
      'border-transparent',
      'bg-transparent',
      'hover:bg-[#334B60]/70',
      'hover:text-text-primary',
    );
    expect(utilityButtons[2]).not.toHaveClass('bg-bg-elevated', 'border-border-muted');

    // Logout icon inside card dock has subtle resting tone and semantic red hover
    expect(utilityButtons[3]).toHaveClass(
      'w-full',
      'rounded-lg',
      'py-1.5',
      'border-transparent',
      'bg-transparent',
      'text-[#91A1B2]',
      'hover:text-[#F06A76]',
      'hover:bg-[#8C2332]/30',
    );

    // Active state on /friends highlights Amigos icon cleanly with green icon & subtle dark bg
    expect(utilityButtons[1]).toHaveAttribute('aria-current', 'page');
    expect(utilityButtons[1]).toHaveClass('border-transparent', 'bg-[#061C2C]/80', 'text-success');
    expect(utilityButtons[2]).not.toHaveAttribute('aria-current');

    // Wide SAIR button below the card no longer exists; logout lives inside the unified card dock
    expect(within(desktopSidebar).queryByRole('button', { name: 'SAIR' })).not.toBeInTheDocument();
    const logoutBtn = within(profileCard).getByRole('button', { name: 'Sair' });
    expect(logoutBtn).toBe(utilityButtons[3]);

    // Clicking profile, Amigos, Configurações and Sair invokes callbacks
    await user.click(profileBtn);
    expect(onSelectSection).toHaveBeenCalledWith('settings');
    await user.click(utilityButtons[1]!);
    expect(onSelectSection).toHaveBeenCalledWith('friends');
    await user.click(utilityButtons[2]!);
    expect(onSelectSection).toHaveBeenCalledWith('settings');
    await user.click(logoutBtn);
    expect(onLogout).toHaveBeenCalledTimes(1);

    // Collapsed mode preserves vertical compact layout without the unified card
    rerender(
      <LiquidSidebar
        activeSection="settings"
        onSelectSection={onSelectSection}
        isCollapsed
        onToggleCollapse={vi.fn()}
        user={SAMPLE_USER}
        isLoggingOut={false}
        onLogout={onLogout}
      />,
    );

    expect(within(desktopSidebar).queryByTestId('sidebar-profile-card')).not.toBeInTheDocument();
    const collapsedUtilityBar = within(desktopSidebar).getByTestId('sidebar-utility-bar');
    expect(collapsedUtilityBar).toHaveClass('flex', 'flex-col', 'items-center');
    const collapsedSettingsBtn = within(collapsedUtilityBar).getByTestId(
      'sidebar-utility-settings',
    );
    expect(collapsedSettingsBtn).toHaveAttribute('aria-current', 'page');
    expect(collapsedSettingsBtn).toHaveClass(
      'h-10',
      'w-10',
      'rounded-full',
      'border-transparent',
      'bg-[#061C2C]/80',
      'text-success',
    );
    expect(
      within(desktopSidebar).getByRole('button', { name: 'Abrir configurações do usuário' }),
    ).toHaveClass('justify-center');
    const collapsedLogoutBtn = within(desktopSidebar).getByRole('button', { name: 'Sair' });
    expect(collapsedLogoutBtn).toHaveAttribute('title', 'Sair');
    expect(collapsedLogoutBtn).toHaveClass(
      'h-10',
      'w-10',
      'rounded-full',
      'text-[#91A1B2]',
      'hover:text-[#F06A76]',
      'hover:bg-[#8C2332]/30',
    );
    await user.click(collapsedLogoutBtn);
    expect(onLogout).toHaveBeenCalledTimes(2);
  });

  it('anchors the unread notifications badge tightly to the bell SVG and opens popover in document.body portal across expanded and collapsed states', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'refreshSessionToken').mockResolvedValue('jwt-token');
    vi.spyOn(authService, 'getCurrentUser').mockResolvedValue(SAMPLE_USER);
    vi.spyOn(notificationsService, 'listNotifications').mockResolvedValue({
      items: [],
      page: 1,
      page_size: 20,
      total: 0,
      total_pages: 1,
      unread_count: 3,
    });

    const renderWithNotifications = (isCollapsed: boolean) => (
      <ToastProvider>
        <AuthProvider>
          <NotificationsProvider>
            <LiquidSidebar
              activeSection="home"
              onSelectSection={vi.fn()}
              isCollapsed={isCollapsed}
              onToggleCollapse={vi.fn()}
              user={SAMPLE_USER}
              isLoggingOut={false}
              onLogout={vi.fn()}
            />
          </NotificationsProvider>
        </AuthProvider>
      </ToastProvider>
    );

    const { rerender } = render(renderWithNotifications(false));

    const desktopSidebar = screen.getByLabelText('Sidebar Líquida de navegação');
    const expandedBadge = await within(desktopSidebar).findByTestId('notifications-unread-badge');
    const expandedWrapper = within(desktopSidebar).getByTestId('notifications-bell-icon-wrapper');
    const expandedBellBtn = within(desktopSidebar).getByTestId('notifications-bell-button');

    expect(expandedBadge).toHaveTextContent('3');
    expect(expandedWrapper).toHaveClass('relative', 'inline-flex');
    expect(expandedBadge.parentElement).toBe(expandedWrapper);
    expect(expandedBadge.parentElement).not.toBe(expandedBellBtn);
    expect(expandedWrapper.querySelector('svg')).toBeInTheDocument();

    // Open popover in expanded state -> rendered in document.body portal outside sidebar card
    await user.click(expandedBellBtn);
    const expandedPopover = await screen.findByTestId('notifications-popover');
    expect(expandedPopover.parentElement).toBe(document.body);
    expect(within(desktopSidebar).queryByTestId('notifications-popover')).not.toBeInTheDocument();

    // Close via Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('notifications-popover')).not.toBeInTheDocument();

    // Collapsed state keeps badge tightly anchored to bell SVG and opens popover
    rerender(renderWithNotifications(true));

    const collapsedBadge = within(desktopSidebar).getByTestId('notifications-unread-badge');
    const collapsedWrapper = within(desktopSidebar).getByTestId('notifications-bell-icon-wrapper');
    const collapsedBellBtn = within(desktopSidebar).getByTestId('notifications-bell-button');

    expect(collapsedBadge).toHaveTextContent('3');
    expect(collapsedBadge.parentElement).toBe(collapsedWrapper);
    expect(collapsedBadge.parentElement).not.toBe(collapsedBellBtn);

    await user.click(collapsedBellBtn);
    const collapsedPopover = await screen.findByTestId('notifications-popover');
    expect(collapsedPopover.parentElement).toBe(document.body);
  });

  it('applies softened sidebar elevation shadow and seamless active liquid tab styles with green indicator', () => {
    renderSidebar({ activeSection: 'home', isCollapsed: false });

    const desktopSidebar = screen.getByLabelText('Sidebar Líquida de navegação');
    expect(desktopSidebar).toHaveClass('shadow-[10px_0_40px_-4px_rgba(2,10,18,0.10)]');

    const desktopNav = within(desktopSidebar).getByRole('navigation', {
      name: 'Navegação do dashboard',
    });
    const activeItem = within(desktopNav).getByRole('button', { name: 'Início' });
    expect(activeItem).toHaveAttribute('aria-current', 'page');
    expect(activeItem).toHaveClass(
      'liquid-nav-active',
      'z-30',
      'rounded-l-[14px]',
      'bg-bg-deep',
      'text-text-primary',
    );
    expect(activeItem.querySelector('.bg-success')).toBeInTheDocument();
  });

  it('restores the central FAB to its default visual style and blurs focus whenever the radial menu closes', async () => {
    const user = userEvent.setup();
    renderSidebar({ activeSection: 'home', onOpenUpload: vi.fn() });

    const fab = screen.getByTestId('mobile-dock-fab');

    // Initial closed state: dark fill, subtle green border, green + icon, soft floating shadow, no sticky hover
    expect(fab).toHaveAttribute('aria-expanded', 'false');
    expect(fab).toHaveClass(
      'border-[rgba(46,184,134,0.6)]',
      'bg-bg-deep',
      'text-success',
      'shadow-[0_6px_16px_rgba(0,0,0,0.45)]',
    );
    expect(fab).not.toHaveClass('bg-success', 'hover:bg-success');

    // Open menu -> filled active green state
    await user.click(fab);
    expect(fab).toHaveAttribute('aria-expanded', 'true');
    expect(fab).toHaveClass('border-success', 'bg-success', 'text-bg-deep');

    // Close by clicking X (the FAB itself) -> returns to subtle green border style and blurs
    await user.click(fab);
    expect(fab).toHaveAttribute('aria-expanded', 'false');
    expect(fab).toHaveClass(
      'border-[rgba(46,184,134,0.6)]',
      'bg-bg-deep',
      'text-success',
      'shadow-[0_6px_16px_rgba(0,0,0,0.45)]',
    );
    expect(fab).not.toHaveClass('bg-success');
    expect(document.activeElement).not.toBe(fab);

    // Reopen and close via backdrop -> returns to default style and blurs
    await user.click(fab);
    expect(fab).toHaveClass('bg-success');
    await user.click(screen.getByTestId('mobile-dock-backdrop'));
    expect(fab).toHaveClass(
      'border-[rgba(46,184,134,0.6)]',
      'bg-bg-deep',
      'text-success',
      'shadow-[0_6px_16px_rgba(0,0,0,0.45)]',
    );
    expect(fab).not.toHaveClass('bg-success');
    expect(document.activeElement).not.toBe(fab);

    // Reopen and close via radial option -> returns to default style and blurs
    await user.click(fab);
    await user.click(screen.getByRole('menuitem', { name: 'Favoritos' }));
    expect(fab).toHaveClass(
      'border-[rgba(46,184,134,0.6)]',
      'bg-bg-deep',
      'text-success',
      'shadow-[0_6px_16px_rgba(0,0,0,0.45)]',
    );
    expect(fab).not.toHaveClass('bg-success');
    expect(document.activeElement).not.toBe(fab);
  });

  it('positions the compact shield-user admin shortcut beside the user profile block exclusively for admins without adding an Admin accordion to main nav', () => {
    // Regular user: no admin shortcut in sidebar footer or mobile header
    const { rerender } = renderSidebar({ activeSection: 'home', user: SAMPLE_USER });

    const desktopSidebar = screen.getByLabelText('Sidebar Líquida de navegação');
    const mobileHeader = screen.getByTestId('mobile-top-header');

    expect(within(desktopSidebar).queryByTestId('sidebar-admin-shortcut')).not.toBeInTheDocument();
    expect(within(mobileHeader).queryByTestId('mobile-admin-trigger')).not.toBeInTheDocument();

    // Admin user: main nav stays strictly the 7 primary items (no Admin accordion)
    rerender(
      <LiquidSidebar
        activeSection="home"
        onSelectSection={vi.fn()}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        showInlineCollapseToggle
        user={ADMIN_SAMPLE_USER}
        isLoggingOut={false}
        onLogout={vi.fn()}
      />,
    );

    const desktopNav = within(desktopSidebar).getByRole('navigation', {
      name: 'Navegação do dashboard',
    });
    expect(within(desktopNav).getAllByRole('button')).toHaveLength(7);
    expect(within(desktopNav).queryByText('Admin')).not.toBeInTheDocument();

    // Borderless 36x36 shield-user link sits centered inside column 4 matching the bottom 4-column utility grid
    const profileCard = within(desktopSidebar).getByTestId('sidebar-profile-card');
    const profileHeader = within(profileCard).getByTestId('sidebar-profile-header');
    expect(profileHeader).toHaveClass('grid', 'grid-cols-4', 'items-center', 'gap-1');

    const profileBtn = within(profileHeader).getByRole('button', {
      name: 'Abrir configurações do usuário',
    });
    expect(profileBtn.parentElement).toHaveClass('col-span-3', 'min-w-0');
    expect(profileBtn).toHaveClass(
      'w-full',
      'min-w-0',
      'items-center',
      'gap-2.5',
      'border-0',
      'bg-transparent',
    );
    expect(profileBtn).not.toHaveClass('border');
    expect(within(profileBtn).getByText('Gabriel Toledo').parentElement).toHaveClass(
      'flex',
      'min-w-0',
      'flex-col',
      'justify-center',
      'leading-tight',
    );

    const adminShortcutSlot = within(profileHeader).getByTestId('sidebar-admin-shortcut-slot');
    expect(adminShortcutSlot).toHaveClass('flex', 'items-center', 'justify-center');

    const desktopAdminLink = within(adminShortcutSlot).getByTestId('sidebar-admin-shortcut');
    expect(desktopAdminLink.tagName).toBe('BUTTON');
    expect(desktopAdminLink).toHaveAttribute('type', 'button');
    expect(desktopAdminLink).toHaveAttribute('aria-label', 'Painel Admin');
    expect(desktopAdminLink).toHaveAttribute('title', 'Painel Admin');
    expect(desktopAdminLink).not.toHaveAttribute('aria-current');
    expect(desktopAdminLink).toHaveClass(
      'h-9',
      'w-9',
      'shrink-0',
      'rounded-control',
      'border-0',
      'bg-transparent',
      'text-[#2EB886]',
    );
    expect(desktopAdminLink).not.toHaveClass(
      'ml-auto',
      'border',
      'border-border-muted',
      'bg-[#193347]/80',
    );
    expect(desktopAdminLink.querySelector('svg')).toHaveClass('h-5', 'w-5', 'shrink-0');
    expect(within(desktopAdminLink).getByRole('tooltip')).toHaveTextContent('Painel Admin');

    // Mobile header renders the compact admin icon right beside the user profile trigger
    const mobileAdminLink = within(mobileHeader).getByTestId('mobile-admin-trigger');
    expect(mobileAdminLink.tagName).toBe('BUTTON');
    expect(mobileAdminLink).toHaveAttribute('type', 'button');
    expect(mobileAdminLink).toHaveAttribute('aria-label', 'Painel Admin');
    expect(mobileAdminLink).toHaveClass(
      'h-9',
      'w-9',
      'rounded-control',
      'border-0',
      'bg-transparent',
    );

    // Active /admin/* section highlights only icon color in #2EB886 with no border or filled box
    rerender(
      <LiquidSidebar
        activeSection="admin_moderation"
        onSelectSection={vi.fn()}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        showInlineCollapseToggle
        user={ADMIN_SAMPLE_USER}
        isLoggingOut={false}
        onLogout={vi.fn()}
      />,
    );

    const activeDesktopLink = within(desktopSidebar).getByTestId('sidebar-admin-shortcut');
    expect(activeDesktopLink).toHaveAttribute('aria-current', 'page');
    expect(activeDesktopLink).toHaveClass('border-0', 'bg-transparent', 'text-[#2EB886]');
    expect(activeDesktopLink).not.toHaveClass('border', 'bg-[#2EB886]/15', 'bg-[#2EB886]/10');

    const activeMobileLink = within(mobileHeader).getByTestId('mobile-admin-trigger');
    expect(activeMobileLink).toHaveAttribute('aria-current', 'page');
    expect(activeMobileLink).toHaveClass('border-0', 'bg-transparent', 'text-[#2EB886]');
    expect(activeMobileLink).not.toHaveClass('border', 'bg-[#2EB886]/15');

    // Collapsed sidebar keeps the compact shortcut accessible and highlighted
    rerender(
      <LiquidSidebar
        activeSection="admin_dashboard"
        onSelectSection={vi.fn()}
        isCollapsed
        onToggleCollapse={vi.fn()}
        showInlineCollapseToggle
        user={ADMIN_SAMPLE_USER}
        isLoggingOut={false}
        onLogout={vi.fn()}
      />,
    );

    const collapsedAdminLink = within(desktopSidebar).getByTestId('sidebar-admin-shortcut');
    expect(collapsedAdminLink.tagName).toBe('BUTTON');
    expect(collapsedAdminLink).toHaveAttribute('type', 'button');
    expect(collapsedAdminLink).toHaveAttribute('aria-current', 'page');
    expect(collapsedAdminLink).toHaveClass('h-9', 'w-9', 'text-[#2EB886]');
    expect(collapsedAdminLink).not.toHaveClass('ml-auto');
  });
});
