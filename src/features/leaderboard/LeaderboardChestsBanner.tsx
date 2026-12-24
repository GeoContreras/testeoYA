import React, {useMemo, useState} from 'react';
import {ArrowUpRight, Check, Gift} from 'lucide-react';
import type {WeeklyChestTier} from '../../types';
import {getWeeklyChestStatus} from '../../utils/gamification';
import {getCurrentWeekStartUtc} from '../../utils/timers';
import {translateChestLabel} from '../../i18n';
import {useApp} from '../../context/AppContext';
import {ProgressBar} from '../../components/ui/ProgressBar';
import {ChestSvg3D} from '../../components/chests/ChestSvg3D';
import {WeeklyChestsModal} from '../../components/chests/WeeklyChestsModal';

const COMMUNITY_WEEKLY_GOAL = 25;

export const LeaderboardChestsBanner: React.FC = () => {
  const {store, currentUser, claimWeeklyChest, navigate, showToast, lang, tr} = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [focusTier, setFocusTier] = useState<WeeklyChestTier | undefined>(undefined);

  const status = useMemo(
    () =>
      currentUser
        ? getWeeklyChestStatus(currentUser.id, store.submissions, store.chestClaims)
        : null,
    [currentUser, store.submissions, store.chestClaims]
  );

  const communityWeeklyTests = useMemo(() => {
    const startMs = getCurrentWeekStartUtc().getTime();
    return store.submissions.filter(
      (s) => s.status === 'approved' && s.resolvedAt && new Date(s.resolvedAt).getTime() >= startMs
    ).length;
  }, [store.submissions]);

  const openModal = (tier?: WeeklyChestTier) => {
    setFocusTier(tier);
    setModalOpen(true);
  };

  const handleClaim = async (tier: WeeklyChestTier) => {
    try {
      await claimWeeklyChest(tier);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <section className="bento-surface rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Compact Dual Progress Bar: Personal + Community */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => openModal()}
              className="group inline-flex items-center gap-1 font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors truncate cursor-pointer"
            >
              <span>{tr('Tu meta semanal', 'Your weekly goal')}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => openModal()}
              className="font-mono tabular-nums text-[var(--accent-primary)] font-semibold shrink-0 hover:underline cursor-pointer"
            >
              {status ? `${status.distinctCount}/10 apps` : tr('Ver cofres', 'View chests')}
            </button>
          </div>
          <button
            type="button"
            onClick={() => openModal()}
            className="w-full text-left cursor-pointer"
            aria-label={tr('Abrir vista detallada de cofres semanales', 'Open detailed weekly chests view')}
          >
            <ProgressBar value={status?.distinctCount ?? 0} max={10} height="xs" tone="brand" />
          </button>
          <p className="text-[11px] text-[var(--text-muted)] leading-snug">
            {tr(
              'Prueba apps distintas para reclamar cofres de créditos, XP y accesorios Oro.',
              'Test distinct apps to claim credit chests, XP, and Gold accessories.'
            )}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--text-primary)] truncate">
              {tr('Pulso semanal', 'Weekly pulse')}
            </span>
            <span className="font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
              {communityWeeklyTests}/{COMMUNITY_WEEKLY_GOAL}{' '}
              <span className="hidden sm:inline">{tr('aprobadas', 'approved')}</span>
            </span>
          </div>
          <ProgressBar
            value={communityWeeklyTests}
            max={COMMUNITY_WEEKLY_GOAL}
            height="xs"
            tone="muted"
          />
          <p className="text-[11px] text-[var(--text-muted)] leading-snug">
            {tr(
              'Reinicio de liga y cofres cada lunes 00:00 UTC.',
              'League and chests reset every Monday 00:00 UTC.'
            )}
          </p>
        </div>
      </div>

      {/* 3 Weekly Chests with Isometric 3D SVG icons */}
      {status ? (
        <div className="pt-4 border-t border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] sm:divide-y-0 sm:grid sm:grid-cols-3 sm:gap-3.5">
          {status.chests.map((chest) => {
            const chestName = translateChestLabel(chest.label, lang);
            const remaining = Math.max(0, chest.requiredDistinctApps - status.distinctCount);
            return (
              <div
                key={chest.tier}
                role="button"
                tabIndex={0}
                onClick={() => openModal(chest.tier)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openModal(chest.tier);
                  }
                }}
                className="group py-2.5 first:pt-1 last:pb-0.5 sm:p-4 sm:rounded-xl sm:bg-[var(--bg-subtle)]/70 sm:hover:bg-[var(--bg-subtle)] flex sm:flex-col items-center sm:items-stretch justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ChestSvg3D
                    tier={chest.tier}
                    state={chest.state}
                    size={46}
                    className="shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2 justify-between text-xs">
                      <span className="font-semibold text-[var(--text-primary)] truncate">
                        {tr(`Cofre ${chestName}`, `${chestName} Chest`)}
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-[var(--text-muted)] shrink-0">
                        {Math.min(status.distinctCount, chest.requiredDistinctApps)}/
                        {chest.requiredDistinctApps}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs">
                      <span className="font-mono tabular-nums text-[var(--accent-primary)] font-medium">
                        +{chest.creditsReward} cr · +{chest.xpReward} XP
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 sm:pt-1" onClick={(e) => e.stopPropagation()}>
                  {chest.state === 'claimed' ? (
                    <span className="h-7 sm:h-8 px-2 inline-flex items-center justify-center gap-1 text-[11px] sm:text-xs font-semibold text-[var(--accent-primary)]">
                      <Check className="w-3.5 h-3.5" />
                      {tr('Reclamado', 'Claimed')}
                    </span>
                  ) : chest.state === 'ready' ? (
                    <button
                      type="button"
                      onClick={() => openModal(chest.tier)}
                      className="h-7 sm:h-8 px-3 sm:w-full inline-flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-semibold rounded-lg btn-primary cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      {tr('Abrir cofre', 'Open chest')}
                    </button>
                  ) : (
                    <span className="h-7 sm:h-8 px-2 inline-flex items-center justify-center font-mono tabular-nums text-[11px] sm:text-xs text-[var(--text-muted)]">
                      {tr(`Faltan ${remaining}`, `${remaining} left`)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-[var(--text-secondary)]">
            {tr(
              'Inicia sesión para seguir tu progreso semanal y abrir cofres.',
              'Sign in to track your weekly progress and unlock chests.'
            )}
          </span>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openModal()}
              className="h-8 px-3 font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              {tr('Ver cofres', 'View chests')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/auth')}
              className="h-8 px-3.5 font-semibold rounded-lg btn-primary cursor-pointer"
            >
              {tr('Entrar', 'Sign in')}
            </button>
          </div>
        </div>
      )}

      <WeeklyChestsModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        currentUser={currentUser}
        submissions={store.submissions}
        claims={store.chestClaims}
        onClaim={handleClaim}
        onSignIn={() => navigate('/auth')}
        initialTier={focusTier}
      />
    </section>
  );
};
