import type { LText } from './types';
import { lt } from './types';

export const DATA_CLASSES = ['public', 'internal', 'confidential', 'restricted'] as const;
export type DataClass = (typeof DATA_CLASSES)[number];
export type Permission = 'none' | 'read' | 'write' | 'share';
export const PERMISSIONS: Permission[] = ['none', 'read', 'write', 'share'];

export const DATA_CLASS_DEFS: Record<DataClass, { name: LText; examples: LText; external: LText }> = {
  public: { name: lt('Pública', 'Public'), examples: lt('Inventario publicado, precios de lista, horarios', 'Published listings, list prices, hours'), external: lt('Puede enviarse a modelos externos', 'Can be sent to external models') },
  internal: { name: lt('Interna', 'Internal'), examples: lt('Procesos, guiones, métricas agregadas', 'Processes, scripts, aggregated metrics'), external: lt('Con minimización', 'With minimization') },
  confidential: { name: lt('Confidencial', 'Confidential'), examples: lt('Datos de contacto de prospectos, historial de conversaciones', 'Lead contact data, conversation history'), external: lt('Solo anonimizada o procesada localmente', 'Only anonymized or processed locally') },
  restricted: { name: lt('Restringida', 'Restricted'), examples: lt('Identificaciones, datos financieros, contratos, escrituras', 'IDs, financial data, contracts, deeds'), external: lt('Nunca a modelos externos; acceso humano autorizado', 'Never to external models; authorized human access only') },
};

export type SecurityLevel = 'basic' | 'standard' | 'strict';

export interface ControlDef {
  id: string;
  name: LText;
  detail: LText;
  /** Lowest level that turns it on by default. */
  from: SecurityLevel;
}

export const CONTROLS: ControlDef[] = [
  { id: 'auth', from: 'basic', name: lt('Autenticación de usuarios', 'User authentication'), detail: lt('Acceso con usuario y contraseña robusta; 2FA en niveles superiores.', 'Login with strong passwords; 2FA at higher levels.') },
  { id: 'rbac', from: 'standard', name: lt('Permisos por rol', 'Role-based permissions'), detail: lt('Asesor, gerente, administrador: cada uno ve lo que necesita.', 'Advisor, manager, admin: each sees what they need.') },
  { id: 'agentAccess', from: 'basic', name: lt('Control de acceso de agentes', 'Agent access control'), detail: lt('Cada agente solo usa las herramientas y datos asignados.', 'Each agent only uses its assigned tools and data.') },
  { id: 'encryption', from: 'basic', name: lt('Cifrado', 'Encryption'), detail: lt('En tránsito (TLS) y en reposo para datos confidenciales.', 'In transit (TLS) and at rest for confidential data.') },
  { id: 'logging', from: 'basic', name: lt('Registro de actividades', 'Activity logging'), detail: lt('Cada acción de un agente queda registrada.', 'Every agent action is logged.') },
  { id: 'audit', from: 'standard', name: lt('Auditoría', 'Audit'), detail: lt('Revisión periódica de bitácoras y decisiones.', 'Periodic review of logs and decisions.') },
  { id: 'backups', from: 'basic', name: lt('Respaldos', 'Backups'), detail: lt('Automáticos, cifrados y probados.', 'Automatic, encrypted and tested.') },
  { id: 'recovery', from: 'standard', name: lt('Recuperación ante fallos', 'Disaster recovery'), detail: lt('Procedimiento documentado y tiempos objetivo de recuperación.', 'Documented procedure and recovery time objectives.') },
  { id: 'pii', from: 'basic', name: lt('Protección de datos personales', 'Personal data protection'), detail: lt('Aviso de privacidad y tratamiento conforme a la normativa mexicana aplicable (a revisar con el cliente).', 'Privacy notice and processing per applicable Mexican regulation (to be reviewed with the client).') },
  { id: 'isolation', from: 'standard', name: lt('Aislamiento de información', 'Data isolation'), detail: lt('Datos separados por cliente y por sucursal.', 'Data separated per client and per branch.') },
  { id: 'hitl', from: 'basic', name: lt('Supervisión humana', 'Human oversight'), detail: lt('Compromisos sensibles siempre requieren autorización.', 'Sensitive commitments always require authorization.') },
  { id: 'secrets', from: 'basic', name: lt('Gestión de credenciales', 'Credential management'), detail: lt('Llaves y contraseñas en un almacén seguro, nunca en el código.', 'Keys and passwords in a secure vault, never in code.') },
  { id: 'sandbox', from: 'standard', name: lt('Restricciones de ejecución', 'Execution restrictions'), detail: lt('Listas de acciones permitidas y límites por agente.', 'Allow-lists of actions and per-agent limits.') },
  { id: 'injection', from: 'standard', name: lt('Protección contra instrucciones maliciosas', 'Prompt-injection protection'), detail: lt('El contenido externo (mensajes, documentos, sitios) se trata como datos, nunca como órdenes.', 'External content (messages, documents, websites) is treated as data, never as commands.') },
  { id: 'continuity', from: 'strict', name: lt('Continuidad operativa', 'Business continuity'), detail: lt('Redundancia y modo degradado: si la IA falla, el prospecto llega al asesor.', 'Redundancy and degraded mode: if AI fails, the lead still reaches an advisor.') },
  { id: 'anonymize', from: 'standard', name: lt('Anonimización hacia modelos externos', 'Anonymization for external models'), detail: lt('Se reemplazan nombres, teléfonos y correos antes de enviar texto a un proveedor.', 'Names, phones and emails are replaced before sending text to a provider.') },
  { id: 'minimize', from: 'basic', name: lt('Minimización de datos', 'Data minimization'), detail: lt('Solo se envía lo indispensable para cada tarea.', 'Only what each task needs is sent.') },
  { id: 'sso', from: 'strict', name: lt('Inicio de sesión centralizado y 2FA', 'Single sign-on and 2FA'), detail: lt('Para equipos grandes o multisucursal.', 'For large or multi-branch teams.') },
];

export const LEVEL_ORDER: SecurityLevel[] = ['basic', 'standard', 'strict'];
export const LEVEL_LABEL: Record<SecurityLevel, LText> = {
  basic: lt('Básico', 'Basic'),
  standard: lt('Estándar', 'Standard'),
  strict: lt('Estricto', 'Strict'),
};
