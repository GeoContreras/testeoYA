import React, {useState} from 'react';
import {Check} from 'lucide-react';
import type {ProfileBadgeId, ProfileBadgeProgress} from '../../utils/gamification';
import {useApp} from '../../context/AppContext';
import {ProgressBar} from '../../components/ui/ProgressBar';

interface ProfileBadgesCardProps {
  badges: ProfileBadgeProgress[];
}

const BadgeGlyph: React.FC<{id: ProfileBadgeId; unlocked: boolean}> = ({id, unlocked}) => {
  const stroke = unlocked ? 'var(--accent-primary)' : 'var(--text-muted)';
  const accentFill = unlocked ? 'var(--accent-tint)' : 'transparent';

  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="9"
        fill={accentFill}
        stroke={stroke}
        strokeWidth={unlocked ? '1.5' : '1.2'}
        strokeOpacity={unlocked ? 0.55 : 0.35}
      />
      {id === 'first_test' && (
        <path
          d="M11 16.5L14.5 20L21.5 12.5"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {id === 'streak_3' && (
        <path
          d="M16.5 9.5C16.5 13 19.5 14 19.5 17.5C19.5 20 17.7 22 15.5 22C13.3 22 11.8 20.2 11.8 18C11.8 16 13.1 14.5 14 13.5C14 15.2 15.2 15.8 15.2 15.8C14.7 13.4 15.6 11 16.5 9.5Z"
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {id === 'helpful_5' && (
        <>
          <path
            d="M8.5 16C10.4 12.7 13 11.2 16 11.2C19 11.2 21.6 12.7 23.5 16C21.6 19.3 19 20.8 16 20.8C13 20.8 10.4 19.3 8.5 16Z"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="2.2" fill={stroke} />
        </>
      )}
      {id === 'swap_partner' && (
        <path
          d="M10.5 13.5H21.5M21.5 13.5L18.5 10.5M21.5 18.5H10.5M10.5 18.5L13.5 21.5"
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {id === 'indie_creator' && (
        <>
          <path
            d="M16 9.5L22 13V19L16 22.5L10 19V13L16 9.5Z"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M16 16V22.5M16 16L22 13M16 16L10 13" stroke={stroke} strokeWidth="1.4" />
        </>
      )}
      {id === 'chest_hunter' && (
        <>
          <rect x="9.5" y="13" width="13" height="8.5" rx="2" stroke={stroke} strokeWidth="1.6" />
          <path d="M9.5 16.2H22.5" stroke={stroke} strokeWidth="1.5" />
          <path
            d="M11 13V11.5C11 10.7 11.7 10 12.5 10H19.5C20.3 10 21 10.7 21 11.5V13"
            stroke={stroke}
            strokeWidth="1.5"
          />
          <circle cx="16" cy="16.2" r="1.4" fill={stroke} />
        </>
      )}
      {id === 'weekly_podium' && (
        <>
          <path
            d="M11 10.5H21V14.5C21 17.3 18.8 19.5 16 19.5C13.2 19.5 11 17.3 11 14.5V10.5Z"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M16 19.5V22M13 22H19" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {id === 'qa_veteran' && (
        <>
          <path
            d="M16 9.5L22 12V16.4C22 19.6 19.4 21.8 16 22.8C12.6 21.8 10 19.6 10 16.4V12L16 9.5Z"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 16.2L15.2 17.9L18.8 14.3"
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
};

export const ProfileBadgesCard: React.FC<ProfileBadgesCardProps> = ({badges}) => {
  const {tr} = useApp();
  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const defaultBadgeId =
    badges.find((b) => b.unlocked)?.id ?? badges[0]?.id ?? ('first_test' as ProfileBadgeId);
  const [selectedId, setSelectedId] = useState<ProfileBadgeId>(defaultBadgeId);

  const selectedBadge = badges.find((b) => b.id === selectedId) ?? badges[0];

  return (
    <section className="bento-surface rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
            {tr('Insignias de trayectoria', 'Milestone badges')}
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {unlockedCount === 0
              ? tr(
                  'Completa tu primera prueba aprobada para desbloquear tu primera insignia.',
                  'Complete your first approved review to unlock your first badge.'
                )
              : tr(
                  'Toca una insignia para ver el requisito exacto y tu avance.',
                  'Tap any badge to inspect its requirement and progress.'
                )}
          </p>
        </div>
        <span className="font-mono tabular-nums text-xs font-semibold text-[var(--accent-primary)]">
          {unlockedCount}/{badges.length} {tr('desbloqueadas', 'unlocked')}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {badges.map((badge) => {
          const isSelected = selectedBadge?.id === badge.id;
          return (
            <button
              key={badge.id}
              type="button"
              onClick={() => setSelectedId(badge.id)}
              aria-pressed={isSelected}
              className={`rounded-xl p-3 text-left transition-all cursor-pointer flex items-center gap-2.5 min-w-0 ${
                isSelected
                  ? 'bg-[var(--accent-tint)] ring-1 ring-inset ring-[var(--accent-primary)]/40'
                  : badge.unlocked
                    ? 'bg-[var(--bg-subtle)]/75 hover:bg-[var(--bg-subtle)]'
                    : 'bg-[var(--bg-subtle)]/35 hover:bg-[var(--bg-subtle)]/60 opacity-75 hover:opacity-100'
              }`}
            >
              <BadgeGlyph id={badge.id} unlocked={badge.unlocked} />
              <div className="min-w-0 flex-1">
                <div
                  className={`text-xs leading-tight truncate ${
                    badge.unlocked
                      ? 'font-semibold text-[var(--text-primary)]'
                      : 'font-medium text-[var(--text-secondary)]'
                  }`}
                >
                  {tr(badge.titleEs, badge.titleEn)}
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[10.5px] font-mono tabular-nums">
                  {badge.unlocked ? (
                    <span className="inline-flex items-center gap-0.5 text-[var(--status-ok)] font-medium font-sans">
                      <Check className="w-3 h-3 shrink-0" />
                      {tr('Lograda', 'Earned')}
                    </span>
                  ) : (
                    <span className="text-[var(--text-muted)]">
                      {badge.current}/{badge.target}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {selectedBadge && (
        <div
          key={selectedBadge.id}
          className="pt-3.5 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-tab-enter"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 text-xs">
              <span className="font-semibold text-[var(--text-primary)]">
                {tr(selectedBadge.titleEs, selectedBadge.titleEn)}
              </span>
              <span className="text-[var(--text-muted)]">·</span>
              <span
                className={
                  selectedBadge.unlocked
                    ? 'font-medium text-[var(--status-ok)]'
                    : 'text-[var(--text-muted)]'
                }
              >
                {selectedBadge.unlocked
                  ? tr('Desbloqueada', 'Unlocked')
                  : tr('En progreso', 'In progress')}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {tr(selectedBadge.descEs, selectedBadge.descEn)}
            </p>
          </div>

          <div className="sm:w-44 shrink-0 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="text-[var(--text-muted)] truncate">
                {tr(selectedBadge.unitEs, selectedBadge.unitEn)}
              </span>
              <span
                className={`font-semibold shrink-0 ml-2 ${
                  selectedBadge.unlocked
                    ? 'text-[var(--status-ok)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {selectedBadge.current}/{selectedBadge.target}
              </span>
            </div>
            <ProgressBar
              value={selectedBadge.current}
              max={selectedBadge.target}
              height="xs"
              tone={selectedBadge.unlocked ? 'ok' : 'brand'}
            />
          </div>
        </div>
      )}
    </section>
  );
};
