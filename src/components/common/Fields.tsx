import * as React from 'react';
import { Slider } from '@/components/ui/slider';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { NumberField, type NumberKind } from './NumberField';
import { Tip } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';

/** Label + control row used across consulting panels. */
export function FieldRow({ label, hint, children, className, htmlFor }: { label: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="flex items-center gap-1.5 text-[12px] font-medium text-fg-muted">
        {label}
        {hint && (
          <Tip content={hint}>
            <Info className="size-3.5 cursor-help text-fg-subtle" />
          </Tip>
        )}
      </label>
      {children}
    </div>
  );
}

/** Slider + numeric input bound to the same value. Stored units (fraction for percent, MXN for currency). */
export function SliderField({
  label,
  hint,
  value,
  onChange,
  min,
  max,
  step,
  kind = 'number',
  decimals,
  accent,
  className,
  format,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  kind?: NumberKind;
  decimals?: number;
  accent?: string;
  className?: string;
  format?: (v: number) => string;
}) {
  const { pct, money, num } = useI18n();
  const shown = format
    ? format(value)
    : kind === 'percent'
      ? pct(value, decimals ?? 1)
      : kind === 'currency'
        ? money(value)
        : num(value, decimals ?? 0);
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-[12px] font-medium text-fg-muted">
          {label}
          {hint && (
            <Tip content={hint}>
              <Info className="size-3.5 cursor-help text-fg-subtle" />
            </Tip>
          )}
        </span>
        <span className="tabular text-[13px] font-medium text-fg">{shown}</span>
      </div>
      <div className="flex items-center gap-3">
        <Slider value={value} onValueChange={onChange} min={min} max={max} step={step} accent={accent} aria-label={typeof label === 'string' ? label : undefined} />
        <NumberField className="w-28 shrink-0" size="sm" value={value} onChange={(v) => v !== null && onChange(v)} kind={kind} decimals={decimals} min={kind === 'percent' ? undefined : undefined} />
      </div>
    </div>
  );
}
