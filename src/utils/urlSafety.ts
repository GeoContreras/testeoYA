const BLOCKED_SCHEME_PATTERN = /^\s*(javascript|data|file|vbscript|blob):/i;

const PRIVATE_OR_LOCAL_HOST_PATTERN =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|10\.\d+\.\d+\.\d+|169\.254\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|\[?::1\]?|\[?fe80:.*\]?|\[?fc[0-9a-f]{2}:.*\]?|\[?fd[0-9a-f]{2}:.*\]?)$/i;

interface UrlValidationResult {
  valid: boolean;
  normalized: string;
  hostname: string;
  error?: string;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!clean) return true;
  if (PRIVATE_OR_LOCAL_HOST_PATTERN.test(clean)) return true;
  if (clean.endsWith('.local') || clean.endsWith('.internal')) return true;
  return false;
}

export function validateExternalHttpsUrl(raw: string): UrlValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {valid: false, normalized: '', hostname: '', error: 'Ingresa una URL válida.'};
  }
  if (BLOCKED_SCHEME_PATTERN.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      hostname: '',
      error: 'Esquema bloqueado por seguridad. Usa exclusivamente enlaces https://.',
    };
  }
  if (!/^https:\/\//i.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      hostname: '',
      error: 'El enlace debe comenzar estrictamente con https://.',
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalized: '',
        hostname: '',
        error: 'Dominio inválido. Ejemplo: https://miapp.com',
      };
    }
    if (parsed.username || parsed.password) {
      return {
        valid: false,
        normalized: '',
        hostname: '',
        error: 'Por seguridad no se permiten enlaces con usuario o contraseña incrustados.',
      };
    }
    if (isPrivateOrLocalHostname(parsed.hostname)) {
      return {
        valid: false,
        normalized: '',
        hostname: '',
        error: 'Por seguridad no se permiten direcciones locales ni redes privadas.',
      };
    }
    return {
      valid: true,
      normalized: parsed.toString(),
      hostname: parsed.hostname.replace(/^www\./, ''),
    };
  } catch {
    return {
      valid: false,
      normalized: '',
      hostname: '',
      error: 'Formato de URL inválido.',
    };
  }
}

export function detectFaviconUrl(targetUrl: string): string | null {
  const check = validateExternalHttpsUrl(targetUrl);
  if (!check.valid) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(check.hostname)}&sz=128`;
}

export function getAppInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'TY';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
