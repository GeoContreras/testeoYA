import React, {useState} from 'react';
import {Check, Lock, Shuffle} from 'lucide-react';
import type {AvatarConfig, AvatarGender} from '../../types';
import {useApp} from '../../context/AppContext';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';
import {
  AVATAR_ACCENT_COLORS,
  AVATAR_BACKGROUNDS,
  AVATAR_BADGES,
  AVATAR_CHASSIS_MATERIALS,
  AVATAR_EXPRESSIONS,
  AVATAR_GLASSES,
  AVATAR_HEADWEAR,
  AVATAR_LED_COLORS,
  AVATAR_PRESETS,
  AVATAR_TRIM_COLORS,
  generateRandomAvatarConfig,
  normalizeAvatarConfig,
} from './avatarCatalog';
import {CyberCritterBadgeSvg} from './CyberCritterSvg';
import {ModularAvatar} from './ModularAvatar';

type BuilderTab = 'expression' | 'head' | 'badges' | 'materials';

interface AvatarBuilderProps {
  value: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
  unlockedItems?: string[];
}

export const AvatarBuilder: React.FC<AvatarBuilderProps> = ({
  value,
  onChange,
  unlockedItems = [],
}) => {
  const {lang, tr} = useApp();
  const [tab, setTab] = useState<BuilderTab>('expression');
  const current = normalizeAvatarConfig(value);
  const gender: AvatarGender = current.gender;

  const genderNav = useSlidingIndicator<HTMLDivElement>(gender, {deps: [lang]});
  const tabNav = useSlidingIndicator<HTMLDivElement>(tab, {insetX: 8, deps: [lang]});

  const pickLabel = (opt: {label: string; labelEn: string}) =>
    lang === 'en' ? opt.labelEn : opt.label;

  const update = (patch: Partial<AvatarConfig>) => {
    onChange({...current, ...patch});
  };

  const isUnlocked = (rewardId?: 'crown-gold' | 'visor-tech') =>
    !rewardId || unlockedItems.includes(rewardId);

  const tabs: {id: BuilderTab; label: string}[] = [
    {id: 'expression', label: tr('Expresión OLED', 'OLED Face')},
    {id: 'head', label: tr('Cabeza y visor', 'Head & Visor')},
    {id: 'badges', label: tr('Insignias', 'Badges')},
    {id: 'materials', label: tr('Materiales', 'Materials')},
  ];

  return (
    <div className="bento-surface p-5 sm:p-6 rounded-2xl">
      {/* Live preview across real TesteoYA sizes */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-[var(--border-hairline)]">
        <div className="flex items-end gap-3 shrink-0">
          <ModularAvatar config={current} size={92} />
          <div className="flex flex-col items-center gap-1">
            <ModularAvatar config={current} size={40} />
            <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
              40px
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <ModularAvatar config={current} size={28} />
            <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
              28px
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div>
            <h3 className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
              {tr('Tu Cyber-Critter de TesteoYA', 'Your TesteoYA Cyber-Critter')}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
              {tr(
                'Combina expresiones OLED, accesorios de cabeza, insignias y acabados.',
                'Mix OLED expressions, headwear, badges, and studio finishes.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              ref={genderNav.containerRef}
              className="relative inline-flex rounded-xl bg-[var(--bg-subtle)] p-1"
              role="tablist"
              aria-label={tr('Estilo de ojos', 'Eye style')}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-[var(--bg-surface)] shadow-[0_1px_2px_rgba(9,9,11,0.06)] ring-1 ring-inset ring-[var(--border-hairline)]/60 ${
                  genderNav.indicator.animate
                    ? 'transition-[transform,width,height,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : 'transition-opacity duration-150'
                }`}
                style={{
                  width: genderNav.indicator.width,
                  height: genderNav.indicator.height,
                  transform: `translate3d(${genderNav.indicator.left}px, ${genderNav.indicator.top}px, 0)`,
                  opacity: genderNav.indicator.visible ? 1 : 0,
                }}
              />
              <button
                ref={genderNav.setItemRef('male')}
                type="button"
                role="tab"
                aria-selected={gender === 'male'}
                onClick={() => update({gender: 'male'})}
                className={`relative z-10 px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  gender === 'male'
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tr('Clásico', 'Classic')}
              </button>
              <button
                ref={genderNav.setItemRef('female')}
                type="button"
                role="tab"
                aria-selected={gender === 'female'}
                onClick={() => update({gender: 'female'})}
                className={`relative z-10 px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  gender === 'female'
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tr('Expresivo', 'Expressive')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onChange(generateRandomAvatarConfig(unlockedItems, gender))}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--accent-tint)] hover:text-[var(--accent-primary)] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {tr('Aleatorio', 'Randomize')}
            </button>
          </div>
        </div>
      </div>

      {/* Starter presets strip */}
      <div className="mt-3.5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0">
          {tr('Presets:', 'Presets:')}
        </span>
        {AVATAR_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onChange({...preset.config})}
            className="inline-flex items-center gap-1.5 h-8 pl-1 pr-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]/60 text-xs font-medium text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ModularAvatar config={preset.config} size={22} />
            <span>{pickLabel(preset)}</span>
          </button>
        ))}
      </div>

      {/* Category tabs with sliding indicator */}
      <div
        ref={tabNav.containerRef}
        role="tablist"
        aria-label={tr('Categorías de avatar', 'Avatar categories')}
        className="relative mt-3 flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-[var(--border-hairline)]"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            ref={tabNav.setItemRef(t.id)}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`relative h-9 px-3 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === t.id
                ? 'text-[var(--accent-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[var(--accent-primary)] ${
            tabNav.indicator.animate
              ? 'transition-[transform,width,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
              : 'transition-opacity duration-150'
          }`}
          style={{
            width: tabNav.indicator.width,
            transform: `translate3d(${tabNav.indicator.left}px, 0, 0)`,
            opacity: tabNav.indicator.visible ? 1 : 0,
          }}
        />
      </div>

      {/* Tab panels */}
      <div className="mt-4">
        {tab === 'expression' && (
          <div className="space-y-4 animate-tab-enter">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Biblioteca de expresiones OLED', 'OLED expression library')}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {AVATAR_EXPRESSIONS.map((expr) => {
                  const isSelected = current.eyes === expr.value;
                  return (
                    <button
                      key={expr.value}
                      type="button"
                      onClick={() => update({eyes: expr.value})}
                      className={`px-3 py-2 text-xs rounded-lg border flex items-center justify-between gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50'
                      }`}
                    >
                      <span className="truncate">{pickLabel(expr)}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Color del brillo OLED y orejas', 'OLED glow & ear LED color')}
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_LED_COLORS.map((led) => {
                  const isSelected = current.hairColor === led.value;
                  return (
                    <button
                      key={led.value}
                      type="button"
                      onClick={() => update({hairColor: led.value})}
                      className={`h-9 pl-2 pr-3 text-xs rounded-lg border inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 dark:border-white/25 shrink-0"
                        style={{backgroundColor: led.hex}}
                      />
                      <span>{pickLabel(led)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'head' && (
          <div className="space-y-4 animate-tab-enter">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Accesorios de cabeza', 'Headwear')}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {AVATAR_HEADWEAR.map((item) => {
                  const unlocked = isUnlocked(item.rewardId);
                  const isSelected = current.hair === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && update({hair: item.value})}
                      className={`px-3 py-2.5 text-xs rounded-lg border flex items-center justify-between gap-2 transition-all ${
                        !unlocked
                          ? 'border-[var(--border-hairline)] opacity-55 cursor-not-allowed text-[var(--text-muted)]'
                          : isSelected
                            ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold cursor-pointer active:scale-[0.98]'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50 cursor-pointer active:scale-[0.98]'
                      }`}
                    >
                      <span className="truncate">{pickLabel(item)}</span>
                      {!unlocked ? (
                        <Lock className="w-3.5 h-3.5 text-[var(--status-warn)] shrink-0" />
                      ) : (
                        isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Gafas y visor', 'Glasses & visor')}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AVATAR_GLASSES.map((item) => {
                  const unlocked = isUnlocked(item.rewardId);
                  const isSelected = current.glasses === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && update({glasses: item.value})}
                      className={`px-3 py-2.5 text-xs rounded-lg border flex items-center justify-between gap-2 transition-all ${
                        !unlocked
                          ? 'border-[var(--border-hairline)] opacity-55 cursor-not-allowed text-[var(--text-muted)]'
                          : isSelected
                            ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold cursor-pointer active:scale-[0.98]'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50 cursor-pointer active:scale-[0.98]'
                      }`}
                    >
                      <span className="truncate">{pickLabel(item)}</span>
                      {!unlocked ? (
                        <Lock className="w-3.5 h-3.5 text-[var(--status-warn)] shrink-0" />
                      ) : (
                        isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-2.5">
                {tr(
                  'Corona Oro y Visor Tech se desbloquean al abrir el Cofre Oro semanal (10 pruebas aprobadas).',
                  'Gold Crown and Tech Visor unlock from the weekly Gold Chest (10 approved tests).'
                )}
              </p>
            </div>
          </div>
        )}

        {tab === 'badges' && (
          <div className="space-y-3 animate-tab-enter">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {tr('Insignia flotante en la esquina del avatar', 'Corner floating avatar badge')}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AVATAR_BADGES.map((badge) => {
                const unlocked = isUnlocked(badge.rewardId);
                const isSelected = current.accessory === badge.value;
                return (
                  <button
                    key={badge.value}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && update({accessory: badge.value})}
                    className={`px-2.5 py-2 text-xs rounded-lg border flex items-center justify-between gap-2 transition-all ${
                      !unlocked
                        ? 'border-[var(--border-hairline)] opacity-55 cursor-not-allowed text-[var(--text-muted)]'
                        : isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold cursor-pointer active:scale-[0.98]'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50 cursor-pointer active:scale-[0.98]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {badge.value !== 'none' ? (
                        <span className="w-6 h-6 rounded-full overflow-hidden border border-[var(--border-hairline)] shrink-0">
                          <CyberCritterBadgeSvg badge={badge.value} />
                        </span>
                      ) : (
                        <span className="w-6 h-6 rounded-full border border-dashed border-[var(--border-hairline)] shrink-0" />
                      )}
                      <span className="truncate">{pickLabel(badge)}</span>
                    </span>
                    {!unlocked ? (
                      <Lock className="w-3.5 h-3.5 text-[var(--status-warn)] shrink-0" />
                    ) : (
                      isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'materials' && (
          <div className="space-y-4 animate-tab-enter">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Material del casco', 'Helmet finish')}
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_CHASSIS_MATERIALS.map((mat) => {
                  const isSelected = current.base === mat.value;
                  return (
                    <button
                      key={mat.value}
                      type="button"
                      onClick={() => update({base: mat.value})}
                      className={`h-9 pl-2 pr-3 text-xs rounded-lg border inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 dark:border-white/25 shrink-0"
                        style={{backgroundColor: mat.hex}}
                      />
                      <span>{pickLabel(mat)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Color de gorra / gorro / moñitos', 'Headwear accent color')}
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_ACCENT_COLORS.map((col) => {
                  const isSelected = current.topColor === col.value;
                  return (
                    <button
                      key={col.value}
                      type="button"
                      onClick={() => update({topColor: col.value})}
                      className={`h-9 pl-2 pr-3 text-xs rounded-lg border inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 dark:border-white/25 shrink-0"
                        style={{backgroundColor: col.hex}}
                      />
                      <span>{pickLabel(col)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Detalle secundario (correa / lazo / etiqueta)', 'Secondary trim color')}
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_TRIM_COLORS.map((trim) => {
                  const isSelected = current.trimColor === trim.value;
                  return (
                    <button
                      key={trim.value}
                      type="button"
                      onClick={() => update({trimColor: trim.value})}
                      className={`h-9 pl-2 pr-3 text-xs rounded-lg border inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 dark:border-white/25 shrink-0"
                        style={{backgroundColor: trim.hex}}
                      />
                      <span>{pickLabel(trim)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Fondo de estudio', 'Studio backdrop')}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AVATAR_BACKGROUNDS.map((bg) => {
                  const isSelected = current.background === bg.value;
                  return (
                    <button
                      key={bg.value}
                      type="button"
                      onClick={() => update({background: bg.value})}
                      className={`px-2.5 py-2 text-xs rounded-lg border flex items-center justify-between gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span
                          className="w-4 h-4 rounded-full border-2 shrink-0"
                          style={{borderColor: bg.ring, backgroundColor: bg.hex}}
                        />
                        <span className="truncate">{pickLabel(bg)}</span>
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
