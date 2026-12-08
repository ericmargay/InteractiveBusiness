// Pure scheduling helpers for the implementation timeline (section 13).
import type { PhaseState } from '@/state/schema';

export const WEEKS_PER_MONTH = 4.345;

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + Math.round(days));
  return dt.toISOString().slice(0, 10);
}

/** Phase 2 = MVP build weeks + pilot duration. */
export function phaseWeeks(p: PhaseState, pilotDays: number) {
  return p.id === 2 ? p.weeks + pilotDays / 7 : p.weeks;
}

export interface ScheduleRow {
  id: number;
  enabled: boolean;
  startWeek: number;
  weeks: number;
  endWeek: number;
  startDate: string;
  endDate: string;
  /** Phase 2 only: week where the pilot starts (after the MVP build). */
  pilotStartWeek: number | null;
}

export function computeSchedule(phases: PhaseState[], pilotDays: number, startDate: string) {
  let cursor = 0;
  const rows: ScheduleRow[] = phases.map((p) => {
    const weeks = p.enabled ? phaseWeeks(p, pilotDays) : 0;
    const row: ScheduleRow = {
      id: p.id,
      enabled: p.enabled,
      startWeek: cursor,
      weeks,
      endWeek: cursor + weeks,
      startDate: addDays(startDate, cursor * 7),
      endDate: addDays(startDate, (cursor + weeks) * 7),
      pilotStartWeek: p.id === 2 && p.enabled ? cursor + p.weeks : null,
    };
    cursor += weeks;
    return row;
  });
  const beforeOptimization = rows.filter((r) => r.id <= 4 && r.enabled);
  const goLiveWeek = beforeOptimization.length ? Math.max(...beforeOptimization.map((r) => r.endWeek)) : 0;
  const purchasesFromWeek = rows.find((r) => r.id === 3)?.startWeek ?? goLiveWeek;
  return { rows, totalWeeks: cursor, goLiveWeek, goLiveDate: addDays(startDate, goLiveWeek * 7), purchasesFromWeek };
}

/** Values to push into the advanced financial model. */
export function financialSync(phases: PhaseState[], pilotDays: number) {
  const w = (id: number) => {
    const p = phases.find((x) => x.id === id);
    return p && p.enabled ? p.weeks : 0;
  };
  const p2 = phases.find((x) => x.id === 2);
  return {
    devMonths: Math.max(0, Math.round((w(0) + w(1) + w(2)) / WEEKS_PER_MONTH)),
    pilotMonths: p2?.enabled ? Math.max(0, Math.round(pilotDays / 30)) : 0,
  };
}
