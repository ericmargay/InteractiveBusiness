// Architecture diagram model: nodes, where they run per infrastructure mode, edges and flows.
import type { DataClass } from '@/config/security';
import type { LText } from '@/config/types';
import { lt } from '@/config/types';
import type { InfraMode } from '@/state/schema';

export type NodeId = 'channels' | 'api' | 'crm' | 'orchestrator' | 'logs' | 'modelsLocal' | 'modelsApi' | 'tools' | 'humans';
export type Zone = 'ext' | 'int';

export interface NodeDef {
  id: NodeId;
  name: LText;
  sub: LText;
  role: LText;
  data: DataClass[];
  dataNote: LText;
  tech: string[];
  where: Record<InfraMode, LText>;
}

export const NODES: Record<NodeId, NodeDef> = {
  channels: {
    id: 'channels',
    name: lt('Canales', 'Channels'),
    sub: lt('WhatsApp · Web · Facebook · Instagram · Correo', 'WhatsApp · Web · Facebook · Instagram · Email'),
    role: lt('Donde escriben los prospectos. Cada mensaje entra por webhooks oficiales de cada plataforma.', 'Where leads write. Each message enters through each platform’s official webhooks.'),
    data: ['public', 'confidential'],
    dataNote: lt('Mensajes y datos de contacto de prospectos (los procesa también la plataforma: Meta, proveedor de correo, etc.).', 'Messages and lead contact data (also processed by the platform: Meta, email provider, etc.).'),
    tech: ['WhatsApp Business Platform', 'Meta Graph API', 'Web chat', 'IMAP / SMTP'],
    where: {
      local: lt('Plataformas externas: requieren internet aunque el resto sea local.', 'External platforms: they require internet even if the rest is local.'),
      cloud: lt('Plataformas externas.', 'External platforms.'),
      hybrid: lt('Plataformas externas.', 'External platforms.'),
    },
  },
  api: {
    id: 'api',
    name: lt('API de integración', 'Integration API'),
    sub: lt('Webhooks · Autenticación · Sincronización', 'Webhooks · Authentication · Sync'),
    role: lt('Recibe eventos de los canales y del CRM, autentica cada llamada y reparte el trabajo al orquestador.', 'Receives events from channels and the CRM, authenticates every call and hands work to the orchestrator.'),
    data: ['internal', 'confidential'],
    dataNote: lt('Tránsito de mensajes y registros; no guarda más de lo necesario.', 'Messages and records in transit; stores no more than needed.'),
    tech: ['Python + FastAPI', 'Redis (cola de tareas)', 'MCP + REST'],
    where: {
      local: lt('Mac mini en la oficina del cliente, expuesta de forma segura (túnel / Tailscale).', 'Mac mini at the client’s office, securely exposed (tunnel / Tailscale).'),
      cloud: lt('Servidor contratado con un proveedor de nube.', 'Server rented from a cloud provider.'),
      hybrid: lt('Mac mini en la oficina; respaldo y monitoreo en la nube.', 'Mac mini at the office; backup and monitoring in the cloud.'),
    },
  },
  crm: {
    id: 'crm',
    name: lt('CRM', 'CRM'),
    sub: lt('Clientes · Ventas · Seguimiento', 'Clients · Sales · Follow-up'),
    role: lt('Fuente oficial de clientes y oportunidades. Los agentes consultan y actualizan registros a través de su API.', 'Official source of clients and opportunities. Agents read and update records through its API.'),
    data: ['internal', 'confidential', 'restricted'],
    dataNote: lt('Historial comercial completo. Si el CRM es un servicio en la nube, sus datos ya residen con ese proveedor.', 'Full sales history. If the CRM is a cloud service, its data already lives with that provider.'),
    tech: ['API del CRM', 'Webhooks'],
    where: {
      local: lt('Normalmente es un servicio en la nube del proveedor del CRM: requiere internet.', 'Usually a cloud service of the CRM vendor: requires internet.'),
      cloud: lt('Servicio en la nube del proveedor del CRM.', 'Cloud service of the CRM vendor.'),
      hybrid: lt('Servicio en la nube del proveedor del CRM.', 'Cloud service of the CRM vendor.'),
    },
  },
  orchestrator: {
    id: 'orchestrator',
    name: lt('Orquestador multiagente', 'Multi-agent orchestrator'),
    sub: lt('Agentes · Memoria · Reglas', 'Agents · Memory · Rules'),
    role: lt('Coordina a los agentes: decide quién atiende, qué herramienta usar, cuándo escalar a una persona y qué registrar.', 'Coordinates agents: decides who responds, which tool to use, when to escalate to a person and what to log.'),
    data: ['internal', 'confidential', 'restricted'],
    dataNote: lt('Memoria de conversaciones y contexto de cada cliente; aplica la clasificación de datos antes de enviar algo fuera.', 'Conversation memory and client context; applies data classification before sending anything out.'),
    tech: ['LangGraph', 'n8n', 'PostgreSQL + pgvector', 'Docker + launchd'],
    where: {
      local: lt('Mac mini del cliente.', 'Client’s Mac mini.'),
      cloud: lt('Servidor en la nube (bajo contrato y cifrado).', 'Cloud server (under contract and encrypted).'),
      hybrid: lt('Mac mini del cliente.', 'Client’s Mac mini.'),
    },
  },
  logs: {
    id: 'logs',
    name: lt('Bitácora y auditoría', 'Log and audit'),
    sub: lt('Cada acción queda registrada', 'Every action is logged'),
    role: lt('Registro inmutable de lo que hizo cada agente, con qué datos y bajo qué autorización.', 'Immutable record of what each agent did, with which data and under which authorization.'),
    data: ['internal'],
    dataNote: lt('Metadatos de actividad; los datos personales se minimizan.', 'Activity metadata; personal data is minimized.'),
    tech: ['PostgreSQL', 'Dashboard'],
    where: {
      local: lt('Junto al orquestador, en la Mac mini.', 'Next to the orchestrator, on the Mac mini.'),
      cloud: lt('Junto al orquestador, en la nube.', 'Next to the orchestrator, in the cloud.'),
      hybrid: lt('En la Mac mini, con copia de respaldo cifrada en la nube.', 'On the Mac mini, with an encrypted backup copy in the cloud.'),
    },
  },
  modelsLocal: {
    id: 'modelsLocal',
    name: lt('IA local', 'Local AI'),
    sub: lt('Modelos abiertos en el equipo', 'Open models on the machine'),
    role: lt('Resuelve las tareas frecuentes sin enviar datos fuera: clasificar, extraer, redactar respuestas simples.', 'Handles frequent tasks without sending data out: classify, extract, draft simple replies.'),
    data: ['internal', 'confidential', 'restricted'],
    dataNote: lt('Puede procesar datos confidenciales porque no salen del equipo.', 'Can process confidential data because it never leaves the machine.'),
    tech: ['Ollama', 'MLX'],
    where: {
      local: lt('Mac mini del cliente.', 'Client’s Mac mini.'),
      cloud: lt('No aplica (o GPU en la nube para modelos propios).', 'Not applicable (or cloud GPU for own models).'),
      hybrid: lt('Mac mini del cliente.', 'Client’s Mac mini.'),
    },
  },
  modelsApi: {
    id: 'modelsApi',
    name: lt('IA externa (API)', 'External AI (API)'),
    sub: lt('Razonamiento avanzado', 'Advanced reasoning'),
    role: lt('Para tareas complejas, cuando está autorizado compartir los datos necesarios (anonimizados).', 'For complex tasks, when sharing the needed (anonymized) data is authorized.'),
    data: ['public', 'internal'],
    dataNote: lt('Solo datos públicos, internos minimizados o confidenciales anonimizados. Nunca datos restringidos.', 'Only public data, minimized internal data or anonymized confidential data. Never restricted data.'),
    tech: ['Claude API', 'OpenAI API'],
    where: {
      local: lt('Opcional: solo si se autoriza para tareas puntuales.', 'Optional: only if authorized for specific tasks.'),
      cloud: lt('Proveedor de modelos por API.', 'Model provider via API.'),
      hybrid: lt('Proveedor de modelos por API, para el porcentaje de tareas complejas.', 'Model provider via API, for the share of complex tasks.'),
    },
  },
  tools: {
    id: 'tools',
    name: lt('Herramientas y sistemas', 'Tools and systems'),
    sub: lt('Calendario · Documentos · Correo · Inventario', 'Calendar · Documents · Email · Inventory'),
    role: lt('Los agentes ejecutan tareas en los sistemas de la empresa con permisos acotados.', 'Agents execute tasks in the company’s systems with scoped permissions.'),
    data: ['internal', 'confidential'],
    dataNote: lt('Acceso por herramienta y por agente, con listas de acciones permitidas.', 'Access per tool and per agent, with allow-lists of actions.'),
    tech: ['Google Calendar / Outlook', 'Drive / OneDrive', 'MCP'],
    where: {
      local: lt('Suelen ser servicios en la nube (calendario, documentos): requieren internet.', 'Usually cloud services (calendar, documents): require internet.'),
      cloud: lt('Servicios en la nube.', 'Cloud services.'),
      hybrid: lt('Servicios en la nube.', 'Cloud services.'),
    },
  },
  humans: {
    id: 'humans',
    name: lt('Equipo humano', 'Human team'),
    sub: lt('Asesores · Autorizaciones', 'Advisors · Approvals'),
    role: lt('Los asesores reciben prospectos organizados, aprueban acciones sensibles y cierran operaciones.', 'Advisors receive organized leads, approve sensitive actions and close deals.'),
    data: ['public', 'internal', 'confidential', 'restricted'],
    dataNote: lt('Acceso según su rol.', 'Access according to their role.'),
    tech: ['Dashboard', 'WhatsApp / correo interno'],
    where: {
      local: lt('Oficina de la inmobiliaria.', 'Agency office.'),
      cloud: lt('Oficina de la inmobiliaria.', 'Agency office.'),
      hybrid: lt('Oficina de la inmobiliaria.', 'Agency office.'),
    },
  },
};

