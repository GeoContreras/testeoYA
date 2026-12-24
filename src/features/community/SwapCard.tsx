import React, {useMemo, useState} from 'react';
import {CheckCircle2, Clock} from 'lucide-react';
import type {CommunityPost} from '../../types';
import {useApp} from '../../context/AppContext';
import {
  resolveBilateralSwap,
  resolveUserSwapPerspective,
  type SwapSideStage,
} from '../../utils/swapStatus';
import {formatCountdownMs} from '../../utils/timers';
import {AppLogo} from '../../components/common/AppLogo';
import {StageDot} from '../../components/ui/StageDot';
import {ChatBubble} from './ChatBubble';

interface SwapCardProps {
  post: CommunityPost;
}

const SWAP_STAGE_TONE: Record<SwapSideStage, string> = {
  approved: 'text-[var(--status-ok)]',
  submitted: 'text-[var(--status-warn)]',
  pending: 'text-[var(--text-muted)]',
  issue: 'text-[var(--status-danger)]',
};

export const SwapCard: React.FC<SwapCardProps> = ({post}) => {
  const {store, currentUser, acceptSwap, navigate, lang, tr} = useApp();
  const [selecting, setSelecting] = useState(false);
  const [offeredAppId, setOfferedAppId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const author = store.profiles.find((p) => p.id === post.authorId);
  const app = store.apps.find((a) => a.id === post.appId);
  const matchedUser = post.matchedWithUserId
    ? store.profiles.find((p) => p.id === post.matchedWithUserId)
    : null;
  const matchedApp = post.matchedAppId
    ? store.apps.find((a) => a.id === post.matchedAppId)
    : null;

  const swapSummary = useMemo(() => {
    if (post.swapStatus !== 'matched') return null;
    const match = store.swapMatches.find(
      (m) => (post.swapMatchId && m.id === post.swapMatchId) || m.postId === post.id
    );
    if (!match) return null;
    return resolveBilateralSwap(match, store, lang);
  }, [post.id, post.swapMatchId, post.swapStatus, store, lang]);

  const userPerspective = useMemo(
    () => (swapSummary ? resolveUserSwapPerspective(swapSummary, currentUser?.id) : null),
    [swapSummary, currentUser?.id]
  );

  const myApps = useMemo(
    () =>
      currentUser
        ? store.apps.filter((a) => a.creatorId === currentUser.id && a.status !== 'removed')
        : [],
    [store.apps, currentUser]
  );

  if (!app) return null;

  const isMine = currentUser?.id === post.authorId;
  const isMatched = post.swapStatus === 'matched';
  const effectiveOfferId = myApps.some((a) => a.id === offeredAppId)
    ? offeredAppId
    : (myApps[0]?.id ?? '');

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await acceptSwap(post.id, effectiveOfferId);
      setSelecting(false);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <ChatBubble
      author={author}
      isMine={isMine}
      kindLabel={tr('Intercambio 1:1', '1:1 Swap')}
      createdAt={post.createdAt}
      metaRight={
        swapSummary
          ? swapSummary.isFullyCompleted
            ? tr('Completado 2/2', 'Completed 2/2')
            : `${swapSummary.completedSides}/2 · ${formatCountdownMs(swapSummary.remainingMs)}`
          : '0 cr · 48h'
      }
      fullWidth={selecting}
    >
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate(`/app/${app.slug}`)}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer rounded-lg"
          >
            <AppLogo name={app.name} targetUrl={app.targetUrl} logoUrl={app.logoUrl} size={26} />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[12.5px] font-semibold text-[var(--text-primary)] hover:underline truncate">
                {app.name}
              </span>
              <StageDot stage={app.stage} />
            </div>
          </button>

          <div className="shrink-0 flex items-center">
            {isMatched ? (
              userPerspective?.myNeedsAction ? (
                <button
                  type="button"
                  onClick={() => navigate('/my-tests')}
                  className="h-6.5 px-2.5 text-[11px] font-semibold rounded-md btn-primary whitespace-nowrap cursor-pointer"
                >
                  {tr('Ir a mi prueba', 'Go to my test')}
                </button>
              ) : userPerspective?.partnerAwaitingMyApproval ? (
                <button
                  type="button"
                  onClick={() => navigate('/my-apps')}
                  className="h-6.5 px-2.5 text-[11px] font-semibold rounded-md btn-primary whitespace-nowrap cursor-pointer"
                >
                  {tr('Revisar entrega', 'Review test')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/my-tests')}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--status-ok)] cursor-pointer hover:underline whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>@{matchedUser?.handle ?? 'tester'}</span>
                </button>
              )
            ) : !isMine ? (
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    navigate('/auth');
                    return;
                  }
                  setSelecting((v) => !v);
                  setError(null);
                }}
                className="h-6.5 px-2.5 text-[11px] font-semibold rounded-md btn-primary whitespace-nowrap cursor-pointer"
              >
                {tr('Aceptar', 'Accept')}
              </button>
            ) : (
              <span className="text-[10.5px] font-mono text-[var(--text-muted)] whitespace-nowrap">
                {tr('Abierto', 'Open')}
              </span>
            )}
          </div>
        </div>

        {(post.note || (isMatched && matchedApp) || swapSummary) && (
          <div className="pl-[34px] space-y-1">
            {post.note && (
              <p className="text-[11.5px] text-[var(--text-secondary)] leading-snug break-words">
                {post.note}
              </p>
            )}
            {isMatched && matchedApp && (
              <p className="text-[10.5px] font-mono text-[var(--status-ok)]">
                {tr('Emparejado con', 'Matched with')} {matchedApp.name}
              </p>
            )}
            {swapSummary && (
              <div className="pt-1 border-t border-[var(--border-hairline)]/70 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px]">
                <span className="text-[var(--text-secondary)]">
                  @{swapSummary.sideA.user?.handle ?? 'maker'}:{' '}
                  <strong className={`font-medium ${SWAP_STAGE_TONE[swapSummary.sideA.stage]}`}>
                    {swapSummary.sideA.statusLabel}
                  </strong>
                </span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[var(--text-secondary)]">
                  @{swapSummary.sideB.user?.handle ?? 'tester'}:{' '}
                  <strong className={`font-medium ${SWAP_STAGE_TONE[swapSummary.sideB.stage]}`}>
                    {swapSummary.sideB.statusLabel}
                  </strong>
                </span>
                {!swapSummary.isFullyCompleted && (
                  <>
                    <span className="text-[var(--text-muted)]" aria-hidden="true">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[var(--status-warn)]">
                      <Clock className="w-2.5 h-2.5 shrink-0" />
                      {formatCountdownMs(swapSummary.remainingMs)}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {selecting && !isMatched && (
          <form
            onSubmit={handleAccept}
            className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5 animate-dropdown-enter"
          >
            {myApps.length === 0 ? (
              <p className="text-[11.5px] text-[var(--text-secondary)] leading-snug">
                {tr(
                  'Necesitas tener al menos 1 app publicada para emparejar un intercambio 1 a 1.',
                  'You need at least 1 published app to match a 1-on-1 swap.'
                )}
              </p>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
                <select
                  value={effectiveOfferId}
                  onChange={(e) => setOfferedAppId(e.target.value)}
                  className="flex-1 h-8 px-2.5 text-xs bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                >
                  {myApps.map((a) => (
                    <option key={a.id} value={a.id}>
                      {tr('Ofrecer:', 'Offer:')} {a.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="submit"
                    className="h-8 px-3 text-[11px] font-semibold rounded-lg btn-primary whitespace-nowrap cursor-pointer"
                  >
                    {tr('Confirmar (48h)', 'Confirm (48h)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelecting(false)}
                    className="h-8 px-2 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {tr('Cancelar', 'Cancel')}
                  </button>
                </div>
              </div>
            )}
            {error && <p className="text-[11px] text-[var(--status-danger)]">{error}</p>}
          </form>
        )}
      </div>
    </ChatBubble>
  );
};
