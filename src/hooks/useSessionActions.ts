import {useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction} from 'react';
import type {AvatarConfig, Profile, StoreState, UserPrimaryRole} from '../types';
import {getSupabaseClient, isSupabaseConfigured} from '../lib/supabaseClient';
import {runSupabaseGooglePopupOAuth} from '../lib/supabaseOAuthPopup';
import {
  completeSupabaseOnboarding,
  fetchSupabaseProfile,
  fetchSupabasePublicSnapshot,
  fetchSupabaseWorkspaceData,
  invalidatePublicSnapshotCache,
  updateSupabaseProfile,
} from '../lib/supabaseSync';
import {validateExternalHttpsUrl} from '../utils/urlSafety';
import type {Translator} from '../i18n';
import type {ToastMessage} from './useAppUi';

export type AuthStatus = 'checking' | 'anonymous' | 'needs_onboarding' | 'authenticated';

export interface PendingGoogleUser {
  id: string;
  email: string;
}

interface SessionHookDeps {
  store: StoreState;
  setStore: Dispatch<SetStateAction<StoreState>>;
  currentUser: Profile | null;
  navigate: (to: string) => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  tr: Translator;
}

export function useSessionActions({
  setStore,
  currentUser,
  navigate,
  showToast,
  tr,
}: SessionHookDeps) {
  const [authStatus, setAuthStatus] = useState<AuthStatus>(
    isSupabaseConfigured() ? 'checking' : 'anonymous'
  );
  const [pendingGoogleUser, setPendingGoogleUser] = useState<PendingGoogleUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Evita hidrataciones duplicadas entre getSession() y onAuthStateChange() al cargar la app.
  const activeHydrationRef = useRef<{userId: string; promise: Promise<void>} | null>(null);
  const lastHydratedUserIdRef = useRef<string | null>(null);

  const ensurePublicSnapshot = useCallback(
    async (options?: {forceRefresh?: boolean}) => {
      const snapshot = await fetchSupabasePublicSnapshot(options);
      if (!snapshot) return;
      setStore((prev) => {
        const ownProfile = prev.currentUserId
          ? prev.profiles.find((p) => p.id === prev.currentUserId) ?? null
          : null;
        const mergedProfiles = ownProfile
          ? [ownProfile, ...snapshot.profiles.filter((p) => p.id !== ownProfile.id)]
          : snapshot.profiles;
        return {
          ...prev,
          profiles: mergedProfiles,
          apps: snapshot.apps,
        };
      });
    },
    [setStore]
  );

  const refreshRemoteWorkspace = useCallback(
    async (
      userId: string,
      email: string,
      options?: {forcePublicRefresh?: boolean}
    ): Promise<void> => {
      if (!isSupabaseConfigured()) return;
      const [profile, snapshot] = await Promise.all([
        fetchSupabaseProfile(userId, email),
        fetchSupabasePublicSnapshot({forceRefresh: options?.forcePublicRefresh}),
      ]);

      const isAdmin = Boolean(profile && profile.systemRole === 'admin' && !profile.isSuspended);
      const profileLookup = new Map<string, Profile>();
      for (const p of snapshot?.profiles ?? []) profileLookup.set(p.id, p);
      if (profile) profileLookup.set(profile.id, profile);

      const workspace = profile
        ? await fetchSupabaseWorkspaceData(userId, isAdmin, profileLookup)
        : null;

      setStore((prev) => {
        const baseProfiles = workspace?.adminProfiles ?? snapshot?.profiles ?? prev.profiles;
        const mergedProfiles = profile
          ? [profile, ...baseProfiles.filter((p) => p.id !== profile.id)]
          : baseProfiles;
        return {
          ...prev,
          profiles: mergedProfiles,
          apps: snapshot?.apps ?? prev.apps,
          submissions: workspace?.submissions ?? prev.submissions,
          comments: workspace?.comments ?? prev.comments,
          communityPosts: workspace?.communityPosts ?? prev.communityPosts,
          swapMatches: workspace?.swapMatches ?? prev.swapMatches,
          weeklyQuotas: workspace?.weeklyQuotas ?? prev.weeklyQuotas,
          chestClaims: workspace?.chestClaims ?? prev.chestClaims,
          notifications: workspace?.notifications ?? prev.notifications,
          ledger: workspace?.ledger ?? prev.ledger,
          reports: workspace?.reports ?? prev.reports,
          auditLogs: workspace?.auditLogs ?? prev.auditLogs,
          currentUserId: profile ? profile.id : prev.currentUserId,
        };
      });
    },
    [setStore]
  );

  const hydrateFromSession = useCallback(
    async (userId: string, email: string, options?: {force?: boolean}) => {
      if (
        !options?.force &&
        activeHydrationRef.current &&
        activeHydrationRef.current.userId === userId
      ) {
        return activeHydrationRef.current.promise;
      }

      if (!options?.force && lastHydratedUserIdRef.current === userId) {
        return;
      }

      const task = (async () => {
        const [profile, snapshot] = await Promise.all([
          fetchSupabaseProfile(userId, email),
          fetchSupabasePublicSnapshot(),
        ]);

        const isAdmin = Boolean(profile && profile.systemRole === 'admin' && !profile.isSuspended);
        const profileLookup = new Map<string, Profile>();
        for (const p of snapshot?.profiles ?? []) profileLookup.set(p.id, p);
        if (profile) profileLookup.set(profile.id, profile);

        const workspace =
          profile && !profile.isSuspended
            ? await fetchSupabaseWorkspaceData(userId, isAdmin, profileLookup)
            : null;

        setStore((prev) => {
          const baseProfiles = workspace?.adminProfiles ?? snapshot?.profiles ?? prev.profiles;
          const mergedProfiles = profile
            ? [profile, ...baseProfiles.filter((p) => p.id !== profile.id)]
            : baseProfiles;
          return {
            ...prev,
            profiles: mergedProfiles,
            apps: snapshot?.apps ?? prev.apps,
            submissions: workspace?.submissions ?? prev.submissions,
            comments: workspace?.comments ?? prev.comments,
            communityPosts: workspace?.communityPosts ?? prev.communityPosts,
            swapMatches: workspace?.swapMatches ?? prev.swapMatches,
            weeklyQuotas: workspace?.weeklyQuotas ?? prev.weeklyQuotas,
            chestClaims: workspace?.chestClaims ?? prev.chestClaims,
            notifications: workspace?.notifications ?? prev.notifications,
            ledger: workspace?.ledger ?? prev.ledger,
            reports: workspace?.reports ?? prev.reports,
            auditLogs: workspace?.auditLogs ?? prev.auditLogs,
            currentUserId: profile && !profile.isSuspended ? profile.id : null,
          };
        });

        lastHydratedUserIdRef.current = userId;

        if (!profile) {
          setPendingGoogleUser({id: userId, email});
          setAuthStatus('needs_onboarding');
        } else if (profile.isSuspended) {
          setAuthError(
            tr(
              'Esta cuenta se encuentra suspendida por moderación.',
              'This account is suspended by moderation.'
            )
          );
          setPendingGoogleUser(null);
          setAuthStatus('anonymous');
        } else {
          setPendingGoogleUser(null);
          setAuthStatus('authenticated');
        }
      })().finally(() => {
        if (activeHydrationRef.current?.userId === userId) {
          activeHydrationRef.current = null;
        }
      });

      activeHydrationRef.current = {userId, promise: task};
      return task;
    },
    [setStore, tr]
  );

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setAuthStatus('anonymous');
      return;
    }

    let mounted = true;
    const syncInitial = async () => {
      try {
        const {data} = await client.auth.getSession();
        if (!mounted) return;
        const user = data.session?.user;
        if (user?.id && user.email) {
          await hydrateFromSession(user.id, user.email);
        } else {
          // Visitante anónimo en portada: 0 lecturas de catálogo hasta que entre a /explore o inicie sesión.
          lastHydratedUserIdRef.current = null;
          setStore((prev) => ({...prev, currentUserId: null}));
          setAuthStatus('anonymous');
        }
      } catch {
        if (mounted) setAuthStatus('anonymous');
      }
    };

    void syncInitial();

    const {data: sub} = client.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'TOKEN_REFRESHED') {
        return;
      }
      const user = session?.user;
      if (user?.id && user.email) {
        void hydrateFromSession(user.id, user.email);
      } else {
        lastHydratedUserIdRef.current = null;
        setPendingGoogleUser(null);
        setStore((prev) => ({...prev, currentUserId: null}));
        setAuthStatus('anonymous');
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [hydrateFromSession, setStore]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const client = getSupabaseClient();
    if (!client) {
      const msg = tr(
        'El inicio de sesión con Google no está disponible en este momento. Inténtalo más tarde.',
        'Google sign-in is unavailable right now. Please try again later.'
      );
      setAuthError(msg);
      showToast(msg, 'error');
      return;
    }

    setAuthLoading(true);
    try {
      const result = await runSupabaseGooglePopupOAuth(client);
      if (result.status === 'authenticated') {
        const {data} = await client.auth.getSession();
        const user = data.session?.user;
        if (user?.id && user.email) {
          // Reutiliza la hidratación en vuelo de onAuthStateChange para evitar doble carga paralela.
          await hydrateFromSession(user.id, user.email);
        }
      }
    } catch (err) {
      const msg =
        (err as Error).message ||
        tr('No se pudo iniciar sesión con Google.', 'Could not sign in with Google.');
      setAuthError(msg);
      showToast(msg, 'error');
    } finally {
      setAuthLoading(false);
    }
  }, [hydrateFromSession, showToast, tr]);

  const signOut = useCallback(async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut().catch(() => undefined);
    }
    lastHydratedUserIdRef.current = null;
    invalidatePublicSnapshotCache();
    setPendingGoogleUser(null);
    setAuthStatus('anonymous');
    setStore((prev) => ({
      ...prev,
      currentUserId: null,
      notifications: [],
      ledger: [],
      reports: [],
      auditLogs: [],
      chestClaims: [],
      weeklyQuotas: [],
    }));
    showToast(tr('Sesión cerrada.', 'Signed out.'));
    navigate('/');
  }, [setStore, navigate, showToast, tr]);

  const completeOnboarding = useCallback(
    async (input: {
      handle: string;
      primaryRole: UserPrimaryRole;
      bio: string;
      socialUrl: string;
      avatarConfig: AvatarConfig;
    }) => {
      if (!pendingGoogleUser) {
        throw new Error(
          tr(
            'Primero inicia sesión con tu cuenta de Google.',
            'Please sign in with your Google account first.'
          )
        );
      }
      const cleanHandle = input.handle.trim().replace(/^@/, '');
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(cleanHandle)) {
        throw new Error(
          tr(
            'El @handle debe tener 3 a 24 caracteres (letras, números o guion bajo).',
            'Your @handle must be 3–24 characters (letters, numbers, or underscore).'
          )
        );
      }
      if (input.bio.trim().length > 120) {
        throw new Error(
          tr('La biografía no puede superar 120 caracteres.', 'Bio cannot exceed 120 characters.')
        );
      }
      if (input.socialUrl.trim() && !validateExternalHttpsUrl(input.socialUrl).valid) {
        throw new Error(
          tr('El enlace social debe comenzar con https://.', 'Social link must start with https://.')
        );
      }

      const profile = await completeSupabaseOnboarding({
        userId: pendingGoogleUser.id,
        email: pendingGoogleUser.email,
        handle: cleanHandle,
        primaryRole: input.primaryRole,
        bio: input.bio,
        socialUrl: input.socialUrl,
        avatarConfig: input.avatarConfig,
      });

      await refreshRemoteWorkspace(profile.id, profile.email, {forcePublicRefresh: true});
      setPendingGoogleUser(null);
      setAuthStatus('authenticated');
      showToast(
        profile.systemRole === 'admin'
          ? tr(
              `Perfil administrador @${profile.handle} activado con créditos ilimitados.`,
              `Admin profile @${profile.handle} activated with unlimited credits.`
            )
          : tr(
              `Perfil @${profile.handle} creado. Recibiste +${profile.creditsBalance} créditos iniciales.`,
              `Profile @${profile.handle} created. You received +${profile.creditsBalance} starter credits.`
            ),
        'success'
      );
      navigate('/');
    },
    [pendingGoogleUser, refreshRemoteWorkspace, navigate, showToast, tr]
  );

  const updateProfile = useCallback(
    async (patch: {
      primaryRole: UserPrimaryRole;
      bio: string;
      socialUrl: string;
      avatarConfig: AvatarConfig;
    }) => {
      if (!currentUser) return;
      if (patch.bio.trim().length > 120) {
        throw new Error(
          tr('La biografía no puede superar 120 caracteres.', 'Bio cannot exceed 120 characters.')
        );
      }
      if (patch.socialUrl.trim()) {
        const check = validateExternalHttpsUrl(patch.socialUrl);
        if (!check.valid) {
          throw new Error(
            tr(
              'El enlace social debe comenzar con https://.',
              'Social link must start with https://.'
            )
          );
        }
      }
      await updateSupabaseProfile(currentUser.id, patch);
      setStore((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === currentUser.id
            ? {
                ...p,
                primaryRole: patch.primaryRole,
                bio: patch.bio.trim(),
                socialUrl: patch.socialUrl.trim(),
                avatarConfig: patch.avatarConfig,
              }
            : p
        ),
      }));
      showToast(tr('Perfil actualizado.', 'Profile updated.'), 'success');
    },
    [currentUser, setStore, showToast, tr]
  );

  return {
    authStatus,
    pendingGoogleUser,
    authLoading,
    authError,
    ensurePublicSnapshot,
    refreshRemoteWorkspace,
    signInWithGoogle,
    signOut,
    completeOnboarding,
    updateProfile,
  };
}
