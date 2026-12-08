import { motion, useReducedMotion } from 'motion/react';
import { Bot, Cpu, Database, FileClock, MessageCircle, Network, Sparkles, UsersRound, Wrench, type LucideIcon } from 'lucide-react';
import type { LText } from '@/config/types';
import { lt } from '@/config/types';
import { useI18n } from '@/lib/i18n';
import type { InfraMode } from '@/state/schema';
import { EDGES, FLOW_BY_ID, NODE, NODES, VIEW, layout, type EdgeId, type FlowId, type NodeId, type Placed } from './data';

const ICON: Record<NodeId, LucideIcon> = {
  channels: MessageCircle,
  api: Network,
  crm: Database,
  orchestrator: Bot,
  logs: FileClock,
  modelsLocal: Cpu,
  modelsApi: Sparkles,
  tools: Wrench,
  humans: UsersRound,
};

const SHORT: Record<NodeId, LText> = {
  channels: lt('Canales', 'Channels'),
  api: lt('API de integración', 'Integration API'),
  crm: lt('CRM', 'CRM'),
  orchestrator: lt('Orquestador', 'Orchestrator'),
  logs: lt('Bitácora', 'Activity log'),
  modelsLocal: lt('IA local', 'Local AI'),
  modelsApi: lt('IA externa (API)', 'External AI (API)'),
  tools: lt('Herramientas', 'Tools'),
  humans: lt('Equipo humano', 'Human team'),
};

const TAG: Record<NodeId, LText> = {
  channels: lt('WhatsApp · Web · Redes', 'WhatsApp · Web · Social'),
  api: lt('Webhooks · Auth · Sync', 'Webhooks · Auth · Sync'),
  crm: lt('Clientes y ventas', 'Clients and sales'),
  orchestrator: lt('Multiagente · Memoria', 'Multi-agent · Memory'),
  logs: lt('Auditoría', 'Audit'),
  modelsLocal: lt('Ollama / MLX', 'Ollama / MLX'),
  modelsApi: lt('Razonamiento', 'Reasoning'),
  tools: lt('Calendario · Docs', 'Calendar · Docs'),
  humans: lt('Asesores · Aprobación', 'Advisors · Approval'),
};

function edgePath(a: Placed, b: Placed) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ax = a.x + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * (NODE.w / 2) : 0);
  const ay = a.y + (Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy) * (NODE.h / 2));
  const bx = b.x - (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * (NODE.w / 2) : 0);
  const by = b.y - (Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy) * (NODE.h / 2));
  if (Math.abs(dx) > Math.abs(dy)) {
    const h = (bx - ax) * 0.5;
    return `M ${ax} ${ay} C ${ax + h} ${ay}, ${bx - h} ${by}, ${bx} ${by}`;
  }
  const v = (by - ay) * 0.5;
  return `M ${ax} ${ay} C ${ax} ${ay + v}, ${bx} ${by - v}, ${bx} ${by}`;
}

export interface DiagramProps {
  mode: InfraMode;
  flow: FlowId;
  selected: NodeId | null;
  onSelect: (id: NodeId) => void;
  agentCount: number;
}

