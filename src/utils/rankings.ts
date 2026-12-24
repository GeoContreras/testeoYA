import type {AppCampaign, Profile, TestSubmission} from '../types';
import {DAY_MS, getCurrentWeekStartUtc} from './timers';

export function computeOverallScore(ux: number, utility: number, stability: number): number {
  return Math.round(((ux + utility + stability) / 3) * 100) / 100;
}

export interface RankedTesterRow {
  profile: Profile;
  approvedTests: number;
  helpfulVotes: number;
  points: number;
  rank: number;
}

export interface RankedAppRow {
  app: AppCampaign;
  creator: Profile | undefined;
  approvedCount: number;
  rawAverage: number;
  weightedScore: number;
  rank: number;
}

export function computeWeeklyTopTesters(
  profiles: Profile[],
  submissions: TestSubmission[],
  now = new Date()
): RankedTesterRow[] {
  const weekStartMs = getCurrentWeekStartUtc(now).getTime();
  const map = new Map<string, {approved: number; helpful: number}>();

  for (const sub of submissions) {
    if (sub.status !== 'approved' || !sub.resolvedAt) continue;
    if (new Date(sub.resolvedAt).getTime() < weekStartMs) continue;
    const prev = map.get(sub.testerId) ?? {approved: 0, helpful: 0};
    prev.approved += 1;
    prev.helpful += sub.helpfulVoterIds.length;
    map.set(sub.testerId, prev);
  }

  const activeProfilesById = new Map<string, Profile>();
  for (const p of profiles) {
    if (!p.isSuspended) activeProfilesById.set(p.id, p);
  }

  const rows: RankedTesterRow[] = [];
  for (const [testerId, stats] of map.entries()) {
    const profile = activeProfilesById.get(testerId);
    if (!profile) continue;
    rows.push({
      profile,
      approvedTests: stats.approved,
      helpfulVotes: stats.helpful,
      points: stats.approved * 10 + stats.helpful * 3,
      rank: 0,
    });
  }

  rows.sort((a, b) => b.points - a.points || b.approvedTests - a.approvedTests);
  return rows.map((row, idx) => ({...row, rank: idx + 1}));
}

export function computeHistoricalTopTesters(
  profiles: Profile[],
  submissions: TestSubmission[]
): RankedTesterRow[] {
  const map = new Map<string, {approved: number; helpful: number}>();
  for (const sub of submissions) {
    if (sub.status !== 'approved') continue;
    const prev = map.get(sub.testerId) ?? {approved: 0, helpful: 0};
    prev.approved += 1;
    prev.helpful += sub.helpfulVoterIds.length;
    map.set(sub.testerId, prev);
  }

  const activeProfilesById = new Map<string, Profile>();
  for (const p of profiles) {
    if (!p.isSuspended) activeProfilesById.set(p.id, p);
  }

  const rows: RankedTesterRow[] = [];
  for (const [testerId, stats] of map.entries()) {
    const profile = activeProfilesById.get(testerId);
    if (!profile) continue;
    rows.push({
      profile,
      approvedTests: stats.approved,
      helpfulVotes: stats.helpful,
      points: stats.approved * 10 + stats.helpful * 4,
      rank: 0,
    });
  }

  rows.sort((a, b) => b.points - a.points || b.helpfulVotes - a.helpfulVotes);
  return rows.map((row, idx) => ({...row, rank: idx + 1}));
}

export function computeWeeklyMostTestedApps(
  apps: AppCampaign[],
  profiles: Profile[],
  submissions: TestSubmission[],
  now = new Date()
): RankedAppRow[] {
  const sevenDaysAgoMs = now.getTime() - 7 * DAY_MS;
  const counts = new Map<string, {count: number; sum: number}>();

  for (const sub of submissions) {
    if (sub.status !== 'approved' || !sub.resolvedAt) continue;
    if (new Date(sub.resolvedAt).getTime() < sevenDaysAgoMs) continue;
    const prev = counts.get(sub.appId) ?? {count: 0, sum: 0};
    prev.count += 1;
    prev.sum += sub.overallScore ?? 0;
    counts.set(sub.appId, prev);
  }

  const profilesById = new Map(profiles.map((p) => [p.id, p]));
  const appsById = new Map<string, AppCampaign>();
  for (const a of apps) {
    if (a.status !== 'removed') appsById.set(a.id, a);
  }

  const rows: RankedAppRow[] = [];
  for (const [appId, stats] of counts.entries()) {
    const app = appsById.get(appId);
    if (!app) continue;
    const rawAverage = stats.count > 0 ? Math.round((stats.sum / stats.count) * 100) / 100 : 0;
    rows.push({
      app,
      creator: profilesById.get(app.creatorId),
      approvedCount: stats.count,
      rawAverage,
      weightedScore: rawAverage,
      rank: 0,
    });
  }

  rows.sort((a, b) => b.approvedCount - a.approvedCount || b.rawAverage - a.rawAverage);
  return rows.map((r, i) => ({...r, rank: i + 1}));
}

export function computeHistoricalTopApps(
  apps: AppCampaign[],
  profiles: Profile[],
  submissions: TestSubmission[]
): RankedAppRow[] {
  const byApp = new Map<string, number[]>();
  const allScores: number[] = [];

  for (const sub of submissions) {
    if (sub.status !== 'approved' || sub.overallScore === null) continue;
    const list = byApp.get(sub.appId) ?? [];
    list.push(sub.overallScore);
    byApp.set(sub.appId, list);
    allScores.push(sub.overallScore);
  }

  const globalMean =
    allScores.length > 0 ? allScores.reduce((a, b) => a + b, 0) / allScores.length : 4.0;
  const m = 3;

  const profilesById = new Map(profiles.map((p) => [p.id, p]));
  const appsById = new Map<string, AppCampaign>();
  for (const a of apps) {
    if (a.status !== 'removed') appsById.set(a.id, a);
  }

  const rows: RankedAppRow[] = [];
  for (const [appId, scores] of byApp.entries()) {
    if (scores.length < m) continue;
    const app = appsById.get(appId);
    if (!app) continue;
    const v = scores.length;
    const rawAvg = scores.reduce((a, b) => a + b, 0) / v;
    const bayesian = (v * rawAvg + m * globalMean) / (v + m);
    rows.push({
      app,
      creator: profilesById.get(app.creatorId),
      approvedCount: v,
      rawAverage: Math.round(rawAvg * 100) / 100,
      weightedScore: Math.round(bayesian * 100) / 100,
      rank: 0,
    });
  }

  rows.sort((a, b) => b.weightedScore - a.weightedScore || b.approvedCount - a.approvedCount);
  return rows.map((r, i) => ({...r, rank: i + 1}));
}
