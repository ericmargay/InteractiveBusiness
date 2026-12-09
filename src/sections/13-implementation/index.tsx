// Section 13 — Implementation strategy: gradual phases, pilot before any purchase, editable
// timeline and budgets, and the KPI dashboard used to validate success.
import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CalendarClock, Check, CircleDollarSign, Flag, Plus, RefreshCw, Rocket, ShoppingCart, Trash2, X } from 'lucide-react';
import { Detail, DetailsToggle, Note, Panel, SectionHeader, SectionShell, Stat, ToolOnly } from '@/components/common/Layout';
import { NumberField } from '@/components/common/NumberField';
import { SliderField } from '@/components/common/Fields';
import { toast } from '@/components/app/toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { PHASES } from '@/config/roadmap';
import type { LText } from '@/config/types';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMode } from '@/state/hooks';
import type { PhaseState } from '@/state/schema';
import { useApp } from '@/state/store';
import { SECTIONS } from '../registry';
import { Kpis } from './Kpis';
import { addDays, computeSchedule, financialSync } from './schedule';

const DEF = SECTIONS[12];
/** Date-only ISO strings are parsed as UTC midnight (one day early in Mexico): format them at local noon. */
const day = (iso: string) => `${iso}T12:00:00`;

/** Phase identity colors (fixed per phase). */
const PHASE_TONE: Record<number, string> = {
  0: 'var(--series-1)',
  1: 'var(--series-1)',
  2: 'var(--series-1)',
  3: 'var(--warning)',
  4: 'var(--positive)',
  5: 'var(--series-muted)',
};

