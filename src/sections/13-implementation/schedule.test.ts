import { describe, expect, it } from 'vitest';
import { createBlankSession } from '@/state/defaults';
import { addDays, computeSchedule, financialSync } from './schedule';

describe('implementation schedule', () => {
  const s = createBlankSession();
  it('phase 2 includes the pilot; sequential phases', () => {
    const r = computeSchedule(s.roadmap.phases, 70, '2027-01-04');
    expect(r.rows[2].weeks).toBeCloseTo(2 + 10, 10);
    expect(r.rows[1].startWeek).toBe(2);
    expect(r.rows[2].pilotStartWeek).toBe(2 + 4 + 2);
    expect(r.goLiveWeek).toBeCloseTo(2 + 4 + 12 + 2 + 3, 10);
    expect(r.purchasesFromWeek).toBeCloseTo(18, 10);
  });
  it('disabled phases take no time', () => {
    const phases = s.roadmap.phases.map((p) => (p.id === 0 ? { ...p, enabled: false } : p));
    const r = computeSchedule(phases, 70, '2027-01-04');
    expect(r.rows[0].weeks).toBe(0);
    expect(r.rows[1].startWeek).toBe(0);
  });
  it('dates', () => {
    expect(addDays('2027-01-04', 14)).toBe('2027-01-18');
  });
  it('financial sync: development and pilot months', () => {
    expect(financialSync(s.roadmap.phases, 75)).toEqual({ devMonths: 2, pilotMonths: 3 });
  });
});
