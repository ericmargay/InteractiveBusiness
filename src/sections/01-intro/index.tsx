// 01 · Introduction and value proposition.
import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Clock, Database, FlaskConical, ListChecks, Lock, Repeat, Target, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { Detail, SectionShell, ToolOnly } from '@/components/common/Layout';
import { Icon } from '@/components/common/Icon';
import { goTo } from '@/components/app/nav';
import { toast } from '@/components/app/toast';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived } from '@/state/hooks';
import { useApp } from '@/state/store';
import { SECTIONS } from '../registry';
import { ConceptDiagram, type DiagramState } from './ConceptDiagram';

const ease = [0.22, 1, 0.36, 1] as const;

const BENEFITS = [
  { Icon: Clock, es: ['Atención continua', 'Cada prospecto recibe respuesta inmediata, también de noche y en fin de semana.'], en: ['Always-on response', 'Every lead gets an immediate reply, also at night and on weekends.'] },
  { Icon: Repeat, es: ['Seguimiento inteligente', 'Ninguna conversación se enfría por falta de seguimiento.'], en: ['Smart follow-up', 'No conversation goes cold for lack of follow-up.'] },
  { Icon: Target, es: ['Mayor aprovechamiento de prospectos', 'Más valor de cada peso invertido en publicidad.'], en: ['Better use of every lead', 'More value from every peso spent on advertising.'] },
  { Icon: ListChecks, es: ['Menor carga administrativa', 'Menos captura manual, reportes y búsquedas repetitivas.'], en: ['Less admin workload', 'Less manual entry, reporting and repetitive searching.'] },
  { Icon: Database, es: ['Información centralizada', 'Un historial único por cliente, sin importar el canal.'], en: ['Centralized information', 'One history per client, whatever the channel.'] },
  { Icon: TrendingUp, es: ['Mejor capacidad comercial', 'Asesores dedicados a visitar, negociar y cerrar.'], en: ['More sales capacity', 'Advisors focused on viewings, negotiation and closing.'] },
  { Icon: Lock, es: ['Control sobre la infraestructura', 'Local, nube o híbrida: usted decide dónde viven sus datos.'], en: ['Control over infrastructure', 'Local, cloud or hybrid: you decide where your data lives.'] },
] as const;

const CONTRAST = {
  before: {
    es: ['Respuestas tardías', 'Datos en hojas de cálculo', 'Seguimiento olvidado', 'Difícil de medir'],
    en: ['Late replies', 'Data in spreadsheets', 'Forgotten follow-up', 'Hard to measure'],
  },
  after: {
    es: ['Respuesta inmediata', 'Historial único', 'Seguimiento automático', 'Indicadores medibles'],
    en: ['Immediate reply', 'Single history', 'Automatic follow-up', 'Measurable KPIs'],
  },
};

