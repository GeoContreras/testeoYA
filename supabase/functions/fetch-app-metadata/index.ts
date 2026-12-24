/**
 * TesteoYA — Supabase Edge Function: Lectura de metadatos Open Graph + fallback Google Favicon (128px).
 * Bloquea esquemas peligrosos, credenciales incrustadas, IPs privadas/locales (incluyendo resolución DNS)
 * y redirecciones inseguras, con límite estricto de tamaño de respuesta.
 */

const BLOCKED_SCHEMES = /^\s*(javascript|data|file|vbscript|blob):/i;
const PRIVATE_OR_LOCAL_IP_OR_HOST =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\.\d+\.\d+|169\.254\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|\[?::1\]?|\[?::\]?|\[?fe[89ab][0-9a-f]:.*\]?|\[?fc[0-9a-f]{2}:.*\]?|\[?fd[0-9a-f]{2}:.*\]?|\[?::ffff:(127\.|10\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.).*\]?)$/i;

const MAX_HTML_BYTES = 65_536;

interface DenoRuntimeLike {
  resolveDns?: (query: string, recordType: 'A' | 'AAAA') => Promise<string[]>;
}

function getDenoRuntime(): DenoRuntimeLike | null {
  const g = globalThis as unknown as {Deno?: DenoRuntimeLike};
  return g.Deno ?? null;
}

function isPrivateOrLocalAddress(hostOrIp: string): boolean {
  const clean = hostOrIp.trim().toLowerCase().replace(/\.$/, '');
  if (!clean) return true;
  return (
    PRIVATE_OR_LOCAL_IP_OR_HOST.test(clean) ||
    clean.endsWith('.local') ||
    clean.endsWith('.internal') ||
    clean.endsWith('.localhost')
  );
}

function isSafePublicHttpsUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed || BLOCKED_SCHEMES.test(trimmed) || !/^https:\/\//i.test(trimmed)) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.trim().toLowerCase().replace(/\.$/, '');
    if (
      parsed.protocol !== 'https:' ||
      !host.includes('.') ||
      parsed.username ||
      parsed.password ||
      isPrivateOrLocalAddress(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function resolvesOnlyToPublicIps(hostname: string): Promise<boolean> {
  const deno = getDenoRuntime();
  if (!deno?.resolveDns) return true;
  try {
    const [ipv4s, ipv6s] = await Promise.all([
      deno.resolveDns(hostname, 'A').catch(() => [] as string[]),
      deno.resolveDns(hostname, 'AAAA').catch(() => [] as string[]),
    ]);
    const allIps = [...ipv4s, ...ipv6s];
    if (allIps.length === 0) return false;
    return allIps.every((ip) => !isPrivateOrLocalAddress(ip));
  } catch {
    return false;
  }
}

async function readBoundedText(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) return (await res.text()).slice(0, maxBytes);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const {done, value} = await reader.read();
      if (done || !value) break;
      const remaining = maxBytes - total;
      const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value;
      chunks.push(slice);
      total += slice.byteLength;
      if (total >= maxBytes) break;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', {fatal: false}).decode(merged);
}

function extractMeta(html: string, property: string): string | null {
  const regex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const match = html.match(regex);
  return match ? match[1].trim() : null;
}

export async function fetchAppMetadataHandler(rawUrl: string) {
  const parsed = isSafePublicHttpsUrl(rawUrl);
  if (!parsed) {
    return {error: 'URL inválida o no permitida: usa un dominio público con https://'};
  }

  const domain = parsed.hostname.replace(/^www\./, '');
  const faviconFallback = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    let currentUrl = parsed;
    let res: Response | null = null;

    // Follow at most 2 redirects manually, verifying public hostname + resolved IPs on every hop.
    for (let hop = 0; hop < 3; hop++) {
      const dnsSafe = await resolvesOnlyToPublicIps(currentUrl.hostname);
      if (!dnsSafe) {
        clearTimeout(timeout);
        return {title: null, description: null, logoUrl: faviconFallback};
      }

      res = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {'User-Agent': 'TesteoYA-MetadataBot/1.0'},
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) break;
        const resolved = new URL(location, currentUrl).toString();
        const safeHop = isSafePublicHttpsUrl(resolved);
        if (!safeHop) {
          clearTimeout(timeout);
          return {title: null, description: null, logoUrl: faviconFallback};
        }
        currentUrl = safeHop;
        continue;
      }
      break;
    }
    clearTimeout(timeout);

    if (!res || !res.ok) {
      return {title: null, description: null, logoUrl: faviconFallback};
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html')) {
      return {title: null, description: null, logoUrl: faviconFallback};
    }

    const html = await readBoundedText(res, MAX_HTML_BYTES);
    const ogTitle = extractMeta(html, 'og:title');
    const ogDescription = extractMeta(html, 'og:description') ?? extractMeta(html, 'description');
    const ogImage = extractMeta(html, 'og:image');

    const safeLogoUrl = ogImage ? isSafePublicHttpsUrl(ogImage) : null;

    return {
      title: ogTitle ? ogTitle.slice(0, 40) : null,
      description: ogDescription ? ogDescription.slice(0, 100) : null,
      logoUrl: safeLogoUrl ? safeLogoUrl.toString() : faviconFallback,
    };
  } catch {
    return {title: null, description: null, logoUrl: faviconFallback};
  }
}
