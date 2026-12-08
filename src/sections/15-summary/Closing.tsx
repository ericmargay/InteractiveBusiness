import * as React from 'react';
import { animate, motion, useReducedMotion } from 'motion/react';
import { House } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { PendingBlock } from '@/components/common/Layout';
import { collectAssumptions } from '@/export/data';
import { closingAnswer, SCENARIO_NAMES } from '@/export/report';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useSession } from '@/state/hooks';

function CountUp({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [v, setV] = React.useState(reduce ? value : 0);
  React.useEffect(() => {
    if (reduce) return setV(value);
    const c = animate(0, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [value, reduce]);
  return <>{v}</>;
}

/** Closing question: how many additional deals pay for the implementation. */
export function ClosingHero() {
  const { t, money, num, lang, ctx, months } = useI18n();
  const s = useSession();
  const d = useDerived();
  const reduce = useReducedMotion();
  const c = closingAnswer(s, d, lang);
  const assumptions = React.useMemo(() => collectAssumptions(s, d, ctx), [s, d, ctx]);
  const tokens = c.whole ?? 0;
  const shown = Math.min(tokens, 16);
  const mod = d.financial.scenarios.find((x) => x.id === 'moderate');

  return (
    <Card className="relative overflow-hidden p-0">
      <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full opacity-60 blur-3xl" style={{ background: 'radial-gradient(circle, var(--glow), transparent 70%)' }} />
      <div className="relative grid gap-0 lg:grid-cols-[1.35fr_1fr]">
        <div className="p-6 md:p-8">
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-accent">{t('La pregunta clave', 'The key question')}</div>
          <h2 className="mt-3 max-w-2xl text-balance text-2xl font-semibold leading-tight tracking-[-0.02em] md:text-[32px]">
            {t(
              '¿Cuántas operaciones inmobiliarias adicionales necesita generar esta tecnología para pagar su propia implementación?',
              'How many additional real-estate deals does this technology need to generate to pay for its own implementation?',
            )}
          </h2>
          {c.available ? (
            <>
              <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-3">
                <div className="tabular text-[96px] font-semibold leading-[0.85] tracking-[-0.05em] text-accent md:text-[128px]">
                  <CountUp value={tokens} />
                </div>
                <div className="pb-2">
                  <div className="text-lg font-medium">{tokens === 1 ? t('operación adicional', 'additional deal') : t('operaciones adicionales', 'additional deals')}</div>
                  <div className="tabular text-[13px] text-fg-muted">
                    {money(c.investment)} ÷ {money(c.contribution)} {t('por operación', 'per deal')} = {num(c.exact, 2)}
                  </div>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-1.5" aria-hidden>
                {Array.from({ length: shown }).map((_, i) => (
                  <motion.span
                    key={i}
                    initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: reduce ? 0 : 0.35 + i * 0.06 }}
                    className="flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent"
                  >
                    <House className="size-4.5" />
                  </motion.span>
                ))}
                {tokens > shown && <span className="flex h-9 items-center px-2 text-sm text-fg-muted">+{tokens - shown}</span>}
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-surface-2 p-3 hairline">
                  <div className="tabular text-xl font-semibold">{num(c.monthly, 2)}</div>
                  <div className="text-[12px] leading-snug text-fg-muted">{t('operaciones adicionales al mes cubren el costo mensual del sistema', 'additional deals per month cover the monthly system cost')}</div>
                </div>
                <div className="rounded-xl bg-surface-2 p-3 hairline">
                  <div className="tabular text-xl font-semibold">{num(c.horizonDeals, 1)}</div>
                  <div className="text-[12px] leading-snug text-fg-muted">
                    {t(`operaciones en ${c.horizon} meses cubren implementación y operación`, `deals in ${c.horizon} months cover implementation and operation`)}
                  </div>
                </div>
                <div className="rounded-xl bg-surface-2 p-3 hairline">
                  <div className="tabular text-xl font-semibold">{num(c.austereDeals, 2)}</div>
                  <div className="text-[12px] leading-snug text-fg-muted">{t('operaciones pagan la versión austera (sin hardware ni consumos)', 'deals pay for the austere version (excluding hardware and consumption)')}</div>
                </div>
              </div>
              {mod && (
                <p className="mt-4 text-[13px] leading-relaxed text-fg-muted">
                  {t('Como referencia, el escenario', 'For reference, the')} {SCENARIO_NAMES[lang].moderate.toLowerCase()} {t('proyecta', 'scenario projects')}{' '}
                  <span className="tabular font-medium text-fg">{num(mod.projection.totalAdditionalSales, 1)}</span> {t(`operaciones adicionales en ${c.horizon} meses`, `additional deals over ${c.horizon} months`)}
                  {mod.projection.paybackMonths !== null && (
                    <>
                      {' '}
                      {t('y recupera la inversión en', 'and recovers the investment in')} <span className="font-medium text-fg">{months(mod.projection.paybackMonths)}</span>
                    </>
                  )}
                  . {t('Es una estimación, no una garantía.', 'It is an estimate, not a guarantee.')}
                </p>
              )}
            </>
          ) : (
            <PendingBlock className="mt-6" missing={c.missing.length ? c.missing : [t('Margen de contribución positivo', 'Positive contribution margin')]} />
          )}
        </div>
        <div className="border-t border-border bg-surface-2/40 p-6 md:p-8 lg:border-l lg:border-t-0">
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">{t('Supuestos utilizados', 'Assumptions used')}</div>
          <p className="mt-1 text-[12px] text-fg-muted">
            {t('Inversión considerada', 'Investment considered')}: {c.costSourceLabel.toLowerCase()}.
          </p>
          <dl className="mt-4 flex flex-col divide-y divide-border">
            {assumptions.map((a) => (
              <div key={a.label} className="flex items-start justify-between gap-3 py-2">
                <dt className="text-[12.5px] text-fg-muted">{a.label}</dt>
                <dd className="text-right">
                  <div className={cn('tabular text-[13px] font-medium', a.value === (lang === 'es' ? 'Pendiente' : 'Pending') && 'text-warning')}>{a.value}</div>
                  <div className="text-[11px] text-fg-subtle">{a.status}</div>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Card>
  );
}
