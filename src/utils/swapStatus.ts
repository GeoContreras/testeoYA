import type {AppCampaign, Profile, StoreState, SwapMatch, TestStatus, TestSubmission} from '../types';

export type SwapSideStage = 'pending' | 'submitted' | 'approved' | 'issue';

interface SwapSideInfo {
  userId: string;
  user: Profile | undefined;
  targetApp: AppCampaign | undefined;
  submissionId: string;
  submission: TestSubmission | undefined;
  stage: SwapSideStage;
  statusLabel: string;
}

interface BilateralSwapSummary {
  match: SwapMatch;
  sideA: SwapSideInfo; // userA tests appB
  sideB: SwapSideInfo; // userB tests appA
  completedSides: number;
  submittedSides: number;
  remainingMs: number;
  isFullyCompleted: boolean;
}

export interface UserSwapPerspective {
  summary: BilateralSwapSummary;
  mySide: SwapSideInfo;
  partnerSide: SwapSideInfo;
  myNeedsAction: boolean;
  partnerAwaitingMyApproval: boolean;
}

function mapSubmissionStage(status: TestStatus | undefined): SwapSideStage {
  if (!status || status === 'reserved') return 'pending';
  if (status === 'approved') return 'approved';
  if (status === 'pending_review' || status === 'clarification_requested') return 'submitted';
  return 'issue';
}

function getSwapStageLabel(stage: SwapSideStage, lang: 'es' | 'en'): string {
  if (stage === 'approved') return lang === 'es' ? 'Aprobada' : 'Approved';
  if (stage === 'submitted') return lang === 'es' ? 'En revisión' : 'In review';
  if (stage === 'issue') return lang === 'es' ? 'Incidencia' : 'Issue';
  return lang === 'es' ? 'Pendiente' : 'Pending';
}

export function resolveBilateralSwap(
  match: SwapMatch,
  store: Pick<StoreState, 'profiles' | 'apps' | 'submissions'>,
  lang: 'es' | 'en',
  nowMs = Date.now()
): BilateralSwapSummary {
  const userA = store.profiles.find((p) => p.id === match.userAId);
  const userB = store.profiles.find((p) => p.id === match.userBId);
  const appA = store.apps.find((a) => a.id === match.appAId);
  const appB = store.apps.find((a) => a.id === match.appBId);
  const subAtoB = store.submissions.find((s) => s.id === match.submissionAtoBId);
  const subBtoA = store.submissions.find((s) => s.id === match.submissionBtoAId);

  const stageA = mapSubmissionStage(subAtoB?.status);
  const stageB = mapSubmissionStage(subBtoA?.status);

  const sideA: SwapSideInfo = {
    userId: match.userAId,
    user: userA,
    targetApp: appB,
    submissionId: match.submissionAtoBId,
    submission: subAtoB,
    stage: stageA,
    statusLabel: getSwapStageLabel(stageA, lang),
  };

  const sideB: SwapSideInfo = {
    userId: match.userBId,
    user: userB,
    targetApp: appA,
    submissionId: match.submissionBtoAId,
    submission: subBtoA,
    stage: stageB,
    statusLabel: getSwapStageLabel(stageB, lang),
  };

  const completedSides = (stageA === 'approved' ? 1 : 0) + (stageB === 'approved' ? 1 : 0);
  const submittedSides =
    (stageA === 'submitted' || stageA === 'approved' ? 1 : 0) +
    (stageB === 'submitted' || stageB === 'approved' ? 1 : 0);
  const remainingMs = Math.max(0, new Date(match.deadlineAt).getTime() - nowMs);
  const isFullyCompleted = match.status === 'completed' || completedSides === 2;

  return {
    match,
    sideA,
    sideB,
    completedSides,
    submittedSides,
    remainingMs,
    isFullyCompleted,
  };
}

export function resolveUserSwapPerspective(
  summary: BilateralSwapSummary,
  currentUserId: string | undefined
): UserSwapPerspective | null {
  if (!currentUserId) return null;
  const isA = summary.sideA.userId === currentUserId;
  const isB = summary.sideB.userId === currentUserId;
  if (!isA && !isB) return null;

  const mySide = isA ? summary.sideA : summary.sideB;
  const partnerSide = isA ? summary.sideB : summary.sideA;
  const myStatus = mySide.submission?.status;
  const myNeedsAction = myStatus === 'reserved' || myStatus === 'clarification_requested';
  const partnerAwaitingMyApproval = partnerSide.submission?.status === 'pending_review';

  return {
    summary,
    mySide,
    partnerSide,
    myNeedsAction,
    partnerAwaitingMyApproval,
  };
}
