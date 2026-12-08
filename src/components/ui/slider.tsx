import * as React from 'react';
import { Slider as S } from 'radix-ui';
import { cn } from '@/lib/utils';

export interface SliderProps extends Omit<React.ComponentProps<typeof S.Root>, 'value' | 'onValueChange' | 'defaultValue'> {
  value: number;
  onValueChange: (v: number) => void;
  accent?: string;
}

/** Single-thumb slider with a generous touch target (iPad friendly). */
export function Slider({ className, value, onValueChange, accent, ...p }: SliderProps) {
  return (
    <S.Root
      data-no-swipe
      className={cn('relative flex h-7 w-full touch-none select-none items-center', className)}
      value={[value]}
      onValueChange={(v) => onValueChange(v[0])}
      {...p}
    >
      <S.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-surface-3">
        <S.Range className="absolute h-full rounded-full" style={{ background: accent ?? 'var(--accent)' }} />
      </S.Track>
      <S.Thumb
        className="block size-5 rounded-full border-2 bg-fg shadow-[0_2px_10px_rgb(0_0_0/0.35)] outline-none transition-transform focus-visible:ring-4 focus-visible:ring-accent/30 active:scale-110"
        style={{ borderColor: accent ?? 'var(--accent)' }}
        aria-label={p['aria-label']}
      />
    </S.Root>
  );
}