// Layout grid (SVG viewBox 1200 × 560)
export const VIEW = { w: 1200, h: 560 };
export const NODE = { w: 176, h: 68 };
const COLS = [106, 296, 486, 676, 866, 1080];
const ROW: Record<Zone, [number, number]> = { ext: [104, 196], int: [372, 470] };

export interface Placed {
  id: NodeId;
  x: number;
  y: number;
  zone: Zone;
  visible: boolean;
  optional?: boolean;
}

export function layout(mode: InfraMode): Record<NodeId, Placed> {
  const orchZone: Zone = mode === 'cloud' ? 'ext' : 'int';
  const p = (id: NodeId, col: number, zone: Zone, row: 0 | 1, extra: Partial<Placed> = {}): Placed => ({ id, x: COLS[col], y: ROW[zone][row], zone, visible: true, ...extra });
  return {
    channels: p('channels', 0, 'ext', 0),
    api: p('api', 1, orchZone, 0),
    crm: p('crm', 2, 'ext', 0),
    orchestrator: p('orchestrator', 3, orchZone, 0),
    logs: p('logs', 2, orchZone, 1),
    modelsLocal: p('modelsLocal', 4, 'int', 0, { visible: mode !== 'cloud' }),
    modelsApi: p('modelsApi', 4, 'ext', 0, { optional: mode === 'local' }),
    tools: p('tools', 5, 'ext', 0),
    humans: p('humans', 3, 'int', 1),
  };
}

