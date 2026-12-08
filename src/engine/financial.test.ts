import { describe, expect, it } from 'vitest';
import { NEUTRAL_ADVANCED, adoptionAt, irr, npv, payback, project, steadyState, type CoreInputs } from './financial';

// Demonstration scenario from the brief (section 14).
const DEMO: Omit<CoreInputs, 'relativeUplift'> = {
  monthlyLeads: 500,
  conversionRate: 0.01,
  avgPrice: 3_000_000,
  commissionRate: 0.05,
  contributionMargin: 0.4,
  initialInvestment: 240_000,
  monthlyOperatingCost: 18_000,
  monthlySavings: 0,
  horizonMonths: 12,
};

// Expected results table (section 15) — mathematical validation.
const EXPECTED = [
  { name: 'conservative', uplift: 0.1, addSales: 0.5, addContribution: 30_000, monthlyBenefit: 12_000, year1: -96_000, roi: -21.1, payback: 20 },
  { name: 'moderate', uplift: 0.2, addSales: 1, addContribution: 60_000, monthlyBenefit: 42_000, year1: 264_000, roi: 57.9, payback: 5.7 },
  { name: 'optimistic', uplift: 0.4, addSales: 2, addContribution: 120_000, monthlyBenefit: 102_000, year1: 984_000, roi: 215.8, payback: 2.4 },
];

describe('validation table (brief §15)', () => {
  for (const e of EXPECTED) {
    it(`${e.name}: +${e.uplift * 100}% sales`, () => {
      const i = { ...DEMO, relativeUplift: e.uplift };
      const s = steadyState(i);
      expect(s.currentSales).toBeCloseTo(5, 10);
      expect(s.commissionPerOp).toBe(150_000);
      expect(s.contributionPerOp).toBe(60_000);
      expect(s.additionalSales).toBeCloseTo(e.addSales, 10);
      expect(s.additionalContribution).toBeCloseTo(e.addContribution, 6);
      expect(s.monthlyBenefit).toBeCloseTo(e.monthlyBenefit, 6);

      const p = project(i, NEUTRAL_ADVANCED);
      expect(p.cumulativeBenefit).toBeCloseTo(e.year1, 6);
      expect(Number(p.roiPct!.toFixed(1))).toBe(e.roi);
      // Payback: cumulative must reach 0; payback beyond 12 months still reported if horizon allows.
      const long = project({ ...i, horizonMonths: 60 }, NEUTRAL_ADVANCED);
      expect(Number(long.paybackMonths!.toFixed(1))).toBe(e.payback);
    });
  }

  it('conservative payback is not reached within 12 months', () => {
    const p = project({ ...DEMO, relativeUplift: 0.1 }, NEUTRAL_ADVANCED);
    expect(p.paybackMonths).toBeNull();
    expect(p.cumulativeBenefit).toBeLessThan(0);
  });

  it('integer payback month = first month with cumulative ≥ 0', () => {
    const p = project({ ...DEMO, relativeUplift: 0.2 }, NEUTRAL_ADVANCED);
    expect(p.paybackMonthInteger).toBe(6);
    expect(p.rows[4].cumulative).toBeLessThan(0);
    expect(p.rows[5].cumulative).toBeGreaterThanOrEqual(0);
  });

  it('ROI denominator = initial investment + operating costs of the period', () => {
    const p = project({ ...DEMO, relativeUplift: 0.2 }, NEUTRAL_ADVANCED);
    expect(p.totalOperatingCost).toBe(216_000);
    expect(p.roiPct).toBeCloseTo((264_000 / 456_000) * 100, 8);
  });

  it('zero-uplift scenario shows the loss (savings alone must justify it)', () => {
    const p = project({ ...DEMO, relativeUplift: 0 }, NEUTRAL_ADVANCED);
    expect(p.cumulativeBenefit).toBe(-240_000 - 12 * 18_000);
    expect(p.paybackMonths).toBeNull();
    const withSavings = project({ ...DEMO, relativeUplift: 0, monthlySavings: 40_000 }, NEUTRAL_ADVANCED);
    expect(withSavings.cumulativeBenefit).toBe(-240_000 + 12 * 22_000);
  });

  it('a sales increase % is not a profit increase %', () => {
    const s = steadyState({ ...DEMO, relativeUplift: 0.2 });
    const profitIncrease = s.monthlyBenefit / s.contributionCurrent;
    expect(profitIncrease).not.toBeCloseTo(0.2, 3);
    expect(s.additionalCommissions).toBe(150_000);
  });
});

