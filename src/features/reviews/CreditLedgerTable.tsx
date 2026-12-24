import React from 'react';
import type {CreditLedgerEntry, CreditTxType} from '../../types';
import {formatRelativeDate} from '../../utils/timers';
import {useApp} from '../../context/AppContext';

interface CreditLedgerTableProps {
  entries: CreditLedgerEntry[];
}

const TX_LABEL: Record<'es' | 'en', Record<CreditTxType, string>> = {
  es: {
    welcome_profile: 'Bono bienvenida (Paso 1)',
    welcome_first_test: 'Bono 1ª prueba (Paso 2)',
    campaign_escrow_lock: 'Retención en custodia',
    campaign_escrow_refund: 'Reembolso de cupos',
    test_reward_payout: 'Prueba aprobada',
    weekly_chest_reward: 'Cofre semanal',
    dispute_refund: 'Resolución disputa',
    admin_adjustment: 'Ajuste moderación',
    pack_purchase: 'Recarga créditos',
    boost_spend: 'Destacado campaña',
  },
  en: {
    welcome_profile: 'Welcome bonus (Step 1)',
    welcome_first_test: '1st test bonus (Step 2)',
    campaign_escrow_lock: 'Campaign escrow hold',
    campaign_escrow_refund: 'Unused slots refund',
    test_reward_payout: 'Approved test payout',
    weekly_chest_reward: 'Weekly chest',
    dispute_refund: 'Dispute resolution',
    admin_adjustment: 'Moderation adjustment',
    pack_purchase: 'Credit top-up',
    boost_spend: 'Campaign boost',
  },
};

export const CreditLedgerTable: React.FC<CreditLedgerTableProps> = ({entries}) => {
  const {lang, tr} = useApp();

  if (entries.length === 0) {
    return (
      <div className="bento-surface rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
        {tr('Todavía no registras movimientos de créditos.', 'No credit transactions yet.')}
      </div>
    );
  }

  return (
    <div className="bento-surface rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/55 text-[var(--text-muted)]">
              <th className="py-3 px-5 font-medium">{tr('Concepto', 'Type')}</th>
              <th className="py-3 px-5 font-medium">{tr('Detalle', 'Details')}</th>
              <th className="py-3 px-5 font-medium text-right">{tr('Movimiento', 'Amount')}</th>
              <th className="py-3 px-5 font-medium text-right">{tr('Saldo', 'Balance')}</th>
              <th className="py-3 px-5 font-medium text-right">{tr('Fecha', 'Date')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {entries.map((entry) => (
              <tr key={entry.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                <td className="py-3 px-5 font-medium text-[var(--text-primary)] whitespace-nowrap">
                  {TX_LABEL[lang][entry.txType]}
                </td>
                <td className="py-3 px-5 text-[var(--text-secondary)] max-w-xs truncate">
                  {entry.note}
                </td>
                <td
                  className={`py-3 px-5 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                    entry.delta >= 0 ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {entry.delta >= 0 ? `+${entry.delta} cr` : `${entry.delta} cr`}
                </td>
                <td className="py-3 px-5 text-right font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                  {entry.balanceAfter} cr
                </td>
                <td className="py-3 px-5 text-right font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                  {formatRelativeDate(entry.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
