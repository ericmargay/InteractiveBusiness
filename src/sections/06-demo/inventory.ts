// SYNTHETIC inventory for the demo. Fictitious zones and properties — not real listings.
import type { LText } from '@/config/types';
import { lt } from '@/config/types';

export type ZoneId = 'aurora' | 'cedros' | 'mirador' | 'ribera' | 'alameda' | 'puerto';
export type PropType = 'apartment' | 'house';
export type Amenity = 'gym' | 'roof' | 'security' | 'pool';

export const ZONES: Record<ZoneId, LText> = {
  aurora: lt('Aurora', 'Aurora'),
  cedros: lt('Los Cedros', 'Los Cedros'),
  mirador: lt('Mirador', 'Mirador'),
  ribera: lt('La Ribera', 'La Ribera'),
  alameda: lt('Alameda Norte', 'Alameda Norte'),
  puerto: lt('Puerto Azul', 'Puerto Azul'),
};
export const ZONE_IDS = Object.keys(ZONES) as ZoneId[];

/** Neighbouring zones (used when the search has to be widened). */
export const NEAR: Record<ZoneId, ZoneId[]> = {
  aurora: ['cedros', 'alameda'],
  cedros: ['aurora', 'mirador'],
  mirador: ['cedros', 'ribera'],
  ribera: ['mirador', 'puerto'],
  alameda: ['aurora', 'puerto'],
  puerto: ['ribera', 'alameda'],
};

export const TYPE_LABEL: Record<PropType, LText> = {
  apartment: lt('Departamento', 'Apartment'),
  house: lt('Casa', 'House'),
};

export const AMENITY_LABEL: Record<Amenity, LText> = {
  gym: lt('Gimnasio', 'Gym'),
  roof: lt('Roof garden', 'Roof garden'),
  security: lt('Seguridad 24 h', '24 h security'),
  pool: lt('Alberca', 'Pool'),
};

export interface Property {
  id: string;
  zone: ZoneId;
  type: PropType;
  price: number;
  m2: number;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  pets: boolean;
  amenities: Amenity[];
  /** Hue for the generated thumbnail. */
  hue: number;
}

const P = (n: number, zone: ZoneId, type: PropType, price: number, m2: number, bedrooms: number, bathrooms: number, parking: number, pets: boolean, amenities: Amenity[]): Property => ({
  id: `DEMO-${String(n).padStart(2, '0')}`,
  zone,
  type,
  price,
  m2,
  bedrooms,
  bathrooms,
  parking,
  pets,
  amenities,
  hue: (n * 47) % 360,
});

export const INVENTORY: Property[] = [
  P(1, 'aurora', 'apartment', 2_450_000, 68, 2, 1, 1, true, ['security']),
  P(2, 'aurora', 'apartment', 2_980_000, 82, 2, 2, 1, true, ['gym', 'security']),
  P(3, 'aurora', 'house', 3_650_000, 140, 3, 2.5, 2, true, ['security']),
  P(4, 'aurora', 'apartment', 3_200_000, 90, 3, 2, 1, false, ['gym', 'roof']),
  P(5, 'cedros', 'apartment', 2_750_000, 75, 2, 2, 1, false, ['roof']),
  P(6, 'cedros', 'house', 2_890_000, 120, 3, 2, 2, true, []),
  P(7, 'cedros', 'apartment', 3_050_000, 86, 2, 2, 1, true, ['gym', 'roof', 'security']),
  P(8, 'cedros', 'house', 4_400_000, 180, 4, 3, 2, true, ['security', 'pool']),
  P(9, 'mirador', 'apartment', 3_400_000, 95, 2, 2, 2, true, ['gym', 'pool', 'security']),
  P(10, 'mirador', 'apartment', 2_600_000, 70, 2, 1, 1, false, ['security']),
  P(11, 'mirador', 'house', 5_200_000, 210, 4, 3.5, 3, true, ['pool', 'security']),
  P(12, 'mirador', 'apartment', 1_950_000, 58, 1, 1, 1, true, []),
  P(13, 'ribera', 'apartment', 2_850_000, 80, 2, 2, 1, true, ['pool']),
  P(14, 'ribera', 'house', 3_100_000, 135, 3, 2, 2, true, ['security']),
  P(15, 'ribera', 'apartment', 3_900_000, 110, 3, 2, 2, false, ['gym', 'pool', 'roof']),
  P(16, 'ribera', 'apartment', 2_300_000, 64, 1, 1, 1, true, ['roof']),
  P(17, 'alameda', 'apartment', 2_200_000, 66, 2, 1, 1, true, []),
  P(18, 'alameda', 'house', 2_950_000, 128, 3, 2, 2, true, ['security']),
  P(19, 'alameda', 'apartment', 3_350_000, 92, 2, 2, 1, true, ['gym', 'security']),
  P(20, 'alameda', 'house', 6_100_000, 260, 4, 4, 3, true, ['pool', 'security']),
  P(21, 'puerto', 'apartment', 3_150_000, 88, 2, 2, 1, true, ['pool', 'gym']),
  P(22, 'puerto', 'apartment', 2_700_000, 78, 2, 2, 1, false, ['pool']),
  P(23, 'puerto', 'house', 3_800_000, 165, 3, 3, 2, true, ['pool', 'security']),
  P(24, 'puerto', 'apartment', 4_600_000, 120, 3, 2.5, 2, true, ['gym', 'pool', 'roof', 'security']),
];

