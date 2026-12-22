import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Receipt } from 'lucide-react';
import { VtuSettingsCard } from '../../components/admin/VtuSettingsCard';
import { VtuPriceList } from '../../components/admin/VtuPriceList';

/** Admin → Service Provider → Bill Payment: WhogoPay key, on/off and the price list */
export const BillsProvider: React.FC = () => (
  <div className="space-y-6 pb-10">
    <div className="px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <ol className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <li><Link to="/admin">Dashboard</Link></li>
        <li className="text-slate-400 dark:text-slate-600">/</li>
        <li>Service Provider</li>
        <li className="text-slate-400 dark:text-slate-600">/</li>
        <li className="font-medium text-slate-900 dark:text-white">Bill Payment</li>
      </ol>
      <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 dark:text-white">Bill Payment · WhogoPay</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Airtime, data, electricity, cable TV, WAEC PINs and betting top-ups, paid from users’ wallets through WhogoPay.
      </p>
    </div>

    <div className="grid max-w-3xl gap-4 px-4 sm:px-6 lg:px-8">
      <VtuSettingsCard />
      <Link
        to="/admin/bills"
        className="flex items-center gap-3 rounded-3xl border border-zinc-200 bg-white p-5 dark:border-white/5 dark:bg-[#111113]"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-900 dark:bg-white/[0.06] dark:text-white">
          <Receipt className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-zinc-900 dark:text-white">Bills Orders</span>
          <span className="block text-xs text-zinc-500 dark:text-zinc-400">See every bill payment, and refund or complete the ones being checked.</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400" />
      </Link>
    </div>

    <div className="px-4 sm:px-6 lg:px-8">
      <VtuPriceList />
    </div>
  </div>
);

export default BillsProvider;
