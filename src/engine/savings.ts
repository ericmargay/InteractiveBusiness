// Operational savings (section 16). Two separate results:
//  - capacityValue: value of hours the team can redirect (NOT cash).
//  - effectiveSavings: spend that can actually be reduced or avoided (cash) — the only one in ROI.
// Activities flagged redeployedToSales are excluded from cash savings because those hours
// already feed the projected sales increase (no double counting).
export interface ActivityInput {
  id: string;
  enabled: boolean;
  employees: number;
  hoursPerEmployee: number;
  hourlyCost: number | null;
  automationPct: number;
  supervisionHours: number;
  realizablePct: number;
  redeployedToSales: boolean;
}

export interface ActivityResult {
  id: string;
  grossHours: number;
  automatedHours: number;
  netHours: number;
  hourlyCost: number | null;
  capacityValue: number | null;
  effectiveSavings: number | null;
  excludedFromROI: number | null;
}

export function computeActivity(a: ActivityInput, fallbackHourlyCost: number | null): ActivityResult {
  const cost = a.hourlyCost ?? fallbackHourlyCost;
  const grossHours = a.enabled ? a.employees * a.hoursPerEmployee : 0;
  const automatedHours = grossHours * a.automationPct;
  const netHours = Math.max(0, automatedHours - (a.enabled ? a.supervisionHours : 0));
  const capacityValue = cost === null ? null : netHours * cost;
  const realizable = capacityValue === null ? null : capacityValue * a.realizablePct;
  return {
    id: a.id,
    grossHours,
    automatedHours,
    netHours,
    hourlyCost: cost,
    capacityValue,
    effectiveSavings: realizable === null ? null : a.redeployedToSales ? 0 : realizable,
    excludedFromROI: realizable === null ? null : a.redeployedToSales ? realizable : 0,
  };
}

export function computeSavings(activities: ActivityInput[], fallbackHourlyCost: number | null) {
  const rows = activities.map((a) => computeActivity(a, fallbackHourlyCost));
  const anyUnknown = rows.some((r, i) => activities[i].enabled && r.capacityValue === null);
  const add = (k: 'capacityValue' | 'effectiveSavings' | 'excludedFromROI') => rows.reduce((acc, r) => acc + (r[k] ?? 0), 0);
  return {
    rows,
    grossHours: rows.reduce((a, r) => a + r.grossHours, 0),
    netHours: rows.reduce((a, r) => a + r.netHours, 0),
    capacityValue: anyUnknown ? null : add('capacityValue'),
    /** Capacity value of activities NOT redeployed to sales (used only if the user opts into that criterion). */
    capacityValueNonRedeployed: anyUnknown ? null : rows.reduce((acc, r, i) => acc + (activities[i].redeployedToSales ? 0 : (r.capacityValue ?? 0)), 0),
    effectiveSavings: anyUnknown ? null : add('effectiveSavings'),
    excludedFromROI: anyUnknown ? null : add('excludedFromROI'),
    missingHourlyCost: anyUnknown,
  };
}
