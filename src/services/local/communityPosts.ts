import {
  WEEKLY_COMMUNITY_QUOTA_LIMIT,
  type CommunityCreatableKind,
  type CommunityPost,
  type StoreState,
  type WeeklyQuotaRecord,
} from '../../types';
import {getUtcWeekKey, POLL_DURATION_MS} from '../../utils/timers';
import {uid} from './storage';

export function getUserWeeklyQuota(
  quotas: WeeklyQuotaRecord[],
  userId: string,
  now = new Date()
): WeeklyQuotaRecord {
  const weekKey = getUtcWeekKey(now);
  return (
    quotas.find((q) => q.userId === userId && q.weekKeyUtc === weekKey) ?? {
      userId,
      weekKeyUtc: weekKey,
      swap_1on1: 0,
      poll: 0,
      call_for_testers: 0,
    }
  );
}

export function consumeWeeklyQuota(
  quotas: WeeklyQuotaRecord[],
  userId: string,
  kind: CommunityCreatableKind
): WeeklyQuotaRecord[] {
  const current = getUserWeeklyQuota(quotas, userId);
  if (current[kind] >= WEEKLY_COMMUNITY_QUOTA_LIMIT) {
    throw new Error('Alcanzaste tu cuota semanal (2/2) para este tipo de publicación. Se reinicia el lunes 00:00 UTC.');
  }
  const updated: WeeklyQuotaRecord = {...current, [kind]: current[kind] + 1};
  const exists = quotas.some((q) => q.userId === userId && q.weekKeyUtc === current.weekKeyUtc);
  return exists
    ? quotas.map((q) => (q.userId === userId && q.weekKeyUtc === current.weekKeyUtc ? updated : q))
    : [...quotas, updated];
}

export function createPollPostAtomic(
  state: StoreState,
  authorId: string,
  question: string,
  options: string[]
): StoreState {
  const cleanQ = question.trim();
  const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
  if (cleanQ.length < 8 || cleanQ.length > 120) {
    throw new Error('La pregunta debe tener entre 8 y 120 caracteres.');
  }
  if (cleanOpts.length < 2 || cleanOpts.length > 3) {
    throw new Error('La encuesta debe tener entre 2 y 3 opciones.');
  }
  const weeklyQuotas = consumeWeeklyQuota(state.weeklyQuotas, authorId, 'poll');
  const now = Date.now();
  const post: CommunityPost = {
    id: uid('poll'),
    kind: 'poll',
    authorId,
    question: cleanQ,
    options: cleanOpts.map((label, idx) => ({id: `opt-${idx + 1}`, label, voterIds: []})),
    closesAt: new Date(now + POLL_DURATION_MS).toISOString(),
    createdAt: new Date(now).toISOString(),
  };
  return {...state, weeklyQuotas, communityPosts: [post, ...state.communityPosts]};
}

export function votePollAtomic(
  state: StoreState,
  postId: string,
  optionId: string,
  voterId: string
): StoreState {
  const post = state.communityPosts.find((p) => p.id === postId && p.kind === 'poll');
  if (!post || !post.options) throw new Error('Encuesta no encontrada.');
  if (post.closesAt && new Date(post.closesAt).getTime() <= Date.now()) {
    throw new Error('Esta encuesta ya cerró.');
  }
  if (post.options.some((o) => o.voterIds.includes(voterId))) {
    throw new Error('Solo se permite 1 voto por encuesta.');
  }

  const communityPosts = state.communityPosts.map((p) =>
    p.id === postId && p.options
      ? {
          ...p,
          options: p.options.map((opt) =>
            opt.id === optionId ? {...opt, voterIds: [...opt.voterIds, voterId]} : opt
          ),
        }
      : p
  );
  return {...state, communityPosts};
}

export function createCallPostAtomic(
  state: StoreState,
  authorId: string,
  appId: string,
  note: string
): StoreState {
  const app = state.apps.find((a) => a.id === appId && a.creatorId === authorId && a.status === 'active');
  if (!app) throw new Error('Selecciona una app propia activa.');
  const freeSlots = app.slotsTotal - app.slotsReserved - app.slotsCompleted;
  if (freeSlots <= 0) throw new Error('Tu app no tiene cupos libres para promocionar.');
  const cleanNote = note.trim();
  if (cleanNote.length < 8 || cleanNote.length > 100) {
    throw new Error('El mensaje debe tener entre 8 y 100 caracteres.');
  }

  const weeklyQuotas = consumeWeeklyQuota(state.weeklyQuotas, authorId, 'call_for_testers');
  const post: CommunityPost = {
    id: uid('call'),
    kind: 'call_for_testers',
    authorId,
    appId,
    note: cleanNote,
    createdAt: new Date().toISOString(),
  };
  return {...state, weeklyQuotas, communityPosts: [post, ...state.communityPosts]};
}
