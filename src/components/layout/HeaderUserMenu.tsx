import React, {useEffect, useRef} from 'react';
import {Download, LogOut, Plus, Settings, Shield, User} from 'lucide-react';
import type {Profile} from '../../types';
import {isAuthorizedAdmin} from '../../hooks/useAdminActions';
import {usePresence} from '../../hooks/usePresence';
import {useApp} from '../../context/AppContext';
import {PodiumMedal} from '../ui/PodiumMedal';
import {ModularAvatar} from '../../features/avatar-builder/ModularAvatar';

interface HeaderUserMenuProps {
  user: Profile;
  open: boolean;
  canInstall: boolean;
  onToggle: () => void;
  onClose: () => void;
  onNavigate: (to: string) => void;
  onInstallClick: () => void;
  onOpenAdminPanel: () => void;
  onSignOut: () => void;
}

export const HeaderUserMenu: React.FC<HeaderUserMenuProps> = ({
  user,
  open,
  canInstall,
  onToggle,
  onClose,
  onNavigate,
  onInstallClick,
  onOpenAdminPanel,
  onSignOut,
}) => {
  const {tr} = useApp();
  const {mounted, exiting} = usePresence(open, 140);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const go = (to: string) => {
    onClose();
    onNavigate(to);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={onToggle}
        className={`w-9 h-9 inline-flex items-center justify-center rounded-lg border active:scale-[0.96] transition-all cursor-pointer ${
          open
            ? 'border-[var(--accent-primary)]/60 ring-2 ring-[var(--accent-tint)]'
            : 'border-[var(--border-hairline)] hover:border-[var(--text-muted)]'
        }`}
        aria-label={tr('Menú de cuenta', 'Account menu')}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <ModularAvatar config={user.avatarConfig} size={30} />
      </button>

      {mounted && (
        <div
          role="menu"
          className={`absolute right-0 mt-2 w-56 border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-xl py-1 shadow-[0_12px_32px_rgba(9,9,11,0.12)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)] ${
            exiting ? 'z-40 animate-dropdown-exit pointer-events-none' : 'z-50 animate-dropdown-enter'
          }`}
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--border-hairline)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 min-w-0">
                <span className="truncate">@{user.handle}</span>
                <PodiumMedal rank={user.weeklyRankBadge} size={15} />
              </p>
              {user.systemRole === 'admin' && (
                <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent-brand)] shrink-0">
                  Admin
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-[var(--accent-brand)] mt-0.5">
              {user.systemRole === 'admin'
                ? tr('∞ cr · Ilimitados', '∞ cr · Unlimited')
                : `${user.creditsBalance} ${tr('cr disponibles', 'cr available')}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => go(`/@${user.handle}`)}
            className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            {tr('Perfil público', 'Public profile')}
          </button>
          <button
            type="button"
            onClick={() => go('/publish')}
            className="w-full sm:hidden px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            {tr('Publicar app', 'Publish app')}
          </button>
          <button
            type="button"
            onClick={() => go('/settings')}
            className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            {tr('Ajustes y avatar', 'Settings & avatar')}
          </button>
          {canInstall && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onInstallClick();
              }}
              className="w-full sm:hidden px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              {tr('Instalar app', 'Install app')}
            </button>
          )}
          {isAuthorizedAdmin(user) && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdminPanel();
              }}
              className="w-full px-3.5 py-2 text-left text-xs text-[var(--accent-brand)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-2 border-t border-[var(--border-hairline)] cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              {tr('Moderación segura', 'Admin panel')}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full px-3.5 py-2 text-left text-xs text-[var(--status-danger)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-2 border-t border-[var(--border-hairline)] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {tr('Cerrar sesión', 'Sign out')}
          </button>
        </div>
      )}
    </div>
  );
};
