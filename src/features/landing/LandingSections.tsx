import React, {useEffect, useState} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Star,
} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {BrandLogo} from '../../components/ui/BrandLogo';
import {GoogleSignInButton} from '../../components/ui/GoogleSignInButton';
import {RatingMetricInput, getScoreDescriptor} from '../../components/ui/RatingMetricInput';
import {Reveal} from '../../components/ui/Reveal';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';
import {AVATAR_PRESETS} from '../avatar-builder/avatarCatalog';
import {SpotlightSurface} from './SpotlightSurface';

type InspectZone = 'ux' | 'utility' | 'stability';

const INSPECT_ORDER: InspectZone[] = ['ux', 'utility', 'stability'];

const RETICLE_GEOMETRY: Record<
  InspectZone,
  {top: string; left: string; width: string; height: string}
> = {
  ux: {top: '10px', left: '10px', width: 'calc(100% - 20px)', height: '46px'},
  utility: {top: '62px', left: '10px', width: 'calc(58% - 10px)', height: '108px'},
  stability: {top: '176px', left: '10px', width: 'calc(100% - 20px)', height: '40px'},
};

export const LandingSections: React.FC = () => {
  const {navigate, signInWithGoogle, authLoading, lang, tr} = useApp();

  // Stage 1: Interactive 1-on-1 swap handoff simulator (0: matched, 1: 1/2 sent, 2: 2/2 approved)
  const [swapStep, setSwapStep] = useState<0 | 1 | 2>(1);

  // Stage 2: Interactive credit custody milestone selector
  const [custodyIdx, setCustodyIdx] = useState<0 | 1 | 2>(1);

  // Stage 3: Interactive unmarked review scorer + synced screenshot inspection reticle
  const [previewScores, setPreviewScores] = useState<{
    ux: number | null;
    utility: number | null;
    stability: number | null;
  }>({ux: null, utility: null, stability: null});
  const [activeInspect, setActiveInspect] = useState<InspectZone>('utility');
  const [inspectPaused, setInspectPaused] = useState(false);

  useEffect(() => {
    if (inspectPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveInspect((prev) => {
        const idx = INSPECT_ORDER.indexOf(prev);
        return INSPECT_ORDER[(idx + 1) % INSPECT_ORDER.length];
      });
    }, 3200);
    return () => window.clearInterval(timer);
  }, [inspectPaused]);

  const inspectZones: Record<
    InspectZone,
    {code: string; short: string; label: string; detail: string}
  > = {
    ux: {
      code: '01',
      short: 'UX',
      label: tr('Diseño / UX', 'Design / UX'),
      detail: tr('Jerarquía visual y navegación clara', 'Visual hierarchy & clear navigation'),
    },
    utility: {
      code: '02',
      short: tr('Utilidad', 'Utility'),
      label: tr('Utilidad real', 'Real utility'),
      detail: tr('Flujo principal sin fricción', 'Frictionless core workflow'),
    },
    stability: {
      code: '03',
      short: tr('Estabilidad', 'Stability'),
      label: tr('Estabilidad técnica', 'Technical stability'),
      detail: tr('HTTPS verificado y 0 errores', 'Verified HTTPS & zero errors'),
    },
  };

  const currentInspect = inspectZones[activeInspect];
  const currentInspectScore = previewScores[activeInspect];

  const ratedValues = [
    previewScores.ux,
    previewScores.utility,
    previewScores.stability,
  ].filter((v): v is number => v !== null);
  const allRated = ratedValues.length === 3;
  const previewAverage =
    ratedValues.length > 0
      ? (ratedValues.reduce((sum, n) => sum + n, 0) / ratedValues.length).toFixed(2)
      : null;

  const swapStates = [
    {
      label: tr('Emparejado · 48h activas', 'Matched · 48h window'),
      leftStatus: tr('Reservada', 'Reserved'),
      rightStatus: tr('Reservada', 'Reserved'),
      progress: '0/2',
    },
    {
      label: tr('1 de 2 entregas enviadas', '1 of 2 reviews sent'),
      leftStatus: tr('Enviada', 'Submitted'),
      rightStatus: tr('En curso', 'Testing'),
      progress: '1/2',
    },
    {
      label: tr('Intercambio completado · 0 cr', 'Swap completed · 0 cr'),
      leftStatus: tr('Aprobada', 'Approved'),
      rightStatus: tr('Aprobada', 'Approved'),
      progress: '2/2',
    },
  ] as const;

  const currentSwap = swapStates[swapStep];

  const custodyMilestones = [
    {
      label: tr('Perfil completado', 'Profile setup'),
      value: '+5 cr',
      ringPct: 35,
      caption: tr(
        'Saldo inicial inmediato al crear tu @handle y avatar.',
        'Instant starter balance when you set up your @handle and avatar.'
      ),
    },
    {
      label: tr('Primera prueba aprobada', 'First test approved'),
      value: '+10 cr',
      ringPct: 75,
      caption: tr(
        'Desbloquea publicación de apps y suma créditos de bienvenida.',
        'Unlocks app publishing and releases your welcome bonus.'
      ),
    },
    {
      label: tr('Auto-aprobación en custodia', 'Automatic custody approval'),
      value: '48 h',
      ringPct: 100,
      caption: tr(
        'Si el creador no responde en 48h, tu recompensa se libera sola.',
        'If a maker does not respond in 48h, your payout releases automatically.'
      ),
    },
  ] as const;

  const currentCustody = custodyMilestones[custodyIdx];
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - currentCustody.ringPct / 100);

  const protocolRows = [
    {
      index: '01',
      title: tr('Prueba única de por vida', 'One test per app lifetime'),
      description: tr(
        'Cada persona puede evaluar una app una sola vez. Sin auto-pruebas ni granjas de intercambios repetidos.',
        'Each tester can review an app only once. No self-testing and no repeated swap farming.'
      ),
      metric: tr('1× por app', '1× per app'),
    },
    {
      index: '02',
      title: tr('Solo enlaces HTTPS verificados', 'Verified HTTPS links only'),
      description: tr(
        'Sin binarios ni descargas riesgosas. Publicas enlaces a Web/PWA, tiendas oficiales, betas o repositorios.',
        'No binaries or risky downloads. Share links to Web/PWA apps, official stores, betas, or repositories.'
      ),
      metric: tr('HTTPS estricto', 'Strict HTTPS'),
    },
    {
      index: '03',
      title: tr('Comunidad estructurada sin spam', 'Structured, spam-free community'),
      description: tr(
        'Intercambios 1 a 1 seleccionando tus apps, encuestas breves y convocatorias con cuota limitada.',
        'Structured 1-on-1 swaps, quick polls, and quota-limited tester calls.'
      ),
      metric: tr('Cero ruido', 'Zero noise'),
    },
    {
      index: '04',
      title: tr('Doble candado de entrada', 'Two-step welcome unlock'),
      description: tr(
        'Recibes +5 créditos al crear tu perfil; tu primera prueba aprobada libera +10 créditos y habilita publicar apps.',
        'Get +5 credits when completing your profile; your first approved test unlocks +10 credits and app publishing.'
      ),
      metric: '+5 / +10 cr',
    },
  ];

  const meritRules = [
    {label: tr('Bono al completar tu perfil', 'Profile completion bonus'), value: '+5 cr'},
    {label: tr('Bono al aprobar tu 1ª prueba real', 'First approved test bonus'), value: '+10 cr'},
    {label: tr('Reserva exclusiva por cupo', 'Exclusive slot reservation'), value: '60 min'},
    {label: tr('Auto-aprobación en custodia', 'Automatic custody approval'), value: '48 h'},
  ];

  const priorityBenefits = [
    tr(
      'Aparición fija en los primeros lugares del directorio mientras tu campaña esté activa.',
      'Pinned placement at the top of the directory while your campaign is active.'
    ),
    tr(
      'Mayor velocidad de llenado de cupos para betas cerradas o lanzamientos con fecha límite.',
      'Faster slot completion for closed betas or deadline-driven launches.'
    ),
    tr(
      'Reembolso automático de créditos por cupos libres si decides pausar o cerrar antes.',
      'Automatic credit refund for unused slots if you pause or close early.'
    ),
  ];

  return (
    <>
      {/* Interactive Product Showcases — asymmetric spotlight stages */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <Reveal variant="rise">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10">
            <div className="space-y-2 max-w-xl">
              <p className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                {tr('Arquitectura de pruebas', 'Testing architecture')}
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.035em] text-[var(--text-primary)] leading-[1.08]">
                {tr('Diseñado para probar rápido y con rigor', 'Built for fast, rigorous testing')}
              </h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)] max-w-sm leading-relaxed">
              {tr(
                'Explora cómo cada intercambio, crédito y captura funciona en tiempo real antes de crear tu cuenta.',
                'Interact with how swaps, escrowed credits, and verified screenshots work before creating an account.'
              )}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* STAGE 1: Interactive 1-on-1 Swap Flow (7 cols) */}
          <Reveal delay={60} variant="rise" className="md:col-span-7 flex">
            <SpotlightSurface className="w-full p-6 sm:p-8 flex flex-col justify-between gap-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 max-w-md">
                  <span className="font-mono text-[11px] font-medium text-[var(--accent-primary)]">
                    01 · {tr('Intercambio bilateral', 'Bilateral swap')}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                    {tr('Intercambio de pruebas 1 a 1', '1-on-1 test swaps')}
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    {tr(
                      'Conecta directamente con otro creador, intercambia enlaces HTTPS y evalúa el flujo real de ambas apps sin perder tiempo.',
                      'Match directly with another maker, trade HTTPS links, and evaluate both apps thoroughly without wasting time.'
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSwapStep((prev) => ((prev + 1) % 3) as 0 | 1 | 2)}
                  className="h-8 px-3 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--accent-tint)] text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <span>
                    {swapStep === 2
                      ? tr('Reiniciar flujo', 'Replay flow')
                      : tr('Simular avance', 'Step forward')}
                  </span>
                  {swapStep === 2 ? (
                    <RotateCcw className="w-3 h-3" />
                  ) : (
                    <ArrowRight className="w-3 h-3" />
                  )}
                </button>
              </div>

              {/* Architectural bilateral visual stage */}
              <div className="relative rounded-xl stage-dot-grid border border-[var(--border-hairline)]/80 bg-[var(--bg-canvas)]/70 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    key={swapStep}
                    className={`font-medium animate-tab-enter ${
                      swapStep === 2
                        ? 'text-[var(--status-ok)]'
                        : 'text-[var(--accent-primary)]'
                    }`}
                  >
                    {currentSwap.label}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--text-muted)]">
                    {currentSwap.progress} · 0 cr
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-2">
                  {/* Left maker node */}
                  <div className="flex items-center gap-3 min-w-0">
                    <ModularAvatar config={AVATAR_PRESETS[1].config} size={40} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        Vela Focus
                      </p>
                      <p className="text-[11px] font-mono text-[var(--text-muted)]">
                        Web/PWA ·{' '}
                        <span
                          className={
                            swapStep >= 1
                              ? swapStep === 2
                                ? 'text-[var(--status-ok)]'
                                : 'text-[var(--accent-primary)]'
                              : 'text-[var(--text-muted)]'
                          }
                        >
                          {currentSwap.leftStatus}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Animated SVG bidirectional stream */}
                  <div className="flex items-center justify-center py-1 sm:px-2" aria-hidden="true">
                    <svg width="88" height="28" viewBox="0 0 88 28" fill="none" className="overflow-visible">
                      <path
                        d="M4 9H84"
                        stroke="var(--border-hairline)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M4 9H84"
                        stroke={swapStep === 2 ? 'var(--status-ok)' : 'var(--accent-primary)'}
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeDasharray="6 6"
                        className="animate-dash-right"
                      />
                      <path
                        d="M78 4.5L84 9L78 13.5"
                        stroke={swapStep === 2 ? 'var(--status-ok)' : 'var(--accent-primary)'}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M84 19H4"
                        stroke="var(--border-hairline)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M84 19H4"
                        stroke={swapStep === 2 ? 'var(--status-ok)' : 'var(--accent-primary)'}
                        strokeWidth="1.75"
                        strokeOpacity={swapStep >= 1 ? 1 : 0.45}
                        strokeLinecap="round"
                        strokeDasharray="6 6"
                        className="animate-dash-left"
                      />
                      <path
                        d="M10 14.5L4 19L10 23.5"
                        stroke={swapStep === 2 ? 'var(--status-ok)' : 'var(--accent-primary)'}
                        strokeOpacity={swapStep >= 1 ? 1 : 0.45}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  {/* Right maker node */}
                  <div className="flex items-center sm:justify-end gap-3 min-w-0">
                    <ModularAvatar
                      config={AVATAR_PRESETS[0].config}
                      size={40}
                      className="sm:order-2"
                    />
                    <div className="min-w-0 sm:text-right sm:order-1">
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        PulseFit Beta
                      </p>
                      <p className="text-[11px] font-mono text-[var(--text-muted)]">
                        iOS ·{' '}
                        <span
                          className={
                            swapStep === 2
                              ? 'text-[var(--status-ok)]'
                              : swapStep === 1
                                ? 'text-[var(--status-warn)]'
                                : 'text-[var(--text-muted)]'
                          }
                        >
                          {currentSwap.rightStatus}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </SpotlightSurface>
          </Reveal>

          {/* STAGE 2: Interactive Credit Custody Vault (5 cols) */}
          <Reveal delay={140} variant="rise" className="md:col-span-5 flex">
            <SpotlightSurface className="w-full p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <span className="font-mono text-[11px] font-medium text-[var(--accent-primary)]">
                  02 · {tr('Protección automática', 'Automatic custody')}
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                  {tr('Créditos en custodia', 'Credits in custody')}
                </h3>
              </div>

              {/* Dynamic Vault Metric + Animated SVG Ring */}
              <div className="flex items-center justify-between gap-4 py-3 border-y border-[var(--border-hairline)]">
                <div key={custodyIdx} className="space-y-1 min-w-0 animate-tab-enter">
                  <div className="font-mono tabular-nums text-3xl sm:text-4xl font-bold tracking-tight text-[var(--accent-primary)]">
                    {currentCustody.value}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-snug">
                    {currentCustody.caption}
                  </p>
                </div>

                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                  <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
                    <circle
                      cx="32"
                      cy="32"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--border-hairline)"
                      strokeWidth="3"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--accent-primary)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      style={{
                        transition: 'stroke-dashoffset 520ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    />
                  </svg>
                  <ShieldCheck className="w-5 h-5 text-[var(--accent-primary)] absolute" />
                </div>
              </div>

              {/* Interactive milestone selectors */}
              <div className="space-y-1">
                {custodyMilestones.map((item, idx) => {
                  const active = idx === custodyIdx;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setCustodyIdx(idx as 0 | 1 | 2)}
                      onMouseEnter={() => setCustodyIdx(idx as 0 | 1 | 2)}
                      className={`w-full px-3 py-2 rounded-lg flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-tint)] text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <span
                        className={`font-mono tabular-nums font-semibold shrink-0 ${
                          active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {item.value}
                      </span>
                    </button>
                  );
                })}
              </div>
            </SpotlightSurface>
          </Reveal>

          {/* STAGE 3: Full-Width Interactive Verified Review Studio (12 cols) */}
          <Reveal delay={90} variant="rise" className="md:col-span-12">
            <SpotlightSurface className="p-0">
              <div
                onMouseEnter={() => setInspectPaused(true)}
                onMouseLeave={() => setInspectPaused(false)}
                className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]"
              >
                {/* Left: Editorial story + Precision Synced Screenshot Inspector */}
                <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-2 max-w-lg">
                    <span className="font-mono text-[11px] font-medium text-[var(--accent-primary)]">
                      03 · {tr('Evidencia visual obligatoria', 'Mandatory visual proof')}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                      {tr('Reseñas con captura verificada', 'Screenshot-backed reviews')}
                    </h3>
                    <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                      {tr(
                        'Cada evaluación incluye una captura real de tu app junto con puntuaciones claras de experiencia, utilidad y estabilidad. Sin comentarios genéricos de paso.',
                        'Every review includes a real screenshot of your app alongside clear UX, utility, and stability scores. Zero drive-by comments.'
                      )}
                    </p>
                  </div>

                  {/* Polished Interactive Miniature App Screenshot + Precision Reticle */}
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden shadow-xs">
                    {/* Browser chrome */}
                    <div className="px-3.5 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                          <span className="w-2 h-2 rounded-full bg-[var(--border-hairline)]" />
                          <span className="w-2 h-2 rounded-full bg-[var(--border-hairline)]" />
                          <span className="w-2 h-2 rounded-full bg-[var(--border-hairline)]" />
                        </div>
                        <div className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[var(--text-muted)] truncate">
                          <Lock className="w-2.5 h-2.5 text-[var(--status-ok)] shrink-0" />
                          <span className="truncate">vela-focus.app/session</span>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] font-medium text-[var(--accent-primary)] shrink-0">
                        WebP · 42 KB
                      </span>
                    </div>

                    {/* Fixed-geometry app preview canvas for dead-accurate reticle snapping */}
                    <div className="relative h-[226px] p-3 grid grid-rows-[42px_104px_36px] gap-2.5 stage-dot-grid select-none">
                      {/* Zone 1: UX — Header & navigation hierarchy */}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveInspect('ux');
                          setInspectPaused(true);
                        }}
                        aria-label={inspectZones.ux.label}
                        className={`w-full h-full px-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors duration-200 cursor-pointer ${
                          activeInspect === 'ux'
                            ? 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                            : 'bg-[var(--bg-surface)]/85 border-[var(--border-hairline)]/80 hover:bg-[var(--bg-surface)]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            V
                          </span>
                          <span className="text-[11.5px] font-semibold text-[var(--text-primary)] truncate">
                            {tr('Enfoque diario', 'Daily focus')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 text-[10px] font-medium shrink-0">
                          <span className="text-[var(--text-primary)]">
                            {tr('Hoy', 'Today')}
                          </span>
                          <span className="text-[var(--text-muted)] hidden sm:inline">
                            {tr('Historial', 'History')}
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-[var(--accent-primary)]">
                            3/4
                          </span>
                        </div>
                      </button>

                      {/* Zone 2: Utility — Core focus timer & side checklist */}
                      <div className="grid grid-cols-[58%_1fr] gap-2.5 min-h-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveInspect('utility');
                            setInspectPaused(true);
                          }}
                          aria-label={inspectZones.utility.label}
                          className={`h-full p-3 rounded-lg border text-left flex flex-col justify-between transition-colors duration-200 cursor-pointer ${
                            activeInspect === 'utility'
                              ? 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                              : 'bg-[var(--bg-surface)]/85 border-[var(--border-hairline)]/80 hover:bg-[var(--bg-surface)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-medium text-[var(--text-muted)] truncate">
                              {tr('Sesión activa', 'Active session')}
                            </span>
                            <span className="font-mono text-[9.5px] text-[var(--accent-primary)] shrink-0">
                              #04
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)] leading-none">
                              25:00
                            </span>
                            <span className="h-6 px-2 rounded-md bg-[var(--accent-primary)] text-white text-[10px] font-semibold inline-flex items-center gap-1 shrink-0">
                              <Play className="w-2.5 h-2.5 fill-current" />
                              <span>{tr('Iniciar', 'Start')}</span>
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                            <div className="h-full w-3/4 rounded-full bg-[var(--accent-primary)]" />
                          </div>
                        </button>

                        {/* Context checklist beside timer */}
                        <div className="h-full p-2.5 rounded-lg border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)]/75 flex flex-col justify-between overflow-hidden">
                          <span className="text-[9.5px] font-mono text-[var(--text-muted)] truncate">
                            {tr('Cola de hoy', 'Today queue')}
                          </span>
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                              <Check className="w-2.5 h-2.5 text-[var(--status-ok)] shrink-0" />
                              <span className="truncate line-through">Onboarding</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-primary)] font-medium">
                              <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] shrink-0" />
                              <span className="truncate">
                                {tr('Flujo pago', 'Checkout')}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                              <span className="w-2 h-2 rounded-full border border-[var(--border-hairline)] shrink-0" />
                              <span className="truncate">PWA offline</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Zone 3: Stability — Runtime & sync footer */}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveInspect('stability');
                          setInspectPaused(true);
                        }}
                        aria-label={inspectZones.stability.label}
                        className={`w-full h-full px-3 rounded-lg border text-left flex items-center justify-between gap-2 text-[10px] font-mono transition-colors duration-200 cursor-pointer ${
                          activeInspect === 'stability'
                            ? 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                            : 'bg-[var(--bg-surface)]/85 border-[var(--border-hairline)]/80 hover:bg-[var(--bg-surface)]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 text-[var(--status-ok)] truncate">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-ok)] shrink-0" />
                          <span className="truncate">
                            {tr('Sincronizado · 0 errores', 'Synced · 0 errors')}
                          </span>
                        </span>
                        <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                          PWA · 48ms
                        </span>
                      </button>

                      {/* Precision autofocus inspection reticle */}
                      <div
                        aria-hidden="true"
                        style={RETICLE_GEOMETRY[activeInspect]}
                        className="pointer-events-none absolute z-20 rounded-[10px] border-[1.5px] border-[var(--accent-primary)] bg-[var(--accent-primary)]/[0.05] dark:bg-[var(--accent-primary)]/[0.11] shadow-[0_0_0_1px_rgba(37,99,235,0.12),0_10px_24px_-10px_rgba(37,99,235,0.4)] transition-[top,left,width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      >
                        {/* Corner L-brackets */}
                        <span className="absolute -top-[2px] -left-[2px] w-2.5 h-2.5 border-t-2 border-l-2 border-[var(--accent-primary)] rounded-tl-[3px]" />
                        <span className="absolute -top-[2px] -right-[2px] w-2.5 h-2.5 border-t-2 border-r-2 border-[var(--accent-primary)] rounded-tr-[3px]" />
                        <span className="absolute -bottom-[2px] -left-[2px] w-2.5 h-2.5 border-b-2 border-l-2 border-[var(--accent-primary)] rounded-bl-[3px]" />
                        <span className="absolute -bottom-[2px] -right-[2px] w-2.5 h-2.5 border-b-2 border-r-2 border-[var(--accent-primary)] rounded-br-[3px]" />

                        {/* Inner clipped scan beam */}
                        <div className="absolute inset-0 overflow-hidden rounded-[8px]">
                          <div className="animate-reticle-scan absolute inset-x-0 top-0 h-full">
                            <div className="h-px w-full bg-gradient-to-r from-transparent via-[var(--accent-primary)] to-transparent opacity-80" />
                            <div className="h-4 w-full bg-gradient-to-b from-[var(--accent-primary)]/18 to-transparent" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Docked Inspector Readout & Zone Switcher */}
                    <div className="px-3.5 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div
                        key={activeInspect}
                        className="flex items-center gap-2 min-w-0 animate-tab-enter"
                      >
                        <span className="font-mono text-[10px] font-semibold text-[var(--accent-primary)] shrink-0">
                          {currentInspect.code}
                        </span>
                        <span className="font-medium text-[var(--text-primary)] truncate">
                          {currentInspect.detail}
                        </span>
                        {currentInspectScore !== null && (
                          <span className="font-mono text-[10px] font-semibold tabular-nums text-[var(--status-ok)] shrink-0">
                            · {currentInspectScore}/5
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0" role="tablist" aria-label={tr('Zonas inspeccionadas', 'Inspected zones')}>
                        {INSPECT_ORDER.map((zoneKey) => {
                          const isZoneActive = activeInspect === zoneKey;
                          return (
                            <button
                              key={zoneKey}
                              type="button"
                              role="tab"
                              aria-selected={isZoneActive}
                              onClick={() => {
                                setActiveInspect(zoneKey);
                                setInspectPaused(true);
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                                isZoneActive
                                  ? 'bg-[var(--accent-tint)] text-[var(--accent-primary)]'
                                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {inspectZones[zoneKey].short}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Tactile Interactive Scoring Bench (synced with reticle) */}
                <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-5 bg-[var(--bg-canvas)]/35">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {tr('Simula una calificación real', 'Try a live review rating')}
                      </span>
                      <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5">
                        {allRated
                          ? tr('Promedio calculado al instante.', 'Average calculated instantly.')
                          : tr(
                              'Pasa el cursor o marca del 1 al 5 para enfocar cada zona.',
                              'Hover or rate 1 to 5 to focus each region on the screenshot.'
                            )}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        key={previewAverage ?? 'empty'}
                        className="inline-flex items-baseline gap-1 font-mono tabular-nums animate-tab-enter"
                      >
                        <Star
                          className={`w-4 h-4 self-center mr-0.5 transition-colors ${
                            previewAverage
                              ? 'text-[var(--accent-primary)] fill-[var(--accent-primary)]'
                              : 'text-[var(--text-muted)] opacity-45'
                          }`}
                        />
                        <span
                          className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                            previewAverage
                              ? 'text-[var(--accent-primary)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {previewAverage ? `${previewAverage}` : '—'}
                        </span>
                        <span className="text-sm font-medium text-[var(--text-muted)]">/5</span>
                      </div>
                      {previewAverage && (
                        <div className="text-[10.5px] font-medium text-[var(--accent-primary)]">
                          {getScoreDescriptor(Number(previewAverage), lang)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {INSPECT_ORDER.map((metricKey) => {
                      const metric = inspectZones[metricKey];
                      return (
                        <RatingMetricInput
                          key={metricKey}
                          compact
                          code={metric.code}
                          label={metric.label}
                          value={previewScores[metricKey]}
                          highlighted={activeInspect === metricKey}
                          onFocusRow={() => {
                            setActiveInspect(metricKey);
                            setInspectPaused(true);
                          }}
                          onChange={(n) => {
                            setActiveInspect(metricKey);
                            setInspectPaused(true);
                            setPreviewScores((prev) => ({...prev, [metricKey]: n}));
                          }}
                        />
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)] text-xs">
                    {allRated ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--status-ok)] animate-tab-enter">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        {tr('Evaluación lista para envío con captura', 'Review ready with screenshot')}
                      </span>
                    ) : (
                      <span className="text-[var(--text-muted)]">
                        {tr(
                          'Sin puntuaciones premarcadas: cada nota es genuina.',
                          'Zero pre-selected defaults: every rating is genuine.'
                        )}
                      </span>
                    )}

                    {ratedValues.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setPreviewScores({ux: null, utility: null, stability: null})}
                        className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        {tr('Limpiar', 'Reset')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </SpotlightSurface>
          </Reveal>
        </div>
      </section>

      {/* Protocol Rules Section with editorial hover elevation */}
      <section id="como-funciona" className="cv-auto max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <Reveal variant="rise">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-7">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)]">
              {tr('Cómo funciona el protocolo', 'How the protocol works')}
            </h2>
            <p className="text-[13px] text-[var(--text-muted)]">
              {tr(
                'Cuatro reglas simples para mantener pruebas honestas y verificables.',
                'Four simple rules to keep every review honest and verifiable.'
              )}
            </p>
          </div>
        </Reveal>

        <div className="border-t border-b border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
          {protocolRows.map((row, idx) => (
            <Reveal key={row.index} delay={idx * 55} variant="up">
              <div className="group py-5 sm:py-6 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline hover:bg-[var(--bg-subtle)]/55 transition-all duration-200 sm:px-4 sm:-mx-4 rounded-xl">
                <span className="md:col-span-1 font-mono text-xs font-semibold text-[var(--accent-primary)] transition-transform duration-200 group-hover:translate-x-1">
                  {row.index}
                </span>
                <h3 className="md:col-span-4 text-sm sm:text-[15px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                  {row.title}
                </h3>
                <p className="md:col-span-5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {row.description}
                </p>
                <span className="md:col-span-2 md:text-right font-mono text-xs text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
                  {row.metric}
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Open Merit vs Priority Split */}
      <section id="prioridad" className="cv-auto max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 overflow-x-clip">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-0 lg:divide-x lg:divide-[var(--border-hairline)]">
          <Reveal variant="left" className="lg:col-span-6 lg:pr-12 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-mono font-medium text-[var(--accent-primary)]">
                {tr('Base abierta', 'Open merit base')}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)]">
                {tr('Gana créditos probando apps', 'Earn credits by testing apps')}
              </h2>
              <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                {tr(
                  'Participar y financiar tus pruebas mediante intercambio de feedback es gratis. Cada entrega aprobada suma créditos y experiencia a tu perfil.',
                  'Joining and funding tests through peer feedback is free. Every approved review adds credits and XP to your profile.'
                )}
              </p>
            </div>

            <dl className="border-t border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
              {meritRules.map((rule) => (
                <div key={rule.label} className="py-3.5 flex items-center justify-between gap-4">
                  <dt className="text-[13px] text-[var(--text-secondary)]">{rule.label}</dt>
                  <dd className="font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                    {rule.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal
            variant="right"
            delay={100}
            className="lg:col-span-6 lg:pl-12 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-2">
              <p className="text-xs font-mono text-[var(--text-muted)]">
                {tr('Prioridad opcional · Próximamente', 'Optional priority · Coming soon')}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)]">
                {tr('Destaca tu app en primer lugar', 'Pin your app at the top')}
              </h2>
              <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                {tr(
                  'Cuando necesites validar un lanzamiento rápido sin esperar turno, podrás activar un impulso de prioridad para fijar tu app al inicio del directorio.',
                  'When you need fast launch validation without waiting in line, you will be able to boost your app to the top of the directory.'
                )}
              </p>
            </div>

            <ul className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
              {priorityBenefits.map((text) => (
                <li
                  key={text}
                  className="text-[13px] leading-relaxed text-[var(--text-secondary)] flex items-start gap-2.5"
                >
                  <span className="font-mono text-[var(--accent-primary)] mt-0.5">—</span>
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-80 transition-opacity self-start cursor-pointer"
            >
              <span>{tr('Ver cómo se ve el directorio', 'See how the directory looks')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </Reveal>
        </div>
      </section>

      {/* Atmospheric Closing Conversion Band */}
      <section className="relative overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-[radial-gradient(ellipse_55%_65%_at_50%_100%,rgba(37,99,235,0.08),transparent_75%)] dark:bg-[radial-gradient(ellipse_55%_65%_at_50%_100%,rgba(59,130,246,0.16),transparent_75%)]"
        />
        <Reveal variant="rise">
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)]">
                {tr(
                  'Entra con Google y configura tu perfil en segundos.',
                  'Sign in with Google and set up your profile in seconds.'
                )}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                {tr(
                  'Solo necesitas tu @handle y tu avatar para empezar a probar o publicar.',
                  'All you need is your @handle and avatar to start testing or publishing.'
                )}
              </p>
            </div>
            <GoogleSignInButton
              loading={authLoading}
              onClick={() => void signInWithGoogle()}
              label={tr('Continuar con Google', 'Continue with Google')}
            />
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-8 text-xs text-[var(--text-muted)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <BrandLogo size="sm" />
            <span>
              ·{' '}
              {tr(
                'Pruebas de software entre creadores independientes',
                'Peer software testing for indie makers'
              )}
            </span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {tr('Vista previa', 'Preview')}
            </button>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {tr('Continuar con Google', 'Continue with Google')}
            </button>
          </div>
        </div>
      </footer>
    </>
  );
};
