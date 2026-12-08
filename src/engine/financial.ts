// Financial Engine — pure, framework-free functions. Every number shown in the ROI
// sections, the summary and the exports comes from here. See docs/FORMULAS.md.
//
// Conventions
//  - Money in MXN. Rates/percentages are FRACTIONS (0.05 = 5%).
//  - Month 0 is the investment instant; months 1..H are operating months.
//  - Fractional sales are statistical averages (0.5 sales/month), not individual deals.
//  - null means "cannot be computed with the data available" — never silently 0.

export interface CoreInputs {
  monthlyLeads: number;
  /** Current lead→sale conversion (fraction). */
  conversionRate: number;
  avgPrice: number;
  commissionRate: number;
  contributionMargin: number;
  initialInvestment: number;
  monthlyOperatingCost: number;
  /** Relative sales increase (fraction). 0.2 = +20% sales, NOT +20% profit. */
  relativeUplift: number;
  monthlySavings: number;
  horizonMonths: number;
}

export interface AdvancedInputs {
  /** ISO date of month 1 (used for seasonality). */
  startDate: string;
  devMonths: number;
  investmentSpread: boolean;
  pilotMonths: number;
  pilotAdoption: number;
  rampMonths: number;
  closingLagMonths: number;
  /** 12 multipliers, January..December. */
  seasonality: number[];
  leadGrowthMonthly: number;
  costInflationAnnual: number;
  discountRateAnnual: number;
  /** 1-based months forced to zero additional sales (stress test). */
  zeroUpliftMonths: number[];
}

export const NEUTRAL_ADVANCED: AdvancedInputs = {
  startDate: '2026-01-01',
  devMonths: 0,
  investmentSpread: false,
  pilotMonths: 0,
  pilotAdoption: 1,
  rampMonths: 0,
  closingLagMonths: 0,
  seasonality: Array(12).fill(1),
  leadGrowthMonthly: 0,
  costInflationAnnual: 0,
  discountRateAnnual: 0,
  zeroUpliftMonths: [],
};

const safeDiv = (a: number, b: number): number | null => (b === 0 || !Number.isFinite(b) ? null : a / b);

export function unitEconomics(i: Pick<CoreInputs, 'avgPrice' | 'commissionRate' | 'contributionMargin'>) {
  const commissionPerOp = i.avgPrice * i.commissionRate;
  const contributionPerOp = commissionPerOp * i.contributionMargin;
  return { commissionPerOp, contributionPerOp };
}

/** Steady-state monthly figures (no delays): the "simplified scenario" of the brief. */
export function steadyState(i: CoreInputs) {
  const { commissionPerOp, contributionPerOp } = unitEconomics(i);
  const currentSales = i.monthlyLeads * i.conversionRate;
  const projectedSales = currentSales * (1 + i.relativeUplift);
  const additionalSales = projectedSales - currentSales;
  const additionalContribution = additionalSales * contributionPerOp;
  const monthlyBenefit = additionalContribution + i.monthlySavings - i.monthlyOperatingCost;
  return {
    currentSales,
    projectedSales,
    additionalSales,
    commissionPerOp,
    contributionPerOp,
    propertyValueCurrent: currentSales * i.avgPrice,
    propertyValueProjected: projectedSales * i.avgPrice,
    commissionsCurrent: currentSales * commissionPerOp,
    commissionsProjected: projectedSales * commissionPerOp,
    additionalCommissions: additionalSales * commissionPerOp,
    contributionCurrent: currentSales * contributionPerOp,
    contributionProjected: projectedSales * contributionPerOp,
    additionalContribution,
    monthlyBenefit,
    /** Additional sales per month needed to cover the monthly cost net of savings. */
    breakEvenAdditionalSales: safeDiv(Math.max(0, i.monthlyOperatingCost - i.monthlySavings), contributionPerOp),
    /** Additional deals needed to pay back the initial investment (ignoring running costs). */
    dealsToRecoverInvestment: safeDiv(i.initialInvestment, contributionPerOp),
  };
}

export interface MonthRow {
  month: number;
  /** ISO yyyy-mm of the calendar month. */
  date: string;
  phase: 'dev' | 'pilot' | 'ramp' | 'full';
  adoption: number;
  leads: number;
  baselineSales: number;
  additionalSales: number;
  additionalContribution: number;
  savings: number;
  operatingCost: number;
  investment: number;
  netFlow: number;
  cumulative: number;
  discountFactor: number;
  discountedFlow: number;
  cumulativeDiscounted: number;
}

