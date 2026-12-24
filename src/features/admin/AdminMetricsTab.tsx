import React, {useState} from 'react';
import {formatKb} from '../../utils/imageCompressor';
import {useApp} from '../../context/AppContext';

export const AdminMetricsTab: React.FC = () => {
  const {store, adminRunMaintenanceJob, showToast, tr} = useApp();
  const [jobLog, setJobLog] = useState<string | null>(null);

  const activeScreenshotBytes = store.submissions.reduce(
    (acc, s) =>
      acc + (s.screenshotDataUrl && !s.screenshotArchived ? (s.screenshotSizeBytes ?? 50000) : 0),
    0
  );
  const archivedCount = store.submissions.filter((s) => s.screenshotArchived).length;
  const totalEscrow = store.profiles.reduce((acc, p) => acc + p.creditsInEscrow, 0);
  const activeAppsCount = store.apps.filter((a) => a.status === 'active').length;

  const runJob = (job: 'expire_60m' | 'auto_48h' | 'weekly_reset' | 'purge_30d') => {
    const result = adminRunMaintenanceJob(job);
    setJobLog(result);
    showToast(result, 'success');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-xl">
          <span className="text-xs text-[var(--text-muted)]">
            {tr('Capturas activas', 'Active screenshots')}
          </span>
          <div className="text-xl font-mono tabular-nums font-semibold mt-1">
            {formatKb(activeScreenshotBytes)}
          </div>
        </div>
        <div className="p-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-xl">
          <span className="text-xs text-[var(--text-muted)]">
            {tr('Capturas archivadas (30d)', 'Archived screenshots (30d)')}
          </span>
          <div className="text-xl font-mono tabular-nums font-semibold mt-1">{archivedCount}</div>
        </div>
        <div className="p-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-xl">
          <span className="text-xs text-[var(--text-muted)]">
            {tr('Créditos en custodia', 'Credits in escrow')}
          </span>
          <div className="text-xl font-mono tabular-nums font-semibold mt-1">{totalEscrow} cr</div>
        </div>
        <div className="p-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-xl">
          <span className="text-xs text-[var(--text-muted)]">
            {tr('Campañas activas', 'Active campaigns')}
          </span>
          <div className="text-xl font-mono tabular-nums font-semibold mt-1 text-[var(--status-ok)]">
            {activeAppsCount}
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-xl space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            {tr('Tareas de mantenimiento', 'Maintenance jobs')}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {tr(
              'Ejecución manual de expiraciones, aprobaciones pendientes y cierres semanales.',
              'Manually run expirations, pending approvals, and weekly league resets.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              {id: 'expire_60m', label: tr('Expirar reservas (60m)', 'Expire holds (60m)')},
              {
                id: 'auto_48h',
                label: tr('Forzar auto-aprobación (48h)', 'Force auto-approval (48h)'),
              },
              {
                id: 'weekly_reset',
                label: tr('Cerrar Liga Semanal (Top 3)', 'Close Weekly League (Top 3)'),
              },
              {id: 'purge_30d', label: tr('Archivar capturas >30d', 'Archive screenshots >30d')},
            ] as const
          ).map((j) => (
            <button
              key={j.id}
              type="button"
              onClick={() => runJob(j.id)}
              className="h-9 px-3.5 text-xs rounded-md border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-[0.98] transition-all cursor-pointer"
            >
              {j.label}
            </button>
          ))}
        </div>

        {jobLog && (
          <p className="text-xs font-mono text-[var(--accent-brand)]">
            {tr('Resultado:', 'Result:')} {jobLog}
          </p>
        )}
      </div>
    </div>
  );
};
