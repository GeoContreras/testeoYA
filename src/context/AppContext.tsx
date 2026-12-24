import React, {createContext, useContext, useEffect, useMemo, useRef, useState} from 'react';
import type {Profile, StoreState} from '../types';
import {getActiveAdapter} from '../services';
import {isSupabaseConfigured} from '../lib/supabaseClient';
import {runAutoApprove48hJob, runExpireReservationsJob} from '../services/local/cronJobs';
import {useAppUi} from '../hooks/useAppUi';
import {useSessionActions} from '../hooks/useSessionActions';
import {useTestingActions} from '../hooks/useTestingActions';
import {useCommunityActions} from '../hooks/useCommunityActions';
import {useAdminActions} from '../hooks/useAdminActions';

export type {ExternalLinkPrompt, ToastMessage} from '../hooks/useAppUi';

export type AppUiContextValue = ReturnType<typeof useAppUi>;

export type AppDataContextValue = {
  store: StoreState;
  currentUser: Profile | null;
} & ReturnType<typeof useSessionActions> &
  ReturnType<typeof useTestingActions> &
  ReturnType<typeof useCommunityActions> &
  ReturnType<typeof useAdminActions>;

type AppContextValue = AppUiContextValue & AppDataContextValue;

const AppUiContext = createContext<AppUiContextValue | null>(null);
const AppDataContext = createContext<AppDataContextValue | null>(null);

const PERSIST_DEBOUNCE_MS = 350;

const AppDataProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const ui = useAppUiState();
  const adapter = useMemo(() => getActiveAdapter(), []);
  const supabaseMode = isSupabaseConfigured();
  const [store, setStore] = useState<StoreState>(() => adapter.loadInitialState());

  // Persistencia local agrupada con debounce solo en modo local (en producción Supabase es la fuente de verdad)
  const didMountPersistRef = useRef(false);
  const latestStoreRef = useRef<StoreState>(store);
  const pendingPersistRef = useRef(false);
  latestStoreRef.current = store;

  useEffect(() => {
    if (supabaseMode) return;
    if (!didMountPersistRef.current) {
      didMountPersistRef.current = true;
      return;
    }
    pendingPersistRef.current = true;
    const timer = window.setTimeout(() => {
      pendingPersistRef.current = false;
      adapter.persistState(latestStoreRef.current);
    }, PERSIST_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [adapter, store, supabaseMode]);

  useEffect(() => {
    if (supabaseMode) return;
    const flushPending = () => {
      if (!pendingPersistRef.current) return;
      pendingPersistRef.current = false;
      adapter.persistState(latestStoreRef.current);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPending();
    };
    window.addEventListener('pagehide', flushPending);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushPending);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushPending();
    };
  }, [adapter, supabaseMode]);

  // Barrido automático local cada 30s solo en modo local (en producción lo ejecuta pg_cron en Supabase)
  useEffect(() => {
    if (supabaseMode) return;
    const timer = window.setInterval(() => {
      setStore((prev) => {
        const exp = runExpireReservationsJob(prev);
        const auto = runAutoApprove48hJob(exp.next);
        if (exp.expiredCount === 0 && auto.approvedCount === 0 && auto.escalatedCount === 0) {
          return prev;
        }
        return auto.next;
      });
    }, 30000);
    return () => window.clearInterval(timer);
  }, [supabaseMode]);

  const currentUser = useMemo(
    () => store.profiles.find((p) => p.id === store.currentUserId) ?? null,
    [store.profiles, store.currentUserId]
  );

  const sessionDeps = useMemo(
    () => ({
      store,
      setStore,
      currentUser,
      navigate: ui.navigate,
      showToast: ui.showToast,
      tr: ui.tr,
    }),
    [store, currentUser, ui.navigate, ui.showToast, ui.tr]
  );

  const session = useSessionActions(sessionDeps);

  const actionDeps = useMemo(
    () => ({
      adapter,
      store,
      setStore,
      currentUser,
      refreshRemoteWorkspace: session.refreshRemoteWorkspace,
      navigate: ui.navigate,
      showToast: ui.showToast,
      tr: ui.tr,
    }),
    [
      adapter,
      store,
      currentUser,
      session.refreshRemoteWorkspace,
      ui.navigate,
      ui.showToast,
      ui.tr,
    ]
  );

  const testing = useTestingActions(actionDeps);
  const community = useCommunityActions(actionDeps);
  const admin = useAdminActions(actionDeps);

  const dataValue = useMemo<AppDataContextValue>(
    () => ({
      store,
      currentUser,
      ...session,
      ...testing,
      ...community,
      ...admin,
    }),
    [store, currentUser, session, testing, community, admin]
  );

  return <AppDataContext.Provider value={dataValue}>{children}</AppDataContext.Provider>;
};

export const AppProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const ui = useAppUi();
  return (
    <AppUiContext.Provider value={ui}>
      <AppDataProvider>{children}</AppDataProvider>
    </AppUiContext.Provider>
  );
};

export function useAppUiState(): AppUiContextValue {
  const ctx = useContext(AppUiContext);
  if (!ctx) throw new Error('useAppUiState debe usarse dentro de AppProvider');
  return ctx;
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData debe usarse dentro de AppProvider');
  return ctx;
}

export function useApp(): AppContextValue {
  const ui = useAppUiState();
  const data = useAppData();
  return useMemo(() => ({...ui, ...data}), [ui, data]);
}
