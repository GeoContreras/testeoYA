import React, {useState} from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  MessageSquareMore,
  Wrench,
} from 'lucide-react';
import type {AppCampaign, Profile, TestSubmission} from '../../types';
import {formatCountdownMs} from '../../utils/timers';
import {useApp} from '../../context/AppContext';
import {PodiumMedal} from '../../components/ui/PodiumMedal';
import {ReviewScoreBadge} from '../../components/ui/RatingMetricInput';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';

interface IncomingReviewCardProps {
  submission: TestSubmission;
  app: AppCampaign;
  tester: Profile | undefined;
}

export const IncomingReviewCard: React.FC<IncomingReviewCardProps> = ({
  submission,
  app,
  tester,
}) => {
  const {approveTest, requestClarification, openDispute, navigate, tr} = useApp();
  const [mode, setMode] = useState<'none' | 'clarify' | 'dispute'>('none');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const deadlineIso =
    submission.status === 'clarification_requested'
      ? submission.clarificationDeadlineAt
      : submission.reviewDeadlineAt;
  const remainingMs = deadlineIso ? new Date(deadlineIso).getTime() - Date.now() : 0;

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (mode === 'clarify') {
        await requestClarification(submission.id, note);
      } else if (mode === 'dispute') {
        await openDispute(submission.id, note);
      }
      setMode('none');
      setNote('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const feedbackBlocks = [
    {
      key: 'impression',
      label: tr('Primera impresión', 'First impression'),
      body: submission.firstImpression,
      icon: Eye,
      accentClass: 'text-[var(--accent-primary)]',
      barClass: 'bg-[var(--accent-primary)]/70',
    },
    {
      key: 'worked',
      label: tr('Qué funcionó bien', 'What worked well'),
      body: submission.whatWorked,
      icon: CheckCircle2,
      accentClass: 'text-[var(--status-ok)]',
      barClass: 'bg-[var(--status-ok)]/75',
    },
    {
      key: 'bugs',
      label: tr('Bugs o mejoras', 'Bugs or improvements'),
      body: submission.bugsImprovements,
      icon: Wrench,
      accentClass: 'text-[var(--status-warn)]',
      barClass: 'bg-[var(--status-warn)]/75',
    },
  ];

  const hasScreenshot = Boolean(submission.screenshotDataUrl);

  return (
    <article className="bento-surface rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3.5">
        <div className="flex items-center gap-3 min-w-0">
          {tester && <ModularAvatar config={tester.avatarConfig} size={40} />}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-sm">
              <button
                type="button"
                onClick={() => tester && navigate(`/@${tester.handle}`)}
                className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)] hover:underline cursor-pointer"
              >
                <span>@{tester?.handle ?? 'tester'}</span>
                <PodiumMedal rank={tester?.weeklyRankBadge} size={15} />
              </button>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-secondary)] truncate">{app.name}</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums mt-1">
              <span className="inline-flex items-center gap-1 text-[var(--status-warn)]">
                <Clock className="w-3.5 h-3.5" />
                {submission.status === 'clarification_requested'
                  ? tr(
                      `Aclaración (${formatCountdownMs(remainingMs)})`,
                      `Clarification (${formatCountdownMs(remainingMs)})`
                    )
                  : tr(
                      `Auto-aprueba en ${formatCountdownMs(remainingMs)}`,
                      `Auto-approves in ${formatCountdownMs(remainingMs)}`
                    )}
              </span>
              <span className="text-[var(--border-hairline)]" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-[var(--accent-brand)]">
                {submission.rewardLocked} cr
              </span>
            </div>
          </div>
        </div>

        <div className="self-start md:self-auto">
          <ReviewScoreBadge
            scoreUx={submission.scoreUx}
            scoreUtility={submission.scoreUtility}
            scoreStability={submission.scoreStability}
            overallScore={submission.overallScore}
            compact
          />
        </div>
      </div>

      <div
        className={`pt-4 border-t border-[var(--border-hairline)] ${
          hasScreenshot
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch'
            : 'grid grid-cols-1 md:grid-cols-3 gap-3'
        }`}
      >
        <div className={hasScreenshot ? 'lg:col-span-7 flex flex-col gap-3 min-w-0' : 'contents'}>
          {feedbackBlocks.map((block) => {
            const Icon = block.icon;
            return (
              <div
                key={block.key}
                className="relative rounded-xl border border-[var(--border-hairline)]/80 bg-[var(--bg-canvas)]/65 pl-4 pr-3.5 py-3 overflow-hidden"
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-2.5 bottom-2.5 w-[2.5px] rounded-r-full ${block.barClass}`}
                />
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${block.accentClass}`} />
                  <span>{block.label}</span>
                </div>
                <p className="text-[13px] text-[var(--text-primary)] leading-relaxed break-words">
                  {block.body}
                </p>
              </div>
            );
          })}
        </div>

        {hasScreenshot && submission.screenshotDataUrl && (
          <div className="lg:col-span-5 flex flex-col min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden">
            <div className="px-3 py-2 border-b border-[var(--border-hairline)]/80 bg-[var(--bg-surface)] flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
              <Camera className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <span className="truncate">{tr('Captura adjunta', 'Attached screenshot')}</span>
            </div>
            <div className="flex-1 min-h-[180px] max-h-[260px] bg-[var(--bg-subtle)]/40 overflow-hidden flex items-center justify-center">
              <img
                src={submission.screenshotDataUrl}
                alt={tr(
                  `Captura de prueba enviada por ${tester?.handle ?? 'tester'}`,
                  `Test screenshot submitted by ${tester?.handle ?? 'tester'}`
                )}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        )}
      </div>

      {submission.clarificationResponse && (
        <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5 text-xs">
          <span className="font-semibold text-[var(--accent-primary)]">
            {tr('Respuesta de aclaración: ', 'Clarification reply: ')}
          </span>
          <span className="text-[var(--text-primary)]">{submission.clarificationResponse}</span>
        </div>
      )}

      {submission.status === 'pending_review' && (
        <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => approveTest(submission.id)}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {tr(
                `Aprobar y liberar ${submission.rewardLocked} cr`,
                `Approve & release ${submission.rewardLocked} cr`
              )}
            </button>

            {!submission.clarificationUsed && (
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'clarify' ? 'none' : 'clarify');
                  setNote('');
                  setError(null);
                }}
                className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <MessageSquareMore className="w-3.5 h-3.5" />
                {tr('Pedir aclaración (+24h)', 'Request clarification (+24h)')}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMode(mode === 'dispute' ? 'none' : 'dispute');
                setNote('');
                setError(null);
              }}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--status-danger)] hover:bg-[var(--bg-subtle)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {tr('Abrir disputa', 'Open dispute')}
            </button>
          </div>

          {mode !== 'none' && (
            <form onSubmit={handleConfirmAction} className="space-y-2.5 animate-dropdown-enter">
              <textarea
                rows={2}
                required
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  mode === 'clarify'
                    ? tr(
                        'Indica qué detalle o captura falta (mín. 10 caracteres)...',
                        'Specify which detail or screenshot is missing (min. 10 characters)...'
                      )
                    : tr(
                        'Explica el motivo objetivo para escalar a moderación (mín. 12 caracteres)...',
                        'Explain the objective reason to escalate to moderation (min. 12 characters)...'
                      )
                }
                className="w-full p-3 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              />
              {error && <p className="text-xs text-[var(--status-danger)]">{error}</p>}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="h-8 px-3.5 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
                >
                  {mode === 'clarify'
                    ? tr('Enviar solicitud', 'Send request')
                    : tr('Escalar a moderación', 'Escalate to moderation')}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('none')}
                  className="h-8 px-3 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  {tr('Cancelar', 'Cancel')}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </article>
  );
};
