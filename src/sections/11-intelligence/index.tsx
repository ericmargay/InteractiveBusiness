// Section 11 — Advanced real-estate intelligence: optional extension modules, demonstrated with
// a fictitious city and synthetic data (map + charts). Nothing here is part of the initial scope.
import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  BrainCircuit, Building, ChartColumn, Compass, Gauge, Layers3, LineChart, Map as MapIcon, MapPinned, Scale, Search, Sparkles, TrendingUp, Users, X,
  type LucideIcon,
} from 'lucide-react';
import { Detail, DetailsToggle, Note, Panel, SectionHeader, SectionShell, Stat } from '@/components/common/Layout';
import { NumberField } from '@/components/common/NumberField';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { AXIS, ChartTooltipBox, Legend, SERIES, compactTick } from '@/components/charts/theme';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { OPTIONALS } from '@/config/modules';
import type { LText } from '@/config/types';
import { lt } from '@/config/types';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useMode } from '@/state/hooks';
import { useApp } from '@/state/store';
import { SECTIONS } from '../registry';
import {
  DEMAND_SERIES, DOM_BUCKETS, PRICE_RAMP, PRICE_MAX, PRICE_MIN, PROPERTIES, PROP_TYPES, SCORING_SEGMENTS, ZONES, ZONE_BY_ID, domBucket,
  type PropType, type Property,
} from './data';
import type { MapMetric } from './MapView';

const MapView = React.lazy(() => import('./MapView'));
const DEF = SECTIONS[10];

type CapModule = 'opt-pricing' | 'opt-geo' | 'opt-scoring' | 'agent';
const CAPABILITIES: { icon: LucideIcon; name: LText; module: CapModule }[] = [
  { icon: Building, name: lt('Estimación de precio por m²', 'Price-per-m² estimation'), module: 'opt-pricing' },
  { icon: MapIcon, name: lt('Mapas interactivos', 'Interactive maps'), module: 'opt-geo' },
  { icon: Compass, name: lt('Análisis geoespacial', 'Geospatial analysis'), module: 'opt-geo' },
  { icon: Scale, name: lt('Comparación de propiedades', 'Property comparison'), module: 'opt-pricing' },
  { icon: Search, name: lt('Identificación de oportunidades', 'Opportunity identification'), module: 'opt-pricing' },
  { icon: ChartColumn, name: lt('Evaluación de rentabilidad', 'Yield assessment'), module: 'opt-pricing' },
  { icon: LineChart, name: lt('Predicción de demanda', 'Demand forecasting'), module: 'opt-geo' },
  { icon: TrendingUp, name: lt('Análisis de plusvalía', 'Appreciation analysis'), module: 'opt-geo' },
  { icon: Sparkles, name: lt('Recomendaciones personalizadas', 'Personalized recommendations'), module: 'agent' },
  { icon: Gauge, name: lt('Probabilidad de conversión', 'Conversion probability'), module: 'opt-scoring' },
  { icon: Layers3, name: lt('Propiedades con baja rotación', 'Slow-moving properties'), module: 'agent' },
  { icon: BrainCircuit, name: lt('Análisis de inventario', 'Inventory analysis'), module: 'agent' },
  { icon: Users, name: lt('Segmentación comercial', 'Sales segmentation'), module: 'opt-scoring' },
];

const MODULE_TAG: Record<CapModule, LText> = {
  'opt-pricing': lt('Módulo de valuación', 'Valuation module'),
  'opt-geo': lt('Módulo geoespacial', 'Geospatial module'),
  'opt-scoring': lt('Módulo de scoring', 'Scoring module'),
  agent: lt('Agente de inteligencia (Enterprise)', 'Intelligence agent (Enterprise)'),
};

function SyntheticTag({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-warning', className)}>
      {t('Datos sintéticos', 'Synthetic data')}
    </span>
  );
}

