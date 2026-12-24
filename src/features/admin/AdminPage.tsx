import React, {useState} from 'react';
import {X} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';
import {AdminDisputesTab} from './AdminDisputesTab';
import {AdminReportsTab} from './AdminReportsTab';
import {AdminUsersTab} from './AdminUsersTab';
import {AdminMetricsTab} from './AdminMetricsTab';
import {AdminAuditTab} from './AdminAuditTab';

export const AdminPage: React.FC = () => {
  const {store, canAccessAdmin, closeAdminPanel, lang, tr} = useApp();
  const [tab, setTab] = useState<'disputes' | 'reports' | 'users' | 'metrics' | 'audit'>('disputes');

  const disputedCount = store.submissions.filter((s) => s.status === 'disputed').length;
  const openReportsCount = store.reports.filter((r) => r.status === 'open').length;
  const auditCount = (store.auditLogs ?? []).length;

  const {containerRef, setItemRef, indicator} = useSlidingIndicator<HTMLDivElement>(
    canAccessAdmin ? tab : null,
    {
      deps: [lang, disputedCount, openReportsCount, store.profiles.length, auditCount, canAccessAdmin],
    }
  );

  if (!canAccessAdmin) {
    return null;
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {tr('Panel de administración', 'Admin panel')}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {tr(
              'Gestión de disputas, reportes, cuentas y mantenimiento.',
              'Manage disputes, reports, accounts, and maintenance.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={closeAdminPanel}
          className="h-9 px-3.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-[0.98] transition-all inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          {tr('Cerrar panel', 'Close panel')}
        </button>
      </header>

      <div
        ref={containerRef}
        role="tablist"
        aria-label={tr('Secciones de administración', 'Admin sections')}
        className="relative flex sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] max-w-full overflow-x-auto no-scrollbar"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-[var(--bg-surface)] shadow-[0_1px_2px_rgba(9,9,11,0.06)] ring-1 ring-inset ring-[var(--border-hairline)]/60 ${
            indicator.animate
              ? 'transition-[transform,width,height,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
              : 'transition-opacity duration-150'
          }`}
          style={{
            width: indicator.width,
            height: indicator.height,
            transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
            opacity: indicator.visible ? 1 : 0,
          }}
        />
        {(
          [
            {id: 'disputes', label: tr(`Disputas (${disputedCount})`, `Disputes (${disputedCount})`)},
            {id: 'reports', label: tr(`Reportes (${openReportsCount})`, `Reports (${openReportsCount})`)},
            {id: 'users', label: tr(`Usuarios (${store.profiles.length})`, `Users (${store.profiles.length})`)},
            {id: 'metrics', label: tr('Mantenimiento', 'Maintenance')},
            {id: 'audit', label: tr(`Auditoría (${auditCount})`, `Audit (${auditCount})`)},
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            ref={setItemRef(item.id)}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div key={tab} className="animate-tab-enter">
        {tab === 'disputes' && <AdminDisputesTab />}
        {tab === 'reports' && <AdminReportsTab />}
        {tab === 'users' && <AdminUsersTab />}
        {tab === 'metrics' && <AdminMetricsTab />}
        {tab === 'audit' && <AdminAuditTab />}
      </div>
    </section>
  );
};
