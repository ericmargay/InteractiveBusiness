import * as React from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '@/components/ui/card';
import { Segmented } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { Detail, DetailsToggle, Note, Panel, SectionHeader, SectionShell } from '@/components/common/Layout';
import { SliderField } from '@/components/common/Fields';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { AXIS, Legend, ROLE, compactTick, makeTooltip } from '@/components/charts/theme';
import { computeAi } from '@/engine/ai';
import { str } from '@/engine/assessment';
import { ARCH_IDS, HORIZONS, archCost, type ArchId, type ComparisonContext } from '@/engine/comparison';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMutate, useSession } from '@/state/hooks';
import { SECTIONS } from '../registry';
import { ARCH_NAME, ConfigCard } from './ConfigCard';

const MULTIPLIERS = [1, 1.5, 2, 2.5, 3, 3.5, 4];

export default function ComparisonSection() {
  const { t, l, lang, money, num, pct, months } = useI18n();
  const s = useSession();
  const mutate = useMutate();
  const d = useDerived();
  const def = SECTIONS[7];
  const fx = s.meta.fx.rate;
  const toDisp = (v: number) => (s.meta.currency === 'USD' ? v / fx : v);
  const name = (id: ArchId) => ARCH_NAME[id][lang];

  const series = React.useMemo(
    () => Array.from({ length: 61 }, (_, m) => ({ m, local: d.arch.local.series[m], cloud: d.arch.cloud.series[m], hybrid: d.arch.hybrid.series[m] })),
    [d.arch],
  );

  // Volume sensitivity: 36-month cumulative cost if lead volume multiplies (no monthly growth, to isolate volume).
  const volume = React.useMemo(() => {
    const privacyStrict = str(s.assessment, 'privacyLevel') === 'strict';
    const baseLeads = d.leads;
    const aiLeads = s.ai.leadsOverride ?? baseLeads;
    return MULTIPLIERS.map((k) => {
      const aiA = computeAi(s.ai, aiLeads === null ? null : aiLeads * k, { fx });
      const aiE = computeAi(s.ai, aiLeads === null ? null : aiLeads * k, { fx, forceExternal: true });
      const ctx: ComparisonContext = {
        hardware: s.hardware,
        cloudItems: s.cloud.items,
        fx,
        aiAsConfigured: aiA?.totalMXN ?? null,
        aiAllExternal: aiE?.totalMXN ?? null,
        localShare: aiA?.localShare ?? 0,
        leads: baseLeads === null ? null : baseLeads * k,
        leadGrowthMonthly: 0,
        considerResidual: s.comparison.considerResidual,
        privacyStrict,
        maxMonths: 36,
      };
      const row: Record<string, number> = { k };
      for (const id of ARCH_IDS) row[id] = archCost(id, s.comparison[id], ctx).at[36];
      return row;
    });
  }, [s.ai, s.hardware, s.cloud.items, s.comparison, s.assessment, d.leads, fx]);

  const minAt = (h: number) => Math.min(...ARCH_IDS.map((id) => d.arch[id].at[h]));
  const anyUnknown = ARCH_IDS.some((id) => d.arch[id].unknown);

  const crossoverText = (a: ArchId, b: ArchId, m: number | null) => {
    const ra = d.arch[a].series;
    const rb = d.arch[b].series;
    if (m === null) {
      const cheaper = ra[60] <= rb[60] ? a : b;
      const other = cheaper === a ? b : a;
      return t(
        `${name(a)} y ${name(b)} no se cruzan en 60 meses: ${name(cheaper)} acumula menos costo que ${name(other)} durante todo el periodo.`,
        `${name(a)} and ${name(b)} do not cross within 60 months: ${name(cheaper)} accumulates less cost than ${name(other)} throughout.`,
      );
    }
    const after = ra[m] <= rb[m] ? a : b;
    const before = after === a ? b : a;
    return t(
      `Hasta el mes ${m - 1}, ${name(before)} acumula menos costo; a partir del mes ${m}, ${name(after)} resulta más económica.`,
      `Until month ${m - 1}, ${name(before)} accumulates less cost; from month ${m} on, ${name(after)} becomes cheaper.`,
    );
  };

  const characteristics: { k: string; local: string; cloud: string; hybrid: string }[] = [
    { k: t('Inversión inicial', 'Upfront investment'), local: t('Hardware', 'Hardware'), cloud: t('Menor inversión física', 'Lower physical investment'), hybrid: t('Intermedia', 'Intermediate') },
    { k: t('Costos recurrentes', 'Recurring costs'), local: t('Energía, mantenimiento y posibles APIs', 'Energy, maintenance and possible APIs'), cloud: t('Servicios contratados', 'Contracted services'), hybrid: t('Combinación', 'Combination') },
    { k: t('Escalabilidad', 'Scalability'), local: t('Limitada por el hardware', 'Limited by hardware'), cloud: t('Flexible', 'Flexible'), hybrid: t('Flexible', 'Flexible') },
    { k: t('Privacidad', 'Privacy'), local: t('Mayor control potencial', 'Greater potential control'), cloud: t('Depende del proveedor', 'Depends on the provider'), hybrid: t('Configurable', 'Configurable') },
    { k: t('Dependencia de internet', 'Internet dependence'), local: t('Depende de las integraciones (WhatsApp, CRM, APIs)', 'Depends on integrations (WhatsApp, CRM, APIs)'), cloud: t('Alta', 'High'), hybrid: t('Parcial', 'Partial') },
    { k: t('Mantenimiento', 'Maintenance'), local: t('Infraestructura propia', 'Own infrastructure'), cloud: t('Compartido con proveedores', 'Shared with providers'), hybrid: t('Mixto', 'Mixed') },
  ];

  const pairs: [ArchId, ArchId, number | null][] = [
    ['local', 'cloud', d.crossovers.localCloud],
    ['hybrid', 'cloud', d.crossovers.hybridCloud],
    ['local', 'hybrid', d.crossovers.localHybrid],
  ];
  const lowest36 = ARCH_IDS.reduce((a, b) => (d.arch[b].at[36] < d.arch[a].at[36] ? b : a), 'local' as ArchId);

  return (
    <SectionShell wide>
      <SectionHeader
        n={def.n}
        title={l(def.title)}
        subtitle={t(
          'Tres configuraciones lado a lado con su costo acumulado. Ninguna opción es más económica por definición: depende del volumen, del hardware, de los servicios y del consumo de IA.',
          'Three configurations side by side with their cumulative cost. No option is cheaper by definition: it depends on volume, hardware, services and AI usage.',
        )}
        actions={<DetailsToggle />}
      />

      <Card className="mb-5 flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold">{t('Recomendación provisional', 'Provisional recommendation')}</div>
          <p className="text-[12.5px] leading-relaxed text-fg-muted">
            {t(
              'Se usa en la arquitectura y la propuesta. La decisión final se toma en la fase 3, con pruebas de rendimiento y consumo medidos en el piloto.',
              'Used in the architecture and the proposal. The final decision is made in phase 3, with performance and usage measured in the pilot.',
            )}
          </p>
        </div>
        <Segmented
          value={s.infraMode}
          onChange={(v) => mutate((x) => void (x.infraMode = v))}
          aria-label={t('Recomendación provisional', 'Provisional recommendation')}
          options={ARCH_IDS.map((id) => ({
            value: id,
            label: (
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2 rounded-full" style={{ background: ROLE[id] }} />
                {name(id)}
              </span>
            ),
          }))}
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {ARCH_IDS.map((id) => (
          <ConfigCard key={id} id={id} r={d.arch[id]} selected={s.infraMode === id} />
        ))}
      </div>

      {anyUnknown && (
        <Note tone="warning" className="mt-4">
          {t('El consumo de IA está pendiente (faltan prospectos mensuales): los costos mostrados no lo incluyen.', 'AI usage is pending (monthly leads missing): costs shown exclude it.')}
        </Note>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <ChartFrame
          className="xl:col-span-8"
          title={t('Costo total acumulado', 'Cumulative total cost')}
          description={t(
            'Inversión inicial más costos mensuales, mes a mes hasta 60 meses. Las líneas punteadas marcan los puntos de cruce.',
            'Upfront investment plus monthly costs, month by month up to 60 months. Dotted lines mark crossover points.',
          )}
          legend={<Legend items={ARCH_IDS.map((id) => ({ label: name(id), color: ROLE[id] }))} />}
          table={{
            columns: [t('Mes', 'Month'), name('local'), name('cloud'), name('hybrid')],
            rows: series.filter((r) => r.m % 6 === 0).map((r) => [r.m, money(r.local), money(r.cloud), money(r.hybrid)]),
          }}
          height={320}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="m" type="number" domain={[0, 60]} ticks={[0, 6, 12, 24, 36, 48, 60]} {...AXIS} tickFormatter={(v) => `${v}m`} />
              <YAxis {...AXIS} width={64} tickFormatter={(v) => compactTick(toDisp(v), lang)} />
              <Tooltip
                cursor={{ stroke: 'var(--border-strong)' }}
                content={makeTooltip({
                  title: (label) => t(`Mes ${label}`, `Month ${label}`),
                  format: (v) => money(v),
                  names: { local: name('local'), cloud: name('cloud'), hybrid: name('hybrid') },
                })}
              />
              {pairs
                .filter(([, , m]) => m !== null)
                .map(([a, b, m]) => (
                  <ReferenceLine key={`${a}-${b}`} x={m!} stroke="var(--fg-subtle)" strokeDasharray="3 4" />
                ))}
              {ARCH_IDS.map((id) => (
                <Line key={id} type="linear" dataKey={id} stroke={ROLE[id]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>

        <Panel className="xl:col-span-4" title={t('Puntos de equilibrio entre arquitecturas', 'Break-even between architectures')}>
          <ul className="flex flex-col gap-3">
            {pairs.map(([a, b, m]) => (
              <li key={`${a}-${b}`} className="rounded-xl bg-surface-2 p-3 hairline">
                <div className="mb-1 flex items-center gap-2 text-[12px] font-medium">
                  <span className="inline-block size-2 rounded-full" style={{ background: ROLE[a] }} />
                  {name(a)}
                  <span className="text-fg-subtle">vs.</span>
                  <span className="inline-block size-2 rounded-full" style={{ background: ROLE[b] }} />
                  {name(b)}
                  {m !== null && <span className="tabular ml-auto rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent">{t(`mes ${m}`, `month ${m}`)}</span>}
                </div>
                <p className="text-[12.5px] leading-relaxed text-fg-muted">{crossoverText(a, b, m)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] leading-relaxed text-fg-subtle">
            {t(
              `Menor costo acumulado a 36 meses con los supuestos actuales: ${name(lowest36)}. No considera diferencias de calidad, capacidad o disponibilidad: revise los avisos de equivalencia.`,
              `Lowest cumulative cost at 36 months with current assumptions: ${name(lowest36)}. It does not account for quality, capacity or availability differences: check the equivalence notes.`,
            )}
          </p>
        </Panel>
      </div>

      <Panel className="mt-5" title={t('Costo acumulado por horizonte', 'Cumulative cost by horizon')}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead>
              <tr className="text-left text-[12px] text-fg-muted">
                <th className="pb-2 font-medium">{t('Arquitectura', 'Architecture')}</th>
                {HORIZONS.map((h) => (
                  <th key={h} className="pb-2 text-right font-medium">
                    {months(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ARCH_IDS.map((id) => (
                <tr key={id} className="border-t border-border">
                  <td className="py-2.5">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="inline-block size-2.5 rounded-[3px]" style={{ background: ROLE[id] }} />
                      {name(id)}
                    </span>
                  </td>
                  {HORIZONS.map((h) => {
                    const v = d.arch[id].at[h];
                    const best = Math.abs(v - minAt(h)) < 0.5;
                    return (
                      <td key={h} className={cn('tabular py-2.5 text-right', best ? 'font-semibold text-positive' : 'text-fg')}>
                        {money(v)}
                        {best && <span className="sr-only"> ({t('menor', 'lowest')})</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12px] text-fg-subtle">
          {t('En verde, el menor costo acumulado de cada horizonte.', 'In green, the lowest cumulative cost for each horizon.')}{' '}
          {s.comparison.considerResidual ? t('Descuenta el valor residual de los equipos.', 'Deducts residual equipment value.') : t('Sin descontar valor residual.', 'Residual value not deducted.')}
        </p>
      </Panel>

      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <ChartFrame
          className="xl:col-span-7"
          title={t('Sensibilidad ante el crecimiento de la inmobiliaria', 'Sensitivity to the agency’s growth')}
          description={t(
            'Costo acumulado a 36 meses si el volumen de prospectos se multiplica. En local se agregan equipos al superar la capacidad estimada.',
            'Cumulative cost at 36 months if lead volume multiplies. Local adds machines once estimated capacity is exceeded.',
          )}
          legend={<Legend items={ARCH_IDS.map((id) => ({ label: name(id), color: ROLE[id] }))} />}
          table={{
            columns: [t('Volumen', 'Volume'), name('local'), name('cloud'), name('hybrid')],
            rows: volume.map((r) => [`${r.k}×`, money(r.local), money(r.cloud), money(r.hybrid)]),
          }}
          height={280}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={volume} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="k" type="number" domain={[1, 4]} ticks={MULTIPLIERS} {...AXIS} tickFormatter={(v) => `${v}×`} />
              <YAxis {...AXIS} width={64} tickFormatter={(v) => compactTick(toDisp(v), lang)} />
              <Tooltip
                cursor={{ stroke: 'var(--border-strong)' }}
                content={makeTooltip({
                  title: (label) => `${label}× ${d.leads !== null ? `· ${num(d.leads * Number(label))} ${t('prospectos/mes', 'leads/month')}` : ''}`,
                  format: (v) => money(v),
                  names: { local: name('local'), cloud: name('cloud'), hybrid: name('hybrid') },
                })}
              />
              {ARCH_IDS.map((id) => (
                <Line key={id} type="linear" dataKey={id} stroke={ROLE[id]} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>

        <Panel className="xl:col-span-5" title={t('Supuestos de la comparativa', 'Comparison assumptions')}>
          <div className="flex flex-col gap-5">
            <SliderField
              label={t('Crecimiento mensual de prospectos', 'Monthly lead growth')}
              hint={t('Afecta el consumo de IA y la capacidad local en el costo acumulado.', 'Affects AI usage and local capacity in the cumulative cost.')}
              value={s.comparison.leadGrowthMonthly}
              onChange={(v) => mutate((x) => void (x.comparison.leadGrowthMonthly = v))}
              min={-0.02}
              max={0.1}
              step={0.0025}
              kind="percent"
              decimals={2}
            />
            <label className="flex items-center gap-2.5 text-[13px] text-fg-muted">
              <Switch checked={s.comparison.considerResidual} onCheckedChange={(v) => mutate((x) => void (x.comparison.considerResidual = v))} />
              {t('Descontar el valor residual de los equipos', 'Deduct residual equipment value')}
            </label>
            <Detail>
              <div className="grid grid-cols-2 gap-3 text-[12.5px]">
                <div className="rounded-xl bg-surface-2 p-3 hairline">
                  <div className="text-fg-muted">{t('Capacidad por equipo', 'Capacity per machine')}</div>
                  <div className="tabular font-medium">
                    {num(s.hardware.capacityLeadsPerUnit)} {t('prosp./mes', 'leads/mo')}
                  </div>
                </div>
                <div className="rounded-xl bg-surface-2 p-3 hairline">
                  <div className="text-fg-muted">{t('Procesamiento local de IA', 'Local AI processing')}</div>
                  <div className="tabular font-medium">{pct(d.ai.asConfigured?.localShare ?? null, 0)}</div>
                </div>
              </div>
            </Detail>
            <Note>
              {t(
                'Compare alternativas equivalentes en calidad del servicio, capacidad, seguridad y disponibilidad. Cuando una configuración no ofrece capacidad equivalente, se indica en su tarjeta.',
                'Compare alternatives that are equivalent in service quality, capacity, security and availability. When a configuration does not offer equivalent capacity, its card says so.',
              )}
            </Note>
          </div>
        </Panel>
      </div>

      <Panel className="mt-5" title={t('Características', 'Characteristics')}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead>
              <tr className="text-left text-[12px] text-fg-muted">
                <th className="pb-2 font-medium">{t('Característica', 'Characteristic')}</th>
                {ARCH_IDS.map((id) => (
                  <th key={id} className="pb-2 font-medium">
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block size-2 rounded-full" style={{ background: ROLE[id] }} />
                      {name(id)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {characteristics.map((c) => (
                <tr key={c.k} className="border-t border-border">
                  <td className="py-2.5 pr-4 font-medium">{c.k}</td>
                  <td className="py-2.5 pr-4 text-fg-muted">{c.local}</td>
                  <td className="py-2.5 pr-4 text-fg-muted">{c.cloud}</td>
                  <td className="py-2.5 text-fg-muted">{c.hybrid}</td>
                </tr>
              ))}
              <tr className="border-t border-border">
                <td className="py-2.5 pr-4 font-medium">{t('Con los supuestos actuales', 'With current assumptions')}</td>
                {ARCH_IDS.map((id) => (
                  <td key={id} className="tabular py-2.5 pr-4 text-fg">
                    {money(d.arch[id].capex)} + {d.arch[id].monthly === null ? '—' : money(d.arch[id].monthly)}
                    {t('/mes', '/mo')}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>

      <Note className="mt-5">
        {t(
          'No se asume que la nube siempre es más costosa ni que lo local siempre es más económico. Los resultados cambian con el volumen, el hardware elegido, los servicios contratados y la proporción de IA procesada localmente.',
          'We do not assume the cloud is always more expensive or local is always cheaper. Results change with volume, chosen hardware, contracted services and the share of AI processed locally.',
        )}
      </Note>
    </SectionShell>
  );
}
