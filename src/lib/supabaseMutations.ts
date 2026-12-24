import type {ReportReason, SubmitTestInput, WeeklyChestTier} from '../types';
import {getSupabaseClient} from './supabaseClient';
import {invalidatePublicSnapshotCache, uploadTestScreenshotToSupabase} from './supabaseSync';

function requireClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('La base de datos no está disponible en este momento.');
  }
  return client;
}

export async function reserveSupabaseSlot(appId: string): Promise<string> {
  const client = requireClient();
  const {data, error} = await client.rpc('rpc_reserve_test_slot', {p_app_id: appId});
  if (error || !data) {
    throw new Error(error?.message || 'No se pudo reservar el cupo.');
  }
  invalidatePublicSnapshotCache();
  return String(data);
}

export async function cancelSupabaseReservation(submissionId: string): Promise<void> {
  const client = requireClient();
  const {error} = await client.rpc('rpc_cancel_test_reservation', {
    p_submission_id: submissionId,
  });
  if (error) throw new Error(error.message);
  invalidatePublicSnapshotCache();
}

export async function submitSupabaseTest(
  userId: string,
  submissionId: string,
  input: SubmitTestInput
): Promise<void> {
  const client = requireClient();
  const uploaded = await uploadTestScreenshotToSupabase(
    userId,
    submissionId,
    input.screenshotDataUrl
  );

  const {data, error} = await client.rpc('rpc_submit_test_review', {
    p_submission_id: submissionId,
    p_score_ux: input.scoreUx,
    p_score_utility: input.scoreUtility,
    p_score_stability: input.scoreStability,
    p_first_impression: input.firstImpression.trim(),
    p_what_worked: input.whatWorked.trim(),
    p_bugs_improvements: input.bugsImprovements.trim(),
    p_screenshot_path: uploaded.path,
    p_screenshot_size_bytes: uploaded.sizeBytes,
  });
  if (error) throw new Error(error.message);

  // Limpia del bucket las capturas aprobadas anteriores archivadas por la RPC (máx. 1 captura reciente por tester)
  const archivedPaths = Array.isArray(data)
    ? data.filter((p): p is string => typeof p === 'string' && p.length > 0)
    : [];
  if (archivedPaths.length > 0) {
    try {
      await client.storage.from('test-screenshots').remove(archivedPaths);
    } catch {
      // No interrumpir el flujo si el borrado diferido falla por red
    }
  }
}

export async function approveSupabaseTest(submissionId: string): Promise<void> {
  const client = requireClient();
  const {error} = await client.rpc('rpc_approve_test_submission', {
    p_submission_id: submissionId,
    p_is_auto: false,
  });
  if (error) throw new Error(error.message);
  invalidatePublicSnapshotCache();
}

