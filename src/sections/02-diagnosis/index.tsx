// 02 · Agency assessment: dynamic questionnaire captured live during the meeting.
import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, FlaskConical, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SectionHeader, SectionShell, ToolOnly } from '@/components/common/Layout';
import { goTo } from '@/components/app/nav';
import { toast } from '@/components/app/toast';
import { FIELDS, FIELD_BY_ID, GROUPS, type FieldGroup } from '@/config/assessment';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMode } from '@/state/hooks';
import { useApp } from '@/state/store';
import { CompletenessPanel, ConsistencyPanel } from './Completeness';
import { FieldEditor } from './FieldEditor';

export default function DiagnosisSection() {
  const { t, l } = useI18n();
  const mode = useMode();
  const d = useDerived();
  const reduce = useReducedMotion();
  const presenting = mode === 'presentation';
  const [step, setStep] = React.useState(0);
  const [jump, setJump] = React.useState<string | null>(null);
  const [flash, setFlash] = React.useState<string | null>(null);

  const loadDemo = () => {
    const st = useApp.getState();
    const hasClientData = d.completeness.known > 0 && !st.session.meta.isDemo;
    if (hasClientData && !window.confirm(t('Ya hay información capturada. ¿Reemplazar toda la sesión por el escenario de demostración?', 'There is captured information. Replace the whole session with the demo scenario?'))) return;
    st.loadDemo('replace');
    toast(t('Escenario de demostración cargado (valores hipotéticos)', 'Demo scenario loaded (hypothetical values)'));
  };
  const fillPending = () => {
    useApp.getState().loadDemo('fillPending');
    toast(t('Pendientes completados con supuestos de demostración', 'Pending fields filled with demo assumptions'));
  };

  const onJump = (id: string) => {
    const g = FIELD_BY_ID[id]?.group;
    const idx = GROUPS.findIndex((x) => x.id === g);
    if (idx >= 0) setStep(idx);
    setJump(id);
  };
  React.useEffect(() => {
    if (!jump) return;
    const id = jump;
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(`field-${id}`);
      el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      const input = (document.getElementById(`in-${id}`) as HTMLElement | null) ?? el?.querySelector<HTMLElement>('input,button');
      setTimeout(() => input?.focus({ preventScroll: true }), reduce ? 0 : 350);
      setFlash(id);
      setTimeout(() => setFlash((f) => (f === id ? null : f)), 1600);
      setJump(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [jump, reduce, step]);

  const actions = (
    <ToolOnly>
      <Button variant="secondary" onClick={loadDemo}>
        <FlaskConical /> {t('Cargar escenario de demostración', 'Load demo scenario')}
      </Button>
      {d.completeness.known < d.completeness.total && d.completeness.known > 0 && (
        <Button variant="ghost" onClick={fillPending}>
          <Wand2 /> {t('Completar pendientes con demo', 'Fill pending with demo')}
        </Button>
      )}
    </ToolOnly>
  );

  const groupFields = (g: FieldGroup) => FIELDS.filter((f) => f.group === g);

  return (
    <SectionShell wide>
      <SectionHeader
        n={2}
        eyebrow={t('Levantamiento de información', 'Information gathering')}
        title={t('Diagnóstico de la inmobiliaria', 'Agency assessment')}
        subtitle={t(
          'Capturemos juntos cómo opera hoy la inmobiliaria. Cada dato indica si está confirmado, es una estimación, un supuesto de demostración o sigue pendiente.',
          'Let’s capture together how the agency operates today. Each data point shows whether it is confirmed, an estimate, a demo assumption or still pending.',
        )}
        actions={actions}
      />

      <div className={cn('grid gap-4', presenting ? 'lg:grid-cols-[1.4fr_1fr]' : 'lg:grid-cols-[1.6fr_1fr]')}>
        <CompletenessPanel onJump={onJump} compact={presenting} />
        <ConsistencyPanel />
      </div>

      {presenting ? (
        // Focused stepper: one group at a time, large inputs.
        <div className="mt-10">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4" role="tablist" aria-label={t('Grupos', 'Groups')}>
            {GROUPS.map((g, i) => {
              const gr = d.completeness.groups[g.id];
              const active = i === step;
              return (
                <button
                  key={g.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setStep(i)}
                  className={cn(
                    'flex flex-col gap-2 rounded-2xl border p-4 text-left transition-colors',
                    active ? 'border-accent/50 bg-accent-soft' : 'border-border bg-surface hover:border-border-strong',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('tabular text-[12px] font-medium', active ? 'text-accent' : 'text-fg-subtle')}>{String(i + 1).padStart(2, '0')}</span>
                    <span className="tabular text-[12px] text-fg-muted">
                      {gr.known}/{gr.total}
                    </span>
                  </div>
                  <span className="text-[15px] font-semibold tracking-tight">{l(g.label)}</span>
                  <div className="h-1 overflow-hidden rounded-full bg-surface-3">
                    <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(gr.known / gr.total) * 100}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
          <motion.div
            key={GROUPS[step].id}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 grid items-start gap-3 sm:grid-cols-2"
          >
            {groupFields(GROUPS[step].id).map((f) => (
              <FieldEditor key={f.id} field={f} large flash={flash === f.id} />
            ))}
          </motion.div>
          <div className="mt-6 flex items-center justify-between gap-3">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              <ArrowLeft /> {step > 0 ? l(GROUPS[step - 1].label) : t('Anterior', 'Previous')}
            </Button>
            {step < GROUPS.length - 1 ? (
              <Button variant="secondary" onClick={() => setStep((s) => Math.min(GROUPS.length - 1, s + 1))}>
                {l(GROUPS[step + 1].label)} <ArrowRight />
              </Button>
            ) : (
              <Button variant="accent" onClick={() => goTo('opportunities')}>
                {t('Ver problemas y oportunidades', 'See problems and opportunities')} <ArrowRight />
              </Button>
            )}
          </div>
        </div>
      ) : (
        // Consulting: every group visible.
        <div className="mt-10 flex flex-col gap-10">
          {GROUPS.map((g) => {
            const gr = d.completeness.groups[g.id];
            return (
              <section key={g.id} aria-labelledby={`grp-${g.id}`}>
                <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-border pb-3">
                  <h2 id={`grp-${g.id}`} className="text-lg font-semibold tracking-tight">
                    {l(g.label)}
                  </h2>
                  <span className="tabular text-[12px] text-fg-muted">
                    {gr.known}/{gr.total} {t('con valor', 'with a value')}
                  </span>
                </div>
                <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {groupFields(g.id).map((f) => (
                    <FieldEditor key={f.id} field={f} flash={flash === f.id} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </SectionShell>
  );
}
