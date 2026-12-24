import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';

export interface SlidingIndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
  visible: boolean;
  animate: boolean;
}

interface UseSlidingIndicatorOptions {
  insetX?: number;
  insetY?: number;
  deps?: readonly unknown[];
}

export function useSlidingIndicator<TContainer extends HTMLElement = HTMLElement>(
  activeKey: string | null,
  options: UseSlidingIndicatorOptions = {}
) {
  const {insetX = 0, insetY = 0, deps = []} = options;
  const containerRef = useRef<TContainer | null>(null);
  const itemsRef = useRef<Map<string, HTMLElement>>(new Map());
  const refCallbacksRef = useRef<Map<string, (el: HTMLElement | null) => void>>(new Map());
  const wasVisibleRef = useRef(false);

  const [indicator, setIndicator] = useState<SlidingIndicatorRect>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    visible: false,
    animate: false,
  });

  const setItemRef = useCallback((key: string) => {
    let cb = refCallbacksRef.current.get(key);
    if (!cb) {
      cb = (el: HTMLElement | null) => {
        if (el) {
          itemsRef.current.set(key, el);
        } else {
          itemsRef.current.delete(key);
        }
      };
      refCallbacksRef.current.set(key, cb);
    }
    return cb;
  }, []);

  const measure = useCallback(
    (allowAnimate: boolean) => {
      if (!activeKey) {
        wasVisibleRef.current = false;
        setIndicator((prev) => (prev.visible ? {...prev, visible: false} : prev));
        return;
      }

      const el = itemsRef.current.get(activeKey);
      if (!el || el.offsetWidth === 0 || el.offsetHeight === 0) {
        wasVisibleRef.current = false;
        setIndicator((prev) => (prev.visible ? {...prev, visible: false} : prev));
        return;
      }

      const left = el.offsetLeft + insetX;
      const top = el.offsetTop + insetY;
      const width = Math.max(0, el.offsetWidth - insetX * 2);
      const height = Math.max(0, el.offsetHeight - insetY * 2);
      const shouldAnimate = allowAnimate && wasVisibleRef.current;

      wasVisibleRef.current = true;

      setIndicator((prev) => {
        if (
          prev.visible &&
          prev.left === left &&
          prev.top === top &&
          prev.width === width &&
          prev.height === height &&
          prev.animate === shouldAnimate
        ) {
          return prev;
        }
        return {
          left,
          top,
          width,
          height,
          visible: true,
          animate: shouldAnimate,
        };
      });
    },
    [activeKey, insetX, insetY]
  );

  useLayoutEffect(() => {
    measure(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, ...deps]);

  useEffect(() => {
    const container = containerRef.current;
    const activeEl = activeKey ? itemsRef.current.get(activeKey) : null;

    const handleResize = () => measure(false);
    window.addEventListener('resize', handleResize);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure(false));
      if (container) ro.observe(container);
      if (activeEl) ro.observe(activeEl);
    }

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure(false);
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
    };
  }, [activeKey, measure]);

  return {containerRef, setItemRef, indicator};
}
