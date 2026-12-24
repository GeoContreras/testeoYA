import React, {useMemo, useState} from 'react';
import {CalendarDays, Flame, Trophy} from 'lucide-react';
import type {ActivityHeatmapDay, TestSubmission} from '../../types';
import {
  build90DayHeatmap,
  computeTesterStreak,
  type StreakStats,
} from '../../utils/gamification';
import {useApp} from '../../context/AppContext';

interface ActivityHeatmap90dProps {
  submissions: TestSubmission[];
  userId: string;
  streak?: StreakStats;
}

const CELL_STYLE: Record<ActivityHeatmapDay['intensity'], string> = {
  0: 'bg-[var(--bg-surface)] border-[var(--border-hairline)]/85 hover:border-[var(--accent-primary)]/45',
  1: 'bg-[#2563EB]/20 dark:bg-[#3B82F6]/25 border-[#2563EB]/25 dark:border-[#3B82F6]/30',
  2: 'bg-[#2563EB]/45 dark:bg-[#3B82F6]/50 border-transparent',
  3: 'bg-[#2563EB]/75 dark:bg-[#3B82F6]/78 border-transparent',
  4: 'bg-[#2563EB] dark:bg-[#3B82F6] border-transparent shadow-[0_0_10px_-2px_rgba(37,99,235,0.55)]',
};

function parseUtcDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function formatDayLabel(dateKey: string, lang: 'es' | 'en'): string {
  return parseUtcDate(dateKey).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatMonthShort(dateKey: string, lang: 'es' | 'en'): string {
  const raw = parseUtcDate(dateKey).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-ES', {
    month: 'short',
    timeZone: 'UTC',
  });
  return raw.replace(/\.$/, '').replace(/^./, (c) => c.toUpperCase());
}

function formatWeekdayInitial(dateKey: string, lang: 'es' | 'en'): string {
  const raw = parseUtcDate(dateKey).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-ES', {
    weekday: 'narrow',
    timeZone: 'UTC',
  });
  return raw.toUpperCase();
}

