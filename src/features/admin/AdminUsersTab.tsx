import React from 'react';
import {useApp} from '../../context/AppContext';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';

export const AdminUsersTab: React.FC = () => {
  const {store, adminToggleSuspendUser, tr} = useApp();

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl divide-y divide-[var(--border-hairline)] overflow-hidden">
      {store.profiles.map((u) => (
        <div
          key={u.id}
          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <ModularAvatar config={u.avatarConfig} size={34} />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                @{u.handle}
                {u.email ? (
                  <span className="font-normal text-[var(--text-muted)]"> ({u.email})</span>
                ) : null}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                {u.systemRole === 'admin' ? (
                  <>
                    <span className="text-[var(--accent-brand)]">Admin · ∞ cr</span> ·{' '}
                    {u.approvedTestsCount} {tr('pruebas', 'tests')}
                  </>
                ) : (
                  <>
                    {u.creditsBalance} cr · {u.creditsInEscrow} {tr('cr en custodia', 'cr in escrow')}{' '}
                    · {u.approvedTestsCount} {tr('pruebas', 'tests')}
                  </>
                )}
                {u.isSuspended && (
                  <span className="text-[var(--status-danger)]">
                    {' '}
                    · {tr('SUSPENDIDO', 'SUSPENDED')}
                  </span>
                )}
              </div>
            </div>
          </div>

          {u.systemRole !== 'admin' && (
            <button
              type="button"
              onClick={() => adminToggleSuspendUser(u.id)}
              className={`h-8 px-3 text-xs rounded-md border whitespace-nowrap hover:bg-[var(--bg-subtle)] active:scale-[0.98] transition-all cursor-pointer ${
                u.isSuspended
                  ? 'border-[var(--status-ok)] text-[var(--status-ok)]'
                  : 'border-[var(--status-danger)] text-[var(--status-danger)]'
              }`}
            >
              {u.isSuspended
                ? tr('Reactivar cuenta', 'Reactivate account')
                : tr('Suspender cuenta', 'Suspend account')}
            </button>
          )}
        </div>
      ))}
    </div>
  );
};
