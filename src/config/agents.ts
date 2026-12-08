// Agent catalog (section 5). Prices are NOT here: each agent is a priced module in
// config/modules.ts (same id), so the agent catalog, the proposal and the roadmap never disagree.
import type { LText } from './types';

export const AGENT_IDS = [
  'reception',
  'qualification',
  'matching',
  'followup',
  'scheduling',
  'crm-manager',
  'marketing',
  'documentation',
  'analyst',
  'intelligence',
  'postsale',
  'supervisor',
] as const;
export type AgentId = (typeof AGENT_IDS)[number];

export type Autonomy = 1 | 2 | 3 | 4;
export type Level3 = 'low' | 'medium' | 'high';

export interface AgentDef {
  id: AgentId;
  name: LText;
  description: LText;
  problem: LText;
  tools: LText[];
  integrations: string[];
  impact: LText;
  complexity: Level3;
  supervision: Level3;
  defaultAutonomy: Autonomy;
  maxAutonomy: Autonomy;
  dependsOn: AgentId[];
  /** Relative share of model calls (for cost-per-agent allocation in the AI calculator). */
  aiWeight: number;
  /** Actions that ALWAYS require human authorization, whatever the autonomy level. */
  guarded: LText[];
  icon: string; // lucide icon name, resolved in UI
}

const t = (es: string, en: string): LText => ({ es, en });

