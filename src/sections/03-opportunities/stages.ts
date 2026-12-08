import type { AgentId } from '@/config/agents';
import type { LText } from '@/config/types';
import { lt } from '@/config/types';
import type { Stage } from '@/state/schema';

export interface StageDef {
  id: 'leads' | Stage;
  label: LText;
  /** Assessment field holding the CURRENT conditional rate. */
  field?: string;
  agents: AgentId[];
  intervention: LText;
}

export const STAGE_DEFS: StageDef[] = [
  { id: 'leads', label: lt('Prospectos', 'Leads'), agents: [], intervention: lt('Entrada desde todos los canales', 'Inbound from every channel') },
  {
    id: 'contacted',
    label: lt('Contactados', 'Contacted'),
    field: 'contactedRate',
    agents: ['reception'],
    intervention: lt('Respuesta inmediata 24/7 en el canal del prospecto', 'Immediate 24/7 reply on the lead’s channel'),
  },
  {
    id: 'qualified',
    label: lt('Calificados', 'Qualified'),
    field: 'qualifiedRate',
    agents: ['qualification'],
    intervention: lt('Presupuesto, zona, tipo de inmueble e intención', 'Budget, zone, property type and intent'),
  },
  {
    id: 'scheduled',
    label: lt('Visitas agendadas', 'Viewings booked'),
    field: 'scheduledRate',
    agents: ['matching', 'scheduling'],
    intervention: lt('Selección personalizada y agenda inmediata', 'Personalized shortlist and immediate booking'),
  },
  {
    id: 'visited',
    label: lt('Visitas realizadas', 'Viewings completed'),
    field: 'visitedRate',
    agents: ['scheduling', 'followup'],
    intervention: lt('Confirmaciones, recordatorios y reprogramación', 'Confirmations, reminders and rescheduling'),
  },
  {
    id: 'closed',
    label: lt('Operaciones cerradas', 'Closed deals'),
    field: 'closeRate',
    agents: ['crm-manager'],
    intervention: lt('El asesor negocia y cierra con el historial completo; la IA no cierra operaciones', 'The advisor negotiates and closes with the full history; AI does not close deals'),
  },
];
