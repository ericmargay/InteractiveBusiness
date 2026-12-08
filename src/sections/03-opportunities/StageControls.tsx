// Per-stage sliders: CURRENT rates write the assessment (shared with the diagnosis);
// OPTIMIZED rates write the funnel assumptions. Days per stage are editable in the detailed view.
import { Slider } from '@/components/ui/slider';
import { NumberField } from '@/components/common/NumberField';
import { Detail } from '@/components/common/Layout';
import { StatusDot } from '@/components/common/Status';
import { ROLE } from '@/components/charts/theme';
import { num } from '@/engine/assessment';
import { useI18n } from '@/lib/i18n';
import type { Stage } from '@/state/schema';
import { useApp } from '@/state/store';
import { STAGE_DEFS } from './stages';

function RateRow({ label, color, value, onChange, pending, ariaLabel }: { label: string; color: string; value: number | null; onChange: (v: number | null) => void; pending?: boolean; ariaLabel: string }) {
  const { pct, t } = useI18n();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[12px]">
        <span className="inline-flex items-center gap-1.5 text-fg-muted">
          <span className="inline-block size-2 rounded-[3px]" style={{ background: color }} />
          {label}
        </span>
        <span className="tabular font-medium">{value === null ? t('Pendiente', 'Pending') : pct(value, 1)}</span>
      </div>
      {value === null || pending ? (
        <NumberField size="sm" kind="percent" decimals={1} min={0} max={1} allowNull value={value} onChange={onChange} aria-label={ariaLabel} />
      ) : (
        <Slider value={value} onValueChange={(v) => onChange(v)} min={0} max={1} step={0.005} accent={color} aria-label={ariaLabel} />
      )}
    </div>
  );
}

export function StageControls() {
  const { t, l } = useI18n();
  const assessment = useApp((s) => s.session.assessment);
  const funnel = useApp((s) => s.session.funnel);
  const setField = useApp((s) => s.setField);
  const mutate = useApp((s) => s.mutate);

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" data-no-swipe>
      {STAGE_DEFS.slice(1).map((s) => {
        const id = s.id as Stage;
        const field = s.field!;
        const cur = num(assessment, field);
        const status = assessment[field]?.status ?? 'pending';
        return (
          <div key={s.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold tracking-tight">{l(s.label)}</div>
                <div className="text-[11.5px] leading-snug text-fg-subtle">{t('% de la etapa previa', '% of previous stage')}</div>
              </div>
              <StatusDot status={status} className="mt-1.5" />
            </div>
            <RateRow label={t('Actual', 'Current')} color={ROLE.current} value={cur} onChange={(v) => setField(field, v)} ariaLabel={`${l(s.label)} — ${t('actual', 'current')}`} />
            <RateRow
              label={t('Optimizado', 'Optimized')}
              color={ROLE.projected}
              value={funnel.optimized[id]}
              onChange={(v) => v !== null && mutate((x) => void (x.funnel.optimized[id] = v))}
              ariaLabel={`${l(s.label)} — ${t('optimizado', 'optimized')}`}
            />
            <Detail>
              <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
                <label className="flex flex-col gap-1 text-[11px] text-fg-muted">
                  {t('Días hoy', 'Days today')}
                  <NumberField size="sm" kind="number" decimals={2} min={0} value={funnel.daysCurrent[id]} onChange={(v) => v !== null && mutate((x) => void (x.funnel.daysCurrent[id] = v))} aria-label={`${l(s.label)} — ${t('días hoy', 'days today')}`} />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-fg-muted">
                  {t('Días con IA', 'Days with AI')}
                  <NumberField size="sm" kind="number" decimals={2} min={0} value={funnel.daysOptimized[id]} onChange={(v) => v !== null && mutate((x) => void (x.funnel.daysOptimized[id] = v))} aria-label={`${l(s.label)} — ${t('días con IA', 'days with AI')}`} />
                </label>
              </div>
            </Detail>
          </div>
        );
      })}
    </div>
  );
}
