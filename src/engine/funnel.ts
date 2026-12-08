// Funnel: Leads → Contacted → Qualified → Viewing booked → Viewing done → Closed.
// Rates are conditional on the previous stage. Unknown (null) rates stop the chain:
// downstream counts become null instead of 0.
import { STAGES, type Stage } from '@/state/schema';

export type NullableRates = Record<Stage, number | null>;

export interface FunnelStageRow {
  stage: 'leads' | Stage;
  count: number | null;
  /** Conversion from the previous stage. */
  rate: number | null;
  /** Cumulative conversion from leads. */
  cumulative: number | null;
  /** People lost between the previous stage and this one. */
  lost: number | null;
  days: number | null;
}

export function computeFunnel(leads: number | null, rates: NullableRates, days?: Partial<Record<Stage, number>>): FunnelStageRow[] {
  const rows: FunnelStageRow[] = [{ stage: 'leads', count: leads, rate: null, cumulative: leads === null ? null : 1, lost: null, days: null }];
  let prev = leads;
  let cum: number | null = 1;
  for (const s of STAGES) {
    const r = rates[s];
    const count = prev === null || r === null ? null : prev * r;
    cum = cum === null || r === null ? null : cum * r;
    rows.push({ stage: s, count, rate: r, cumulative: cum, lost: prev === null || count === null ? null : prev - count, days: days?.[s] ?? null });
    prev = count;
  }
  return rows;
}

/** Product of stage rates = implied lead→sale conversion (null if any stage unknown). */
export function impliedConversion(rates: NullableRates): number | null {
  let p = 1;
  for (const s of STAGES) {
    const r = rates[s];
    if (r === null) return null;
    p *= r;
  }
  return p;
}

/** Implied relative uplift of an optimized funnel vs the current one. */
export function funnelUplift(current: NullableRates, optimized: NullableRates): number | null {
  const a = impliedConversion(current);
  const b = impliedConversion(optimized);
  if (a === null || b === null || a === 0) return null;
  return b / a - 1;
}

export function totalDays(days: Partial<Record<Stage, number>>) {
  return STAGES.reduce((acc, s) => acc + (days[s] ?? 0), 0);
}

/** Consistency check between the stage funnel and the global conversion entered by the client. */
export function funnelConsistency(global: number | null, rates: NullableRates, tolerance = 0.1) {
  const implied = impliedConversion(rates);
  if (global === null || implied === null || global === 0) return { implied, global, consistent: null as boolean | null, diff: null as number | null };
  const diff = implied / global - 1;
  return { implied, global, consistent: Math.abs(diff) <= tolerance, diff };
}
