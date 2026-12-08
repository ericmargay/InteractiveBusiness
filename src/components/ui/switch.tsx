import * as React from 'react';
import { Switch as S } from 'radix-ui';
import { cn } from '@/lib/utils';

export function Switch({ className, ...p }: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn(
        'peer inline-flex h-[22px] w-[38px] shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-surface-3 transition-colors data-[state=checked]:bg-accent disabled:opacity-40',
        className,
      )}
      {...p}
    >
      <S.Thumb className="pointer-events-none block size-[18px] translate-x-[1px] rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[17px]" />
    </S.Root>
  );
}
