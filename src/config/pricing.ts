// Zod-validated access to pricing.json. If the JSON is edited into an invalid shape the app
// fails loudly at startup (and `npm test` fails) instead of silently showing wrong numbers.
import { z } from 'zod';
import raw from './pricing.json';

const LTextSchema = z.object({ es: z.string(), en: z.string() });
export const VerificationStatus = z.enum(['verified', 'reference', 'estimate', 'unverified']);
export type VerificationStatus = z.infer<typeof VerificationStatus>;

export const PriceSourceSchema = z.object({
  url: z.string(),
  checkedAt: z.string().nullable(),
  status: VerificationStatus,
  note: z.string().optional(),
});
export type PriceSource = z.infer<typeof PriceSourceSchema>;

export const HardwareOptionSchema = z.object({
  id: z.string(),
  family: z.enum(['mac-mini', 'alternative']),
  label: z.string(),
  chip: z.string(),
  memoryGB: z.number().positive(),
  storageGB: z.number().positive(),
  units: z.number().int().positive(),
  priceMin: z.number().nonnegative(),
  priceMax: z.number().nonnegative(),
  listPrice: z.number().nonnegative().nullable(),
  avgPowerW: z.number().nonnegative(),
  use: LTextSchema,
  localModels: z.string(),
  source: PriceSourceSchema,
});
export type HardwareOption = z.infer<typeof HardwareOptionSchema>;

export const CloudCatalogItemSchema = z.object({
  id: z.string(),
  kind: z.enum(['app', 'db', 'gpu', 'api', 'storage', 'other']),
  label: LTextSchema,
  pricing: z.enum(['monthly', 'hourly']),
  currency: z.enum(['MXN', 'USD']),
  min: z.number().nonnegative(),
  max: z.number().nonnegative(),
  provider: z.string(),
  cpu: z.string(),
  ramGB: z.number().nullable(),
});
export type CloudCatalogItem = z.infer<typeof CloudCatalogItemSchema>;

export const ProviderSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['cloud', 'gpu', 'ai', 'hardware']),
  url: z.string().url(),
});

export const AiProfileSchema = z.object({
  id: z.string(),
  name: LTextSchema,
  inputPerM: z.number().nonnegative(),
  outputPerM: z.number().nonnegative(),
  share: z.number().min(0).max(1),
  isLocal: z.boolean(),
});
export type AiProfile = z.infer<typeof AiProfileSchema>;

export const PricingSchema = z.object({
  fx: z.object({ rate: z.number().positive(), date: z.string().nullable(), source: z.string(), isReal: z.boolean() }),
  hardware: z.array(HardwareOptionSchema).min(1),
  cloud: z.array(CloudCatalogItemSchema).min(1),
  providers: z.array(ProviderSchema),
  aiProfiles: z.array(AiProfileSchema).min(1),
  monthlyReference: z.array(z.object({ label: LTextSchema, min: z.number(), max: z.number(), note: LTextSchema })),
});

export const PRICING = PricingSchema.parse(raw);
