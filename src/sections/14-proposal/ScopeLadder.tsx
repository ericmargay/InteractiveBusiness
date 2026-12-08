import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, ChevronDown, Clock, Minus, Plus, Server, Bot, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tip } from '@/components/ui/tooltip';
import { TIER_DEFS, type Tier } from '@/config/modules';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived, useMode } from '@/state/hooks';
import { useApp } from '@/state/store';

/** Ordinal tint for tier i (0..3): lighter → stronger accent. */
const tint = (i: number, strong = false) => `color-mix(in oklab, var(--accent) ${strong ? 30 + i * 22 : 12 + i * 9}%, var(--surface-2))`;

function Staircase({ selected, onSelect }: { selected: Tier | null; onSelect: (t: Tier) => void }) {
  const { l, money, t } = useI18n();
  const d = useDerived();
  const reduce = useReducedMotion();
  const ladder = d.proposal.ladder;
  const max = Math.max(...ladder.map((r) => r.setup), 1);
  return (
    <div className="relative">
      <div className="flex h-72 items-stretch gap-2 pt-16 sm:gap-3" role="list" aria-label={t('Escalera de alcance', 'Scope ladder')}>
        {ladder.map((r, i) => {
          const def = TIER_DEFS[i];
          const prevH = i === 0 ? 0 : (ladder[i - 1].setup / max) * 100;
          const h = Math.max(12, (r.setup / max) * 100);
          const isSel = selected === def.id;
          return (
            <button
              key={def.id}
              role="listitem"
              type="button"
              onClick={() => onSelect(def.id)}
              className="group relative h-full flex-1 text-left outline-none"
              aria-pressed={isSel}
              aria-label={`${l(def.name)}: ${money(r.setup)}`}
            >
              <div className="absolute inset-x-0 px-1" style={{ bottom: `calc(${h}% + 8px)` }}>
                <div className={cn('text-[11px] font-medium uppercase tracking-[0.12em]', isSel ? 'text-accent' : 'text-fg-subtle')}>{l(def.name)}</div>
                <div className="tabular text-[15px] font-semibold tracking-tight sm:text-lg">{money(r.setup, { code: false })}</div>
                <div className="tabular text-[11px] text-fg-muted">+{money(r.monthly, { code: false })}/{t('mes', 'mo')}</div>
              </div>
              <motion.div
                initial={reduce ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.7, delay: reduce ? 0 : 0.08 * i, ease: [0.22, 1, 0.36, 1] }}
                className={cn('absolute inset-x-0 bottom-0 overflow-hidden rounded-t-xl transition-shadow', isSel ? 'glow-accent' : 'group-hover:ring-1 group-hover:ring-border-strong')}
                style={{ background: tint(i), height: `${h}%`, transformOrigin: 'bottom' }}
              >
                {/* increment of this tier on top of the previous ones */}
                <div className="absolute inset-x-0 top-0" style={{ height: `${Math.max(0, 100 - (prevH / h) * 100)}%`, background: tint(i, true) }} />
                {i > 0 && (
                  <div className="absolute inset-x-0 top-1.5 flex justify-center">
                    <span className="tabular rounded-full bg-bg/70 px-1.5 py-0.5 text-[10px] font-medium text-fg backdrop-blur">+{money(r.deltaSetup, { compact: true, code: false })}</span>
                  </div>
                )}
              </motion.div>
            </button>
          );
        })}
      </div>
      <div className="h-px w-full bg-border-strong" />
    </div>
  );
}

