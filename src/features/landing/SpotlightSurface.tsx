import React, {useEffect, useRef} from 'react';

interface SpotlightSurfaceProps {
  children: React.ReactNode;
  className?: string;
}

export const SpotlightSurface: React.FC<SpotlightSurfaceProps> = ({children, className = ''}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingCoords = useRef<{x: number; y: number} | null>(null);

  useEffect(() => {
    const invalidate = () => {
      rectRef.current = null;
    };
    window.addEventListener('resize', invalidate, {passive: true});
    window.addEventListener('scroll', invalidate, {passive: true});
    return () => {
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('scroll', invalidate);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;
    rectRef.current = el.getBoundingClientRect();
  };

  const handlePointerLeave = () => {
    rectRef.current = null;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;
    if (!rectRef.current) {
      rectRef.current = el.getBoundingClientRect();
    }
    pendingCoords.current = {
      x: e.clientX - rectRef.current.left,
      y: e.clientY - rectRef.current.top,
    };
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const coords = pendingCoords.current;
        if (!coords || !ref.current) return;
        ref.current.style.setProperty('--mx', `${coords.x}px`);
        ref.current.style.setProperty('--my', `${coords.y}px`);
      });
    }
  };

  return (
    <div
      ref={ref}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerMove={handlePointerMove}
      className={`spotlight-stage relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 ${className}`}
    >
      <div aria-hidden="true" className="spotlight-glow pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="spotlight-top-edge pointer-events-none absolute inset-x-0 top-0 h-px" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};
