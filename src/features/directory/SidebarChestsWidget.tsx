import React, {useState} from 'react';
import {ArrowUpRight, Check} from 'lucide-react';
import type {Profile, TestSubmission, WeeklyChestClaim, WeeklyChestTier} from '../../types';
import {getWeeklyChestStatus, WEEKLY_CHESTS} from '../../utils/gamification';
import {useApp} from '../../context/AppContext';
import {translateChestLabel} from '../../i18n';
import {ProgressBar} from '../../components/ui/ProgressBar';
import {ChestSvg3D} from '../../components/chests/ChestSvg3D';
import {WeeklyChestsModal} from '../../components/chests/WeeklyChestsModal';

interface SidebarChestsWidgetProps {
  currentUser: Profile | null;
  submissions: TestSubmission[];
  claims: WeeklyChestClaim[];
  onClaim: (tier: WeeklyChestTier) => void;
  onSignIn: () => void;
}

export const SidebarChestsWidget: React.FC<SidebarChestsWidgetProps> = ({
  currentUser,
  submissions,
  claims,
  onClaim,
  onSignIn,
}) => {
  const {lang, tr} = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [focusTier, setFocusTier] = useState<WeeklyChestTier | undefined>(undefined);

  const status = currentUser
    ? getWeeklyChestStatus(currentUser.id, submissions, claims)
    : null;
  const distinctCount = status?.distinctCount ?? 0;
  const chests =
    status?.chests ??
    WEEKLY_CHESTS.map((c) => ({
      ...c,
      state: 'locked' as const,
    }));

  const openModal = (tier?: WeeklyChestTier) => {
    setFocusTier(tier);
    setModalOpen(true);
  };

  return (
    <div className="p-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => openModal()}
          className="group inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
        >
          <span>{tr('Cofres semanales', 'Weekly chests')}</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
        </button>
        <button
          type="button"
          onClick={() => openModal()}
          className="font-mono text-[11px] tabular-nums text-[var(--accent-primary)] hover:underline shrink-0 cursor-pointer"
        >
          {distinctCount}/10 apps
        </button>
      </div>
      <p className="text-[11px] text-[var(--text-muted)] mt-1">
        {tr(
          'Pruebas aprobadas de apps distintas esta semana · Reinicio lunes UTC.',
          'Approved tests across distinct apps this week · Resets Monday UTC.'
        )}
      </p>

      <button
        type="button"
        onClick={() => openModal()}
        className="mt-3 w-full text-left group cursor-pointer"
        aria-label={tr('Ver progreso animado de cofres semanales', 'View animated weekly chest progress')}
      >
        <ProgressBar value={distinctCount} max={10} height="sm" tone="brand" />
      </button>

      <div className="mt-3 divide-y divide-[var(--border-hairline)]">
        {chests.map((chest) => (
          <div
            key={chest.tier}
            onClick={() => openModal(chest.tier)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openModal(chest.tier);
              }
            }}
            className="group flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-0 -mx-2 px-2 rounded-xl hover:bg-[var(--bg-subtle)]/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ChestSvg3D
                tier={chest.tier}
                state={chest.state}
                size={34}
                className="shrink-0 transition-transform duration-200 group-hover:scale-105"
              />
              <div className="min-w-0">
                <div className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                  <span className="truncate">{translateChestLabel(chest.label, lang)}</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    ({chest.requiredDistinctApps})
                  </span>
                </div>
                <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                  +{chest.creditsReward} cr · +{chest.xpReward} XP
                </div>
              </div>
            </div>

            <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
              {!currentUser ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  {tr('Entrar', 'Sign in')}
                </button>
              ) : chest.state === 'claimed' ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)]">
                  <Check className="w-3 h-3" />
                  {tr('Listo', 'Done')}
                </span>
              ) : chest.state === 'ready' ? (
                <button
                  type="button"
                  onClick={() => openModal(chest.tier)}
                  className="h-7 px-3 text-[11px] font-semibold rounded-lg btn-primary cursor-pointer"
                >
                  {tr('Abrir', 'Open')}
                </button>
              ) : (
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {Math.min(distinctCount, chest.requiredDistinctApps)}/{chest.requiredDistinctApps}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <WeeklyChestsModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        currentUser={currentUser}
        submissions={submissions}
        claims={claims}
        onClaim={onClaim}
        onSignIn={onSignIn}
        initialTier={focusTier}
      />
    </div>
  );
};