export function ArchitectureDiagram({ mode, flow, selected, onSelect, agentCount }: DiagramProps) {
  const { l, t } = useI18n();
  const reduce = useReducedMotion();
  const pos = layout(mode);
  const def = flow === 'all' ? null : FLOW_BY_ID[flow];
  const activeEdges = new Map<EdgeId, boolean>();
  if (def) for (const e of def.edges) activeEdges.set(e.id, !!e.both);
  const nodeActive = (id: NodeId) => !def || def.nodes.includes(id);
  const color = def?.color ?? 'var(--accent)';
  const intLabel =
    mode === 'local'
      ? t('Mac mini como servidor privado', 'Mac mini as private server')
      : mode === 'hybrid'
        ? t('Mac mini + respaldo cifrado en la nube', 'Mac mini + encrypted cloud backup')
        : t('Sin servidores propios: solo el equipo humano', 'No own servers: only the human team');
  const dots = Math.max(1, Math.min(10, agentCount));

  return (
    <div className="relative w-full overflow-x-auto scrollbar-thin" data-no-swipe>
      <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="h-auto w-full min-w-[720px]" role="img" aria-label={t('Diagrama de arquitectura', 'Architecture diagram')}>
        <defs>
          <filter id="arch-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="arch-ext" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--series-2)" stopOpacity="0.07" />
            <stop offset="1" stopColor="var(--series-2)" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="arch-int" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.03" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0.09" />
          </linearGradient>
        </defs>

        {/* Zones */}
        <rect x={8} y={14} width={VIEW.w - 16} height={244} rx={22} fill="url(#arch-ext)" stroke="var(--border)" />
        <rect x={8} y={290} width={VIEW.w - 16} height={256} rx={22} fill="url(#arch-int)" stroke="color-mix(in oklab, var(--accent) 30%, transparent)" />
        <text x={30} y={42} fontSize={12} fontWeight={600} letterSpacing="0.12em" fill="var(--fg-muted)">
          {t('PROVEEDORES EXTERNOS', 'EXTERNAL PROVIDERS')}
        </text>
        <text x={30} y={318} fontSize={12} fontWeight={600} letterSpacing="0.12em" fill="var(--accent)">
          {t('DENTRO DE LA EMPRESA', 'INSIDE THE COMPANY')}
        </text>
        <text x={30} y={336} fontSize={11} fill="var(--fg-muted)">
          {intLabel}
        </text>
        <line x1={24} x2={VIEW.w - 24} y1={274} y2={274} stroke="var(--border-strong)" strokeDasharray="4 6" />
        <text x={VIEW.w / 2} y={278} textAnchor="middle" fontSize={10.5} fill="var(--fg-subtle)" style={{ paintOrder: 'stroke' }} stroke="var(--bg)" strokeWidth={6}>
          {t('Internet · conexión cifrada', 'Internet · encrypted connection')}
        </text>

        {/* Edges */}
        {EDGES.map((e) => {
          const a = pos[e.from];
          const b = pos[e.to];
          if (!a.visible || !b.visible) return null;
          const d = edgePath(a, b);
          const active = def ? activeEdges.has(e.id) : true;
          const optional = a.optional || b.optional;
          const id = `edge-${e.id}`;
          const both = def ? activeEdges.get(e.id) : true;
          const showParticles = !reduce && active && !optional;
          return (
            <g key={e.id}>
              <motion.path
                id={id}
                initial={false}
                animate={{ d }}
                transition={{ duration: reduce ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
                fill="none"
                stroke={def && active ? color : 'var(--border-strong)'}
                strokeOpacity={def && !active ? 0.35 : 1}
                strokeWidth={def && active ? 2.2 : 1.4}
                strokeDasharray={optional ? '5 6' : reduce && def && active ? '6 5' : undefined}
              />
              {showParticles &&
                [0, 1, 2].map((k) => (
                  <circle key={`f${k}`} r={def ? 3.4 : 2.4} fill={def ? color : 'var(--accent)'} opacity={def ? 1 : 0.7} filter={def ? 'url(#arch-glow)' : undefined}>
                    <animateMotion dur={def ? '2.2s' : '3.2s'} repeatCount="indefinite" begin={`-${(k * (def ? 2.2 : 3.2)) / 3 + 0.01}s`} calcMode="linear">
                      <mpath href={`#${id}`} />
                    </animateMotion>
                  </circle>
                ))}
              {showParticles &&
                both &&
                [0, 1].map((k) => (
                  <circle key={`r${k}`} r={def ? 2.8 : 2} fill={def ? color : 'var(--series-3)'} opacity={0.75}>
                    <animateMotion dur={def ? '2.6s' : '3.6s'} repeatCount="indefinite" begin={`-${0.6 + k * 1.3}s`} keyPoints="1;0" keyTimes="0;1" calcMode="linear">
                      <mpath href={`#${id}`} />
                    </animateMotion>
                  </circle>
                ))}
            </g>
          );
        })}

        {/* Nodes */}
        {(Object.keys(pos) as NodeId[]).map((id) => {
          const p = pos[id];
          const Icon = ICON[id];
          const isSel = selected === id;
          const active = nodeActive(id);
          const isOrch = id === 'orchestrator';
          return (
            <motion.g
              key={id}
              initial={false}
              animate={{ x: p.x - NODE.w / 2, y: p.y - NODE.h / 2, opacity: !p.visible ? 0 : active ? (p.optional ? 0.6 : 1) : 0.35 }}
              transition={{ duration: reduce ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
              style={{ cursor: 'pointer', pointerEvents: p.visible ? 'auto' : 'none' }}
              role="button"
              tabIndex={p.visible ? 0 : -1}
              aria-label={l(NODES[id].name)}
              aria-pressed={isSel}
              onClick={() => onSelect(id)}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault();
                  onSelect(id);
                }
              }}
            >
              <rect
                width={NODE.w}
                height={NODE.h}
                rx={14}
                fill="var(--surface)"
                stroke={isSel ? 'var(--accent)' : def && active ? color : 'var(--border-strong)'}
                strokeWidth={isSel ? 2.2 : def && active ? 1.6 : 1}
                strokeDasharray={p.optional ? '5 5' : undefined}
                filter={isSel ? 'url(#arch-glow)' : undefined}
              />
              <rect x={12} y={14} width={28} height={28} rx={8} fill={p.zone === 'int' ? 'var(--accent-soft)' : 'var(--surface-3)'} />
              <Icon x={18} y={20} width={16} height={16} color={p.zone === 'int' ? 'var(--accent)' : 'var(--fg-muted)'} strokeWidth={2} />
              <text x={48} y={isOrch ? 26 : 30} fontSize={12.5} fontWeight={600} fill="var(--fg)">
                {l(SHORT[id])}
              </text>
              <text x={48} y={isOrch ? 42 : 47} fontSize={10.5} fill="var(--fg-muted)">
                {p.optional ? t('Opcional · autorizado', 'Optional · authorized') : l(TAG[id])}
              </text>
              {isOrch && (
                <g transform={`translate(48 54)`}>
                  {Array.from({ length: dots }).map((_, i) => (
                    <circle key={i} cx={i * 10} cy={0} r={3} fill="var(--series-5)" opacity={0.45} />
                  ))}
                  {!reduce && dots > 1 && (
                    <circle cy={0} r={3.4} fill="var(--series-5)" filter="url(#arch-glow)">
                      <animate attributeName="cx" values={`0;${(dots - 1) * 10};0`} dur={flow === 'agents' ? '1.6s' : '3.2s'} repeatCount="indefinite" />
                    </circle>
                  )}
                </g>
              )}
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}
