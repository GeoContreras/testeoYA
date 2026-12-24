import React, {useState} from 'react';
import {ArrowLeftRight, Clock, RotateCcw} from 'lucide-react';
import type {AppCampaign, TestStatus, TestSubmission} from '../../types';
import {formatCountdownMs, formatRelativeDate} from '../../utils/timers';
import {hasSavedReviewDraft} from '../../utils/reviewDrafts';
import type {CompressedImageResult} from '../../utils/imageCompressor';
import {useApp} from '../../context/AppContext';
import {translateTestStatus} from '../../i18n';
import {AppLogo} from '../../components/common/AppLogo';
import {SubmitTestForm} from './SubmitTestForm';
import {WebpScreenshotPicker} from './WebpScreenshotPicker';

interface TestSubmissionItemProps {
  submission: TestSubmission;
  app: AppCampaign;
  swapPartnerHandle?: string | null;
  swapPartnerStatusLabel?: string | null;
}

const STATUS_TONE: Record<TestStatus, string> = {
  reserved: 'text-[var(--accent-brand)]',
  pending_review: 'text-[var(--status-warn)]',
  clarification_requested: 'text-[var(--status-warn)]',
  approved: 'text-[var(--status-ok)]',
  disputed: 'text-[var(--status-danger)]',
  rejected: 'text-[var(--status-danger)]',
  expired: 'text-[var(--text-muted)]',
};

