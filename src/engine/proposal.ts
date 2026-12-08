// Commercial proposal engine: line items, cost breakdown, tier ladder (austere → enterprise),
// payment schedules and the client cost basis that feeds the ROI (no double counting).
import { MODULES, MODULE_BY_ID, OPTIONALS, TIER_DEFS, TIERS, tierIndex, type ModuleDef, type Tier } from '@/config/modules';
import type { LText } from '@/config/types';
import { lt } from '@/config/types';
import type { InfraMode, PhaseState, ProposalState } from '@/state/schema';
import type { HardwareCosts } from './hardware';

export type LineCategory = 'development' | 'integrations' | 'hardware' | 'cloud' | 'recurring' | 'variable' | 'support' | 'optional';
export type Billing = 'ours' | 'thirdParty' | 'included';

export interface Line {
  id: string;
  category: LineCategory;
  label: LText;
  setup: number;
  monthly: number;
  billing: Billing;
  note?: LText;
}

export const LINE_CATEGORY_LABEL: Record<LineCategory, LText> = {
  development: lt('Desarrollo inicial', 'Initial development'),
  integrations: lt('Integraciones', 'Integrations'),
  hardware: lt('Hardware', 'Hardware'),
  cloud: lt('Servicios de nube', 'Cloud services'),
  recurring: lt('Licencia y mantenimiento', 'License and maintenance'),
  variable: lt('Consumos variables', 'Variable consumption'),
  support: lt('Soporte y capacitación', 'Support and training'),
  optional: lt('Opcionales', 'Optional'),
};

export interface ProposalContext {
  proposal: ProposalState;
  infraMode: InfraMode;
  /** Hardware for the selected architecture (local/hybrid), null for cloud. */
  hardware: HardwareCosts | null;
  /** Monthly cloud cost of the selected architecture, excluding AI. */
  cloudMonthly: number;
  /** Monthly AI consumption for the selected architecture (null = unknown). */
  aiMonthly: number | null;
  phases: PhaseState[];
  /** Contribution per additional deal (for "deals to recover"), null if unknown. */
  contributionPerOp: number | null;
}

export function moduleSetup(m: ModuleDef, p: ProposalState) {
  return p.overrides[m.id]?.setup ?? m.setup;
}
export function moduleMonthly(m: ModuleDef, p: ProposalState) {
  return p.overrides[m.id]?.monthly ?? m.monthly;
}

export function enabledModules(p: ProposalState) {
  return MODULES.filter((m) => p.modules[m.id]);
}

/** Which tier the current selection corresponds to (or the largest tier fully contained + extras). */
export function classifySelection(p: ProposalState): { tier: Tier | null; base: Tier | null; extras: ModuleDef[]; missing: ModuleDef[] } {
  let base: Tier | null = null;
  for (const t of TIERS) {
    const req = MODULES.filter((m) => tierIndex(m.tier) <= tierIndex(t));
    if (req.every((m) => p.modules[m.id])) base = t;
  }
  const baseIdx = base ? tierIndex(base) : -1;
  const extras = MODULES.filter((m) => p.modules[m.id] && tierIndex(m.tier) > baseIdx);
  const nextTier = TIERS[baseIdx + 1];
  const missing = nextTier ? MODULES.filter((m) => m.tier === nextTier && !p.modules[m.id]) : [];
  return { tier: extras.length === 0 ? base : null, base, extras, missing };
}

/** Enable a module and everything it requires; disabling removes dependents too. */
export function toggleModule(modules: Record<string, boolean>, id: string, on: boolean): Record<string, boolean> {
  const next = { ...modules };
  if (on) {
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      if (next[cur] && cur !== id) continue;
      next[cur] = true;
      for (const r of MODULE_BY_ID[cur]?.requires ?? []) if (!next[r]) stack.push(r);
    }
  } else {
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      next[cur] = false;
      for (const m of MODULES) if (next[m.id] && m.requires?.includes(cur)) stack.push(m.id);
    }
  }
  return next;
}

export interface TierLadderRow {
  tier: Tier;
  setup: number;
  monthly: number;
  deltaSetup: number;
  deltaMonthly: number;
  added: ModuleDef[];
  agentCount: number;
  dealsToRecoverSetup: number | null;
  salesPerMonthForFee: number | null;
  excludes: LText[];
}

