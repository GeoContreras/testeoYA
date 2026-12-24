import React from 'react';
import {Globe, Sparkles} from 'lucide-react';
import {
  APP_CATEGORIES,
  APP_PLATFORMS,
  APP_STAGES,
  type AppCategory,
  type AppPlatform,
  type AppStage,
} from '../../types';
import {CATEGORY_EMOJI} from '../../utils/categories';
import {useApp} from '../../context/AppContext';
import {translateCategory, translateStage} from '../../i18n';

interface PublishDetailsFieldsProps {
  targetUrl: string;
  name: string;
  tagline: string;
  logoUrl: string;
  category: AppCategory;
  platforms: AppPlatform[];
  stage: AppStage;
  demoNotes: string;
  detecting: boolean;
  onChangeTargetUrl: (val: string) => void;
  onAutoDetect: () => void;
  onChangeName: (val: string) => void;
  onChangeLogoUrl: (val: string) => void;
  onChangeTagline: (val: string) => void;
  onChangeCategory: (val: AppCategory) => void;
  onChangeStage: (val: AppStage) => void;
  onTogglePlatform: (val: AppPlatform) => void;
  onChangeDemoNotes: (val: string) => void;
}

export const PublishDetailsFields: React.FC<PublishDetailsFieldsProps> = ({
  targetUrl,
  name,
  tagline,
  logoUrl,
  category,
  platforms,
  stage,
  demoNotes,
  detecting,
  onChangeTargetUrl,
  onAutoDetect,
  onChangeName,
  onChangeLogoUrl,
  onChangeTagline,
  onChangeCategory,
  onChangeStage,
  onTogglePlatform,
  onChangeDemoNotes,
}) => {
  const {lang, tr} = useApp();

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="pub-url" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
          {tr('Enlace directo de prueba (https://) *', 'Direct testing link (https://) *')}
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Globe className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="pub-url"
              type="url"
              required
              value={targetUrl}
              onChange={(e) => onChangeTargetUrl(e.target.value)}
              placeholder="https://myapp.vercel.app"
              className="w-full h-10 pl-9 pr-3 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)]"
            />
          </div>
          <button
            type="button"
            disabled={detecting || !targetUrl.trim()}
            onClick={onAutoDetect}
            className="h-10 px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {detecting ? tr('Detectando...', 'Detecting...') : tr('Detectar logo', 'Detect logo')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="pub-name" className="text-xs font-medium text-[var(--text-secondary)]">
              {tr('Nombre de la app *', 'App name *')}
            </label>
            <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
              {name.length}/40
            </span>
          </div>
          <input
            id="pub-name"
            type="text"
            required
            maxLength={40}
            value={name}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder={tr('Ej. Vela Focus', 'e.g. Vela Focus')}
            className="w-full h-10 px-3 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)]"
          />
        </div>

        <div>
          <label htmlFor="pub-logo" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {tr('URL de logo alternativa (opcional)', 'Custom logo URL (optional)')}
          </label>
          <input
            id="pub-logo"
            type="url"
            value={logoUrl}
            onChange={(e) => onChangeLogoUrl(e.target.value)}
            placeholder={tr('Automático desde favicon o iniciales', 'Auto from favicon or initials')}
            className="w-full h-10 px-3 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)]"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="pub-tagline" className="text-xs font-medium text-[var(--text-secondary)]">
            {tr('Descripción en una línea *', 'One-line description *')}
          </label>
          <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
            {tagline.length}/100
          </span>
        </div>
        <input
          id="pub-tagline"
          type="text"
          required
          maxLength={100}
          value={tagline}
          onChange={(e) => onChangeTagline(e.target.value)}
          placeholder={tr(
            'Qué resuelve tu app y qué debe probar el tester',
            'What your app does and what testers should focus on'
          )}
          className="w-full h-10 px-3 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pub-category" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {tr('Categoría', 'Category')}
          </label>
          <select
            id="pub-category"
            value={category}
            onChange={(e) => onChangeCategory(e.target.value as AppCategory)}
            className="w-full h-10 px-3 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)]"
          >
            {APP_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_EMOJI[cat]} {translateCategory(cat, lang)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {tr('Etapa actual', 'Current stage')}
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
            {APP_STAGES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onChangeStage(st)}
                className={`py-1.5 px-1 sm:px-2 text-[11px] sm:text-xs font-medium rounded-md transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                  stage === st
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {translateStage(st, lang)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
          {tr('Plataformas compatibles *', 'Supported platforms *')}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {APP_PLATFORMS.map((pl) => (
            <button
              key={pl}
              type="button"
              onClick={() => onTogglePlatform(pl)}
              className={`h-8 px-3 text-xs font-medium rounded-md border transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer ${
                platforms.includes(pl)
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] border-transparent'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
              }`}
            >
              {pl}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="pub-demo" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
          {tr('Instrucciones de prueba o cuenta demo (opcional)', 'Testing instructions or demo account (optional)')}
        </label>
        <textarea
          id="pub-demo"
          rows={2}
          maxLength={320}
          value={demoNotes}
          onChange={(e) => onChangeDemoNotes(e.target.value)}
          placeholder={tr(
            'Ej. Usa el modo invitado y prueba exportar un resumen en PDF.',
            'e.g. Use guest mode and try exporting a summary report.'
          )}
          className="w-full p-3 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)]"
        />
      </div>
    </div>
  );
};
