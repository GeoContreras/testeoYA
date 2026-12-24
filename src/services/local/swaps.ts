import type {CommunityPost, StoreState, SwapMatch} from '../../types';
import {SWAP_WINDOW_MS} from '../../utils/timers';
import {consumeWeeklyQuota} from './communityPosts';
import {hasLifetimeTestedApp} from './reservations';
import {uid} from './storage';

export function createSwapPostAtomic(
  state: StoreState,
  authorId: string,
  appId: string,
  note: string
): StoreState {
  const author = state.profiles.find((p) => p.id === authorId);
  if (!author) throw new Error('Inicia sesión para crear un intercambio.');
  if (author.swapBlockedUntil && new Date(author.swapBlockedUntil).getTime() > Date.now()) {
    throw new Error('Tus intercambios 1 a 1 están bloqueados temporalmente por incumplimiento previo.');
  }
  const app = state.apps.find((a) => a.id === appId && a.creatorId === authorId && a.status !== 'removed');
  if (!app) throw new Error('Elige una aplicación propia válida.');
  const cleanNote = note.trim();
  if (cleanNote.length < 8 || cleanNote.length > 100) {
    throw new Error('La nota debe tener entre 8 y 100 caracteres.');
  }

  const weeklyQuotas = consumeWeeklyQuota(state.weeklyQuotas, authorId, 'swap_1on1');
  const post: CommunityPost = {
    id: uid('swap'),
    kind: 'swap_1on1',
    authorId,
    appId,
    note: cleanNote,
    swapStatus: 'open',
    matchedWithUserId: null,
    matchedAppId: null,
    swapMatchId: null,
    createdAt: new Date().toISOString(),
  };
  return {...state, weeklyQuotas, communityPosts: [post, ...state.communityPosts]};
}

export function acceptSwapAtomic(
  state: StoreState,
  postId: string,
  acceptorId: string,
  offeredAppId: string
): StoreState {
  const post = state.communityPosts.find((p) => p.id === postId && p.kind === 'swap_1on1');
  if (!post || post.swapStatus !== 'open' || !post.appId) {
    throw new Error('Este intercambio ya fue emparejado o no está disponible.');
  }
  if (post.authorId === acceptorId) throw new Error('No puedes aceptar tu propio intercambio.');

  const acceptor = state.profiles.find((p) => p.id === acceptorId);
  const proposer = state.profiles.find((p) => p.id === post.authorId);
  if (!acceptor || !proposer) throw new Error('Perfil no encontrado.');
  if (acceptor.swapBlockedUntil && new Date(acceptor.swapBlockedUntil).getTime() > Date.now()) {
    throw new Error('Tus intercambios están bloqueados por 7 días debido a un incumplimiento previo.');
  }

  const appB = state.apps.find((a) => a.id === offeredAppId && a.creatorId === acceptorId && a.status !== 'removed');
  const appA = state.apps.find((a) => a.id === post.appId);
  if (!appB || !appA) throw new Error('Debes ofrecer al menos 1 app propia válida.');

  if (hasLifetimeTestedApp(state, appA.id, acceptorId) || hasLifetimeTestedApp(state, appB.id, proposer.id)) {
    throw new Error('Alguno de los dos ya probó la app del otro anteriormente (regla de prueba única).');
  }

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const deadlineIso = new Date(now + SWAP_WINDOW_MS).toISOString();
  const matchId = uid('match');
  const subAtoBId = uid('sub');
  const subBtoAId = uid('sub');

  const makeSwapSub = (id: string, appId: string, testerId: string) => ({
    id,
    appId,
    testerId,
    status: 'reserved' as const,
    rewardLocked: 0,
    isSwapTest: true,
    swapMatchId: matchId,
    reservedAt: nowIso,
    reservationExpiresAt: deadlineIso,
    submittedAt: null,
    reviewDeadlineAt: null,
    clarificationUsed: false,
    clarificationNote: null,
    clarificationDeadlineAt: null,
    clarificationResponse: null,
    disputeReason: null,
    resolvedAt: null,
    scoreUx: null,
    scoreUtility: null,
    scoreStability: null,
    overallScore: null,
    firstImpression: '',
    whatWorked: '',
    bugsImprovements: '',
    screenshotDataUrl: null,
    screenshotSizeBytes: null,
    screenshotArchived: false,
    screenshotDeletedAt: null,
    helpfulVoterIds: [],
    createdAt: nowIso,
  });

  const swapMatch: SwapMatch = {
    id: matchId,
    postId,
    userAId: proposer.id,
    appAId: appA.id,
    submissionAtoBId: subAtoBId,
    userBId: acceptor.id,
    appBId: appB.id,
    submissionBtoAId: subBtoAId,
    deadlineAt: deadlineIso,
    status: 'active',
    createdAt: nowIso,
  };

  const communityPosts = state.communityPosts.map((p) =>
    p.id === postId
      ? {...p, swapStatus: 'matched' as const, matchedWithUserId: acceptorId, matchedAppId: appB.id, swapMatchId: matchId}
      : p
  );

  const notifications = [
    {
      id: uid('not'),
      userId: proposer.id,
      type: 'swap_matched' as const,
      title: `Intercambio emparejado con @${acceptor.handle}`,
      body: `Se crearon 2 reservas mutuas de 48h a 0 cr entre ${appA.name} y ${appB.name}.`,
      linkPath: '/my-tests',
      isRead: false,
      createdAt: nowIso,
    },
    ...state.notifications,
  ];

  return {
    ...state,
    communityPosts,
    swapMatches: [swapMatch, ...state.swapMatches],
    submissions: [
      makeSwapSub(subAtoBId, appB.id, proposer.id),
      makeSwapSub(subBtoAId, appA.id, acceptor.id),
      ...state.submissions,
    ],
    notifications,
  };
}
