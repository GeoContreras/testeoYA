import type {AppCampaign, CommunityPost, StoreState} from '../../types';
import {getCurrentWeekStartUtc} from '../../utils/timers';

const STORAGE_KEY = 'testeoya_store_v3_clean';
const LEGACY_STORAGE_KEYS = ['testeoya_store_clean_v1', 'testeoya_store_v2', 'testeoya_store_v1'];

function createEmptyStoreState(): StoreState {
  return {
    profiles: [],
    apps: [],
    submissions: [],
    comments: [],
    ledger: [],
    notifications: [],
    reports: [],
    chestClaims: [],
    communityPosts: [],
    swapMatches: [],
    weeklyQuotas: [],
    auditLogs: [],
    currentUserId: null,
    lastWeeklyResetUtc: getCurrentWeekStartUtc().toISOString(),
  };
}

function clearLegacyStorage(): void {
  try {
    for (const key of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadStore(): StoreState {
  clearLegacyStorage();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const clean = createEmptyStoreState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return clean;
    }
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    const clean = createEmptyStoreState();
    return {
      ...clean,
      ...parsed,
      chestClaims: parsed.chestClaims ?? clean.chestClaims,
      communityPosts: parsed.communityPosts ?? clean.communityPosts,
      swapMatches: parsed.swapMatches ?? clean.swapMatches,
      weeklyQuotas: parsed.weeklyQuotas ?? clean.weeklyQuotas,
      auditLogs: parsed.auditLogs ?? clean.auditLogs,
    };
  } catch {
    return createEmptyStoreState();
  }
}

export function saveStore(state: StoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Cuota de localStorage llena: mantener en memoria
  }
}

export function recalcAppMetrics(state: StoreState, appId: string): AppCampaign[] {
  const approved = state.submissions.filter(
    (s) => s.appId === appId && s.status === 'approved' && s.overallScore !== null
  );
  const avg =
    approved.length > 0
      ? Math.round(
          (approved.reduce((acc, item) => acc + (item.overallScore ?? 0), 0) / approved.length) * 100
        ) / 100
      : 0;
  return state.apps.map((app) =>
    app.id === appId ? {...app, avgRating: avg, approvedReviewsCount: approved.length} : app
  );
}

export function prependActivityEvent(
  posts: CommunityPost[],
  authorId: string,
  eventText: string,
  eventLinkPath: string
): CommunityPost[] {
  const event: CommunityPost = {
    id: uid('act'),
    kind: 'activity_event',
    authorId,
    eventText,
    eventLinkPath,
    createdAt: new Date().toISOString(),
  };
  return [event, ...posts];
}
