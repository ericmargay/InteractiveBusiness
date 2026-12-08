// SYNTHETIC data for the real-estate intelligence demo. A fictitious city with invented zones,
// properties and metrics. Deterministic (seeded) so every presentation shows the same picture.
// Nothing here describes a real market, a real city or a real property.
import type { LText } from '@/config/types';
import { lt } from '@/config/types';

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type PropType = 'apartment' | 'house' | 'land' | 'retail';
export const PROP_TYPES: { id: PropType; label: LText }[] = [
  { id: 'apartment', label: lt('Departamento', 'Apartment') },
  { id: 'house', label: lt('Casa', 'House') },
  { id: 'land', label: lt('Terreno', 'Land') },
  { id: 'retail', label: lt('Local', 'Retail') },
];

export interface Zone {
  id: string;
  name: string;
  /** Polygon ring [lng, lat][] (closed). */
  ring: [number, number][];
  center: [number, number];
  pricePerM2: number;
  demandIndex: number; // 0–100
  appreciation: number; // synthetic annual fraction
}

export interface Property {
  id: string;
  zoneId: string;
  type: PropType;
  coord: [number, number];
  m2: number;
  price: number;
  pricePerM2: number;
  estimatedValue: number;
  daysOnMarket: number;
  bedrooms: number;
  rentEstimate: number;
  conversionProb: number;
}

// Fictitious city laid out on an arbitrary lng/lat canvas near (0, 0). No basemap is used.
const ZONE_SEEDS: { id: string; name: string; c: [number, number]; ppm2: number; demand: number; appr: number }[] = [
  { id: 'centro', name: 'Distrito Centro', c: [0.0, 0.0], ppm2: 48_000, demand: 82, appr: 0.071 },
  { id: 'colinas', name: 'Colinas', c: [0.036, 0.02], ppm2: 56_000, demand: 74, appr: 0.064 },
  { id: 'bosques', name: 'Bosques', c: [-0.034, 0.024], ppm2: 41_000, demand: 66, appr: 0.058 },
  { id: 'puerto', name: 'Puerto', c: [-0.04, -0.018], ppm2: 29_000, demand: 48, appr: 0.041 },
  { id: 'jardines', name: 'Jardines', c: [0.002, -0.034], ppm2: 33_000, demand: 71, appr: 0.067 },
  { id: 'arboleda', name: 'Arboleda', c: [0.04, -0.022], ppm2: 37_000, demand: 59, appr: 0.052 },
  { id: 'mirador', name: 'Mirador', c: [0.002, 0.04], ppm2: 52_000, demand: 63, appr: 0.06 },
  { id: 'ribera', name: 'Ribera', c: [0.074, 0.002], ppm2: 24_000, demand: 39, appr: 0.034 },
];

function blob(c: [number, number], r: number, rnd: () => number): [number, number][] {
  const n = 9;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const rr = r * (0.82 + rnd() * 0.3);
    pts.push([+(c[0] + Math.cos(ang) * rr).toFixed(5), +(c[1] + Math.sin(ang) * rr * 0.86).toFixed(5)]);
  }
  pts.push(pts[0]);
  return pts;
}

const rnd = mulberry32(20261208);

export const ZONES: Zone[] = ZONE_SEEDS.map((z) => ({
  id: z.id,
  name: z.name,
  ring: blob(z.c, z.id === 'ribera' ? 0.016 : 0.0185, rnd),
  center: z.c,
  pricePerM2: z.ppm2,
  demandIndex: z.demand,
  appreciation: z.appr,
}));

export const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z])) as Record<string, Zone>;

function pickType(r: number): PropType {
  if (r < 0.5) return 'apartment';
  if (r < 0.8) return 'house';
  if (r < 0.9) return 'land';
  return 'retail';
}