function TierCard({ index, selected, isBase, onSelect }: { index: number; selected: boolean; isBase: boolean; onSelect: () => void }) {
  const { l, t, money, num } = useI18n();
  const d = useDerived();
  const mode = useMode();
  const reduce = useReducedMotion();
  const r = d.proposal.ladder[index];
  const def = TIER_DEFS[index];
  const prev = index > 0 ? TIER_DEFS[index - 1] : null;
  const LIMIT = mode === 'presentation' ? 5 : 8;
  const [open, setOpen] = React.useState(false);
  const shown = open ? r.added : r.added.slice(0, LIMIT);
  const hidden = r.added.length - shown.length;

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: reduce ? 0 : 0.06 * index }}
      className={cn(
        'relative flex flex-col rounded-2xl border bg-surface p-5 transition-colors',
        selected ? 'border-accent glow-accent' : 'border-border hover:border-border-strong',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="tabular flex size-6 items-center justify-center rounded-full text-[11px] font-semibold text-fg" style={{ background: tint(index, true) }}>
              {index + 1}
            </span>
            <h3 className="text-[17px] font-semibold tracking-tight">{l(def.name)}</h3>
          </div>
          <p className="mt-1 text-[12px] text-fg-muted">{l(def.audience)}</p>
        </div>
        {index === 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-positive-soft px-2 py-0.5 text-[11px] font-medium text-positive">
            <Sparkles className="size-3" /> {t('Más austera', 'Most austere')}
          </span>
        )}
        {selected && index !== 0 && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">{isBase ? t('Base', 'Base') : t('Seleccionado', 'Selected')}</span>}
      </div>

      <div className="mt-4">
        <div className="tabular text-[28px] font-semibold leading-none tracking-[-0.03em]">{money(r.setup, { code: false })}</div>
        <div className="tabular mt-1.5 text-[13px] text-fg-muted">
          + {money(r.monthly, { code: false })} {t('al mes', 'per month')} · <span className="text-fg-subtle">{t('MXN sin IVA', 'MXN before VAT')}</span>
        </div>
        <div className="mt-2.5">
          {index === 0 ? (
            <span className="inline-flex rounded-md bg-surface-2 px-2 py-1 text-[11.5px] font-medium text-fg-muted hairline">{t('Punto de partida', 'Starting point')}</span>
          ) : (
            <span className="tabular inline-flex rounded-md bg-accent-soft px-2 py-1 text-[11.5px] font-medium text-accent">
              +{money(r.deltaSetup, { code: false })} · +{money(r.deltaMonthly, { code: false })}/{t('mes', 'mo')} {t('sobre', 'over')} {l(prev!.name)}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-1.5 text-[11.5px] text-fg-muted">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Bot className="size-3.5 text-fg-subtle" /> {r.agentCount} {t('agentes', 'agents')}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Clock className="size-3.5 text-fg-subtle" /> {l(def.timeline)}
          </span>
        </div>
        <div className="flex items-start gap-1.5">
          <Server className="mt-0.5 size-3.5 shrink-0 text-fg-subtle" /> <span>{l(def.infra)}</span>
        </div>
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-fg-subtle">
          {prev ? `${t('Todo lo de', 'Everything in')} ${l(prev.name)}, ${t('más', 'plus')}` : t('Incluye', 'Includes')}
        </div>
        <ul className="flex flex-col gap-1">
          {shown.map((m) => (
            <li key={m.id} className="flex items-start gap-1.5 text-[12.5px] leading-snug">
              <Plus className="mt-0.5 size-3.5 shrink-0 text-positive" />
              <Tip content={l(m.scope)}>
                <span className="cursor-default">{l(m.name)}</span>
              </Tip>
            </li>
          ))}
        </ul>
        {hidden > 0 && (
          <button type="button" onClick={() => setOpen(true)} className="mt-1.5 inline-flex items-center gap-1 text-[12px] text-accent hover:underline">
            <ChevronDown className="size-3.5" /> {t(`y ${hidden} más`, `and ${hidden} more`)}
          </button>
        )}
      </div>

      {r.excludes.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-fg-subtle">{t('No incluye', 'Not included')}</div>
          <ul className="flex flex-col gap-1">
            {r.excludes.map((x, i) => (
              <li key={i} className="flex items-start gap-1.5 text-[12px] leading-snug text-fg-muted">
                <Minus className="mt-0.5 size-3.5 shrink-0 text-fg-subtle" />
                {l(x)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto pt-4">
        <div className="mb-3 rounded-xl bg-surface-2 px-3 py-2.5 text-[12px] leading-relaxed hairline">
          {r.dealsToRecoverSetup !== null ? (
            <>
              <span className="tabular font-semibold text-fg">{num(r.dealsToRecoverSetup, 2)}</span> {t('operaciones adicionales recuperan la implementación', 'additional deals recover the implementation')}
              <br />
              <span className="tabular font-semibold text-fg">{num(r.salesPerMonthForFee, 2)}</span> {t('ventas adicionales al mes cubren la mensualidad', 'additional sales per month cover the fee')}
            </>
          ) : (
            <span className="text-fg-muted">{t('Requiere precio promedio, comisión y margen para calcular la recuperación.', 'Requires average price, commission and margin to compute payback.')}</span>
          )}
        </div>
        <Button className="w-full" variant={selected ? 'accent' : 'secondary'} onClick={onSelect} aria-pressed={selected}>
          {selected ? <Check /> : null}
          {selected ? (isBase ? t('Base de la selección personalizada', 'Base of custom selection') : t('Nivel seleccionado', 'Selected level')) : `${t('Elegir', 'Choose')} ${l(def.name)}`}
        </Button>
      </div>
    </motion.article>
  );
}

export function ScopeLadder() {
  const { t, money, l } = useI18n();
  const d = useDerived();
  const tier = useApp((s) => s.session.proposal.tier);
  const setTier = useApp((s) => s.setTier);
  const ladder = d.proposal.ladder;
  const sel = d.proposal.selection;
  const selected: Tier | null = tier === 'custom' ? sel.base : tier;
  const austere = ladder[0];
  const top = ladder[ladder.length - 1];

  return (
    <section aria-labelledby="ladder-title" className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_1fr] lg:items-end">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle" id="ladder-title">
            {t('Escalera de alcance', 'Scope ladder')}
          </div>
          <div className="mt-3 text-[15px] text-fg-muted">{t('La versión más austera cuesta', 'The most austere version costs')}</div>
          <div className="tabular mt-1 text-5xl font-semibold tracking-[-0.04em] text-fg md:text-6xl">{money(austere.setup, { code: false })}</div>
          <div className="tabular mt-2 text-[15px] text-fg-muted">
            + {money(austere.monthly, { code: false })} {t('al mes', 'per month')} <span className="text-fg-subtle">· MXN {t('sin IVA', 'before VAT')}</span>
          </div>
          <p className="mt-4 text-[13.5px] leading-relaxed text-fg-muted">
            {t(
              `Cada nivel incluye todo lo del anterior. Se puede empezar austero y subir de nivel cuando los resultados lo justifiquen, hasta ${l(TIER_DEFS[3].name)} (${money(top.setup, { code: false })}).`,
              `Each level includes everything in the previous one. You can start austere and move up when results justify it, up to ${l(TIER_DEFS[3].name)} (${money(top.setup, { code: false })}).`,
            )}
          </p>
          {tier === 'custom' && (
            <div className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-[12.5px] text-fg">
              {t('Selección personalizada', 'Custom selection')}: {sel.base ? l(TIER_DEFS.find((x) => x.id === sel.base)!.name) : t('sin base', 'no base')} + {sel.extras.length} {t('módulos adicionales', 'extra modules')}
            </div>
          )}
        </div>
        <Staircase selected={selected} onSelect={setTier} />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TIER_DEFS.map((def, i) => (
          <TierCard key={def.id} index={i} selected={selected === def.id} isBase={tier === 'custom' && selected === def.id} onSelect={() => setTier(def.id)} />
        ))}
      </div>
    </section>
  );
}
