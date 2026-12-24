import React, {useEffect, useRef} from 'react';
import {Bell} from 'lucide-react';
import type {AppNotification} from '../../types';
import {usePresence} from '../../hooks/usePresence';
import {useApp} from '../../context/AppContext';

interface HeaderNotificationsProps {
  notifications: AppNotification[];
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelect: (notification: AppNotification) => void;
  onViewAll: () => void;
}

export const HeaderNotifications: React.FC<HeaderNotificationsProps> = ({
  notifications,
  open,
  onToggle,
  onClose,
  onSelect,
  onViewAll,
}) => {
  const {tr} = useApp();
  const unreadCount = notifications.filter((n) => !n.isRead).length;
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

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={onToggle}
        className={`relative w-8 h-8 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-lg active:scale-[0.95] transition-all cursor-pointer ${
          open
            ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
        }`}
        aria-label={tr('Notificaciones', 'Notifications')}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[var(--accent-primary)] text-white font-mono text-[10px] font-semibold flex items-center justify-center leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {mounted && (
        <div
          role="dialog"
          aria-label={tr('Notificaciones', 'Notifications')}
          className={`absolute right-[-2.5rem] sm:right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-xl overflow-hidden shadow-[0_12px_32px_rgba(9,9,11,0.12)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)] ${
            exiting ? 'z-40 animate-dropdown-exit pointer-events-none' : 'z-50 animate-dropdown-enter'
          }`}
        >
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {tr('Notificaciones', 'Notifications')}
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewAll();
              }}
              className="text-xs text-[var(--accent-brand)] hover:underline cursor-pointer"
            >
              {tr('Ver todas', 'View all')}
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {notifications.length === 0 ? (
              <p className="p-4 text-xs text-[var(--text-muted)]">
                {tr('Sin avisos recientes.', 'No recent alerts.')}
              </p>
            ) : (
              notifications.slice(0, 6).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelect(n);
                  }}
                  className={`w-full text-left px-4 py-3 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer ${
                    !n.isRead ? 'bg-[var(--bg-subtle)]/55' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {n.title}
                    </span>
                    {!n.isRead && (
                      <span className="text-[10px] font-mono text-[var(--accent-brand)] shrink-0">
                        {tr('Nuevo', 'New')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                    {n.body}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
