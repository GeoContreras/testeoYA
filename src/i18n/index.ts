import type {AppCategory, AppStage, TestStatus, UserPrimaryRole} from '../types';

export type AppLanguage = 'es' | 'en';

export type Translator = (es: string, en: string) => string;

const LANG_KEY = 'testeoya_lang';

export function getInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'es';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'es' || saved === 'en') return saved;
    const browserLang = window.navigator.language?.toLowerCase() ?? '';
    return browserLang.startsWith('en') ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

export function persistLanguage(lang: AppLanguage): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

const CATEGORY_EN: Record<AppCategory, string> = {
  Productividad: 'Productivity',
  Juegos: 'Games',
  'Redes Sociales': 'Social',
  Utilidades: 'Utilities',
  Educación: 'Education',
  IA: 'AI',
  Finanzas: 'Finance',
  Otros: 'Other',
};

export function translateCategory(cat: AppCategory | 'Todas', lang: AppLanguage): string {
  if (lang === 'es') return cat;
  if (cat === 'Todas') return 'All';
  return CATEGORY_EN[cat] ?? cat;
}

const STAGE_EN: Record<AppStage, string> = {
  'Idea/Prototipo': 'Prototype',
  Beta: 'Beta',
  Lanzada: 'Launched',
};

export function translateStage(stage: AppStage | 'Todos', lang: AppLanguage): string {
  if (lang === 'es') return stage;
  if (stage === 'Todos') return 'All';
  return STAGE_EN[stage] ?? stage;
}

const ROLE_LABELS: Record<AppLanguage, Record<UserPrimaryRole, string>> = {
  es: {creator: 'Creador indie', tester: 'Tester', both: 'Creador y Tester'},
  en: {creator: 'Indie creator', tester: 'Tester', both: 'Creator & Tester'},
};

export function translateRole(role: UserPrimaryRole, lang: AppLanguage): string {
  return ROLE_LABELS[lang][role];
}

const STATUS_LABELS: Record<AppLanguage, Record<TestStatus, string>> = {
  es: {
    reserved: 'Reservada (60m)',
    pending_review: 'En revisión (48h)',
    clarification_requested: 'Aclaración solicitada (24h)',
    approved: 'Aprobada',
    disputed: 'En disputa',
    rejected: 'Rechazada',
    expired: 'Expirada',
  },
  en: {
    reserved: 'Reserved (60m)',
    pending_review: 'In review (48h)',
    clarification_requested: 'Clarification requested (24h)',
    approved: 'Approved',
    disputed: 'Disputed',
    rejected: 'Rejected',
    expired: 'Expired',
  },
};

export function translateTestStatus(status: TestStatus, lang: AppLanguage): string {
  return STATUS_LABELS[lang][status];
}

const LEVEL_TITLES_EN: Record<string, string> = {
  Explorador: 'Explorer',
  Colaborador: 'Contributor',
  Analista: 'Analyst',
  Especialista: 'Specialist',
  'QA Senior': 'Senior QA',
  Referente: 'Authority',
  Leyenda: 'Legend',
};

export function translateLevelTitle(title: string, lang: AppLanguage): string {
  if (lang === 'es') return title;
  return LEVEL_TITLES_EN[title] ?? title;
}

const CHEST_LABELS_EN: Record<string, string> = {
  Bronce: 'Bronze',
  Plata: 'Silver',
  Oro: 'Gold',
};

export function translateChestLabel(label: string, lang: AppLanguage): string {
  if (lang === 'es') return label;
  return CHEST_LABELS_EN[label] ?? label;
}
