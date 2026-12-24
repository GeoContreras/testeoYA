import React from 'react';
import {CheckCircle2, Lock} from 'lucide-react';
import {useApp} from '../../context/AppContext';

/** Candado anti-multicuentas: requiere completar y aprobar 1 prueba real antes de publicar. */
export const WelcomeLockGate: React.FC = () => {
  const {navigate, tr} = useApp();

  return (
    <section className="max-w-2xl mx-auto py-6 sm:py-8">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 sm:p-8 space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-[var(--accent-brand)]" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {tr(
                'Desbloquea la publicación probando tu primera app',
                'Unlock publishing by testing your first app'
              )}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
              {tr(
                'Para mantener una comunidad real sin multicuentas, cada cuenta nueva recibe un bono en dos pasos antes de abrir su primera campaña.',
                'To keep the community authentic and spam-free, every new account unlocks its welcome bonus in two steps before opening a campaign.'
              )}
            </p>
          </div>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-lg bg-[var(--bg-canvas)]">
          <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-[var(--status-ok)] shrink-0" />
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {tr('Paso 1 · Perfil y avatar completados', 'Step 1 · Profile & avatar completed')}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {tr('Bono inicial ya acreditado', 'Starter bonus already credited')}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums font-semibold text-[var(--status-ok)]">
              +5 cr
            </span>
          </div>

          <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-4 h-4 rounded-full border border-[var(--accent-brand)] text-[10px] font-mono flex items-center justify-center text-[var(--accent-brand)] shrink-0">
                2
              </span>
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {tr('Paso 2 · Completa y aprueba 1 prueba real', 'Step 2 · Complete 1 approved test')}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {tr(
                    'Desbloquea la publicación de apps y libera el resto del bono',
                    'Unlocks app publishing and releases the rest of your welcome bonus'
                  )}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums font-semibold text-[var(--accent-brand)]">
              +10 cr
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="h-10 px-4 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
          >
            {tr('Explorar apps para probar', 'Explore apps to test')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/my-tests')}
            className="h-10 px-4 text-sm font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.98] transition-all cursor-pointer"
          >
            {tr('Ver mis pruebas', 'View my tests')}
          </button>
        </div>
      </div>
    </section>
  );
};
