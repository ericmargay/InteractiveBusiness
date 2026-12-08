// Field registry for the client assessment (section 2). The UI, completeness indicator,
// exports and the financial engine all read field ids from here.
import type { LText } from './types';
import { lt } from './types';

export type FieldKind =
  | 'text'
  | 'integer'
  | 'number'
  | 'percent'
  | 'currency'
  | 'minutes'
  | 'hours'
  | 'days'
  | 'select'
  | 'multi'
  | 'tri'
  | 'channelMix';

export type FieldGroup = 'general' | 'commercial' | 'operational' | 'technology';

export interface FieldOption {
  value: string;
  label: LText;
}

export interface FieldDef {
  id: string;
  group: FieldGroup;
  kind: FieldKind;
  label: LText;
  help?: LText;
  /** Critical fields feed financial results; they are listed when pending. */
  critical?: boolean;
  options?: FieldOption[];
  min?: number;
  max?: number;
  step?: number;
  /** Used by the ROI/funnel engine. */
  usedBy?: ('funnel' | 'roi' | 'ai' | 'infra' | 'savings')[];
}

export const GROUPS: { id: FieldGroup; label: LText }[] = [
  { id: 'general', label: lt('Información general', 'General information') },
  { id: 'commercial', label: lt('Información comercial', 'Sales information') },
  { id: 'operational', label: lt('Información operativa', 'Operational information') },
  { id: 'technology', label: lt('Información tecnológica', 'Technology information') },
];

export const CHANNELS: FieldOption[] = [
  { value: 'whatsapp', label: lt('WhatsApp', 'WhatsApp') },
  { value: 'web', label: lt('Sitio web', 'Website') },
  { value: 'portals', label: lt('Portales inmobiliarios', 'Property portals') },
  { value: 'facebook', label: lt('Facebook', 'Facebook') },
  { value: 'instagram', label: lt('Instagram', 'Instagram') },
  { value: 'email', label: lt('Correo electrónico', 'Email') },
  { value: 'phone', label: lt('Teléfono', 'Phone') },
  { value: 'referrals', label: lt('Referidos', 'Referrals') },
  { value: 'walkin', label: lt('Visita a oficina', 'Walk-in') },
];

const opts = (pairs: [string, string, string][]): FieldOption[] => pairs.map(([value, es, en]) => ({ value, label: lt(es, en) }));

