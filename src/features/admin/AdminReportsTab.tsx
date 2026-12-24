import React from 'react';
import {useApp} from '../../context/AppContext';

export const AdminReportsTab: React.FC = () => {
  const {store, adminResolveReport, tr} = useApp();

  if (store.reports.length === 0) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-6 text-sm text-[var(--text-secondary)]">
        {tr('Sin reportes registrados.', 'No reports filed.')}
      </div>
    );
  }

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl divide-y divide-[var(--border-hairline)] overflow-hidden">
      {store.reports.map((rep) => {
        const app = store.apps.find((a) => a.id === rep.targetAppId);
        const reporter = store.profiles.find((p) => p.id === rep.reporterId);

        return (
          <div key={rep.id} className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-[var(--text-primary)]">
                {rep.reason === 'broken_link'
                  ? tr('Link roto / No funciona', 'Broken link / Not working')
                  : rep.reason}{' '}
                · {app?.name ?? tr('Recurso', 'Resource')}
              </span>
              <span className="font-mono text-[var(--text-muted)]">{rep.status}</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {tr('Reportado por', 'Reported by')} @{reporter?.handle ?? tr('usuario', 'user')}:{' '}
              {rep.details}
            </p>
            {rep.status === 'open' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    adminResolveReport(
                      rep.id,
                      'resolved_valid',
                      tr(
                        'Enlace verificado como caído; campaña pausada.',
                        'Link verified as down; campaign paused.'
                      ),
                      true
                    )
                  }
                  className="h-8 px-3 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {tr('Pausar app y resolver', 'Pause app & resolve')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    adminResolveReport(
                      rep.id,
                      'resolved_dismissed',
                      tr('Enlace operativo.', 'Link working.'),
                      false
                    )
                  }
                  className="h-8 px-3 text-xs rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.98] transition-all cursor-pointer"
                >
                  {tr('Descartar', 'Dismiss')}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