export const ActivityHeatmap90d: React.FC<ActivityHeatmap90dProps> = ({
  submissions,
  userId,
  streak: streakProp,
}) => {
  const {lang, tr} = useApp();
  const days = useMemo(() => build90DayHeatmap(submissions, userId), [submissions, userId]);
  const streak = useMemo(
    () => streakProp ?? computeTesterStreak(submissions, userId),
    [streakProp, submissions, userId]
  );
  const [activeDay, setActiveDay] = useState<ActivityHeatmapDay | null>(null);

  const total90d = useMemo(() => days.reduce((acc, d) => acc + d.count, 0), [days]);
  const activeDaysCount = useMemo(() => days.filter((d) => d.count > 0).length, [days]);
  const todayKey = days[days.length - 1]?.dateKey ?? '';

  // Agrupamos en columnas de 7 días para llenar todo el ancho de la tarjeta
  const weeks = useMemo(() => {
    const cols: ActivityHeatmapDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    return cols;
  }, [days]);

  // Etiquetas de mes alineadas sobre cada columna donde cambia el mes
  const monthMarkers = useMemo(() => {
    let lastMonth = '';
    return weeks.map((week, idx) => {
      const firstDay = week[0];
      if (!firstDay) return '';
      const monthKey = firstDay.dateKey.slice(0, 7);
      if (monthKey !== lastMonth) {
        lastMonth = monthKey;
        // Evita solapamiento si el mes cambia justo en la última columna parcial
        if (idx === weeks.length - 1 && week.length < 4) return '';
        return formatMonthShort(firstDay.dateKey, lang);
      }
      return '';
    });
  }, [weeks, lang]);

  // Iniciales reales de día de semana para filas 0, 2, 4, 6
  const rowLabels = useMemo(() => {
    const firstWeek = weeks[0] ?? [];
    return [0, 1, 2, 3, 4, 5, 6].map((rowIdx) => {
      if (rowIdx % 2 !== 0) return '';
      const sample = firstWeek[rowIdx];
      return sample ? formatWeekdayInitial(sample.dateKey, lang) : '';
    });
  }, [weeks, lang]);

  return (
    <section className="bento-surface rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header + 3 KPI stats */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
              {tr('Actividad y rachas', 'Activity & streaks')}
            </h2>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              · {tr('Últimos 90 días', 'Last 90 days')}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            {streak.currentStreakDays > 0
              ? streak.activeToday
                ? tr(
                    'Tu racha está activa hoy. Sigue probando para escalar en el ranking.',
                    'Your streak is active today. Keep testing to climb the rankings.'
                  )
                : tr(
                    'Completa una prueba hoy para mantener viva tu racha actual.',
                    'Complete a test today to keep your current streak alive.'
                  )
              : tr(
                  'Cada prueba aprobada ilumina tu calendario y suma a tu racha diaria.',
                  'Every approved test lights up your calendar and builds your daily streak.'
                )}
          </p>
        </div>

        {/* Structured KPI strip */}
        <div className="grid grid-cols-3 divide-x divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/80 shrink-0">
          <div className="px-3.5 py-2.5 min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-muted)]">
              <Flame
                className={`w-3.5 h-3.5 shrink-0 ${
                  streak.currentStreakDays > 0
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              />
              <span className="truncate">{tr('Racha', 'Streak')}</span>
            </div>
            <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold leading-none text-[var(--text-primary)]">
              {streak.currentStreakDays}
              <span className="text-xs font-medium text-[var(--text-muted)] ml-0.5">d</span>
            </div>
          </div>

          <div className="px-3.5 py-2.5 min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-muted)]">
              <Trophy className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
              <span className="truncate">{tr('Mejor', 'Best')}</span>
            </div>
            <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold leading-none text-[var(--text-primary)]">
              {streak.bestStreakDays}
              <span className="text-xs font-medium text-[var(--text-muted)] ml-0.5">d</span>
            </div>
          </div>

          <div className="px-3.5 py-2.5 min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-muted)]">
              <CalendarDays className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
              <span className="truncate">{tr('Pruebas', 'Tests')}</span>
            </div>
            <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums leading-none">
              <span className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {total90d}
              </span>
              <span className="text-[10.5px] text-[var(--text-muted)]">
                /{activeDaysCount}d
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width fluid 90-day contribution matrix */}
      <div className="rounded-xl border border-[var(--border-hairline)]/85 bg-[var(--bg-canvas)]/70 p-3.5 sm:p-4 space-y-2.5">
        {/* Month headers row */}
        <div className="grid grid-cols-[18px_1fr] items-center gap-2">
          <span aria-hidden="true" />
          <div
            className="grid gap-1 sm:gap-1.5"
            style={{gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`}}
          >
            {monthMarkers.map((label, idx) => (
              <span
                key={idx}
                className="text-[10px] font-mono text-[var(--text-muted)] truncate leading-none"
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* Weekday rail + fluid week columns */}
        <div className="grid grid-cols-[18px_1fr] gap-2 items-stretch">
          <div className="grid grid-rows-7 gap-1 sm:gap-1.5" aria-hidden="true">
            {rowLabels.map((lbl, idx) => (
              <span
                key={idx}
                className="flex items-center justify-end text-[9.5px] font-mono text-[var(--text-muted)] leading-none"
              >
                {lbl}
              </span>
            ))}
          </div>

          <div
            className="grid gap-1 sm:gap-1.5 min-w-0"
            style={{gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`}}
            role="grid"
            aria-label={tr('Actividad 90 días', '90-day activity')}
            onMouseLeave={() => setActiveDay(null)}
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1 sm:gap-1.5 min-w-0">
                {Array.from({length: 7}).map((_, rIdx) => {
                  const day = week[rIdx];
                  if (!day) {
                    return <span key={rIdx} className="h-4 sm:h-5 w-full" aria-hidden="true" />;
                  }
                  const isToday = day.dateKey === todayKey;
                  const isSelected = activeDay?.dateKey === day.dateKey;
                  return (
                    <button
                      key={day.dateKey}
                      type="button"
                      onMouseEnter={() => setActiveDay(day)}
                      onFocus={() => setActiveDay(day)}
                      onClick={() => setActiveDay(day)}
                      aria-label={`${formatDayLabel(day.dateKey, lang)}: ${day.count} ${tr('pruebas', 'tests')}`}
                      className={`relative w-full h-4 sm:h-5 rounded-[4px] border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer ${
                        CELL_STYLE[day.intensity]
                      } ${
                        isSelected
                          ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-canvas)] z-10 scale-[1.06]'
                          : ''
                      } ${
                        isToday && day.intensity === 0
                          ? 'border-[var(--accent-primary)]/55'
                          : ''
                      }`}
                    >
                      {isToday && (
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-0.5 right-0.5 w-1 h-1 rounded-full ${
                            day.intensity >= 2 ? 'bg-white' : 'bg-[var(--accent-primary)]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Synchronized live readout + intensity scale footer */}
        <div className="pt-2.5 border-t border-[var(--border-hairline)]/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="min-w-0 flex items-center gap-2">
            {activeDay ? (
              <span
                key={activeDay.dateKey}
                className="font-mono tabular-nums text-[var(--text-secondary)] animate-tab-enter truncate"
              >
                <strong className="text-[var(--accent-primary)] font-semibold">
                  {activeDay.count}{' '}
                  {activeDay.count === 1 ? tr('prueba', 'test') : tr('pruebas', 'tests')}
                </strong>
                <span className="text-[var(--text-muted)]"> · </span>
                <span className="text-[var(--text-primary)]">
                  {formatDayLabel(activeDay.dateKey, lang)}
                </span>
              </span>
            ) : (
              <span className="text-[var(--text-muted)]">
                {tr(
                  'Pasa el cursor o toca cualquier día para inspeccionar tu actividad',
                  'Hover or tap any day to inspect your activity'
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[var(--text-muted)] shrink-0">
            <span>{tr('Menos', 'Less')}</span>
            {([0, 1, 2, 3, 4] as const).map((level) => (
              <span
                key={level}
                className={`w-3 h-3 rounded-[3px] border inline-block ${CELL_STYLE[level]}`}
                aria-hidden="true"
              />
            ))}
            <span>{tr('Más', 'More')}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
