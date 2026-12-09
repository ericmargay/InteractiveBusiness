// Section 15 — Personalized summary, generated from everything entered during the meeting,
// with the closing question and every export.
import * as React from 'react';
import { ArrowRight, ClipboardList, FileJson, FileSpreadsheet, FileText, Printer, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Note, Panel, SectionHeader, SectionShell, Stat, ToolOnly } from '@/components/common/Layout';
import { StatusBadge } from '@/components/common/Status';
import { toast } from '@/components/app/toast';
import { goTo } from '@/components/app/nav';
import { AGENT_BY_ID, type AgentId } from '@/config/agents';
import { FIELD_BY_ID } from '@/config/assessment';
import { DISCLAIMERS } from '@/config/disclaimers';
import { TIER_BY_ID, TIER_DEFS } from '@/config/modules';
import { PHASES } from '@/config/roadmap';
import { detectOpportunities } from '@/engine/opportunities';
import { clientName, exportAssessmentCSV, exportFinancialCSV, exportJSON, formatTracked } from '@/export/data';
import { INFRA_LABEL, SCENARIO_NAMES, infraLines, nextSteps, phaseWeeks, tierLabel } from '@/export/report';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { deriveCached, useDerived, useSession } from '@/state/hooks';
import { useApp } from '@/state/store';
import { ClosingHero } from './Closing';

const DIAG_FIELDS = ['branches', 'advisors', 'monthlyLeads', 'leadToSaleRate', 'monthlySales', 'avgPrice', 'commissionPct', 'contributionMarginPct', 'firstResponseMinutes', 'crmName'];

