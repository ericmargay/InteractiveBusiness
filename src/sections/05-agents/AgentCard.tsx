import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { Icon } from '@/components/common/Icon';
import { Switch } from '@/components/ui/switch';
import { Tip } from '@/components/ui/tooltip';
import { AUTONOMY_LEVELS, type AgentDef, type Autonomy, type Level3 } from '@/config/agents';
import { TIER_BY_ID, type ModuleDef } from '@/config/modules';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export const LEVEL3: Record<Level3, { es: string; en: string }> = {
  low: { es: 'Baja', en: 'Low' },
  medium: { es: 'Media', en: 'Medium' },
  high: { es: 'Alta', en: 'High' },
};

export function LevelBars({ level }: { level: Level3 }) {
  const n = level === 'low' ? 1 : level === 'medium' ? 2 : 3;
  const color = n === 3 ? 'var(--warning)' : 'var(--fg-muted)';
  return (
    <span className="inline-flex items-end gap-[2px]" aria-hidden>
      {[1, 2, 3].map((i) => (
        <span key={i} className="w-[3px] rounded-sm" style={{ height: 4 + i * 3, background: i <= n ? color : 'var(--surface-3)' }} />
      ))}
    </span>
  );
}

export function AutonomyPicker({ value, max, onChange, compact }: { value: Autonomy; max: Autonomy; onChange: (v: Autonomy) => void; compact?: boolean }) {
  const { t, l } = useI18n();
  return (
    <div className="inline-flex items-center gap-0.5 rounded-lg bg-surface-2 p-0.5 hairline" role="radiogroup" aria-label={t('Nivel de autonomía', 'Autonomy level')} data-no-swipe>
      {AUTONOMY_LEVELS.map((a) => {
        const disabled = a.level > max;
        const on = a.level === value;
        return (
          <Tip key={a.level} content={disabled ? t('No disponible para este agente', 'Not available for this agent') : `${t('Nivel', 'Level')} ${a.level}: ${l(a.name)}`}>
            <button
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                onChange(a.level);
              }}
              className={cn(
                'tabular flex items-center justify-center rounded-md text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-30',
                compact ? 'size-6' : 'h-7 w-8',
                on ? 'bg-accent text-accent-fg' : 'text-fg-muted hover:text-fg',
              )}
            >
              {a.level}
            </button>
          </Tip>
        );
      })}
    </div>
  );
}

export function AgentCard({
  agent,
  module,
  enabled,
  autonomy,
  setup,
  monthly,
  aiMonthly,
  showCosts,
  onToggle,
  onAutonomy,
  onOpen,
  index,
}: {
  agent: AgentDef;
  module: ModuleDef;
  enabled: boolean;
  autonomy: Autonomy;
  setup: number;
  monthly: number;
  aiMonthly: number | null;
  showCosts: boolean;
  onToggle: (on: boolean) => void;
  onAutonomy: (a: Autonomy) => void;
  onOpen: () => void;
  index: number;
}) {
  const { t, l, money } = useI18n();
  const tier = TIER_BY_ID[module.tier];
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 12) * 0.03 }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button, [role="switch"], [role="radio"]')) return;
        onOpen();
      }}
      className={cn(
        'group relative flex cursor-pointer flex-col gap-3 rounded-2xl border p-4 transition-[border-color,background,opacity] duration-200',
        enabled ? 'border-border bg-surface hover:border-border-strong' : 'border-dashed border-border bg-transparent opacity-60 hover:opacity-90',
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', enabled ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-fg-subtle')}>
          <Icon name={agent.icon} className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold tracking-tight">{l(agent.name)}</h3>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-fg-subtle">
            <span>{t('Desde', 'From')} {l(tier.name)}</span>
          </div>
        </div>
        <Switch checked={enabled} onCheckedChange={onToggle} aria-label={`${l(agent.name)}: ${enabled ? t('activo', 'on') : t('inactivo', 'off')}`} />
      </div>
      <p className="line-clamp-2 min-h-[2.6em] text-[13px] leading-relaxed text-fg-muted">{l(agent.description)}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle">{t('Autonomía', 'Autonomy')}</span>
          <AutonomyPicker value={autonomy} max={agent.maxAutonomy} onChange={onAutonomy} compact />
        </div>
        <div className="flex gap-4 text-[11.5px] text-fg-muted">
          <span className="flex flex-col items-start gap-1">
            <span className="text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle">{t('Complejidad', 'Complexity')}</span>
            <span className="inline-flex items-center gap-1.5">
              <LevelBars level={agent.complexity} /> {l(LEVEL3[agent.complexity])}
            </span>
          </span>
          <span className="flex flex-col items-start gap-1">
            <span className="text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle">{t('Supervisión', 'Oversight')}</span>
            <span className="inline-flex items-center gap-1.5">
              <LevelBars level={agent.supervision} /> {l(LEVEL3[agent.supervision])}
            </span>
          </span>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-[12px]">
        {showCosts ? (
          <span className="tabular text-fg-muted">
            <span className="text-fg">{money(setup)}</span> + {money(monthly)}
            {t('/mes', '/mo')}
            {enabled && aiMonthly !== null && <span className="text-fg-subtle"> · IA ≈ {money(aiMonthly)}</span>}
          </span>
        ) : (
          <span className="line-clamp-1 text-fg-muted">{l(agent.impact)}</span>
        )}
        <span className="inline-flex shrink-0 items-center text-fg-subtle transition-colors group-hover:text-fg">
          {t('Detalle', 'Detail')} <ChevronRight className="size-3.5" />
        </span>
      </div>
    </motion.article>
  );
}
