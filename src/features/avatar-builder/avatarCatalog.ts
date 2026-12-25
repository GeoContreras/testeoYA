import type {
  AvatarAccentColor,
  AvatarAccessory,
  AvatarConfig,
  AvatarEarrings,
  AvatarExpression,
  AvatarFacialHair,
  AvatarGender,
  AvatarGlasses,
  AvatarHairColor,
  AvatarHairStyle,
  AvatarHat,
  AvatarMouth,
  AvatarOutfit,
  AvatarSkinTone,
  AvatarTrimColor,
} from '../../types';

export type IndieBgKey =
  | 'sky'
  | 'mint'
  | 'amber'
  | 'lavender'
  | 'coral'
  | 'slate'
  | 'midnight'
  | 'sage';

export interface SwatchOption<T extends string> {
  value: T;
  hex: string;
  shadowHex?: string;
  label: string;
  labelEn: string;
}

export interface LabelOption<T extends string> {
  value: T;
  label: string;
  labelEn: string;
  group?: 'male' | 'female' | 'unisex';
  rewardId?: 'crown-gold' | 'visor-tech';
}

export interface StudioBgOption {
  value: IndieBgKey;
  hex: string;
  hex2: string;
  ring: string;
  label: string;
  labelEn: string;
}

export interface NormalizedAvatarConfig {
  gender: AvatarGender;
  background: IndieBgKey;
  base: AvatarSkinTone;
  hair: AvatarHairStyle;
  hairColor: AvatarHairColor;
  eyes: AvatarExpression;
  mouth: AvatarMouth;
  facialHair: AvatarFacialHair;
  glasses: AvatarGlasses;
  hat: AvatarHat;
  outfit: AvatarOutfit;
  earrings: AvatarEarrings;
  topColor: AvatarAccentColor;
  trimColor: AvatarTrimColor;
  accessory: AvatarAccessory;
}

export interface AvatarPreset {
  id: string;
  label: string;
  labelEn: string;
  detail: string;
  detailEn: string;
  config: NormalizedAvatarConfig;
}

export const AVATAR_SKIN_TONES: SwatchOption<AvatarSkinTone>[] = [
  {value: 'porcelain', hex: '#FDE2D4', shadowHex: '#E5BCA8', label: 'Porcelana', labelEn: 'Porcelain'},
  {value: 'peach', hex: '#F5CBA7', shadowHex: '#D8A67E', label: 'Durazno', labelEn: 'Peach'},
  {value: 'warm-beige', hex: '#E6B88A', shadowHex: '#C79465', label: 'Trigueño', labelEn: 'Warm Beige'},
  {value: 'caramel', hex: '#C68B59', shadowHex: '#A56D3F', label: 'Caramelo', labelEn: 'Caramel'},
  {value: 'bronze', hex: '#9A6138', shadowHex: '#7A4926', label: 'Bronce', labelEn: 'Bronze'},
  {value: 'espresso', hex: '#6B3E26', shadowHex: '#4E2B19', label: 'Ébano', labelEn: 'Espresso'},
];

export const AVATAR_HAIR_STYLES: LabelOption<AvatarHairStyle>[] = [
  {value: 'quiff', label: 'Copete Indie', labelEn: 'Indie Quiff', group: 'male'},
  {value: 'short', label: 'Corto Clásico', labelEn: 'Classic Short', group: 'male'},
  {value: 'fade', label: 'Fade Lateral', labelEn: 'Side Fade', group: 'male'},
  {value: 'messy', label: 'Despeinado Dev', labelEn: 'Messy Dev', group: 'male'},
  {value: 'curly', label: 'Rizado', labelEn: 'Curly', group: 'unisex'},
  {value: 'bald', label: 'Rapado', labelEn: 'Shaved', group: 'male'},
  {value: 'bob', label: 'Bob Moderno', labelEn: 'Modern Bob', group: 'female'},
  {value: 'long-wave', label: 'Largo Ondulado', labelEn: 'Long Waves', group: 'female'},
  {value: 'ponytail', label: 'Coleta Alta', labelEn: 'High Ponytail', group: 'female'},
  {value: 'bun', label: 'Moño Alto', labelEn: 'Top Bun', group: 'female'},
  {value: 'twintails', label: 'Dos Moñitos', labelEn: 'Space Buns', group: 'female'},
  {value: 'pixie', label: 'Pixie Fleco', labelEn: 'Pixie Bangs', group: 'female'},
];