export default function ImplementationSection() {
  const { t, l, money, date, num } = useI18n();
  const mode = useMode();
  const d = useDerived();
  const roadmap = useApp((s) => s.session.roadmap);
  const mutate = useApp((s) => s.mutate);
  const [selected, setSelected] = React.useState(2);
  const sched = React.useMemo(() => computeSchedule(roadmap.phases, roadmap.pilotDays, roadmap.startDate), [roadmap]);
  const pilotBudget = [0, 1, 2].reduce((a, id) => a + (roadmap.phases[id].enabled ? (d.proposal.phaseBudgets[id] ?? 0) : 0), 0);
  const totalBudget = roadmap.phases.reduce((a, p) => a + (p.enabled ? (d.proposal.phaseBudgets[p.id] ?? 0) : 0), 0);

  return (
    <SectionShell wide>
      <SectionHeader
        n={DEF.n}
        eyebrow={t('Estrategia de desarrollo', 'Development strategy')}
        title={t('Implementación gradual, sin apuestas', 'Gradual implementation, no blind bets')}
        subtitle={t(
          'Primero se valida con datos reales; la infraestructura se elige después, cuando se conocen los requerimientos medidos.',
          'Validate with real data first; infrastructure is chosen afterwards, once requirements have been measured.',
        )}
        actions={<DetailsToggle />}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <PromiseCard
          icon={ShoppingCart}
          tone="positive"
          title={t('Sin comprar hardware para empezar', 'No hardware purchase to get started')}
          text={t(
            'No es necesario comprar una Mac mini ni comprometerse con un proveedor de infraestructura antes de desarrollar y validar el producto. Las compras solo se evalúan a partir de la fase 3.',
            'There is no need to buy a Mac mini or commit to an infrastructure provider before developing and validating the product. Purchases are only evaluated from phase 3 onward.',
          )}
        />
        <PromiseCard
          icon={CircleDollarSign}
          tone="accent"
          title={t('Piloto con costo y alcance definidos', 'Pilot with defined cost and scope')}
          text={t(
            `El desarrollo no es gratuito: antes de iniciar se acuerdan el alcance y el costo del piloto (fases 0–2: ${money(pilotBudget)}).`,
            `Development is not free: pilot scope and cost are agreed before starting (phases 0–2: ${money(pilotBudget)}).`,
          )}
        />
        <PromiseCard
          icon={Rocket}
          tone="accent"
          title={t('Puesta en producción estimada', 'Estimated go-live')}
          text={t(
            `${date(day(sched.goLiveDate), { dateStyle: 'long' })} · ${num(sched.goLiveWeek, 0)} semanas desde el inicio, si cada fase se aprueba a tiempo.`,
            `${date(day(sched.goLiveDate), { dateStyle: 'long' })} · ${num(sched.goLiveWeek, 0)} weeks from kickoff, if each phase is approved on time.`,
          )}
        />
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-surface p-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight">{t('Línea de tiempo', 'Timeline')}</h3>
            <p className="mt-1 text-[13px] text-fg-muted">{t('Toque una fase para ver su alcance, entregables y criterios de aprobación.', 'Tap a phase to see its scope, deliverables and approval criteria.')}</p>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-fg-muted">{t('Fecha de inicio', 'Start date')}</span>
              <Input
                type="date"
                className="h-9 w-40"
                value={roadmap.startDate}
                onChange={(e) => e.target.value && mutate((s) => void (s.roadmap.startDate = e.target.value))}
                aria-label={t('Fecha de inicio', 'Start date')}
              />
            </div>
            <div className="w-64">
              <SliderField
                label={t('Duración del piloto', 'Pilot duration')}
                hint={t('Orientativo: 60 a 90 días, ajustable al ciclo de venta de la inmobiliaria.', 'Guideline: 60 to 90 days, adjusted to the agency’s sales cycle.')}
                value={roadmap.pilotDays}
                min={30}
                max={180}
                step={5}
                onChange={(v) => mutate((s) => void (s.roadmap.pilotDays = Math.round(v)))}
                format={(v) => `${num(v)} ${t('días', 'days')}`}
              />
            </div>
          </div>
        </div>
        <Gantt sched={sched} selected={selected} onSelect={setSelected} startDate={roadmap.startDate} pilotDays={roadmap.pilotDays} />
        {(roadmap.pilotDays < 60 || roadmap.pilotDays > 90) && (
          <Note tone="warning" className="mt-3">
            {roadmap.pilotDays < 60
              ? t('Un piloto menor a 60 días puede no alcanzar a reflejar cierres, sobre todo con ciclos de venta largos.', 'A pilot shorter than 60 days may not capture closings, especially with long sales cycles.')
              : t('Un piloto largo da más evidencia, pero retrasa la decisión y el retorno.', 'A long pilot gives more evidence but delays the decision and the return.')}
          </Note>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <PhaseDetail phase={roadmap.phases[selected]} row={sched.rows[selected]} />
        <div className="flex flex-col gap-4">
          <Panel title={t('Presupuesto por fase', 'Budget by phase')} description={t('Derivado de los módulos de la propuesta; puede fijarse manualmente.', 'Derived from proposal modules; can be set manually.')}>
            <ul className="flex flex-col divide-y divide-border">
              {roadmap.phases.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setSelected(p.id)} className={cn('flex w-full items-center gap-3 py-2 text-left text-[13px]', !p.enabled && 'opacity-40')}>
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: PHASE_TONE[p.id] }} />
                    <span className={cn('flex-1 truncate', selected === p.id ? 'font-medium text-fg' : 'text-fg-muted')}>
                      {t('Fase', 'Phase')} {p.id} · {l(PHASES[p.id].name)}
                    </span>
                    <span className="tabular">{p.enabled ? money(d.proposal.phaseBudgets[p.id] ?? 0, { code: false }) : '—'}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[13px]">
              <span className="font-medium">{t('Total de fases', 'Total of phases')}</span>
              <span className="tabular font-semibold">{money(totalBudget)}</span>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-fg-subtle">
              {t('La fase 3 incluye hardware solo si el cliente lo compra. Montos antes de IVA; preliminares hasta confirmar alcance.', 'Phase 3 includes hardware only if the client buys it. Amounts before VAT; preliminary until scope is confirmed.')}
            </p>
          </Panel>
          <ToolOnly>
            <FinancialSyncCard />
          </ToolOnly>
        </div>
      </div>

      <Kpis />
      {mode === 'presentation' && <div className="h-2" />}
    </SectionShell>
  );
}

function PromiseCard({ icon: Icon, title, text, tone }: { icon: React.ComponentType<{ className?: string }>; title: string; text: string; tone: 'positive' | 'accent' }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-border bg-surface p-5">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', tone === 'positive' ? 'bg-positive-soft text-positive' : 'bg-accent-soft text-accent')}>
        <Icon className="size-4.5" />
      </span>
      <div>
        <div className="text-[14px] font-semibold tracking-tight">{title}</div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">{text}</p>
      </div>
    </div>
  );
}

