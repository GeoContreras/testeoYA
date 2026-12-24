import React, {useEffect, useRef, useState} from 'react';
import {AlertCircle, Check, ExternalLink, RotateCcw, Star} from 'lucide-react';
import type {AppCampaign, TestSubmission} from '../../types';
import {computeOverallScore} from '../../utils/rankings';
import {
  clearReviewDraft,
  hasDraftContent,
  loadReviewDraft,
  saveReviewDraft,
} from '../../utils/reviewDrafts';
import type {CompressedImageResult} from '../../utils/imageCompressor';
import {useApp} from '../../context/AppContext';
import {RatingMetricInput, getScoreDescriptor} from '../../components/ui/RatingMetricInput';
import {WebpScreenshotPicker} from './WebpScreenshotPicker';

interface SubmitTestFormProps {
  submission: TestSubmission;
  app: AppCampaign;
  onDraftStateChange?: (hasDraft: boolean) => void;
}

export const SubmitTestForm: React.FC<SubmitTestFormProps> = ({
  submission,
  app,
  onDraftStateChange,
}) => {
  const {submitTest, cancelReservation, requestExternalOpen, lang, tr} = useApp();
  const [initialDraft] = useState(() => loadReviewDraft(submission.id));
  const [scoreUx, setScoreUx] = useState<number | null>(() => initialDraft?.scoreUx ?? null);
  const [scoreUtility, setScoreUtility] = useState<number | null>(
    () => initialDraft?.scoreUtility ?? null
  );
  const [scoreStability, setScoreStability] = useState<number | null>(
    () => initialDraft?.scoreStability ?? null
  );
  const [firstImpression, setFirstImpression] = useState(
    () => initialDraft?.firstImpression ?? ''
  );
  const [whatWorked, setWhatWorked] = useState(() => initialDraft?.whatWorked ?? '');
  const [bugsImprovements, setBugsImprovements] = useState(
    () => initialDraft?.bugsImprovements ?? ''
  );
  const [screenshot, setScreenshot] = useState<CompressedImageResult | null>(null);
  const [restoredFromDraft, setRestoredFromDraft] = useState(() => Boolean(initialDraft));
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(
    () => initialDraft?.updatedAt ?? null
  );
  const [error, setError] = useState<string | null>(null);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      onDraftStateChange?.(Boolean(initialDraft));
      return;
    }

    const payload = {
      scoreUx,
      scoreUtility,
      scoreStability,
      firstImpression,
      whatWorked,
      bugsImprovements,
    };

    const timer = window.setTimeout(() => {
      if (!hasDraftContent(payload)) {
        clearReviewDraft(submission.id);
        setLastSavedAt(null);
        setRestoredFromDraft(false);
        onDraftStateChange?.(false);
        return;
      }
      const saved = saveReviewDraft(submission.id, payload);
      if (saved) {
        setLastSavedAt(saved.updatedAt);
        onDraftStateChange?.(true);
      }
    }, 400);

    return () => window.clearTimeout(timer);
  }, [
    submission.id,
    scoreUx,
    scoreUtility,
    scoreStability,
    firstImpression,
    whatWorked,
    bugsImprovements,
    initialDraft,
    onDraftStateChange,
  ]);

  const handleDiscardDraft = () => {
    clearReviewDraft(submission.id);
    setScoreUx(null);
    setScoreUtility(null);
    setScoreStability(null);
    setFirstImpression('');
    setWhatWorked('');
    setBugsImprovements('');
    setRestoredFromDraft(false);
    setLastSavedAt(null);
    setError(null);
    onDraftStateChange?.(false);
  };

  const formattedSavedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString(lang === 'en' ? 'en-US' : 'es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const allScoresSelected = scoreUx !== null && scoreUtility !== null && scoreStability !== null;
  const avg = allScoresSelected
    ? computeOverallScore(scoreUx, scoreUtility, scoreStability)
    : null;
  const firstLen = firstImpression.trim().length;
  const workedLen = whatWorked.trim().length;
  const bugsLen = bugsImprovements.trim().length;

  const readinessSteps = [
    {id: 'scores', label: tr('Calificaciones', 'Ratings'), done: allScoresSelected},
    {id: 'first', label: tr('Impresión', 'Impression'), done: firstLen >= 10},
    {id: 'worked', label: tr('Qué funcionó', 'What worked'), done: workedLen >= 30},
    {id: 'bugs', label: tr('Mejoras', 'Improvements'), done: bugsLen >= 30},
    {id: 'shot', label: tr('Captura', 'Screenshot'), done: Boolean(screenshot)},
  ];
  const readyCount = readinessSteps.filter((step) => step.done).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (scoreUx === null || scoreUtility === null || scoreStability === null) {
      setError(
        tr(
          'Selecciona una puntuación del 1 al 5 en Diseño / UX, Utilidad y Estabilidad.',
          'Please select a 1–5 rating for Design / UX, Utility, and Stability.'
        )
      );
      return;
    }
    if (!screenshot) {
      setError(
        tr(
          'Adjunta una captura de pantalla como evidencia de tu prueba.',
          'Please attach a screenshot as proof of your test.'
        )
      );
      return;
    }
    try {
      await submitTest(submission.id, {
        scoreUx,
        scoreUtility,
        scoreStability,
        firstImpression,
        whatWorked,
        bugsImprovements,
        screenshotDataUrl: screenshot.dataUrl,
        screenshotSizeBytes: screenshot.sizeBytes,
      });
      clearReviewDraft(submission.id);
      onDraftStateChange?.(false);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleReleaseSlot = () => {
    clearReviewDraft(submission.id);
    onDraftStateChange?.(false);
    void cancelReservation(submission.id);
  };

  const ratedCount = [scoreUx, scoreUtility, scoreStability].filter((v) => v !== null).length;

  const renderCounter = (current: number, min: number) => {
    const met = current >= min;
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums transition-colors ${
          met ? 'text-[var(--accent-primary)] font-semibold' : 'text-[var(--text-muted)]'
        }`}
      >
        {met && <Check className="w-3 h-3" />}
        {current}/{min}
      </span>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-[var(--border-hairline)]">
      {restoredFromDraft && (
        <div className="rounded-xl bg-[var(--accent-tint)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs animate-tab-enter">
          <span className="text-[var(--text-primary)]">
            <strong className="font-semibold text-[var(--accent-primary)]">
              {tr('Borrador restaurado', 'Draft restored')}
            </strong>
            <span className="text-[var(--text-muted)]"> · </span>
            <span className="text-[var(--text-secondary)]">
              {screenshot
                ? tr(
                    'Tus puntuaciones y notas se conservaron automáticamente.',
                    'Your scores and notes were preserved automatically.'
                  )
                : tr(
                    'Recuerda adjuntar tu captura de pantalla antes de enviar.',
                    'Remember to attach your screenshot before submitting.'
                  )}
            </span>
          </span>
          <button
            type="button"
            onClick={handleDiscardDraft}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--status-danger)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            {tr('Descartar borrador', 'Discard draft')}
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[var(--text-secondary)]">
          {tr(
            'Abre la app, pruébala y completa tu evaluación junto con una captura.',
            'Open the app, test it thoroughly, and submit your review with a screenshot.'
          )}
        </span>
        <button
          type="button"
          onClick={() => requestExternalOpen(app.targetUrl, app.name)}
          className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          {tr('Abrir', 'Open')} {app.name}
        </button>
      </div>

      {/* 3 Sub-métricas táctiles + resumen en vivo */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
          <div className="min-w-0">
            <h4 className="text-xs font-semibold text-[var(--text-primary)]">
              {tr('Calificación de la app', 'App rating')}
            </h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              {allScoresSelected
                ? tr(
                    'Promedio automático listo para tu reseña.',
                    'Automatic average ready for your review.'
                  )
                : tr(
                    `Marca del 1 al 5 en cada criterio (${ratedCount}/3 completados).`,
                    `Rate 1 to 5 across each criterion (${ratedCount}/3 completed).`
                  )}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {avg !== null && (
              <span className="text-[11px] font-semibold text-[var(--accent-primary)] animate-tab-enter">
                {getScoreDescriptor(avg, lang)}
              </span>
            )}
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono tabular-nums">
              <Star
                className={`w-3.5 h-3.5 transition-colors ${
                  avg !== null
                    ? 'text-[var(--accent-primary)] fill-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)] opacity-45'
                }`}
              />
              <span
                className={`text-sm font-bold ${
                  avg !== null ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {avg !== null ? avg.toFixed(2) : '—'}
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">/5</span>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <RatingMetricInput
            code="01"
            label={tr('Diseño / UX', 'Design / UX')}
            hint={tr(
              'Claridad visual, contraste y facilidad de navegación',
              'Visual clarity, contrast, and navigation ease'
            )}
            value={scoreUx}
            onChange={setScoreUx}
          />
          <RatingMetricInput
            code="02"
            label={tr('Utilidad real', 'Real utility')}
            hint={tr(
              'Qué tan bien resuelve el objetivo principal de la app',
              'How well it solves the app’s core purpose'
            )}
            value={scoreUtility}
            onChange={setScoreUtility}
          />
          <RatingMetricInput
            code="03"
            label={tr('Estabilidad técnica', 'Technical stability')}
            hint={tr(
              'Velocidad de respuesta y ausencia de errores o bloqueos',
              'Responsiveness and freedom from bugs or crashes'
            )}
            value={scoreStability}
            onChange={setScoreStability}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-[var(--text-secondary)]">
            {tr('Primera impresión (mín. 10 caracteres) *', 'First impression (min 10 chars) *')}
          </label>
          {renderCounter(firstLen, 10)}
        </div>
        <input
          type="text"
          required
          maxLength={220}
          value={firstImpression}
          onChange={(e) => setFirstImpression(e.target.value)}
          placeholder={tr(
            '¿Se entiende qué hace la app en los primeros 10 segundos?',
            'Is it clear what the app does within the first 10 seconds?'
          )}
          className="w-full h-10 px-3.5 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              {tr('Qué funcionó bien (mín. 30 caracteres) *', 'What worked well (min 30 chars) *')}
            </label>
            {renderCounter(workedLen, 30)}
          </div>
          <textarea
            rows={3}
            required
            maxLength={600}
            value={whatWorked}
            onChange={(e) => setWhatWorked(e.target.value)}
            placeholder={tr(
              'Describe el flujo o funcionalidad que mejor experiencia te dio.',
              'Describe the flow or feature that gave you the best experience.'
            )}
            className="w-full p-3 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              {tr('Bugs o mejoras concretas (mín. 30 caracteres) *', 'Bugs or concrete improvements (min 30 chars) *')}
            </label>
            {renderCounter(bugsLen, 30)}
          </div>
          <textarea
            rows={3}
            required
            maxLength={600}
            value={bugsImprovements}
            onChange={(e) => setBugsImprovements(e.target.value)}
            placeholder={tr(
              'Señala errores reproducibles, fricciones de UI o sugerencias accionables.',
              'Point out reproducible bugs, UI friction, or actionable suggestions.'
            )}
            className="w-full p-3 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
        </div>
      </div>

      <WebpScreenshotPicker value={screenshot} onChange={setScreenshot} />

      {/* Checklist compacto en vivo antes de enviar */}
      <div className="rounded-xl bg-[var(--bg-subtle)]/75 px-3.5 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-[var(--text-secondary)]">
            {readyCount === readinessSteps.length
              ? tr('Prueba lista para enviar', 'Test ready to submit')
              : tr('Requisitos de envío', 'Submission checklist')}
          </span>
          <div className="flex items-center gap-2 font-mono tabular-nums">
            {formattedSavedTime && (
              <>
                <span className="text-[var(--text-muted)]">
                  {tr(`Borrador ${formattedSavedTime}`, `Draft ${formattedSavedTime}`)}
                </span>
                <span className="text-[var(--border-hairline)]" aria-hidden="true">
                  ·
                </span>
              </>
            )}
            <span
              className={`font-semibold ${
                readyCount === readinessSteps.length
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {readyCount}/{readinessSteps.length}
            </span>
          </div>
        </div>
        <div className="h-1 w-full rounded-full bg-[var(--border-hairline)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{width: `${(readyCount / readinessSteps.length) * 100}%`}}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          {readinessSteps.map((step) => (
            <span
              key={step.id}
              className={`inline-flex items-center gap-1 text-[11px] transition-colors ${
                step.done ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded-full inline-flex items-center justify-center transition-colors ${
                  step.done
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                }`}
              >
                {step.done && <Check className="w-2.5 h-2.5" />}
              </span>
              <span>{step.label}</span>
            </span>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 text-xs text-[var(--status-danger)]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReleaseSlot}
            className="h-9 px-3 text-xs text-[var(--text-muted)] hover:text-[var(--status-danger)] transition-colors cursor-pointer"
          >
            {tr('Liberar cupo', 'Release slot')}
          </button>
          {formattedSavedTime && !restoredFromDraft && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="h-9 px-2 inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              {tr('Limpiar borrador', 'Clear draft')}
            </button>
          )}
        </div>
        <button
          type="submit"
          className="h-9 px-4 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
        >
          {tr(
            `Enviar prueba (+${submission.rewardLocked} cr al aprobar)`,
            `Submit test (+${submission.rewardLocked} cr on approval)`
          )}
        </button>
      </div>
    </form>
  );
};
