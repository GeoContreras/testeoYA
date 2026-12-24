import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  ArrowLeftRight,
  BarChart2,
  Megaphone,
  MessageSquare,
} from 'lucide-react';
import {WEEKLY_COMMUNITY_QUOTA_LIMIT, type CommunityFilter} from '../../types';
import {getUserWeeklyQuota} from '../../services/local/communityPosts';
import {useApp} from '../../context/AppContext';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';
import {CommunityComposer} from './CommunityComposer';
import {SwapCard} from './SwapCard';
import {PollCard} from './PollCard';
import {CallForTestersCard} from './CallForTestersCard';
import {ActivityEventRow} from './ActivityEventRow';

interface ChannelDef {
  id: CommunityFilter;
  labelEs: string;
  labelEn: string;
  descEs: string;
  descEn: string;
  icon: React.FC<{className?: string}>;
}

const CHANNELS: ChannelDef[] = [
  {
    id: 'all',
    labelEs: 'Sala general',
    labelEn: 'General room',
    descEs: 'Intercambios, encuestas, convocatorias y pulso en vivo.',
    descEn: 'Swaps, polls, tester calls, and live activity.',
    icon: MessageSquare,
  },
  {
    id: 'swap_1on1',
    labelEs: 'Intercambios 1 a 1',
    labelEn: '1-on-1 Swaps',
    descEs: 'Pruebas mutuas de 48h a 0 créditos con regla anti-ghosting.',
    descEn: 'Mutual 48h tests at 0 credits with anti-ghosting protection.',
    icon: ArrowLeftRight,
  },
  {
    id: 'poll',
    labelEs: 'Encuestas 72h',
    labelEn: '72h Polls',
    descEs: 'Consultas rápidas de 2 a 3 opciones con 1 voto por cuenta.',
    descEn: 'Quick 2-to-3 option polls with 1 vote per account.',
    icon: BarChart2,
  },
  {
    id: 'call_for_testers',
    labelEs: 'Convocatorias',
    labelEn: 'Tester calls',
    descEs: 'Llamados directos a campañas activas con cupos libres.',
    descEn: 'Direct calls to active campaigns with open slots.',
    icon: Megaphone,
  },
  {
    id: 'activity_event',
    labelEs: 'Actividad',
    labelEn: 'Activity',
    descEs: 'Eventos verificados del directorio en formato compacto.',
    descEn: 'Verified directory events in a compact feed.',
    icon: Activity,
  },
];

function formatDateDivider(iso: string, lang: 'es' | 'en'): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  if (sameDay(d, now)) return lang === 'es' ? 'Hoy' : 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, yesterday)) return lang === 'es' ? 'Ayer' : 'Yesterday';
  return d.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {day: 'numeric', month: 'short'});
}

