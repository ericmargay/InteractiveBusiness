// Zod schemas for the whole meeting session. Types are inferred from here, so the
// import/export validation and the TypeScript types can never drift apart.
import { z } from 'zod';
import { AiProfileSchema, HardwareOptionSchema, PriceSourceSchema } from '@/config/pricing';

export const SCHEMA_VERSION = 1 as const;

const LText = z.object({ es: z.string(), en: z.string() });
const num = z.number().refine(Number.isFinite, 'finite number');
const nonneg = num.refine((v) => v >= 0, 'must be ≥ 0');
const frac = num.refine((v) => v >= 0 && v <= 1, 'fraction 0–1');

export const DataStatus = z.enum(['confirmed', 'estimate', 'demo', 'pending']);
export type DataStatus = z.infer<typeof DataStatus>;

export const TrackedValue = z.union([num, z.string(), z.array(z.string()), z.record(z.string(), num)]).nullable();
export const Tracked = z.object({ value: TrackedValue, status: DataStatus, note: z.string().optional() });
export type Tracked = z.infer<typeof Tracked>;

export const STAGES = ['contacted', 'qualified', 'scheduled', 'visited', 'closed'] as const;
export type Stage = (typeof STAGES)[number];
const StageRates = z.object({ contacted: frac, qualified: frac, scheduled: frac, visited: frac, closed: frac });
const StageDays = z.object({ contacted: nonneg, qualified: nonneg, scheduled: nonneg, visited: nonneg, closed: nonneg });
export type StageRates = z.infer<typeof StageRates>;
export type StageDays = z.infer<typeof StageDays>;

export const FunnelState = z.object({
  method: z.enum(['global', 'stages']),
  optimized: StageRates,
  daysCurrent: StageDays,
  daysOptimized: StageDays,
});

export const InfraMode = z.enum(['local', 'cloud', 'hybrid']);
export type InfraMode = z.infer<typeof InfraMode>;

export const HardwareState = z.object({
  options: z.array(HardwareOptionSchema),
  selectedId: z.string(),
  quantity: z.number().int().min(1).max(12),
  priceMode: z.enum(['list', 'min', 'mid', 'max', 'custom']),
  customUnitPrice: nonneg.nullable(),
  storageUpgradeCost: nonneg,
  avgPowerW: nonneg.nullable(),
  hoursPerDay: num.refine((v) => v >= 0 && v <= 24),
  kwhPrice: nonneg,
  usefulLifeYears: num.refine((v) => v > 0),
  residualPct: frac,
  upsCost: nonneg,
  backupStorageCost: nonneg,
  networkCost: nonneg,
  maintenanceAnnual: nonneg,
  renewalAnnual: nonneg,
  includeReplacement: z.boolean(),
  capacityLeadsPerUnit: num.refine((v) => v > 0),
});
export type HardwareState = z.infer<typeof HardwareState>;

export const CloudItem = z.object({
  id: z.string(),
  catalogId: z.string().nullable(),
  kind: z.enum(['app', 'db', 'gpu', 'api', 'storage', 'other']),
  label: LText,
  provider: z.string(),
  region: z.string(),
  instanceType: z.string(),
  cpu: z.string(),
  ramGB: nonneg.nullable(),
  gpu: z.string(),
  pricing: z.enum(['monthly', 'hourly']),
  currency: z.enum(['MXN', 'USD']),
  min: nonneg,
  max: nonneg,
  priceMode: z.enum(['min', 'mid', 'max', 'custom']),
  customPrice: nonneg.nullable(),
  schedule: z.enum(['always', 'onDemand']),
  onDemandHours: nonneg,
  quantity: nonneg,
  redundancy: num.refine((v) => v >= 1),
  storageGB: nonneg,
  storageCost: nonneg,
  trafficCost: nonneg,
  backupCost: nonneg,
  extraCost: nonneg,
  linkedToAi: z.boolean(),
  source: PriceSourceSchema,
});
export type CloudItem = z.infer<typeof CloudItem>;

export const AiState = z.object({
  leadsOverride: nonneg.nullable(),
  conversationsPerLead: nonneg,
  messagesPerConversation: nonneg,
  callsPerMessage: nonneg,
  inputTokens: nonneg,
  outputTokens: nonneg,
  contextTokens: nonneg,
  internalTasks: nonneg,
  callsPerTask: nonneg,
  embeddingTokens: nonneg,
  embeddingPricePerM: nonneg,
  retryRate: frac,
  contingency: nonneg,
  profiles: z.array(AiProfileSchema).min(1),
});
export type AiState = z.infer<typeof AiState>;

export const ArchConfig = z.object({
  useHardware: z.boolean(),
  /** null = use the selection from the infrastructure configurator. */
  hardwareId: z.string().nullable(),
  hardwareQty: z.number().int().min(1).max(12).nullable(),
  cloudItemIds: z.array(z.string()),
  aiRouting: z.enum(['asConfigured', 'allExternal']),
  notes: z.string(),
});
export type ArchConfig = z.infer<typeof ArchConfig>;

export const ComparisonState = z.object({
  local: ArchConfig,
  cloud: ArchConfig,
  hybrid: ArchConfig,
  considerResidual: z.boolean(),
  leadGrowthMonthly: num,
});

export const Activity = z.object({
  id: z.string(),
  name: LText,
  enabled: z.boolean(),
  employees: nonneg,
  hoursPerEmployee: nonneg,
  hourlyCost: nonneg.nullable(),
  automationPct: frac,
  supervisionHours: nonneg,
  realizablePct: frac,
  redeployedToSales: z.boolean(),
});
export type Activity = z.infer<typeof Activity>;