export const AVATAR_HAIR_COLORS: SwatchOption<AvatarHairColor>[] = [
  {value: 'obsidian', hex: '#18181B', label: 'Negro', labelEn: 'Obsidian'},
  {value: 'espresso', hex: '#3E2723', label: 'Café Oscuro', labelEn: 'Espresso'},
  {value: 'chestnut', hex: '#7C4A2D', label: 'Castaño', labelEn: 'Chestnut'},
  {value: 'copper', hex: '#C2592B', label: 'Cobrizo', labelEn: 'Copper'},
  {value: 'blonde', hex: '#EAB308', label: 'Rubio', labelEn: 'Blonde'},
  {value: 'silver', hex: '#94A3B8', label: 'Plata', labelEn: 'Silver'},
  {value: 'indigo', hex: '#3730A3', label: 'Índigo', labelEn: 'Indigo'},
  {value: 'rose', hex: '#DB2777', label: 'Fucsia', labelEn: 'Rose'},
];

export const AVATAR_EXPRESSIONS: LabelOption<AvatarExpression>[] = [
  {value: 'normal', label: 'Natural', labelEn: 'Natural'},
  {value: 'smile', label: 'Alegre', labelEn: 'Happy'},
  {value: 'wink', label: 'Guiño', labelEn: 'Wink'},
  {value: 'focused', label: 'Enfocado', labelEn: 'Focused'},
  {value: 'curious', label: 'Curioso', labelEn: 'Curious'},
  {value: 'cool', label: 'Relajado', labelEn: 'Chill'},
  {value: 'surprised', label: 'Sorprendido', labelEn: 'Surprised'},
  {value: 'star', label: 'Estrella', labelEn: 'Starry'},
];

export const AVATAR_MOUTHS: LabelOption<AvatarMouth>[] = [
  {value: 'smile', label: 'Sonrisa', labelEn: 'Smile'},
  {value: 'grin', label: 'Sonrisa Amplia', labelEn: 'Big Grin'},
  {value: 'calm', label: 'Sereno', labelEn: 'Calm'},
  {value: 'smirk', label: 'Confiado', labelEn: 'Smirk'},
  {value: 'open', label: 'Entusiasmado', labelEn: 'Excited'},
  {value: 'cat', label: 'Tierno :3', labelEn: 'Cute :3'},
];

export const AVATAR_FACIAL_HAIR: LabelOption<AvatarFacialHair>[] = [
  {value: 'none', label: 'Sin barba', labelEn: 'None'},
  {value: 'stubble', label: 'Sombra ligera', labelEn: 'Light Stubble'},
  {value: 'mustache', label: 'Bigote', labelEn: 'Mustache'},
  {value: 'goatee', label: 'Candado', labelEn: 'Goatee'},
  {value: 'full-beard', label: 'Barba completa', labelEn: 'Full Beard'},
];

export const AVATAR_GLASSES: LabelOption<AvatarGlasses>[] = [
  {value: 'none', label: 'Sin gafas', labelEn: 'None'},
  {value: 'round', label: 'Ópticas Redondas', labelEn: 'Round Optics'},
  {value: 'square', label: 'Marco Tech', labelEn: 'Tech Frame'},
  {value: 'cat-eye', label: 'Cat-Eye', labelEn: 'Cat-Eye'},
  {value: 'sunglasses', label: 'Gafas de Sol', labelEn: 'Sunglasses'},
  {value: 'visor-tech', label: 'Visor Tech', labelEn: 'Tech Visor', rewardId: 'visor-tech'},
];

export const AVATAR_HATS: LabelOption<AvatarHat>[] = [
  {value: 'none', label: 'Sin accesorio', labelEn: 'None'},
  {value: 'cap', label: 'Gorra T', labelEn: 'Cap T'},
  {value: 'beanie', label: 'Gorro Beanie', labelEn: 'Beanie'},
  {value: 'headphones', label: 'Auriculares DJ', labelEn: 'Headphones'},
  {value: 'headband', label: 'Cinta Sport', labelEn: 'Headband'},
  {value: 'beret', label: 'Boina Creativa', labelEn: 'Beret'},
  {value: 'bucket', label: 'Bucket Hat', labelEn: 'Bucket Hat'},
  {value: 'crown-gold', label: 'Corona Oro', labelEn: 'Gold Crown', rewardId: 'crown-gold'},
];

