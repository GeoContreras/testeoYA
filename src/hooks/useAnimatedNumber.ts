import {useEffect, useRef, useState} from 'react';

interface UseAnimatedNumberOptions {
  durationMs?: number;
  animateOnMount?: boolean;
}

export function useAnimatedNumber(
  target: number,
  options: UseAnimatedNumberOptions = {}
): number {
  const {durationMs = 420, animateOnMount = false} = options;
  const [display, setDisplay] = useState<number>(animateOnMount ? 0 : target);
  const currentRef = useRef<number>(animateOnMount ? 0 : target);

  useEffect(() => {
    const startVal = currentRef.current;
    if (startVal === target) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced || durationMs <= 0) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    let frameId = 0;
    const startTime = performance.now();
    const delta = target - startVal;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startVal + delta * eased);
      currentRef.current = next;
      setDisplay(next);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [target, durationMs]);

  return display;
}
