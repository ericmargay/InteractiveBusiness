// Export Engine (data side): JSON configuration, CSV financial summary, collected assessment data,
// and the list of assumptions used by the summary, the PDF and the printable view.
import { FIELDS, GROUPS } from '@/config/assessment';
import { DISCLAIMERS } from '@/config/disclaimers';
import type { LText } from '@/config/types';
import { hasValue, num } from '@/engine/assessment';
import type { Derived } from '@/engine/derive';
import { formatMoney, formatNumber, formatPercent, type FormatContext, type Lang } from '@/lib/format';
import { downloadBlob, slugify } from '@/lib/utils';
import type { Session, Tracked } from '@/state/schema';
import { STATUS_META } from '@/components/common/Status';

export const APP_NAME = 'Real Estate Intelligence — Interactive Business Proposal';

export function clientName(s: Session) {
  const v = s.assessment.companyName?.value;
  return typeof v === 'string' && v.trim() ? v : null;
}

export function fileBase(s: Session) {
  const date = new Date().toISOString().slice(0, 10);
  return `propuesta-${slugify(clientName(s) ?? 'cliente')}-v${s.meta.proposalVersion}-${date}`;
}

export function formatTracked(t: Tracked | undefined, fieldId: string, ctx: FormatContext): string {
  if (!t || !hasValue(t)) return ctx.lang === 'es' ? 'Pendiente' : 'Pending';
  const f = FIELDS.find((x) => x.id === fieldId);
  const v = t.value;
  if (!f) return String(v);
  switch (f.kind) {
    case 'percent':
      return formatPercent(v as number, ctx.lang, 2);
    case 'currency':
      return formatMoney(v as number, ctx);
    case 'minutes':
      return `${formatNumber(v as number, ctx.lang)} min`;
    case 'hours':
      return `${formatNumber(v as number, ctx.lang)} h`;
    case 'days':
      return `${formatNumber(v as number, ctx.lang)} ${ctx.lang === 'es' ? 'días' : 'days'}`;
    case 'integer':
    case 'number':
      return formatNumber(v as number, ctx.lang, 2).replace(/[.,]00$/, '');
    case 'tri':
      return v === 'yes' ? (ctx.lang === 'es' ? 'Sí' : 'Yes') : v === 'no' ? 'No' : ctx.lang === 'es' ? 'No se sabe' : 'Unknown';
    case 'select':
    case 'multi': {
      const vals = Array.isArray(v) ? v : [v as string];
      return vals.map((x) => f.options?.find((o) => o.value === x)?.label[ctx.lang] ?? x).join(', ');
    }
    case 'channelMix':
      return Object.entries(v as Record<string, number>)
        .map(([k, x]) => `${k} ${formatPercent(x, ctx.lang, 0)}`)
        .join(' · ');
    default:
      return String(v);
  }
}

export interface Assumption {
  label: string;
  value: string;
  status: string;
}

/** Key assumptions behind the financial results, with their data status. */
export function collectAssumptions(s: Session, d: Derived, ctx: FormatContext): Assumption[] {
  const L = (x: LText) => x[ctx.lang];
  const st = (id: string) => STATUS_META[s.assessment[id]?.status ?? 'pending'][ctx.lang];
  const fieldRow = (id: string) => ({ label: L(FIELDS.find((f) => f.id === id)!.label), value: formatTracked(s.assessment[id], id, ctx), status: st(id) });
  const es = ctx.lang === 'es';
  const f = s.financial;
  const rows: Assumption[] = [
    fieldRow('monthlyLeads'),
    fieldRow('leadToSaleRate'),
    fieldRow('avgPrice'),
    fieldRow('commissionPct'),
    fieldRow('contributionMarginPct'),
    {
      label: es ? 'Inversión inicial considerada' : 'Initial investment considered',
      value: formatMoney(d.financial.costBasis.investment, ctx),
      status: f.costSource === 'manual' ? (es ? 'Captura manual' : 'Manual input') : es ? 'Desde la propuesta' : 'From proposal',
    },
    {
      label: es ? 'Costo mensual total del sistema' : 'Total monthly system cost',
      value: formatMoney(d.financial.costBasis.monthly, ctx),
      status: f.costSource === 'manual' ? (es ? 'Captura manual' : 'Manual input') : es ? 'Desde la propuesta' : 'From proposal',
    },
    {
      label: es ? 'Ahorro operativo efectivo mensual' : 'Effective monthly operating savings',
      value: formatMoney(d.financial.savingsMonthly, ctx),
      status: f.savingsSource === 'manual' ? (es ? 'Captura manual' : 'Manual input') : es ? 'Calculadora de ahorro' : 'Savings calculator',
    },
    {
      label: es ? 'Incrementos relativos de ventas (cons./mod./opt.)' : 'Relative sales increase (cons./mod./opt.)',
      value: [f.uplifts.conservative, f.uplifts.moderate, f.uplifts.optimistic].map((u) => formatPercent(u, ctx.lang, 0)).join(' / '),
      status: es ? 'Supuesto editable' : 'Editable assumption',
    },
    {
      label: es ? 'Modelo de proyección' : 'Projection model',
      value: f.advancedEnabled
        ? es
          ? `Avanzado: desarrollo ${f.advanced.devMonths} m, piloto ${f.advanced.pilotMonths} m, retraso de cierre ${f.advanced.closingLagMonths} m`
          : `Advanced: development ${f.advanced.devMonths} m, pilot ${f.advanced.pilotMonths} m, closing lag ${f.advanced.closingLagMonths} m`
        : es
          ? 'Simplificado: operación estable desde el primer mes'
          : 'Simplified: steady operation from month one',
      status: es ? 'Supuesto editable' : 'Editable assumption',
    },
    {
      label: es ? 'Tipo de cambio' : 'Exchange rate',
      value: `${formatNumber(s.meta.fx.rate, ctx.lang, 2)} MXN/USD`,
      status: s.meta.fx.isReal ? `${s.meta.fx.source} · ${s.meta.fx.date ?? ''}` : es ? 'Supuesto editable' : 'Editable assumption',
    },
  ];
  return rows;
}