export const AVATAR_OUTFITS: LabelOption<AvatarOutfit>[] = [
  {value: 'tshirt', label: 'Camiseta', labelEn: 'T-Shirt'},
  {value: 'hoodie', label: 'Hoodie Dev', labelEn: 'Dev Hoodie'},
  {value: 'collar', label: 'Camisa Polo', labelEn: 'Polo Shirt'},
  {value: 'sweater', label: 'Cuello Alto', labelEn: 'Turtleneck'},
  {value: 'jacket', label: 'Chaqueta Indie', labelEn: 'Indie Jacket'},
  {value: 'blouse', label: 'Escote V', labelEn: 'V-Neck Top'},
];

export const AVATAR_EARRINGS: LabelOption<AvatarEarrings>[] = [
  {value: 'none', label: 'Sin aretes', labelEn: 'None'},
  {value: 'stud', label: 'Perlas / Punto', labelEn: 'Studs'},
  {value: 'hoop', label: 'Aros Dorados', labelEn: 'Gold Hoops'},
];

export const AVATAR_ACCENT_COLORS: SwatchOption<AvatarAccentColor>[] = [
  {value: 'cobalt', hex: '#2563EB', label: 'Cobalto', labelEn: 'Cobalt'},
  {value: 'teal', hex: '#0D9488', label: 'Teal', labelEn: 'Teal'},
  {value: 'emerald', hex: '#059669', label: 'Esmeralda', labelEn: 'Emerald'},
  {value: 'orange', hex: '#EA580C', label: 'Naranja', labelEn: 'Orange'},
  {value: 'coral', hex: '#E11D48', label: 'Coral', labelEn: 'Coral'},
  {value: 'violet', hex: '#7C3AED', label: 'Violeta', labelEn: 'Violet'},
  {value: 'slate', hex: '#475569', label: 'Pizarra', labelEn: 'Slate'},
  {value: 'obsidian', hex: '#18181B', label: 'Carbón', labelEn: 'Charcoal'},
];

export const AVATAR_TRIM_COLORS: SwatchOption<AvatarTrimColor>[] = [
  {value: 'orange', hex: '#F97316', label: 'Naranja', labelEn: 'Orange'},
  {value: 'coral', hex: '#FB7185', label: 'Coral', labelEn: 'Coral'},
  {value: 'teal', hex: '#14B8A6', label: 'Teal', labelEn: 'Teal'},
  {value: 'amber', hex: '#F59E0B', label: 'Ámbar', labelEn: 'Amber'},
  {value: 'mint', hex: '#10B981', label: 'Menta', labelEn: 'Mint'},
  {value: 'violet', hex: '#8B5CF6', label: 'Violeta', labelEn: 'Violet'},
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
  {value: 'crown-badge', label: 'Sello Corona', labelEn: 'Crown Seal', rewardId: 'crown-gold'},
];

