// KPI dashboard (brief §21): baseline vs. results, measurement period, closing lag and
// confounding factors. Nothing here attributes every change to AI.
import { ArrowDownRight, ArrowUpRight, ClipboardCheck, Minus } from 'lucide-react';
import { Detail, Note, ToolOnly } from '@/components/common/Layout';
import { NumberField, type NumberKind } from '@/components/common/NumberField';
import { toast } from '@/components/app/toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/input';
import { KPIS, type KpiDef, type KpiUnit } from '@/config/kpis';
import { lt } from '@/config/types';
import { num as aNum } from '@/engine/assessment';
import type { Derived } from '@/engine/derive';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived } from '@/state/hooks';
import type { Session } from '@/state/schema';
import { useApp } from '@/state/store';

const KIND: Record<KpiUnit, { kind: NumberKind; suffix?: { es: string; en: string }; decimals?: number }> = {
  minutes: { kind: 'number', suffix: { es: 'min', en: 'min' }, decimals: 0 },
  count: { kind: 'number', decimals: 1 },
  percent: { kind: 'percent', decimals: 2 },
  hours: { kind: 'number', suffix: { es: 'h', en: 'h' }, decimals: 0 },
  currency: { kind: 'currency' },
  ratio: { kind: 'number', decimals: 2 },
};

const CONFOUNDERS = [
  { id: 'seasonality', label: lt('Estacionalidad (comparar contra el mismo periodo del año anterior)', 'Seasonality (compare against the same period last year)') },
  { id: 'adSpend', label: lt('Cambios en la inversión publicitaria', 'Changes in advertising spend') },
  { id: 'team', label: lt('Cambios en el equipo comercial', 'Changes in the sales team') },
  { id: 'market', label: lt('Condiciones del mercado y tasas de crédito', 'Market conditions and mortgage rates') },
  { id: 'pricing', label: lt('Cambios en precios o inventario', 'Changes in prices or inventory') },
] as const;

/** Baselines that can be derived from the assessment (null = not available). */
function suggestedBaselines(s: Session, d: Derived): Record<string, number | null> {
  const a = s.assessment;
  const row = (stage: string) => d.funnel.current.find((r) => r.stage === stage)?.count ?? null;
  const ad = aNum(a, 'adBudgetMonthly');
  const leads = aNum(a, 'monthlyLeads');
  const qualified = row('qualified');
  const deals = aNum(a, 'monthlySales') ?? row('closed');
  return {
    firstResponse: aNum(a, 'firstResponseMinutes'),
    leadsAttended: row('contacted'),
    leadsQualified: qualified,
    viewingsBooked: row('scheduled'),
    viewingsDone: row('visited'),
    conversion: aNum(a, 'leadToSaleRate'),
    deals,
    hoursRecovered: 0,
    costPerLead: ad !== null && leads ? ad / leads : null,
    costPerOpportunity: ad !== null && qualified ? ad / qualified : null,
    costPerDeal: aNum(a, 'cac') ?? (ad !== null && deals ? ad / deals : null),
    contribution: d.unit && deals !== null ? deals * d.unit.contributionPerOp : null,
  };
}

