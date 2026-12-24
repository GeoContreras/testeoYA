export type CommunityPostKind =
  | 'swap_1on1'
  | 'poll'
  | 'call_for_testers'
  | 'activity_event';

export type CommunityFilter = 'all' | CommunityPostKind;

export type CommunityCreatableKind = 'swap_1on1' | 'poll' | 'call_for_testers';

export interface PollOption {
  id: string;
  label: string;
  voterIds: string[];
}

export interface CommunityPost {
  id: string;
  kind: CommunityPostKind;
  authorId: string;
  createdAt: string;
  // Para swap_1on1 y call_for_testers
  appId?: string | null;
  note?: string;
  // Exclusivo de swap_1on1
  swapStatus?: 'open' | 'matched';
  matchedWithUserId?: string | null;
  matchedAppId?: string | null;
  swapMatchId?: string | null;
  // Exclusivo de poll (2-3 opciones, cierre 72h)
  question?: string;
  options?: PollOption[];
  closesAt?: string;
  // Exclusivo de activity_event (1 sola línea automática)
  eventText?: string;
  eventLinkPath?: string;
}

export interface SwapMatch {
  id: string;
  postId: string;
  userAId: string;
  appAId: string;
  submissionAtoBId: string; // userA prueba appB
  userBId: string;
  appBId: string;
  submissionBtoAId: string; // userB prueba appA
  deadlineAt: string; // 48h
  status: 'active' | 'completed' | 'ghosted_resolved';
  createdAt: string;
}

export interface WeeklyQuotaRecord {
  userId: string;
  weekKeyUtc: string;
  swap_1on1: number; // máx 2
  poll: number; // máx 2
  call_for_testers: number; // máx 2
}

export const WEEKLY_COMMUNITY_QUOTA_LIMIT = 2;
