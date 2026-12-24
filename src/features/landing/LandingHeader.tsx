import React, {useEffect, useRef} from 'react';
import {Moon, Sun} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {BrandLogo} from '../../components/ui/BrandLogo';
import {GoogleSignInButton} from '../../components/ui/GoogleSignInButton';
import {LanguageToggle} from '../../components/ui/LanguageToggle';

interface LandingHeaderProps {
  onSectionJump?: (id: string) => void;
}

export const LandingHeader: React.FC<LandingHeaderProps> = ({onSectionJump}) => {
  const {path, theme, toggleTheme, lang, toggleLang, tr, navigate, signInWithGoogle, authLoading} =
    useApp();
  const progressBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (path !== '/' && path !== '') {
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = 'scaleX(0)';
      }
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const next = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${next})`;
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll, {passive: true});
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [path]);

  const handleJump = (sectionId: string) => {
    if (path !== '/') {
      navigate('/');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({behavior: 'smooth'});
      }, 60);
      return;
    }
    if (onSectionJump) onSectionJump(sectionId);
    else document.getElementById(sectionId)?.scrollIntoView({behavior: 'smooth'});
  };

  return (
    <header className="sticky top-0 z-40 h-14 w-full border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-8">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-85"
          aria-label="TesteoYA"
        >
          <BrandLogo size="md" />
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label={tr('Inicio', 'Home')}>
          <button
            type="button"
            onClick={() => handleJump('como-funciona')}
            className="text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {tr('Cómo funciona', 'How it works')}
          </button>
          <button
            type="button"
            onClick={() => handleJump('prioridad')}
            className="text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {tr('Prioridad', 'Priority')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className={`text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              path === '/explore'
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tr('Vista previa', 'Preview')}
          </button>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <LanguageToggle lang={lang} onToggle={toggleLang} />
          <button
            type="button"
            onClick={toggleTheme}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-[0.95] transition-all cursor-pointer"
            aria-label={
              theme === 'dark'
                ? tr('Cambiar a modo claro', 'Switch to light mode')
                : tr('Cambiar a modo oscuro', 'Switch to dark mode')
            }
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <GoogleSignInButton
            size="sm"
            loading={authLoading}
            onClick={() => void signInWithGoogle()}
            label={tr('Entrar con Google', 'Sign in with Google')}
            compactLabel={tr('Entrar', 'Sign in')}
          />
        </div>
      </div>

      {(path === '/' || path === '') && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px] overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-[var(--accent-primary)] transition-transform duration-75 ease-out"
            style={{transform: 'scaleX(0)'}}
          />
        </div>
      )}
    </header>
  );
};
