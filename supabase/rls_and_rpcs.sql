-- ============================================================================
-- TesteoYA v2 — Funciones RPC Atómicas (Escrow, Doble Candado, XP, Swaps, Podio)
-- Ejecutar después de supabase/schema.sql en el SQL Editor de Supabase.
-- ============================================================================

-- 1) Completar perfil + rol admin automático para dgcontrerasb@gmail.com (+5 cr miembros)
CREATE OR REPLACE FUNCTION public.rpc_complete_onboarding(
  p_handle TEXT,
  p_primary_role public.user_primary_role,
  p_bio TEXT,
  p_social_url TEXT,
  p_avatar_config JSONB
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_is_admin BOOLEAN := FALSE;
  v_start_credits INTEGER := 5;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF p_avatar_config IS NULL OR jsonb_typeof(p_avatar_config) <> 'object' OR octet_length(p_avatar_config::text) > 2048 THEN
    RAISE EXCEPTION 'Configuración de avatar inválida';
  END IF;
  SELECT lower(email) INTO v_email FROM auth.users WHERE id = v_uid;
  v_is_admin := (v_email = 'dgcontrerasb@gmail.com');
  v_start_credits := CASE WHEN v_is_admin THEN 0 ELSE 5 END;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid) THEN
    INSERT INTO public.profiles (
      id, handle, primary_role, system_role, bio, social_url, avatar_config,
      credits_balance, xp_points, welcome_profile_claimed, welcome_first_test_claimed
    ) VALUES (
      v_uid, p_handle, p_primary_role,
      CASE WHEN v_is_admin THEN 'admin'::public.system_role ELSE 'member'::public.system_role END,
      p_bio, p_social_url, p_avatar_config,
      v_start_credits, 10, TRUE, v_is_admin
    );

    IF NOT v_is_admin THEN
      INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, note)
      VALUES (
        v_uid, v_start_credits, v_start_credits, 'welcome_profile',
        'Bono de bienvenida (+5 cr) al completar perfil y avatar SVG'
      );
    END IF;
  ELSE
    UPDATE public.profiles
       SET handle = p_handle,
           primary_role = p_primary_role,
           system_role = CASE WHEN v_is_admin THEN 'admin'::public.system_role ELSE system_role END,
           welcome_first_test_claimed = CASE WHEN v_is_admin THEN TRUE ELSE welcome_first_test_claimed END,
           bio = p_bio,
           social_url = p_social_url,
           avatar_config = p_avatar_config,
           updated_at = now()
     WHERE id = v_uid;
  END IF;
END;
$$;

-- Promoción idempotente para cuenta admin ya registrada con dgcontrerasb@gmail.com
UPDATE public.profiles p
   SET system_role = 'admin'::public.system_role,
       welcome_first_test_claimed = TRUE,
       updated_at = now()
  FROM auth.users u
 WHERE p.id = u.id
   AND lower(u.email) = 'dgcontrerasb@gmail.com';

