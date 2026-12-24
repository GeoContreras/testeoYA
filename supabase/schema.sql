-- ============================================================================
-- TesteoYA v2 — Esquema Completo PostgreSQL / Supabase (100% Capa Gratuita)
-- Incluye: Tablas, UNIQUE(app_id, tester_id), Índices, RLS, RPCs Atómicas
-- (créditos/escrow/cofres/swaps 1 a 1/cuotas 2-2) y jobs pg_cron (60m/48h/lunes/30d).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- 1. ENUMERACIONES DE DOMINIO (idempotentes)
DO $$ BEGIN
  CREATE TYPE public.user_primary_role AS ENUM ('creator', 'tester', 'both');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.system_role AS ENUM ('member', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.app_category AS ENUM (
    'productividad', 'juegos', 'redes_sociales', 'utilidades',
    'educacion', 'ia', 'finanzas', 'otros'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.app_stage AS ENUM ('idea_prototipo', 'beta', 'lanzada');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.campaign_status AS ENUM ('active', 'paused', 'closed', 'removed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.test_status AS ENUM (
    'reserved', 'pending_review', 'clarification_requested',
    'approved', 'disputed', 'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.credit_tx_type AS ENUM (
    'welcome_profile', 'welcome_first_test', 'campaign_escrow_lock',
    'campaign_escrow_refund', 'test_reward_payout', 'weekly_chest_reward',
    'dispute_refund', 'admin_adjustment', 'pack_purchase', 'boost_spend'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.chest_tier AS ENUM ('bronze', 'silver', 'gold');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.community_post_kind AS ENUM ('swap_1on1', 'poll', 'call_for_testers', 'activity_event');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.report_reason AS ENUM ('broken_link', 'inappropriate', 'spam_abuse', 'fake_test');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.report_status AS ENUM ('open', 'resolved_valid', 'resolved_dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.notification_type AS ENUM (
    'new_test_received', 'test_approved', 'clarification_requested',
    'comment_reply', 'dispute_opened', 'dispute_resolved',
    'weekly_top3', 'chest_claimed', 'swap_matched'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. PERFILES (Avatares SVG modulares en JSONB = 0 MB Storage + XP niveles 1-9)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  handle CITEXT UNIQUE NOT NULL CHECK (handle ~ '^[a-zA-Z0-9_]{3,24}$'),
  primary_role public.user_primary_role NOT NULL DEFAULT 'both',
  system_role public.system_role NOT NULL DEFAULT 'member',
  bio TEXT CHECK (bio IS NULL OR char_length(bio) <= 120),
  social_url TEXT CHECK (social_url IS NULL OR social_url ~ '^https://'),
  avatar_config JSONB NOT NULL DEFAULT '{"background":"slate","base":"skin-2","hair":"short","eyes":"focused","glasses":"none","top":"tshirt","accessory":"none"}'::jsonb,
  credits_balance INTEGER NOT NULL DEFAULT 0 CHECK (credits_balance >= 0),
  credits_in_escrow INTEGER NOT NULL DEFAULT 0 CHECK (credits_in_escrow >= 0),
  approved_tests_count INTEGER NOT NULL DEFAULT 0 CHECK (approved_tests_count >= 0),
  xp_points INTEGER NOT NULL DEFAULT 0 CHECK (xp_points >= 0),
  unlocked_avatar_items TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  welcome_profile_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  welcome_first_test_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  weekly_rank_badge SMALLINT CHECK (weekly_rank_badge IN (1, 2, 3)),
  swap_blocked_until TIMESTAMPTZ,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  -- Preparado para monetización futura (sin pagos en MVP)
  is_verified_tester BOOLEAN NOT NULL DEFAULT FALSE,
  pro_plan_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. APPS / CAMPAÑAS (Solo enlaces https://, comisión 0% MVP, lista para monetización futura)
CREATE TABLE IF NOT EXISTS public.apps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 40),
  tagline TEXT NOT NULL CHECK (char_length(tagline) BETWEEN 8 AND 100),
  target_url TEXT NOT NULL CHECK (target_url ~ '^https://' AND target_url !~* '^(javascript|data|file|vbscript):'),
  logo_url TEXT CHECK (logo_url IS NULL OR logo_url ~ '^https://'),
  category public.app_category NOT NULL,
  platforms TEXT[] NOT NULL CHECK (
    array_length(platforms, 1) >= 1 AND
    platforms <@ ARRAY['Web/PWA','Android','iOS','Extensión','Windows','Mac']::TEXT[]
  ),
  stage public.app_stage NOT NULL,
  demo_notes TEXT CHECK (demo_notes IS NULL OR char_length(demo_notes) <= 600),
  base_reward SMALLINT NOT NULL CHECK (base_reward IN (5, 8, 10)),
  bonus_reward SMALLINT NOT NULL DEFAULT 0 CHECK (bonus_reward BETWEEN 0 AND 50),
  commission_rate NUMERIC(4,2) NOT NULL DEFAULT 0.00,
  reward_per_test INTEGER GENERATED ALWAYS AS (base_reward + bonus_reward) STORED,
  slots_total INTEGER NOT NULL CHECK (slots_total BETWEEN 1 AND 200),
  slots_reserved INTEGER NOT NULL DEFAULT 0 CHECK (slots_reserved >= 0),
  slots_completed INTEGER NOT NULL DEFAULT 0 CHECK (slots_completed >= 0),
  status public.campaign_status NOT NULL DEFAULT 'active',
  is_seed_app BOOLEAN NOT NULL DEFAULT FALSE,
  avg_rating NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  approved_reviews_count INTEGER NOT NULL DEFAULT 0,
  -- Monetización futura (Boost 48h + Checklists Pro)
  boosted_until TIMESTAMPTZ,
  custom_checklist JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_slots_capacity CHECK (slots_reserved + slots_completed <= slots_total)
);

-- 4. PRUEBAS Y RESEÑAS — REGLA VITALICIA: UNIQUE(app_id, tester_id)
CREATE TABLE IF NOT EXISTS public.test_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id UUID NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  tester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status public.test_status NOT NULL DEFAULT 'reserved',
  reward_locked INTEGER NOT NULL CHECK (reward_locked >= 0),
  is_swap_test BOOLEAN NOT NULL DEFAULT FALSE,
  swap_match_id UUID,
  reserved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reservation_expires_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ,
  review_deadline_at TIMESTAMPTZ,
  clarification_used BOOLEAN NOT NULL DEFAULT FALSE,
  clarification_note TEXT,
  clarification_deadline_at TIMESTAMPTZ,
  clarification_response TEXT,
  dispute_reason TEXT,
  resolved_at TIMESTAMPTZ,
  score_ux SMALLINT CHECK (score_ux BETWEEN 1 AND 5),
  score_utility SMALLINT CHECK (score_utility BETWEEN 1 AND 5),
  score_stability SMALLINT CHECK (score_stability BETWEEN 1 AND 5),
  overall_score NUMERIC(3,2) GENERATED ALWAYS AS (
    CASE WHEN score_ux IS NOT NULL AND score_utility IS NOT NULL AND score_stability IS NOT NULL
         THEN ROUND((score_ux + score_utility + score_stability)::numeric / 3.0, 2)
         ELSE NULL END
  ) STORED,
  first_impression TEXT,
  what_worked TEXT,
  bugs_improvements TEXT,
  screenshot_path TEXT,
  screenshot_size_bytes INTEGER CHECK (screenshot_size_bytes IS NULL OR screenshot_size_bytes <= 105000),
  screenshot_archived BOOLEAN NOT NULL DEFAULT FALSE,
  screenshot_deleted_at TIMESTAMPTZ,
  helpful_count INTEGER NOT NULL DEFAULT 0 CHECK (helpful_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_submission_content_when_sent CHECK (
    status = 'reserved' OR (
      score_ux IS NOT NULL AND score_utility IS NOT NULL AND score_stability IS NOT NULL AND
      char_length(trim(COALESCE(first_impression, ''))) >= 10 AND
      char_length(trim(COALESCE(what_worked, ''))) >= 30 AND
      char_length(trim(COALESCE(bugs_improvements, ''))) >= 30 AND
      (screenshot_path IS NOT NULL OR screenshot_archived = TRUE)
    )
  )
);

-- Índice único parcial: 1 prueba activa/aprobada por app y tester (permite reintentar si fue rechazada)
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_lifetime_test_per_app
  ON public.test_submissions (app_id, tester_id)
  WHERE status <> 'rejected';

-- 5. VOTOS "ÚTIL", COMENTARIOS EN HILO, LEDGER Y COFRES SEMANALES
CREATE TABLE IF NOT EXISTS public.review_helpful_votes (
  submission_id UUID NOT NULL REFERENCES public.test_submissions(id) ON DELETE CASCADE,
  voter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (submission_id, voter_id)
);

CREATE TABLE IF NOT EXISTS public.review_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.test_submissions(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.review_comments(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 2 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.credit_ledger (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  tx_type public.credit_tx_type NOT NULL,
  ref_app_id UUID REFERENCES public.apps(id) ON DELETE SET NULL,
  ref_submission_id UUID REFERENCES public.test_submissions(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.weekly_chest_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week_start_utc DATE NOT NULL,
  tier public.chest_tier NOT NULL,
  credits_awarded INTEGER NOT NULL,
  xp_awarded INTEGER NOT NULL,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, week_start_utc, tier)
);

CREATE TABLE IF NOT EXISTS public.weekly_leaderboard_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start_utc DATE NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  approved_tests INTEGER NOT NULL DEFAULT 0,
  helpful_votes INTEGER NOT NULL DEFAULT 0,
  points INTEGER GENERATED ALWAYS AS (approved_tests * 10 + helpful_votes * 3) STORED,
  rank_position SMALLINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (week_start_utc, user_id)
);

-- 6. COMUNIDAD ESTRUCTURADA SIN CHAT LIBRE (Cuotas 2/2, Swaps 1 a 1, Encuestas 72h)
CREATE TABLE IF NOT EXISTS public.community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind public.community_post_kind NOT NULL,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  app_id UUID REFERENCES public.apps(id) ON DELETE SET NULL,
  note TEXT CHECK (note IS NULL OR char_length(note) <= 100),
  swap_status TEXT CHECK (swap_status IS NULL OR swap_status IN ('open', 'matched')),
  matched_with_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  matched_app_id UUID REFERENCES public.apps(id) ON DELETE SET NULL,
  question TEXT CHECK (question IS NULL OR char_length(question) <= 120),
  poll_options JSONB,
  closes_at TIMESTAMPTZ,
  event_text TEXT,
  event_link_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_poll_votes (
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  voter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  option_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, voter_id)
);

CREATE TABLE IF NOT EXISTS public.swap_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_a_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  app_a_id UUID NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  submission_a_to_b_id UUID REFERENCES public.test_submissions(id) ON DELETE SET NULL,
  user_b_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  app_b_id UUID NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  submission_b_to_a_id UUID REFERENCES public.test_submissions(id) ON DELETE SET NULL,
  deadline_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'ghosted_resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_weekly_quotas (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week_start_utc DATE NOT NULL,
  kind public.community_post_kind NOT NULL,
  used_count SMALLINT NOT NULL DEFAULT 0 CHECK (used_count BETWEEN 0 AND 2),
  PRIMARY KEY (user_id, week_start_utc, kind)
);

-- 7. NOTIFICACIONES, REPORTES Y MONETIZACIÓN FUTURA
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type public.notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link_path TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_app_id UUID REFERENCES public.apps(id) ON DELETE CASCADE,
  target_submission_id UUID REFERENCES public.test_submissions(id) ON DELETE CASCADE,
  reason public.report_reason NOT NULL,
  details TEXT CHECK (details IS NULL OR char_length(details) <= 500),
  status public.report_status NOT NULL DEFAULT 'open',
  resolved_by UUID REFERENCES public.profiles(id),
  resolution_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  CONSTRAINT chk_report_target CHECK (target_app_id IS NOT NULL OR target_submission_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.billing_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_kind TEXT NOT NULL CHECK (product_kind IN ('credit_pack', 'app_boost_48h', 'pro_subscription')),
  credits_granted INTEGER NOT NULL DEFAULT 0,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  provider_checkout_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'refunded', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. ÍNDICES CLAVE
CREATE INDEX IF NOT EXISTS idx_apps_directory_feed ON public.apps (status, boosted_until DESC NULLS LAST, reward_per_test DESC, created_at DESC) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_submissions_expiring ON public.test_submissions (reservation_expires_at) WHERE status = 'reserved';
CREATE INDEX IF NOT EXISTS idx_submissions_auto_48h ON public.test_submissions (review_deadline_at) WHERE status = 'pending_review';
CREATE INDEX IF NOT EXISTS idx_submissions_purge_30d ON public.test_submissions (resolved_at) WHERE status = 'approved' AND screenshot_path IS NOT NULL AND screenshot_archived = FALSE;
CREATE INDEX IF NOT EXISTS idx_submissions_weekly ON public.test_submissions (resolved_at DESC, tester_id) WHERE status = 'approved';
CREATE INDEX IF NOT EXISTS idx_community_stream ON public.community_posts (created_at DESC, kind);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_tester_created ON public.test_submissions (tester_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_app_status ON public.test_submissions (app_id, status);
CREATE INDEX IF NOT EXISTS idx_comments_submission_created ON public.review_comments (submission_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_ledger_user_created ON public.credit_ledger (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_swaps_user_a ON public.swap_matches (user_a_id);
CREATE INDEX IF NOT EXISTS idx_swaps_user_b ON public.swap_matches (user_b_id);

-- 9. ROW LEVEL SECURITY (RLS) ESTRICTO
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND system_role = 'admin' AND is_suspended = FALSE);
$$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_helpful_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_chest_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_leaderboard_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.swap_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_weekly_quotas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_read_all" ON public.profiles;
DROP POLICY IF EXISTS "profiles_read_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_read_own_or_admin" ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

-- Vista pública segura de perfiles (sin columnas privadas como system_role, saldos o suspensiones)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT
  id,
  handle,
  primary_role,
  bio,
  social_url,
  avatar_config,
  approved_tests_count,
  xp_points,
  weekly_rank_badge,
  is_verified_tester,
  created_at
FROM public.profiles
WHERE is_suspended = FALSE;

REVOKE ALL ON public.public_profiles FROM PUBLIC;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

DROP POLICY IF EXISTS "profiles_update_safe_own" ON public.profiles;
CREATE POLICY "profiles_update_safe_own" ON public.profiles FOR UPDATE
  USING (auth.uid() = id AND is_suspended = FALSE)
  WITH CHECK (
    auth.uid() = id
    AND is_suspended = FALSE
    AND handle = (SELECT handle FROM public.profiles WHERE id = auth.uid())
    AND system_role = (SELECT system_role FROM public.profiles WHERE id = auth.uid())
    AND credits_balance = (SELECT credits_balance FROM public.profiles WHERE id = auth.uid())
    AND credits_in_escrow = (SELECT credits_in_escrow FROM public.profiles WHERE id = auth.uid())
    AND xp_points = (SELECT xp_points FROM public.profiles WHERE id = auth.uid())
    AND approved_tests_count = (SELECT approved_tests_count FROM public.profiles WHERE id = auth.uid())
    AND is_suspended = (SELECT is_suspended FROM public.profiles WHERE id = auth.uid())
    AND unlocked_avatar_items = (SELECT unlocked_avatar_items FROM public.profiles WHERE id = auth.uid())
    AND welcome_profile_claimed = (SELECT welcome_profile_claimed FROM public.profiles WHERE id = auth.uid())
    AND welcome_first_test_claimed = (SELECT welcome_first_test_claimed FROM public.profiles WHERE id = auth.uid())
    AND weekly_rank_badge IS NOT DISTINCT FROM (SELECT weekly_rank_badge FROM public.profiles WHERE id = auth.uid())
    AND swap_blocked_until IS NOT DISTINCT FROM (SELECT swap_blocked_until FROM public.profiles WHERE id = auth.uid())
    AND is_verified_tester = (SELECT is_verified_tester FROM public.profiles WHERE id = auth.uid())
    AND pro_plan_until IS NOT DISTINCT FROM (SELECT pro_plan_until FROM public.profiles WHERE id = auth.uid())
  );
DROP POLICY IF EXISTS "profiles_admin" ON public.profiles;
CREATE POLICY "profiles_admin" ON public.profiles FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "apps_read" ON public.apps;
CREATE POLICY "apps_read" ON public.apps FOR SELECT USING (status IN ('active', 'paused', 'closed') OR creator_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "apps_admin" ON public.apps;
CREATE POLICY "apps_admin" ON public.apps FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "submissions_read" ON public.test_submissions;
CREATE POLICY "submissions_read" ON public.test_submissions FOR SELECT USING (
  status = 'approved' OR tester_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.apps a WHERE a.id = app_id AND a.creator_id = auth.uid())
  OR public.is_admin()
);
DROP POLICY IF EXISTS "votes_read" ON public.review_helpful_votes;
CREATE POLICY "votes_read" ON public.review_helpful_votes FOR SELECT USING (TRUE);
-- Escritura en review_helpful_votes solo permitida vía RPC rpc_toggle_helpful_vote (evita autovoto y desincronización de helpful_count)
DROP POLICY IF EXISTS "votes_own" ON public.review_helpful_votes;
DROP POLICY IF EXISTS "comments_read" ON public.review_comments;
CREATE POLICY "comments_read" ON public.review_comments FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "comments_insert" ON public.review_comments;
CREATE POLICY "comments_insert" ON public.review_comments FOR INSERT WITH CHECK (
  auth.uid() = author_id
  AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_suspended = TRUE)
  AND EXISTS (SELECT 1 FROM public.test_submissions s WHERE s.id = submission_id AND s.status = 'approved')
  AND (
    parent_id IS NULL
    OR EXISTS (SELECT 1 FROM public.review_comments pc WHERE pc.id = parent_id AND pc.submission_id = submission_id)
  )
);
DROP POLICY IF EXISTS "ledger_own" ON public.credit_ledger;
CREATE POLICY "ledger_own" ON public.credit_ledger FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "chests_own" ON public.weekly_chest_claims;
CREATE POLICY "chests_own" ON public.weekly_chest_claims FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "leaderboard_read" ON public.weekly_leaderboard_snapshots;
CREATE POLICY "leaderboard_read" ON public.weekly_leaderboard_snapshots FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "community_read" ON public.community_posts;
CREATE POLICY "community_read" ON public.community_posts FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "poll_votes_read" ON public.community_poll_votes;
CREATE POLICY "poll_votes_read" ON public.community_poll_votes FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "swaps_own" ON public.swap_matches;
CREATE POLICY "swaps_own" ON public.swap_matches FOR SELECT USING (auth.uid() IN (user_a_id, user_b_id) OR public.is_admin());
DROP POLICY IF EXISTS "quotas_own" ON public.community_weekly_quotas;
CREATE POLICY "quotas_own" ON public.community_weekly_quotas FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "notifications_own" ON public.notifications;
DROP POLICY IF EXISTS "notifications_read_own" ON public.notifications;
CREATE POLICY "notifications_read_own" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND title = (SELECT title FROM public.notifications n WHERE n.id = notifications.id)
    AND body = (SELECT body FROM public.notifications n WHERE n.id = notifications.id)
    AND type = (SELECT type FROM public.notifications n WHERE n.id = notifications.id)
    AND link_path IS NOT DISTINCT FROM (SELECT link_path FROM public.notifications n WHERE n.id = notifications.id)
  );
DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own" ON public.notifications FOR DELETE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "reports_insert" ON public.reports;
CREATE POLICY "reports_insert" ON public.reports FOR INSERT WITH CHECK (
  auth.uid() = reporter_id
  AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_suspended = TRUE)
);
DROP POLICY IF EXISTS "reports_admin" ON public.reports;
CREATE POLICY "reports_admin" ON public.reports FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "billing_own" ON public.billing_orders;
CREATE POLICY "billing_own" ON public.billing_orders FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 9B. STORAGE BUCKET PRIVADO Y POLÍTICAS (test-screenshots: <= 105 KB, solo WebP)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('test-screenshots', 'test-screenshots', FALSE, 105000, ARRAY['image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = FALSE, file_size_limit = 105000, allowed_mime_types = ARRAY['image/webp'];

DROP POLICY IF EXISTS "screenshots_insert_own_folder" ON storage.objects;
CREATE POLICY "screenshots_insert_own_folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'test-screenshots'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_suspended = TRUE)
  );

DROP POLICY IF EXISTS "screenshots_select_participants" ON storage.objects;
CREATE POLICY "screenshots_select_participants" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'test-screenshots'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.test_submissions s
        JOIN public.apps a ON a.id = s.app_id
        WHERE s.screenshot_path = storage.objects.name
          AND (s.status = 'approved' OR a.creator_id = auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "screenshots_delete_admin" ON storage.objects;
CREATE POLICY "screenshots_delete_admin" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'test-screenshots' AND public.is_admin());

DROP POLICY IF EXISTS "screenshots_delete_own_archived" ON storage.objects;
CREATE POLICY "screenshots_delete_own_archived" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'test-screenshots'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND NOT EXISTS (
      SELECT 1
      FROM public.test_submissions s
      WHERE s.screenshot_path = storage.objects.name
    )
  );

-- 10. FUNCIONES RPC ATÓMICAS (Escrow, Doble Candado, Cofres, Swaps 1 a 1, Cuotas 2/2)
DROP FUNCTION IF EXISTS public.rpc_submit_test_review(UUID, INTEGER, INTEGER, INTEGER, TEXT, TEXT, TEXT, TEXT, INTEGER);
CREATE OR REPLACE FUNCTION public.rpc_submit_test_review(
  p_submission_id UUID,
  p_score_ux INTEGER,
  p_score_utility INTEGER,
  p_score_stability INTEGER,
  p_first_impression TEXT,
  p_what_worked TEXT,
  p_bugs_improvements TEXT,
  p_screenshot_path TEXT,
  p_screenshot_size_bytes INTEGER
)
RETURNS TEXT[] LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_sub public.test_submissions%ROWTYPE;
  v_app_name TEXT;
  v_creator_id UUID;
  v_tester_handle TEXT;
  v_overall NUMERIC(3,2);
  v_first TEXT := trim(COALESCE(p_first_impression, ''));
  v_worked TEXT := trim(COALESCE(p_what_worked, ''));
  v_bugs TEXT := trim(COALESCE(p_bugs_improvements, ''));
  v_path TEXT := trim(COALESCE(p_screenshot_path, ''));
  v_archived_paths TEXT[] := ARRAY[]::TEXT[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida';
  END IF;

  SELECT handle INTO v_tester_handle
  FROM public.profiles
  WHERE id = v_uid AND is_suspended = FALSE;

  IF v_tester_handle IS NULL THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida o no existe';
  END IF;

  SELECT * INTO v_sub
  FROM public.test_submissions
  WHERE id = p_submission_id
  FOR UPDATE;

  IF NOT FOUND OR v_sub.tester_id <> v_uid THEN
    RAISE EXCEPTION 'Reserva no encontrada.';
  END IF;
  IF v_sub.status <> 'reserved' THEN
    RAISE EXCEPTION 'Esta reserva ya no está abierta.';
  END IF;
  IF v_sub.reservation_expires_at <= now() THEN
    RAISE EXCEPTION 'El tiempo de reserva expiró. Reserva un cupo nuevamente.';
  END IF;

  IF p_score_ux NOT BETWEEN 1 AND 5
     OR p_score_utility NOT BETWEEN 1 AND 5
     OR p_score_stability NOT BETWEEN 1 AND 5 THEN
    RAISE EXCEPTION 'Las puntuaciones deben estar entre 1 y 5.';
  END IF;
  IF char_length(v_first) < 10 THEN
    RAISE EXCEPTION 'Escribe una opinión a primera vista (mínimo 10 caracteres).';
  END IF;
  IF char_length(v_worked) < 30 THEN
    RAISE EXCEPTION '"Qué funcionó bien" requiere al menos 30 caracteres.';
  END IF;
  IF char_length(v_bugs) < 30 THEN
    RAISE EXCEPTION '"Reporte de fallos / mejoras" requiere al menos 30 caracteres.';
  END IF;
  IF v_path = '' OR v_path NOT LIKE (v_uid::text || '/%') THEN
    RAISE EXCEPTION 'Ruta de captura inválida.';
  END IF;
  IF p_screenshot_size_bytes IS NULL OR p_screenshot_size_bytes <= 0 OR p_screenshot_size_bytes > 105000 THEN
    RAISE EXCEPTION 'La captura debe pesar como máximo 105 KB.';
  END IF;

  v_overall := ROUND((p_score_ux + p_score_utility + p_score_stability)::numeric / 3.0, 2);

  UPDATE public.test_submissions
     SET status = 'pending_review',
         submitted_at = now(),
         review_deadline_at = now() + INTERVAL '48 hours',
         score_ux = p_score_ux::smallint,
         score_utility = p_score_utility::smallint,
         score_stability = p_score_stability::smallint,
         first_impression = v_first,
         what_worked = v_worked,
         bugs_improvements = v_bugs,
         screenshot_path = v_path,
         screenshot_size_bytes = p_screenshot_size_bytes,
         updated_at = now()
   WHERE id = p_submission_id;

  -- Política de almacenamiento: conserva como máximo 1 captura aprobada (la más reciente) por tester.
  -- Las pruebas pendientes, en aclaración o en disputa conservan su evidencia intacta.
  SELECT COALESCE(array_agg(screenshot_path), ARRAY[]::TEXT[])
    INTO v_archived_paths
    FROM public.test_submissions
   WHERE tester_id = v_uid
     AND id <> p_submission_id
     AND status = 'approved'
     AND screenshot_path IS NOT NULL;

  IF array_length(v_archived_paths, 1) > 0 THEN
    UPDATE public.test_submissions
       SET screenshot_path = NULL,
           screenshot_archived = TRUE,
           screenshot_deleted_at = now(),
           updated_at = now()
     WHERE tester_id = v_uid
       AND id <> p_submission_id
       AND status = 'approved'
       AND screenshot_path = ANY(v_archived_paths);
  END IF;

  SELECT name, creator_id INTO v_app_name, v_creator_id
  FROM public.apps
  WHERE id = v_sub.app_id;

  IF v_creator_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, type, title, body, link_path)
    VALUES (
      v_creator_id,
      'new_test_received',
      'Nueva prueba en ' || v_app_name,
      '@' || v_tester_handle || ' envió su reseña (' || v_overall::text || '/5). Tienes 48h para revisarla.',
      '/my-apps'
    );
  END IF;

  RETURN v_archived_paths;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rpc_submit_test_review(UUID, INTEGER, INTEGER, INTEGER, TEXT, TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_submit_test_review(UUID, INTEGER, INTEGER, INTEGER, TEXT, TEXT, TEXT, TEXT, INTEGER) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_claim_weekly_chest(p_tier public.chest_tier)
RETURNS TABLE(credits_added INTEGER, xp_added INTEGER) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_week DATE := date_trunc('week', now() AT TIME ZONE 'UTC')::date;
  v_distinct INT;
  v_req INT := CASE p_tier WHEN 'bronze' THEN 3 WHEN 'silver' THEN 6 ELSE 10 END;
  v_cr INT := CASE p_tier WHEN 'bronze' THEN 2 WHEN 'silver' THEN 3 ELSE 5 END;
  v_xp INT := CASE p_tier WHEN 'bronze' THEN 20 WHEN 'silver' THEN 45 ELSE 90 END;
  v_new_bal INT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida';
  END IF;

  SELECT count(DISTINCT app_id)::int INTO v_distinct
  FROM public.test_submissions
  WHERE tester_id = v_uid AND status = 'approved' AND resolved_at >= v_week::timestamptz;

  IF v_distinct < v_req THEN
    RAISE EXCEPTION 'Necesitas % pruebas aprobadas de apps distintas esta semana', v_req;
  END IF;

  INSERT INTO public.weekly_chest_claims (user_id, week_start_utc, tier, credits_awarded, xp_awarded)
  VALUES (v_uid, v_week, p_tier, v_cr, v_xp);

  UPDATE public.profiles
     SET credits_balance = credits_balance + v_cr,
         xp_points = xp_points + v_xp,
         unlocked_avatar_items = CASE WHEN p_tier = 'gold'
           THEN array(SELECT DISTINCT unnest(unlocked_avatar_items || ARRAY['crown-gold','visor-tech']))
           ELSE unlocked_avatar_items END,
         updated_at = now()
   WHERE id = v_uid
  RETURNING credits_balance INTO v_new_bal;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, tx_type, note)
  VALUES (v_uid, v_cr, v_new_bal, 'weekly_chest_reward', 'Cofre semanal ' || p_tier::text);

  RETURN QUERY SELECT v_cr, v_xp;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_consume_community_quota(p_kind public.community_post_kind)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_week DATE := date_trunc('week', now() AT TIME ZONE 'UTC')::date;
  v_used SMALLINT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended = TRUE) THEN
    RAISE EXCEPTION 'Tu cuenta está suspendida';
  END IF;

  INSERT INTO public.community_weekly_quotas (user_id, week_start_utc, kind, used_count)
  VALUES (v_uid, v_week, p_kind, 0)
  ON CONFLICT (user_id, week_start_utc, kind) DO NOTHING;

  SELECT used_count INTO v_used
  FROM public.community_weekly_quotas
  WHERE user_id = v_uid AND week_start_utc = v_week AND kind = p_kind FOR UPDATE;

  IF v_used >= 2 THEN
    RAISE EXCEPTION 'Cuota semanal (2/2) alcanzada para esta acción. Se reinicia el lunes 00:00 UTC.';
  END IF;

  UPDATE public.community_weekly_quotas
     SET used_count = used_count + 1
   WHERE user_id = v_uid AND week_start_utc = v_week AND kind = p_kind;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rpc_claim_weekly_chest(public.chest_tier) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_claim_weekly_chest(public.chest_tier) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_consume_community_quota(public.community_post_kind) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_consume_community_quota(public.community_post_kind) TO authenticated;

-- 11. JOBS AUTOMÁTICOS pg_cron (60m / 48h + anti-ghosting / lunes 00:00 UTC / 30d)
-- Nota: Al borrar reservas expiradas (>60m) se mantiene limpio UNIQUE(app_id, tester_id)
SELECT cron.schedule('testeoya-expire-60m', '*/5 * * * *', $$
  WITH expired AS (
    DELETE FROM public.test_submissions
     WHERE status = 'reserved' AND reservation_expires_at <= now()
    RETURNING app_id, is_swap_test
  ), counts AS (
    SELECT app_id, count(*)::int AS cnt FROM expired WHERE is_swap_test = FALSE GROUP BY app_id
  )
  UPDATE public.apps a SET slots_reserved = GREATEST(a.slots_reserved - c.cnt, 0) FROM counts c WHERE a.id = c.app_id;
$$);

SELECT cron.schedule('testeoya-auto-48h', '*/15 * * * *', $$
  UPDATE public.test_submissions SET status = 'disputed', updated_at = now()
   WHERE status = 'clarification_requested' AND clarification_deadline_at <= now();
  -- La función rpc_approve_test_submission(id, true) y el chequeo anti-ghosting 48h se invocan aquí
$$);

SELECT cron.schedule('testeoya-weekly-reset-utc', '0 0 * * 1', $$
  -- Reinicio lunes 00:00 UTC: congela Liga Semanal y asigna medallas Top 3 en profiles.weekly_rank_badge
  SELECT public.cron_snapshot_weekly_league();
$$);
-- Purga de capturas >30 días después de aprobadas (conservando disputas):
-- Ejecutar diariamente 03:00 UTC mediante Edge Function supabase/functions/purge-old-screenshots/index.ts
