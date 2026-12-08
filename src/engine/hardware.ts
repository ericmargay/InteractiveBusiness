// Local infrastructure (Mac mini / alternatives) total cost of ownership.
import type { HardwareOption } from '@/config/pricing';
import type { HardwareState } from '@/state/schema';

export const HOURS_PER_MONTH = 730; // 24 × 365 / 12
export const DAYS_PER_MONTH = 30.4167;

export function unitPrice(opt: HardwareOption, mode: HardwareState['priceMode'], custom: number | null): number {
  const mid = (opt.priceMin + opt.priceMax) / 2;
  switch (mode) {
    case 'list':
      return opt.listPrice ?? mid;
    case 'min':
      return opt.priceMin;
    case 'max':
      return opt.priceMax;
    case 'custom':
      return custom ?? mid;
    default:
      return mid;
  }
}

export interface HardwareCosts {
  option: HardwareOption;
  units: number;
  unitPrice: number;
  devicesCost: number;
  storageUpgrade: number;
  accessories: number;
  capex: number;
  powerW: number;
  kwhMonthly: number;
  energyMonthly: number;
  maintenanceMonthly: number;
  renewalMonthly: number;
  opexMonthly: number;
  lifeMonths: number;
  /** Book value of the devices at month m (straight-line to the residual value). */
  residualAt: (m: number) => number;
  /** Replacement purchases needed by month m (if enabled). */
  replacementsBy: (m: number) => number;
  tcoAt: (m: number, considerResidual?: boolean) => number;
  /** Monthly equivalent over one useful life (capex − residual + opex) / life. */
  monthlyEquivalent: number;
  perUser: number | null;
  perLead: number | null;
  capacityLeads: number;
}

export function hardwareCosts(
  h: HardwareState,
  opts: { optionId?: string | null; quantity?: number | null; users?: number | null; leads?: number | null } = {},
): HardwareCosts {
  const option = h.options.find((o) => o.id === (opts.optionId ?? h.selectedId)) ?? h.options[0];
  const quantity = opts.quantity ?? h.quantity;
  const units = option.units * quantity;
  const price = unitPrice(option, h.priceMode, h.customUnitPrice);
  const devicesCost = price * quantity;
  const storageUpgrade = h.storageUpgradeCost * units;
  const accessories = h.upsCost + h.backupStorageCost + h.networkCost;
  const capex = devicesCost + storageUpgrade + accessories;
  const powerW = (h.avgPowerW ?? option.avgPowerW) * quantity;
  const kwhMonthly = (powerW * h.hoursPerDay * DAYS_PER_MONTH) / 1000;
  const energyMonthly = kwhMonthly * h.kwhPrice;
  const maintenanceMonthly = h.maintenanceAnnual / 12;
  const renewalMonthly = h.renewalAnnual / 12;
  const opexMonthly = energyMonthly + maintenanceMonthly + renewalMonthly;
  const lifeMonths = Math.max(1, Math.round(h.usefulLifeYears * 12));
  const replaceable = devicesCost + storageUpgrade;
  const residualAt = (m: number) => {
    const intoCycle = m <= 0 ? 0 : ((m - 1) % lifeMonths) + 1;
    return replaceable * (1 - (1 - h.residualPct) * Math.min(1, intoCycle / lifeMonths));
  };
  const replacementsBy = (m: number) => (h.includeReplacement && m > lifeMonths ? Math.floor((m - 1) / lifeMonths) : 0);
  const tcoAt = (m: number, considerResidual = false) =>
    capex + opexMonthly * m + replacementsBy(m) * replaceable - (considerResidual ? residualAt(m) : 0);
  const monthlyEquivalent = (capex - replaceable * h.residualPct + opexMonthly * lifeMonths) / lifeMonths;
  return {
    option,
    units,
    unitPrice: price,
    devicesCost,
    storageUpgrade,
    accessories,
    capex,
    powerW,
    kwhMonthly,
    energyMonthly,
    maintenanceMonthly,
    renewalMonthly,
    opexMonthly,
    lifeMonths,
    residualAt,
    replacementsBy,
    tcoAt,
    monthlyEquivalent,
    perUser: opts.users ? monthlyEquivalent / opts.users : null,
    perLead: opts.leads ? monthlyEquivalent / opts.leads : null,
    capacityLeads: h.capacityLeadsPerUnit * units,
  };
}
