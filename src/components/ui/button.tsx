import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/* shadcn/ui Button in the brand palette (black / white / silver). No hover styles by design. */
export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:ring-4 focus-visible:ring-brand/10 dark:focus-visible:ring-brand/15 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'dx-accent text-white shadow-md',
        outline: 'border border-zinc-200 bg-white text-zinc-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-white',
        secondary: 'bg-zinc-100 text-zinc-900 dark:bg-white/[0.06] dark:text-white',
        ghost: 'text-zinc-700 dark:text-zinc-200',
        destructive: 'bg-rose-600 text-white shadow-md',
      },
      size: {
        default: 'h-11 rounded-xl px-5 text-sm',
        sm: 'h-9 rounded-lg px-3 text-xs',
        lg: 'h-12 rounded-xl px-6 text-sm',
        icon: 'h-9 w-9 rounded-full',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = 'Button';
