import * as React from 'react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export type NumberKind = 'number' | 'integer' | 'currency' | 'percent' | 'usd';

export interface NumberFieldProps {
  /** Stored value: MXN for currency, FRACTION for percent. null = unknown. */
  value: number | null;
  onChange: (v: number | null) => void;
  kind?: NumberKind;
  min?: number;
  max?: number;
  /** Decimals shown in the input (display units). */
  decimals?: number;
  allowNull?: boolean;
  suffix?: string;
  prefix?: string;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  'aria-label'?: string;
  id?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

/**
 * Numeric input that converts between stored units and display units:
 * percent shows 5 for 0.05; currency shows the display currency (MXN or USD at the session FX).
 * Empty input = null (unknown) when allowNull, never silently 0.
 */
export function NumberField({
  value,
  onChange,
  kind = 'number',
  min,
  max,
  decimals,
  allowNull = false,
  suffix,
  prefix,
  placeholder,
  className,
  inputClassName,
  id,
  disabled,
  size = 'md',
  ...rest
}: NumberFieldProps) {
  const { toDisplay, fromDisplay, currency, lang } = useI18n();
  const toView = React.useCallback(
    (v: number | null) => {
      if (v === null || !Number.isFinite(v)) return '';
      let x = v;
      if (kind === 'percent') x = v * 100;
      if (kind === 'currency') x = toDisplay(v);
      const d = decimals ?? (kind === 'integer' ? 0 : kind === 'percent' ? 2 : kind === 'currency' ? (currency === 'USD' ? 2 : 0) : 2);
      return String(Number(x.toFixed(d)));
    },
    [kind, decimals, toDisplay, currency],
  );
  const [text, setText] = React.useState(() => toView(value));
  const focused = React.useRef(false);
  const edited = React.useRef(false);
  const [isFocused, setIsFocused] = React.useState(false);
  // Grouped display when not editing (3,000,000); raw digits while typing.
  const display = React.useMemo(() => {
    if (isFocused || text === '' || !/^-?\d+(\.\d+)?$/.test(text)) return text;
    const n = Number(text);
    const dec = (text.split('.')[1] ?? '').length;
    return new Intl.NumberFormat(lang === 'es' ? 'es-MX' : 'en-US', { useGrouping: 'always', maximumFractionDigits: dec, minimumFractionDigits: dec }).format(n);
  }, [isFocused, text, lang]);
  React.useEffect(() => {
    if (!focused.current) setText(toView(value));
  }, [value, toView]);

  const parse = (s: string): number | null => {
    const cleaned = s.replace(/[\s$,%]/g, '').replace(/[^0-9.\-]/g, '');
    if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
    let n = Number(cleaned);
    if (!Number.isFinite(n)) return null;
    if (kind === 'integer') n = Math.round(n);
    if (kind === 'percent') n = n / 100;
    if (kind === 'currency') n = fromDisplay(n);
    if (min !== undefined) n = Math.max(min, n);
    if (max !== undefined) n = Math.min(max, n);
    return n;
  };

  const commit = (s: string) => {
    const n = parse(s);
    if (n === null) {
      if (allowNull) onChange(null);
      else setText(toView(value));
      return;
    }
    onChange(n);
  };

  const pre = prefix ?? (kind === 'currency' || kind === 'usd' ? '$' : undefined);
  const suf = suffix ?? (kind === 'percent' ? '%' : kind === 'currency' ? currency : kind === 'usd' ? 'USD' : undefined);
  return (
    <div
      data-no-swipe
      className={cn(
        'flex min-w-0 items-center rounded-lg border border-border bg-surface-2 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25',
        size === 'sm' ? 'h-8 text-[13px]' : 'h-9 text-sm',
        disabled && 'opacity-50',
        className,
      )}
    >
      {pre && <span className="pl-2.5 text-fg-subtle">{pre}</span>}
      <input
        id={id}
        disabled={disabled}
        inputMode={kind === 'integer' ? 'numeric' : 'decimal'}
        className={cn('tabular h-full w-full min-w-0 bg-transparent px-2 text-right text-fg outline-none placeholder:text-fg-subtle', inputClassName)}
        value={display}
        placeholder={placeholder ?? (allowNull ? (lang === 'es' ? 'Pendiente' : 'Pending') : '0')}
        aria-label={rest['aria-label']}
        onFocus={(e) => {
          focused.current = true;
          edited.current = false;
          setIsFocused(true);
          const el = e.currentTarget;
          requestAnimationFrame(() => el.select());
        }}
        onChange={(e) => {
          edited.current = true;
          setText(e.target.value);
          const n = parse(e.target.value);
          if (n !== null) onChange(n);
          else if (allowNull && e.target.value.trim() === '') onChange(null);
        }}
        onBlur={(e) => {
          focused.current = false;
          setIsFocused(false);
          // Only commit what the user typed; an untouched field never writes back (e.g. after a session swap).
          if (!edited.current) {
            setText(toView(value));
            return;
          }
          commit(e.target.value);
          setText(toView(parse(e.target.value) ?? (allowNull ? null : value)));
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          e.stopPropagation();
        }}
      />
      {suf && <span className="pr-2.5 text-[12px] text-fg-subtle">{suf}</span>}
    </div>
  );
}
