import { describe, expect, it } from 'vitest';
import { redact, SAMPLE } from './redact';

describe('anonymization demo', () => {
  it('replaces name, phone, email and address with tokens', () => {
    const r = redact(SAMPLE.es, { anonymize: true, minimize: false, lang: 'es' });
    expect(r.text).not.toContain('Mariana');
    expect(r.text).not.toContain('55 1234 5678');
    expect(r.text).not.toContain('mariana.robles@correo-ficticio.mx');
    expect(r.text).not.toContain('Los Pinos 128');
    expect(r.tokens.map((t) => t.kind).sort()).toEqual(['address', 'email', 'name', 'phone']);
    expect(r.text).toContain('3.2 millones');
  });
  it('minimization drops contact and credit sentences', () => {
    const r = redact(SAMPLE.es, { anonymize: false, minimize: true, lang: 'es' });
    expect(r.text).not.toContain('Infonavit');
    expect(r.text).not.toContain('@');
    expect(r.text).toContain('2 recámaras');
    expect(r.dropped.length).toBeGreaterThanOrEqual(3);
  });
  it('english sample works too', () => {
    const r = redact(SAMPLE.en, { anonymize: true, minimize: true, lang: 'en' });
    expect(r.text).not.toContain('Mariana');
    expect(r.text).toContain('2-bedroom');
  });
  it('no controls → text unchanged', () => {
    expect(redact(SAMPLE.es, { anonymize: false, minimize: false, lang: 'es' }).text).toBe(SAMPLE.es);
  });
});
