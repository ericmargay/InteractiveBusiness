// Local vs cloud vs hybrid: cumulative cost (TCO) over time, crossover points and
// capacity-equivalence flags. Neither option is assumed cheaper: the numbers decide.
import type { LText } from '@/config/types';
import { lt } from '@/config/types';
import type { ArchConfig, CloudItem, HardwareState } from '@/state/schema';
import { cloudTotal } from './cloud';
import { hardwareCosts, type HardwareCosts } from './hardware';

export type ArchId = 'local' | 'cloud' | 'hybrid';
export const ARCH_IDS: ArchId[] = ['local', 'cloud', 'hybrid'];
export const HORIZONS = [6, 12, 24, 36, 60];

export interface ArchFlag {
  code: string;
  severity: 'info' | 'warning';
  text: LText;
}

export interface ArchResult {
  id: ArchId;
  hardware: HardwareCosts | null;
  capex: number;
  hardwareOpex: number;
  cloudMonthly: number;
  aiMonthly: number | null;
  monthly: number | null;
  /** Cumulative cost at month m (index = month, 0..60). */
  series: number[];
  at: Record<number, number>;
  flags: ArchFlag[];
  unknown: boolean;
}

export interface ComparisonContext {
  hardware: HardwareState;
  cloudItems: CloudItem[];
  fx: number;
  aiAsConfigured: number | null;
  aiAllExternal: number | null;
  localShare: number;
  leads: number | null;
  leadGrowthMonthly: number;
  considerResidual: boolean;
  privacyStrict: boolean;
  maxMonths?: number;
}

export function archCost(id: ArchId, cfg: ArchConfig, ctx: ComparisonContext): ArchResult {
  const maxM = ctx.maxMonths ?? 60;
  const hw = cfg.useHardware ? hardwareCosts(ctx.hardware, { optionId: cfg.hardwareId, quantity: cfg.hardwareQty, leads: ctx.leads }) : null;
  const cloud = cloudTotal(ctx.cloudItems, ctx.fx, cfg.cloudItemIds, { excludeAi: true });
  const ai = cfg.aiRouting === 'allExternal' ? ctx.aiAllExternal : ctx.aiAsConfigured;
  const capex = hw?.capex ?? 0;
  const hardwareOpex = hw?.opexMonthly ?? 0;
  const unknown = ai === null || cloud.unknown;
  const g = ctx.leadGrowthMonthly;

  const series: number[] = [capex];
  let cum = capex;
  let extraUnits = 0;
  const unitCost = hw ? hw.unitPrice / Math.max(1, hw.option.units) : 0;
  const unitOpex = hw ? hw.opexMonthly / Math.max(1, hw.units) : 0;
  for (let m = 1; m <= maxM; m++) {
    const growth = Math.pow(1 + g, m - 1);
    // Local capacity: if leads outgrow the estimated capacity, another unit is bought.
    if (hw && ctx.leads !== null) {
      const needed = Math.ceil((ctx.leads * growth) / ctx.hardware.capacityLeadsPerUnit);
      while (hw.units + extraUnits < needed) {
        extraUnits++;
        cum += unitCost;
      }
    }
    const replacement = hw && hw.replacementsBy(m) > hw.replacementsBy(m - 1) ? hw.devicesCost + hw.storageUpgrade + extraUnits * unitCost : 0;
    cum += hardwareOpex + extraUnits * unitOpex + cloud.total + (ai ?? 0) * growth + replacement;
    series.push(cum);
  }
  if (hw && ctx.considerResidual) {
    for (let m = 1; m <= maxM; m++) series[m] -= hw.residualAt(m);
  }
  const at = Object.fromEntries(HORIZONS.map((h) => [h, series[Math.min(h, maxM)]]));

  const flags: ArchFlag[] = [];
  if (hw && cfg.aiRouting === 'asConfigured' && ctx.localShare > 0 && hw.option.memoryGB < 24)
    flags.push({ code: 'memory', severity: 'warning', text: lt(`Memoria de ${hw.option.memoryGB} GB: insuficiente para procesar localmente el ${Math.round(ctx.localShare * 100)}% de las solicitudes con calidad comparable.`, `${hw.option.memoryGB} GB memory: not enough to process ${Math.round(ctx.localShare * 100)}% of requests locally at comparable quality.`) });
  if (hw && hw.units === 1)
    flags.push({ code: 'single', severity: 'warning', text: lt('Un solo equipo: sin redundancia de hardware (punto único de falla).', 'Single machine: no hardware redundancy (single point of failure).') });
  if (hw && !cfg.cloudItemIds.some((i) => ctx.cloudItems.find((c) => c.id === i)?.kind === 'storage'))
    flags.push({ code: 'backup', severity: 'warning', text: lt('Sin respaldo fuera del sitio.', 'No off-site backup.') });
  if (hw && ctx.leads !== null && ctx.leads > hw.capacityLeads)
    flags.push({ code: 'capacity', severity: 'warning', text: lt('El volumen supera la capacidad estimada; se agregan equipos en la proyección.', 'Volume exceeds estimated capacity; units are added in the projection.') });
  if (!hw && cfg.aiRouting === 'allExternal' && ctx.privacyStrict)
    flags.push({ code: 'privacy', severity: 'warning', text: lt('Todo el procesamiento de IA es externo: requiere anonimización por los requisitos de privacidad.', 'All AI processing is external: requires anonymization given privacy requirements.') });
  if (hw)
    flags.push({ code: 'internet', severity: 'info', text: lt('Sigue dependiendo de internet para WhatsApp, el CRM y las APIs externas.', 'Still depends on the internet for WhatsApp, the CRM and external APIs.') });
  if (!hw)
    flags.push({ code: 'provider', severity: 'info', text: lt('Disponibilidad sujeta al proveedor y a la conexión.', 'Availability subject to provider and connectivity.') });

  return {
    id,
    hardware: hw,
    capex,
    hardwareOpex,
    cloudMonthly: cloud.total,
    aiMonthly: ai,
    monthly: ai === null ? null : hardwareOpex + cloud.total + ai,
    series,
    at,
    flags,
    unknown,
  };
}

/** First month where A becomes ≤ B after being above it (or vice versa). null if lines never cross. */
export function crossover(a: number[], b: number[]): number | null {
  const sign = (m: number) => Math.sign(a[m] - b[m]);
  const s0 = sign(0);
  for (let m = 1; m < Math.min(a.length, b.length); m++) {
    const s = sign(m);
    if (s !== 0 && s !== s0 && s0 !== 0) return m;
    if (s0 === 0 && s !== 0) return null;
  }
  return null;
}
