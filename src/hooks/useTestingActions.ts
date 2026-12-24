import {useCallback, type Dispatch, type SetStateAction} from 'react';
import type {
  CampaignStatus,
  CreateAppInput,
  Profile,
  StoreState,
  SubmitTestInput,
} from '../types';
import type {TesteoYAAdapter} from '../services/adapter';
import {isSupabaseConfigured} from '../lib/supabaseClient';
import {createSupabaseAppCampaign, setSupabaseCampaignStatus} from '../lib/supabaseSync';
import {
  answerSupabaseClarification,
  approveSupabaseTest,
  cancelSupabaseReservation,
  openSupabaseDispute,
  requestSupabaseClarification,
  reserveSupabaseSlot,
  submitSupabaseTest,
} from '../lib/supabaseMutations';
import type {Translator} from '../i18n';
import type {ToastMessage} from './useAppUi';

interface TestingHookDeps {
  adapter: TesteoYAAdapter;
  store: StoreState;
  setStore: Dispatch<SetStateAction<StoreState>>;
  currentUser: Profile | null;
  refreshRemoteWorkspace: (
    userId: string,
    email: string,
    options?: {forcePublicRefresh?: boolean}
  ) => Promise<void>;
  navigate: (to: string) => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  tr: Translator;
}

export function useTestingActions({
  adapter,
  store,
  setStore,
  currentUser,
  refreshRemoteWorkspace,
  navigate,
  showToast,
  tr,
}: TestingHookDeps) {
  const publishApp = useCallback(
    async (input: CreateAppInput): Promise<string> => {
      if (!currentUser) {
        throw new Error(tr('Inicia sesión para publicar una app.', 'Sign in to publish an app.'));
      }

      if (isSupabaseConfigured()) {
        const createdApp = await createSupabaseAppCampaign(currentUser.id, input);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email, {forcePublicRefresh: true});

        showToast(
          tr(
            `Campaña "${createdApp.name}" publicada y guardada en el directorio.`,
            `Campaign "${createdApp.name}" published and saved to the directory.`
          ),
          'success'
        );
        return createdApp.slug;
      }

      const {next, slug} = adapter.createAppCampaign(store, currentUser.id, input);
      setStore(next);
      showToast(
        tr(
          `Campaña "${input.name.trim()}" publicada en el directorio.`,
          `Campaign "${input.name.trim()}" published to the directory.`
        ),
        'success'
      );
      return slug;
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, showToast, tr]
  );

  const reserveSlot = useCallback(
    async (appId: string): Promise<string> => {
      if (!currentUser) {
        navigate('/auth');
        throw new Error(tr('Inicia sesión para reservar una prueba.', 'Sign in to reserve a test.'));
      }

      if (isSupabaseConfigured()) {
        const submissionId = await reserveSupabaseSlot(appId);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email, {forcePublicRefresh: true});
        showToast(
          tr(
            'Cupo reservado por 60 minutos. Revisa "Mis Pruebas" para enviar tu evaluación.',
            'Slot reserved for 60 minutes. Open "My Tests" to submit your review.'
          ),
          'success'
        );
        return submissionId;
      }

      const {next, submissionId} = adapter.reserveSlot(store, appId, currentUser.id);
      setStore(next);
      showToast(
        tr(
          'Cupo reservado por 60 minutos. Revisa "Mis Pruebas" para enviar tu evaluación.',
          'Slot reserved for 60 minutes. Open "My Tests" to submit your review.'
        ),
        'success'
      );
      return submissionId;
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, navigate, showToast, tr]
  );

  const cancelReservation = useCallback(
    async (submissionId: string): Promise<void> => {
      if (!currentUser) return;

      if (isSupabaseConfigured()) {
        try {
          await cancelSupabaseReservation(submissionId);
          await refreshRemoteWorkspace(currentUser.id, currentUser.email, {
            forcePublicRefresh: true,
          });
          showToast(
            tr(
              'Reserva cancelada. El cupo volvió a quedar disponible.',
              'Reservation cancelled. The slot is available again.'
            )
          );
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
        return;
      }

      setStore(adapter.cancelReservation(store, submissionId, currentUser.id));
      showToast(
        tr(
          'Reserva cancelada. El cupo volvió a quedar disponible.',
          'Reservation cancelled. The slot is available again.'
        )
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, showToast, tr]
  );

  const submitTest = useCallback(
    async (submissionId: string, input: SubmitTestInput): Promise<void> => {
      if (!currentUser) return;

      if (isSupabaseConfigured()) {
        await submitSupabaseTest(currentUser.id, submissionId, input);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email);
        showToast(
          tr(
            'Prueba enviada. El creador tiene 48h para revisarla antes de la auto-aprobación.',
            'Test submitted. The creator has 48h to review before auto-approval.'
          ),
          'success'
        );
        return;
      }

      setStore(adapter.submitTest(store, submissionId, currentUser.id, input));
      showToast(
        tr(
          'Prueba enviada. El creador tiene 48h para revisarla antes de la auto-aprobación.',
          'Test submitted. The creator has 48h to review before auto-approval.'
        ),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, showToast, tr]
  );

  const approveTest = useCallback(
    async (submissionId: string): Promise<void> => {
      if (!currentUser) return;

      if (isSupabaseConfigured()) {
        try {
          await approveSupabaseTest(submissionId);
          await refreshRemoteWorkspace(currentUser.id, currentUser.email, {
            forcePublicRefresh: true,
          });
          showToast(
            tr(
              'Prueba aprobada y créditos liberados al tester.',
              'Test approved and credits released to the tester.'
            ),
            'success'
          );
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
        return;
      }

      setStore(adapter.approveSubmission(store, submissionId, {actorUserId: currentUser.id}));
      showToast(
        tr(
          'Prueba aprobada y créditos liberados al tester.',
          'Test approved and credits released to the tester.'
        ),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, showToast, tr]
  );

  const requestClarification = useCallback(
    async (submissionId: string, note: string): Promise<void> => {
      if (!currentUser) return;

      if (isSupabaseConfigured()) {
        await requestSupabaseClarification(submissionId, note);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email);
        showToast(
          tr(
            'Aclaración solicitada. El tester dispone de 24 horas adicionales.',
            'Clarification requested. The tester has 24 additional hours.'
          )
        );
        return;
      }

      setStore(adapter.requestClarification(store, submissionId, currentUser.id, note));
      showToast(
        tr(
          'Aclaración solicitada. El tester dispone de 24 horas adicionales.',
          'Clarification requested. The tester has 24 additional hours.'
        )
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, showToast, tr]
  );

  const answerClarification = useCallback(
    async (
      submissionId: string,
      responseText: string,
      updatedScreenshot?: {dataUrl: string; sizeBytes: number} | null
    ): Promise<void> => {
      if (!currentUser) return;

      if (isSupabaseConfigured()) {
        await answerSupabaseClarification(
          currentUser.id,
          submissionId,
          responseText,
          updatedScreenshot
        );
        await refreshRemoteWorkspace(currentUser.id, currentUser.email);
        showToast(
          tr('Aclaración enviada nuevamente al creador.', 'Clarification sent back to the creator.'),
          'success'
        );
        return;
      }

      setStore(
        adapter.answerClarification(
          store,
          submissionId,
          currentUser.id,
          responseText,
          updatedScreenshot
        )
      );
      showToast(
        tr('Aclaración enviada nuevamente al creador.', 'Clarification sent back to the creator.'),
        'success'
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, showToast, tr]
  );

  const openDispute = useCallback(
    async (submissionId: string, reason: string): Promise<void> => {
      if (!currentUser) return;

      if (isSupabaseConfigured()) {
        await openSupabaseDispute(submissionId, reason);
        await refreshRemoteWorkspace(currentUser.id, currentUser.email);
        showToast(
          tr(
            'Caso escalado a disputa. Moderación revisará la evidencia.',
            'Escalated to dispute. Moderation will review the evidence.'
          )
        );
        return;
      }

      setStore(adapter.openDispute(store, submissionId, currentUser.id, reason));
      showToast(
        tr(
          'Caso escalado a disputa. Moderación revisará la evidencia.',
          'Escalated to dispute. Moderation will review the evidence.'
        )
      );
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, showToast, tr]
  );

  const setCampaignStatus = useCallback(
    async (appId: string, status: CampaignStatus): Promise<number> => {
      if (!currentUser) return 0;

      if (isSupabaseConfigured()) {
        try {
          const refundedCredits = await setSupabaseCampaignStatus(appId, status);
          await refreshRemoteWorkspace(currentUser.id, currentUser.email, {
            forcePublicRefresh: true,
          });

          if (status === 'closed') {
            showToast(
              refundedCredits > 0
                ? tr(
                    `Campaña cerrada. Se reembolsaron +${refundedCredits} créditos de cupos libres.`,
                    `Campaign closed. Refunded +${refundedCredits} credits from open slots.`
                  )
                : tr(
                    'Campaña cerrada. Los cupos reservados o pendientes permanecen en custodia.',
                    'Campaign closed. Reserved or pending slots remain in escrow.'
                  ),
              'success'
            );
          } else if (status === 'paused') {
            showToast(tr('Campaña pausada temporalmente.', 'Campaign paused temporarily.'));
          } else if (status === 'active') {
            showToast(
              tr('Campaña reactivada en el directorio.', 'Campaign reactivated in the directory.'),
              'success'
            );
          }
          return refundedCredits;
        } catch (err) {
          showToast(
            (err as Error).message ||
              tr('No se pudo actualizar la campaña.', 'Could not update the campaign.'),
            'error'
          );
          return 0;
        }
      }

      const {next, refundedCredits} = adapter.setCampaignStatus(
        store,
        appId,
        currentUser.id,
        status,
        currentUser.systemRole === 'admin'
      );
      setStore(next);
      if (status === 'closed') {
        showToast(
          refundedCredits > 0
            ? tr(
                `Campaña cerrada. Se reembolsaron +${refundedCredits} créditos de cupos libres.`,
                `Campaign closed. Refunded +${refundedCredits} credits from open slots.`
              )
            : tr(
                'Campaña cerrada. Los cupos reservados o pendientes permanecen en custodia.',
                'Campaign closed. Reserved or pending slots remain in escrow.'
              ),
          'success'
        );
      } else if (status === 'paused') {
        showToast(tr('Campaña pausada temporalmente.', 'Campaign paused temporarily.'));
      } else if (status === 'active') {
        showToast(
          tr('Campaña reactivada en el directorio.', 'Campaign reactivated in the directory.'),
          'success'
        );
      }
      return refundedCredits;
    },
    [adapter, store, setStore, currentUser, refreshRemoteWorkspace, showToast, tr]
  );

  return {
    publishApp,
    reserveSlot,
    cancelReservation,
    submitTest,
    approveTest,
    requestClarification,
    answerClarification,
    openDispute,
    setCampaignStatus,
  };
}
