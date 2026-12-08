import * as React from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { DetailsToggle, Note, Panel, SectionHeader, SectionShell, StatCard } from '@/components/common/Layout';
import { goTo } from '@/components/app/nav';
import { toast } from '@/components/app/toast';
import { Segmented } from '@/components/ui/segmented';
import { AGENTS, AGENT_BY_ID, ALWAYS_GUARDED, AUTONOMY_LEVELS, type AgentId, type Autonomy } from '@/config/agents';
import { MODULES, MODULE_BY_AGENT, TIER_BY_ID } from '@/config/modules';
import { costPerAgent } from '@/engine/ai';
import { moduleMonthly, moduleSetup, toggleModule } from '@/engine/proposal';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMode } from '@/state/hooks';
import { useApp } from '@/state/store';
import { AgentCard } from './AgentCard';
import { AgentDialog } from './AgentDialog';

type Filter = 'all' | 'on' | 'off';

/** Several agents → one orchestrator → shared models. */
function SharedModelVisual({ agents }: { agents: AgentId[] }) {
  const { t, l } = useI18n();
  const reduce = useReducedMotion();
  const n = Math.max(1, agents.length);
  const H = Math.max(160, Math.min(260, n * 22));
  const ys = agents.map((_, i) => (n === 1 ? H / 2 : 14 + (i * (H - 28)) / (n - 1)));
  const AX = 196;
  const OX = 300;
  const curve = (y: number) => `M ${AX} ${y} C ${AX + 60} ${y}, ${OX - 50} ${H / 2}, ${OX} ${H / 2}`;
  return (
    <svg viewBox={`0 0 600 ${H}`} className="h-auto w-full" role="img" aria-label={t('Agentes que comparten modelos', 'Agents sharing models')}>
      {agents.map((id, i) => (
        <g key={id}>
          <path d={curve(ys[i])} fill="none" stroke="var(--border-strong)" />
          {!reduce && (
            <circle r={2.4} fill="var(--series-5)">
              <animateMotion dur="2.4s" repeatCount="indefinite" begin={`-${((i * 0.37) % 2.4) + 0.01}s`} path={curve(ys[i])} />
            </circle>
          )}
          <text x={AX - 9} y={ys[i] + 4} textAnchor="end" fontSize={11} fill="var(--fg-muted)">
            {l(AGENT_BY_ID[id].name)}
          </text>
          <circle cx={AX} cy={ys[i]} r={3.5} fill="var(--series-5)" />
        </g>
      ))}
      <rect x={OX} y={H / 2 - 26} width={120} height={52} rx={12} fill="var(--surface-2)" stroke="var(--border-strong)" />
      <text x={OX + 60} y={H / 2 - 3} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--fg)">
        {t('Orquestador', 'Orchestrator')}
      </text>
      <text x={OX + 60} y={H / 2 + 13} textAnchor="middle" fontSize={10} fill="var(--fg-muted)">
        {t('un solo servidor', 'a single server')}
      </text>
      <path d={`M ${OX + 120} ${H / 2} C ${OX + 150} ${H / 2}, ${OX + 150} ${H / 2 - 44}, ${OX + 175} ${H / 2 - 44}`} fill="none" stroke="var(--border-strong)" />
      <path d={`M ${OX + 120} ${H / 2} C ${OX + 150} ${H / 2}, ${OX + 150} ${H / 2 + 44}, ${OX + 175} ${H / 2 + 44}`} fill="none" stroke="var(--border-strong)" />
      <rect x={OX + 175} y={H / 2 - 62} width={110} height={36} rx={10} fill="var(--accent-soft)" />
      <text x={OX + 230} y={H / 2 - 40} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--accent)">
        {t('IA local', 'Local AI')}
      </text>
      <rect x={OX + 175} y={H / 2 + 26} width={110} height={36} rx={10} fill="var(--surface-3)" />
      <text x={OX + 230} y={H / 2 + 48} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--fg-muted)">
        {t('IA externa', 'External AI')}
      </text>
    </svg>
  );
}

