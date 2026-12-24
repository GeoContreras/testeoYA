import type {
  AvatarAccentColor,
  AvatarAccessory,
  AvatarBackground,
  AvatarChassis,
  AvatarConfig,
  AvatarExpression,
  AvatarGender,
  AvatarGlasses,
  AvatarHeadwear,
  AvatarLedColor,
  AvatarTrimColor,
} from '../../types';

export interface SwatchOption<T extends string> {
  value: T;
  hex: string;
  label: string;
  labelEn: string;
}

export interface LabelOption<T extends string> {
  value: T;
  label: string;
  labelEn: string;
  rewardId?: 'crown-gold' | 'visor-tech';
}

export interface StudioBgOption {
  value: AvatarBackground;
  hex: string;
  ring: string;
  label: string;
  labelEn: string;
}

export interface CyberCritterPreset {
  id: string;
  label: string;
  labelEn: string;
  detail: string;
  detailEn: string;
  config: NormalizedAvatarConfig;
}

export interface NormalizedAvatarConfig {
  gender: AvatarGender;
  background: AvatarBackground;
  base: AvatarChassis;
  hair: AvatarHeadwear;
  hairColor: AvatarLedColor;
  eyes: AvatarExpression;
  glasses: AvatarGlasses;
  topColor: AvatarAccentColor;
  trimColor: AvatarTrimColor;
  accessory: AvatarAccessory;
}

export const AVATAR_EXPRESSIONS: LabelOption<AvatarExpression>[] = [
  {value: 'calm', label: 'Normal / Neutro', labelEn: 'Normal / Neutral'},
  {value: 'happy', label: 'Feliz / Éxito', labelEn: 'Happy / Success'},
  {value: 'determined', label: 'Prueba / Test', labelEn: 'Test Mode'},
  {value: 'curious', label: 'Buscando Bugs', labelEn: 'Bug Radar'},
  {value: 'bug', label: '¡Bug Detectado!', labelEn: 'Bug Found!'},
  {value: 'glitch', label: 'Error / Glitch', labelEn: 'Error / Glitch'},
  {value: 'focused', label: 'Concentrado </>', labelEn: 'Focused </>'},
  {value: 'minimal', label: 'Nocturno Zz', labelEn: 'Night Owl Zz'},
  {value: 'surprised', label: 'Sorprendido', labelEn: 'Surprised'},
  {value: 'wink', label: 'Guiño', labelEn: 'Wink'},
  {value: 'epic', label: 'Victoria / Épico', labelEn: 'Victory / Epic'},
];

export const AVATAR_HEADWEAR: LabelOption<AvatarHeadwear>[] = [
  {value: 'none', label: 'Base (Orejas LED)', labelEn: 'Base (LED Ears)'},
  {value: 'cap', label: 'Gorra atrás (T)', labelEn: 'Backwards Cap (T)'},
  {value: 'beanie', label: 'Gorro Beanie', labelEn: 'Knit Beanie'},
  {value: 'headphones', label: 'Auriculares DJ', labelEn: 'DJ Headphones'},
  {value: 'bun', label: 'Moñitos + Lazo', labelEn: 'Cyber Buns + Bow'},
  {value: 'crown-gold', label: 'Corona Oro', labelEn: 'Gold Crown', rewardId: 'crown-gold'},
];

export const AVATAR_GLASSES: LabelOption<AvatarGlasses>[] = [
  {value: 'none', label: 'Sin gafas', labelEn: 'No glasses'},
  {value: 'round', label: 'Ópticas redondas', labelEn: 'Round Optics'},
  {value: 'sunglasses', label: 'Gafas de sol', labelEn: 'Sunglasses'},
  {value: 'visor-tech', label: 'Visor Tech', labelEn: 'Tech Visor', rewardId: 'visor-tech'},
];

export const AVATAR_BADGES: LabelOption<AvatarAccessory>[] = [
  {value: 'none', label: 'Sin insignia', labelEn: 'No badge'},
  {value: 'smartphone', label: 'Smartphone ✓', labelEn: 'Smartphone ✓'},
  {value: 'tablet', label: 'Tablet Reportes', labelEn: 'Reports Tablet'},
  {value: 'coffee', label: 'Taza de Café', labelEn: 'Coffee Cup'},
  {value: 'bug-badge', label: 'Cazabugs', labelEn: 'Bug Hunter'},
  {value: 'laptop', label: 'Laptop Dev', labelEn: 'Dev Laptop'},
  {value: 'bolt', label: 'Rápido', labelEn: 'Fast Builder'},
  {value: 'sparkle', label: 'Destello', labelEn: 'Spark'},
  {
    value: 'crown-badge',
    label: 'Sello Corona',
    labelEn: 'Crown Seal',
    rewardId: 'crown-gold',
  },
];

