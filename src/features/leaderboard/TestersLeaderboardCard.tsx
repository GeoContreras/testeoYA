import React from 'react';
import {computeTesterLevel} from '../../utils/gamification';
import type {RankedTesterRow} from '../../utils/rankings';
import {useApp} from '../../context/AppContext';
import {translateLevelTitle} from '../../i18n';
import {PodiumMedal} from '../../components/ui/PodiumMedal';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';

interface TestersLeaderboardCardProps {
  title: string;
  subtitle: string;
  rows: RankedTesterRow[];
}

export const TestersLeaderboardCard: React.FC<TestersLeaderboardCardProps> = ({
  title,
  subtitle,
  rows,
}) => {
  const {navigate, currentUser, lang, tr} = useApp();

  return (
    <section className="bento-surface rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border-hairline)]">
        <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">{title}</h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
      </div>

      {rows.length === 0 ? (
        <div className="p-6 text-xs text-[var(--text-secondary)]">
          {tr(
            'Todavía no hay pruebas aprobadas en este periodo.',
            'No approved tests in this period yet.'
          )}
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)]">
          {rows.slice(0, 10).map((row) => {
            const lvl = computeTesterLevel(row.profile.xpPoints);
            const isMe = currentUser?.id === row.profile.id;

            return (
              <button
                key={row.profile.id}
                type="button"
                onClick={() => navigate(`/@${row.profile.handle}`)}
                className={`w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer ${
                  isMe ? 'bg-[var(--accent-tint)]/45' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 inline-flex items-center justify-center font-mono tabular-nums text-sm shrink-0">
                    {row.rank <= 3 ? (
                      <PodiumMedal rank={row.rank} size={20} />
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">#{row.rank}</span>
                    )}
                  </span>
                  <ModularAvatar config={row.profile.avatarConfig} size={32} />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      @{row.profile.handle}
                      {isMe && (
                        <span className="ml-1.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                          ({tr('tú', 'you')})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {tr('Nv.', 'Lv.')} {lvl.level} · {translateLevelTitle(lvl.title, lang)}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono tabular-nums">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {row.points} pts
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {row.approvedTests} {tr('pr', 'tst')} · {row.helpfulVotes} {tr('útil', 'help')}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
