import type {
  AdminAuditLogEntry,
  AppCampaign,
  AppCategory,
  AppNotification,
  AppPlatform,
  AppStage,
  AvatarConfig,
  CampaignStatus,
  CommunityPost,
  CommunityPostKind,
  CreateAppInput,
  CreditLedgerEntry,
  CreditTxType,
  ModerationReport,
  NotificationType,
  PollOption,
  Profile,
  ReportReason,
  ReportStatus,
  ReviewComment,
  SwapMatch,
  TestStatus,
  TestSubmission,
  UserPrimaryRole,
  WeeklyChestClaim,
  WeeklyChestTier,
  WeeklyQuotaRecord,
} from '../types';
import {getSupabaseClient} from './supabaseClient';
import {
  generateRandomAvatarConfig,
  normalizeAvatarConfig,
} from '../features/avatar-builder/avatarCatalog';
import {getUtcWeekKey} from '../utils/timers';

const PUBLIC_SNAPSHOT_TTL_MS = 60_000;
const DIRECTORY_PAGE_LIMIT = 40;
const PUBLIC_PROFILES_LIMIT = 60;
const SUBMISSIONS_LIMIT = 120;
const COMMENTS_LIMIT = 200;
const VOTES_LIMIT = 300;
const COMMUNITY_POSTS_LIMIT = 60;
const NOTIFICATIONS_LIMIT = 50;
const LEDGER_LIMIT = 80;
const REPORTS_LIMIT = 80;
const AUDIT_LOGS_LIMIT = 100;

// Proyección mínima de columnas públicas: nunca solicita saldos, escrow, roles ni banderas de moderación.
const PUBLIC_PROFILE_COLUMNS =
  'id, handle, primary_role, bio, social_url, avatar_config, approved_tests_count, xp_points, weekly_rank_badge, is_verified_tester, created_at';

// Proyección explícita para el perfil propio del usuario autenticado (evita SELECT *).
const OWN_PROFILE_COLUMNS =
  'id, handle, primary_role, system_role, bio, social_url, avatar_config, credits_balance, credits_in_escrow, approved_tests_count, xp_points, unlocked_avatar_items, welcome_profile_claimed, welcome_first_test_claimed, weekly_rank_badge, swap_blocked_until, is_suspended, is_verified_tester, pro_plan_until, created_at';

const APP_DIRECTORY_COLUMNS =
  'id, creator_id, slug, name, tagline, target_url, logo_url, category, platforms, stage, demo_notes, base_reward, bonus_reward, reward_per_test, commission_rate, slots_total, slots_reserved, slots_completed, status, avg_rating, approved_reviews_count, boosted_until, created_at';

const SUBMISSION_COLUMNS =
  'id, app_id, tester_id, status, reward_locked, is_swap_test, swap_match_id, reserved_at, reservation_expires_at, submitted_at, review_deadline_at, clarification_used, clarification_note, clarification_deadline_at, clarification_response, dispute_reason, resolved_at, score_ux, score_utility, score_stability, overall_score, first_impression, what_worked, bugs_improvements, screenshot_path, screenshot_size_bytes, screenshot_archived, screenshot_deleted_at, created_at';

const COMMENT_COLUMNS = 'id, submission_id, author_id, parent_id, body, created_at';
const COMMUNITY_POST_COLUMNS =
  'id, kind, author_id, app_id, note, swap_status, matched_with_user_id, matched_app_id, question, poll_options, closes_at, event_text, event_link_path, created_at';
const SWAP_MATCH_COLUMNS =
  'id, post_id, user_a_id, app_a_id, submission_a_to_b_id, user_b_id, app_b_id, submission_b_to_a_id, deadline_at, status, created_at';
const NOTIFICATION_COLUMNS = 'id, user_id, type, title, body, link_path, is_read, created_at';
const LEDGER_COLUMNS =
  'id, user_id, delta, balance_after, tx_type, ref_app_id, ref_submission_id, note, created_at';
const CHEST_CLAIM_COLUMNS =
  'id, user_id, week_start_utc, tier, credits_awarded, xp_awarded, claimed_at';
