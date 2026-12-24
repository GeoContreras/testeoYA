import type {AppMetadataResult, TesteoYAAdapter} from './adapter';
import {detectFaviconUrl, validateExternalHttpsUrl} from '../utils/urlSafety';
import {loadStore, saveStore} from './local/storage';
import {createAppCampaignAtomic, setCampaignStatusAtomic} from './local/campaigns';
import {
  cancelReservationAtomic,
  reserveSlotAtomic,
  submitTestReviewAtomic,
} from './local/reservations';
import {
  answerClarificationAtomic,
  openDisputeAtomic,
  requestClarificationAtomic,
} from './local/clarifications';
import {approveSubmissionAtomic} from './local/approval';
import {
  addReviewCommentAtomic,
  claimWeeklyChestAtomic,
  toggleHelpfulVoteAtomic,
} from './local/gamification';
import {createCallPostAtomic, createPollPostAtomic, votePollAtomic} from './local/communityPosts';
import {acceptSwapAtomic, createSwapPostAtomic} from './local/swaps';
import {runAutoApprove48hJob, runExpireReservationsJob} from './local/cronJobs';
import {
  createModerationReportAtomic,
  resolveDisputeAdminAtomic,
} from './local/adminAndAuth';

export const localAdapter: TesteoYAAdapter = {
  mode: 'local',

  loadInitialState() {
    const loaded = loadStore();
    const afterExpire = runExpireReservationsJob(loaded).next;
    return runAutoApprove48hJob(afterExpire).next;
  },

  persistState(state) {
    saveStore(state);
  },

  createAppCampaign(state, creatorId, input) {
    const {next, app} = createAppCampaignAtomic(state, creatorId, input);
    return {next, slug: app.slug};
  },

  setCampaignStatus(state, appId, actorId, status, isAdmin = false) {
    return setCampaignStatusAtomic(state, appId, actorId, status, isAdmin);
  },

  reserveSlot(state, appId, testerId) {
    const cleaned = runExpireReservationsJob(state).next;
    return reserveSlotAtomic(cleaned, appId, testerId);
  },

  cancelReservation(state, submissionId, testerId) {
    return cancelReservationAtomic(state, submissionId, testerId);
  },

  submitTest(state, submissionId, testerId, input) {
    return submitTestReviewAtomic(state, submissionId, testerId, input);
  },

  approveSubmission(state, submissionId, opts) {
    return approveSubmissionAtomic(state, submissionId, opts);
  },

  requestClarification(state, submissionId, creatorId, note) {
    return requestClarificationAtomic(state, submissionId, creatorId, note);
  },

  answerClarification(state, submissionId, testerId, response, screenshot) {
    return answerClarificationAtomic(state, submissionId, testerId, response, screenshot);
  },

  openDispute(state, submissionId, actorId, reason) {
    return openDisputeAtomic(state, submissionId, actorId, reason);
  },

  claimWeeklyChest(state, userId, tier) {
    return claimWeeklyChestAtomic(state, userId, tier);
  },

  toggleHelpfulVote(state, submissionId, voterId) {
    return toggleHelpfulVoteAtomic(state, submissionId, voterId);
  },

  addComment(state, submissionId, authorId, body, parentId = null) {
    return addReviewCommentAtomic(state, submissionId, authorId, body, parentId);
  },

  createSwapPost(state, authorId, appId, note) {
    return createSwapPostAtomic(state, authorId, appId, note);
  },

  acceptSwap(state, postId, acceptorId, offeredAppId) {
    return acceptSwapAtomic(state, postId, acceptorId, offeredAppId);
  },

  createPollPost(state, authorId, question, options) {
    return createPollPostAtomic(state, authorId, question, options);
  },

  votePoll(state, postId, optionId, voterId) {
    return votePollAtomic(state, postId, optionId, voterId);
  },

  createCallPost(state, authorId, appId, note) {
    return createCallPostAtomic(state, authorId, appId, note);
  },

  createReport(state, reporterId, targetAppId, targetSubmissionId, reason, details) {
    return createModerationReportAtomic(
      state,
      reporterId,
      targetAppId,
      targetSubmissionId,
      reason,
      details
    );
  },

  resolveDisputeAdmin(state, submissionId, adminId, releaseToTester, note) {
    return resolveDisputeAdminAtomic(state, submissionId, adminId, releaseToTester, note);
  },

  async fetchAppMetadata(url: string): Promise<AppMetadataResult> {
    const check = validateExternalHttpsUrl(url);
    if (!check.valid) return {title: null, description: null, logoUrl: null};
    return {
      title: check.hostname.split('.')[0] ?? null,
      description: null,
      logoUrl: detectFaviconUrl(check.normalized),
    };
  },
};