export function tierLadder(p: ProposalState, contributionPerOp: number | null): TierLadderRow[] {
  let prevSetup = 0;
  let prevMonthly = 0;
  return TIER_DEFS.map((def) => {
    const mods = MODULES.filter((m) => tierIndex(m.tier) <= tierIndex(def.id));
    const setup = mods.reduce((a, m) => a + moduleSetup(m, p), 0);
    const monthly = mods.reduce((a, m) => a + moduleMonthly(m, p), 0);
    const row: TierLadderRow = {
      tier: def.id,
      setup,
      monthly,
      deltaSetup: setup - prevSetup,
      deltaMonthly: monthly - prevMonthly,
      added: MODULES.filter((m) => m.tier === def.id),
      agentCount: mods.filter((m) => m.agentId).length,
      dealsToRecoverSetup: contributionPerOp ? setup / contributionPerOp : null,
      salesPerMonthForFee: contributionPerOp ? monthly / contributionPerOp : null,
      excludes: def.excludes,
    };
    prevSetup = setup;
    prevMonthly = monthly;
    return row;
  });
}

const DEV_CATS = new Set(['discovery', 'platform', 'agent', 'data', 'dashboard', 'security', 'quality', 'analytics', 'infra']);

export interface PaymentItem {
  label: LText;
  amount: number;
  when: LText;
  kind: 'oneTime' | 'monthly' | 'thirdParty';
  /** true when the amount repeats every month. */
  recurring: boolean;
}

export interface ProposalResult {
  lines: Line[];
  optionalLines: Line[];
  modules: ModuleDef[];
  setupModulesGross: number;
  discount: number;
  oneTimeOurs: number;
  oneTimeThirdParty: number;
  monthlyFee: number;
  monthlyIncludedInFee: number;
  monthlySeparate: number;
  monthlyOurs: number;
  monthlyThirdParty: number;
  taxOneTime: number;
  taxMonthly: number;
  totalOneTimeWithTax: number;
  totalMonthlyWithTax: number;
  financingCost: number;
  /** What the ROI uses: one-time investment and monthly running cost for the client. */
  clientInvestment: number;
  clientMonthly: number;
  aiUnknown: boolean;
  byCategory: { category: LineCategory; setup: number; monthly: number }[];
  ladder: TierLadderRow[];
  selection: ReturnType<typeof classifySelection>;
  phaseBudgets: Record<number, number>;
  schedule: PaymentItem[];
}

