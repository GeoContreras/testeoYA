import React, {useEffect, useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {GoogleSignInButton} from '../../components/ui/GoogleSignInButton';
import {Reveal} from '../../components/ui/Reveal';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';
import {AVATAR_PRESETS} from '../avatar-builder/avatarCatalog';

const HERO_CRITTERS = [
  AVATAR_PRESETS[0].config,
  AVATAR_PRESETS[1].config,
  AVATAR_PRESETS[2].config,
  AVATAR_PRESETS[3].config,
  {
    ...AVATAR_PRESETS[0].config,
    background: 'terracotta' as const,
    hair: 'none' as const,
    hairColor: 'amber' as const,
    eyes: 'happy' as const,
    base: 'champagne' as const,
    accessory: 'none' as const,
  },
];

export const LandingHero: React.FC = () => {
  const {navigate, signInWithGoogle, authLoading, authError, tr} = useApp();
  const [activeStep, setActiveStep] = useState(0);
  const [paused, setPaused] = useState(false);

  const flowStages = [
    {
      num: '01',
      label: tr('Reserva de cupo', 'Slot hold'),
      meta: '60 min',
      detail: tr(
        'Apartas un cupo exclusivo para probar sin carreras ni competencia de último minuto.',
        'Lock an exclusive testing slot so you can evaluate calmly without racing anyone.'
      ),
    },
    {
      num: '02',
      label: tr('Prueba con captura', 'Screenshot proof'),
      meta: tr('Uso verificado', 'Verified usage'),
      detail: tr(
        'Adjuntas una captura real junto con notas de UX, utilidad y estabilidad.',
        'Attach a real screenshot alongside structured UX, utility, and stability scores.'
      ),
    },
    {
      num: '03',
      label: tr('Custodia', 'Custody'),
      meta: '48 h',
      detail: tr(
        'Los créditos permanecen protegidos y se aprueban automáticamente si no hay objeciones.',
        'Credits stay protected in custody and auto-approve if the maker does not object.'
      ),
    },
    {
      num: '04',
      label: tr('Créditos', 'Credits'),
      meta: '+5 / +10 cr',
      detail: tr(
        'Usa tu saldo para publicar tu propia app y recibir feedback real de otros creadores.',
        'Spend your balance to publish your own app and receive real peer feedback.'
      ),
    },
  ];

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 4);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const currentStage = flowStages[activeStep] ?? flowStages[0];

  return (
    <section className="relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-6 h-[560px] hero-grid-backdrop"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-16 h-[400px] bg-[radial-gradient(ellipse_58%_52%_at_50%_0%,rgba(37,99,235,0.08),transparent_72%)] dark:bg-[radial-gradient(ellipse_58%_52%_at_50%_0%,rgba(59,130,246,0.18),transparent_72%)]"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-10 sm:pt-24 sm:pb-14">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <Reveal immediate delay={0} variant="rise">
            <h1 className="font-display text-[clamp(2.5rem,5.6vw,4.4rem)] leading-[1.03] font-extrabold tracking-[-0.04em] text-[var(--text-primary)]">
              {tr('Valida tu app con ', 'Validate your app with ')}
              <span className="text-[var(--accent-primary)]">
                {tr('feedback real', 'real feedback')}
              </span>
              {tr(' antes de lanzar.', ' before you launch.')}
            </h1>
          </Reveal>

          <Reveal immediate delay={40}>
            <p className="text-[15px] sm:text-[17px] leading-relaxed text-[var(--text-secondary)] max-w-[54ch] mx-auto">
              {tr(
                'Intercambia pruebas verificadas con otros creadores independientes, comparte capturas de uso real y gana créditos en custodia para tus propios lanzamientos.',
                'Swap verified tests with fellow indie makers, share real usage screenshots, and earn credits in custody for your own launches.'
              )}
            </p>
          </Reveal>

          <Reveal immediate delay={80}>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <GoogleSignInButton
                loading={authLoading}
                onClick={() => void signInWithGoogle()}
                label={tr('Continuar con Google', 'Continue with Google')}
              />

              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="h-11 px-4 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--bg-subtle)] active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>{tr('Ver directorio', 'Preview directory')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </Reveal>

          <Reveal immediate delay={120}>
            <div className="pt-2 flex items-center justify-center gap-3 text-xs text-[var(--text-secondary)]">
              <div className="flex -space-x-2" aria-hidden="true">
                {HERO_CRITTERS.map((cfg, i) => (
                  <div
                    key={i}
                    className="rounded-full overflow-hidden ring-2 ring-[var(--bg-canvas)]"
                  >
                    <ModularAvatar config={cfg} size={28} />
                  </div>
                ))}
              </div>
              <span>
                {tr(
                  'Solo enlaces HTTPS verificados · Sin spam',
                  'Verified HTTPS links only · Zero spam'
                )}
              </span>
            </div>
          </Reveal>

          {authError && (
            <p className="text-xs text-[var(--status-danger)] max-w-xl mx-auto leading-relaxed">
              {authError}
            </p>
          )}
        </div>

        {/* Architectural open-frame interactive workflow rail */}
        <Reveal immediate delay={160} variant="up">
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="mt-14 sm:mt-18 border-t border-b border-[var(--border-hairline)]"
          >
            <ol className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--border-hairline)]">
              {flowStages.map((stage, idx) => {
                const isActive = idx === activeStep;
                return (
                  <li key={stage.num} className="relative min-w-0">
                    {/* Active kinetic progress filament along top border */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 inset-x-0 h-[2px] overflow-hidden"
                    >
                      {isActive && (
                        <div
                          key={`${activeStep}-${paused ? 'p' : 'r'}`}
                          className={`h-full w-full bg-[var(--accent-primary)] ${
                            paused ? '' : 'animate-hero-step-fill'
                          }`}
                        />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveStep(idx);
                        setPaused(true);
                      }}
                      aria-current={isActive ? 'step' : undefined}
                      className={`w-full h-full px-3.5 py-4 sm:px-5 sm:py-5 text-left transition-colors duration-200 cursor-pointer group ${
                        isActive
                          ? 'bg-[var(--accent-tint)]/70 dark:bg-[var(--accent-tint)]/60'
                          : 'hover:bg-[var(--bg-subtle)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-[11px] font-semibold transition-colors ${
                            isActive
                              ? 'text-[var(--accent-primary)]'
                              : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                          }`}
                        >
                          {stage.num}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                          {stage.meta}
                        </span>
                      </div>
                      <div
                        className={`mt-2 text-[13px] sm:text-sm font-semibold tracking-tight leading-snug transition-colors ${
                          isActive
                            ? 'text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {stage.label}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Live step narrative bar + proportionate CTA */}
            <div className="border-t border-[var(--border-hairline)] px-3.5 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--bg-surface)]/60">
              <p
                key={currentStage.num}
                className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed animate-tab-enter"
              >
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-primary)] mr-2">
                  {currentStage.num}
                </span>
                {currentStage.detail}
              </p>

              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
              >
                <span>{tr('Explorar apps activas', 'Explore active apps')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