export const TestSubmissionItem: React.FC<TestSubmissionItemProps> = ({
  submission,
  app,
  swapPartnerHandle,
  swapPartnerStatusLabel,
}) => {
  const {store, currentUser, navigate, answerClarification, reserveSlot, showToast, lang, tr} =
    useApp();
  const [replyText, setReplyText] = useState('');
  const [replyShot, setReplyShot] = useState<CompressedImageResult | null>(null);
  const [replyErr, setReplyErr] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [hasDraft, setHasDraft] = useState(() =>
    submission.status === 'reserved' ? hasSavedReviewDraft(submission.id) : false
  );

  const hasActiveRetry =
    submission.status === 'rejected' &&
    Boolean(
      currentUser &&
        store.submissions.some(
          (s) =>
            s.appId === app.id &&
            s.testerId === currentUser.id &&
            s.status !== 'expired' &&
            s.status !== 'rejected'
        )
    );
  const canRetryRejected =
    submission.status === 'rejected' &&
    !hasActiveRetry &&
    app.status === 'active' &&
    app.slotsTotal - app.slotsReserved - app.slotsCompleted > 0;

  const toneClass = STATUS_TONE[submission.status];
  const timerIso =
    submission.status === 'reserved'
      ? submission.reservationExpiresAt
      : submission.status === 'clarification_requested'
        ? submission.clarificationDeadlineAt
        : submission.status === 'pending_review'
          ? submission.reviewDeadlineAt
          : null;
  const remainingMs = timerIso ? new Date(timerIso).getTime() - Date.now() : 0;

  const handleClarifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReplyErr(null);
    try {
      await answerClarification(
        submission.id,
        replyText,
        replyShot ? {dataUrl: replyShot.dataUrl, sizeBytes: replyShot.sizeBytes} : null
      );
      setReplyText('');
      setReplyShot(null);
    } catch (err) {
      setReplyErr((err as Error).message);
    }
  };

  return (
    <article
      id={`submission-${submission.id}`}
      className="bento-surface rounded-2xl p-5 sm:p-6 space-y-4 scroll-mt-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          onClick={() => navigate(`/app/${app.slug}`)}
          className="flex items-center gap-3.5 min-w-0 cursor-pointer"
        >
          <AppLogo name={app.name} targetUrl={app.targetUrl} logoUrl={app.logoUrl} size={40} />
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--text-primary)] hover:underline truncate">
              {app.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mt-0.5">
              <span className={`font-semibold ${toneClass}`}>
                {translateTestStatus(submission.status, lang)}
              </span>
              {submission.status === 'reserved' && hasDraft && (
                <>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="font-medium text-[var(--accent-primary)]">
                    {tr('Borrador guardado', 'Draft saved')}
                  </span>
                </>
              )}
              {submission.isSwapTest && (
                <>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                    <ArrowLeftRight className="w-3 h-3 text-[var(--accent-primary)]" />
                    <span>
                      {swapPartnerHandle
                        ? tr(
                            `Intercambio con @${swapPartnerHandle}`,
                            `Swap with @${swapPartnerHandle}`
                          )
                        : tr('Intercambio 1 a 1', '1-on-1 Swap')}
                      {swapPartnerStatusLabel ? ` (${swapPartnerStatusLabel})` : ''}
                    </span>
                  </span>
                </>
              )}
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-muted)]">
                {formatRelativeDate(submission.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums shrink-0">
          {timerIso && (
            <span className="inline-flex items-center gap-1 text-[var(--status-warn)]">
              <Clock className="w-3.5 h-3.5" />
              {formatCountdownMs(remainingMs)}
            </span>
          )}
          <span className="font-semibold text-[var(--accent-primary)]">
            {submission.isSwapTest ? '0 cr' : `+${submission.rewardLocked} cr`}
          </span>
        </div>
      </div>

      {submission.status === 'reserved' && (
        <SubmitTestForm
          submission={submission}
          app={app}
          onDraftStateChange={setHasDraft}
        />
      )}

      {submission.status === 'clarification_requested' && (
        <form
          onSubmit={handleClarifySubmit}
          className="space-y-3.5 pt-4 border-t border-[var(--border-hairline)]"
        >
          <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5 text-xs leading-relaxed">
            <span className="font-semibold text-[var(--status-warn)]">
              {tr('Nota del creador: ', 'Creator note: ')}
            </span>
            <span className="text-[var(--text-primary)]">{submission.clarificationNote}</span>
          </div>
          <textarea
            rows={2}
            required
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={tr(
              'Responde con la aclaración solicitada (mín. 10 caracteres)...',
              'Reply with the requested clarification (min 10 characters)...'
            )}
            className="w-full p-3 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
          <WebpScreenshotPicker
            value={replyShot}
            onChange={setReplyShot}
            label={tr('Actualizar captura de pantalla (opcional)', 'Update screenshot (optional)')}
          />
          {replyErr && <p className="text-xs text-[var(--status-danger)]">{replyErr}</p>}
          <button
            type="submit"
            className="h-9 px-4 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
          >
            {tr('Enviar aclaración', 'Send clarification')}
          </button>
        </form>
      )}

      {submission.status !== 'reserved' &&
        submission.status !== 'clarification_requested' &&
        submission.overallScore !== null && (
          <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
              {tr('Valoración enviada:', 'Submitted score:')} {submission.overallScore.toFixed(2)}/5 (UX{' '}
              {submission.scoreUx} · {tr('Util', 'Val')} {submission.scoreUtility} ·{' '}
              {tr('Est', 'Stab')} {submission.scoreStability})
              {submission.disputeReason
                ? ` · ${tr('Disputa', 'Dispute')}: ${submission.disputeReason}`
                : ''}
            </p>
            {canRetryRejected && (
              <button
                type="button"
                disabled={retrying}
                onClick={async () => {
                  setRetrying(true);
                  try {
                    await reserveSlot(app.id);
                    showToast(
                      tr(
                        'Cupo reservado nuevamente. Tienes 60 min para enviar tu prueba.',
                        'Slot reserved again. You have 60 min to submit your test.'
                      ),
                      'success'
                    );
                  } catch (err) {
                    showToast((err as Error).message, 'error');
                  } finally {
                    setRetrying(false);
                  }
                }}
                className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg btn-primary cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {retrying
                    ? tr('Reservando...', 'Reserving...')
                    : tr('Intentar de nuevo', 'Try again')}
                </span>
              </button>
            )}
          </div>
        )}
    </article>
  );
};
