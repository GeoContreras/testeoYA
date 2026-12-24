import type {ReportReason, StoreState} from '../../types';
import {approveSubmissionAtomic} from './approval';
import {uid} from './storage';

export function createModerationReportAtomic(
  state: StoreState,
  reporterId: string,
  targetAppId: string | null,
  targetSubmissionId: string | null,
  reason: ReportReason,
  details: string
): StoreState {
  const newReport = {
    id: uid('rep'),
    reporterId,
    targetAppId,
    targetSubmissionId,
    reason,
    details: details.trim().slice(0, 500),
    status: 'open' as const,
    resolvedBy: null,
    resolutionNote: null,
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };
  return {...state, reports: [newReport, ...state.reports]};
}

export function resolveDisputeAdminAtomic(
  state: StoreState,
  submissionId: string,
  adminId: string,
  releaseToTester: boolean,
  note: string
): StoreState {
  const admin = state.profiles.find((p) => p.id === adminId && p.systemRole === 'admin');
  if (!admin) throw new Error('Acceso restringido a administradores.');
  if (releaseToTester) {
    return approveSubmissionAtomic(state, submissionId, {actorUserId: adminId, isAdmin: true});
  }

  const sub = state.submissions.find((s) => s.id === submissionId);
  const app = sub ? state.apps.find((a) => a.id === sub.appId) : null;
  if (!sub || !app) throw new Error('Disputa no encontrada.');

  const nowIso = new Date().toISOString();
  let creatorBalance = 0;
  const profiles = state.profiles.map((p) => {
    if (p.id !== app.creatorId) return p;
    creatorBalance = p.creditsBalance + sub.rewardLocked;
    return {
      ...p,
      creditsBalance: creatorBalance,
      creditsInEscrow: Math.max(0, p.creditsInEscrow - sub.rewardLocked),
    };
  });

  const submissions = state.submissions.map((s) =>
    s.id === submissionId ? {...s, status: 'rejected' as const, resolvedAt: nowIso} : s
  );
  const apps = state.apps.map((a) =>
    a.id === app.id ? {...a, slotsReserved: Math.max(0, a.slotsReserved - 1)} : a
  );
  const ledger = [
    {
      id: uid('led'),
      userId: app.creatorId,
      delta: sub.rewardLocked,
      balanceAfter: creatorBalance,
      txType: 'dispute_refund' as const,
      refAppId: app.id,
      refSubmissionId: sub.id,
      note: note.trim() || `Disputa resuelta a favor del creador en ${app.name}`,
      createdAt: nowIso,
    },
    ...state.ledger,
  ];
  const notifications = [
    {
      id: uid('not'),
      userId: sub.testerId,
      type: 'dispute_resolved' as const,
      title: `Disputa resuelta (${app.name})`,
      body: note.trim() || 'La prueba fue rechazada tras revisión de moderación.',
      linkPath: '/my-tests',
      isRead: false,
      createdAt: nowIso,
    },
    {
      id: uid('not'),
      userId: app.creatorId,
      type: 'dispute_resolved' as const,
      title: `Reembolso de disputa (+${sub.rewardLocked} cr)`,
      body: `Se devolvieron +${sub.rewardLocked} cr de ${app.name} a tu saldo disponible.`,
      linkPath: '/my-apps',
      isRead: false,
      createdAt: nowIso,
    },
    ...state.notifications,
  ];
  return {...state, profiles, submissions, apps, ledger, notifications};
}
