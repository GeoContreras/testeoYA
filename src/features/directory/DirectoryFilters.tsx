import React, {useEffect, useRef, useState} from 'react';
import {Search, X} from 'lucide-react';
import {
  APP_CATEGORIES,
  APP_PLATFORMS,
  type AppCategory,
  type AppPlatform,
} from '../../types';
import {CATEGORY_EMOJI} from '../../utils/categories';
import {useApp} from '../../context/AppContext';
import {translateCategory} from '../../i18n';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';

export type DirectorySortKey = 'featured' | 'reward' | 'recent' | 'slots';

interface DirectoryFiltersProps {
  query: string;
  platform: AppPlatform | 'Todas';
  category: AppCategory | 'Todas';
  sortBy: DirectorySortKey;
  onQueryChange: (value: string) => void;
  onPlatformChange: (value: AppPlatform | 'Todas') => void;
  onCategoryChange: (value: AppCategory | 'Todas') => void;
  onSortChange: (value: DirectorySortKey) => void;
}

const PLATFORM_TABS: (AppPlatform | 'Todas')[] = ['Todas', ...APP_PLATFORMS];

export const DirectoryFilters: React.FC<DirectoryFiltersProps> = ({
  query,
  platform,
  category,
  sortBy,
  onQueryChange,
  onPlatformChange,
  onCategoryChange,
  onSortChange,
}) => {
  const {lang, tr} = useApp();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [focused, setFocused] = useState(false);
  const {containerRef, setItemRef, indicator} = useSlidingIndicator<HTMLDivElement>(platform, {
    insetX: 8,
    deps: [lang],
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="space-y-3">
      {/* Row 1: Search + 2 discrete selects */}
      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            aria-label={tr('Buscar aplicaciones', 'Search applications')}
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                if (query) onQueryChange('');
                else inputRef.current?.blur();
              }
            }}
            placeholder={tr(
              'Buscar apps por nombre, categoría o plataforma...',
              'Search apps by name, category, or platform...'
            )}
            className="w-full h-10 pl-10 pr-10 text-[13px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[0_1px_2px_rgba(9,9,11,0.02)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                inputRef.current?.focus();
              }}
              aria-label={tr('Limpiar búsqueda', 'Clear search')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            !focused && (
              <kbd
                aria-hidden="true"
                className="hidden sm:inline-flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 h-5 min-w-[20px] px-1.5 text-[10px] font-mono font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/80 text-[var(--text-muted)] pointer-events-none"
              >
                /
              </kbd>
            )
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:shrink-0">
          <select
            aria-label={tr('Filtrar por categoría', 'Filter by category')}
            value={category}
            onChange={(e) => onCategoryChange(e.target.value as AppCategory | 'Todas')}
            className="w-full sm:w-auto min-w-0 h-10 px-2.5 sm:px-3 text-xs font-medium rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] cursor-pointer transition-colors"
          >
            <option value="Todas">{tr('Categoría: Todas', 'Category: All')}</option>
            {APP_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_EMOJI[c]} {translateCategory(c, lang)}
              </option>
            ))}
          </select>

          <select
            aria-label={tr('Ordenar directorio', 'Sort directory')}
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as DirectorySortKey)}
            className="w-full sm:w-auto min-w-0 h-10 px-2.5 sm:px-3 text-xs font-medium rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] cursor-pointer transition-colors"
          >
            <option value="featured">{tr('Orden: Destacadas', 'Sort: Featured')}</option>
            <option value="reward">{tr('Mayor recompensa', 'Highest reward')}</option>
            <option value="recent">{tr('Más recientes', 'Most recent')}</option>
            <option value="slots">{tr('Más cupos libres', 'Most open slots')}</option>
          </select>
        </div>
      </div>

      {/* Row 2: Clean Underline Platform Tabs with sliding indicator */}
      <div
        ref={containerRef}
        className="relative flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-[var(--border-hairline)]"
        role="tablist"
        aria-label={tr('Filtrar por plataforma', 'Filter by platform')}
      >
        {PLATFORM_TABS.map((tab) => {
          const active = platform === tab;
          return (
            <button
              key={tab}
              ref={setItemRef(tab)}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={(e) => {
                onPlatformChange(tab);
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'nearest',
                  block: 'nearest',
                });
              }}
              className={`relative h-9 px-3 text-xs whitespace-nowrap transition-colors duration-150 cursor-pointer shrink-0 ${
                active
                  ? 'text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{tab === 'Todas' ? tr('Todas', 'All') : tab}</span>
            </button>
          );
        })}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[var(--accent-primary)] ${
            indicator.animate
              ? 'transition-[transform,width,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
              : 'transition-opacity duration-150'
          }`}
          style={{
            width: indicator.width,
            transform: `translate3d(${indicator.left}px, 0, 0)`,
            opacity: indicator.visible ? 1 : 0,
          }}
        />
      </div>
    </div>
  );
};
