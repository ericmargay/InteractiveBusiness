// Anonymization / minimization demo (section 12). Deterministic, local, regex-based — a
// didactic illustration, not the production anonymizer.
export interface RedactionResult {
  text: string;
  tokens: { token: string; original: string; kind: 'name' | 'phone' | 'email' | 'address' | 'id' }[];
  dropped: string[];
}

const LABELS = {
  es: { name: 'NOMBRE', phone: 'TELÉFONO', email: 'CORREO', address: 'DIRECCIÓN', id: 'IDENTIFICACIÓN' },
  en: { name: 'NAME', phone: 'PHONE', email: 'EMAIL', address: 'ADDRESS', id: 'ID' },
};

export function redact(input: string, opts: { anonymize: boolean; minimize: boolean; lang: 'es' | 'en' }): RedactionResult {
  const tokens: RedactionResult['tokens'] = [];
  const dropped: string[] = [];
  let text = input;

  if (opts.minimize) {
    // Keep only what a property search needs: drop sentences about contact details, credit, IDs.
    const sentences = text.split(/(?<=[.!?])\s+/);
    const sensitive = /(cel|tel[eé]fono|phone|whatsapp|correo|e-?mail|@|vivo en|i live|address|direcci[oó]n|cr[eé]dito|infonavit|fovissste|mortgage|loan|curp|rfc|ine|passport|pasaporte|salario|salary|ingreso)/i;
    const kept: string[] = [];
    for (const s of sentences) {
      if (sensitive.test(s)) dropped.push(s.trim());
      else kept.push(s);
    }
    text = kept.join(' ');
  }

  if (opts.anonymize) {
    const L = LABELS[opts.lang];
    const counters: Record<string, number> = {};
    const sub = (kind: RedactionResult['tokens'][number]['kind'], original: string) => {
      const existing = tokens.find((t) => t.original === original && t.kind === kind);
      if (existing) return existing.token;
      counters[kind] = (counters[kind] ?? 0) + 1;
      const token = `[${L[kind]}_${counters[kind]}]`;
      tokens.push({ token, original, kind });
      return token;
    };
    text = text.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, (m) => sub('email', m));
    text = text.replace(/\b[A-Z]{4}\d{6}[A-Z0-9]{6,8}\b/g, (m) => sub('id', m));
    text = text.replace(/(\+?\d[\d\s-]{7,}\d)/g, (m) => (m.replace(/\D/g, '').length >= 8 ? sub('phone', m.trim()) : m));
    text = text.replace(/\b((?:Calle|Av\.?|Avenida|Blvd\.?|Street|St\.)\s+[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ.]*(?:\s+[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ.]*)*\s+\d+[A-Za-z]?)/g, (m) => sub('address', m));
    text = text.replace(/\b(soy|me llamo|mi nombre es|I am|I'm|my name is)\s+((?:[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){0,3})/g, (_m, lead: string, name: string) => `${lead} ${sub('name', name)}`);
    // Repeat occurrences of detected names elsewhere in the text.
    for (const t of tokens.filter((x) => x.kind === 'name')) {
      const first = t.original.split(' ')[0];
      text = text.split(t.original).join(t.token);
      if (first.length > 2) text = text.replace(new RegExp(`\\b${first}\\b`, 'g'), t.token);
    }
  }
  return { text: text.trim(), tokens, dropped };
}

export const SAMPLE = {
  es: 'Hola, soy Mariana Robles Treviño. Busco un departamento de 2 recámaras en Colinas, presupuesto de 3.2 millones. Mi cel es 55 1234 5678 y mi correo es mariana.robles@correo-ficticio.mx. Vivo en Calle Los Pinos 128, cerca del parque. Tengo crédito Infonavit aprobado. ¿Pueden mostrarme opciones este sábado?',
  en: "Hi, I'm Mariana Robles Treviño. I'm looking for a 2-bedroom apartment in Colinas, budget 3.2 million. My phone is 55 1234 5678 and my email is mariana.robles@fake-mail.mx. I live at Calle Los Pinos 128, near the park. I have an approved mortgage. Can you show me options this Saturday?",
};
