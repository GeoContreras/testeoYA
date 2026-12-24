import type {
  CampaignStatus,
  CreateAppInput,
  ReportReason,
  StoreState,
  SubmitTestInput,
  WeeklyChestTier,
} from '../types';

export interface AppMetadataResult {
  title: string | null;
  description: string | null;
  logoUrl: string | null;
}

export interface TesteoYAAdapter {
  readonly mode: 'local' | 'supabase';
  loadInitialState(): StoreState;
  persistState(state: StoreState): void;
  createAppCampaign(state: StoreState, creatorId: string, input: CreateAppInput): {next: StoreState; slug: string};
  setCampaignStatus(
    state: StoreState,
    appId: string,
    actorId: string,
    status: CampaignStatus,
    isAdmin?: boolean
  ): {next: StoreState; refundedCredits: number};
  reserveSlot(state: StoreState, appId: string, testerId: string): {next: StoreState; submissionId: string};
  cancelReservation(state: StoreState, submissionId: string, testerId: string): StoreState;
  submitTest(state: StoreState, submissionId: string, testerId: string, input: SubmitTestInput): StoreState;
  approveSubmission(
    state: StoreState,
    submissionId: string,
    opts: {actorUserId: string | null; isAuto?: boolean; isAdmin?: boolean}
  ): StoreState;
  requestClarification(state: StoreState, submissionId: string, creatorId: string, note: string): StoreState;
  answerClarification(
    state: StoreState,
    submissionId: string,
    testerId: string,
    response: string,
    screenshot?: {dataUrl: string; sizeBytes: number} | null
  ): StoreState;
  openDispute(state: StoreState, submissionId: string, actorId: string, reason: string): StoreState;
  claimWeeklyChest(state: StoreState, userId: string, tier: WeeklyChestTier): {next: StoreState; credits: number; xp: number};
  toggleHelpfulVote(state: StoreState, submissionId: string, voterId: string): StoreState;
  addComment(state: StoreState, submissionId: string, authorId: string, body: string, parentId?: string | null): StoreState;
  createSwapPost(state: StoreState, authorId: string, appId: string, note: string): StoreState;
  acceptSwap(state: StoreState, postId: string, acceptorId: string, offeredAppId: string): StoreState;
  createPollPost(state: StoreState, authorId: string, question: string, options: string[]): StoreState;
  votePoll(state: StoreState, postId: string, optionId: string, voterId: string): StoreState;
  createCallPost(state: StoreState, authorId: string, appId: string, note: string): StoreState;
  createReport(
    state: StoreState,
    reporterId: string,
    targetAppId: string | null,
    targetSubmissionId: string | null,
    reason: ReportReason,
    details: string
  ): StoreState;
  resolveDisputeAdmin(
    state: StoreState,
    submissionId: string,
    adminId: string,
    releaseToTester: boolean,
    note: string
  ): StoreState;
  fetchAppMetadata(url: string): Promise<AppMetadataResult>;
}