export const AGENTS: AgentDef[] = [
  {
    id: 'reception',
    name: t('Recepción inteligente', 'Smart reception'),
    description: t('Atiende de inmediato a cada prospecto, a cualquier hora, por el canal en el que escribe.', 'Responds to every lead immediately, at any hour, on the channel they use.'),
    problem: t('Prospectos que esperan horas por una primera respuesta y se van con otra inmobiliaria.', 'Leads who wait hours for a first reply and go to another agency.'),
    tools: [t('Mensajería multicanal', 'Multichannel messaging'), t('Base de conocimiento', 'Knowledge base'), t('Traspaso a asesor', 'Advisor handoff')],
    integrations: ['WhatsApp Business', 'Web chat', 'CRM'],
    impact: t('Primera respuesta en segundos; menos prospectos perdidos fuera de horario.', 'First reply in seconds; fewer leads lost after hours.'),
    complexity: 'low',
    supervision: 'low',
    defaultAutonomy: 3,
    maxAutonomy: 4,
    dependsOn: [],
    aiWeight: 3,
    guarded: [t('Ofrecer precios distintos a los publicados', 'Quote prices other than the published ones')],
    icon: 'MessageCircle',
  },
  {
    id: 'qualification',
    name: t('Calificación comercial', 'Lead qualification'),
    description: t('Identifica presupuesto, necesidades, plazos e intención de compra o renta.', 'Identifies budget, needs, timeline and purchase or rental intent.'),
    problem: t('Asesores que dedican tiempo a prospectos sin perfil o sin intención real.', 'Advisors spending time on leads without fit or real intent.'),
    tools: [t('Guion de calificación', 'Qualification script'), t('Puntuación de prospectos', 'Lead scoring')],
    integrations: ['CRM'],
    impact: t('Prospectos priorizados y fichas completas para el asesor.', 'Prioritized leads and complete profiles for the advisor.'),
    complexity: 'medium',
    supervision: 'low',
    defaultAutonomy: 3,
    maxAutonomy: 4,
    dependsOn: ['reception'],
    aiWeight: 2.5,
    guarded: [t('Descartar definitivamente a un prospecto', 'Permanently discard a lead')],
    icon: 'ListChecks',
  },
  {
    id: 'matching',
    name: t('Property Matching', 'Property matching'),
    description: t('Encuentra en el inventario las propiedades compatibles con cada cliente.', 'Finds properties in the inventory that fit each client.'),
    problem: t('Búsquedas manuales lentas e inventario que no se ofrece a quien sí lo busca.', 'Slow manual searches and inventory never offered to the people looking for it.'),
    tools: [t('Búsqueda en inventario', 'Inventory search'), t('Filtros por zona, precio y tipo', 'Zone, price and type filters')],
    integrations: ['CRM / inventario', 'Portales (opcional)'],
    impact: t('Selecciones personalizadas en minutos en lugar de horas.', 'Personalized shortlists in minutes instead of hours.'),
    complexity: 'medium',
    supervision: 'low',
    defaultAutonomy: 3,
    maxAutonomy: 4,
    dependsOn: ['qualification'],
    aiWeight: 2,
    guarded: [t('Compartir información no pública de una propiedad', 'Share non-public property information')],
    icon: 'House',
  },
  {
    id: 'followup',
    name: t('Seguimiento comercial', 'Sales follow-up'),
    description: t('Mantiene las conversaciones activas y recupera prospectos que dejaron de responder.', 'Keeps conversations alive and recovers leads who stopped replying.'),
    problem: t('Prospectos abandonados por falta de seguimiento constante.', 'Leads abandoned for lack of consistent follow-up.'),
    tools: [t('Secuencias de seguimiento', 'Follow-up sequences'), t('Recordatorios', 'Reminders')],
    integrations: ['WhatsApp Business', 'Correo', 'CRM'],
    impact: t('Más conversaciones recuperadas sin carga adicional para el equipo.', 'More recovered conversations without extra team workload.'),
    complexity: 'low',
    supervision: 'medium',
    defaultAutonomy: 3,
    maxAutonomy: 4,
    dependsOn: ['qualification'],
    aiWeight: 2,
    guarded: [t('Ofrecer descuentos o condiciones especiales', 'Offer discounts or special terms')],
    icon: 'Repeat',
  },
  {
    id: 'scheduling',
    name: t('Agenda inteligente', 'Smart scheduling'),
    description: t('Coordina visitas según la disponibilidad de asesores y propiedades.', 'Coordinates viewings around advisor and property availability.'),
    problem: t('Idas y vueltas para fijar una cita; visitas olvidadas o duplicadas.', 'Back-and-forth to set appointments; forgotten or double-booked viewings.'),
    tools: [t('Calendarios', 'Calendars'), t('Confirmaciones y recordatorios', 'Confirmations and reminders')],
    integrations: ['Google Calendar / Outlook', 'CRM'],
    impact: t('Más visitas agendadas y menos inasistencias.', 'More booked viewings and fewer no-shows.'),
    complexity: 'medium',
    supervision: 'low',
    defaultAutonomy: 3,
    maxAutonomy: 4,
    dependsOn: ['reception'],
    aiWeight: 1,
    guarded: [t('Agendar fuera de las reglas de disponibilidad', 'Book outside availability rules')],
    icon: 'CalendarCheck',
  },
  {
    id: 'crm-manager',
    name: t('CRM Manager', 'CRM manager'),
    description: t('Registra, actualiza y organiza la información comercial en el CRM.', 'Records, updates and organizes sales information in the CRM.'),
    problem: t('CRM desactualizado y captura manual que nadie tiene tiempo de hacer.', 'Outdated CRM and manual data entry no one has time for.'),
    tools: [t('Lectura y escritura en CRM', 'CRM read/write'), t('Deduplicación', 'Deduplication')],
    integrations: ['CRM (API / webhooks)'],
    impact: t('Historial completo de cada cliente sin captura manual.', 'Complete client history without manual data entry.'),
    complexity: 'medium',
    supervision: 'medium',
    defaultAutonomy: 2,
    maxAutonomy: 3,
    dependsOn: [],
    aiWeight: 1,
    guarded: [t('Eliminar o fusionar registros', 'Delete or merge records')],
    icon: 'Database',
  },
  {
    id: 'marketing',
    name: t('Marketing', 'Marketing'),
    description: t('Propone contenidos, descripciones de propiedades y campañas.', 'Proposes content, property descriptions and campaigns.'),
    problem: t('Publicaciones irregulares y descripciones de propiedades poco atractivas.', 'Irregular posting and unappealing property descriptions.'),
    tools: [t('Redacción', 'Copywriting'), t('Calendario editorial', 'Content calendar')],
    integrations: ['Redes sociales (borradores)', 'Inventario'],
    impact: t('Más contenido de calidad con menos horas del equipo.', 'More quality content with fewer team hours.'),
    complexity: 'low',
    supervision: 'high',
    defaultAutonomy: 2,
    maxAutonomy: 3,
    dependsOn: [],
    aiWeight: 1,
    guarded: [t('Publicar sin aprobación', 'Publish without approval')],
    icon: 'Megaphone',
  },
  {
    id: 'documentation',
    name: t('Documentación', 'Documentation'),
    description: t('Clasifica documentos y extrae datos clave para el expediente.', 'Classifies documents and extracts key data for the file.'),
    problem: t('Expedientes incompletos y horas buscando documentos.', 'Incomplete files and hours spent looking for documents.'),
    tools: [t('Extracción de datos', 'Data extraction'), t('Clasificación', 'Classification')],
    integrations: ['Drive / OneDrive', 'CRM'],
    impact: t('Expedientes ordenados y faltantes detectados a tiempo.', 'Organized files and missing documents detected early.'),
    complexity: 'high',
    supervision: 'high',
    defaultAutonomy: 1,
    maxAutonomy: 3,
    dependsOn: ['crm-manager'],
    aiWeight: 1.5,
    guarded: [t('Validar documentos legales o enviarlos a terceros', 'Validate legal documents or send them to third parties')],
    icon: 'FileText',
  },
  {
    id: 'analyst',
    name: t('Analista comercial', 'Sales analyst'),
    description: t('Detecta patrones, cuellos de botella y oportunidades en la operación.', 'Spots patterns, bottlenecks and opportunities in the operation.'),
    problem: t('Decisiones sin datos y reportes que se arman a mano.', 'Decisions without data and reports assembled by hand.'),
    tools: [t('Consultas al CRM', 'CRM queries'), t('Reportes automáticos', 'Automated reports')],
    integrations: ['CRM', 'Dashboard'],
    impact: t('Reportes semanales y alertas sin trabajo manual.', 'Weekly reports and alerts without manual work.'),
    complexity: 'medium',
    supervision: 'medium',
    defaultAutonomy: 1,
    maxAutonomy: 2,
    dependsOn: ['crm-manager'],
    aiWeight: 0.8,
    guarded: [],
    icon: 'ChartLine',
  },
  {
    id: 'intelligence',
    name: t('Inteligencia inmobiliaria', 'Real estate intelligence'),
    description: t('Analiza precios, zonas y oportunidades de mercado.', 'Analyzes prices, zones and market opportunities.'),
    problem: t('Precios de salida sin referencia y oportunidades que no se detectan.', 'Listing prices without reference and missed opportunities.'),
    tools: [t('Comparables', 'Comparables'), t('Análisis geoespacial', 'Geospatial analysis')],
    integrations: ['Inventario', 'Fuentes de mercado autorizadas'],
    impact: t('Recomendaciones de precio y zonas con evidencia (requiere datos históricos).', 'Evidence-based price and zone recommendations (requires historical data).'),
    complexity: 'high',
    supervision: 'medium',
    defaultAutonomy: 1,
    maxAutonomy: 2,
    dependsOn: ['analyst'],
    aiWeight: 0.8,
    guarded: [t('Emitir avalúos o recomendaciones de inversión formales', 'Issue appraisals or formal investment advice')],
    icon: 'MapPinned',
  },
  {
    id: 'postsale',
    name: t('Postventa', 'After-sales'),
    description: t('Da seguimiento después del cierre: satisfacción, trámites y referidos.', 'Follows up after closing: satisfaction, paperwork and referrals.'),
    problem: t('Clientes satisfechos que nunca se convierten en referidos.', 'Happy clients who never turn into referrals.'),
    tools: [t('Encuestas', 'Surveys'), t('Programa de referidos', 'Referral program')],
    integrations: ['CRM', 'WhatsApp Business'],
    impact: t('Más referidos y mejor reputación.', 'More referrals and better reputation.'),
    complexity: 'low',
    supervision: 'medium',
    defaultAutonomy: 2,
    maxAutonomy: 3,
    dependsOn: ['crm-manager'],
    aiWeight: 0.6,
    guarded: [t('Comprometer condiciones postventa', 'Commit to after-sales terms')],
    icon: 'HeartHandshake',
  },
  {
    id: 'supervisor',
    name: t('Supervisor', 'Supervisor'),
    description: t('Controla permisos, actividades y decisiones de los demás agentes.', 'Controls permissions, activity and decisions of the other agents.'),
    problem: t('Automatización sin control: riesgos de errores, fugas de información o compromisos indebidos.', 'Uncontrolled automation: risk of errors, data leaks or improper commitments.'),
    tools: [t('Políticas y permisos', 'Policies and permissions'), t('Bitácora y auditoría', 'Logs and audit'), t('Escalamiento a humanos', 'Human escalation')],
    integrations: ['Todos los agentes'],
    impact: t('Cada acción sensible queda registrada y autorizada.', 'Every sensitive action is logged and authorized.'),
    complexity: 'medium',
    supervision: 'low',
    defaultAutonomy: 2,
    maxAutonomy: 3,
    dependsOn: [],
    aiWeight: 0.6,
    guarded: [t('Cambiar sus propias reglas o permisos', 'Change its own rules or permissions')],
    icon: 'ShieldCheck',
  },
];

