import type {Profile} from './user';
import type {AppCampaign} from './app';
import type {ModerationReport, ReviewComment, TestSubmission} from './review';
import type {AppNotification, CreditLedgerEntry, WeeklyChestClaim} from './gamification';
import type {CommunityPost, SwapMatch, WeeklyQuotaRecord} from './community';

export interface AdminAuditLogEntry {
  id: string;
  actorId: string;
  actorHandle: string;
  action:
    | 'dispute_resolved'
    | 'report_resolved'
    | 'user_suspended'
    | 'user_unsuspended'
    | 'maintenance_job';
  targetId: string | null;
  summary: string;
  createdAt: string;
}

export interface StoreState {
  profiles: Profile[];
  apps: AppCampaign[];
  submissions: TestSubmission[];
  comments: ReviewComment[];
  ledger: CreditLedgerEntry[];
  notifications: AppNotification[];
  reports: ModerationReport[];
  chestClaims: WeeklyChestClaim[];
  communityPosts: CommunityPost[];
  swapMatches: SwapMatch[];
  weeklyQuotas: WeeklyQuotaRecord[];
  auditLogs: AdminAuditLogEntry[];
  currentUserId: string | null;
  lastWeeklyResetUtc: string;
}
