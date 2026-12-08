// Two ALTERNATIVE ways to project monthly sales. They are never added together.
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { Note, Panel, Stat } from '@/components/common/Layout';
import { goTo } from '@/components/app/nav';
import { FIELD_BY_ID } from '@/config/assessment';
import { num as numOf } from '@/engine/assessment';
import { useI18n } from '@/lib/i18n';
import { useDerived } from '@/state/hooks';
import { useApp } from '@/state/store';

export function Projection({ presenting }: { presenting: boolean }) {
  const { t, l, num, pct, money } = useI18n();
  const d = useDerived();
  const method = useApp((s) => s.session.funnel.method);
  const moderate = useApp((s) => s.session.financial.uplifts.moderate);
  const active = useApp((s) => s.session.financial.activeScenario);
  const assessment = useApp((s) => s.session.assessment);
  const mutate = useApp((s) => s.mutate);
  const leads = d.leads;
  const conv = numOf(assessment, 'leadToSaleRate');

  let current: number | null = null;
  let projected: number | null = null;
  const missing: string[] = [];
  if (leads === null) missing.push(l(FIELD_BY_ID.monthlyLeads.label));
  if (method === 'global') {
    if (conv === null) missing.push(l(FIELD_BY_ID.leadToSaleRate.label));
    if (leads !== null && conv !== null) {
      current = leads * conv;
      projected = current * (1 + moderate);
    }
  } else {
    if (d.funnel.implied === null) missing.push(t('Tasas actuales por etapa', 'Current stage rates'));
    if (leads !== null && d.funnel.implied !== null && d.funnel.impliedOptimized !== null) {
      current = leads * d.funnel.implied;
      projected = leads * d.funnel.impliedOptimized;
    }
  }
  const delta = current !== null && projected !== null ? projected - current : null;
  const rel = current && delta !== null ? delta / current : null;
  const contribution = delta !== null && d.unit ? delta * d.unit.contributionPerOp : null;
  const dec = (v: number | null) => (v === null ? 0 : Math.abs(v) < 20 ? 2 : 0);

  return (
    <Panel
      className="flex h-full flex-col"
      title={t('Proyección de ventas mensuales', 'Monthly sales projection')}
      description={t('Elija un método. Son alternativos: sus resultados nunca se suman.', 'Pick a method. They are alternatives: their results are never added.')}
    >
      <Segmented
        className="w-full [&>*]:flex-1"
        value={method}
        onChange={(v) => mutate((s) => void (s.funnel.method = v))}
        aria-label={t('Método de proyección', 'Projection method')}
        options={[
          { value: 'global', label: t('Conversión global', 'Overall conversion') },
          { value: 'stages', label: t('Por etapa del embudo', 'By funnel stage') },
        ]}
      />
      <p className="mt-3 text-[12.5px] leading-relaxed text-fg-muted">
        {method === 'global'
          ? t(
              `Prospectos × conversión global × (1 + incremento moderado de ${pct(moderate, 0)}). El incremento se edita en el simulador financiero.`,
              `Leads × overall conversion × (1 + moderate increase of ${pct(moderate, 0)}). The increase is edited in the financial simulator.`,
            )
          : t('Prospectos × producto de las tasas optimizadas de cada etapa (sliders de abajo).', 'Leads × product of the optimized stage rates (sliders below).')}
      </p>

      {missing.length > 0 ? (
        <div className="mt-5 flex flex-col gap-2 rounded-xl border border-dashed border-border-strong p-4 text-[12.5px]">
          <span className="font-medium">{t('Faltan datos:', 'Missing data:')}</span>
          <div className="flex flex-wrap gap-1.5">
            {missing.map((m) => (
              <span key={m} className="rounded-full bg-surface-2 px-2 py-0.5 text-fg-muted hairline">
                {m}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
          <Stat label={t('Ventas actuales / mes', 'Current sales / month')} value={num(current, dec(current))} size={presenting ? 'lg' : 'md'} tone="muted" />
          <Stat label={t('Ventas proyectadas / mes', 'Projected sales / month')} value={num(projected, dec(projected))} size={presenting ? 'lg' : 'md'} tone="accent" />
          <Stat
            label={t('Ventas adicionales / mes', 'Additional sales / month')}
            value={num(delta, dec(delta), { sign: true })}
            sub={rel !== null ? `${pct(rel, 1, { sign: true })} ${t('en ventas', 'in sales')}` : undefined}
            tone={delta !== null && delta < 0 ? 'negative' : 'positive'}
            size={presenting ? 'lg' : 'md'}
          />
          <Stat
            label={t('Contribución adicional / mes', 'Additional contribution / month')}
            value={contribution === null ? '—' : money(contribution)}
            sub={contribution === null ? t('Requiere precio, comisión y margen', 'Requires price, commission and margin') : t('Antes del costo del sistema', 'Before system cost')}
            size={presenting ? 'lg' : 'md'}
          />
        </div>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-5">
        <Note>
          {t(
            'Las ventas fraccionarias son promedios estadísticos (p. ej., 0.5 = una operación cada dos meses en promedio), no operaciones individuales garantizadas.',
            'Fractional sales are statistical averages (e.g. 0.5 = one deal every two months on average), not guaranteed individual deals.',
          )}
        </Note>
        {method === 'stages' && d.funnel.uplift !== null && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 px-3.5 py-2.5 text-[12.5px] hairline">
            <span>
              {t('Incremento implícito del embudo:', 'Implied funnel increase:')} <strong className="tabular">{pct(d.funnel.uplift, 1, { sign: true })}</strong>
            </span>
            {active === 'funnel' ? (
              <span className="inline-flex items-center gap-1 text-positive">
                <Check className="size-3.5" /> {t('Escenario activo del ROI', 'Active ROI scenario')}
              </span>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => mutate((s) => void (s.financial.activeScenario = 'funnel'))}>
                {t('Usar como escenario activo del ROI', 'Use as active ROI scenario')}
              </Button>
            )}
          </div>
        )}
        <Button variant="ghost" size="sm" className="self-start" onClick={() => goTo('financial')}>
          {t('Ver impacto financiero', 'See financial impact')} <ArrowRight />
        </Button>
      </div>
    </Panel>
  );
}
