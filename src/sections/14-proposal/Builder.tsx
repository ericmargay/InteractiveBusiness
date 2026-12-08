import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Segmented } from '@/components/ui/segmented';
import { NumberField } from '@/components/common/NumberField';
import { Note, Panel } from '@/components/common/Layout';
import { CATEGORY_LABEL, MODULES, MODULE_BY_ID, OPTIONALS, TIER_BY_ID, TIERS, type ModuleCategory, type Tier } from '@/config/modules';
import { moduleMonthly, moduleSetup, toggleModule } from '@/engine/proposal';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived } from '@/state/hooks';
import { useApp } from '@/state/store';

const CAT_ORDER: ModuleCategory[] = ['discovery', 'integration', 'channel', 'platform', 'agent', 'data', 'dashboard', 'security', 'infra', 'quality', 'analytics'];

function TierTag({ tier }: { tier: Tier }) {
  const { l } = useI18n();
  const i = TIERS.indexOf(tier);
  return (
    <span className="rounded-full px-1.5 py-0.5 text-[10px] font-medium text-fg" style={{ background: `color-mix(in oklab, var(--accent) ${14 + i * 14}%, var(--surface-2))` }}>
      {l(TIER_BY_ID[tier].name)}
    </span>
  );
}

/** Module-by-module builder: toggles cascade requirements and dependents, prices are editable. */
export function ModuleBuilder() {
  const { t, l, money } = useI18n();
  const d = useDerived();
  const p = useApp((s) => s.session.proposal);
  const setModule = useApp((s) => s.setModule);
  const mutate = useApp((s) => s.mutate);
  const [feedback, setFeedback] = React.useState<{ added: string[]; removed: string[]; key: number } | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  const toggle = (id: string, on: boolean) => {
    const next = toggleModule(p.modules, id, on);
    const added = MODULES.filter((m) => m.id !== id && next[m.id] && !p.modules[m.id]).map((m) => l(m.name));
    const removed = MODULES.filter((m) => m.id !== id && !next[m.id] && p.modules[m.id]).map((m) => l(m.name));
    setModule(id, on);
    clearTimeout(timer.current);
    if (added.length || removed.length) {
      setFeedback({ added, removed, key: Date.now() });
      timer.current = setTimeout(() => setFeedback(null), 7000);
    } else setFeedback(null);
  };

  const sel = d.proposal.selection;
  const enabledCount = MODULES.filter((m) => p.modules[m.id]).length;

  return (
    <Panel
      title={t('Construir la propuesta módulo por módulo', 'Build the proposal module by module')}
      description={t(
        'Active o desactive módulos. Los requisitos se agregan solos y lo que depende de un módulo desactivado se retira. Los precios son editables.',
        'Turn modules on or off. Requirements are added automatically and anything depending on a disabled module is removed. Prices are editable.',
      )}
      actions={
        <div className="text-right text-[12px] text-fg-muted">
          <div>
            {enabledCount} / {MODULES.length} {t('módulos', 'modules')}
          </div>
          <div className="text-fg-subtle">
            {sel.tier ? `${t('Coincide con', 'Matches')} ${l(TIER_BY_ID[sel.tier].name)}` : `${sel.base ? l(TIER_BY_ID[sel.base].name) : t('Sin base', 'No base')} + ${sel.extras.length}`}
          </div>
        </div>
      }
    >
      <AnimatePresence>
        {feedback && (
          <motion.div key={feedback.key} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-4">
            <Note tone="warning">
              {feedback.added.length > 0 && (
                <div>
                  <strong>{t('Se agregaron por ser requisitos:', 'Added as requirements:')}</strong> {feedback.added.join(', ')}
                </div>
              )}
              {feedback.removed.length > 0 && (
                <div>
                  <strong>{t('Se retiraron porque dependían del módulo:', 'Removed because they depended on the module:')}</strong> {feedback.removed.join(', ')}
                </div>
              )}
            </Note>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-col gap-5">
        {CAT_ORDER.map((cat) => {
          const mods = MODULES.filter((m) => m.category === cat);
          if (!mods.length) return null;
          return (
            <div key={cat}>
              <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-fg-subtle">{l(CATEGORY_LABEL[cat])}</div>
              <div className="divide-y divide-border rounded-xl hairline">
                {mods.map((m) => {
                  const on = !!p.modules[m.id];
                  const ov = p.overrides[m.id];
                  const overridden = ov && (ov.setup !== undefined || ov.monthly !== undefined);
                  return (
                    <div key={m.id} className={cn('grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-2 px-3 py-2.5 md:grid-cols-[auto_1fr_128px_116px_28px] md:items-center', !on && 'opacity-60')}>
                      <Switch checked={on} onCheckedChange={(v) => toggle(m.id, v)} aria-label={l(m.name)} className="mt-0.5 md:mt-0" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
                          {l(m.name)} <TierTag tier={m.tier} />
                        </div>
                        <div className="text-[12px] leading-snug text-fg-muted">{l(m.scope)}</div>
                        {m.requires && m.requires.length > 0 && (
                          <div className="mt-0.5 text-[11px] text-fg-subtle">
                            {t('Requiere', 'Requires')}: {m.requires.map((r) => l(MODULE_BY_ID[r].name)).join(', ')}
                          </div>
                        )}
                      </div>
                      <NumberField
                        className="col-start-2 md:col-start-auto"
                        size="sm"
                        kind="currency"
                        aria-label={t('Implementación', 'Setup')}
                        value={moduleSetup(m, p)}
                        min={0}
                        onChange={(v) => v !== null && mutate((s) => void (s.proposal.overrides[m.id] = { ...s.proposal.overrides[m.id], setup: v }))}
                      />
                      <NumberField
                        className="col-start-2 md:col-start-auto"
                        size="sm"
                        kind="currency"
                        suffix={t('/mes', '/mo')}
                        aria-label={t('Mensualidad', 'Monthly')}
                        value={moduleMonthly(m, p)}
                        min={0}
                        onChange={(v) => v !== null && mutate((s) => void (s.proposal.overrides[m.id] = { ...s.proposal.overrides[m.id], monthly: v }))}
                      />
                      <button
                        type="button"
                        disabled={!overridden}
                        onClick={() => mutate((s) => void delete s.proposal.overrides[m.id])}
                        className="hidden size-7 items-center justify-center rounded-md text-fg-subtle hover:bg-surface-2 hover:text-fg disabled:invisible md:flex"
                        aria-label={t('Restablecer precio', 'Reset price')}
                        title={`${t('Precio base', 'Base price')}: ${money(m.setup)} · ${money(m.monthly)}/${t('mes', 'mo')}`}
                      >
                        <RotateCcw className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

export function ExtrasPanel() {
  const { t, l, money } = useI18n();
  const extras = useApp((s) => s.session.proposal.extras);
  const optionals = useApp((s) => s.session.proposal.optionals);
  const mutate = useApp((s) => s.mutate);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title={t('Servicios adicionales', 'Additional services')} description={t('Capacitación, soporte, integraciones y servicios de terceros.', 'Training, support, integrations and third-party services.')}>
        <div className="divide-y divide-border rounded-xl hairline">
          {extras.map((e, i) => (
            <div key={e.id} className={cn('flex flex-col gap-2 px-3 py-2.5', !e.enabled && 'opacity-60')}>
              <div className="flex items-center gap-3">
                <Switch checked={e.enabled} onCheckedChange={(v) => mutate((s) => void (s.proposal.extras[i].enabled = v))} aria-label={l(e.name)} />
                <span className="min-w-0 flex-1 text-[13px] font-medium">{l(e.name)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pl-[50px]">
                <NumberField className="w-32" size="sm" kind="currency" value={e.setup} min={0} aria-label={t('Pago único', 'One-time')} onChange={(v) => v !== null && mutate((s) => void (s.proposal.extras[i].setup = v))} />
                <NumberField className="w-32" size="sm" kind="currency" suffix={t('/mes', '/mo')} value={e.monthly} min={0} aria-label={t('Mensual', 'Monthly')} onChange={(v) => v !== null && mutate((s) => void (s.proposal.extras[i].monthly = v))} />
                <Segmented
                  size="sm"
                  value={e.billing}
                  onChange={(v) => mutate((s) => void (s.proposal.extras[i].billing = v))}
                  options={[
                    { value: 'ours', label: t('Proveedor', 'Provider') },
                    { value: 'thirdParty', label: t('Pago a terceros', 'Third party') },
                  ]}
                />
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <Panel
        title={t('Módulos opcionales de inteligencia inmobiliaria', 'Optional real-estate intelligence modules')}
        description={t('Extensiones futuras. No forman parte de la implementación inicial salvo que se activen; requieren datos históricos y validación estadística.', 'Future extensions. Not part of the initial implementation unless enabled; they require historical data and statistical validation.')}
      >
        <div className="divide-y divide-border rounded-xl hairline">
          {OPTIONALS.map((o) => {
            const st = optionals[o.id] ?? { enabled: false, setup: o.setupMin, monthly: o.monthly };
            const set = (patch: Partial<typeof st>) => mutate((s) => void (s.proposal.optionals[o.id] = { ...st, ...s.proposal.optionals[o.id], ...patch }));
            return (
              <div key={o.id} className={cn('flex flex-col gap-2 px-3 py-2.5', !st.enabled && 'opacity-70')}>
                <div className="flex items-start gap-3">
                  <Switch checked={st.enabled} onCheckedChange={(v) => set({ enabled: v })} aria-label={l(o.name)} className="mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium">{l(o.name)}</div>
                    <div className="text-[12px] leading-snug text-fg-muted">{l(o.scope)}</div>
                    <div className="tabular mt-0.5 text-[11px] text-fg-subtle">
                      {t('Rango orientativo', 'Indicative range')}: {money(o.setupMin)} – {money(o.setupMax)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-[50px]">
                  <NumberField className="w-32" size="sm" kind="currency" value={st.setup} min={0} aria-label={t('Pago único', 'One-time')} onChange={(v) => v !== null && set({ setup: v })} />
                  <NumberField className="w-32" size="sm" kind="currency" suffix={t('/mes', '/mo')} value={st.monthly} min={0} aria-label={t('Mensual', 'Monthly')} onChange={(v) => v !== null && set({ monthly: v })} />
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
