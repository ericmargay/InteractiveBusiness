import * as React from 'react';
import { Tooltip as T } from 'radix-ui';

export const TooltipProvider = T.Provider;

export function Tip({ content, children, side = 'top' }: { content: React.ReactNode; children: React.ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  if (!content) return <>{children}</>;
  return (
    <T.Root delayDuration={250}>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content side={side} sideOffset={6} className="z-[70] max-w-72 rounded-lg border border-border-strong bg-bg-elevated px-3 py-2 text-[12px] leading-relaxed text-fg shadow-xl">
          {content}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
