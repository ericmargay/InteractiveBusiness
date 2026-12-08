import * as React from 'react';
import { ChevronDown, Cloud, Cpu, ExternalLink as ExtIcon, Server, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Note, Panel, Stat } from '@/components/common/Layout';
import { FieldRow } from '@/components/common/Fields';
import { NumberField } from '@/components/common/NumberField';
import { VerifyBadge } from '@/components/common/Status';
import { PRICING } from '@/config/pricing';
import { cloudTotal, itemHours, itemMonthlyMXN, itemUnitPrice, scheduleComparison } from '@/engine/cloud';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMutate, useSession } from '@/state/hooks';
import type { CloudItem } from '@/state/schema';
import { CellText, ExternalLink, VerifySelect } from './shared';

const KIND_LABEL: Record<CloudItem['kind'], { es: string; en: string }> = {
  app: { es: 'Servidor de aplicaciones', en: 'Application server' },
  db: { es: 'Base de datos', en: 'Database' },
  gpu: { es: 'Inferencia con GPU', en: 'GPU inference' },
  api: { es: 'Modelos mediante API', en: 'Models via API' },
  storage: { es: 'Almacenamiento', en: 'Storage' },
  other: { es: 'Otro', en: 'Other' },
};

export function CloudTab() {
  const { t, money, num, lang } = useI18n();
  const s = useSession();
  const mutate = useMutate();
  const d = useDerived();
  const fx = s.meta.fx;
  const ai = d.ai.asConfigured?.totalMXN ?? null;
  const cloudCfg = s.comparison.cloud;
  const hybridCfg = s.comparison.hybrid;
  const totCloud = cloudTotal(s.cloud.items, fx.rate, cloudCfg.cloudItemIds, { excludeAi: true });
  const totHybrid = cloudTotal(s.cloud.items, fx.rate, hybridCfg.cloudItemIds, { excludeAi: true });
  const aiCloud = d.arch.cloud.aiMonthly;
  const aiHybrid = d.arch.hybrid.aiMonthly;
  const [open, setOpen] = React.useState<string | null>(null);

  const toggleIn = (arch: 'cloud' | 'hybrid', id: string, on: boolean) =>
    mutate((x) => {
      const ids = new Set(x.comparison[arch].cloudItemIds);
      if (on) ids.add(id);
      else ids.delete(id);
      x.comparison[arch].cloudItemIds = [...ids];
    });

  const concepts = [
    {
      icon: Server,
      title: t('Servidor de aplicaciones', 'Application server'),
      body: t('Ejecuta los agentes, la base de datos, las integraciones, automatizaciones y servicios web.', 'Runs the agents, database, integrations, automations and web services.'),
    },
    {
      icon: Sparkles,
      title: t('Modelos mediante API', 'Models via API'),
      body: t('Procesamiento de IA externo con proveedores como OpenAI, Anthropic o Google; se paga por consumo (tokens).', 'External AI processing with providers such as OpenAI, Anthropic or Google; billed by usage (tokens).'),
    },
    {
      icon: Cpu,
      title: t('Inferencia con GPU en la nube', 'Cloud GPU inference'),
      body: t('Servidores con GPU para ejecutar modelos propios o abiertos; se paga por hora encendida.', 'GPU servers to run own or open models; billed per hour running.'),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-3">
        {concepts.map((c) => (
          <Card key={c.title} className="p-5">
            <c.icon className="mb-3 size-5 text-accent" />
            <div className="text-[15px] font-semibold tracking-tight">{c.title}</div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-fg-muted">{c.body}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <Stat size="sm" label={t('Arquitectura nube · servicios', 'Cloud architecture · services')} value={money(totCloud.total)} sub={t('Al mes, sin consumo de IA', 'Per month, excluding AI usage')} />
        </Card>
        <Card className="p-4">
          <Stat size="sm" label={t('Arquitectura nube · IA', 'Cloud architecture · AI')} value={money(aiCloud)} sub={t('Todo el procesamiento externo', 'All processing external')} />
        </Card>
        <Card className="p-4">
          <Stat size="sm" label={t('Híbrida · servicios en nube', 'Hybrid · cloud services')} value={money(totHybrid.total)} sub={t('Complemento del equipo local', 'Complements the local machine')} />
        </Card>
        <Card className="p-4">
          <Stat size="sm" label={t('Híbrida · IA', 'Hybrid · AI')} value={money(aiHybrid)} sub={t('Con la parte local configurada', 'With the configured local share')} />
        </Card>
      </div>

      <Note tone="warning">
        {t(
          'Rangos exclusivamente ilustrativos y editables: no son cotizaciones verificadas de los proveedores mencionados. Los precios no se actualizan automáticamente; registre fuente, fecha de consulta y estado de cada precio.',
          'Purely illustrative, editable ranges: not verified quotes from the providers mentioned. Prices are not updated automatically; record the source, check date and status of each price.',
        )}
      </Note>

      <Panel
        title={t('Servicios de nube', 'Cloud services')}
        description={t('Marque qué servicios forman parte de cada arquitectura. Toque una fila para editar todos sus campos.', 'Tick which services belong to each architecture. Tap a row to edit all its fields.')}
      >
        <div className="-mx-2 overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] text-fg-muted">
                <th className="px-2 pb-2 font-medium">{t('Servicio', 'Service')}</th>
                <th className="px-2 pb-2 font-medium">{t('Tipo', 'Type')}</th>
                <th className="px-2 pb-2 text-right font-medium">{t('Rango', 'Range')}</th>
                <th className="px-2 pb-2 text-right font-medium">{t('Al mes', 'Per month')}</th>
                <th className="px-2 pb-2 text-center font-medium">{t('Nube', 'Cloud')}</th>
                <th className="px-2 pb-2 text-center font-medium">{t('Híbrida', 'Hybrid')}</th>
                <th className="px-2 pb-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {s.cloud.items.map((it) => {
                const monthly = itemMonthlyMXN(it, fx.rate, ai);
                const isOpen = open === it.id;
                const unit = it.pricing === 'hourly' ? t('/h', '/h') : t('/mes', '/mo');
                const range =
                  it.currency === 'USD'
                    ? `$${num(it.min, 2)}–$${num(it.max, 2)} USD${unit}`
                    : `${money(it.min, { code: false })}–${money(it.max)}${unit}`;
                return (
                  <React.Fragment key={it.id}>
                    <tr className={cn('border-t border-border', isOpen && 'bg-surface-2/60')}>
                      <td className="px-2 py-2">
                        <button type="button" onClick={() => setOpen(isOpen ? null : it.id)} className="flex items-center gap-2 text-left font-medium hover:text-accent">
                          <ChevronDown className={cn('size-4 text-fg-subtle transition-transform', isOpen && 'rotate-180')} />
                          {it.label[lang]}
                        </button>
                        <div className="pl-6 text-[11.5px] text-fg-subtle">{it.provider || '—'}</div>
                      </td>
                      <td className="px-2 py-2 text-fg-muted">{KIND_LABEL[it.kind][lang]}</td>
                      <td className="tabular px-2 py-2 text-right text-fg-muted">{it.linkedToAi ? t('Calculadora de IA', 'AI calculator') : range}</td>
                      <td className="tabular px-2 py-2 text-right font-medium">
                        {monthly === null ? t('Pendiente', 'Pending') : money(monthly)}
                        {it.currency === 'USD' && !it.linkedToAi && monthly !== null && <div className="text-[11px] font-normal text-fg-subtle">${num(monthly / fx.rate, 2)} USD</div>}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {it.linkedToAi ? (
                          <span className="text-[11px] text-fg-subtle">{t('aparte', 'separate')}</span>
                        ) : (
                          <Checkbox checked={s.comparison.cloud.cloudItemIds.includes(it.id)} onCheckedChange={(v) => toggleIn('cloud', it.id, v === true)} aria-label={t('Incluir en nube', 'Include in cloud')} />
                        )}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {it.linkedToAi ? (
                          <span className="text-[11px] text-fg-subtle">{t('aparte', 'separate')}</span>
                        ) : (
                          <Checkbox checked={s.comparison.hybrid.cloudItemIds.includes(it.id)} onCheckedChange={(v) => toggleIn('hybrid', it.id, v === true)} aria-label={t('Incluir en híbrida', 'Include in hybrid')} />
                        )}
                      </td>
                      <td className="px-2 py-2 text-right">
                        <VerifyBadge status={it.source.status} />
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-surface-2/60">
                        <td colSpan={7} className="px-3 pb-4 pt-1">
                          <ItemEditor item={it} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12px] text-fg-subtle">
          {t(
            'El consumo de IA se calcula en la pestaña «Consumo de IA» y se suma por separado en cada arquitectura (no se cuenta dos veces).',
            'AI usage is computed in the "AI consumption" tab and added separately per architecture (never counted twice).',
          )}
        </p>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <OnDemandPanel />
        <Panel title={t('Tipo de cambio', 'Exchange rate')} description={t('Se usa para convertir precios en USD (GPU por hora, APIs).', 'Used to convert USD prices (GPU per hour, APIs).')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <FieldRow label={t('MXN por USD', 'MXN per USD')}>
              <NumberField value={fx.rate} decimals={4} min={0.0001} onChange={(v) => v && mutate((x) => void (x.meta.fx.rate = v))} />
            </FieldRow>
            <FieldRow label={t('Fecha', 'Date')}>
              <Input type="date" value={fx.date ?? ''} onChange={(e) => mutate((x) => void (x.meta.fx.date = e.target.value || null))} />
            </FieldRow>
            <FieldRow label={t('Origen', 'Source')} className="sm:col-span-2">
              <Input value={fx.source} onChange={(e) => mutate((x) => void (x.meta.fx.source = e.target.value))} />
            </FieldRow>
            <label className="flex items-center gap-2.5 text-[13px] text-fg-muted sm:col-span-2">
              <Switch checked={fx.isReal} onCheckedChange={(v) => mutate((x) => void (x.meta.fx.isReal = v))} />
              {fx.isReal ? t('Valor real con fecha y origen', 'Real value with date and source') : t('Supuesto editable (no es un tipo de cambio oficial)', 'Editable assumption (not an official rate)')}
            </label>
          </div>
        </Panel>
      </div>

      <Panel title={t('Páginas oficiales de precios', 'Official pricing pages')} description={t('Para verificar y registrar precios. La aplicación no consulta ni actualiza precios automáticamente.', 'To verify and record prices. The app does not fetch or update prices automatically.')}>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {PRICING.providers.map((p) => (
            <a
              key={p.id}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[13px] hairline transition-colors hover:bg-surface-2"
            >
              <span className="flex items-center gap-2">
                <Cloud className="size-4 text-fg-subtle" />
                {p.name}
                <span className="rounded-full bg-surface-2 px-1.5 text-[10.5px] text-fg-subtle">
                  {p.kind === 'cloud' ? t('nube', 'cloud') : p.kind === 'gpu' ? 'GPU' : p.kind === 'ai' ? 'API IA' : 'hardware'}
                </span>
              </span>
              <ExtIcon className="size-3.5 text-fg-subtle group-hover:text-accent" />
            </a>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function ItemEditor({ item }: { item: CloudItem }) {
  const { t, lang } = useI18n();
  const mutate = useMutate();
  const set = (patch: Partial<CloudItem>) =>
    mutate((x) => {
      const it = x.cloud.items.find((y) => y.id === item.id);
      if (it) Object.assign(it, patch);
    });
  const setSrc = (patch: Partial<CloudItem['source']>) =>
    mutate((x) => {
      const it = x.cloud.items.find((y) => y.id === item.id);
      if (it) Object.assign(it.source, patch);
    });
  const priceKind = item.currency === 'USD' ? 'usd' : 'currency';
  return (
    <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-4">
      {item.kind === 'api' && (
        <label className="flex items-center gap-2.5 text-[13px] text-fg-muted sm:col-span-2 lg:col-span-4">
          <Switch checked={item.linkedToAi} onCheckedChange={(v) => set({ linkedToAi: v })} />
          {t('Usar el resultado de la calculadora de consumo de IA', 'Use the result of the AI consumption calculator')}
        </label>
      )}
      <FieldRow label={t('Nombre', 'Name')}>
        <Input value={item.label[lang]} onChange={(e) => set({ label: { ...item.label, [lang]: e.target.value } })} />
      </FieldRow>
      <FieldRow label={t('Proveedor', 'Provider')}>
        <Input value={item.provider} onChange={(e) => set({ provider: e.target.value })} />
      </FieldRow>
      <FieldRow label={t('Región', 'Region')}>
        <Input value={item.region} onChange={(e) => set({ region: e.target.value })} />
      </FieldRow>
      <FieldRow label={t('Tipo de instancia', 'Instance type')}>
        <Input value={item.instanceType} onChange={(e) => set({ instanceType: e.target.value })} placeholder="—" />
      </FieldRow>
      <FieldRow label="CPU">
        <Input value={item.cpu} onChange={(e) => set({ cpu: e.target.value })} placeholder="—" />
      </FieldRow>
      <FieldRow label="RAM (GB)">
        <NumberField value={item.ramGB} allowNull onChange={(v) => set({ ramGB: v })} min={0} />
      </FieldRow>
      <FieldRow label="GPU">
        <Input value={item.gpu} onChange={(e) => set({ gpu: e.target.value })} placeholder="—" />
      </FieldRow>
      <FieldRow label={t('Cobro', 'Billing')}>
        <Segmented
          size="sm"
          value={item.pricing}
          onChange={(v) => set({ pricing: v })}
          options={[
            { value: 'monthly', label: t('Mensual', 'Monthly') },
            { value: 'hourly', label: t('Por hora', 'Hourly') },
          ]}
        />
      </FieldRow>
      <FieldRow label={t('Moneda', 'Currency')}>
        <Segmented
          size="sm"
          value={item.currency}
          onChange={(v) => set({ currency: v })}
          options={[
            { value: 'MXN', label: 'MXN' },
            { value: 'USD', label: 'USD' },
          ]}
        />
      </FieldRow>
      <FieldRow label={t('Mínimo', 'Min')}>
        <NumberField kind={priceKind} decimals={item.currency === 'USD' ? 2 : undefined} value={item.min} onChange={(v) => set({ min: v ?? 0 })} min={0} />
      </FieldRow>
      <FieldRow label={t('Máximo', 'Max')}>
        <NumberField kind={priceKind} decimals={item.currency === 'USD' ? 2 : undefined} value={item.max} onChange={(v) => set({ max: v ?? 0 })} min={0} />
      </FieldRow>
      <FieldRow label={t('Precio usado', 'Price used')}>
        <Segmented
          size="sm"
          value={item.priceMode}
          onChange={(v) => set({ priceMode: v })}
          options={[
            { value: 'min', label: t('Mín', 'Min') },
            { value: 'mid', label: t('Medio', 'Mid') },
            { value: 'max', label: t('Máx', 'Max') },
            { value: 'custom', label: t('Propio', 'Custom') },
          ]}
        />
      </FieldRow>
      {item.priceMode === 'custom' && (
        <FieldRow label={item.pricing === 'hourly' ? t('Costo por hora', 'Cost per hour') : t('Costo mensual', 'Monthly cost')}>
          <NumberField kind={priceKind} decimals={item.currency === 'USD' ? 2 : undefined} value={item.customPrice} allowNull onChange={(v) => set({ customPrice: v })} min={0} />
        </FieldRow>
      )}
      {item.pricing === 'hourly' && (
        <>
          <FieldRow label={t('Funcionamiento', 'Schedule')}>
            <Segmented
              size="sm"
              value={item.schedule}
              onChange={(v) => set({ schedule: v })}
              options={[
                { value: 'always', label: t('Continuo', 'Always on') },
                { value: 'onDemand', label: t('Bajo demanda', 'On demand') },
              ]}
            />
          </FieldRow>
          <FieldRow label={t('Horas al mes (bajo demanda)', 'Hours per month (on demand)')}>
            <NumberField value={item.onDemandHours} onChange={(v) => set({ onDemandHours: v ?? 0 })} min={0} max={744} suffix="h" />
          </FieldRow>
        </>
      )}
      <FieldRow label={t('Número de servidores', 'Number of servers')}>
        <NumberField kind="integer" value={item.quantity} onChange={(v) => set({ quantity: v ?? 0 })} min={0} />
      </FieldRow>
      <FieldRow label={t('Redundancia (×)', 'Redundancy (×)')} hint={t('1 = sin réplica; 2 = servidor duplicado.', '1 = no replica; 2 = duplicated server.')}>
        <NumberField value={item.redundancy} decimals={1} onChange={(v) => set({ redundancy: Math.max(1, v ?? 1) })} min={1} max={3} />
      </FieldRow>
      <FieldRow label={t('Almacenamiento (GB)', 'Storage (GB)')}>
        <NumberField kind="integer" value={item.storageGB} onChange={(v) => set({ storageGB: v ?? 0 })} min={0} />
      </FieldRow>
      <FieldRow label={t('Costo de almacenamiento / mes', 'Storage cost / month')}>
        <NumberField kind="currency" value={item.storageCost} onChange={(v) => set({ storageCost: v ?? 0 })} min={0} />
      </FieldRow>
      <FieldRow label={t('Tráfico de red / mes', 'Network traffic / month')}>
        <NumberField kind="currency" value={item.trafficCost} onChange={(v) => set({ trafficCost: v ?? 0 })} min={0} />
      </FieldRow>
      <FieldRow label={t('Respaldos / mes', 'Backups / month')}>
        <NumberField kind="currency" value={item.backupCost} onChange={(v) => set({ backupCost: v ?? 0 })} min={0} />
      </FieldRow>
      <FieldRow label={t('Costos adicionales / mes', 'Additional costs / month')}>
        <NumberField kind="currency" value={item.extraCost} onChange={(v) => set({ extraCost: v ?? 0 })} min={0} />
      </FieldRow>
      <FieldRow label={t('Fuente (URL)', 'Source (URL)')} className="lg:col-span-2">
        <div className="flex items-center gap-2">
          <div className="flex-1 rounded-lg bg-surface-2 hairline">
            <CellText value={item.source.url} onChange={(v) => setSrc({ url: v })} placeholder="https://" />
          </div>
          {item.source.url && (
            <ExternalLink href={item.source.url} className="shrink-0 text-[12px]">
              {t('abrir', 'open')}
            </ExternalLink>
          )}
        </div>
      </FieldRow>
      <FieldRow label={t('Fecha de consulta', 'Check date')}>
        <Input type="date" value={item.source.checkedAt ?? ''} onChange={(e) => setSrc({ checkedAt: e.target.value || null })} />
      </FieldRow>
      <FieldRow label={t('Estado de verificación', 'Verification status')}>
        <VerifySelect value={item.source.status} onChange={(v) => setSrc({ status: v })} />
      </FieldRow>
      <FieldRow label={t('Nota', 'Note')} className="sm:col-span-2 lg:col-span-4">
        <Input value={item.source.note ?? ''} onChange={(e) => setSrc({ note: e.target.value })} />
      </FieldRow>
    </div>
  );
}

function OnDemandPanel() {
  const { t, money, num, lang } = useI18n();
  const s = useSession();
  const mutate = useMutate();
  const hourly = s.cloud.items.filter((i) => i.pricing === 'hourly');
  const [id, setId] = React.useState(hourly[0]?.id ?? '');
  const it = hourly.find((i) => i.id === id) ?? hourly[0];
  if (!it)
    return (
      <Panel title={t('Continuo frente a bajo demanda', 'Always-on vs on-demand')}>
        <p className="text-[13px] text-fg-muted">{t('No hay servicios con cobro por hora.', 'No hourly-billed services.')}</p>
      </Panel>
    );
  const cmp = scheduleComparison(it, s.meta.fx.rate)!;
  const max = Math.max(cmp.alwaysOn, 1);
  const unitMXN = it.currency === 'USD' ? itemUnitPrice(it) * s.meta.fx.rate : itemUnitPrice(it);
  return (
    <Panel
      title={t('Continuo frente a bajo demanda', 'Always-on vs on-demand')}
      description={t('Instancias que solo se encienden cuando se necesitan (p. ej., procesamiento por lotes con GPU).', 'Instances that only run when needed (e.g. batch GPU processing).')}
      actions={
        hourly.length > 1 ? (
          <Select className="w-44" value={it.id} onValueChange={setId} options={hourly.map((h) => ({ value: h.id, label: h.label[lang] }))} />
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        <div className="text-[12px] text-fg-muted">
          {it.label[lang]} · {money(unitMXN, { decimals: 2 })}/h ({it.currency === 'USD' ? `$${num(itemUnitPrice(it), 2)} USD/h` : 'MXN'}) × {num(it.quantity * it.redundancy)}
        </div>
        {[
          { label: t('Continuo (730 h/mes)', 'Always on (730 h/mo)'), v: cmp.alwaysOn, color: 'var(--series-2)' },
          { label: t(`Bajo demanda (${num(it.onDemandHours)} h/mes)`, `On demand (${num(it.onDemandHours)} h/mo)`), v: cmp.onDemand, color: 'var(--series-1)' },
        ].map((r) => (
          <div key={r.label}>
            <div className="mb-1.5 flex justify-between text-[12.5px]">
              <span className="text-fg-muted">{r.label}</span>
              <span className="tabular font-medium">{money(r.v)}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-surface-3">
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(r.v / max) * 100}%`, background: r.color }} />
            </div>
          </div>
        ))}
        <FieldRow label={t('Horas de uso al mes', 'Hours of use per month')}>
          <NumberField
            value={it.onDemandHours}
            onChange={(v) => mutate((x) => void (x.cloud.items.find((y) => y.id === it.id)!.onDemandHours = Math.min(744, v ?? 0)))}
            min={0}
            max={744}
            suffix="h"
          />
        </FieldRow>
        <div className="text-[12.5px] text-fg-muted">
          {t('Diferencia mensual:', 'Monthly difference:')} <span className="tabular font-medium text-positive">{money(cmp.savings)}</span>
          {' · '}
          {t('En uso actual:', 'Current setting:')} {it.schedule === 'always' ? t('continuo', 'always on') : t('bajo demanda', 'on demand')} ({num(itemHours(it))} h)
        </div>
      </div>
    </Panel>
  );
}
