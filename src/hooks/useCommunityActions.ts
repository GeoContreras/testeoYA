import {useCallback, type Dispatch, type SetStateAction} from 'react';
import type {Profile, ReportReason, StoreState, WeeklyChestTier} from '../types';
import type {TesteoYAAdapter} from '../services/adapter';
import {isSupabaseConfigured} from '../lib/supabaseClient';
import {
  acceptSupabaseSwap,
  addSupabaseComment,
  claimSupabaseWeeklyChest,
  createSupabaseCallPost,
  createSupabasePollPost,
  createSupabaseReport,
  createSupabaseSwapPost,
  markAllSupabaseNotificationsRead,
  markSupabaseNotificationRead,
  toggleSupabaseHelpfulVote,
  voteSupabasePoll,
} from '../lib/supabaseMutations';
import type {Translator} from '../i18n';
import type {ToastMessage} from './useAppUi';

interface CommunityHookDeps {
  adapter: TesteoYAAdapter;
  store: StoreState;
  setStore: Dispatch<SetStateAction<StoreState>>;
  currentUser: Profile | null;
  refreshRemoteWorkspace: (
    userId: string,
    email: string,
    options?: {forcePublicRefresh?: boolean}
  ) => Promise<void>;
  navigate: (to: string) => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  tr: Translator;
}

