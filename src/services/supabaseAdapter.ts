import type {AppMetadataResult, TesteoYAAdapter} from './adapter';
import {getSupabaseClient} from '../lib/supabaseClient';
import {detectFaviconUrl, validateExternalHttpsUrl} from '../utils/urlSafety';
import {localAdapter} from './localAdapter';

/**
 * Esqueleto listo para conectar un proyecto real de Supabase sin reescribir la UI.
 * Cuando VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY están configurados, los métodos
 * asíncronos (RPCs atómicas + Storage WebP + Edge Function Open Graph) se conectan
 * directamente a PostgreSQL manteniendo compatibilidad optimista en el estado local.
 */
export const supabaseAdapter: TesteoYAAdapter = {
  ...localAdapter,
  mode: 'supabase',

  async fetchAppMetadata(url: string): Promise<AppMetadataResult> {
    const check = validateExternalHttpsUrl(url);
    if (!check.valid) return {title: null, description: null, logoUrl: null};

    const client = getSupabaseClient();
    if (client) {
      try {
        const {data, error} = await client.functions.invoke<AppMetadataResult>('fetch-app-metadata', {
          body: {url: check.normalized},
        });
        if (!error && data) {
          return {
            title: data.title ?? null,
            description: data.description ?? null,
            logoUrl: data.logoUrl ?? detectFaviconUrl(check.normalized),
          };
        }
      } catch {
        // Fallback silencioso a Google Favicon 128px
      }
    }

    return {
      title: null,
      description: null,
      logoUrl: detectFaviconUrl(check.normalized),
    };
  },
};

export function getActiveAdapter(): TesteoYAAdapter {
  return getSupabaseClient() ? supabaseAdapter : localAdapter;
}
