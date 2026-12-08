import * as React from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Calculator, PiggyBank } from 'lucide-react';
import { motion } from 'motion/react';
import { Detail, DetailsToggle, Note, Panel, PendingBlock, SectionHeader, SectionShell, Stat } from '@/components/common/Layout';
import { NumberField } from '@/components/common/NumberField';
import { SliderField } from '@/components/common/Fields';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { AXIS, Legend, ROLE, compactTick, makeTooltip } from '@/components/charts/theme';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Segmented } from '@/components/ui/segmented';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FIELD_BY_ID } from '@/config/assessment';
import { goTo } from '@/components/app/nav';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMode } from '@/state/hooks';
import { useApp } from '@/state/store';
import { AssessmentInput, KV, SCENARIO_NAMES, toneOf } from './shared';
import { SavingsCalculator } from './Savings';

export default function FinancialSection() {
  const { t } = useI18n();
  const mode = useMode();
  const [tab, setTab] = React.useState('sim');
  return (
    <SectionShell wide>
      <SectionHeader
        n={9}
        eyebrow={t('Simulador financiero', 'Financial simulator')}
        title={t('¿Cuánto vale una operación adicional?', 'What is one additional deal worth?')}
        subtitle={t(
          'Todos los supuestos son editables durante la reunión. Los resultados son estimaciones, no garantías; los valores de demostración no describen a su inmobiliaria.',
          'Every assumption is editable during the meeting. Results are estimates, not guarantees; demo values do not describe your agency.',
        )}
        actions={<DetailsToggle />}
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="sim">
            <Calculator /> {t('Rentabilidad', 'Profitability')}
          </TabsTrigger>
          <TabsTrigger value="savings">
            <PiggyBank /> {t('Ahorro operativo', 'Operating savings')}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="sim">
          <Simulator presentation={mode === 'presentation'} />
        </TabsContent>
        <TabsContent value="savings">
          <SavingsCalculator />
        </TabsContent>
      </Tabs>
    </SectionShell>
  );
}

function Simulator({ presentation }: { presentation: boolean }) {
  const { t, l } = useI18n();
  const d = useDerived();
  const f = d.financial;
  return (
    <div className="grid gap-5 xl:grid-cols-[400px_minmax(0,1fr)]">
      <div className={cn('flex flex-col gap-5', presentation && 'order-last xl:order-none')}>
        <Panel title={t('Variables comerciales', 'Sales variables')} description={t('Compartidas con el diagnóstico.', 'Shared with the assessment.')}>
          <div className="flex flex-col gap-5">
            <AssessmentInput id="avgPrice" kind="currency" />
            <AssessmentInput id="monthlyLeads" kind="integer" slider={{ min: 0, max: 3000, step: 10 }} />
            <AssessmentInput id="commissionPct" kind="percent" slider={{ min: 0, max: 0.1, step: 0.0025 }} />
            <AssessmentInput id="contributionMarginPct" kind="percent" slider={{ min: 0, max: 1, step: 0.01 }} />
            <AssessmentInput id="leadToSaleRate" kind="percent" slider={{ min: 0, max: 0.05, step: 0.0005 }} />
          </div>
        </Panel>
        <CostPanel />
        <UpliftPanel />
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        {f.missing.length > 0 ? (
          <PendingBlock missing={f.missing.map((id) => l(FIELD_BY_ID[id].label))} />
        ) : (
          <>
            <ActiveResults />
            <ScenarioTable />
            <CashflowChart />
            <Detail>
              <MoneyLadder />
            </Detail>
          </>
        )}
        <Note>
          {t(
            'Un incremento del 20% en ventas no es un 20% más de utilidad: la utilidad adicional depende de la comisión, del margen de contribución y del costo del sistema.',
            'A 20% increase in sales is not 20% more profit: additional profit depends on the commission, the contribution margin and the cost of the system.',
          )}
        </Note>
      </div>
    </div>
  );
}

