import React from 'react';
import {APP_STAGES, type AppStage} from '../../types';
import type {RankedTesterRow} from '../../utils/rankings';
import {useApp} from '../../context/AppContext';
import {PodiumMedal} from '../../components/ui/PodiumMedal';
import {ProgressBar} from '../../components/ui/ProgressBar';
import {StageDot} from '../../components/ui/StageDot';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';

interface SidebarCommunityPulseProps {
  weeklyApprovedCount: number;
  weeklyGoal: number;
  freeSlots: number;
  totalActiveSlots: number;
  top3Weekly: RankedTesterRow[];
  selectedStage: AppStage | 'Todos';
  onSelectStage: (stage: AppStage | 'Todos') => void;
  onNavigate: (to: string) => void;
}

export const SidebarCommunityPulse: React.FC<SidebarCommunityPulseProps> = ({
  weeklyApprovedCount,
  weeklyGoal,
  freeSlots,
  totalActiveSlots,
  top3Weekly,
  selectedStage,
  onSelectStage,
  onNavigate,
}) => {
  const {tr} = useApp();
  const occupiedSlots = Math.max(0, totalActiveSlots - freeSlots);

  return (
    <>
      {/* Double Progress Bar: Community Pulse */}
      <div className="p-5 space-y-3.5">
        <h2 className="text-xs font-semibold text-[var(--text-primary)]">
          {tr('Pulso semanal', 'Weekly pulse')}
        </h2>
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
            <span className="text-[var(--text-secondary)]">
              {tr('Pruebas aprobadas', 'Approved tests')}
            </span>
            <span className="font-mono tabular-nums text-[var(--text-primary)] shrink-0">
              {weeklyApprovedCount}/{weeklyGoal}
            </span>
          </div>
          <ProgressBar value={weeklyApprovedCount} max={weeklyGoal} height="sm" tone="brand" />
        </div>
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
            <span className="text-[var(--text-secondary)]">
              {tr('Cupos en curso / completados', 'Active / completed slots')}
            </span>
            <span className="font-mono tabular-nums text-[var(--text-primary)] shrink-0">
              {occupiedSlots}/{totalActiveSlots}
            </span>
          </div>
          <ProgressBar value={occupiedSlots} max={totalActiveSlots} height="sm" tone="muted" />
        </div>
      </div>

      {/* Top 3 Weekly Podium */}
      <div className="p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-xs font-semibold text-[var(--text-primary)]">
            {tr('Top 3 semanal', 'Weekly Top 3')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/rankings')}
            className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            {tr('Ver liga', 'View league')}
          </button>
        </div>

        {top3Weekly.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            {tr('Aún sin pruebas cerradas esta semana.', 'No completed tests yet this week.')}
          </p>
        ) : (
          <div className="space-y-2.5">
            {top3Weekly.map((row) => (
              <button
                key={row.profile.id}
                type="button"
                onClick={() => onNavigate(`/@${row.profile.handle}`)}
                className="w-full flex items-center justify-between gap-2.5 text-left hover:bg-[var(--bg-subtle)]/70 rounded-lg p-1 -mx-1 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 inline-flex items-center justify-center shrink-0">
                    <PodiumMedal rank={row.rank} size={18} />
                  </span>
                  <ModularAvatar config={row.profile.avatarConfig} size={24} />
                  <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                    @{row.profile.handle}
                  </span>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)] shrink-0">
                  {row.points} pts
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Quick Stage Filter */}
      <div className="p-5">
        <h2 className="text-xs font-semibold text-[var(--text-primary)] mb-3">
          {tr('Filtrar por estado', 'Filter by stage')}
        </h2>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onSelectStage('Todos')}
            className={`h-8 px-2.5 text-xs rounded-lg text-left transition-all active:scale-[0.98] cursor-pointer ${
              selectedStage === 'Todos'
                ? 'bg-[var(--accent-tint)] text-[var(--accent-primary)] font-semibold'
                : 'bg-[var(--bg-subtle)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            {tr('Todos', 'All')}
          </button>
          {APP_STAGES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onSelectStage(st)}
              className={`h-8 px-2.5 text-xs rounded-lg text-left transition-all active:scale-[0.98] cursor-pointer ${
                selectedStage === st
                  ? 'bg-[var(--accent-tint)] text-[var(--accent-primary)] font-semibold'
                  : 'bg-[var(--bg-subtle)]/70 hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <StageDot stage={st} />
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