export function useCommunityActions({
  adapter,
  store,
  setStore,
  currentUser,
  refreshRemoteWorkspace,
  navigate,
  showToast,
  tr,
}: CommunityHookDeps) {
  const claimWeeklyChest = useCallback(
    async (tier: WeeklyChestTier): Promise<void> => {
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      if (isSupabaseConfigured()) {
        const {credits, xp} = await claimSupabaseWeeklyChest(tier);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email, {forcePublicRefresh: true});
        showToast(
          tr(
            `Cofre reclamado: +${credits} créditos y +${xp} XP.`,
            `Chest claimed: +${credits} credits & +${xp} XP.`
          ),
          'success'
        );
        return;
      }

      const {next, credits, xp} = adapter.claimWeeklyChest(store, currentUser.id, tier);
      setStore(next);
      showToast(
        tr(
          `Cofre reclamado: +${credits} créditos y +${xp} XP.`,
          `Chest claimed: +${credits} credits & +${xp} XP.`
        ),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, navigate, showToast, tr]
  );

  const toggleHelpful = useCallback(
    async (submissionId: string): Promise<void> => {
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      if (isSupabaseConfigured()) {
        try {
          await toggleSupabaseHelpfulVote(submissionId);
          setStore((prev) => ({
            ...prev,
            submissions: prev.submissions.map((s) => {
              if (s.id !== submissionId) return s;
              const already = s.helpfulVoterIds.includes(currentUser.id);
              return {
                ...s,
                helpfulVoterIds: already
                  ? s.helpfulVoterIds.filter((id) => id !== currentUser.id)
                  : [...s.helpfulVoterIds, currentUser.id],
              };
            }),
          }));
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
        return;
      }

      try {
        setStore(adapter.toggleHelpfulVote(store, submissionId, currentUser.id));
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, navigate, showToast]
  );

  const addComment = useCallback(
    async (submissionId: string, body: string, parentId: string | null = null): Promise<void> => {
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      if (isSupabaseConfigured()) {
        const inserted = await addSupabaseComment(submissionId, currentUser.id, body, parentId);
        setStore((prev) => ({
          ...prev,
          comments: [...prev.comments, inserted],
        }));
        showToast(tr('Comentario publicado.', 'Comment posted.'), 'success');
        return;
      }

      setStore(adapter.addComment(store, submissionId, currentUser.id, body, parentId));
      showToast(tr('Comentario publicado.', 'Comment posted.'), 'success');
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, navigate, showToast, tr]
  );

  const createSwapPost = useCallback(
    async (appId: string, note: string): Promise<void> => {
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      if (isSupabaseConfigured()) {
        await createSupabaseSwapPost(appId, note);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email);
        showToast(
          tr(
            'Propuesta de intercambio 1 a 1 publicada en Comunidad.',
            '1-on-1 swap proposal posted in Community.'
          ),
          'success'
        );
        return;
      }

      setStore(adapter.createSwapPost(store, currentUser.id, appId, note));
      showToast(
        tr(
          'Propuesta de intercambio 1 a 1 publicada en Comunidad.',
          '1-on-1 swap proposal posted in Community.'
        ),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, navigate, showToast, tr]
  );

  const acceptSwap = useCallback(
    async (postId: string, offeredAppId: string): Promise<void> => {
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      if (isSupabaseConfigured()) {
        await acceptSupabaseSwap(postId, offeredAppId);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email);
        showToast(
          tr(
            'Intercambio emparejado: 2 reservas mutuas de 48h creadas a 0 cr.',
            'Swap matched: 2 mutual 48h reservations created at 0 cr.'
          ),
          'success'
        );
        return;
      }

      setStore(adapter.acceptSwap(store, postId, currentUser.id, offeredAppId));
      showToast(
        tr(
          'Intercambio emparejado: 2 reservas mutuas de 48h creadas a 0 cr.',
          'Swap matched: 2 mutual 48h reservations created at 0 cr.'
        ),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, navigate, showToast, tr]
  );

  const createPollPost = useCallback(
    async (question: string, options: string[]): Promise<void> => {
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      if (isSupabaseConfigured()) {
        await createSupabasePollPost(question, options);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email);
        showToast(
          tr(
            'Encuesta rápida publicada (cierre automático en 72h).',
            'Quick poll published (auto-closes in 72h).'
          ),
          'success'
        );
        return;
      }

      setStore(adapter.createPollPost(store, currentUser.id, question, options));
      showToast(
        tr(
          'Encuesta rápida publicada (cierre automático en 72h).',
          'Quick poll published (auto-closes in 72h).'
        ),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, navigate, showToast, tr]
  );

  const votePoll = useCallback(
    async (postId: string, optionId: string): Promise<void> => {
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      if (isSupabaseConfigured()) {
        await voteSupabasePoll(postId, optionId);
        setStore((prev) => ({
          ...prev,
          communityPosts: prev.communityPosts.map((post) => {
            if (post.id !== postId || !post.options) return post;
            return {
              ...post,
              options: post.options.map((opt) => {
                const withoutUser = opt.voterIds.filter((id) => id !== currentUser.id);
                return opt.id === optionId
                  ? {...opt, voterIds: [...withoutUser, currentUser.id]}
                  : {...opt, voterIds: withoutUser};
              }),
            };
          }),
        }));
        showToast(tr('Voto registrado.', 'Vote recorded.'), 'success');
        return;
      }

      setStore(adapter.votePoll(store, postId, optionId, currentUser.id));
      showToast(tr('Voto registrado.', 'Vote recorded.'), 'success');
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, navigate, showToast, tr]
  );

  const createCallPost = useCallback(
    async (appId: string, note: string): Promise<void> => {
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      if (isSupabaseConfigured()) {
        await createSupabaseCallPost(appId, note);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email);
        showToast(
          tr(
            'Convocatoria publicada en el stream de Comunidad.',
            'Call for testers posted in Community stream.'
          ),
          'success'
        );
        return;
      }

      setStore(adapter.createCallPost(store, currentUser.id, appId, note));
      showToast(
        tr(
          'Convocatoria publicada en el stream de Comunidad.',
          'Call for testers posted in Community stream.'
        ),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, navigate, showToast, tr]
  );

  const submitReport = useCallback(
    async (
      targetAppId: string | null,
      targetSubmissionId: string | null,
      reason: ReportReason,
      details: string
    ): Promise<void> => {
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      if (isSupabaseConfigured()) {
        try {
          await createSupabaseReport(
            currentUser.id,
            targetAppId,
            targetSubmissionId,
            reason,
            details
          );
          showToast(
            tr('Reporte enviado al equipo de moderación.', 'Report sent to moderation team.'),
            'success'
          );
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
        return;
      }

      setStore(
        adapter.createReport(store, currentUser.id, targetAppId, targetSubmissionId, reason, details)
      );
      showToast(
        tr('Reporte enviado al equipo de moderación.', 'Report sent to moderation team.'),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, navigate, showToast, tr]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      setStore((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? {...n, isRead: true} : n
        ),
      }));
      if (isSupabaseConfigured()) {
        void markSupabaseNotificationRead(notificationId).catch(() => undefined);
      }
    },
    [setStore]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? {...n, isRead: true} : n
      ),
    }));
    if (isSupabaseConfigured()) {
      void markAllSupabaseNotificationsRead(currentUser.id).catch(() => undefined);
    }
  }, [currentUser, setStore]);

  return {
    claimWeeklyChest,
    toggleHelpful,
    addComment,
    createSwapPost,
    acceptSwap,
    createPollPost,
    votePoll,
    createCallPost,
    submitReport,
    markNotificationRead,
    markAllNotificationsRead,
  };
}
