import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const SkeletonBlock: React.FC<SkeletonProps> = ({className = ''}) => (
  <div aria-hidden="true" className={`skeleton-block rounded-md ${className}`} />
);

export const DirectorySkeletonRows: React.FC<{count?: number}> = ({count = 5}) => (
  <div
    role="status"
    aria-busy="true"
    aria-label="Cargando aplicaciones"
    className="divide-y divide-[var(--border-hairline)]"
  >
    {Array.from({length: count}).map((_, index) => (
      <div
        key={index}
        className="flex items-center justify-between gap-5 px-6 py-5"
      >
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <SkeletonBlock className="w-11 h-11 rounded-xl shrink-0" />
          <div className="space-y-2.5 flex-1 max-w-md">
            <div className="flex items-center gap-3">
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-3 w-16" />
            </div>
            <SkeletonBlock className="h-3.5 w-full max-w-xs" />
            <div className="flex items-center gap-3">
              <SkeletonBlock className="h-3 w-20" />
              <SkeletonBlock className="h-3 w-14" />
            </div>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-6 shrink-0">
          <div className="space-y-2 text-right">
            <SkeletonBlock className="h-3.5 w-12 ml-auto" />
            <SkeletonBlock className="h-3 w-16 ml-auto" />
          </div>
          <SkeletonBlock className="h-8 w-20 rounded-lg" />
        </div>
      </div>
    ))}
  </div>
);

export const SessionSkeleton: React.FC = () => (
  <div
    role="status"
    aria-busy="true"
    aria-label="Cargando TesteoYA"
    className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col"
  >
    <header className="h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 sm:px-6">
      <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-6">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2.5">
            <SkeletonBlock className="w-6 h-6 rounded-md" />
            <SkeletonBlock className="h-4 w-20" />
          </div>
          <div className="hidden md:flex items-center gap-5">
            <SkeletonBlock className="h-3.5 w-16" />
            <SkeletonBlock className="h-3.5 w-20" />
            <SkeletonBlock className="h-3.5 w-16" />
            <SkeletonBlock className="h-3.5 w-18" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-8 w-24 rounded-lg hidden sm:block" />
          <SkeletonBlock className="h-8 w-8 rounded-full" />
        </div>
      </div>
    </header>

    <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 flex-1">
      <div className="space-y-3 mb-8">
        <SkeletonBlock className="h-7 w-56 rounded-lg" />
        <SkeletonBlock className="h-4 w-80 max-w-full" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_312px] gap-8">
        <div className="bento-surface rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center gap-3">
            <SkeletonBlock className="h-9 flex-1 max-w-sm rounded-lg" />
            <SkeletonBlock className="h-9 w-28 rounded-lg hidden sm:block" />
          </div>
          <DirectorySkeletonRows count={5} />
        </div>

        <aside className="space-y-6 hidden lg:block">
          <div className="bento-surface rounded-2xl p-6 space-y-6">
            <div className="space-y-3">
              <SkeletonBlock className="h-3 w-20" />
              <SkeletonBlock className="h-9 w-28" />
              <SkeletonBlock className="h-2 w-full rounded-full" />
            </div>
            <div className="h-px bg-[var(--border-hairline)]" />
            <div className="space-y-3">
              <SkeletonBlock className="h-3 w-24" />
              <SkeletonBlock className="h-12 w-full rounded-xl" />
              <SkeletonBlock className="h-12 w-full rounded-xl" />
            </div>
          </div>
        </aside>
      </div>
    </main>
  </div>
);