export interface Projection {
  rows: MonthRow[];
  /** Cash flow at month 0 (negative investment, or 0 if spread). */
  month0: number;
  totalInvestment: number;
  totalOperatingCost: number;
  totalContribution: number;
  totalSavings: number;
  totalAdditionalSales: number;
  cumulativeBenefit: number;
  /** cumulativeBenefit / (investment + operating costs of the period) × 100 */
  roiPct: number | null;
  /** Fractional months (interpolated within the crossing month). null = not within horizon. */
  paybackMonths: number | null;
  /** First whole month where cumulative ≥ 0. */
  paybackMonthInteger: number | null;
  npv: number;
  irrMonthly: number | null;
  irrAnnual: number | null;
  steady: ReturnType<typeof steadyState>;
}

function addMonths(iso: string, n: number) {
  const [y, m] = iso.split('-').map(Number);
  const d = new Date(Date.UTC(y || 2026, (m || 1) - 1 + n, 1));
  return { iso: d.toISOString().slice(0, 7), monthIndex: d.getUTCMonth() };
}

export function adoptionAt(k: number, adv: AdvancedInputs): number {
  // k = months since go-live (1-based). 0 or negative = not live.
  if (k <= 0) return 0;
  if (k <= adv.pilotMonths) return adv.pilotAdoption;
  const start = adv.pilotMonths > 0 ? adv.pilotAdoption : 0;
  if (adv.rampMonths <= 0) return 1;
  const into = k - adv.pilotMonths;
  return Math.min(1, start + ((1 - start) * into) / adv.rampMonths);
}

export function project(i: CoreInputs, adv: AdvancedInputs = NEUTRAL_ADVANCED): Projection {
  const H = Math.max(1, Math.min(60, Math.round(i.horizonMonths)));
  const steady = steadyState(i);
  const { contributionPerOp } = steady;
  const rMonthly = Math.pow(1 + adv.discountRateAnnual, 1 / 12) - 1;
  const zero = new Set(adv.zeroUpliftMonths);

  const spread = adv.investmentSpread && adv.devMonths > 0;
  const month0 = spread ? 0 : -i.initialInvestment;
  const investPerDevMonth = spread ? i.initialInvestment / adv.devMonths : 0;

  const leadsAt = (m: number) => (m < 1 ? 0 : i.monthlyLeads * Math.pow(1 + adv.leadGrowthMonthly, m - 1));
  const phaseOf = (m: number): MonthRow['phase'] => {
    const k = m - adv.devMonths;
    if (k <= 0) return 'dev';
    if (k <= adv.pilotMonths) return 'pilot';
    return adoptionAt(k, adv) < 1 ? 'ramp' : 'full';
  };

  const rows: MonthRow[] = [];
  let cumulative = month0;
  let cumulativeDiscounted = month0;
  for (let m = 1; m <= H; m++) {
    const { iso, monthIndex } = addMonths(adv.startDate, m - 1);
    const season = adv.seasonality[monthIndex] ?? 1;
    const k = m - adv.devMonths;
    const adoption = adoptionAt(k, adv);
    const leads = leadsAt(m);
    const baselineSales = leads * i.conversionRate * season;
    // Deals closing in month m originate from leads worked in month m − lag.
    const src = m - adv.closingLagMonths;
    const srcAdoption = src >= 1 ? adoptionAt(src - adv.devMonths, adv) : 0;
    const additionalSales = zero.has(m) ? 0 : leadsAt(src) * i.conversionRate * i.relativeUplift * srcAdoption * season;
    const additionalContribution = additionalSales * contributionPerOp;
    const savings = i.monthlySavings * adoption;
    const live = k >= 1;
    const operatingCost = live ? i.monthlyOperatingCost * Math.pow(1 + adv.costInflationAnnual, (m - 1) / 12) : 0;
    const investment = spread && m <= adv.devMonths ? investPerDevMonth : 0;
    const netFlow = additionalContribution + savings - operatingCost - investment;
    cumulative += netFlow;
    const discountFactor = 1 / Math.pow(1 + rMonthly, m);
    const discountedFlow = netFlow * discountFactor;
    cumulativeDiscounted += discountedFlow;
    rows.push({
      month: m,
      date: iso,
      phase: phaseOf(m),
      adoption,
      leads,
      baselineSales,
      additionalSales,
      additionalContribution,
      savings,
      operatingCost,
      investment,
      netFlow,
      cumulative,
      discountFactor,
      discountedFlow,
      cumulativeDiscounted,
    });
  }

  const totalOperatingCost = rows.reduce((a, r) => a + r.operatingCost, 0);
  const totalContribution = rows.reduce((a, r) => a + r.additionalContribution, 0);
  const totalSavings = rows.reduce((a, r) => a + r.savings, 0);
  const totalAdditionalSales = rows.reduce((a, r) => a + r.additionalSales, 0);
  const totalInvestment = i.initialInvestment;
  const cumulativeBenefit = rows[rows.length - 1].cumulative;
  const denom = totalInvestment + totalOperatingCost;
  const roiPct = denom > 0 ? (cumulativeBenefit / denom) * 100 : null;

  const { fractional, integer } = payback(month0, rows.map((r) => r.netFlow));
  const flows = [month0, ...rows.map((r) => r.netFlow)];
  const irrMonthly = irr(flows);
  return {
    rows,
    month0,
    totalInvestment,
    totalOperatingCost,
    totalContribution,
    totalSavings,
    totalAdditionalSales,
    cumulativeBenefit,
    roiPct,
    paybackMonths: fractional,
    paybackMonthInteger: integer,
    npv: cumulativeDiscounted,
    irrMonthly,
    irrAnnual: irrMonthly === null ? null : Math.pow(1 + irrMonthly, 12) - 1,
    steady,
  };
}

