import {useCallback, type Dispatch, type SetStateAction} from 'react';
import type {AdminAuditLogEntry, Profile, StoreState} from '../types';
import type {TesteoYAAdapter} from '../services/adapter';
import {isSupabaseConfigured} from '../lib/supabaseClient';
import {
  adminDeleteSupabaseSubmission,
  adminResolveSupabaseDispute,
  adminResolveSupabaseReport,
  adminToggleSupabaseSuspendUser,
} from '../lib/supabaseMutations';
import {
  runAutoApprove48hJob,
  runExpireReservationsJob,
  runPurgeOldScreenshotsJob,
  runWeeklyLeagueResetJob,
} from '../services/local/cronJobs';
import {uid} from '../services/local/storage';
import type {Translator} from '../i18n';
import type {ToastMessage} from './useAppUi';

interface AdminHookDeps {
  adapter: TesteoYAAdapter;
  store: StoreState;
  setStore: Dispatch<SetStateAction<StoreState>>;
  currentUser: Profile | null;
  refreshRemoteWorkspace: (
    userId: string,
    email: string,
    options?: {forcePublicRefresh?: boolean}
  ) => Promise<void>;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  tr: Translator;
}

const MAX_AUDIT_ENTRIES = 200;

function appendAuditLog(
  logs: AdminAuditLogEntry[],
  actor: Profile,
  action: AdminAuditLogEntry['action'],
  targetId: string | null,
  summary: string
): AdminAuditLogEntry[] {
  const entry: AdminAuditLogEntry = {
    id: uid('aud'),
    actorId: actor.id,
    actorHandle: actor.handle || actor.email || 'admin',
    action,
    targetId,
    summary: summary.slice(0, 400),
    createdAt: new Date().toISOString(),
  };
  return [entry, ...logs].slice(0, MAX_AUDIT_ENTRIES);
}

export function isAuthorizedAdmin(user: Profile | null): boolean {
  return Boolean(user && user.systemRole === 'admin' && !user.isSuspended);
}