export function computeProposal(ctx: ProposalContext): ProposalResult {
  const { proposal: p, hardware: hw } = ctx;
  const mods = enabledModules(p);
  const lines: Line[] = [];

  // Our modules (setup → development/integrations; monthly → license & maintenance).
  for (const m of mods) {
    const isInt = m.category === 'integration' || m.category === 'channel';
    lines.push({ id: m.id, category: isInt ? 'integrations' : DEV_CATS.has(m.category) ? 'development' : 'development', label: m.name, setup: moduleSetup(m, p), monthly: 0, billing: 'ours' });
  }
  const moduleMonthlyTotal = mods.reduce((a, m) => a + moduleMonthly(m, p), 0);
  lines.push({ id: 'license', category: 'recurring', label: lt('Licencia, mantenimiento y soporte de los módulos', 'License, maintenance and support of modules'), setup: 0, monthly: moduleMonthlyTotal, billing: 'ours' });

  // Hardware (local / hybrid only).
  if (hw && ctx.infraMode !== 'cloud') {
    if (p.infraOwnership === 'client') {
      lines.push({ id: 'hardware', category: 'hardware', label: lt(`${hw.option.label} × ${hw.units / hw.option.units === 1 ? 1 : hw.units / hw.option.units} + UPS, respaldo y red`, `${hw.option.label} × ${hw.units / hw.option.units} + UPS, backup and network`), setup: hw.capex, monthly: 0, billing: 'thirdParty', note: lt('Compra directa del cliente, solo después de la fase 3.', 'Purchased directly by the client, only after phase 3.') });
      lines.push({ id: 'energy', category: 'hardware', label: lt('Energía, mantenimiento y renovación del equipo', 'Energy, maintenance and renewal of equipment'), setup: 0, monthly: hw.opexMonthly, billing: 'thirdParty' });
    } else {
      const amort = hw.monthlyEquivalent - hw.opexMonthly; // (capex − residual) / useful life
      const fee = amort * (1 + p.managedMarginPct) + hw.opexMonthly;
      lines.push({ id: 'hardware-managed', category: 'hardware', label: lt('Infraestructura administrada por el proveedor (equipo, energía y mantenimiento)', 'Provider-managed infrastructure (equipment, energy and maintenance)'), setup: 0, monthly: fee, billing: 'ours', note: lt('El equipo permanece como propiedad del proveedor.', 'Equipment remains the provider’s property.') });
    }
  }

  // Cloud (excluding AI).
  if (ctx.cloudMonthly > 0) {
    lines.push({ id: 'cloud', category: 'cloud', label: lt('Servicios de nube de la arquitectura seleccionada', 'Cloud services of the selected architecture'), setup: 0, monthly: ctx.cloudMonthly, billing: p.cloudBilling === 'clientAccount' ? 'thirdParty' : p.cloudBilling === 'included' ? 'included' : 'ours' });
  }

  // AI consumption.
  const ai = ctx.aiMonthly;
  if (ai !== null) {
    if (p.aiBilling === 'included') {
      const inc = Math.min(ai, p.aiIncludedCap);
      lines.push({ id: 'ai', category: 'variable', label: lt('Consumo de IA incluido en la mensualidad (tope)', 'AI consumption included in the monthly fee (cap)'), setup: 0, monthly: inc, billing: 'included' });
      if (ai > p.aiIncludedCap) lines.push({ id: 'ai-overage', category: 'variable', label: lt('Consumo de IA excedente', 'AI consumption overage'), setup: 0, monthly: ai - p.aiIncludedCap, billing: 'ours' });
    } else {
      lines.push({ id: 'ai', category: 'variable', label: lt('Consumo estimado de APIs de IA', 'Estimated AI API consumption'), setup: 0, monthly: ai, billing: p.aiBilling === 'clientAccount' ? 'thirdParty' : 'ours' });
    }
  }

  // Extras.
  for (const e of p.extras.filter((x) => x.enabled)) {
    lines.push({ id: e.id, category: e.category, label: e.name, setup: e.setup, monthly: e.monthly, billing: e.billing });
  }

  // Optionals (shown, only counted when enabled).
  const optionalLines: Line[] = OPTIONALS.map((o) => ({ id: o.id, category: 'optional', label: o.name, setup: p.optionals[o.id]?.setup ?? o.setupMin, monthly: p.optionals[o.id]?.monthly ?? o.monthly, billing: 'ours', note: o.scope }));
  for (const o of optionalLines) if (p.optionals[o.id]?.enabled) lines.push(o);

  // Totals.
  const ours = lines.filter((l) => l.billing === 'ours');
  const third = lines.filter((l) => l.billing === 'thirdParty');
  const included = lines.filter((l) => l.billing === 'included');
  const setupModulesGross = ours.reduce((a, l) => a + l.setup, 0);
  const discount = setupModulesGross * p.discountPct;
  const oneTimeOurs = setupModulesGross - discount;
  const oneTimeThirdParty = third.reduce((a, l) => a + l.setup, 0);
  const monthlyIncludedInFee = included.reduce((a, l) => a + l.monthly, 0);
  const monthlyFee = moduleMonthlyTotal + monthlyIncludedInFee;
  const monthlySeparate = ours.filter((l) => l.id !== 'license').reduce((a, l) => a + l.monthly, 0);
  const monthlyOurs = monthlyFee + monthlySeparate;
  const monthlyThirdParty = third.reduce((a, l) => a + l.monthly, 0);
  const taxOneTime = oneTimeOurs * p.taxRate;
  const taxMonthly = monthlyOurs * p.taxRate;
  const financingCost = p.paymentPlan === 'license' ? oneTimeOurs * (1 - p.licenseUpfrontPct) * p.licenseFinancingPct : 0;
  const tax = p.includeTaxInROI;
  const clientInvestment = oneTimeOurs + oneTimeThirdParty + financingCost + (tax ? taxOneTime : 0);
  const clientMonthly = monthlyOurs + monthlyThirdParty + (tax ? taxMonthly : 0);

  const cats: LineCategory[] = ['development', 'integrations', 'hardware', 'cloud', 'recurring', 'variable', 'support', 'optional'];
  const byCategory = cats.map((c) => ({
    category: c,
    setup: lines.filter((l) => l.category === c).reduce((a, l) => a + l.setup, 0),
    monthly: lines.filter((l) => l.category === c).reduce((a, l) => a + l.monthly, 0),
  }));

  // Budgets per roadmap phase (module setup by phase, scaled by discount; hardware in phase 3).
  const scale = setupModulesGross > 0 ? oneTimeOurs / setupModulesGross : 1;
  const phaseBudgets: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const m of mods) phaseBudgets[m.phase] += moduleSetup(m, p) * scale;
  for (const l of ours) if (!MODULE_BY_ID[l.id] && l.setup > 0) phaseBudgets[4] += l.setup * scale;
  for (const l of third) if (l.setup > 0) phaseBudgets[3] += l.setup;
  for (const ph of ctx.phases) if (ph.budgetOverride !== null) phaseBudgets[ph.id] = ph.budgetOverride;

  const schedule = paymentSchedule(p, { oneTimeOurs, oneTimeThirdParty, monthlyOurs, monthlyThirdParty, phaseBudgets });

  return {
    lines,
    optionalLines,
    modules: mods,
    setupModulesGross,
    discount,
    oneTimeOurs,
    oneTimeThirdParty,
    monthlyFee,
    monthlyIncludedInFee,
    monthlySeparate,
    monthlyOurs,
    monthlyThirdParty,
    taxOneTime,
    taxMonthly,
    totalOneTimeWithTax: oneTimeOurs + taxOneTime,
    totalMonthlyWithTax: monthlyOurs + taxMonthly,
    financingCost,
    clientInvestment,
    clientMonthly,
    aiUnknown: ai === null,
    byCategory,
    ladder: tierLadder(p, ctx.contributionPerOp),
    selection: classifySelection(p),
    phaseBudgets,
    schedule,
  };
}

