// Report model: the formatted content shared by the executive summary (section 15),
// the PDF proposal and the printable version, so all three always say the same thing.
import { AGENT_BY_ID } from '@/config/agents';
import { FIELD_BY_ID } from '@/config/assessment';
import { DISCLAIMERS } from '@/config/disclaimers';
import { CATEGORY_LABEL, MODULES, TIER_BY_ID, TIER_DEFS, tierIndex, type Tier } from '@/config/modules';
import { PHASES } from '@/config/roadmap';
import { STATUS_META } from '@/components/common/Status';
import { str } from '@/engine/assessment';
import type { Derived } from '@/engine/derive';
import { detectOpportunities } from '@/engine/opportunities';
import { LINE_CATEGORY_LABEL, moduleSetup, type Billing } from '@/engine/proposal';
import { formatDate, formatMoney, formatMonths, formatNumber, formatPercent, type FormatContext } from '@/lib/format';
import type { Session } from '@/state/schema';
import { clientName, collectAssumptions, formatTracked, type Assumption } from './data';

export const SCENARIO_NAMES = {
  es: { none: 'Sin incremento', conservative: 'Conservador', moderate: 'Moderado', optimistic: 'Optimista', funnel: 'Embudo por etapa' },
  en: { none: 'No increase', conservative: 'Conservative', moderate: 'Moderate', optimistic: 'Optimistic', funnel: 'Stage funnel' },
} as const;

export const BILLING_LABEL = {
  es: { ours: 'Facturado por el proveedor', included: 'Incluido en la mensualidad', thirdParty: 'Pago directo a terceros' },
  en: { ours: 'Billed by the provider', included: 'Included in the monthly fee', thirdParty: 'Paid directly to third parties' },
} as const;

export const INFRA_LABEL = {
  es: { local: 'Local (servidor privado)', cloud: 'Nube', hybrid: 'Híbrida (local + servicios externos)' },
  en: { local: 'Local (private server)', cloud: 'Cloud', hybrid: 'Hybrid (local + external services)' },
} as const;

export interface ClosingAnswer {
  available: boolean;
  missing: string[];
  investment: number | null;
  contribution: number | null;
  exact: number | null;
  whole: number | null;
  monthly: number | null;
  horizonDeals: number | null;
  horizon: number;
  moderateProjected: number | null;
  austereDeals: number | null;
  costSourceLabel: string;
}

export function closingAnswer(s: Session, d: Derived, lang: 'es' | 'en'): ClosingAnswer {
  const es = lang === 'es';
  const H = s.financial.horizonMonths;
  const missing = d.financial.missing.map((id) => FIELD_BY_ID[id]?.label[lang] ?? id);
  const contribution = d.unit?.contributionPerOp ?? null;
  const investment = d.financial.costBasis.investment;
  const costSourceLabel =
    d.financial.costBasis.source === 'manual' ? (es ? 'Captura manual en el simulador financiero' : 'Manual input in the financial simulator') : es ? 'Propuesta configurada' : 'Configured proposal';
  if (!contribution || contribution <= 0 || missing.length) {
    return { available: false, missing, investment, contribution, exact: null, whole: null, monthly: null, horizonDeals: null, horizon: H, moderateProjected: null, austereDeals: null, costSourceLabel };
  }
  const exact = investment / contribution;
  const whole = Math.max(0, Math.ceil(exact - 1e-9));
  const monthly = Math.max(0, d.financial.costBasis.monthly - d.financial.savingsMonthly) / contribution;
  const p = d.financial.active?.projection;
  const horizonDeals = p ? (investment + p.totalOperatingCost - p.totalSavings) / contribution : (investment + H * (d.financial.costBasis.monthly - d.financial.savingsMonthly)) / contribution;
  const mod = d.financial.scenarios.find((x) => x.id === 'moderate');
  return {
    available: true,
    missing,
    investment,
    contribution,
    exact,
    whole,
    monthly,
    horizonDeals: Math.max(0, horizonDeals),
    horizon: H,
    moderateProjected: mod ? mod.projection.totalAdditionalSales : null,
    austereDeals: d.proposal.ladder[0]?.dealsToRecoverSetup ?? null,
    costSourceLabel,
  };
}

