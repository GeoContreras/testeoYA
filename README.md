# TesteoYA

Plataforma colaborativa de testing y reseñas estructuradas de software entre creadores independientes, con economía de créditos en custodia (*escrow*) y evidencia verificable mediante capturas de pantalla.

---

## Qué resuelve

Conseguir testers reales para una app web, móvil o repositorio sin pagar agencias ni recibir comentarios vacíos. En **TesteoYA**, cada creador prueba proyectos de la comunidad con criterios estructurados (estabilidad, UX, utilidad y captura obligatoria en WebP) para ganar créditos y luego usarlos para recibir pruebas de calidad en su propia app.

## Funcionalidades principales

- **Directorio de campañas de testing:** filtros por categoría, búsqueda, estados de cupo y reserva de slots con temporizador.
- **Reseñas estructuradas con evidencia:** calificación por dimensiones, primera impresión, qué funcionó, bugs/mejoras y captura obligatoria comprimida automáticamente a WebP en cliente.
- **Economía de créditos en custodia (Escrow):** los créditos se bloquean al publicar una campaña y se liberan solo al aprobar la prueba, con flujo de aclaraciones y resolución de disputas.
- **Comunidad y Swaps 1 a 1:** intercambio directo de pruebas, hilos de discusión, encuestas y cuotas diarias anti-spam.
- **Ligas y cofres semanales:** ranking transparente y recompensas por pruebas aprobadas en distintas apps.
- **Panel de moderación:** gestión de disputas, reportes, suspensión de cuentas y bitácora de auditoría (`admin_audit_logs`).
- **PWA instalable:** soporte offline básico, modo claro/oscuro y diseño responsivo.

## Stack técnico

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, `vite-plugin-pwa` |
| Autenticación | Supabase Auth (Google OAuth 2.0 con PKCE) |
| Base de datos y lógica | Supabase Postgres con Row Level Security (RLS) y RPCs `SECURITY DEFINER` |
| Almacenamiento | Supabase Storage (bucket privado `test-screenshots` con URLs firmadas) |
| Despliegue | Vercel (SPA estática con cabeceras de seguridad en `vercel.json`) |

## Seguridad integrada

- **Sin contraseñas almacenadas:** el acceso funciona exclusivamente mediante **Google OAuth 2.0 (PKCE)** delegado en Supabase Auth; la aplicación no solicita, almacena ni expone contraseñas.
- **Aislamiento de datos (RLS):** todas las tablas en `public` tienen Row Level Security habilitado. Los perfiles públicos se exponen únicamente a través de la vista `public.public_profiles` sin filtrar correos ni datos privados.
- **Operaciones críticas en servidor (RPCs):** reservas, aprobaciones, escrow, votos, swaps, cofres y moderación se ejecutan mediante funciones `SECURITY DEFINER` que validan `auth.uid()` y reglas de negocio en Postgres.
- **Evidencia privada:** las capturas se suben al bucket privado `test-screenshots` (solo `image/webp`, límite de tamaño estricto) y se sirven con URLs firmadas temporales.
- **Endurecimiento HTTP:** `vercel.json` configura `Content-Security-Policy` (`frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` y `Strict-Transport-Security`.
- **Anti-SSRF y validación de URLs:** validación estricta de URLs externas (`https://`) bloqueando IPs privadas, credenciales embebidas y esquemas peligrosos.

## Requisitos previos

- Node.js 20 o superior
- Cuenta y proyecto en [Supabase](https://supabase.com/) con proveedor Google OAuth configurado
- Cuenta en [Vercel](https://vercel.com/) para despliegue en producción

## Instalación local

1. **Clona el repositorio e instala dependencias:**
   ```bash
   git clone https://github.com/GeoContreras/testeoYA.git
   cd testeoYA
   npm install
   ```

2. **Configura las variables de entorno:**
   Copia `.env.example` a `.env` y completa tus credenciales públicas de Supabase:
   ```bash
   cp .env.example .env
   ```
   Variables requeridas en frontend:
   - `VITE_SUPABASE_URL`: URL de tu proyecto Supabase.
   - `VITE_SUPABASE_ANON_KEY`: clave pública (`anon` / `publishable`) de Supabase.

   > **Importante:** nunca expongas `SUPABASE_SERVICE_ROLE_KEY` ni claves privadas con el prefijo `VITE_`. El archivo `.env` está excluido en `.gitignore`.

3. **Configura la base de datos en Supabase:**
   - Ejecuta `supabase/schema.sql` y `supabase/rpcs_complete.sql` en el **SQL Editor** de Supabase.
   - En **Authentication → Providers**, activa **Google**.
   - En **Authentication → URL Configuration**, añade `http://localhost:3000/auth/callback` en *Redirect URLs*.

4. **Inicia el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   La aplicación quedará disponible en `http://localhost:3000`.

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo local (`server.ts` + Vite) |
| `npm run lint` | Verificación estática de tipos con TypeScript (`tsc --noEmit`) |
| `npm run build` | Compila la aplicación optimizada para producción en `dist/` |
| `npm run preview` | Previsualiza localmente el build generado en `dist/` |

## Despliegue en Vercel

1. Importa el repositorio `GeoContreras/testeoYA` en Vercel.
2. Verifica la configuración del build:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Añade en **Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Despliega el proyecto y agrega tu dominio final en **Supabase → Authentication → URL Configuration**:
   - **Site URL:** `https://tu-dominio.vercel.app`
   - **Redirect URLs:** `https://tu-dominio.vercel.app/auth/callback`

## Licencia

Proyecto privado / todos los derechos reservados por su autor.
