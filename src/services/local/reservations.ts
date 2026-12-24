import type {StoreState, SubmitTestInput} from '../../types';
import {computeOverallScore} from '../../utils/rankings';
import {isValidWebpDataUrl} from '../../utils/imageCompressor';
import {DAY_MS, REVIEW_WINDOW_MS, SLOT_LOCK_MS} from '../../utils/timers';
import {uid} from './storage';

/** Regla vitalicia: cada usuario puede probar cada app UNA SOLA VEZ de por vida. */
export function hasLifetimeTestedApp(
  state: StoreState,
  appId: string,
  testerId: string
): boolean {
  return state.submissions.some(
    (s) =>
      s.appId === appId &&
      s.testerId === testerId &&
      s.status !== 'expired' &&
      s.status !== 'rejected'
  );
}

export function reserveSlotAtomic(
  state: StoreState,
  appId: string,
  testerId: string
): {next: StoreState; submissionId: string} {
  const tester = state.profiles.find((p) => p.id === testerId);
  if (!tester) throw new Error('Inicia sesión para reservar un cupo.');
  if (tester.isSuspended) throw new Error('Tu cuenta está suspendida.');

  const app = state.apps.find((a) => a.id === appId);
  if (!app || app.status !== 'active') throw new Error('Esta campaña no está activa.');
  if (app.creatorId === testerId) {
    throw new Error('No puedes reservar ni probar tu propia aplicación.');
  }

  if (hasLifetimeTestedApp(state, appId, testerId)) {
    throw new Error('Ya probaste o tienes una prueba en curso para esta aplicación (límite 1 de por vida).');
  }

  const freeSlots = app.slotsTotal - app.slotsReserved - app.slotsCompleted;
  if (freeSlots <= 0) throw new Error('No quedan cupos libres en este momento.');

  // Anti-granja: bloquea cruces mutuos (A prueba a B y B prueba a A) en 7 días sin Swap,
  // pero permite probar varias apps distintas de un mismo creador.
  const sevenDaysAgo = Date.now() - 7 * DAY_MS;
  const recentMutual = state.submissions.some((s) => {
    if (s.status === 'expired' || s.status === 'rejected' || s.isSwapTest) return false;
    if (new Date(s.createdAt).getTime() < sevenDaysAgo) return false;
    const targetApp = state.apps.find((a) => a.id === s.appId);
    if (!targetApp) return false;
    return s.testerId === app.creatorId && targetApp.creatorId === testerId;
  });
  if (recentMutual) {
    throw new Error(
      'Regla anti-abuso: este creador ya probó una app tuya en los últimos 7 días. Usa un Swap 1 a 1 para intercambiar pruebas.'
    );
  }

  const now = Date.now();
  const subId = uid('sub');
  const newSub = {
    id: subId,
    appId,
    testerId,
    status: 'reserved' as const,
    rewardLocked: app.rewardPerTest,
    isSwapTest: false,
    swapMatchId: null,
    reservedAt: new Date(now).toISOString(),
    reservationExpiresAt: new Date(now + SLOT_LOCK_MS).toISOString(),
    submittedAt: null,
    reviewDeadlineAt: null,
    clarificationUsed: false,
    clarificationNote: null,
    clarificationDeadlineAt: null,
    clarificationResponse: null,
    disputeReason: null,
    resolvedAt: null,
    scoreUx: null,
    scoreUtility: null,
    scoreStability: null,
    overallScore: null,
    firstImpression: '',
    whatWorked: '',
    bugsImprovements: '',
    screenshotDataUrl: null,
    screenshotSizeBytes: null,
    screenshotArchived: false,
    screenshotDeletedAt: null,
    helpfulVoterIds: [],
    createdAt: new Date(now).toISOString(),
  };

  const apps = state.apps.map((a) =>
    a.id === appId ? {...a, slotsReserved: a.slotsReserved + 1} : a
  );
  return {next: {...state, apps, submissions: [newSub, ...state.submissions]}, submissionId: subId};
}

export function cancelReservationAtomic(
  state: StoreState,
  submissionId: string,
  testerId: string
): StoreState {
  const sub = state.submissions.find((s) => s.id === submissionId);
  if (!sub || sub.testerId !== testerId || sub.status !== 'reserved') {
    throw new Error('No se pudo cancelar la reserva.');
  }
  const submissions = state.submissions.map((s) =>
    s.id === submissionId ? {...s, status: 'expired' as const} : s
  );
  const apps = sub.isSwapTest
    ? state.apps
    : state.apps.map((a) =>
        a.id === sub.appId ? {...a, slotsReserved: Math.max(0, a.slotsReserved - 1)} : a
      );
  return {...state, submissions, apps};
}

export function submitTestReviewAtomic(
  state: StoreState,
  submissionId: string,
  testerId: string,
  input: SubmitTestInput
): StoreState {
  const sub = state.submissions.find((s) => s.id === submissionId);
  if (!sub || sub.testerId !== testerId) throw new Error('Reserva no encontrada.');
  if (sub.status !== 'reserved') throw new Error('Esta reserva ya no está abierta.');
  if (new Date(sub.reservationExpiresAt).getTime() <= Date.now()) {
    throw new Error('El tiempo de reserva expiró. Reserva un cupo nuevamente.');
  }
  if (input.firstImpression.trim().length < 10) {
    throw new Error('Escribe una opinión a primera vista (mínimo 10 caracteres).');
  }
  if (input.whatWorked.trim().length < 30) {
    throw new Error('"Qué funcionó bien" requiere al menos 30 caracteres.');
  }
  if (input.bugsImprovements.trim().length < 30) {
    throw new Error('"Reporte de fallos / mejoras" requiere al menos 30 caracteres.');
  }
  if (!input.screenshotDataUrl || !isValidWebpDataUrl(input.screenshotDataUrl)) {
    throw new Error('Adjunta una captura válida comprimida en WebP (máx. 105 KB).');
  }

  const app = state.apps.find((a) => a.id === sub.appId);
  const tester = state.profiles.find((p) => p.id === testerId);
  const now = Date.now();
  const overallScore = computeOverallScore(input.scoreUx, input.scoreUtility, input.scoreStability);

  const submissions = state.submissions.map((s) =>
    s.id === submissionId
      ? {
          ...s,
          status: 'pending_review' as const,
          submittedAt: new Date(now).toISOString(),
          reviewDeadlineAt: new Date(now + REVIEW_WINDOW_MS).toISOString(),
          scoreUx: input.scoreUx,
          scoreUtility: input.scoreUtility,
          scoreStability: input.scoreStability,
          overallScore,
          firstImpression: input.firstImpression.trim(),
          whatWorked: input.whatWorked.trim(),
          bugsImprovements: input.bugsImprovements.trim(),
          screenshotDataUrl: input.screenshotDataUrl,
          screenshotSizeBytes: input.screenshotSizeBytes,
        }
      : s
  );

  const notifications = app
    ? [
        {
          id: uid('not'),
          userId: app.creatorId,
          type: 'new_test_received' as const,
          title: `Nueva prueba en ${app.name}`,
          body: `@${tester?.handle ?? 'tester'} envió su reseña (${overallScore}/5). Tienes 48h para revisarla.`,
          linkPath: '/my-apps',
          isRead: false,
          createdAt: new Date(now).toISOString(),
        },
        ...state.notifications,
      ]
    : state.notifications;

  return {...state, submissions, notifications};
}