export const AVATAR_BACKGROUNDS: StudioBgOption[] = [
  {value: 'sky', hex: '#DBEAFE', hex2: '#EFF6FF', ring: '#60A5FA', label: 'Cielo', labelEn: 'Sky'},
  {value: 'mint', hex: '#CCFBF1', hex2: '#F0FDFA', ring: '#2DD4BF', label: 'Menta', labelEn: 'Mint'},
  {value: 'amber', hex: '#FEF3C7', hex2: '#FFFBEB', ring: '#F59E0B', label: 'Ámbar', labelEn: 'Amber'},
  {value: 'lavender', hex: '#EDE9FE', hex2: '#F5F3FF', ring: '#A78BFA', label: 'Lavanda', labelEn: 'Lavender'},
  {value: 'coral', hex: '#FFE4E6', hex2: '#FFF1F2', ring: '#FB7185', label: 'Coral', labelEn: 'Coral'},
  {value: 'sage', hex: '#DCFCE7', hex2: '#F0FDF4', ring: '#4ADE80', label: 'Salvia', labelEn: 'Sage'},
  {value: 'slate', hex: '#E2E8F0', hex2: '#F8FAFC', ring: '#94A3B8', label: 'Estudio', labelEn: 'Studio'},
  {value: 'midnight', hex: '#1E293B', hex2: '#0F172A', ring: '#38BDF8', label: 'Nocturno', labelEn: 'Midnight'},
];

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'indie-builder',
    label: 'Indie Builder',
    labelEn: 'Indie Builder',
    detail: 'Hombre · Copete · Ópticas · Hoodie',
    detailEn: 'Male · Quiff · Round · Hoodie',
    config: {
      gender: 'male',
      background: 'sky',
      base: 'peach',
      hair: 'quiff',
      hairColor: 'obsidian',
      eyes: 'normal',
      mouth: 'smile',
      facialHair: 'none',
      glasses: 'round',
      hat: 'none',
      outfit: 'hoodie',
      earrings: 'none',
      topColor: 'cobalt',
      trimColor: 'orange',
      accessory: 'laptop',
    },
  },
  {
    id: 'qa-nova',
    label: 'QA Creativa',
    labelEn: 'Creative QA',
    detail: 'Mujer · Bob · Cat-Eye · Cazabugs',
    detailEn: 'Female · Bob · Cat-Eye · Bug Hunter',
    config: {
      gender: 'female',
      background: 'mint',
      base: 'warm-beige',
      hair: 'bob',
      hairColor: 'indigo',
      eyes: 'wink',
      mouth: 'grin',
      facialHair: 'none',
      glasses: 'cat-eye',
      hat: 'beret',
      outfit: 'blouse',
      earrings: 'hoop',
      topColor: 'teal',
      trimColor: 'coral',
      accessory: 'bug-badge',
    },
  },
  {
    id: 'senior-dev',
    label: 'Senior Dev',
    labelEn: 'Senior Dev',
    detail: 'Hombre · Rizado · Barba · DJ',
    detailEn: 'Male · Curly · Beard · Headphones',
    config: {
      gender: 'male',
      background: 'amber',
      base: 'bronze',
      hair: 'curly',
      hairColor: 'obsidian',
      eyes: 'smile',
      mouth: 'grin',
      facialHair: 'full-beard',
      glasses: 'sunglasses',
      hat: 'headphones',
      outfit: 'jacket',
      earrings: 'none',
      topColor: 'obsidian',
      trimColor: 'amber',
      accessory: 'coffee',
    },
  },
  {
    id: 'product-lead',
    label: 'Product Lead',
    labelEn: 'Product Lead',
    detail: 'Mujer · Largo · Gafas Tech · Smartphone',
    detailEn: 'Female · Long · Tech Frame · Smartphone',
    config: {
      gender: 'female',
      background: 'lavender',
      base: 'porcelain',
      hair: 'long-wave',
      hairColor: 'copper',
      eyes: 'normal',
      mouth: 'smile',
      facialHair: 'none',
      glasses: 'square',
      hat: 'none',
      outfit: 'sweater',
      earrings: 'stud',
      topColor: 'violet',
      trimColor: 'teal',
      accessory: 'smartphone',
    },
  },
  {
    id: 'maker-beanie',
    label: 'Maker Nocturno',
    labelEn: 'Night Maker',
    detail: 'Hombre · Beanie · Candado · Rayo',
    detailEn: 'Male · Beanie · Goatee · Bolt',
    config: {
      gender: 'male',
      background: 'midnight',
      base: 'caramel',
      hair: 'fade',
      hairColor: 'espresso',
      eyes: 'focused',
      mouth: 'smirk',
      facialHair: 'goatee',
      glasses: 'square',
      hat: 'beanie',
      outfit: 'hoodie',
      earrings: 'none',
      topColor: 'emerald',
      trimColor: 'orange',
      accessory: 'bolt',
    },
  },
  {
    id: 'studio-founder',
    label: 'Founder Studio',
    labelEn: 'Studio Founder',
    detail: 'Mujer · Moño · Gorra · Tablet',
    detailEn: 'Female · Bun · Cap · Tablet',
    config: {
      gender: 'female',
      background: 'coral',
      base: 'espresso',
      hair: 'bun',
      hairColor: 'obsidian',
      eyes: 'smile',
      mouth: 'open',
      facialHair: 'none',
      glasses: 'round',
      hat: 'headband',
      outfit: 'collar',
      earrings: 'hoop',
      topColor: 'coral',
      trimColor: 'amber',
      accessory: 'tablet',
    },
  },
];

