import React, {useMemo, useState} from 'react';
import {AlertCircle, Check, Plus} from 'lucide-react';
import type {CommunityCreatableKind} from '../../types';
import {useApp} from '../../context/AppContext';
import {ModalShell} from '../../components/ui/ModalShell';
import {AppLogo} from '../../components/common/AppLogo';

interface CommunityActionModalProps {
  kind: CommunityCreatableKind;
  onClose: () => void;
}

const SWAP_PRESETS_ES = [
  'Intercambio 1 a 1 · Revisión completa de UX y flujo principal',
  'Intercambio 1 a 1 · Detectar bugs y fricciones en versión actual',
  'Intercambio 1 a 1 · Validar onboarding y primera impresión',
  'Intercambio 1 a 1 · Probar experiencia móvil y rendimiento',
];

const SWAP_PRESETS_EN = [
  '1-on-1 Swap · Full UX & core flow review',
  '1-on-1 Swap · Catch bugs and friction in current build',
  '1-on-1 Swap · Validate onboarding and first impression',
  '1-on-1 Swap · Test mobile experience and performance',
];

const CALL_PRESETS_ES = [
  'Cupos abiertos: buscamos pruebas reales con foco en UX',
  'Nueva actualización lista: validar estabilidad y posibles errores',
  'Evaluación rápida de primera impresión y claridad de uso',
  'Últimos cupos disponibles con recompensa activa en el directorio',
];

const CALL_PRESETS_EN = [
  'Open slots: looking for real UX-focused testing',
  'New release ready: validate stability and edge-case bugs',
  'Quick first-impression and usability clarity review',
  'Last available slots with active directory reward',
];

const POLL_TEMPLATES_ES: {label: string; question: string; options: string[]}[] = [
  {
    label: 'Prioridad de mejora',
    question: '¿Qué mejorarías primero en una app beta indie?',
    options: ['Velocidad y estabilidad', 'Diseño y claridad UX', 'Onboarding guiado'],
  },
  {
    label: 'Modo de prueba',
    question: '¿Desde qué dispositivo pruebas más apps en TesteoYA?',
    options: ['Escritorio / Web', 'Móvil / PWA', 'Ambos por igual'],
  },
];

const POLL_TEMPLATES_EN: {label: string; question: string; options: string[]}[] = [
  {
    label: 'Top priority',
    question: 'What would you improve first in an indie beta app?',
    options: ['Speed and stability', 'UX clarity and design', 'Guided onboarding'],
  },
  {
    label: 'Testing device',
    question: 'Which device do you test apps on most in TesteoYA?',
    options: ['Desktop / Web', 'Mobile / PWA', 'Both equally'],
  },
];

