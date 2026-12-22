import React from 'react';
import { Link } from 'react-router-dom';
import { Smartphone, MessageSquareText, Clock, Rocket, ShoppingBag, ArrowRight } from 'lucide-react';
import { PageHeader, cardCls } from '../../components/dashboard/ServiceKit';

/**
 * User dashboard → Buy Number, while the service is paused.
 * Shown in place of BuyNumber.tsx (kept intact for when numbers go live again:
 * swap the /dashboard/buy-number route in App.tsx back to <BuyNumber />).
 */
export const BuyNumberComingSoon: React.FC = () => (
  <div className="mx-auto max-w-3xl space-y-6 pb-28 lg:pb-10">
    <PageHeader icon={Smartphone} title="Buy Number" subtitle="Virtual numbers to receive SMS verification codes." />

    <section
      className={`${cardCls} dx-reveal relative overflow-hidden p-8 text-center sm:p-12`}
      style={{ ['--d' as any]: '80ms' }}
    >
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.18)_0%,rgba(37,99,235,0)_65%)]" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,rgba(37,99,235,0)_65%)]" />

      <div className="relative">
        <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
          <span className="dx-pulse-ring absolute inset-0 rounded-3xl" />
          <span className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-brand text-white shadow-lg shadow-brand/30">
            <Smartphone className="h-9 w-9" />
          </span>
          <span className="dx-float absolute -right-3 -top-2 flex h-9 w-9 items-center justify-center rounded-2xl border border-brand/20 bg-white text-brand shadow-md dark:bg-[#141417]">
            <MessageSquareText className="h-4 w-4" />
          </span>
        </div>

        <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
          <Clock className="h-3.5 w-3.5" /> Coming soon
        </span>
        <h2 className="mt-3 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          Virtual numbers are on the way
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          We’re getting Buy Number ready so you can receive SMS verification codes in seconds. Check back soon. In the meantime,
          everything else is open.
        </p>

        <div className="mx-auto mt-8 grid max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            to="/dashboard/boost"
            className="flex items-center justify-between gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-bold text-white shadow-sm transition-transform hover:bg-brand-600 active:scale-[0.98]"
          >
            <span className="flex items-center gap-2"><Rocket className="h-4 w-4" /> Boost socials</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/dashboard/buy-account"
            className="flex items-center justify-between gap-2 rounded-2xl border border-brand/40 px-4 py-3 text-sm font-bold text-brand transition-transform hover:bg-brand/10 active:scale-[0.98]"
          >
            <span className="flex items-center gap-2"><ShoppingBag className="h-4 w-4" /> Buy accounts</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  </div>
);

export default BuyNumberComingSoon;