function CostPanel() {
  const { t, money } = useI18n();
  const f = useApp((s) => s.session.financial);
  const mutate = useApp((s) => s.mutate);
  const d = useDerived();
  return (
    <Panel title={t('Costos del sistema', 'System costs')}>
      <div className="flex flex-col gap-4">
        <Segmented
          size="sm"
          value={f.costSource}
          onChange={(v) => mutate((s) => void (s.financial.costSource = v))}
          options={[
            { value: 'manual', label: t('Captura manual', 'Manual input') },
            { value: 'proposal', label: t('Desde la propuesta', 'From the proposal') },
          ]}
        />
        {f.costSource === 'manual' ? (
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-[12px] font-medium text-fg-muted">
              {t('Inversión inicial', 'Initial investment')}
              <NumberField size="sm" kind="currency" value={f.manualInvestment} min={0} onChange={(v) => v !== null && mutate((s) => void (s.financial.manualInvestment = v))} />
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] font-medium text-fg-muted">
              {t('Costo operativo mensual total', 'Total monthly operating cost')}
              <NumberField size="sm" kind="currency" value={f.manualMonthlyCost} min={0} onChange={(v) => v !== null && mutate((s) => void (s.financial.manualMonthlyCost = v))} />
            </label>
          </div>
        ) : (
          <div className="rounded-xl bg-surface-2 px-3.5 py-2.5 hairline">
            <KV k={t('Inversión inicial (implementación + hardware)', 'Initial investment (implementation + hardware)')} v={money(d.proposal.clientInvestment)} />
            <KV k={t('Costo mensual total (mensualidad + terceros)', 'Total monthly cost (fee + third parties)')} v={money(d.proposal.clientMonthly)} />
            <Button size="sm" variant="link" onClick={() => goTo('proposal')}>
              {t('Ajustar en el configurador comercial', 'Adjust in the commercial configurator')}
            </Button>
          </div>
        )}
        <div className="border-t border-border pt-4">
          <Segmented
            size="sm"
            value={f.savingsSource}
            onChange={(v) => mutate((s) => void (s.financial.savingsSource = v))}
            options={[
              { value: 'manual', label: t('Ahorro manual', 'Manual savings') },
              { value: 'calculator', label: t('Calculadora de ahorro', 'Savings calculator') },
            ]}
          />
          <div className="mt-3">
            {f.savingsSource === 'manual' ? (
              <label className="flex flex-col gap-1.5 text-[12px] font-medium text-fg-muted">
                {t('Ahorro administrativo mensual efectivo', 'Effective monthly admin savings')}
                <NumberField size="sm" kind="currency" value={f.manualMonthlySavings} min={0} onChange={(v) => v !== null && mutate((s) => void (s.financial.manualMonthlySavings = v))} />
              </label>
            ) : (
              <KV k={t('Ahorro efectivo usado en el ROI', 'Effective savings used in ROI')} v={money(d.financial.savingsMonthly)} />
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function UpliftPanel() {
  const { t, l, months } = useI18n();
  const f = useApp((s) => s.session.financial);
  const mutate = useApp((s) => s.mutate);
  const d = useDerived();
  const ids = ['conservative', 'moderate', 'optimistic'] as const;
  const accents = { conservative: ROLE.conservative, moderate: ROLE.moderate, optimistic: ROLE.optimistic };
  return (
    <Panel title={t('Incremento relativo de ventas', 'Relative sales increase')} description={t('Supuestos de escenario, no promesas.', 'Scenario assumptions, not promises.')}>
      <div className="flex flex-col gap-4">
        {ids.map((id) => (
          <SliderField
            key={id}
            label={l(SCENARIO_NAMES[id])}
            value={f.uplifts[id]}
            min={0}
            max={1}
            step={0.01}
            kind="percent"
            decimals={0}
            accent={accents[id]}
            onChange={(v) => mutate((s) => void (s.financial.uplifts[id] = v))}
          />
        ))}
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <span className="text-[12px] font-medium text-fg-muted">{t('Escenario activo', 'Active scenario')}</span>
          <Segmented
            size="sm"
            className="flex-wrap"
            value={f.activeScenario}
            onChange={(v) => mutate((s) => void (s.financial.activeScenario = v))}
            options={[
              ...(['none', 'conservative', 'moderate', 'optimistic'] as const).map((id) => ({ value: id, label: l(SCENARIO_NAMES[id]) })),
              ...(d.financial.funnelScenario ? [{ value: 'funnel' as const, label: l(SCENARIO_NAMES.funnel) }] : []),
            ]}
          />
        </div>
        <SliderField
          label={t('Horizonte de análisis', 'Analysis horizon')}
          value={f.horizonMonths}
          min={1}
          max={60}
          step={1}
          format={(v) => months(v, 0)}
          onChange={(v) => mutate((s) => void (s.financial.horizonMonths = Math.round(v)))}
        />
        <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 px-3 py-2 text-[12px] hairline">
          <span className="text-fg-muted">{f.advancedEnabled ? t('Modelo avanzado: con desarrollo, piloto y retrasos', 'Advanced model: with development, pilot and delays') : t('Modelo simplificado: operación estable desde el mes 1', 'Simplified model: steady from month 1')}</span>
          <Button size="sm" variant="link" onClick={() => goTo('roi')}>
            {t('Ajustar', 'Adjust')}
          </Button>
        </div>
      </div>
    </Panel>
  );
}

function ActiveResults() {
  const { t, l, money, num, pct, months, currency } = useI18n();
  const d = useDerived();
  const a = d.financial.active;
  if (!a) return null;
  const p = a.projection;
  const s = p.steady;
  const horizon = p.rows.length;
  return (
    <Card className="relative overflow-hidden p-6">
      <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full opacity-40 blur-3xl" style={{ background: 'var(--glow)' }} />
      <div className="relative flex flex-wrap items-center gap-2">
        <Badge tone="accent">{l(SCENARIO_NAMES[a.id])}</Badge>
        <Badge>{t(`+${num(a.uplift * 100, 0)}% ventas`, `+${num(a.uplift * 100, 0)}% sales`)}</Badge>
        {d.financial.advanced && <Badge tone="warning">{t('Modelo avanzado', 'Advanced model')}</Badge>}
        <Badge tone="outline">{t(`Montos en ${currency}`, `Amounts in ${currency}`)}</Badge>
        {d.financial.active?.id === 'funnel' && <Badge tone="outline">{t('Método alternativo: embudo por etapa', 'Alternative method: stage funnel')}</Badge>}
      </div>
      <div className="relative mt-5 grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-4">
        <Stat label={t('Ventas al mes sin IA', 'Monthly sales without AI')} value={num(s.currentSales, 1)} sub={t('promedio', 'average')} />
        <Stat label={t('Ventas al mes con IA', 'Monthly sales with AI')} value={num(s.projectedSales, 1)} sub={t('promedio estadístico', 'statistical average')} tone="accent" />
        <Stat label={t('Comisiones adicionales / mes', 'Additional commissions / mo')} value={money(s.additionalCommissions, { code: false })} sub={t('ingreso bruto adicional', 'additional gross income')} />
        <Stat label={t('Beneficio incremental / mes', 'Incremental benefit / mo')} value={money(s.monthlyBenefit, { sign: true, code: false })} tone={toneOf(s.monthlyBenefit)} sub={t('contribución + ahorro − costo', 'contribution + savings − cost')} />
        <Stat size="lg" label={t(`Beneficio neto a ${horizon} meses`, `Net benefit at ${horizon} months`)} value={money(p.cumulativeBenefit, { sign: true, code: false })} tone={toneOf(p.cumulativeBenefit)} sub={t('después de inversión y costos, antes de impuestos', 'after investment and costs, before taxes')} />
        <Stat size="lg" label={t(`ROI a ${horizon} meses`, `ROI at ${horizon} months`)} value={p.roiPct === null ? '—' : pct(p.roiPct / 100, 1, { sign: true })} tone={toneOf(p.roiPct)} />
        <Stat
          size="lg"
          label={t('Recuperación de la inversión', 'Investment payback')}
          value={p.paybackMonths === null ? t('Fuera del horizonte', 'Beyond horizon') : months(p.paybackMonths)}
          tone={p.paybackMonths === null ? 'warning' : undefined}
          sub={p.paybackMonthInteger ? t(`se cruza durante el mes ${p.paybackMonthInteger}`, `crossed during month ${p.paybackMonthInteger}`) : undefined}
        />
        <Stat
          size="lg"
          label={t('Ventas adicionales para cubrir el costo mensual', 'Additional sales to cover monthly cost')}
          value={s.breakEvenAdditionalSales === null ? '—' : num(s.breakEvenAdditionalSales, 2)}
          sub={t('punto de equilibrio operativo, por mes', 'operating break-even, per month')}
        />
      </div>
    </Card>
  );
}

function ScenarioTable() {
  const { t, l, money, num, pct, months } = useI18n();
  const d = useDerived();
  const f = useApp((s) => s.session.financial);
  const mutate = useApp((s) => s.mutate);
  const rows = [...d.financial.scenarios, ...(d.financial.funnelScenario ? [d.financial.funnelScenario] : [])];
  const H = f.horizonMonths;
  const metrics: { k: string; f: (p: (typeof rows)[number]['projection']) => React.ReactNode; tone?: (p: (typeof rows)[number]['projection']) => number | null }[] = [
    { k: t('Ventas adicionales / mes', 'Additional sales / mo'), f: (p) => num(p.steady.additionalSales, 2) },
    { k: t('Contribución adicional / mes', 'Additional contribution / mo'), f: (p) => money(p.steady.additionalContribution) },
    { k: t('Beneficio incremental / mes', 'Incremental benefit / mo'), f: (p) => money(p.steady.monthlyBenefit, { sign: true }), tone: (p) => p.steady.monthlyBenefit },
    { k: t(`Beneficio a ${H} meses`, `Benefit at ${H} months`), f: (p) => money(p.cumulativeBenefit, { sign: true }), tone: (p) => p.cumulativeBenefit },
    { k: t(`ROI a ${H} meses`, `ROI at ${H} months`), f: (p) => (p.roiPct === null ? '—' : pct(p.roiPct / 100, 1, { sign: true })), tone: (p) => p.roiPct },
    { k: t('Recuperación', 'Payback'), f: (p) => (p.paybackMonths === null ? t('No en el horizonte', 'Not within horizon') : months(p.paybackMonths)) },
  ];
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3 pt-5">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight">{t('Escenarios', 'Scenarios')}</h3>
          <p className="mt-0.5 text-[12.5px] text-fg-muted">
            {f.advancedEnabled
              ? t('Proyección avanzada: incluye desarrollo, piloto, adopción gradual y retraso de cierre.', 'Advanced projection: includes development, pilot, gradual adoption and closing lag.')
              : t('Escenario simplificado: operación estable desde el primer mes. Las proyecciones avanzadas reflejan los retrasos reales.', 'Simplified scenario: steady operation from month one. Advanced projections reflect real delays.')}
          </p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead>
            <tr className="border-y border-border bg-surface-2/50 text-[12px] text-fg-muted">
              <th className="px-5 py-2.5 text-left font-medium">{t('Indicador', 'Metric')}</th>
              {rows.map((r) => (
                <th key={r.id} className="whitespace-nowrap px-4 py-2.5 text-right font-medium">
                  <button
                    type="button"
                    onClick={() => mutate((s) => void (s.financial.activeScenario = r.id as typeof s.financial.activeScenario))}
                    className={cn('inline-flex flex-col items-end rounded-md px-1.5 py-0.5 hover:bg-surface-2', f.activeScenario === r.id && 'text-fg')}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block size-2 rounded-full" style={{ background: ROLE[r.id as keyof typeof ROLE] ?? ROLE.none }} />
                      {l(SCENARIO_NAMES[r.id])}
                    </span>
                    <span className="tabular text-[11px] text-fg-subtle">+{num(r.uplift * 100, r.id === 'funnel' ? 1 : 0)}%</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.k} className="border-b border-border last:border-0">
                <td className="px-5 py-2.5 text-fg-muted">{m.k}</td>
                {rows.map((r) => {
                  const tv = m.tone?.(r.projection);
                  return (
                    <td key={r.id} className={cn('tabular px-4 py-2.5 text-right', f.activeScenario === r.id && 'bg-accent-soft/40 font-medium', tv !== undefined && tv !== null && (tv >= 0 ? 'text-positive' : 'text-negative'))}>
                      {m.f(r.projection)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {d.financial.funnelScenario && (
        <div className="border-t border-border px-5 py-3 text-[12px] text-fg-muted">
          {t(
            '«Embudo por etapa» es un método alternativo de cálculo (tasas por etapa del embudo optimizado). No se suma a los otros escenarios.',
            '“Stage funnel” is an alternative calculation method (optimized funnel stage rates). It is never added to the other scenarios.',
          )}
        </div>
      )}
    </Card>
  );
}

function CashflowChart() {
  const { t, l, lang, money, toDisplay } = useI18n();
  const d = useDerived();
  const scen = d.financial.scenarios;
  const rows = scen[0]?.projection.rows ?? [];
  const data = [
    { month: 0, ...Object.fromEntries(scen.map((s) => [s.id, s.projection.month0])) },
    ...rows.map((r, i) => ({ month: r.month, ...Object.fromEntries(scen.map((s) => [s.id, s.projection.rows[i].cumulative])) })),
  ];
  const tip = makeTooltip({ title: (m) => t(`Mes ${m}`, `Month ${m}`), format: (v) => money(v), names: Object.fromEntries(scen.map((s) => [s.id, l(SCENARIO_NAMES[s.id])])) });
  const active = d.financial.active;
  return (
    <ChartFrame
      title={t('Flujo acumulado por escenario', 'Cumulative cash flow by scenario')}
      description={t('Desde la inversión inicial (mes 0). La línea discontinua es el punto de equilibrio.', 'From the initial investment (month 0). The dashed line is break-even.')}
      legend={<Legend items={scen.map((s) => ({ label: l(SCENARIO_NAMES[s.id]), color: ROLE[s.id as keyof typeof ROLE] }))} />}
      table={{
        columns: [t('Mes', 'Month'), ...scen.map((s) => l(SCENARIO_NAMES[s.id]))],
        rows: data.map((r) => [r.month, ...scen.map((s) => money((r as Record<string, number>)[s.id]))]),
      }}
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
          <defs>
            {scen.map((s) => (
              <linearGradient key={s.id} id={`g-${s.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={ROLE[s.id as keyof typeof ROLE]} stopOpacity={active?.id === s.id ? 0.22 : 0} />
                <stop offset="100%" stopColor={ROLE[s.id as keyof typeof ROLE]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" {...AXIS} tickFormatter={(m) => (m % 3 === 0 ? String(m) : '')} interval={0} />
          <YAxis {...AXIS} width={64} tickFormatter={(v) => compactTick(toDisplay(v), lang)} />
          <Tooltip content={tip} cursor={{ stroke: 'var(--border-strong)' }} />
          <ReferenceLine y={0} stroke="var(--fg-subtle)" strokeDasharray="5 5" />
          {scen.map((s) => (
            <Area
              key={s.id}
              type="monotone"
              dataKey={s.id}
              stroke={ROLE[s.id as keyof typeof ROLE]}
              strokeWidth={active?.id === s.id ? 2.5 : 1.5}
              strokeOpacity={active?.id === s.id || !active ? 1 : 0.55}
              fill={`url(#g-${s.id})`}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface)' }}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

/** Value chain: property value → commission → contribution → benefit (never mixed up). */
function MoneyLadder() {
  const { t, money } = useI18n();
  const d = useDerived();
  const a = d.financial.active;
  const base = d.financial.base;
  if (!a || !base) return null;
  const s = a.projection.steady;
  const steps = [
    { k: t('Valor de inmuebles vendidos adicionales / mes', 'Additional property value sold / mo'), v: s.propertyValueProjected - s.propertyValueCurrent, note: t('No es ingreso de la inmobiliaria', 'Not agency income') },
    { k: t('Comisiones generadas (ingreso bruto)', 'Commissions generated (gross income)'), v: s.additionalCommissions, note: `× ${(base.commissionRate * 100).toFixed(2)}%` },
    { k: t('Margen de contribución', 'Contribution margin'), v: s.additionalContribution, note: `× ${(base.contributionMargin * 100).toFixed(0)}%` },
    { k: t('Costos del sistema (mensual)', 'System costs (monthly)'), v: -base.monthlyOperatingCost, note: '' },
    { k: t('Ahorro efectivo', 'Effective savings'), v: base.monthlySavings, note: '' },
    { k: t('Beneficio incremental mensual', 'Monthly incremental benefit'), v: s.monthlyBenefit, note: t('antes de impuestos', 'before taxes') },
  ];
  const max = Math.max(...steps.map((x) => Math.abs(x.v)), 1);
  return (
    <Panel title={t('De la venta al beneficio', 'From sale to benefit')} description={t('Cada nivel es distinto: no se confunden valor de inmuebles, comisiones, margen y beneficio.', 'Each level is different: property value, commissions, margin and benefit are never mixed up.')}>
      <div className="flex flex-col gap-2.5">
        {steps.map((x, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[260px_minmax(0,1fr)_140px]">
            <div className="text-[13px] text-fg-muted">
              {x.k}
              {x.note && <span className="ml-1.5 text-[11px] text-fg-subtle">{x.note}</span>}
            </div>
            <div className="hidden h-2.5 overflow-hidden rounded-full bg-surface-2 md:block">
              <motion.div
                className="h-full rounded-full"
                style={{ background: x.v < 0 ? 'var(--negative)' : i === steps.length - 1 ? 'var(--positive)' : i === 0 ? 'var(--series-muted)' : 'var(--accent)' }}
                initial={false}
                animate={{ width: `${(Math.abs(x.v) / max) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <div className={cn('tabular text-right text-[13px] font-medium', i === steps.length - 1 && (x.v >= 0 ? 'text-positive' : 'text-negative'))}>{money(x.v, { sign: i >= 3 })}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
