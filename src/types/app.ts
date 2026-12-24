export type AppCategory =
  | 'Productividad'
  | 'Juegos'
  | 'Redes Sociales'
  | 'Utilidades'
  | 'Educación'
  | 'IA'
  | 'Finanzas'
  | 'Otros';

export type AppPlatform =
  | 'Web/PWA'
  | 'Android'
  | 'iOS'
  | 'Extensión'
  | 'Windows'
  | 'Mac';

export type AppStage = 'Idea/Prototipo' | 'Beta' | 'Lanzada';

export type CampaignStatus = 'active' | 'paused' | 'closed' | 'removed';

export interface AppCampaign {
  id: string;
  creatorId: string;
  slug: string;
  name: string;
  tagline: string;
  targetUrl: string;
  logoUrl: string | null;
  category: AppCategory;
  platforms: AppPlatform[];
  stage: AppStage;
  demoNotes: string;
  baseReward: 5 | 8 | 10;
  bonusReward: number;
  rewardPerTest: number;
  commissionRate: number; // 0 en MVP; listo para fee futuro
  slotsTotal: number;
  slotsReserved: number;
  slotsCompleted: number;
  status: CampaignStatus;
  avgRating: number;
  approvedReviewsCount: number;
  // Preparado para monetización futura
  boostedUntil: string | null;
  customChecklist: string[] | null;
  createdAt: string;
}

export interface CreateAppInput {
  name: string;
  tagline: string;
  targetUrl: string;
  logoUrl: string | null;
  category: AppCategory;
  platforms: AppPlatform[];
  stage: AppStage;
  baseReward: 5 | 8 | 10;
  bonusReward: number;
  slotsTotal: number;
  demoNotes: string;
}

export const APP_CATEGORIES: AppCategory[] = [
  'Productividad',
  'Juegos',
  'Redes Sociales',
  'Utilidades',
  'Educación',
  'IA',
  'Finanzas',
  'Otros',
];

export const APP_PLATFORMS: AppPlatform[] = [
  'Web/PWA',
  'Android',
  'iOS',
  'Extensión',
  'Windows',
  'Mac',
];

export const APP_STAGES: AppStage[] = ['Idea/Prototipo', 'Beta', 'Lanzada'];
