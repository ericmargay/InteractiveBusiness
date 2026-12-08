// Deterministic script engine for the functional demo. No network, no AI calls:
// every step is generated from the scenario, the prospect inputs and the agent configuration.
import type { AgentId, Autonomy } from '@/config/agents';
import type { LText } from '@/config/types';
import { lt } from '@/config/types';
import { AMENITY_LABEL, INVENTORY, TYPE_LABEL, ZONES, matchProperties, type Amenity, type Property, type PropType, type ZoneId } from './inventory';

export type ScenarioId = 'new' | 'afterHours' | 'ghost' | 'multi' | 'human' | 'returning';
export const SCENARIOS: { id: ScenarioId; name: LText; detail: LText }[] = [
  { id: 'new', name: lt('Prospecto nuevo', 'New lead'), detail: lt('Flujo completo: atención, calificación, búsqueda, visita y traspaso al asesor.', 'Full flow: reply, qualification, search, viewing and advisor handoff.') },
  { id: 'afterHours', name: lt('Fuera de horario', 'After hours'), detail: lt('Escribe a las 23:40; queda todo listo para el asesor a primera hora.', 'Writes at 11:40 pm; everything is ready for the advisor first thing.') },
  { id: 'ghost', name: lt('Deja de responder', 'Stops replying'), detail: lt('Seguimiento día 1, 3 y 7 con límite de mensajes; luego queda en espera.', 'Follow-up on day 1, 3 and 7 with a message limit; then it is parked.') },
  { id: 'multi', name: lt('Varias propiedades', 'Several properties'), detail: lt('Compara opciones y agenda una ruta de visitas el mismo día.', 'Compares options and books a same-day viewing route.') },
  { id: 'human', name: lt('Requiere intervención humana', 'Needs a human'), detail: lt('Pregunta por apartado y devolución: se escala con autorización.', 'Asks about a deposit and refunds: escalated with authorization.') },
  { id: 'returning', name: lt('Regresa meses después', 'Returns months later'), detail: lt('El CRM lo reconoce y retoma el historial sin repetir preguntas.', 'The CRM recognizes them and resumes the history without repeating questions.') },
];

export interface DemoInputs {
  budget: number;
  zone: ZoneId | 'any';
  type: PropType;
  bedrooms: number;
  parking: number;
  pets: boolean;
  amenities: Amenity[];
  afterHours: boolean;
}

export const DEFAULT_INPUTS: DemoInputs = { budget: 3_000_000, zone: 'cedros', type: 'apartment', bedrooms: 2, parking: 1, pets: true, amenities: ['gym'], afterHours: false };

export type CrmField =
  | 'contact'
  | 'channel'
  | 'stage'
  | 'budget'
  | 'zone'
  | 'type'
  | 'requirements'
  | 'payment'
  | 'timeline'
  | 'score'
  | 'shortlist'
  | 'viewing'
  | 'advisor'
  | 'nextFollowUp'
  | 'tags'
  | 'history'
  | 'privacy';

export const CRM_FIELDS: { id: CrmField; label: LText }[] = [
  { id: 'contact', label: lt('Contacto', 'Contact') },
  { id: 'channel', label: lt('Canal', 'Channel') },
  { id: 'stage', label: lt('Etapa', 'Stage') },
  { id: 'history', label: lt('Historial', 'History') },
  { id: 'budget', label: lt('Presupuesto', 'Budget') },
  { id: 'zone', label: lt('Zona de interés', 'Zone of interest') },
  { id: 'type', label: lt('Tipo de inmueble', 'Property type') },
  { id: 'requirements', label: lt('Requisitos', 'Requirements') },
  { id: 'payment', label: lt('Forma de pago', 'Payment') },
  { id: 'timeline', label: lt('Plazo', 'Timeline') },
  { id: 'score', label: lt('Calificación', 'Lead score') },
  { id: 'shortlist', label: lt('Propiedades sugeridas', 'Suggested properties') },
  { id: 'viewing', label: lt('Visita', 'Viewing') },
  { id: 'advisor', label: lt('Asesor asignado', 'Assigned advisor') },
  { id: 'nextFollowUp', label: lt('Próximo seguimiento', 'Next follow-up') },
  { id: 'tags', label: lt('Etiquetas', 'Tags') },
  { id: 'privacy', label: lt('Aviso de privacidad', 'Privacy notice') },
];

export type Actor = AgentId | 'human' | 'system';
export type Badge = 'auth' | 'approved' | 'escalation' | 'handoff' | 'policy' | 'skipped';

