// Advanced projection variables (brief §15): development period, go-live date, pilot, gradual adoption,
// closing lag, seasonality, lead growth, cost inflation, discount rate, months without additional sales.
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/common/Layout';
import { FieldRow, SliderField } from '@/components/common/Fields';
import { NumberField } from '@/components/common/NumberField';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useApp } from '@/state/store';

const MONTHS = {
  es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export function AdvancedPanel() {
  const { t, lang, months, date, pct } = useI18n();
  const f = useApp((s) => s.session.financial);
  const roadmap = useApp((s) => s.session.roadmap);
  const salesCycle = useApp((s) => s.session.assessment.salesCycleDays?.value);
  const mutate = useApp((s) => s.mutate);
  const a = f.advanced;
  const set = (fn: (x: typeof a) => void) => mutate((s) => fn(s.financial.advanced));
  const goLive = (() => {
    const d = new Date(a.startDate + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return null;
    d.setMonth(d.getMonth() + a.devMonths);
    return d.toISOString();
  })();
  const roadmapDev = Math.round((roadmap.phases.filter((p) => p.enabled && p.id <= 1).reduce((s, p) => s + p.weeks, 0) + (roadmap.phases[2]?.enabled ? roadmap.phases[2].weeks : 0)) / 4.345);
  const roadmapPilot = Math.max(1, Math.round(roadmap.pilotDays / 30));
  const lagFromCycle = typeof salesCycle === 'number' ? Math.round(salesCycle / 30) : null;

  return (
    <Panel
      title={t('Variables avanzadas de proyección', 'Advanced projection variables')}
      description={t(
        'El escenario simplificado supone operación estable desde el mes 1. Active el modelo avanzado para reflejar retrasos reales.',
        'The simplified scenario assumes steady operation from month 1. Turn on the advanced model to reflect real delays.',
      )}
      actions={
        <label className="flex items-center gap-2 text-[13px]">
          {t('Modelo avanzado', 'Advanced model')}
          <Switch checked={f.advancedEnabled} onCheckedChange={(v) => mutate((s) => void (s.financial.advancedEnabled = v))} />
        </label>
      }
    >
      <div className={cn('grid gap-x-8 gap-y-5 md:grid-cols-2 xl:grid-cols-3', !f.advancedEnabled && 'pointer-events-none opacity-45')} aria-disabled={!f.advancedEnabled}>
        <FieldRow label={t('Inicio del proyecto (mes 1)', 'Project start (month 1)')} hint={t('Define el calendario y la estacionalidad.', 'Sets the calendar and seasonality.')}>
          <Input type="date" value={a.startDate} onChange={(e) => e.target.value && set((x) => void (x.startDate = e.target.value))} />
        </FieldRow>
        <SliderField label={t('Periodo de desarrollo', 'Development period')} value={a.devMonths} min={0} max={12} step={1} format={(v) => months(v, 0)} onChange={(v) => set((x) => void (x.devMonths = Math.round(v)))} />
        <FieldRow label={t('Puesta en producción', 'Go-live')}>
          <div className="flex h-9 items-center rounded-lg bg-surface-2 px-3 text-sm hairline">{date(goLive, { month: 'long', year: 'numeric' })}</div>
        </FieldRow>
        <SliderField label={t('Duración del piloto', 'Pilot duration')} value={a.pilotMonths} min={0} max={6} step={1} format={(v) => months(v, 0)} onChange={(v) => set((x) => void (x.pilotMonths = Math.round(v)))} />
        <SliderField label={t('Adopción durante el piloto', 'Adoption during pilot')} value={a.pilotAdoption} min={0} max={1} step={0.05} kind="percent" decimals={0} onChange={(v) => set((x) => void (x.pilotAdoption = v))} />
        <SliderField label={t('Meses para llegar al 100% de adopción', 'Months to reach 100% adoption')} value={a.rampMonths} min={0} max={12} step={1} format={(v) => months(v, 0)} onChange={(v) => set((x) => void (x.rampMonths = Math.round(v)))} />
        <SliderField
          label={t('Retraso entre captación y cierre', 'Lag between capture and closing')}
          hint={lagFromCycle !== null ? t(`El ciclo de venta del diagnóstico sugiere ~${lagFromCycle} meses.`, `The assessment sales cycle suggests ~${lagFromCycle} months.`) : undefined}
          value={a.closingLagMonths}
          min={0}
          max={9}
          step={1}
          format={(v) => months(v, 0)}
          onChange={(v) => set((x) => void (x.closingLagMonths = Math.round(v)))}
        />
        <SliderField label={t('Crecimiento mensual de prospectos', 'Monthly lead growth')} value={a.leadGrowthMonthly} min={-0.05} max={0.1} step={0.005} kind="percent" decimals={1} onChange={(v) => set((x) => void (x.leadGrowthMonthly = v))} />
        <SliderField label={t('Inflación anual de costos', 'Annual cost inflation')} value={a.costInflationAnnual} min={0} max={0.15} step={0.005} kind="percent" decimals={1} onChange={(v) => set((x) => void (x.costInflationAnnual = v))} />
        <SliderField label={t('Tasa de descuento anual (VPN)', 'Annual discount rate (NPV)')} value={a.discountRateAnnual} min={0} max={0.3} step={0.005} kind="percent" decimals={1} onChange={(v) => set((x) => void (x.discountRateAnnual = v))} />
        <label className="flex items-center justify-between gap-3 text-[13px]">
          <span>
            {t('Repartir la inversión durante el desarrollo', 'Spread the investment over development')}
            <span className="block text-[12px] text-fg-subtle">{t('Si no, se paga completa en el mes 0.', 'Otherwise it is paid in full at month 0.')}</span>
          </span>
          <Switch checked={a.investmentSpread} onCheckedChange={(v) => set((x) => void (x.investmentSpread = v))} />
        </label>
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-medium text-fg-muted">{t('Sincronizar con el plan de implementación', 'Sync with the implementation plan')}</span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              set((x) => {
                x.devMonths = Math.min(12, roadmapDev);
                x.pilotMonths = Math.min(6, roadmapPilot);
                x.startDate = roadmap.startDate;
                if (lagFromCycle !== null) x.closingLagMonths = Math.min(9, lagFromCycle);
              })
            }
          >
            {t(`Desarrollo ${roadmapDev} m · piloto ${roadmapPilot} m`, `Development ${roadmapDev} mo · pilot ${roadmapPilot} mo`)}
          </Button>
        </div>
      </div>

      <div className={cn('mt-6 grid gap-6 border-t border-border pt-5 lg:grid-cols-2', !f.advancedEnabled && 'pointer-events-none opacity-45')}>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] font-medium text-fg-muted">{t('Estacionalidad (multiplicador de cierres por mes)', 'Seasonality (closings multiplier per month)')}</span>
            <Button size="sm" variant="ghost" onClick={() => set((x) => void (x.seasonality = Array(12).fill(1)))}>
              {t('Sin estacionalidad', 'No seasonality')}
            </Button>
          </div>
          <div className="grid grid-cols-6 gap-2">
            {a.seasonality.map((v, i) => (
              <label key={i} className="flex flex-col gap-1 text-center text-[11px] text-fg-subtle">
                {MONTHS[lang][i]}
                <NumberField size="sm" kind="number" decimals={2} value={v} min={0} max={3} onChange={(n) => n !== null && set((x) => void (x.seasonality[i] = n))} inputClassName="text-center px-1" />
              </label>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] font-medium text-fg-muted">{t('Meses sin ventas adicionales (prueba de estrés)', 'Months without additional sales (stress test)')}</span>
            <span className="text-[11px] text-fg-subtle">{a.zeroUpliftMonths.length ? pct(a.zeroUpliftMonths.length / f.horizonMonths, 0) : ''}</span>
          </div>
          <div className="flex flex-wrap gap-1.5" data-no-swipe>
            {Array.from({ length: f.horizonMonths }, (_, i) => i + 1).map((m) => {
              const on = a.zeroUpliftMonths.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => set((x) => void (x.zeroUpliftMonths = on ? x.zeroUpliftMonths.filter((z) => z !== m) : [...x.zeroUpliftMonths, m].sort((p, q) => p - q)))}
                  className={cn('tabular h-8 min-w-8 rounded-md px-1.5 text-[12px] transition-colors hairline', on ? 'bg-negative-soft text-negative' : 'bg-surface-2 text-fg-muted hover:text-fg')}
                  aria-pressed={on}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Panel>
  );
}