export function tierLabel(s: Session, d: Derived, lang: 'es' | 'en') {
  const es = lang === 'es';
  if (s.proposal.tier !== 'custom') return TIER_BY_ID[s.proposal.tier].name[lang];
  const sel = d.proposal.selection;
  const base = sel.base ? TIER_BY_ID[sel.base].name[lang] : es ? 'sin nivel base' : 'no base tier';
  return es ? `Personalizada (${base} + ${sel.extras.length} módulos)` : `Custom (${base} + ${sel.extras.length} modules)`;
}

export function infraLines(s: Session, d: Derived, lang: 'es' | 'en') {
  const es = lang === 'es';
  const arch = d.arch[s.infraMode];
  const out: string[] = [];
  if (arch.hardware) {
    const hw = arch.hardware;
    const qty = Math.round(hw.units / hw.option.units);
    out.push(`${hw.option.label}${qty > 1 ? ` × ${qty}` : ''} (${hw.option.memoryGB} GB)`);
  }
  const ids = s.comparison[s.infraMode].cloudItemIds;
  for (const id of ids) {
    const it = s.cloud.items.find((c) => c.id === id);
    if (it && !it.linkedToAi) out.push(it.label[lang]);
  }
  const ai = d.ai.forInfra;
  if (ai) out.push(es ? `IA: ${formatPercent(ai.localShare, lang, 0)} local · ${formatPercent(ai.externalShare, lang, 0)} mediante APIs` : `AI: ${formatPercent(ai.localShare, lang, 0)} local · ${formatPercent(ai.externalShare, lang, 0)} via APIs`);
  return out;
}

export function nextSteps(s: Session, d: Derived, lang: 'es' | 'en'): string[] {
  const es = lang === 'es';
  const pending = d.completeness.criticalPending.length;
  const crm = str(s.assessment, 'crmName');
  const steps: string[] = [];
  if (pending > 0) steps.push(es ? `Confirmar la información pendiente (${pending} variables críticas).` : `Confirm pending information (${pending} critical variables).`);
  steps.push(es ? `Revisión técnica del CRM${crm ? ` (${crm})` : ''}: API, webhooks y permisos.` : `Technical review of the CRM${crm ? ` (${crm})` : ''}: API, webhooks and permissions.`);
  steps.push(es ? 'Aprobar por escrito el alcance, el costo y las métricas del piloto (fase 0).' : 'Approve the pilot scope, cost and metrics in writing (phase 0).');
  steps.push(es ? 'Registrar la línea base de indicadores antes de iniciar.' : 'Record the KPI baseline before starting.');
  steps.push(es ? 'Construir el prototipo con infraestructura existente: no se compra hardware antes de la fase 3.' : 'Build the prototype on existing infrastructure: no hardware is bought before phase 3.');
  steps.push(es ? `Evaluar el piloto (${s.roadmap.pilotDays} días) y decidir continuar, ajustar o detener.` : `Evaluate the pilot (${s.roadmap.pilotDays} days) and decide to continue, adjust or stop.`);
  return steps;
}

/** Payment-schedule items that recur monthly (fees, installments, third-party services). */
export function isMonthlyItem(x: { recurring: boolean }) {
  return x.recurring;
}

export function phaseWeeks(s: Session, id: number) {
  const ph = s.roadmap.phases.find((p) => p.id === id);
  if (!ph) return 0;
  return id === 2 ? ph.weeks + s.roadmap.pilotDays / 7 : ph.weeks;
}

export interface Report {
  lang: 'es' | 'en';
  title: string;
  subtitle: string;
  client: string;
  date: string;
  version: string;
  currency: string;
  fxNote: string;
  preliminary: string;
  demoNote: string | null;
  validity: string;
  keyFigures: { label: string; value: string; sub?: string }[];
  closing: ClosingAnswer & { question: string; lines: string[] };
  completeness: string;
  diagnosis: { label: string; value: string; status: string }[];
  opportunities: { title: string; problem: string; opportunity: string; severity: string }[];
  solution: { tier: string; agents: string[]; architecture: string; infra: string[]; flags: string[] };
  ladder: { name: string; audience: string; setup: string; monthly: string; delta: string; agents: string; timeline: string; infra: string; includes: string[]; excludes: string[]; deals: string; selected: boolean }[];
  breakdown: { category: string; oneTime: string; monthly: string }[];
  lines: { label: string; category: string; billing: string; oneTime: string; monthly: string }[];
  totals: { label: string; value: string; strong?: boolean }[];
  schedule: { label: string; when: string; amount: string; kind: string }[];
  scenarios: { columns: string[]; rows: string[][]; model: string };
  breakEven: string;
  payback: string;
  phases: { name: string; weeks: string; budget: string; scope: string[]; approval: string[]; purchases: boolean }[];
  assumptions: Assumption[];
  pending: string[];
  nextSteps: string[];
  disclaimers: string[];
}

