import type { LText } from './types';
import { lt } from './types';

export interface PhaseDef {
  id: 0 | 1 | 2 | 3 | 4 | 5;
  name: LText;
  goal: LText;
  weeks: number;
  scope: LText[];
  deliverables: LText[];
  approval: LText[];
  /** Hardware/infrastructure purchases are only allowed from this phase on. */
  allowsPurchases: boolean;
}

export const PHASES: PhaseDef[] = [
  {
    id: 0, weeks: 2, allowsPurchases: false,
    name: lt('Diagnóstico y validación comercial', 'Discovery and business validation'),
    goal: lt('Conocer la operación y acordar qué se va a medir.', 'Understand operations and agree on what will be measured.'),
    scope: [lt('Conocer la operación de la inmobiliaria', 'Understand the agency’s operations'), lt('Recopilar indicadores reales', 'Collect real metrics'), lt('Identificar oportunidades', 'Identify opportunities'), lt('Revisar el CRM y sus posibilidades de integración', 'Review the CRM and its integration options'), lt('Definir objetivos y métricas de éxito', 'Define goals and success metrics')],
    deliverables: [lt('Diagnóstico y línea base de indicadores', 'Diagnosis and KPI baseline'), lt('Propuesta de alcance del piloto', 'Pilot scope proposal')],
    approval: [lt('Alcance, costo y métricas del piloto aprobados por escrito', 'Pilot scope, cost and metrics approved in writing')],
  },
  {
    id: 1, weeks: 4, allowsPurchases: false,
    name: lt('Desarrollo del prototipo', 'Prototype development'),
    goal: lt('Demostrar el funcionamiento con datos sintéticos o autorizados.', 'Demonstrate it working with synthetic or authorized data.'),
    scope: [lt('Infraestructura de desarrollo existente', 'Existing development infrastructure'), lt('Primera integración con el CRM', 'First CRM integration'), lt('Agentes iniciales', 'Initial agents'), lt('Medición de requerimientos computacionales', 'Measurement of compute requirements')],
    deliverables: [lt('Prototipo funcional demostrable', 'Demonstrable working prototype'), lt('Reporte de consumo y rendimiento', 'Consumption and performance report')],
    approval: [lt('Demostración aceptada por el cliente', 'Demonstration accepted by the client')],
  },
  {
    id: 2, weeks: 10, allowsPurchases: false,
    name: lt('MVP y piloto', 'MVP and pilot'),
    goal: lt('Validar indicadores con un grupo limitado de usuarios.', 'Validate KPIs with a limited group of users.'),
    scope: [lt('Procesos comerciales prioritarios', 'Priority sales processes'), lt('Grupo limitado de usuarios', 'Limited user group'), lt('Pruebas supervisadas', 'Supervised testing'), lt('Medición de consumo de APIs, latencia y concurrencia', 'Measurement of API usage, latency and concurrency')],
    deliverables: [lt('MVP en uso real supervisado', 'MVP in supervised real use'), lt('Reporte de resultados del piloto', 'Pilot results report')],
    approval: [lt('Indicadores del piloto frente a la línea base', 'Pilot KPIs vs. baseline'), lt('Decisión de continuar, ajustar o detener', 'Decision to continue, adjust or stop')],
  },
  {
    id: 3, weeks: 2, allowsPurchases: true,
    name: lt('Selección de infraestructura', 'Infrastructure selection'),
    goal: lt('Elegir local, nube o híbrida con datos medidos, no con supuestos.', 'Choose local, cloud or hybrid with measured data, not assumptions.'),
    scope: [lt('Evaluar resultados de rendimiento', 'Evaluate performance results'), lt('Comparar costos de nube y hardware', 'Compare cloud and hardware costs'), lt('Definir redundancia y respaldos', 'Define redundancy and backups'), lt('Adquirir hardware solo si se justifica', 'Buy hardware only if justified')],
    deliverables: [lt('Recomendación de infraestructura con costos', 'Infrastructure recommendation with costs')],
    approval: [lt('Aprobación del cliente de la infraestructura y su presupuesto', 'Client approval of infrastructure and budget')],
  },
  {
    id: 4, weeks: 3, allowsPurchases: true,
    name: lt('Implementación productiva', 'Production rollout'),
    goal: lt('Poner en operación con seguridad y capacitación.', 'Go live with security and training.'),
    scope: [lt('Instalación de infraestructura', 'Infrastructure installation'), lt('Configuración de agentes', 'Agent configuration'), lt('Migraciones autorizadas', 'Authorized migrations'), lt('Capacitación', 'Training'), lt('Pruebas de seguridad', 'Security testing')],
    deliverables: [lt('Sistema en producción', 'System in production'), lt('Manuales y capacitación', 'Manuals and training')],
    approval: [lt('Acta de entrega y aceptación', 'Delivery and acceptance record')],
  },
  {
    id: 5, weeks: 12, allowsPurchases: true,
    name: lt('Optimización y expansión', 'Optimization and expansion'),
    goal: lt('Mejorar con datos reales y crecer por etapas.', 'Improve with real data and grow in stages.'),
    scope: [lt('Nuevos agentes', 'New agents'), lt('Mejora de procesos', 'Process improvement'), lt('Monitoreo de resultados', 'Results monitoring'), lt('Analítica avanzada', 'Advanced analytics'), lt('Escalamiento a nuevas sucursales', 'Scaling to new branches')],
    deliverables: [lt('Reportes periódicos de resultados', 'Periodic results reports')],
    approval: [lt('Cada ampliación se cotiza y aprueba por separado', 'Each expansion is quoted and approved separately')],
  },
];
