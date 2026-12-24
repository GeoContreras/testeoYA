import React, {useMemo, useState} from 'react';
import {ArrowLeft} from 'lucide-react';
import type {ReportReason} from '../../types';
import {useApp} from '../../context/AppContext';
import {AppDetailHeader} from './AppDetailHeader';
import {ReviewCard} from './ReviewCard';

interface AppDetailPageProps {
  slug: string;
}

const REPORT_REASONS: {value: ReportReason; labelEs: string; labelEn: string}[] = [
  {value: 'broken_link', labelEs: 'Enlace roto o inaccesible', labelEn: 'Broken or unreachable link'},
  {value: 'spam_abuse', labelEs: 'Spam o abuso', labelEn: 'Spam or abuse'},
  {value: 'inappropriate', labelEs: 'Contenido inapropiado', labelEn: 'Inappropriate content'},
  {value: 'fake_test', labelEs: 'Actividad fraudulenta', labelEn: 'Fraudulent activity'},
];

export const AppDetailPage: React.FC<AppDetailPageProps> = ({slug}) => {
  const {store, currentUser, navigate, reserveSlot, submitReport, showToast, tr} = useApp();
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('broken_link');
  const [reportDetails, setReportDetails] = useState('');

  const app = useMemo(
    () => store.apps.find((a) => a.slug === slug && a.status !== 'removed'),
    [store.apps, slug]
  );

  const creator = useMemo(
    () => (app ? store.profiles.find((p) => p.id === app.creatorId) : undefined),
    [store.profiles, app]
  );

  const existingSubmission = useMemo(() => {
    if (!app || !currentUser) return undefined;
    return store.submissions.find(
      (s) =>
        s.appId === app.id &&
        s.testerId === currentUser.id &&
        s.status !== 'expired' &&
        s.status !== 'rejected'
    );
  }, [store.submissions, app, currentUser]);

  const approvedReviews = useMemo(() => {
    if (!app) return [];
    return store.submissions
      .filter((s) => s.appId === app.id && s.status === 'approved')
      .sort(
        (a, b) =>
          new Date(b.resolvedAt ?? b.submittedAt ?? b.createdAt).getTime() -
          new Date(a.resolvedAt ?? a.submittedAt ?? a.createdAt).getTime()
      );
  }, [store.submissions, app]);

  const visibleReviews = useMemo(() => approvedReviews.slice(0, 10), [approvedReviews]);

  if (!app) {
    return (
      <section className="max-w-lg mx-auto py-12 text-center space-y-4">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          {tr('Aplicación no encontrada', 'Application not found')}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="h-9 px-4 text-xs font-medium rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.98] transition-all cursor-pointer"
        >
          {tr('Volver al directorio', 'Back to directory')}
        </button>
      </section>
    );
  }

  const isOwnApp = currentUser?.id === app.creatorId;

  const handleReserve = async () => {
    try {
      await reserveSlot(app.id);
      navigate('/my-tests');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportDetails.trim()) return;
    await submitReport(app.id, null, reportReason, reportDetails.trim());
    setReportOpen(false);
    setReportDetails('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {tr('Volver al directorio', 'Back to directory')}
      </button>

      <AppDetailHeader
        app={app}
        creator={creator}
        isOwnApp={isOwnApp}
        existingSubmission={existingSubmission}
        onReserve={handleReserve}
        onToggleReport={() => setReportOpen((v) => !v)}
      />

      {app.demoNotes && (
        <section className="bento-surface rounded-2xl p-5 sm:p-6">
          <h2 className="text-xs font-semibold text-[var(--text-muted)] mb-1.5">
            {tr('Instrucciones del creador', 'Creator instructions')}
          </h2>
          <p className="text-sm text-[var(--text-primary)] leading-relaxed max-w-[65ch]">
            {app.demoNotes}
          </p>
        </section>
      )}

      {reportOpen && (
        <form
          onSubmit={handleReportSubmit}
          className="bento-surface rounded-2xl p-5 sm:p-6 space-y-3 animate-dropdown-enter"
        >
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
            {tr('Reportar un problema con esta app', 'Report an issue with this app')}
          </h2>
          <select
            aria-label={tr('Motivo del reporte', 'Report reason')}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value as ReportReason)}
            className="w-full sm:w-72 h-9 px-3 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-primary)]"
          >
            {REPORT_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {tr(r.labelEs, r.labelEn)}
              </option>
            ))}
          </select>
          <textarea
            aria-label={tr('Detalles del reporte', 'Report details')}
            rows={2}
            required
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder={tr(
              'Describe brevemente el problema detectado...',
              'Briefly describe the issue you found...'
            )}
            className="w-full p-3 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-primary)]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="h-8 px-3.5 text-xs font-semibold rounded-lg bg-[var(--status-danger-bg)] text-white hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
            >
              {tr('Enviar reporte', 'Submit report')}
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="h-8 px-3 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {tr('Cancelar', 'Cancel')}
            </button>
          </div>
        </form>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)] tabular-nums">
            {tr('Reseñas verificadas', 'Verified reviews')} ({approvedReviews.length})
          </h2>
          <span className="text-xs text-[var(--text-muted)]">
            {approvedReviews.length > 10
              ? tr(
                  `Mostrando las 10 más recientes de ${approvedReviews.length}`,
                  `Showing the 10 most recent of ${approvedReviews.length}`
                )
              : tr('Ordenadas por fecha más reciente', 'Sorted by most recent')}
          </span>
        </div>

        {visibleReviews.length === 0 ? (
          <div className="bento-surface rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
            {tr(
              'Todavía no hay reseñas aprobadas. ¡Sé la primera persona en probar esta app!',
              'No approved reviews yet. Be the first to test this app!'
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {visibleReviews.map((sub) => (
              <ReviewCard key={sub.id} submission={sub} creatorId={app.creatorId} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