export async function requestSupabaseClarification(
  submissionId: string,
  note: string
): Promise<void> {
  const client = requireClient();
  const {error} = await client.rpc('rpc_request_clarification', {
    p_submission_id: submissionId,
    p_note: note.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function answerSupabaseClarification(
  userId: string,
  submissionId: string,
  responseText: string,
  updatedScreenshot?: {dataUrl: string; sizeBytes: number} | null
): Promise<void> {
  const client = requireClient();
  let screenshotPath: string | null = null;
  let screenshotSize: number | null = null;

  if (updatedScreenshot?.dataUrl) {
    const uploaded = await uploadTestScreenshotToSupabase(
      userId,
      submissionId,
      updatedScreenshot.dataUrl
    );
    screenshotPath = uploaded.path;
    screenshotSize = uploaded.sizeBytes;
  }

  const {error} = await client.rpc('rpc_answer_clarification', {
    p_submission_id: submissionId,
    p_response: responseText.trim(),
    p_screenshot_path: screenshotPath,
    p_screenshot_size_bytes: screenshotSize,
  });
  if (error) throw new Error(error.message);
}

export async function openSupabaseDispute(submissionId: string, reason: string): Promise<void> {
  const client = requireClient();
  const {error} = await client.rpc('rpc_open_dispute', {
    p_submission_id: submissionId,
    p_reason: reason.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function claimSupabaseWeeklyChest(
  tier: WeeklyChestTier
): Promise<{credits: number; xp: number}> {
  const client = requireClient();
  const {data, error} = await client.rpc('rpc_claim_weekly_chest', {p_tier: tier});
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  invalidatePublicSnapshotCache();
  return {
    credits: Number(row?.credits_added ?? 0),
    xp: Number(row?.xp_added ?? 0),
  };
}

export async function toggleSupabaseHelpfulVote(submissionId: string): Promise<boolean> {
  const client = requireClient();
  const {data, error} = await client.rpc('rpc_toggle_helpful_vote', {
    p_submission_id: submissionId,
  });
  if (error) throw new Error(error.message);
  invalidatePublicSnapshotCache();
  return Boolean(data);
}

export interface InsertedCommentRow {
  id: string;
  submissionId: string;
  authorId: string;
  parentId: string | null;
  body: string;
  createdAt: string;
}

export async function addSupabaseComment(
  submissionId: string,
  authorId: string,
  body: string,
  parentId: string | null = null
): Promise<InsertedCommentRow> {
  const client = requireClient();
  const cleanBody = body.trim();
  if (cleanBody.length < 2 || cleanBody.length > 1000) {
    throw new Error('El comentario debe tener entre 2 y 1000 caracteres.');
  }
  const {data, error} = await client
    .from('review_comments')
    .insert({
      submission_id: submissionId,
      author_id: authorId,
      parent_id: parentId,
      body: cleanBody,
    })
    .select('id, submission_id, author_id, parent_id, body, created_at')
    .single();
  if (error || !data) throw new Error(error?.message || 'No se pudo publicar el comentario.');
  return {
    id: String(data.id),
    submissionId: String(data.submission_id),
    authorId: String(data.author_id),
    parentId: typeof data.parent_id === 'string' ? data.parent_id : null,
    body: String(data.body),
    createdAt: typeof data.created_at === 'string' ? data.created_at : new Date().toISOString(),
  };
}

export async function createSupabaseSwapPost(appId: string, note: string): Promise<string> {
  const client = requireClient();
  const {data, error} = await client.rpc('rpc_create_community_post', {
    p_kind: 'swap_1on1',
    p_app_id: appId,
    p_note: note.trim(),
  });
  if (error || !data) throw new Error(error?.message || 'No se pudo publicar el intercambio.');
  return String(data);
}

export async function createSupabaseCallPost(appId: string, note: string): Promise<string> {
  const client = requireClient();
  const {data, error} = await client.rpc('rpc_create_community_post', {
    p_kind: 'call_for_testers',
    p_app_id: appId,
    p_note: note.trim(),
  });
  if (error || !data) throw new Error(error?.message || 'No se pudo publicar la convocatoria.');
  return String(data);
}

export async function createSupabasePollPost(
  question: string,
  options: string[]
): Promise<string> {
  const client = requireClient();
  const cleanOptions = options
    .map((o) => o.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((label, idx) => ({id: `opt-${idx + 1}`, label}));

  const {data, error} = await client.rpc('rpc_create_community_post', {
    p_kind: 'poll',
    p_question: question.trim(),
    p_poll_options: cleanOptions,
  });
  if (error || !data) throw new Error(error?.message || 'No se pudo publicar la encuesta.');
  return String(data);
}

export async function acceptSupabaseSwap(postId: string, offeredAppId: string): Promise<string> {
  const client = requireClient();
  const {data, error} = await client.rpc('rpc_accept_swap', {
    p_post_id: postId,
    p_offered_app_id: offeredAppId,
  });
  if (error || !data) throw new Error(error?.message || 'No se pudo emparejar el intercambio.');
  return String(data);
}

export async function voteSupabasePoll(postId: string, optionId: string): Promise<void> {
  const client = requireClient();
  const {error} = await client.rpc('rpc_vote_poll', {
    p_post_id: postId,
    p_option_id: optionId,
  });
  if (error) throw new Error(error.message);
}

export async function createSupabaseReport(
  reporterId: string,
  targetAppId: string | null,
  targetSubmissionId: string | null,
  reason: ReportReason,
  details: string
): Promise<void> {
  const client = requireClient();
  const {error} = await client.from('reports').insert({
    reporter_id: reporterId,
    target_app_id: targetAppId,
    target_submission_id: targetSubmissionId,
    reason,
    details: details.trim().slice(0, 500) || null,
  });
  if (error) throw new Error(error.message);
}

export async function markSupabaseNotificationRead(notificationId: string): Promise<void> {
  const client = requireClient();
  const {error} = await client
    .from('notifications')
    .update({is_read: true})
    .eq('id', notificationId);
  if (error) throw new Error(error.message);
}

export async function markAllSupabaseNotificationsRead(userId: string): Promise<void> {
  const client = requireClient();
  const {error} = await client
    .from('notifications')
    .update({is_read: true})
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw new Error(error.message);
}

export async function adminResolveSupabaseDispute(
  submissionId: string,
  releaseToTester: boolean,
  note: string
): Promise<void> {
  const client = requireClient();
  const {error} = await client.rpc('rpc_admin_resolve_dispute', {
    p_submission_id: submissionId,
    p_release_to_tester: releaseToTester,
    p_note: note.trim(),
  });
  if (error) throw new Error(error.message);
  invalidatePublicSnapshotCache();
}

export async function adminResolveSupabaseReport(
  reportId: string,
  status: 'resolved_valid' | 'resolved_dismissed',
  note: string,
  pauseTargetApp: boolean
): Promise<void> {
  const client = requireClient();
  const {error} = await client.rpc('rpc_admin_resolve_report', {
    p_report_id: reportId,
    p_status: status,
    p_note: note.trim(),
    p_pause_target_app: pauseTargetApp,
  });
  if (error) throw new Error(error.message);
  if (pauseTargetApp) invalidatePublicSnapshotCache();
}

export async function adminToggleSupabaseSuspendUser(userId: string): Promise<boolean> {
  const client = requireClient();
  const {data, error} = await client.rpc('rpc_admin_toggle_suspend_user', {
    p_user_id: userId,
  });
  if (error) throw new Error(error.message);
  invalidatePublicSnapshotCache();
  return Boolean(data);
}

export async function adminDeleteSupabaseSubmission(submissionId: string): Promise<void> {
  const client = requireClient();
  const {data, error} = await client.rpc('rpc_admin_delete_submission', {
    p_submission_id: submissionId,
  });
  if (error) throw new Error(error.message);

  if (typeof data === 'string' && data.length > 0) {
    try {
      await client.storage.from('test-screenshots').remove([data]);
    } catch {
      // No interrumpir si la imagen ya no existía en el bucket
    }
  }
  invalidatePublicSnapshotCache();
}