-- 2) Crear campaña con doble candado (approved_tests_count >= 1, excepto admin) y créditos ilimitados para admin
CREATE OR REPLACE FUNCTION public.rpc_create_app_campaign(
  p_name TEXT, p_tagline TEXT, p_target_url TEXT, p_logo_url TEXT,
  p_category public.app_category, p_platforms TEXT[], p_stage public.app_stage,
  p_base_reward SMALLINT, p_bonus_reward SMALLINT, p_slots_total INTEGER,
  p_demo_notes TEXT DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_total_cost INTEGER;
  v_app_id UUID;
  v_email TEXT;
  v_is_admin BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF p_base_reward NOT IN (5, 8, 10) OR p_bonus_reward < 0 OR p_bonus_reward > 50 OR p_slots_total < 1 OR p_slots_total > 200 THEN
    RAISE EXCEPTION 'Parámetros de campaña fuera de rango';
  END IF;
  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND OR v_profile.is_suspended THEN RAISE EXCEPTION 'Cuenta no habilitada'; END IF;
  SELECT lower(email) INTO v_email FROM auth.users WHERE id = v_uid;
  v_is_admin := (v_profile.system_role = 'admin' OR v_email = 'dgcontrerasb@gmail.com');

  IF v_is_admin AND v_profile.system_role <> 'admin' THEN
    UPDATE public.profiles SET system_role = 'admin'::public.system_role, welcome_first_test_claimed = TRUE, updated_at = now() WHERE id = v_uid;
  END IF;

  IF v_profile.approved_tests_count < 1 AND NOT v_is_admin THEN
    RAISE EXCEPTION 'Debes completar y aprobar al menos 1 prueba real antes de publicar tu primera app';
  END IF;

  v_total_cost := (p_base_reward + p_bonus_reward) * p_slots_total;
  IF NOT v_is_admin AND v_profile.credits_balance < v_total_cost THEN
    RAISE EXCEPTION 'Créditos insuficientes para cubrir los cupos solicitados';
  END IF;

  IF NOT v_is_admin THEN
    UPDATE public.profiles
       SET credits_balance = credits_balance - v_total_cost,
           credits_in_escrow = credits_in_escrow + v_total_cost, updated_at = now()
     WHERE id = v_uid;
  END IF;

  INSERT INTO public.apps (
    creator_id, slug, name, tagline, target_url, logo_url,
    category, platforms, stage, base_reward, bonus_reward, slots_total, demo_notes
  ) VALUES (
    v_uid,
    lower(regexp_replace(p_name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(gen_random_uuid()::text, 1, 6),
    p_name, p_tagline, p_target_url, p_logo_url,
    p_category, p_platforms, p_stage, p_base_reward, p_bonus_reward, p_slots_total, p_demo_notes
  ) RETURNING id INTO v_app_id;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, ref_app_id, note)
  VALUES (
    v_uid,
    CASE WHEN v_is_admin THEN 0 ELSE -v_total_cost END,
    CASE WHEN v_is_admin THEN v_profile.credits_balance ELSE v_profile.credits_balance - v_total_cost END,
    'campaign_escrow_lock',
    v_app_id,
    CASE WHEN v_is_admin
      THEN 'Campaña publicada con créditos ilimitados (Admin) · ' || p_slots_total || ' cupos'
      ELSE 'Escrow retenido para ' || p_slots_total || ' cupos'
    END
  );

  RETURN v_app_id;
END;
$$;

-- 3) Reservar cupo (60m) respetando UNIQUE(app_id, tester_id) y anti-granja 7 días
CREATE OR REPLACE FUNCTION public.rpc_reserve_test_slot(p_app_id UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_app public.apps%ROWTYPE;
  v_sub_id UUID;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida';
  END IF;

  SELECT * INTO v_app FROM public.apps WHERE id = p_app_id FOR UPDATE;
  IF NOT FOUND OR v_app.status <> 'active' THEN RAISE EXCEPTION 'Campaña no disponible'; END IF;
  IF v_app.creator_id = v_uid THEN RAISE EXCEPTION 'No puedes probar tu propia aplicación'; END IF;
  IF (v_app.slots_total - v_app.slots_reserved - v_app.slots_completed) <= 0 THEN
    RAISE EXCEPTION 'No quedan cupos disponibles';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.test_submissions ts JOIN public.apps a ON a.id = ts.app_id
    WHERE ts.created_at >= now() - interval '7 days'
      AND ts.status <> 'rejected' AND ts.is_swap_test = FALSE
      AND ts.tester_id = v_app.creator_id AND a.creator_id = v_uid
  ) THEN
    RAISE EXCEPTION 'Límite anti-abuso: este creador ya probó una app tuya en los últimos 7 días. Usa un Swap 1 a 1 para intercambiar pruebas.';
  END IF;

  UPDATE public.apps SET slots_reserved = slots_reserved + 1, updated_at = now() WHERE id = p_app_id;
  INSERT INTO public.test_submissions (app_id, tester_id, reward_locked, reservation_expires_at)
  VALUES (p_app_id, v_uid, v_app.reward_per_test, now() + interval '60 minutes')
  RETURNING id INTO v_sub_id;

  RETURN v_sub_id;
END;
$$;

-- 4) Aprobación atómica (manual o auto-48h) + bono +10 1ra prueba + 30 XP + política 1 captura por app
DROP FUNCTION IF EXISTS public.rpc_approve_test_submission(UUID, BOOLEAN);
CREATE OR REPLACE FUNCTION public.rpc_approve_test_submission(
  p_submission_id UUID, p_is_auto BOOLEAN DEFAULT FALSE
) RETURNS TEXT[] LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
  v_tester public.profiles%ROWTYPE;
  v_bonus INTEGER := 0;
  v_archived_paths TEXT[] := ARRAY[]::TEXT[];