export default function IntelligenceSection() {
  const { t, l, money, pct, num, ctx, lang } = useI18n();
  const mode = useMode();
  const reduce = useReducedMotion();
  const optionals = useApp((s) => s.session.proposal.optionals);
  const enterprise = useApp((s) => !!s.session.proposal.modules['intelligence']);
  const mutate = useApp((s) => s.mutate);

  const [metric, setMetric] = React.useState<MapMetric>('price');
  const [types, setTypes] = React.useState<PropType[]>(['apartment', 'house', 'land', 'retail']);
  const [zone, setZone] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<Property | null>(null);
  const [compare, setCompare] = React.useState<Property[]>([]);
  const [hoverCap, setHoverCap] = React.useState<CapModule | null>(null);

  const typeLabel = (id: PropType) => l(PROP_TYPES.find((p) => p.id === id)!.label);
  const popupHtml = React.useCallback(
    (p: Property) => {
      const z = ZONE_BY_ID[p.zoneId];
      const gap = p.price / p.estimatedValue - 1;
      const yieldG = p.rentEstimate > 0 ? (p.rentEstimate * 12) / p.price : null;
      const row = (k: string, v: string, cls = '') => `<div class="pp-row"><span>${k}</span><span class="${cls}">${v}</span></div>`;
      return [
        `<div class="pp-title">${p.id} · ${typeLabel(p.type)}</div>`,
        `<div class="pp-sub">${z.name} · ${num(p.m2)} m²${p.bedrooms ? ` · ${p.bedrooms} ${lang === 'es' ? 'rec.' : 'bd.'}` : ''}</div>`,
        row(t('Precio publicado', 'Listed price'), money(p.price, { compact: true })),
        row(t('Precio por m²', 'Price per m²'), money(p.pricePerM2)),
        row(t('Valor estimado', 'Estimated value'), money(p.estimatedValue, { compact: true })),
        row(t('Diferencia vs. estimado', 'Gap vs. estimate'), pct(gap, 1, { sign: true }), gap < -0.04 ? 'pp-good' : gap > 0.08 ? 'pp-bad' : ''),
        row(t('Días en el mercado', 'Days on market'), num(p.daysOnMarket)),
        yieldG !== null ? row(t('Rendimiento bruto de renta', 'Gross rental yield'), pct(yieldG, 1)) : '',
        `<div class="pp-tag">${t('Propiedad ficticia · datos sintéticos', 'Fictitious property · synthetic data')}</div>`,
      ].join('');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, ctx],
  );

  const zoneStats = React.useMemo(
    () =>
      ZONES.map((z) => {
        const ps = PROPERTIES.filter((p) => p.zoneId === z.id);
        return {
          id: z.id,
          name: z.name,
          ppm2: z.pricePerM2,
          demand: z.demandIndex,
          appreciation: z.appreciation,
          count: ps.length,
          avgDom: ps.reduce((a, p) => a + p.daysOnMarket, 0) / Math.max(1, ps.length),
          opportunities: ps.filter((p) => p.price / p.estimatedValue - 1 < -0.04).length,
        };
      }).sort((a, b) => b.ppm2 - a.ppm2),
    [],
  );
  const zs = zone ? zoneStats.find((z) => z.id === zone) : null;

  const agingData = DOM_BUCKETS.map((b, i) => ({ name: b.short, full: l(b.label), count: PROPERTIES.filter((p) => types.includes(p.type) && domBucket(p.daysOnMarket) === i).length, color: b.color }));
  const filteredCount = PROPERTIES.filter((p) => types.includes(p.type)).length;
  const opportunities = PROPERTIES.filter((p) => types.includes(p.type) && p.price / p.estimatedValue - 1 < -0.04);
  const slow = PROPERTIES.filter((p) => types.includes(p.type) && p.daysOnMarket >= 150);

  const toggleType = (id: PropType) => setTypes((ts) => (ts.includes(id) ? (ts.length > 1 ? ts.filter((x) => x !== id) : ts) : [...ts, id]));
  const addCompare = (p: Property) => setCompare((c) => (c.find((x) => x.id === p.id) ? c : [...c, p].slice(-3)));

  return (
    <SectionShell wide>
      <SectionHeader
        n={DEF.n}
        eyebrow={t('Extensiones opcionales', 'Optional extensions')}
        title={t('Inteligencia inmobiliaria avanzada', 'Advanced real-estate intelligence')}
        subtitle={t(
          'Capacidades que pueden incorporarse como módulos adicionales una vez que el sistema base esté operando. No forman parte de la implementación inicial.',
          'Capabilities that can be added as extra modules once the core system is running. They are not part of the initial implementation.',
        )}
        actions={<DetailsToggle />}
      />

      <Note tone="sim" className="mb-6">
        <strong className="font-semibold">{t('Demostración con una ciudad ficticia y datos sintéticos.', 'Demonstration with a fictitious city and synthetic data.')}</strong>{' '}
        {t(
          'Zonas, propiedades, precios y predicciones son inventados para ilustrar el tipo de análisis; no describen ningún mercado real.',
          'Zones, properties, prices and predictions are invented to illustrate the type of analysis; they do not describe any real market.',
        )}
      </Note>

      {/* Capabilities */}
      <div className="mb-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7">
        {CAPABILITIES.map((c, i) => {
          const Icon = c.icon;
          const dim = hoverCap && hoverCap !== c.module;
          return (
            <motion.div
              key={c.name.es}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: dim ? 0.35 : 1, y: 0 }}
              transition={{ delay: reduce ? 0 : i * 0.025, duration: 0.35 }}
              className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3"
            >
              <Icon className="size-4 text-accent" />
              <div className="text-[12.5px] font-medium leading-snug">{l(c.name)}</div>
              <div className="mt-auto text-[10.5px] text-fg-subtle">{l(MODULE_TAG[c.module])}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Map + side panel */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MapPinned className="size-4 text-accent" />
              <h3 className="text-[15px] font-semibold tracking-tight">{t('Mapa de la ciudad ficticia', 'Fictitious city map')}</h3>
              <SyntheticTag />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                size="sm"
                value={metric}
                onChange={setMetric}
                aria-label={t('Indicador de zona', 'Zone metric')}
                options={[
                  { value: 'price', label: t('Precio por m²', 'Price per m²') },
                  { value: 'demand', label: t('Índice de demanda', 'Demand index') },
                ]}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PROP_TYPES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleType(p.id)}
                aria-pressed={types.includes(p.id)}
                className={cn(
                  'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                  types.includes(p.id) ? 'bg-fg text-bg' : 'bg-surface-2 text-fg-muted hairline hover:text-fg',
                )}
              >
                {l(p.label)}
              </button>
            ))}
            <span className="ml-auto self-center text-[12px] text-fg-subtle">
              {num(filteredCount)} {t('propiedades ficticias', 'fictitious properties')}
            </span>
          </div>
          <div className={cn('relative w-full flex-1', mode === 'presentation' ? 'min-h-[460px]' : 'min-h-[420px]')}>
            <React.Suspense fallback={<div className="h-full w-full animate-pulse rounded-xl bg-surface-2" />}>
              <MapView metric={metric} types={types} selectedZone={zone} onSelectZone={setZone} onSelectProperty={setSelected} popupHtml={popupHtml} />
            </React.Suspense>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-1.5 text-[11px] font-medium text-fg-muted">{metric === 'price' ? t('Precio por m² de la zona', 'Zone price per m²') : t('Índice de demanda (0–100)', 'Demand index (0–100)')}</div>
              <div className="flex items-center gap-2 text-[11px] text-fg-subtle">
                <span className="tabular">{metric === 'price' ? money(PRICE_MIN, { compact: true, code: false }) : '35'}</span>
                <div className="flex h-2.5 overflow-hidden rounded-full">
                  {PRICE_RAMP.map((c) => (
                    <span key={c} className="h-full w-6" style={{ background: c }} />
                  ))}
                </div>
                <span className="tabular">{metric === 'price' ? money(PRICE_MAX, { compact: true, code: false }) : '85'}</span>
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-[11px] font-medium text-fg-muted">{t('Días en el mercado (puntos)', 'Days on market (dots)')}</div>
              <Legend items={DOM_BUCKETS.map((b) => ({ label: l(b.label), color: b.color }))} className="text-[11px]" />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Panel
            title={zs ? zs.name : t('Zonas', 'Zones')}
            description={zs ? t('Zona ficticia seleccionada', 'Selected fictitious zone') : t('Toque una zona o una propiedad en el mapa.', 'Tap a zone or a property on the map.')}
            actions={
              zs ? (
                <Button size="icon-sm" variant="ghost" onClick={() => setZone(null)} aria-label={t('Quitar selección', 'Clear selection')}>
                  <X />
                </Button>
              ) : undefined
            }
          >
            {zs ? (
              <div className="grid grid-cols-2 gap-4">
                <Stat size="sm" label={t('Precio por m²', 'Price per m²')} value={money(zs.ppm2, { compact: true })} />
                <Stat size="sm" label={t('Índice de demanda', 'Demand index')} value={num(zs.demand)} />
                <Stat size="sm" label={t('Plusvalía anual (sintética)', 'Annual appreciation (synthetic)')} value={pct(zs.appreciation, 1)} />
                <Stat size="sm" label={t('Días promedio en mercado', 'Avg. days on market')} value={num(zs.avgDom)} />
                <Stat size="sm" label={t('Propiedades', 'Properties')} value={num(zs.count)} />
                <Stat size="sm" label={t('Bajo valor estimado', 'Below estimate')} value={num(zs.opportunities)} tone={zs.opportunities ? 'positive' : undefined} />
              </div>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {zoneStats.map((z) => (
                  <li key={z.id}>
                    <button type="button" onClick={() => setZone(z.id)} className="flex w-full items-center gap-3 py-2 text-left text-[13px] hover:text-fg">
                      <span className="size-3 shrink-0 rounded-[3px]" style={{ background: metric === 'price' ? PRICE_RAMP[Math.min(6, Math.floor(((z.ppm2 - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 7))] : PRICE_RAMP[Math.min(6, Math.max(0, Math.floor(((z.demand - 35) / 50) * 7)))] }} />
                      <span className="flex-1 truncate">{z.name}</span>
                      <span className="tabular text-fg-muted">{metric === 'price' ? money(z.ppm2, { compact: true, code: false }) : num(z.demand)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={t('Propiedad seleccionada', 'Selected property')}>
            {selected ? (
              <PropertyCard p={selected} onCompare={() => addCompare(selected)} inCompare={!!compare.find((c) => c.id === selected.id)} />
            ) : (
              <p className="text-[13px] text-fg-muted">{t('Seleccione un punto del mapa para ver su análisis y compararla.', 'Select a dot on the map to see its analysis and compare it.')}</p>
            )}
          </Panel>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <Stat size="sm" label={t('Oportunidades detectadas', 'Opportunities found')} value={num(opportunities.length)} sub={t('Publicadas > 4% bajo el valor estimado', 'Listed > 4% below estimated value')} tone="positive" />
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <Stat size="sm" label={t('Baja rotación', 'Slow-moving')} value={num(slow.length)} sub={t('Más de 150 días en el mercado', 'Over 150 days on market')} tone={slow.length ? 'warning' : undefined} />
            </div>
          </div>
        </div>
      </div>

      {compare.length > 0 && <CompareTable items={compare} onRemove={(id) => setCompare((c) => c.filter((x) => x.id !== id))} />}

      {/* Charts */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <PriceByZoneChart />
        <DemandChart />
        <ChartFrame
          title={t('Antigüedad del inventario', 'Inventory aging')}
          description={t('Propiedades por días en el mercado. Las de baja rotación son candidatas a revisión de precio.', 'Properties by days on market. Slow-moving ones are candidates for a price review.')}
          actions={<SyntheticTag />}
          height={240}
          table={{ columns: [t('Rango', 'Range'), t('Propiedades', 'Properties')], rows: agingData.map((d) => [d.full, d.count]) }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={agingData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" {...AXIS} interval={0} tick={{ fontSize: 10.5 }} />
              <YAxis {...AXIS} allowDecimals={false} />
              <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={({ active, payload }) => (active && payload?.length ? <ChartTooltipBox title={(payload[0].payload as { full: string }).full} rows={[{ name: t('Propiedades', 'Properties'), value: num(Number(payload[0].value)) }]} /> : null)} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} isAnimationActive={!reduce}>
                {agingData.map((d) => (
                  <Cell key={d.name} fill={d.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
        <ScoringChart />
      </div>

      {/* Optional modules */}
      <div className="mt-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{t('Módulos opcionales', 'Optional modules')}</h2>
            <p className="mt-1 max-w-2xl text-[13.5px] text-fg-muted">
              {t('Se cotizan por separado y solo se suman a la propuesta si se activan aquí.', 'Quoted separately and only added to the proposal if switched on here.')}
            </p>
          </div>
          <Badge tone={enterprise ? 'positive' : 'neutral'}>
            {enterprise
              ? t('El agente de Inteligencia inmobiliaria está incluido (Enterprise)', 'The real-estate intelligence agent is included (Enterprise)')
              : t('El agente de Inteligencia inmobiliaria se incluye en Enterprise', 'The real-estate intelligence agent comes with Enterprise')}
          </Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {OPTIONALS.map((o) => {
            const st = optionals[o.id] ?? { enabled: false, setup: Math.round((o.setupMin + o.setupMax) / 2), monthly: o.monthly };
            const capKey = o.id as CapModule;
            return (
              <div
                key={o.id}
                onMouseEnter={() => setHoverCap(capKey)}
                onMouseLeave={() => setHoverCap(null)}
                className={cn('flex flex-col gap-3 rounded-2xl border bg-surface p-5 transition-colors', st.enabled ? 'border-accent/60 glow-accent' : 'border-border')}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[15px] font-semibold leading-snug tracking-tight">{l(o.name)}</h3>
                  <Switch
                    checked={st.enabled}
                    aria-label={t('Añadir a la propuesta', 'Add to proposal')}
                    onCheckedChange={(v) =>
                      mutate((s) => {
                        s.proposal.optionals[o.id] = { ...(s.proposal.optionals[o.id] ?? st), enabled: v };
                      })
                    }
                  />
                </div>
                <p className="text-[12.5px] leading-relaxed text-fg-muted">{l(o.scope)}</p>
                <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-3">
                  <div>
                    <div className="text-[11px] text-fg-subtle">{t('Rango orientativo de implementación', 'Indicative implementation range')}</div>
                    <div className="tabular text-[14px] font-semibold">
                      {money(o.setupMin, { compact: true, code: false })} – {money(o.setupMax, { compact: true })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-fg-subtle">{t('Mensual', 'Monthly')}</div>
                    <div className="tabular text-[14px] font-semibold">+{money(st.monthly, { code: false })}</div>
                  </div>
                </div>
                <Detail>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-fg-muted">{t('Monto en propuesta', 'Amount in proposal')}</span>
                      <NumberField size="sm" kind="currency" value={st.setup} min={0} onChange={(v) => mutate((s) => void (s.proposal.optionals[o.id] = { ...(s.proposal.optionals[o.id] ?? st), setup: v ?? 0 }))} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-fg-muted">{t('Mensualidad', 'Monthly fee')}</span>
                      <NumberField size="sm" kind="currency" value={st.monthly} min={0} onChange={(v) => mutate((s) => void (s.proposal.optionals[o.id] = { ...(s.proposal.optionals[o.id] ?? st), monthly: v ?? 0 }))} />
                    </div>
                  </div>
                </Detail>
                {st.enabled && <div className="text-[11.5px] font-medium text-accent">{t('Añadido a la propuesta como opcional', 'Added to the proposal as optional')}</div>}
              </div>
            );
          })}
        </div>
      </div>

      <Note tone="warning" className="mt-6">
        <strong className="font-semibold">{t('Qué requieren los modelos predictivos reales.', 'What real predictive models require.')}</strong>{' '}
        {t(
          'Información histórica suficiente (idealmente 12 meses o más de operaciones y prospectos), fuentes de datos autorizadas, cobertura geográfica adecuada de las zonas de interés y validación estadística antes de usar cualquier estimación en decisiones comerciales. Sin esas condiciones, los resultados no son confiables.',
          'Enough historical data (ideally 12 months or more of deals and leads), authorized data sources, adequate geographic coverage of the target zones and statistical validation before any estimate is used in business decisions. Without those conditions, results are not reliable.',
        )}
      </Note>
    </SectionShell>
  );
}

function PropertyCard({ p, onCompare, inCompare }: { p: Property; onCompare: () => void; inCompare: boolean }) {
  const { t, l, money, pct, num } = useI18n();
  const z = ZONE_BY_ID[p.zoneId];
  const gap = p.price / p.estimatedValue - 1;
  const yieldG = p.rentEstimate > 0 ? (p.rentEstimate * 12) / p.price : null;
  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="text-[14px] font-semibold">
          {p.id} · {l(PROP_TYPES.find((x) => x.id === p.type)!.label)}
        </div>
        <div className="text-[12px] text-fg-subtle">
          {z.name} · {num(p.m2)} m²
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat size="sm" label={t('Precio publicado', 'Listed price')} value={money(p.price, { compact: true })} />
        <Stat size="sm" label={t('Valor estimado', 'Estimated value')} value={money(p.estimatedValue, { compact: true })} />
        <Stat size="sm" label={t('Diferencia', 'Gap')} value={pct(gap, 1, { sign: true })} tone={gap < -0.04 ? 'positive' : gap > 0.08 ? 'negative' : undefined} />
        <Stat size="sm" label={t('Probabilidad de venta (90 d)', 'Sale probability (90 d)')} value={pct(p.conversionProb, 0)} />
        {yieldG !== null && <Stat size="sm" label={t('Rendimiento bruto', 'Gross yield')} value={pct(yieldG, 1)} />}
        <Stat size="sm" label={t('Días en mercado', 'Days on market')} value={num(p.daysOnMarket)} tone={p.daysOnMarket >= 150 ? 'warning' : undefined} />
      </div>
      <Button size="sm" variant="secondary" onClick={onCompare} disabled={inCompare}>
        <Scale /> {inCompare ? t('En la comparación', 'In comparison') : t('Añadir a la comparación', 'Add to comparison')}
      </Button>
    </div>
  );
}

function CompareTable({ items, onRemove }: { items: Property[]; onRemove: (id: string) => void }) {
  const { t, l, money, pct, num } = useI18n();
  const rows: [string, (p: Property) => React.ReactNode][] = [
    [t('Zona', 'Zone'), (p) => ZONE_BY_ID[p.zoneId].name],
    [t('Tipo', 'Type'), (p) => l(PROP_TYPES.find((x) => x.id === p.type)!.label)],
    [t('Superficie', 'Area'), (p) => `${num(p.m2)} m²`],
    [t('Precio publicado', 'Listed price'), (p) => money(p.price)],
    [t('Precio por m²', 'Price per m²'), (p) => money(p.pricePerM2)],
    [t('Promedio de la zona por m²', 'Zone average per m²'), (p) => money(ZONE_BY_ID[p.zoneId].pricePerM2)],
    [t('Valor estimado (modelo sintético)', 'Estimated value (synthetic model)'), (p) => money(p.estimatedValue)],
    [t('Diferencia vs. estimado', 'Gap vs. estimate'), (p) => <span className={cn(p.price / p.estimatedValue - 1 < -0.04 && 'text-positive', p.price / p.estimatedValue - 1 > 0.08 && 'text-negative')}>{pct(p.price / p.estimatedValue - 1, 1, { sign: true })}</span>],
    [t('Renta mensual estimada', 'Estimated monthly rent'), (p) => (p.rentEstimate ? money(p.rentEstimate) : '—')],
    [t('Rendimiento bruto anual', 'Annual gross yield'), (p) => (p.rentEstimate ? pct((p.rentEstimate * 12) / p.price, 1) : '—')],
    [t('Días en el mercado', 'Days on market'), (p) => num(p.daysOnMarket)],
    [t('Probabilidad de venta (90 d)', 'Sale probability (90 d)'), (p) => pct(p.conversionProb, 0)],
  ];
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-surface">
      <div className="flex items-center gap-2 px-5 pt-4">
        <Scale className="size-4 text-accent" />
        <h3 className="text-[15px] font-semibold tracking-tight">{t('Comparación de propiedades', 'Property comparison')}</h3>
        <SyntheticTag />
      </div>
      <table className="mt-3 w-full text-[13px]">
        <thead>
          <tr className="text-left text-[12px] text-fg-muted">
            <th className="px-5 py-2 font-medium" />
            {items.map((p) => (
              <th key={p.id} className="px-4 py-2 text-right font-medium">
                <span className="inline-flex items-center gap-1.5">
                  {p.id}
                  <button type="button" onClick={() => onRemove(p.id)} className="rounded p-0.5 text-fg-subtle hover:bg-surface-2 hover:text-fg" aria-label={t('Quitar', 'Remove')}>
                    <X className="size-3.5" />
                  </button>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, f]) => (
            <tr key={label} className="border-t border-border">
              <td className="px-5 py-2 text-fg-muted">{label}</td>
              {items.map((p) => (
                <td key={p.id} className="tabular px-4 py-2 text-right">
                  {f(p)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PriceByZoneChart() {
  const { t, money, lang } = useI18n();
  const reduce = useReducedMotion();
  const data = [...ZONES].sort((a, b) => b.pricePerM2 - a.pricePerM2).map((z) => ({ name: z.name, value: z.pricePerM2 }));
  return (
    <ChartFrame
      title={t('Precio por m² por zona', 'Price per m² by zone')}
      description={t('Valores de lista promedio de la ciudad ficticia.', 'Average listing values of the fictitious city.')}
      actions={<SyntheticTag />}
      height={240}
      table={{ columns: [t('Zona', 'Zone'), t('Precio por m²', 'Price per m²')], rows: data.map((d) => [d.name, money(d.value)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap="24%">
          <CartesianGrid horizontal={false} />
          <XAxis type="number" {...AXIS} tickFormatter={(v) => compactTick(v, lang)} />
          <YAxis type="category" dataKey="name" {...AXIS} width={96} />
          <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={({ active, payload, label }) => (active && payload?.length ? <ChartTooltipBox title={String(label)} rows={[{ name: t('Precio por m²', 'Price per m²'), value: money(Number(payload[0].value)), color: SERIES.s1 }]} /> : null)} />
          <Bar dataKey="value" fill={SERIES.s1} radius={[0, 4, 4, 0]} isAnimationActive={!reduce} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

function DemandChart() {
  const { t, num } = useI18n();
  const reduce = useReducedMotion();
  return (
    <ChartFrame
      title={t('Predicción de demanda', 'Demand forecast')}
      description={t('Índice mensual de búsquedas y contactos: 12 meses de historia sintética y 6 de pronóstico con banda de incertidumbre.', 'Monthly index of searches and contacts: 12 months of synthetic history and a 6-month forecast with an uncertainty band.')}
      actions={<SyntheticTag />}
      height={240}
      legend={
        <Legend
          items={[
            { label: t('Histórico', 'History'), color: SERIES.s1 },
            { label: t('Pronóstico', 'Forecast'), color: SERIES.s1, dashed: true },
            { label: t('Banda de incertidumbre', 'Uncertainty band'), color: 'color-mix(in oklab, var(--series-1) 25%, transparent)' },
          ]}
        />
      }
      table={{
        columns: [t('Mes', 'Month'), t('Histórico', 'History'), t('Pronóstico', 'Forecast'), t('Banda', 'Band')],
        rows: DEMAND_SERIES.map((r) => [r.label, r.actual ?? '—', r.forecast ?? '—', r.band ? `${r.band[0]}–${r.band[1]}` : '—']),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={DEMAND_SERIES} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" {...AXIS} />
          <YAxis {...AXIS} domain={['dataMin - 6', 'dataMax + 6']} tickFormatter={(v) => num(Number(v))} />
          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as (typeof DEMAND_SERIES)[number];
              const rows = [];
              if (row.actual !== null) rows.push({ name: t('Histórico', 'History'), value: num(row.actual, 1), color: SERIES.s1 });
              if (row.forecast !== null && row.actual === null) rows.push({ name: t('Pronóstico', 'Forecast'), value: num(row.forecast, 1), color: SERIES.s1 });
              if (row.band && row.actual === null) rows.push({ name: t('Rango', 'Range'), value: `${num(row.band[0], 1)}–${num(row.band[1], 1)}` });
              return <ChartTooltipBox title={String(label)} rows={rows} />;
            }}
          />
          <Area dataKey="band" stroke="none" fill="var(--series-1)" fillOpacity={0.16} isAnimationActive={!reduce} connectNulls={false} />
          <Line dataKey="actual" stroke={SERIES.s1} strokeWidth={2} dot={false} isAnimationActive={!reduce} connectNulls={false} />
          <Line dataKey="forecast" stroke={SERIES.s1} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={!reduce} connectNulls={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

function ScoringChart() {
  const { t, l, num, pct } = useI18n();
  const reduce = useReducedMotion();
  const data = SCORING_SEGMENTS.map((s) => ({ name: l(s.label), leads: s.leads, realized: s.realized, color: s.color }));
  return (
    <ChartFrame
      title={t('Probabilidad de conversión de prospectos', 'Lead conversion probability')}
      description={t('Prospectos del mes por segmento de probabilidad, para priorizar el tiempo de los asesores.', 'This month’s leads by probability segment, to prioritize advisor time.')}
      actions={<SyntheticTag />}
      height={240}
      table={{ columns: [t('Segmento', 'Segment'), t('Prospectos', 'Leads'), t('Conversión observada (sintética)', 'Observed conversion (synthetic)')], rows: data.map((d) => [d.name, d.leads, pct(d.realized, 0)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="name" {...AXIS} interval={0} tick={{ fontSize: 10.5 }} />
          <YAxis {...AXIS} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: 'var(--surface-2)' }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as (typeof data)[number];
              return (
                <ChartTooltipBox
                  title={String(label)}
                  rows={[
                    { name: t('Prospectos', 'Leads'), value: num(d.leads), color: d.color },
                    { name: t('Conversión observada', 'Observed conversion'), value: pct(d.realized, 0) },
                  ]}
                />
              );
            }}
          />
          <Bar dataKey="leads" radius={[4, 4, 0, 0]} isAnimationActive={!reduce}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
