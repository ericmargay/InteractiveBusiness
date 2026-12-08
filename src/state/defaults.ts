// Blank session (new client: everything pending, nothing turned into zero) and the
// demonstration scenario (hypothetical values, status "demo").
import { AGENTS, type AgentId } from '@/config/agents';
import { FIELDS } from '@/config/assessment';
import { KPIS } from '@/config/kpis';
import { MODULES, OPTIONALS, TIERS, tierIndex, type Tier } from '@/config/modules';
import { PRICING } from '@/config/pricing';
import { PHASES } from '@/config/roadmap';
import { CONTROLS, LEVEL_ORDER, type DataClass, type Permission, type SecurityLevel } from '@/config/security';
import { DEFAULT_ACTIVITIES } from '@/config/savings';
import { lt } from '@/config/types';
import { uid } from '@/lib/utils';
import { SCHEMA_VERSION, type CloudItem, type Session, type Tracked } from './schema';

const firstOfNextMonth = () => {
  const d = new Date();
  const n = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-01`;
};

export function modulesForTier(tier: Tier): Record<string, boolean> {
  const idx = tierIndex(tier);
  return Object.fromEntries(MODULES.map((m) => [m.id, tierIndex(m.tier) <= idx]));
}

export function controlsForLevel(level: SecurityLevel): Record<string, boolean> {
  const idx = LEVEL_ORDER.indexOf(level);
  return Object.fromEntries(CONTROLS.map((c) => [c.id, LEVEL_ORDER.indexOf(c.from) <= idx]));
}

const P = (pub: Permission, int: Permission, conf: Permission, res: Permission): Record<DataClass, Permission> => ({
  public: pub,
  internal: int,
  confidential: conf,
  restricted: res,
});

export function defaultAccess(): Record<AgentId, Record<DataClass, Permission>> {
  return {
    reception: P('share', 'read', 'write', 'none'),
    qualification: P('read', 'read', 'write', 'none'),
    matching: P('share', 'read', 'read', 'none'),
    followup: P('share', 'read', 'write', 'none'),
    scheduling: P('read', 'read', 'write', 'none'),
    'crm-manager': P('read', 'write', 'write', 'read'),
    marketing: P('share', 'read', 'none', 'none'),
    documentation: P('read', 'read', 'write', 'write'),
    analyst: P('read', 'read', 'read', 'none'),
    intelligence: P('read', 'read', 'read', 'none'),
    postsale: P('share', 'read', 'write', 'none'),
    supervisor: P('read', 'read', 'read', 'read'),
  };
}

function cloudItems(): CloudItem[] {
  return PRICING.cloud.map((c) => ({
    id: c.id,
    catalogId: c.id,
    kind: c.kind,
    label: c.label,
    provider: c.provider,
    region: c.kind === 'gpu' ? 'US' : 'us-east / us-central',
    instanceType: '',
    cpu: c.cpu,
    ramGB: c.ramGB,
    gpu: c.kind === 'gpu' ? 'GPU 24–48 GB (por definir)' : '',
    pricing: c.pricing,
    currency: c.currency,
    min: c.min,
    max: c.max,
    priceMode: 'mid',
    customPrice: null,
    schedule: c.kind === 'gpu' ? 'onDemand' : 'always',
    onDemandHours: c.kind === 'gpu' ? 40 : 730,
    quantity: 1,
    redundancy: 1,
    storageGB: 0,
    storageCost: 0,
    trafficCost: 0,
    backupCost: 0,
    extraCost: 0,
    linkedToAi: c.kind === 'api',
    source: { url: '', checkedAt: null, status: 'estimate', note: 'Rango ilustrativo; no es una cotización del proveedor.' },
  }));
}

export function blankAssessment(): Record<string, Tracked> {
  return Object.fromEntries(FIELDS.map((f) => [f.id, { value: null, status: 'pending' as const }]));
}

export function createBlankSession(label = ''): Session {
  const now = new Date().toISOString();
  return {
    meta: {
      schemaVersion: SCHEMA_VERSION,
      id: uid('ses'),
      label,
      proposalVersion: '1.0',
      createdAt: now,
      updatedAt: now,
      currency: 'MXN',
      fx: { ...PRICING.fx },
      isDemo: false,
    },
    assessment: blankAssessment(),
    funnel: {
      method: 'global',
      optimized: { contacted: 0.9, qualified: 0.5, scheduled: 0.27, visited: 0.5, closed: 0.2 },
      daysCurrent: { contacted: 0.5, qualified: 2, scheduled: 3, visited: 5, closed: 45 },
      daysOptimized: { contacted: 0.01, qualified: 0.5, scheduled: 1, visited: 4, closed: 40 },
    },
    infraMode: 'hybrid',
    agents: Object.fromEntries(AGENTS.map((a) => [a.id, { autonomy: a.defaultAutonomy }])),
    hardware: {
      options: PRICING.hardware.map((h) => ({ ...h, source: { ...h.source } })),
      selectedId: 'mini-m6-32',
      quantity: 1,
      priceMode: 'list',
      customUnitPrice: null,
      storageUpgradeCost: 0,
      avgPowerW: null,
      hoursPerDay: 24,
      kwhPrice: 4,
      usefulLifeYears: 4,
      residualPct: 0.15,
      upsCost: 3_500,
      backupStorageCost: 2_500,
      networkCost: 1_500,
      maintenanceAnnual: 2_400,
      renewalAnnual: 1_200,
      includeReplacement: true,
      capacityLeadsPerUnit: 3_000,
    },
    cloud: { items: cloudItems() },
    ai: {
      leadsOverride: null,
      conversationsPerLead: 1.5,
      messagesPerConversation: 12,
      callsPerMessage: 2.5,
      inputTokens: 1_500,
      outputTokens: 250,
      contextTokens: 2_500,
      internalTasks: 3_000,
      callsPerTask: 4,
      embeddingTokens: 20_000_000,
      embeddingPricePerM: 0.02,
      retryRate: 0.05,
      contingency: 0.15,
      profiles: PRICING.aiProfiles.map((p) => ({ ...p })),
    },
    comparison: {
      local: { useHardware: true, hardwareId: null, hardwareQty: null, cloudItemIds: ['storage-backup'], aiRouting: 'asConfigured', notes: '' },
      cloud: { useHardware: false, hardwareId: null, hardwareQty: null, cloudItemIds: ['server-pro', 'db-managed', 'storage-backup'], aiRouting: 'allExternal', notes: '' },
      hybrid: { useHardware: true, hardwareId: null, hardwareQty: null, cloudItemIds: ['vps-basic', 'storage-backup'], aiRouting: 'asConfigured', notes: '' },
      considerResidual: false,
      leadGrowthMonthly: 0,
    },
    savings: {
      activities: DEFAULT_ACTIVITIES.map((a) => ({
        id: a.id,
        name: a.name,
        enabled: true,
        employees: a.employees,
        hoursPerEmployee: a.hoursPerEmployee,
        hourlyCost: null,
        automationPct: a.automationPct,
        supervisionHours: a.supervisionHours,
        realizablePct: a.realizablePct,
        redeployedToSales: a.redeployedToSales,
      })),
    },
    financial: {
      costSource: 'proposal',
      manualInvestment: 240_000,
      manualMonthlyCost: 18_000,
      uplifts: { conservative: 0.1, moderate: 0.2, optimistic: 0.4 },
      activeScenario: 'moderate',
      savingsSource: 'manual',
      manualMonthlySavings: 0,
      includeCapacityValue: false,
      horizonMonths: 12,
      advancedEnabled: false,
      advanced: {
        startDate: firstOfNextMonth(),
        devMonths: 2,
        investmentSpread: false,
        pilotMonths: 3,
        pilotAdoption: 0.4,
        rampMonths: 3,
        closingLagMonths: 2,
        seasonality: Array(12).fill(1),
        leadGrowthMonthly: 0,
        costInflationAnnual: 0.045,
        discountRateAnnual: 0.12,
        zeroUpliftMonths: [],
      },
    },
    security: {
      level: 'standard',
      controls: controlsForLevel('standard'),
      access: defaultAccess(),
    },
    roadmap: {
      startDate: firstOfNextMonth(),
      pilotDays: 75,
      phases: PHASES.map((p) => ({
        id: p.id,
        enabled: true,
        weeks: p.id === 2 ? 2 : p.weeks,
        budgetOverride: null,
        scope: p.scope.map((s) => ({ ...s })),
        deliverables: p.deliverables.map((s) => ({ ...s })),
        approval: p.approval.map((s) => ({ ...s })),
      })),
    },
    kpis: {
      periodMonths: 3,
      lagMonths: 2,
      values: Object.fromEntries(KPIS.map((k) => [k.id, { baseline: null, current: null, target: null }])),
      confounders: { seasonality: true, adSpend: true, team: false, market: false, pricing: false },
      notes: '',
    },
    proposal: {
      tier: 'professional',
      modules: modulesForTier('professional'),
      overrides: {},
      optionals: Object.fromEntries(OPTIONALS.map((o) => [o.id, { enabled: false, setup: Math.round((o.setupMin + o.setupMax) / 2), monthly: o.monthly }])),
      extras: [
        { id: 'wa-fees', name: lt('Mensajería WhatsApp Business (tarifas de Meta / proveedor)', 'WhatsApp Business messaging (Meta / provider fees)'), setup: 0, monthly: 800, billing: 'thirdParty', category: 'variable', enabled: true },
        { id: 'training-extra', name: lt('Capacitación adicional (por sesión)', 'Additional training (per session)'), setup: 4_000, monthly: 0, billing: 'ours', category: 'support', enabled: false },
        { id: 'support-priority', name: lt('Soporte prioritario (respuesta < 4 h hábiles)', 'Priority support (< 4 business hours)'), setup: 0, monthly: 3_000, billing: 'ours', category: 'support', enabled: false },
        { id: 'integration-extra', name: lt('Integración adicional (p. ej., portal inmobiliario)', 'Additional integration (e.g. property portal)'), setup: 15_000, monthly: 300, billing: 'ours', category: 'integrations', enabled: false },
        { id: 'licenses', name: lt('Licencias de terceros (herramientas)', 'Third-party licenses (tools)'), setup: 0, monthly: 0, billing: 'thirdParty', category: 'recurring', enabled: false },
      ],
      branches: 1,
      users: null,
      infraOwnership: 'client',
      managedMarginPct: 0.25,
      cloudBilling: 'clientAccount',
      aiBilling: 'clientAccount',
      aiIncludedCap: 2_000,
      paymentPlan: 'phased',
      licenseUpfrontPct: 0.2,
      licenseMonths: 24,
      licenseFinancingPct: 0.1,
      discountPct: 0,
      taxRate: 0.16,
      includeTaxInROI: false,
      validityDays: 30,
      notes: '',
    },
  };
}

const D = (value: Tracked['value']): Tracked => ({ value, status: 'demo' });

/** Demonstration values from the brief. Hypothetical: they do not describe the client. */
export const DEMO_ASSESSMENT: Record<string, Tracked['value']> = {
  companyName: 'Inmobiliaria Demo (ficticia)',
  branches: 2,
  employees: 18,
  advisors: 10,
  regions: 'Zona metropolitana (ficticia)',
  propertyTypes: ['apartments', 'houses'],
  operationType: ['sale', 'rent'],
  businessHours: 'L–V 9:00–19:00 · S 10:00–14:00',
  languages: ['es', 'en'],
  monthlyLeads: 500,
  leadsByChannel: { whatsapp: 0.35, portals: 0.25, facebook: 0.15, instagram: 0.1, web: 0.1, phone: 0.05 },
  firstResponseMinutes: 240,
  contactedRate: 0.8,
  qualifiedRate: 0.5,
  scheduledRate: 0.25,
  visitedRate: 0.5,
  closeRate: 0.2,
  leadToSaleRate: 0.01,
  monthlySales: 5,
  monthlyRentals: 4,
  avgPrice: 3_000_000,
  commissionPct: 0.05,
  contributionMarginPct: 0.4,
  salesCycleDays: 75,
  abandonedLeadsPct: 0.35,
  adminHoursMonthly: 320,
  followupHoursMonthly: 240,
  hourlyCost: 120,
  toolsMonthlyCost: 6_000,
  adBudgetMonthly: 60_000,
  cac: 12_000,
  automatableProcesses: ['data-entry', 'replies', 'followup', 'search', 'reports', 'scheduling', 'crm'],
  crmName: 'CRM genérico con API (demo)',
  crmApi: 'yes',
  crmWebhooks: 'unknown',
  channels: ['whatsapp', 'portals', 'facebook', 'instagram', 'web', 'phone'],
  storageSystems: ['gdrive'],
  hasDatabases: 'no',
  currentInfra: 'Equipos de escritorio y servicios en la nube',
  privacyLevel: 'high',
  afterHours: 'yes',
  infraPreference: 'undecided',
};

export function createDemoSession(): Session {
  const s = createBlankSession('Demo');
  s.meta.isDemo = true;
  s.meta.label = 'Escenario de demostración';
  for (const f of FIELDS) s.assessment[f.id] = D(DEMO_ASSESSMENT[f.id] ?? null);
  // Financial demo inputs from the brief (section 14). Manual costs so the validation table holds.
  s.financial.costSource = 'manual';
  s.financial.manualInvestment = 240_000;
  s.financial.manualMonthlyCost = 18_000;
  s.financial.manualMonthlySavings = 0;
  s.financial.savingsSource = 'manual';
  s.financial.uplifts = { conservative: 0.1, moderate: 0.2, optimistic: 0.4 };
  s.financial.activeScenario = 'moderate';
  s.financial.horizonMonths = 12;
  s.proposal.branches = 2;
  s.proposal.users = 12;
  return s;
}

/**
 * Fictitious sample client for demonstrations: a two-branch agency in Tultitlán and Cuautitlán,
 * Estado de México. Every value is invented (status "demo"); it does not describe any real company.
 */
export const SAMPLE_CLIENT_ASSESSMENT: Record<string, Tracked['value']> = {
  companyName: 'Inmobiliaria Horizonte Norte (ficticia)',
  branches: 2,
  employees: 14,
  advisors: 8,
  regions: 'Tultitlán y Cuautitlán, Estado de México (zona norte del Valle de México)',
  propertyTypes: ['houses', 'apartments', 'land'],
  operationType: ['sale', 'rent'],
  businessHours: 'L–S 9:00–19:00 · sucursales en Tultitlán y Cuautitlán',
  languages: ['es'],
  monthlyLeads: 380,
  leadsByChannel: { whatsapp: 0.4, facebook: 0.25, portals: 0.2, instagram: 0.05, phone: 0.05, referrals: 0.05 },
  firstResponseMinutes: 180,
  contactedRate: 0.78,
  qualifiedRate: 0.48,
  scheduledRate: 0.28,
  visitedRate: 0.55,
  closeRate: 0.2,
  leadToSaleRate: 0.0115,
  monthlySales: 4,
  monthlyRentals: 6,
  avgPrice: 2_150_000,
  commissionPct: 0.05,
  contributionMarginPct: 0.4,
  salesCycleDays: 70,
  abandonedLeadsPct: 0.38,
  adminHoursMonthly: 240,
  followupHoursMonthly: 180,
  hourlyCost: 95,
  toolsMonthlyCost: 4_500,
  adBudgetMonthly: 38_000,
  cac: 9_500,
  automatableProcesses: ['data-entry', 'replies', 'followup', 'search', 'scheduling', 'crm'],
  crmName: 'CRM en la nube (por confirmar)',
  crmApi: 'unknown',
  crmWebhooks: 'unknown',
  channels: ['whatsapp', 'facebook', 'portals', 'instagram', 'phone', 'referrals'],
  storageSystems: ['gdrive'],
  hasDatabases: 'no',
  currentInfra: 'Laptops del equipo y servicios en la nube; sin servidor propio',
  privacyLevel: 'standard',
  afterHours: 'yes',
  infraPreference: 'undecided',
};

export function createSampleClientSession(): Session {
  const s = createBlankSession('Cliente de ejemplo — Tultitlán y Cuautitlán');
  s.meta.isDemo = true;
  for (const f of FIELDS) s.assessment[f.id] = D(SAMPLE_CLIENT_ASSESSMENT[f.id] ?? null);
  // Start lean: Essential tier on cloud infrastructure (no hardware purchase before validating).
  s.infraMode = 'cloud';
  s.proposal.tier = 'essential';
  s.proposal.modules = modulesForTier('essential');
  s.proposal.branches = 2;
  s.proposal.users = 10;
  s.comparison.cloud.cloudItemIds = ['vps-basic', 'db-managed', 'storage-backup'];
  s.funnel.optimized = { contacted: 0.88, qualified: 0.48, scheduled: 0.29, visited: 0.57, closed: 0.2 };
  s.financial.costSource = 'proposal';
  s.financial.uplifts = { conservative: 0.1, moderate: 0.2, optimistic: 0.4 };
  s.financial.activeScenario = 'moderate';
  s.financial.horizonMonths = 12;
  return s;
}

/** Load demo values only into fields that are still pending (keeps what the client already told us). */
export function fillPendingWithDemo(session: Session) {
  for (const f of FIELDS) {
    const cur = session.assessment[f.id];
    if (!cur || cur.status === 'pending' || cur.value === null) session.assessment[f.id] = D(DEMO_ASSESSMENT[f.id] ?? null);
  }
}

export const TIER_LIST = TIERS;