export type EdgeId =
  | 'channels-api'
  | 'api-crm'
  | 'api-orchestrator'
  | 'orchestrator-crm'
  | 'orchestrator-modelsLocal'
  | 'orchestrator-modelsApi'
  | 'orchestrator-tools'
  | 'orchestrator-humans'
  | 'orchestrator-logs';

export const EDGES: { id: EdgeId; from: NodeId; to: NodeId }[] = [
  { id: 'channels-api', from: 'channels', to: 'api' },
  { id: 'api-crm', from: 'api', to: 'crm' },
  { id: 'api-orchestrator', from: 'api', to: 'orchestrator' },
  { id: 'orchestrator-crm', from: 'orchestrator', to: 'crm' },
  { id: 'orchestrator-modelsLocal', from: 'orchestrator', to: 'modelsLocal' },
  { id: 'orchestrator-modelsApi', from: 'orchestrator', to: 'modelsApi' },
  { id: 'orchestrator-tools', from: 'orchestrator', to: 'tools' },
  { id: 'orchestrator-humans', from: 'orchestrator', to: 'humans' },
  { id: 'orchestrator-logs', from: 'orchestrator', to: 'logs' },
];

export type FlowId = 'all' | 'info' | 'crmQuery' | 'ai' | 'agents' | 'records' | 'tasks' | 'approval' | 'logging';

export interface FlowDef {
  id: FlowId;
  name: LText;
  detail: LText;
  color: string;
  /** Edges traversed; 'rev' means particles go from `to` back to `from` as well. */
  edges: { id: EdgeId; both?: boolean }[];
  nodes: NodeId[];
}