export interface Criteria {
  budget: number;
  zone: ZoneId | 'any';
  type: PropType;
  bedrooms: number;
  parking: number;
  pets: boolean;
  amenities: Amenity[];
  exclude?: string[];
}

export interface MatchResult {
  results: Property[];
  candidates: number;
  /** What had to be relaxed to find enough options (null = nothing). */
  relaxed: LText | null;
}

function score(p: Property, c: Criteria) {
  let s = 100 - (Math.abs(p.price - c.budget) / c.budget) * 60;
  s += p.amenities.filter((a) => c.amenities.includes(a)).length * 6;
  if (c.zone !== 'any' && p.zone === c.zone) s += 18;
  else if (c.zone !== 'any' && NEAR[c.zone].includes(p.zone)) s += 6;
  return s;
}

/** Deterministic inventory search with progressive relaxation. */
export function matchProperties(c: Criteria, want = 3): MatchResult {
  const base = INVENTORY.filter((p) => !c.exclude?.includes(p.id) && p.type === c.type);
  const pass = (maxFactor: number, zones: 'exact' | 'near' | 'any', strictAmenities: boolean) =>
    base.filter((p) => {
      if (p.price > c.budget * maxFactor || p.price < c.budget * 0.65) return false;
      if (p.bedrooms < c.bedrooms || p.parking < c.parking) return false;
      if (c.pets && !p.pets) return false;
      if (strictAmenities && c.amenities.length && !c.amenities.every((a) => p.amenities.includes(a))) return false;
      if (c.zone !== 'any') {
        if (zones === 'exact' && p.zone !== c.zone) return false;
        if (zones === 'near' && p.zone !== c.zone && !NEAR[c.zone].includes(p.zone)) return false;
      }
      return true;
    });
  const tries: { f: number; z: 'exact' | 'near' | 'any'; a: boolean; note: LText | null }[] = [
    { f: 1.05, z: 'exact', a: true, note: null },
    { f: 1.05, z: 'exact', a: false, note: lt('Se flexibilizaron las amenidades deseadas.', 'Desired amenities were relaxed.') },
    { f: 1.05, z: 'near', a: false, note: lt('Se incluyeron zonas cercanas.', 'Nearby zones were included.') },
    { f: 1.15, z: 'near', a: false, note: lt('Se incluyeron zonas cercanas y hasta 15% sobre el presupuesto.', 'Nearby zones and up to 15% over budget were included.') },
    { f: 1.15, z: 'any', a: false, note: lt('Se amplió a todas las zonas y hasta 15% sobre el presupuesto.', 'Widened to all zones and up to 15% over budget.') },
  ];
  for (const tr of tries) {
    const r = pass(tr.f, tr.z, tr.a);
    if (r.length >= Math.min(2, want) || tr === tries[tries.length - 1]) {
      const sorted = [...r].sort((a, b) => score(b, c) - score(a, c));
      return { results: sorted.slice(0, want), candidates: r.length, relaxed: tr.note };
    }
  }
  return { results: [], candidates: 0, relaxed: null };
}