const QUOTA_COLUMNS = 'user_id, week_start_utc, kind, used_count';
const REPORT_COLUMNS =
  'id, reporter_id, target_app_id, target_submission_id, reason, details, status, resolved_by, resolution_note, created_at, resolved_at';
const AUDIT_LOG_COLUMNS = 'id, actor_id, action, target_id, summary, created_at';

export interface PublicSnapshot {
  profiles: Profile[];
  apps: AppCampaign[];
}

export interface WorkspaceSnapshot {
  submissions: TestSubmission[];
  comments: ReviewComment[];
  communityPosts: CommunityPost[];
  swapMatches: SwapMatch[];
  weeklyQuotas: WeeklyQuotaRecord[];
  chestClaims: WeeklyChestClaim[];
  notifications: AppNotification[];
  ledger: CreditLedgerEntry[];
  reports: ModerationReport[];
  auditLogs: AdminAuditLogEntry[];
  adminProfiles?: Profile[];
}

let cachedPublicSnapshot: {data: PublicSnapshot; fetchedAt: number} | null = null;
let inflightPublicSnapshot: Promise<PublicSnapshot | null> | null = null;

export function invalidatePublicSnapshotCache(): void {
  cachedPublicSnapshot = null;
}

const CATEGORY_FROM_DB: Record<string, AppCategory> = {
  productividad: 'Productividad',
  juegos: 'Juegos',
  redes_sociales: 'Redes Sociales',
  utilidades: 'Utilidades',
  educacion: 'Educación',
  ia: 'IA',
  finanzas: 'Finanzas',
  otros: 'Otros',
};

const CATEGORY_TO_DB: Record<AppCategory, string> = {
  Productividad: 'productividad',
  Juegos: 'juegos',
  'Redes Sociales': 'redes_sociales',
  Utilidades: 'utilidades',
  Educación: 'educacion',
  IA: 'ia',
  Finanzas: 'finanzas',
  Otros: 'otros',
};

const STAGE_FROM_DB: Record<string, AppStage> = {
  idea_prototipo: 'Idea/Prototipo',
  beta: 'Beta',
  lanzada: 'Lanzada',
};

const STAGE_TO_DB: Record<AppStage, string> = {
  'Idea/Prototipo': 'idea_prototipo',
  Beta: 'beta',
  Lanzada: 'lanzada',
};

