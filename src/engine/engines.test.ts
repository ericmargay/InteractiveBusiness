import { describe, expect, it } from 'vitest';
import { MODULES, TIERS } from '@/config/modules';
import { createBlankSession, createDemoSession, modulesForTier } from '@/state/defaults';
import { SessionSchema } from '@/state/schema';
import { computeAi } from './ai';
import { completeness } from './assessment';
import { itemMonthlyMXN, scheduleComparison } from './cloud';
import { crossover } from './comparison';
import { derive } from './derive';
import { computeFunnel, funnelUplift, impliedConversion } from './funnel';
import { hardwareCosts } from './hardware';
import { classifySelection, computeProposal, tierLadder, toggleModule } from './proposal';
import { computeSavings } from './savings';

describe('funnel', () => {
  const rates = { contacted: 0.8, qualified: 0.5, scheduled: 0.25, visited: 0.5, closed: 0.2 };
  it('demo stage rates multiply to the 1% global conversion', () => {
    expect(impliedConversion(rates)).toBeCloseTo(0.01, 12);
    const rows = computeFunnel(500, rates);
    expect(rows.at(-1)!.count).toBeCloseTo(5, 10);
    expect(rows[1].lost).toBeCloseTo(100, 10);
  });
  it('unknown stage rates do not become zero', () => {
    const rows = computeFunnel(500, { ...rates, scheduled: null });
    expect(rows[3].count).toBeNull();
    expect(rows.at(-1)!.count).toBeNull();
    expect(impliedConversion({ ...rates, scheduled: null })).toBeNull();
  });
  it('implied uplift of the optimized funnel', () => {
    expect(funnelUplift(rates, { ...rates, contacted: 0.96 })).toBeCloseTo(0.2, 10);
  });
});

describe('proposal tiers (cumulative ladder)', () => {
  const p = createBlankSession().proposal;
  const ladder = tierLadder(p, 60_000);
  it('austere → enterprise totals', () => {
    expect(ladder.map((r) => r.setup)).toEqual([50_000, 80_000, 200_000, 400_000]);
    expect(ladder.map((r) => r.monthly)).toEqual([3_500, 6_000, 12_000, 25_000]);
    expect(ladder.map((r) => r.deltaSetup)).toEqual([50_000, 30_000, 120_000, 200_000]);
  });
  it('agents per tier: 2 / 3 / 8 / 12 (+ custom bundle)', () => {
    expect(ladder.map((r) => r.agentCount)).toEqual([2, 3, 8, 12]);
  });
  it('deals needed to recover each tier setup', () => {
    expect(ladder[0].dealsToRecoverSetup).toBeCloseTo(50_000 / 60_000, 10);
  });
  it('every module requirement belongs to the same or a lower tier', () => {
    const idx = (t: string) => TIERS.indexOf(t as never);
    for (const m of MODULES) for (const r of m.requires ?? []) expect(idx(MODULES.find((x) => x.id === r)!.tier)).toBeLessThanOrEqual(idx(m.tier));
  });
  it('toggling cascades requirements and dependents', () => {
    const austere = modulesForTier('austere');
    const on = toggleModule(austere, 'matching', true);
    expect(on['knowledge-base']).toBe(true);
    expect(on['qualification']).toBe(true);
    const off = toggleModule(on, 'qualification', false);
    expect(off['matching']).toBe(false);
    expect(off['reception']).toBe(true);
    expect(classifySelection({ ...p, modules: on }).base).toBe('austere');
    expect(classifySelection({ ...p, modules: on }).extras.map((m) => m.id).sort()).toEqual(['knowledge-base', 'matching']);
  });
  it('no double counting: included items are inside the fee, not added twice', () => {
    const s = createDemoSession();
    s.proposal.aiBilling = 'included';
    s.proposal.aiIncludedCap = 1_000_000;
    const d = derive(s);
    const ai = d.arch[s.infraMode].aiMonthly!;
    expect(d.proposal.monthlyFee).toBeCloseTo(12_000 + ai, 6);
    const s2 = createDemoSession();
    s2.proposal.aiBilling = 'clientAccount';
    const d2 = derive(s2);
    expect(d2.proposal.clientMonthly).toBeCloseTo(d.proposal.clientMonthly, 6);
  });
  it('discount applies to our one-time charges only', () => {
    const s = createDemoSession();
    s.proposal.discountPct = 0.1;
    const d = derive(s);
    expect(d.proposal.oneTimeOurs).toBeCloseTo(200_000 * 0.9, 6);
  });
});