function csvEscape(v: unknown) {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
const toCsv = (rows: unknown[][]) => '﻿' + rows.map((r) => r.map(csvEscape).join(',')).join('\n');

function metaRows(s: Session, lang: Lang): unknown[][] {
  const es = lang === 'es';
  return [
    [es ? 'Aplicación' : 'Application', APP_NAME],
    [es ? 'Cliente' : 'Client', clientName(s) ?? (es ? 'Pendiente' : 'Pending')],
    [es ? 'Fecha de exportación' : 'Export date', new Date().toISOString()],
    [es ? 'Versión de la propuesta' : 'Proposal version', s.meta.proposalVersion],
    [es ? 'Moneda' : 'Currency', s.meta.currency],
    [es ? 'Tipo de cambio MXN/USD' : 'FX MXN/USD', s.meta.fx.rate, s.meta.fx.isReal ? `${s.meta.fx.source} ${s.meta.fx.date ?? ''}` : es ? 'Supuesto editable' : 'Editable assumption'],
    [es ? 'Escenario de demostración' : 'Demo scenario', s.meta.isDemo ? (es ? 'Sí — valores hipotéticos' : 'Yes — hypothetical values') : 'No'],
    [],
  ];
}

/** Financial summary CSV: scenarios side by side (values in the selected display currency). */
export function exportFinancialCSV(s: Session, d: Derived, ctx: FormatContext) {
  const es = ctx.lang === 'es';
  const conv = (mxn: number | null | undefined) => (mxn === null || mxn === undefined ? '' : ctx.currency === 'USD' ? +(mxn / ctx.fxRate).toFixed(2) : Math.round(mxn));
  const sc = d.financial.scenarios;
  const names: Record<string, string> = es
    ? { none: 'Sin incremento', conservative: 'Conservador', moderate: 'Moderado', optimistic: 'Optimista', funnel: 'Embudo por etapa' }
    : { none: 'No increase', conservative: 'Conservative', moderate: 'Moderate', optimistic: 'Optimistic', funnel: 'Stage funnel' };
  const all = d.financial.funnelScenario ? [...sc, d.financial.funnelScenario] : sc;
  const rows: unknown[][] = [...metaRows(s, ctx.lang)];
  rows.push([es ? `Horizonte: ${s.financial.horizonMonths} meses` : `Horizon: ${s.financial.horizonMonths} months`, ...all.map((x) => names[x.id])]);
  const line = (label: string, f: (p: (typeof all)[number]) => unknown) => rows.push([label, ...all.map(f)]);
  line(es ? 'Incremento relativo de ventas (%)' : 'Relative sales increase (%)', (x) => +(x.uplift * 100).toFixed(2));
  line(es ? 'Ventas actuales / mes (promedio)' : 'Current sales / month (avg)', (x) => +x.projection.steady.currentSales.toFixed(2));
  line(es ? 'Ventas proyectadas / mes (promedio)' : 'Projected sales / month (avg)', (x) => +x.projection.steady.projectedSales.toFixed(2));
  line(es ? 'Ventas adicionales / mes' : 'Additional sales / month', (x) => +x.projection.steady.additionalSales.toFixed(2));
  line(es ? `Valor de inmuebles vendidos adicional / mes (${ctx.currency})` : `Additional property value sold / month (${ctx.currency})`, (x) => conv(x.projection.steady.additionalSales * (d.financial.base?.avgPrice ?? 0)));
  line(es ? `Comisiones adicionales / mes (${ctx.currency})` : `Additional commissions / month (${ctx.currency})`, (x) => conv(x.projection.steady.additionalCommissions));
  line(es ? `Contribución adicional / mes (${ctx.currency})` : `Additional contribution / month (${ctx.currency})`, (x) => conv(x.projection.steady.additionalContribution));
  line(es ? `Beneficio incremental / mes, estable (${ctx.currency})` : `Incremental benefit / month, steady (${ctx.currency})`, (x) => conv(x.projection.steady.monthlyBenefit));
  line(es ? `Inversión inicial (${ctx.currency})` : `Initial investment (${ctx.currency})`, (x) => conv(x.projection.totalInvestment));
  line(es ? `Costos operativos del periodo (${ctx.currency})` : `Operating costs in period (${ctx.currency})`, (x) => conv(x.projection.totalOperatingCost));
  line(es ? `Beneficio acumulado del periodo (${ctx.currency})` : `Cumulative benefit in period (${ctx.currency})`, (x) => conv(x.projection.cumulativeBenefit));
  line('ROI (%)', (x) => (x.projection.roiPct === null ? '' : +x.projection.roiPct.toFixed(1)));
  line(es ? 'Recuperación (meses)' : 'Payback (months)', (x) => (x.projection.paybackMonths === null ? (es ? 'No en el horizonte' : 'Not within horizon') : +x.projection.paybackMonths.toFixed(1)));
  line(es ? `VPN (${ctx.currency})` : `NPV (${ctx.currency})`, (x) => conv(x.projection.npv));
  line(es ? 'TIR anual (%)' : 'Annual IRR (%)', (x) => (x.projection.irrAnnual === null ? '' : +(x.projection.irrAnnual * 100).toFixed(1)));
  rows.push([]);
  rows.push([es ? 'Mes' : 'Month', es ? 'Flujo neto' : 'Net flow', es ? 'Acumulado' : 'Cumulative', es ? 'Escenario activo' : 'Active scenario']);
  for (const r of d.financial.active?.projection.rows ?? []) rows.push([r.month, conv(r.netFlow), conv(r.cumulative), names[d.financial.active!.id]]);
  rows.push([]);
  rows.push([es ? 'Advertencias' : 'Disclaimers']);
  for (const x of DISCLAIMERS) rows.push([x[ctx.lang]]);
  downloadBlob(toCsv(rows), `${fileBase(s)}-resumen-financiero.csv`, 'text/csv;charset=utf-8');
}

/** Data collected during the meeting (assessment), with status per field. */
export function exportAssessmentCSV(s: Session, ctx: FormatContext) {
  const es = ctx.lang === 'es';
  const rows: unknown[][] = [...metaRows(s, ctx.lang)];
  rows.push([es ? 'Grupo' : 'Group', es ? 'Campo' : 'Field', es ? 'Valor' : 'Value', es ? 'Estado' : 'Status', es ? 'Nota' : 'Note']);
  for (const f of FIELDS) {
    const t = s.assessment[f.id];
    rows.push([GROUPS.find((g) => g.id === f.group)!.label[ctx.lang], f.label[ctx.lang], formatTracked(t, f.id, ctx), STATUS_META[t?.status ?? 'pending'][ctx.lang], t?.note ?? '']);
  }
  rows.push([]);
  rows.push([es ? 'Sin datos personales de prospectos: solo información agregada de la empresa.' : 'No personal data of leads: company-level information only.']);
  downloadBlob(toCsv(rows), `${fileBase(s)}-datos-reunion.csv`, 'text/csv;charset=utf-8');
}

/** Full configuration as JSON (re-importable). */
export function buildJSON(s: Session, lang: Lang) {
  return {
    app: APP_NAME,
    format: 'rei-session',
    exportedAt: new Date().toISOString(),
    proposalVersion: s.meta.proposalVersion,
    currency: s.meta.currency,
    fx: s.meta.fx,
    disclaimers: DISCLAIMERS.map((d) => d[lang]),
    session: s,
  };
}
export function exportJSON(s: Session, lang: Lang) {
  downloadBlob(JSON.stringify(buildJSON(s, lang), null, 2), `${fileBase(s)}.json`, 'application/json');
}

export const leadsOf = (s: Session) => num(s.assessment, 'monthlyLeads');
