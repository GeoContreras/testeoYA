import type {StoreState, WeeklyChestTier} from '../../types';
import {
  getWeeklyChestStatus,
  WEEKLY_CHESTS,
  XP_PER_HELPFUL_VOTE,
} from '../../utils/gamification';
import {prependActivityEvent, uid} from './storage';

export function claimWeeklyChestAtomic(
  state: StoreState,
  userId: string,
  tier: WeeklyChestTier
): {next: StoreState; credits: number; xp: number} {
  const user = state.profiles.find((p) => p.id === userId);
  if (!user) throw new Error('Inicia sesión para reclamar cofres.');

  const status = getWeeklyChestStatus(userId, state.submissions, state.chestClaims);
  const chest = status.chests.find((c) => c.tier === tier);
  const def = WEEKLY_CHESTS.find((c) => c.tier === tier);
  if (!chest || !def) throw new Error('Cofre inválido.');
  if (chest.state === 'claimed') throw new Error(`Ya reclamaste el Cofre ${def.label} esta semana.`);
  if (chest.state === 'locked') {
    throw new Error(
      `Necesitas ${def.requiredDistinctApps} pruebas aprobadas de apps distintas esta semana (llevas ${status.distinctCount}).`
    );
  }

  const nowIso = new Date().toISOString();
  const newBalance = user.creditsBalance + def.creditsReward;
  const unlocked = new Set(user.unlockedAvatarItems);
  def.unlocksAvatarItems?.forEach((item) => unlocked.add(item));

  const profiles = state.profiles.map((p) =>
    p.id === userId
      ? {
          ...p,
          creditsBalance: newBalance,
          xpPoints: p.xpPoints + def.xpReward,
          unlockedAvatarItems: Array.from(unlocked),
        }
      : p
  );

  const chestClaims = [
    {
      id: uid('chest'),
      userId,
      weekKeyUtc: status.weekKey,
      tier,
      creditsAwarded: def.creditsReward,
      xpAwarded: def.xpReward,
      claimedAt: nowIso,
    },
    ...state.chestClaims,
  ];

  const ledger = [
    {
      id: uid('led'),
      userId,
      delta: def.creditsReward,
      balanceAfter: newBalance,
      txType: 'weekly_chest_reward' as const,
      refAppId: null,
      refSubmissionId: null,
      note: `Cofre Semanal ${def.label} (${def.requiredDistinctApps} apps distintas) · +${def.xpReward} XP`,
      createdAt: nowIso,
    },
    ...state.ledger,
  ];

  const notifications = [
    {
      id: uid('not'),
      userId,
      type: 'chest_claimed' as const,
      title: `Cofre ${def.label} reclamado (+${def.creditsReward} cr)`,
      body:
        def.tier === 'gold'
          ? `Sumaste +${def.creditsReward} cr, +${def.xpReward} XP y desbloqueaste corona dorada y visor tech.`
          : `Sumaste +${def.creditsReward} cr y +${def.xpReward} XP esta semana.`,
      linkPath: `/@${user.handle}`,
      isRead: false,
      createdAt: nowIso,
    },
    ...state.notifications,
  ];

  const communityPosts =
    def.tier === 'gold'
      ? prependActivityEvent(
          state.communityPosts,
          userId,
          `@${user.handle} reclamó el Cofre Oro 🏆 semanal (+${def.creditsReward} cr y accesorio exclusivo).`,
          `/@${user.handle}`
        )
      : state.communityPosts;

  return {
    next: {...state, profiles, chestClaims, ledger, notifications, communityPosts},
    credits: def.creditsReward,
    xp: def.xpReward,
  };
}

export function toggleHelpfulVoteAtomic(
  state: StoreState,
  submissionId: string,
  voterId: string
): StoreState {
  const sub = state.submissions.find((s) => s.id === submissionId);
  if (!sub || sub.status !== 'approved') return state;
  if (sub.testerId === voterId) {
    throw new Error('No puedes votar como útil tu propia reseña.');
  }

  const already = sub.helpfulVoterIds.includes(voterId);
  const submissions = state.submissions.map((s) => {
    if (s.id !== submissionId) return s;
    const nextVoters = already
      ? s.helpfulVoterIds.filter((id) => id !== voterId)
      : [...s.helpfulVoterIds, voterId];
    return {...s, helpfulVoterIds: nextVoters};
  });

  const xpDelta = already ? -XP_PER_HELPFUL_VOTE : XP_PER_HELPFUL_VOTE;
  const profiles = state.profiles.map((p) =>
    p.id === sub.testerId ? {...p, xpPoints: Math.max(0, p.xpPoints + xpDelta)} : p
  );

  return {...state, submissions, profiles};
}

export function addReviewCommentAtomic(
  state: StoreState,
  submissionId: string,
  authorId: string,
  body: string,
  parentId: string | null = null
): StoreState {
  const clean = body.trim();
  if (clean.length < 2 || clean.length > 1000) {
    throw new Error('El comentario debe tener entre 2 y 1000 caracteres.');
  }
  const sub = state.submissions.find((s) => s.id === submissionId);
  if (!sub) throw new Error('Reseña no encontrada.');
  const app = state.apps.find((a) => a.id === sub.appId);
  const author = state.profiles.find((p) => p.id === authorId);
  const nowIso = new Date().toISOString();

  const newComment = {
    id: uid('cmt'),
    submissionId,
    authorId,
    parentId,
    body: clean,
    createdAt: nowIso,
  };

  const notifyUserId = parentId
    ? state.comments.find((c) => c.id === parentId)?.authorId ?? sub.testerId
    : sub.testerId;

  const notifications =
    notifyUserId && notifyUserId !== authorId
      ? [
          {
            id: uid('not'),
            userId: notifyUserId,
            type: 'comment_reply' as const,
            title: 'Nueva respuesta en reseña',
            body: `@${author?.handle ?? 'usuario'} respondió en ${app?.name ?? 'una reseña'}.`,
            linkPath: app ? `/app/${app.slug}` : '/',
            isRead: false,
            createdAt: nowIso,
          },
          ...state.notifications,
        ]
      : state.notifications;

  return {...state, comments: [...state.comments, newComment], notifications};
}
