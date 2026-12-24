import React from 'react';
import {ExternalLink, WifiOff} from 'lucide-react';
import type {ExternalLinkPrompt, ToastMessage} from '../../hooks/useAppUi';
import {usePresence, useRetainedValue} from '../../hooks/usePresence';
import {useAppUiState} from '../../context/AppContext';
import {validateExternalHttpsUrl} from '../../utils/urlSafety';
import {ModalShell} from '../ui/ModalShell';
import {ToastBanner} from '../ui/ToastBanner';

interface ShellOverlaysProps {
  isOnline: boolean;
  toast: ToastMessage | null;
  externalPrompt: ExternalLinkPrompt | null;
  showIOSGuide: boolean;
  onCloseExternal: () => void;
  onCloseIOSGuide: () => void;
}

export const ShellOverlays: React.FC<ShellOverlaysProps> = ({
  isOnline,
  toast,
  externalPrompt,
  showIOSGuide,
  onCloseExternal,
  onCloseIOSGuide,
}) => {
  const {tr} = useAppUiState();
  const offlinePresence = usePresence(!isOnline, 180);
  const retainedExternal = useRetainedValue(externalPrompt);

  return (
    <>
      {offlinePresence.mounted && (
        <div
          className={`fixed bottom-16 md:bottom-5 left-4 z-50 flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md text-[var(--status-warn)] shadow-[0_8px_24px_rgba(9,9,11,0.08)] ${
            offlinePresence.exiting ? 'animate-toast-exit pointer-events-none' : 'animate-toast-enter'
          }`}
        >
          <WifiOff className="w-3.5 h-3.5" />
          {tr('Sin conexión a internet.', 'No internet connection.')}
        </div>
      )}

      <ToastBanner toast={toast} position="bottom-right" />

      {retainedExternal && (() => {
        const safeCheck = validateExternalHttpsUrl(retainedExternal.url);
        return (
          <ModalShell
            open={Boolean(externalPrompt)}
            title={tr('Abrir enlace externo', 'Open external link')}
            onClose={onCloseExternal}
          >
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {tr('Estás saliendo de TesteoYA hacia el sitio de ', 'You are leaving TesteoYA for ')}
              <strong className="text-[var(--text-primary)]">{retainedExternal.appName}</strong>.{' '}
              {tr(
                'TesteoYA no aloja ejecutables; evita ingresar contraseñas personales y revisa las instrucciones del creador cuando estén disponibles.',
                'TesteoYA does not host executables; avoid entering personal passwords and check the creator instructions when available.'
              )}
            </p>
            <div className="mt-3 px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] font-mono text-xs text-[var(--text-primary)] break-all">
              {safeCheck.valid ? safeCheck.normalized : retainedExternal.url}
            </div>
            {!safeCheck.valid && (
              <p className="mt-2 text-xs text-[var(--status-danger)]">
                {tr(
                  'Este enlace fue bloqueado porque no es una dirección https:// segura.',
                  'This link was blocked because it is not a safe https:// URL.'
                )}
              </p>
            )}
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onCloseExternal}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                {tr('Cancelar', 'Cancel')}
              </button>
              {safeCheck.valid && (
                <a
                  href={safeCheck.normalized}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onCloseExternal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg btn-primary"
                >
                  {tr('Continuar al sitio', 'Continue to site')}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </ModalShell>
        );
      })()}

      <ModalShell
        open={showIOSGuide}
        title={tr('Instalar TesteoYA en iPhone / iPad', 'Install TesteoYA on iPhone / iPad')}
        onClose={onCloseIOSGuide}
        maxWidthClass="max-w-sm"
      >
        <ol className="space-y-2 text-xs text-[var(--text-secondary)] list-decimal list-inside">
          <li>
            {tr('Pulsa el botón ', 'Tap the ')}
            <strong>{tr('Compartir', 'Share')}</strong>
            {tr(' en la barra inferior de Safari.', ' button in Safari’s bottom bar.')}
          </li>
          <li>
            {tr('Desplázate y elige ', 'Scroll down and choose ')}
            <strong>{tr('Añadir a pantalla de inicio', 'Add to Home Screen')}</strong>.
          </li>
          <li>
            {tr('Confirma pulsando ', 'Confirm by tapping ')}
            <strong>{tr('Añadir', 'Add')}</strong>.
          </li>
        </ol>
        <button
          type="button"
          onClick={onCloseIOSGuide}
          className="mt-4 w-full py-2 text-xs font-semibold rounded-lg btn-primary cursor-pointer"
        >
          {tr('Entendido', 'Got it')}
        </button>
      </ModalShell>
    </>
  );
};
