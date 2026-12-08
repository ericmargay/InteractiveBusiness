// Module catalog = the single source of truth for proposal pricing and scope.
//
// Tiers are CUMULATIVE: Austere ⊂ Essential ⊂ Professional ⊂ Enterprise.
// With the default prices the cumulative totals are:
//   Austere       $50,000 setup  +  $3,500 / month   (the most austere viable version)
//   Essential     $80,000        +  $6,000 / month
//   Professional $200,000        + $12,000 / month   (breakdown aligned with the $200k reference quote)
//   Enterprise   $400,000        + $25,000 / month
// All figures are preliminary, editable, MXN before VAT, without hardware, cloud or AI consumption.
// Tests in src/engine/proposal.test.ts lock these totals.
import type { AgentId } from './agents';
import type { LText } from './types';
import { lt } from './types';

export const TIERS = ['austere', 'essential', 'professional', 'enterprise'] as const;
export type Tier = (typeof TIERS)[number];

export type ModuleCategory =
  | 'discovery'
  | 'integration'
  | 'channel'
  | 'platform'
  | 'agent'
  | 'data'
  | 'dashboard'
  | 'security'
  | 'infra'
  | 'quality'
  | 'analytics';

export interface ModuleDef {
  id: string;
  tier: Tier;
  category: ModuleCategory;
  name: LText;
  scope: LText;
  setup: number;
  monthly: number;
  /** Roadmap phase (0–5) where this module is built / billed in a phased plan. */
  phase: 0 | 1 | 2 | 4 | 5;
  requires?: string[];
  agentId?: AgentId;
}

export interface TierDef {
  id: Tier;
  name: LText;
  tagline: LText;
  audience: LText;
  timeline: LText;
  weeks: [number, number];
  infra: LText;
  /** What is explicitly NOT included at this level (scope notes next to the price). */
  excludes: LText[];
}

export const TIER_DEFS: TierDef[] = [
  {
    id: 'austere',
    name: lt('Austera', 'Austere'),
    tagline: lt('La versión mínima viable: atender y calificar a cada prospecto, y registrarlo en el CRM.', 'The minimum viable version: answer and qualify every lead, and log it in the CRM.'),
    audience: lt('Validar la tecnología con la menor inversión posible', 'Validate the technology with the lowest possible investment'),
    timeline: lt('3–4 semanas', '3–4 weeks'),
    weeks: [3, 4],
    infra: lt('Servidor en la nube básico o equipo existente; sin compra de hardware', 'Basic cloud server or existing computer; no hardware purchase'),
    excludes: [
      lt('Seguimiento automático de prospectos que dejan de responder', 'Automatic follow-up of leads who stop replying'),
      lt('Búsqueda de propiedades en inventario y agenda de visitas', 'Inventory property search and viewing scheduling'),
      lt('Canales distintos de WhatsApp', 'Channels other than WhatsApp'),
      lt('Sincronización bidireccional con el CRM, dashboard y reportes', 'Two-way CRM sync, dashboard and reports'),
      lt('Permisos por rol y auditoría avanzada', 'Role-based permissions and advanced audit'),
    ],
  },
  {
    id: 'essential',
    name: lt('Essential', 'Essential'),
    tagline: lt('Tres agentes comerciales: atención, calificación y seguimiento, con un CRM.', 'Three sales agents: reception, qualification and follow-up, with one CRM.'),
    audience: lt('Inmobiliaria pequeña', 'Small agency'),
    timeline: lt('4–6 semanas', '4–6 weeks'),
    weeks: [4, 6],
    infra: lt('Infraestructura flexible: nube o una Mac mini', 'Flexible infrastructure: cloud or one Mac mini'),
    excludes: [
      lt('Búsqueda de propiedades (Property Matching) y agenda inteligente', 'Property matching and smart scheduling'),
      lt('Integración multicanal (Facebook, Instagram, web, correo)', 'Multichannel integration (Facebook, Instagram, web, email)'),
      lt('Dashboard, reportes y analista comercial', 'Dashboard, reports and sales analyst'),
      lt('Supervisor multiagente y permisos por rol', 'Multi-agent supervisor and role permissions'),
    ],
  },
  {
    id: 'professional',
    name: lt('Professional', 'Professional'),
    tagline: lt('Ecosistema multiagente, multicanal, con dashboard y reportes.', 'Multi-agent ecosystem, multichannel, with dashboard and reports.'),
    audience: lt('Inmobiliaria mediana', 'Mid-size agency'),
    timeline: lt('8–12 semanas', '8–12 weeks'),
    weeks: [8, 12],
    infra: lt('Infraestructura configurable: local, nube o híbrida', 'Configurable infrastructure: local, cloud or hybrid'),
    excludes: [
      lt('Agentes de marketing, documentación, postventa e inteligencia inmobiliaria', 'Marketing, documentation, after-sales and real-estate intelligence agents'),
      lt('Operación multisucursal', 'Multi-branch operation'),
      lt('Analítica avanzada, redundancia y recuperación ante fallos', 'Advanced analytics, redundancy and disaster recovery'),
    ],
  },
  {
    id: 'enterprise',
    name: lt('Enterprise', 'Enterprise'),
    tagline: lt('Agentes personalizados, múltiples sucursales y analítica avanzada.', 'Custom agents, multiple branches and advanced analytics.'),
    audience: lt('Inmobiliaria grande o con varias sucursales', 'Large or multi-branch agency'),
    timeline: lt('3–6 meses', '3–6 months'),
    weeks: [12, 24],
    infra: lt('Infraestructura escalable con redundancia', 'Scalable infrastructure with redundancy'),
    excludes: [
      lt('Módulos predictivos avanzados (precio por m², demanda, plusvalía): se cotizan aparte', 'Advanced predictive modules (price per m², demand, appreciation): quoted separately'),
    ],
  },
];