describe('break-even and deals to recover', () => {
  it('operating break-even = (monthly cost − savings) / contribution per additional sale', () => {
    const s = steadyState({ ...DEMO, relativeUplift: 0.2 });
    expect(s.breakEvenAdditionalSales).toBeCloseTo(0.3, 10);
    expect(s.dealsToRecoverInvestment).toBe(4);
  });
  it('guards division by zero', () => {
    const s = steadyState({ ...DEMO, relativeUplift: 0.2, contributionMargin: 0 });
    expect(s.breakEvenAdditionalSales).toBeNull();
    expect(s.dealsToRecoverInvestment).toBeNull();
    const p = project({ ...DEMO, relativeUplift: 0.2, initialInvestment: 0, monthlyOperatingCost: 0 }, NEUTRAL_ADVANCED);
    expect(p.roiPct).toBeNull();
    expect(p.paybackMonths).toBe(0);
  });
});

describe('advanced projection reflects delays', () => {
  const adv = { ...NEUTRAL_ADVANCED, devMonths: 2, pilotMonths: 3, pilotAdoption: 0.4, rampMonths: 3, closingLagMonths: 2 };
  it('no benefits nor running costs during development', () => {
    const p = project({ ...DEMO, relativeUplift: 0.2 }, adv);
    expect(p.rows[0].additionalSales).toBe(0);
    expect(p.rows[1].operatingCost).toBe(0);
    expect(p.rows[0].phase).toBe('dev');
    expect(p.rows[2].phase).toBe('pilot');
  });
  it('closing lag shifts additional sales', () => {
    const p = project({ ...DEMO, relativeUplift: 0.2 }, adv);
    // go-live month 3; with a 2-month lag the first additional deals close in month 5.
    expect(p.rows[3].additionalSales).toBe(0);
    expect(p.rows[4].additionalSales).toBeCloseTo(1 * 0.4, 10);
  });
  it('advanced results are worse than the simplified scenario', () => {
    const simple = project({ ...DEMO, relativeUplift: 0.2 }, NEUTRAL_ADVANCED);
    const real = project({ ...DEMO, relativeUplift: 0.2 }, adv);
    expect(real.cumulativeBenefit).toBeLessThan(simple.cumulativeBenefit);
  });
  it('adoption ramps from pilot level to 100%', () => {
    expect(adoptionAt(0, adv)).toBe(0);
    expect(adoptionAt(1, adv)).toBe(0.4);
    expect(adoptionAt(3, adv)).toBe(0.4);
    expect(adoptionAt(4, adv)).toBeCloseTo(0.6, 10);
    expect(adoptionAt(6, adv)).toBe(1);
  });
  it('zero-uplift months and seasonality', () => {
    const p = project({ ...DEMO, relativeUplift: 0.2 }, { ...NEUTRAL_ADVANCED, zeroUpliftMonths: [1, 2], startDate: '2027-01-01', seasonality: [0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] });
    expect(p.rows[0].additionalSales).toBe(0);
    expect(p.rows[2].additionalSales).toBeCloseTo(1, 10);
    const q = project({ ...DEMO, relativeUplift: 0.2 }, { ...NEUTRAL_ADVANCED, startDate: '2027-01-01', seasonality: [0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] });
    expect(q.rows[0].additionalSales).toBeCloseTo(0.5, 10);
  });
  it('inflation raises operating cost and discounting lowers NPV', () => {
    const p = project({ ...DEMO, relativeUplift: 0.2, horizonMonths: 24 }, { ...NEUTRAL_ADVANCED, costInflationAnnual: 0.05, discountRateAnnual: 0.12 });
    expect(p.rows[12].operatingCost).toBeCloseTo(18_000 * 1.05, 6);
    expect(p.npv).toBeLessThan(p.cumulativeBenefit);
  });
});

describe('NPV / IRR / payback helpers', () => {
  it('npv at 0% is the plain sum', () => {
    expect(npv(0, [-100, 50, 60])).toBe(10);
  });
  it('irr solves npv = 0', () => {
    const r = irr([-100, 60, 60])!;
    expect(npv(r, [-100, 60, 60])).toBeCloseTo(0, 5);
  });
  it('irr is null when undefined', () => {
    expect(irr([-100, -10, -5])).toBeNull();
    expect(irr([100, 10])).toBeNull();
  });
  it('payback interpolates within the month', () => {
    expect(payback(-100, [40, 40, 40]).fractional).toBeCloseTo(2.5, 10);
    expect(payback(-100, [40, 40, 40]).integer).toBe(3);
    expect(payback(-100, [10, 10]).fractional).toBeNull();
  });
});
