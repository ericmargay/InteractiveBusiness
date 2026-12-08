import { AlertTriangle, Info } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Segmented } from '@/components/ui/segmented';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Detail } from '@/components/common/Layout';
import { FieldRow } from '@/components/common/Fields';
import { ROLE } from '@/components/charts/theme';
import type { ArchId, ArchResult } from '@/engine/comparison';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useMutate, useSession } from '@/state/hooks';
import type { ArchConfig } from '@/state/schema';

export const ARCH_NAME: Record<ArchId, { es: string; en: string }> = {
  local: { es: 'Local', en: 'Local' },
  cloud: { es: 'Nube', en: 'Cloud' },
  hybrid: { es: 'Híbrida', en: 'Hybrid' },
};
export const ARCH_TAGLINE: Record<ArchId, { es: string; en: string }> = {
  local: { es: 'Servidores propios en la oficina', en: 'Own servers at the office' },
  cloud: { es: 'Sin hardware físico', en: 'No physical hardware' },
  hybrid: { es: 'Equipo local + servicios externos', en: 'Local machine + external services' },
};

export function ConfigCard({ id, r, selected }: { id: ArchId; r: ArchResult; selected: boolean }) {
  const { t, lang, money, num } = useI18n();
  const s = useSession();
  const mutate = useMutate();
  const cfg = s.comparison[id];
  const set = (patch: Partial<ArchConfig>) => mutate((x) => void Object.assign(x.comparison[id], patch));
  const sel = s.hardware.options.find((o) => o.id === s.hardware.selectedId);
  const warnings = r.flags.filter((f) => f.severity === 'warning');
  const infos = r.flags.filter((f) => f.severity === 'info');

  return (
    <Card className={cn('flex flex-col gap-4 p-5 transition-shadow', selected && 'glow-accent')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block size-3 rounded-[4px]" style={{ background: ROLE[id] }} />
            <h3 className="text-lg font-semibold tracking-tight">{ARCH_NAME[id][lang]}</h3>
            {selected && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">{t('Provisional', 'Provisional')}</span>}
          </div>
          <p className="mt-0.5 text-[12.5px] text-fg-muted">{ARCH_TAGLINE[id][lang]}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-[12px] text-fg-muted">{t('Inversión inicial', 'Upfront investment')}</div>
          <div className="tabular whitespace-nowrap text-lg font-semibold tracking-tight xl:text-xl">{money(r.capex)}</div>
        </div>
        <div>
          <div className="text-[12px] text-fg-muted">{t('Costo mensual', 'Monthly cost')}</div>
          <div className="tabular whitespace-nowrap text-lg font-semibold tracking-tight xl:text-xl">{r.monthly === null ? t('Pendiente', 'Pending') : money(r.monthly)}</div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-y-1 text-[12.5px]">
        <dt className="text-fg-muted">{t('Hardware: energía y mantenimiento', 'Hardware: energy and maintenance')}</dt>
        <dd className="tabular text-right">{money(r.hardwareOpex)}</dd>
        <dt className="text-fg-muted">{t('Servicios de nube', 'Cloud services')}</dt>
        <dd className="tabular text-right">{money(r.cloudMonthly)}</dd>
        <dt className="text-fg-muted">{t('Consumo de IA', 'AI consumption')}</dt>
        <dd className="tabular text-right">{r.aiMonthly === null ? t('Pendiente', 'Pending') : money(r.aiMonthly)}</dd>
        {r.hardware && (
          <>
            <dt className="text-fg-muted">{t('Equipo', 'Machine')}</dt>
            <dd className="truncate text-right" title={r.hardware.option.label}>
              {r.hardware.option.label} × {num(r.hardware.units / r.hardware.option.units)}
            </dd>
          </>
        )}
      </dl>

      {warnings.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-xl bg-warning-soft p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-warning">{t('Capacidad o servicio no equivalente', 'Non-equivalent capacity or service')}</div>
          {warnings.map((f) => (
            <div key={f.code} className="flex items-start gap-2 text-[12.5px] leading-snug">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
              {f.text[lang]}
            </div>
          ))}
        </div>
      )}
      {infos.map((f) => (
        <div key={f.code} className="flex items-start gap-2 text-[12px] leading-snug text-fg-muted">
          <Info className="mt-0.5 size-3.5 shrink-0 text-fg-subtle" />
          {f.text[lang]}
        </div>
      ))}

      <Detail>
        <div className="mt-1 flex flex-col gap-3 border-t border-border pt-4">
          <label className="flex items-center gap-2.5 text-[13px] text-fg-muted">
            <Switch checked={cfg.useHardware} onCheckedChange={(v) => set({ useHardware: v })} />
            {t('Incluye equipo local', 'Includes a local machine')}
          </label>
          {cfg.useHardware && (
            <div className="grid grid-cols-2 gap-3">
              <FieldRow label={t('Equipo', 'Machine')} className="col-span-2">
                <Select
                  value={cfg.hardwareId ?? '__sel'}
                  onValueChange={(v) => set({ hardwareId: v === '__sel' ? null : v })}
                  options={[
                    { value: '__sel', label: `${t('Selección del configurador', 'Configurator selection')} (${sel?.label ?? '—'})` },
                    ...s.hardware.options.map((o) => ({ value: o.id, label: o.label })),
                  ]}
                />
              </FieldRow>
              <FieldRow label={t('Cantidad', 'Quantity')} className="col-span-2">
                <Select
                  value={cfg.hardwareQty === null ? '__sel' : String(cfg.hardwareQty)}
                  onValueChange={(v) => set({ hardwareQty: v === '__sel' ? null : Number(v) })}
                  options={[
                    { value: '__sel', label: `${t('Igual que el configurador', 'Same as configurator')} (${s.hardware.quantity})` },
                    ...Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
                  ]}
                />
              </FieldRow>
            </div>
          )}
          <FieldRow label={t('Procesamiento de IA', 'AI processing')}>
            <Segmented
              size="sm"
              value={cfg.aiRouting}
              onChange={(v) => set({ aiRouting: v })}
              options={[
                { value: 'asConfigured', label: t('Parte local configurada', 'Configured local share') },
                { value: 'allExternal', label: t('Todo externo', 'All external') },
              ]}
            />
          </FieldRow>
          <FieldRow label={t('Servicios de nube incluidos', 'Cloud services included')}>
            <div className="flex flex-col gap-1.5">
              {s.cloud.items
                .filter((i) => !i.linkedToAi)
                .map((i) => (
                  <label key={i.id} className="flex items-center gap-2.5 text-[13px]">
                    <Checkbox
                      checked={cfg.cloudItemIds.includes(i.id)}
                      onCheckedChange={(v) =>
                        mutate((x) => {
                          const ids = new Set(x.comparison[id].cloudItemIds);
                          if (v === true) ids.add(i.id);
                          else ids.delete(i.id);
                          x.comparison[id].cloudItemIds = [...ids];
                        })
                      }
                    />
                    {i.label[lang]}
                  </label>
                ))}
            </div>
          </FieldRow>
        </div>
      </Detail>
    </Card>
  );
}