export const AVATAR_LED_COLORS: SwatchOption<AvatarLedColor>[] = [
  {value: 'mint', hex: '#00E5FF', label: 'Teal Ciber', labelEn: 'Cyber Teal'},
  {value: 'emerald', hex: '#34D399', label: 'Esmeralda', labelEn: 'Emerald'},
  {value: 'orange', hex: '#FF6B35', label: 'Naranja', labelEn: 'Orange'},
  {value: 'coral', hex: '#FF7E67', label: 'Coral', labelEn: 'Coral'},
  {value: 'amber', hex: '#FBBF24', label: 'Ámbar', labelEn: 'Amber'},
  {value: 'violet', hex: '#A78BFA', label: 'Violeta', labelEn: 'Violet'},
];

export const AVATAR_CHASSIS_MATERIALS: SwatchOption<AvatarChassis>[] = [
  {value: 'ceramic-white', hex: '#F1F5F9', label: 'Cerámica Blanca', labelEn: 'Optical White'},
  {value: 'titanium', hex: '#CBD5E1', label: 'Titanio Plata', labelEn: 'Silver Titanium'},
  {value: 'cyber-steel', hex: '#475569', label: 'Acero Tech', labelEn: 'Tech Steel'},
  {value: 'obsidian-matte', hex: '#1E242E', label: 'Obsidiana Mate', labelEn: 'Matte Obsidian'},
  {value: 'champagne', hex: '#F5E6C8', label: 'Champán Satin', labelEn: 'Satin Champagne'},
  {value: 'rose-quartz', hex: '#FCE7F3', label: 'Cuarzo Suave', labelEn: 'Soft Quartz'},
];

export const AVATAR_ACCENT_COLORS: SwatchOption<AvatarAccentColor>[] = [
  {value: 'teal', hex: '#00B4D8', label: 'Teal Oficial', labelEn: 'Official Teal'},
  {value: 'orange', hex: '#FF6B35', label: 'Naranja', labelEn: 'Orange'},
  {value: 'coral', hex: '#FF7E67', label: 'Coral', labelEn: 'Coral'},
  {value: 'steel', hex: '#3A4454', label: 'Gris Ciber', labelEn: 'Cyber Slate'},
  {value: 'cobalt', hex: '#2563EB', label: 'Cobalto', labelEn: 'Cobalt'},
  {value: 'emerald', hex: '#10B981', label: 'Esmeralda', labelEn: 'Emerald'},
  {value: 'violet', hex: '#7C3AED', label: 'Violeta', labelEn: 'Violet'},
  {value: 'obsidian', hex: '#18181B', label: 'Carbón', labelEn: 'Charcoal'},
];

export const AVATAR_TRIM_COLORS: SwatchOption<AvatarTrimColor>[] = [
  {value: 'orange', hex: '#FF6B35', label: 'Naranja', labelEn: 'Orange'},
  {value: 'coral', hex: '#FF7E67', label: 'Coral', labelEn: 'Coral'},
  {value: 'teal', hex: '#00B4D8', label: 'Teal', labelEn: 'Teal'},
  {value: 'amber', hex: '#F59E0B', label: 'Ámbar', labelEn: 'Amber'},
  {value: 'mint', hex: '#34D399', label: 'Menta', labelEn: 'Mint'},
  {value: 'silver', hex: '#E2E8F0', label: 'Plata', labelEn: 'Silver'},
];

export const AVATAR_BACKGROUNDS: StudioBgOption[] = [
  {value: 'teal-mist', hex: '#0C2D36', ring: '#2DD4BF', label: 'Estudio Teal', labelEn: 'Teal Studio'},
  {value: 'slate', hex: '#111827', ring: '#64748B', label: 'Noche Pizarra', labelEn: 'Slate Night'},
  {value: 'cyber-dusk', hex: '#1E1B4B', ring: '#818CF8', label: 'Índigo', labelEn: 'Deep Indigo'},
  {value: 'terracotta', hex: '#3B1A13', ring: '#F97316', label: 'Terracota', labelEn: 'Terracotta'},
  {value: 'sage', hex: '#142B22', ring: '#4ADE80', label: 'Bosque', labelEn: 'Dark Forest'},
  {value: 'obsidian', hex: '#18181B', ring: '#52525B', label: 'Carbón', labelEn: 'Charcoal'},
  {value: 'grid-light', hex: '#DFE6EE', ring: '#94A3B8', label: 'Estudio Claro', labelEn: 'Light Studio'},
  {value: 'warm-sand', hex: '#EFE7DA', ring: '#D6C4AA', label: 'Arena', labelEn: 'Warm Sand'},
];

