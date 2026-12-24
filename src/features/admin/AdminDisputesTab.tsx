import React, {useState} from 'react';
import {useApp} from '../../context/AppContext';

export const AdminDisputesTab: React.FC = () => {
  const {store, adminResolveDispute, tr} = useApp();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const disputedSubs = store.submissions.filter((s) => s.status === 'disputed');

  if (disputedSubs.length === 0) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-6 text-sm text-[var(--text-secondary)]">
        {tr('No hay disputas abiertas en la cola.', 'No open disputes in queue.')}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {disputedSubs.map((sub) => {
        const app = store.apps.find((a) => a.id === sub.appId);
        const tester = store.profiles.find((p) => p.id === sub.testerId);
        const creator = store.profiles.find((p) => p.id === app?.creatorId);

        return (
          <article
            key={sub.id}
            className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                {app?.name} · Tester @{tester?.handle} vs {tr('Creador', 'Creator')} @
                {creator?.handle}
              </div>
              <span className="font-mono tabular-nums text-xs text-[var(--status-danger)]">
                {tr('Escrow retenido:', 'Held in escrow:')} {sub.rewardLocked} cr
              </span>
            </div>

            <p className="text-xs text-[var(--status-danger)]">
              <strong>{tr('Motivo:', 'Reason:')}</strong> {sub.disputeReason}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="font-medium text-[var(--text-muted)]">
                  {tr('Qué funcionó bien', 'What worked well')}
                </span>
                <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {sub.whatWorked}
                </p>
              </div>
              <div>
                <span className="font-medium text-[var(--text-muted)]">
                  {tr('Fallos / mejoras', 'Bugs / improvements')}
                </span>
                <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {sub.bugsImprovements}
                </p>
              </div>
            </div>

            {sub.clarificationResponse && (
              <p className="text-xs text-[var(--text-secondary)]">
                <strong>{tr('Aclaración del tester:', 'Tester clarification:')}</strong>{' '}
                {sub.clarificationResponse}
              </p>
            )}

            {sub.screenshotDataUrl && (
              <img
                src={sub.screenshotDataUrl}
                alt={tr('Evidencia conservada en disputa', 'Evidence attached to dispute')}
                referrerPolicy="no-referrer"
                className="max-w-xs max-h-40 object-contain rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <input
                type="text"
                value={notes[sub.id] ?? ''}
                onChange={(e) => setNotes((p) => ({...p, [sub.id]: e.target.value}))}
                placeholder={tr(
                  'Nota de resolución para ambas partes...',
                  'Resolution note for both parties...'
                )}
                className="flex-1 h-9 px-3 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={() =>
                  adminResolveDispute(
                    sub.id,
                    true,
                    notes[sub.id] ||
                      tr(
                        'Evidencia válida: pago liberado al tester.',
                        'Valid evidence: payout released to tester.'
                      )
                  )
                }
                className="h-9 px-3.5 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                {tr('Liberar al tester', 'Release to tester')}
              </button>
              <button
                type="button"
                onClick={() =>
                  adminResolveDispute(
                    sub.id,
                    false,
                    notes[sub.id] ||
                      tr(
                        'Evidencia insuficiente: créditos reembolsados al creador.',
                        'Insufficient evidence: credits refunded to creator.'
                      )
                  )
                }
                className="h-9 px-3.5 text-xs font-medium rounded-md border border-[var(--status-danger)] text-[var(--status-danger)] hover:bg-[var(--bg-subtle)] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                {tr('Reembolsar al creador', 'Refund creator')}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
};
