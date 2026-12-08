import * as React from 'react';
import { useReducedMotion } from 'motion/react';
import { Box, Cpu, MemoryStick, Zap } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Segmented } from '@/components/ui/segmented';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Detail, Note, Panel, Stat } from '@/components/common/Layout';
import { FieldRow } from '@/components/common/Fields';
import { NumberField } from '@/components/common/NumberField';
import { VerifyBadge } from '@/components/common/Status';
import { SERIES } from '@/components/charts/theme';
import type { HardwareOption } from '@/config/pricing';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMode, useMutate, useSession } from '@/state/hooks';
import { useApp } from '@/state/store';
import type { HardwareState } from '@/state/schema';
import { CellText, ExternalLink, hasWebGL, StackBar, Stepper, VerifySelect } from './shared';
import type { DeviceKind } from './MacMiniScene';

const MacMiniScene = React.lazy(() => import('./MacMiniScene'));

function deviceKind(o: HardwareOption): DeviceKind {
  if (o.family === 'mac-mini') return 'mini';
  if (o.id.startsWith('studio')) return 'studio';
  if (o.id.startsWith('minipc')) return 'minipc';
  return 'tower';
}

class GLBoundary extends React.Component<{ fallback: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function SceneFallback({ units, label }: { units: number; label: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
      <div className="flex flex-wrap justify-center gap-2">
        {Array.from({ length: Math.min(units, 16) }, (_, i) => (
          <div key={i} className="h-6 w-16 rounded-md bg-gradient-to-b from-[#d9dce1] to-[#a9adb4] shadow-md" />
        ))}
      </div>
      <div className="text-[12px] text-fg-muted">{label}</div>
    </div>
  );
}

export function InfraScene() {
  const { t } = useI18n();
  const d = useDerived();
  const theme = useApp((s) => s.ui.theme);
  const reduce = !!useReducedMotion();
  const [gl] = React.useState(() => hasWebGL());
  const hw = d.hardware;
  const kind = deviceKind(hw.option);
  const fallback = <SceneFallback units={hw.units} label={t('Vista 3D no disponible en este dispositivo', '3D view not available on this device')} />;
  return (
    <div data-no-swipe className="relative h-full w-full">
      {gl ? (
        <GLBoundary fallback={fallback}>
          <React.Suspense fallback={<div className="flex h-full items-center justify-center text-[12px] text-fg-subtle">{t('Cargando vista 3D…', 'Loading 3D view…')}</div>}>
            <MacMiniScene kind={kind} units={hw.units} reducedMotion={reduce} theme={theme} />
          </React.Suspense>
        </GLBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}

const PRICE_MODES: HardwareState['priceMode'][] = ['list', 'min', 'mid', 'max', 'custom'];

export function LocalTab() {
  const { t, money, num } = useI18n();
  const s = useSession();
  const mutate = useMutate();
  const d = useDerived();
  const mode = useMode();
  const showDetails = useApp((x) => x.ui.showDetails);
  const h = s.hardware;
  const hw = d.hardware;
  const opt = hw.option;
  const set = <K extends keyof HardwareState>(k: K, v: HardwareState[K]) => mutate((x) => void (x.hardware[k] = v));
  const setOpt = (id: string, patch: Partial<HardwareOption>) =>
    mutate((x) => {
      const o = x.hardware.options.find((y) => y.id === id);
      if (o) Object.assign(o, patch);
    });
  const setSrc = (id: string, patch: Partial<HardwareOption['source']>) =>
    mutate((x) => {
      const o = x.hardware.options.find((y) => y.id === id);
      if (o) Object.assign(o.source, patch);
    });

  const modeLabel: Record<HardwareState['priceMode'], string> = {
    list: t('Lista', 'List'),
    min: t('Mínimo', 'Min'),
    mid: t('Medio', 'Mid'),
    max: t('Máximo', 'Max'),
    custom: t('Propio', 'Custom'),
  };
  const residual = s.comparison.considerResidual;
  const tco = [12, 36, 60].map((m) => ({ m, v: hw.tcoAt(m, residual) }));
  const comp36 = [
    { label: t('Equipos y accesorios', 'Equipment and accessories'), value: hw.capex, color: SERIES.s1 },
    { label: t('Energía', 'Energy'), value: hw.energyMonthly * 36, color: SERIES.s4 },
    { label: t('Mantenimiento', 'Maintenance'), value: hw.maintenanceMonthly * 36, color: SERIES.s3 },
    { label: t('Renovación', 'Renewal'), value: hw.renewalMonthly * 36, color: SERIES.s7 },
    { label: t('Reemplazo de equipos', 'Equipment replacement'), value: hw.replacementsBy(36) * (hw.devicesCost + hw.storageUpgrade), color: SERIES.s2 },
  ];
  const macs = h.options.filter((o) => o.family === 'mac-mini');
  const alts = h.options.filter((o) => o.family === 'alternative');
  const overCapacity = d.leads !== null && d.leads > hw.capacityLeads;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="relative overflow-hidden lg:col-span-7">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_40%,var(--glow),transparent_70%)]" />
          <div className="relative h-[340px] md:h-[420px]">
            <InfraScene />
          </div>
          <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1.5">
            <span className="glass rounded-full px-3 py-1 text-[12px] font-medium hairline">
              {opt.label} · {hw.units} {hw.units === 1 ? t('equipo', 'unit') : t('equipos', 'units')}
            </span>
            <span className="glass w-fit rounded-full px-3 py-1 text-[11px] text-fg-muted hairline">
              {opt.memoryGB} GB {opt.family === 'mac-mini' ? t('memoria unificada por equipo', 'unified memory per unit') : t('por equipo', 'per unit')}
            </span>
          </div>
          {hw.units > 1 && (
            <div className="pointer-events-none absolute bottom-4 left-4 right-4">
              <div className="glass rounded-xl px-3 py-2 text-[12px] text-fg-muted hairline">
                {t(
                  `${hw.units} equipos ≠ ${hw.units * opt.memoryGB} GB para un modelo: la memoria no se combina sin una arquitectura distribuida compatible.`,
                  `${hw.units} machines ≠ ${hw.units * opt.memoryGB} GB for one model: memory is not pooled without a compatible distributed architecture.`,
                )}
              </div>
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-5">
          <Panel title={t('Configuración del equipo', 'Machine configuration')}>
            <div className="flex flex-col gap-4">
              <FieldRow label={t('Modelo', 'Model')}>
                <Select
                  value={h.selectedId}
                  onValueChange={(v) => set('selectedId', v)}
                  aria-label={t('Modelo', 'Model')}
                  options={[...macs, ...alts].map((o) => ({
                    value: o.id,
                    label: `${o.label}${o.family === 'alternative' ? ` · ${t('alternativa', 'alternative')}` : ''}`,
                  }))}
                />
              </FieldRow>
              <div className="flex flex-wrap items-end gap-4">
                <FieldRow label={opt.units > 1 ? t('Juegos (de 2 equipos)', 'Sets (of 2 machines)') : t('Número de equipos', 'Number of machines')}>
                  <Stepper value={h.quantity} onChange={(v) => set('quantity', v)} min={1} max={8} aria-label={t('Número de equipos', 'Number of machines')} />
                </FieldRow>
                <FieldRow label={t('Precio por equipo', 'Price per machine')} className="flex-1">
                  <Segmented size="sm" value={h.priceMode} onChange={(v) => set('priceMode', v)} options={PRICE_MODES.map((m) => ({ value: m, label: modeLabel[m] }))} />
                </FieldRow>
              </div>
              {h.priceMode === 'custom' && (
                <FieldRow label={t('Precio propio por equipo', 'Custom price per machine')}>
                  <NumberField kind="currency" value={h.customUnitPrice} allowNull onChange={(v) => set('customUnitPrice', v)} />
                </FieldRow>
              )}
              {h.priceMode === 'list' && opt.listPrice === null && (
                <Note>{t('Sin precio de lista verificado para este modelo: se usa el punto medio del rango.', 'No verified list price for this model: the range midpoint is used.')}</Note>
              )}
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-fg-muted">
                <VerifyBadge status={opt.source.status} />
                <span className="tabular">
                  {money(hw.unitPrice)} {t('por equipo', 'per machine')} · {t('rango', 'range')} {money(opt.priceMin, { code: false })}–{money(opt.priceMax)}
                </span>
              </div>
              <div className="text-[11.5px] leading-relaxed text-fg-subtle">
                {opt.source.note} {opt.source.checkedAt && `· ${t('Consultado', 'Checked')} ${opt.source.checkedAt}`}{' '}
                {opt.source.url && <ExternalLink href={opt.source.url}>{t('fuente', 'source')}</ExternalLink>}
              </div>
            </div>
          </Panel>
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4">
              <Stat size="sm" label={t('Inversión en hardware', 'Hardware investment')} value={money(hw.capex)} sub={t('Equipos + UPS, respaldo y red', 'Machines + UPS, backup and network')} />
            </Card>
            <Card className="p-4">
              <Stat size="sm" label={t('Electricidad al mes', 'Electricity per month')} value={money(hw.energyMonthly)} sub={`${num(hw.kwhMonthly, 1)} kWh · ${num(hw.powerW)} W ${t('prom.', 'avg.')}`} />
            </Card>
            <Card className="p-4">
              <Stat size="sm" label={t('Costo total a 36 meses', 'Total cost at 36 months')} value={money(hw.tcoAt(36, residual))} sub={t('Hardware, energía y mantenimiento', 'Hardware, energy and maintenance')} />
            </Card>
            <Card className="p-4">
              <Stat size="sm" label={t('Por prospecto', 'Per lead')} value={hw.perLead === null ? '—' : money(hw.perLead, { decimals: 2 })} sub={t('Equivalente mensual / prospectos', 'Monthly equivalent / leads')} />
            </Card>
          </div>
        </div>
      </div>

      <Note tone="warning">
        <strong className="font-semibold">{t('No es necesario comprar hardware antes de validar.', 'There is no need to buy hardware before validating.')}</strong>{' '}
        {t(
          'El prototipo y el piloto usan infraestructura existente; la compra se decide en la fase 3 con mediciones reales de carga, concurrencia, memoria y latencia.',
          'The prototype and pilot run on existing infrastructure; the purchase is decided in phase 3 with real load, concurrency, memory and latency measurements.',
        )}
      </Note>

      <Detail>
        <div className="grid gap-5 lg:grid-cols-12">
          <Panel className="lg:col-span-7" title={t('Supuestos de operación', 'Operating assumptions')} description={t('Todos los valores son editables y se reflejan en la comparativa y la propuesta.', 'All values are editable and flow into the comparison and the proposal.')}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <FieldRow label={t('Ampliación de almacenamiento (por equipo)', 'Storage upgrade (per machine)')}>
                <NumberField kind="currency" value={h.storageUpgradeCost} onChange={(v) => set('storageUpgradeCost', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Potencia promedio (W)', 'Average power (W)')} hint={t(`Vacío = valor del catálogo (${opt.avgPowerW} W por juego).`, `Empty = catalog value (${opt.avgPowerW} W per set).`)}>
                <NumberField value={h.avgPowerW} allowNull placeholder={String(opt.avgPowerW)} onChange={(v) => set('avgPowerW', v)} min={0} suffix="W" />
              </FieldRow>
              <FieldRow label={t('Horas diarias de funcionamiento', 'Daily operating hours')}>
                <NumberField value={h.hoursPerDay} onChange={(v) => set('hoursPerDay', v ?? 24)} min={0} max={24} suffix="h" />
              </FieldRow>
              <FieldRow label={t('Costo por kWh', 'Cost per kWh')} hint={t('Tarifa eléctrica estimada; confirmar con el recibo del cliente.', 'Estimated electricity rate; confirm with the client’s bill.')}>
                <NumberField kind="currency" decimals={2} value={h.kwhPrice} onChange={(v) => set('kwhPrice', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Vida útil estimada', 'Estimated useful life')}>
                <NumberField value={h.usefulLifeYears} onChange={(v) => v && set('usefulLifeYears', v)} min={1} max={10} suffix={t('años', 'years')} decimals={1} />
              </FieldRow>
              <FieldRow label={t('Valor residual', 'Residual value')}>
                <NumberField kind="percent" value={h.residualPct} onChange={(v) => set('residualPct', v ?? 0)} min={0} max={1} decimals={0} />
              </FieldRow>
              <FieldRow label="UPS">
                <NumberField kind="currency" value={h.upsCost} onChange={(v) => set('upsCost', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Almacenamiento de respaldo', 'Backup storage')}>
                <NumberField kind="currency" value={h.backupStorageCost} onChange={(v) => set('backupStorageCost', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Equipamiento de red', 'Network equipment')}>
                <NumberField kind="currency" value={h.networkCost} onChange={(v) => set('networkCost', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Mantenimiento anual', 'Annual maintenance')}>
                <NumberField kind="currency" value={h.maintenanceAnnual} onChange={(v) => set('maintenanceAnnual', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Presupuesto de renovación anual', 'Annual renewal budget')}>
                <NumberField kind="currency" value={h.renewalAnnual} onChange={(v) => set('renewalAnnual', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow
                label={t('Capacidad estimada por equipo', 'Estimated capacity per machine')}
                hint={t('Supuesto hipotético de prospectos/mes por equipo; se valida con pruebas de rendimiento.', 'Hypothetical leads/month per machine; validated with performance tests.')}
              >
                <NumberField kind="integer" value={h.capacityLeadsPerUnit} onChange={(v) => v && set('capacityLeadsPerUnit', v)} min={1} suffix={t('prosp./mes', 'leads/mo')} />
              </FieldRow>
              <label className="flex items-center gap-2.5 text-[13px] text-fg-muted sm:col-span-2 xl:col-span-3">
                <Switch checked={h.includeReplacement} onCheckedChange={(v) => set('includeReplacement', v)} />
                {t('Incluir reemplazo de equipos al terminar su vida útil', 'Include equipment replacement at end of useful life')}
              </label>
              <label className="flex items-center gap-2.5 text-[13px] text-fg-muted sm:col-span-2 xl:col-span-3">
                <Switch checked={s.comparison.considerResidual} onCheckedChange={(v) => mutate((x) => void (x.comparison.considerResidual = v))} />
                {t('Descontar el valor residual de los equipos en el costo total', 'Deduct residual equipment value from total cost')}
              </label>
            </div>
          </Panel>

          <Panel className="lg:col-span-5" title={t('Resultados', 'Results')}>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
              {[
                [t('Inversión total en hardware', 'Total hardware investment'), money(hw.capex)],
                [t('Equipos', 'Machines'), `${money(hw.devicesCost)}`],
                [t('Consumo energético mensual', 'Monthly energy use'), `${num(hw.kwhMonthly, 1)} kWh`],
                [t('Costo eléctrico mensual', 'Monthly electricity cost'), money(hw.energyMonthly)],
                [t('Mantenimiento anual', 'Annual maintenance'), money(h.maintenanceAnnual)],
                [t('Renovación anual', 'Annual renewal'), money(h.renewalAnnual)],
                ...tco.map(({ m, v }) => [t(`Costo total a ${m} meses`, `Total cost at ${m} months`), money(v)]),
                [t('Equivalente mensual (vida útil)', 'Monthly equivalent (useful life)'), money(hw.monthlyEquivalent)],
                [t('Por usuario al mes', 'Per user per month'), hw.perUser === null ? t('Usuarios pendientes', 'Users pending') : money(hw.perUser, { decimals: 0 })],
                [t('Por prospecto', 'Per lead'), hw.perLead === null ? t('Prospectos pendientes', 'Leads pending') : money(hw.perLead, { decimals: 2 })],
                [t('Capacidad estimada', 'Estimated capacity'), `${num(hw.capacityLeads)} ${t('prosp./mes', 'leads/mo')}`],
              ].map(([k, v]) => (
                <React.Fragment key={k}>
                  <dt className="text-fg-muted">{k}</dt>
                  <dd className="tabular text-right font-medium">{v}</dd>
                </React.Fragment>
              ))}
            </dl>
            {overCapacity && (
              <Note tone="warning" className="mt-4">
                {t('El volumen de prospectos supera la capacidad estimada de esta configuración.', 'Lead volume exceeds the estimated capacity of this configuration.')}
              </Note>
            )}
            <div className="mt-5">
              <div className="mb-2 text-[12px] font-medium text-fg-muted">{t('Composición del costo a 36 meses', 'Cost composition at 36 months')}</div>
              <StackBar parts={comp36} format={(v) => money(v, { compact: true })} />
            </div>
          </Panel>
        </div>
      </Detail>

      <Panel
        title={t('Presupuestos de referencia por configuración', 'Reference budgets by configuration')}
        description={t(
          'Estimaciones editables, no cotizaciones oficiales. Cada precio indica su fuente, fecha de consulta y estado de verificación.',
          'Editable estimates, not official quotes. Each price shows its source, check date and verification status.',
        )}
      >
        {mode === 'consulting' || showDetails ? (
          <CatalogEditable options={h.options} selectedId={h.selectedId} onSelect={(id) => set('selectedId', id)} setOpt={setOpt} setSrc={setSrc} />
        ) : (
          <CatalogCompact options={h.options} selectedId={h.selectedId} onSelect={(id) => set('selectedId', id)} />
        )}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={t('Capacidad aproximada para modelos locales', 'Approximate capacity for local models')}>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[12px] text-fg-muted">
                <th className="pb-2 font-medium">{t('Equipo', 'Machine')}</th>
                <th className="pb-2 font-medium">{t('Memoria', 'Memory')}</th>
                <th className="pb-2 text-right font-medium">{t('Modelos cuantizados (orientativo)', 'Quantized models (indicative)')}</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Mac mini M6', '16 GB', '3B–8B', 'mini-m6-16'],
                ['Mac mini M6', '24 GB', '7B–14B', 'mini-m6-24'],
                ['Mac mini M6', '32 GB', '8B–32B', 'mini-m6-32'],
                ['Mac mini M5 Pro', '48 GB', '14B–32B', 'mini-m5pro-48'],
                ['Mac mini M5 Pro', '64 GB', '32B–70B', 'mini-m5pro-64'],
                ['RTX 5070 Ti', '16 GB VRAM', '7B–14B', 'ws-5070ti'],
                ['RTX 5090', '32 GB VRAM', '14B–32B', 'ws-5090'],
              ].map(([m, mem, models, id]) => {
                const active = opt.id === id;
                return (
                  <tr key={m + mem} className={cn('border-t border-border', active && 'bg-accent-soft')}>
                    <td className="py-1.5">{m}</td>
                    <td className="tabular py-1.5 text-fg-muted">{mem}</td>
                    <td className="tabular py-1.5 text-right">{models}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 text-[12px] leading-relaxed text-fg-subtle">
            {t(
              'Rangos aproximados: dependen de la cuantización y la longitud del contexto. Que un modelo pueda cargarse no significa que tenga velocidad suficiente para atender varias solicitudes simultáneas.',
              'Approximate ranges: they depend on quantization and context length. A model being loadable does not mean it is fast enough to serve several concurrent requests.',
            )}
          </p>
        </Panel>
        <Panel title={t('Cómo se decide el hardware', 'How the hardware is chosen')}>
          <ul className="flex flex-col gap-3 text-[13px] leading-relaxed text-fg-muted">
            <li className="flex gap-3">
              <Cpu className="mt-0.5 size-4 shrink-0 text-accent" />
              <span>
                {t(
                  'Varios agentes pueden compartir un mismo modelo de IA: no se necesita una computadora por agente. Cada agente tiene sus propias instrucciones, herramientas y permisos.',
                  'Several agents can share one AI model: there is no need for one computer per agent. Each agent has its own instructions, tools and permissions.',
                )}
              </span>
            </li>
            <li className="flex gap-3">
              <MemoryStick className="mt-0.5 size-4 shrink-0 text-accent" />
              <span>
                {t(
                  'Agregar equipos no combina su memoria para ejecutar modelos más grandes: sirve para separar cargas o dar redundancia, salvo con una arquitectura distribuida compatible.',
                  'Adding machines does not pool their memory to run larger models: it separates workloads or adds redundancy, unless a compatible distributed architecture is used.',
                )}
              </span>
            </li>
            <li className="flex gap-3">
              <Zap className="mt-0.5 size-4 shrink-0 text-accent" />
              <span>
                {t(
                  'La recomendación depende de cargas reales, concurrencia, memoria necesaria, latencia y pruebas de rendimiento medidas en el piloto, no del número de agentes.',
                  'The recommendation depends on real workloads, concurrency, required memory, latency and performance tests measured in the pilot, not on the number of agents.',
                )}
              </span>
            </li>
            <li className="flex gap-3">
              <Box className="mt-0.5 size-4 shrink-0 text-accent" />
              <span>
                {t(
                  'Una arquitectura local sigue necesitando internet para WhatsApp, un CRM en la nube y las APIs externas.',
                  'A local architecture still needs the internet for WhatsApp, a cloud CRM and external APIs.',
                )}
              </span>
            </li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function CatalogCompact({ options, selectedId, onSelect }: { options: HardwareOption[]; selectedId: string; onSelect: (id: string) => void }) {
  const { t, l, money } = useI18n();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[13px]">
        <thead>
          <tr className="text-left text-[12px] text-fg-muted">
            <th className="pb-2 font-medium">{t('Configuración', 'Configuration')}</th>
            <th className="pb-2 text-right font-medium">{t('Presupuesto', 'Budget')}</th>
            <th className="pb-2 pl-6 font-medium">{t('Uso recomendado', 'Recommended use')}</th>
            <th className="pb-2 text-right font-medium">{t('Estado', 'Status')}</th>
          </tr>
        </thead>
        <tbody>
          {options.map((o, i) => (
            <React.Fragment key={o.id}>
              {i > 0 && o.family === 'alternative' && options[i - 1].family === 'mac-mini' && (
                <tr>
                  <td colSpan={4} className="pb-1 pt-4 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                    {t('Otras computadoras', 'Other computers')}
                  </td>
                </tr>
              )}
              <tr onClick={() => onSelect(o.id)} className={cn('cursor-pointer border-t border-border transition-colors hover:bg-surface-2', o.id === selectedId && 'bg-accent-soft')}>
                <td className="py-2 font-medium">{o.label}</td>
                <td className="tabular py-2 text-right">
                  {money(o.priceMin, { code: false })}–{money(o.priceMax)}
                </td>
                <td className="py-2 pl-6 text-fg-muted">{l(o.use)}</td>
                <td className="py-2 text-right">
                  <VerifyBadge status={o.source.status} />
                </td>
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CatalogEditable({
  options,
  selectedId,
  onSelect,
  setOpt,
  setSrc,
}: {
  options: HardwareOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  setOpt: (id: string, patch: Partial<HardwareOption>) => void;
  setSrc: (id: string, patch: Partial<HardwareOption['source']>) => void;
}) {
  const { t, currency } = useI18n();
  return (
    <div className="-mx-2 overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[1480px] text-[13px]">
        <thead>
          <tr className="text-left text-[11.5px] text-fg-muted">
            <th className="px-2 pb-2 font-medium" />
            <th className="px-2 pb-2 font-medium">{t('Configuración', 'Configuration')}</th>
            <th className="px-2 pb-2 font-medium">{t('Procesador', 'Processor')}</th>
            <th className="px-2 pb-2 text-right font-medium">{t('Memoria GB', 'Memory GB')}</th>
            <th className="px-2 pb-2 text-right font-medium">{t('Almac. GB', 'Storage GB')}</th>
            <th className="px-2 pb-2 text-right font-medium">{t('Mínimo', 'Min')} ({currency})</th>
            <th className="px-2 pb-2 text-right font-medium">{t('Máximo', 'Max')} ({currency})</th>
            <th className="px-2 pb-2 text-right font-medium">{t('Lista', 'List')} ({currency})</th>
            <th className="px-2 pb-2 text-right font-medium">W</th>
            <th className="px-2 pb-2 font-medium">{t('Fuente (URL)', 'Source (URL)')}</th>
            <th className="px-2 pb-2 font-medium">{t('Consulta', 'Checked')}</th>
            <th className="px-2 pb-2 font-medium">{t('Estado', 'Status')}</th>
          </tr>
        </thead>
        <tbody>
          {options.map((o, i) => (
            <React.Fragment key={o.id}>
              {i > 0 && o.family === 'alternative' && options[i - 1].family === 'mac-mini' && (
                <tr>
                  <td colSpan={12} className="px-2 pb-1 pt-4 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                    {t('Otras computadoras', 'Other computers')}
                  </td>
                </tr>
              )}
              <tr className={cn('border-t border-border', o.id === selectedId && 'bg-accent-soft')}>
                <td className="px-2 py-1">
                  <input type="radio" name="hw-select" checked={o.id === selectedId} onChange={() => onSelect(o.id)} aria-label={o.label} className="size-4 accent-[var(--accent)]" />
                </td>
                <td className="min-w-48 px-1 py-1">
                  <CellText value={o.label} onChange={(v) => setOpt(o.id, { label: v })} aria-label={t('Configuración', 'Configuration')} />
                </td>
                <td className="min-w-52 px-1 py-1">
                  <CellText value={o.chip} onChange={(v) => setOpt(o.id, { chip: v })} aria-label={t('Procesador', 'Processor')} />
                </td>
                <td className="min-w-[76px] px-1 py-1">
                  <NumberField size="sm" kind="integer" value={o.memoryGB} onChange={(v) => v && setOpt(o.id, { memoryGB: v })} min={1} />
                </td>
                <td className="min-w-[88px] px-1 py-1">
                  <NumberField size="sm" kind="integer" value={o.storageGB} onChange={(v) => v && setOpt(o.id, { storageGB: v })} min={1} />
                </td>
                <td className="min-w-[120px] px-1 py-1">
                  <NumberField size="sm" kind="currency" suffix="" value={o.priceMin} onChange={(v) => setOpt(o.id, { priceMin: v ?? 0 })} min={0} />
                </td>
                <td className="min-w-[120px] px-1 py-1">
                  <NumberField size="sm" kind="currency" suffix="" value={o.priceMax} onChange={(v) => setOpt(o.id, { priceMax: v ?? 0 })} min={0} />
                </td>
                <td className="min-w-[120px] px-1 py-1">
                  <NumberField size="sm" kind="currency" suffix="" value={o.listPrice} allowNull onChange={(v) => setOpt(o.id, { listPrice: v })} min={0} />
                </td>
                <td className="min-w-[72px] px-1 py-1">
                  <NumberField size="sm" value={o.avgPowerW} onChange={(v) => setOpt(o.id, { avgPowerW: v ?? 0 })} min={0} />
                </td>
                <td className="min-w-44 px-1 py-1">
                  <CellText value={o.source.url} onChange={(v) => setSrc(o.id, { url: v })} placeholder="https://" aria-label={t('Fuente', 'Source')} />
                </td>
                <td className="min-w-[150px] px-1 py-1">
                  <CellText type="date" value={o.source.checkedAt ?? ''} onChange={(v) => setSrc(o.id, { checkedAt: v || null })} aria-label={t('Fecha de consulta', 'Check date')} />
                </td>
                <td className="min-w-[140px] px-1 py-1">
                  <VerifySelect value={o.source.status} onChange={(v) => setSrc(o.id, { status: v })} />
                </td>
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>
      <p className="mt-3 px-2 text-[12px] text-fg-subtle">
        {t(
          'Precios en MXN; no se actualizan automáticamente. Verificar en las páginas oficiales antes de cotizar.',
          'Prices in MXN; they are not updated automatically. Verify on official pages before quoting.',
        )}
      </p>
    </div>
  );
}
