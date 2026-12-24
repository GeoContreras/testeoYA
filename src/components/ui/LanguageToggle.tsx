import React from 'react';
import {Globe} from 'lucide-react';
import type {AppLanguage} from '../../i18n';

interface LanguageToggleProps {
  lang: AppLanguage;
  onToggle: () => void;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({lang, onToggle}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="h-8 px-2 inline-flex items-center gap-1 rounded-lg text-[11px] font-mono font-medium uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-[0.97] transition-all cursor-pointer"
      title={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
      aria-label={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
    >
      <Globe className="w-3.5 h-3.5 text-[var(--text-muted)]" />
      <span>{lang === 'es' ? 'ES' : 'EN'}</span>
    </button>
  );
};
