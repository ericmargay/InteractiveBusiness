import * as React from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart,
} from 'recharts';
import { Detail, DetailsToggle, Note, PendingBlock, SectionHeader, SectionShell, Stat } from '@/components/common/Layout';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { AXIS, ChartTooltipBox, Legend, ROLE, SERIES, compactTick, makeTooltip } from '@/components/charts/theme';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Segmented } from '@/components/ui/segmented';
import { FIELD_BY_ID } from '@/config/assessment';
import { heatmap, sensitivityConversion } from '@/engine/financial';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMode } from '@/state/hooks';
import { useApp } from '@/state/store';
import { SCENARIO_NAMES, toneOf } from '../09-financial/shared';
import { AdvancedPanel } from './Advanced';

export default function RoiSection() {
  const { t, l } = useI18n();
  const d = useDerived();
  const f = useApp((s) => s.session.financial);
  const mutate = useApp((s) => s.mutate);
  const mode = useMode();
  const horizons = [6, 12, 24, 36, 60];
  return (
    <SectionShell wide>
      <SectionHeader
        n={10}
        eyebrow={t('Retorno de inversión', 'Return on investment')}
        title={t('Cuándo se recupera y cuánto deja', 'When it pays back and what it returns')}
        subtitle={t(
          'Flujo de efectivo, punto de recuperación y sensibilidad. Con el modelo avanzado, la proyección incluye el desarrollo, el piloto, la adopción gradual y el tiempo que tarda en cerrarse una operación.',
          'Cash flow, payback point and sensitivity. With the advanced model, the projection includes development, pilot, gradual adoption and the time it takes to close a deal.',
        )}
        actions={<DetailsToggle />}
      />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Segmented
          size="sm"
          aria-label={t('Escenario', 'Scenario')}
          value={f.activeScenario}
          onChange={(v) => mutate((s) => void (s.financial.activeScenario = v))}
          options={[
            ...(['none', 'conservative', 'moderate', 'optimistic'] as const).map((id) => ({ value: id, label: l(SCENARIO_NAMES[id]) })),
            ...(d.financial.funnelScenario ? [{ value: 'funnel' as const, label: l(SCENARIO_NAMES.funnel) }] : []),
          ]}
        />
        <Segmented
          size="sm"
          aria-label={t('Horizonte', 'Horizon')}
          value={String(horizons.includes(f.horizonMonths) ? f.horizonMonths : 0)}
          onChange={(v) => v !== '0' && mutate((s) => void (s.financial.horizonMonths = Number(v)))}
          options={[...horizons.map((h) => ({ value: String(h), label: `${h} ${t('m', 'mo')}` })), ...(horizons.includes(f.horizonMonths) ? [] : [{ value: '0', label: `${f.horizonMonths} ${t('m', 'mo')}` }])]}
        />
        <Segmented
          size="sm"
          aria-label={t('Modelo', 'Model')}
          value={f.advancedEnabled ? 'adv' : 'simple'}
          onChange={(v) => mutate((s) => void (s.financial.advancedEnabled = v === 'adv'))}
          options={[
            { value: 'simple', label: t('Simplificado', 'Simplified') },
            { value: 'adv', label: t('Avanzado (con retrasos)', 'Advanced (with delays)') },
          ]}
        />
      </div>
      {d.financial.missing.length > 0 || !d.financial.active ? (
        <PendingBlock missing={d.financial.missing.map((id) => l(FIELD_BY_ID[id].label))} />
      ) : (
        <div className="flex flex-col gap-5">
          <Headline />
          <div className="grid gap-5 lg:grid-cols-2">
            <CashflowPayback />
            <IncomeChart />
            <InflowsVsCosts />
            <ScenarioRoiBars />
          </div>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <ConversionSensitivity />
            <Heatmap />
          </div>
          {(mode === 'consulting' || f.advancedEnabled) && <AdvancedPanel />}
          <Detail>
            <MonthlyTable />
          </Detail>
          <Note>
            {t(
              'Los resultados no atribuyen automáticamente todo cambio comercial a la IA. La estacionalidad, la inversión publicitaria y el mercado también influyen; por eso el piloto mide contra una línea base.',
              'Results do not automatically attribute every sales change to AI. Seasonality, ad spend and the market also matter; that is why the pilot measures against a baseline.',
            )}
          </Note>
        </div>
      )}
    </SectionShell>
  );
}