interface StepBase {
  id: number;
  day: number;
  minute: number;
  /** Milliseconds before this step appears (at 1× speed). */
  delay: number;
}
export type Step =
  | (StepBase & { kind: 'in'; text: LText })
  | (StepBase & { kind: 'out'; actor: Actor; text: LText; cards?: Property[] })
  | (StepBase & { kind: 'agent'; actor: Actor; text: LText; tools?: string[]; badge?: Badge })
  | (StepBase & { kind: 'crm'; changes: { field: CrmField; value: LText }[] })
  | (StepBase & { kind: 'day'; text: LText });

export interface ScriptContext {
  company: string;
  enabled: (a: AgentId) => boolean;
  autonomy: (a: AgentId) => Autonomy;
  money: (n: number) => LText;
}

const PROSPECT = 'Ana R.';
const ADVISOR = 'Carla M.';

class Script {
  steps: Step[] = [];
  day = 0;
  minute: number;
  private n = 0;
  constructor(startMinute: number) {
    this.minute = startMinute;
  }
  private base(delay: number, advance: number) {
    this.minute += advance;
    return { id: this.n++, day: this.day, minute: this.minute, delay };
  }
  in(text: LText, advance = 1, delay = 1500) {
    this.steps.push({ ...this.base(delay, advance), kind: 'in', text });
  }
  out(actor: Actor, text: LText, cards?: Property[], delay = 1700) {
    this.steps.push({ ...this.base(delay, 0), kind: 'out', actor, text, cards });
  }
  agent(actor: Actor, text: LText, tools?: string[], badge?: Badge, delay = 900) {
    this.steps.push({ ...this.base(delay, 0), kind: 'agent', actor, text, tools, badge });
  }
  crm(changes: { field: CrmField; value: LText }[], delay = 700) {
    this.steps.push({ ...this.base(delay, 0), kind: 'crm', changes });
  }
  jump(days: number, minute: number, text: LText) {
    this.day += days;
    this.minute = minute;
    this.steps.push({ ...this.base(1300, 0), kind: 'day', text });
  }
}

const same = (s: string): LText => ({ es: s, en: s });
const join = (a: LText, sep: string, b: LText): LText => ({ es: `${a.es}${sep}${b.es}`, en: `${a.en}${sep}${b.en}` });

function requirementsText(i: DemoInputs): LText {
  const am = i.amenities.map((a) => AMENITY_LABEL[a]);
  const es = [`${i.bedrooms} rec.`, `${i.parking} est.`, i.pets ? 'mascota' : null, ...am.map((a) => a.es)].filter(Boolean).join(' · ');
  const en = [`${i.bedrooms} bd`, `${i.parking} parking`, i.pets ? 'pet' : null, ...am.map((a) => a.en)].filter(Boolean).join(' · ');
  return { es, en };
}

function zoneText(z: ZoneId | 'any'): LText {
  return z === 'any' ? lt('cualquier zona', 'any zone') : ZONES[z];
}

export function propertyLabel(p: Property): LText {
  return { es: `${p.id} · ${TYPE_LABEL[p.type].es} en ${ZONES[p.zone].es}`, en: `${p.id} · ${TYPE_LABEL[p.type].en} in ${ZONES[p.zone].en}` };
}

