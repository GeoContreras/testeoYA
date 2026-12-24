import React, {useMemo, useState} from 'react';
import type {AppCategory, AppPlatform, AppStage} from '../../types';
import {useApp} from '../../context/AppContext';
import {useAnimatedNumber} from '../../hooks/useAnimatedNumber';
import {EmptyStateGlyph} from '../../components/ui/EmptyStateGlyph';
import {AppRow} from './AppRow';
import {DirectoryFilters, type DirectorySortKey} from './DirectoryFilters';
import {DirectorySidebar} from './DirectorySidebar';

export const DirectoryPage: React.FC = () => {
  const {store, currentUser, reserveSlot, navigate, showToast, tr} = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<AppCategory | 'Todas'>('Todas');
  const [platform, setPlatform] = useState<AppPlatform | 'Todas'>('Todas');
  const [stage, setStage] = useState<AppStage | 'Todos'>('Todos');
  const [sortBy, setSortBy] = useState<DirectorySortKey>('featured');
  const [reservingAppId, setReservingAppId] = useState<string | null>(null);

  const profilesById = useMemo(
    () => new Map(store.profiles.map((p) => [p.id, p])),
    [store.profiles]
  );

  const mySubmissionByAppId = useMemo(() => {
    const map = new Map<string, (typeof store.submissions)[number]>();
    if (!currentUser) return map;
    for (const s of store.submissions) {
      if (
        s.testerId === currentUser.id &&
        s.status !== 'expired' &&
        s.status !== 'rejected' &&
        !map.has(s.appId)
      ) {
        map.set(s.appId, s);
      }
    }
    return map;
  }, [store.submissions, currentUser]);

  const activeApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = store.apps.filter((app) => {
      if (app.status !== 'active') return false;
      if (category !== 'Todas' && app.category !== category) return false;
      if (platform !== 'Todas' && !app.platforms.includes(platform)) return false;
      if (stage !== 'Todos' && app.stage !== stage) return false;
      if (q) {
        const hay = `${app.name} ${app.tagline} ${app.category} ${app.platforms.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const now = Date.now();
    return [...list].sort((a, b) => {
      if (sortBy === 'reward') return b.rewardPerTest - a.rewardPerTest;
      if (sortBy === 'recent') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === 'slots') {
        const fa = a.slotsTotal - a.slotsReserved - a.slotsCompleted;
        const fb = b.slotsTotal - b.slotsReserved - b.slotsCompleted;
        return fb - fa;
      }
      const ba = a.boostedUntil && new Date(a.boostedUntil).getTime() > now ? 1 : 0;
      const bb = b.boostedUntil && new Date(b.boostedUntil).getTime() > now ? 1 : 0;
      if (ba !== bb) return bb - ba;
      return b.rewardPerTest - a.rewardPerTest;
    });
  }, [store.apps, query, category, platform, stage, sortBy]);

  const totalOpenSlots = useMemo(
    () =>
      store.apps
        .filter((a) => a.status === 'active')
        .reduce((acc, a) => acc + Math.max(0, a.slotsTotal - a.slotsReserved - a.slotsCompleted), 0),
    [store.apps]
  );

  const animatedAppsCount = useAnimatedNumber(activeApps.length, {durationMs: 280});
  const animatedOpenSlots = useAnimatedNumber(totalOpenSlots, {durationMs: 320});
  const filterKey = `${platform}|${category}|${stage}|${sortBy}`;

  const handleReserve = async (appId: string) => {
    if (reservingAppId) return;
    setReservingAppId(appId);
    try {
      await reserveSlot(appId);
      navigate('/my-tests');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setReservingAppId(null);
    }
  };

  return (
    <section>
      {/* Editorial Directory Heading */}
      <div className="pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {tr('Directorio de pruebas', 'Testing directory')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-[62ch]">
            {tr(
              'Reserva un cupo por 60 min, evalúa con evidencia real y cobra créditos en custodia para impulsar tus proyectos.',
              'Reserve a 60-min slot, test with real evidence, and earn escrowed credits to boost your projects.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)] shrink-0 font-mono tabular-nums">
          <span>{animatedAppsCount} apps</span>
          <span aria-hidden="true">·</span>
          <span>
            {animatedOpenSlots} {tr('cupos libres', 'open slots')}
          </span>
        </div>
      </div>

      {/* 2-Column Editorial Layout: Main Feed / Unified Sticky Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-8 space-y-4 min-w-0">
          <DirectoryFilters
            query={query}
            platform={platform}
            category={category}
            sortBy={sortBy}
            onQueryChange={setQuery}
            onPlatformChange={setPlatform}
            onCategoryChange={setCategory}
            onSortChange={setSortBy}
          />

          <div className="bento-surface rounded-2xl overflow-hidden">
            {activeApps.length === 0 ? (
              store.apps.length === 0 ? (
                <div className="py-16 px-6 text-center">
                  <EmptyStateGlyph variant="directory" className="mb-4" />
                  <p className="font-display text-base font-bold text-[var(--text-primary)]">
                    {tr('El directorio está listo y vacío.', 'The directory is ready and empty.')}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-2 max-w-md mx-auto leading-relaxed">
                    {currentUser
                      ? tr(
                          'Publica tu primera aplicación con link HTTPS para probar campañas, cupos, reservas y reseñas.',
                          'Publish your first app with an HTTPS link to start receiving verified test reports and reviews.'
                        )
                      : tr(
                          'Crea tu cuenta inicial para obtener créditos de arranque y publicar tus primeras aplicaciones.',
                          'Create your account to earn starter credits and publish your first applications.'
                        )}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(currentUser ? '/publish' : '/auth')}
                    className="mt-5 h-9 px-4 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
                  >
                    {currentUser
                      ? tr('+ Publicar primera app', '+ Publish first app')
                      : tr('Crear cuenta y publicar', 'Create account & publish')}
                  </button>
                </div>
              ) : (
                <div className="py-14 px-6 text-center">
                  <EmptyStateGlyph variant="search" className="mb-4" />
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {tr(
                      'No hay aplicaciones que coincidan con tus filtros.',
                      'No apps match your current filters.'
                    )}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {tr(
                      'Prueba limpiando la búsqueda o cambiando la plataforma seleccionada.',
                      'Try clearing your search or switching the selected platform.'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setCategory('Todas');
                      setPlatform('Todas');
                      setStage('Todos');
                    }}
                    className="mt-4 h-8 px-3.5 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-hairline)]/60 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    {tr('Restablecer filtros', 'Reset filters')}
                  </button>
                </div>
              )
            ) : (
              activeApps.map((app, index) => {
                const creator = profilesById.get(app.creatorId);
                const isOwnApp = currentUser?.id === app.creatorId;
                const existingSubmission = mySubmissionByAppId.get(app.id);

                return (
                  <div
                    key={`${filterKey}-${app.id}`}
                    className="animate-row-enter"
                    style={{animationDelay: `${Math.min(index, 7) * 28}ms`}}
                  >
                    <AppRow
                      app={app}
                      creator={creator}
                      isOwnApp={isOwnApp}
                      existingSubmission={existingSubmission}
                      onReserve={handleReserve}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-4 min-w-0">
          <DirectorySidebar selectedStage={stage} onSelectStage={setStage} />
        </div>
      </div>
    </section>
  );
};
