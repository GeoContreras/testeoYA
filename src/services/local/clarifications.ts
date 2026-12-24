import type {StoreState} from '../../types';
import {CLARIFICATION_WINDOW_MS, REVIEW_WINDOW_MS} from '../../utils/timers';
import {uid} from './storage';

export function requestClarificationAtomic(
  state: StoreState,
  submissionId: string,
  creatorId: string,
  note: string
): StoreState {
  const sub = state.submissions.find((s) => s.id === submissionId);
  const app = sub ? state.apps.find((a) => a.id === sub.appId) : null;
  if (!sub || !app || app.creatorId !== creatorId) throw new Error('Sin permisos.');
  if (sub.status !== 'pending_review') throw new Error('Solo aplica a pruebas pendientes.');
  if (sub.clarificationUsed) throw new Error('Solo puedes solicitar aclaración 1 vez por prueba.');
  if (note.trim().length < 10) throw new Error('Indica qué necesitas aclarar (mín. 10 chars).');

  const now = Date.now();
  const submissions = state.submissions.map((s) =>
    s.id === submissionId
      ? {
          ...s,
          status: 'clarification_requested' as const,
          clarificationUsed: true,
          clarificationNote: note.trim(),
          clarificationDeadlineAt: new Date(now + CLARIFICATION_WINDOW_MS).toISOString(),
        }
      : s
  );
  const notifications = [
    {
      id: uid('not'),
      userId: sub.testerId,
      type: 'clarification_requested' as const,
      title: `Aclaración solicitada en ${app.name}`,
      body: 'El creador solicitó una aclaración. Tienes 24h extra para responder.',
      linkPath: '/my-tests',
      isRead: false,
      createdAt: new Date(now).toISOString(),
    },
    ...state.notifications,
  ];
  return {...state, submissions, notifications};
}

export function answerClarificationAtomic(
  state: StoreState,
  submissionId: string,
  testerId: string,
  responseText: string,
  updatedScreenshot?: {dataUrl: string; sizeBytes: number} | null
): StoreState {
  const sub = state.submissions.find((s) => s.id === submissionId);
  if (!sub || sub.testerId !== testerId || sub.status !== 'clarification_requested') {
    throw new Error('No hay solicitud de aclaración abierta.');
  }
  if (responseText.trim().length < 15) {
    throw new Error('La aclaración requiere al menos 15 caracteres.');
  }

  const app = state.apps.find((a) => a.id === sub.appId);
  const now = Date.now();
  const submissions = state.submissions.map((s) =>
    s.id === submissionId
      ? {
          ...s,
          status: 'pending_review' as const,
          clarificationResponse: responseText.trim(),
          reviewDeadlineAt: new Date(now + REVIEW_WINDOW_MS).toISOString(),
          screenshotDataUrl: updatedScreenshot ? updatedScreenshot.dataUrl : s.screenshotDataUrl,
          screenshotSizeBytes: updatedScreenshot ? updatedScreenshot.sizeBytes : s.screenshotSizeBytes,
        }
      : s
  );
  const notifications = app
    ? [
        {
          id: uid('not'),
          userId: app.creatorId,
          type: 'new_test_received' as const,
          title: `Aclaración respondida en ${app.name}`,
          body: 'El tester respondió tu solicitud. Puedes aprobar o abrir disputa.',
          linkPath: '/my-apps',
          isRead: false,
          createdAt: new Date(now).toISOString(),
        },
        ...state.notifications,
      ]
    : state.notifications;
  return {...state, submissions, notifications};
}

export function openDisputeAtomic(
  state: StoreState,
  submissionId: string,
  actorId: string,
  reason: string
): StoreState {
  const sub = state.submissions.find((s) => s.id === submissionId);
  const app = sub ? state.apps.find((a) => a.id === sub.appId) : null;
  if (!sub || !app || (app.creatorId !== actorId && sub.testerId !== actorId)) {
    throw new Error('Sin permisos para abrir disputa.');
  }
  if (!['pending_review', 'clarification_requested'].includes(sub.status)) {
    throw new Error('Esta prueba no puede disputarse en su estado actual.');
  }
  if (reason.trim().length < 15) throw new Error('Indica el motivo de la disputa (mín. 15 chars).');

  const nowIso = new Date().toISOString();
  const submissions = state.submissions.map((s) =>
    s.id === submissionId ? {...s, status: 'disputed' as const, disputeReason: reason.trim()} : s
  );
  const otherParty = actorId === app.creatorId ? sub.testerId : app.creatorId;
  const notifications = [
    {
      id: uid('not'),
      userId: otherParty,
      type: 'dispute_opened' as const,
      title: `Prueba en disputa (${app.name})`,
      body: 'El caso pasó a revisión de moderación. Los créditos permanecen en custodia.',
      linkPath: otherParty === sub.testerId ? '/my-tests' : '/my-apps',
      isRead: false,
      createdAt: nowIso,
    },
    ...state.notifications,
  ];
  return {...state, submissions, notifications};
}