export function buildReport(s: Session, d: Derived, ctx: FormatContext): Report {
  const lang = ctx.lang;
  const es = lang === 'es';
  const m = (v: number | null | undefined, o?: Parameters<typeof formatMoney>[2]) => formatMoney(v, ctx, o);
  /** Money without the currency code, for dense tables whose header states the currency. */
  const mc = (v: number | null | undefined) => formatMoney(v, ctx, { code: false });
  const n = (v: number | null | undefined, dec = 0) => formatNumber(v, lang, dec);
  const p = (v: number | null | undefined, dec = 1) => formatPercent(v, lang, dec);
  const P = d.proposal;
  const names = SCENARIO_NAMES[lang];
  const bill = BILLING_LABEL[lang];
  const perMonth = es ? '/mes' : '/mo';

  // Closing question
  const c = closingAnswer(s, d, lang);
  const closingLines: string[] = [];
  if (c.available) {
    closingLines.push(
      es
        ? `${m(c.investment)} de inversión inicial ÷ ${m(c.contribution)} de contribución por operación = ${n(c.exact, 2)} operaciones (${c.whole} operaciones completas).`
        : `${m(c.investment)} initial investment ÷ ${m(c.contribution)} contribution per deal = ${n(c.exact, 2)} deals (${c.whole} whole deals).`,
    );
    closingLines.push(
      es
        ? `Además, ${n(c.monthly, 2)} operaciones adicionales al mes cubren el costo mensual del sistema (neto de ahorros).`
        : `In addition, ${n(c.monthly, 2)} additional deals per month cover the system's monthly cost (net of savings).`,
    );
    closingLines.push(
      es
        ? `En ${c.horizon} meses: ${n(c.horizonDeals, 1)} operaciones adicionales cubren implementación y operación.`
        : `Over ${c.horizon} months: ${n(c.horizonDeals, 1)} additional deals cover implementation and operation.`,
    );
    if (c.austereDeals !== null)
      closingLines.push(
        es
          ? `La versión austera (${m(P.ladder[0].setup)}) se paga con ${n(c.austereDeals, 2)} operaciones adicionales (sin hardware ni consumos).`
          : `The austere version (${m(P.ladder[0].setup)}) is paid back by ${n(c.austereDeals, 2)} additional deals (excluding hardware and consumption).`,
      );
  }

  const diagIds = ['branches', 'advisors', 'monthlyLeads', 'leadToSaleRate', 'monthlySales', 'avgPrice', 'commissionPct', 'contributionMarginPct', 'firstResponseMinutes', 'salesCycleDays', 'crmName', 'crmApi'];
  const diagnosis = diagIds.map((id) => ({
    label: FIELD_BY_ID[id].label[lang],
    value: formatTracked(s.assessment[id], id, ctx),
    status: STATUS_META[s.assessment[id]?.status ?? 'pending'].short[lang],
  }));

  const opportunities = detectOpportunities(s.assessment)
    .slice(0, 6)
    .map((o) => ({ title: o.title[lang], problem: o.problem[lang], opportunity: o.opportunity[lang], severity: es ? { high: 'Alta', medium: 'Media', low: 'Baja' }[o.severity] : { high: 'High', medium: 'Medium', low: 'Low' }[o.severity] }));

  const arch = d.arch[s.infraMode];
  const solution = {
    tier: tierLabel(s, d, lang),
    agents: d.enabledAgents.map((id) => AGENT_BY_ID[id].name[lang]),
    architecture: INFRA_LABEL[lang][s.infraMode],
    infra: infraLines(s, d, lang),
    flags: arch.flags.filter((f) => f.severity === 'warning').map((f) => f.text[lang]),
  };

  const selectedTier: Tier | null = s.proposal.tier === 'custom' ? d.proposal.selection.base : s.proposal.tier;
  const ladder = P.ladder.map((r, i) => {
    const def = TIER_DEFS[i];
    const prev = i > 0 ? TIER_BY_ID[TIER_DEFS[i - 1].id].name[lang] : null;
    return {
      name: def.name[lang],
      audience: def.audience[lang],
      setup: mc(r.setup),
      monthly: `${mc(r.monthly)}${perMonth}`,
      delta: i === 0 ? (es ? 'Punto de partida' : 'Starting point') : `+${mc(r.deltaSetup)} · +${mc(r.deltaMonthly)}${perMonth}`,
      agents: String(r.agentCount),
      timeline: def.timeline[lang],
      infra: def.infra[lang],
      includes: [...(prev ? [es ? `Todo lo de ${prev}, más:` : `Everything in ${prev}, plus:`] : []), ...r.added.map((x) => x.name[lang])],
      excludes: r.excludes.map((x) => x[lang]),
      deals: r.dealsToRecoverSetup === null ? '—' : n(r.dealsToRecoverSetup, 2),
      selected: selectedTier === def.id,
    };
  });

  const breakdown = P.byCategory
    .filter((b) => b.setup > 0 || b.monthly > 0)
    .map((b) => ({ category: LINE_CATEGORY_LABEL[b.category][lang], oneTime: b.setup ? m(b.setup) : '—', monthly: b.monthly ? m(b.monthly) : '—' }));
  if (P.discount > 0) breakdown.push({ category: es ? 'Descuento comercial' : 'Commercial discount', oneTime: m(-P.discount), monthly: '—' });
  breakdown.push({ category: es ? `IVA (${p(s.proposal.taxRate, 0)}) sobre cargos del proveedor` : `VAT (${p(s.proposal.taxRate, 0)}) on provider charges`, oneTime: m(P.taxOneTime), monthly: m(P.taxMonthly) });

  const catOf = (id: string, fallback: string) => {
    const mod = MODULES.find((x) => x.id === id);
    return mod ? CATEGORY_LABEL[mod.category][lang] : fallback;
  };
  const lines = P.lines.map((l) => ({
    label: l.label[lang],
    category: catOf(l.id, LINE_CATEGORY_LABEL[l.category][lang]),
    billing: bill[l.billing as Billing],
    oneTime: l.setup ? m(l.setup) : '—',
    monthly: l.monthly ? m(l.monthly) : '—',
  }));

  const totals = [
    { label: es ? 'Implementación (proveedor, sin IVA)' : 'Implementation (provider, before VAT)', value: m(P.oneTimeOurs), strong: true },
    { label: es ? 'Mensualidad (proveedor, sin IVA)' : 'Monthly fee (provider, before VAT)', value: `${m(P.monthlyOurs)}${perMonth}`, strong: true },
    { label: es ? 'Compras únicas a terceros (hardware)' : 'One-time third-party purchases (hardware)', value: m(P.oneTimeThirdParty) },
    { label: es ? 'Servicios mensuales pagados a terceros' : 'Monthly services paid to third parties', value: `${m(P.monthlyThirdParty)}${perMonth}` },
    { label: es ? 'Implementación con IVA' : 'Implementation incl. VAT', value: m(P.totalOneTimeWithTax) },
    { label: es ? 'Mensualidad con IVA' : 'Monthly fee incl. VAT', value: `${m(P.totalMonthlyWithTax)}${perMonth}` },
    { label: es ? 'Costo para el cliente usado en el ROI (inversión inicial)' : 'Client cost used in ROI (initial investment)', value: m(P.clientInvestment) },
    { label: es ? 'Costo para el cliente usado en el ROI (mensual)' : 'Client cost used in ROI (monthly)', value: `${m(P.clientMonthly)}${perMonth}` },
  ];
  if (P.financingCost > 0) totals.splice(4, 0, { label: es ? 'Costo de financiamiento (licenciamiento)' : 'Financing cost (licensing)', value: m(P.financingCost) });

  const kindLabel = es ? { oneTime: 'Único', monthly: 'Mensual', thirdParty: 'Tercero' } : { oneTime: 'One-time', monthly: 'Monthly', thirdParty: 'Third party' };
  const schedule = P.schedule.map((x) => ({ label: x.label[lang], when: x.when[lang], amount: `${m(x.amount)}${isMonthlyItem(x) ? perMonth : ''}`, kind: kindLabel[x.kind] }));

  // Scenarios
  const sc = d.financial.funnelScenario ? [...d.financial.scenarios, d.financial.funnelScenario] : d.financial.scenarios;
  const H = s.financial.horizonMonths;
  const scenarios = {
    columns: [es ? 'Indicador' : 'Metric', ...sc.map((x) => names[x.id as keyof typeof names])],
    rows: [
      [es ? 'Incremento relativo de ventas' : 'Relative sales increase', ...sc.map((x) => p(x.uplift, 0))],
      [es ? 'Ventas adicionales / mes (promedio)' : 'Additional sales / month (avg)', ...sc.map((x) => n(x.projection.steady.additionalSales, 2))],
      [es ? 'Contribución adicional / mes' : 'Additional contribution / month', ...sc.map((x) => mc(x.projection.steady.additionalContribution))],
      [es ? 'Beneficio incremental / mes' : 'Incremental benefit / month', ...sc.map((x) => mc(x.projection.steady.monthlyBenefit))],
      [es ? `Beneficio acumulado (${H} meses)` : `Cumulative benefit (${H} months)`, ...sc.map((x) => mc(x.projection.cumulativeBenefit))],
      [`ROI (${H} ${es ? 'meses' : 'months'})`, ...sc.map((x) => (x.projection.roiPct === null ? '—' : p(x.projection.roiPct / 100)))],
      [es ? 'Recuperación de la inversión' : 'Payback', ...sc.map((x) => (x.projection.paybackMonths === null ? (es ? 'No en el horizonte' : 'Not within horizon') : formatMonths(x.projection.paybackMonths, lang)))],
    ],
    model: s.financial.advancedEnabled
      ? es
        ? `Modelo avanzado: desarrollo ${s.financial.advanced.devMonths} m, piloto ${s.financial.advanced.pilotMonths} m, adopción gradual y retraso de cierre de ${s.financial.advanced.closingLagMonths} m.`
        : `Advanced model: development ${s.financial.advanced.devMonths} m, pilot ${s.financial.advanced.pilotMonths} m, gradual adoption and ${s.financial.advanced.closingLagMonths} m closing lag.`
      : es
        ? 'Modelo simplificado: operación estable desde el primer mes (sin retrasos de desarrollo, piloto ni cierre).'
        : 'Simplified model: steady operation from month one (no development, pilot or closing delays).',
  };
  if (d.financial.funnelScenario)
    scenarios.model += es ? ' La columna "Embudo por etapa" es un método alternativo; no se suma a los demás.' : ' The "Stage funnel" column is an alternative method; it is not added to the others.';

  const active = d.financial.active;
  const be = active?.projection.steady.breakEvenAdditionalSales ?? null;
  const breakEven =
    be === null
      ? '—'
      : es
        ? `${n(be, 2)} operaciones adicionales al mes cubren el costo mensual del sistema.`
        : `${n(be, 2)} additional deals per month cover the system's monthly cost.`;
  const payback =
    !active
      ? '—'
      : active.projection.paybackMonths === null
        ? es
          ? `No se recupera dentro de ${H} meses en el escenario ${names[active.id as keyof typeof names].toLowerCase()}.`
          : `Not recovered within ${H} months in the ${names[active.id as keyof typeof names].toLowerCase()} scenario.`
        : es
          ? `${formatMonths(active.projection.paybackMonths, lang)} en el escenario ${names[active.id as keyof typeof names].toLowerCase()}.`
          : `${formatMonths(active.projection.paybackMonths, lang)} in the ${names[active.id as keyof typeof names].toLowerCase()} scenario.`;

  const phases = s.roadmap.phases
    .filter((ph) => ph.enabled)
    .map((ph) => {
      const def = PHASES.find((x) => x.id === ph.id)!;
      return {
        name: `${es ? 'Fase' : 'Phase'} ${ph.id} · ${def.name[lang]}`,
        weeks: `${n(phaseWeeks(s, ph.id), 0)} ${es ? 'sem.' : 'wk'}`,
        budget: m(P.phaseBudgets[ph.id] ?? 0),
        scope: ph.scope.map((x) => x[lang]),
        approval: ph.approval.map((x) => x[lang]),
        purchases: def.allowsPurchases,
      };
    });

  const c0 = d.completeness;
  const keyFigures = [
    { label: es ? 'Implementación' : 'Implementation', value: m(P.oneTimeOurs), sub: es ? 'sin IVA ni hardware' : 'before VAT and hardware' },
    { label: es ? 'Mensualidad' : 'Monthly fee', value: `${m(P.monthlyOurs)}${perMonth}`, sub: es ? 'sin IVA' : 'before VAT' },
    { label: es ? 'Versión más austera' : 'Most austere version', value: m(P.ladder[0].setup), sub: `+ ${m(P.ladder[0].monthly)}${perMonth}` },
    {
      label: es ? 'Operaciones para pagar la implementación' : 'Deals to pay for the implementation',
      value: c.available ? `${c.whole}` : '—',
      sub: c.available ? `${n(c.exact, 2)} ${es ? 'exactas' : 'exact'}` : es ? 'faltan datos' : 'data missing',
    },
  ];

  return {
    lang,
    title: es ? 'Propuesta comercial' : 'Commercial proposal',
    subtitle: es ? 'Real Estate Intelligence · infraestructura multiagente de IA conectada al CRM' : 'Real Estate Intelligence · multi-agent AI infrastructure connected to the CRM',
    client: clientName(s) ?? (es ? 'Cliente por confirmar' : 'Client to be confirmed'),
    date: formatDate(new Date().toISOString(), lang, { dateStyle: 'long' }),
    version: s.meta.proposalVersion,
    currency: s.meta.currency,
    fxNote: s.meta.currency === 'USD' || s.meta.fx.isReal ? `${n(s.meta.fx.rate, 2)} MXN/USD${s.meta.fx.isReal ? ` (${s.meta.fx.source}${s.meta.fx.date ? `, ${s.meta.fx.date}` : ''})` : es ? ' (supuesto editable)' : ' (editable assumption)'}` : '',
    preliminary: es ? 'Propuesta preliminar hasta confirmar alcance. Montos antes de IVA, salvo indicación.' : 'Preliminary proposal until scope is confirmed. Amounts before VAT unless stated.',
    demoNote: s.meta.isDemo ? (es ? 'Escenario de demostración: valores hipotéticos que no describen al cliente.' : 'Demo scenario: hypothetical values that do not describe the client.') : null,
    validity: es ? `Vigencia: ${s.proposal.validityDays} días` : `Valid for ${s.proposal.validityDays} days`,
    keyFigures,
    closing: {
      ...c,
      question: es
        ? '¿Cuántas operaciones inmobiliarias adicionales necesita generar esta tecnología para pagar su propia implementación?'
        : 'How many additional real-estate deals does this technology need to generate to pay for its own implementation?',
      lines: closingLines,
    },
    completeness: es ? `${p(c0.pct, 0)} de la información recopilada · ${c0.byStatus.confirmed} confirmados, ${c0.byStatus.estimate} estimados, ${c0.byStatus.demo} de demostración, ${c0.byStatus.pending} pendientes` : `${p(c0.pct, 0)} of information collected · ${c0.byStatus.confirmed} confirmed, ${c0.byStatus.estimate} estimated, ${c0.byStatus.demo} demo, ${c0.byStatus.pending} pending`,
    diagnosis,
    opportunities,
    solution,
    ladder,
    breakdown,
    lines,
    totals,
    schedule,
    scenarios,
    breakEven,
    payback,
    phases,
    assumptions: collectAssumptions(s, d, ctx),
    pending: c0.criticalPending.map((f) => f.label[lang]),
    nextSteps: nextSteps(s, d, lang),
    disclaimers: DISCLAIMERS.map((x) => x[lang]),
  };
}

/** Sum of setups of modules up to (and including) a tier, honoring overrides. */
export function tierSetup(s: Session, tier: Tier) {
  return MODULES.filter((m) => tierIndex(m.tier) <= tierIndex(tier)).reduce((a, m) => a + moduleSetup(m, s.proposal), 0);
}
