import React from 'react';
import {Compass, FlaskConical, FolderKanban, MessageSquare, Trophy} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';

interface MobileTabBarProps {
  path: string;
  onNavigate: (to: string) => void;
}

export const MobileTabBar: React.FC<MobileTabBarProps> = ({path, onNavigate}) => {
  const {lang, tr} = useApp();
  const tabs = [
    {to: '/', label: tr('Directorio', 'Directory'), icon: Compass},
    {to: '/community', label: tr('Comunidad', 'Community'), icon: MessageSquare},
    {to: '/rankings', label: tr('Rankings', 'Rankings'), icon: Trophy},
    {to: '/my-tests', label: tr('Pruebas', 'Tests'), icon: FlaskConical},
    {to: '/my-apps', label: tr('Mis apps', 'My apps'), icon: FolderKanban},
  ];

  const isActive = (target: string) =>
    target === '/' ? path === '/' : path === target || path.startsWith(`${target}/`);

  const activeTabKey = tabs.find((tab) => isActive(tab.to))?.to ?? null;
  const {containerRef, setItemRef, indicator} = useSlidingIndicator<HTMLElement>(activeTabKey, {
    insetX: 16,
    deps: [lang],
  });

  return (
    <nav
      ref={containerRef}
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 min-h-14 pb-[env(safe-area-inset-bottom,0px)] border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/92 backdrop-blur-md grid grid-cols-5"
      aria-label={tr('Navegación móvil', 'Mobile navigation')}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 h-[2px] rounded-full bg-[var(--accent-primary)] ${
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
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = isActive(tab.to);
        return (
          <button
            key={tab.to}
            ref={setItemRef(tab.to)}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onNavigate(tab.to)}
            className={`relative min-h-[48px] py-1.5 flex flex-col items-center justify-center gap-0.5 text-[10px] active:scale-[0.94] transition-all cursor-pointer ${
              active ? 'text-[var(--accent-primary)] font-semibold' : 'text-[var(--text-muted)]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
