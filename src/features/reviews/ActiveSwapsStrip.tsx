import React from 'react';
import {ArrowDown, ArrowLeftRight, ArrowUpRight, CheckCircle2, Clock} from 'lucide-react';
import type {SwapSideStage, UserSwapPerspective} from '../../utils/swapStatus';
import {formatCountdownMs} from '../../utils/timers';
import {useApp} from '../../context/AppContext';

interface ActiveSwapsStripProps {
  swaps: UserSwapPerspective[];
  onJumpToSubmission: (submissionId: string) => void;
}

const STAGE_TEXT_CLASS: Record<SwapSideStage, string> = {
  approved: 'text-[var(--status-ok)]',
  submitted: 'text-[var(--status-warn)]',
  pending: 'text-[var(--accent-primary)]',
  issue: 'text-[var(--status-danger)]',
};

export const ActiveSwapsStrip: React.FC<ActiveSwapsStripProps> = ({
  swaps,
  onJumpToSubmission,
}) => {
  const {navigate, tr} = useApp();

  if (swaps.length === 0) return null;

  const activeCount = swaps.filter((item) => !item.summary.isFullyCompleted).length;

  return (
    <section
      aria-label={tr('Estado de intercambios 1 a 1', '1-on-1 swaps status')}
      className="bento-surface rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
          <h2 className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
            {tr('Intercambios 1 a 1', '1-on-1 Swaps')}
          </h2>
        </div>
        <span className="font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
          {activeCount > 0
            ? tr(
                `${activeCount} ${activeCount === 1 ? 'activo' : 'activos'}`,
                `${activeCount} active`
              )
            : tr('Todos completados', 'All completed')}
        </span>
      </div>

      <div className="divide-y divide-[var(--border-hairline)]">
        {swaps.map((item) => {
          const {summary, mySide, partnerSide, myNeedsAction, partnerAwaitingMyApproval} = item;
          const partnerHandle = partnerSide.user?.handle ?? 'maker';
          const myTargetAppName = mySide.targetApp?.name ?? tr('su app', 'their app');
          const partnerTargetAppName = partnerSide.targetApp?.name ?? tr('tu app', 'your app');

          return (
            <div
              key={summary.match.id}
              className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {tr(`Con @${partnerHandle}`, `With @${partnerHandle}`)}
                  </span>
                  <span className="text-[var(--text-muted)]">·</span>
                  {summary.isFullyCompleted ? (
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--status-ok)]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {tr('Completado 2/2', 'Completed 2/2')}
                    </span>
                  ) : (
                    <>
                      <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                        {summary.completedSides}/2 {tr('aprobadas', 'approved')}
                      </span>
                      <span className="text-[var(--text-muted)]">·</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[var(--status-warn)]">
                        <Clock className="w-3 h-3 shrink-0" />
                        {formatCountdownMs(summary.remainingMs)}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]">
                  <span className="text-[var(--text-secondary)]">
                    {tr('Tú →', 'You →')}{' '}
                    <strong className="font-medium text-[var(--text-primary)]">
                      {myTargetAppName}
                    </strong>
                    :{' '}
                    <span className={`font-semibold ${STAGE_TEXT_CLASS[mySide.stage]}`}>
                      {mySide.statusLabel}
                    </span>
                  </span>
                  <span className="text-[var(--border-hairline)] hidden sm:inline" aria-hidden="true">
                    |
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    @{partnerHandle} →{' '}
                    <strong className="font-medium text-[var(--text-primary)]">
                      {partnerTargetAppName}
                    </strong>
                    :{' '}
                    <span className={`font-semibold ${STAGE_TEXT_CLASS[partnerSide.stage]}`}>
                      {partnerSide.statusLabel}
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {myNeedsAction ? (
                  <button
                    type="button"
                    onClick={() => onJumpToSubmission(mySide.submissionId)}
                    className="h-8 px-3 inline-flex items-center gap-1 text-xs font-semibold rounded-lg btn-primary whitespace-nowrap cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    {tr('Completar mi lado', 'Complete my side')}
                  </button>
                ) : partnerAwaitingMyApproval ? (
                  <button
                    type="button"
                    onClick={() => navigate('/my-apps')}
                    className="h-8 px-3 inline-flex items-center gap-1 text-xs font-semibold rounded-lg btn-primary whitespace-nowrap cursor-pointer"
                  >
                    <span>{tr('Revisar su entrega', 'Review their test')}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onJumpToSubmission(mySide.submissionId)}
                    className="h-8 px-3 inline-flex items-center gap-1 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{tr('Ver prueba', 'View test')}</span>
                    <ArrowDown className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
