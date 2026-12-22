import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/*
 * shadcn/ui-style Dialog on Radix (focus trap, Esc, scroll lock, aria) animated with Framer Motion.
 * Mobile: bottom sheet. sm and up: centred card. No blur (brand rule).
 *
 *   <Modal open={open} onClose={() => setOpen(false)} title="Confirm order">…</Modal>
 */

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export const DialogTitle = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Title>, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>>(
  ({ className, ...props }, ref) => <DialogPrimitive.Title ref={ref} className={cn('text-lg font-bold text-zinc-900 dark:text-white', className)} {...props} />
);
DialogTitle.displayName = 'DialogTitle';

export const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => <DialogPrimitive.Description ref={ref} className={cn('mt-1 text-sm text-zinc-500 dark:text-zinc-400', className)} {...props} />);
DialogDescription.displayName = 'DialogDescription';

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  /** visible heading; when omitted a screen-reader-only title is used */
  title?: React.ReactNode;
  srTitle?: string;
  /** the children render their own <DialogTitle> */
  titleInChildren?: boolean;
  description?: React.ReactNode;
  /** false = backdrop click / Esc do nothing (e.g. while submitting) */
  dismissible?: boolean;
  showClose?: boolean;
  className?: string;
  /** stack above other overlays */
  zIndex?: number;
  children?: React.ReactNode;
};

export const Modal: React.FC<ModalProps> = ({ open, onClose, title, srTitle, titleInChildren, description, dismissible = true, showClose = true, className, zIndex = 60, children }) => {
  const reduce = useReducedMotion();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && dismissible && onClose()}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 bg-black/55"
                style={{ zIndex }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </DialogPrimitive.Overlay>
            <div className="pointer-events-none fixed inset-0 flex items-end justify-center sm:items-center sm:p-4" style={{ zIndex: zIndex + 1 }}>
              <DialogPrimitive.Content
                asChild
                forceMount
                {...(description ? {} : { 'aria-describedby': undefined })}
                onPointerDownOutside={(e) => !dismissible && e.preventDefault()}
                onEscapeKeyDown={(e) => !dismissible && e.preventDefault()}
              >
                <motion.div
                  className={cn(
                    'pointer-events-auto relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border border-zinc-200 bg-white p-6 shadow-2xl outline-none dark:border-white/10 dark:bg-card sm:max-w-md sm:rounded-3xl',
                    'pb-[max(1.5rem,env(safe-area-inset-bottom))]',
                    className
                  )}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 32, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.8 }}
                >
                  {titleInChildren ? null : title ? (
                    <DialogTitle className={showClose ? 'pr-8' : ''}>{title}</DialogTitle>
                  ) : (
                    <DialogPrimitive.Title className="sr-only">{srTitle || 'Dialog'}</DialogPrimitive.Title>
                  )}
                  {description ? <DialogDescription>{description}</DialogDescription> : null}
                  {showClose && dismissible && (
                    <DialogPrimitive.Close className="absolute right-4 top-4 rounded-full p-1.5 text-zinc-400 outline-none active:scale-90 focus-visible:ring-2 focus-visible:ring-zinc-400" aria-label="Close">
                      <X className="h-5 w-5" />
                    </DialogPrimitive.Close>
                  )}
                  {children}
                </motion.div>
              </DialogPrimitive.Content>
            </div>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
};