const VALID_BACKGROUNDS = new Set<string>(AVATAR_BACKGROUNDS.map((b) => b.value));
const VALID_SKINS = new Set<string>(AVATAR_SKIN_TONES.map((s) => s.value));
const VALID_HAIRS = new Set<string>(AVATAR_HAIR_STYLES.map((h) => h.value));
const VALID_HAIR_COLORS = new Set<string>(AVATAR_HAIR_COLORS.map((c) => c.value));
const VALID_EXPRESSIONS = new Set<string>(AVATAR_EXPRESSIONS.map((e) => e.value));
const VALID_MOUTHS = new Set<string>(AVATAR_MOUTHS.map((m) => m.value));
const VALID_FACIAL_HAIR = new Set<string>(AVATAR_FACIAL_HAIR.map((f) => f.value));
const VALID_GLASSES = new Set<string>(AVATAR_GLASSES.map((g) => g.value));
const VALID_HATS = new Set<string>(AVATAR_HATS.map((h) => h.value));
const VALID_OUTFITS = new Set<string>(AVATAR_OUTFITS.map((o) => o.value));
const VALID_EARRINGS = new Set<string>(AVATAR_EARRINGS.map((e) => e.value));
const VALID_ACCENTS = new Set<string>(AVATAR_ACCENT_COLORS.map((a) => a.value));
const VALID_TRIMS = new Set<string>(AVATAR_TRIM_COLORS.map((t) => t.value));
const VALID_BADGES = new Set<string>(AVATAR_BADGES.map((b) => b.value));

function mapLegacyBackground(bg?: string): IndieBgKey {
  if (bg && VALID_BACKGROUNDS.has(bg)) return bg as IndieBgKey;
  if (bg === 'teal-mist') return 'mint';
  if (bg === 'cyber-dusk' || bg === 'sunset-retro') return 'lavender';
  if (bg === 'terracotta') return 'coral';
  if (bg === 'obsidian' || bg === 'cobalt-night' || bg === 'dots-dark') return 'midnight';
  if (bg === 'warm-sand' || bg === 'linen') return 'amber';
  if (bg === 'grid-light') return 'slate';
  return 'sky';
}

function mapLegacySkin(base?: string): AvatarSkinTone {
  if (base && VALID_SKINS.has(base)) return base as AvatarSkinTone;
  if (base === 'ceramic-white' || base === 'rose-quartz' || base === 'skin-1') return 'porcelain';
  if (base === 'champagne' || base === 'skin-2') return 'peach';
  if (base === 'titanium' || base === 'skin-3') return 'warm-beige';
  if (base === 'skin-4') return 'caramel';
  if (base === 'cyber-steel' || base === 'skin-5') return 'bronze';
  if (base === 'obsidian-matte' || base === 'skin-6') return 'espresso';
  return 'peach';
}

function mapLegacyHairAndHat(
  rawHair?: string,
  rawHat?: string,
  gender: AvatarGender = 'male'
): {hair: AvatarHairStyle; hat: AvatarHat} {
  let hat: AvatarHat =
    rawHat && VALID_HATS.has(rawHat) ? (rawHat as AvatarHat) : 'none';

  // Legacy Cyber-Critter stored headwear inside `hair`
  if (!rawHat && rawHair && VALID_HATS.has(rawHair) && rawHair !== 'none') {
    hat = rawHair as AvatarHat;
  }

  let hair: AvatarHairStyle;
  if (rawHair && VALID_HAIRS.has(rawHair)) {
    hair = rawHair as AvatarHairStyle;
  } else {
    hair = gender === 'female' ? 'bob' : 'quiff';
  }

  return {hair, hat};
}

function mapLegacyHairColor(color?: string): AvatarHairColor {
  if (color && VALID_HAIR_COLORS.has(color)) return color as AvatarHairColor;
  if (color === 'orange') return 'copper';
  if (color === 'coral') return 'rose';
  if (color === 'amber') return 'blonde';
  if (color === 'violet') return 'indigo';
  if (color === 'mint' || color === 'emerald') return 'obsidian';
  return 'obsidian';
}

function mapLegacyEyes(eyes?: string): AvatarExpression {
  if (eyes && VALID_EXPRESSIONS.has(eyes)) return eyes as AvatarExpression;
  if (eyes === 'happy') return 'smile';
  if (eyes === 'epic') return 'star';
  if (eyes === 'determined' || eyes === 'minimal') return 'focused';
  if (eyes === 'bug' || eyes === 'glitch') return 'surprised';
  return 'normal';
}

