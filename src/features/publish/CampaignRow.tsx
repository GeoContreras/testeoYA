import React, {useState} from 'react';
import {Pause, Play, XCircle} from 'lucide-react';
import type {AppCampaign} from '../../types';
import {CATEGORY_EMOJI} from '../../utils/categories';
import {translateCategory} from '../../i18n';
import {useApp} from '../../context/AppContext';
import {AppLogo} from '../../components/common/AppLogo';
import {ProgressBar} from '../../components/ui/ProgressBar';
import {StageDot} from '../../components/ui/StageDot';

interface CampaignRowProps {
  app: AppCampaign;
}

export const CampaignRow: React.FC<CampaignRowProps> = ({app}) => {
  const {setCampaignStatus, navigate, lang, tr} = useApp();
  const [confirmClose, setConfirmClose] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleStatusChange = async (nextStatus: AppCampaign['status']) => {
    if (busy) return;
    setBusy(true);
    try {
      await setCampaignStatus(app.id, nextStatus);
      if (nextStatus === 'closed') setConfirmClose(false);
    } finally {
      setBusy(false);
    }
  };

  const statusLabel: Record<AppCampaign['status'], string> = {
    active: tr('Activa', 'Active'),
    paused: tr('Pausada', 'Paused'),
    closed: tr('Cerrada', 'Closed'),
    removed: tr('Retirada', 'Removed'),
  };

  const freeSlots = Math.max(0, app.slotsTotal - app.slotsReserved - app.slotsCompleted);
  const refundableCredits = freeSlots * app.rewardPerTest;

  return (
    <article className="border-b last:border-b-0 border-[var(--border-hairline)] p-4 sm:p-5 space-y-3 hover:bg-[var(--bg-subtle)]/35 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div
          onClick={() => navigate(`/app/${app.slug}`)}
          className="flex items-start gap-3.5 min-w-0 flex-1 cursor-pointer"
        >
          <AppLogo name={app.name} targetUrl={app.targetUrl} logoUrl={app.logoUrl} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h3 className="font-display text-[15px] font-bold tracking-tight text-[var(--text-primary)] truncate hover:underline">
                {app.name}
              </h3>
              <StageDot stage={app.stage} />
              <span className="text-xs text-[var(--text-muted)]">·</span>
              <span
                className={`text-xs font-medium ${
                  app.status === 'active'
                    ? 'text-[var(--status-ok)]'
                    : app.status === 'paused'
                      ? 'text-[var(--status-warn)]'
                      : 'text-[var(--text-muted)]'
                }`}
              >
                {statusLabel[app.status]}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--text-secondary)] mt-1 leading-snug">
              <span>
                {CATEGORY_EMOJI[app.category]} {translateCategory(app.category, lang)}
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <span className="font-mono tabular-nums font-medium text-[var(--accent-primary)]">
                +{app.rewardPerTest} {tr('cr/prueba', 'cr/test')}
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <span className="font-mono tabular-nums">
                {tr(
                  `${app.slotsCompleted} completados / ${app.slotsReserved} en curso / ${freeSlots} libres`,
                  `${app.slotsCompleted} completed / ${app.slotsReserved} active / ${freeSlots} open`
                )}
              </span>
            </div>
            <div className="mt-2.5 max-w-xs">
              <ProgressBar
                value={app.slotsCompleted + app.slotsReserved}
                max={app.slotsTotal}
                height="xs"
                tone={app.status === 'closed' ? 'muted' : 'brand'}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {app.status === 'active' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStatusChange('paused')}
              className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              {tr('Pausar', 'Pause')}
            </button>
          )}
          {app.status === 'paused' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStatusChange('active')}
              className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-[var(--accent-tint)] text-[var(--accent-primary)] hover:opacity-90 disabled:opacity-50 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {tr('Reanudar', 'Resume')}
            </button>
          )}
          {(app.status === 'active' || app.status === 'paused') && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmClose((v) => !v)}
              className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--status-danger)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 active:scale-[0.98] transition-all cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              {tr('Cerrar', 'Close')}
            </button>
          )}
        </div>
      </div>

      {confirmClose && (
        <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-dropdown-enter">
          <p className="text-xs text-[var(--text-secondary)]">
            {refundableCredits > 0 ? (
              <>
                {tr('Se reembolsarán', 'You will be refunded')}{' '}
                <strong className="font-mono tabular-nums text-[var(--status-ok)]">
                  +{refundableCredits} cr
                </strong>{' '}
                {tr(
                  `por los ${freeSlots} cupos libres. Los cupos reservados o en revisión siguen en custodia.`,
                  `for the ${freeSlots} open slots. Reserved or in-review slots stay in escrow.`
                )}
              </>
            ) : (
              tr(
                'No quedan cupos libres para reembolsar. Los cupos en curso permanecen en custodia.',
                'No open slots left to refund. Active slots remain in escrow.'
              )
            )}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStatusChange('closed')}
              className="h-8 px-3 text-xs font-semibold rounded-lg bg-[var(--status-danger)] text-white hover:opacity-90 disabled:opacity-50 active:scale-[0.98] transition-all cursor-pointer"
            >
              {tr('Confirmar cierre', 'Confirm close')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmClose(false)}
              className="h-8 px-3 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {tr('Cancelar', 'Cancel')}
            </button>
          </div>
        </div>
      )}
    </article>
  );
};
