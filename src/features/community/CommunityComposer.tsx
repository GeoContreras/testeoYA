import React, {useState} from 'react';
import {ArrowLeftRight, BarChart2, Megaphone} from 'lucide-react';
import {
  WEEKLY_COMMUNITY_QUOTA_LIMIT,
  type CommunityCreatableKind,
  type CommunityFilter,
} from '../../types';
import {getUserWeeklyQuota} from '../../services/local/communityPosts';
import {useApp} from '../../context/AppContext';
import {CommunityActionModal} from './CommunityActionModal';

interface CommunityComposerProps {
  activeChannel: CommunityFilter;
}

/** Barra inferior de chat compacta y totalmente adaptable (sin recortes ni scroll oculto). */
export const CommunityComposer: React.FC<CommunityComposerProps> = ({activeChannel}) => {
  const {store, currentUser, navigate, showToast, tr} = useApp();
  const [modalKind, setModalKind] = useState<CommunityCreatableKind | null>(null);

  if (!currentUser) {
    return (
      <div className="shrink-0 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[var(--text-secondary)]">
          {tr(
            'Inicia sesión para participar en los canales estructurados.',
            'Sign in to participate in structured channels.'
          )}
        </span>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="h-9 px-3.5 text-xs font-semibold rounded-lg btn-primary whitespace-nowrap cursor-pointer"
        >
          {tr('Entrar', 'Sign in')}
        </button>
      </div>
    );
  }

  const quota = getUserWeeklyQuota(store.weeklyQuotas, currentUser.id);
  const swapBlocked = Boolean(
    currentUser.swapBlockedUntil && new Date(currentUser.swapBlockedUntil).getTime() > Date.now()
  );

  const actions: {
    id: CommunityCreatableKind;
    label: string;
    shortLabel: string;
    used: number;
    icon: React.FC<{className?: string}>;
  }[] = [
    {
      id: 'swap_1on1',
      label: tr('Intercambiar app', 'Swap app'),
      shortLabel: tr('Intercambio', 'Swap'),
      used: quota.swap_1on1,
      icon: ArrowLeftRight,
    },
    {
      id: 'call_for_testers',
      label: tr('Pedir visitas', 'Request tests'),
      shortLabel: tr('Visitas', 'Calls'),
      used: quota.call_for_testers,
      icon: Megaphone,
    },
    {
      id: 'poll',
      label: tr('Encuesta 72h', '72h Poll'),
      shortLabel: tr('Encuesta', 'Poll'),
      used: quota.poll,
      icon: BarChart2,
    },
  ];

  const handleOpen = (id: CommunityCreatableKind, used: number) => {
    if (used >= WEEKLY_COMMUNITY_QUOTA_LIMIT) {
      showToast(
        tr(
          'Cuota semanal completa (2/2) para esta acción. Reinicia lunes 00:00 UTC.',
          'Weekly quota reached (2/2) for this action. Resets Monday 00:00 UTC.'
        )
      );
      return;
    }
    if (id === 'swap_1on1' && swapBlocked) {
      showToast(
        tr(
          'Tus intercambios están pausados 7 días por incumplimiento previo.',
          'Your swaps are paused for 7 days due to a previous missed commitment.'
        ),
        'error'
      );
      return;
    }
    setModalKind(id);
  };

  return (
    <>
      <div className="shrink-0 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 sm:px-4 py-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            {actions.map((act) => {
              const Icon = act.icon;
              const full = act.used >= WEEKLY_COMMUNITY_QUOTA_LIMIT;
              const highlighted = activeChannel === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleOpen(act.id, act.used)}
                  className={`min-h-[34px] px-1.5 sm:px-3 inline-flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-semibold rounded-lg transition-all active:scale-[0.98] cursor-pointer overflow-hidden ${
                    full
                      ? 'bg-[var(--bg-subtle)] text-[var(--text-muted)] opacity-60'
                      : highlighted
                        ? 'btn-primary'
                        : 'bg-[var(--bg-subtle)]/80 text-[var(--text-primary)] hover:bg-[var(--accent-tint)] hover:text-[var(--accent-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden truncate">{act.shortLabel}</span>
                  <span className="hidden sm:inline whitespace-nowrap">{act.label}</span>
                  <span className="font-mono tabular-nums text-[10px] opacity-75 shrink-0">
                    {act.used}/{WEEKLY_COMMUNITY_QUOTA_LIMIT}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="hidden xl:inline text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
            {tr('Solo acciones estructuradas · sin spam', 'Structured actions only · zero spam')}
          </span>
        </div>
      </div>

      {modalKind && <CommunityActionModal kind={modalKind} onClose={() => setModalKind(null)} />}
    </>
  );
};
