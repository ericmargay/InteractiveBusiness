// Chart helpers shared by every Recharts chart: role colors (CSS variables, validated
// dataviz palette), a themed tooltip, and axis formatters. Text uses text tokens, never series colors.
import * as React from 'react';
import { cn } from '@/lib/utils';

export const SERIES = {
  s1: 'var(--series-1)',
  s2: 'var(--series-2)',
  s3: 'var(--series-3)',
  s4: 'var(--series-4)',
  s5: 'var(--series-5)',
  s6: 'var(--series-6)',
  s7: 'var(--series-7)',
  s8: 'var(--series-8)',
  muted: 'var(--series-muted)',
  positive: 'var(--positive)',
  negative: 'var(--negative)',
  grid: 'var(--grid)',
  text: 'var(--fg-muted)',
};

/** Fixed role → color mapping so an entity keeps its color across charts. */
export const ROLE = {
  current: SERIES.muted,
  projected: SERIES.s1,
  conservative: SERIES.s1,
  moderate: SERIES.s2,
  optimistic: SERIES.s3,
  none: SERIES.muted,
  funnel: SERIES.s7,
  local: SERIES.s1,
  cloud: SERIES.s2,
  hybrid: SERIES.s3,
};

export const AXIS = { tickLine: false, axisLine: false, tick: { fontSize: 11 } } as const;

export interface TooltipRow {
  name: string;
  value: React.ReactNode;
  color?: string;
}

export function ChartTooltipBox({ title, rows, className }: { title?: React.ReactNode; rows: TooltipRow[]; className?: string }) {
  return (
    <div className={cn('min-w-44 rounded-xl border border-border-strong bg-bg-elevated/95 px-3 py-2.5 text-[12px] shadow-2xl backdrop-blur', className)}>
      {title && <div className="mb-1.5 font-medium text-fg">{title}</div>}
      <div className="flex flex-col gap-1">
        {rows.map((r, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-fg-muted">
              {r.color && <span className="inline-block size-2 rounded-full" style={{ background: r.color }} />}
              {r.name}
            </span>
            <span className="tabular font-medium text-fg">{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Loose payload type compatible with Recharts 3 TooltipContentProps.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Payload = { name?: unknown; value?: unknown; color?: string; dataKey?: unknown; payload?: any };

/** Factory for Recharts <Tooltip content={...}/>. */
export function makeTooltip(opts: { title?: (label: unknown, payload: ReadonlyArray<Payload>) => React.ReactNode; format: (v: number, key: string) => React.ReactNode; names?: Record<string, string> }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function TooltipContent(props: any) {
    const pl = (props.payload ?? []) as ReadonlyArray<Payload>;
    if (!props.active || !pl.length) return null;
    return (
      <ChartTooltipBox
        title={opts.title ? opts.title(props.label, pl) : String(props.label ?? '')}
        rows={pl
          .filter((p) => p.value !== undefined && p.value !== null)
          .map((p) => ({ name: opts.names?.[String(p.dataKey)] ?? String(p.name ?? p.dataKey), value: opts.format(Number(p.value), String(p.dataKey)), color: p.color }))}
      />
    );
  };
}

export function Legend({ items, className }: { items: { label: React.ReactNode; color: string; dashed?: boolean }[]; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-fg-muted', className)}>
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {it.dashed ? (
            <span className="inline-block h-0 w-4 border-t-2 border-dashed" style={{ borderColor: it.color }} />
          ) : (
            <span className="inline-block size-2.5 rounded-[3px]" style={{ background: it.color }} />
          )}
          {it.label}
        </span>
      ))}
    </div>
  );
}

/** Compact MXN/USD tick: 1.2M, 350k. */
export function compactTick(v: number, lang: 'es' | 'en') {
  const a = Math.abs(v);
  const s = v < 0 ? '−' : '';
  if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e3) return `${s}$${(a / 1e3).toFixed(0)}k`;
  return `${s}$${a.toFixed(0)}`.replace('.', lang === 'es' ? '.' : '.');
}
