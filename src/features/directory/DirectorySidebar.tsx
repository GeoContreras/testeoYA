import React, {useMemo} from 'react';
import {Lock} from 'lucide-react';
import type {AppStage, WeeklyChestTier} from '../../types';
import {computeTesterLevel} from '../../utils/gamification';
import {computeWeeklyTopTesters} from '../../utils/rankings';
import {getCurrentWeekStartUtc} from '../../utils/timers';
import {useApp} from '../../context/AppContext';
import {useAnimatedNumber} from '../../hooks/useAnimatedNumber';
import {translateLevelTitle} from '../../i18n';
import {ProgressBar} from '../../components/ui/ProgressBar';
import {SidebarChestsWidget} from './SidebarChestsWidget';
import {SidebarCommunityPulse} from './SidebarCommunityPulse';

interface DirectorySidebarProps {
  selectedStage: AppStage | 'Todos';
  onSelectStage: (stage: AppStage | 'Todos') => void;
}

export const DirectorySidebar: React.FC<DirectorySidebarProps> = ({
  selectedStage,
  onSelectStage,
}) => {
  const {store, currentUser, claimWeeklyChest, navigate, showToast, lang, tr} = useApp();

  const levelInfo = useMemo(
    () => (currentUser ? computeTesterLevel(currentUser.xpPoints) : null),
    [currentUser]
  );
  const animatedCredits = useAnimatedNumber(currentUser?.creditsBalance ?? 0);
  const animatedEscrow = useAnimatedNumber(currentUser?.creditsInEscrow ?? 0);
  const animatedXp = useAnimatedNumber(levelInfo?.currentXp ?? 0);

  const top3Weekly = useMemo(
    () => computeWeeklyTopTesters(store.profiles, store.submissions).slice(0, 3),
    [store.profiles, store.submissions]
  );

  const pulse = useMemo(() => {
    const weekStartMs = getCurrentWeekStartUtc().getTime();
    const weeklyApprovedCount = store.submissions.filter(
      (s) => s.status === 'approved' && s.resolvedAt && new Date(s.resolvedAt).getTime() >= weekStartMs
    ).length;
    const activeApps = store.apps.filter((a) => a.status === 'active');
    const totalActiveSlots = activeApps.reduce((acc, a) => acc + a.slotsTotal, 0);
    const freeSlots = activeApps.reduce(
      (acc, a) => acc + Math.max(0, a.slotsTotal - a.slotsReserved - a.slotsCompleted),
      0
    );
    return {weeklyApprovedCount, totalActiveSlots, freeSlots};
  }, [store.apps, store.submissions]);

  const handleClaimChest = async (tier: WeeklyChestTier) => {
    try {
      await claimWeeklyChest(tier);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <aside className="bento-surface rounded-2xl divide-y divide-[var(--border-hairline)] overflow-hidden lg:sticky lg:top-20 self-start">
      {/* Account & Credits Summary */}
      <div className="p-5">
        {currentUser && levelInfo ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
                  @{currentUser.handle}
                  {currentUser.systemRole === 'admin' && (
                    <span className="ml-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--accent-primary)]">
                      Admin
                    </span>
                  )}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {tr('Nv.', 'Lv.')} {levelInfo.level} · {translateLevelTitle(levelInfo.title, lang)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-base font-semibold tabular-nums text-[var(--accent-primary)]">
                  {currentUser.systemRole === 'admin' ? '∞ cr' : `${animatedCredits} cr`}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                  {currentUser.systemRole === 'admin'
                    ? tr('Ilimitados', 'Unlimited')
                    : `${animatedEscrow} ${tr('en custodia', 'in escrow')}`}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)] mb-1.5">
                <span>{animatedXp} XP</span>
                <span>
                  {levelInfo.nextLevelXp
                    ? `${tr('Próx.', 'Next')} ${levelInfo.nextLevelXp}`
                    : tr('Nivel máx.', 'Max level')}
                </span>
              </div>
              <ProgressBar value={levelInfo.progressPercent} max={100} height="xs" tone="brand" />
            </div>

            {currentUser.approvedTestsCount === 0 && currentUser.systemRole !== 'admin' && (
              <div className="mt-4 p-3 rounded-xl bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed flex items-start gap-2.5">
                <Lock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                <span>
                  {tr(
                    'Aprueba tu primera prueba real para recibir ',
                    'Get your first real test approved to receive '
                  )}
                  <span className="font-mono font-semibold text-[var(--accent-primary)]">+10 cr</span>{' '}
                  {tr('y desbloquear la publicación.', 'and unlock publishing.')}
                </span>
              </div>
            )}
          </>
        ) : (
          <div>
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {tr('Intercambio justo de pruebas', 'Fair test swapping')}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
              {tr(
                'Crea tu perfil y personaliza tu avatar para recibir ',
                'Create your profile and customize your avatar to get '
              )}
              <span className="font-mono font-medium">+5 cr</span>
              {tr(' y desbloquear ', ' and unlock ')}
              <span className="font-mono font-medium">+10 cr</span>{' '}
              {tr('al aprobar tu primera prueba.', 'when your first test is approved.')}
            </p>
            <button
              type="button"
              onClick={() => navigate('/auth')}
              className="mt-4 w-full h-9 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
            >
              {tr('Crear perfil gratis', 'Create free profile')}
            </button>
          </div>
        )}
      </div>

      <SidebarChestsWidget
        currentUser={currentUser}
        submissions={store.submissions}
        claims={store.chestClaims}
        onClaim={handleClaimChest}
        onSignIn={() => navigate('/auth')}
      />

      <SidebarCommunityPulse
        weeklyApprovedCount={pulse.weeklyApprovedCount}
        weeklyGoal={25}
        freeSlots={pulse.freeSlots}
        totalActiveSlots={pulse.totalActiveSlots}
        top3Weekly={top3Weekly}
        selectedStage={selectedStage}
        onSelectStage={onSelectStage}
        onNavigate={navigate}
      />
    </aside>
  );
};
