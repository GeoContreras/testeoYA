# PROJECT_CONTEXT.md — TesteoYA

## 1. Identidad del proyecto
- **Nombre:** TesteoYA
- **Propósito en una frase:** Intercambio editorial de pruebas de software entre creadores independientes con economía de créditos en custodia (escrow) y evidencia real en capturas.
- **Usuario objetivo:** Creadores independientes (indie hackers, developers, diseñadores de producto) que necesitan feedback real y estructurado de sus apps web, móviles o repos.
- **Dolor principal que resuelve:** Conseguir testers reales sin pagar agencias ni recibir comentarios vacíos ("muy buena app").
- **Diferenciador real:** Economía justa de créditos en custodia, capturas obligatorias en WebP, aclaraciones/disputas moderadas, swaps 1 a 1 y ligas/cofres semanales.

## 2. Stack técnico
- **Frontend:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react` + `vite-plugin-pwa`.
- **Backend/API:** Supabase (Auth OAuth Google PKCE, Postgres con RLS y RPCs `SECURITY DEFINER`, Storage privado `test-screenshots`, Edge Functions en `supabase/functions/`). `server.ts` (Express) solo se usa en entorno local.
- **Base de datos / persistencia:** Supabase Postgres (`supabase/schema.sql`) + fallback local en `localStorage` (`src/services/local/*`) cuando Supabase no está configurado.
- **Despliegue:** Vercel (`vercel.json`, SPA estática desde `dist/`).

## 3. Estructura de carpetas (relevante)
```
src/
  context/      -> AppContext.tsx (AppUiContext + AppDataContext, router basado en History API)
  hooks/        -> useAppUi, useSessionActions, useTestingActions, useCommunityActions, useAdminActions, useOnlineStatus, usePWAInstall, usePresence, useAnimatedNumber
  lib/          -> supabaseClient, supabaseSync (fetch workspace/public + upload/signed URLs), supabaseMutations (RPCs), supabaseOAuthPopup
  services/     -> adapter, supabaseAdapter, localAdapter, local/* (motor fallback offline/demo)
  components/   -> layout/ (AppShell, TopHeader, HeaderUserMenu, HeaderNotifications, MobileTabBar, ShellOverlays), common/ (AppLogo), ui/ (ModalShell, Skeleton, ErrorBoundary, EmptyStateGlyph)
  features/     -> landing/, directory/, reviews/, publish/, community/, leaderboard/, profile/, notifications/, auth/, admin/, avatar-builder/
  utils/        -> urlSafety, imageCompressor, rankings, gamification, timers, reviewDrafts, swapStatus, categories
supabase/
  schema.sql    -> Tablas, índices, políticas RLS, vistas y políticas de Storage
  functions/    -> fetch-app-metadata, purge-old-screenshots
```

## 4. Identidad visual actual
- **Paleta de colores:**
  - *Light:* lienzo `#FAFAFA`, superficie `#FFFFFF`, sutil `#F4F4F5`, borde `#E4E4E7`, tinta `#09090B` / `#52525B` / `#5F5F68`, acento `#2563EB`.
  - *Dark:* lienzo `#09090B`, superficie `#111113`, sutil `#18181B`, borde `#27272A`, tinta `#FAFAFA` / `#A1A1AA` / `#94949E`, acento `#2563EB` (botones) / `#60A5FA` (texto/iconos).
- **Tipografía principal / secundaria:** `Plus Jakarta Sans` (UI y display) + `JetBrains Mono` (métricas, créditos, códigos, `tabular-nums`).
- **Set de iconos en uso:** `lucide-react`.
- **Estilo general:** Directorio editorial técnico minimalista (inspiración Linear/Vercel), alto contraste, bordes hairline y datos estructurados.

## 5. Zonas sensibles de ESTE proyecto (no tocar sin pedido explícito)
- **Autenticación / sesiones:** `src/lib/supabaseOAuthPopup.ts`, `public/auth/callback/index.html`, `src/hooks/useSessionActions.ts` (`hydrateFromSession`, `signInWithGoogle`).
- **Economía de créditos y escrow:** RPCs en Supabase (`rpc_create_app_campaign`, `rpc_reserve_test_slot`, `rpc_approve_test_submission`, `rpc_claim_weekly_chest`, `rpc_admin_resolve_dispute`) y `src/lib/supabaseMutations.ts`.
- **Moderación / Admin:** `src/hooks/useAdminActions.ts`, `src/features/admin/*`, `public.is_admin()` en `supabase/schema.sql`.
- **Seguridad de URLs y Storage:** `src/utils/urlSafety.ts`, `src/utils/imageCompressor.ts`, bucket `test-screenshots` y políticas RLS en `supabase/schema.sql`.

## 6. Seguridad — dónde viven los secretos y qué está protegido
- **Variables de entorno usadas:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (públicas en frontend); `TURNSTILE_SECRET_KEY`, `APP_URL`, `PORT` (solo en `server.ts` local).
- **Dónde se usan:** Ninguna clave privada ni `service_role` se empaqueta en `src/` ni `dist/`. `.gitignore` excluye `.env*` (salvo `.env.example`).
- **Reglas de acceso a datos:** RLS habilitado en todas las tablas de `public` en `supabase/schema.sql`; vista `public.public_profiles` para lectura pública segura; bucket `test-screenshots` privado con límites de tamaño/MIME.
- **Último chequeo de seguridad:** 2026-12-23 — Auditoría integral OWASP, RLS/Storage, CSP/Clickjacking y validación de `logoUrl`.

## 7. Herramientas/servicios en uso y su tier
- **Vercel:** Hobby (Free) — SPA estática + cabeceras HTTP en `vercel.json`.
- **Supabase:** Free tier — Auth, Postgres, Storage privado (`test-screenshots`) y Edge Functions.

## 8. Historial corto de cambios recientes
- **2026-12-23:** Endurecimiento integral aplicado:
  - Seguridad: `X-Frame-Options: DENY`, `frame-ancestors 'none'`, validación estricta de `logoUrl`, RLS (`public_profiles`, `profiles_update_safe_own`, `votes_own`, `comments_insert`, `notifications_update_own`), bucket `test-screenshots` y 6 índices B-Tree en `supabase/schema.sql`, `navigateFallbackDenylist` en PWA.
  - Optimización: eliminada doble hidratación de Google OAuth, mutaciones optimistas en `toggleHelpful`/`addComment`/`votePoll`, caché de fallback `public_profiles`, `useRef` en barra de scroll de `LandingHeader`, `Map` O(1) en `DirectoryPage` y `rankings.ts`, `try/catch` en `localStorage`, limpieza de `devDependencies`.
  - Diseño & A11y: contraste WCAG AA en dark mode (`.btn-primary` `#2563EB` y `--status-danger-bg`), trampa/restauración de foco + bloqueo de scroll en `ModalShell`, `:focus-visible` en campos, sin *card-in-card* en `ReviewCard`, `SwapCard` semántico, `aria-label` y `aria-current`.
  - Producción & Storage: repo publicado en `GeoContreras/testeoYA` y desplegado en `https://testeo-ya.vercel.app`; `README.md`, `.gitignore` endurecido y `sourcemap: false`; política de 1 captura reciente por app (`rpc_approve_test_submission` + `screenshots_delete_archived_by_participant`), tope de 10 reseñas recientes en perfil/app (`ProfileActivityLists.tsx`, `AppDetailPage.tsx`) y `rpc_admin_delete_submission` con reversión completa de ledger/XP/escrow.
- **2026-12-24:** Renovación del sistema de avatares a **Retratos Editoriales Indie** (`IndiePortraitSvg.tsx`, `avatarCatalog.ts`, `ModularAvatar.tsx`, `AvatarBuilder.tsx`): soporte Hombre y Mujer, 12 peinados, 6 tonos de piel, 8 colores de cabello, 8 expresiones, 6 bocas, 5 estilos de barba/bigote, 6 gafas/visores, 8 sombreros/accesorios, 6 prendas, 3 aretes, 8 insignias y 8 fondos editoriales con miniaturas visuales en el editor (100% retrocompatible con `avatar_config` JSONB).
