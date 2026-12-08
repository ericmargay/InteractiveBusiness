import { AlertTriangle, CircleCheck, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { STATUS_META, STATUS_ORDER } from '@/components/common/Status';
import { FIELD_BY_ID, GROUPS } from '@/config/assessment';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived } from '@/state/hooks';

function Ring({ value, size = 76, warn }: { value: number; size?: number; warn?: boolean }) {
  const r = 32;
  const C = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 80 80" style={{ width: size, height: size }} className="-rotate-90 shrink-0" aria-hidden>
      <circle cx="40" cy="40" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="7" />
      {value > 0 && <circle cx="40" cy="40" r={r} fill="none" stroke={warn ? 'var(--warning)' : 'var(--positive)'} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${C * value} ${C}`} style={{ transition: 'stroke-dasharray .5s ease' }} />}
    </svg>
  );
}

/** Overall completeness, breakdown by data status and by group, plus critical pending variables. */
export function CompletenessPanel({ onJump, compact }: { onJump: (fieldId: string) => void; compact?: boolean }) {
  const { t, l, lang, pct, num } = useI18n();
  const d = useDerived();
  const c = d.completeness;
  const warn = c.criticalPending.length > 0;
  return (
    <Card className={cn('flex flex-col gap-5 p-5', compact && 'gap-4')}>
      <div className="flex items-center gap-5">
        <div className="relative">
          <Ring value={c.pct} warn={warn} size={compact ? 64 : 76} />
          <span className="tabular absolute inset-0 flex items-center justify-center text-[15px] font-semibold">{pct(c.pct, 0)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold tracking-tight">{t('Información recopilada', 'Information collected')}</div>
          <div className="mt-0.5 text-[12.5px] text-fg-muted">
            {num(c.known)} {t('de', 'of')} {num(c.total)} {t('campos con valor', 'fields with a value')} ·{' '}
            {t('información real del cliente', 'real client information')}: {pct((c.byStatus.confirmed + c.byStatus.estimate) / c.total, 0)}
          </div>
          {/* status breakdown */}
          <div className="mt-3 flex h-2 w-full gap-[2px] overflow-hidden rounded-full" role="img" aria-label={t('Distribución por estado', 'Breakdown by status')}>
            {STATUS_ORDER.map((s) =>
              c.byStatus[s] > 0 ? <div key={s} style={{ width: `${(c.byStatus[s] / c.total) * 100}%`, background: STATUS_META[s].color }} className="h-full first:rounded-l-full last:rounded-r-full" /> : null,
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-fg-muted">
            {STATUS_ORDER.map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5">
                <span className="inline-block size-2 rounded-full" style={{ background: STATUS_META[s].color }} />
                {STATUS_META[s].short[lang]} <span className="tabular text-fg">{c.byStatus[s]}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-2 items-end gap-x-5 gap-y-3 xl:grid-cols-4">
          {GROUPS.map((g) => {
            const gr = c.groups[g.id];
            return (
              <div key={g.id} className="min-w-0">
                <div className="flex items-end justify-between gap-2 text-[12px] leading-tight">
                  <span className="text-fg-muted">{l(g.label)}</span>
                  <span className="tabular text-fg">
                    {gr.known}/{gr.total}
                  </span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(gr.known / gr.total) * 100}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div>
        {warn ? (
          <>
            <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-fg">
              <AlertTriangle className="size-3.5 text-warning" />
              {t('Variables críticas pendientes', 'Critical variables pending')} ({c.criticalPending.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {c.criticalPending.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onJump(f.id)}
                  className="rounded-full border border-dashed border-border-strong px-2.5 py-1 text-[12px] text-fg-muted transition-colors hover:border-accent hover:text-accent"
                >
                  {l(FIELD_BY_ID[f.id].label)}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-1.5 text-[12.5px] text-positive">
            <CircleCheck className="size-4" />
            {t('Todas las variables críticas tienen valor.', 'All critical variables have a value.')}
          </div>
        )}
      </div>
    </Card>
  );
}

/** Cross-checks between related answers. */
export function ConsistencyPanel() {
  const { t, num, pct } = useI18n();
  const d = useDerived();
  const sc = d.financial.salesCheck;
  const fc = d.funnel.consistency;
  const items: { ok: boolean; text: string }[] = [];
  if (sc) {
    const ok = sc.diff === null || Math.abs(sc.diff) <= 0.1;
    items.push({
      ok,
      text: ok
        ? t(
            `Las ventas reportadas (${num(sc.reported, 1)}) coinciden con prospectos × conversión (${num(sc.computed, 1)}).`,
            `Reported sales (${num(sc.reported, 1)}) match leads × conversion (${num(sc.computed, 1)}).`,
          )
        : t(
            `Las ventas reportadas (${num(sc.reported, 1)}) no coinciden con prospectos × conversión (${num(sc.computed, 1)}). El simulador usa prospectos × conversión: conviene confirmar ambos datos.`,
            `Reported sales (${num(sc.reported, 1)}) do not match leads × conversion (${num(sc.computed, 1)}). The simulator uses leads × conversion: confirm both figures.`,
          ),
    });
  }
  if (fc.consistent !== null) {
    items.push({
      ok: fc.consistent,
      text: fc.consistent
        ? t(`El embudo por etapas (${pct(fc.implied, 2)}) es consistente con la conversión global (${pct(fc.global, 2)}).`, `The stage funnel (${pct(fc.implied, 2)}) is consistent with the overall conversion (${pct(fc.global, 2)}).`)
        : t(
            `El embudo por etapas implica ${pct(fc.implied, 2)} y la conversión global es ${pct(fc.global, 2)}. Revise las tasas por etapa o la conversión global.`,
            `The stage funnel implies ${pct(fc.implied, 2)} while overall conversion is ${pct(fc.global, 2)}. Review stage rates or overall conversion.`,
          ),
    });
  }
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="text-[15px] font-semibold tracking-tight">{t('Verificaciones de consistencia', 'Consistency checks')}</div>
      {items.length === 0 ? (
        <p className="text-[12.5px] leading-relaxed text-fg-muted">
          {t('Aparecen al capturar prospectos, conversión, ventas mensuales y tasas por etapa.', 'They appear once leads, conversion, monthly sales and stage rates are captured.')}
        </p>
      ) : (
        items.map((it, i) => (
          <div key={i} className={cn('flex items-start gap-2 rounded-lg px-3 py-2 text-[12.5px] leading-relaxed', it.ok ? 'bg-positive-soft' : 'bg-warning-soft')}>
            {it.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-positive" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />}
            <span>{it.text}</span>
          </div>
        ))
      )}
      <div className="mt-auto flex items-start gap-2 border-t border-border pt-3 text-[12px] leading-relaxed text-fg-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-fg-subtle" />
        {t(
          'Solo información agregada de la empresa. No capture datos personales de prospectos o clientes reales en esta aplicación.',
          'Company-level information only. Do not enter personal data of real leads or clients in this application.',
        )}
      </div>
    </Card>
  );
}
