export type UserPrimaryRole = 'creator' | 'tester' | 'both';
export type SystemRole = 'member' | 'admin';

export type AvatarGender = 'male' | 'female';

export type AvatarBackground =
  | 'sky'
  | 'mint'
  | 'amber'
  | 'lavender'
  | 'coral'
  | 'slate'
  | 'midnight'
  | 'sage'
  | 'teal-mist'
  | 'cyber-dusk'
  | 'terracotta'
  | 'obsidian'
  | 'grid-light'
  | 'warm-sand'
  | 'cobalt-night'
  | 'dots-dark'
  | 'linen'
  | 'sunset-retro';

export type AvatarSkinTone =
  | 'porcelain'
  | 'peach'
  | 'warm-beige'
  | 'caramel'
  | 'bronze'
  | 'espresso';

export type AvatarChassis = AvatarSkinTone | string;

export type AvatarHairColor =
  | 'obsidian'
  | 'espresso'
  | 'chestnut'
  | 'copper'
  | 'blonde'
  | 'silver'
  | 'indigo'
  | 'rose';

export type AvatarLedColor = AvatarHairColor | string;

export type AvatarHairStyle =
  | 'quiff'
  | 'short'
  | 'fade'
  | 'messy'
  | 'curly'
  | 'bald'
  | 'bob'
  | 'long-wave'
  | 'ponytail'
  | 'bun'
  | 'twintails'
  | 'pixie';

export type AvatarHeadwear = AvatarHairStyle | string;

export type AvatarHat =
  | 'none'
  | 'cap'
  | 'beanie'
  | 'headphones'
  | 'headband'
  | 'beret'
  | 'bucket'
  | 'crown-gold';

export type AvatarExpression =
  | 'normal'
  | 'smile'
  | 'wink'
  | 'focused'
  | 'curious'
  | 'cool'
  | 'surprised'
  | 'star';

export type AvatarMouth = 'smile' | 'grin' | 'calm' | 'smirk' | 'open' | 'cat';

export type AvatarFacialHair = 'none' | 'stubble' | 'goatee' | 'full-beard' | 'mustache';

export type AvatarGlasses = 'none' | 'round' | 'square' | 'cat-eye' | 'sunglasses' | 'visor-tech';

export type AvatarOutfit = 'tshirt' | 'hoodie' | 'collar' | 'sweater' | 'jacket' | 'blouse';

export type AvatarEarrings = 'none' | 'stud' | 'hoop';

export type AvatarAccentColor =
  | 'cobalt'
  | 'teal'
  | 'emerald'
  | 'orange'
  | 'coral'
  | 'violet'
  | 'slate'
  | 'obsidian';

export type AvatarTrimColor = 'orange' | 'coral' | 'teal' | 'amber' | 'mint' | 'violet';

export type AvatarAccessory =
  | 'none'
  | 'smartphone'
  | 'tablet'
  | 'coffee'
  | 'bug-badge'
  | 'laptop'
  | 'crown-badge'
  | 'bolt'
  | 'sparkle';

export interface AvatarConfig {
  gender?: AvatarGender;
  background: AvatarBackground | string;
  base: AvatarSkinTone | string;
  hair: AvatarHairStyle | string;
  hairColor?: AvatarHairColor | string;
  eyes: AvatarExpression | string;
  mouth?: AvatarMouth | string;
  facialHair?: AvatarFacialHair | string;
  glasses: AvatarGlasses | string;
  hat?: AvatarHat | string;
  outfit?: AvatarOutfit | string;
  earrings?: AvatarEarrings | string;
  topColor?: AvatarAccentColor | string;
  trimColor?: AvatarTrimColor | string;
  accessory: AvatarAccessory | string;
}

export interface Profile {
  id: string;
  email: string;
  handle: string;
  primaryRole: UserPrimaryRole;
  systemRole: SystemRole;
  bio: string;
  socialUrl: string;
  avatarConfig: AvatarConfig;
  creditsBalance: number;
  creditsInEscrow: number;
  approvedTestsCount: number;
  xpPoints: number;
  unlockedAvatarItems: string[];
  welcomeProfileClaimed: boolean;
  welcomeFirstTestClaimed: boolean;
  weeklyRankBadge: 1 | 2 | 3 | null;
  swapBlockedUntil: string | null;
  isSuspended: boolean;
  // Preparado para monetización futura (sin pagos en MVP)
  isVerifiedTester: boolean;
  proPlanUntil: string | null;
  createdAt: string;
}