export const AVATAR_PRESETS: CyberCritterPreset[] = [
  {
    id: 'critter-pro',
    label: 'Cyber-Critter Pro',
    labelEn: 'Cyber-Critter Pro',
    detail: 'Gorra T · Teal · Smartphone',
    detailEn: 'Cap T · Teal · Smartphone',
    config: {
      gender: 'male',
      background: 'teal-mist',
      base: 'ceramic-white',
      hair: 'cap',
      hairColor: 'mint',
      eyes: 'calm',
      glasses: 'none',
      topColor: 'teal',
      trimColor: 'orange',
      accessory: 'smartphone',
    },
  },
  {
    id: 'critter-nova',
    label: 'Cyber-Critter Nova',
    labelEn: 'Cyber-Critter Nova',
    detail: 'Moñitos · Pestañas · Tablet',
    detailEn: 'Cyber Buns · Lashes · Tablet',
    config: {
      gender: 'female',
      background: 'cyber-dusk',
      base: 'ceramic-white',
      hair: 'bun',
      hairColor: 'mint',
      eyes: 'calm',
      glasses: 'none',
      topColor: 'teal',
      trimColor: 'coral',
      accessory: 'tablet',
    },
  },
  {
    id: 'critter-hunter',
    label: 'Cazabugs Nocturno',
    labelEn: 'Night Bug Hunter',
    detail: 'Beanie · Radar · Café',
    detailEn: 'Beanie · Radar · Coffee',
    config: {
      gender: 'male',
      background: 'slate',
      base: 'cyber-steel',
      hair: 'beanie',
      hairColor: 'emerald',
      eyes: 'curious',
      glasses: 'round',
      topColor: 'steel',
      trimColor: 'orange',
      accessory: 'coffee',
    },
  },
  {
    id: 'critter-dj',
    label: 'Maker Audio',
    labelEn: 'Audio Maker',
    detail: 'Auriculares · Concentrado · Laptop',
    detailEn: 'Headphones · Focused · Laptop',
    config: {
      gender: 'male',
      background: 'obsidian',
      base: 'titanium',
      hair: 'headphones',
      hairColor: 'orange',
      eyes: 'focused',
      glasses: 'sunglasses',
      topColor: 'cobalt',
      trimColor: 'amber',
      accessory: 'laptop',
    },
  },
];

const DEFAULT_CONFIG: NormalizedAvatarConfig = AVATAR_PRESETS[0].config;

const VALID_BACKGROUNDS = new Set<string>(AVATAR_BACKGROUNDS.map((b) => b.value));
const VALID_CHASSIS = new Set<string>(AVATAR_CHASSIS_MATERIALS.map((c) => c.value));
const VALID_HEADWEAR = new Set<string>(AVATAR_HEADWEAR.map((h) => h.value));
const VALID_LEDS = new Set<string>(AVATAR_LED_COLORS.map((l) => l.value));
const VALID_EXPRESSIONS = new Set<string>(AVATAR_EXPRESSIONS.map((e) => e.value));
const VALID_GLASSES = new Set<string>(AVATAR_GLASSES.map((g) => g.value));
const VALID_ACCENTS = new Set<string>(AVATAR_ACCENT_COLORS.map((a) => a.value));
const VALID_TRIMS = new Set<string>(AVATAR_TRIM_COLORS.map((t) => t.value));
const VALID_BADGES = new Set<string>(AVATAR_BADGES.map((b) => b.value));

function mapLegacyBackground(bg?: string): AvatarBackground {
  if (bg && VALID_BACKGROUNDS.has(bg)) return bg as AvatarBackground;
  if (bg === 'cobalt-night') return 'slate';
  if (bg === 'dots-dark') return 'obsidian';
  if (bg === 'linen') return 'warm-sand';
  if (bg === 'sunset-retro') return 'cyber-dusk';
  return DEFAULT_CONFIG.background;
}

function mapLegacyChassis(base?: string): AvatarChassis {
  if (base && VALID_CHASSIS.has(base)) return base as AvatarChassis;
  if (base === 'skin-3' || base === 'skin-4') return 'titanium';
  if (base === 'skin-5' || base === 'skin-6' || base === 'base-robot') return 'cyber-steel';
  if (base === 'base-ghost') return 'rose-quartz';
  return 'ceramic-white';
}

function mapLegacyHeadwear(hair?: string, gender?: AvatarGender): AvatarHeadwear {
  if (hair && VALID_HEADWEAR.has(hair)) return hair as AvatarHeadwear;
  if (hair === 'ponytail' || hair === 'twintails' || hair === 'bob') return 'bun';
  if (hair === 'short' || hair === 'side-part') return gender === 'female' ? 'bun' : 'cap';
  if (hair === 'messy' || hair === 'mohawk') return 'beanie';
  return 'none';
}