export default function AgentsSection() {
  const { t, l, money, num } = useI18n();
  const mode = useMode();
  const showDetails = useApp((s) => s.ui.showDetails);
  const proposal = useApp((s) => s.session.proposal);
  const agentsState = useApp((s) => s.session.agents);
  const mutate = useApp((s) => s.mutate);
  const setAgent = useApp((s) => s.setAgent);
  const d = useDerived();
  const [filter, setFilter] = React.useState<Filter>('all');
  const [openId, setOpenId] = React.useState<AgentId | null>(null);
  const showCosts = mode === 'consulting' || showDetails;

  const enabledSet = new Set(d.enabledAgents);
  const aiTotal = d.ai.forInfra?.totalMXN ?? null;
  const aiByAgent = new Map(aiTotal === null ? [] : costPerAgent(aiTotal, d.agentWeights).map((x) => [x.id, x.monthlyMXN]));
  const agentSetup = d.enabledAgents.reduce((a, id) => a + moduleSetup(MODULE_BY_AGENT[id], proposal), 0);
  const agentMonthly = d.enabledAgents.reduce((a, id) => a + moduleMonthly(MODULE_BY_AGENT[id], proposal), 0);
  const tierLabel = proposal.tier === 'custom' ? t('Personalizada', 'Custom') : l(TIER_BY_ID[proposal.tier].name);

  const toggle = (id: AgentId, on: boolean) => {
    const mod = MODULE_BY_AGENT[id];
    const before = useApp.getState().session.proposal.modules;
    const after = toggleModule(before, mod.id, on);
    const changed = MODULES.filter((m) => m.id !== mod.id && !!before[m.id] !== !!after[m.id]);
    setAgent(id, on);
    if (changed.length) {
      const names = changed.map((m) => (m.agentId ? l(AGENT_BY_ID[m.agentId].name) : l(m.name))).join(', ');
      toast(on ? t(`También se incluyeron sus requisitos: ${names}`, `Its requirements were also included: ${names}`) : t(`También se retiraron (dependen de este agente): ${names}`, `Also removed (they depend on this agent): ${names}`));
    }
  };
  const setAutonomy = (id: AgentId, a: Autonomy) => mutate((s) => void (s.agents[id] = { autonomy: a }));

  const list = AGENTS.filter((a) => (filter === 'on' ? enabledSet.has(a.id) : filter === 'off' ? !enabledSet.has(a.id) : true));
  const byLevel = AUTONOMY_LEVELS.map((lv) => d.enabledAgents.filter((id) => (agentsState[id]?.autonomy ?? AGENT_BY_ID[id].defaultAutonomy) === lv.level).length);
  const open = openId ? AGENT_BY_ID[openId] : null;
  const openMod = openId ? MODULE_BY_AGENT[openId] : null;

  return (
    <SectionShell wide>
      <SectionHeader
        n={5}
        eyebrow={t('Agentes', 'Agents')}
        title={t('Un equipo de agentes, no un chatbot', 'A team of agents, not a chatbot')}
        subtitle={t(
          'Cada agente tiene una función, herramientas y permisos propios. Se activan por separado y trabajan coordinados, con supervisión humana en lo sensible.',
          'Each agent has its own role, tools and permissions. They are switched on individually and work in coordination, with human oversight on anything sensitive.',
        )}
        actions={<DetailsToggle />}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t('Agentes activos', 'Active agents')} value={`${d.enabledAgents.length} / ${AGENTS.length}`} sub={`${t('Nivel de la propuesta', 'Proposal tier')}: ${tierLabel}`} />
        <StatCard label={t('Implementación de agentes', 'Agent implementation')} value={money(agentSetup)} sub={t('Solo los módulos de agentes; plataforma aparte', 'Agent modules only; platform separate')} />
        <StatCard label={t('Mensualidad de agentes', 'Agent monthly fee')} value={money(agentMonthly)} sub={t('Licencia y mantenimiento', 'License and maintenance')} />
        <StatCard
          label={t('IA estimada / mes', 'Estimated AI / month')}
          value={aiTotal === null ? '—' : money(aiTotal)}
          sub={aiTotal === null ? t('Falta el volumen de prospectos', 'Lead volume missing') : t('Toda la operación, infraestructura seleccionada', 'Whole operation, selected infrastructure')}
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: `${t('Todos', 'All')} · ${AGENTS.length}` },
            { value: 'on', label: `${t('Activos', 'Active')} · ${d.enabledAgents.length}` },
            { value: 'off', label: `${t('Inactivos', 'Inactive')} · ${AGENTS.length - d.enabledAgents.length}` },
          ]}
        />
        <button type="button" onClick={() => goTo('proposal')} className="inline-flex items-center gap-1 text-[12.5px] text-accent hover:underline">
          {t('Ver el impacto en la propuesta', 'See the impact on the proposal')} <ArrowRight className="size-3.5" />
        </button>
      </div>

      <motion.div layout className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((a, i) => {
          const mod = MODULE_BY_AGENT[a.id];
          return (
            <AgentCard
              key={a.id}
              index={i}
              agent={a}
              module={mod}
              enabled={enabledSet.has(a.id)}
              autonomy={(agentsState[a.id]?.autonomy ?? a.defaultAutonomy) as Autonomy}
              setup={moduleSetup(mod, proposal)}
              monthly={moduleMonthly(mod, proposal)}
              aiMonthly={aiByAgent.get(a.id) ?? null}
              showCosts={showCosts}
              onToggle={(on) => toggle(a.id, on)}
              onAutonomy={(v) => setAutonomy(a.id, v)}
              onOpen={() => setOpenId(a.id)}
            />
          );
        })}
      </motion.div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Panel
          title={t('Niveles de autonomía', 'Autonomy levels')}
          description={t('Se configuran por agente. La autonomía crece solo cuando los resultados del piloto lo justifican.', 'Set per agent. Autonomy grows only when pilot results justify it.')}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {AUTONOMY_LEVELS.map((lv, i) => (
              <div key={lv.level} className="rounded-xl bg-surface-2 p-3 hairline">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold">
                    <span className="tabular mr-1.5 text-accent">{lv.level}</span>
                    {l(lv.name)}
                  </span>
                  <span className="tabular rounded-full bg-surface px-2 py-0.5 text-[11px] text-fg-muted hairline">
                    {num(byLevel[i])} {t(byLevel[i] === 1 ? 'agente' : 'agentes', byLevel[i] === 1 ? 'agent' : 'agents')}
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">{l(lv.detail)}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl border border-warning/30 bg-warning-soft p-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
              <Lock className="size-3.5 text-warning" />
              {t('Siempre requieren autorización humana, en cualquier nivel', 'Always require human authorization, at any level')}
            </div>
            <ul className="grid gap-1 text-[12.5px] text-fg sm:grid-cols-2">
              {ALWAYS_GUARDED.map((g, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-warning" />
                  {l(g)}
                </li>
              ))}
            </ul>
          </div>
        </Panel>
        <Panel
          title={t('Los agentes comparten modelos', 'Agents share models')}
          description={t(
            'No se necesita una computadora por agente: todos usan el mismo orquestador y los mismos modelos, con instrucciones, herramientas, memoria y permisos distintos.',
            'No computer per agent is needed: they all use the same orchestrator and models, with different instructions, tools, memory and permissions.',
          )}
        >
          <SharedModelVisual agents={d.enabledAgents.length ? d.enabledAgents : (['reception'] as AgentId[])} />
          <Note className="mt-3">
            {t(
              'El hardware depende del volumen, la concurrencia y el tamaño de los modelos medidos en el piloto, no del número de agentes.',
              'Hardware depends on volume, concurrency and model size measured in the pilot, not on the number of agents.',
            )}
          </Note>
        </Panel>
      </div>

      <p className={cn('mt-4 text-[12px] text-fg-subtle')}>
        {t(
          'Costos por agente: módulos de la propuesta (editables en el configurador). La IA por agente es una asignación estimada del consumo total según el uso relativo de cada agente.',
          'Per-agent costs: proposal modules (editable in the configurator). AI per agent is an estimated allocation of total consumption by each agent’s relative usage.',
        )}
      </p>

      <AgentDialog
        agent={open}
        module={openMod}
        open={!!openId}
        onOpenChange={(v) => !v && setOpenId(null)}
        enabled={openId ? enabledSet.has(openId) : false}
        autonomy={openId ? ((agentsState[openId]?.autonomy ?? AGENT_BY_ID[openId].defaultAutonomy) as Autonomy) : 1}
        modules={proposal.modules}
        setup={openMod ? moduleSetup(openMod, proposal) : 0}
        monthly={openMod ? moduleMonthly(openMod, proposal) : 0}
        aiMonthly={openId ? (aiByAgent.get(openId) ?? null) : null}
        onToggle={(on) => openId && toggle(openId, on)}
        onAutonomy={(v) => openId && setAutonomy(openId, v)}
      />
    </SectionShell>
  );
}
