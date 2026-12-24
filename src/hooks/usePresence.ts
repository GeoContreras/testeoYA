import {useEffect, useRef, useState} from 'react';

export interface PresenceState {
  mounted: boolean;
  exiting: boolean;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function usePresence(open: boolean, exitDurationMs = 160): PresenceState {
  const [unmounted, setUnmounted] = useState(!open);
  const timerRef = useRef<number | null>(null);

  const mounted = open || !unmounted;
  const exiting = !open && mounted;

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (open) {
      setUnmounted(false);
      return;
    }

    if (unmounted) return;

    if (prefersReducedMotion() || exitDurationMs <= 0) {
      setUnmounted(true);
      return;
    }

    timerRef.current = window.setTimeout(() => {
      setUnmounted(true);
      timerRef.current = null;
    }, exitDurationMs + 35);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [open, unmounted, exitDurationMs]);

  return {mounted, exiting};
}

export function useRetainedValue<T>(value: T | null): T | null {
  const lastRef = useRef<T | null>(value);
  if (value !== null) {
    lastRef.current = value;
  }
  return value ?? lastRef.current;
}
