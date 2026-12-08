import { describe, expect, it } from 'vitest';
import type { AgentId, Autonomy } from '@/config/agents';
import { matchProperties } from './inventory';
import { DEFAULT_INPUTS, SCENARIOS, buildScript, crmAt, type ScriptContext } from './script';

const money = (n: number) => ({ es: `$${n}`, en: `$${n}` });
const ctx = (over: Partial<ScriptContext> = {}): ScriptContext => ({
  company: 'Demo',
  enabled: () => true,
  autonomy: () => 3 as Autonomy,
  money,
  ...over,
});

describe('demo script engine (deterministic, synthetic)', () => {
  it('every scenario produces a non-empty, deterministic script with unique ids', () => {
    for (const sc of SCENARIOS) {
      const a = buildScript(sc.id, DEFAULT_INPUTS, ctx());
      const b = buildScript(sc.id, DEFAULT_INPUTS, ctx());
      expect(a.length).toBeGreaterThan(5);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      expect(new Set(a.map((s) => s.id)).size).toBe(a.length);
    }
  });

  it('human-intervention scenario escalates and a person answers the commitment', () => {
    const steps = buildScript('human', DEFAULT_INPUTS, ctx());
    expect(steps.some((s) => s.kind === 'agent' && s.badge === 'escalation')).toBe(true);
    expect(steps.some((s) => s.kind === 'out' && s.actor === 'human')).toBe(true);
  });

  it('ghosting scenario stops after three follow-ups (contact policy)', () => {
    const steps = buildScript('ghost', DEFAULT_INPUTS, ctx());
    const followups = steps.filter((s) => s.kind === 'out' && s.actor === 'followup');
    expect(followups.length).toBe(3);
    expect(steps.some((s) => s.kind === 'agent' && s.badge === 'policy')).toBe(true);
    // Any property suggested during follow-up still meets the lead's hard requirements.
    for (const s of steps) if (s.kind === 'out' && s.cards) for (const p of s.cards) expect(p.pets).toBe(true);
  });

  it('returning lead: CRM history comes first and already-viewed properties are excluded', () => {
    const steps = buildScript('returning', DEFAULT_INPUTS, ctx());
    expect(steps[0].kind).toBe('crm');
    const history = crmAt(steps, 1).values.history!.es;
    const seen = history.match(/DEMO-\d\d/g) ?? [];
    expect(seen.length).toBeGreaterThan(0);
    const cards = steps.flatMap((s) => (s.kind === 'out' && s.cards ? s.cards.map((c) => c.id) : []));
    for (const id of seen) expect(cards).not.toContain(id);
  });

  it('reflecting the proposal: a missing agent becomes a human handoff', () => {
    const enabled = new Set<AgentId>(['reception', 'qualification']);
    const steps = buildScript('new', DEFAULT_INPUTS, ctx({ enabled: (a) => enabled.has(a) }));
    expect(steps.some((s) => s.kind === 'agent' && s.actor === 'matching' && s.badge === 'skipped')).toBe(true);
    expect(steps.some((s) => s.kind === 'out' && s.cards)).toBe(false);
  });

  it('autonomy level 2 on scheduling asks for human approval', () => {
    const steps = buildScript('new', DEFAULT_INPUTS, ctx({ autonomy: (a) => (a === 'scheduling' ? 2 : 3) as Autonomy }));
    expect(steps.some((s) => s.kind === 'agent' && s.actor === 'scheduling' && s.badge === 'auth')).toBe(true);
    expect(steps.some((s) => s.kind === 'agent' && s.actor === 'human' && s.badge === 'approved')).toBe(true);
  });
});

describe('synthetic inventory matching', () => {
  it('respects type, bedrooms, pets and the budget ceiling', () => {
    const r = matchProperties({ budget: 3_000_000, zone: 'cedros', type: 'apartment', bedrooms: 2, parking: 1, pets: true, amenities: [] });
    expect(r.results.length).toBeGreaterThan(0);
    for (const p of r.results) {
      expect(p.type).toBe('apartment');
      expect(p.bedrooms).toBeGreaterThanOrEqual(2);
      expect(p.pets).toBe(true);
      expect(p.price).toBeLessThanOrEqual(3_000_000 * 1.15);
    }
  });

  it('relaxes the search progressively and says what was relaxed', () => {
    const r = matchProperties({ budget: 3_000_000, zone: 'mirador', type: 'house', bedrooms: 3, parking: 2, pets: true, amenities: ['pool'] });
    expect(r.results.length).toBeGreaterThan(0);
    expect(r.relaxed).not.toBeNull();
  });
});
