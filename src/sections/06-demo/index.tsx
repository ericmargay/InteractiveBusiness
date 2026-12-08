import * as React from 'react';
import { ChevronDown, Pause, Play, RotateCcw, SkipForward, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { SectionHeader, SectionShell, SimulationBanner } from '@/components/common/Layout';
import { NumberField } from '@/components/common/NumberField';
import { FieldRow } from '@/components/common/Fields';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Segmented } from '@/components/ui/segmented';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tip } from '@/components/ui/tooltip';
import { AGENT_BY_ID, type AgentId, type Autonomy } from '@/config/agents';
import { str } from '@/engine/assessment';
import { formatMoney } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMode } from '@/state/hooks';
import { useApp } from '@/state/store';
import { AMENITY_LABEL, ZONES, ZONE_IDS, type Amenity } from './inventory';
import { AgentPanel, ChatPanel, CrmPanel } from './Panels';
import { DEFAULT_INPUTS, SCENARIOS, buildScript, crmAt, type DemoInputs, type ScenarioId } from './script';

const SPEEDS = ['0.5', '1', '2', '4'] as const;

export default function DemoSection() {
  const { t, l } = useI18n();
  const mode = useMode();
  const d = useDerived();
  const currency = useApp((s) => s.session.meta.currency);
  const fxRate = useApp((s) => s.session.meta.fx.rate);
  const agentsState = useApp((s) => s.session.agents);
  const assessment = useApp((s) => s.session.assessment);
  const [scenario, setScenario] = React.useState<ScenarioId>('new');
  const [inputs, setInputs] = React.useState<DemoInputs>(DEFAULT_INPUTS);
  const [respectConfig, setRespectConfig] = React.useState(false);
  const [pos, setPos] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [speed, setSpeed] = React.useState<(typeof SPEEDS)[number]>('1');
  const [showInputs, setShowInputs] = React.useState(mode === 'consulting');

  const company = str(assessment, 'companyName') ?? t('la inmobiliaria', 'the agency');
  const enabledKey = d.enabledAgents.join(',');
  const autonomyKey = JSON.stringify(agentsState);

  const steps = React.useMemo(() => {
    const enabled = new Set(d.enabledAgents);
    return buildScript(scenario, inputs, {
      company,
      enabled: (a: AgentId) => !respectConfig || enabled.has(a),
      autonomy: (a: AgentId) => (respectConfig ? (agentsState[a]?.autonomy ?? AGENT_BY_ID[a].defaultAutonomy) : AGENT_BY_ID[a].defaultAutonomy) as Autonomy,
      money: (n: number) => ({ es: formatMoney(n, { lang: 'es', currency, fxRate }), en: formatMoney(n, { lang: 'en', currency, fxRate }) }),
    });
  }, [scenario, inputs, respectConfig, enabledKey, autonomyKey, company, currency, fxRate]);

  // Reset playback whenever the script changes.
  React.useEffect(() => setPos(0), [steps]);

  // Autoplay shortly after the section opens.
  React.useEffect(() => {
    const id = setTimeout(() => setPlaying(true), 700);
    return () => clearTimeout(id);
  }, []);

  React.useEffect(() => {
    if (!playing) return;
    if (pos >= steps.length) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setPos((p) => p + 1), steps[pos].delay / Number(speed));
    return () => clearTimeout(id);
  }, [playing, pos, steps, speed]);

  const next = pos < steps.length ? steps[pos] : null;
  const snap = React.useMemo(() => crmAt(steps, pos), [steps, pos]);
  const totalCrm = steps.filter((s) => s.kind === 'crm').length;
  const done = pos >= steps.length;
  const sc = SCENARIOS.find((s) => s.id === scenario)!;
  const set = <K extends keyof DemoInputs>(k: K, v: DemoInputs[K]) => setInputs((x) => ({ ...x, [k]: v }));
  const forcedAfter = scenario === 'afterHours';

  return (
    <SectionShell wide>
      <SectionHeader
        n={6}
        eyebrow={t('Demostración', 'Demo')}
        title={t('Un prospecto escribe. Esto es lo que pasa.', 'A lead writes in. Here is what happens.')}
        subtitle={t(
          'Tres vistas al mismo tiempo: la conversación, el trabajo interno de los agentes y los cambios en el CRM.',
          'Three views at once: the conversation, the agents’ internal work and the CRM changes.',
        )}
      />
      <SimulationBanner />

      <Card className="mt-4 flex flex-col gap-4 p-4">
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('Escenario', 'Scenario')} data-no-swipe>
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={scenario === s.id}
              onClick={() => {
                setScenario(s.id);
                setPlaying(true);
              }}
              className={cn(
                'rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors',
                scenario === s.id ? 'bg-fg text-bg' : 'bg-surface-2 text-fg-muted hairline hover:text-fg',
              )}
            >
              {l(s.name)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 text-[13px] text-fg-muted">{l(sc.detail)}</p>
          <div className="flex items-center gap-1.5" data-no-swipe>
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                if (done) setPos(0);
                setPlaying((p) => !p || done);
              }}
              aria-label={playing ? t('Pausar', 'Pause') : t('Reproducir', 'Play')}
            >
              {playing ? <Pause /> : <Play />}
              {playing ? t('Pausar', 'Pause') : done ? t('Repetir', 'Replay') : t('Reproducir', 'Play')}
            </Button>
            <Tip content={t('Siguiente paso', 'Next step')}>
              <Button
                size="icon-sm"
                variant="secondary"
                disabled={done}
                onClick={() => {
                  setPlaying(false);
                  setPos((p) => Math.min(steps.length, p + 1));
                }}
                aria-label={t('Siguiente paso', 'Next step')}
              >
                <SkipForward />
              </Button>
            </Tip>
            <Tip content={t('Reiniciar', 'Reset')}>
              <Button
                size="icon-sm"
                variant="secondary"
                onClick={() => {
                  setPlaying(false);
                  setPos(0);
                }}
                aria-label={t('Reiniciar', 'Reset')}
              >
                <RotateCcw />
              </Button>
            </Tip>
            <Segmented size="sm" aria-label={t('Velocidad', 'Speed')} value={speed} onChange={setSpeed} options={SPEEDS.map((s) => ({ value: s, label: `${s}×` }))} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative h-1.5 min-w-40 flex-1 overflow-hidden rounded-full bg-surface-3">
            <motion.div className="absolute inset-y-0 left-0 rounded-full bg-accent" animate={{ width: `${(pos / Math.max(1, steps.length)) * 100}%` }} transition={{ duration: 0.3 }} />
          </div>
          <span className="tabular text-[12px] text-fg-muted">
            {t('Paso', 'Step')} {pos} / {steps.length}
          </span>
          <label className="flex items-center gap-2 text-[12.5px] text-fg-muted">
            <Switch checked={respectConfig} onCheckedChange={setRespectConfig} aria-label={t('Reflejar los agentes de la propuesta', 'Reflect the proposal’s agents')} />
            {t('Reflejar los agentes y la autonomía de la propuesta', 'Reflect the proposal’s agents and autonomy')}
          </label>
          <Button size="sm" variant="ghost" onClick={() => setShowInputs((v) => !v)} aria-expanded={showInputs}>
            <SlidersHorizontal /> {t('Prospecto sintético', 'Synthetic lead')}
            <ChevronDown className={cn('transition-transform', showInputs && 'rotate-180')} />
          </Button>
        </div>
        {showInputs && (
          <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4" data-no-swipe>
            <FieldRow label={t('Presupuesto', 'Budget')}>
              <NumberField kind="currency" value={inputs.budget} min={500_000} onChange={(v) => v !== null && set('budget', v)} />
            </FieldRow>
            <FieldRow label={t('Zona (ficticia)', 'Zone (fictitious)')}>
              <Select
                value={inputs.zone}
                onValueChange={(v) => set('zone', v as DemoInputs['zone'])}
                options={[{ value: 'any', label: t('Cualquiera', 'Any') }, ...ZONE_IDS.map((z) => ({ value: z, label: l(ZONES[z]) }))]}
              />
            </FieldRow>
            <FieldRow label={t('Tipo de inmueble', 'Property type')}>
              <Segmented
                value={inputs.type}
                onChange={(v) => set('type', v)}
                options={[
                  { value: 'apartment', label: t('Departamento', 'Apartment') },
                  { value: 'house', label: t('Casa', 'House') },
                ]}
              />
            </FieldRow>
            <FieldRow label={t('Horario del primer mensaje', 'Time of first message')}>
              <Segmented
                value={forcedAfter || inputs.afterHours ? 'after' : 'office'}
                onChange={(v) => set('afterHours', v === 'after')}
                options={[
                  { value: 'office', label: t('En horario · 11:05', 'Business hours · 11:05') },
                  { value: 'after', label: t('Fuera · 23:40', 'After · 23:40') },
                ]}
              />
            </FieldRow>
            <FieldRow label={t('Recámaras', 'Bedrooms')}>
              <Segmented value={String(inputs.bedrooms)} onChange={(v) => set('bedrooms', Number(v))} options={['1', '2', '3', '4'].map((x) => ({ value: x, label: x }))} />
            </FieldRow>
            <FieldRow label={t('Estacionamientos', 'Parking')}>
              <Segmented value={String(inputs.parking)} onChange={(v) => set('parking', Number(v))} options={['0', '1', '2'].map((x) => ({ value: x, label: x }))} />
            </FieldRow>
            <FieldRow label={t('Mascotas', 'Pets')}>
              <label className="flex h-9 items-center gap-2 text-[13px]">
                <Switch checked={inputs.pets} onCheckedChange={(v) => set('pets', v)} />
                {inputs.pets ? t('Tiene mascota', 'Has a pet') : t('Sin mascota', 'No pet')}
              </label>
            </FieldRow>
            <FieldRow label={t('Amenidades deseadas', 'Desired amenities')}>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(AMENITY_LABEL) as Amenity[]).map((a) => {
                  const on = inputs.amenities.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set('amenities', on ? inputs.amenities.filter((x) => x !== a) : [...inputs.amenities, a])}
                      className={cn('rounded-full px-2.5 py-1 text-[12px] transition-colors', on ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-fg-muted hairline hover:text-fg')}
                    >
                      {l(AMENITY_LABEL[a])}
                    </button>
                  );
                })}
              </div>
            </FieldRow>
          </div>
        )}
      </Card>

      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.15fr_1fr_0.95fr]">
        <ChatPanel steps={steps} pos={pos} next={next} playing={playing} />
        <AgentPanel steps={steps} pos={pos} next={next} playing={playing} />
        <CrmPanel snap={snap} total={totalCrm} className="md:col-span-2 md:h-[440px] xl:col-span-1 xl:h-[560px]" />
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-fg-subtle">
        {t(
          'Propiedades, zonas, nombres y conversaciones son ficticios. Las respuestas siguen guiones deterministas para ilustrar el flujo; en producción, los textos los generan los agentes con información aprobada por la inmobiliaria y bajo las reglas de autorización configuradas.',
          'Properties, zones, names and conversations are fictitious. Replies follow deterministic scripts to illustrate the flow; in production, texts are generated by the agents with agency-approved information and under the configured authorization rules.',
        )}
      </p>
    </SectionShell>
  );
}