export function buildScript(scenario: ScenarioId, i: DemoInputs, ctx: ScriptContext): Step[] {
  const after = scenario === 'afterHours' || i.afterHours;
  const s = new Script(after ? 23 * 60 + 40 : 11 * 60 + 5);
  const m = ctx.money;
  const typeL = TYPE_LABEL[i.type];
  const typeLower: LText = { es: typeL.es.toLowerCase(), en: typeL.en.toLowerCase() };
  const zoneL = zoneText(i.zone);
  const company = ctx.company;
  const has = ctx.enabled;
  const returning = scenario === 'returning';
  const prevBudget = Math.round((i.budget * 0.83) / 50_000) * 50_000;
  const seen = returning ? INVENTORY.filter((p) => p.type === i.type && (i.zone === 'any' || p.zone === i.zone)).slice(0, 2).map((p) => p.id) : [];

  // ── 0. Existing CRM record (returning lead)
  if (returning) {
    s.crm(
      [
        { field: 'contact', value: same(`${PROSPECT} (sintético)`) },
        { field: 'channel', value: same('WhatsApp') },
        { field: 'stage', value: lt('Inactivo (hace 5 meses)', 'Inactive (5 months ago)') },
        { field: 'budget', value: m(prevBudget) },
        { field: 'zone', value: zoneL },
        { field: 'type', value: typeL },
        { field: 'history', value: lt(`2 visitas: ${seen.join(', ')}; no concretó`, `2 viewings: ${seen.join(', ')}; did not close`) },
        { field: 'privacy', value: lt('Aceptado (hace 5 meses)', 'Accepted (5 months ago)') },
      ],
      400,
    );
  }

  // ── 1. First message
  if (returning) {
    s.in(lt('Hola, ¿siguen teniendo departamentos? Ya estoy lista para comprar.', 'Hi, do you still have apartments? I’m ready to buy now.'), 0, 1200);
  } else {
    s.in(
      {
        es: `Hola, vi su anuncio. Busco ${typeLower.es} en ${zoneL.es}, mi presupuesto es de ${m(i.budget).es}.`,
        en: `Hi, I saw your ad. I’m looking for ${typeLower.en === 'apartment' ? 'an apartment' : 'a house'} in ${zoneL.en}, my budget is ${m(i.budget).en}.`,
      },
      0,
      1200,
    );
  }

  // ── 2. Reception
  s.agent(
    'reception',
    returning
      ? lt('Mensaje nuevo por WhatsApp. Consulta al CRM: contacto existente con historial.', 'New WhatsApp message. CRM lookup: existing contact with history.')
      : after
        ? lt('Mensaje nuevo fuera de horario (L–V 9:00–19:00). Consulta al CRM: sin registro previo.', 'New after-hours message (Mon–Fri 9–19). CRM lookup: no previous record.')
        : lt('Mensaje nuevo por WhatsApp. Consulta al CRM: sin registro previo.', 'New WhatsApp message. CRM lookup: no previous record.'),
    ['crm.search_contact', 'kb.business_hours'],
  );
  if (!returning) {
    s.crm([
      { field: 'contact', value: same(`${PROSPECT} (sintético)`) },
      { field: 'channel', value: same('WhatsApp') },
      { field: 'stage', value: lt('Nuevo', 'New') },
      { field: 'budget', value: m(i.budget) },
      { field: 'zone', value: zoneL },
      { field: 'type', value: typeL },
      { field: 'privacy', value: lt('Enviado', 'Sent') },
      ...(after ? [{ field: 'tags' as CrmField, value: lt('Fuera de horario', 'After hours') }] : []),
    ]);
  } else {
    s.crm([
      { field: 'stage', value: lt('Reactivado', 'Reactivated') },
      { field: 'tags', value: lt('Recurrente', 'Returning') },
    ]);
  }
  if (returning) {
    s.out(
      'reception',
      {
        es: `¡Hola de nuevo, Ana! Soy el asistente virtual de ${company}. La última vez buscabas ${typeLower.es} en ${zoneL.es} hasta ${m(prevBudget).es} y visitaste ${seen.join(' y ')}. ¿Siguen igual tus requisitos?`,
        en: `Hi again, Ana! I’m ${company}’s virtual assistant. Last time you were looking for ${typeLower.en === 'apartment' ? 'an apartment' : 'a house'} in ${zoneL.en} up to ${m(prevBudget).en} and you viewed ${seen.join(' and ')}. Are your requirements the same?`,
      },
      undefined,
      1900,
    );
    s.in(
      {
        es: `Cambió un poco: ahora mi presupuesto es de ${m(i.budget).es} y necesito ${i.bedrooms} recámaras.`,
        en: `A little: my budget is now ${m(i.budget).en} and I need ${i.bedrooms} bedrooms.`,
      },
      3,
    );
    s.agent('qualification', lt('Actualiza el perfil sin repetir preguntas ya respondidas.', 'Updates the profile without repeating answered questions.'), ['crm.update_lead']);
    s.crm([
      { field: 'budget', value: join(m(prevBudget), ' → ', m(i.budget)) },
      { field: 'requirements', value: requirementsText(i) },
      { field: 'score', value: lt('Alta (regresa con decisión)', 'High (returns ready to decide)') },
    ]);
  } else {
    s.out(
      'reception',
      after
        ? {
            es: `¡Hola! Soy el asistente virtual de ${company}. Nuestros asesores están fuera de horario, pero puedo ayudarte ahora y dejar todo listo para mañana a primera hora. ¿Cuántas recámaras necesitas? (Aviso de privacidad: enlace)`,
            en: `Hi! I’m ${company}’s virtual assistant. Our advisors are off now, but I can help you right away and have everything ready first thing tomorrow. How many bedrooms do you need? (Privacy notice: link)`,
          }
        : {
            es: `¡Hola! Soy el asistente virtual de ${company}. Con gusto te ayudo. ¿Cuántas recámaras necesitas y para cuántas personas? (Aviso de privacidad: enlace)`,
            en: `Hi! I’m ${company}’s virtual assistant. Happy to help. How many bedrooms do you need, and for how many people? (Privacy notice: link)`,
          },
    );
    // ── 3. Qualification
    s.in(
      {
        es: `Somos 3. Necesito ${i.bedrooms} recámaras y ${i.parking} estacionamiento${i.parking === 1 ? '' : 's'}${i.pets ? '. Tengo un perro' : ''}${i.amenities.length ? `. Me gustaría ${i.amenities.map((a) => AMENITY_LABEL[a].es.toLowerCase()).join(' y ')}` : ''}.`,
        en: `We’re 3. I need ${i.bedrooms} bedrooms and ${i.parking} parking spot${i.parking === 1 ? '' : 's'}${i.pets ? '. I have a dog' : ''}${i.amenities.length ? `. I’d like ${i.amenities.map((a) => AMENITY_LABEL[a].en.toLowerCase()).join(' and ')}` : ''}.`,
      },
      2,
    );
    if (has('qualification')) {
      s.agent('qualification', lt('Extrae requisitos del mensaje y pregunta forma de pago y plazo.', 'Extracts requirements from the message and asks about payment and timeline.'), ['qualify.extract', 'crm.update_lead']);
      s.crm([
        { field: 'requirements', value: requirementsText(i) },
        { field: 'stage', value: lt('Calificando', 'Qualifying') },
      ]);
      s.out('qualification', lt('Perfecto. ¿Cómo planeas pagar (contado, crédito bancario, Infonavit o Fovissste) y en qué plazo te gustaría mudarte?', 'Great. How do you plan to pay (cash, bank mortgage, Infonavit or Fovissste) and when would you like to move?'));
      s.in(lt('Crédito bancario, ya tengo preaprobación. Me gustaría mudarme en 2 o 3 meses.', 'Bank mortgage, I’m pre-approved. I’d like to move in 2 or 3 months.'), 2);
      s.agent('qualification', lt('Puntuación alta: preaprobación de crédito y plazo corto.', 'High score: mortgage pre-approval and short timeline.'), ['qualify.score']);
      s.crm([
        { field: 'payment', value: lt('Crédito bancario (preaprobado)', 'Bank mortgage (pre-approved)') },
        { field: 'timeline', value: lt('2–3 meses', '2–3 months') },
        { field: 'score', value: lt('Alta', 'High') },
        { field: 'stage', value: lt('Calificado', 'Qualified') },
      ]);
    } else {
      s.agent('qualification', lt('Agente de calificación no incluido en la configuración actual: el asesor completará el perfil.', 'Qualification agent not in the current configuration: the advisor will complete the profile.'), undefined, 'skipped');
    }
  }

  // ── Human-intervention branch
  if (scenario === 'human') {
    s.in(lt('¿Puedo apartarlo hoy con $20,000? Y si el crédito no sale, ¿me devuelven el apartado?', 'Can I put down a $20,000 deposit today? And if the mortgage falls through, do I get it back?'), 4);
    s.agent(
      'supervisor',
      lt('Detecta un compromiso financiero y legal (apartado y devolución). Sin importar el nivel de autonomía, requiere autorización humana.', 'Detects a financial and legal commitment (deposit and refund). Regardless of autonomy level, it requires human authorization.'),
      ['policy.check', 'handoff.request'],
      'escalation',
    );
    s.crm([
      { field: 'stage', value: lt('Requiere atención humana', 'Needs human attention') },
      { field: 'tags', value: lt('Apartado · condiciones de devolución', 'Deposit · refund terms') },
      { field: 'advisor', value: same(`${ADVISOR} (sintético)`) },
    ]);
    s.out('reception', lt('Esa decisión la confirma un asesor. Ya le pasé tu solicitud con todo el contexto; te escribe en menos de 30 minutos.', 'An advisor confirms that decision. I’ve passed your request on with full context; they’ll write within 30 minutes.'));
    s.agent('human', lt(`${ADVISOR} recibe el caso resumido: perfil, presupuesto, preaprobación y la pregunta exacta.`, `${ADVISOR} receives the summarized case: profile, budget, pre-approval and the exact question.`), undefined, 'handoff', 1400);
    s.out('human', lt('Hola Ana, soy Carla. Sí manejamos apartado; te explico las condiciones por escrito y lo revisamos juntas antes de firmar nada.', 'Hi Ana, I’m Carla. Yes, we handle deposits; I’ll explain the terms in writing and we’ll review them together before signing anything.'), undefined, 2200);
    s.agent('crm-manager', lt('Registra la conversación y quién tomó la decisión.', 'Logs the conversation and who made the decision.'), ['crm.log_conversation', 'audit.log']);
    s.crm([{ field: 'stage', value: lt('En atención del asesor', 'Handled by advisor') }]);
    return s.steps;
  }

  // ── 4. Matching
  const r = matchProperties({ budget: i.budget, zone: i.zone, type: i.type, bedrooms: i.bedrooms, parking: i.parking, pets: i.pets, amenities: i.amenities, exclude: seen }, 3);
  if (!has('matching')) {
    s.agent('matching', lt('Property Matching no incluido en la configuración actual: se asigna a un asesor para compartir opciones.', 'Property matching not in the current configuration: assigned to an advisor to share options.'), undefined, 'skipped');
    s.out('reception', lt('Gracias. Un asesor te compartirá opciones que cumplan con lo que buscas en el transcurso del día.', 'Thanks. An advisor will share options that meet your needs later today.'));
    s.crm([
      { field: 'advisor', value: same(`${ADVISOR} (sintético)`) },
      { field: 'stage', value: lt('Asignado a asesor', 'Assigned to advisor') },
    ]);
    s.agent('human', lt(`${ADVISOR} recibe el perfil completo para buscar opciones manualmente.`, `${ADVISOR} receives the full profile to search options manually.`), undefined, 'handoff', 1200);
    return s.steps;
  }
  s.agent(
    'matching',
    {
      es: `Consulta el inventario: ${r.candidates} coincidencias; elige ${r.results.length} por precio, zona y amenidades.${returning ? ` Excluye las ya visitadas (${seen.join(', ')}).` : ''}${r.relaxed ? ` ${r.relaxed.es}` : ''}`,
      en: `Queries inventory: ${r.candidates} matches; picks ${r.results.length} by price, zone and amenities.${returning ? ` Excludes already viewed (${seen.join(', ')}).` : ''}${r.relaxed ? ` ${r.relaxed.en}` : ''}`,
    },
    [`inventory.search(${i.type}, ≤${Math.round((i.budget * 1.05) / 1000)}k, ${i.zone}, ${i.bedrooms}+ rec${i.pets ? ', pets' : ''})`],
  );
  if (r.results.length === 0) {
    s.out('matching', lt('Por ahora no tenemos opciones que cumplan todo lo que buscas. Te aviso en cuanto entre una al inventario.', 'We currently have no options meeting all your criteria. I’ll let you know as soon as one comes in.'));
    s.crm([
      { field: 'stage', value: lt('En espera de inventario', 'Waiting for inventory') },
      { field: 'tags', value: lt('Alerta de inventario', 'Inventory alert') },
    ]);
    return s.steps;
  }
  s.crm([{ field: 'shortlist', value: same(r.results.map((p) => p.id).join(', ')) }]);
  s.out(
    'matching',
    r.relaxed
      ? lt(`Te comparto ${r.results.length} opciones. Para darte alternativas, ${r.relaxed.es.charAt(0).toLowerCase()}${r.relaxed.es.slice(1)}`, `Here are ${r.results.length} options. To give you alternatives, ${r.relaxed.en.charAt(0).toLowerCase()}${r.relaxed.en.slice(1)}`)
      : lt(`Te comparto ${r.results.length} opciones que cumplen lo que buscas:`, `Here are ${r.results.length} options that meet your needs:`),
    r.results,
    2000,
  );
  s.crm([{ field: 'stage', value: lt('Propuesta enviada', 'Shortlist sent') }]);

  // ── Ghosting branch
  if (scenario === 'ghost') {
    if (!has('followup')) {
      s.agent('followup', lt('Seguimiento automático no incluido: queda como tarea del asesor.', 'Automatic follow-up not included: left as an advisor task.'), undefined, 'skipped');
      s.crm([{ field: 'nextFollowUp', value: lt('Tarea manual del asesor', 'Manual advisor task') }]);
      return s.steps;
    }
    const prepared = ctx.autonomy('followup') <= 2;
    s.crm([{ field: 'nextFollowUp', value: lt('Mañana 10:00', 'Tomorrow 10:00') }]);
    s.jump(1, 10 * 60, lt('Día +1 · sin respuesta', 'Day +1 · no reply'));
    s.agent('followup', prepared ? lt('Prepara mensaje de seguimiento; el asesor lo aprueba (autonomía nivel 2).', 'Prepares a follow-up message; the advisor approves it (autonomy level 2).') : lt('Sin respuesta en 24 h: primer seguimiento (acción autorizada).', 'No reply in 24 h: first follow-up (authorized action).'), ['followup.sequence'], prepared ? 'auth' : undefined);
    if (prepared) s.agent('human', lt(`${ADVISOR} aprueba el mensaje.`, `${ADVISOR} approves the message.`), undefined, 'approved');
    s.out('followup', lt('Hola Ana, ¿pudiste ver las opciones? Si quieres, te propongo horarios para visitarlas esta semana.', 'Hi Ana, did you get a chance to look at the options? I can suggest viewing times this week if you like.'));
    s.crm([{ field: 'nextFollowUp', value: lt('Día +3', 'Day +3') }]);
    s.jump(2, 12 * 60, lt('Día +3 · sin respuesta', 'Day +3 · no reply'));
    const alt = INVENTORY.find(
      (p) =>
        p.type === i.type &&
        !r.results.some((x) => x.id === p.id) &&
        p.price <= i.budget * 1.05 &&
        p.price >= i.budget * 0.65 &&
        p.bedrooms >= i.bedrooms &&
        p.parking >= i.parking &&
        (!i.pets || p.pets),
    );
    s.agent('followup', lt('Segundo seguimiento con información nueva, no repetida.', 'Second follow-up with new information, not repeated.'), ['inventory.new_listings']);
    s.out(
      'followup',
      alt
        ? { es: `Entró una opción nueva que podría interesarte: ${propertyLabel(alt).es}, ${m(alt.price).es}. ¿Te comparto fotos?`, en: `A new option came in that could interest you: ${propertyLabel(alt).en}, ${m(alt.price).en}. Shall I share photos?` }
        : lt('Seguimos con opciones disponibles en tu presupuesto. ¿Te comparto más fotos?', 'We still have options within your budget. Shall I share more photos?'),
      alt ? [alt] : undefined,
    );
    s.jump(4, 11 * 60, lt('Día +7 · sin respuesta', 'Day +7 · no reply'));
    s.agent('followup', lt('Política aplicada: máximo 3 mensajes sin respuesta. Último mensaje con opción de baja; después deja de escribir.', 'Policy applied: at most 3 messages without a reply. Last message with an opt-out; then it stops writing.'), ['policy.contact_limit'], 'policy');
    s.out('followup', lt('Te dejo mis datos para cuando quieras retomar la búsqueda. Si prefieres que no te escribamos más, responde BAJA.', 'Here are my details for whenever you want to resume your search. If you’d rather we not write again, reply STOP.'));
    s.crm([
      { field: 'stage', value: lt('Inactivo (en espera)', 'Inactive (parked)') },
      { field: 'nextFollowUp', value: lt('Revisión en 30 días', 'Review in 30 days') },
      { field: 'tags', value: lt('Sin respuesta · 3 seguimientos', 'No reply · 3 follow-ups') },
    ]);
    s.agent('human', lt(`${ADVISOR} recibe un aviso: prospecto calificado sin respuesta, por si quiere llamar.`, `${ADVISOR} gets a notice: qualified lead not replying, in case she wants to call.`), undefined, 'handoff', 1200);
    return s.steps;
  }

  // ── 5. Prospect picks
  const multi = scenario === 'multi';
  const chosen = multi ? r.results.slice(0, Math.min(2, r.results.length)) : [r.results[Math.min(1, r.results.length - 1)]];
  s.in(
    multi
      ? { es: `Me interesan ${chosen.map((p) => p.id).join(' y ')}. ¿Cuál conviene más? ¿Puedo ver ambas el sábado?`, en: `I’m interested in ${chosen.map((p) => p.id).join(' and ')}. Which is better? Can I see both on Saturday?` }
      : { es: `Me interesa ${chosen[0].id}. ¿Puedo verla el sábado?`, en: `I’m interested in ${chosen[0].id}. Can I see it on Saturday?` },
    4,
  );
  if (multi) {
    s.agent('matching', lt('Prepara una comparación objetiva con datos del inventario (sin recomendar más allá de la información publicada).', 'Prepares an objective comparison from inventory data (no advice beyond published information).'), ['inventory.compare']);
    s.out(
      'matching',
      {
        es: chosen.map((p) => `• ${p.id}: ${m(p.price).es}, ${p.m2} m², ${p.bedrooms} rec., ${ZONES[p.zone].es}${p.amenities.length ? `, ${p.amenities.map((a) => AMENITY_LABEL[a].es.toLowerCase()).join(', ')}` : ''}`).join('\n') + `\nLa diferencia de precio por m² es de ${m(Math.abs(chosen[0].price / chosen[0].m2 - (chosen[1]?.price ?? chosen[0].price) / (chosen[1]?.m2 ?? chosen[0].m2))).es}. Un asesor te puede orientar en la visita.`,
        en: chosen.map((p) => `• ${p.id}: ${m(p.price).en}, ${p.m2} m², ${p.bedrooms} bd, ${ZONES[p.zone].en}${p.amenities.length ? `, ${p.amenities.map((a) => AMENITY_LABEL[a].en.toLowerCase()).join(', ')}` : ''}`).join('\n') + `\nThe price-per-m² difference is ${m(Math.abs(chosen[0].price / chosen[0].m2 - (chosen[1]?.price ?? chosen[0].price) / (chosen[1]?.m2 ?? chosen[0].m2))).en}. An advisor can guide you during the viewing.`,
      },
      undefined,
      2300,
    );
  }

  // ── 6. Scheduling
  const slot = multi ? lt('sábado 10:30 y 11:45 (ruta)', 'Saturday 10:30 and 11:45 (route)') : lt('sábado 10:30', 'Saturday 10:30');
  if (!has('scheduling')) {
    s.agent('scheduling', lt('Agenda inteligente no incluida: el asesor confirma el horario.', 'Smart scheduling not included: the advisor confirms the time.'), undefined, 'skipped');
    s.out('reception', lt('¡Claro! Un asesor te confirma el horario en breve.', 'Sure! An advisor will confirm the time shortly.'));
    s.crm([
      { field: 'advisor', value: same(`${ADVISOR} (sintético)`) },
      { field: 'stage', value: lt('Visita por confirmar', 'Viewing to be confirmed') },
    ]);
  } else {
    const needsApproval = after || ctx.autonomy('scheduling') <= 2;
    s.agent(
      'scheduling',
      multi
        ? lt('Consulta la agenda del asesor de la zona y el traslado entre propiedades: arma una ruta de dos visitas.', 'Checks the zone advisor’s calendar and travel time between properties: builds a two-viewing route.')
        : lt('Consulta la agenda del asesor de la zona: sábado 10:30 y 12:00 disponibles.', 'Checks the zone advisor’s calendar: Saturday 10:30 and 12:00 available.'),
      ['calendar.find_slots', 'crm.assign_advisor'],
    );
    if (needsApproval) {
      s.agent(
        'scheduling',
        after
          ? lt('Fuera de horario: deja la cita propuesta para que el asesor la confirme a primera hora.', 'After hours: leaves the proposed booking for the advisor to confirm first thing.')
          : lt('Autonomía nivel 2: prepara la cita y solicita aprobación del asesor.', 'Autonomy level 2: prepares the booking and asks the advisor to approve.'),
        ['calendar.hold_slot'],
        'auth',
      );
      s.out('scheduling', { es: `Te aparto tentativamente ${slot.es}. Un asesor lo confirma ${after ? 'mañana a primera hora' : 'en unos minutos'}.`, en: `I’m tentatively holding ${slot.en}. An advisor will confirm ${after ? 'first thing tomorrow' : 'in a few minutes'}.` });
      s.crm([
        { field: 'viewing', value: join(slot, ' · ', lt('por confirmar', 'to be confirmed')) },
        { field: 'advisor', value: same(`${ADVISOR} (sintético)`) },
      ]);
      if (after) s.jump(1, 9 * 60, lt('Día siguiente · 09:00', 'Next day · 09:00'));
      s.agent('human', lt(`${ADVISOR} revisa el resumen y aprueba la cita.`, `${ADVISOR} reviews the summary and approves the booking.`), ['calendar.confirm'], 'approved', 1400);
      s.out('scheduling', { es: `¡Confirmado! ${slot.es.charAt(0).toUpperCase()}${slot.es.slice(1)}. Te acompaña ${ADVISOR}; te envío la ubicación y un recordatorio un día antes.`, en: `Confirmed! ${slot.en}. ${ADVISOR} will meet you; I’ll send the location and a reminder the day before.` });
    } else {
      s.agent('scheduling', lt('Reserva la cita (acción previamente autorizada) y envía confirmación.', 'Books the viewing (pre-authorized action) and sends confirmation.'), ['calendar.book'], undefined);
      s.out('scheduling', { es: `¡Listo! ${slot.es.charAt(0).toUpperCase()}${slot.es.slice(1)}. Te acompaña ${ADVISOR}; te envío la ubicación y un recordatorio un día antes.`, en: `Done! ${slot.en}. ${ADVISOR} will meet you; I’ll send the location and a reminder the day before.` });
    }
    s.crm([
      { field: 'viewing', value: join(slot, ' · ', same(chosen.map((p) => p.id).join(' + '))) },
      { field: 'advisor', value: same(`${ADVISOR} (sintético)`) },
      { field: 'stage', value: lt('Visita agendada', 'Viewing booked') },
    ]);
  }

  // ── 7. CRM manager + advisor brief
  if (has('crm-manager')) {
    s.agent('crm-manager', lt('Registra la conversación completa, deduplica el contacto y genera un resumen para el asesor.', 'Logs the full conversation, deduplicates the contact and generates a summary for the advisor.'), ['crm.log_conversation', 'crm.summary']);
  } else {
    s.agent('reception', lt('Registra el prospecto y las notas en el CRM (integración básica).', 'Records the lead and notes in the CRM (basic integration).'), ['crm.create_note']);
  }
  s.agent(
    'human',
    {
      es: `${ADVISOR} recibe la ficha organizada: ${requirementsText(i).es}, ${m(i.budget).es}, crédito preaprobado, ${chosen.map((p) => p.id).join(' y ')}.`,
      en: `${ADVISOR} receives the organized brief: ${requirementsText(i).en}, ${m(i.budget).en}, pre-approved mortgage, ${chosen.map((p) => p.id).join(' and ')}.`,
    },
    undefined,
    'handoff',
    1300,
  );

  // ── 8. Follow-up
  if (has('followup')) {
    s.agent('followup', lt('Programa recordatorio el viernes 18:00 y seguimiento después de la visita.', 'Schedules a reminder Friday 18:00 and a follow-up after the viewing.'), ['followup.schedule']);
    s.crm([
      { field: 'nextFollowUp', value: lt('Viernes 18:00 (recordatorio)', 'Friday 18:00 (reminder)') },
      ...(returning ? [] : [{ field: 'tags' as CrmField, value: after ? lt('Fuera de horario · Alta prioridad', 'After hours · High priority') : lt('Alta prioridad', 'High priority') }]),
    ]);
    s.jump(after ? 2 : 3, 18 * 60, lt('Viernes · 18:00', 'Friday · 18:00'));
    s.out('followup', { es: `Hola Ana, te recuerdo tu visita mañana: ${slot.es}. ¿Sigue en pie?`, en: `Hi Ana, a reminder of your viewing tomorrow: ${slot.en}. Still on?` });
    s.in(lt('¡Sí, ahí nos vemos!', 'Yes, see you there!'), 6);
    s.crm([{ field: 'nextFollowUp', value: lt('Después de la visita (domingo)', 'After the viewing (Sunday)') }]);
  } else {
    s.agent('followup', lt('Seguimiento automático no incluido: el recordatorio queda como tarea del asesor.', 'Automatic follow-up not included: the reminder is an advisor task.'), undefined, 'skipped');
    s.crm([{ field: 'nextFollowUp', value: lt('Tarea manual del asesor', 'Manual advisor task') }]);
  }
  return s.steps;
}

export interface CrmSnapshot {
  values: Partial<Record<CrmField, LText>>;
  previous: Partial<Record<CrmField, LText>>;
  changed: Set<CrmField>;
  timeline: { stepId: number; day: number; minute: number; changes: { field: CrmField; value: LText }[] }[];
}

/** Fold CRM steps up to (and including) `pos - 1`. */
export function crmAt(steps: Step[], pos: number): CrmSnapshot {
  const values: Partial<Record<CrmField, LText>> = {};
  const previous: Partial<Record<CrmField, LText>> = {};
  let changed = new Set<CrmField>();
  const timeline: CrmSnapshot['timeline'] = [];
  for (let k = 0; k < pos && k < steps.length; k++) {
    const st = steps[k];
    if (st.kind !== 'crm') continue;
    changed = new Set();
    for (const c of st.changes) {
      if (values[c.field]) previous[c.field] = values[c.field];
      else delete previous[c.field];
      values[c.field] = c.value;
      changed.add(c.field);
    }
    timeline.push({ stepId: st.id, day: st.day, minute: st.minute, changes: st.changes });
  }
  return { values, previous, changed, timeline };
}

export function clock(minute: number) {
  const h = Math.floor(minute / 60) % 24;
  const mm = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