function paymentSchedule(
  p: ProposalState,
  t: { oneTimeOurs: number; oneTimeThirdParty: number; monthlyOurs: number; monthlyThirdParty: number; phaseBudgets: Record<number, number> },
): PaymentItem[] {
  const items: PaymentItem[] = [];
  const hw = t.oneTimeThirdParty > 0 ? [{ label: lt('Hardware (compra del cliente)', 'Hardware (client purchase)'), amount: t.oneTimeThirdParty, when: lt('Fase 3, solo si se aprueba', 'Phase 3, only if approved'), kind: 'thirdParty' as const, recurring: false }] : [];
  const monthly = { label: lt('Mensualidad', 'Monthly fee'), amount: t.monthlyOurs, when: lt('Desde la puesta en producción', 'From go-live'), kind: 'monthly' as const, recurring: true };
  switch (p.paymentPlan) {
    case 'oneTime':
      items.push({ label: lt('Implementación (pago único)', 'Implementation (single payment)'), amount: t.oneTimeOurs, when: lt('A la firma', 'At signing'), kind: 'oneTime', recurring: false });
      break;
    case 'phased':
      for (const ph of [0, 1, 2, 4, 5]) {
        if (t.phaseBudgets[ph] > 0) items.push({ label: lt(`Fase ${ph}`, `Phase ${ph}`), amount: t.phaseBudgets[ph], when: lt(`Al iniciar la fase ${ph}`, `When phase ${ph} starts`), kind: 'oneTime', recurring: false });
      }
      break;
    case 'license': {
      const upfront = t.oneTimeOurs * p.licenseUpfrontPct;
      const financed = (t.oneTimeOurs - upfront) * (1 + p.licenseFinancingPct);
      items.push({ label: lt('Anticipo de implementación', 'Implementation down payment'), amount: upfront, when: lt('A la firma', 'At signing'), kind: 'oneTime', recurring: false });
      items.push({ label: lt(`Licenciamiento: ${p.licenseMonths} pagos mensuales`, `Licensing: ${p.licenseMonths} monthly installments`), amount: financed / p.licenseMonths, when: lt(`Meses 1 a ${p.licenseMonths}`, `Months 1 to ${p.licenseMonths}`), kind: 'monthly', recurring: true });
      break;
    }
    case 'pilot': {
      const pilot = t.phaseBudgets[0] + t.phaseBudgets[1] + t.phaseBudgets[2];
      const rest = t.oneTimeOurs - pilot;
      items.push({ label: lt('Piloto de alcance limitado (fases 0–2)', 'Limited-scope pilot (phases 0–2)'), amount: pilot, when: lt('A la firma del piloto', 'At pilot signing'), kind: 'oneTime', recurring: false });
      if (rest > 0) items.push({ label: lt('Implementación completa (fases 4–5)', 'Full implementation (phases 4–5)'), amount: rest, when: lt('Solo si el piloto se aprueba', 'Only if the pilot is approved'), kind: 'oneTime', recurring: false });
      break;
    }
  }
  items.push(...hw, monthly);
  if (t.monthlyThirdParty > 0) items.push({ label: lt('Servicios pagados directamente a terceros', 'Services paid directly to third parties'), amount: t.monthlyThirdParty, when: lt('Mensual, a cada proveedor', 'Monthly, to each provider'), kind: 'thirdParty', recurring: true });
  return items;
}
