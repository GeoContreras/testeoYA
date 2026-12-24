import React, {useEffect, useState} from 'react';
import {
  Archive,
  Camera,
  CheckCircle2,
  Eye,
  MessageSquare,
  ThumbsUp,
  Trash2,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {TestSubmission} from '../../types';
import {computeTesterLevel} from '../../utils/gamification';
import {formatRelativeDate} from '../../utils/timers';
import {usePresence} from '../../hooks/usePresence';
import {useApp} from '../../context/AppContext';
import {translateLevelTitle} from '../../i18n';
import {PodiumMedal} from '../../components/ui/PodiumMedal';
import {ReviewScoreBadge} from '../../components/ui/RatingMetricInput';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';
import {ReviewComments} from './ReviewComments';

interface ReviewCardProps {
  submission: TestSubmission;
  creatorId: string;
}

export const ReviewCard: React.FC<ReviewCardProps> = ({submission, creatorId}) => {
  const {
    store,
    currentUser,
    toggleHelpful,
    navigate,
    lang,
    tr,
    canAccessAdmin,
    adminDeleteSubmission,
  } = useApp();
  const [showComments, setShowComments] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const lightboxPresence = usePresence(lightboxOpen, 160);

  useEffect(() => {
    if (!lightboxOpen) {
      setZoomed(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const tester = store.profiles.find((p) => p.id === submission.testerId);
  const testerLevel = tester ? computeTesterLevel(tester.xpPoints) : null;
  const commentCount = store.comments.filter((c) => c.submissionId === submission.id).length;

  const isOwnReview = currentUser?.id === submission.testerId;
  const hasVoted = currentUser ? submission.helpfulVoterIds.includes(currentUser.id) : false;
  const hasActiveScreenshot = Boolean(!submission.screenshotArchived && submission.screenshotDataUrl);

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

  return (
    <article className="bento-surface rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header: Reviewer identity + visual score breakdown */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3 min-w-0">
          {tester && <ModularAvatar config={tester.avatarConfig} size={40} />}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
              <button
                type="button"
                onClick={() => tester && navigate(`/@${tester.handle}`)}
                className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)] hover:underline cursor-pointer"
              >
                <span>@{tester?.handle ?? 'tester'}</span>
                <PodiumMedal rank={tester?.weeklyRankBadge} size={15} />
              </button>
              {testerLevel && (
                <>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {tr('Nv.', 'Lv.')} {testerLevel.level}{' '}
                    {translateLevelTitle(testerLevel.title, lang)}
                  </span>
                </>
              )}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5">
              {tr('Aprobada', 'Approved')}{' '}
              {formatRelativeDate(submission.resolvedAt ?? submission.createdAt)}
            </div>
          </div>
        </div>

        <div className="self-start md:self-auto">
          <ReviewScoreBadge
            scoreUx={submission.scoreUx}
            scoreUtility={submission.scoreUtility}
            scoreStability={submission.scoreStability}
            overallScore={submission.overallScore}
          />
        </div>
      </div>

      {/* Balanced Editorial Body: Structured observations + Verified screenshot alongside */}
      <div
        className={`pt-4 border-t border-[var(--border-hairline)] ${
          hasActiveScreenshot
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch'
            : 'space-y-4'
        }`}
      >
        <div
          className={
            hasActiveScreenshot
              ? 'lg:col-span-7 divide-y divide-[var(--border-hairline)]/70 min-w-0'
              : 'grid grid-cols-1 md:grid-cols-3 gap-5 md:divide-x md:divide-[var(--border-hairline)]/70'
          }
        >
          {feedbackBlocks.map((block, idx) => {
            const Icon = block.icon;
            return (
              <div
                key={block.key}
                className={
                  hasActiveScreenshot
                    ? `${idx === 0 ? 'pb-3.5' : idx === feedbackBlocks.length - 1 ? 'pt-3.5' : 'py-3.5'}`
                    : `${idx > 0 ? 'md:pl-5' : ''}`
                }
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${block.accentClass}`} />
                  <span>{block.label}</span>
                </div>
                <p className="text-[13px] text-[var(--text-primary)] leading-relaxed break-words max-w-[65ch]">
                  {block.body}
                </p>
              </div>
            );
          })}
        </div>

        {hasActiveScreenshot && submission.screenshotDataUrl ? (
          <div className="lg:col-span-5 flex flex-col min-w-0">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group flex-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden flex flex-col text-left hover:border-[var(--accent-primary)]/45 transition-colors cursor-pointer"
            >
              <div className="px-3 py-2 border-b border-[var(--border-hairline)]/80 bg-[var(--bg-surface)] flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] truncate">
                  <Camera className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span className="truncate">{tr('Captura verificada', 'Verified screenshot')}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] shrink-0">
                  <ZoomIn className="w-3 h-3" />
                  <span>{tr('Ampliar', 'Expand')}</span>
                </span>
              </div>
              <div className="relative flex-1 min-h-[190px] max-h-[280px] w-full bg-[var(--bg-subtle)]/40 overflow-hidden flex items-center justify-center">
                <img
                  src={submission.screenshotDataUrl}
                  alt={tr(
                    `Evidencia de prueba de ${tester?.handle ?? 'tester'}`,
                    `Test evidence from ${tester?.handle ?? 'tester'}`
                  )}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Archive className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>
              {tr('Captura verificada y archivada', 'Verified screenshot archived')}
            </span>
          </div>
        )}
      </div>

      {/* Actions: Helpful Vote + Comments toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isOwnReview}
            onClick={() => toggleHelpful(submission.id)}
            title={
              isOwnReview
                ? tr('No puedes votar tu propia reseña', 'You cannot vote on your own review')
                : tr('Marcar reseña como útil', 'Mark review as helpful')
            }
            className={`h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border transition-all active:scale-[0.97] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              hasVoted
                ? 'bg-[var(--accent-tint)] border-[var(--accent-primary)]/35 text-[var(--accent-primary)] font-semibold'
                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            <span>{tr('Útil', 'Helpful')}</span>
            <span className="font-mono tabular-nums">{submission.helpfulVoterIds.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            className={`h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border active:scale-[0.97] transition-all cursor-pointer ${
              showComments
                ? 'bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{tr('Comentarios', 'Comments')}</span>
            <span className="font-mono tabular-nums">{commentCount}</span>
          </button>

          {canAccessAdmin && (
            <button
              type="button"
              disabled={deleting}
              onClick={async () => {
                const ok = window.confirm(
                  tr(
                    '¿Eliminar esta reseña como admin? Se borrará su captura y el tester podrá volver a probar esta app.',
                    'Delete this review as admin? Its screenshot will be removed and the tester will be able to test this app again.'
                  )
                );
                if (!ok) return;
                setDeleting(true);
                try {
                  await adminDeleteSubmission(submission.id);
                } finally {
                  setDeleting(false);
                }
              }}
              aria-label={tr('Eliminar reseña (Admin)', 'Delete review (Admin)')}
              title={tr(
                'Eliminar reseña y liberar prueba única (Admin)',
                'Delete review and unlock re-test (Admin)'
              )}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border border-[var(--status-danger)]/35 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr('Eliminar (Admin)', 'Delete (Admin)')}</span>
            </button>
          )}
        </div>
      </div>

      {showComments && (
        <div className="animate-dropdown-enter">
          <ReviewComments submissionId={submission.id} creatorId={creatorId} />
        </div>
      )}

      {lightboxPresence.mounted && submission.screenshotDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${tr('Captura verificada', 'Verified screenshot')} · @${tester?.handle ?? 'tester'}`}
          onClick={() => setLightboxOpen(false)}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md p-4 sm:p-8 ${
            lightboxPresence.exiting
              ? 'animate-backdrop-exit pointer-events-none'
              : 'animate-backdrop-enter'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-5xl flex flex-col items-center gap-3 ${
              lightboxPresence.exiting ? 'animate-lightbox-exit' : 'animate-lightbox-enter'
            }`}
          >
            <div className="w-full flex items-center justify-between gap-3 px-1 text-white/90">
              <span className="text-xs font-medium truncate">
                {tr('Captura verificada', 'Verified screenshot')} · @{tester?.handle ?? 'tester'}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  aria-label={zoomed ? tr('Alejar', 'Zoom out') : tr('Acercar', 'Zoom in')}
                >
                  {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {zoomed ? tr('Ajustar', 'Fit') : tr('Acercar', 'Zoom')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  aria-label={tr('Cerrar', 'Close')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="w-full max-h-[82vh] overflow-auto rounded-2xl border border-white/15 bg-black/40 flex items-center justify-center p-2 sm:p-4">
              <img
                src={submission.screenshotDataUrl}
                alt={tr('Captura ampliada de evidencia', 'Expanded evidence screenshot')}
                referrerPolicy="no-referrer"
                onClick={() => setZoomed((z) => !z)}
                className={`max-w-full max-h-[76vh] object-contain rounded-xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
                }`}
              />
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
