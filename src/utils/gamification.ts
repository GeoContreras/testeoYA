import type {
  ActivityHeatmapDay,
  AppCampaign,
  Profile,
  SwapMatch,
  TestSubmission,
  TesterLevelInfo,
  WeeklyChestClaim,
  WeeklyChestDefinition,
} from '../types';
import {DAY_MS, getCurrentWeekStartUtc, getUtcWeekKey} from './timers';

export const XP_PER_APPROVED_TEST = 15;
export const XP_PER_HELPFUL_VOTE = 3;

export const TESTER_LEVEL_THRESHOLDS: {level: number; minXp: number; title: string}[] = [
  {level: 1, minXp: 0, title: 'Explorador'},
  {level: 2, minXp: 40, title: 'Observador'},
  {level: 3, minXp: 100, title: 'Cazador de Bugs'},
  {level: 4, minXp: 190, title: 'Analista Indie'},
  {level: 5, minXp: 310, title: 'Auditor UX'},
  {level: 6, minXp: 460, title: 'QA Veterano'},
  {level: 7, minXp: 650, title: 'Especialista Beta'},
  {level: 8, minXp: 880, title: 'Arquitecto QA'},
  {level: 9, minXp: 1150, title: 'Leyenda TesteoYA'},
];

export const WEEKLY_CHESTS: WeeklyChestDefinition[] = [
  {
    tier: 'bronze',
    label: 'Bronce',
    icon: '📦',
    requiredDistinctApps: 3,
    creditsReward: 2,
    xpReward: 20,
  },
  {
    tier: 'silver',
    label: 'Plata',
    icon: '🧰',
    requiredDistinctApps: 6,
    creditsReward: 3,
    xpReward: 45,
  },
  {
    tier: 'gold',
    label: 'Oro',
    icon: '🏆',
    requiredDistinctApps: 10,
    creditsReward: 5,
    xpReward: 90,
    unlocksAvatarItems: ['crown-gold', 'visor-tech'],
  },
];

