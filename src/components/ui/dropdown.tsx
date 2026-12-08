import * as React from 'react';
import { DropdownMenu as M } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Dropdown = M.Root;
export const DropdownTrigger = M.Trigger;
export function DropdownContent({ className, ...p }: React.ComponentProps<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content data-no-swipe sideOffset={6} className={cn('z-[60] min-w-56 rounded-xl border border-border-strong bg-bg-elevated p-1 shadow-2xl', className)} {...p} />
    </M.Portal>
  );
}
export function DropdownItem({ className, ...p }: React.ComponentProps<typeof M.Item>) {
  return (
    <M.Item
      className={cn('flex cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-fg outline-none data-[highlighted]:bg-surface-2 data-[disabled]:opacity-40 [&_svg]:size-4 [&_svg]:text-fg-muted', className)}
      {...p}
    />
  );
}
export function DropdownLabel({ className, ...p }: React.ComponentProps<typeof M.Label>) {
  return <M.Label className={cn('px-2.5 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-fg-subtle', className)} {...p} />;
}
export const DropdownSeparator = () => <M.Separator className="my-1 h-px bg-border" />;
