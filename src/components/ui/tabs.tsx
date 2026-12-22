import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

/* shadcn/ui Tabs on Radix (arrow-key navigation, aria roles), underline style to match the dashboard */

export const Tabs = TabsPrimitive.Root;

export const TabsList = React.forwardRef<React.ElementRef<typeof TabsPrimitive.List>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(
  ({ className, ...props }, ref) => (
    <TabsPrimitive.List ref={ref} className={cn('mb-6 flex overflow-x-auto border-b border-zinc-200 [scrollbar-width:none] dark:border-zinc-800', className)} {...props} />
  )
);
TabsList.displayName = 'TabsList';

export const TabsTrigger = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Trigger>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>>(
  ({ className, ...props }, ref) => (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        'flex shrink-0 items-center gap-2 border-b-2 border-transparent px-4 pb-3.5 text-sm font-semibold text-zinc-500 outline-none transition-colors focus-visible:text-zinc-900 dark:text-zinc-400 dark:focus-visible:text-white',
        'data-[state=active]:border-zinc-950 data-[state=active]:text-zinc-950 dark:data-[state=active]:border-zinc-300 dark:data-[state=active]:text-zinc-300',
        className
      )}
      {...props}
    />
  )
);
TabsTrigger.displayName = 'TabsTrigger';

export const TabsContent = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Content>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>>(
  ({ className, ...props }, ref) => <TabsPrimitive.Content ref={ref} className={cn('dx-tab-in outline-none', className)} {...props} />
);
TabsContent.displayName = 'TabsContent';