export function computeTesterLevel(xpPoints: number): TesterLevelInfo {
  const safeXp = Math.max(0, xpPoints);
  let current = TESTER_LEVEL_THRESHOLDS[0];
  let next: (typeof TESTER_LEVEL_THRESHOLDS)[number] | null = TESTER_LEVEL_THRESHOLDS[1];

  for (let i = 0; i < TESTER_LEVEL_THRESHOLDS.length; i++) {
    if (safeXp >= TESTER_LEVEL_THRESHOLDS[i].minXp) {
      current = TESTER_LEVEL_THRESHOLDS[i];
      next = TESTER_LEVEL_THRESHOLDS[i + 1] ?? null;
    }
  }

  const progressPercent = next
    ? Math.min(100, Math.round(((safeXp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;

  return {
    level: current.level,
    title: current.title,
    currentXp: safeXp,
    levelMinXp: current.minXp,
    nextLevelXp: next ? next.minXp : null,
    progressPercent,
  };
}

function countWeeklyDistinctApprovedApps(
  submissions: TestSubmission[],
  userId: string,
  now = new Date()
): number {
  const weekStartMs = getCurrentWeekStartUtc(now).getTime();
  const distinctApps = new Set<string>();
  for (const sub of submissions) {
    if (sub.testerId !== userId || sub.status !== 'approved' || !sub.resolvedAt) continue;
    if (new Date(sub.resolvedAt).getTime() >= weekStartMs) {
      distinctApps.add(sub.appId);
    }
  }
  return distinctApps.size;
}

export function getWeeklyChestStatus(
  userId: string,
  submissions: TestSubmission[],
  claims: WeeklyChestClaim[],
  now = new Date()
) {
  const weekKey = getUtcWeekKey(now);
  const distinctCount = countWeeklyDistinctApprovedApps(submissions, userId, now);
  const claimedSet = new Set(
    claims.filter((c) => c.userId === userId && c.weekKeyUtc === weekKey).map((c) => c.tier)
  );

  return {
    weekKey,
    distinctCount,
    chests: WEEKLY_CHESTS.map((def) => {
      const isClaimed = claimedSet.has(def.tier);
      const isReady = !isClaimed && distinctCount >= def.requiredDistinctApps;
      return {
        ...def,
        state: isClaimed ? ('claimed' as const) : isReady ? ('ready' as const) : ('locked' as const),
      };
    }),
  };
}

export function build90DayHeatmap(
  submissions: TestSubmission[],
  userId: string,
  now = new Date()
): ActivityHeatmapDay[] {
  const counts = new Map<string, number>();
  for (const sub of submissions) {
    if (sub.testerId !== userId) continue;
    const dateIso = sub.resolvedAt ?? sub.submittedAt ?? sub.createdAt;
    const key = dateIso.slice(0, 10);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const days: ActivityHeatmapDay[] = [];
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (let i = 89; i >= 0; i--) {
    const key = new Date(todayUtc - i * DAY_MS).toISOString().slice(0, 10);
    const count = counts.get(key) ?? 0;
    const intensity: ActivityHeatmapDay['intensity'] =
      count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count === 3 ? 3 : 4;
    days.push({dateKey: key, count, intensity});
  }
  return days;
}

export interface StreakStats {
  currentStreakDays: number;
  bestStreakDays: number;
  activeToday: boolean;
  totalActiveDays: number;
}

export function computeTesterStreak(
  submissions: TestSubmission[],
  userId: string,
  now = new Date()
): StreakStats {
  const activeDayMs = new Set<number>();

  for (const sub of submissions) {
    if (sub.testerId !== userId) continue;
    if (sub.status === 'expired' || sub.status === 'rejected') continue;
    if (sub.status === 'reserved' && !sub.submittedAt) continue;
    const dateIso = sub.resolvedAt ?? sub.submittedAt ?? sub.createdAt;
    const [y, m, d] = dateIso.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) continue;
    activeDayMs.add(Date.UTC(y, m - 1, d));
  }

  if (activeDayMs.size === 0) {
    return {currentStreakDays: 0, bestStreakDays: 0, activeToday: false, totalActiveDays: 0};
  }

  const sortedDays = Array.from(activeDayMs).sort((a, b) => a - b);
  let best = 1;
  let run = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    if (sortedDays[i] - sortedDays[i - 1] === DAY_MS) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const yesterdayUtc = todayUtc - DAY_MS;
  const activeToday = activeDayMs.has(todayUtc);

  let current = 0;
  let cursor = activeToday ? todayUtc : activeDayMs.has(yesterdayUtc) ? yesterdayUtc : -1;
  while (cursor > 0 && activeDayMs.has(cursor)) {
    current += 1;
    cursor -= DAY_MS;
  }

  return {
    currentStreakDays: current,
    bestStreakDays: best,
    activeToday,
    totalActiveDays: activeDayMs.size,
  };
}

export type ProfileBadgeId =
  | 'first_test'
  | 'streak_3'
  | 'helpful_5'
  | 'swap_partner'
  | 'indie_creator'
  | 'chest_hunter'
  | 'weekly_podium'
  | 'qa_veteran';

export interface ProfileBadgeProgress {
  id: ProfileBadgeId;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
  unitEs: string;
  unitEn: string;
  current: number;
  target: number;
  unlocked: boolean;
}

export function computeProfileBadges(params: {
  profile: Profile;
  submissions: TestSubmission[];
  apps: AppCampaign[];
  swapMatches: SwapMatch[];
  weeklyChestClaims: WeeklyChestClaim[];
  streak: StreakStats;
}): ProfileBadgeProgress[] {
  const {profile, submissions, apps, swapMatches, weeklyChestClaims, streak} = params;

  const approvedByUser = submissions.filter(
    (s) => s.testerId === profile.id && s.status === 'approved'
  );
  const approvedCount = Math.max(profile.approvedTestsCount, approvedByUser.length);
  const helpfulVotes = approvedByUser.reduce((sum, s) => sum + s.helpfulVoterIds.length, 0);
  const publishedAppsCount = apps.filter(
    (a) => a.creatorId === profile.id && a.status !== 'removed'
  ).length;
  const completedSwapsCount = swapMatches.filter((m) => {
    if (m.userAId !== profile.id && m.userBId !== profile.id) return false;
    if (m.status === 'completed') return true;
    const subA = submissions.find((s) => s.id === m.submissionAtoBId);
    const subB = submissions.find((s) => s.id === m.submissionBtoAId);
    return subA?.status === 'approved' && subB?.status === 'approved';
  }).length;
  const chestsClaimedCount = weeklyChestClaims.filter((c) => c.userId === profile.id).length;
  const hasPodium = profile.weeklyRankBadge !== null;

  return [
    {
      id: 'first_test',
      titleEs: 'Primera Prueba',
      titleEn: 'First Review',
      descEs: 'Completa y aprueba tu primera evaluación con captura verificada.',
      descEn: 'Complete and get your first screenshot-verified review approved.',
      unitEs: 'prueba aprobada',
      unitEn: 'approved test',
      current: Math.min(approvedCount, 1),
      target: 1,
      unlocked: approvedCount >= 1,
    },
    {
      id: 'streak_3',
      titleEs: 'Racha Constante',
      titleEn: 'Steady Streak',
      descEs: 'Registra pruebas durante 3 días consecutivos.',
      descEn: 'Submit test reviews across 3 consecutive days.',
      unitEs: 'días seguidos',
      unitEn: 'consecutive days',
      current: Math.min(streak.bestStreakDays, 3),
      target: 3,
      unlocked: streak.bestStreakDays >= 3,
    },
    {
      id: 'helpful_5',
      titleEs: 'Ojo Clínico',
      titleEn: 'Sharp Eye',
      descEs: 'Recibe 5 votos de «Útil» de creadores y otros testers.',
      descEn: 'Receive 5 Helpful votes from makers and fellow testers.',
      unitEs: 'votos Útil',
      unitEn: 'Helpful votes',
      current: Math.min(helpfulVotes, 5),
      target: 5,
      unlocked: helpfulVotes >= 5,
    },
    {
      id: 'swap_partner',
      titleEs: 'Socio de Intercambio',
      titleEn: 'Swap Partner',
      descEs: 'Completa ambos lados de un intercambio 1 a 1 en comunidad.',
      descEn: 'Complete both sides of a 1-on-1 community swap.',
      unitEs: 'intercambio completado',
      unitEn: 'completed swap',
      current: Math.min(completedSwapsCount, 1),
      target: 1,
      unlocked: completedSwapsCount >= 1,
    },
    {
      id: 'indie_creator',
      titleEs: 'Creador Indie',
      titleEn: 'Indie Maker',
      descEs: 'Publica tu primera campaña de pruebas en el directorio.',
      descEn: 'Publish your first testing campaign in the directory.',
      unitEs: 'app publicada',
      unitEn: 'published app',
      current: Math.min(publishedAppsCount, 1),
      target: 1,
      unlocked: publishedAppsCount >= 1,
    },
    {
      id: 'chest_hunter',
      titleEs: 'Cazador de Cofres',
      titleEn: 'Chest Hunter',
      descEs: 'Reclama al menos un cofre semanal probando apps distintas.',
      descEn: 'Claim at least one weekly chest by testing distinct apps.',
      unitEs: 'cofre reclamado',
      unitEn: 'chest claimed',
      current: Math.min(chestsClaimedCount, 1),
      target: 1,
      unlocked: chestsClaimedCount >= 1,
    },
    {
      id: 'weekly_podium',
      titleEs: 'Podio Semanal',
      titleEn: 'Weekly Podium',
      descEs: 'Termina entre los 3 mejores testers del ranking semanal.',
      descEn: 'Finish among the Top 3 testers on the weekly leaderboard.',
      unitEs: 'podio semanal',
      unitEn: 'weekly podium',
      current: hasPodium ? 1 : 0,
      target: 1,
      unlocked: hasPodium,
    },
    {
      id: 'qa_veteran',
      titleEs: 'Veterano QA',
      titleEn: 'QA Veteran',
      descEs: 'Alcanza 10 pruebas aprobadas con feedback verificado.',
      descEn: 'Reach 10 approved reviews with verified feedback.',
      unitEs: 'pruebas aprobadas',
      unitEn: 'approved tests',
      current: Math.min(approvedCount, 10),
      target: 10,
      unlocked: approvedCount >= 10,
    },
  ];
}
