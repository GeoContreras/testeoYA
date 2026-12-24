import React, {useEffect, useMemo, useState} from 'react';
import {useApp} from '../../context/AppContext';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';
import {pruneStaleReviewDrafts} from '../../utils/reviewDrafts';
import {
  resolveBilateralSwap,
  resolveUserSwapPerspective,
  type UserSwapPerspective,
} from '../../utils/swapStatus';
import {EmptyStateGlyph} from '../../components/ui/EmptyStateGlyph';
import {ActiveSwapsStrip} from './ActiveSwapsStrip';
import {TestSubmissionItem} from './TestSubmissionItem';
import {CreditLedgerTable} from './CreditLedgerTable';

export const MyTestsPage: React.FC = () => {
  const {store, currentUser, navigate, lang, tr} = useApp();
  const [tab, setTab] = useState<'tests' | 'ledger'>('tests');

  const mySubmissions = useMemo(
    () =>
      currentUser
        ? store.submissions
            .filter((s) => s.testerId === currentUser.id)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [],
    [store.submissions, currentUser]
  );

  const mySwaps = useMemo<UserSwapPerspective[]>(() => {
    if (!currentUser) return [];
    const items: UserSwapPerspective[] = [];
    for (const match of store.swapMatches) {
      if (match.userAId !== currentUser.id && match.userBId !== currentUser.id) continue;
      const summary = resolveBilateralSwap(match, store, lang);
      const perspective = resolveUserSwapPerspective(summary, currentUser.id);
      if (perspective) items.push(perspective);
    }
    return items.sort((a, b) => {
      const rank = (p: UserSwapPerspective) =>
        p.myNeedsAction ? 0 : !p.summary.isFullyCompleted ? 1 : 2;
      return (
        rank(a) - rank(b) ||
        new Date(b.summary.match.createdAt).getTime() -
          new Date(a.summary.match.createdAt).getTime()
      );
    });
  }, [currentUser, store, lang]);

  const swapBySubmissionId = useMemo(() => {
    const map = new Map<string, UserSwapPerspective>();
    for (const item of mySwaps) {
      map.set(item.mySide.submissionId, item);
    }
    return map;
  }, [mySwaps]);

  useEffect(() => {
    if (!currentUser) return;
    const activeReservedIds = new Set(
      mySubmissions.filter((s) => s.status === 'reserved').map((s) => s.id)
    );
    pruneStaleReviewDrafts(activeReservedIds);
  }, [currentUser, mySubmissions]);

  const myLedger = useMemo(
    () =>
      currentUser
        ? store.ledger
            .filter((l) => l.userId === currentUser.id)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [],
    [store.ledger, currentUser]
  );

  const {containerRef, setItemRef, indicator} = useSlidingIndicator<HTMLDivElement>(
    currentUser ? tab : null,
    {
      deps: [lang, mySubmissions.length, myLedger.length, Boolean(currentUser)],
    }
  );

  const handleJumpToSubmission = (submissionId: string) => {
    setTab('tests');
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`submission-${submissionId}`);
      if (target) {
        target.scrollIntoView({behavior: 'smooth', block: 'start'});
      }
    });
  };

  if (!currentUser) {
    return (
      <section className="max-w-lg mx-auto py-12 text-center space-y-4">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          {tr('Inicia sesión para ver tus pruebas', 'Sign in to view your tests')}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="h-10 px-4 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] active:scale-[0.98] transition-all cursor-pointer"
        >
          {tr('Entrar', 'Sign in')}
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {tr('Mis Pruebas', 'My Tests')}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {tr(
              'Reservas de 60 min, aclaraciones de 24h, revisiones de 48h e historial de créditos.',
              '60-min reservations, 24h clarifications, 48h reviews, and credit history.'
            )}
          </p>
        </div>

        <div
          ref={containerRef}
          role="tablist"
          aria-label={tr('Vista de pruebas', 'Tests view')}
          className="relative inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] self-start max-w-full overflow-x-auto no-scrollbar"
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-[var(--bg-surface)] shadow-[0_1px_2px_rgba(9,9,11,0.06)] ring-1 ring-inset ring-[var(--border-hairline)]/60 ${
              indicator.animate
                ? 'transition-[transform,width,height,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
                : 'transition-opacity duration-150'
            }`}
            style={{
              width: indicator.width,
              height: indicator.height,
              transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
              opacity: indicator.visible ? 1 : 0,
            }}
          />
          <button
            ref={setItemRef('tests')}
            type="button"
            role="tab"
            aria-selected={tab === 'tests'}
            onClick={() => setTab('tests')}
            className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'tests'
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tr('Pruebas', 'Tests')} ({mySubmissions.length})
          </button>
          <button
            ref={setItemRef('ledger')}
            type="button"
            role="tab"
            aria-selected={tab === 'ledger'}
            onClick={() => setTab('ledger')}
            className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'ledger'
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tr('Movimientos', 'Ledger')} ({myLedger.length})
          </button>
        </div>
      </div>

      <div key={tab} className="animate-tab-enter">
        {tab === 'ledger' ? (
          <CreditLedgerTable entries={myLedger} />
        ) : mySubmissions.length === 0 ? (
          <div className="bento-surface rounded-2xl py-12 px-6 text-center space-y-3">
            <EmptyStateGlyph variant="tests" className="mb-1" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {tr('Todavía no has reservado ninguna prueba.', 'You have not reserved any tests yet.')}
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              {tr(
                'Elige una app en el directorio, prueba su flujo real y gana créditos en custodia.',
                'Pick an app in the directory, test its real flow, and earn escrowed credits.'
              )}
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-1 h-9 px-4 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
            >
              {tr('Explorar directorio', 'Explore directory')}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <ActiveSwapsStrip swaps={mySwaps} onJumpToSubmission={handleJumpToSubmission} />
            {mySubmissions.map((sub) => {
              const app = store.apps.find((a) => a.id === sub.appId);
              if (!app) return null;
              const swapCtx = swapBySubmissionId.get(sub.id);
              return (
                <TestSubmissionItem
                  key={sub.id}
                  submission={sub}
                  app={app}
                  swapPartnerHandle={swapCtx?.partnerSide.user?.handle ?? null}
                  swapPartnerStatusLabel={
                    swapCtx
                      ? tr(
                          `su lado: ${swapCtx.partnerSide.statusLabel}`,
                          `their side: ${swapCtx.partnerSide.statusLabel}`
                        )
                      : null
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
