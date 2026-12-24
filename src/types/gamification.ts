export type CreditTxType =
  | 'welcome_profile'
  | 'welcome_first_test'
  | 'campaign_escrow_lock'
  | 'campaign_escrow_refund'
  | 'test_reward_payout'
  | 'weekly_chest_reward'
  | 'dispute_refund'
  | 'admin_adjustment'
  | 'pack_purchase'
  | 'boost_spend';

export interface CreditLedgerEntry {
  id: string;
  userId: string;
  delta: number;
  balanceAfter: number;
  txType: CreditTxType;
  refAppId: string | null;
  refSubmissionId: string | null;
  note: string;
  createdAt: string;
}

export type WeeklyChestTier = 'bronze' | 'silver' | 'gold';

export interface WeeklyChestDefinition {
  tier: WeeklyChestTier;
  label: string;
  icon: string;
  requiredDistinctApps: number;
  creditsReward: number;
  xpReward: number;
  unlocksAvatarItems?: string[];
}

export interface WeeklyChestClaim {
  id: string;
  userId: string;
  weekKeyUtc: string; // YYYY-MM-DD (lunes UTC)
  tier: WeeklyChestTier;
  creditsAwarded: number;
  xpAwarded: number;
  claimedAt: string;
}

export interface TesterLevelInfo {
  level: number; // 1..9
  title: string;
  currentXp: number;
  levelMinXp: number;
  nextLevelXp: number | null;
  progressPercent: number;
}

export interface ActivityHeatmapDay {
  dateKey: string; // YYYY-MM-DD
  count: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export type NotificationType =
  | 'new_test_received'
  | 'test_approved'
  | 'clarification_requested'
  | 'comment_reply'
  | 'dispute_opened'
  | 'dispute_resolved'
  | 'weekly_top3'
  | 'chest_claimed'
  | 'swap_matched';

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkPath: string;
  isRead: boolean;
  createdAt: string;
}
