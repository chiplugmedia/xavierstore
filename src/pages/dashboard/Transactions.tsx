import React, { useState, useEffect, useMemo } from 'react';
import { dashboardService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { TransactionReceiptModal } from '../../components/common/TransactionReceiptModal';
import {
  Search,
  ArrowDown,
  ArrowUp,
  Receipt,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  X,
  Loader2
} from 'lucide-react';
import { PageHeader } from '../../components/dashboard/ServiceKit';
import { ArrowRightLeft as ArrowRightLeftIcon } from 'lucide-react';

interface EarningRow {
  id: number;
  type: string;
  amount: number | string;
  reference: string;
  date: string;
  time?: string;
  description?: string;
}

const POSITIVE_TYPES = new Set([
  'deposit',
  'first weekly roi',
  'weekly roi',
  'credit',
  'daily income',
]);

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const Transactions: React.FC = () => {
  const { user } = useAuth();
  const [earnings, setEarnings] = useState<EarningRow[]>([]);
  const [distinctTypes, setDistinctTypes] = useState<string[]>([]);
  const [credits, setCredits] = useState<number[]>(Array(7).fill(0));
  const [debits, setDebits] = useState<number[]>(Array(7).fill(0));

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [hoveredDay, setHoveredDay] = useState<{
    day: string;
    credit: number;
    debit: number;
  } | null>(null);

  const [selectedReceipt, setSelectedReceipt] = useState<EarningRow | null>(null);

  const itemsPerPage = 10;

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await dashboardService.getTransactions(true);
        const rows: EarningRow[] = res.data?.earnings || [];
        setEarnings(rows);

        if (res.data?.weeklyAnalytics) {
          setCredits(res.data.weeklyAnalytics.credits || Array(7).fill(0));
          setDebits(res.data.weeklyAnalytics.debits || Array(7).fill(0));
        }

        if (Array.isArray(res.data?.distinctTypes)) {
          setDistinctTypes(res.data.distinctTypes);
        } else {
          const uniq = Array.from(new Set(rows.map((r) => r.type).filter(Boolean))).sort();
          setDistinctTypes(uniq);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load transaction history');
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, []);

  const safeParseDate = (dateVal: any): Date | null => {
    if (!dateVal) return null;
    if (dateVal instanceof Date) return isNaN(dateVal.getTime()) ? null : dateVal;
    if (typeof dateVal === 'string') {
      let d = new Date(dateVal);
      if (!isNaN(d.getTime())) return d;
      d = new Date(dateVal.trim().replace(' ', 'T'));
      if (!isNaN(d.getTime())) return d;
      d = new Date(dateVal.trim().replace(/-/g, '/'));
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  const toFilterDate = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = safeParseDate(dateStr);
    if (!d || isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '-';
    const d = safeParseDate(dateStr);
    if (!d || isNaN(d.getTime())) return '-';
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const getGroupLabel = (filterDate: string) => {
    if (!filterDate) return 'Earlier';
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const yesterdayStr = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;

    if (filterDate === todayStr) return 'Today';
    if (filterDate === yesterdayStr) return 'Yesterday';

    const d = new Date(`${filterDate}T00:00:00`);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const isCredit = (type: string) => POSITIVE_TYPES.has(String(type || '').toLowerCase());

  const formatNaira = (val: number) =>
    `₦${val.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return earnings.filter((item) => {
      const fDate = toFilterDate(item.date);
      if (dateFilter && fDate !== dateFilter) return false;
      if (typeFilter && item.type !== typeFilter) return false;
      if (q) {
        const text = `${item.type || ''} ${item.reference || ''} ${item.description || ''} ${item.amount || ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [earnings, search, dateFilter, typeFilter]);

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage) || 1;
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedTransactions = useMemo(() => {
    const start = (safePage - 1) * itemsPerPage;
    return filteredTransactions.slice(start, start + itemsPerPage);
  }, [filteredTransactions, safePage]);

  const groupedTransactions = useMemo(() => {
    const groups: Array<{ label: string; items: EarningRow[] }> = [];
    for (const item of paginatedTransactions) {
      const label = getGroupLabel(toFilterDate(item.date));
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(item);
      } else {
        groups.push({ label, items: [item] });
      }
    }
    return groups;
  }, [paginatedTransactions]);

  const maxChartVal = Math.max(1000, ...credits, ...debits);

  return (
    <section className="dx-stagger mx-auto max-w-6xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={ArrowRightLeftIcon} title="Transactions" subtitle="Every payment in and out of your wallet." />

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-400 flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: ANALYTICS CHART */}
        <div className="lg:col-span-7 order-2 lg:order-1 space-y-4">
          <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">
                  Transaction Analytics
                </h3>
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Activity Overview
                </span>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-5 mb-4 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]"></span>
                  <span className="text-zinc-500 dark:text-zinc-400 font-medium">Credit (₦)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]"></span>
                  <span className="text-zinc-500 dark:text-zinc-400 font-medium">Debit (₦)</span>
                </div>
              </div>

              <div className="relative w-full h-72 flex flex-col justify-end pt-6">
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                  <div className="border-b border-zinc-400 w-full"></div>
                  <div className="border-b border-zinc-400 w-full"></div>
                  <div className="border-b border-zinc-400 w-full"></div>
                  <div className="border-b border-zinc-400 w-full"></div>
                </div>

                {hoveredDay && (
                  <div className="absolute top-1 right-2 bg-zinc-900/90 text-white text-[11px] py-1.5 px-3 rounded-lg shadow-lg z-20 pointer-events-none flex items-center gap-3">
                    <span className="font-bold">{hoveredDay.day}:</span>
                    <span className="text-emerald-400">+{formatNaira(hoveredDay.credit)}</span>
                    <span className="text-rose-400">-{formatNaira(hoveredDay.debit)}</span>
                  </div>
                )}

                <div className="relative z-10 grid grid-cols-7 gap-2 sm:gap-4 h-56 items-end px-2">
                  {DAYS.map((day, idx) => {
                    const c = credits[idx] || 0;
                    const d = debits[idx] || 0;
                    const cHeight = maxChartVal > 0 ? Math.min(100, Math.max(c > 0 ? 6 : 3, (c / maxChartVal) * 100)) : 3;
                    const dHeight = maxChartVal > 0 ? Math.min(100, Math.max(d > 0 ? 6 : 3, (d / maxChartVal) * 100)) : 3;

                    return (
                      <div
                        key={day}
                        onClick={() => setHoveredDay((cur) => (cur?.day === day ? null : { day, credit: c, debit: d }))}
                        className="flex flex-col items-center h-full justify-end cursor-pointer group"
                      >
                        <div className="flex items-end gap-1 sm:gap-1.5 w-full justify-center h-full">
                          <div
                            style={{ height: `${cHeight}%` }}
                            className="w-2.5 sm:w-4 bg-[#10b981] rounded-t-md transition-all duration-300"
                          />
                          <div
                            style={{ height: `${dHeight}%` }}
                            className="w-2.5 sm:w-4 bg-[#ef4444] rounded-t-md transition-all duration-300"
                          />
                        </div>
                        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-2">
                          {day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

        {/* RIGHT: FILTERS & TRANSACTIONS LIST */}
        <div className="lg:col-span-5 order-1 lg:order-2 space-y-4">
          {/* Filter Box */}
          <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-5">
            <div className="relative mb-4">
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search transactions"
                className="w-full h-12 pl-12 pr-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-brand dark:focus:ring-brand/40"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            </div>

            <div className="grid grid-cols-[0.9fr_1.4fr] gap-4">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-11 px-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white text-xs sm:text-sm font-medium focus:ring-2 focus:ring-brand dark:focus:ring-brand/40 outline-none"
              />

              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white text-xs sm:text-sm font-medium focus:ring-2 focus:ring-brand dark:focus:ring-brand/40 outline-none"
              >
                <option value="">All Types</option>
                {distinctTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Transaction List */}
          <div className="mb-[80px]">
            <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl overflow-hidden">
                {earnings.length === 0 ? (
                  <div className="p-8 text-center">
                    <Receipt className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" />
                    <p className="text-zinc-500 dark:text-zinc-400 text-sm">
                      No transactions found.
                    </p>
                  </div>
                ) : filteredTransactions.length === 0 ? (
                  <div className="p-8 text-center">
                    <Receipt className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" />
                    <p className="text-zinc-500 dark:text-zinc-400 text-sm">
                      No matching transactions found.
                    </p>
                  </div>
                ) : (
                  <div>
                    {groupedTransactions.map((group) => (
                      <div key={group.label}>
                        <div className="px-5 pt-4 pb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500 bg-zinc-50 dark:bg-zinc-800/60">
                          {group.label}
                        </div>
                        <div className="divide-y divide-zinc-100 dark:divide-zinc-700">
                          {group.items.map((row) => {
                            const credit = isCredit(row.type);
                            const amt = Number(row.amount || 0);
                            const iconBg = credit
                              ? 'bg-green-100 dark:bg-green-900/20'
                              : 'bg-red-100 dark:bg-red-900/20';
                            const iconColor = credit
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-red-600 dark:text-red-400';
                            const amountColor = credit
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-red-600 dark:text-red-400';
                            const statusClass = credit
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';

                            return (
                              <button
                                key={row.id || row.reference}
                                type="button"
                                onClick={() => setSelectedReceipt(row)}
                                className="w-full text-left flex items-center justify-between gap-3 px-5 py-4 cursor-pointer transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className={`w-11 h-11 shrink-0 rounded-xl ${iconBg} flex items-center justify-center`}
                                  >
                                    {credit ? (
                                      <ArrowDown className={`w-4 h-4 ${iconColor}`} />
                                    ) : (
                                      <ArrowUp className={`w-4 h-4 ${iconColor}`} />
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    <h4 className="font-medium text-zinc-900 dark:text-white truncate text-sm">
                                      {row.type}
                                    </h4>
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                      {formatTime(row.date)}
                                    </p>
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  <p className={`font-semibold text-sm ${amountColor}`}>
                                    {credit ? '+' : '-'}
                                    {formatNaira(Math.abs(amt))}
                                  </p>
                                  <span
                                    className={`inline-block text-xs ${statusClass} px-2 py-0.5 rounded-full mt-1 font-medium`}
                                  >
                                    {credit ? 'Credited' : 'Debited'}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    {/* Pagination Controls */}
                    <div className="flex items-center justify-between px-5 py-4 border-t border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/40">
                      <button
                        type="button"
                        disabled={safePage === 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Previous
                      </button>
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Page {safePage} of {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        Next <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

      {/* Unique Transaction Receipt Modal */}
      <TransactionReceiptModal
        isOpen={!!selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        transaction={selectedReceipt}
        currentUser={user}
      />
    </section>
  );
};
