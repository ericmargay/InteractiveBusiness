import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Globe, Layers, Lock, ShieldCheck, Wifi } from 'lucide-react';
import { DetailsToggle, Detail, Note, Panel, SectionHeader, SectionShell } from '@/components/common/Layout';
import { Badge } from '@/components/ui/badge';
import { Segmented } from '@/components/ui/segmented';
import { DATA_CLASSES, DATA_CLASS_DEFS, type DataClass } from '@/config/security';
import { goTo } from '@/components/app/nav';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMode } from '@/state/hooks';
import type { InfraMode } from '@/state/schema';
import { useApp } from '@/state/store';
import { FLOWS, FLOW_BY_ID, NODES, STACK, layout, type FlowId, type NodeId } from './data';
import { ArchitectureDiagram } from './Diagram';

type Tone = 'in' | 'out' | 'guarded' | 'never';

function boundary(mode: InfraMode, c: DataClass): { stored: { es: string; en: string }; ai: { es: string; en: string }; tone: Tone } {
  const cloud = mode === 'cloud';
  switch (c) {
    case 'public':
      return { stored: { es: 'Puede publicarse', en: 'Can be published' }, ai: { es: 'Puede enviarse a modelos externos', en: 'Can be sent to external models' }, tone: 'out' };
    case 'internal':
      return {
        stored: cloud ? { es: 'Nube contratada (cifrada)', en: 'Contracted cloud (encrypted)' } : { es: 'Dentro de la empresa', en: 'Inside the company' },
        ai: { es: 'Solo lo indispensable (minimización)', en: 'Only what is needed (minimization)' },
        tone: cloud ? 'guarded' : 'in',
      };
    case 'confidential':
      return {
        stored: cloud ? { es: 'Nube contratada (cifrada)', en: 'Contracted cloud (encrypted)' } : { es: 'Dentro de la empresa', en: 'Inside the company' },
        ai: cloud
          ? { es: 'Solo anonimizada', en: 'Anonymized only' }
          : { es: 'IA local; hacia IA externa solo anonimizada', en: 'Local AI; to external AI anonymized only' },
        tone: 'guarded',
      };
    case 'restricted':
      return {
        stored: cloud ? { es: 'Nube contratada, acceso humano autorizado', en: 'Contracted cloud, authorized human access' } : { es: 'Dentro de la empresa, acceso autorizado', en: 'Inside the company, authorized access' },
        ai: { es: 'Nunca a modelos externos', en: 'Never to external models' },
        tone: 'never',
      };
  }
}

const TONE_CLASS: Record<Tone, string> = {
  in: 'bg-accent-soft text-accent',
  out: 'bg-surface-3 text-fg-muted',
  guarded: 'bg-warning-soft text-warning',
  never: 'bg-negative-soft text-negative',
};

