import React, {useState} from 'react';
import {Check, Lock, Shuffle} from 'lucide-react';
import type {AvatarConfig, AvatarGender} from '../../types';
import {useApp} from '../../context/AppContext';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';
import {
  AVATAR_ACCENT_COLORS,
  AVATAR_BACKGROUNDS,
  AVATAR_BADGES,
  AVATAR_EARRINGS,
  AVATAR_EXPRESSIONS,
  AVATAR_FACIAL_HAIR,
  AVATAR_GLASSES,
  AVATAR_HAIR_COLORS,
  AVATAR_HAIR_STYLES,
  AVATAR_HATS,
  AVATAR_MOUTHS,
  AVATAR_OUTFITS,
  AVATAR_PRESETS,
  AVATAR_SKIN_TONES,
  AVATAR_TRIM_COLORS,
  generateRandomAvatarConfig,
  normalizeAvatarConfig,
} from './avatarCatalog';
import {PortraitBadgeSvg} from './IndiePortraitSvg';
import {ModularAvatar} from './ModularAvatar';

type BuilderTab = 'face' | 'expression' | 'accessories' | 'style';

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
  const [tab, setTab] = useState<BuilderTab>('face');
  const current = normalizeAvatarConfig(value);
  const gender: AvatarGender = current.gender;

  const genderNav = useSlidingIndicator<HTMLDivElement>(gender, {deps: [lang]});
  const tabNav = useSlidingIndicator<HTMLDivElement>(tab, {insetX: 8, deps: [lang]});

  const pickLabel = (opt: {label: string; labelEn: string}) =>
    lang === 'en' ? opt.labelEn : opt.label;

  const update = (patch: Partial<AvatarConfig>) => {
    onChange({...current, ...patch});
  };

  const handleGenderChange = (nextGender: AvatarGender) => {
    if (nextGender === gender) return;
    const isFemale = nextGender === 'female';
    const currentHairMeta = AVATAR_HAIR_STYLES.find((h) => h.value === current.hair);
    const shouldSwapHair =
      currentHairMeta && currentHairMeta.group !== 'unisex' && currentHairMeta.group !== nextGender;

    update({
      gender: nextGender,
      hair: shouldSwapHair ? (isFemale ? 'bob' : 'quiff') : current.hair,
      facialHair: isFemale ? 'none' : current.facialHair,
      earrings: isFemale ? (current.earrings === 'none' ? 'stud' : current.earrings) : 'none',
    });
  };

  const isUnlocked = (rewardId?: 'crown-gold' | 'visor-tech') =>
    !rewardId || unlockedItems.includes(rewardId);

  const tabs: {id: BuilderTab; label: string}[] = [
    {id: 'face', label: tr('Rostro y pelo', 'Face & Hair')},
    {id: 'expression', label: tr('Expresión', 'Expression')},
    {id: 'accessories', label: tr('Accesorios', 'Accessories')},
    {id: 'style', label: tr('Ropa y fondo', 'Outfit & Studio')},
  ];

  const sortedHairs = [...AVATAR_HAIR_STYLES].sort((a, b) => {
    const aMatch = a.group === gender || a.group === 'unisex' ? 0 : 1;
    const bMatch = b.group === gender || b.group === 'unisex' ? 0 : 1;
    return aMatch - bMatch;
  });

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
              {tr('Tu Retrato Indie en TesteoYA', 'Your TesteoYA Indie Portrait')}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
              {tr(
                'Combina peinados, expresiones, gafas, sombreros, ropa e insignias para hombre y mujer.',
                'Mix hairstyles, expressions, glasses, headwear, outfits, and badges for any style.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              ref={genderNav.containerRef}
              className="relative inline-flex rounded-xl bg-[var(--bg-subtle)] p-1"
              role="tablist"
              aria-label={tr('Estilo base', 'Base style')}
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
                onClick={() => handleGenderChange('male')}
                className={`relative z-10 px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  gender === 'male'
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tr('Hombre', 'Male')}
              </button>
              <button
                ref={genderNav.setItemRef('female')}
                type="button"
                role="tab"
                aria-selected={gender === 'female'}
                onClick={() => handleGenderChange('female')}
                className={`relative z-10 px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  gender === 'female'
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tr('Mujer', 'Female')}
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

      {/* Starter presets strip (Male & Female) */}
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
        {tab === 'face' && (
          <div className="space-y-4 animate-tab-enter">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Tono de piel', 'Skin tone')}
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_SKIN_TONES.map((tone) => {
                  const isSelected = current.base === tone.value;
                  return (
                    <button
                      key={tone.value}
                      type="button"
                      onClick={() => update({base: tone.value})}
                      className={`h-9 pl-2 pr-3 text-xs rounded-lg border inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 dark:border-white/25 shrink-0"
                        style={{backgroundColor: tone.hex}}
                      />
                      <span>{pickLabel(tone)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Peinados (combinables)', 'Hairstyles (mix & match)')}
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {sortedHairs.map((item) => {
                  const isSelected = current.hair === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => update({hair: item.value})}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50'
                      }`}
                    >
                      <ModularAvatar
                        config={{...current, hair: item.value, hat: 'none', accessory: 'none'}}
                        size={44}
                      />
                      <span className="text-[11px] leading-tight text-center truncate w-full">
                        {pickLabel(item)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Color de cabello', 'Hair color')}
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_HAIR_COLORS.map((col) => {
                  const isSelected = current.hairColor === col.value;
                  return (
                    <button
                      key={col.value}
                      type="button"
                      onClick={() => update({hairColor: col.value})}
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
          </div>
        )}

        {tab === 'expression' && (
          <div className="space-y-4 animate-tab-enter">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Expresión de ojos', 'Eye expression')}
              </p>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_EXPRESSIONS.map((expr) => {
                  const isSelected = current.eyes === expr.value;
                  return (
                    <button
                      key={expr.value}
                      type="button"
                      onClick={() => update({eyes: expr.value})}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50'
                      }`}
                    >
                      <ModularAvatar
                        config={{...current, eyes: expr.value, glasses: 'none', accessory: 'none'}}
                        size={42}
                      />
                      <span className="text-[11px] leading-tight text-center truncate w-full">
                        {pickLabel(expr)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Boca y gesto', 'Mouth')}
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {AVATAR_MOUTHS.map((m) => {
                  const isSelected = current.mouth === m.value;
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => update({mouth: m.value})}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50'
                      }`}
                    >
                      <ModularAvatar
                        config={{...current, mouth: m.value, accessory: 'none'}}
                        size={38}
                      />
                      <span className="text-[11px] leading-tight text-center truncate w-full">
                        {pickLabel(m)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Barba y bigote', 'Facial hair')}
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_FACIAL_HAIR.map((fh) => {
                  const isSelected = current.facialHair === fh.value;
                  return (
                    <button
                      key={fh.value}
                      type="button"
                      onClick={() => update({facialHair: fh.value})}
                      className={`h-9 px-3 text-xs rounded-lg border inline-flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{pickLabel(fh)}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'accessories' && (
          <div className="space-y-4 animate-tab-enter">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Sombreros y cabeza', 'Headwear')}
              </p>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_HATS.map((item) => {
                  const unlocked = isUnlocked(item.rewardId);
                  const isSelected = current.hat === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && update({hat: item.value})}
                      className={`relative p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                        !unlocked
                          ? 'border-[var(--border-hairline)] opacity-55 cursor-not-allowed text-[var(--text-muted)]'
                          : isSelected
                            ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold cursor-pointer active:scale-[0.98]'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50 cursor-pointer active:scale-[0.98]'
                      }`}
                    >
                      <ModularAvatar
                        config={{...current, hat: item.value, accessory: 'none'}}
                        size={42}
                      />
                      <span className="text-[11px] leading-tight text-center truncate w-full">
                        {pickLabel(item)}
                      </span>
                      {!unlocked && (
                        <Lock className="w-3.5 h-3.5 text-[var(--status-warn)] absolute top-1.5 right-1.5" />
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
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {AVATAR_GLASSES.map((item) => {
                  const unlocked = isUnlocked(item.rewardId);
                  const isSelected = current.glasses === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && update({glasses: item.value})}
                      className={`relative p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                        !unlocked
                          ? 'border-[var(--border-hairline)] opacity-55 cursor-not-allowed text-[var(--text-muted)]'
                          : isSelected
                            ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold cursor-pointer active:scale-[0.98]'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50 cursor-pointer active:scale-[0.98]'
                      }`}
                    >
                      <ModularAvatar
                        config={{...current, glasses: item.value, accessory: 'none'}}
                        size={38}
                      />
                      <span className="text-[11px] leading-tight text-center truncate w-full">
                        {pickLabel(item)}
                      </span>
                      {!unlocked && (
                        <Lock className="w-3 h-3 text-[var(--status-warn)] absolute top-1.5 right-1.5" />
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-2">
                {tr(
                  'Corona Oro y Visor Tech se desbloquean al abrir el Cofre Oro semanal (10 pruebas aprobadas).',
                  'Gold Crown and Tech Visor unlock from the weekly Gold Chest (10 approved tests).'
                )}
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Aretes / Detalles', 'Earrings')}
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_EARRINGS.map((ear) => {
                  const isSelected = current.earrings === ear.value;
                  return (
                    <button
                      key={ear.value}
                      type="button"
                      onClick={() => update({earrings: ear.value})}
                      className={`h-9 px-3 text-xs rounded-lg border inline-flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{pickLabel(ear)}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Insignia flotante en la esquina', 'Corner floating badge')}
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
                            <PortraitBadgeSvg badge={badge.value} />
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
          </div>
        )}

        {tab === 'style' && (
          <div className="space-y-4 animate-tab-enter">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Prenda / Outfit', 'Outfit')}
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {AVATAR_OUTFITS.map((item) => {
                  const isSelected = current.outfit === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => update({outfit: item.value})}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-brand)] bg-[var(--accent-tint)]/70 text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50'
                      }`}
                    >
                      <ModularAvatar
                        config={{...current, outfit: item.value, accessory: 'none'}}
                        size={38}
                      />
                      <span className="text-[11px] leading-tight text-center truncate w-full">
                        {pickLabel(item)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {tr('Color de ropa', 'Outfit color')}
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
                {tr('Color de gorros, gafas y detalles', 'Accessories & trim color')}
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
                {tr('Fondo editorial', 'Editorial backdrop')}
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
