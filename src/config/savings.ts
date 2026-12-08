// Default activities for the operational-savings calculator (section 16).
// Automation percentages are HYPOTHETICAL technical targets, not demonstrated results.
import type { LText } from './types';
import { lt } from './types';

export interface ActivityDefault {
  id: string;
  name: LText;
  employees: number;
  hoursPerEmployee: number;
  automationPct: number;
  supervisionHours: number;
  realizablePct: number;
  /** Hours redeployed to selling are already reflected in the sales uplift: excluded from cash savings. */
  redeployedToSales: boolean;
  automationRange: [number, number];
}

export const DEFAULT_ACTIVITIES: ActivityDefault[] = [
  { id: 'data-entry', name: lt('Captura de datos', 'Data entry'), employees: 2, hoursPerEmployee: 20, automationPct: 0.85, supervisionHours: 4, realizablePct: 0.3, redeployedToSales: false, automationRange: [0.85, 0.95] },
  { id: 'replies', name: lt('Respuestas repetitivas', 'Repetitive replies'), employees: 3, hoursPerEmployee: 25, automationPct: 0.8, supervisionHours: 6, realizablePct: 0.2, redeployedToSales: true, automationRange: [0.8, 0.95] },
  { id: 'followup', name: lt('Seguimiento', 'Follow-up'), employees: 3, hoursPerEmployee: 20, automationPct: 0.7, supervisionHours: 6, realizablePct: 0.1, redeployedToSales: true, automationRange: [0.7, 0.9] },
  { id: 'search', name: lt('Búsqueda de propiedades', 'Property search'), employees: 3, hoursPerEmployee: 10, automationPct: 0.8, supervisionHours: 2, realizablePct: 0.1, redeployedToSales: true, automationRange: [0.8, 0.95] },
  { id: 'reports', name: lt('Elaboración de reportes', 'Reporting'), employees: 1, hoursPerEmployee: 12, automationPct: 0.8, supervisionHours: 2, realizablePct: 0.5, redeployedToSales: false, automationRange: [0.8, 0.95] },
  { id: 'scheduling', name: lt('Coordinación de citas', 'Scheduling'), employees: 2, hoursPerEmployee: 10, automationPct: 0.7, supervisionHours: 2, realizablePct: 0.3, redeployedToSales: false, automationRange: [0.7, 0.9] },
  { id: 'documents', name: lt('Clasificación de documentos', 'Document sorting'), employees: 1, hoursPerEmployee: 10, automationPct: 0.6, supervisionHours: 3, realizablePct: 0.3, redeployedToSales: false, automationRange: [0.6, 0.85] },
  { id: 'crm', name: lt('Actualización de CRM', 'CRM updates'), employees: 3, hoursPerEmployee: 8, automationPct: 0.85, supervisionHours: 2, realizablePct: 0.2, redeployedToSales: false, automationRange: [0.85, 0.95] },
];
