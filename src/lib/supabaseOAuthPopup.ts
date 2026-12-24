import type {SupabaseClient} from '@supabase/supabase-js';

interface OAuthCallbackPayload {
  type?: string;
  code?: string | null;
  error?: string | null;
  errorDescription?: string | null;
  accessToken?: string | null;
  refreshToken?: string | null;
}

interface PopupOAuthResult {
  status: 'authenticated' | 'cancelled';
}

function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

/**
 * Runs Supabase Google OAuth inside a popup window so Google's login screen
 * works cleanly even when the app is opened inside an embedded iframe.
 */
export async function runSupabaseGooglePopupOAuth(
  client: SupabaseClient
): Promise<PopupOAuthResult> {
  const redirectTo = `${window.location.origin}/auth/callback`;
  const {data, error} = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {prompt: 'select_account'},
    },
  });

  if (error) {
    throw new Error(error.message);
  }
  if (!data?.url) {
    throw new Error('No se pudo iniciar el acceso con Google. Inténtalo de nuevo.');
  }

  const width = 540;
  const height = 680;
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
  const features = `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;

  let oauthUrl: URL;
  try {
    oauthUrl = new URL(data.url);
    if (oauthUrl.protocol !== 'https:') {
      throw new Error('URL de autenticación inválida.');
    }
  } catch {
    throw new Error('No se pudo validar el enlace de autenticación con Google.');
  }

  // Open the Supabase/Google provider URL directly in a popup (never an app route).
  const popup = window.open(oauthUrl.toString(), 'testeoya_google_oauth', features);
  if (!popup) {
    throw new Error(
      'El navegador bloqueó la ventana emergente. Permite ventanas emergentes para este sitio e inténtalo de nuevo.'
    );
  }

  return new Promise<PopupOAuthResult>((resolve, reject) => {
    let settled = false;
    let pollTimer: number | null = null;

    const cleanup = () => {
      window.removeEventListener('message', handleMessage);
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const finish = (outcome: PopupOAuthResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(outcome);
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (event.source !== popup) return;
      const payload = event.data as OAuthCallbackPayload | null;
      if (!payload || payload.type !== 'SUPABASE_OAUTH_CALLBACK') return;

      if (payload.error) {
        fail(new Error(payload.errorDescription || payload.error));
        return;
      }

      if (payload.code) {
        void client.auth
          .exchangeCodeForSession(payload.code)
          .then(({error: exchangeError}) => {
            if (exchangeError) {
              fail(new Error(exchangeError.message));
            } else {
              finish({status: 'authenticated'});
            }
          })
          .catch((err: unknown) => {
            fail(err instanceof Error ? err : new Error('No se pudo validar el código de acceso.'));
          });
        return;
      }

      if (payload.accessToken && payload.refreshToken) {
        void client.auth
          .setSession({
            access_token: payload.accessToken,
            refresh_token: payload.refreshToken,
          })
          .then(({error: sessionError}) => {
            if (sessionError) {
              fail(new Error(sessionError.message));
            } else {
              finish({status: 'authenticated'});
            }
          })
          .catch((err: unknown) => {
            fail(err instanceof Error ? err : new Error('No se pudo activar la sesión de Google.'));
          });
        return;
      }

      fail(new Error('No se pudo completar la verificación con Google. Inténtalo de nuevo.'));
    };

    window.addEventListener('message', handleMessage);

    pollTimer = window.setInterval(() => {
      if (!popup.closed) return;
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
      // Small delay so a final postMessage delivered right before close wins first.
      window.setTimeout(() => {
        if (settled) return;
        void client.auth
          .getSession()
          .then(({data: sessionData}) => {
            if (sessionData.session?.user) {
              finish({status: 'authenticated'});
            } else {
              finish({status: 'cancelled'});
            }
          })
          .catch(() => {
            finish({status: 'cancelled'});
          });
      }, 300);
    }, 500);
  });
}
