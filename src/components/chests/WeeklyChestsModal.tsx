import React, {useEffect, useMemo, useState} from 'react';
import {Check, Clock, Gift, Lock, Sparkles} from 'lucide-react';
import type {Profile, TestSubmission, WeeklyChestClaim, WeeklyChestTier} from '../../types';
import {getWeeklyChestStatus, WEEKLY_CHESTS} from '../../utils/gamification';
import {formatCountdownMs, getNextMondayUtc} from '../../utils/timers';
import {translateChestLabel} from '../../i18n';
import {useAnimatedNumber} from '../../hooks/useAnimatedNumber';
import {useApp} from '../../context/AppContext';
import {ModalShell} from '../ui/ModalShell';
import {ChestSvg3D} from './ChestSvg3D';

interface WeeklyChestsModalProps {
  open: boolean;
  onClose: () => void;
  currentUser: Profile | null;
  submissions: TestSubmission[];
  claims: WeeklyChestClaim[];
  onClaim: (tier: WeeklyChestTier) => void;
  onSignIn: () => void;
  initialTier?: WeeklyChestTier;
}

export const WeeklyChestsModal: React.FC<WeeklyChestsModalProps> = ({
  open,
  onClose,
  currentUser,
  submissions,
  claims,
  onClaim,
  onSignIn,
  initialTier,
}) => {
  const {lang, tr} = useApp();
  const [barReady, setBarReady] = useState(false);
  const [openingTier, setOpeningTier] = useState<WeeklyChestTier | null>(null);
  const [selectedTier, setSelectedTier] = useState<WeeklyChestTier>(initialTier ?? 'bronze');

  const status = useMemo(
    () => (currentUser ? getWeeklyChestStatus(currentUser.id, submissions, claims) : null),
    [currentUser, submissions, claims]
  );

  const distinctCount = status?.distinctCount ?? 0;
  const chests = useMemo(
    () =>
      status?.chests ??
      WEEKLY_CHESTS.map((c) => ({
        ...c,
        state: 'locked' as const,
      })),
    [status]
  );

  const animatedCount = useAnimatedNumber(open ? distinctCount : 0, {
    durationMs: 560,
    animateOnMount: true,
  });

  useEffect(() => {
    if (!open) {
      setBarReady(false);
      setOpeningTier(null);
      return;
    }
    if (initialTier) {
      setSelectedTier(initialTier);
    } else {
      const nextReady = chests.find((c) => c.state === 'ready');
      const nextLocked = chests.find((c) => c.state === 'locked');
      setSelectedTier(nextReady?.tier ?? nextLocked?.tier ?? 'gold');
    }

    const frame = window.requestAnimationFrame(() => {
      setBarReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, initialTier, chests]);

  const progressPct = Math.min(100, Math.round((distinctCount / 10) * 100));
  const nextResetMs = getNextMondayUtc().getTime() - Date.now();
  const activeChest = chests.find((c) => c.tier === selectedTier) ?? chests[0];

  const handleClaimWithAnim = (tier: WeeklyChestTier) => {
    setSelectedTier(tier);
    setOpeningTier(tier);
    onClaim(tier);
    window.setTimeout(() => {
      setOpeningTier((prev) => (prev === tier ? null : prev));
    }, 1100);
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={tr('Cofres semanales y progreso', 'Weekly chests & progress')}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-6">
        {/* Top summary & animated milestone progress track */}
        <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold tabular-nums tracking-tight text-[var(--text-primary)]">
                  {animatedCount}
                </span>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  / 10 {tr('apps distintas aprobadas', 'distinct approved apps')}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {tr(
                  'Cada prueba aprobada de una app distinta esta semana avanza tu barra hacia los 3 cofres.',
                  'Each approved test of a distinct app this week fills your bar toward all 3 chests.'
                )}
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[var(--text-muted)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg px-2.5 py-1.5 shrink-0">
              <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              {tr('Reinicio en', 'Resets in')} {formatCountdownMs(nextResetMs)}
            </span>
          </div>

          {/* Animated Progress Track with 3 milestone nodes */}
          <div className="pt-2 pb-1">
            <div className="relative h-3 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div
                className="relative h-full rounded-full bg-[var(--accent-primary)] overflow-hidden transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{width: `${barReady ? progressPct : 0}%`}}
              >
                {progressPct > 0 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-progress-sheen"
                  />
                )}
              </div>
            </div>

            {/* Milestone ticks aligned at 30%, 60%, 100% */}
            <div className="relative h-7 mt-1.5">
              {chests.map((chest) => {
                const posPct = (chest.requiredDistinctApps / 10) * 100;
                const reached = distinctCount >= chest.requiredDistinctApps;
                const isSelected = selectedTier === chest.tier;
                const alignClass =
                  posPct === 100 ? '-translate-x-full' : '-translate-x-1/2';

                return (
                  <button
                    key={chest.tier}
                    type="button"
                    onClick={() => setSelectedTier(chest.tier)}
                    style={{left: `${posPct}%`}}
                    className={`absolute top-0 ${alignClass} inline-flex items-center gap-1 text-[11px] font-mono tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-[var(--accent-primary)] font-semibold'
                        : reached
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
                        chest.state === 'claimed' || reached
                          ? 'bg-[var(--accent-primary)]'
                          : 'bg-[var(--border-hairline)]'
                      }`}
                    />
                    <span>
                      {chest.requiredDistinctApps}
                      <span className="hidden sm:inline">
                        {' '}
                        · {translateChestLabel(chest.label, lang)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3 Isometric 3D SVG Chest Showcase Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {chests.map((chest) => {
            const chestName = translateChestLabel(chest.label, lang);
            const remaining = Math.max(0, chest.requiredDistinctApps - distinctCount);
            const tierPct = Math.min(
              100,
              Math.round((Math.min(distinctCount, chest.requiredDistinctApps) / chest.requiredDistinctApps) * 100)
            );
            const isSelected = selectedTier === chest.tier;
            const isOpening = openingTier === chest.tier;

            return (
              <div
                key={chest.tier}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedTier(chest.tier)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTier(chest.tier);
                  }
                }}
                className={`group relative rounded-2xl border p-4 flex flex-col items-center text-center transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'border-[var(--accent-primary)]/45 bg-[var(--bg-surface)] shadow-[0_6px_20px_rgba(37,99,235,0.08)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 hover:bg-[var(--bg-surface)] hover:border-[var(--text-muted)]/40'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                  <span>{translateChestLabel(chest.label, lang)}</span>
                  <span>
                    {Math.min(distinctCount, chest.requiredDistinctApps)}/{chest.requiredDistinctApps}
                  </span>
                </div>

                {/* Isometric 3D SVG Chest */}
                <div className="my-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1">
                  <ChestSvg3D
                    tier={chest.tier}
                    state={chest.state}
                    opening={isOpening}
                    size={92}
                  />
                </div>

                <div className="space-y-0.5">
                  <h4 className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
                    {tr(`Cofre ${chestName}`, `${chestName} Chest`)}
                  </h4>
                  <p className="font-mono text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                    +{chest.creditsReward} cr · +{chest.xpReward} XP
                  </p>
                  {chest.unlocksAvatarItems ? (
                    <p className="text-[11px] text-[var(--text-muted)] flex items-center justify-center gap-1 pt-0.5">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      {tr('Corona y Visor avatar', 'Crown & Visor avatar')}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[var(--text-muted)] pt-0.5">
                      {tr(
                        `Meta: ${chest.requiredDistinctApps} apps`,
                        `Goal: ${chest.requiredDistinctApps} apps`
                      )}
                    </p>
                  )}
                </div>

                {/* Mini individual progress bar */}
                <div className="w-full h-1 rounded-full bg-[var(--bg-subtle)] overflow-hidden mt-3">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{width: `${barReady ? tierPct : 0}%`}}
                  />
                </div>

                {/* Action button / state */}
                <div className="w-full mt-3.5" onClick={(e) => e.stopPropagation()}>
                  {!currentUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSignIn();
                      }}
                      className="w-full h-8 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-hairline)]/60 transition-colors cursor-pointer"
                    >
                      {tr('Iniciar sesión', 'Sign in')}
                    </button>
                  ) : chest.state === 'claimed' ? (
                    <span className="w-full h-8 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] rounded-lg bg-[var(--accent-tint)]">
                      <Check className="w-3.5 h-3.5" />
                      {tr('Abierto', 'Opened')}
                    </span>
                  ) : chest.state === 'ready' ? (
                    <button
                      type="button"
                      onClick={() => handleClaimWithAnim(chest.tier)}
                      className="w-full h-8 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      {tr('Abrir cofre', 'Open chest')}
                    </button>
                  ) : (
                    <span className="w-full h-8 inline-flex items-center justify-center gap-1.5 text-xs font-mono tabular-nums text-[var(--text-muted)] rounded-lg bg-[var(--bg-subtle)]/70">
                      <Lock className="w-3 h-3" />
                      {tr(`Faltan ${remaining}`, `${remaining} left`)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Focused footer tip for selected chest */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
          <span>
            {activeChest.state === 'claimed'
              ? tr(
                  `Ya abriste el cofre ${translateChestLabel(activeChest.label, lang)} esta semana.`,
                  `You already opened the ${translateChestLabel(activeChest.label, lang)} chest this week.`
                )
              : activeChest.state === 'ready'
                ? tr(
                    `Tu cofre ${translateChestLabel(activeChest.label, lang)} está listo para abrirse y sumar +${activeChest.creditsReward} cr y +${activeChest.xpReward} XP.`,
                    `Your ${translateChestLabel(activeChest.label, lang)} chest is ready to open for +${activeChest.creditsReward} cr and +${activeChest.xpReward} XP.`
                  )
                : tr(
                    `Completa ${Math.max(0, activeChest.requiredDistinctApps - distinctCount)} prueba(s) aprobada(s) más de apps distintas para desbloquear el cofre ${translateChestLabel(activeChest.label, lang)}.`,
                    `Complete ${Math.max(0, activeChest.requiredDistinctApps - distinctCount)} more approved test(s) on distinct apps to unlock the ${translateChestLabel(activeChest.label, lang)} chest.`
                  )}
          </span>
          <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
            {tr('100% acumulable por semana', 'Stackable every week')}
          </span>
        </div>
      </div>
    </ModalShell>
  );
};
