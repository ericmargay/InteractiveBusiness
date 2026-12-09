import * as React from 'react';
import { ArrowRightLeft, CalendarClock, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Note, Panel, Stat } from '@/components/common/Layout';
import { MARKET_RANGES } from '@/config/modules';
import { LINE_CATEGORY_LABEL, type Billing, type LineCategory } from '@/engine/proposal';
import { BILLING_LABEL, isMonthlyItem, tierLabel } from '@/export/report';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived } from '@/state/hooks';
import { useApp } from '@/state/store';
import { goTo } from '@/components/app/nav';

const BILLING_COLOR: Record<Billing, string> = { ours: 'var(--accent)', included: 'var(--positive)', thirdParty: 'var(--fg-subtle)' };

export function BillingBadge({ billing }: { billing: Billing }) {
  const { lang } = useI18n();
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-fg-muted hairline">
      <span className="size-1.5 rounded-full" style={{ background: BILLING_COLOR[billing] }} />
      {BILLING_LABEL[lang][billing]}
    </span>
  );
}

/** Totals of the current selection + link to the financial simulator. */
export function SelectionSummary() {
  const { t, money, lang } = useI18n();
  const d = useDerived();
  const s = useApp((st) => st.session);
  const mutate = useApp((st) => st.mutate);
  const P = d.proposal;
  const usesProposal = s.financial.costSource === 'proposal';
  const mode = useApp((st) => st.ui.mode);
  const perMonth = t('/mes', '/mo');
  return (
    <Panel
      title={`${t('Propuesta seleccionada', 'Selected proposal')}: ${tierLabel(s, d, lang)}`}
      description={t('Montos en MXN antes de IVA, salvo indicación. Preliminar hasta confirmar alcance.', 'MXN amounts before VAT unless stated. Preliminary until scope is confirmed.')}
    >
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label={t('Implementación', 'Implementation')} value={money(P.oneTimeOurs, { code: false })} sub={P.discount > 0 ? `${t('Incluye descuento de', 'Includes discount of')} ${money(P.discount)}` : t('Pago único del proveedor', 'Provider one-time')} size="lg" />
        <Stat label={t('Mensualidad', 'Monthly fee')} value={`${money(P.monthlyOurs, { code: false })}${perMonth}`} sub={P.monthlyIncludedInFee > 0 ? `${t('Incluye', 'Includes')} ${money(P.monthlyIncludedInFee)} ${t('de nube/IA', 'of cloud/AI')}` : t('Licencia, mantenimiento y soporte', 'License, maintenance and support')} size="lg" />
        <Stat label={t('Pagos directos a terceros', 'Direct third-party payments')} value={money(P.oneTimeThirdParty, { code: false })} sub={`+ ${money(P.monthlyThirdParty)}${perMonth} ${t('(hardware, energía, nube, IA, WhatsApp)', '(hardware, energy, cloud, AI, WhatsApp)')}`} size="lg" tone="muted" />
        <Stat
          label={t('Costo total para el cliente', 'Total client cost')}
          value={money(P.clientInvestment, { code: false })}
          sub={`+ ${money(P.clientMonthly)}${perMonth} · ${P.aiUnknown ? t('consumo de IA pendiente', 'AI consumption pending') : t('base del ROI', 'ROI basis')}`}
          size="lg"
          tone="accent"
        />
      </div>
      <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 md:flex-row md:items-center md:justify-between">
        <div className="text-[12.5px] text-fg-muted">
          {t('El simulador financiero usa', 'The financial simulator uses')}:{' '}
          <span className="font-medium text-fg">
            {usesProposal
              ? t('esta propuesta', 'this proposal')
              : `${t('captura manual', 'manual input')} (${money(s.financial.manualInvestment)} + ${money(s.financial.manualMonthlyCost)}${perMonth})`}
          </span>
        </div>
        <div className="flex gap-2">
          {!usesProposal && mode === 'consulting' && (
            <Button size="sm" variant="accent" onClick={() => mutate((st) => void (st.financial.costSource = 'proposal'))}>
              <ArrowRightLeft /> {t('Usar esta propuesta en el simulador financiero', 'Use this proposal in the financial simulator')}
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => goTo('roi')}>
            {t('Ver retorno de inversión', 'See return on investment')}
          </Button>
        </div>
      </div>
    </Panel>
  );
}

const CAT_ORDER: LineCategory[] = ['development', 'integrations', 'hardware', 'cloud', 'recurring', 'variable', 'support', 'optional'];

export function BreakdownPanel() {
  const { t, l, money, pct } = useI18n();
  const d = useDerived();
  const taxRate = useApp((s) => s.session.proposal.taxRate);
  const P = d.proposal;
  const [open, setOpen] = React.useState<LineCategory | null>(null);
  const totalSetup = P.byCategory.reduce((a, b) => a + b.setup, 0) - P.discount;
  const totalMonthly = P.byCategory.reduce((a, b) => a + b.monthly, 0);
  return (
    <Panel
      title={t('Desglose de costos', 'Cost breakdown')}
      description={t('Toque una categoría para ver sus conceptos y cómo se factura cada uno.', 'Tap a category to see its items and how each one is billed.')}
    >
      <div className="overflow-x-auto rounded-xl hairline">
        <table className="w-full min-w-[560px] text-[13px]">
          <thead className="bg-surface-2 text-left text-[12px] text-fg-muted">
            <tr>
              <th className="px-3 py-2 font-medium">{t('Categoría', 'Category')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Pago único', 'One-time')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Mensual', 'Monthly')}</th>
            </tr>
          </thead>
          <tbody>
            {CAT_ORDER.map((c) => {
              const b = P.byCategory.find((x) => x.category === c)!;
              const lines = P.lines.filter((x) => x.category === c);
              const empty = b.setup === 0 && b.monthly === 0;
              const isOpen = open === c;
              return (
                <React.Fragment key={c}>
                  <tr className={cn('border-t border-border', !empty && 'cursor-pointer hover:bg-surface-2/50', empty && 'text-fg-subtle')} onClick={() => !empty && setOpen(isOpen ? null : c)}>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1.5">
                        {!empty && (isOpen ? <ChevronUp className="size-3.5 text-fg-subtle" /> : <ChevronDown className="size-3.5 text-fg-subtle" />)}
                        {l(LINE_CATEGORY_LABEL[c])}
                        {c === 'optional' && empty && <span className="text-[11px]">· {t('ninguno activo', 'none active')}</span>}
                      </span>
                    </td>
                    <td className="tabular px-3 py-2 text-right">{b.setup ? money(b.setup) : '—'}</td>
                    <td className="tabular px-3 py-2 text-right">{b.monthly ? money(b.monthly) : '—'}</td>
                  </tr>
                  {isOpen &&
                    lines.map((x) => (
                      <tr key={x.id} className="bg-surface-2/40 text-[12.5px]">
                        <td className="py-1.5 pl-9 pr-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-fg-muted">{l(x.label)}</span>
                            <BillingBadge billing={x.billing} />
                          </div>
                          {x.note && <div className="text-[11px] text-fg-subtle">{l(x.note)}</div>}
                        </td>
                        <td className="tabular px-3 py-1.5 text-right text-fg-muted">{x.setup ? money(x.setup) : '—'}</td>
                        <td className="tabular px-3 py-1.5 text-right text-fg-muted">{x.monthly ? money(x.monthly) : '—'}</td>
                      </tr>
                    ))}
                </React.Fragment>
              );
            })}
            {P.discount > 0 && (
              <tr className="border-t border-border text-positive">
                <td className="px-3 py-2">{t('Descuento comercial', 'Commercial discount')}</td>
                <td className="tabular px-3 py-2 text-right">{money(-P.discount)}</td>
                <td className="px-3 py-2 text-right">—</td>
              </tr>
            )}
            <tr className="border-t border-border-strong font-medium">
              <td className="px-3 py-2">{t('Subtotal antes de IVA', 'Subtotal before VAT')}</td>
              <td className="tabular px-3 py-2 text-right">{money(totalSetup)}</td>
              <td className="tabular px-3 py-2 text-right">{money(totalMonthly)}</td>
            </tr>
            <tr className="border-t border-border text-fg-muted">
              <td className="px-3 py-2">
                {t('Impuestos', 'Taxes')} · IVA {pct(taxRate, 0)} {t('sobre cargos del proveedor', 'on provider charges')}
              </td>
              <td className="tabular px-3 py-2 text-right">{money(P.taxOneTime)}</td>
              <td className="tabular px-3 py-2 text-right">{money(P.taxMonthly)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <BillingBadge billing="ours" />
        <BillingBadge billing="included" />
        <BillingBadge billing="thirdParty" />
      </div>
      {P.aiUnknown && <Note className="mt-3" tone="warning">{t('El consumo de IA está pendiente: faltan los prospectos mensuales en el diagnóstico.', 'AI consumption is pending: monthly leads are missing in the assessment.')}</Note>}
    </Panel>
  );
}

export function SchedulePanel() {
  const { t, l, money } = useI18n();
  const d = useDerived();
  const kind = { oneTime: t('Único', 'One-time'), monthly: t('Mensual', 'Monthly'), thirdParty: t('Tercero', 'Third party') };
  return (
    <Panel title={<span className="flex items-center gap-2"><CalendarClock className="size-4 text-fg-muted" />{t('Calendario de pagos', 'Payment schedule')}</span>}>
      <ol className="relative flex flex-col gap-3 border-l border-border pl-5">
        {d.proposal.schedule.map((x, i) => (
          <li key={i} className="relative">
            <span className={cn('absolute -left-[25px] top-1.5 size-2.5 rounded-full ring-4 ring-surface', x.kind === 'oneTime' ? 'bg-accent' : x.kind === 'monthly' ? 'bg-positive' : 'bg-fg-subtle')} />
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="text-[13px] font-medium">{l(x.label)}</span>
              <span className="tabular text-[14px] font-semibold">
                {money(x.amount)}
                {isMonthlyItem(x) ? t('/mes', '/mo') : ''}
              </span>
            </div>
            <div className="text-[12px] text-fg-muted">
              {l(x.when)} · {kind[x.kind]}
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function MarketRanges() {
  const { t, l, money } = useI18n();
  const d = useDerived();
  const max = Math.max(...MARKET_RANGES.map((r) => r.max)) * 1.05;
  const cur = d.proposal.oneTimeOurs;
  const pos = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  return (
    <Panel
      title={t('Rangos de referencia del mercado', 'Market reference ranges')}
      description={t('Estimaciones propias para desarrollos de este tipo (MXN, sin IVA ni hardware). La línea marca la propuesta actual.', 'Own estimates for this kind of development (MXN, before VAT and hardware). The line marks the current proposal.')}
    >
      <div className="relative flex flex-col gap-3 pt-6">
        {MARKET_RANGES.map((r) => (
          <div key={r.name.es} className="grid grid-cols-[150px_1fr] items-center gap-3 text-[12.5px]">
            <div>
              <div className="font-medium">{l(r.name)}</div>
              <div className="text-[11px] text-fg-subtle">{l(r.duration)}</div>
            </div>
            <div className="relative h-7 rounded-md bg-surface-2">
              <div className="absolute inset-y-1 rounded bg-series-1/35" style={{ left: pos(r.min), width: `calc(${pos(r.max)} - ${pos(r.min)})` }} />
              <div className="tabular absolute inset-y-0 flex items-center whitespace-nowrap px-1.5 text-[11px] text-fg-muted" style={{ left: pos(r.max) }}>
                {money(r.min, { compact: true, code: false })}–{money(r.max, { compact: true, code: false })}
              </div>
            </div>
          </div>
        ))}
        <div className="pointer-events-none absolute inset-y-0 left-[162px] right-0">
          <div className="absolute inset-y-0 w-0.5 bg-accent" style={{ left: pos(cur) }}>
            <span className="tabular absolute top-0 -translate-x-1/2 whitespace-nowrap rounded bg-accent px-1.5 py-0.5 text-[10px] font-medium text-accent-fg">{money(cur, { compact: true, code: false })}</span>
          </div>
        </div>
      </div>
    </Panel>
  );
}