export function useAdminActions({
  adapter,
  store,
  setStore,
  currentUser,
  refreshRemoteWorkspace,
  showToast,
  tr,
}: AdminHookDeps) {
  const canAccessAdmin = isAuthorizedAdmin(currentUser);

  const adminResolveDispute = useCallback(
    async (submissionId: string, releaseToTester: boolean, note: string): Promise<void> => {
      if (!currentUser || !canAccessAdmin) return;

      if (isSupabaseConfigured()) {
        try {
          await adminResolveSupabaseDispute(submissionId, releaseToTester, note);
          await refreshRemoteWorkspace(currentUser.id, currentUser.email, {
            forcePublicRefresh: true,
          });
          showToast(
            releaseToTester
              ? tr(
                  'Disputa resuelta: créditos liberados al tester.',
                  'Dispute resolved: credits released to tester.'
                )
              : tr(
                  'Disputa resuelta: créditos reembolsados al creador.',
                  'Dispute resolved: credits refunded to creator.'
                ),
            'success'
          );
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
        return;
      }

      const next = adapter.resolveDisputeAdmin(
        store,
        submissionId,
        currentUser.id,
        releaseToTester,
        note
      );
      const summary = releaseToTester
        ? `Disputa resuelta a favor del tester (${submissionId})`
        : `Disputa resuelta con reembolso al creador (${submissionId})`;
      setStore({
        ...next,
        auditLogs: appendAuditLog(next.auditLogs, currentUser, 'dispute_resolved', submissionId, summary),
      });
      showToast(
        releaseToTester
          ? tr(
              'Disputa resuelta: créditos liberados al tester.',
              'Dispute resolved: credits released to tester.'
            )
          : tr(
              'Disputa resuelta: créditos reembolsados al creador.',
              'Dispute resolved: credits refunded to creator.'
            ),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, canAccessAdmin, refreshRemoteWorkspace, showToast, tr]
  );

  const adminResolveReport = useCallback(
    async (
      reportId: string,
      status: 'resolved_valid' | 'resolved_dismissed',
      note: string,
      pauseTargetApp = false
    ): Promise<void> => {
      if (!currentUser || !canAccessAdmin) return;

      if (isSupabaseConfigured()) {
        try {
          await adminResolveSupabaseReport(reportId, status, note, pauseTargetApp);
          await refreshRemoteWorkspace(currentUser.id, currentUser.email, {
            forcePublicRefresh: pauseTargetApp,
          });
          showToast(tr('Reporte actualizado.', 'Report updated.'), 'success');
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
        return;
      }

      const report = store.reports.find((r) => r.id === reportId);
      if (!report) return;

      let next = store;
      if (pauseTargetApp && report.targetAppId) {
        next = adapter.setCampaignStatus(next, report.targetAppId, currentUser.id, 'paused', true)
          .next;
      }

      const nowIso = new Date().toISOString();
      next = {
        ...next,
        reports: next.reports.map((r) =>
          r.id === reportId
            ? {...r, status, resolvedBy: currentUser.id, resolutionNote: note.trim(), resolvedAt: nowIso}
            : r
        ),
        auditLogs: appendAuditLog(
          next.auditLogs,
          currentUser,
          'report_resolved',
          reportId,
          `Reporte ${status === 'resolved_valid' ? 'aceptado' : 'descartado'}${pauseTargetApp ? ' (app pausada)' : ''}`
        ),
      };
      setStore(next);
      showToast(tr('Reporte actualizado.', 'Report updated.'), 'success');
    },
    [adapter, store, setStore, currentUser, canAccessAdmin, refreshRemoteWorkspace, showToast, tr]
  );

  const adminToggleSuspendUser = useCallback(
    async (userId: string): Promise<void> => {
      if (!currentUser || !canAccessAdmin) return;
      if (userId === currentUser.id) return;

      if (isSupabaseConfigured()) {
        try {
          await adminToggleSupabaseSuspendUser(userId);
          await refreshRemoteWorkspace(currentUser.id, currentUser.email, {
            forcePublicRefresh: true,
          });
          showToast(tr('Estado de suspensión actualizado.', 'Suspension status updated.'));
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
        return;
      }

      setStore((prev) => {
        const target = prev.profiles.find((p) => p.id === userId);
        if (!target) return prev;
        const nextSuspended = !target.isSuspended;
        return {
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === userId ? {...p, isSuspended: nextSuspended} : p
          ),
          auditLogs: appendAuditLog(
            prev.auditLogs,
            currentUser,
            nextSuspended ? 'user_suspended' : 'user_unsuspended',
            userId,
            nextSuspended
              ? `Cuenta suspendida: @${target.handle}`
              : `Suspensión levantada: @${target.handle}`
          ),
        };
      });
      showToast(tr('Estado de suspensión actualizado.', 'Suspension status updated.'));
    },
    [currentUser, canAccessAdmin, refreshRemoteWorkspace, setStore, showToast, tr]
  );

  const adminRunMaintenanceJob = useCallback(
    (job: 'expire_60m' | 'auto_48h' | 'weekly_reset' | 'purge_30d'): string => {
      if (!currentUser || !canAccessAdmin) return tr('No autorizado', 'Unauthorized');
      if (isSupabaseConfigured()) {
        return tr(
          'En producción, las tareas automáticas se ejecutan en Supabase mediante pg_cron y Edge Functions.',
          'In production, scheduled tasks run automatically on Supabase via pg_cron and Edge Functions.'
        );
      }
      if (job === 'expire_60m') {
        const res = runExpireReservationsJob(store);
        const msg = tr(
          `${res.expiredCount} reserva(s) vencida(s) liberada(s).`,
          `${res.expiredCount} expired reservation(s) released.`
        );
        setStore({
          ...res.next,
          auditLogs: appendAuditLog(res.next.auditLogs, currentUser, 'maintenance_job', job, msg),
        });
        return msg;
      }
      if (job === 'auto_48h') {
        const res = runAutoApprove48hJob(store, Date.now(), true);
        const msg = tr(
          `${res.approvedCount} prueba(s) pendiente(s) auto-aprobada(s).`,
          `${res.approvedCount} pending test(s) auto-approved.`
        );
        setStore({
          ...res.next,
          auditLogs: appendAuditLog(res.next.auditLogs, currentUser, 'maintenance_job', job, msg),
        });
        return msg;
      }
      if (job === 'weekly_reset') {
        const res = runWeeklyLeagueResetJob(store);
        const msg = tr(
          `Liga semanal cerrada. ${res.awarded} insignias Top 3 asignadas.`,
          `Weekly league closed. ${res.awarded} Top 3 badges awarded.`
        );
        setStore({
          ...res.next,
          auditLogs: appendAuditLog(res.next.auditLogs, currentUser, 'maintenance_job', job, msg),
        });
        return msg;
      }
      const res = runPurgeOldScreenshotsJob(store, Date.now(), 1);
      const msg = tr(
        `${res.purgedCount} captura(s) archivada(s) (${(res.freedBytes / 1024).toFixed(1)} KB liberados).`,
        `${res.purgedCount} screenshot(s) archived (${(res.freedBytes / 1024).toFixed(1)} KB freed).`
      );
      setStore({
        ...res.next,
        auditLogs: appendAuditLog(res.next.auditLogs, currentUser, 'maintenance_job', job, msg),
      });
      return msg;
    },
    [store, setStore, currentUser, canAccessAdmin, tr]
  );

  const adminDeleteSubmission = useCallback(
    async (submissionId: string): Promise<void> => {
      if (!currentUser || !canAccessAdmin) return;

      if (isSupabaseConfigured()) {
        try {
          await adminDeleteSupabaseSubmission(submissionId);
          await refreshRemoteWorkspace(currentUser.id, currentUser.email, {
            forcePublicRefresh: true,
          });
          showToast(
            tr(
              'Reseña eliminada. El usuario ya puede volver a probar esta app.',
              'Review deleted. The user can now test this app again.'
            ),
            'success'
          );
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
        return;
      }

      const target = store.submissions.find((s) => s.id === submissionId);
      if (!target) return;
      const remainingSubs = store.submissions.filter((s) => s.id !== submissionId);
      const appApproved = remainingSubs.filter(
        (s) => s.appId === target.appId && s.status === 'approved'
      );
      const appReserved = remainingSubs.filter(
        (s) =>
          s.appId === target.appId &&
          (s.status === 'reserved' ||
            s.status === 'pending_review' ||
            s.status === 'clarification_requested' ||
            s.status === 'disputed')
      );
      const avg =
        appApproved.length > 0
          ? Number(
              (
                appApproved.reduce((sum, s) => sum + (s.overallScore ?? 0), 0) / appApproved.length
              ).toFixed(2)
            )
          : 0;
      const testerApproved = remainingSubs.filter(
        (s) => s.testerId === target.testerId && s.status === 'approved'
      ).length;

      setStore({
        ...store,
        submissions: remainingSubs,
        comments: store.comments.filter((c) => c.submissionId !== submissionId),
        apps: store.apps.map((a) =>
          a.id === target.appId
            ? {
                ...a,
                approvedReviewsCount: appApproved.length,
                avgRating: avg,
                slotsCompleted: appApproved.length,
                slotsReserved: appReserved.length,
                status:
                  a.status === 'closed' && appReserved.length + appApproved.length < a.slotsTotal
                    ? 'active'
                    : a.status,
              }
            : a
        ),
        profiles: store.profiles.map((p) =>
          p.id === target.testerId ? {...p, approvedTestsCount: testerApproved} : p
        ),
      });
      showToast(
        tr(
          'Reseña eliminada. El usuario ya puede volver a probar esta app.',
          'Review deleted. The user can now test this app again.'
        ),
        'success'
      );
    },
    [store, setStore, currentUser, canAccessAdmin, refreshRemoteWorkspace, showToast, tr]
  );

  return {
    canAccessAdmin,
    adminResolveDispute,
    adminResolveReport,
    adminToggleSuspendUser,
    adminDeleteSubmission,
    adminRunMaintenanceJob,
  };
}
