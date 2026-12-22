import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Star } from 'lucide-react';

/*
 * "Choose Service" dropdown for Boost Account.
 *
 * The menu is absolutely positioned inside a `relative` wrapper (no portal, no fixed
 * positioning), so it lives inside the card:
 *   - width = trigger width (left-0 right-0)
 *   - max-h 280px (240px on small phones), scrolls internally
 *   - it also measures the room left inside the boundary card and caps its height to it,
 *     opening upward when there's more room above — so it never sticks out of the card
 *   - out of normal flow: opening it never pushes content or changes the card's size
 * Closes on Escape, outside click/tap, or picking a service.
 */

export type DropdownService = { sku: string; name: string; rate: number; min: number; max: number };

/** One layout for the selected service (in the trigger) and every option — identical on mobile and desktop */
const ServiceRow: React.FC<{ s: DropdownService; price: string; selected?: boolean; favorite?: boolean }> = ({ s, price, selected, favorite }) => (
  <span className="flex min-w-0 flex-1 items-center gap-3">
    <span className="min-w-0 flex-1">
      <span className={`line-clamp-2 break-words text-sm text-zinc-900 dark:text-white ${selected ? 'font-semibold' : ''}`}>
        {favorite && <Star className="mr-1 inline h-3.5 w-3.5 fill-current" />}
        {s.name}
      </span>
      <span className="mt-0.5 block text-[11px] text-zinc-500 dark:text-zinc-400">
        Min {s.min.toLocaleString()} · Max {s.max.toLocaleString()}
      </span>
    </span>
    <span className="shrink-0 text-right">
      <span className="block text-sm font-extrabold tabular-nums text-zinc-900 dark:text-white">{price}</span>
      <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">per 1k</span>
    </span>
  </span>
);

const MAX_H = 280;
const MAX_H_SMALL = 240; // < 480px wide
const GAP = 8;

type Props<T extends DropdownService> = {
  services: T[];
  selectedSku: string | null;
  onSelect: (s: T) => void;
  favorites?: string[];
  formatPrice: (n: number) => string;
  /** CSS selector of the card it must stay inside (closest ancestor) */
  boundarySelector?: string;
  placeholder?: string;
};