export const SCENARIO_IDS = ['none', 'conservative', 'moderate', 'optimistic'] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];

export const AdvancedState = z.object({
  startDate: z.string(),
  devMonths: z.number().int().min(0).max(24),
  investmentSpread: z.boolean(),
  pilotMonths: z.number().int().min(0).max(12),
  pilotAdoption: frac,
  rampMonths: z.number().int().min(0).max(24),
  closingLagMonths: z.number().int().min(0).max(12),
  seasonality: z.array(nonneg).length(12),
  leadGrowthMonthly: num,
  costInflationAnnual: num,
  discountRateAnnual: num,
  zeroUpliftMonths: z.array(z.number().int().min(1).max(60)),
});
export type AdvancedState = z.infer<typeof AdvancedState>;

export const FinancialState = z.object({
  costSource: z.enum(['manual', 'proposal']),
  manualInvestment: nonneg,
  manualMonthlyCost: nonneg,
  uplifts: z.object({ conservative: num, moderate: num, optimistic: num }),
  activeScenario: z.enum(['none', 'conservative', 'moderate', 'optimistic', 'funnel']),
  savingsSource: z.enum(['manual', 'calculator']),
  manualMonthlySavings: nonneg,
  includeCapacityValue: z.boolean(),
  horizonMonths: z.number().int().min(1).max(60),
  advancedEnabled: z.boolean(),
  advanced: AdvancedState,
});
export type FinancialState = z.infer<typeof FinancialState>;

export const Permission = z.enum(['none', 'read', 'write', 'share']);
export const SecurityState = z.object({
  level: z.enum(['basic', 'standard', 'strict']),
  controls: z.record(z.string(), z.boolean()),
  access: z.record(z.string(), z.record(z.string(), Permission)),
});

export const PhaseState = z.object({
  id: z.number().int().min(0).max(5),
  enabled: z.boolean(),
  weeks: nonneg,
  budgetOverride: nonneg.nullable(),
  scope: z.array(LText),
  deliverables: z.array(LText),
  approval: z.array(LText),
});
export type PhaseState = z.infer<typeof PhaseState>;
export const RoadmapState = z.object({
  startDate: z.string(),
  pilotDays: z.number().int().min(30).max(180),
  phases: z.array(PhaseState).length(6),
});

export const KpiValue = z.object({ baseline: num.nullable(), current: num.nullable(), target: num.nullable() });
export const KpiState = z.object({
  periodMonths: z.number().int().min(1).max(24),
  lagMonths: z.number().int().min(0).max(12),
  values: z.record(z.string(), KpiValue),
  confounders: z.object({ seasonality: z.boolean(), adSpend: z.boolean(), team: z.boolean(), market: z.boolean(), pricing: z.boolean() }),
  notes: z.string(),
});

export const ExtraItem = z.object({
  id: z.string(),
  name: LText,
  setup: nonneg,
  monthly: nonneg,
  billing: z.enum(['ours', 'thirdParty']),
  category: z.enum(['integrations', 'support', 'variable', 'recurring', 'development']),
  enabled: z.boolean(),
});
export type ExtraItem = z.infer<typeof ExtraItem>;

export const TierOrCustom = z.enum(['austere', 'essential', 'professional', 'enterprise', 'custom']);
export const ProposalState = z.object({
  tier: TierOrCustom,
  modules: z.record(z.string(), z.boolean()),
  overrides: z.record(z.string(), z.object({ setup: nonneg.optional(), monthly: nonneg.optional() })),
  optionals: z.record(z.string(), z.object({ enabled: z.boolean(), setup: nonneg, monthly: nonneg })),
  extras: z.array(ExtraItem),
  branches: z.number().int().min(1),
  users: z.number().int().min(1).nullable(),
  infraOwnership: z.enum(['client', 'managed']),
  managedMarginPct: nonneg,
  cloudBilling: z.enum(['clientAccount', 'separate', 'included']),
  aiBilling: z.enum(['clientAccount', 'separate', 'included']),
  aiIncludedCap: nonneg,
  paymentPlan: z.enum(['oneTime', 'phased', 'license', 'pilot']),
  licenseUpfrontPct: frac,
  licenseMonths: z.number().int().min(6).max(60),
  licenseFinancingPct: nonneg,
  discountPct: frac,
  taxRate: frac,
  includeTaxInROI: z.boolean(),
  validityDays: z.number().int().min(1),
  notes: z.string(),
});
export type ProposalState = z.infer<typeof ProposalState>;

export const FxState = z.object({ rate: num.refine((v) => v > 0), date: z.string().nullable(), source: z.string(), isReal: z.boolean() });

export const MetaState = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: z.string(),
  label: z.string(),
  proposalVersion: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  currency: z.enum(['MXN', 'USD']),
  fx: FxState,
  isDemo: z.boolean(),
});

export const SessionSchema = z.object({
  meta: MetaState,
  assessment: z.record(z.string(), Tracked),
  funnel: FunnelState,
  infraMode: InfraMode,
  agents: z.record(z.string(), z.object({ autonomy: z.number().int().min(1).max(4) })),
  hardware: HardwareState,
  cloud: z.object({ items: z.array(CloudItem) }),
  ai: AiState,
  comparison: ComparisonState,
  savings: z.object({ activities: z.array(Activity) }),
  financial: FinancialState,
  security: SecurityState,
  roadmap: RoadmapState,
  kpis: KpiState,
  proposal: ProposalState,
});
export type Session = z.infer<typeof SessionSchema>;
