import { ToggleGroup as G } from 'radix-ui';
import { cn } from '@/lib/utils';

export interface SegOption<T extends string> {
  value: T;
  label: React.ReactNode;
  title?: string;
}

/** Segmented control (single choice). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = 'md',
  'aria-label': ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegOption<T>[];
  className?: string;
  size?: 'sm' | 'md';
  'aria-label'?: string;
}) {
  return (
    <G.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={ariaLabel}
      className={cn('inline-flex items-center gap-0.5 rounded-xl bg-surface-2 p-1 hairline', className)}
    >
      {options.map((o) => (
        <G.Item
          key={o.value}
          value={o.value}
          title={o.title}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium text-fg-muted transition-all hover:text-fg data-[state=on]:bg-surface data-[state=on]:text-fg data-[state=on]:shadow-[0_1px_2px_rgb(0_0_0/0.2),0_0_0_1px_var(--border)] [&_svg]:size-4',
            size === 'sm' ? 'h-7 px-2.5 text-[12px]' : 'h-8 px-3 text-[13px]',
          )}
        >
          {o.label}
        </G.Item>
      ))}
    </G.Root>
  );
}
