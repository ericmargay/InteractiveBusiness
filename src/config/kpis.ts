import type { LText } from './types';
import { lt } from './types';

export type KpiUnit = 'minutes' | 'count' | 'percent' | 'hours' | 'currency' | 'ratio';
export interface KpiDef {
  id: string;
  name: LText;
  unit: KpiUnit;
  /** 'up' = higher is better. */
  better: 'up' | 'down';
  /** Assessment field that provides the baseline, if any. */
  baselineFrom?: string;
  note?: LText;
}

export const KPIS: KpiDef[] = [
  { id: 'firstResponse', name: lt('Tiempo de primera respuesta', 'First-response time'), unit: 'minutes', better: 'down', baselineFrom: 'firstResponseMinutes' },
  { id: 'leadsAttended', name: lt('Prospectos atendidos', 'Leads attended'), unit: 'count', better: 'up' },
  { id: 'leadsQualified', name: lt('Prospectos calificados', 'Leads qualified'), unit: 'count', better: 'up' },
  { id: 'recovered', name: lt('Conversaciones recuperadas', 'Recovered conversations'), unit: 'count', better: 'up' },
  { id: 'viewingsBooked', name: lt('Visitas agendadas', 'Viewings booked'), unit: 'count', better: 'up' },
  { id: 'viewingsDone', name: lt('Visitas realizadas', 'Viewings completed'), unit: 'count', better: 'up' },
  { id: 'conversion', name: lt('Conversión comercial', 'Sales conversion'), unit: 'percent', better: 'up', baselineFrom: 'leadToSaleRate' },
  { id: 'deals', name: lt('Operaciones cerradas', 'Closed deals'), unit: 'count', better: 'up', baselineFrom: 'monthlySales' },
  { id: 'hoursRecovered', name: lt('Horas administrativas recuperadas', 'Admin hours recovered'), unit: 'hours', better: 'up' },
  { id: 'costPerLead', name: lt('Costo por prospecto', 'Cost per lead'), unit: 'currency', better: 'down' },
  { id: 'costPerOpportunity', name: lt('Costo por oportunidad', 'Cost per opportunity'), unit: 'currency', better: 'down' },
  { id: 'costPerDeal', name: lt('Costo por operación', 'Cost per deal'), unit: 'currency', better: 'down' },
  { id: 'contribution', name: lt('Margen de contribución', 'Contribution margin'), unit: 'currency', better: 'up' },
  { id: 'roi', name: lt('Retorno de inversión', 'Return on investment'), unit: 'percent', better: 'up' },
  { id: 'uptime', name: lt('Disponibilidad del sistema', 'System availability'), unit: 'percent', better: 'up' },
  { id: 'agentErrors', name: lt('Errores de agentes', 'Agent errors'), unit: 'count', better: 'down' },
  { id: 'humanInterventions', name: lt('Intervenciones humanas necesarias', 'Required human interventions'), unit: 'count', better: 'down', note: lt('Una baja excesiva puede indicar poca supervisión.', 'Too low may indicate insufficient oversight.') },
];
