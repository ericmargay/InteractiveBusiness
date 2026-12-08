// Operational savings calculator (brief §16): capacity recovered vs effective cash savings.
import { Plus, Trash2 } from 'lucide-react';
import { Note, Panel, Stat } from '@/components/common/Layout';
import { NumberField } from '@/components/common/NumberField';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tip } from '@/components/ui/tooltip';
import { DEFAULT_ACTIVITIES } from '@/config/savings';
import { useI18n } from '@/lib/i18n';
import { cn, uid } from '@/lib/utils';
import { useDerived } from '@/state/hooks';
import { useApp } from '@/state/store';

export function SavingsCalculator() {
  const { t, l, lang, money, num, pct } = useI18n();
  const d = useDerived();
  const acts = useApp((s) => s.session.savings.activities);
  const fin = useApp((s) => s.session.financial);
  const hourly = useApp((s) => s.session.assessment.hourlyCost);
  const mutate = useApp((s) => s.mutate);
  const sv = d.savings;
  const fallbackCost = typeof hourly?.value === 'number' ? hourly.value : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <Stat
            label={t('Capacidad operativa recuperada', 'Operating capacity recovered')}
            value={`${num(sv.netHours, 0)} h/${t('mes', 'mo')}`}
            sub={sv.capacityValue === null ? t('Falta el costo por hora', 'Hourly cost missing') : t(`Valor estimado: ${money(sv.capacityValue)} / mes — tiempo que el equipo puede dedicar a otras actividades; no es dinero ahorrado.`, `Estimated value: ${money(sv.capacityValue)} / mo — time the team can spend elsewhere; not money saved.`)}
          />
        </Card>
        <Card className="p-5">
          <Stat
            label={t('Ahorro financiero efectivo', 'Effective financial savings')}
            value={sv.effectiveSavings === null ? '—' : money(sv.effectiveSavings)}
            tone="positive"
            sub={t('Gasto que realmente podría reducirse o evitarse, por mes.', 'Spend that could actually be reduced or avoided, per month.')}
          />
        </Card>
        <Card className="p-5">
          <Stat
            label={t('Excluido para no contar dos veces', 'Excluded to avoid double counting')}
            value={sv.excludedFromROI === null ? '—' : money(sv.excludedFromROI)}
            tone="muted"
            sub={t('Horas reasignadas a vender: su valor ya está en el incremento de ventas.', 'Hours redeployed to selling: their value is already in the sales increase.')}
          />
        </Card>
      </div>

      <Panel
        title={t('Actividades', 'Activities')}
        description={t('Los porcentajes de automatización son objetivos técnicos hipotéticos, no resultados demostrados.', 'Automation percentages are hypothetical technical targets, not demonstrated results.')}
        actions={
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              mutate((s) =>
                s.savings.activities.push({ id: uid('act'), name: { es: 'Nueva actividad', en: 'New activity' }, enabled: true, employees: 1, hoursPerEmployee: 10, hourlyCost: null, automationPct: 0.5, supervisionHours: 1, realizablePct: 0.2, redeployedToSales: false }),
              )
            }
          >
            <Plus /> {t('Agregar', 'Add')}
          </Button>
        }
      >
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[980px] text-[13px]">
            <thead>
              <tr className="border-y border-border bg-surface-2/50 text-[11.5px] text-fg-muted">
                <th className="px-3 py-2 text-left font-medium">{t('Actividad', 'Activity')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('Empleados', 'Employees')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('h/mes c/u', 'h/mo each')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('Costo/hora', 'Cost/hour')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('Automatizable', 'Automatable')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('Supervisión h/mes', 'Oversight h/mo')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('Ahorro realizable', 'Realizable savings')}</th>
                <th className="px-2 py-2 text-center font-medium">
                  <Tip content={t('Si estas horas se reasignan a vender, su valor ya forma parte del incremento de ventas y no se cuenta como ahorro.', 'If these hours are redeployed to selling, their value is already part of the sales increase and is not counted as savings.')}>
                    <span className="cursor-help underline decoration-dotted">{t('A ventas', 'To sales')}</span>
                  </Tip>
                </th>
                <th className="px-2 py-2 text-right font-medium">{t('Horas netas', 'Net hours')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('Ahorro efectivo', 'Effective savings')}</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {acts.map((a, i) => {
                const r = sv.rows[i];
                const def = DEFAULT_ACTIVITIES.find((x) => x.id === a.id);
                const set = (fn: (x: typeof a) => void) => mutate((s) => fn(s.savings.activities[i]));
                return (
                  <tr key={a.id} className={cn('border-b border-border', !a.enabled && 'opacity-45')}>
                    <td className="px-3 py-1.5">
                      <div className="flex items-center gap-2">
                        <Switch checked={a.enabled} onCheckedChange={(v) => set((x) => void (x.enabled = v))} aria-label={l(a.name)} />
                        <Input className="h-8 min-w-36 text-[13px]" value={a.name[lang]} onChange={(e) => set((x) => void (x.name[lang] = e.target.value))} />
                      </div>
                    </td>
                    <td className="px-2 py-1.5"><NumberField size="sm" className="w-20" kind="number" decimals={1} value={a.employees} min={0} onChange={(v) => v !== null && set((x) => void (x.employees = v))} /></td>
                    <td className="px-2 py-1.5"><NumberField size="sm" className="w-20" kind="number" decimals={1} value={a.hoursPerEmployee} min={0} onChange={(v) => v !== null && set((x) => void (x.hoursPerEmployee = v))} /></td>
                    <td className="px-2 py-1.5">
                      <NumberField size="sm" className="w-28" kind="currency" allowNull value={a.hourlyCost} placeholder={fallbackCost === null ? t('Pendiente', 'Pending') : money(fallbackCost, { code: false })} onChange={(v) => set((x) => void (x.hourlyCost = v))} />
                    </td>
                    <td className="px-2 py-1.5">
                      <Tip content={def ? t(`Rango hipotético: ${pct(def.automationRange[0], 0)}–${pct(def.automationRange[1], 0)}`, `Hypothetical range: ${pct(def.automationRange[0], 0)}–${pct(def.automationRange[1], 0)}`) : null}>
                        <div><NumberField size="sm" className="w-20" kind="percent" decimals={0} value={a.automationPct} min={0} max={1} onChange={(v) => v !== null && set((x) => void (x.automationPct = v))} /></div>
                      </Tip>
                    </td>
                    <td className="px-2 py-1.5"><NumberField size="sm" className="w-20" kind="number" decimals={1} value={a.supervisionHours} min={0} onChange={(v) => v !== null && set((x) => void (x.supervisionHours = v))} /></td>
                    <td className="px-2 py-1.5"><NumberField size="sm" className="w-20" kind="percent" decimals={0} value={a.realizablePct} min={0} max={1} onChange={(v) => v !== null && set((x) => void (x.realizablePct = v))} /></td>
                    <td className="px-2 py-1.5 text-center"><Switch checked={a.redeployedToSales} onCheckedChange={(v) => set((x) => void (x.redeployedToSales = v))} aria-label={t('Reasignado a ventas', 'Redeployed to sales')} /></td>
                    <td className="tabular px-2 py-1.5 text-right">{num(r?.netHours ?? 0, 1)}</td>
                    <td className="tabular px-2 py-1.5 text-right">
                      {r?.effectiveSavings === null ? '—' : a.redeployedToSales ? <Badge>{t('en ventas', 'in sales')}</Badge> : money(r?.effectiveSavings ?? 0)}
                    </td>
                    <td className="px-2 py-1.5">
                      <button type="button" className="rounded p-1 text-fg-subtle hover:bg-surface-2 hover:text-negative" onClick={() => mutate((s) => void s.savings.activities.splice(i, 1))} aria-label={t('Eliminar', 'Delete')}>
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t('¿Qué entra en el ROI financiero?', 'What goes into the financial ROI?')}>
          <div className="flex flex-col gap-3 text-[13px]">
            <label className="flex items-center justify-between gap-3">
              <span>{t('Usar el ahorro efectivo de esta calculadora en el ROI', 'Use this calculator’s effective savings in the ROI')}</span>
              <Switch checked={fin.savingsSource === 'calculator'} onCheckedChange={(v) => mutate((s) => void (s.financial.savingsSource = v ? 'calculator' : 'manual'))} />
            </label>
            <label className="flex items-center justify-between gap-3">
              <span>
                {t('Criterio alternativo: contar el valor de las horas recuperadas (no reasignadas a ventas)', 'Alternative criterion: count the value of recovered hours (not redeployed to sales)')}
                <span className="block text-[12px] text-fg-subtle">{t('Se identificará como criterio distinto en el resumen y las exportaciones.', 'It will be flagged as a different criterion in the summary and exports.')}</span>
              </span>
              <Switch disabled={fin.savingsSource !== 'calculator'} checked={fin.includeCapacityValue} onCheckedChange={(v) => mutate((s) => void (s.financial.includeCapacityValue = v))} />
            </label>
            <div className="rounded-xl bg-surface-2 px-3 py-2.5 hairline">
              <div className="flex items-center justify-between">
                <span className="text-fg-muted">{t('Ahorro mensual que usa el ROI', 'Monthly savings used by the ROI')}</span>
                <span className="tabular font-semibold">{money(d.financial.savingsMonthly)}</span>
              </div>
              {fin.includeCapacityValue && fin.savingsSource === 'calculator' && <Badge tone="warning" className="mt-2">{t('Criterio: valor de capacidad', 'Criterion: capacity value')}</Badge>}
            </div>
          </div>
        </Panel>
        <Note>
          {t(
            'Recuperar horas no reduce la nómina por sí solo. Solo el ahorro efectivo (gastos que se dejan de pagar: horas extra, temporales, herramientas, captura externa) entra en el ROI financiero. El resto es capacidad para atender más prospectos.',
            'Recovering hours does not reduce payroll by itself. Only effective savings (spend that stops: overtime, temps, tools, outsourced data entry) goes into the financial ROI. The rest is capacity to serve more leads.',
          )}
        </Note>
      </div>
    </div>
  );
}