function mapLegacyLed(color?: string): AvatarLedColor {
  if (color && VALID_LEDS.has(color)) return color as AvatarLedColor;
  if (color === 'copper' || color === 'chestnut') return 'orange';
  if (color === 'rose') return 'coral';
  if (color === 'blonde') return 'amber';
  return 'mint';
}

function mapLegacyGlasses(glasses?: string): AvatarGlasses {
  if (glasses && VALID_GLASSES.has(glasses)) return glasses as AvatarGlasses;
  if (glasses === 'regular' || glasses === 'mint-frames') return 'round';
  return 'none';
}

function mapLegacyAccent(color?: string): AvatarAccentColor {
  if (color && VALID_ACCENTS.has(color)) return color as AvatarAccentColor;
  if (color === 'terracotta') return 'orange';
  if (color === 'plum') return 'violet';
  if (color === 'olive') return 'emerald';
  if (color === 'amber') return 'coral';
  if (color === 'cream') return 'steel';
  return 'teal';
}

export function normalizeAvatarConfig(raw?: Partial<AvatarConfig> | null): NormalizedAvatarConfig {
  const gender: AvatarGender = raw?.gender === 'female' ? 'female' : 'male';
  const eyes: AvatarExpression =
    raw?.eyes && VALID_EXPRESSIONS.has(raw.eyes) ? (raw.eyes as AvatarExpression) : 'calm';
  const trimColor: AvatarTrimColor =
    raw?.trimColor && VALID_TRIMS.has(raw.trimColor)
      ? (raw.trimColor as AvatarTrimColor)
      : gender === 'female'
        ? 'coral'
        : 'orange';
  const accessory: AvatarAccessory =
    raw?.accessory && VALID_BADGES.has(raw.accessory)
      ? (raw.accessory as AvatarAccessory)
      : 'smartphone';

  return {
    gender,
    background: mapLegacyBackground(raw?.background),
    base: mapLegacyChassis(raw?.base),
    hair: mapLegacyHeadwear(raw?.hair, gender),
    hairColor: mapLegacyLed(raw?.hairColor),
    eyes,
    glasses: mapLegacyGlasses(raw?.glasses),
    topColor: mapLegacyAccent(raw?.topColor),
    trimColor,
    accessory,
  };
}

export function generateRandomAvatarConfig(
  unlockedItems: string[] = [],
  preferredGender?: AvatarGender
): AvatarConfig {
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const gender: AvatarGender = preferredGender ?? (Math.random() < 0.5 ? 'male' : 'female');

  const headwearPool = AVATAR_HEADWEAR.filter(
    (h) => !h.rewardId || unlockedItems.includes(h.rewardId)
  );
  const glassesPool = AVATAR_GLASSES.filter(
    (g) => !g.rewardId || unlockedItems.includes(g.rewardId)
  );
  const badgePool = AVATAR_BADGES.filter(
    (b) => !b.rewardId || unlockedItems.includes(b.rewardId)
  );

  return {
    gender,
    background: pick(AVATAR_BACKGROUNDS).value,
    base: pick(AVATAR_CHASSIS_MATERIALS).value,
    hair: pick(headwearPool).value,
    hairColor: pick(AVATAR_LED_COLORS).value,
    eyes: pick(AVATAR_EXPRESSIONS).value,
    glasses: Math.random() < 0.45 ? pick(glassesPool).value : 'none',
    topColor: pick(AVATAR_ACCENT_COLORS).value,
    trimColor: pick(AVATAR_TRIM_COLORS).value,
    accessory: Math.random() < 0.7 ? pick(badgePool).value : 'none',
  };
}

export function getBgOption(value: AvatarBackground): StudioBgOption {
  return AVATAR_BACKGROUNDS.find((b) => b.value === value) ?? AVATAR_BACKGROUNDS[0];
}

export function getChassisHex(value: AvatarChassis): string {
  return AVATAR_CHASSIS_MATERIALS.find((c) => c.value === value)?.hex ?? '#F1F5F9';
}

export function getLedHex(value: AvatarLedColor): string {
  return AVATAR_LED_COLORS.find((l) => l.value === value)?.hex ?? '#00E5FF';
}

export function getAccentHex(value: AvatarAccentColor): string {
  return AVATAR_ACCENT_COLORS.find((a) => a.value === value)?.hex ?? '#00B4D8';
}

export function getTrimHex(value: AvatarTrimColor): string {
  return AVATAR_TRIM_COLORS.find((t) => t.value === value)?.hex ?? '#FF6B35';
}