BEGIN
  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Prueba no encontrada'; END IF;
  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id FOR UPDATE;

  -- Never allow browser callers (authenticated/anon) to bypass authorization using p_is_auto = true.
  IF p_is_auto THEN
    IF current_setting('role', true) IN ('authenticated', 'anon') THEN
      RAISE EXCEPTION 'La auto-aprobación solo puede ejecutarse desde el servidor';
    END IF;
    IF v_sub.review_deadline_at IS NULL OR v_sub.review_deadline_at > now() THEN
      RAISE EXCEPTION 'Aún no se cumple el plazo de 48h para auto-aprobación';
    END IF;
  ELSIF auth.uid() IS NULL OR (v_app.creator_id <> auth.uid() AND NOT public.is_admin()) THEN
    RAISE EXCEPTION 'Sin permisos para aprobar esta prueba';
  END IF;
  IF v_sub.status NOT IN ('pending_review', 'clarification_requested', 'disputed') THEN
    RAISE EXCEPTION 'Estado no válido para aprobación';
  END IF;

  IF NOT v_sub.is_swap_test AND v_sub.reward_locked > 0 THEN
    UPDATE public.profiles SET credits_in_escrow = GREATEST(credits_in_escrow - v_sub.reward_locked, 0) WHERE id = v_app.creator_id;
  END IF;

  SELECT * INTO v_tester FROM public.profiles WHERE id = v_sub.tester_id FOR UPDATE;
  IF NOT v_tester.welcome_first_test_claimed THEN v_bonus := 10; END IF;

  UPDATE public.profiles
     SET credits_balance = credits_balance + v_sub.reward_locked + v_bonus,
         approved_tests_count = approved_tests_count + 1,
         xp_points = xp_points + 30,
         welcome_first_test_claimed = TRUE,
         updated_at = now()
   WHERE id = v_sub.tester_id;

  UPDATE public.test_submissions SET status = 'approved', resolved_at = now(), updated_at = now() WHERE id = p_submission_id;

  -- Política de almacenamiento: conserva como máximo 1 captura aprobada (la más reciente) por app.
  SELECT COALESCE(array_agg(screenshot_path), ARRAY[]::TEXT[])
    INTO v_archived_paths
    FROM public.test_submissions
   WHERE app_id = v_app.id
     AND id <> p_submission_id
     AND status = 'approved'
     AND screenshot_path IS NOT NULL;

  IF array_length(v_archived_paths, 1) > 0 THEN
    UPDATE public.test_submissions
       SET screenshot_path = NULL,
           screenshot_archived = TRUE,
           screenshot_deleted_at = now(),
           updated_at = now()
     WHERE app_id = v_app.id
       AND id <> p_submission_id
       AND status = 'approved'
       AND screenshot_path = ANY(v_archived_paths);
  END IF;

  UPDATE public.apps
     SET slots_reserved = CASE WHEN v_sub.is_swap_test THEN slots_reserved ELSE GREATEST(slots_reserved - 1, 0) END,
         slots_completed = CASE WHEN v_sub.is_swap_test THEN slots_completed ELSE slots_completed + 1 END,
         approved_reviews_count = approved_reviews_count + 1,
         avg_rating = (SELECT COALESCE(ROUND(AVG(overall_score), 2), 0) FROM public.test_submissions WHERE app_id = v_app.id AND status = 'approved'),
         updated_at = now()
   WHERE id = v_app.id;

  IF v_sub.reward_locked > 0 THEN
    INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, ref_app_id, ref_submission_id, note)
    VALUES (v_sub.tester_id, v_sub.reward_locked, v_tester.credits_balance + v_sub.reward_locked, 'test_reward_payout', v_app.id, v_sub.id,
      CASE WHEN p_is_auto THEN 'Auto-aprobación automática 48h' ELSE 'Prueba aprobada por el creador' END);
  END IF;

  IF v_bonus > 0 THEN
    INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, ref_submission_id, note)
    VALUES (v_sub.tester_id, v_bonus, v_tester.credits_balance + v_sub.reward_locked + v_bonus, 'welcome_first_test', v_sub.id, 'Bono de bienvenida (+10 cr) y desbloqueo de publicación');
  END IF;

  RETURN v_archived_paths;
END;
$$;

