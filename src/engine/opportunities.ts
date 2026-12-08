// Problems & opportunities detected from the assessment (used by section 3 and the summary).
// Rules only fire on known data; unknown fields never produce a finding.
import type { AgentId } from '@/config/agents';
import type { LText } from '@/config/types';
import { lt } from '@/config/types';
import { list, num, str, type Assessment } from './assessment';

export type Severity = 'high' | 'medium' | 'low';
export type MetricKind = 'minutes' | 'percent' | 'hours' | 'days' | 'count';

export interface Opportunity {
  id: string;
  severity: Severity;
  title: LText;
  problem: LText;
  opportunity: LText;
  agents: AgentId[];
  metric?: { value: number; kind: MetricKind; label: LText };
}

export function detectOpportunities(a: Assessment): Opportunity[] {
  const out: Opportunity[] = [];
  const frt = num(a, 'firstResponseMinutes');
  if (frt !== null && frt > 15)
    out.push({
      id: 'slow-response',
      severity: frt > 60 ? 'high' : 'medium',
      title: lt('Primera respuesta lenta', 'Slow first response'),
      problem: lt('Cada hora sin respuesta reduce la probabilidad de contactar al prospecto.', 'Every hour without a reply lowers the chance of reaching the lead.'),
      opportunity: lt('Respuesta inmediata con información aprobada, a cualquier hora.', 'Immediate reply with approved information, at any hour.'),
      agents: ['reception'],
      metric: { value: frt, kind: 'minutes', label: lt('Tiempo actual de primera respuesta', 'Current first-response time') },
    });
  if (str(a, 'afterHours') === 'yes')
    out.push({
      id: 'after-hours',
      severity: 'medium',
      title: lt('Prospectos fuera de horario', 'After-hours leads'),
      problem: lt('Mensajes nocturnos y de fin de semana esperan al siguiente día hábil.', 'Night and weekend messages wait until the next business day.'),
      opportunity: lt('Atención y agenda de visitas fuera de horario, con traspaso al asesor al iniciar el día.', 'After-hours response and viewing booking, handed to an advisor at the start of the day.'),
      agents: ['reception', 'scheduling'],
    });
  const contacted = num(a, 'contactedRate');
  if (contacted !== null && contacted < 0.9)
    out.push({
      id: 'low-contact',
      severity: contacted < 0.75 ? 'high' : 'medium',
      title: lt('Prospectos que nunca se contactan', 'Leads never contacted'),
      problem: lt('Parte de los prospectos pagados con publicidad no recibe contacto.', 'Part of the leads paid for with advertising never gets contacted.'),
      opportunity: lt('Contacto del 100% de los prospectos que escriben.', 'Contact 100% of leads who write in.'),
      agents: ['reception', 'followup'],
      metric: { value: contacted, kind: 'percent', label: lt('Prospectos contactados', 'Leads contacted') },
    });
  const abandoned = num(a, 'abandonedLeadsPct');
  if (abandoned !== null && abandoned > 0.15)
    out.push({
      id: 'abandoned',
      severity: abandoned > 0.3 ? 'high' : 'medium',
      title: lt('Prospectos sin seguimiento', 'Leads without follow-up'),
      problem: lt('Conversaciones que se enfrían por falta de seguimiento constante.', 'Conversations that go cold for lack of consistent follow-up.'),
      opportunity: lt('Secuencias de seguimiento y recuperación de conversaciones.', 'Follow-up sequences and conversation recovery.'),
      agents: ['followup'],
      metric: { value: abandoned, kind: 'percent', label: lt('Sin seguimiento', 'Without follow-up') },
    });
  const scheduled = num(a, 'scheduledRate');
  if (scheduled !== null && scheduled < 0.3)
    out.push({
      id: 'low-scheduling',
      severity: 'medium',
      title: lt('Pocas visitas agendadas', 'Few viewings booked'),
      problem: lt('Prospectos calificados que no llegan a ver una propiedad.', 'Qualified leads who never get to see a property.'),
      opportunity: lt('Selecciones personalizadas y agenda inmediata de visitas.', 'Personalized shortlists and immediate viewing booking.'),
      agents: ['matching', 'scheduling'],
      metric: { value: scheduled, kind: 'percent', label: lt('Calificados que agendan', 'Qualified who book') },
    });
  const visited = num(a, 'visitedRate');
  if (visited !== null && visited < 0.7)
    out.push({
      id: 'no-shows',
      severity: 'low',
      title: lt('Visitas que no se realizan', 'Viewings that do not happen'),
      problem: lt('Citas olvidadas o canceladas a última hora.', 'Forgotten or last-minute cancelled appointments.'),
      opportunity: lt('Confirmaciones y recordatorios automáticos.', 'Automatic confirmations and reminders.'),
      agents: ['scheduling'],
      metric: { value: visited, kind: 'percent', label: lt('Visitas realizadas', 'Viewings completed') },
    });
  const admin = num(a, 'adminHoursMonthly');
  const advisors = num(a, 'advisors');
  if (admin !== null && admin > 0 && (advisors === null || admin / Math.max(1, advisors) > 15))
    out.push({
      id: 'admin-load',
      severity: admin > 200 ? 'high' : 'medium',
      title: lt('Carga administrativa', 'Administrative load'),
      problem: lt('Horas del equipo en captura, reportes y documentos en lugar de vender.', 'Team hours spent on data entry, reports and documents instead of selling.'),
      opportunity: lt('Registro automático en CRM, reportes y orden documental.', 'Automatic CRM logging, reports and document organization.'),
      agents: ['crm-manager', 'documentation', 'analyst'],
      metric: { value: admin, kind: 'hours', label: lt('Horas administrativas al mes', 'Admin hours per month') },
    });
  const cycle = num(a, 'salesCycleDays');
  if (cycle !== null && cycle > 60)
    out.push({
      id: 'long-cycle',
      severity: 'low',
      title: lt('Ciclo de venta largo', 'Long sales cycle'),
      problem: lt('Prospectos que se pierden durante semanas de decisión.', 'Leads lost over weeks of decision-making.'),
      opportunity: lt('Seguimiento de largo plazo y reactivación de prospectos que regresan.', 'Long-term nurturing and reactivation of returning leads.'),
      agents: ['followup', 'postsale'],
      metric: { value: cycle, kind: 'days', label: lt('Duración del ciclo', 'Cycle length') },
    });
  const channels = list(a, 'channels');
  if (channels && channels.length >= 4)
    out.push({
      id: 'fragmented',
      severity: 'medium',
      title: lt('Información fragmentada entre canales', 'Information fragmented across channels'),
      problem: lt('Conversaciones repartidas en varios canales sin un historial único.', 'Conversations scattered across channels without a single history.'),
      opportunity: lt('Un historial por cliente, sin importar el canal.', 'One history per client, regardless of channel.'),
      agents: ['crm-manager', 'reception'],
      metric: { value: channels.length, kind: 'count', label: lt('Canales activos', 'Active channels') },
    });
  const api = str(a, 'crmApi');
  if (api === 'no' || api === 'unknown')
    out.push({
      id: 'crm-integration',
      severity: api === 'no' ? 'high' : 'medium',
      title: lt('Integración con el CRM por confirmar', 'CRM integration to be confirmed'),
      problem: lt('Sin API confirmada, la integración puede requerir otra estrategia (exportaciones, conectores o cambio de CRM).', 'Without a confirmed API, integration may require another approach (exports, connectors or a CRM change).'),
      opportunity: lt('Revisión técnica del CRM en la fase 0, antes de comprometer alcance.', 'Technical CRM review in phase 0, before committing scope.'),
      agents: ['crm-manager'],
    });
  const order: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  return out.sort((x, y) => order[x.severity] - order[y.severity]);
}
