import React from 'react';
import {Download, Moon, Plus, Sun} from 'lucide-react';
import type {AppNotification, Profile} from '../../types';
import type {AppLanguage} from '../../i18n';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';
import {useAnimatedNumber} from '../../hooks/useAnimatedNumber';
import {BrandLogo} from '../ui/BrandLogo';
import {LanguageToggle} from '../ui/LanguageToggle';
import {HeaderNotifications} from './HeaderNotifications';
import {HeaderUserMenu} from './HeaderUserMenu';

interface TopHeaderProps {
  path: string;
  theme: 'light' | 'dark';
  lang: AppLanguage;
  currentUser: Profile | null;
  notifications: AppNotification[];
  canInstall: boolean;
  notifOpen: boolean;
  menuOpen: boolean;
  onToggleNotif: () => void;
  onToggleMenu: () => void;
  onCloseMenus: () => void;
  onNavigate: (to: string) => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onInstallClick: () => void;
  onOpenAdminPanel: () => void;
  onSelectNotification: (n: AppNotification) => void;
  onSignOut: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  path,
  theme,
  lang,
  currentUser,
  notifications,
  canInstall,
  notifOpen,
  menuOpen,
  onToggleNotif,
  onToggleMenu,
  onCloseMenus,
  onNavigate,
  onToggleTheme,
  onToggleLang,
  onInstallClick,
  onOpenAdminPanel,
  onSelectNotification,
  onSignOut,
}) => {
  const tr = (es: string, en: string) => (lang === 'en' ? en : es);
  const navLinks = [
    {to: '/', label: tr('Directorio', 'Directory')},
    {to: '/community', label: tr('Comunidad', 'Community')},
    {to: '/rankings', label: tr('Rankings', 'Rankings')},
    {to: '/my-tests', label: tr('Mis pruebas', 'My tests')},
    {to: '/my-apps', label: tr('Mis apps', 'My apps')},
  ];

  const isActive = (target: string) =>
    target === '/' ? path === '/' : path === target || path.startsWith(`${target}/`);

  const activeNavKey = navLinks.find((item) => isActive(item.to))?.to ?? null;
  const {containerRef, setItemRef, indicator} = useSlidingIndicator<HTMLElement>(activeNavKey, {
    insetX: 12,
    deps: [lang],
  });
  const animatedCredits = useAnimatedNumber(currentUser?.creditsBalance ?? 0);

  return (
    <header className="sticky top-0 z-40 h-14 w-full border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-85"
            aria-label="TesteoYA"
          >
            <BrandLogo size="md" />
          </button>

          <nav
            ref={containerRef}
            className="relative hidden md:flex items-center gap-1"
            aria-label={tr('Principal', 'Main')}
          >
            {navLinks.map((item) => {
              const active = isActive(item.to);
              return (
                <button
                  key={item.to}
                  ref={setItemRef(item.to)}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onNavigate(item.to)}
                  className={`relative h-14 px-3 inline-flex items-center text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[var(--accent-primary)] ${
                indicator.animate
                  ? 'transition-[transform,width,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
                  : 'transition-opacity duration-150'
              }`}
              style={{
                width: indicator.width,
                transform: `translate3d(${indicator.left}px, 0, 0)`,
                opacity: indicator.visible ? 1 : 0,
              }}
            />
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {canInstall && (
            <button
              type="button"
              onClick={onInstallClick}
              className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              title={tr('Instalar TesteoYA como app', 'Install TesteoYA as an app')}
            >
              <Download className="w-3.5 h-3.5" />
              {tr('Instalar', 'Install')}
            </button>
          )}

          <LanguageToggle lang={lang} onToggle={onToggleLang} />

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-[0.95] transition-all cursor-pointer"
            aria-label={
              theme === 'dark'
                ? tr('Cambiar a modo claro', 'Switch to light mode')
                : tr('Cambiar a modo oscuro', 'Switch to dark mode')
            }
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {currentUser ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('/my-tests')}
                className="hidden sm:inline-flex items-center h-8 px-2.5 text-xs font-mono font-semibold rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:text-[var(--accent-primary)] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                title={
                  currentUser.systemRole === 'admin'
                    ? tr('Créditos ilimitados (Administrador)', 'Unlimited credits (Admin)')
                    : tr('Saldo disponible en créditos', 'Available credits balance')
                }
              >
                {currentUser.systemRole === 'admin' ? '∞ cr' : `${animatedCredits} cr`}
              </button>

              <HeaderNotifications
                notifications={notifications}
                open={notifOpen}
                onToggle={onToggleNotif}
                onClose={onCloseMenus}
                onSelect={onSelectNotification}
                onViewAll={() => onNavigate('/notifications')}
              />

              <button
                type="button"
                onClick={() => onNavigate('/publish')}
                className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg btn-primary whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {tr('Publicar app', 'Publish app')}
              </button>

              <HeaderUserMenu
                user={currentUser}
                open={menuOpen}
                canInstall={canInstall}
                onToggle={onToggleMenu}
                onClose={onCloseMenus}
                onNavigate={onNavigate}
                onInstallClick={onInstallClick}
                onOpenAdminPanel={onOpenAdminPanel}
                onSignOut={onSignOut}
              />
            </>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/auth')}
              className="h-8 px-3.5 text-xs font-semibold rounded-lg btn-primary whitespace-nowrap cursor-pointer"
            >
              {tr('Iniciar sesión', 'Sign in')}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
