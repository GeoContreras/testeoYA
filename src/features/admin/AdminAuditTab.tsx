import React from 'react';
import {ShieldCheck} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import type {AdminAuditLogEntry} from '../../types';

const ACTION_LABELS: Record<AdminAuditLogEntry['action'], {es: string; en: string}> = {
  dispute_resolved: {es: 'Disputa resuelta', en: 'Dispute resolved'},
  report_resolved: {es: 'Reporte resuelto', en: 'Report resolved'},
  user_suspended: {es: 'Cuenta suspendida', en: 'Account suspended'},
  user_unsuspended: {es: 'Suspensión levantada', en: 'Account reinstated'},
  maintenance_job: {es: 'Tarea de mantenimiento', en: 'Maintenance job'},
};

export const AdminAuditTab: React.FC = () => {
  const {store, tr} = useApp();
  const logs = store.auditLogs ?? [];

  if (logs.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center space-y-2">
        <ShieldCheck className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
        <p className="text-sm font-medium text-[var(--text-primary)]">
          {tr('Sin eventos de auditoría aún', 'No audit events yet')}
        </p>
        <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
          {tr(
            'Cada disputa resuelta, reporte cerrado, suspensión o tarea de mantenimiento quedará registrada aquí.',
            'Every resolved dispute, closed report, suspension, or maintenance job will be recorded here.'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              <th className="py-2.5 px-4 font-medium">{tr('Acción', 'Action')}</th>
              <th className="py-2.5 px-4 font-medium">{tr('Detalle', 'Summary')}</th>
              <th className="py-2.5 px-4 font-medium">{tr('Responsable', 'Actor')}</th>
              <th className="py-2.5 px-4 font-medium text-right">{tr('Fecha', 'Date')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
            {logs.map((entry) => {
              const pair = ACTION_LABELS[entry.action];
              const label = pair ? tr(pair.es, pair.en) : entry.action;
              return (
                <tr key={entry.id} className="hover:bg-[var(--bg-canvas)] transition-colors">
                  <td className="py-3 px-4 font-medium text-[var(--text-primary)] whitespace-nowrap">
                    {label}
                  </td>
                  <td className="py-3 px-4 text-[var(--text-secondary)]">{entry.summary}</td>
                  <td className="py-3 px-4 font-mono text-[var(--text-muted)] whitespace-nowrap">
                    @{entry.actorHandle}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[var(--text-muted)] text-right whitespace-nowrap">
                    {new Date(entry.createdAt).toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