function mapLegacyGlasses(glasses?: string): AvatarGlasses {
  if (glasses && VALID_GLASSES.has(glasses)) return glasses as AvatarGlasses;
  if (glasses === 'regular' || glasses === 'mint-frames') return 'round';
  return 'none';
}

function mapLegacyAccent(color?: string): AvatarAccentColor {
  if (color && VALID_ACCENTS.has(color)) return color as AvatarAccentColor;
  if (color === 'steel') return 'slate';
  return 'cobalt';
}

export function normalizeAvatarConfig(raw?: Partial<AvatarConfig> | null): NormalizedAvatarConfig {
  const gender: AvatarGender = raw?.gender === 'female' ? 'female' : 'male';
  const {hair, hat} = mapLegacyHairAndHat(raw?.hair, raw?.hat, gender);

  const mouth: AvatarMouth =
    raw?.mouth && VALID_MOUTHS.has(raw.mouth) ? (raw.mouth as AvatarMouth) : 'smile';

  const facialHair: AvatarFacialHair =
    raw?.facialHair && VALID_FACIAL_HAIR.has(raw.facialHair)
      ? (raw.facialHair as AvatarFacialHair)
      : 'none';

  const outfit: AvatarOutfit =
    raw?.outfit && VALID_OUTFITS.has(raw.outfit)
      ? (raw.outfit as AvatarOutfit)
      : gender === 'female'
        ? 'blouse'
        : 'hoodie';

  const earrings: AvatarEarrings =
    raw?.earrings && VALID_EARRINGS.has(raw.earrings)
      ? (raw.earrings as AvatarEarrings)
      : gender === 'female' && !raw?.earrings
        ? 'stud'
        : 'none';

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
    base: mapLegacySkin(raw?.base),
    hair,
    hairColor: mapLegacyHairColor(raw?.hairColor),
    eyes: mapLegacyEyes(raw?.eyes),
    mouth,
    facialHair,
    glasses: mapLegacyGlasses(raw?.glasses),
    hat,
    outfit,
    earrings,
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

  const hairPool = AVATAR_HAIR_STYLES.filter(
    (h) => h.group === gender || h.group === 'unisex'
  );
  const hatPool = AVATAR_HATS.filter(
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
    base: pick(AVATAR_SKIN_TONES).value,
    hair: pick(hairPool).value,
    hairColor: pick(AVATAR_HAIR_COLORS).value,
    eyes: pick(AVATAR_EXPRESSIONS).value,
    mouth: pick(AVATAR_MOUTHS).value,
    facialHair:
      gender === 'male' && Math.random() < 0.4 ? pick(AVATAR_FACIAL_HAIR).value : 'none',
    glasses: Math.random() < 0.5 ? pick(glassesPool).value : 'none',
    hat: Math.random() < 0.45 ? pick(hatPool).value : 'none',
    outfit: pick(AVATAR_OUTFITS).value,
    earrings:
      gender === 'female' && Math.random() < 0.65 ? pick(AVATAR_EARRINGS).value : 'none',
    topColor: pick(AVATAR_ACCENT_COLORS).value,
    trimColor: pick(AVATAR_TRIM_COLORS).value,
    accessory: Math.random() < 0.75 ? pick(badgePool).value : 'none',
  };
}

export function getBgOption(value: IndieBgKey): StudioBgOption {
  return AVATAR_BACKGROUNDS.find((b) => b.value === value) ?? AVATAR_BACKGROUNDS[0];
}

export function getSkinOption(value: AvatarSkinTone): {hex: string; shadowHex: string} {
  const found = AVATAR_SKIN_TONES.find((s) => s.value === value) ?? AVATAR_SKIN_TONES[1];
  return {hex: found.hex, shadowHex: found.shadowHex ?? '#D8A67E'};
}

export function getHairColorHex(value: AvatarHairColor): string {
  return AVATAR_HAIR_COLORS.find((c) => c.value === value)?.hex ?? '#18181B';
}

export function getAccentHex(value: AvatarAccentColor): string {
  return AVATAR_ACCENT_COLORS.find((a) => a.value === value)?.hex ?? '#2563EB';
}

export function getTrimHex(value: AvatarTrimColor): string {
  return AVATAR_TRIM_COLORS.find((t) => t.value === value)?.hex ?? '#F97316';
}
