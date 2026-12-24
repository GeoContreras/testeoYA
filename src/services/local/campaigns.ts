import type {
  AppCampaign,
  CampaignStatus,
  CreateAppInput,
  StoreState,
} from '../../types';
import {validateExternalHttpsUrl} from '../../utils/urlSafety';
import {prependActivityEvent, uid} from './storage';

export function createAppCampaignAtomic(
  state: StoreState,
  creatorId: string,
  input: CreateAppInput
): {next: StoreState; app: AppCampaign} {
  const creator = state.profiles.find((p) => p.id === creatorId);
  if (!creator) throw new Error('Usuario no encontrado.');
  if (creator.isSuspended) throw new Error('Tu cuenta está suspendida.');

  // Doble candado anti-multicuentas (el administrador fundador puede publicar apps iniciales)
  if (creator.approvedTestsCount < 1 && creator.systemRole !== 'admin') {
    throw new Error(
      'Debes completar y aprobar al menos 1 prueba real antes de publicar tu primera aplicación.'
    );
  }

  const urlCheck = validateExternalHttpsUrl(input.targetUrl);
  if (!urlCheck.valid) throw new Error(urlCheck.error ?? 'URL inválida.');
  if (input.logoUrl && !validateExternalHttpsUrl(input.logoUrl).valid) {
    throw new Error('La URL del logo debe comenzar con https://.');
  }

  const name = input.name.trim();
  const tagline = input.tagline.trim();
  if (name.length < 2 || name.length > 40) {
    throw new Error('El nombre debe tener entre 2 y 40 caracteres.');
  }
  if (tagline.length < 8 || tagline.length > 100) {
    throw new Error('La descripción breve debe tener entre 8 y 100 caracteres.');
  }
  if (input.platforms.length === 0) throw new Error('Selecciona al menos una plataforma.');
  if (![5, 8, 10].includes(input.baseReward)) {
    throw new Error('El pago base debe ser 5, 8 o 10 créditos.');
  }
  if (input.bonusReward < 0 || input.bonusReward > 50) {
    throw new Error('El bonus opcional debe estar entre 0 y 50 créditos.');
  }
  if (input.slotsTotal < 1 || input.slotsTotal > 100) {
    throw new Error('La cantidad de cupos debe estar entre 1 y 100.');
  }

  const rewardPerTest = input.baseReward + input.bonusReward;
  const totalEscrow = rewardPerTest * input.slotsTotal;
  const isUnlimitedAdmin = creator.systemRole === 'admin';
  if (!isUnlimitedAdmin && creator.creditsBalance < totalEscrow) {
    throw new Error(
      `Créditos insuficientes. Necesitas ${totalEscrow} cr y tienes ${creator.creditsBalance} cr.`
    );
  }

  const nowIso = new Date().toISOString();
  const slugBase = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const slug = `${slugBase || 'app'}-${Math.random().toString(36).slice(2, 6)}`;

  const newApp: AppCampaign = {
    id: uid('app'),
    creatorId,
    slug,
    name,
    tagline,
    targetUrl: urlCheck.normalized,
    logoUrl: input.logoUrl?.trim() || null,
    category: input.category,
    platforms: input.platforms,
    stage: input.stage,
    demoNotes: input.demoNotes.trim(),
    baseReward: input.baseReward,
    bonusReward: input.bonusReward,
    rewardPerTest,
    commissionRate: 0,
    slotsTotal: input.slotsTotal,
    slotsReserved: 0,
    slotsCompleted: 0,
    status: 'active',
    avgRating: 0,
    approvedReviewsCount: 0,
    boostedUntil: null,
    customChecklist: null,
    createdAt: nowIso,
  };

  const newBalance = isUnlimitedAdmin ? creator.creditsBalance : creator.creditsBalance - totalEscrow;
  const profiles = state.profiles.map((p) =>
    p.id === creatorId
      ? {
          ...p,
          creditsBalance: newBalance,
          creditsInEscrow: isUnlimitedAdmin ? p.creditsInEscrow : p.creditsInEscrow + totalEscrow,
        }
      : p
  );

  const ledger = [
    {
      id: uid('led'),
      userId: creatorId,
      delta: isUnlimitedAdmin ? 0 : -totalEscrow,
      balanceAfter: newBalance,
      txType: 'campaign_escrow_lock' as const,
      refAppId: newApp.id,
      refSubmissionId: null,
      note: isUnlimitedAdmin
        ? `Campaña publicada con créditos ilimitados (Admin) · ${input.slotsTotal} cupos en ${name}`
        : `Escrow retenido para ${input.slotsTotal} cupos en ${name}`,
      createdAt: nowIso,
    },
    ...state.ledger,
  ];

  const communityPosts = prependActivityEvent(
    state.communityPosts,
    creatorId,
    `@${creator.handle} publicó ${name} en el directorio (+${rewardPerTest} cr por prueba).`,
    `/app/${slug}`
  );

  return {
    next: {...state, profiles, apps: [newApp, ...state.apps], ledger, communityPosts},
    app: newApp,
  };
}

export function setCampaignStatusAtomic(
  state: StoreState,
  appId: string,
  actorId: string,
  targetStatus: CampaignStatus,
  isAdmin = false
): {next: StoreState; refundedCredits: number} {
  const app = state.apps.find((a) => a.id === appId);
  if (!app) throw new Error('Campaña no encontrada.');
  if (!isAdmin && app.creatorId !== actorId) throw new Error('Sin permisos.');

  if (targetStatus === 'closed' && app.status !== 'closed') {
    const creator = state.profiles.find((p) => p.id === app.creatorId);
    const creatorIsAdmin = creator?.systemRole === 'admin';
    const freeSlots = Math.max(0, app.slotsTotal - app.slotsReserved - app.slotsCompleted);
    const refund = creatorIsAdmin ? 0 : freeSlots * app.rewardPerTest;
    const nowIso = new Date().toISOString();

    const apps = state.apps.map((a) =>
      a.id === appId
        ? {...a, status: 'closed' as const, slotsTotal: a.slotsReserved + a.slotsCompleted}
        : a
    );
    if (refund === 0) return {next: {...state, apps}, refundedCredits: 0};

    let newBalance = 0;
    const profiles = state.profiles.map((p) => {
      if (p.id !== app.creatorId) return p;
      newBalance = p.creditsBalance + refund;
      return {
        ...p,
        creditsBalance: newBalance,
        creditsInEscrow: Math.max(0, p.creditsInEscrow - refund),
      };
    });

    const ledger = [
      {
        id: uid('led'),
        userId: app.creatorId,
        delta: refund,
        balanceAfter: newBalance,
        txType: 'campaign_escrow_refund' as const,
        refAppId: app.id,
        refSubmissionId: null,
        note: `Reembolso automático de ${freeSlots} cupos libres al cerrar ${app.name}`,
        createdAt: nowIso,
      },
      ...state.ledger,
    ];
    return {next: {...state, apps, profiles, ledger}, refundedCredits: refund};
  }

  const apps = state.apps.map((a) => (a.id === appId ? {...a, status: targetStatus} : a));
  return {next: {...state, apps}, refundedCredits: 0};
}