export const TIER_BY_ID = Object.fromEntries(TIER_DEFS.map((t) => [t.id, t])) as Record<Tier, TierDef>;

export const MODULES: ModuleDef[] = [
  // ── Austere: $50,000 + $3,500/mo ─────────────────────────────────────────
  { id: 'discovery', tier: 'austere', category: 'discovery', phase: 0, setup: 8_000, monthly: 0,
    name: lt('Diagnóstico y diseño de flujos', 'Discovery and flow design'),
    scope: lt('Levantamiento de la operación, flujos de atención, reglas de traspaso y métricas de éxito.', 'Operations survey, reception flows, handoff rules and success metrics.') },
  { id: 'crm-basic', tier: 'austere', category: 'integration', phase: 1, setup: 12_000, monthly: 800, requires: ['discovery'],
    name: lt('Integración CRM básica', 'Basic CRM integration'),
    scope: lt('Crear y actualizar prospectos y notas en el CRM (una vía).', 'Create and update leads and notes in the CRM (one-way).') },
  { id: 'whatsapp', tier: 'austere', category: 'channel', phase: 1, setup: 8_000, monthly: 600,
    name: lt('Canal WhatsApp Business', 'WhatsApp Business channel'),
    scope: lt('Un número de WhatsApp Business conectado y un backend mínimo de mensajes.', 'One WhatsApp Business number connected and a minimal messaging backend.') },
  { id: 'orchestration-basic', tier: 'austere', category: 'platform', phase: 1, setup: 8_000, monthly: 800,
    name: lt('Orquestación básica', 'Basic orchestration'),
    scope: lt('Flujo de agentes con traspaso a un asesor humano y bitácora.', 'Agent flow with handoff to a human advisor and activity log.') },
  { id: 'reception', tier: 'austere', category: 'agent', phase: 1, setup: 5_000, monthly: 500, agentId: 'reception', requires: ['orchestration-basic', 'whatsapp'],
    name: lt('Agente: Recepción inteligente', 'Agent: Smart reception'),
    scope: lt('Atención inmediata 24/7 con información aprobada por la inmobiliaria.', '24/7 immediate response with agency-approved information.') },
  { id: 'qualification', tier: 'austere', category: 'agent', phase: 1, setup: 5_000, monthly: 500, agentId: 'qualification', requires: ['reception'],
    name: lt('Agente: Calificación comercial', 'Agent: Lead qualification'),
    scope: lt('Presupuesto, zona, tipo de inmueble, plazo e intención.', 'Budget, zone, property type, timeline and intent.') },
  { id: 'security-basic', tier: 'austere', category: 'security', phase: 2, setup: 2_000, monthly: 300,
    name: lt('Seguridad básica', 'Basic security'),
    scope: lt('Gestión de credenciales, cifrado en tránsito y bitácora de actividad.', 'Credential management, encryption in transit and activity log.') },
  { id: 'qa-basic', tier: 'austere', category: 'quality', phase: 2, setup: 2_000, monthly: 0,
    name: lt('Pruebas y capacitación básica', 'Testing and basic training'),
    scope: lt('Pruebas del flujo y una sesión de capacitación.', 'Flow testing and one training session.') },

  // ── Essential: +$30,000 + $2,500/mo ──────────────────────────────────────
  { id: 'followup', tier: 'essential', category: 'agent', phase: 2, setup: 10_000, monthly: 1_000, agentId: 'followup', requires: ['qualification'],
    name: lt('Agente: Seguimiento comercial', 'Agent: Sales follow-up'),
    scope: lt('Secuencias de seguimiento y recuperación de prospectos inactivos.', 'Follow-up sequences and recovery of inactive leads.') },
  { id: 'knowledge-base', tier: 'essential', category: 'data', phase: 1, setup: 8_000, monthly: 500,
    name: lt('Base de conocimiento', 'Knowledge base'),
    scope: lt('Inventario, políticas, zonas y preguntas frecuentes de la inmobiliaria.', 'Agency inventory, policies, zones and FAQs.') },
  { id: 'infra-flex', tier: 'essential', category: 'infra', phase: 4, setup: 6_000, monthly: 700,
    name: lt('Despliegue en infraestructura flexible', 'Flexible infrastructure deployment'),
    scope: lt('Instalación en nube o Mac mini, con respaldos automáticos.', 'Deployment on cloud or Mac mini, with automatic backups.') },
  { id: 'pilot-qa', tier: 'essential', category: 'quality', phase: 2, setup: 6_000, monthly: 300,
    name: lt('Piloto supervisado', 'Supervised pilot'),
    scope: lt('Pruebas supervisadas con usuarios reales y ajustes.', 'Supervised testing with real users and adjustments.') },

  // ── Professional: +$120,000 + $6,000/mo ──────────────────────────────────
  { id: 'crm-bidirectional', tier: 'professional', category: 'integration', phase: 1, setup: 13_000, monthly: 600, requires: ['crm-basic'],
    name: lt('Integración CRM bidireccional', 'Two-way CRM integration'),
    scope: lt('Sincronización en ambos sentidos con webhooks.', 'Two-way sync with webhooks.') },
  { id: 'backend-api', tier: 'professional', category: 'platform', phase: 1, setup: 12_000, monthly: 500,
    name: lt('Backend y API propia', 'Own backend and API'),
    scope: lt('API de integración, autenticación y cola de tareas.', 'Integration API, authentication and task queue.') },
  { id: 'orchestration-multi', tier: 'professional', category: 'platform', phase: 1, setup: 18_000, monthly: 900, requires: ['orchestration-basic'],
    name: lt('Orquestación multiagente', 'Multi-agent orchestration'),
    scope: lt('Coordinación entre agentes, memoria compartida y reglas de escalamiento.', 'Agent coordination, shared memory and escalation rules.') },
  { id: 'data-memory', tier: 'professional', category: 'data', phase: 1, setup: 8_000, monthly: 400,
    name: lt('Base de datos y memoria de agentes', 'Database and agent memory'),
    scope: lt('Historial de conversaciones y búsqueda semántica.', 'Conversation history and semantic search.') },
  { id: 'multichannel', tier: 'professional', category: 'channel', phase: 2, setup: 8_000, monthly: 700,
    name: lt('Integración multicanal', 'Multichannel integration'),
    scope: lt('Facebook, Instagram, chat web y correo electrónico.', 'Facebook, Instagram, web chat and email.') },
  { id: 'matching', tier: 'professional', category: 'agent', phase: 2, setup: 7_000, monthly: 500, agentId: 'matching', requires: ['knowledge-base', 'qualification'],
    name: lt('Agente: Property Matching', 'Agent: Property matching'),
    scope: lt('Selección de propiedades compatibles desde el inventario.', 'Shortlists of matching properties from inventory.') },
  { id: 'scheduling', tier: 'professional', category: 'agent', phase: 2, setup: 6_000, monthly: 400, agentId: 'scheduling', requires: ['reception'],
    name: lt('Agente: Agenda inteligente', 'Agent: Smart scheduling'),
    scope: lt('Coordinación de visitas con calendarios de asesores.', 'Viewing coordination with advisor calendars.') },
  { id: 'crm-manager', tier: 'professional', category: 'agent', phase: 2, setup: 4_000, monthly: 300, agentId: 'crm-manager', requires: ['crm-bidirectional'],
    name: lt('Agente: CRM Manager', 'Agent: CRM manager'),
    scope: lt('Registro, actualización y orden de la información comercial.', 'Recording, updating and organizing sales data.') },
  { id: 'supervisor', tier: 'professional', category: 'agent', phase: 2, setup: 5_000, monthly: 400, agentId: 'supervisor', requires: ['orchestration-multi'],
    name: lt('Agente: Supervisor', 'Agent: Supervisor'),
    scope: lt('Control de permisos, actividades y decisiones de los agentes.', 'Control of agent permissions, activity and decisions.') },
  { id: 'dashboard', tier: 'professional', category: 'dashboard', phase: 4, setup: 15_000, monthly: 600, requires: ['backend-api'],
    name: lt('Dashboard y reportes', 'Dashboard and reports'),
    scope: lt('Panel de administración, indicadores y reportes.', 'Admin panel, KPIs and reports.') },
  { id: 'analyst', tier: 'professional', category: 'agent', phase: 5, setup: 5_000, monthly: 400, agentId: 'analyst', requires: ['crm-manager', 'dashboard'],
    name: lt('Agente: Analista comercial', 'Agent: Sales analyst'),
    scope: lt('Patrones, cuellos de botella y reportes automáticos.', 'Patterns, bottlenecks and automated reports.') },
  { id: 'security-pro', tier: 'professional', category: 'security', phase: 4, setup: 9_000, monthly: 300, requires: ['security-basic'],
    name: lt('Seguridad, permisos y auditoría', 'Security, permissions and audit'),
    scope: lt('Permisos por rol, control de acceso de agentes y auditoría.', 'Role permissions, agent access control and audit.') },
  { id: 'infra-install', tier: 'professional', category: 'infra', phase: 4, setup: 4_000, monthly: 0,
    name: lt('Instalación y configuración de infraestructura', 'Infrastructure installation and setup'),
    scope: lt('Mac mini, nube o híbrida: servicios persistentes y acceso remoto seguro.', 'Mac mini, cloud or hybrid: persistent services and secure remote access.') },
  { id: 'qa-pro', tier: 'professional', category: 'quality', phase: 4, setup: 6_000, monthly: 0,
    name: lt('Pruebas, documentación y capacitación', 'Testing, documentation and training'),
    scope: lt('Pruebas integrales, manuales y capacitación del equipo.', 'End-to-end testing, manuals and team training.') },

  // ── Enterprise: +$200,000 + $13,000/mo ───────────────────────────────────
  { id: 'marketing', tier: 'enterprise', category: 'agent', phase: 5, setup: 10_000, monthly: 1_000, agentId: 'marketing',
    name: lt('Agente: Marketing', 'Agent: Marketing'),
    scope: lt('Propuestas de contenido, descripciones y campañas (con aprobación).', 'Content, description and campaign proposals (with approval).') },
  { id: 'documentation', tier: 'enterprise', category: 'agent', phase: 5, setup: 15_000, monthly: 1_200, agentId: 'documentation', requires: ['crm-manager', 'data-memory'],
    name: lt('Agente: Documentación', 'Agent: Documentation'),
    scope: lt('Clasificación y extracción de datos de documentos.', 'Document classification and data extraction.') },
  { id: 'postsale', tier: 'enterprise', category: 'agent', phase: 5, setup: 10_000, monthly: 800, agentId: 'postsale', requires: ['crm-manager'],
    name: lt('Agente: Postventa', 'Agent: After-sales'),
    scope: lt('Satisfacción, seguimiento posterior y referidos.', 'Satisfaction, post-closing follow-up and referrals.') },
  { id: 'intelligence', tier: 'enterprise', category: 'agent', phase: 5, setup: 20_000, monthly: 2_000, agentId: 'intelligence', requires: ['analyst'],
    name: lt('Agente: Inteligencia inmobiliaria', 'Agent: Real-estate intelligence'),
    scope: lt('Análisis de precios, zonas e inventario con datos disponibles.', 'Price, zone and inventory analysis with available data.') },
  { id: 'custom-agents', tier: 'enterprise', category: 'agent', phase: 5, setup: 30_000, monthly: 2_000, requires: ['orchestration-multi'],
    name: lt('Agentes personalizados (bolsa de 2)', 'Custom agents (bundle of 2)'),
    scope: lt('Dos agentes diseñados para procesos propios de la inmobiliaria.', 'Two agents designed for the agency’s own processes.') },
  { id: 'multibranch', tier: 'enterprise', category: 'platform', phase: 4, setup: 30_000, monthly: 2_000, requires: ['security-pro'],
    name: lt('Operación multisucursal', 'Multi-branch operation'),
    scope: lt('Datos, permisos y reportes separados por sucursal.', 'Data, permissions and reports separated by branch.') },
  { id: 'analytics-advanced', tier: 'enterprise', category: 'analytics', phase: 5, setup: 35_000, monthly: 2_000, requires: ['dashboard'],
    name: lt('Analítica avanzada', 'Advanced analytics'),
    scope: lt('Tableros por sucursal, cohortes y análisis del embudo.', 'Branch dashboards, cohorts and funnel analysis.') },
  { id: 'scalable-infra', tier: 'enterprise', category: 'infra', phase: 4, setup: 30_000, monthly: 1_500,
    name: lt('Infraestructura escalable', 'Scalable infrastructure'),
    scope: lt('Redundancia, monitoreo y recuperación ante fallos.', 'Redundancy, monitoring and disaster recovery.') },
  { id: 'security-enterprise', tier: 'enterprise', category: 'security', phase: 4, setup: 12_000, monthly: 500, requires: ['security-pro'],
    name: lt('Seguridad empresarial', 'Enterprise security'),
    scope: lt('Inicio de sesión centralizado, auditoría extendida y pruebas de seguridad.', 'Single sign-on, extended audit and security testing.') },
  { id: 'training-enterprise', tier: 'enterprise', category: 'quality', phase: 4, setup: 8_000, monthly: 0,
    name: lt('Capacitación por sucursal', 'Per-branch training'),
    scope: lt('Capacitación por sucursal y documentación ampliada.', 'Per-branch training and extended documentation.') },
];

