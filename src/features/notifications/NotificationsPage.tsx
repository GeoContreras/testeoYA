import React, {useMemo, useState} from 'react';
import {CheckCheck} from 'lucide-react';
import {formatRelativeDate} from '../../utils/timers';
import {useApp} from '../../context/AppContext';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';
import {EmptyStateGlyph} from '../../components/ui/EmptyStateGlyph';

export const NotificationsPage: React.FC = () => {
  const {store, currentUser, navigate, markNotificationRead, markAllNotificationsRead, lang, tr} =
    useApp();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const allItems = useMemo(
    () =>
      currentUser
        ? store.notifications
            .filter((n) => n.userId === currentUser.id)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [],
    [store.notifications, currentUser]
  );

  const unreadCount = allItems.filter((n) => !n.isRead).length;
  const visible = filter === 'unread' ? allItems.filter((n) => !n.isRead) : allItems;

  const {containerRef, setItemRef, indicator} = useSlidingIndicator<HTMLDivElement>(
    currentUser ? filter : null,
    {
      deps: [lang, allItems.length, unreadCount, Boolean(currentUser)],
    }
  );

  if (!currentUser) {
    return (
      <section className="max-w-lg mx-auto py-12 text-center space-y-4">
        <h1 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
          {tr(
            'Inicia sesión para consultar tus notificaciones',
            'Sign in to check your notifications'
          )}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="h-10 px-4 text-sm font-semibold rounded-lg btn-primary cursor-pointer"
        >
          {tr('Iniciar sesión', 'Sign in')}
        </button>
      </section>
    );
  }

  return (
    <section className="max-w-3xl mx-auto space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {tr('Notificaciones', 'Notifications')}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {tr(
              'Avisos internos sobre pruebas, aprobaciones, cofres, intercambios y disputas.',
              'Updates about tests, approvals, chests, swaps, and disputes.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 self-start sm:self-auto max-w-full">
          <div
            ref={containerRef}
            role="tablist"
            aria-label={tr('Filtrar notificaciones', 'Filter notifications')}
            className="relative inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] max-w-full overflow-x-auto no-scrollbar"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-[var(--bg-surface)] shadow-[0_1px_2px_rgba(9,9,11,0.06)] ring-1 ring-inset ring-[var(--border-hairline)]/60 ${
                indicator.animate
                  ? 'transition-[transform,width,height,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
                  : 'transition-opacity duration-150'
              }`}
              style={{
                width: indicator.width,
                height: indicator.height,
                transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
                opacity: indicator.visible ? 1 : 0,
              }}
            />
            <button
              ref={setItemRef('all')}
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tr(`Todas (${allItems.length})`, `All (${allItems.length})`)}
            </button>
            <button
              ref={setItemRef('unread')}
              type="button"
              role="tab"
              aria-selected={filter === 'unread'}
              onClick={() => setFilter('unread')}
              className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'unread'
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tr(`No leídas (${unreadCount})`, `Unread (${unreadCount})`)}
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {tr('Marcar todas', 'Mark all read')}
            </button>
          )}
        </div>
      </header>

      <div key={filter} className="bento-surface rounded-2xl overflow-hidden animate-tab-enter">
        {visible.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2.5">
            <EmptyStateGlyph variant="notifications" className="mb-1" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {filter === 'unread'
                ? tr('Estás al día', "You're all caught up")
                : tr('Sin notificaciones por ahora', 'No notifications yet')}
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              {filter === 'unread'
                ? tr(
                    'No tienes avisos sin leer en este momento.',
                    'You have no unread alerts right now.'
                  )
                : tr(
                    'Aquí aparecerán avisos sobre tus pruebas, cofres, aprobaciones e intercambios.',
                    'Updates about your tests, chests, approvals, and swaps will appear here.'
                  )}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {visible.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markNotificationRead(n.id);
                  navigate(n.linkPath);
                }}
                className={`w-full text-left py-4 px-5 hover:bg-[var(--bg-subtle)]/55 transition-colors flex items-start justify-between gap-4 cursor-pointer ${
                  !n.isRead ? 'bg-[var(--accent-tint)]/45' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {n.title}
                    </span>
                    {!n.isRead && (
                      <span className="text-[11px] font-mono font-medium text-[var(--accent-primary)]">
                        · {tr('Nuevo', 'New')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {n.body}
                  </p>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                  {formatRelativeDate(n.createdAt)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