function mapProfileRow(row: Record<string, unknown>, email = ''): Profile {
  const rawAvatar = row.avatar_config as Partial<AvatarConfig> | null;
  const fallback = generateRandomAvatarConfig();
  const normalizedEmail = email.trim().toLowerCase();
  return {
    id: String(row.id),
    email: normalizedEmail,
    handle: String(row.handle ?? ''),
    primaryRole: (row.primary_role as UserPrimaryRole) ?? 'both',
    systemRole: row.system_role === 'admin' ? 'admin' : 'member',
    bio: typeof row.bio === 'string' ? row.bio : '',
    socialUrl: typeof row.social_url === 'string' ? row.social_url : '',
    avatarConfig: normalizeAvatarConfig(rawAvatar ?? fallback),
    creditsBalance: Number(row.credits_balance ?? 0),
    creditsInEscrow: Number(row.credits_in_escrow ?? 0),
    approvedTestsCount: Number(row.approved_tests_count ?? 0),
    xpPoints: Number(row.xp_points ?? 0),
    unlockedAvatarItems: Array.isArray(row.unlocked_avatar_items)
      ? (row.unlocked_avatar_items as string[])
      : [],
    welcomeProfileClaimed: Boolean(row.welcome_profile_claimed),
    welcomeFirstTestClaimed: Boolean(row.welcome_first_test_claimed),
    weeklyRankBadge:
      row.weekly_rank_badge === 1 || row.weekly_rank_badge === 2 || row.weekly_rank_badge === 3
        ? row.weekly_rank_badge
        : null,
    swapBlockedUntil: typeof row.swap_blocked_until === 'string' ? row.swap_blocked_until : null,
    isSuspended: Boolean(row.is_suspended),
    isVerifiedTester: Boolean(row.is_verified_tester),
    proPlanUntil: typeof row.pro_plan_until === 'string' ? row.pro_plan_until : null,
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

function mapAppRow(row: Record<string, unknown>): AppCampaign {
  const base = Number(row.base_reward ?? 5);
  const safeBase: 5 | 8 | 10 = base === 8 ? 8 : base === 10 ? 10 : 5;
  const bonus = Number(row.bonus_reward ?? 0);
  return {
    id: String(row.id),
    creatorId: String(row.creator_id),
    slug: String(row.slug ?? ''),
    name: String(row.name ?? ''),
    tagline: String(row.tagline ?? ''),
    targetUrl: String(row.target_url ?? ''),
    logoUrl: typeof row.logo_url === 'string' ? row.logo_url : null,
    category: CATEGORY_FROM_DB[String(row.category ?? '')] ?? 'Otros',
    platforms: Array.isArray(row.platforms) ? (row.platforms as AppPlatform[]) : ['Web/PWA'],
    stage: STAGE_FROM_DB[String(row.stage ?? '')] ?? 'Beta',
    demoNotes: typeof row.demo_notes === 'string' ? row.demo_notes : '',
    baseReward: safeBase,
    bonusReward: bonus,
    rewardPerTest: Number(row.reward_per_test ?? safeBase + bonus),
    commissionRate: Number(row.commission_rate ?? 0),
    slotsTotal: Number(row.slots_total ?? 1),
    slotsReserved: Number(row.slots_reserved ?? 0),
    slotsCompleted: Number(row.slots_completed ?? 0),
    status: (row.status as CampaignStatus) ?? 'active',
    avgRating: Number(row.avg_rating ?? 0),
    approvedReviewsCount: Number(row.approved_reviews_count ?? 0),
    boostedUntil: typeof row.boosted_until === 'string' ? row.boosted_until : null,
    customChecklist: Array.isArray(row.custom_checklist)
      ? (row.custom_checklist as string[])
      : null,
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

function mapSubmissionRow(
  row: Record<string, unknown>,
  votersBySubmission: Map<string, string[]>,
  signedUrlByPath: Map<string, string>
): TestSubmission {
  const id = String(row.id);
  const path = typeof row.screenshot_path === 'string' ? row.screenshot_path : null;
  const resolvedScreenshot = path ? (signedUrlByPath.get(path) ?? null) : null;
  return {
    id,
    appId: String(row.app_id),
    testerId: String(row.tester_id),
    status: (row.status as TestStatus) ?? 'reserved',
    rewardLocked: Number(row.reward_locked ?? 0),
    isSwapTest: Boolean(row.is_swap_test),
    swapMatchId: typeof row.swap_match_id === 'string' ? row.swap_match_id : null,
    reservedAt: typeof row.reserved_at === 'string' ? row.reserved_at : new Date().toISOString(),
    reservationExpiresAt:
      typeof row.reservation_expires_at === 'string'
        ? row.reservation_expires_at
        : new Date().toISOString(),
    submittedAt: typeof row.submitted_at === 'string' ? row.submitted_at : null,
    reviewDeadlineAt: typeof row.review_deadline_at === 'string' ? row.review_deadline_at : null,
    clarificationUsed: Boolean(row.clarification_used),
    clarificationNote: typeof row.clarification_note === 'string' ? row.clarification_note : null,
    clarificationDeadlineAt:
      typeof row.clarification_deadline_at === 'string' ? row.clarification_deadline_at : null,
    clarificationResponse:
      typeof row.clarification_response === 'string' ? row.clarification_response : null,
    disputeReason: typeof row.dispute_reason === 'string' ? row.dispute_reason : null,
    resolvedAt: typeof row.resolved_at === 'string' ? row.resolved_at : null,
    scoreUx: row.score_ux != null ? Number(row.score_ux) : null,
    scoreUtility: row.score_utility != null ? Number(row.score_utility) : null,
    scoreStability: row.score_stability != null ? Number(row.score_stability) : null,
    overallScore: row.overall_score != null ? Number(row.overall_score) : null,
    firstImpression: typeof row.first_impression === 'string' ? row.first_impression : '',
    whatWorked: typeof row.what_worked === 'string' ? row.what_worked : '',
    bugsImprovements: typeof row.bugs_improvements === 'string' ? row.bugs_improvements : '',
    screenshotDataUrl: resolvedScreenshot,
    screenshotSizeBytes:
      row.screenshot_size_bytes != null ? Number(row.screenshot_size_bytes) : null,
    screenshotArchived: Boolean(row.screenshot_archived),
    screenshotDeletedAt:
      typeof row.screenshot_deleted_at === 'string' ? row.screenshot_deleted_at : null,
    helpfulVoterIds: votersBySubmission.get(id) ?? [],
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

function mapCommunityPostRow(
  row: Record<string, unknown>,
  votesByPostOption: Map<string, Map<string, string[]>>,
  swapMatchByPost: Map<string, string>
): CommunityPost {
  const id = String(row.id);
  const kind = (row.kind as CommunityPostKind) ?? 'activity_event';
  const rawOptions = Array.isArray(row.poll_options)
    ? (row.poll_options as Array<{id?: string; label?: string}>)
    : [];
  const postVotes = votesByPostOption.get(id);
  const options: PollOption[] | undefined =
    kind === 'poll'
      ? rawOptions.map((opt, idx) => {
          const optId = String(opt.id ?? `opt-${idx + 1}`);
          return {
            id: optId,
            label: String(opt.label ?? ''),
            voterIds: postVotes?.get(optId) ?? [],
          };
        })
      : undefined;

  return {
    id,
    kind,
    authorId: String(row.author_id),
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
    appId: typeof row.app_id === 'string' ? row.app_id : null,
    note: typeof row.note === 'string' ? row.note : undefined,
    swapStatus:
      row.swap_status === 'open' || row.swap_status === 'matched' ? row.swap_status : undefined,
    matchedWithUserId:
      typeof row.matched_with_user_id === 'string' ? row.matched_with_user_id : null,
    matchedAppId: typeof row.matched_app_id === 'string' ? row.matched_app_id : null,
    swapMatchId: swapMatchByPost.get(id) ?? null,
    question: typeof row.question === 'string' ? row.question : undefined,
    options,
    closesAt: typeof row.closes_at === 'string' ? row.closes_at : undefined,
    eventText: typeof row.event_text === 'string' ? row.event_text : undefined,
    eventLinkPath: typeof row.event_link_path === 'string' ? row.event_link_path : undefined,
  };
}

export async function fetchSupabaseProfile(userId: string, email: string): Promise<Profile | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const {data, error} = await client
    .from('profiles')
    .select(OWN_PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return mapProfileRow(data as Record<string, unknown>, email);
}

let publicProfilesViewAvailable: boolean | null = null;

async function queryPublicProfilesSafe() {
  const client = getSupabaseClient();
  if (!client) return {data: null, error: new Error('No Supabase client')};

  if (publicProfilesViewAvailable !== false) {
    const publicRes = await client
      .from('public_profiles')
      .select(PUBLIC_PROFILE_COLUMNS)
      .order('xp_points', {ascending: false})
      .limit(PUBLIC_PROFILES_LIMIT);

    if (!publicRes.error) {
      publicProfilesViewAvailable = true;
      return publicRes;
    }
    publicProfilesViewAvailable = false;
  }

  return client
    .from('profiles')
    .select(PUBLIC_PROFILE_COLUMNS)
    .order('xp_points', {ascending: false})
    .limit(PUBLIC_PROFILES_LIMIT);
}

export async function fetchSupabasePublicSnapshot(options?: {
  forceRefresh?: boolean;
}): Promise<PublicSnapshot | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const now = Date.now();
  if (
    !options?.forceRefresh &&
    cachedPublicSnapshot &&
    now - cachedPublicSnapshot.fetchedAt < PUBLIC_SNAPSHOT_TTL_MS
  ) {
    return cachedPublicSnapshot.data;
  }

  if (inflightPublicSnapshot && !options?.forceRefresh) {
    return inflightPublicSnapshot;
  }

  const request = (async (): Promise<PublicSnapshot | null> => {
    try {
      const [profilesRes, appsRes] = await Promise.all([
        queryPublicProfilesSafe(),
        client
          .from('apps')
          .select(APP_DIRECTORY_COLUMNS)
          .in('status', ['active', 'paused', 'closed'])
          .order('boosted_until', {ascending: false, nullsFirst: false})
          .order('created_at', {ascending: false})
          .limit(DIRECTORY_PAGE_LIMIT),
      ]);

      if (profilesRes.error || appsRes.error) return null;

      const snapshot: PublicSnapshot = {
        profiles: (profilesRes.data ?? []).map((r) =>
          mapProfileRow(r as unknown as Record<string, unknown>)
        ),
        apps: (appsRes.data ?? []).map((r) => mapAppRow(r as unknown as Record<string, unknown>)),
      };
      cachedPublicSnapshot = {data: snapshot, fetchedAt: Date.now()};
      return snapshot;
    } finally {
      inflightPublicSnapshot = null;
    }
  })();

  inflightPublicSnapshot = request;
  return request;
}

export async function fetchSupabaseWorkspaceData(
  userId: string,
  isAdmin: boolean,
  profilesById?: Map<string, Profile>
): Promise<WorkspaceSnapshot | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const weekKey = getUtcWeekKey();

  const [
    submissionsRes,
    helpfulVotesRes,
    commentsRes,
    postsRes,
    pollVotesRes,
    swapsRes,
    quotasRes,
    chestsRes,
    notifsRes,
    ledgerRes,
    reportsRes,
    auditRes,
    adminProfilesRes,
  ] = await Promise.all([
    client
      .from('test_submissions')
      .select(SUBMISSION_COLUMNS)
      .order('created_at', {ascending: false})
      .limit(SUBMISSIONS_LIMIT),
    client.from('review_helpful_votes').select('submission_id, voter_id').limit(VOTES_LIMIT),
    client
      .from('review_comments')
      .select(COMMENT_COLUMNS)
      .order('created_at', {ascending: true})
      .limit(COMMENTS_LIMIT),
    client
      .from('community_posts')
      .select(COMMUNITY_POST_COLUMNS)
      .order('created_at', {ascending: false})
      .limit(COMMUNITY_POSTS_LIMIT),
    client.from('community_poll_votes').select('post_id, voter_id, option_id').limit(VOTES_LIMIT),
    client
      .from('swap_matches')
      .select(SWAP_MATCH_COLUMNS)
      .order('created_at', {ascending: false})
      .limit(40),
    client
      .from('community_weekly_quotas')
      .select(QUOTA_COLUMNS)
      .eq('user_id', userId)
      .eq('week_start_utc', weekKey),
    client
      .from('weekly_chest_claims')
      .select(CHEST_CLAIM_COLUMNS)
      .eq('user_id', userId)
      .eq('week_start_utc', weekKey),
    client
      .from('notifications')
      .select(NOTIFICATION_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', {ascending: false})
      .limit(NOTIFICATIONS_LIMIT),
    client
      .from('credit_ledger')
      .select(LEDGER_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', {ascending: false})
      .limit(LEDGER_LIMIT),
    isAdmin
      ? client
          .from('reports')
          .select(REPORT_COLUMNS)
          .order('created_at', {ascending: false})
          .limit(REPORTS_LIMIT)
      : Promise.resolve({data: [], error: null}),
    isAdmin
      ? client
          .from('admin_audit_logs')
          .select(AUDIT_LOG_COLUMNS)
          .order('created_at', {ascending: false})
          .limit(AUDIT_LOGS_LIMIT)
      : Promise.resolve({data: [], error: null}),
    isAdmin
      ? client
          .from('profiles')
          .select(OWN_PROFILE_COLUMNS)
          .order('created_at', {ascending: false})
          .limit(100)
      : Promise.resolve({data: null, error: null}),
  ]);

  const votersBySubmission = new Map<string, string[]>();
  for (const row of (helpfulVotesRes.data ?? []) as Array<Record<string, unknown>>) {
    const subId = String(row.submission_id);
    const list = votersBySubmission.get(subId) ?? [];
    list.push(String(row.voter_id));
    votersBySubmission.set(subId, list);
  }

  const rawSubs = (submissionsRes.data ?? []) as Array<Record<string, unknown>>;
  const screenshotPaths = Array.from(
    new Set(
      rawSubs
        .map((r) => (typeof r.screenshot_path === 'string' && !r.screenshot_archived ? r.screenshot_path : null))
        .filter((p): p is string => Boolean(p))
    )
  );

  const signedUrlByPath = new Map<string, string>();
  if (screenshotPaths.length > 0) {
    const {data: signedRows} = await client.storage
      .from('test-screenshots')
      .createSignedUrls(screenshotPaths, 3600);
    for (const item of signedRows ?? []) {
      if (item.path && item.signedUrl) {
        signedUrlByPath.set(item.path, item.signedUrl);
      }
    }
  }

  const submissions = rawSubs.map((r) => mapSubmissionRow(r, votersBySubmission, signedUrlByPath));

  const comments: ReviewComment[] = ((commentsRes.data ?? []) as Array<Record<string, unknown>>).map(
    (r) => ({
      id: String(r.id),
      submissionId: String(r.submission_id),
      authorId: String(r.author_id),
      parentId: typeof r.parent_id === 'string' ? r.parent_id : null,
      body: String(r.body ?? ''),
      createdAt: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
    })
  );

  const swapMatches: SwapMatch[] = ((swapsRes.data ?? []) as Array<Record<string, unknown>>).map(
    (r) => ({
      id: String(r.id),
      postId: String(r.post_id),
      userAId: String(r.user_a_id),
      appAId: String(r.app_a_id),
      submissionAtoBId: String(r.submission_a_to_b_id ?? ''),
      userBId: String(r.user_b_id),
      appBId: String(r.app_b_id),
      submissionBtoAId: String(r.submission_b_to_a_id ?? ''),
      deadlineAt: typeof r.deadline_at === 'string' ? r.deadline_at : new Date().toISOString(),
      status:
        r.status === 'completed' || r.status === 'ghosted_resolved' ? r.status : 'active',
      createdAt: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
    })
  );

  const swapMatchByPost = new Map<string, string>();
  for (const m of swapMatches) {
    swapMatchByPost.set(m.postId, m.id);
  }

  const votesByPostOption = new Map<string, Map<string, string[]>>();
  for (const r of (pollVotesRes.data ?? []) as Array<Record<string, unknown>>) {
    const postId = String(r.post_id);
    const optId = String(r.option_id);
    const voterId = String(r.voter_id);
    let optMap = votesByPostOption.get(postId);
    if (!optMap) {
      optMap = new Map<string, string[]>();
      votesByPostOption.set(postId, optMap);
    }
    const list = optMap.get(optId) ?? [];
    list.push(voterId);
    optMap.set(optId, list);
  }

  const communityPosts = ((postsRes.data ?? []) as Array<Record<string, unknown>>).map((r) =>
    mapCommunityPostRow(r, votesByPostOption, swapMatchByPost)
  );

  const quotaRecord: WeeklyQuotaRecord = {
    userId,
    weekKeyUtc: weekKey,
    swap_1on1: 0,
    poll: 0,
    call_for_testers: 0,
  };
  for (const r of (quotasRes.data ?? []) as Array<Record<string, unknown>>) {
    const k = String(r.kind);
    if (k === 'swap_1on1' || k === 'poll' || k === 'call_for_testers') {
      quotaRecord[k] = Number(r.used_count ?? 0);
    }
  }

  const chestClaims: WeeklyChestClaim[] = (
    (chestsRes.data ?? []) as Array<Record<string, unknown>>
  ).map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    weekKeyUtc: String(r.week_start_utc ?? weekKey),
    tier: (r.tier as WeeklyChestTier) ?? 'bronze',
    creditsAwarded: Number(r.credits_awarded ?? 0),
    xpAwarded: Number(r.xp_awarded ?? 0),
    claimedAt: typeof r.claimed_at === 'string' ? r.claimed_at : new Date().toISOString(),
  }));

  const notifications: AppNotification[] = (
    (notifsRes.data ?? []) as Array<Record<string, unknown>>
  ).map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    type: (r.type as NotificationType) ?? 'new_test_received',
    title: String(r.title ?? ''),
    body: String(r.body ?? ''),
    linkPath: typeof r.link_path === 'string' ? r.link_path : '/',
    isRead: Boolean(r.is_read),
    createdAt: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
  }));

  const ledger: CreditLedgerEntry[] = (
    (ledgerRes.data ?? []) as Array<Record<string, unknown>>
  ).map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    delta: Number(r.delta ?? 0),
    balanceAfter: Number(r.balance_after ?? 0),
    txType: (r.tx_type as CreditTxType) ?? 'welcome_profile',
    refAppId: typeof r.ref_app_id === 'string' ? r.ref_app_id : null,
    refSubmissionId: typeof r.ref_submission_id === 'string' ? r.ref_submission_id : null,
    note: String(r.note ?? ''),
    createdAt: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
  }));

  const reports: ModerationReport[] = (
    (reportsRes.data ?? []) as Array<Record<string, unknown>>
  ).map((r) => ({
    id: String(r.id),
    reporterId: String(r.reporter_id),
    targetAppId: typeof r.target_app_id === 'string' ? r.target_app_id : null,
    targetSubmissionId:
      typeof r.target_submission_id === 'string' ? r.target_submission_id : null,
    reason: (r.reason as ReportReason) ?? 'broken_link',
    details: String(r.details ?? ''),
    status: (r.status as ReportStatus) ?? 'open',
    resolvedBy: typeof r.resolved_by === 'string' ? r.resolved_by : null,
    resolutionNote: typeof r.resolution_note === 'string' ? r.resolution_note : null,
    createdAt: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
    resolvedAt: typeof r.resolved_at === 'string' ? r.resolved_at : null,
  }));

  const adminProfiles =
    Array.isArray(adminProfilesRes.data) && adminProfilesRes.data.length > 0
      ? (adminProfilesRes.data as Array<Record<string, unknown>>).map((r) => mapProfileRow(r))
      : undefined;

  const lookupMap = new Map<string, Profile>(profilesById ?? []);
  for (const p of adminProfiles ?? []) {
    lookupMap.set(p.id, p);
  }

  const auditLogs: AdminAuditLogEntry[] = (
    (auditRes.data ?? []) as Array<Record<string, unknown>>
  ).map((r) => {
    const actorId = String(r.actor_id ?? '');
    const actionRaw = String(r.action ?? 'maintenance_job');
    const action: AdminAuditLogEntry['action'] =
      actionRaw === 'dispute_resolved' ||
      actionRaw === 'report_resolved' ||
      actionRaw === 'user_suspended' ||
      actionRaw === 'user_unsuspended'
        ? actionRaw
        : 'maintenance_job';
    return {
      id: String(r.id),
      actorId,
      actorHandle: lookupMap.get(actorId)?.handle ?? 'admin',
      action,
      targetId: typeof r.target_id === 'string' ? r.target_id : null,
      summary: String(r.summary ?? ''),
      createdAt: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
    };
  });

  return {
    submissions,
    comments,
    communityPosts,
    swapMatches,
    weeklyQuotas: [quotaRecord],
    chestClaims,
    notifications,
    ledger,
    reports,
    auditLogs,
    adminProfiles,
  };
}

function webpDataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Formato de captura inválido. Solo se permite WebP.');
  }
  const binary = atob(match[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], {type: 'image/webp'});
}

export async function uploadTestScreenshotToSupabase(
  userId: string,
  submissionId: string,
  dataUrl: string
): Promise<{path: string; sizeBytes: number}> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Almacenamiento no disponible.');
  }

  const blob = webpDataUrlToBlob(dataUrl);
  if (blob.size <= 0 || blob.size > 105_000) {
    throw new Error('La captura WebP debe pesar menos de 105 KB.');
  }

  const storagePath = `${userId}/${submissionId}-${Date.now()}.webp`;
  const {error} = await client.storage.from('test-screenshots').upload(storagePath, blob, {
    contentType: 'image/webp',
    upsert: false,
  });
  if (error) {
    throw new Error(error.message || 'No se pudo subir la captura de evidencia.');
  }
  return {path: storagePath, sizeBytes: blob.size};
}

export async function completeSupabaseOnboarding(input: {
  userId: string;
  email: string;
  handle: string;
  primaryRole: UserPrimaryRole;
  bio: string;
  socialUrl: string;
  avatarConfig: AvatarConfig;
}): Promise<Profile> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('El servicio de cuentas no está disponible en este momento.');
  }
  const {error} = await client.rpc('rpc_complete_onboarding', {
    p_handle: input.handle.trim().replace(/^@/, ''),
    p_primary_role: input.primaryRole,
    p_bio: input.bio.trim() || null,
    p_social_url: input.socialUrl.trim() || null,
    p_avatar_config: input.avatarConfig,
  });
  if (error) throw new Error(error.message);
  invalidatePublicSnapshotCache();
  const profile = await fetchSupabaseProfile(input.userId, input.email);
  if (!profile) {
    throw new Error('Perfil creado, pero no se pudo recuperar. Recarga la página.');
  }
  return profile;
}

