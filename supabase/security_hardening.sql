-- ============================================================================
-- TesteoYA — Refuerzo de Seguridad, Privacidad y Consumo Mínimo (100% Idempotente)
-- Ejecutar después de supabase/schema.sql y supabase/rls_and_rpcs.sql.
-- Incluye:
--   1) Registro de auditoría (admin_audit_logs) + triggers automáticos
--   2) Límites de frecuencia en BD sin escrituras de limpieza en caliente
--   3) Vista pública segura (public_profiles) + RLS privado en profiles
--   4) Validación estricta de URLs públicas HTTPS en SQL (apps y profiles)
--   5) Bucket de Storage 'test-screenshots' restringido a WebP <= 105 KB
--   6) Auto-aprobación real de 48h + escalado de aclaraciones vencidas (pg_cron)
--   7) Acreditación atómica e idempotente para pagos verificados (service_role)
-- ============================================================================

-- 1. AUDITORÍA DE ACCIONES ADMINISTRATIVAS Y CRÉDITOS
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (char_length(action) BETWEEN 3 AND 80),
  target_table TEXT NOT NULL,
  target_id TEXT,
  summary TEXT NOT NULL CHECK (char_length(summary) <= 400),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.admin_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor
  ON public.admin_audit_logs (actor_id, created_at DESC);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_logs_admin_read" ON public.admin_audit_logs;
CREATE POLICY "audit_logs_admin_read"
  ON public.admin_audit_logs
  FOR SELECT
  USING (public.is_admin());

-- Nadie desde el cliente puede insertar, editar ni borrar registros de auditoría
DROP POLICY IF EXISTS "audit_logs_no_client_write" ON public.admin_audit_logs;

