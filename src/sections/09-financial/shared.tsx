// Shared bits for the financial sections (09 simulator, 10 ROI).
import * as React from 'react';
import { FIELD_BY_ID } from '@/config/assessment';
import { NumberField, type NumberKind } from '@/components/common/NumberField';
import { StatusBadge } from '@/components/common/Status';
import { Slider } from '@/components/ui/slider';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useApp } from '@/state/store';
import type { LText } from '@/config/types';
import { lt } from '@/config/types';

export const SCENARIO_NAMES: Record<string, LText> = {
  none: lt('Sin incremento', 'No increase'),
  conservative: lt('Conservador', 'Conservative'),
  moderate: lt('Moderado', 'Moderate'),
  optimistic: lt('Optimista', 'Optimistic'),
  funnel: lt('Embudo por etapa', 'Stage funnel'),
};

/** Numeric input bound to an assessment field (shared state with the questionnaire). */
export function AssessmentInput({
  id,
  kind,
  slider,
  className,
}: {
  id: string;
  kind: NumberKind;
  slider?: { min: number; max: number; step: number };
  className?: string;
}) {
  const { l, pct, money, num } = useI18n();
  const tracked = useApp((s) => s.session.assessment[id]);
  const setField = useApp((s) => s.setField);
  const def = FIELD_BY_ID[id];
  const value = typeof tracked?.value === 'number' ? tracked.value : null;
  const shown = value === null ? null : kind === 'percent' ? pct(value, 2) : kind === 'currency' ? money(value) : num(value, 0);
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-fg-muted">{l(def.label)}</span>
        <StatusBadge status={tracked?.status ?? 'pending'} />
      </div>
      <div className="flex items-center gap-3">
        {slider && (
          <Slider
            value={value ?? slider.min}
            min={slider.min}
            max={slider.max}
            step={slider.step}
            onValueChange={(v) => setField(id, v)}
            aria-label={l(def.label)}
            className={value === null ? 'opacity-40' : undefined}
          />
        )}
        <NumberField className={slider ? 'w-36 shrink-0' : 'w-full'} size="sm" value={value} kind={kind} allowNull onChange={(v) => setField(id, v)} aria-label={l(def.label)} />
      </div>
      {slider && shown && <span className="sr-only">{shown}</span>}
    </div>
  );
}

export function KV({ k, v, tone, strong }: { k: React.ReactNode; v: React.ReactNode; tone?: 'positive' | 'negative' | 'muted'; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="text-[13px] text-fg-muted">{k}</span>
      <span className={cn('tabular text-right text-[13px]', strong && 'text-[15px] font-semibold', tone === 'positive' && 'text-positive', tone === 'negative' && 'text-negative', tone === 'muted' && 'text-fg-subtle')}>{v}</span>
    </div>
  );
}

export const toneOf = (v: number | null | undefined) => (v === null || v === undefined ? undefined : v >= 0 ? ('positive' as const) : ('negative' as const));
