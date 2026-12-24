import React, {useCallback, useEffect, useRef, useState} from 'react';
import {X} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {usePresence} from '../../hooks/usePresence';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  open?: boolean;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const EXIT_MS = 160;

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  onClose,
  open = true,
  maxWidthClass = 'max-w-md',
  children,
}) => {
  const {tr} = useApp();
  const [selfClosing, setSelfClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const {mounted, exiting} = usePresence(open, EXIT_MS);

  const isClosing = selfClosing || exiting;

  useEffect(() => {
    if (open) {
      setSelfClosing(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const requestClose = useCallback(() => {
    if (isClosing) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      onClose();
      return;
    }

    setSelfClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, EXIT_MS);
  }, [isClosing, onClose]);

  useEffect(() => {
    if (!mounted) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusFirst = () => {
      const container = dialogRef.current;
      if (!container) return;
      const focusable = container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length > 0) focusable[0].focus();
      else container.focus();
    };
    const frameId = window.requestAnimationFrame(focusFirst);

    return () => {
      window.cancelAnimationFrame(frameId);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [mounted]);

  useEffect(() => {
    if (!mounted || isClosing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mounted, isClosing, requestClose]);

  if (!mounted) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 ${
        isClosing ? 'animate-backdrop-exit pointer-events-none' : 'animate-backdrop-enter'
      }`}
      onClick={requestClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`w-full ${maxWidthClass} border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-2xl p-5 shadow-[0_20px_50px_rgba(9,9,11,0.18)] outline-none ${
          isClosing ? 'animate-modal-exit' : 'animate-modal-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            {title}
          </h3>
          <button
            type="button"
            onClick={requestClose}
            className="w-7 h-7 -mr-1 -mt-1 inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            aria-label={tr('Cerrar', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
};
