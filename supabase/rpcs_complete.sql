-- ============================================================================
-- TesteoYA — 11 RPCs faltantes (Flujo de pruebas, Comunidad/Swaps y Admin)
-- Ejecutar en una pestaña nueva del SQL Editor de Supabase (idempotente).
-- No borra ni sobrescribe tablas ni datos existentes.
-- ============================================================================

-- 0. Tabla de auditoría admin (idempotente, por si no existe aún)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id TEXT NOT NULL,
  summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "audit_logs_admin_only" ON public.admin_audit_logs;
CREATE POLICY "audit_logs_admin_only" ON public.admin_audit_logs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 1. CANCELAR RESERVA DE PRUEBA
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_cancel_test_reservation(p_submission_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida.';
  END IF;

  SELECT * INTO v_sub
  FROM public.test_submissions
  WHERE id = p_submission_id
  FOR UPDATE;

  IF NOT FOUND OR v_sub.tester_id <> v_uid OR v_sub.status <> 'reserved' THEN
    RAISE EXCEPTION 'No se pudo cancelar la reserva.';
  END IF;

  IF v_sub.is_swap_test THEN
    RAISE EXCEPTION 'Las reservas de intercambio 1 a 1 no se pueden cancelar manualmente.';
  END IF;

  -- Al borrar la reserva abierta se preserva UNIQUE(app_id, tester_id) para que pueda reservar en el futuro
  DELETE FROM public.test_submissions WHERE id = p_submission_id;

  UPDATE public.apps
     SET slots_reserved = GREATEST(slots_reserved - 1, 0),
         updated_at = now()
   WHERE id = v_sub.app_id;
END;
$$;

-- ============================================================================
-- 2. SOLICITAR ACLARACIÓN (Creador -> Tester, 1 vez, ventana 24h)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_request_clarification(
  p_submission_id UUID,
  p_note TEXT
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
  v_note TEXT := trim(COALESCE(p_note, ''));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida.';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Prueba no encontrada.';
  END IF;

  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id;
  IF NOT FOUND OR v_app.creator_id <> v_uid THEN
    RAISE EXCEPTION 'Sin permisos para solicitar aclaración.';
  END IF;
  IF v_sub.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Solo aplica a pruebas pendientes de revisión.';
  END IF;
  IF v_sub.clarification_used THEN
    RAISE EXCEPTION 'Solo puedes solicitar aclaración 1 vez por prueba.';
  END IF;
  IF char_length(v_note) < 10 OR char_length(v_note) > 600 THEN
    RAISE EXCEPTION 'Indica qué necesitas aclarar (entre 10 y 600 caracteres).';
  END IF;

  UPDATE public.test_submissions
     SET status = 'clarification_requested',
         clarification_used = TRUE,
         clarification_note = v_note,
         clarification_deadline_at = now() + INTERVAL '24 hours',
         updated_at = now()
   WHERE id = p_submission_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_path)
  VALUES (
    v_sub.tester_id,
    'clarification_requested',
    'Aclaración solicitada en ' || v_app.name,
    'El creador solicitó una aclaración. Tienes 24h extra para responder.',
    '/my-tests'
  );
END;
$$;

-- ============================================================================
-- 3. RESPONDER ACLARACIÓN (Tester -> Creador, nueva ventana 48h)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_answer_clarification(
  p_submission_id UUID,
  p_response TEXT,
  p_screenshot_path TEXT DEFAULT NULL,
  p_screenshot_size_bytes INTEGER DEFAULT NULL
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
  v_resp TEXT := trim(COALESCE(p_response, ''));
  v_path TEXT := NULLIF(trim(COALESCE(p_screenshot_path, '')), '');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida.';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND OR v_sub.tester_id <> v_uid OR v_sub.status <> 'clarification_requested' THEN
    RAISE EXCEPTION 'No hay solicitud de aclaración abierta.';
  END IF;
  IF char_length(v_resp) < 15 OR char_length(v_resp) > 1000 THEN
    RAISE EXCEPTION 'La aclaración requiere entre 15 y 1000 caracteres.';
  END IF;

  IF v_path IS NOT NULL THEN
    IF v_path NOT LIKE (v_uid::text || '/%') THEN
      RAISE EXCEPTION 'Ruta de captura inválida.';
    END IF;
    IF p_screenshot_size_bytes IS NULL OR p_screenshot_size_bytes <= 0 OR p_screenshot_size_bytes > 105000 THEN
      RAISE EXCEPTION 'La captura debe pesar como máximo 105 KB.';
    END IF;
  END IF;

  UPDATE public.test_submissions
     SET status = 'pending_review',
         clarification_response = v_resp,
         review_deadline_at = now() + INTERVAL '48 hours',
         screenshot_path = COALESCE(v_path, screenshot_path),
         screenshot_size_bytes = COALESCE(p_screenshot_size_bytes, screenshot_size_bytes),
         updated_at = now()
   WHERE id = p_submission_id;

  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id;
  IF FOUND THEN
    INSERT INTO public.notifications (user_id, type, title, body, link_path)
    VALUES (
      v_app.creator_id,
      'new_test_received',
      'Aclaración respondida en ' || v_app.name,
      'El tester respondió tu solicitud. Puedes aprobar o abrir disputa.',
      '/my-apps'
    );
  END IF;
END;
$$;

-- ============================================================================
-- 4. ABRIR DISPUTA (Creador o Tester)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_open_dispute(
  p_submission_id UUID,
  p_reason TEXT
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
  v_reason TEXT := trim(COALESCE(p_reason, ''));
  v_other UUID;
  v_link TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida.';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Prueba no encontrada.';
  END IF;
  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id;
  IF NOT FOUND OR (v_app.creator_id <> v_uid AND v_sub.tester_id <> v_uid) THEN
    RAISE EXCEPTION 'Sin permisos para abrir disputa.';
  END IF;
  IF v_sub.status NOT IN ('pending_review', 'clarification_requested') THEN
    RAISE EXCEPTION 'Esta prueba no puede disputarse en su estado actual.';
  END IF;
  IF char_length(v_reason) < 15 OR char_length(v_reason) > 600 THEN
    RAISE EXCEPTION 'Indica el motivo de la disputa (entre 15 y 600 caracteres).';
  END IF;

  UPDATE public.test_submissions
     SET status = 'disputed',
         dispute_reason = v_reason,
         updated_at = now()
   WHERE id = p_submission_id;

  IF v_uid = v_app.creator_id THEN
    v_other := v_sub.tester_id;
    v_link := '/my-tests';
  ELSE
    v_other := v_app.creator_id;
    v_link := '/my-apps';
  END IF;

  INSERT INTO public.notifications (user_id, type, title, body, link_path)
  VALUES (
    v_other,
    'dispute_opened',
    'Prueba en disputa (' || v_app.name || ')',
    'El caso pasó a revisión de moderación. Los créditos permanecen en custodia.',
    v_link
  );
END;
$$;

-- ============================================================================
-- 5. VOTO "ÚTIL" ATÓMICO (Sin autovoto, actualiza helpful_count)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_toggle_helpful_vote(p_submission_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_exists BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida.';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND OR v_sub.status <> 'approved' THEN
    RAISE EXCEPTION 'Solo puedes votar reseñas aprobadas.';
  END IF;
  IF v_sub.tester_id = v_uid THEN
    RAISE EXCEPTION 'No puedes votar tu propia reseña.';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.review_helpful_votes
    WHERE submission_id = p_submission_id AND voter_id = v_uid
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.review_helpful_votes
     WHERE submission_id = p_submission_id AND voter_id = v_uid;
    UPDATE public.test_submissions
       SET helpful_count = GREATEST(helpful_count - 1, 0)
     WHERE id = p_submission_id;
    RETURN FALSE;
  ELSE
    INSERT INTO public.review_helpful_votes (submission_id, voter_id)
    VALUES (p_submission_id, v_uid);
    UPDATE public.test_submissions
       SET helpful_count = helpful_count + 1
     WHERE id = p_submission_id;
    RETURN TRUE;
  END IF;
END;
$$;

-- ============================================================================
-- 6. CREAR PUBLICACIÓN EN COMUNIDAD (swap_1on1, call_for_testers, poll)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_create_community_post(
  p_kind public.community_post_kind,
  p_app_id UUID DEFAULT NULL,
  p_note TEXT DEFAULT NULL,
  p_question TEXT DEFAULT NULL,
  p_poll_options JSONB DEFAULT NULL
)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_app public.apps%ROWTYPE;
  v_note TEXT := trim(COALESCE(p_note, ''));
  v_q TEXT := trim(COALESCE(p_question, ''));
  v_post_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND OR v_profile.is_suspended THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida o no existe.';
  END IF;

  IF p_kind NOT IN ('swap_1on1', 'call_for_testers', 'poll') THEN
    RAISE EXCEPTION 'Tipo de publicación no permitido.';
  END IF;

  IF p_kind = 'swap_1on1' THEN
    IF v_profile.swap_blocked_until IS NOT NULL AND v_profile.swap_blocked_until > now() THEN
      RAISE EXCEPTION 'Tus intercambios 1 a 1 están bloqueados temporalmente por incumplimiento previo.';
    END IF;
    SELECT * INTO v_app FROM public.apps WHERE id = p_app_id AND creator_id = v_uid AND status <> 'removed';
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Elige una aplicación propia válida.';
    END IF;
    IF char_length(v_note) < 8 OR char_length(v_note) > 100 THEN
      RAISE EXCEPTION 'La nota debe tener entre 8 y 100 caracteres.';
    END IF;

    PERFORM public.rpc_consume_community_quota('swap_1on1');

    INSERT INTO public.community_posts (kind, author_id, app_id, note, swap_status)
    VALUES ('swap_1on1', v_uid, p_app_id, v_note, 'open')
    RETURNING id INTO v_post_id;

    RETURN v_post_id;
  END IF;

  IF p_kind = 'call_for_testers' THEN
    SELECT * INTO v_app FROM public.apps WHERE id = p_app_id AND creator_id = v_uid AND status = 'active';
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Selecciona una app propia activa.';
    END IF;
    IF (v_app.slots_total - v_app.slots_reserved - v_app.slots_completed) <= 0 THEN
      RAISE EXCEPTION 'Tu app no tiene cupos libres para promocionar.';
    END IF;
    IF char_length(v_note) < 8 OR char_length(v_note) > 100 THEN
      RAISE EXCEPTION 'El mensaje debe tener entre 8 y 100 caracteres.';
    END IF;

    PERFORM public.rpc_consume_community_quota('call_for_testers');

    INSERT INTO public.community_posts (kind, author_id, app_id, note)
    VALUES ('call_for_testers', v_uid, p_app_id, v_note)
    RETURNING id INTO v_post_id;

    RETURN v_post_id;
  END IF;

  -- p_kind = 'poll'
  IF char_length(v_q) < 8 OR char_length(v_q) > 120 THEN
    RAISE EXCEPTION 'La pregunta debe tener entre 8 y 120 caracteres.';
  END IF;
  IF p_poll_options IS NULL OR jsonb_typeof(p_poll_options) <> 'array'
     OR jsonb_array_length(p_poll_options) < 2 OR jsonb_array_length(p_poll_options) > 3 THEN
    RAISE EXCEPTION 'La encuesta debe tener entre 2 y 3 opciones.';
  END IF;

  PERFORM public.rpc_consume_community_quota('poll');

  INSERT INTO public.community_posts (kind, author_id, question, poll_options, closes_at)
  VALUES ('poll', v_uid, v_q, p_poll_options, now() + INTERVAL '72 hours')
  RETURNING id INTO v_post_id;

  RETURN v_post_id;
END;
$$;

-- ============================================================================
-- 7. ACEPTAR INTERCAMBIO 1 A 1 (Crea 2 reservas mutuas de 48h a 0 cr)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_accept_swap(
  p_post_id UUID,
  p_offered_app_id UUID
)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_post public.community_posts%ROWTYPE;
  v_acceptor public.profiles%ROWTYPE;
  v_proposer public.profiles%ROWTYPE;
  v_app_a public.apps%ROWTYPE;
  v_app_b public.apps%ROWTYPE;
  v_deadline TIMESTAMPTZ := now() + INTERVAL '48 hours';
  v_match_id UUID := gen_random_uuid();
  v_sub_a_to_b UUID;
  v_sub_b_to_a UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida.';
  END IF;

  SELECT * INTO v_post FROM public.community_posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND OR v_post.kind <> 'swap_1on1' OR v_post.swap_status <> 'open' OR v_post.app_id IS NULL THEN
    RAISE EXCEPTION 'Este intercambio ya fue emparejado o no está disponible.';
  END IF;
  IF v_post.author_id = v_uid THEN
    RAISE EXCEPTION 'No puedes aceptar tu propio intercambio.';
  END IF;

  SELECT * INTO v_acceptor FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_proposer FROM public.profiles WHERE id = v_post.author_id;
  IF NOT FOUND OR v_acceptor.id IS NULL OR v_acceptor.is_suspended THEN
    RAISE EXCEPTION 'Perfil no disponible.';
  END IF;
  IF v_acceptor.swap_blocked_until IS NOT NULL AND v_acceptor.swap_blocked_until > now() THEN
    RAISE EXCEPTION 'Tus intercambios están bloqueados temporalmente por incumplimiento previo.';
  END IF;

  SELECT * INTO v_app_a FROM public.apps WHERE id = v_post.app_id AND status <> 'removed';
  SELECT * INTO v_app_b FROM public.apps WHERE id = p_offered_app_id AND creator_id = v_uid AND status <> 'removed';
  IF v_app_a.id IS NULL OR v_app_b.id IS NULL THEN
    RAISE EXCEPTION 'Debes ofrecer al menos 1 app propia válida.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.test_submissions WHERE app_id = v_app_a.id AND tester_id = v_uid)
     OR EXISTS (SELECT 1 FROM public.test_submissions WHERE app_id = v_app_b.id AND tester_id = v_proposer.id) THEN
    RAISE EXCEPTION 'Alguno de los dos ya probó la app del otro anteriormente (regla de prueba única).';
  END IF;

  INSERT INTO public.test_submissions (app_id, tester_id, status, reward_locked, is_swap_test, swap_match_id, reservation_expires_at)
  VALUES (v_app_b.id, v_proposer.id, 'reserved', 0, TRUE, v_match_id, v_deadline)
  RETURNING id INTO v_sub_a_to_b;

  INSERT INTO public.test_submissions (app_id, tester_id, status, reward_locked, is_swap_test, swap_match_id, reservation_expires_at)
  VALUES (v_app_a.id, v_uid, 'reserved', 0, TRUE, v_match_id, v_deadline)
  RETURNING id INTO v_sub_b_to_a;

  INSERT INTO public.swap_matches (
    id, post_id, user_a_id, app_a_id, submission_a_to_b_id,
    user_b_id, app_b_id, submission_b_to_a_id, deadline_at, status
  )
  VALUES (
    v_match_id, p_post_id, v_proposer.id, v_app_a.id, v_sub_a_to_b,
    v_uid, v_app_b.id, v_sub_b_to_a, v_deadline, 'active'
  );

  UPDATE public.community_posts
     SET swap_status = 'matched',
         matched_with_user_id = v_uid,
         matched_app_id = v_app_b.id
   WHERE id = p_post_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_path)
  VALUES (
    v_proposer.id,
    'swap_matched',
    'Intercambio emparejado con @' || v_acceptor.handle,
    'Se crearon 2 reservas mutuas de 48h a 0 cr entre ' || v_app_a.name || ' y ' || v_app_b.name || '.',
    '/my-tests'
  );

  RETURN v_match_id;
END;
$$;

-- ============================================================================
-- 8. VOTAR ENCUESTA EN COMUNIDAD (1 voto por usuario)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_vote_poll(
  p_post_id UUID,
  p_option_id TEXT
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_post public.community_posts%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida.';
  END IF;

  SELECT * INTO v_post FROM public.community_posts WHERE id = p_post_id AND kind = 'poll';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Encuesta no encontrada.';
  END IF;
  IF v_post.closes_at IS NOT NULL AND v_post.closes_at <= now() THEN
    RAISE EXCEPTION 'Esta encuesta ya cerró.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(COALESCE(v_post.poll_options, '[]'::jsonb)) elem
    WHERE elem->>'id' = p_option_id
  ) THEN
    RAISE EXCEPTION 'Opción de encuesta inválida.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.community_poll_votes WHERE post_id = p_post_id AND voter_id = v_uid) THEN
    RAISE EXCEPTION 'Solo se permite 1 voto por encuesta.';
  END IF;

  INSERT INTO public.community_poll_votes (post_id, voter_id, option_id)
  VALUES (p_post_id, v_uid, p_option_id);
END;
$$;

-- ============================================================================
-- 9. ADMIN: RESOLVER DISPUTA (Liberar al tester o reembolsar al creador)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_admin_resolve_dispute(
  p_submission_id UUID,
  p_release_to_tester BOOLEAN,
  p_note TEXT DEFAULT ''
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
  v_note TEXT := trim(COALESCE(p_note, ''));
  v_new_bal INTEGER;
  v_avg NUMERIC(3,2);
  v_cnt INTEGER;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acceso restringido a administradores.';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND OR v_sub.status <> 'disputed' THEN
    RAISE EXCEPTION 'Disputa no encontrada o ya resuelta.';
  END IF;
  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aplicación asociada no encontrada.';
  END IF;

  IF p_release_to_tester THEN
    UPDATE public.test_submissions
       SET status = 'approved',
           resolved_at = now(),
           updated_at = now()
     WHERE id = p_submission_id;

    IF NOT v_sub.is_swap_test AND v_sub.reward_locked > 0 THEN
      UPDATE public.profiles
         SET credits_in_escrow = GREATEST(credits_in_escrow - v_sub.reward_locked, 0),
             updated_at = now()
       WHERE id = v_app.creator_id;

      UPDATE public.profiles
         SET credits_balance = credits_balance + v_sub.reward_locked,
             approved_tests_count = approved_tests_count + 1,
             xp_points = xp_points + 15,
             updated_at = now()
       WHERE id = v_sub.tester_id
      RETURNING credits_balance INTO v_new_bal;

      INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, ref_app_id, ref_submission_id, note)
      VALUES (
        v_sub.tester_id, v_sub.reward_locked, v_new_bal, 'test_reward_payout',
        v_app.id, v_sub.id,
        COALESCE(NULLIF(v_note, ''), 'Disputa resuelta a favor del tester en ' || v_app.name)
      );
    ELSE
      UPDATE public.profiles
         SET approved_tests_count = approved_tests_count + 1,
             xp_points = xp_points + 15,
             updated_at = now()
       WHERE id = v_sub.tester_id;
    END IF;

    SELECT COALESCE(ROUND(AVG(overall_score), 2), 0.00), count(*)::int
      INTO v_avg, v_cnt
    FROM public.test_submissions
    WHERE app_id = v_app.id AND status = 'approved';

    UPDATE public.apps
       SET slots_reserved = CASE WHEN v_sub.is_swap_test THEN slots_reserved ELSE GREATEST(slots_reserved - 1, 0) END,
           slots_completed = CASE WHEN v_sub.is_swap_test THEN slots_completed ELSE slots_completed + 1 END,
           avg_rating = v_avg,
           approved_reviews_count = v_cnt,
           updated_at = now()
     WHERE id = v_app.id;

    INSERT INTO public.notifications (user_id, type, title, body, link_path)
    VALUES (
      v_sub.tester_id, 'dispute_resolved',
      'Disputa resuelta a tu favor (' || v_app.name || ')',
      COALESCE(NULLIF(v_note, ''), 'Se liberaron los créditos en custodia a tu cuenta.'),
      '/my-tests'
    );
  ELSE
    UPDATE public.test_submissions
       SET status = 'rejected',
           resolved_at = now(),
           updated_at = now()
     WHERE id = p_submission_id;

    IF NOT v_sub.is_swap_test AND v_sub.reward_locked > 0 THEN
      UPDATE public.profiles
         SET credits_balance = credits_balance + v_sub.reward_locked,
             credits_in_escrow = GREATEST(credits_in_escrow - v_sub.reward_locked, 0),
             updated_at = now()
       WHERE id = v_app.creator_id
      RETURNING credits_balance INTO v_new_bal;

      INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, ref_app_id, ref_submission_id, note)
      VALUES (
        v_app.creator_id, v_sub.reward_locked, v_new_bal, 'dispute_refund',
        v_app.id, v_sub.id,
        COALESCE(NULLIF(v_note, ''), 'Disputa resuelta a favor del creador en ' || v_app.name)
      );
    END IF;

    UPDATE public.apps
       SET slots_reserved = CASE WHEN v_sub.is_swap_test THEN slots_reserved ELSE GREATEST(slots_reserved - 1, 0) END,
           updated_at = now()
     WHERE id = v_app.id;

    INSERT INTO public.notifications (user_id, type, title, body, link_path)
    VALUES
      (
        v_sub.tester_id, 'dispute_resolved',
        'Disputa resuelta (' || v_app.name || ')',
        COALESCE(NULLIF(v_note, ''), 'La prueba fue rechazada tras revisión de moderación.'),
        '/my-tests'
      ),
      (
        v_app.creator_id, 'dispute_resolved',
        'Reembolso de disputa (+' || v_sub.reward_locked::text || ' cr)',
        'Se devolvieron +' || v_sub.reward_locked::text || ' cr de ' || v_app.name || ' a tu saldo disponible.',
        '/my-apps'
      );
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, summary)
  VALUES (
    v_uid,
    CASE WHEN p_release_to_tester THEN 'resolve_dispute_release' ELSE 'resolve_dispute_refund' END,
    'test_submissions',
    p_submission_id::text,
    COALESCE(NULLIF(v_note, ''), CASE WHEN p_release_to_tester THEN 'Disputa liberada al tester' ELSE 'Disputa reembolsada al creador' END)
  );
END;
$$;

-- ============================================================================
-- 10. ADMIN: RESOLVER REPORTE
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_admin_resolve_report(
  p_report_id UUID,
  p_status TEXT,
  p_note TEXT DEFAULT '',
  p_pause_target_app BOOLEAN DEFAULT FALSE
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_rep public.reports%ROWTYPE;
  v_note TEXT := trim(COALESCE(p_note, ''));
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acceso restringido a administradores.';
  END IF;
  IF p_status NOT IN ('resolved_valid', 'resolved_dismissed') THEN
    RAISE EXCEPTION 'Estado de resolución inválido.';
  END IF;

  SELECT * INTO v_rep FROM public.reports WHERE id = p_report_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reporte no encontrado.';
  END IF;

  UPDATE public.reports
     SET status = p_status::public.report_status,
         resolved_by = v_uid,
         resolution_note = NULLIF(v_note, ''),
         resolved_at = now()
   WHERE id = p_report_id;

  IF p_pause_target_app AND v_rep.target_app_id IS NOT NULL THEN
    UPDATE public.apps
       SET status = 'paused',
           updated_at = now()
     WHERE id = v_rep.target_app_id AND status = 'active';
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, summary)
  VALUES (
    v_uid,
    'resolve_report_' || p_status,
    'reports',
    p_report_id::text,
    COALESCE(NULLIF(v_note, ''), 'Reporte marcado como ' || p_status)
  );
END;
$$;

-- ============================================================================
-- 11. ADMIN: SUSPENDER / REACTIVAR USUARIO
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rpc_admin_toggle_suspend_user(p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_target public.profiles%ROWTYPE;
  v_next BOOLEAN;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acceso restringido a administradores.';
  END IF;
  IF p_user_id = v_uid THEN
    RAISE EXCEPTION 'No puedes suspender tu propia cuenta de administrador.';
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado.';
  END IF;
  IF v_target.system_role = 'admin' THEN
    RAISE EXCEPTION 'No se puede suspender a otro administrador desde esta acción.';
  END IF;

  v_next := NOT v_target.is_suspended;

  UPDATE public.profiles
     SET is_suspended = v_next,
         updated_at = now()
   WHERE id = p_user_id;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, summary)
  VALUES (
    v_uid,
    CASE WHEN v_next THEN 'suspend_user' ELSE 'unsuspend_user' END,
    'profiles',
    p_user_id::text,
    CASE WHEN v_next THEN 'Usuario suspendido @' || v_target.handle::text ELSE 'Usuario reactivado @' || v_target.handle::text END
  );

  RETURN v_next;
END;
$$;

-- ============================================================================
-- PERMISOS ESTRICTOS (Solo usuarios autenticados) + RELOAD SCHEMA CACHE
-- ============================================================================
REVOKE EXECUTE ON FUNCTION public.rpc_cancel_test_reservation(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_cancel_test_reservation(UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_request_clarification(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_request_clarification(UUID, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_answer_clarification(UUID, TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_answer_clarification(UUID, TEXT, TEXT, INTEGER) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_open_dispute(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_open_dispute(UUID, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_toggle_helpful_vote(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_toggle_helpful_vote(UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_create_community_post(public.community_post_kind, UUID, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_create_community_post(public.community_post_kind, UUID, TEXT, TEXT, JSONB) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_accept_swap(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_accept_swap(UUID, UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_vote_poll(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_vote_poll(UUID, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_admin_resolve_dispute(UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_admin_resolve_dispute(UUID, BOOLEAN, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_admin_resolve_report(UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_admin_resolve_report(UUID, TEXT, TEXT, BOOLEAN) TO authenticated;

-- 12. rpc_admin_delete_submission (Admin: elimina reseña, limpia ledger/XP/créditos, borra captura y libera UNIQUE)
CREATE OR REPLACE FUNCTION public.rpc_admin_delete_submission(p_submission_id UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app_creator_id UUID;
  v_screenshot_path TEXT;
  v_tester_ledger_delta INTEGER := 0;
  v_approved_count INTEGER;
  v_avg NUMERIC(3,2);
  v_reserved_count INTEGER;
  v_tester_approved INTEGER;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Solo administradores';
  END IF;

  SELECT * INTO v_sub
  FROM public.test_submissions
  WHERE id = p_submission_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reseña no encontrada.';
  END IF;

  SELECT creator_id INTO v_app_creator_id
  FROM public.apps
  WHERE id = v_sub.app_id;

  v_screenshot_path := v_sub.screenshot_path;

  -- Sumar y eliminar movimientos de ledger vinculados a esta prueba antes de borrarla
  SELECT COALESCE(SUM(delta), 0)::int
    INTO v_tester_ledger_delta
    FROM public.credit_ledger
   WHERE ref_submission_id = p_submission_id
     AND user_id = v_sub.tester_id;

  DELETE FROM public.credit_ledger
  WHERE ref_submission_id = p_submission_id;

  DELETE FROM public.test_submissions
  WHERE id = p_submission_id;

  -- Si estaba aprobada y liberó escrow al tester, restituir el escrow al creador para el cupo reabierto
  IF v_sub.status = 'approved' AND NOT v_sub.is_swap_test AND v_sub.reward_locked > 0 AND v_app_creator_id IS NOT NULL THEN
    UPDATE public.profiles
       SET credits_in_escrow = credits_in_escrow + v_sub.reward_locked,
           updated_at = now()
     WHERE id = v_app_creator_id;
  END IF;

  -- Recalcular métricas y cupos de la campaña para que pueda volver a reservarse
  SELECT
    COUNT(*) FILTER (WHERE status = 'approved'),
    COALESCE(ROUND(AVG(overall_score) FILTER (WHERE status = 'approved'), 2), 0.00),
    COUNT(*) FILTER (WHERE status IN ('reserved', 'pending_review', 'clarification_requested', 'disputed'))
  INTO v_approved_count, v_avg, v_reserved_count
  FROM public.test_submissions
  WHERE app_id = v_sub.app_id;

  UPDATE public.apps
     SET approved_reviews_count = v_approved_count,
         avg_rating = v_avg,
         slots_completed = v_approved_count,
         slots_reserved = v_reserved_count,
         status = CASE
           WHEN status = 'closed' AND (v_reserved_count + v_approved_count) < slots_total THEN 'active'
           ELSE status
         END,
         updated_at = now()
   WHERE id = v_sub.app_id;

  -- Recalcular contador, créditos, XP y bono de primera prueba del tester
  SELECT COUNT(*) INTO v_tester_approved
  FROM public.test_submissions
  WHERE tester_id = v_sub.tester_id AND status = 'approved';

  UPDATE public.profiles
     SET approved_tests_count = v_tester_approved,
         credits_balance = GREATEST(credits_balance - v_tester_ledger_delta, 0),
         xp_points = CASE
           WHEN v_sub.status = 'approved' THEN GREATEST(xp_points - 30, 0)
           ELSE xp_points
         END,
         welcome_first_test_claimed = CASE
           WHEN v_tester_approved = 0 THEN FALSE
           ELSE welcome_first_test_claimed
         END,
         updated_at = now()
   WHERE id = v_sub.tester_id;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, summary)
  VALUES (
    v_uid,
    'submission_deleted',
    'test_submissions',
    p_submission_id,
    'Reseña eliminada por admin (ledger, XP, créditos y cupo revertidos)'
  );

  RETURN v_screenshot_path;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rpc_admin_toggle_suspend_user(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_admin_toggle_suspend_user(UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.rpc_admin_delete_submission(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_admin_delete_submission(UUID) TO authenticated;

NOTIFY pgrst, 'reload schema';
