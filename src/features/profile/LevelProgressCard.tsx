import React, {useState} from 'react';
import {Check, ChevronDown, ChevronUp, Sparkles} from 'lucide-react';
import type {Profile} from '../../types';
import {TESTER_LEVEL_THRESHOLDS, computeTesterLevel} from '../../utils/gamification';
import {translateLevelTitle} from '../../i18n';
import {useApp} from '../../context/AppContext';
import {ProgressBar} from '../../components/ui/ProgressBar';

interface LevelProgressCardProps {
  profile: Profile;
  isOwnProfile: boolean;
}

export const LevelProgressCard: React.FC<LevelProgressCardProps> = ({profile, isOwnProfile}) => {
  const {navigate, lang, tr} = useApp();
  const [showRoadmap, setShowRoadmap] = useState(false);
  const levelInfo = computeTesterLevel(profile.xpPoints);
  const xpRemaining =
    levelInfo.nextLevelXp !== null ? Math.max(0, levelInfo.nextLevelXp - levelInfo.currentXp) : 0;

  const unlockLabels: Record<string, string> = {
    'crown-gold': tr('Corona Oro', 'Gold Crown'),
    'visor-tech': tr('Visor Tech', 'Tech Visor'),
  };

  return (
    <section className="bento-surface rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-mono tabular-nums text-xs font-semibold text-[var(--accent-primary)]">
              {tr(`Nivel ${levelInfo.level} / 9`, `Level ${levelInfo.level} / 9`)}
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              {translateLevelTitle(levelInfo.title, lang)}
            </h2>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {tr(
              '+15 XP por prueba aprobada · +3 XP por voto Útil · bonus en cofres semanales',
              '+15 XP per approved test · +3 XP per Helpful vote · weekly chest bonuses'
            )}
          </p>
        </div>

        <div className="text-left sm:text-right font-mono tabular-nums">
          <div className="text-sm font-semibold text-[var(--text-primary)]">
            {levelInfo.currentXp} XP
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {levelInfo.nextLevelXp !== null
              ? tr(
                  `Faltan ${xpRemaining} XP para Nv. ${levelInfo.level + 1}`,
                  `${xpRemaining} XP to Lv. ${levelInfo.level + 1}`
                )
              : tr('Nivel máximo alcanzado', 'Max level reached')}
          </div>
        </div>
      </div>

      <ProgressBar
        value={levelInfo.progressPercent}
        max={100}
        height="sm"
        tone="brand"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
          {levelInfo.nextLevelXp !== null
            ? `${levelInfo.progressPercent}% · ${levelInfo.levelMinXp} → ${levelInfo.nextLevelXp} XP`
            : `100% · ${levelInfo.levelMinXp}+ XP`}
        </span>
        <button
          type="button"
          onClick={() => setShowRoadmap((v) => !v)}
          aria-expanded={showRoadmap}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap cursor-pointer"
        >
          <span>
            {showRoadmap
              ? tr('Ocultar ruta de niveles', 'Hide level roadmap')
              : tr('Ver ruta de niveles (9)', 'View level roadmap (9)')}
          </span>
          {showRoadmap ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {showRoadmap && (
        <div className="pt-3 border-t border-[var(--border-hairline)] grid grid-cols-1 sm:grid-cols-3 gap-2 animate-tab-enter">
          {TESTER_LEVEL_THRESHOLDS.map((tier) => {
            const isCurrent = tier.level === levelInfo.level;
            const isReached = tier.level < levelInfo.level;
            return (
              <div
                key={tier.level}
                className={`rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                  isCurrent
                    ? 'bg-[var(--accent-tint)]'
                    : isReached
                      ? 'bg-[var(--bg-subtle)]/70'
                      : 'bg-[var(--bg-subtle)]/35 opacity-70'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-mono tabular-nums font-semibold shrink-0 ${
                      isCurrent
                        ? 'bg-[var(--accent-primary)] text-white'
                        : isReached
                          ? 'bg-[var(--status-ok)]/15 text-[var(--status-ok)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    {isReached ? <Check className="w-3 h-3" /> : tier.level}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-xs truncate ${
                        isCurrent
                          ? 'font-semibold text-[var(--accent-primary)]'
                          : isReached
                            ? 'font-medium text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {translateLevelTitle(tier.title, lang)}
                    </div>
                  </div>
                </div>
                <span className="font-mono tabular-nums text-[10.5px] text-[var(--text-muted)] shrink-0">
                  {tier.minXp} XP
                </span>
              </div>
            );
          })}
        </div>
      )}

      {profile.unlockedAvatarItems.length > 0 && (
        <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              {tr('Desbloqueos Cofre Oro:', 'Gold Chest unlocks:')}
            </span>
            {profile.unlockedAvatarItems.map((item, idx) => (
              <React.Fragment key={item}>
                {idx > 0 && <span className="text-[var(--text-muted)]">·</span>}
                <span className="text-[var(--text-secondary)]">
                  {unlockLabels[item] ?? item}
                </span>
              </React.Fragment>
            ))}
          </div>
          {isOwnProfile && (
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              {tr('Equipar en mi avatar', 'Equip on my avatar')}
            </button>
          )}
        </div>
      )}
    </section>
  );
};
