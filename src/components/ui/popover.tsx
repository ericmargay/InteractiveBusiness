import * as React from 'react';
import { Popover as P } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export function PopoverContent({ className, ...p }: React.ComponentProps<typeof P.Content>) {
  return (
    <P.Portal>
      <P.Content
        data-no-swipe
        sideOffset={6}
        className={cn('z-[60] w-72 rounded-xl border border-border-strong bg-bg-elevated p-3 shadow-2xl outline-none', className)}
        {...p}
      />
    </P.Portal>
  );
}
