// Assessment helpers: typed accessors (unknown stays null) and completeness.
import { FIELDS, type FieldDef } from '@/config/assessment';
import type { DataStatus, Tracked } from '@/state/schema';

export type Assessment = Record<string, Tracked>;

export function num(a: Assessment, id: string): number | null {
  const v = a[id]?.value;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}
export function str(a: Assessment, id: string): string | null {
  const v = a[id]?.value;
  return typeof v === 'string' && v.trim() !== '' ? v : null;
}
export function list(a: Assessment, id: string): string[] | null {
  const v = a[id]?.value;
  return Array.isArray(v) ? v : null;
}
export function mix(a: Assessment, id: string): Record<string, number> | null {
  const v = a[id]?.value;
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, number>) : null;
}

export function hasValue(t: Tracked | undefined) {
  if (!t) return false;
  const v = t.value;
  if (v === null || v === undefined) return false;
  if (typeof v === 'string') return v.trim() !== '';
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return true;
}

export function completeness(a: Assessment) {
  const byStatus: Record<DataStatus, number> = { confirmed: 0, estimate: 0, demo: 0, pending: 0 };
  let known = 0;
  for (const f of FIELDS) {
    const t = a[f.id];
    const filled = hasValue(t) && t!.status !== 'pending';
    if (filled) known++;
    byStatus[filled ? t!.status : 'pending']++;
  }
  const criticalPending: FieldDef[] = FIELDS.filter((f) => f.critical && !(hasValue(a[f.id]) && a[f.id].status !== 'pending'));
  const groups = Object.fromEntries(
    ['general', 'commercial', 'operational', 'technology'].map((g) => {
      const fs = FIELDS.filter((f) => f.group === g);
      const k = fs.filter((f) => hasValue(a[f.id]) && a[f.id].status !== 'pending').length;
      return [g, { known: k, total: fs.length }];
    }),
  ) as Record<string, { known: number; total: number }>;
  return { known, total: FIELDS.length, pct: known / FIELDS.length, byStatus, criticalPending, groups };
}

/** "Real" client information share: confirmed + client estimates (demo values do not count). */
export function realDataShare(a: Assessment) {
  const c = completeness(a);
  return (c.byStatus.confirmed + c.byStatus.estimate) / c.total;
}