export const MODULE_BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m])) as Record<string, ModuleDef>;
export const MODULE_BY_AGENT = Object.fromEntries(
  MODULES.filter((m) => m.agentId).map((m) => [m.agentId!, m]),
) as Record<AgentId, ModuleDef>;

export const tierIndex = (t: Tier) => TIERS.indexOf(t);

export const CATEGORY_LABEL: Record<ModuleCategory, LText> = {
  discovery: lt('Diagnóstico', 'Discovery'),
  integration: lt('Integraciones', 'Integrations'),
  channel: lt('Canales', 'Channels'),
  platform: lt('Plataforma', 'Platform'),
  agent: lt('Agentes', 'Agents'),
  data: lt('Datos', 'Data'),
  dashboard: lt('Dashboard', 'Dashboard'),
  security: lt('Seguridad', 'Security'),
  infra: lt('Infraestructura', 'Infrastructure'),
  quality: lt('Pruebas y capacitación', 'Testing and training'),
  analytics: lt('Analítica', 'Analytics'),
};

/** Optional extensions (section 11): never part of totals unless selected. */
export interface OptionalDef {
  id: string;
  name: LText;
  scope: LText;
  setupMin: number;
  setupMax: number;
  monthly: number;
}
export const OPTIONALS: OptionalDef[] = [
  { id: 'opt-pricing', name: lt('Estimación de precio por m² y comparables', 'Price-per-m² estimation and comparables'), scope: lt('Modelo de valuación con datos históricos autorizados; requiere validación estadística.', 'Valuation model with authorized historical data; requires statistical validation.'), setupMin: 50_000, setupMax: 80_000, monthly: 2_000 },
  { id: 'opt-geo', name: lt('Análisis geoespacial, demanda y plusvalía', 'Geospatial, demand and appreciation analysis'), scope: lt('Mapas, demanda por zona y plusvalía; depende de la cobertura de datos.', 'Maps, zone demand and appreciation; depends on data coverage.'), setupMin: 60_000, setupMax: 100_000, monthly: 2_500 },
  { id: 'opt-scoring', name: lt('Probabilidad de conversión de prospectos', 'Lead conversion probability'), scope: lt('Priorización con historial del CRM (mínimo recomendado: 12 meses de datos).', 'Prioritization with CRM history (recommended minimum: 12 months of data).'), setupMin: 30_000, setupMax: 50_000, monthly: 1_500 },
];

/** Market reference ranges for this kind of development (own estimates, MXN, before VAT and hardware). */
export const MARKET_RANGES: { name: LText; min: number; max: number; duration: LText }[] = [
  { name: lt('Prueba de concepto', 'Proof of concept'), min: 25_000, max: 50_000, duration: lt('1–3 semanas', '1–3 weeks') },
  { name: lt('MVP funcional', 'Functional MVP'), min: 60_000, max: 120_000, duration: lt('4–6 semanas', '4–6 weeks') },
  { name: lt('Sistema profesional', 'Professional system'), min: 150_000, max: 280_000, duration: lt('2–3 meses', '2–3 months') },
  { name: lt('Sistema empresarial', 'Enterprise system'), min: 300_000, max: 600_000, duration: lt('3–6 meses', '3–6 months') },
];
