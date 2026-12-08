// The single bridge between the session state and the engines. Every section reads its
// numbers from `derive(session)` (via the useDerived hook), so all sections stay
// mathematically consistent with each other.
import { AGENT_BY_ID, type AgentId } from '@/config/agents';
import { MODULE_BY_AGENT } from '@/config/modules';
import type { Session } from '@/state/schema';
import { STAGES } from '@/state/schema';
import { computeAi } from './ai';
import { completeness, num, str, type Assessment } from './assessment';
import { cloudTotal } from './cloud';
import { ARCH_IDS, archCost, crossover, type ArchId, type ArchResult } from './comparison';
import { NEUTRAL_ADVANCED, project, unitEconomics, type AdvancedInputs, type CoreInputs, type ScenarioResult } from './financial';
import { computeFunnel, funnelConsistency, funnelUplift, impliedConversion, type NullableRates } from './funnel';
import { hardwareCosts } from './hardware';
import { computeProposal } from './proposal';
import { computeSavings } from './savings';

export const ROI_FIELDS = ['monthlyLeads', 'leadToSaleRate', 'avgPrice', 'commissionPct', 'contributionMarginPct'] as const;

export function currentRates(a: Assessment): NullableRates {
  return {
    contacted: num(a, 'contactedRate'),
    qualified: num(a, 'qualifiedRate'),
    scheduled: num(a, 'scheduledRate'),
    visited: num(a, 'visitedRate'),
    closed: num(a, 'closeRate'),
  };
}

export function enabledAgents(s: Session): AgentId[] {
  return (Object.keys(MODULE_BY_AGENT) as AgentId[]).filter((id) => s.proposal.modules[MODULE_BY_AGENT[id].id]);
}

