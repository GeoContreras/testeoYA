import type {StoreState} from '../../types';
import {XP_PER_APPROVED_TEST} from '../../utils/gamification';
import {prependActivityEvent, recalcAppMetrics, uid} from './storage';

export function approveSubmissionAtomic(
  state: StoreState,
  submissionId: string,
  options: {actorUserId: string | null; isAuto?: boolean; isAdmin?: boolean}
): StoreState {
  const sub = state.submissions.find((s) => s.id === submissionId);
  if (!sub) throw new Error('Prueba no encontrada.');
  const app = state.apps.find((a) => a.id === sub.appId);
  if (!app) throw new Error('Aplicación no encontrada.');

  if (!options.isAuto && !options.isAdmin && app.creatorId !== options.actorUserId) {
    throw new Error('Solo el creador de la app puede aprobar esta prueba.');
  }
  if (!['pending_review', 'clarification_requested', 'disputed'].includes(sub.status)) {
    throw new Error('Estado no válido para aprobación.');
  }

  const tester = state.profiles.find((p) => p.id === sub.testerId);
  if (!tester) throw new Error('Tester no encontrado.');

  const nowIso = new Date().toISOString();
  const reward = sub.isSwapTest ? 0 : sub.rewardLocked;
  const welcomeBonus = tester.welcomeFirstTestClaimed ? 0 : 10;
  const newTesterBalance = tester.creditsBalance + reward + welcomeBonus;

  const profiles = state.profiles.map((p) => {
    if (!sub.isSwapTest && p.id === app.creatorId) {
      return {...p, creditsInEscrow: Math.max(0, p.creditsInEscrow - reward)};
    }
    if (p.id === sub.testerId) {
      return {
        ...p,
        creditsBalance: newTesterBalance,
        approvedTestsCount: p.approvedTestsCount + 1,
        xpPoints: p.xpPoints + XP_PER_APPROVED_TEST,
        welcomeFirstTestClaimed: true,
      };
    }
    return p;
  });

  const submissions = state.submissions.map((s) =>
    s.id === submissionId ? {...s, status: 'approved' as const, resolvedAt: nowIso} : s
  );

  let apps = state.apps.map((a) =>
    a.id === app.id
      ? {
          ...a,
          slotsReserved: sub.isSwapTest ? a.slotsReserved : Math.max(0, a.slotsReserved - 1),
          slotsCompleted: a.slotsCompleted + 1,
        }
      : a
  );

  const ledger = [...state.ledger];
  if (reward > 0) {
    ledger.unshift({
      id: uid('led'),
      userId: tester.id,
      delta: reward,
      balanceAfter: tester.creditsBalance + reward,
      txType: 'test_reward_payout',
      refAppId: app.id,
      refSubmissionId: sub.id,
      note: options.isAuto ? `Auto-aprobación 48h en ${app.name}` : `Prueba aprobada en ${app.name}`,
      createdAt: nowIso,
    });
  }
  if (welcomeBonus > 0) {
    ledger.unshift({
      id: uid('led'),
      userId: tester.id,
      delta: welcomeBonus,
      balanceAfter: newTesterBalance,
      txType: 'welcome_first_test',
      refAppId: app.id,
      refSubmissionId: sub.id,
      note: 'Bono bienvenida (+10 cr) y desbloqueo de publicación',
      createdAt: nowIso,
    });
  }

  const notifications = [
    {
      id: uid('not'),
      userId: tester.id,
      type: 'test_approved' as const,
      title: `Prueba aprobada (+${reward + welcomeBonus} cr · +${XP_PER_APPROVED_TEST} XP)`,
      body:
        welcomeBonus > 0
          ? `Se aprobó tu prueba en ${app.name}. Recibiste +${reward + welcomeBonus} cr y ya puedes publicar apps.`
          : `Se aprobó tu prueba en ${app.name}.`,
      linkPath: '/my-tests',
      isRead: false,
      createdAt: nowIso,
    },
    ...state.notifications,
  ];

  const communityPosts = prependActivityEvent(
    state.communityPosts,
    tester.id,
    `@${tester.handle} completó una prueba aprobada en ${app.name} (${sub.overallScore?.toFixed(1) ?? '5.0'} ★).`,
    `/app/${app.slug}`
  );

  const interim: StoreState = {
    ...state,
    profiles,
    submissions,
    apps,
    ledger,
    notifications,
    communityPosts,
  };
  apps = recalcAppMetrics(interim, app.id);
  return {...interim, apps};
}
