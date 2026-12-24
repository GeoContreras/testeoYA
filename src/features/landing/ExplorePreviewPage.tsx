import React, {useEffect, useRef} from 'react';
import {ArrowLeft, Lock} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {DirectoryFilters} from '../directory/DirectoryFilters';
import {AppRow} from '../directory/AppRow';
import {GoogleSignInButton} from '../../components/ui/GoogleSignInButton';
import {ToastBanner} from '../../components/ui/ToastBanner';
import {LandingHeader} from './LandingHeader';

const noop = () => undefined;

export const ExplorePreviewPage: React.FC = () => {
  const {
    store,
    navigate,
    ensurePublicSnapshot,
    signInWithGoogle,
    authLoading,
    authError,
    toast,
    tr,
  } = useApp();
  const lockedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void ensurePublicSnapshot();
  }, [ensurePublicSnapshot]);

  useEffect(() => {
    const el = lockedRef.current as (HTMLDivElement & {inert: boolean}) | null;
    if (el) el.inert = true;
  }, []);

  const visibleApps = store.apps.filter((a) => a.status === 'active').slice(0, 3);
  const structuralRows = [
    {id: 'prev-1', stage: 'Beta', platforms: 'Web/PWA · iOS', slots: tr('3 libres', '3 open'), reward: '+12 cr'},
    {id: 'prev-2', stage: tr('Prototipo', 'Prototype'), platforms: 'Android · Web/PWA', slots: tr('2 libres', '2 open'), reward: '+10 cr'},
    {id: 'prev-3', stage: tr('Lanzada', 'Launched'), platforms: tr('Extensión · Mac', 'Extension · Mac'), slots: tr('4 libres', '4 open'), reward: '+15 cr'},
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <LandingHeader />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16">
        <div className="pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] mb-2.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {tr('Volver al inicio', 'Back to home')}
            </button>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              {tr('Vista previa del directorio', 'Directory preview')}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1.5">
              {tr(
                'Muestra parcial de solo lectura. Inicia sesión con Google para explorar todas las apps y reservar cupos.',
                'Partial read-only preview. Sign in with Google to browse all apps and reserve testing slots.'
              )}
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--text-muted)]">
            {tr('Solo lectura', 'Read-only')}
          </span>
        </div>

        <div className="relative">
          <div
            ref={lockedRef}
            aria-hidden="true"
            className="pointer-events-none select-none max-h-[380px] sm:max-h-[420px] overflow-hidden"
          >
            <div className="space-y-4">
              <DirectoryFilters
                query=""
                platform="Todas"
                category="Todas"
                sortBy="featured"
                onQueryChange={noop}
                onPlatformChange={noop}
                onCategoryChange={noop}
                onSortChange={noop}
              />

              <div className="bento-surface rounded-2xl overflow-hidden">
                {visibleApps.length > 0 ? (
                  visibleApps.map((app) => (
                    <AppRow
                      key={app.id}
                      app={app}
                      creator={store.profiles.find((p) => p.id === app.creatorId)}
                      isOwnApp={false}
                      existingSubmission={undefined}
                      onReserve={noop}
                    />
                  ))
                ) : (
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {structuralRows.map((row) => (
                      <div
                        key={row.id}
                        className="py-5 px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 opacity-80"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-11 h-11 rounded-xl skeleton-block shrink-0" />
                          <div className="space-y-2 min-w-0">
                            <div className="flex items-center gap-2.5">
                              <div className="h-3.5 w-36 rounded skeleton-block" />
                              <span className="text-[11px] text-[var(--text-muted)]">
                                {row.stage}
                              </span>
                            </div>
                            <div className="h-3 w-60 max-w-full rounded skeleton-block" />
                            <div className="text-[11px] text-[var(--text-muted)]">
                              {row.platforms}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-6 shrink-0">
                          <div className="text-right">
                            <div className="text-xs font-mono text-[var(--text-secondary)]">
                              {row.slots}
                            </div>
                            <div className="h-1 w-16 mt-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                              <div className="h-full w-1/2 bg-[var(--accent-primary)]/60 rounded-full" />
                            </div>
                          </div>
                          <div className="text-right font-mono text-sm font-semibold text-[var(--accent-primary)]">
                            {row.reward}
                          </div>
                          <div className="h-8 px-3.5 inline-flex items-center text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                            {tr('Reservar', 'Reserve')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[var(--bg-canvas)] via-[var(--bg-canvas)]/95 to-transparent" />
        </div>

        <div className="relative z-10 -mt-8 pt-6 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-3 max-w-xl">
            <Lock className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-1" />
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {tr(
                  'Inicia sesión con Google para ver el directorio completo',
                  'Sign in with Google to view the full directory'
                )}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {tr(
                  'Desbloquea filtros, reservas de 60 minutos, pruebas con evidencia y publicación de tus propias aplicaciones.',
                  'Unlock filters, 60-minute reservations, proof-backed testing, and publishing your own apps.'
                )}
              </p>
              {authError && (
                <p className="text-xs text-[var(--status-danger)] pt-1 leading-relaxed">
                  {authError}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <GoogleSignInButton
              loading={authLoading}
              onClick={() => void signInWithGoogle()}
              label={tr('Continuar con Google', 'Continue with Google')}
            />
          </div>
        </div>
      </main>

      <ToastBanner toast={toast} position="bottom-center" />
    </div>
  );
};