export const CommunityPage: React.FC = () => {
  const {store, currentUser, lang, tr} = useApp();
  const [channel, setChannel] = useState<CommunityFilter>('all');
  const feedRef = useRef<HTMLDivElement | null>(null);
  const desktopNav = useSlidingIndicator<HTMLElement>(channel, {deps: [lang]});
  const mobileNav = useSlidingIndicator<HTMLDivElement>(channel, {deps: [lang]});

  const messages = useMemo(
    () =>
      store.communityPosts
        .filter((p) => (channel === 'all' ? true : p.kind === channel))
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [store.communityPosts, channel]
  );

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [channel, messages.length]);

  const activeMeta = CHANNELS.find((c) => c.id === channel) ?? CHANNELS[0];
  const ActiveIcon = activeMeta.icon;
  const quota = currentUser ? getUserWeeklyQuota(store.weeklyQuotas, currentUser.id) : null;

  return (
    <section className="flex-1 min-h-0 flex bento-surface rounded-2xl overflow-hidden">
      {/* Sidebar fijo de canales en escritorio */}
      <aside className="hidden md:flex w-60 shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 flex-col justify-between p-3.5">
        <div className="space-y-3">
          <div className="px-2.5 pt-1 pb-3 border-b border-[var(--border-hairline)]">
            <h1 className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
              {tr('Salas de Comunidad', 'Community Rooms')}
            </h1>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
              {tr('Chat estructurado sin texto libre', 'Structured chat, zero noise')}
            </p>
          </div>

          <nav
            ref={desktopNav.containerRef}
            className="relative space-y-0.5"
            aria-label={tr('Canales de comunidad', 'Community channels')}
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0 left-0 right-0 rounded-lg bg-[var(--accent-tint)] ${
                desktopNav.indicator.animate
                  ? 'transition-[transform,height,opacity] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)]'
                  : 'transition-opacity duration-150'
              }`}
              style={{
                height: desktopNav.indicator.height,
                transform: `translate3d(0, ${desktopNav.indicator.top}px, 0)`,
                opacity: desktopNav.indicator.visible ? 1 : 0,
              }}
            />
            {CHANNELS.map((ch) => {
              const Icon = ch.icon;
              const isActive = channel === ch.id;
              return (
                <button
                  key={ch.id}
                  ref={desktopNav.setItemRef(ch.id)}
                  type="button"
                  onClick={() => setChannel(ch.id)}
                  className={`relative z-10 w-full min-h-[38px] px-2.5 rounded-lg flex items-center gap-2.5 text-xs font-medium transition-colors cursor-pointer text-left ${
                    isActive
                      ? 'text-[var(--accent-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/70'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span>{tr(ch.labelEs, ch.labelEn)}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {quota && (
          <div className="border-t border-[var(--border-hairline)] pt-3.5 px-2 space-y-1.5 text-[11px]">
            <div className="font-semibold text-[var(--text-secondary)]">
              {tr('Cuotas semanales', 'Weekly quotas')}
            </div>
            <div className="flex justify-between font-mono tabular-nums text-[var(--text-muted)]">
              <span>{tr('Intercambios', 'Swaps')}</span>
              <span>
                {quota.swap_1on1}/{WEEKLY_COMMUNITY_QUOTA_LIMIT}
              </span>
            </div>
            <div className="flex justify-between font-mono tabular-nums text-[var(--text-muted)]">
              <span>{tr('Convocatorias', 'Calls')}</span>
              <span>
                {quota.call_for_testers}/{WEEKLY_COMMUNITY_QUOTA_LIMIT}
              </span>
            </div>
            <div className="flex justify-between font-mono tabular-nums text-[var(--text-muted)]">
              <span>{tr('Encuestas', 'Polls')}</span>
              <span>
                {quota.poll}/{WEEKLY_COMMUNITY_QUOTA_LIMIT}
              </span>
            </div>
          </div>
        )}
      </aside>

      {/* Columna principal del chat */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        <header className="shrink-0 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 sm:px-5 py-2 sm:py-2.5 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[var(--accent-tint)] flex items-center justify-center shrink-0">
                <ActiveIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--accent-primary)]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)] leading-tight truncate">
                  {tr(activeMeta.labelEs, activeMeta.labelEn)}
                </h2>
                <p className="text-[11px] text-[var(--text-muted)] leading-snug truncate">
                  {tr(activeMeta.descEs, activeMeta.descEn)}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
              {messages.length} {tr('envíos', 'posts')}
            </span>
          </div>

          {/* Selector de canales compacto horizontal en móvil */}
          <div
            ref={mobileNav.containerRef}
            className="relative flex md:hidden items-center gap-1 overflow-x-auto no-scrollbar p-0.5 rounded-lg bg-[var(--bg-subtle)]"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0 left-0 rounded-md bg-[var(--accent-primary)] ${
                mobileNav.indicator.animate
                  ? 'transition-[transform,width,height,opacity] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)]'
                  : 'transition-opacity duration-150'
              }`}
              style={{
                width: mobileNav.indicator.width,
                height: mobileNav.indicator.height,
                transform: `translate3d(${mobileNav.indicator.left}px, ${mobileNav.indicator.top}px, 0)`,
                opacity: mobileNav.indicator.visible ? 1 : 0,
              }}
            />
            {CHANNELS.map((ch) => (
              <button
                key={ch.id}
                ref={mobileNav.setItemRef(ch.id)}
                type="button"
                onClick={(e) => {
                  setChannel(ch.id);
                  e.currentTarget.scrollIntoView({
                    behavior: 'smooth',
                    inline: 'nearest',
                    block: 'nearest',
                  });
                }}
                className={`relative z-10 min-h-[28px] px-2.5 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  channel === ch.id
                    ? 'text-[var(--accent-primary-fg)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {tr(ch.labelEs, ch.labelEn)}
              </button>
            ))}
          </div>
        </header>

        {/* Lienzo del chat */}
        <div
          key={channel}
          ref={feedRef}
          className="flex-1 min-h-0 overflow-y-auto px-2.5 sm:px-5 py-3 space-y-2 bg-[var(--bg-canvas)] animate-tab-enter"
        >
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)] text-center px-4">
              {tr(
                'No hay envíos en esta sala todavía. Usa los botones de abajo para iniciar.',
                'No posts in this room yet. Use the buttons below to start.'
              )}
            </div>
          ) : (
            messages.map((post, idx) => {
              const dayLabel = formatDateDivider(post.createdAt, lang);
              const prevDayLabel =
                idx > 0 ? formatDateDivider(messages[idx - 1].createdAt, lang) : null;
              const showDayDivider = dayLabel !== prevDayLabel;

              return (
                <React.Fragment key={post.id}>
                  {showDayDivider && (
                    <div className="flex items-center gap-3 py-0.5" aria-hidden="true">
                      <span className="flex-1 h-px bg-[var(--border-hairline)]" />
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">
                        {dayLabel}
                      </span>
                      <span className="flex-1 h-px bg-[var(--border-hairline)]" />
                    </div>
                  )}
                  {post.kind === 'swap_1on1' ? (
                    <SwapCard post={post} />
                  ) : post.kind === 'poll' ? (
                    <PollCard post={post} />
                  ) : post.kind === 'call_for_testers' ? (
                    <CallForTestersCard post={post} />
                  ) : (
                    <ActivityEventRow post={post} />
                  )}
                </React.Fragment>
              );
            })
          )}
        </div>

        <CommunityComposer activeChannel={channel} />
      </div>
    </section>
  );
};
