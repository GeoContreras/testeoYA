import type {StoreState} from '../../types';
import {computeWeeklyTopTesters} from '../../utils/rankings';
import {DAY_MS, getCurrentWeekStartUtc, SWAP_PENALTY_DAYS} from '../../utils/timers';
import {approveSubmissionAtomic} from './approval';
import {prependActivityEvent, uid} from './storage';

export function runExpireReservationsJob(state: StoreState, nowMs = Date.now()): {
  next: StoreState;
  expiredCount: number;
} {
  let expiredCount = 0;
  const releasedByApp = new Map<string, number>();

  const submissions = state.submissions.map((sub) => {
    if (sub.status === 'reserved' && new Date(sub.reservationExpiresAt).getTime() <= nowMs) {
      expiredCount += 1;
      if (!sub.isSwapTest) {
        releasedByApp.set(sub.appId, (releasedByApp.get(sub.appId) ?? 0) + 1);
      }
      return {...sub, status: 'expired' as const};
    }
    return sub;
  });

  if (expiredCount === 0) return {next: state, expiredCount: 0};
  const apps = state.apps.map((app) => {
    const rel = releasedByApp.get(app.id) ?? 0;
    return rel > 0 ? {...app, slotsReserved: Math.max(0, app.slotsReserved - rel)} : app;
  });
  return {next: {...state, submissions, apps}, expiredCount};
}

function runSwapAntiGhostingJob(state: StoreState, nowMs = Date.now()): StoreState {
  const penaltyIso = new Date(nowMs + SWAP_PENALTY_DAYS * DAY_MS).toISOString();
  const blockedUsers = new Set<string>();
  const swapMatches = state.swapMatches.map((m) => {
    if (m.status !== 'active' || new Date(m.deadlineAt).getTime() > nowMs) return m;
    const subA = state.submissions.find((s) => s.id === m.submissionAtoBId);
    const subB = state.submissions.find((s) => s.id === m.submissionBtoAId);
    const aDone = subA && ['pending_review', 'approved'].includes(subA.status);
    const bDone = subB && ['pending_review', 'approved'].includes(subB.status);
    if (aDone && bDone) return {...m, status: 'completed' as const};
    if (aDone && !bDone) blockedUsers.add(m.userBId);
    if (bDone && !aDone) blockedUsers.add(m.userAId);
    return {...m, status: 'ghosted_resolved' as const};
  });

  if (blockedUsers.size === 0) return {...state, swapMatches};
  const profiles = state.profiles.map((p) =>
    blockedUsers.has(p.id) ? {...p, swapBlockedUntil: penaltyIso} : p
  );
  return {...state, swapMatches, profiles};
}

export function runAutoApprove48hJob(state: StoreState, nowMs = Date.now(), forceAllPending = false): {
  next: StoreState;
  approvedCount: number;
  escalatedCount: number;
} {
  let next = runSwapAntiGhostingJob(state, nowMs);
  let approvedCount = 0;
  let escalatedCount = 0;

  const duePending = next.submissions.filter(
    (s) =>
      s.status === 'pending_review' &&
      (forceAllPending || (s.reviewDeadlineAt !== null && new Date(s.reviewDeadlineAt).getTime() <= nowMs))
  );

  for (const sub of duePending) {
    next = approveSubmissionAtomic(next, sub.id, {actorUserId: null, isAuto: true});
    approvedCount += 1;
  }

  const submissions = next.submissions.map((s) => {
    if (
      s.status === 'clarification_requested' &&
      s.clarificationDeadlineAt &&
      new Date(s.clarificationDeadlineAt).getTime() <= nowMs
    ) {
      escalatedCount += 1;
      return {
        ...s,
        status: 'disputed' as const,
        disputeReason: 'Ventana de aclaración de 24h vencida sin respuesta; escalada a revisión.',
      };
    }
    return s;
  });

  return {next: {...next, submissions}, approvedCount, escalatedCount};
}

export function runWeeklyLeagueResetJob(state: StoreState): {next: StoreState; awarded: number} {
  const ranked = computeWeeklyTopTesters(state.profiles, state.submissions);
  const top3 = new Map<string, 1 | 2 | 3>();
  ranked.slice(0, 3).forEach((row, index) => top3.set(row.profile.id, (index + 1) as 1 | 2 | 3));

  const nowIso = new Date().toISOString();
  const notifications = [...state.notifications];
  let communityPosts = state.communityPosts;

  if (ranked[0]) {
    communityPosts = prependActivityEvent(
      communityPosts,
      ranked[0].profile.id,
      `@${ranked[0].profile.handle} cerró la semana en 🥇 1er puesto con ${ranked[0].points} pts.`,
      '/rankings'
    );
  }

  const profiles = state.profiles.map((p) => {
    const badge = top3.get(p.id) ?? null;
    if (badge) {
      notifications.unshift({
        id: uid('not'),
        userId: p.id,
        type: 'weekly_top3',
        title: `Top #${badge} en la Liga Semanal`,
        body: 'Tu perfil luce la medalla del podio semanal de TesteoYA.',
        linkPath: `/@${p.handle}`,
        isRead: false,
        createdAt: nowIso,
      });
    }
    return {...p, weeklyRankBadge: badge};
  });

  return {
    next: {
      ...state,
      profiles,
      notifications,
      communityPosts,
      lastWeeklyResetUtc: getCurrentWeekStartUtc().toISOString(),
    },
    awarded: top3.size,
  };
}

export function runPurgeOldScreenshotsJob(
  state: StoreState,
  nowMs = Date.now(),
  minAgeDays = 30
): {next: StoreState; purgedCount: number; freedBytes: number} {
  const cutoff = nowMs - minAgeDays * DAY_MS;
  let purgedCount = 0;
  let freedBytes = 0;
  const nowIso = new Date(nowMs).toISOString();

  const submissions = state.submissions.map((s) => {
    if (
      s.status === 'approved' &&
      !s.screenshotArchived &&
      s.screenshotDataUrl &&
      s.resolvedAt &&
      new Date(s.resolvedAt).getTime() <= cutoff
    ) {
      purgedCount += 1;
      freedBytes += s.screenshotSizeBytes ?? 50000;
      return {...s, screenshotDataUrl: null, screenshotArchived: true, screenshotDeletedAt: nowIso};
    }
    return s;
  });
  return {next: {...state, submissions}, purgedCount, freedBytes};
}
