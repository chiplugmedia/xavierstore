import * as React from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { cn } from '@/lib/utils';

/*
 * Searchable select (shadcn "combobox" pattern) on a Radix Popover.
 * The list is portalled, exactly as wide as the trigger, never wider than the screen,
 * flips above when there is no room below, and scrolls inside itself — so it can't push
 * or overflow the card it sits in.
 */

export type ComboboxProps<T> = {
  items: T[];
  value: string | null;
  onChange: (item: T) => void;
  getKey: (item: T) => string;
  /** row content inside the list */
  renderItem: (item: T, selected: boolean) => React.ReactNode;
  /** what the closed trigger shows for the selected item */
  renderValue?: (item: T) => React.ReactNode;
  placeholder?: React.ReactNode;
  /** controlled search text; leave out to hide the search box */
  query?: string;
  onQueryChange?: (q: string) => void;
  searchPlaceholder?: string;
  emptyText?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  /** the full selected item (when it may be filtered out of `items`) */
  selectedItem?: T | null;
  'aria-label'?: string;
};

export function Combobox<T>({
  items,
  value,
  onChange,
  getKey,
  renderItem,
  renderValue,
  placeholder = 'Select…',
  query,
  onQueryChange,
  searchPlaceholder = 'Search…',
  emptyText = 'Nothing found.',
  disabled,
  className,
  selectedItem,
  ...rest
}: ComboboxProps<T>) {
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const [kbd, setKbd] = React.useState(false); // show the highlight only while using arrow keys
  const listRef = React.useRef<HTMLDivElement>(null);
  const listId = React.useId();
  const selected = selectedItem ?? items.find((i) => getKey(i) === value) ?? null;

  // highlight the selected row (or the first one) when opening / filtering
  React.useEffect(() => {
    if (!open) return setKbd(false);
    const idx = items.findIndex((i) => getKey(i) === value);
    setActive(idx >= 0 ? idx : 0);
  }, [open, items.length, query]);

  React.useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const pick = (item: T) => {
    onChange(item);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!items.length) return;
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) setKbd(true);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActive(items.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[active]) pick(items[active]);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild disabled={disabled}>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={rest['aria-label']}
          className={cn(
            'flex w-full min-w-0 items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-left text-sm text-zinc-900 outline-none transition-all active:scale-[0.99] disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white',
            'focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/5 dark:focus-visible:border-brand dark:focus-visible:ring-brand/5',
            open && 'border-zinc-900 dark:border-white/40',
            className
          )}
        >
          <span className="min-w-0 flex-1">{selected ? (renderValue ? renderValue(selected) : renderItem(selected, true)) : <span className="text-zinc-400 dark:text-zinc-500">{placeholder}</span>}</span>
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200', open && 'rotate-180')} />
        </button>
      </PopoverTrigger>
      <PopoverContent matchTriggerWidth className="flex flex-col p-0" onOpenAutoFocus={(e) => onQueryChange === undefined && e.preventDefault()} onKeyDown={onKeyDown}>
        {onQueryChange && (
          <div className="relative shrink-0 border-b border-zinc-100 dark:border-white/[0.06]">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              autoFocus
              value={query ?? ''}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-controls={listId}
              className="w-full bg-transparent py-3 pl-11 pr-4 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-white"
            />
          </div>
        )}
        <div ref={listRef} id={listId} role="listbox" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]" style={{ maxHeight: 'min(22rem, 60dvh)' }}>
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-zinc-500">{emptyText}</p>
          ) : (
            items.map((item, i) => {
              const key = getKey(item);
              const isSel = key === value;
              return (
                <div
                  key={key}
                  role="option"
                  aria-selected={isSel}
                  data-index={i}
                  onClick={() => pick(item)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm active:scale-[0.99] active:bg-zinc-100 dark:active:bg-white/[0.06]',
                    kbd && i === active && 'bg-zinc-100 dark:bg-white/[0.06]',
                    isSel && 'font-semibold'
                  )}
                >
                  <span className="min-w-0 flex-1">{renderItem(item, isSel)}</span>
                  <Check className={cn('h-4 w-4 shrink-0', isSel ? 'opacity-100' : 'opacity-0')} />
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
