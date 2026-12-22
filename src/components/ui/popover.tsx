import * as React from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { cn } from '@/lib/utils';

/*
 * shadcn/ui Popover on Radix. Content is portalled, flips/shifts to stay inside the viewport
 * (collisionPadding) and can match the trigger's width with `matchTriggerWidth`.
 */

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;

export const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> & { matchTriggerWidth?: boolean }
>(({ className, align = 'start', sideOffset = 6, collisionPadding = 12, matchTriggerWidth, style, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      style={{
        ...(matchTriggerWidth ? { width: 'var(--radix-popover-trigger-width)' } : {}),
        maxHeight: 'var(--radix-popover-content-available-height)',
        ...style,
      }}
      className={cn(
        'dx-pop z-50 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 text-zinc-900 shadow-xl outline-none dark:border-white/10 dark:bg-card dark:text-white',
        className
      )}
      {...props}
    />
  </PopoverPrimitive.Portal>
));
PopoverContent.displayName = 'PopoverContent';
