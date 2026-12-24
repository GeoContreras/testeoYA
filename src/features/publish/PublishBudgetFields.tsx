import React from 'react';
import {useApp} from '../../context/AppContext';

interface PublishBudgetFieldsProps {
  baseReward: 5 | 8 | 10;
  bonusReward: number;
  slotsTotal: number;
  creditsBalance: number;
  unlimitedCredits?: boolean;
  onChangeBase: (val: 5 | 8 | 10) => void;
  onChangeBonus: (val: number) => void;
  onChangeSlots: (val: number) => void;
}

const BASE_TIERS: {value: 5 | 8 | 10; label: string; hintEs: string; hintEn: string}[] = [
  {value: 5, label: '5 cr', hintEs: 'Prueba rápida', hintEn: 'Quick test'},
  {value: 8, label: '8 cr', hintEs: 'Evaluación media', hintEn: 'Standard review'},
  {value: 10, label: '10 cr', hintEs: 'Flujo completo', hintEn: 'Full flow'},
];

export const PublishBudgetFields: React.FC<PublishBudgetFieldsProps> = ({
  baseReward,
  bonusReward,
  slotsTotal,
  creditsBalance,
  unlimitedCredits = false,
  onChangeBase,
  onChangeBonus,
  onChangeSlots,
}) => {
  const {tr} = useApp();
  const rewardPerTest = baseReward + bonusReward;
  const totalEscrow = rewardPerTest * slotsTotal;
  const insufficient = !unlimitedCredits && totalEscrow > creditsBalance;

  return (
    <div className="space-y-4 pt-4 border-t border-[var(--border-hairline)]">
      <div>
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          {tr('Recompensa y presupuesto en custodia', 'Reward & escrowed budget')}
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          {tr(
            'Los créditos se reservan al publicar y se liberan solo al aprobar cada prueba. 0% comisión.',
            'Credits are reserved on publish and released only when each test is approved. 0% fee.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {tr('Nivel base', 'Base tier')}
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
            {BASE_TIERS.map((tier) => (
              <button
                key={tier.value}
                type="button"
                onClick={() => onChangeBase(tier.value)}
                title={tr(tier.hintEs, tier.hintEn)}
                className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-all active:scale-[0.98] cursor-pointer ${
                  baseReward === tier.value
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="pub-bonus"
            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
          >
            {tr('Bono extra (0–50 cr)', 'Extra bonus (0–50 cr)')}
          </label>
          <input
            id="pub-bonus"
            type="number"
            min={0}
            max={50}
            value={bonusReward}
            onChange={(e) =>
              onChangeBonus(Math.max(0, Math.min(50, Math.floor(Number(e.target.value) || 0))))
            }
            className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)]"
          />
        </div>

        <div>
          <label
            htmlFor="pub-slots"
            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
          >
            {tr('Cupos de prueba (1–100)', 'Testing slots (1–100)')}
          </label>
          <input
            id="pub-slots"
            type="number"
            min={1}
            max={100}
            value={slotsTotal}
            onChange={(e) =>
              onChangeSlots(Math.max(1, Math.min(100, Math.floor(Number(e.target.value) || 1))))
            }
            className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)]"
          />
        </div>
      </div>

      <div className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 text-xs text-[var(--text-secondary)]">
          <p>
            {tr('Pago por prueba aprobada:', 'Payout per approved test:')}{' '}
            <strong className="font-mono tabular-nums text-[var(--accent-brand)]">
              +{rewardPerTest} cr
            </strong>{' '}
            ({baseReward} base{bonusReward > 0 ? ` + ${bonusReward} ${tr('bono', 'bonus')}` : ''})
          </p>
          <p>
            {tr('Tu saldo disponible:', 'Available balance:')}{' '}
            <span className="font-mono tabular-nums text-[var(--text-primary)]">
              {unlimitedCredits ? '∞ cr (Admin)' : `${creditsBalance} cr`}
            </span>{' '}
            ·{' '}
            {unlimitedCredits
              ? tr(
                  'Tus publicaciones no consumen saldo y pagan recompensas reales a los testers.',
                  'Your campaigns consume no balance and still pay full rewards to testers.'
                )
              : tr(
                  'Si cierras la campaña, los cupos libres se reembolsan automáticamente.',
                  'If you close the campaign, unused slots are refunded automatically.'
                )}
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <span className="block text-[11px] text-[var(--text-muted)]">
            {unlimitedCredits
              ? tr('Retención (Admin)', 'Escrow (Admin)')
              : tr('Retención en custodia', 'Escrow hold')}
          </span>
          <span
            className={`text-lg font-mono tabular-nums font-semibold ${
              insufficient ? 'text-[var(--status-danger)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {unlimitedCredits ? '0 cr' : `${totalEscrow} cr`}
          </span>
        </div>
      </div>
    </div>
  );
};
