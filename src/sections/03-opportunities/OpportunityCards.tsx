import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertOctagon, AlertTriangle, ArrowRight, Check, Info } from 'lucide-react';
import { goTo } from '@/components/app/nav';
import { AGENT_BY_ID } from '@/config/agents';
import { detectOpportunities, type MetricKind, type Opportunity, type Severity } from '@/engine/opportunities';
import { useI18n, type I18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived } from '@/state/hooks';
import { useApp } from '@/state/store';
import { Button } from '@/components/ui/button';
import { ToolOnly } from '@/components/common/Layout';

const SEV: Record<Severity, { es: string; en: string; Icon: typeof AlertOctagon; cls: string }> = {
  high: { es: 'Prioridad alta', en: 'High priority', Icon: AlertOctagon, cls: 'bg-negative-soft text-negative' },
  medium: { es: 'Prioridad media', en: 'Medium priority', Icon: AlertTriangle, cls: 'bg-warning-soft text-warning' },
  low: { es: 'Prioridad baja', en: 'Low priority', Icon: Info, cls: 'bg-surface-2 text-fg-muted hairline' },
};

function metricText(v: number, kind: MetricKind, i: I18n) {
  switch (kind) {
    case 'minutes':
      return v >= 120 ? `${i.num(v)} min (${i.num(v / 60, 1)} h)` : `${i.num(v)} min`;
    case 'percent':
      return i.pct(v, 0);
    case 'hours':
      return `${i.num(v)} ${i.t('h/mes', 'h/mo')}`;
    case 'days':
      return `${i.num(v)} ${i.t('días', 'days')}`;
    default:
      return i.num(v);
  }
}

function Card({ o, index, enabled, large }: { o: Opportunity; index: number; enabled: Set<string>; large: boolean }) {
  const i18n = useI18n();
  const { t, l, lang } = i18n;
  const reduce = useReducedMotion();
  const sev = SEV[o.severity];
  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium', sev.cls)}>
          <sev.Icon className="size-3" />
          {sev[lang]}
        </span>
        {o.metric && (
          <span className="tabular text-right text-[12px] text-fg-muted" title={l(o.metric.label)}>
            {metricText(o.metric.value, o.metric.kind, i18n)}
          </span>
        )}
      </div>
      <h3 className={cn('font-semibold tracking-tight', large ? 'text-[18px]' : 'text-[15px]')}>{l(o.title)}</h3>
      <div className="flex flex-col gap-2 text-[13px] leading-relaxed">
        <p className="text-fg-muted">{l(o.problem)}</p>
        <p className="flex gap-2 text-fg">
          <ArrowRight className="mt-1 size-3.5 shrink-0 text-accent" />
          <span>{l(o.opportunity)}</span>
        </p>
      </div>
      <div className="mt-auto flex flex-wrap gap-1.5 border-t border-border pt-3">
        {o.agents.map((a) => {
          const on = enabled.has(a);
          return (
            <button
              key={a}
              type="button"
              onClick={() => goTo('agents')}
              title={on ? t('Incluido en la propuesta actual', 'Included in the current proposal') : t('No incluido en la propuesta actual', 'Not included in the current proposal')}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] transition-colors',
                on ? 'bg-accent-soft text-accent hover:bg-accent/20' : 'border border-dashed border-border-strong text-fg-muted hover:text-fg',
              )}
            >
              {on && <Check className="size-3" />}
              {l(AGENT_BY_ID[a].name)}
            </button>
          );
        })}
      </div>
    </motion.article>
  );
}

export function OpportunityCards({ presenting }: { presenting: boolean }) {
  const { t } = useI18n();
  const assessment = useApp((s) => s.session.assessment);
  const d = useDerived();
  const list = React.useMemo(() => detectOpportunities(assessment), [assessment]);
  const enabled = React.useMemo(() => new Set<string>(d.enabledAgents), [d.enabledAgents]);
  const shown = presenting ? list.slice(0, 6) : list;

  if (list.length === 0) {
    const empty = d.completeness.known === 0;
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border-strong p-6">
        <div className="text-sm font-medium">
          {empty
            ? t('Complete el diagnóstico para detectar problemas y oportunidades.', 'Complete the assessment to detect problems and opportunities.')
            : t('Con los datos actuales no se detectan problemas relevantes.', 'No relevant problems are detected with the current data.')}
        </div>
        <p className="text-[12.5px] text-fg-muted">
          {t('Las reglas solo se activan con datos conocidos; los campos pendientes nunca generan hallazgos.', 'Rules only fire on known data; pending fields never produce findings.')}
        </p>
        {empty && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => goTo('diagnosis')}>
              {t('Ir al diagnóstico', 'Go to assessment')}
            </Button>
            <ToolOnly>
              <Button size="sm" variant="ghost" onClick={() => useApp.getState().loadDemo('replace')}>
                {t('Cargar escenario de demostración', 'Load demo scenario')}
              </Button>
            </ToolOnly>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {shown.map((o, i) => (
        <Card key={o.id} o={o} index={i} enabled={enabled} large={presenting} />
      ))}
    </div>
  );
}
