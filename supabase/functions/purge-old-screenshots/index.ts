/**
 * TesteoYA — Supabase Edge Function (o Vercel Cron) para auto-borrado de capturas >30 días.
 * Ejecutar diariamente a las 03:00 UTC con SUPABASE_SERVICE_ROLE_KEY en entorno de servidor.
 * Conserva intactas las capturas en estado 'disputed'.
 */

// deno-lint-ignore-file no-explicit-any
import {createClient} from '@supabase/supabase-js';

function timingSafeMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function verifyCronAuthorization(authHeader: string | null): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || !authHeader) return false;
  return timingSafeMatch(authHeader, `Bearer ${cronSecret}`);
}

export async function purgeArchivedScreenshots() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  }

  const supabase = createClient(url, serviceKey);
  const cutoffIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const {data: targets, error} = await supabase
    .from('test_submissions')
    .select('id, screenshot_path')
    .eq('status', 'approved')
    .eq('screenshot_archived', false)
    .not('screenshot_path', 'is', null)
    .lte('resolved_at', cutoffIso)
    .limit(100);

  if (error) throw error;
  if (!targets || targets.length === 0) return {purged: 0};

  const paths = targets.map((t: any) => t.screenshot_path).filter(Boolean);
  if (paths.length > 0) {
    const {error: removeError} = await supabase.storage
      .from('test-screenshots')
      .remove(paths);
    if (removeError) throw removeError;
  }

  const ids = targets.map((t: any) => t.id);
  const {error: updateError} = await supabase
    .from('test_submissions')
    .update({
      screenshot_path: null,
      screenshot_archived: true,
      screenshot_deleted_at: new Date().toISOString(),
    })
    .in('id', ids);

  if (updateError) throw updateError;
  return {purged: ids.length};
}