export const PROPERTIES: Property[] = (() => {
  const out: Property[] = [];
  let k = 1;
  for (const z of ZONES) {
    const count = 6 + Math.floor(rnd() * 4);
    for (let i = 0; i < count; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.sqrt(rnd()) * 0.0125;
      const type = pickType(rnd());
      const m2 = type === 'apartment' ? 55 + rnd() * 80 : type === 'house' ? 110 + rnd() * 160 : type === 'land' ? 180 + rnd() * 320 : 60 + rnd() * 120;
      const typeFactor = type === 'land' ? 0.45 : type === 'retail' ? 1.08 : type === 'house' ? 0.92 : 1;
      const fair = z.pricePerM2 * typeFactor * (0.92 + rnd() * 0.16);
      const listedPpm2 = fair * (0.86 + rnd() * 0.3); // some listed below / above estimated value
      const price = Math.round((listedPpm2 * m2) / 1000) * 1000;
      const estimatedValue = Math.round((fair * m2) / 1000) * 1000;
      const overpricing = listedPpm2 / fair - 1;
      const daysOnMarket = Math.max(4, Math.round(20 + (100 - z.demandIndex) * 1.6 + overpricing * 420 + rnd() * 45));
      out.push({
        id: `P-${String(k++).padStart(3, '0')}`,
        zoneId: z.id,
        type,
        coord: [+(z.center[0] + Math.cos(ang) * dist).toFixed(5), +(z.center[1] + Math.sin(ang) * dist * 0.86).toFixed(5)],
        m2: Math.round(m2),
        price,
        pricePerM2: Math.round(price / m2),
        estimatedValue,
        daysOnMarket,
        bedrooms: type === 'land' || type === 'retail' ? 0 : type === 'apartment' ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 3),
        rentEstimate: type === 'land' ? 0 : Math.round((estimatedValue * (0.0042 + rnd() * 0.0014)) / 100) * 100,
        conversionProb: Math.max(0.03, Math.min(0.9, 0.55 - overpricing * 1.6 + (z.demandIndex - 60) / 180 + (rnd() - 0.5) * 0.2)),
      });
    }
  }
  return out;
})();

/** Days-on-market buckets (ordinal) used by the map legend and the aging chart. */
export const DOM_BUCKETS: { max: number; label: LText; short: string; color: string }[] = [
  { max: 45, label: lt('< 45 días', '< 45 days'), short: '< 45 d', color: '#fbd0b5' },
  { max: 90, label: lt('45–90 días', '45–90 days'), short: '45–90 d', color: '#f7a072' },
  { max: 150, label: lt('90–150 días', '90–150 days'), short: '90–150 d', color: '#f47230' },
  { max: Infinity, label: lt('> 150 días (baja rotación)', '> 150 days (slow-moving)'), short: '> 150 d', color: '#b94a14' },
];
export const domBucket = (d: number) => DOM_BUCKETS.findIndex((b) => d < b.max);

/** Single-hue sequential ramp (blue, light → dark) for price/m² choropleth. */
export const PRICE_RAMP = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
export const PRICE_MIN = 22_000;
export const PRICE_MAX = 58_000;
export function priceColor(v: number) {
  const t = Math.max(0, Math.min(0.9999, (v - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)));
  return PRICE_RAMP[Math.floor(t * PRICE_RAMP.length)];
}

/** Synthetic demand index: 12 months of history + 6 months of forecast with an uncertainty band. */
export const DEMAND_SERIES = (() => {
  const r = mulberry32(77);
  const rows: { m: number; label: string; actual: number | null; forecast: number | null; band: [number, number] | null }[] = [];
  let v = 62;
  const months = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  for (let i = 0; i < 18; i++) {
    const season = Math.sin(((i % 12) / 12) * Math.PI * 2 - 0.6) * 6;
    v = v + 0.55 + (r() - 0.5) * 3;
    const val = +(v + season).toFixed(1);
    const label = `${months[i % 12]}${i >= 12 ? '′' : ''}`;
    if (i < 12) rows.push({ m: i + 1, label, actual: val, forecast: i === 11 ? val : null, band: i === 11 ? [val, val] : null });
    else {
      const spread = 2 + (i - 11) * 1.6;
      rows.push({ m: i + 1, label, actual: null, forecast: val, band: [+(val - spread).toFixed(1), +(val + spread).toFixed(1)] });
    }
  }
  return rows;
})();

/** Synthetic lead segments by predicted conversion probability. */
export const SCORING_SEGMENTS: { id: string; label: LText; leads: number; realized: number; color: string }[] = [
  { id: 'high', label: lt('Alta (> 60%)', 'High (> 60%)'), leads: 38, realized: 0.66, color: '#1757ac' },
  { id: 'mid', label: lt('Media (30–60%)', 'Medium (30–60%)'), leads: 96, realized: 0.41, color: '#2370cd' },
  { id: 'low', label: lt('Baja (10–30%)', 'Low (10–30%)'), leads: 181, realized: 0.17, color: '#6aabf1' },
  { id: 'vlow', label: lt('Muy baja (< 10%)', 'Very low (< 10%)'), leads: 185, realized: 0.04, color: '#84b9f3' },
];