export async function updateSupabaseProfile(
  userId: string,
  patch: {
    primaryRole: UserPrimaryRole;
    bio: string;
    socialUrl: string;
    avatarConfig: AvatarConfig;
  }
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const {error} = await client
    .from('profiles')
    .update({
      primary_role: patch.primaryRole,
      bio: patch.bio.trim() || null,
      social_url: patch.socialUrl.trim() || null,
      avatar_config: patch.avatarConfig,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
  if (error) throw new Error(error.message);
  invalidatePublicSnapshotCache();
}

export async function createSupabaseAppCampaign(
  _creatorId: string,
  input: CreateAppInput
): Promise<AppCampaign> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('La base de datos no está disponible en este momento.');
  }

  const name = input.name.trim();
  const tagline = input.tagline.trim();
  const targetUrl = input.targetUrl.trim();
  const logoUrl = input.logoUrl?.trim() || null;
  const demoNotes = input.demoNotes.trim() || null;
  const dbCategory = CATEGORY_TO_DB[input.category] ?? 'otros';
  const dbStage = STAGE_TO_DB[input.stage] ?? 'beta';

  const {data: appId, error: rpcError} = await client.rpc('rpc_create_app_campaign', {
    p_name: name,
    p_tagline: tagline,
    p_target_url: targetUrl,
    p_logo_url: logoUrl,
    p_category: dbCategory,
    p_platforms: input.platforms,
    p_stage: dbStage,
    p_base_reward: input.baseReward,
    p_bonus_reward: input.bonusReward,
    p_slots_total: input.slotsTotal,
    p_demo_notes: demoNotes,
  });

  if (rpcError || !appId) {
    throw new Error(rpcError?.message || 'No se pudo guardar la campaña en la base de datos.');
  }

  invalidatePublicSnapshotCache();

  const {data: row, error: fetchError} = await client
    .from('apps')
    .select(APP_DIRECTORY_COLUMNS)
    .eq('id', String(appId))
    .single();
  if (fetchError || !row) {
    throw new Error(fetchError?.message || 'Campaña creada, pero no se pudo recuperar.');
  }
  return mapAppRow(row as unknown as Record<string, unknown>);
}

export async function setSupabaseCampaignStatus(
  appId: string,
  status: CampaignStatus
): Promise<number> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('La base de datos no está disponible en este momento.');
  }

  const {data, error: rpcError} = await client.rpc('rpc_set_campaign_status', {
    p_app_id: appId,
    p_target_status: status,
  });

  if (rpcError) {
    throw new Error(rpcError.message);
  }

  invalidatePublicSnapshotCache();

  return Number(data ?? 0);
}
