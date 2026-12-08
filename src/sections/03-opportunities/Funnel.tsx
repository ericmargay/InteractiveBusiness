// Animated funnel: current vs AI-optimized, per stage count, conversion, loss, days and interventions.
import { motion, useReducedMotion } from 'motion/react';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { Legend, ROLE } from '@/components/charts/theme';
import { Segmented } from '@/components/ui/segmented';
import { AGENT_BY_ID } from '@/config/agents';
import type { FunnelStageRow } from '@/engine/funnel';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { STAGE_DEFS } from './stages';

export type FunnelView = 'current' | 'optimized' | 'compare';

const MIN_W = 1.5; // % — keeps tiny bottom stages visible; numbers carry the exact values.

export function Funnel({ current, optimized, view, onView, presenting }: { current: FunnelStageRow[]; optimized: FunnelStageRow[]; view: FunnelView; onView: (v: FunnelView) => void; presenting: boolean }) {
  const { t, l, num, pct } = useI18n();
  const reduce = useReducedMotion();
  const leads = current[0]?.count ?? null;
  const width = (c: number | null) => (c === null || !leads ? 0 : Math.max(MIN_W, (c / leads) * 100));
  const showCur = view !== 'optimized';
  const showOpt = view !== 'current';
  const sumDays = (rows: FunnelStageRow[]) => rows.reduce((a, r) => a + (r.days ?? 0), 0);

  const fmtCount = (c: number | null) => (c === null ? t('Pendiente', 'Pending') : num(c, c < 10 && c % 1 !== 0 ? 1 : 0));

  const table = {
    columns: [t('Etapa', 'Stage'), t('Actual', 'Current'), t('Conv. actual', 'Current conv.'), t('Optimizado', 'Optimized'), t('Conv. optimizada', 'Optimized conv.'), t('Pérdida actual', 'Current loss'), t('Días actual', 'Current days'), t('Días optimizado', 'Optimized days')],
    rows: STAGE_DEFS.map((s, i) => [
      l(s.label),
      fmtCount(current[i].count),
      current[i].rate === null ? (i === 0 ? '—' : t('Pendiente', 'Pending')) : pct(current[i].rate, 1),
      fmtCount(optimized[i].count),
      optimized[i].rate === null ? '—' : pct(optimized[i].rate, 1),
      current[i].lost === null ? '—' : num(current[i].lost, 1),
      current[i].days === null ? '—' : num(current[i].days, 1),
      optimized[i].days === null ? '—' : num(optimized[i].days, 1),
    ]),
  };

  return (
    <ChartFrame
      title={t('Actual frente a optimizado con IA', 'Current vs. AI-optimized')}
      description={t(
        `Tiempo estimado de prospecto a cierre: ${num(sumDays(current), 1)} días hoy · ${num(sumDays(optimized), 1)} días optimizado. Ventas fraccionarias = promedios estadísticos.`,
        `Estimated lead-to-close time: ${num(sumDays(current), 1)} days today · ${num(sumDays(optimized), 1)} days optimized. Fractional sales = statistical averages.`,
      )}
      legend={
        <Legend
          items={[
            ...(showCur ? [{ label: t('Actual', 'Current'), color: ROLE.current }] : []),
            ...(showOpt ? [{ label: t('Optimizado con IA (supuesto)', 'AI-optimized (assumption)'), color: ROLE.projected }] : []),
          ]}
        />
      }
      actions={
        <Segmented
          size="sm"
          value={view}
          onChange={onView}
          aria-label={t('Vista del embudo', 'Funnel view')}
          options={[
            { value: 'current', label: t('Actual', 'Current') },
            { value: 'optimized', label: t('Optimizado', 'Optimized') },
            { value: 'compare', label: t('Comparar', 'Compare') },
          ]}
        />
      }
      table={table}
      height={STAGE_DEFS.length * (presenting ? 74 : 70)}
    >
      <ol className="flex h-full flex-col justify-between">
        {STAGE_DEFS.map((s, i) => {
          const c = current[i];
          const o = optimized[i];
          const delta = c.count !== null && o.count !== null ? o.count - c.count : null;
          return (
            <li key={s.id} className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_minmax(0,8.5rem)] items-center gap-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_minmax(0,10rem)]">
              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium">{l(s.label)}</div>
                <div className="truncate text-[11.5px] text-fg-subtle">
                  {i === 0
                    ? t('100% de la entrada', '100% of inflow')
                    : c.rate === null
                      ? t('Tasa pendiente', 'Rate pending')
                      : `${pct(c.rate, 0)}${showOpt && o.rate !== null && o.rate !== c.rate ? ` → ${pct(o.rate, 0)}` : ''} ${t('de la etapa previa', 'of previous')}`}
                </div>
              </div>
              <div className="flex flex-col items-center gap-1" title={l(s.intervention)}>
                {showCur && (
                  <div className="flex h-3.5 w-full justify-center">
                    {c.count === null ? (
                      <div className="h-full w-full rounded-[4px] border border-dashed border-border-strong" />
                    ) : (
                      <motion.div className="h-full rounded-[4px]" style={{ background: ROLE.current }} initial={false} animate={{ width: `${width(c.count)}%` }} transition={{ duration: reduce ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }} />
                    )}
                  </div>
                )}
                {showOpt && (
                  <div className="flex h-3.5 w-full justify-center">
                    {o.count === null ? (
                      <div className="h-full w-full rounded-[4px] border border-dashed border-border-strong" />
                    ) : (
                      <motion.div className="h-full rounded-[4px]" style={{ background: ROLE.projected }} initial={false} animate={{ width: `${width(o.count)}%` }} transition={{ duration: reduce ? 0 : 0.6, delay: reduce ? 0 : 0.05, ease: [0.22, 1, 0.36, 1] }} />
                    )}
                  </div>
                )}
                {!presenting && s.agents.length > 0 && (
                  <div className="flex max-w-full flex-wrap justify-center gap-1">
                    {s.agents.map((a) => (
                      <span key={a} className="truncate rounded-full bg-surface-2 px-1.5 text-[10.5px] text-fg-muted hairline">
                        {l(AGENT_BY_ID[a].name)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="min-w-0 text-right">
                <div className="tabular text-[14px] font-semibold">
                  {showCur && <span className={cn(showOpt && 'text-fg-muted')}>{fmtCount(c.count)}</span>}
                  {showCur && showOpt && <span className="mx-1 text-fg-subtle">→</span>}
                  {showOpt && <span>{fmtCount(o.count)}</span>}
                </div>
                <div className="tabular truncate text-[11.5px] text-fg-subtle">
                  {view === 'compare' && delta !== null && i > 0 ? (
                    <span className={delta >= 0 ? 'text-positive' : 'text-negative'}>
                      {num(delta, Math.abs(delta) < 10 ? 2 : 0, { sign: true })}
                    </span>
                  ) : (showCur ? c.lost : o.lost) !== null && i > 0 ? (
                    `−${num((showCur ? c.lost : o.lost)!, 0)} ${t('perdidos', 'lost')}`
                  ) : null}
                  {(showCur ? c.days : o.days) !== null && i > 0 && <span> · {num((showCur ? c.days : o.days)!, 1)} d</span>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </ChartFrame>
  );
}