function ExportBar() {
  const { t, ctx, lang } = useI18n();
  const s = () => useApp.getState().session;
  const run = async (fn: () => void | Promise<void>, ok: string) => {
    try {
      await fn();
      useApp.getState().markSaved();
      toast(ok);
    } catch (e) {
      toast(t('No se pudo exportar: ', 'Export failed: ') + (e as Error).message, 'error');
    }
  };
  const items: { icon: React.ReactNode; label: string; sub: string; onClick: () => void; primary?: boolean }[] = [
    {
      icon: <FileText />,
      label: t('Propuesta en PDF', 'Proposal PDF'),
      sub: t('Documento para el cliente', 'Client-ready document'),
      primary: true,
      onClick: () => run(async () => (await import('@/export/pdf')).exportPDF(s(), deriveCached(s()), ctx), t('PDF generado', 'PDF generated')),
    },
    {
      icon: <Printer />,
      label: t('Versión imprimible', 'Printable version'),
      sub: t('Imprimir o guardar como PDF', 'Print or save as PDF'),
      onClick: () => run(async () => (await import('@/export/print')).printProposal(s(), deriveCached(s()), ctx), t('Vista imprimible abierta', 'Printable view opened')),
    },
    {
      icon: <FileSpreadsheet />,
      label: t('Resumen financiero', 'Financial summary'),
      sub: 'CSV',
      onClick: () => run(() => exportFinancialCSV(s(), deriveCached(s()), ctx), t('CSV financiero descargado', 'Financial CSV downloaded')),
    },
    {
      icon: <FileJson />,
      label: t('Configuración completa', 'Full configuration'),
      sub: t('JSON reimportable', 'Re-importable JSON'),
      onClick: () => run(() => exportJSON(s(), lang), t('Configuración exportada', 'Configuration exported')),
    },
    {
      icon: <ClipboardList />,
      label: t('Datos de la reunión', 'Meeting data'),
      sub: t('CSV del diagnóstico', 'Assessment CSV'),
      onClick: () => run(() => exportAssessmentCSV(s(), ctx), t('Datos de la reunión descargados', 'Meeting data downloaded')),
    },
  ];
  return (
    <Panel
      title={t('Exportar la propuesta', 'Export the proposal')}
      description={t('Cada exportación incluye fecha, moneda, versión, supuestos y advertencias sobre las estimaciones.', 'Every export includes date, currency, version, assumptions and disclaimers about the estimates.')}
    >
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {items.map((it) => (
          <button
            key={it.label}
            type="button"
            onClick={it.onClick}
            className={cn(
              'flex flex-col items-start gap-2 rounded-xl p-4 text-left transition-colors [&_svg]:size-5',
              it.primary ? 'bg-accent text-accent-fg hover:bg-accent/90' : 'bg-surface-2 hairline hover:bg-surface-3',
            )}
          >
            {it.icon}
            <span className="text-[13.5px] font-medium">{it.label}</span>
            <span className={cn('text-[12px]', it.primary ? 'text-accent-fg/80' : 'text-fg-muted')}>{it.sub}</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}

function Diagnosis() {
  const { t, l, ctx, pct } = useI18n();
  const s = useSession();
  const d = useDerived();
  const c = d.completeness;
  return (
    <Panel
      title={t('Diagnóstico de la operación', 'Operations assessment')}
      description={`${pct(c.pct, 0)} ${t('de la información recopilada', 'of the information collected')} · ${c.byStatus.confirmed} ${t('confirmados', 'confirmed')} · ${c.byStatus.estimate} ${t('estimados', 'estimated')} · ${c.byStatus.demo} demo`}
      actions={
        <Button size="sm" variant="ghost" onClick={() => goTo('diagnosis')}>
          {t('Editar', 'Edit')} <ArrowRight />
        </Button>
      }
    >
      <dl className="grid gap-x-6 sm:grid-cols-2">
        {DIAG_FIELDS.map((id) => (
          <div key={id} className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0">
            <dt className="min-w-0 text-[12.5px] leading-snug text-fg-muted">{l(FIELD_BY_ID[id].label)}</dt>
            <dd className="flex shrink-0 items-center gap-2">
              <span className="tabular text-[13px] font-medium">{formatTracked(s.assessment[id], id, ctx)}</span>
              <StatusBadge status={s.assessment[id]?.status ?? 'pending'} />
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function Opportunities() {
  const { t, l } = useI18n();
  const s = useSession();
  const ops = React.useMemo(() => detectOpportunities(s.assessment).slice(0, 5), [s.assessment]);
  const tone = { high: 'negative', medium: 'warning', low: 'neutral' } as const;
  return (
    <Panel title={t('Principales oportunidades', 'Main opportunities')} description={t('Detectadas a partir de los datos conocidos; los campos pendientes no generan conclusiones.', 'Detected from known data; pending fields produce no conclusions.')}>
      {ops.length === 0 ? (
        <p className="text-[13px] text-fg-muted">{t('Aún no hay datos suficientes para detectar oportunidades.', 'Not enough data yet to detect opportunities.')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {ops.map((o) => (
            <li key={o.id} className="flex gap-3">
              <Badge tone={tone[o.severity]} className="mt-0.5 h-fit">
                {o.severity === 'high' ? t('Alta', 'High') : o.severity === 'medium' ? t('Media', 'Medium') : t('Baja', 'Low')}
              </Badge>
              <div>
                <div className="text-[13.5px] font-medium">{l(o.title)}</div>
                <div className="text-[12.5px] leading-snug text-fg-muted">{l(o.opportunity)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Solution() {
  const { t, l, lang } = useI18n();
  const s = useSession();
  const d = useDerived();
  const arch = d.arch[s.infraMode];
  const agents = d.enabledAgents;
  return (
    <Panel
      title={t('Solución propuesta', 'Proposed solution')}
      actions={
        <Button size="sm" variant="ghost" onClick={() => goTo('proposal')}>
          {t('Configurar', 'Configure')} <ArrowRight />
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-[12px] text-fg-muted">{t('Nivel', 'Tier')}</span>
          <span className="text-[15px] font-semibold">{tierLabel(s, d, lang)}</span>
        </div>
        <div>
          <div className="mb-1.5 text-[12px] text-fg-muted">
            {agents.length} {t('agentes seleccionados', 'agents selected')}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {agents.map((id) => (
              <span key={id} className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] hairline">
                {l(AGENT_NAME[id])}
              </span>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="text-[12px] text-fg-muted">{t('Arquitectura propuesta', 'Proposed architecture')}</div>
            <div className="mt-0.5 text-[13.5px] font-medium">{INFRA_LABEL[lang][s.infraMode]}</div>
          </div>
          <div>
            <div className="text-[12px] text-fg-muted">{t('Infraestructura recomendada (provisional)', 'Recommended infrastructure (provisional)')}</div>
            <ul className="mt-0.5 text-[13px]">
              {infraLines(s, d, lang).map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
        {arch.flags.filter((f) => f.severity === 'warning').length > 0 && (
          <ul className="flex flex-col gap-1">
            {arch.flags
              .filter((f) => f.severity === 'warning')
              .map((f) => (
                <li key={f.code} className="flex items-start gap-2 text-[12px] text-fg-muted">
                  <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" /> {l(f.text)}
                </li>
              ))}
          </ul>
        )}
        <Note>{t('La infraestructura definitiva se elige en la fase 3 con mediciones reales; no se compra hardware antes.', 'The final infrastructure is chosen in phase 3 with real measurements; no hardware is bought before then.')}</Note>
      </div>
    </Panel>
  );
}

const AGENT_NAME = Object.fromEntries(Object.entries(AGENT_BY_ID).map(([k, v]) => [k, v.name])) as Record<AgentId, { es: string; en: string }>;

function Investment() {
  const { t, l, money, num, lang } = useI18n();
  const s = useSession();
  const d = useDerived();
  const P = d.proposal;
  const austere = P.ladder[0];
  const selTier = s.proposal.tier === 'custom' ? P.selection.base : s.proposal.tier;
  const selDef = selTier ? TIER_BY_ID[selTier] : null;
  const perMonth = t('/mes', '/mo');
  const rows: [string, string, string][] = [
    [t('Implementación (proveedor)', 'Implementation (provider)'), money(austere.setup), money(P.oneTimeOurs)],
    [t('Mensualidad (proveedor)', 'Monthly fee (provider)'), `${money(austere.monthly)}${perMonth}`, `${money(P.monthlyOurs)}${perMonth}`],
    [t('Agentes', 'Agents'), String(austere.agentCount), String(d.enabledAgents.length)],
    [t('Plazo estimado', 'Estimated timeline'), l(TIER_DEFS[0].timeline), selDef ? l(selDef.timeline) : '—'],
    [
      t('Operaciones para recuperar la implementación', 'Deals to recover the implementation'),
      austere.dealsToRecoverSetup === null ? '—' : num(austere.dealsToRecoverSetup, 2),
      d.unit ? num(P.oneTimeOurs / d.unit.contributionPerOp, 2) : '—',
    ],
  ];
  const fin = d.financial;
  return (
    <Panel
      title={t('Inversión y costo mensual', 'Investment and monthly cost')}
      description={t('MXN antes de IVA. La versión austera se muestra como alternativa de menor inversión.', 'MXN before VAT. The austere version is shown as the lowest-investment alternative.')}
    >
      <div className="grid grid-cols-2 gap-4">
        <Stat label={t('Inversión inicial considerada', 'Initial investment considered')} value={money(fin.costBasis.investment, { code: false })} sub={fin.costBasis.source === 'manual' ? t('Captura manual del simulador', 'Manual simulator input') : t('Propuesta + hardware del cliente', 'Proposal + client hardware')} />
        <Stat label={t('Costo mensual considerado', 'Monthly cost considered')} value={`${money(fin.costBasis.monthly, { code: false })}${perMonth}`} sub={t('Incluye servicios de terceros', 'Includes third-party services')} />
      </div>
      {fin.costBasis.source === 'manual' && (
        <Note tone="warning" className="mt-3">
          {t('El simulador usa montos capturados manualmente, distintos de la propuesta configurada.', 'The simulator uses manually entered amounts, different from the configured proposal.')}{' '}
          <button type="button" className="font-medium text-accent hover:underline" onClick={() => useApp.getState().mutate((x) => void (x.financial.costSource = 'proposal'))}>
            {t('Usar la propuesta', 'Use the proposal')}
          </button>
        </Note>
      )}
      <div className="mt-4 overflow-hidden rounded-xl hairline">
        <table className="w-full text-[13px]">
          <thead className="bg-surface-2 text-[12px] text-fg-muted">
            <tr>
              <th className="px-3 py-2 text-left font-medium" />
              <th className="px-3 py-2 text-right font-medium">{l(TIER_DEFS[0].name)}</th>
              <th className="px-3 py-2 text-right font-medium text-accent">{tierLabel(s, d, lang)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([a, b, c]) => (
              <tr key={a} className="border-t border-border">
                <td className="px-3 py-2 text-fg-muted">{a}</td>
                <td className="tabular px-3 py-2 text-right">{b}</td>
                <td className="tabular px-3 py-2 text-right font-medium">{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Projections() {
  const { t, money, pct, months, num, lang } = useI18n();
  const s = useSession();
  const d = useDerived();
  const fin = d.financial;
  const all = fin.funnelScenario ? [...fin.scenarios, fin.funnelScenario] : fin.scenarios;
  const H = s.financial.horizonMonths;
  const names = SCENARIO_NAMES[lang];
  if (!all.length)
    return (
      <Panel title={t('Proyecciones', 'Projections')}>
        <p className="text-[13px] text-fg-muted">
          {t('Faltan datos críticos', 'Critical data missing')}: {fin.missing.map((id) => FIELD_BY_ID[id].label[lang]).join(', ')}.
        </p>
      </Panel>
    );
  const active = fin.active;
  const be = active?.projection.steady.breakEvenAdditionalSales ?? null;
  const tone = (v: number | null) => (v === null ? '' : v < 0 ? 'text-negative' : v > 0 ? 'text-positive' : '');
  return (
    <Panel
      title={t('Proyecciones financieras', 'Financial projections')}
      description={
        fin.advanced
          ? t('Modelo avanzado: incluye desarrollo, piloto, adopción gradual y retraso de cierre.', 'Advanced model: includes development, pilot, gradual adoption and closing lag.')
          : t('Modelo simplificado: operación estable desde el primer mes. Las ventas fraccionarias son promedios.', 'Simplified model: steady operation from month one. Fractional sales are averages.')
      }
      actions={
        <Button size="sm" variant="ghost" onClick={() => goTo('roi')}>
          {t('Ver ROI', 'See ROI')} <ArrowRight />
        </Button>
      }
    >
      <div className="overflow-x-auto rounded-xl hairline">
        <table className="w-full min-w-[600px] text-[13px]">
          <thead className="bg-surface-2 text-[12px] text-fg-muted">
            <tr>
              <th className="px-3 py-2 text-left font-medium">{t('Escenario', 'Scenario')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Incremento', 'Increase')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Ventas adic./mes', 'Add. sales/mo')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Beneficio/mes', 'Benefit/mo')}</th>
              <th className="px-3 py-2 text-right font-medium">
                {t('Acumulado', 'Cumulative')} {H} {t('m', 'm')}
              </th>
              <th className="px-3 py-2 text-right font-medium">ROI</th>
              <th className="px-3 py-2 text-right font-medium">{t('Recuperación', 'Payback')}</th>
            </tr>
          </thead>
          <tbody>
            {all.map((x) => (
              <tr key={x.id} className={cn('border-t border-border', active?.id === x.id && 'bg-accent-soft/50')}>
                <td className="px-3 py-2 font-medium">
                  {names[x.id as keyof typeof names]}
                  {x.id === 'funnel' && <span className="ml-1 text-[11px] font-normal text-fg-subtle">({t('método alternativo', 'alternative method')})</span>}
                </td>
                <td className="tabular px-3 py-2 text-right">{pct(x.uplift, 0)}</td>
                <td className="tabular px-3 py-2 text-right">{num(x.projection.steady.additionalSales, 2)}</td>
                <td className={cn('tabular px-3 py-2 text-right', tone(x.projection.steady.monthlyBenefit))}>{money(x.projection.steady.monthlyBenefit)}</td>
                <td className={cn('tabular px-3 py-2 text-right font-medium', tone(x.projection.cumulativeBenefit))}>{money(x.projection.cumulativeBenefit)}</td>
                <td className={cn('tabular px-3 py-2 text-right', tone(x.projection.roiPct))}>{x.projection.roiPct === null ? '—' : pct(x.projection.roiPct / 100)}</td>
                <td className="tabular px-3 py-2 text-right">{x.projection.paybackMonths === null ? t('No en el horizonte', 'Not in horizon') : months(x.projection.paybackMonths)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Stat
          label={t('Punto de equilibrio operativo', 'Operating break-even')}
          value={be === null ? '—' : `${num(be, 2)} ${t('op./mes', 'deals/mo')}`}
          sub={t('Operaciones adicionales al mes que cubren el costo mensual neto de ahorros', 'Additional deals per month covering the monthly cost net of savings')}
          size="sm"
        />
        <Stat
          label={`${t('Recuperación estimada', 'Estimated payback')} · ${active ? names[active.id as keyof typeof names] : '—'}`}
          value={!active ? '—' : active.projection.paybackMonths === null ? t('No en el horizonte', 'Not within horizon') : months(active.projection.paybackMonths)}
          sub={t('Primer momento en que el flujo acumulado llega a cero', 'First point where cumulative cash flow reaches zero')}
          size="sm"
        />
      </div>
    </Panel>
  );
}

function Pending() {
  const { t, l } = useI18n();
  const d = useDerived();
  const list = d.completeness.criticalPending;
  return (
    <Panel title={t('Información pendiente de confirmar', 'Information pending confirmation')}>
      {list.length === 0 ? (
        <p className="text-[13px] text-fg-muted">{t('No hay variables críticas pendientes. Revise los datos marcados como estimación o demostración.', 'No critical variables pending. Review data marked as estimate or demo.')}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {list.map((f) => (
            <li key={f.id} className="flex items-center gap-2 text-[13px]">
              <span className="size-1.5 rounded-full bg-warning" /> {l(f.label)}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[12px] text-fg-muted">
        {d.completeness.byStatus.demo > 0 &&
          t(`${d.completeness.byStatus.demo} campos usan supuestos de demostración y deben reemplazarse por datos del cliente.`, `${d.completeness.byStatus.demo} fields use demo assumptions and must be replaced with client data.`)}
      </p>
    </Panel>
  );
}

function FirstPhase() {
  const { t, l, money, num } = useI18n();
  const s = useSession();
  const d = useDerived();
  const phases = s.roadmap.phases.filter((p) => p.id <= 2 && p.enabled);
  return (
    <Panel
      title={t('Alcance de la primera etapa', 'Scope of the first stage')}
      description={t('Fases 0 a 2: diagnóstico, prototipo y piloto. Sin compra de hardware.', 'Phases 0 to 2: discovery, prototype and pilot. No hardware purchase.')}
      actions={
        <Button size="sm" variant="ghost" onClick={() => goTo('implementation')}>
          {t('Plan', 'Plan')} <ArrowRight />
        </Button>
      }
    >
      <ol className="flex flex-col gap-3">
        {phases.map((p) => (
          <li key={p.id} className="rounded-xl bg-surface-2 p-3 hairline">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] font-medium">
                {t('Fase', 'Phase')} {p.id} · {l(PHASES[p.id].name)}
              </span>
              <span className="tabular shrink-0 text-[12px] text-fg-muted">
                {num(phaseWeeks(s, p.id))} {t('sem.', 'wk')} · {money(d.proposal.phaseBudgets[p.id] ?? 0)}
              </span>
            </div>
            <div className="mt-1 text-[12px] leading-snug text-fg-muted">{p.scope.map((x) => l(x)).join(' · ')}</div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function NextSteps() {
  const { t, lang } = useI18n();
  const s = useSession();
  const d = useDerived();
  return (
    <Panel title={t('Siguientes pasos', 'Next steps')}>
      <ol className="flex flex-col gap-2">
        {nextSteps(s, d, lang).map((x, i) => (
          <li key={i} className="flex gap-3 text-[13px] leading-snug">
            <span className="tabular flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">{i + 1}</span>
            {x}
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export default function SummarySection() {
  const { t, l, date } = useI18n();
  const s = useSession();
  const name = clientName(s);
  return (
    <SectionShell wide>
      <SectionHeader
        n={15}
        eyebrow={t('Resumen personalizado', 'Personalized summary')}
        title={name ?? t('Resumen de la propuesta', 'Proposal summary')}
        subtitle={`${t('Propuesta', 'Proposal')} v${s.meta.proposalVersion} · ${date(new Date().toISOString(), { dateStyle: 'long' })} · ${t('Preliminar hasta confirmar alcance. MXN antes de IVA, salvo indicación.', 'Preliminary until scope is confirmed. MXN before VAT unless stated.')}`}
        actions={s.meta.isDemo ? <Badge tone="accent">{t('Escenario de demostración: valores hipotéticos', 'Demo scenario: hypothetical values')}</Badge> : undefined}
      />
      <div className="flex flex-col gap-6">
        <ClosingHero />
        <div className="grid gap-4 xl:grid-cols-2">
          <Diagnosis />
          <Opportunities />
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <Solution />
          <Investment />
        </div>
        <Projections />
        <div className="grid gap-4 lg:grid-cols-3">
          <Pending />
          <FirstPhase />
          <NextSteps />
        </div>
        <ToolOnly>
          <ExportBar />
        </ToolOnly>
        <div className="rounded-2xl p-1">
          <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-fg-subtle">{t('Advertencias', 'Disclaimers')}</div>
          <ul className="mt-2 grid gap-1.5 text-[12px] leading-relaxed text-fg-muted md:grid-cols-2">
            {DISCLAIMERS.map((x, i) => (
              <li key={i}>· {l(x)}</li>
            ))}
          </ul>
        </div>
      </div>
    </SectionShell>
  );
}