export const FIELDS: FieldDef[] = [
  // General
  { id: 'companyName', group: 'general', kind: 'text', label: lt('Nombre de la inmobiliaria', 'Agency name'), critical: true },
  { id: 'branches', group: 'general', kind: 'integer', label: lt('Número de sucursales', 'Number of branches'), min: 0 },
  { id: 'employees', group: 'general', kind: 'integer', label: lt('Número de empleados', 'Number of employees'), min: 0, usedBy: ['infra'] },
  { id: 'advisors', group: 'general', kind: 'integer', label: lt('Asesores comerciales', 'Sales advisors'), min: 0, critical: true },
  { id: 'regions', group: 'general', kind: 'text', label: lt('Regiones donde opera', 'Regions served') },
  { id: 'propertyTypes', group: 'general', kind: 'multi', label: lt('Tipo de propiedades', 'Property types'),
    options: opts([['apartments', 'Departamentos', 'Apartments'], ['houses', 'Casas', 'Houses'], ['land', 'Terrenos', 'Land'], ['commercial', 'Locales comerciales', 'Retail'], ['offices', 'Oficinas', 'Offices'], ['industrial', 'Naves industriales', 'Industrial'], ['luxury', 'Residencial de lujo', 'Luxury residential']]) },
  { id: 'operationType', group: 'general', kind: 'multi', label: lt('Tipo de operación', 'Operation type'),
    options: opts([['sale', 'Venta', 'Sale'], ['rent', 'Renta', 'Rental'], ['management', 'Administración', 'Property management']]) },
  { id: 'businessHours', group: 'general', kind: 'text', label: lt('Horario de atención', 'Business hours') },
  { id: 'languages', group: 'general', kind: 'multi', label: lt('Idiomas requeridos', 'Required languages'),
    options: opts([['es', 'Español', 'Spanish'], ['en', 'Inglés', 'English'], ['other', 'Otro', 'Other']]) },

  // Commercial
  { id: 'monthlyLeads', group: 'commercial', kind: 'integer', label: lt('Prospectos recibidos al mes', 'Leads received per month'), critical: true, min: 0, usedBy: ['funnel', 'roi', 'ai', 'infra'] },
  { id: 'leadsByChannel', group: 'commercial', kind: 'channelMix', label: lt('Prospectos por canal', 'Leads by channel'), help: lt('Participación de cada canal (debe sumar 100%).', 'Share of each channel (must add up to 100%).') },
  { id: 'firstResponseMinutes', group: 'commercial', kind: 'minutes', label: lt('Tiempo promedio de primera respuesta', 'Average first-response time'), critical: true, min: 0 },
  { id: 'contactedRate', group: 'commercial', kind: 'percent', label: lt('Prospectos contactados', 'Leads contacted'), help: lt('% de los prospectos recibidos.', '% of leads received.'), usedBy: ['funnel'] },
  { id: 'qualifiedRate', group: 'commercial', kind: 'percent', label: lt('Prospectos calificados', 'Leads qualified'), help: lt('% de los contactados.', '% of contacted.'), usedBy: ['funnel'] },
  { id: 'scheduledRate', group: 'commercial', kind: 'percent', label: lt('Agendan visita', 'Book a viewing'), help: lt('% de los calificados.', '% of qualified.'), usedBy: ['funnel'] },
  { id: 'visitedRate', group: 'commercial', kind: 'percent', label: lt('Visitas realizadas', 'Viewings completed'), help: lt('% de las visitas agendadas.', '% of booked viewings.'), usedBy: ['funnel'] },
  { id: 'closeRate', group: 'commercial', kind: 'percent', label: lt('Cierre tras visita', 'Close after viewing'), help: lt('% de las visitas realizadas que cierran.', '% of completed viewings that close.'), usedBy: ['funnel'] },
  { id: 'leadToSaleRate', group: 'commercial', kind: 'percent', label: lt('Conversión de prospectos a ventas', 'Lead-to-sale conversion'), critical: true, help: lt('Conversión global, de prospecto a operación cerrada.', 'Overall conversion, from lead to closed deal.'), step: 0.1, usedBy: ['roi'] },
  { id: 'monthlySales', group: 'commercial', kind: 'number', label: lt('Ventas mensuales', 'Monthly sales'), min: 0, usedBy: ['roi'] },
  { id: 'monthlyRentals', group: 'commercial', kind: 'number', label: lt('Rentas mensuales', 'Monthly rentals'), min: 0 },
  { id: 'avgPrice', group: 'commercial', kind: 'currency', label: lt('Precio promedio de los inmuebles', 'Average property price'), critical: true, min: 0, usedBy: ['roi'] },
  { id: 'commissionPct', group: 'commercial', kind: 'percent', label: lt('Comisión promedio por operación', 'Average commission per deal'), critical: true, help: lt('En México suele oscilar entre 4% y 6% en compraventa.', 'In Mexico it usually ranges from 4% to 6% on sales.'), step: 0.1, usedBy: ['roi'] },
  { id: 'contributionMarginPct', group: 'commercial', kind: 'percent', label: lt('Margen de contribución sobre la comisión', 'Contribution margin on commission'), critical: true, help: lt('Lo que conserva la inmobiliaria después de pagar asesores, publicidad y costos variables.', 'What the agency keeps after paying advisors, advertising and variable costs.'), usedBy: ['roi'] },
  { id: 'salesCycleDays', group: 'commercial', kind: 'days', label: lt('Duración del ciclo de venta', 'Sales cycle length'), min: 0, usedBy: ['roi'] },
  { id: 'abandonedLeadsPct', group: 'commercial', kind: 'percent', label: lt('Prospectos sin seguimiento', 'Leads without follow-up'), help: lt('% de prospectos abandonados o sin seguimiento.', '% of leads abandoned or not followed up.') },

  // Operational
  { id: 'adminHoursMonthly', group: 'operational', kind: 'hours', label: lt('Horas administrativas al mes (equipo)', 'Admin hours per month (team)'), min: 0, usedBy: ['savings'] },
  { id: 'followupHoursMonthly', group: 'operational', kind: 'hours', label: lt('Horas de seguimiento comercial al mes', 'Sales follow-up hours per month'), min: 0, usedBy: ['savings'] },
  { id: 'hourlyCost', group: 'operational', kind: 'currency', label: lt('Costo promedio por hora de trabajo', 'Average hourly labor cost'), min: 0, usedBy: ['savings'] },
  { id: 'toolsMonthlyCost', group: 'operational', kind: 'currency', label: lt('Costo mensual de herramientas actuales', 'Monthly cost of current tools'), min: 0 },
  { id: 'adBudgetMonthly', group: 'operational', kind: 'currency', label: lt('Presupuesto publicitario mensual', 'Monthly ad budget'), min: 0 },
  { id: 'cac', group: 'operational', kind: 'currency', label: lt('Costo de adquisición por cliente', 'Customer acquisition cost'), min: 0 },
  { id: 'automatableProcesses', group: 'operational', kind: 'multi', label: lt('Procesos susceptibles de automatización', 'Processes that could be automated'),
    options: opts([['data-entry', 'Captura de datos', 'Data entry'], ['replies', 'Respuestas repetitivas', 'Repetitive replies'], ['followup', 'Seguimiento', 'Follow-up'], ['search', 'Búsqueda de propiedades', 'Property search'], ['reports', 'Reportes', 'Reports'], ['scheduling', 'Coordinación de citas', 'Scheduling'], ['documents', 'Clasificación de documentos', 'Document sorting'], ['crm', 'Actualización de CRM', 'CRM updates']]) },

  // Technology
  { id: 'crmName', group: 'technology', kind: 'text', label: lt('CRM utilizado', 'CRM in use'), critical: true },
  { id: 'crmApi', group: 'technology', kind: 'tri', label: lt('¿El CRM tiene API?', 'Does the CRM have an API?'), critical: true },
  { id: 'crmWebhooks', group: 'technology', kind: 'tri', label: lt('¿El CRM tiene webhooks?', 'Does the CRM have webhooks?') },
  { id: 'channels', group: 'technology', kind: 'multi', label: lt('Canales de comunicación utilizados', 'Communication channels in use'), options: CHANNELS },
  { id: 'storageSystems', group: 'technology', kind: 'multi', label: lt('Sistemas de almacenamiento', 'Storage systems'),
    options: opts([['gdrive', 'Google Drive', 'Google Drive'], ['onedrive', 'OneDrive / SharePoint', 'OneDrive / SharePoint'], ['dropbox', 'Dropbox', 'Dropbox'], ['local', 'Servidor local', 'Local server'], ['paper', 'Papel', 'Paper']]) },
  { id: 'hasDatabases', group: 'technology', kind: 'tri', label: lt('¿Existen bases de datos propias?', 'Are there in-house databases?') },
  { id: 'currentInfra', group: 'technology', kind: 'text', label: lt('Infraestructura tecnológica actual', 'Current IT infrastructure') },
  { id: 'privacyLevel', group: 'technology', kind: 'select', label: lt('Requerimientos de privacidad', 'Privacy requirements'),
    options: opts([['standard', 'Estándar', 'Standard'], ['high', 'Altos', 'High'], ['strict', 'Estrictos (datos sensibles)', 'Strict (sensitive data)']]) },
  { id: 'afterHours', group: 'technology', kind: 'tri', label: lt('¿Necesita operación fuera de horario?', 'Is after-hours operation needed?') },
  { id: 'infraPreference', group: 'technology', kind: 'select', label: lt('Preferencia de infraestructura', 'Infrastructure preference'),
    options: opts([['local', 'Local', 'Local'], ['cloud', 'Nube', 'Cloud'], ['hybrid', 'Híbrida', 'Hybrid'], ['undecided', 'Sin definir', 'Undecided']]) },
];

export const FIELD_BY_ID = Object.fromEntries(FIELDS.map((f) => [f.id, f])) as Record<string, FieldDef>;
export const CRITICAL_FIELDS = FIELDS.filter((f) => f.critical).map((f) => f.id);
