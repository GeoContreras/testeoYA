export type TestStatus =
  | 'reserved'
  | 'pending_review'
  | 'clarification_requested'
  | 'approved'
  | 'disputed'
  | 'rejected'
  | 'expired';

export type ReportReason =
  | 'broken_link'
  | 'inappropriate'
  | 'spam_abuse'
  | 'fake_test';

export type ReportStatus = 'open' | 'resolved_valid' | 'resolved_dismissed';

export interface TestSubmission {
  id: string;
  appId: string;
  testerId: string;
  status: TestStatus;
  rewardLocked: number;
  isSwapTest?: boolean;
  swapMatchId?: string | null;
  reservedAt: string;
  reservationExpiresAt: string;
  submittedAt: string | null;
  reviewDeadlineAt: string | null;
  clarificationUsed: boolean;
  clarificationNote: string | null;
  clarificationDeadlineAt: string | null;
  clarificationResponse: string | null;
  disputeReason: string | null;
  resolvedAt: string | null;
  // 3 sub-métricas obligatorias + promedio automático
  scoreUx: number | null;
  scoreUtility: number | null;
  scoreStability: number | null;
  overallScore: number | null;
  firstImpression: string;
  whatWorked: string;
  bugsImprovements: string;
  // Captura WebP < 100 KB + política de auto-borrado a los 30 días
  screenshotDataUrl: string | null;
  screenshotSizeBytes: number | null;
  screenshotArchived: boolean;
  screenshotDeletedAt: string | null;
  helpfulVoterIds: string[];
  createdAt: string;
}

export interface SubmitTestInput {
  scoreUx: number;
  scoreUtility: number;
  scoreStability: number;
  firstImpression: string;
  whatWorked: string;
  bugsImprovements: string;
  screenshotDataUrl: string;
  screenshotSizeBytes: number;
}

export interface ReviewComment {
  id: string;
  submissionId: string;
  authorId: string;
  parentId: string | null;
  body: string;
  createdAt: string;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetAppId: string | null;
  targetSubmissionId: string | null;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  resolvedBy: string | null;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}