-- Trigger automático: registra suspensiones y cambios de rol en profiles
CREATE OR REPLACE FUNCTION public.trg_audit_profile_security_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_suspended IS DISTINCT FROM OLD.is_suspended THEN
    INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, summary, metadata)
    VALUES (
      auth.uid(),
      CASE WHEN NEW.is_suspended THEN 'user_suspended' ELSE 'user_unsuspended' END,
      'profiles',
      NEW.id::text,
      CASE WHEN NEW.is_suspended
        THEN 'Cuenta suspendida: @' || NEW.handle::text
        ELSE 'Suspensión levantada: @' || NEW.handle::text
      END,
      jsonb_build_object('previous', OLD.is_suspended, 'next', NEW.is_suspended)
    );
  END IF;

  IF NEW.system_role IS DISTINCT FROM OLD.system_role THEN
    INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, summary, metadata)
    VALUES (
      auth.uid(),
      'user_role_changed',
      'profiles',
      NEW.id::text,
      'Cambio de rol en @' || NEW.handle::text || ': ' || OLD.system_role::text || ' -> ' || NEW.system_role::text,
      jsonb_build_object('previous', OLD.system_role, 'next', NEW.system_role)
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_profile_security_changes ON public.profiles;
CREATE TRIGGER audit_profile_security_changes
  AFTER UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_audit_profile_security_changes();

-- Trigger automático: registra resolución de reportes
CREATE OR REPLACE FUNCTION public.trg_audit_report_resolution()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('resolved_valid', 'resolved_dismissed') THEN
    INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, summary, metadata)
    VALUES (
      COALESCE(NEW.resolved_by, auth.uid()),
      'report_resolved',
      'reports',
      NEW.id::text,
      'Reporte marcado como ' || NEW.status::text,
      jsonb_build_object('reason', NEW.reason, 'note', COALESCE(NEW.resolution_note, ''))
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_report_resolution ON public.reports;
CREATE TRIGGER audit_report_resolution
  AFTER UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_audit_report_resolution();

-- 2. LÍMITES DE FRECUENCIA EN BASE DE DATOS (ANTI-SPAM SIN LIMPIEZA EN CALIENTE)
CREATE TABLE IF NOT EXISTS public.action_rate_limits (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_key TEXT NOT NULL CHECK (char_length(action_key) BETWEEN 2 AND 40),
  window_start TIMESTAMPTZ NOT NULL,
  hits INTEGER NOT NULL DEFAULT 1 CHECK (hits >= 1),
  PRIMARY KEY (user_id, action_key, window_start)
);

ALTER TABLE public.action_rate_limits ENABLE ROW LEVEL SECURITY;

-- Solo accesible a través de la función SECURITY DEFINER
DROP POLICY IF EXISTS "rate_limits_deny_all" ON public.action_rate_limits;

CREATE OR REPLACE FUNCTION public.rpc_check_rate_limit(
  p_action_key TEXT,
  p_max_hits INTEGER DEFAULT 10,
  p_window_seconds INTEGER DEFAULT 60
) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_window TIMESTAMPTZ;
  v_hits INTEGER;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida';
  END IF;
  IF p_max_hits < 1 OR p_max_hits > 100 OR p_window_seconds < 10 OR p_window_seconds > 86400 THEN
    RAISE EXCEPTION 'Parámetros de límite inválidos';
  END IF;

  v_window := to_timestamp(floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds);

  INSERT INTO public.action_rate_limits (user_id, action_key, window_start, hits)
  VALUES (v_uid, left(trim(p_action_key), 40), v_window, 1)
  ON CONFLICT (user_id, action_key, window_start)
  DO UPDATE SET hits = public.action_rate_limits.hits + 1
  RETURNING hits INTO v_hits;

  -- Nota de consumo mínimo: la purga de ventanas >24h se ejecuta solo en el cron nocturno.
  RETURN v_hits <= p_max_hits;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rpc_check_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_check_rate_limit(TEXT, INTEGER, INTEGER) TO authenticated;

-- 3. TABLA PÚBLICA SEGURA DE PERFILES (SIN SECURITY DEFINER VIEW) + AISLAMIENTO DE DATOS PRIVADOS
-- Reemplaza la vista por una tabla sincronizada por trigger con RLS de solo lectura pública.
-- Resuelve la alerta "Security Definer View" del Security Advisor de Supabase y oculta
-- créditos, escrow, rol de sistema, suspensiones y bloqueos a otros usuarios.
DROP VIEW IF EXISTS public.public_profiles;

CREATE TABLE IF NOT EXISTS public.public_profiles (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  handle CITEXT UNIQUE NOT NULL,
  primary_role public.user_primary_role NOT NULL DEFAULT 'both',
  bio TEXT,
  social_url TEXT,
  avatar_config JSONB NOT NULL,
  approved_tests_count INTEGER NOT NULL DEFAULT 0,
  xp_points INTEGER NOT NULL DEFAULT 0,
  weekly_rank_badge SMALLINT CHECK (weekly_rank_badge IN (1, 2, 3)),
  is_verified_tester BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_public_profiles_xp
  ON public.public_profiles (xp_points DESC);

ALTER TABLE public.public_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_profiles_read_all" ON public.public_profiles;
CREATE POLICY "public_profiles_read_all"
  ON public.public_profiles
  FOR SELECT
  USING (TRUE);

-- Solo lectura pública; ninguna escritura directa desde anon ni authenticated
REVOKE ALL ON public.public_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- Trigger SECURITY DEFINER que mantiene public_profiles sincronizada automáticamente
CREATE OR REPLACE FUNCTION public.trg_sync_public_profiles()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.public_profiles WHERE id = OLD.id;
    RETURN OLD;
  END IF;

  IF NEW.is_suspended THEN
    DELETE FROM public.public_profiles WHERE id = NEW.id;
    RETURN NEW;
  END IF;

  INSERT INTO public.public_profiles (
    id, handle, primary_role, bio, social_url, avatar_config,
    approved_tests_count, xp_points, weekly_rank_badge, is_verified_tester, created_at
  ) VALUES (
    NEW.id, NEW.handle, NEW.primary_role, NEW.bio, NEW.social_url, NEW.avatar_config,
    NEW.approved_tests_count, NEW.xp_points, NEW.weekly_rank_badge, NEW.is_verified_tester, NEW.created_at
  )
  ON CONFLICT (id) DO UPDATE
    SET handle = EXCLUDED.handle,
        primary_role = EXCLUDED.primary_role,
        bio = EXCLUDED.bio,
        social_url = EXCLUDED.social_url,
        avatar_config = EXCLUDED.avatar_config,
        approved_tests_count = EXCLUDED.approved_tests_count,
        xp_points = EXCLUDED.xp_points,
        weekly_rank_badge = EXCLUDED.weekly_rank_badge,
        is_verified_tester = EXCLUDED.is_verified_tester;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_public_profiles ON public.profiles;
CREATE TRIGGER sync_public_profiles
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_sync_public_profiles();

-- Sincronización inicial idempotente de perfiles activos existentes
INSERT INTO public.public_profiles (
  id, handle, primary_role, bio, social_url, avatar_config,
  approved_tests_count, xp_points, weekly_rank_badge, is_verified_tester, created_at
)
SELECT
  id, handle, primary_role, bio, social_url, avatar_config,
  approved_tests_count, xp_points, weekly_rank_badge, is_verified_tester, created_at
FROM public.profiles
WHERE is_suspended = FALSE
ON CONFLICT (id) DO UPDATE
  SET handle = EXCLUDED.handle,
      primary_role = EXCLUDED.primary_role,
      bio = EXCLUDED.bio,
      social_url = EXCLUDED.social_url,
      avatar_config = EXCLUDED.avatar_config,
      approved_tests_count = EXCLUDED.approved_tests_count,
      xp_points = EXCLUDED.xp_points,
      weekly_rank_badge = EXCLUDED.weekly_rank_badge,
      is_verified_tester = EXCLUDED.is_verified_tester;

DELETE FROM public.public_profiles pp
USING public.profiles p
WHERE pp.id = p.id AND p.is_suspended = TRUE;

-- Restringe lectura directa de la tabla completa profiles al propio dueño o admin
DROP POLICY IF EXISTS "profiles_read_all" ON public.profiles;
DROP POLICY IF EXISTS "profiles_read_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_read_own_or_admin"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

-- Índice ligero para el ordenamiento del listado público de perfiles por XP
CREATE INDEX IF NOT EXISTS idx_profiles_public_xp
  ON public.profiles (xp_points DESC)
  WHERE is_suspended = FALSE;

-- 4. VALIDACIÓN ESTRICTA DE ENLACES PÚBLICOS HTTPS EN SQL
CREATE OR REPLACE FUNCTION public.is_safe_public_https_url(raw_url TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v_clean TEXT;
  v_authority TEXT;
  v_host TEXT;
BEGIN
  IF raw_url IS NULL THEN
    RETURN TRUE;
  END IF;
  v_clean := trim(raw_url);
  IF v_clean = '' OR v_clean !~* '^https://' OR v_clean ~ '\s' THEN
    RETURN FALSE;
  END IF;

  v_authority := split_part(regexp_replace(v_clean, '^https://', '', 'i'), '/', 1);
  -- Bloquea credenciales incrustadas (usuario:clave@dominio)
  IF v_authority LIKE '%@%' THEN
    RETURN FALSE;
  END IF;

  v_host := lower(rtrim(split_part(v_authority, ':', 1), '.'));
  IF v_host = '' OR position('.' IN v_host) = 0 THEN
    RETURN FALSE;
  END IF;

  -- Bloquea hosts locales y rangos de red privada
  IF v_host ~ '^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|10\.\d+\.\d+\.\d+|169\.254\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|\[?::1\]?|\[?fe80:.*\]?|\[?fc[0-9a-f]{2}:.*\]?|\[?fd[0-9a-f]{2}:.*\]?)$'
     OR v_host LIKE '%.local'
     OR v_host LIKE '%.internal' THEN
    RETURN FALSE;
  END IF;

  RETURN TRUE;
END;
$$;

DO $$ BEGIN
  ALTER TABLE public.apps
    ADD CONSTRAINT chk_apps_target_url_public_https
    CHECK (public.is_safe_public_https_url(target_url)) NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.apps
    ADD CONSTRAINT chk_apps_logo_url_public_https
    CHECK (logo_url IS NULL OR public.is_safe_public_https_url(logo_url)) NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.profiles
    ADD CONSTRAINT chk_profiles_social_url_public_https
    CHECK (social_url IS NULL OR public.is_safe_public_https_url(social_url)) NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Valida filas existentes de forma segura (sin romper si alguna fila legacy requiere limpieza)
DO $$ BEGIN
  ALTER TABLE public.apps VALIDATE CONSTRAINT chk_apps_target_url_public_https;
EXCEPTION WHEN check_violation THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.apps VALIDATE CONSTRAINT chk_apps_logo_url_public_https;
EXCEPTION WHEN check_violation THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.profiles VALIDATE CONSTRAINT chk_profiles_social_url_public_https;
EXCEPTION WHEN check_violation THEN NULL; END $$;

-- 5. STORAGE SEGURO PARA CAPTURAS WEBP (máx. 105 KB, solo image/webp, carpeta por usuario)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('test-screenshots', 'test-screenshots', FALSE, 105000, ARRAY['image/webp'])
ON CONFLICT (id) DO UPDATE
  SET public = FALSE,
      file_size_limit = 105000,
      allowed_mime_types = ARRAY['image/webp'];

DROP POLICY IF EXISTS "screenshots_owner_upload" ON storage.objects;
CREATE POLICY "screenshots_owner_upload"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'test-screenshots'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND lower(storage.extension(name)) = 'webp'
  );

DROP POLICY IF EXISTS "screenshots_owner_or_admin_read" ON storage.objects;
CREATE POLICY "screenshots_owner_or_admin_read"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'test-screenshots'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
      OR EXISTS (
        SELECT 1
          FROM public.test_submissions ts
          JOIN public.apps a ON a.id = ts.app_id
         WHERE ts.screenshot_path = name
           AND (ts.status = 'approved' OR a.creator_id = auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "screenshots_owner_delete" ON storage.objects;
CREATE POLICY "screenshots_owner_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'test-screenshots'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- 6. PROCESO REAL DE AUTO-APROBACIÓN 48H Y ESCALADO DE ACLARACIONES (pg_cron)
CREATE OR REPLACE FUNCTION public.cron_process_48h_deadlines()
RETURNS TABLE(escalated_count INTEGER, approved_count INTEGER)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_escalated INTEGER := 0;
  v_approved INTEGER := 0;
  v_sub RECORD;
BEGIN
  -- 1) Aclaraciones sin respuesta tras 24h pasan a disputa para revisión de moderación
  UPDATE public.test_submissions
     SET status = 'disputed',
         updated_at = now()
   WHERE status = 'clarification_requested'
     AND clarification_deadline_at IS NOT NULL
     AND clarification_deadline_at <= now();
  GET DIAGNOSTICS v_escalated = ROW_COUNT;

  -- 2) Pruebas pendientes tras 48h se auto-aprueban en lotes acotados (máx. 50 por corrida)
  FOR v_sub IN
    SELECT id
      FROM public.test_submissions
     WHERE status = 'pending_review'
       AND review_deadline_at IS NOT NULL
       AND review_deadline_at <= now()
     ORDER BY review_deadline_at ASC
     LIMIT 50
  LOOP
    BEGIN
      PERFORM public.rpc_approve_test_submission(v_sub.id, TRUE);
      v_approved := v_approved + 1;
    EXCEPTION WHEN OTHERS THEN
      -- Continúa procesando el resto del lote si una fila tiene conflicto puntual
      NULL;
    END;
  END LOOP;

  RETURN QUERY SELECT v_escalated, v_approved;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.cron_process_48h_deadlines() FROM PUBLIC, anon, authenticated;

-- 7. IDEMPOTENCIA Y ACREDITACIÓN ATÓMICA DE PAGOS (solo service_role)
CREATE TABLE IF NOT EXISTS public.webhook_events (
  event_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('stripe', 'mercadopago')),
  event_type TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
-- Solo service_role (Edge Function del webhook) puede leer/escribir webhook_events.
DROP POLICY IF EXISTS "webhook_events_deny_all" ON public.webhook_events;

CREATE UNIQUE INDEX IF NOT EXISTS idx_billing_provider_checkout_unique
  ON public.billing_orders (provider_checkout_id)
  WHERE provider_checkout_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.rpc_credit_paid_order(
  p_user_id UUID,
  p_product_kind TEXT,
  p_credits INTEGER,
  p_amount_cents INTEGER,
  p_checkout_id TEXT,
  p_event_id TEXT,
  p_sku TEXT
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_order_id UUID;
  v_new_balance INTEGER;
BEGIN
  IF p_product_kind NOT IN ('credit_pack', 'app_boost_48h', 'pro_subscription') THEN
    RAISE EXCEPTION 'Tipo de producto inválido';
  END IF;
  IF p_credits < 0 OR p_amount_cents <= 0 THEN
    RAISE EXCEPTION 'Montos inválidos';
  END IF;

  -- Bloquea el perfil del comprador para acreditar en una sola transacción
  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil comprador no encontrado';
  END IF;

  INSERT INTO public.billing_orders (
    user_id, product_kind, credits_granted, amount_cents, currency, provider_checkout_id, status
  ) VALUES (
    p_user_id, p_product_kind, p_credits, p_amount_cents, 'USD', p_checkout_id, 'paid'
  ) RETURNING id INTO v_order_id;

  IF p_product_kind = 'credit_pack' AND p_credits > 0 THEN
    UPDATE public.profiles
       SET credits_balance = credits_balance + p_credits,
           updated_at = now()
     WHERE id = p_user_id
    RETURNING credits_balance INTO v_new_balance;

    INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, note)
    VALUES (
      p_user_id,
      p_credits,
      v_new_balance,
      'pack_purchase',
      'Compra verificada (' || left(trim(p_sku), 40) || ')'
    );
  ELSIF p_product_kind = 'pro_subscription' THEN
    UPDATE public.profiles
       SET pro_plan_until = GREATEST(COALESCE(pro_plan_until, now()), now()) + interval '30 days',
           updated_at = now()
     WHERE id = p_user_id;
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, summary, metadata)
  VALUES (
    p_user_id,
    'payment_webhook_processed',
    'billing_orders',
    v_order_id::text,
    'Pago verificado (' || left(trim(p_sku), 40) || ', ' || p_credits || ' cr)',
    jsonb_build_object(
      'event_id', p_event_id,
      'checkout_id', p_checkout_id,
      'amount_cents', p_amount_cents
    )
  );

  RETURN v_order_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rpc_credit_paid_order(UUID, TEXT, INTEGER, INTEGER, TEXT, TEXT, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_credit_paid_order(UUID, TEXT, INTEGER, INTEGER, TEXT, TEXT, TEXT)
  TO service_role;

-- 8. BLOQUEAR ESCRITURA DIRECTA EN TABLAS CRÍTICAS POR PARTE DE USUARIOS NORMALES
DROP POLICY IF EXISTS "billing_no_client_insert" ON public.billing_orders;
DROP POLICY IF EXISTS "ledger_no_client_insert" ON public.credit_ledger;

-- Programar tareas pg_cron idempotentes (auto-aprobación 48h y limpieza diaria de rate limits)
DO $$ BEGIN
  PERFORM cron.unschedule('testeoya-auto-48h');
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$ BEGIN
  PERFORM cron.schedule(
    'testeoya-auto-48h',
    '*/15 * * * *',
    $job$ SELECT public.cron_process_48h_deadlines(); $job$
  );
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$ BEGIN
  PERFORM cron.unschedule('testeoya-cleanup-rate-limits');
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$ BEGIN
  PERFORM cron.schedule(
    'testeoya-cleanup-rate-limits',
    '15 3 * * *',
    $job$ DELETE FROM public.action_rate_limits WHERE window_start < now() - interval '1 day'; $job$
  );
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- ============================================================================
-- 9. RPCS ATÓMICAS DE PRODUCCIÓN (Pruebas, Aclaraciones, Disputas, Comunidad y Admin)
-- ============================================================================

-- 9.1 Cancelar reserva propia (libera cupo y mantiene limpio UNIQUE(app_id, tester_id))
CREATE OR REPLACE FUNCTION public.rpc_cancel_test_reservation(p_submission_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reserva no encontrada'; END IF;
  IF v_sub.tester_id <> v_uid THEN RAISE EXCEPTION 'No autorizado'; END IF;
  IF v_sub.status <> 'reserved' THEN RAISE EXCEPTION 'Solo puedes cancelar reservas activas'; END IF;
  IF v_sub.is_swap_test THEN RAISE EXCEPTION 'Las reservas de intercambio 1 a 1 no pueden cancelarse manualmente'; END IF;

  DELETE FROM public.test_submissions WHERE id = p_submission_id;
  UPDATE public.apps
     SET slots_reserved = GREATEST(slots_reserved - 1, 0),
         updated_at = now()
   WHERE id = v_sub.app_id;
END;
$$;

-- 9.2 Enviar evaluación estructurada con captura en Storage (48h de revisión para el creador)
CREATE OR REPLACE FUNCTION public.rpc_submit_test_review(
  p_submission_id UUID,
  p_score_ux SMALLINT,
  p_score_utility SMALLINT,
  p_score_stability SMALLINT,
  p_first_impression TEXT,
  p_what_worked TEXT,
  p_bugs_improvements TEXT,
  p_screenshot_path TEXT,
  p_screenshot_size_bytes INTEGER
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
  v_tester_handle TEXT;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND OR v_sub.tester_id <> v_uid THEN RAISE EXCEPTION 'Reserva no encontrada'; END IF;
  IF v_sub.status <> 'reserved' THEN RAISE EXCEPTION 'Esta prueba ya fue enviada o cerrada'; END IF;
  IF v_sub.reservation_expires_at <= now() THEN RAISE EXCEPTION 'Tu reserva expiró'; END IF;

  IF p_score_ux NOT BETWEEN 1 AND 5 OR p_score_utility NOT BETWEEN 1 AND 5 OR p_score_stability NOT BETWEEN 1 AND 5 THEN
    RAISE EXCEPTION 'Las puntuaciones deben estar entre 1 y 5';
  END IF;
  IF char_length(trim(COALESCE(p_first_impression, ''))) < 10
     OR char_length(trim(COALESCE(p_what_worked, ''))) < 30
     OR char_length(trim(COALESCE(p_bugs_improvements, ''))) < 30 THEN
    RAISE EXCEPTION 'Completa todos los campos con el mínimo de caracteres requerido';
  END IF;
  IF p_screenshot_path IS NULL OR left(p_screenshot_path, length(v_uid::text) + 1) <> (v_uid::text || '/') THEN
    RAISE EXCEPTION 'Ruta de captura inválida';
  END IF;
  IF p_screenshot_size_bytes IS NULL OR p_screenshot_size_bytes <= 0 OR p_screenshot_size_bytes > 105000 THEN
    RAISE EXCEPTION 'La captura excede el límite de 105 KB';
  END IF;

  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id;
  SELECT handle::text INTO v_tester_handle FROM public.profiles WHERE id = v_uid;

  UPDATE public.test_submissions
     SET status = 'pending_review',
         submitted_at = now(),
         review_deadline_at = now() + interval '48 hours',
         score_ux = p_score_ux,
         score_utility = p_score_utility,
         score_stability = p_score_stability,
         first_impression = trim(p_first_impression),
         what_worked = trim(p_what_worked),
         bugs_improvements = trim(p_bugs_improvements),
         screenshot_path = p_screenshot_path,
         screenshot_size_bytes = p_screenshot_size_bytes,
         updated_at = now()
   WHERE id = p_submission_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_path)
  VALUES (
    v_app.creator_id,
    'new_test_received',
    'Nueva prueba recibida en ' || v_app.name,
    '@' || COALESCE(v_tester_handle, 'tester') || ' envió su evaluación. Tienes 48h para revisarla.',
    '/my-apps'
  );
END;
$$;

-- 9.3 Solicitar aclaración al tester (1 sola vez, +24h adicionales)
CREATE OR REPLACE FUNCTION public.rpc_request_clarification(
  p_submission_id UUID,
  p_note TEXT
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF char_length(trim(COALESCE(p_note, ''))) < 10 THEN
    RAISE EXCEPTION 'Explica brevemente qué necesitas aclarar (mínimo 10 caracteres)';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Prueba no encontrada'; END IF;
  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id;
  IF v_app.creator_id <> v_uid THEN RAISE EXCEPTION 'No autorizado'; END IF;
  IF v_sub.status <> 'pending_review' OR v_sub.clarification_used THEN
    RAISE EXCEPTION 'No es posible solicitar aclaración para esta prueba';
  END IF;

  UPDATE public.test_submissions
     SET status = 'clarification_requested',
         clarification_used = TRUE,
         clarification_note = left(trim(p_note), 500),
         clarification_deadline_at = now() + interval '24 hours',
         updated_at = now()
   WHERE id = p_submission_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_path)
  VALUES (
    v_sub.tester_id,
    'clarification_requested',
    'Aclaración solicitada en ' || v_app.name,
    'El creador pidió más detalle sobre tu prueba. Tienes 24h para responder.',
    '/my-tests'
  );
END;
$$;

-- 9.4 Responder aclaración como tester (opcionalmente actualiza captura WebP)
CREATE OR REPLACE FUNCTION public.rpc_answer_clarification(
  p_submission_id UUID,
  p_response TEXT,
  p_screenshot_path TEXT DEFAULT NULL,
  p_screenshot_size_bytes INTEGER DEFAULT NULL
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF char_length(trim(COALESCE(p_response, ''))) < 10 THEN
    RAISE EXCEPTION 'La respuesta debe tener al menos 10 caracteres';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND OR v_sub.tester_id <> v_uid THEN RAISE EXCEPTION 'Prueba no encontrada'; END IF;
  IF v_sub.status <> 'clarification_requested' THEN
    RAISE EXCEPTION 'Esta prueba no tiene una aclaración pendiente';
  END IF;
  IF p_screenshot_path IS NOT NULL THEN
    IF left(p_screenshot_path, length(v_uid::text) + 1) <> (v_uid::text || '/') THEN
      RAISE EXCEPTION 'Ruta de captura inválida';
    END IF;
    IF p_screenshot_size_bytes IS NULL OR p_screenshot_size_bytes <= 0 OR p_screenshot_size_bytes > 105000 THEN
      RAISE EXCEPTION 'La captura excede el límite de 105 KB';
    END IF;
  END IF;

  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id;

  UPDATE public.test_submissions
     SET status = 'pending_review',
         clarification_response = left(trim(p_response), 800),
         review_deadline_at = now() + interval '48 hours',
         screenshot_path = COALESCE(p_screenshot_path, screenshot_path),
         screenshot_size_bytes = COALESCE(p_screenshot_size_bytes, screenshot_size_bytes),
         updated_at = now()
   WHERE id = p_submission_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_path)
  VALUES (
    v_app.creator_id,
    'new_test_received',
    'Aclaración respondida en ' || v_app.name,
    'El tester respondió tu solicitud. Revisa la prueba en las próximas 48h.',
    '/my-apps'
  );
END;
$$;

-- 9.5 Escalar prueba a disputa para revisión de moderación
CREATE OR REPLACE FUNCTION public.rpc_open_dispute(
  p_submission_id UUID,
  p_reason TEXT
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
  v_notify_uid UUID;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF char_length(trim(COALESCE(p_reason, ''))) < 10 THEN
    RAISE EXCEPTION 'Describe el motivo de la disputa (mínimo 10 caracteres)';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Prueba no encontrada'; END IF;
  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id;
  IF v_uid <> v_app.creator_id AND v_uid <> v_sub.tester_id THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;
  IF v_sub.status NOT IN ('pending_review', 'clarification_requested') THEN
    RAISE EXCEPTION 'Esta prueba no puede escalarse a disputa en su estado actual';
  END IF;

  UPDATE public.test_submissions
     SET status = 'disputed',
         dispute_reason = left(trim(p_reason), 500),
         updated_at = now()
   WHERE id = p_submission_id;

  v_notify_uid := CASE WHEN v_uid = v_app.creator_id THEN v_sub.tester_id ELSE v_app.creator_id END;
  INSERT INTO public.notifications (user_id, type, title, body, link_path)
  VALUES (
    v_notify_uid,
    'dispute_opened',
    'Disputa abierta en ' || v_app.name,
    'El equipo de moderación revisará la evidencia y resolverá el caso.',
    CASE WHEN v_notify_uid = v_app.creator_id THEN '/my-apps' ELSE '/my-tests' END
  );
END;
$$;

-- 9.6 Voto "Útil" en reseña aprobada (+5 XP atómico al tester)
CREATE OR REPLACE FUNCTION public.rpc_toggle_helpful_vote(p_submission_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_added BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida';
  END IF;
  IF NOT public.rpc_check_rate_limit('helpful_vote', 25, 60) THEN
    RAISE EXCEPTION 'Demasiados votos seguidos. Espera unos segundos.';
  END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND OR v_sub.status <> 'approved' THEN RAISE EXCEPTION 'Reseña no disponible'; END IF;
  IF v_sub.tester_id = v_uid THEN RAISE EXCEPTION 'No puedes votar tu propia reseña'; END IF;

  IF EXISTS (
    SELECT 1 FROM public.review_helpful_votes WHERE submission_id = p_submission_id AND voter_id = v_uid
  ) THEN
    DELETE FROM public.review_helpful_votes WHERE submission_id = p_submission_id AND voter_id = v_uid;
    UPDATE public.test_submissions SET helpful_count = GREATEST(helpful_count - 1, 0) WHERE id = p_submission_id;
    UPDATE public.profiles SET xp_points = GREATEST(xp_points - 5, 0) WHERE id = v_sub.tester_id;
    v_added := FALSE;
  ELSE
    INSERT INTO public.review_helpful_votes (submission_id, voter_id) VALUES (p_submission_id, v_uid);
    UPDATE public.test_submissions SET helpful_count = helpful_count + 1 WHERE id = p_submission_id;
    UPDATE public.profiles SET xp_points = xp_points + 5 WHERE id = v_sub.tester_id;
    v_added := TRUE;
  END IF;

  RETURN v_added;
END;
$$;

-- 9.7 Crear publicación estructurada en Comunidad (cuota semanal 2/2 verificada en BD)
CREATE OR REPLACE FUNCTION public.rpc_create_community_post(
  p_kind public.community_post_kind,
  p_app_id UUID DEFAULT NULL,
  p_note TEXT DEFAULT NULL,
  p_question TEXT DEFAULT NULL,
  p_poll_options JSONB DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_post_id UUID;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF p_kind NOT IN ('swap_1on1', 'poll', 'call_for_testers') THEN
    RAISE EXCEPTION 'Tipo de publicación inválido';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND OR v_profile.is_suspended THEN RAISE EXCEPTION 'Cuenta no habilitada'; END IF;

  IF p_kind = 'swap_1on1' THEN
    IF v_profile.swap_blocked_until IS NOT NULL AND v_profile.swap_blocked_until > now() THEN
      RAISE EXCEPTION 'Tienes un bloqueo temporal en intercambios 1 a 1';
    END IF;
    IF p_app_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.apps WHERE id = p_app_id AND creator_id = v_uid AND status IN ('active', 'paused')
    ) THEN
      RAISE EXCEPTION 'Selecciona una app propia activa o pausada para proponer intercambio';
    END IF;
  ELSIF p_kind = 'call_for_testers' THEN
    IF p_app_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.apps WHERE id = p_app_id AND creator_id = v_uid AND status = 'active'
    ) THEN
      RAISE EXCEPTION 'Selecciona una campaña activa propia para publicar convocatoria';
    END IF;
  ELSIF p_kind = 'poll' THEN
    IF char_length(trim(COALESCE(p_question, ''))) < 8 OR char_length(trim(COALESCE(p_question, ''))) > 120 THEN
      RAISE EXCEPTION 'La pregunta debe tener entre 8 y 120 caracteres';
    END IF;
    IF p_poll_options IS NULL OR jsonb_typeof(p_poll_options) <> 'array' OR jsonb_array_length(p_poll_options) NOT BETWEEN 2 AND 3 THEN
      RAISE EXCEPTION 'La encuesta debe incluir 2 o 3 opciones';
    END IF;
  END IF;

  PERFORM public.rpc_consume_community_quota(p_kind);

  INSERT INTO public.community_posts (
    kind, author_id, app_id, note, swap_status, question, poll_options, closes_at
  ) VALUES (
    p_kind,
    v_uid,
    CASE WHEN p_kind IN ('swap_1on1', 'call_for_testers') THEN p_app_id ELSE NULL END,
    CASE WHEN p_note IS NOT NULL THEN left(trim(p_note), 100) ELSE NULL END,
    CASE WHEN p_kind = 'swap_1on1' THEN 'open' ELSE NULL END,
    CASE WHEN p_kind = 'poll' THEN trim(p_question) ELSE NULL END,
    CASE WHEN p_kind = 'poll' THEN p_poll_options ELSE NULL END,
    CASE WHEN p_kind = 'poll' THEN now() + interval '72 hours' ELSE NULL END
  ) RETURNING id INTO v_post_id;

  RETURN v_post_id;
END;
$$;

-- 9.8 Aceptar intercambio 1 a 1 (crea 2 reservas mutuas de 48h a 0 créditos)
CREATE OR REPLACE FUNCTION public.rpc_accept_swap(
  p_post_id UUID,
  p_offered_app_id UUID
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_post public.community_posts%ROWTYPE;
  v_acceptor public.profiles%ROWTYPE;
  v_app_a public.apps%ROWTYPE;
  v_app_b public.apps%ROWTYPE;
  v_sub_a_to_b UUID;
  v_sub_b_to_a UUID;
  v_match_id UUID;
  v_deadline TIMESTAMPTZ := now() + interval '48 hours';
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  SELECT * INTO v_acceptor FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND OR v_acceptor.is_suspended THEN RAISE EXCEPTION 'Cuenta no habilitada'; END IF;
  IF v_acceptor.swap_blocked_until IS NOT NULL AND v_acceptor.swap_blocked_until > now() THEN
    RAISE EXCEPTION 'Tienes un bloqueo temporal en intercambios 1 a 1';
  END IF;

  SELECT * INTO v_post FROM public.community_posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND OR v_post.kind <> 'swap_1on1' OR v_post.swap_status <> 'open' THEN
    RAISE EXCEPTION 'Esta propuesta de intercambio ya no está disponible';
  END IF;
  IF v_post.author_id = v_uid THEN RAISE EXCEPTION 'No puedes aceptar tu propia propuesta'; END IF;

  SELECT * INTO v_app_a FROM public.apps WHERE id = v_post.app_id;
  SELECT * INTO v_app_b FROM public.apps WHERE id = p_offered_app_id;
  IF NOT FOUND OR v_app_b.creator_id <> v_uid THEN
    RAISE EXCEPTION 'Debes ofrecer una aplicación propia';
  END IF;

  IF EXISTS (SELECT 1 FROM public.test_submissions WHERE app_id = v_app_b.id AND tester_id = v_post.author_id)
     OR EXISTS (SELECT 1 FROM public.test_submissions WHERE app_id = v_app_a.id AND tester_id = v_uid) THEN
    RAISE EXCEPTION 'Uno de los dos ya probó anteriormente la app del otro';
  END IF;

  v_match_id := gen_random_uuid();

  INSERT INTO public.test_submissions (app_id, tester_id, reward_locked, is_swap_test, swap_match_id, reservation_expires_at)
  VALUES (v_app_b.id, v_post.author_id, 0, TRUE, v_match_id, v_deadline)
  RETURNING id INTO v_sub_a_to_b;

  INSERT INTO public.test_submissions (app_id, tester_id, reward_locked, is_swap_test, swap_match_id, reservation_expires_at)
  VALUES (v_app_a.id, v_uid, 0, TRUE, v_match_id, v_deadline)
  RETURNING id INTO v_sub_b_to_a;

  INSERT INTO public.swap_matches (
    id, post_id, user_a_id, app_a_id, submission_a_to_b_id,
    user_b_id, app_b_id, submission_b_to_a_id, deadline_at
  ) VALUES (
    v_match_id, p_post_id, v_post.author_id, v_app_a.id, v_sub_a_to_b,
    v_uid, v_app_b.id, v_sub_b_to_a, v_deadline
  );

  UPDATE public.community_posts
     SET swap_status = 'matched',
         matched_with_user_id = v_uid,
         matched_app_id = v_app_b.id
   WHERE id = p_post_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_path)
  VALUES (
    v_post.author_id,
    'swap_matched',
    'Intercambio 1 a 1 emparejado',
    '@' || v_acceptor.handle::text || ' aceptó tu intercambio con ' || v_app_b.name || '. Tienen 48h para probarse.',
    '/my-tests'
  );

  RETURN v_match_id;
END;
$$;

-- 9.9 Votar encuesta de comunidad (1 voto único por usuario mientras siga abierta)
CREATE OR REPLACE FUNCTION public.rpc_vote_poll(
  p_post_id UUID,
  p_option_id TEXT
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_post public.community_posts%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticación requerida'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida';
  END IF;

  SELECT * INTO v_post FROM public.community_posts WHERE id = p_post_id;
  IF NOT FOUND OR v_post.kind <> 'poll' THEN RAISE EXCEPTION 'Encuesta no encontrada'; END IF;
  IF v_post.closes_at IS NOT NULL AND v_post.closes_at <= now() THEN
    RAISE EXCEPTION 'Esta encuesta ya cerró';
  END IF;

  INSERT INTO public.community_poll_votes (post_id, voter_id, option_id)
  VALUES (p_post_id, v_uid, left(trim(p_option_id), 64))
  ON CONFLICT (post_id, voter_id) DO UPDATE SET option_id = EXCLUDED.option_id;
END;
$$;

-- 9.10 Moderación Admin: resolver disputa (liberar al tester o reembolsar al creador)
CREATE OR REPLACE FUNCTION public.rpc_admin_resolve_dispute(
  p_submission_id UUID,
  p_release_to_tester BOOLEAN,
  p_note TEXT DEFAULT ''
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app public.apps%ROWTYPE;
  v_creator_is_admin BOOLEAN := FALSE;
  v_new_balance INTEGER;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Solo moderadores autorizados'; END IF;

  SELECT * INTO v_sub FROM public.test_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Prueba no encontrada'; END IF;
  IF v_sub.status <> 'disputed' THEN RAISE EXCEPTION 'La prueba no está en estado de disputa'; END IF;
  SELECT * INTO v_app FROM public.apps WHERE id = v_sub.app_id FOR UPDATE;

  IF p_release_to_tester THEN
    PERFORM public.rpc_approve_test_submission(p_submission_id, FALSE);
  ELSE
    SELECT (system_role = 'admin') INTO v_creator_is_admin FROM public.profiles WHERE id = v_app.creator_id;

    UPDATE public.test_submissions
       SET status = 'rejected',
           resolved_at = now(),
           updated_at = now()
     WHERE id = p_submission_id;

    IF NOT v_sub.is_swap_test THEN
      UPDATE public.apps
         SET slots_reserved = GREATEST(slots_reserved - 1, 0),
             updated_at = now()
       WHERE id = v_app.id;

      IF NOT v_creator_is_admin AND v_sub.reward_locked > 0 THEN
        UPDATE public.profiles
           SET credits_balance = credits_balance + v_sub.reward_locked,
               credits_in_escrow = GREATEST(credits_in_escrow - v_sub.reward_locked, 0),
               updated_at = now()
         WHERE id = v_app.creator_id
        RETURNING credits_balance INTO v_new_balance;

        INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, ref_app_id, ref_submission_id, note)
        VALUES (
          v_app.creator_id,
          v_sub.reward_locked,
          v_new_balance,
          'dispute_refund',
          v_app.id,
          v_sub.id,
          'Reembolso de disputa: ' || left(COALESCE(NULLIF(trim(p_note), ''), 'Resolución de moderación'), 200)
        );
      END IF;
    END IF;
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, summary, metadata)
  VALUES (
    v_uid,
    'dispute_resolved',
    'test_submissions',
    p_submission_id::text,
    CASE WHEN p_release_to_tester
      THEN 'Disputa resuelta a favor del tester'
      ELSE 'Disputa resuelta con reembolso al creador'
    END,
    jsonb_build_object('release_to_tester', p_release_to_tester, 'note', left(COALESCE(trim(p_note), ''), 300))
  );

  INSERT INTO public.notifications (user_id, type, title, body, link_path)
  VALUES
    (v_sub.tester_id, 'dispute_resolved', 'Disputa resuelta en ' || v_app.name,
      CASE WHEN p_release_to_tester THEN 'Moderación aprobó tu prueba y liberó los créditos.' ELSE 'Moderación cerró la disputa a favor del creador.' END,
      '/my-tests'),
    (v_app.creator_id, 'dispute_resolved', 'Disputa resuelta en ' || v_app.name,
      CASE WHEN p_release_to_tester THEN 'Moderación aprobó la prueba y liberó el escrow.' ELSE 'Moderación rechazó la prueba y liberó el cupo.' END,
      '/my-apps');
END;
$$;

-- 9.11 Moderación Admin: resolver reporte y opcionalmente pausar app
CREATE OR REPLACE FUNCTION public.rpc_admin_resolve_report(
  p_report_id UUID,
  p_status public.report_status,
  p_note TEXT DEFAULT '',
  p_pause_target_app BOOLEAN DEFAULT FALSE
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_report public.reports%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Solo moderadores autorizados'; END IF;
  IF p_status NOT IN ('resolved_valid', 'resolved_dismissed') THEN
    RAISE EXCEPTION 'Estado de resolución inválido';
  END IF;

  SELECT * INTO v_report FROM public.reports WHERE id = p_report_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reporte no encontrado'; END IF;

  IF p_pause_target_app AND v_report.target_app_id IS NOT NULL THEN
    PERFORM public.rpc_set_campaign_status(v_report.target_app_id, 'paused');
  END IF;

  UPDATE public.reports
     SET status = p_status,
         resolved_by = v_uid,
         resolution_note = left(COALESCE(trim(p_note), ''), 500),
         resolved_at = now()
   WHERE id = p_report_id;
END;
$$;

-- 9.12 Moderación Admin: suspender / reactivar usuario (sincroniza public_profiles y auditoría vía triggers)
CREATE OR REPLACE FUNCTION public.rpc_admin_toggle_suspend_user(p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_next BOOLEAN;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Solo moderadores autorizados'; END IF;
  IF p_user_id = v_uid THEN RAISE EXCEPTION 'No puedes suspender tu propia cuenta de administrador'; END IF;

  UPDATE public.profiles
     SET is_suspended = NOT is_suspended,
         updated_at = now()
   WHERE id = p_user_id
  RETURNING is_suspended INTO v_next;

  IF NOT FOUND THEN RAISE EXCEPTION 'Usuario no encontrado'; END IF;
  RETURN v_next;
END;
$$;

-- Permisos de menor privilegio para todas las RPCs nuevas
REVOKE EXECUTE ON FUNCTION public.rpc_cancel_test_reservation(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_cancel_test_reservation(UUID) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_submit_test_review(UUID, SMALLINT, SMALLINT, SMALLINT, TEXT, TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_submit_test_review(UUID, SMALLINT, SMALLINT, SMALLINT, TEXT, TEXT, TEXT, TEXT, INTEGER) TO authenticated;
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
REVOKE EXECUTE ON FUNCTION public.rpc_admin_resolve_report(UUID, public.report_status, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_admin_resolve_report(UUID, public.report_status, TEXT, BOOLEAN) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_admin_toggle_suspend_user(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_admin_toggle_suspend_user(UUID) TO authenticated;