export function derive(s: Session) {
  const a = s.assessment;
  const fx = s.meta.fx.rate;
  const leads = num(a, 'monthlyLeads');
  const users = s.proposal.users ?? num(a, 'employees');

  // ── Assessment
  const comp = completeness(a);

  // ── Funnel
  const rates = currentRates(a);
  const optimized = s.funnel.optimized as NullableRates;
  const funnel = {
    rates,
    current: computeFunnel(leads, rates, s.funnel.daysCurrent),
    optimized: computeFunnel(leads, optimized, s.funnel.daysOptimized),
    implied: impliedConversion(rates),
    impliedOptimized: impliedConversion(optimized),
    uplift: funnelUplift(rates, optimized),
    consistency: funnelConsistency(num(a, 'leadToSaleRate'), rates),
  };

  // ── Infrastructure
  const hardware = hardwareCosts(s.hardware, { users, leads });
  const aiAsConfigured = computeAi(s.ai, s.ai.leadsOverride ?? leads, { fx });
  const aiAllExternal = computeAi(s.ai, s.ai.leadsOverride ?? leads, { fx, forceExternal: true });
  const privacyStrict = str(a, 'privacyLevel') === 'strict';
  const ctx = {
    hardware: s.hardware,
    cloudItems: s.cloud.items,
    fx,
    aiAsConfigured: aiAsConfigured?.totalMXN ?? null,
    aiAllExternal: aiAllExternal?.totalMXN ?? null,
    localShare: aiAsConfigured?.localShare ?? 0,
    leads,
    leadGrowthMonthly: s.comparison.leadGrowthMonthly,
    considerResidual: s.comparison.considerResidual,
    privacyStrict,
  };
  const arch = Object.fromEntries(ARCH_IDS.map((id) => [id, archCost(id, s.comparison[id], ctx)])) as Record<ArchId, ArchResult>;
  const crossovers = {
    localCloud: crossover(arch.local.series, arch.cloud.series),
    hybridCloud: crossover(arch.hybrid.series, arch.cloud.series),
    localHybrid: crossover(arch.local.series, arch.hybrid.series),
  };
  const selectedArch = arch[s.infraMode];
  const cloudAll = cloudTotal(s.cloud.items, fx, undefined, { aiMonthlyMXN: aiAsConfigured?.totalMXN ?? null });

  // ── Savings
  const savings = computeSavings(s.savings.activities, num(a, 'hourlyCost'));

  // ── Unit economics (needed by proposal ladder)
  const avgPrice = num(a, 'avgPrice');
  const commission = num(a, 'commissionPct');
  const margin = num(a, 'contributionMarginPct');
  const unit = avgPrice !== null && commission !== null && margin !== null ? unitEconomics({ avgPrice, commissionRate: commission, contributionMargin: margin }) : null;

  // ── Proposal
  const proposal = computeProposal({
    proposal: s.proposal,
    infraMode: s.infraMode,
    hardware: selectedArch.hardware,
    cloudMonthly: selectedArch.cloudMonthly,
    aiMonthly: selectedArch.aiMonthly,
    phases: s.roadmap.phases,
    contributionPerOp: unit?.contributionPerOp ?? null,
  });

  // ── Financial
  const f = s.financial;
  const conversion = num(a, 'leadToSaleRate');
  const missing = ROI_FIELDS.filter((id) => num(a, id) === null);
  const costBasis =
    f.costSource === 'manual'
      ? { source: 'manual' as const, investment: f.manualInvestment, monthly: f.manualMonthlyCost }
      : { source: 'proposal' as const, investment: proposal.clientInvestment, monthly: proposal.clientMonthly };
  const savingsMonthly =
    f.savingsSource === 'manual'
      ? f.manualMonthlySavings
      : f.includeCapacityValue
        ? (savings.capacityValueNonRedeployed ?? 0)
        : (savings.effectiveSavings ?? 0);
  const adv: AdvancedInputs = f.advancedEnabled ? { ...f.advanced } : NEUTRAL_ADVANCED;

  let base: Omit<CoreInputs, 'relativeUplift'> | null = null;
  let funnelBase: Omit<CoreInputs, 'relativeUplift'> | null = null;
  if (missing.length === 0) {
    base = {
      monthlyLeads: leads!,
      conversionRate: conversion!,
      avgPrice: avgPrice!,
      commissionRate: commission!,
      contributionMargin: margin!,
      initialInvestment: costBasis.investment,
      monthlyOperatingCost: costBasis.monthly,
      monthlySavings: savingsMonthly,
      horizonMonths: f.horizonMonths,
    };
  }
  if (base && funnel.implied !== null) funnelBase = { ...base, conversionRate: funnel.implied };

  const ids = ['none', 'conservative', 'moderate', 'optimistic'] as const;
  const upl = { none: 0, ...f.uplifts };
  const scenarios: ScenarioResult[] = base ? ids.map((id) => ({ id, uplift: upl[id], projection: project({ ...base!, relativeUplift: upl[id] }, adv) })) : [];
  const funnelScenario: ScenarioResult | null =
    funnelBase && funnel.uplift !== null ? { id: 'funnel', uplift: funnel.uplift, projection: project({ ...funnelBase, relativeUplift: funnel.uplift }, adv) } : null;
  const simple: ScenarioResult[] = base ? ids.map((id) => ({ id, uplift: upl[id], projection: project({ ...base!, relativeUplift: upl[id] }, NEUTRAL_ADVANCED) })) : [];
  const active = f.activeScenario === 'funnel' ? funnelScenario : (scenarios.find((x) => x.id === f.activeScenario) ?? null);

  // Funnel method changes only how *projected sales* are estimated in the funnel view.
  const salesCheck = (() => {
    const ms = num(a, 'monthlySales');
    if (ms === null || leads === null || conversion === null) return null;
    const computed = leads * conversion;
    return { reported: ms, computed, diff: computed === 0 ? null : ms / computed - 1 };
  })();

  return {
    leads,
    users,
    fx,
    completeness: comp,
    funnel,
    hardware,
    ai: { asConfigured: aiAsConfigured, allExternal: aiAllExternal, forInfra: s.comparison[s.infraMode].aiRouting === 'allExternal' ? aiAllExternal : aiAsConfigured },
    cloudAll,
    arch,
    crossovers,
    savings,
    unit,
    proposal,
    financial: {
      missing,
      base,
      costBasis,
      savingsMonthly,
      adv,
      advanced: f.advancedEnabled,
      scenarios,
      funnelScenario,
      simple,
      active,
      salesCheck,
    },
    enabledAgents: enabledAgents(s),
    agentWeights: enabledAgents(s).map((id) => ({ id, weight: AGENT_BY_ID[id].aiWeight })),
    stages: STAGES,
  };
}

export type Derived = ReturnType<typeof derive>;
