import React from 'react';
import {AlertCircle, CheckCircle2, Info} from 'lucide-react';
import type {ToastMessage} from '../../hooks/useAppUi';
import {usePresence, useRetainedValue} from '../../hooks/usePresence';

interface ToastBannerProps {
  toast: ToastMessage | null;
  position?: 'bottom-right' | 'bottom-center';
}

export const ToastBanner: React.FC<ToastBannerProps> = ({
  toast,
  position = 'bottom-right',
}) => {
  const {mounted, exiting} = usePresence(Boolean(toast), 180);
  const activeToast = useRetainedValue(toast);

  if (!mounted || !activeToast) return null;

  const isError = activeToast.tone === 'error';
  const isSuccess = activeToast.tone === 'success';

  const ToneIcon = isError ? AlertCircle : isSuccess ? CheckCircle2 : Info;
  const iconToneClass = isError
    ? 'text-[var(--status-danger)]'
    : isSuccess
      ? 'text-[var(--accent-primary)]'
      : 'text-[var(--text-muted)]';

  const borderToneClass = isError
    ? 'border-[var(--status-danger)]/45 text-[var(--status-danger)]'
    : isSuccess
      ? 'border-[var(--accent-primary)]/35 text-[var(--text-primary)]'
      : 'border-[var(--border-hairline)] text-[var(--text-primary)]';

  const animClass = exiting ? 'animate-toast-exit pointer-events-none' : 'animate-toast-enter';

  if (position === 'bottom-center') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 pointer-events-none">
        <div
          key={activeToast.id}
          role="status"
          aria-live="polite"
          className={`pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border bg-[var(--bg-surface)]/96 backdrop-blur-md text-xs font-medium shadow-[0_8px_24px_rgba(9,9,11,0.1)] max-w-[92vw] ${borderToneClass} ${animClass}`}
        >
          <ToneIcon className={`w-3.5 h-3.5 shrink-0 ${iconToneClass}`} />
          <span className="truncate">{activeToast.text}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      key={activeToast.id}
      role="status"
      aria-live="polite"
      className={`fixed bottom-16 md:bottom-5 right-4 z-50 max-w-sm inline-flex items-start gap-2.5 px-4 py-3 text-xs font-medium rounded-xl border bg-[var(--bg-surface)]/96 backdrop-blur-md shadow-[0_8px_24px_rgba(9,9,11,0.1)] ${borderToneClass} ${animClass}`}
    >
      <ToneIcon className={`w-4 h-4 shrink-0 mt-0.5 ${iconToneClass}`} />
      <span className="leading-relaxed">{activeToast.text}</span>
    </div>
  );
};