-- 5) Pausar / Cerrar campaña con reembolso exacto de cupos libres (excepto admin con créditos ilimitados)
CREATE OR REPLACE FUNCTION public.rpc_set_campaign_status(
  p_app_id UUID, p_target_status public.campaign_status
) RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_app public.apps%ROWTYPE;
  v_free_slots INTEGER;
  v_refund INTEGER := 0;
  v_new_balance INTEGER;
  v_creator_is_admin BOOLEAN := FALSE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  SELECT * INTO v_app FROM public.apps WHERE id = p_app_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Campaña no encontrada'; END IF;
  IF v_app.creator_id <> auth.uid() AND NOT public.is_admin() THEN RAISE EXCEPTION 'No autorizado'; END IF;

  IF p_target_status = 'closed' THEN
    SELECT (system_role = 'admin') INTO v_creator_is_admin FROM public.profiles WHERE id = v_app.creator_id;
    v_free_slots := GREATEST(v_app.slots_total - v_app.slots_reserved - v_app.slots_completed, 0);
    v_refund := CASE WHEN v_creator_is_admin THEN 0 ELSE v_free_slots * v_app.reward_per_test END;
    UPDATE public.apps SET status = 'closed', slots_total = slots_reserved + slots_completed, updated_at = now() WHERE id = p_app_id;

    IF v_refund > 0 THEN
      UPDATE public.profiles SET credits_balance = credits_balance + v_refund, credits_in_escrow = GREATEST(credits_in_escrow - v_refund, 0)
       WHERE id = v_app.creator_id RETURNING credits_balance INTO v_new_balance;
      INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, ref_app_id, note)
      VALUES (v_app.creator_id, v_refund, v_new_balance, 'campaign_escrow_refund', p_app_id, 'Reembolso de ' || v_free_slots || ' cupos libres');
    END IF;
  ELSE
    UPDATE public.apps SET status = p_target_status, updated_at = now() WHERE id = p_app_id;
  END IF;
  RETURN v_refund;
END;
$$;

-- 6) Snapshot lunes 00:00 UTC de la Liga Semanal + medallas Top 3
CREATE OR REPLACE FUNCTION public.cron_snapshot_weekly_league()
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_prev_week DATE := (date_trunc('week', now() AT TIME ZONE 'UTC') - interval '7 days')::date;
BEGIN
  UPDATE public.profiles SET weekly_rank_badge = NULL WHERE weekly_rank_badge IS NOT NULL;
  WITH ranked AS (
    SELECT tester_id,
           count(*)::int AS approved_tests,
           COALESCE(sum(helpful_count), 0)::int AS helpful_votes,
           ROW_NUMBER() OVER (ORDER BY (count(*) * 10 + COALESCE(sum(helpful_count), 0) * 3) DESC) AS rn
    FROM public.test_submissions
    WHERE status = 'approved'
      AND resolved_at >= v_prev_week::timestamptz
      AND resolved_at < (v_prev_week + 7)::timestamptz
    GROUP BY tester_id
  )
  INSERT INTO public.weekly_leaderboard_snapshots (week_start_utc, user_id, approved_tests, helpful_votes, rank_position)
  SELECT v_prev_week, tester_id, approved_tests, helpful_votes, rn FROM ranked
  ON CONFLICT (week_start_utc, user_id) DO NOTHING;

  UPDATE public.profiles p
     SET weekly_rank_badge = s.rank_position
    FROM public.weekly_leaderboard_snapshots s
   WHERE s.week_start_utc = v_prev_week AND s.rank_position <= 3 AND p.id = s.user_id;
END;
$$;

-- Permisos mínimos (principio de menor privilegio)
REVOKE EXECUTE ON FUNCTION public.rpc_complete_onboarding(TEXT, public.user_primary_role, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_complete_onboarding(TEXT, public.user_primary_role, TEXT, TEXT, JSONB) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_create_app_campaign(TEXT, TEXT, TEXT, TEXT, public.app_category, TEXT[], public.app_stage, SMALLINT, SMALLINT, INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_create_app_campaign(TEXT, TEXT, TEXT, TEXT, public.app_category, TEXT[], public.app_stage, SMALLINT, SMALLINT, INTEGER, TEXT) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_reserve_test_slot(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_reserve_test_slot(UUID) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_approve_test_submission(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_approve_test_submission(UUID, BOOLEAN) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_set_campaign_status(UUID, public.campaign_status) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_set_campaign_status(UUID, public.campaign_status) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.cron_snapshot_weekly_league() FROM PUBLIC, anon, authenticated;
