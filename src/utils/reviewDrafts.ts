export interface ReviewDraft {
  scoreUx: number | null;
  scoreUtility: number | null;
  scoreStability: number | null;
  firstImpression: string;
  whatWorked: string;
  bugsImprovements: string;
  updatedAt: string;
}

const DRAFT_PREFIX = 'testeoya:review-draft:v1:';

function draftKey(submissionId: string): string {
  return `${DRAFT_PREFIX}${submissionId}`;
}

function sanitizeScore(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null;
  return value >= 1 && value <= 5 ? value : null;
}

export function hasDraftContent(draft: Omit<ReviewDraft, 'updatedAt'>): boolean {
  return (
    draft.scoreUx !== null ||
    draft.scoreUtility !== null ||
    draft.scoreStability !== null ||
    draft.firstImpression.trim().length > 0 ||
    draft.whatWorked.trim().length > 0 ||
    draft.bugsImprovements.trim().length > 0
  );
}

export function loadReviewDraft(submissionId: string): ReviewDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(draftKey(submissionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    const draft: ReviewDraft = {
      scoreUx: sanitizeScore(parsed.scoreUx),
      scoreUtility: sanitizeScore(parsed.scoreUtility),
      scoreStability: sanitizeScore(parsed.scoreStability),
      firstImpression: typeof parsed.firstImpression === 'string' ? parsed.firstImpression : '',
      whatWorked: typeof parsed.whatWorked === 'string' ? parsed.whatWorked : '',
      bugsImprovements: typeof parsed.bugsImprovements === 'string' ? parsed.bugsImprovements : '',
      updatedAt:
        typeof parsed.updatedAt === 'string' && !Number.isNaN(Date.parse(parsed.updatedAt))
          ? parsed.updatedAt
          : new Date().toISOString(),
    };

    return hasDraftContent(draft) ? draft : null;
  } catch {
    return null;
  }
}

export function saveReviewDraft(
  submissionId: string,
  data: Omit<ReviewDraft, 'updatedAt'>
): ReviewDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!hasDraftContent(data)) {
      window.localStorage.removeItem(draftKey(submissionId));
      return null;
    }
    const payload: ReviewDraft = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(draftKey(submissionId), JSON.stringify(payload));
    return payload;
  } catch {
    return null;
  }
}

export function clearReviewDraft(submissionId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(draftKey(submissionId));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function hasSavedReviewDraft(submissionId: string): boolean {
  return loadReviewDraft(submissionId) !== null;
}

export function pruneStaleReviewDrafts(activeReservedIds: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(DRAFT_PREFIX)) continue;
      const subId = key.slice(DRAFT_PREFIX.length);
      if (!activeReservedIds.has(subId)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage restrictions
  }
}
