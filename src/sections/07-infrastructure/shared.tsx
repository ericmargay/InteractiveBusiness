// Local helpers for the infrastructure section (kept here to avoid touching shared modules).
import * as React from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import type { VerificationStatus } from '@/config/pricing';
import { Select } from '@/components/ui/select';

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Compact text input for dense tables. */
export function CellText({ value, onChange, className, placeholder, type = 'text', 'aria-label': aria }: { value: string; onChange: (v: string) => void; className?: string; placeholder?: string; type?: string; 'aria-label'?: string }) {
  return (
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      aria-label={aria}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => e.stopPropagation()}
      className={cn(
        'h-8 w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 text-[13px] text-fg outline-none transition-colors placeholder:text-fg-subtle hover:border-border focus:border-accent focus:bg-surface-2',
        className,
      )}
    />
  );
}

export function Stepper({ value, onChange, min = 1, max = 8, 'aria-label': aria }: { value: number; onChange: (v: number) => void; min?: number; max?: number; 'aria-label'?: string }) {
  return (
    <div data-no-swipe className="inline-flex h-9 items-center rounded-lg bg-surface-2 hairline" role="group" aria-label={aria}>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="flex h-9 w-9 items-center justify-center text-fg-muted hover:text-fg disabled:opacity-30" aria-label="−">
        <Minus className="size-4" />
      </button>
      <span className="tabular w-8 text-center text-sm font-semibold">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="flex h-9 w-9 items-center justify-center text-fg-muted hover:text-fg disabled:opacity-30" aria-label="+">
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function VerifySelect({ value, onChange }: { value: VerificationStatus; onChange: (v: VerificationStatus) => void }) {
  const { t } = useI18n();
  return (
    <Select
      className="h-8 text-[12px]"
      value={value}
      onValueChange={(v) => onChange(v as VerificationStatus)}
      aria-label={t('Estado de verificación', 'Verification status')}
      options={[
        { value: 'verified', label: t('Verificado', 'Verified') },
        { value: 'reference', label: t('Referencia', 'Reference') },
        { value: 'estimate', label: t('Estimación', 'Estimate') },
        { value: 'unverified', label: t('Sin verificar', 'Unverified') },
      ]}
    />
  );
}

/** Horizontal stacked bar with legend (simple composition view, no chart library). */
export function StackBar({ parts, format }: { parts: { label: string; value: number; color: string }[]; format: (v: number) => string }) {
  const total = parts.reduce((a, p) => a + Math.max(0, p.value), 0) || 1;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full bg-surface-3">
        {parts
          .filter((p) => p.value > 0)
          .map((p) => (
            <div key={p.label} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(p.value / total) * 100}%`, background: p.color }} title={`${p.label}: ${format(p.value)}`} />
          ))}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
        {parts.map((p) => (
          <div key={p.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-fg-muted">
              <span className="inline-block size-2.5 rounded-[3px]" style={{ background: p.color }} />
              {p.label}
            </span>
            <span className="tabular text-fg">{format(p.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ExternalLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  if (!href) return <span className={className}>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn('text-accent underline-offset-4 hover:underline', className)}>
      {children}
    </a>
  );
}