describe('infrastructure', () => {
  const s = createBlankSession();
  it('Mac mini M6 32 GB list price and energy', () => {
    const h = hardwareCosts(s.hardware);
    expect(h.unitPrice).toBe(29_999);
    expect(h.capex).toBe(29_999 + 3_500 + 2_500 + 1_500);
    expect(h.kwhMonthly).toBeCloseTo((14 * 24 * 30.4167) / 1000, 6);
    expect(h.tcoAt(0)).toBe(h.capex);
    expect(h.replacementsBy(48)).toBe(0);
    expect(h.replacementsBy(49)).toBe(1);
  });
  it('two machines do not double memory', () => {
    const h = hardwareCosts({ ...s.hardware, selectedId: 'mini-dual' });
    expect(h.units).toBe(2);
    expect(h.option.memoryGB).toBe(32);
  });
  it('cloud: USD hourly GPU converts with FX; always-on vs on-demand', () => {
    const gpu = s.cloud.items.find((i) => i.id === 'gpu-ondemand')!;
    expect(itemMonthlyMXN(gpu, 18)).toBeCloseTo(1.75 * 18 * 40, 6);
    const cmp = scheduleComparison(gpu, 18)!;
    expect(cmp.alwaysOn).toBeCloseTo(1.75 * 18 * 730, 6);
    expect(cmp.savings).toBeGreaterThan(0);
  });
  it('AI: one message is several model calls; local share costs nothing in API', () => {
    const r = computeAi(s.ai, 500, { fx: 18 })!;
    expect(r.leadCalls).toBe(500 * 1.5 * 12 * 2.5);
    expect(r.totalCalls).toBeCloseTo((22_500 + 12_000) * 1.05, 6);
    expect(r.profiles.find((p) => p.isLocal)!.costUSD).toBe(0);
    const ext = computeAi(s.ai, 500, { fx: 18, forceExternal: true })!;
    expect(ext.totalMXN).toBeGreaterThan(r.totalMXN);
    expect(ext.totalMXN - r.totalMXN).toBeCloseTo(r.localSavingsMXN, 4);
    expect(computeAi(s.ai, null, { fx: 18 })).toBeNull();
  });
  it('crossover detection', () => {
    expect(crossover([100, 110, 120, 130], [0, 50, 100, 150])).toBe(3);
    expect(crossover([0, 1, 2], [5, 6, 7])).toBeNull();
  });
});

describe('savings', () => {
  it('capacity value vs cash savings; redeployed hours excluded from ROI', () => {
    const r = computeSavings(
      [
        { id: 'a', enabled: true, employees: 2, hoursPerEmployee: 10, hourlyCost: 100, automationPct: 0.5, supervisionHours: 2, realizablePct: 0.5, redeployedToSales: false },
        { id: 'b', enabled: true, employees: 1, hoursPerEmployee: 10, hourlyCost: 100, automationPct: 1, supervisionHours: 0, realizablePct: 1, redeployedToSales: true },
      ],
      null,
    );
    expect(r.capacityValue).toBe(800 + 1000);
    expect(r.effectiveSavings).toBe(400);
    expect(r.excludedFromROI).toBe(1000);
  });
  it('unknown hourly cost stays unknown', () => {
    const r = computeSavings([{ id: 'a', enabled: true, employees: 1, hoursPerEmployee: 10, hourlyCost: null, automationPct: 0.5, supervisionHours: 0, realizablePct: 1, redeployedToSales: false }], null);
    expect(r.effectiveSavings).toBeNull();
  });
});

describe('session & derive', () => {
  it('blank session: everything pending, no financial results', () => {
    const s = createBlankSession();
    expect(completeness(s.assessment).known).toBe(0);
    const d = derive(s);
    expect(d.financial.base).toBeNull();
    expect(d.financial.missing.length).toBe(5);
    expect(d.financial.scenarios).toEqual([]);
  });
  it('demo session reproduces the validation table through the full pipeline', () => {
    const d = derive(createDemoSession());
    const by = Object.fromEntries(d.financial.simple.map((x) => [x.id, x.projection]));
    expect(by.moderate.cumulativeBenefit).toBeCloseTo(264_000, 6);
    expect(by.conservative.cumulativeBenefit).toBeCloseTo(-96_000, 6);
    expect(by.optimistic.cumulativeBenefit).toBeCloseTo(984_000, 6);
    expect(d.funnel.consistency.consistent).toBe(true);
  });
  it('sessions survive a JSON round-trip through the schema', () => {
    const s = createDemoSession();
    const parsed = SessionSchema.parse(JSON.parse(JSON.stringify(s)));
    expect(parsed).toEqual(s);
  });
  it('proposal cost basis feeds ROI when selected', () => {
    const s = createDemoSession();
    s.financial.costSource = 'proposal';
    const d = derive(s);
    expect(d.financial.costBasis.investment).toBeCloseTo(d.proposal.clientInvestment, 6);
    expect(d.financial.base!.initialInvestment).toBeCloseTo(d.proposal.clientInvestment, 6);
  });
  it('computeProposal works for cloud mode without hardware', () => {
    const s = createDemoSession();
    s.infraMode = 'cloud';
    const d = derive(s);
    expect(d.proposal.oneTimeThirdParty).toBe(0);
    expect(computeProposal).toBeTypeOf('function');
  });
});

describe('fictitious sample client (Tultitlán–Cuautitlán)', () => {
  it('is complete, marked as demo, and starts lean (Essential, cloud, costs from the proposal)', async () => {
    const { createSampleClientSession } = await import('@/state/defaults');
    const s = createSampleClientSession();
    expect(s.meta.isDemo).toBe(true);
    expect(completeness(s.assessment).criticalPending).toEqual([]);
    expect(s.assessment.companyName.value).toMatch(/ficticia/);
    const d = derive(s);
    expect(d.proposal.selection.tier).toBe('essential');
    expect(d.proposal.oneTimeOurs).toBe(80_000);
    expect(d.proposal.oneTimeThirdParty).toBe(0);
    expect(d.financial.costBasis.source).toBe('proposal');
    // Stage funnel ≈ global conversion (within 10%).
    expect(d.funnel.consistency.consistent).toBe(true);
    const by = Object.fromEntries(d.financial.simple.map((x) => [x.id, x.projection]));
    expect(by.conservative.cumulativeBenefit).toBeLessThan(0);
    expect(by.moderate.cumulativeBenefit).toBeGreaterThan(0);
  });
});