export default function ArchitectureSection() {
  const { t, l, pct } = useI18n();
  const mode = useMode();
  const infraMode = useApp((s) => s.session.infraMode);
  const controls = useApp((s) => s.session.security.controls);
  const mutate = useApp((s) => s.mutate);
  const d = useDerived();
  const [flow, setFlow] = React.useState<FlowId>('all');
  const [selected, setSelected] = React.useState<NodeId | null>('orchestrator');
  const node = selected ? NODES[selected] : null;
  const placed = layout(infraMode);
  const localShare = infraMode === 'cloud' ? 0 : (d.ai.asConfigured?.localShare ?? null);
  const presenting = mode === 'presentation';

  const modes: { value: InfraMode; label: string }[] = [
    { value: 'local', label: t('Local', 'Local') },
    { value: 'hybrid', label: t('Híbrida', 'Hybrid') },
    { value: 'cloud', label: t('Nube', 'Cloud') },
  ];

  return (
    <SectionShell wide>
      <SectionHeader
        n={4}
        eyebrow={t('Arquitectura', 'Architecture')}
        title={t('Cómo se conecta todo', 'How everything connects')}
        subtitle={t(
          'Los canales, el CRM y los sistemas de la inmobiliaria se conectan a un orquestador de agentes. Toque cada componente para ver qué hace, qué datos toca y dónde se ejecuta.',
          'Channels, the CRM and the agency’s systems connect to an agent orchestrator. Tap each component to see what it does, which data it touches and where it runs.',
        )}
        actions={<DetailsToggle />}
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented aria-label={t('Infraestructura', 'Infrastructure')} value={infraMode} onChange={(v) => mutate((s) => void (s.infraMode = v))} options={modes} />
        <Badge tone="warning">{t('Provisional · la elección final se hace en la fase 3', 'Provisional · final choice is made in phase 3')}</Badge>
        {localShare !== null && (
          <span className="text-[12px] text-fg-muted">
            {t('Procesamiento local estimado', 'Estimated local processing')}: <span className="tabular font-medium text-fg">{pct(localShare, 0)}</span>
          </span>
        )}
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('Flujos', 'Flows')} data-no-swipe>
        {[{ id: 'all' as FlowId, name: { es: 'Todo', en: 'All' }, color: 'var(--accent)' }, ...FLOWS].map((f) => (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={flow === f.id}
            onClick={() => setFlow(f.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
              flow === f.id ? 'bg-fg text-bg' : 'bg-surface-2 text-fg-muted hairline hover:text-fg',
            )}
          >
            <span className="inline-block size-2 rounded-full" style={{ background: f.color }} />
            {l(f.name)}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-surface/40 p-2 sm:p-3">
        <ArchitectureDiagram mode={infraMode} flow={flow} selected={selected} onSelect={setSelected} agentCount={d.enabledAgents.length} />
      </div>

      <div className={cn('mt-4 grid gap-4', presenting ? 'lg:grid-cols-[1fr_1fr]' : 'lg:grid-cols-[1fr_1.1fr]')}>
        <div className="flex min-w-0 flex-col gap-3">
          <AnimatePresence mode="wait">
            <motion.div key={flow} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {flow === 'all' ? (
                <p className="text-[13.5px] leading-relaxed text-fg-muted">
                  {t('Seleccione un flujo para seguir el recorrido de la información paso a paso. Toque un componente para ver su detalle.', 'Select a flow to follow the information path step by step. Tap a component to see its detail.')}
                </p>
              ) : (
                <p className="text-[13.5px] leading-relaxed text-fg">
                  <span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ background: FLOW_BY_ID[flow].color }} />
                  <strong className="font-semibold">{l(FLOW_BY_ID[flow].name)}.</strong> <span className="text-fg-muted">{l(FLOW_BY_ID[flow].detail)}</span>
                </p>
              )}
            </motion.div>
          </AnimatePresence>
          <Note tone="warning">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Wifi className="size-3.5" /> {t('Local no significa sin internet.', 'Local does not mean offline.')}
            </span>{' '}
            {t(
              'Aun con el orquestador y la IA en una Mac mini, WhatsApp, los CRM en la nube, los calendarios y las APIs externas requieren conexión. Si el internet falla, los mensajes esperan en las plataformas y se procesan al reconectar.',
              'Even with the orchestrator and AI on a Mac mini, WhatsApp, cloud CRMs, calendars and external APIs require connectivity. If the internet fails, messages wait on the platforms and are processed on reconnect.',
            )}
          </Note>
          <Note>
            {t(
              'Varios agentes comparten el mismo orquestador y los mismos modelos: no se necesita un equipo por agente.',
              'Several agents share the same orchestrator and models: no machine per agent is needed.',
            )}
          </Note>
        </div>

        <AnimatePresence mode="wait">
          {node && selected && (
            <motion.div key={selected} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <Panel
                title={l(node.name)}
                description={l(node.sub)}
                actions={
                  placed[selected].zone === 'int' ? (
                    <Badge tone="accent">
                      <Lock /> {t('Dentro', 'Inside')}
                    </Badge>
                  ) : (
                    <Badge tone="neutral">
                      <Globe /> {t('Externo', 'External')}
                    </Badge>
                  )
                }
              >
                <div className="flex flex-col gap-4 text-[13px]">
                  <div>
                    <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">{t('Función', 'Role')}</div>
                    <p className="leading-relaxed text-fg">{l(node.role)}</p>
                  </div>
                  <div>
                    <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">{t('Dónde se ejecuta', 'Where it runs')}</div>
                    <p className="leading-relaxed text-fg">{l(node.where[infraMode])}</p>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">{t('Datos que toca', 'Data it touches')}</div>
                    <div className="mb-1.5 flex flex-wrap gap-1">
                      {node.data.map((c) => (
                        <span key={c} className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-fg-muted hairline">
                          {l(DATA_CLASS_DEFS[c].name)}
                        </span>
                      ))}
                    </div>
                    <p className="leading-relaxed text-fg-muted">{l(node.dataNote)}</p>
                  </div>
                  <Detail>
                    <div>
                      <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">{t('Tecnología preliminar', 'Preliminary technology')}</div>
                      <div className="flex flex-wrap gap-1">
                        {node.tech.map((x) => (
                          <span key={x} className="rounded-md bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-fg-muted">
                            {x}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Detail>
                </div>
              </Panel>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <Panel
          title={t('Qué información permanece dentro y qué sale', 'What information stays inside and what goes out')}
          description={t(
            'Según la clasificación de datos y la infraestructura seleccionada. Las plataformas de mensajería y el CRM procesan los datos que ya reciben, en cualquier modalidad.',
            'Based on data classification and the selected infrastructure. Messaging platforms and the CRM process the data they already receive, in any mode.',
          )}
          actions={
            <button type="button" onClick={() => goTo('security')} className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline">
              {t('Seguridad', 'Security')} <ArrowRight className="size-3.5" />
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[12.5px]">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-fg-subtle">
                  <th className="pb-2 font-medium">{t('Clase', 'Class')}</th>
                  <th className="pb-2 font-medium">{t('Dónde se almacena', 'Where it is stored')}</th>
                  <th className="pb-2 font-medium">{t('Hacia modelos de IA externos', 'To external AI models')}</th>
                </tr>
              </thead>
              <tbody>
                {DATA_CLASSES.map((c) => {
                  const b = boundary(infraMode, c);
                  return (
                    <tr key={c} className="border-t border-border align-top">
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-fg">{l(DATA_CLASS_DEFS[c].name)}</div>
                        <div className="text-[11.5px] text-fg-subtle">{l(DATA_CLASS_DEFS[c].examples)}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-fg-muted">{l(b.stored)}</td>
                      <td className="py-2.5">
                        <span className={cn('inline-flex rounded-full px-2 py-0.5 text-[11.5px] font-medium', TONE_CLASS[b.tone])}>{l(b.ai)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
            {(['anonymize', 'minimize', 'injection'] as const).map((id) => (
              <span key={id} className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5', controls[id] ? 'bg-positive-soft text-positive' : 'bg-surface-2 text-fg-muted hairline')}>
                <ShieldCheck className="size-3" />
                {id === 'anonymize' ? t('Anonimización', 'Anonymization') : id === 'minimize' ? t('Minimización', 'Minimization') : t('Protección contra instrucciones maliciosas', 'Prompt-injection protection')}
                : {controls[id] ? t('activa', 'on') : t('inactiva', 'off')}
              </span>
            ))}
          </div>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Layers className="size-4 text-fg-muted" /> {t('Stack preliminar de la infraestructura multiagente', 'Preliminary stack of the multi-agent infrastructure')}
            </span>
          }
          description={t(
            'Sujeto a validación durante el prototipo. Es distinto del stack de esta presentación (React + Vite), que solo sirve para la reunión.',
            'Subject to validation during the prototype. It differs from this presentation’s stack (React + Vite), which only serves the meeting.',
          )}
        >
          <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {STACK.map((s) => (
              <li key={s.tech} className="flex flex-col rounded-lg bg-surface-2 px-3 py-2 hairline">
                <span className="font-mono text-[12px] text-fg">{s.tech}</span>
                <span className="text-[11.5px] text-fg-muted">{l(s.role)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </SectionShell>
  );
}