export function ServiceDropdown<T extends DropdownService>({
  services,
  selectedSku,
  onSelect,
  favorites = [],
  formatPrice,
  boundarySelector = '[data-dropdown-boundary]',
  placeholder,
}: Props<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const [placement, setPlacement] = useState<{ up: boolean; maxH: number }>({ up: false, maxH: MAX_H });

  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const selectedService = services.find((s) => s.sku === selectedSku) || null;
  const showSearch = services.length > 6;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? services.filter((s) => s.name.toLowerCase().includes(q)) : services;
    return [...list].sort((a, b) => Number(favorites.includes(b.sku)) - Number(favorites.includes(a.sku)));
  }, [services, query, favorites]);

  const close = useCallback((refocus = false) => {
    setIsOpen(false);
    setQuery('');
    setActive(-1);
    if (refocus) triggerRef.current?.focus();
  }, []);

  /* fit inside the card: room below vs above the trigger, within the boundary and the viewport */
  const measure = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const t = trigger.getBoundingClientRect();
    const card = (wrapRef.current?.closest(boundarySelector) as HTMLElement | null)?.getBoundingClientRect();
    const bottomEdge = Math.min(card ? card.bottom - 12 : Infinity, window.innerHeight - 8);
    const topEdge = Math.max(card ? card.top + 12 : -Infinity, 8);
    const below = bottomEdge - t.bottom - GAP;
    const above = t.top - topEdge - GAP;
    const cap = window.innerWidth < 480 ? MAX_H_SMALL : MAX_H;
    const up = below < Math.min(cap, 180) && above > below;
    setPlacement({ up, maxH: Math.max(120, Math.min(cap, up ? above : below)) });
  }, [boundarySelector]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [isOpen, measure]);

  /* outside click / tap (mouse, touch, pen) + Escape */
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: Event) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, close]);

  // keep the keyboard-highlighted option in view
  useEffect(() => {
    if (!isOpen || active < 0) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, isOpen]);

  // opening scrolls the selected option into view; mouse/keyboard users get the search box focused
  // (not on touch screens — the on-screen keyboard would cover the list)
  useEffect(() => {
    if (!isOpen) return;
    if (!window.matchMedia?.('(pointer: coarse)').matches) searchRef.current?.focus({ preventScroll: true });
    const i = shown.findIndex((s) => s.sku === selectedSku);
    if (i >= 0) requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-index="${i}"]`)?.scrollIntoView({ block: 'nearest' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const pick = (s: T) => {
    setIsOpen(false);
    setQuery('');
    setActive(-1);
    onSelect(s);
    triggerRef.current?.focus();
  };

  const onListKeys = (e: React.KeyboardEvent) => {
    if (!shown.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, shown.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      pick(shown[active]);
    } else if (e.key === 'Tab') {
      close();
    }
  };

  return (
    <div ref={wrapRef} className="relative w-full min-w-0" onKeyDown={isOpen ? onListKeys : undefined}>
      {/* trigger */}
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        onKeyDown={(e) => {
          if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            setIsOpen(true);
            setActive(0);
          }
        }}
        className={`flex w-full min-w-0 items-center gap-3 rounded-2xl border bg-zinc-50 px-4 py-3 text-left text-sm outline-none transition-all duration-150 ease-out active:scale-[0.99] dark:bg-white/[0.03] ${
          isOpen
            ? 'border-zinc-900 ring-4 ring-zinc-900/5 dark:border-white/40 dark:ring-white/5'
            : 'border-zinc-200 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/5 dark:border-white/[0.08] dark:focus-visible:border-brand'
        }`}
      >
        {selectedService ? (
          <ServiceRow s={selectedService} price={formatPrice(selectedService.rate)} selected favorite={favorites.includes(selectedService.sku)} />
        ) : (
          <span className="min-w-0 flex-1 py-2 text-zinc-400 dark:text-zinc-500">{placeholder || `Choose from ${services.length} services`}</span>
        )}
        <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 ease-out ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* menu: absolute, inside the card, same width as the trigger */}
      <div
        className={`absolute left-0 right-0 z-30 flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl shadow-black/10 transition-all duration-150 ease-out dark:border-white/10 dark:bg-[#141417] ${
          placement.up ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top'
        } ${isOpen ? 'visible translate-y-0 scale-100 opacity-100' : `pointer-events-none invisible scale-[0.98] opacity-0 ${placement.up ? 'translate-y-1' : '-translate-y-1'}`}`}
        style={{ maxHeight: placement.maxH }}
      >
        {showSearch && (
          <div className="relative shrink-0 border-b border-zinc-100 dark:border-white/[0.06]">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              ref={searchRef}
              tabIndex={isOpen ? 0 : -1}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              placeholder="Search services…"
              aria-label="Search services"
              aria-controls={listId}
              className="w-full bg-transparent py-3 pl-11 pr-4 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-white"
            />
          </div>
        )}
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Services"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]"
        >
          {shown.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-zinc-500" role="presentation">
              No services found.
            </li>
          ) : (
            shown.map((s, i) => {
              const selected = s.sku === selectedSku;
              return (
                <li
                  key={s.sku}
                  role="option"
                  aria-selected={selected}
                  data-index={i}
                  tabIndex={-1}
                  onClick={() => pick(s)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm transition-colors duration-150 active:bg-zinc-100 dark:active:bg-white/[0.06] ${
                    i === active ? 'bg-zinc-100 dark:bg-white/[0.06]' : selected ? 'bg-zinc-50 dark:bg-white/[0.03]' : ''
                  }`}
                >
                  <ServiceRow s={s} price={formatPrice(s.rate)} selected={selected} favorite={favorites.includes(s.sku)} />
                  <Check className={`h-4 w-4 shrink-0 ${selected ? 'opacity-100' : 'opacity-0'}`} />
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