export const FLOWS: FlowDef[] = [
  {
    id: 'info',
    name: lt('Flujo de información', 'Information flow'),
    detail: lt('Un mensaje entra por un canal, pasa por la API, el orquestador lo atiende y la respuesta vuelve al prospecto.', 'A message enters through a channel, goes through the API, the orchestrator handles it and the reply goes back to the lead.'),
    color: 'var(--series-1)',
    edges: [{ id: 'channels-api', both: true }, { id: 'api-orchestrator', both: true }],
    nodes: ['channels', 'api', 'orchestrator'],
  },
  {
    id: 'crmQuery',
    name: lt('Consultas al CRM', 'CRM queries'),
    detail: lt('Antes de responder, el agente consulta si el prospecto ya existe y su historial.', 'Before replying, the agent checks whether the lead already exists and their history.'),
    color: 'var(--series-3)',
    edges: [{ id: 'orchestrator-crm', both: true }],
    nodes: ['orchestrator', 'crm'],
  },
  {
    id: 'ai',
    name: lt('Procesamiento con IA', 'AI processing'),
    detail: lt('El orquestador envía la tarea al modelo adecuado: local para lo frecuente, externo (anonimizado) para lo complejo.', 'The orchestrator sends the task to the right model: local for frequent work, external (anonymized) for complex work.'),
    color: 'var(--series-7)',
    edges: [{ id: 'orchestrator-modelsLocal', both: true }, { id: 'orchestrator-modelsApi', both: true }],
    nodes: ['orchestrator', 'modelsLocal', 'modelsApi'],
  },
  {
    id: 'agents',
    name: lt('Comunicación entre agentes', 'Agent communication'),
    detail: lt('Recepción, calificación, búsqueda y agenda se pasan el contexto dentro del orquestador, sin repetir preguntas al cliente.', 'Reception, qualification, matching and scheduling pass context inside the orchestrator, without asking the client twice.'),
    color: 'var(--series-5)',
    edges: [],
    nodes: ['orchestrator'],
  },
  {
    id: 'records',
    name: lt('Actualización de registros', 'Record updates'),
    detail: lt('Los datos obtenidos se escriben en el CRM a través de la API de integración.', 'The data obtained is written to the CRM through the integration API.'),
    color: 'var(--series-6)',
    edges: [{ id: 'api-orchestrator' }, { id: 'api-crm' }],
    nodes: ['orchestrator', 'api', 'crm'],
  },
  {
    id: 'tasks',
    name: lt('Ejecución de tareas', 'Task execution'),
    detail: lt('Agendar una visita, compartir una ficha o clasificar un documento, con permisos acotados por agente.', 'Book a viewing, share a listing or classify a document, with scoped permissions per agent.'),
    color: 'var(--series-2)',
    edges: [{ id: 'orchestrator-tools' }],
    nodes: ['orchestrator', 'tools'],
  },
  {
    id: 'approval',
    name: lt('Autorización humana', 'Human authorization'),
    detail: lt('Compromisos legales, financieros o comerciales sensibles se detienen hasta que una persona los aprueba.', 'Legal, financial or sensitive commercial commitments stop until a person approves them.'),
    color: 'var(--series-4)',
    edges: [{ id: 'orchestrator-humans', both: true }],
    nodes: ['orchestrator', 'humans'],
  },
  {
    id: 'logging',
    name: lt('Registro de actividades', 'Activity logging'),
    detail: lt('Cada acción queda en la bitácora: qué agente, qué datos, qué autorización.', 'Every action goes to the log: which agent, which data, which authorization.'),
    color: 'var(--series-8)',
    edges: [{ id: 'orchestrator-logs' }],
    nodes: ['orchestrator', 'logs'],
  },
];

export const FLOW_BY_ID = Object.fromEntries(FLOWS.map((f) => [f.id, f])) as Record<Exclude<FlowId, 'all'>, FlowDef>;

export const STACK: { tech: string; role: LText }[] = [
  { tech: 'Python + FastAPI', role: lt('Backend y API propia', 'Backend and own API') },
  { tech: 'LangGraph', role: lt('Orquestación de agentes', 'Agent orchestration') },
  { tech: 'n8n', role: lt('Automatizaciones', 'Automations') },
  { tech: 'Ollama / MLX', role: lt('IA local', 'Local AI') },
  { tech: 'Claude / OpenAI API', role: lt('IA externa', 'External AI') },
  { tech: 'PostgreSQL + pgvector', role: lt('Base de datos y memoria', 'Database and memory') },
  { tech: 'Redis', role: lt('Cola de tareas', 'Task queue') },
  { tech: 'React + Tailwind CSS', role: lt('Dashboard', 'Dashboard') },
  { tech: 'MCP + REST APIs', role: lt('Integración de herramientas', 'Tool integration') },
  { tech: 'Tailscale', role: lt('Acceso remoto seguro', 'Secure remote access') },
  { tech: 'Docker + launchd', role: lt('Servicios persistentes', 'Persistent services') },
];
