import React, {useMemo} from 'react';
import {Plus} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {CampaignRow} from './CampaignRow';
import {IncomingReviewCard} from './IncomingReviewCard';

export const MyAppsPage: React.FC = () => {
  const {store, currentUser, navigate, tr} = useApp();

  const myApps = useMemo(
    () =>
      currentUser
        ? store.apps
            .filter((a) => a.creatorId === currentUser.id)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [],
    [store.apps, currentUser]
  );

  const myAppIds = useMemo(() => new Set(myApps.map((a) => a.id)), [myApps]);

  const incomingReviews = useMemo(
    () =>
      store.submissions
        .filter(
          (s) =>
            myAppIds.has(s.appId) &&
            (s.status === 'pending_review' || s.status === 'clarification_requested')
        )
        .sort(
          (a, b) =>
            new Date(a.reviewDeadlineAt ?? a.createdAt).getTime() -
            new Date(b.reviewDeadlineAt ?? b.createdAt).getTime()
        ),
    [store.submissions, myAppIds]
  );

  if (!currentUser) {
    return (
      <section className="max-w-lg mx-auto py-12 text-center space-y-4">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          {tr('Inicia sesión para gestionar tus campañas', 'Sign in to manage your campaigns')}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="h-10 px-4 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
        >
          {tr('Entrar', 'Sign in')}
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {tr('Mis Apps', 'My Apps')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {currentUser.systemRole === 'admin' ? (
              <>
                {tr('Saldo disponible', 'Available balance')}{' '}
                <strong className="font-mono tabular-nums text-[var(--accent-primary)]">∞ cr</strong>{' '}
                · {tr('Modo administrador sin retención', 'Admin mode without escrow')}
              </>
            ) : (
              <>
                {tr('Saldo disponible', 'Available balance')}{' '}
                <strong className="font-mono tabular-nums text-[var(--text-primary)]">
                  {currentUser.creditsBalance} cr
                </strong>{' '}
                · {tr('En custodia', 'In escrow')}{' '}
                <strong className="font-mono tabular-nums text-[var(--accent-primary)]">
                  {currentUser.creditsInEscrow} cr
                </strong>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/publish')}
          className="h-10 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-semibold rounded-xl btn-primary whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {tr('Publicar app', 'Publish app')}
        </button>
      </div>

      {/* Bandeja de revisiones entrantes (48h) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            {tr(
              `Pruebas pendientes de revisión (${incomingReviews.length})`,
              `Tests awaiting review (${incomingReviews.length})`
            )}
          </h2>
          <span className="text-xs text-[var(--text-muted)]">
            {tr('Auto-aprobación tras 48h sin respuesta', 'Auto-approved after 48h without reply')}
          </span>
        </div>

        {incomingReviews.length === 0 ? (
          <div className="bento-surface rounded-2xl p-6 text-sm text-[var(--text-secondary)]">
            {tr(
              'No tienes pruebas pendientes por revisar en este momento.',
              'You have no tests pending review right now.'
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {incomingReviews.map((sub) => {
              const app = myApps.find((a) => a.id === sub.appId);
              if (!app) return null;
              const tester = store.profiles.find((p) => p.id === sub.testerId);
              return (
                <IncomingReviewCard key={sub.id} submission={sub} app={app} tester={tester} />
              );
            })}
          </div>
        )}
      </section>

      {/* Lista de campañas */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          {tr(`Campañas publicadas (${myApps.length})`, `Published campaigns (${myApps.length})`)}
        </h2>

        {myApps.length === 0 ? (
          <div className="bento-surface rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">
              {tr(
                'Aún no publicas ninguna app para recibir pruebas estructuradas.',
                'You have not published any app to receive structured tests yet.'
              )}
            </p>
            <button
              type="button"
              onClick={() => navigate('/publish')}
              className="h-9 px-4 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
            >
              {tr('Crear mi primera campaña', 'Create my first campaign')}
            </button>
          </div>
        ) : (
          <div className="bento-surface rounded-2xl overflow-hidden">
            {myApps.map((app) => (
              <CampaignRow key={app.id} app={app} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
