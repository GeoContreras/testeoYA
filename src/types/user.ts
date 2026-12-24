export type UserPrimaryRole = 'creator' | 'tester' | 'both';
export type SystemRole = 'member' | 'admin';

export type AvatarGender = 'male' | 'female';

export type AvatarBackground =
  | 'teal-mist'
  | 'slate'
  | 'cyber-dusk'
  | 'terracotta'
  | 'sage'
  | 'obsidian'
  | 'grid-light'
  | 'warm-sand'
  | 'cobalt-night'
  | 'dots-dark'
  | 'linen'
  | 'sunset-retro';

export type AvatarChassis =
  | 'ceramic-white'
  | 'titanium'
  | 'cyber-steel'
  | 'obsidian-matte'
  | 'champagne'
  | 'rose-quartz';

export type AvatarLedColor = 'mint' | 'emerald' | 'orange' | 'coral' | 'amber' | 'violet';

export type AvatarAccentColor =
  | 'teal'
  | 'orange'
  | 'coral'
  | 'steel'
  | 'cobalt'
  | 'emerald'
  | 'violet'
  | 'obsidian';

export type AvatarTrimColor = 'orange' | 'coral' | 'teal' | 'amber' | 'mint' | 'silver';

export type AvatarHeadwear = 'none' | 'cap' | 'beanie' | 'headphones' | 'bun' | 'crown-gold';

export type AvatarExpression =
  | 'calm'
  | 'happy'
  | 'determined'
  | 'curious'
  | 'bug'
  | 'glitch'
  | 'focused'
  | 'minimal'
  | 'surprised'
  | 'wink'
  | 'epic';

export type AvatarGlasses = 'none' | 'round' | 'sunglasses' | 'visor-tech';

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
  background: AvatarBackground;
  base: AvatarChassis | string;
  hair: AvatarHeadwear | string;
  hairColor?: AvatarLedColor | string;
  eyes: AvatarExpression | string;
  glasses: AvatarGlasses | string;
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