function Gantt({
  sched,
  selected,
  onSelect,
  startDate,
  pilotDays,
}: {
  sched: ReturnType<typeof computeSchedule>;
  selected: number;
  onSelect: (id: number) => void;
  startDate: string;
  pilotDays: number;
}) {
  const { t, l, date, num } = useI18n();
  const reduce = useReducedMotion();
  const total = Math.max(1, sched.totalWeeks);
  const pct = (w: number) => `${(w / total) * 100}%`;

  // Month ticks.
  const ticks: { week: number; label: string }[] = [];
  {
    const [y, m, dd] = startDate.split('-').map(Number);
    const start = Date.UTC(y, m - 1, dd);
    for (let k = 0; k < 72; k++) {
      const first = Date.UTC(y, m - 1 + k, 1);
      const week = (first - start) / 86_400_000 / 7;
      if (week < 0) continue;
      if (week > total) break;
      ticks.push({ week, label: date(new Date(y, m - 1 + k, 1, 12).toISOString(), { month: 'short', year: '2-digit' }) });
    }
  }
  const showEvery = Math.max(1, Math.ceil(ticks.length / 10));

  return (
    <div className="select-none" data-no-swipe>
      <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-x-3 md:grid-cols-[210px_minmax(0,1fr)]">
        <div />
        <div className="relative h-6 border-b border-border text-[10.5px] text-fg-subtle">
          {ticks.map((tk, i) =>
            i % showEvery === 0 ? (
              <span key={tk.week} className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: pct(tk.week) }}>
                {tk.label}
              </span>
            ) : null,
          )}
        </div>
        {sched.rows.map((r) => {
          const phase = PHASES[r.id];
          const active = selected === r.id;
          return (
            <React.Fragment key={r.id}>
              <button
                type="button"
                onClick={() => onSelect(r.id)}
                className={cn('flex min-w-0 items-center gap-2 py-2 text-left text-[12.5px]', active ? 'text-fg' : 'text-fg-muted hover:text-fg', !r.enabled && 'line-through opacity-50')}
              >
                <span className="tabular w-4 shrink-0 text-fg-subtle">{r.id}</span>
                <span className="truncate font-medium">{l(phase.name)}</span>
              </button>
              <div className="relative h-10 border-b border-border/60">
                {ticks.map((tk) => (
                  <span key={tk.week} className="absolute inset-y-0 w-px bg-border/50" style={{ left: pct(tk.week) }} />
                ))}
                {r.enabled ? (
                  <motion.button
                    type="button"
                    onClick={() => onSelect(r.id)}
                    initial={false}
                    animate={{ left: pct(r.startWeek), width: pct(Math.max(r.weeks, 0.4)) }}
                    transition={{ duration: reduce ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className={cn(
                      'absolute top-1.5 flex h-7 items-center overflow-hidden rounded-lg text-[11px] font-medium text-white outline-none transition-shadow',
                      active && 'ring-2 ring-fg/80 ring-offset-2 ring-offset-surface',
                    )}
                    style={{
                      background: PHASE_TONE[r.id],
                      backgroundImage: r.id === 5 ? 'repeating-linear-gradient(135deg, rgb(255 255 255 / 0.14) 0 6px, transparent 6px 12px)' : undefined,
                    }}
                    aria-label={`${t('Fase', 'Phase')} ${r.id}: ${num(r.weeks, 1)} ${t('semanas', 'weeks')}`}
                  >
                    {r.pilotStartWeek !== null && (
                      <span
                        className="absolute inset-y-0 right-0 flex items-center justify-center bg-white/20 text-[10.5px]"
                        style={{ width: `${((r.endWeek - r.pilotStartWeek) / Math.max(0.01, r.weeks)) * 100}%`, backgroundImage: 'repeating-linear-gradient(45deg, rgb(255 255 255 / 0.16) 0 5px, transparent 5px 10px)' }}
                      >
                        {t('Piloto', 'Pilot')} {num(pilotDays)} {t('d', 'd')}
                      </span>
                    )}
                    <span className="relative truncate px-2">
                      {num(r.weeks, r.weeks % 1 ? 1 : 0)} {t('sem', 'wk')}
                    </span>
                  </motion.button>
                ) : (
                  <span className="absolute left-0 top-3 text-[11px] text-fg-subtle">{t('Omitida', 'Skipped')}</span>
                )}
                {r.id === 3 && r.enabled && (
                  <span className="pointer-events-none absolute -top-1 bottom-0 w-0.5 bg-warning" style={{ left: pct(sched.purchasesFromWeek) }} />
                )}
              </div>
            </React.Fragment>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 pl-0 text-[11.5px] text-fg-muted md:pl-[222px]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-0.5 bg-warning" /> {t('Compras de hardware: solo desde la fase 3 y si se justifican', 'Hardware purchases: only from phase 3 and if justified')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Flag className="size-3.5 text-positive" /> {t('Producción', 'Go-live')}: {date(day(sched.goLiveDate))}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarClock className="size-3.5" /> {t('Inicio', 'Start')}: {date(day(startDate))} · {t('fin de la fase 5', 'end of phase 5')}: {date(day(addDays(startDate, sched.totalWeeks * 7)))}
        </span>
      </div>
    </div>
  );
}

function ListEditor({ title, items, onChange }: { title: string; items: LText[]; onChange: (next: LText[]) => void }) {
  const { t, l, lang } = useI18n();
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[12px] font-medium uppercase tracking-wider text-fg-subtle">{title}</div>
      <Detail
        fallback={
          <ul className="flex flex-col gap-1.5">
            {items.map((x, i) => (
              <li key={i} className="flex items-start gap-2 text-[13px] leading-snug">
                <Check className="mt-0.5 size-3.5 shrink-0 text-accent" />
                {l(x)}
              </li>
            ))}
          </ul>
        }
      >
        <ul className="flex flex-col gap-1.5">
          {items.map((x, i) => (
            <li key={i} className="flex items-center gap-1.5">
              <Input
                className="h-8 text-[13px]"
                value={x[lang]}
                onChange={(e) => onChange(items.map((it, j) => (j === i ? { ...it, [lang]: e.target.value } : it)))}
                aria-label={`${title} ${i + 1}`}
              />
              <Button size="icon-sm" variant="ghost" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={t('Eliminar', 'Remove')}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
        <Button size="sm" variant="ghost" className="self-start" onClick={() => onChange([...items, { es: '', en: '' }])}>
          <Plus /> {t('Agregar', 'Add')}
        </Button>
      </Detail>
    </div>
  );
}

function PhaseDetail({ phase, row }: { phase: PhaseState; row: ReturnType<typeof computeSchedule>['rows'][number] }) {
  const { t, l, money, date, num } = useI18n();
  const d = useDerived();
  const mutate = useApp((s) => s.mutate);
  const def = PHASES[phase.id];
  const set = (fn: (p: PhaseState) => void) => mutate((s) => fn(s.roadmap.phases[phase.id]));
  const budget = d.proposal.phaseBudgets[phase.id] ?? 0;
  const manual = phase.budgetOverride !== null;
  return (
    <Panel
      title={
        <span className="flex flex-wrap items-center gap-2">
          <span className="size-2.5 rounded-full" style={{ background: PHASE_TONE[phase.id] }} />
          {t('Fase', 'Phase')} {phase.id} — {l(def.name)}
          {def.allowsPurchases ? (
            <Badge tone="warning">
              <ShoppingCart /> {phase.id === 3 ? t('Hardware solo si se justifica', 'Hardware only if justified') : t('Compras permitidas', 'Purchases allowed')}
            </Badge>
          ) : (
            <Badge tone="positive">
              <X /> {t('Sin compras de infraestructura', 'No infrastructure purchases')}
            </Badge>
          )}
        </span>
      }
      description={l(def.goal)}
      actions={
        <Detail>
          <label className="flex items-center gap-2 text-[12px] text-fg-muted">
            {t('Incluida', 'Included')}
            <Switch checked={phase.enabled} onCheckedChange={(v) => set((p) => void (p.enabled = v))} aria-label={t('Fase incluida', 'Phase included')} />
          </label>
        </Detail>
      }
    >
      <div className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat size="sm" label={t('Duración', 'Duration')} value={`${num(row.weeks, row.weeks % 1 ? 1 : 0)} ${t('sem.', 'wk')}`} sub={phase.id === 2 ? t(`MVP ${phase.weeks} sem. + piloto`, `MVP ${phase.weeks} wk + pilot`) : undefined} />
        <Stat size="sm" label={t('Inicio', 'Start')} value={row.enabled ? date(day(row.startDate), { day: 'numeric', month: 'short' }) : '—'} />
        <Stat size="sm" label={t('Fin', 'End')} value={row.enabled ? date(day(row.endDate), { day: 'numeric', month: 'short', year: '2-digit' }) : '—'} />
        <Stat size="sm" label={t('Presupuesto', 'Budget')} value={money(budget, { compact: budget >= 100_000 })} sub={manual ? t('Fijado manualmente', 'Set manually') : t('Derivado de la propuesta', 'Derived from proposal')} />
      </div>
      <Detail>
        <div className="mb-5 grid gap-3 rounded-xl bg-surface-2 p-3 hairline sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-fg-muted">{phase.id === 2 ? t('Semanas de construcción del MVP', 'MVP build weeks') : t('Duración (semanas)', 'Duration (weeks)')}</span>
            <NumberField value={phase.weeks} min={0} max={104} decimals={1} suffix={t('sem', 'wk')} onChange={(v) => set((p) => void (p.weeks = v ?? 0))} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-fg-muted">{t('Presupuesto de la fase', 'Phase budget')}</span>
            <div className="flex items-center gap-1.5">
              <NumberField className="flex-1" kind="currency" value={budget} min={0} onChange={(v) => set((p) => void (p.budgetOverride = v))} />
              {manual && (
                <Button size="icon-sm" variant="ghost" onClick={() => set((p) => void (p.budgetOverride = null))} aria-label={t('Volver al valor derivado', 'Back to derived value')} title={t('Volver al valor derivado', 'Back to derived value')}>
                  <RefreshCw />
                </Button>
              )}
            </div>
          </div>
        </div>
      </Detail>
      <div className="grid gap-5 md:grid-cols-3">
        <ListEditor title={t('Alcance', 'Scope')} items={phase.scope} onChange={(v) => set((p) => void (p.scope = v))} />
        <ListEditor title={t('Entregables', 'Deliverables')} items={phase.deliverables} onChange={(v) => set((p) => void (p.deliverables = v))} />
        <ListEditor title={t('Criterios de aprobación', 'Approval criteria')} items={phase.approval} onChange={(v) => set((p) => void (p.approval = v))} />
      </div>
      {phase.id === 0 && (
        <Note className="mt-5">{t('En esta fase no se realiza ninguna compra de infraestructura.', 'No infrastructure purchase is made in this phase.')}</Note>
      )}
      {phase.id === 3 && (
        <Note tone="warning" className="mt-5">
          {t(
            'Se elige local, nube o híbrida con los resultados medidos del piloto (consumo de APIs, latencia, concurrencia). El hardware se adquiere solo si se justifica y con aprobación del cliente.',
            'Local, cloud or hybrid is chosen with the measured pilot results (API usage, latency, concurrency). Hardware is bought only if justified and approved by the client.',
          )}
        </Note>
      )}
    </Panel>
  );
}

function FinancialSyncCard() {
  const { t, num } = useI18n();
  const roadmap = useApp((s) => s.session.roadmap);
  const adv = useApp((s) => s.session.financial.advanced);
  const advancedEnabled = useApp((s) => s.session.financial.advancedEnabled);
  const mutate = useApp((s) => s.mutate);
  const sync = financialSync(roadmap.phases, roadmap.pilotDays);
  const inSync = advancedEnabled && adv.devMonths === sync.devMonths && adv.pilotMonths === sync.pilotMonths;
  return (
    <Panel title={t('Conectar con la proyección financiera', 'Connect to the financial projection')}>
      <p className="text-[12.5px] leading-relaxed text-fg-muted">
        {t(
          `Las fases 0–1 y la construcción del MVP equivalen a ${num(sync.devMonths)} meses sin beneficios; el piloto de ${num(roadmap.pilotDays)} días equivale a ${num(sync.pilotMonths)} meses con adopción parcial.`,
          `Phases 0–1 plus the MVP build equal ${num(sync.devMonths)} months without benefits; the ${num(roadmap.pilotDays)}-day pilot equals ${num(sync.pilotMonths)} months with partial adoption.`,
        )}
      </p>
      <Button
        size="sm"
        variant={inSync ? 'secondary' : 'accent'}
        className="mt-3"
        disabled={inSync}
        onClick={() => {
          mutate((s) => {
            s.financial.advanced.devMonths = sync.devMonths;
            s.financial.advanced.pilotMonths = sync.pilotMonths;
            s.financial.advancedEnabled = true;
          });
          toast(t('Proyección avanzada actualizada con el plan de implementación', 'Advanced projection updated with the implementation plan'));
        }}
      >
        {inSync ? <Check /> : <RefreshCw />}
        {inSync ? t('Sincronizado', 'In sync') : t('Aplicar al modelo avanzado', 'Apply to the advanced model')}
      </Button>
      <p className="mt-2 text-[11.5px] text-fg-subtle">
        {t('Activa el modelo avanzado del simulador financiero, que refleja los retrasos reales en lugar de operar desde el primer mes.', 'Turns on the advanced model of the financial simulator, which reflects real delays instead of operating from month one.')}
      </p>
    </Panel>
  );
}