function Headline() {
  const { t, l, money, pct, months, num, currency } = useI18n();
  const d = useDerived();
  const a = d.financial.active!;
  const p = a.projection;
  const adv = d.financial.advanced;
  const disc = useApp((s) => s.session.financial.advanced.discountRateAnnual);
  return (
    <Card className="relative overflow-hidden p-6">
      <div className="pointer-events-none absolute -left-20 -top-28 size-80 rounded-full opacity-40 blur-3xl" style={{ background: 'var(--glow)' }} />
      <div className="relative flex flex-wrap items-center gap-2">
        <Badge tone="accent">{l(SCENARIO_NAMES[a.id])}</Badge>
        <Badge>{t(`Horizonte: ${p.rows.length} meses`, `Horizon: ${p.rows.length} months`)}</Badge>
        <Badge tone={adv ? 'warning' : 'neutral'}>{adv ? t('Modelo avanzado', 'Advanced model') : t('Modelo simplificado', 'Simplified model')}</Badge>
        <Badge tone="outline">{t(`Montos en ${currency}, antes de impuestos`, `Amounts in ${currency}, before taxes`)}</Badge>
      </div>
      <div className="relative mt-5 grid grid-cols-2 gap-6 md:grid-cols-3 xl:grid-cols-6">
        <Stat size="lg" label="ROI" value={p.roiPct === null ? '—' : pct(p.roiPct / 100, 1, { sign: true })} tone={toneOf(p.roiPct)} sub={t('beneficio acumulado / (inversión + costos del periodo)', 'cumulative benefit / (investment + period costs)')} />
        <Stat size="lg" label={t('Recuperación', 'Payback')} value={p.paybackMonths === null ? t('No en el horizonte', 'Not within horizon') : months(p.paybackMonths)} tone={p.paybackMonths === null ? 'warning' : undefined} />
        <Stat size="lg" label={t('Beneficio acumulado', 'Cumulative benefit')} value={money(p.cumulativeBenefit, { sign: true, code: false })} tone={toneOf(p.cumulativeBenefit)} />
        <Stat size="lg" label={t('Valor presente neto', 'Net present value')} value={money(p.npv, { sign: true, code: false })} tone={toneOf(p.npv)} sub={adv ? t(`tasa de descuento ${pct(disc, 1)} anual`, `discount rate ${pct(disc, 1)} annual`) : t('sin descuento en el modelo simplificado', 'undiscounted in the simplified model')} />
        <Stat size="lg" label={t('TIR anual', 'Annual IRR')} value={p.irrAnnual === null ? t('No aplica', 'N/A') : p.irrAnnual > 100 ? '> 10,000%' : pct(p.irrAnnual, 0)} sub={p.irrAnnual === null ? t('Sin cambio de signo en los flujos', 'No sign change in cash flows') : t('equivalente anual de la TIR mensual', 'annualized monthly IRR')} />
        <Stat size="lg" label={t('Ventas adicionales en el periodo', 'Additional sales in period')} value={num(p.totalAdditionalSales, 1)} sub={t('promedio estadístico', 'statistical average')} />
      </div>
    </Card>
  );
}

const useMoneyTick = () => {
  const { lang, toDisplay } = useI18n();
  return (v: number) => compactTick(toDisplay(v), lang);
};