export const CommunityActionModal: React.FC<CommunityActionModalProps> = ({kind, onClose}) => {
  const {store, currentUser, createSwapPost, createCallPost, createPollPost, navigate, lang, tr} =
    useApp();
  const pollTemplates = lang === 'es' ? POLL_TEMPLATES_ES : POLL_TEMPLATES_EN;
  const [selectedAppId, setSelectedAppId] = useState('');
  const [presetIdx, setPresetIdx] = useState(0);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [error, setError] = useState<string | null>(null);

  const modalTitle: Record<CommunityCreatableKind, string> = {
    swap_1on1: tr('Proponer intercambio 1 a 1 (0 cr · 48h)', 'Propose 1-on-1 swap (0 cr · 48h)'),
    call_for_testers: tr('Publicar convocatoria de testers', 'Post a call for testers'),
    poll: tr('Crear encuesta rápida (cierre en 72h)', 'Create quick poll (closes in 72h)'),
  };

  const myApps = useMemo(() => {
    if (!currentUser) return [];
    const own = store.apps.filter((a) => a.creatorId === currentUser.id && a.status !== 'removed');
    if (kind === 'call_for_testers') {
      return own.filter(
        (a) => a.status === 'active' && a.slotsTotal - a.slotsReserved - a.slotsCompleted > 0
      );
    }
    return own;
  }, [store.apps, currentUser, kind]);

  const effectiveAppId = myApps.some((a) => a.id === selectedAppId)
    ? selectedAppId
    : (myApps[0]?.id ?? '');

  const presets =
    kind === 'swap_1on1'
      ? lang === 'es'
        ? SWAP_PRESETS_ES
        : SWAP_PRESETS_EN
      : lang === 'es'
        ? CALL_PRESETS_ES
        : CALL_PRESETS_EN;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (kind === 'swap_1on1') {
        await createSwapPost(effectiveAppId, presets[presetIdx] ?? presets[0]);
      } else if (kind === 'call_for_testers') {
        await createCallPost(effectiveAppId, presets[presetIdx] ?? presets[0]);
      } else {
        await createPollPost(question, options);
      }
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <ModalShell title={modalTitle[kind]} onClose={onClose} maxWidthClass="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {kind === 'poll' ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[var(--text-muted)] mr-1">
                {tr('Plantillas:', 'Templates:')}
              </span>
              {pollTemplates.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setQuestion(tpl.question);
                    setOptions([...tpl.options]);
                  }}
                  className="h-7 px-2.5 text-[11px] rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-[0.98] transition-all cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {tr('Pregunta concreta (máx. 120 caracteres)', 'Clear question (max 120 characters)')}
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={pollTemplates[0].question}
                className="w-full h-9 px-3 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-brand)]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                {tr('Opciones de respuesta (2 a 3)', 'Answer options (2 to 3)')}
              </span>
              {options.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  required
                  maxLength={60}
                  value={opt}
                  onChange={(e) =>
                    setOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={
                    pollTemplates[0].options[idx] ?? `${tr('Opción', 'Option')} ${idx + 1}`
                  }
                  className="w-full h-9 px-3 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-brand)]"
                />
              ))}
              {options.length < 3 && (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => [...prev, ''])}
                  className="h-8 px-3 inline-flex items-center gap-1 text-xs rounded-md border border-dashed border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {tr('Añadir 3ª opción', 'Add 3rd option')}
                </button>
              )}
            </div>
          </>
        ) : myApps.length === 0 ? (
          <div className="py-3 space-y-3 text-xs text-[var(--text-secondary)]">
            <p>
              {kind === 'call_for_testers'
                ? tr(
                    'No tienes campañas activas con cupos libres para promocionar en este momento.',
                    'You have no active campaigns with open slots to promote right now.'
                  )
                : tr(
                    'Necesitas tener al menos una app publicada para proponer un intercambio 1 a 1.',
                    'You need at least one published app to propose a 1-on-1 swap.'
                  )}
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/publish');
              }}
              className="h-8 px-3.5 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] active:scale-[0.98] transition-all cursor-pointer"
            >
              {tr('Publicar una app', 'Publish an app')}
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                {tr('1. Selecciona tu aplicación', '1. Select your application')}
              </span>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {myApps.map((app) => {
                  const selected = effectiveAppId === app.id;
                  const freeSlots = Math.max(0, app.slotsTotal - app.slotsReserved - app.slotsCompleted);
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setSelectedAppId(app.id)}
                      className={`w-full p-2.5 rounded-lg border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--accent-brand)] bg-[var(--bg-subtle)]/60'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-muted)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AppLogo name={app.name} targetUrl={app.targetUrl} logoUrl={app.logoUrl} size={28} />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {app.name}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                            +{app.rewardPerTest} cr · {freeSlots} {tr('cupos libres', 'open slots')}
                          </div>
                        </div>
                      </div>
                      {selected && <Check className="w-4 h-4 text-[var(--accent-brand)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                {tr(
                  '2. Elige el enfoque de prueba (sin texto libre anti-spam)',
                  '2. Choose testing focus (anti-spam presets)'
                )}
              </span>
              <div className="space-y-1.5">
                {presets.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPresetIdx(idx)}
                    className={`w-full px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                      presetIdx === idx
                        ? 'border-[var(--accent-brand)] bg-[var(--bg-subtle)]/60 text-[var(--text-primary)] font-medium'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {error && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--status-danger)]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {(kind === 'poll' || myApps.length > 0) && (
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {tr('Cancelar', 'Cancel')}
            </button>
            <button
              type="submit"
              className="h-9 px-4 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
            >
              {tr('Publicar en el canal', 'Post to channel')}
            </button>
          </div>
        )}
      </form>
    </ModalShell>
  );
};
