// Cloud cost calculator. Prices may be in USD (e.g. GPU hours) and are converted with the session FX.
import type { CloudItem } from '@/state/schema';
import { HOURS_PER_MONTH } from './hardware';

export function itemUnitPrice(item: CloudItem): number {
  switch (item.priceMode) {
    case 'min':
      return item.min;
    case 'max':
      return item.max;
    case 'custom':
      return item.customPrice ?? (item.min + item.max) / 2;
    default:
      return (item.min + item.max) / 2;
  }
}

const toMXN = (v: number, currency: 'MXN' | 'USD', fx: number) => (currency === 'USD' ? v * fx : v);

export function itemHours(item: CloudItem) {
  return item.schedule === 'always' ? HOURS_PER_MONTH : item.onDemandHours;
}

/** Monthly cost in MXN. If the item is linked to the AI calculator, its value comes from there. */
export function itemMonthlyMXN(item: CloudItem, fx: number, aiMonthlyMXN: number | null = null): number | null {
  if (item.linkedToAi) return aiMonthlyMXN;
  const unit = toMXN(itemUnitPrice(item), item.currency, fx);
  const compute = item.pricing === 'monthly' ? unit : unit * itemHours(item);
  return compute * item.quantity * item.redundancy + item.storageCost + item.trafficCost + item.backupCost + item.extraCost;
}

/** Always-on vs on-demand comparison for hourly items. */
export function scheduleComparison(item: CloudItem, fx: number) {
  if (item.pricing !== 'hourly') return null;
  const unit = toMXN(itemUnitPrice(item), item.currency, fx);
  const fixed = item.storageCost + item.trafficCost + item.backupCost + item.extraCost;
  const mult = item.quantity * item.redundancy;
  const alwaysOn = unit * HOURS_PER_MONTH * mult + fixed;
  const onDemand = unit * item.onDemandHours * mult + fixed;
  return { alwaysOn, onDemand, savings: alwaysOn - onDemand, breakEvenHours: HOURS_PER_MONTH };
}

export function cloudTotal(items: CloudItem[], fx: number, ids?: string[], opts: { excludeAi?: boolean; aiMonthlyMXN?: number | null } = {}) {
  const chosen = items.filter((i) => (ids ? ids.includes(i.id) : true) && !(opts.excludeAi && i.linkedToAi));
  let total = 0;
  let unknown = false;
  const rows = chosen.map((i) => {
    const v = itemMonthlyMXN(i, fx, opts.aiMonthlyMXN ?? null);
    if (v === null) unknown = true;
    else total += v;
    return { id: i.id, monthly: v };
  });
  return { rows, total, unknown };
}