export const AGENT_BY_ID = Object.fromEntries(AGENTS.map((a) => [a.id, a])) as Record<AgentId, AgentDef>;

export const AUTONOMY_LEVELS: { level: Autonomy; name: LText; detail: LText }[] = [
  { level: 1, name: t('Observa y recomienda', 'Observes and recommends'), detail: t('No ejecuta nada: sugiere acciones a una persona.', 'Executes nothing: suggests actions to a person.') },
  { level: 2, name: t('Prepara para aprobación', 'Prepares for approval'), detail: t('Prepara la acción completa; una persona la aprueba.', 'Prepares the full action; a person approves it.') },
  { level: 3, name: t('Ejecuta lo autorizado', 'Executes authorized actions'), detail: t('Ejecuta acciones previamente autorizadas y registra todo.', 'Executes pre-authorized actions and logs everything.') },
  { level: 4, name: t('Coordina procesos', 'Coordinates processes'), detail: t('Coordina procesos completos dentro de límites definidos.', 'Coordinates end-to-end processes within defined limits.') },
];

/** Commitments that always keep human authorization regardless of autonomy (shown in UI and exports). */
export const ALWAYS_GUARDED: LText[] = [
  t('Compromisos legales (contratos, promesas de compraventa, escrituras)', 'Legal commitments (contracts, purchase agreements, deeds)'),
  t('Compromisos financieros (precios, descuentos, apartados, pagos)', 'Financial commitments (prices, discounts, deposits, payments)'),
  t('Compromisos comerciales sensibles (exclusividades, condiciones especiales)', 'Sensitive commercial commitments (exclusivity, special terms)'),
  t('Compartir información confidencial o restringida con terceros', 'Sharing confidential or restricted information with third parties'),
];