export default function IntroSection() {
  const { t, lang, l } = useI18n();
  const reduce = useReducedMotion();
  const d = useDerived();
  const [state, setState] = React.useState<DiagramState>(reduce ? 'after' : 'before');
  const touched = React.useRef(false);

  // Auto-play the transition once; manual control afterwards.
  React.useEffect(() => {
    if (reduce) return;
    const id = setTimeout(() => {
      if (!touched.current) setState('after');
    }, 1600);
    return () => clearTimeout(id);
  }, [reduce]);

  const loadDemo = () => {
    const st = useApp.getState();
    const hasData = d.completeness.known > 0 && !st.session.meta.isDemo;
    if (hasData && !window.confirm(t('Ya hay información capturada. ¿Reemplazarla por el escenario de demostración?', 'There is captured information. Replace it with the demo scenario?'))) return;
    st.loadDemo('replace');
    toast(t('Escenario de demostración cargado (valores hipotéticos)', 'Demo scenario loaded (hypothetical values)'));
  };

  const lines = ['Your business.', 'Your data.', 'Your intelligence.'];

  return (
    <SectionShell wide>
      <div className="grid min-h-[calc(100dvh-13rem)] items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        {/* Hero copy */}
        <div className="flex flex-col">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
            className="mb-6 flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.16em] text-fg-subtle"
          >
            <span className="tabular text-accent">01</span>
            <span>Real Estate Intelligence</span>
          </motion.div>
          <h1 className="text-[clamp(2.4rem,4.4vw,5.4rem)] font-semibold leading-[0.98] tracking-[-0.045em]">
            {lines.map((line, i) => (
              <motion.span
                key={line}
                className={cn('block', i === 2 && 'bg-clip-text pb-[0.08em] text-transparent')}
                style={i === 2 ? { backgroundImage: 'linear-gradient(100deg, var(--fg) 10%, var(--accent) 70%, color-mix(in oklab, var(--accent) 60%, var(--positive)) 100%)' } : undefined}
                initial={reduce ? false : { opacity: 0, y: 24, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.8, delay: 0.1 + i * 0.16, ease }}
              >
                {line}
              </motion.span>
            ))}
          </h1>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6, ease }}
            className="mt-7 max-w-xl text-pretty text-[17px] leading-relaxed text-fg-muted md:text-[19px]"
          >
            {t(
              'Infraestructura de inteligencia artificial diseñada para transformar la manera en que una inmobiliaria opera, administra sus clientes y genera nuevas oportunidades comerciales.',
              'Artificial intelligence infrastructure designed to transform how a real-estate agency operates, manages its clients and creates new business opportunities.',
            )}
          </motion.p>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.78, ease }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Button size="lg" variant="accent" onClick={() => goTo('diagnosis')}>
              {t('Comenzar diagnóstico', 'Start assessment')}
              <ArrowRight />
            </Button>
            <ToolOnly>
              <Button size="lg" variant="secondary" onClick={loadDemo}>
                <FlaskConical />
                {t('Cargar escenario de demostración', 'Load demo scenario')}
              </Button>
            </ToolOnly>
          </motion.div>
          <motion.p
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="mt-6 max-w-lg text-[12.5px] leading-relaxed text-fg-subtle"
          >
            {t(
              'No sustituye a su equipo comercial ni garantiza un incremento determinado de ventas: amplía la capacidad del equipo y hace medible la operación.',
              'It does not replace your sales team nor guarantee a specific sales increase: it expands the team’s capacity and makes operations measurable.',
            )}
          </motion.p>
        </div>

        {/* Concept diagram */}
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.25, ease }}
          className="flex flex-col items-center gap-5"
        >
          <div className="w-full max-w-[560px]">
            <ConceptDiagram state={state} />
          </div>
          <div className="flex flex-col items-center gap-3">
            <Segmented
              aria-label={t('Tipo de operación', 'Operation type')}
              value={state}
              onChange={(v) => {
                touched.current = true;
                setState(v);
              }}
              options={[
                { value: 'before', label: t('Operación tradicional', 'Traditional operation') },
                { value: 'after', label: t('Operación conectada', 'Connected operation') },
              ]}
            />
            <motion.div key={state} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="flex flex-col items-center gap-2.5">
              <p className="text-center text-[13px] text-fg-muted">
                {state === 'before'
                  ? t('Fragmentada, dependiente de procesos manuales.', 'Fragmented, dependent on manual processes.')
                  : t('Conectada, medible y parcialmente automatizada.', 'Connected, measurable and partially automated.')}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {CONTRAST[state][lang].map((c) => (
                  <span
                    key={c}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[12px] font-medium',
                      state === 'before' ? 'border border-dashed border-border-strong text-fg-subtle' : 'bg-accent-soft text-accent',
                    )}
                  >
                    {c}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Benefits */}
      <div className="mt-16">
        <h2 className="mb-6 text-[13px] font-medium uppercase tracking-[0.14em] text-fg-subtle">{t('Lo que cambia en la operación', 'What changes in operations')}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b, i) => {
            const [title, text] = b[lang];
            return (
              <motion.div
                key={title}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: i * 0.05, ease }}
                className="group rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-border-strong"
              >
                <div className="mb-4 flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <b.Icon className="size-[18px]" />
                </div>
                <div className="text-[15px] font-semibold tracking-tight">{title}</div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-fg-muted">{text}</p>
              </motion.div>
            );
          })}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: 0.35, ease }}
            className="rounded-2xl border border-dashed border-border-strong p-5"
          >
            <div className="text-[15px] font-semibold tracking-tight">{t('Lo que no prometemos', 'What we do not promise')}</div>
            <ul className="mt-2 flex flex-col gap-1.5 text-[13px] leading-relaxed text-fg-muted">
              <li>{t('Sustituir a sus asesores.', 'Replacing your advisors.')}</li>
              <li>{t('Un incremento garantizado de ventas.', 'A guaranteed sales increase.')}</li>
              <li>{t('Cifras definitivas: cada número de esta propuesta es un supuesto editable.', 'Final figures: every number in this proposal is an editable assumption.')}</li>
            </ul>
          </motion.div>
        </div>
      </div>

      {/* Meeting agenda (consulting / details) */}
      <Detail>
        <div className="mt-16">
          <h2 className="mb-4 text-[13px] font-medium uppercase tracking-[0.14em] text-fg-subtle">{t('Recorrido de la reunión', 'Meeting walkthrough')}</h2>
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.slice(1).map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => goTo(s.id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-3 text-left text-[13px] transition-colors hover:border-border-strong hover:bg-surface-2"
                >
                  <span className="tabular w-6 text-[12px] text-fg-subtle">{String(s.n).padStart(2, '0')}</span>
                  <Icon name={s.icon} className="size-4 text-fg-muted" />
                  <span className="min-w-0 flex-1 truncate">{l(s.title)}</span>
                  <ArrowRight className="size-3.5 text-fg-subtle" />
                </button>
              </li>
            ))}
          </ol>
        </div>
      </Detail>
    </SectionShell>
  );
}
