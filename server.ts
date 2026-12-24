import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import {createServer as createViteServer} from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const NOOP_VITE_CLIENT = `
export class ErrorOverlay {}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export function updateStyle(id, content) {
  let style = document.querySelector(\`style[data-vite-dev-id="\${CSS.escape(id)}"]\`);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = document.querySelector(\`style[data-vite-dev-id="\${CSS.escape(id)}"]\`);
  if (style) style.remove();
}
`;

const OAUTH_CALLBACK_HTML = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>TesteoYA — Autenticación</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        font-family: system-ui, -apple-system, sans-serif;
        background: #ffffff;
        color: #111111;
      }
      p {
        font-size: 14px;
        color: #52525b;
        text-align: center;
        padding: 0 24px;
      }
    </style>
  </head>
  <body>
    <p id="status">Completando inicio de sesión con Google…</p>
    <script>
      (function () {
        var search = new URLSearchParams(window.location.search);
        var hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        var payload = {
          type: 'SUPABASE_OAUTH_CALLBACK',
          code: search.get('code') || null,
          error: search.get('error') || hash.get('error') || null,
          errorDescription: search.get('error_description') || hash.get('error_description') || null,
          accessToken: hash.get('access_token') || null,
          refreshToken: hash.get('refresh_token') || null,
        };
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(payload, window.location.origin);
          window.close();
          var el = document.getElementById('status');
          if (el) {
            el.textContent = payload.error
              ? 'No se pudo completar el acceso. Puedes cerrar esta ventana.'
              : 'Acceso verificado. Puedes cerrar esta ventana.';
          }
        } else {
          window.location.replace('/' + window.location.search + window.location.hash);
        }
      })();
    </script>
  </body>
</html>`;

const PROD_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 40;
const rateBuckets = new Map<string, RateLimitBucket>();

function checkApiRateLimit(ip: string): {allowed: boolean; retryAfterSec: number} {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [key, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }
  const existing = rateBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(ip, {count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS});
    return {allowed: true, retryAfterSec: 0};
  }
  existing.count += 1;
  if (existing.count > RATE_LIMIT_MAX_REQUESTS) {
    return {allowed: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000))};
  }
  return {allowed: true, retryAfterSec: 0};
}

function isAllowedOrigin(req: express.Request): boolean {
  const origin = req.headers.origin || req.headers.referer;
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    const requestHost = (req.headers.host || '').toLowerCase();
    if (requestHost && parsed.host.toLowerCase() === requestHost) return true;
    const configuredAppUrl = process.env.APP_URL;
    if (configuredAppUrl) {
      const configured = new URL(configuredAppUrl);
      if (parsed.origin === configured.origin) return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({limit: '64kb'}));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
    );
    if (IS_PROD) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      res.setHeader('Content-Security-Policy', PROD_CSP);
    }
    next();
  });

  app.use('/api', (req, res, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !isAllowedOrigin(req)) {
      res.status(403).json({error: 'Origen no autorizado.'});
      return;
    }
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const limit = checkApiRateLimit(clientIp);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({
        error: 'Demasiadas solicitudes. Intenta nuevamente en unos segundos.',
      });
      return;
    }
    next();
  });

  app.get('/api/security/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      turnstileEnabled: Boolean(process.env.TURNSTILE_SECRET_KEY),
    });
  });

  app.post('/api/security/verify-turnstile', async (req, res) => {
    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret) {
      res.json({ok: true, enabled: false});
      return;
    }
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (!token || token.length > 2048) {
      res.status(400).json({ok: false, error: 'Falta verificación anti-bot.'});
      return;
    }
    try {
      const form = new URLSearchParams();
      form.set('secret', secret);
      form.set('response', token);
      if (req.ip) form.set('remoteip', req.ip);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const data = (await verifyRes.json()) as {success?: boolean};
      if (!data.success) {
        res.status(403).json({ok: false, error: 'Verificación anti-bot inválida o expirada.'});
        return;
      }
      res.json({ok: true, enabled: true});
    } catch {
      res.status(502).json({ok: false, error: 'No se pudo verificar la protección anti-bot.'});
    }
  });

  app.get(['/auth/callback', '/auth/callback/'], (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    );
    res.send(OAUTH_CALLBACK_HTML);
  });

  if (!IS_PROD) {
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(NOOP_VITE_CLIENT);
    });

    const vite = await createViteServer({
      server: {middlewareMode: true, hmr: false, ws: false},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TesteoYA server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