export function Kpis() {
  const { t, l, pct, lang } = useI18n();
  const d = useDerived();
  const kpis = useApp((s) => s.session.kpis);
  const mutate = useApp((s) => s.mutate);
  const setValue = (id: string, key: 'baseline' | 'current' | 'target', v: number | null) =>
    mutate((s) => {
      s.kpis.values[id] = { ...(s.kpis.values[id] ?? { baseline: null, current: null, target: null }), [key]: v };
    });

  const takeBaseline = () => {
    const s = useApp.getState().session;
    const sug = suggestedBaselines(s, d);
    let n = 0;
    mutate((st) => {
      for (const [id, v] of Object.entries(sug)) {
        if (v === null || v === undefined) continue;
        st.kpis.values[id] = { ...(st.kpis.values[id] ?? { baseline: null, current: null, target: null }), baseline: v };
        n++;
      }
    });
    toast(n ? t(`Línea base tomada del diagnóstico (${n} indicadores)`, `Baseline taken from the assessment (${n} KPIs)`) : t('El diagnóstico aún no tiene datos para la línea base', 'The assessment has no data for the baseline yet'), n ? 'ok' : 'error');
  };

  const measured = KPIS.filter((k) => {
    const v = kpis.values[k.id];
    return v && v.baseline !== null && v.current !== null;
  }).length;

  return (
    <div className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{t('Indicadores para validar el éxito', 'KPIs to validate success')}</h2>
          <p className="mt-1 max-w-2xl text-[13.5px] text-fg-muted">
            {t('Se registra una línea base antes del piloto y se compara con los resultados del periodo de medición.', 'A baseline is recorded before the pilot and compared with the results of the measurement period.')}
          </p>
        </div>
        <ToolOnly>
          <Button size="sm" variant="secondary" onClick={takeBaseline}>
            <ClipboardCheck /> {t('Tomar línea base del diagnóstico', 'Take baseline from the assessment')}
          </Button>
        </ToolOnly>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface" data-no-swipe>
          <table className="w-full min-w-[820px] text-[13px]">
            <thead>
              <tr className="border-b border-border text-left text-[12px] text-fg-muted">
                <th className="px-4 py-2.5 font-medium">{t('Indicador', 'KPI')}</th>
                <th className="px-2 py-2.5 font-medium">{t('Línea base', 'Baseline')}</th>
                <th className="px-2 py-2.5 font-medium">{t('Actual', 'Current')}</th>
                <th className="px-2 py-2.5 font-medium">{t('Meta', 'Target')}</th>
                <th className="px-2 py-2.5 text-right font-medium">{t('Cambio', 'Change')}</th>
                <th className="px-4 py-2.5 font-medium">{t('Avance a la meta', 'Progress to target')}</th>
              </tr>
            </thead>
            <tbody>
              {KPIS.map((k) => (
                <KpiRow key={k.id} k={k} v={kpis.values[k.id] ?? { baseline: null, current: null, target: null }} onChange={setValue} />
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="text-[15px] font-semibold tracking-tight">{t('Periodo de medición', 'Measurement period')}</h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-fg-muted">{t('Duración', 'Length')}</span>
                <NumberField kind="integer" min={1} max={24} value={kpis.periodMonths} suffix={t('meses', 'months')} onChange={(v) => mutate((s) => void (s.kpis.periodMonths = Math.max(1, Math.min(24, v ?? 1))))} />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-fg-muted">{t('Retraso de cierre', 'Closing lag')}</span>
                <NumberField kind="integer" min={0} max={12} value={kpis.lagMonths} suffix={t('meses', 'months')} onChange={(v) => mutate((s) => void (s.kpis.lagMonths = Math.max(0, Math.min(12, v ?? 0))))} />
              </div>
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-fg-muted">
              {t(
                `Los indicadores de atención (respuesta, contacto, visitas) se miden desde el inicio; las operaciones cerradas se evalúan a partir del mes ${kpis.lagMonths + 1}, porque un prospecto captado hoy cierra en promedio ${kpis.lagMonths} ${kpis.lagMonths === 1 ? 'mes' : 'meses'} después.`,
                `Service KPIs (response, contact, viewings) are measured from day one; closed deals are evaluated from month ${kpis.lagMonths + 1}, because a lead captured today closes ${kpis.lagMonths} month(s) later on average.`,
              )}
            </p>
            <div className="mt-3 text-[12px] text-fg-subtle">
              {t('Indicadores con línea base y resultado', 'KPIs with baseline and result')}: <span className="tabular font-medium text-fg">{measured}</span> / {KPIS.length} ({pct(measured / KPIS.length, 0)})
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="text-[15px] font-semibold tracking-tight">{t('Otros factores a registrar', 'Other factors to record')}</h3>
            <p className="mt-1 text-[12px] text-fg-muted">{t('Marque los que cambiaron durante el periodo.', 'Check the ones that changed during the period.')}</p>
            <ul className="mt-3 flex flex-col gap-2.5">
              {CONFOUNDERS.map((c) => (
                <li key={c.id}>
                  <label className="flex items-start gap-2.5 text-[13px] leading-snug">
                    <Checkbox
                      className="mt-0.5"
                      checked={kpis.confounders[c.id]}
                      onCheckedChange={(v) => mutate((s) => void (s.kpis.confounders[c.id] = v === true))}
                    />
                    {l(c.label)}
                  </label>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <Note className="mt-4">
        <strong className="font-semibold text-fg">{t('Atribución responsable.', 'Responsible attribution.')}</strong>{' '}
        {t(
          'No todo cambio comercial se debe a la inteligencia artificial: la estacionalidad, la inversión publicitaria, el equipo y el mercado también influyen. Se comparan periodos equivalentes y, cuando es posible, un grupo de control (por ejemplo, un canal o una sucursal sin agentes durante el piloto).',
          'Not every commercial change is due to AI: seasonality, ad spend, the team and the market also matter. Equivalent periods are compared and, when possible, a control group (for example, a channel or a branch without agents during the pilot).',
        )}
      </Note>

      <Detail>
        <div className="mt-4 flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-fg-muted">{t('Notas de medición', 'Measurement notes')}</span>
          <Textarea
            data-no-swipe
            value={kpis.notes}
            onChange={(e) => mutate((s) => void (s.kpis.notes = e.target.value))}
            placeholder={lang === 'es' ? 'Fuente de cada dato, responsable de registrarlo, acuerdos con el cliente…' : 'Source of each figure, who records it, agreements with the client…'}
          />
        </div>
      </Detail>
    </div>
  );
}

function KpiRow({ k, v, onChange }: { k: KpiDef; v: { baseline: number | null; current: number | null; target: number | null }; onChange: (id: string, key: 'baseline' | 'current' | 'target', v: number | null) => void }) {
  const { l, pct, lang } = useI18n();
  const spec = KIND[k.unit];
  const change = v.baseline !== null && v.current !== null && v.baseline !== 0 ? (v.current - v.baseline) / Math.abs(v.baseline) : null;
  const good = change === null ? null : change === 0 ? null : (k.better === 'up') === change > 0;
  const progress =
    v.baseline !== null && v.current !== null && v.target !== null && v.target !== v.baseline ? Math.max(0, Math.min(1, (v.current - v.baseline) / (v.target - v.baseline))) : null;
  const field = (key: 'baseline' | 'current' | 'target') => (
    <NumberField
      size="sm"
      className="w-[136px]"
      allowNull
      kind={spec.kind}
      decimals={spec.decimals}
      suffix={spec.suffix ? spec.suffix[lang] : undefined}
      value={v[key]}
      min={k.unit === 'percent' ? 0 : undefined}
      onChange={(x) => onChange(k.id, key, x)}
      aria-label={`${l(k.name)} ${key}`}
    />
  );
  return (
    <tr className="border-b border-border last:border-0">
      <td className="px-4 py-2">
        <div className="flex items-center gap-1.5 font-medium">
          {l(k.name)}
          <span className="text-fg-subtle" title={k.better === 'up' ? 'higher is better' : 'lower is better'}>
            {k.better === 'up' ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
          </span>
        </div>
        {k.note && <div className="text-[11px] text-fg-subtle">{l(k.note)}</div>}
      </td>
      <td className="px-2 py-2">{field('baseline')}</td>
      <td className="px-2 py-2">{field('current')}</td>
      <td className="px-2 py-2">{field('target')}</td>
      <td className="px-2 py-2 text-right">
        {change === null ? (
          <span className="inline-flex items-center text-fg-subtle">
            <Minus className="size-3.5" />
          </span>
        ) : (
          <span className={cn('tabular font-medium', good === true && 'text-positive', good === false && 'text-negative', good === null && 'text-fg-muted')}>{pct(change, 1, { sign: true })}</span>
        )}
      </td>
      <td className="px-4 py-2">
        {progress === null ? (
          <span className="text-[11px] text-fg-subtle">—</span>
        ) : (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-3">
              <div className={cn('h-full rounded-full', progress >= 1 ? 'bg-positive' : 'bg-accent')} style={{ width: `${progress * 100}%` }} />
            </div>
            <span className="tabular text-[11.5px] text-fg-muted">{pct(progress, 0)}</span>
          </div>
        )}
      </td>
    </tr>
  );
}
