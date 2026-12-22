import React, { useState } from 'react';
import { Check, Link2, Rocket } from 'lucide-react';
import { ServiceDropdown, type DropdownService } from '../../components/dashboard/ServiceDropdown';
import { formatNaira } from '../../components/dashboard/ServiceKit';

/*
 * /demo/boost-dropdown — check the Boost Account "Choose Service" dropdown at mobile and desktop widths.
 * The phone frames are iframes of this page (?embed=1), so real mobile breakpoints apply.
 * Sample data only; no API calls.
 */

const SAMPLE: DropdownService[] = [
  { sku: 'ig-f-1', name: 'Instagram Followers — Real Mixed, Refill 30 Days, Instant Start', rate: 1850, min: 100, max: 100000 },
  { sku: 'ig-f-2', name: 'Instagram Followers [HQ] [Max 50K] [Lifetime refill] [Speed 5K/day] — Nigerian targeted accounts with profile pictures', rate: 3200, min: 50, max: 50000 },
  { sku: 'ig-f-3', name: 'Instagram Followers — Cheapest, No Refill', rate: 950, min: 10, max: 10000 },
  { sku: 'ig-l-1', name: 'Instagram Likes — Instant', rate: 420, min: 20, max: 200000 },
  { sku: 'ig-l-2', name: 'Instagram Likes + Impressions + Reach (bundle)', rate: 780, min: 50, max: 100000 },
  { sku: 'ig-v-1', name: 'Instagram Reel Views — 1M/day', rate: 60, min: 100, max: 10000000 },
  { sku: 'ig-s-1', name: 'Instagram Story Views — All stories', rate: 140, min: 100, max: 50000 },
  { sku: 'ig-c-1', name: 'Instagram Custom Comments (Nigerian names)', rate: 9800, min: 5, max: 1000 },
  { sku: 'ig-x-1', name: 'Instagram_Saves_Superlongunbrokenservicenamewithoutanyspacesatalltotestwrapping', rate: 300, min: 10, max: 20000 },
  { sku: 'ig-sh-1', name: 'Instagram Shares', rate: 260, min: 100, max: 1000000 },
];

const card = 'rounded-3xl border border-zinc-200 bg-white shadow-sm dark:border-white/[0.07] dark:bg-[#111113]';

const BoostCard: React.FC<{ withFieldsBelow: boolean }> = ({ withFieldsBelow }) => {
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [favorites] = useState<string[]>(['ig-l-1']);
  const service = SAMPLE.find((s) => s.sku === selectedService) || null;

  return (
    <section data-dropdown-boundary className={`${card} relative w-full min-w-0`}>
      <div className="space-y-6 p-4 sm:p-7">
        <div className="flex items-center gap-3">
          <span className="dx-accent flex h-10 w-10 items-center justify-center rounded-2xl">
            <Rocket className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-zinc-900 dark:text-white sm:text-lg">Boost Account</h2>
            <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">Instagram · Followers</p>
          </div>
        </div>

        <div className="relative z-20">
          <div className="mb-3 flex items-center gap-2.5">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                service ? 'dx-accent' : 'border border-zinc-300 text-zinc-500 dark:border-white/15 dark:text-zinc-400'
              }`}
            >
              {service ? <Check className="h-3 w-3" /> : 3}
            </span>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Choose Service</h3>
            <span className="ml-auto text-[11px] text-zinc-500 dark:text-zinc-400">{SAMPLE.length} available</span>
          </div>
          <ServiceDropdown services={SAMPLE} selectedSku={selectedService} onSelect={(s) => setSelectedService(s.sku)} favorites={favorites} formatPrice={formatNaira} />
        </div>

        {withFieldsBelow && (
          <>
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-zinc-900 dark:text-white">Link</span>
              <span className="relative block">
                <Link2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  placeholder="instagram.com/yourprofile"
                  className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-3 pl-11 pr-4 text-sm text-zinc-900 outline-none dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white"
                />
              </span>
            </label>
            <div className="flex items-center justify-between rounded-2xl bg-zinc-50 p-4 text-sm dark:bg-white/[0.03]">
              <span className="text-zinc-500 dark:text-zinc-400">Total</span>
              <span className="font-extrabold tabular-nums text-zinc-900 dark:text-white">{service ? formatNaira(service.rate) : '—'}</span>
            </div>
            <button type="button" className="dx-accent w-full rounded-2xl py-3.5 text-sm font-bold">
              Place order
            </button>
          </>
        )}
      </div>
    </section>
  );
};

const Cards: React.FC = () => (
  <div className="space-y-6">
    <div>
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Dropdown with fields below</p>
      <BoostCard withFieldsBelow />
    </div>
    <div>
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Dropdown near the card's bottom edge</p>
      <BoostCard withFieldsBelow={false} />
    </div>
  </div>
);

export const BoostDropdownDemo: React.FC = () => {
  const embed = new URLSearchParams(window.location.search).get('embed') === '1';

  if (embed) {
    return (
      <div className="min-h-screen bg-zinc-100 p-3 dark:bg-[#09090B]">
        <Cards />
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-zinc-100 px-4 py-8 dark:bg-[#09090B] sm:px-8">
      <meta name="robots" content="noindex" />
      <div className="mx-auto max-w-6xl space-y-10">
        <header>
          <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-white">Choose Service dropdown — demo</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Open each dropdown: it should stay inside its card, match the trigger width, scroll internally, and close on Escape or an outside tap.
          </p>
        </header>

        <section>
          <h2 className="mb-3 text-sm font-bold text-zinc-900 dark:text-white">Desktop</h2>
          <div className="max-w-2xl">
            <Cards />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-bold text-zinc-900 dark:text-white">Mobile (real breakpoints, in frames)</h2>
          <div className="flex flex-wrap gap-6">
            {[320, 360, 480].map((w) => (
              <figure key={w} className="shrink-0">
                <figcaption className="mb-2 text-xs font-semibold text-zinc-500">{w}px</figcaption>
                <iframe
                  title={`Dropdown at ${w}px`}
                  src="/demo/boost-dropdown?embed=1"
                  width={w}
                  height={760}
                  className="rounded-[2rem] border-8 border-zinc-900 bg-white dark:border-zinc-700"
                />
              </figure>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default BoostDropdownDemo;