/** Payback: first month where cumulative cash flow ≥ 0, with linear interpolation inside that month. */
export function payback(month0: number, flows: number[]): { fractional: number | null; integer: number | null } {
  let cum = month0;
  if (cum >= 0) return { fractional: 0, integer: 0 };
  for (let m = 1; m <= flows.length; m++) {
    const prev = cum;
    cum += flows[m - 1];
    if (cum >= 0) {
      const f = flows[m - 1];
      const frac = f > 0 ? -prev / f : 1;
      return { fractional: m - 1 + frac, integer: m };
    }
  }
  return { fractional: null, integer: null };
}

export function npv(rate: number, flows: number[]) {
  return flows.reduce((acc, f, t) => acc + f / Math.pow(1 + rate, t), 0);
}

/** Monthly IRR by bisection. Returns null when it is not mathematically defined
 *  (no sign change, or no root in a sane interval). */
export function irr(flows: number[]): number | null {
  const hasNeg = flows.some((f) => f < 0);
  const hasPos = flows.some((f) => f > 0);
  if (!hasNeg || !hasPos) return null;
  let lo = -0.99;
  let hi = 10;
  let fLo = npv(lo, flows);
  const fHi = npv(hi, flows);
  if (fLo * fHi > 0) return null;
  for (let it = 0; it < 200; it++) {
    const mid = (lo + hi) / 2;
    const fMid = npv(mid, flows);
    if (Math.abs(fMid) < 1e-7) return mid;
    if (fLo * fMid < 0) hi = mid;
    else {
      lo = mid;
      fLo = fMid;
    }
  }
  return (lo + hi) / 2;
}

// ── Funnel-based alternative (never added to the global method) ────────────

export interface ScenarioResult {
  id: string;
  uplift: number;
  projection: Projection;
}

export function scenarioSet(base: Omit<CoreInputs, 'relativeUplift'>, uplifts: { id: string; uplift: number }[], adv?: AdvancedInputs): ScenarioResult[] {
  return uplifts.map((u) => ({ id: u.id, uplift: u.uplift, projection: project({ ...base, relativeUplift: u.uplift }, adv) }));
}

// ── Sensitivity ─────────────────────────────────────────────────────────────

export function sensitivityConversion(base: CoreInputs, rates: number[], adv?: AdvancedInputs) {
  return rates.map((r) => {
    const p = project({ ...base, conversionRate: r }, adv);
    return { conversion: r, roiPct: p.roiPct, cumulative: p.cumulativeBenefit, payback: p.paybackMonths };
  });
}

export function heatmap(base: CoreInputs, uplifts: number[], monthlyCosts: number[], adv?: AdvancedInputs) {
  return monthlyCosts.map((c) =>
    uplifts.map((u) => {
      const p = project({ ...base, relativeUplift: u, monthlyOperatingCost: c }, adv);
      return { uplift: u, monthlyCost: c, roiPct: p.roiPct, cumulative: p.cumulativeBenefit, payback: p.paybackMonths };
    }),
  );
}