function CashflowPayback() {
  const { t, money } = useI18n();
  const d = useDerived();
  const p = d.financial.active!.projection;
  const tick = useMoneyTick();
  const data = [{ month: 0, net: p.month0, cumulative: p.month0 }, ...p.rows.map((r) => ({ month: r.month, net: r.netFlow, cumulative: r.cumulative }))];
  const tip = makeTooltip({ title: (m) => t(`Mes ${m}`, `Month ${m}`), format: (v) => money(v), names: { net: t('Flujo neto del mes', 'Monthly net flow'), cumulative: t('Flujo acumulado', 'Cumulative flow') } });
  return (
    <ChartFrame
      title={t('Flujo de efectivo y punto de recuperación', 'Cash flow and payback point')}
      description={p.paybackMonths === null ? t('Con estos supuestos la inversión no se recupera dentro del horizonte.', 'With these assumptions the investment is not recovered within the horizon.') : t('El punto marca el mes en que el flujo acumulado llega a cero.', 'The dot marks the month in which cumulative flow reaches zero.')}
      legend={<Legend items={[{ label: t('Flujo neto del mes', 'Monthly net flow'), color: SERIES.s1 }, { label: t('Flujo acumulado', 'Cumulative flow'), color: SERIES.s3 }]} />}
      table={{ columns: [t('Mes', 'Month'), t('Flujo neto', 'Net flow'), t('Acumulado', 'Cumulative')], rows: data.map((r) => [r.month, money(r.net), money(r.cumulative)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" {...AXIS} />
          <YAxis {...AXIS} width={64} tickFormatter={tick} />
          <Tooltip content={tip} cursor={{ fill: 'var(--surface-2)' }} />
          <ReferenceLine y={0} stroke="var(--fg-subtle)" strokeDasharray="5 5" />
          <Bar dataKey="net" radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false}>
            {data.map((r, i) => (
              <Cell key={i} fill={r.net >= 0 ? SERIES.s1 : SERIES.s8} fillOpacity={0.85} />
            ))}
          </Bar>
          <Line dataKey="cumulative" stroke={SERIES.s3} strokeWidth={2.5} dot={false} type="monotone" isAnimationActive={false} />
          {p.paybackMonths !== null && <ReferenceLine x={Math.ceil(p.paybackMonths)} stroke="var(--positive)" strokeDasharray="3 4" />}
          {p.paybackMonths !== null && <ReferenceDot x={Math.ceil(p.paybackMonths)} y={data[Math.ceil(p.paybackMonths)]?.cumulative ?? 0} r={6} fill="var(--positive)" stroke="var(--surface)" strokeWidth={2} />}
        </ComposedChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

function IncomeChart() {
  const { t, money } = useI18n();
  const d = useDerived();
  const a = d.financial.active!;
  const cpo = a.projection.steady.commissionPerOp;
  const tick = useMoneyTick();
  const data = a.projection.rows.map((r) => ({ month: r.month, current: r.baselineSales * cpo, projected: (r.baselineSales + r.additionalSales) * cpo }));
  const tip = makeTooltip({ title: (m) => t(`Mes ${m}`, `Month ${m}`), format: (v) => money(v), names: { current: t('Sin IA', 'Without AI'), projected: t('Con IA (proyección)', 'With AI (projection)') } });
  return (
    <ChartFrame
      title={t('Comisiones: actuales frente a proyectadas', 'Commissions: current vs projected')}
      description={t('Ingreso bruto de la inmobiliaria por comisiones, por mes.', 'Agency gross commission income per month.')}
      legend={<Legend items={[{ label: t('Sin IA', 'Without AI'), color: ROLE.current }, { label: t('Con IA (proyección)', 'With AI (projection)'), color: ROLE.projected }]} />}
      table={{ columns: [t('Mes', 'Month'), t('Sin IA', 'Without AI'), t('Con IA', 'With AI')], rows: data.map((r) => [r.month, money(r.current), money(r.projected)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="roi-proj" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={ROLE.projected} stopOpacity={0.25} />
              <stop offset="100%" stopColor={ROLE.projected} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" {...AXIS} />
          <YAxis {...AXIS} width={64} tickFormatter={tick} />
          <Tooltip content={tip} />
          <Area dataKey="projected" type="monotone" stroke={ROLE.projected} strokeWidth={2} fill="url(#roi-proj)" isAnimationActive={false} />
          <Area dataKey="current" type="monotone" stroke={ROLE.current} strokeWidth={2} fill="transparent" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

function InflowsVsCosts() {
  const { t, money } = useI18n();
  const d = useDerived();
  const p = d.financial.active!.projection;
  const tick = useMoneyTick();
  let cumIn = 0;
  let cumCost = p.totalInvestment;
  const data = [{ month: 0, inflows: 0, costs: cumCost }];
  for (const r of p.rows) {
    cumIn += r.additionalContribution + r.savings;
    cumCost += r.operatingCost;
    data.push({ month: r.month, inflows: cumIn, costs: cumCost });
  }
  const tip = makeTooltip({ title: (m) => t(`Mes ${m}`, `Month ${m}`), format: (v) => money(v), names: { inflows: t('Contribución + ahorro acumulados', 'Cumulative contribution + savings'), costs: t('Inversión + costos acumulados', 'Cumulative investment + costs') } });
  return (
    <ChartFrame
      title={t('Contribución incremental frente a costos acumulados', 'Incremental contribution vs cumulative costs')}
      description={t('Cuando la línea de contribución supera a la de costos, la inversión está recuperada.', 'When the contribution line passes the cost line, the investment is recovered.')}
      legend={<Legend items={[{ label: t('Contribución + ahorro', 'Contribution + savings'), color: SERIES.s1 }, { label: t('Inversión + costos', 'Investment + costs'), color: SERIES.s2 }]} />}
      table={{ columns: [t('Mes', 'Month'), t('Contribución + ahorro', 'Contribution + savings'), t('Inversión + costos', 'Investment + costs')], rows: data.map((r) => [r.month, money(r.inflows), money(r.costs)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" {...AXIS} />
          <YAxis {...AXIS} width={64} tickFormatter={tick} />
          <Tooltip content={tip} />
          <Line dataKey="inflows" stroke={SERIES.s1} strokeWidth={2.5} dot={false} isAnimationActive={false} />
          <Line dataKey="costs" stroke={SERIES.s2} strokeWidth={2.5} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

function ScenarioRoiBars() {
  const { t, l, pct, months } = useI18n();
  const d = useDerived();
  const all = [...d.financial.scenarios, ...(d.financial.funnelScenario ? [d.financial.funnelScenario] : [])];
  const data = all.map((s) => ({ id: s.id, name: l(SCENARIO_NAMES[s.id]), roi: s.projection.roiPct ?? 0, payback: s.projection.paybackMonths }));
  const active = useApp((s) => s.session.financial.activeScenario);
  return (
    <ChartFrame
      title={t('ROI por escenario', 'ROI by scenario')}
      description={t('Incluye el escenario sin incremento de ventas: ¿los ahorros por sí solos justifican la inversión?', 'Includes the no-increase scenario: do savings alone justify the investment?')}
      table={{ columns: [t('Escenario', 'Scenario'), 'ROI', t('Recuperación', 'Payback')], rows: data.map((r) => [r.name, pct(r.roi / 100, 1), months(r.payback)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, left: 4, bottom: 0 }}>
          <CartesianGrid horizontal={false} />
          <XAxis type="number" {...AXIS} tickFormatter={(v) => `${Math.round(v)}%`} />
          <YAxis type="category" dataKey="name" {...AXIS} width={110} />
          <ReferenceLine x={0} stroke="var(--fg-subtle)" />
          <Tooltip
            cursor={{ fill: 'var(--surface-2)' }}
            content={({ active: a, payload }) =>
              a && payload?.length ? (
                <ChartTooltipBox
                  title={String((payload[0].payload as { name: string }).name)}
                  rows={[
                    { name: 'ROI', value: pct(((payload[0].payload as { roi: number }).roi ?? 0) / 100, 1) },
                    { name: t('Recuperación', 'Payback'), value: months((payload[0].payload as { payback: number | null }).payback) },
                  ]}
                />
              ) : null
            }
          />
          <Bar dataKey="roi" radius={[4, 4, 4, 4]} maxBarSize={22} isAnimationActive={false}>
            {data.map((r) => (
              <Cell key={r.id} fill={ROLE[r.id as keyof typeof ROLE] ?? SERIES.muted} fillOpacity={r.id === active ? 1 : 0.55} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

function ConversionSensitivity() {
  const { t, pct } = useI18n();
  const d = useDerived();
  const base = d.financial.base!;
  const a = d.financial.active!;
  const rates = React.useMemo(() => Array.from({ length: 24 }, (_, i) => 0.0025 + i * 0.00125), []);
  const data = React.useMemo(
    () => sensitivityConversion({ ...base, conversionRate: a.id === 'funnel' ? (d.funnel.implied ?? base.conversionRate) : base.conversionRate, relativeUplift: a.uplift }, rates, d.financial.adv).map((r) => ({ conv: r.conversion * 100, roi: r.roiPct ?? 0 })),
    [base, a, rates, d.financial.adv, d.funnel.implied],
  );
  const cur = base.conversionRate * 100;
  return (
    <ChartFrame
      title={t('Sensibilidad del ROI a la conversión actual', 'ROI sensitivity to current conversion')}
      description={t('Mismo incremento relativo, distintas tasas de conversión de partida.', 'Same relative increase, different starting conversion rates.')}
      table={{ columns: [t('Conversión', 'Conversion'), 'ROI'], rows: data.map((r) => [`${r.conv.toFixed(2)}%`, pct(r.roi / 100, 1)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 22, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="conv" type="number" domain={['dataMin', 'dataMax']} {...AXIS} tickFormatter={(v) => `${Number(v).toFixed(1)}%`} />
          <YAxis {...AXIS} width={52} tickFormatter={(v) => `${Math.round(v)}%`} />
          <Tooltip content={makeTooltip({ title: (c) => t(`Conversión ${Number(c).toFixed(2)}%`, `Conversion ${Number(c).toFixed(2)}%`), format: (v) => pct(v / 100, 1), names: { roi: 'ROI' } })} />
          <ReferenceLine y={0} stroke="var(--fg-subtle)" strokeDasharray="5 5" />
          <ReferenceLine x={cur} stroke="var(--accent)" strokeDasharray="3 4" label={{ value: t('actual', 'current'), position: 'top', fill: 'var(--fg-muted)', fontSize: 11 }} />
          <Line dataKey="roi" stroke={SERIES.s1} strokeWidth={2.5} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

function Heatmap() {
  const { t, pct, money, num } = useI18n();
  const d = useDerived();
  const base = d.financial.base!;
  const a = d.financial.active!;
  const uplifts = React.useMemo(() => Array.from({ length: 13 }, (_, i) => i * 0.05), []);
  const costs = React.useMemo(() => {
    const c = base.monthlyOperatingCost || 18_000;
    const step = Math.max(1000, Math.round(c / 4 / 1000) * 1000);
    return Array.from({ length: 9 }, (_, i) => Math.max(0, c + (i - 4) * step)).reverse();
  }, [base.monthlyOperatingCost]);
  const grid = React.useMemo(() => heatmap({ ...base, relativeUplift: 0 }, uplifts, costs, d.financial.adv), [base, uplifts, costs, d.financial.adv]);
  const maxAbs = Math.max(50, ...grid.flat().map((c) => Math.abs(c.roiPct ?? 0)));
  const color = (v: number | null) => {
    if (v === null) return 'var(--surface-2)';
    const k = Math.min(1, Math.abs(v) / maxAbs);
    const p = Math.round(22 + k * 72);
    return v >= 0 ? `color-mix(in oklab, var(--series-1) ${p}%, var(--surface-3))` : `color-mix(in oklab, var(--series-8) ${p}%, var(--surface-3))`;
  };
  const [hover, setHover] = React.useState<{ r: number; c: number } | null>(null);
  const near = (x: number, arr: number[]) => arr.reduce((best, v, i) => (Math.abs(v - x) < Math.abs(arr[best] - x) ? i : best), 0);
  const curR = near(base.monthlyOperatingCost, costs);
  const curC = near(a.uplift, uplifts);
  const h = hover ? grid[hover.r][hover.c] : grid[curR][curC];
  return (
    <ChartFrame
      title={t('Mapa de calor: incremento de ventas × costo mensual', 'Heat map: sales increase × monthly cost')}
      description={t(`ROI a ${base.horizonMonths} meses. Azul = positivo, rojo = negativo. El contorno marca los supuestos actuales.`, `ROI at ${base.horizonMonths} months. Blue = positive, red = negative. The outline marks current assumptions.`)}
      table={{
        columns: [t('Costo mensual', 'Monthly cost'), ...uplifts.map((u) => `+${Math.round(u * 100)}%`)],
        rows: grid.map((row, i) => [money(costs[i]), ...row.map((c) => (c.roiPct === null ? '—' : `${Math.round(c.roiPct)}%`))]),
      }}
      height={330}
    >
      <div className="flex h-full flex-col" data-no-swipe>
        <div className="mb-2 flex items-center justify-between text-[12px] text-fg-muted">
          <span>
            {t('Incremento', 'Increase')} <b className="tabular text-fg">+{num(h.uplift * 100, 0)}%</b> · {t('Costo', 'Cost')} <b className="tabular text-fg">{money(h.monthlyCost)}</b>
          </span>
          <span>
            ROI <b className={cn('tabular', (h.roiPct ?? 0) >= 0 ? 'text-positive' : 'text-negative')}>{h.roiPct === null ? '—' : pct(h.roiPct / 100, 0, { sign: true })}</b>
          </span>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-[64px_minmax(0,1fr)] gap-1.5">
          <div className="grid" style={{ gridTemplateRows: `repeat(${costs.length}, minmax(0, 1fr))` }}>
            {costs.map((c) => (
              <div key={c} className="tabular flex items-center justify-end pr-1 text-[10.5px] text-fg-subtle">
                {money(c, { compact: true, code: false })}
              </div>
            ))}
          </div>
          <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${uplifts.length}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${costs.length}, minmax(0, 1fr))` }} onMouseLeave={() => setHover(null)}>
            {grid.map((row, r) =>
              row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  tabIndex={-1}
                  onMouseEnter={() => setHover({ r, c })}
                  onFocus={() => setHover({ r, c })}
                  onClick={() => setHover({ r, c })}
                  className={cn('rounded-[3px] transition-transform hover:z-10 hover:scale-110', r === curR && c === curC && 'ring-2 ring-fg ring-offset-1 ring-offset-surface')}
                  style={{ background: color(cell.roiPct) }}
                  aria-label={`+${Math.round(cell.uplift * 100)}% · ${money(cell.monthlyCost)} · ROI ${cell.roiPct === null ? '—' : Math.round(cell.roiPct) + '%'}`}
                />
              )),
            )}
          </div>
        </div>
        <div className="ml-[70px] mt-1.5 grid text-center text-[10.5px] text-fg-subtle" style={{ gridTemplateColumns: `repeat(${uplifts.length}, minmax(0, 1fr))` }}>
          {uplifts.map((u, i) => (
            <span key={u} className="tabular">
              {i % 2 === 0 ? `+${Math.round(u * 100)}%` : ''}
            </span>
          ))}
        </div>
      </div>
    </ChartFrame>
  );
}

function MonthlyTable() {
  const { t, money, num, pct } = useI18n();
  const d = useDerived();
  const p = d.financial.active!.projection;
  const phase = { dev: t('Desarrollo', 'Development'), pilot: t('Piloto', 'Pilot'), ramp: t('Adopción', 'Ramp-up'), full: t('Operación', 'Operation') };
  return (
    <Card className="overflow-hidden">
      <div className="px-5 pb-3 pt-5">
        <h3 className="text-[15px] font-semibold tracking-tight">{t('Proyección mensual', 'Monthly projection')}</h3>
      </div>
      <div className="max-h-[420px] overflow-auto scrollbar-thin">
        <table className="w-full min-w-[900px] text-[12.5px]">
          <thead className="sticky top-0 bg-surface-2 text-[11.5px] text-fg-muted">
            <tr>
              {[t('Mes', 'Month'), t('Fase', 'Phase'), t('Adopción', 'Adoption'), t('Ventas adic.', 'Add. sales'), t('Contribución', 'Contribution'), t('Ahorro', 'Savings'), t('Costo operativo', 'Operating cost'), t('Inversión', 'Investment'), t('Flujo neto', 'Net flow'), t('Acumulado', 'Cumulative'), t('Acum. descontado', 'Disc. cumulative')].map((h) => (
                <th key={h} className="whitespace-nowrap px-3 py-2 text-right font-medium first:text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border">
              <td className="px-3 py-1.5">0</td>
              <td className="px-3 py-1.5 text-right text-fg-muted">{t('Inversión', 'Investment')}</td>
              <td colSpan={6} />
              <td className="tabular px-3 py-1.5 text-right text-negative">{money(p.month0)}</td>
              <td className="tabular px-3 py-1.5 text-right">{money(p.month0)}</td>
              <td className="tabular px-3 py-1.5 text-right">{money(p.month0)}</td>
            </tr>
            {p.rows.map((r) => (
              <tr key={r.month} className="border-t border-border">
                <td className="tabular px-3 py-1.5">{r.month}</td>
                <td className="px-3 py-1.5 text-right text-fg-muted">{phase[r.phase]}</td>
                <td className="tabular px-3 py-1.5 text-right">{pct(r.adoption, 0)}</td>
                <td className="tabular px-3 py-1.5 text-right">{num(r.additionalSales, 2)}</td>
                <td className="tabular px-3 py-1.5 text-right">{money(r.additionalContribution)}</td>
                <td className="tabular px-3 py-1.5 text-right">{money(r.savings)}</td>
                <td className="tabular px-3 py-1.5 text-right">{money(-r.operatingCost)}</td>
                <td className="tabular px-3 py-1.5 text-right">{r.investment ? money(-r.investment) : '—'}</td>
                <td className={cn('tabular px-3 py-1.5 text-right', r.netFlow >= 0 ? 'text-positive' : 'text-negative')}>{money(r.netFlow)}</td>
                <td className={cn('tabular px-3 py-1.5 text-right', r.cumulative >= 0 ? 'text-positive' : 'text-negative')}>{money(r.cumulative)}</td>
                <td className="tabular px-3 py-1.5 text-right">{money(r.cumulativeDiscounted)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
