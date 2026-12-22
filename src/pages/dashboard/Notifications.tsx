import React, { useState, useEffect, useMemo } from 'react';
import { dashboardService } from '../../services/api';
import {
  Bell,
  Calendar,
  Receipt,
  ShieldCheck,
  ArrowDownLeft,
  Megaphone,
  UserCheck,
  Coins,
  Award,
  CheckCircle2,
  Clock,
  Car,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { PageHeader, cardCls } from '../../components/dashboard/ServiceKit';

interface Notification {
  id: number | string;
  title: string;
  message: string;
  date: string;
  type?: string;
  badge?: string;
}

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateString;
  }
}

export const Notifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await dashboardService.getNotifications();
      const notifs = res.data?.notifications || res.data?.data?.notifications || [];
      setNotifications(notifs);
      setCurrentPage(1);
    } catch (err: any) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const [filter, setFilter] = useState<string>('all');

  const FILTERS: { id: string; label: string; match: (t?: string) => boolean }[] = [
    { id: 'all', label: 'All', match: () => true },
    { id: 'money', label: 'Money', match: (t) => t === 'deposit' || t === 'transaction' || t === 'earning' || t === 'reward' },
    { id: 'security', label: 'Security', match: (t) => t === 'security' || t === 'registration' },
    { id: 'other', label: 'Updates', match: (t) => !['deposit', 'transaction', 'earning', 'reward', 'security', 'registration'].includes(t || '') },
  ];
  const activeFilter = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];
  const filtered = useMemo(() => notifications.filter((n) => activeFilter.match(n.type)), [notifications, activeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));

  const paginatedNotifications = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filtered.slice(start, start + itemsPerPage);
  }, [filtered, currentPage]);

  // Group the current page by day
  const groups = useMemo(() => {
    const out: { label: string; items: Notification[] }[] = [];
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    paginatedNotifications.forEach((n) => {
      const d = new Date(n.date);
      const key = isNaN(d.getTime()) ? 'Earlier' : d.toDateString() === today ? 'Today' : d.toDateString() === yesterday ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
      const g = out.find((x) => x.label === key);
      if (g) g.items.push(n);
      else out.push({ label: key, items: [n] });
    });
    return out;
  }, [paginatedNotifications]);

  const ICONS: Record<string, React.ElementType> = {
    registration: UserCheck,
    security: ShieldCheck,
    deposit: ArrowDownLeft,
    earning: Coins,
    reward: Award,
    remittance: Car,
    transaction: Receipt,
  };
  const renderIcon = (type?: string, highlight = false) => {
    const Icon = ICONS[type || ''] || Megaphone;
    return (
      <span
        className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
          highlight ? 'dx-accent shadow-lg shadow-black/15' : 'border border-zinc-200 bg-white text-zinc-900 dark:border-white/10 dark:bg-[#18181b] dark:text-white'
        }`}
      >
        <Icon className="h-5 w-5" />
      </span>
    );
  };

  // Badge pill color
  const renderBadge = (badge?: string, type?: string) => {
    if (!badge) return null;
    const b = badge.toLowerCase();

    let colorClasses = 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700';

    if (b.includes('success') || b.includes('approved') || b.includes('paid') || b.includes('created') || b.includes('verified')) {
      colorClasses = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30';
    } else if (b.includes('processing') || b.includes('pending') || b.includes('scheduled')) {
      colorClasses = 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border-amber-200 dark:border-amber-500/30';
    } else if (b.includes('rejected') || b.includes('cancelled') || b.includes('declined') || b.includes('failed')) {
      colorClasses = 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 border-rose-200 dark:border-rose-500/30';
    } else if (b.includes('active')) {
      colorClasses = 'bg-zinc-100 text-zinc-900 dark:bg-white/4 dark:text-zinc-300 border-zinc-200 dark:border-white/18';
    } else if (b.includes('credited') || b.includes('bonus')) {
      colorClasses = 'bg-zinc-100 text-zinc-900 dark:bg-white/4 dark:text-zinc-300 border-zinc-200 dark:border-white/18';
    } else if (b.includes('announcement')) {
      colorClasses = 'bg-zinc-100 text-zinc-900 dark:bg-white/4 dark:text-zinc-300 border-zinc-200 dark:border-white/18';
    }

    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${colorClasses}`}>
        {badge}
      </span>
    );
  };

  let idx = 0;
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={Bell} title="Notifications" subtitle="Your deposits, payments and account updates in one timeline." onRefresh={fetchNotifications} />

      {/* filters */}
      <div className="dx-reveal -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none]" style={{ ['--d' as any]: '60ms' }}>
        {FILTERS.map((f) => {
          const count = notifications.filter((n) => f.match(n.type)).length;
          const active = f.id === filter;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => { setFilter(f.id); setCurrentPage(1); }}
              aria-pressed={active}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
                active
                  ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white'
                  : 'border-zinc-200 bg-white text-zinc-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300'
              }`}
            >
              {f.label}
              <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20 dark:bg-black/10' : 'bg-zinc-100 dark:bg-white/[0.06]'}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="dx-reveal flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
          <span>{error}</span>
          <button onClick={fetchNotifications} className="text-xs font-semibold underline">Try again</button>
        </div>
      )}

      {loading && notifications.length === 0 ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${cardCls} flex items-start gap-4 p-5`}>
              <span className="h-11 w-11 shrink-0 animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.06]" />
              <div className="flex-1 space-y-2">
                <span className="block h-4 w-1/3 animate-pulse rounded bg-zinc-100 dark:bg-white/[0.06]" />
                <span className="block h-3 w-3/4 animate-pulse rounded bg-zinc-100 dark:bg-white/[0.06]" />
              </div>
            </div>
          ))}
        </div>
      ) : paginatedNotifications.length === 0 ? (
        <div className={`${cardCls} dx-reveal p-12 text-center`}>
          <span className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center">
            <span className="dx-pulse-ring absolute inset-0 rounded-2xl" />
            <span className="dx-accent dx-float relative flex h-16 w-16 items-center justify-center rounded-2xl">
              <CheckCircle2 className="h-8 w-8" />
            </span>
          </span>
          <h3 className="text-base font-bold text-zinc-900 dark:text-white">All caught up!</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500 dark:text-zinc-400">New deposits, payments and account updates will appear here.</p>
        </div>
      ) : (
        <div key={`${filter}-${currentPage}`} className="space-y-6">
          {groups.map((g) => (
            <section key={g.label}>
              <p className="dx-reveal mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">{g.label}</p>
              <ol className="relative space-y-3">
                <span className="absolute bottom-4 left-[1.375rem] top-4 w-px bg-gradient-to-b from-zinc-300 via-zinc-200 to-transparent dark:from-white/20 dark:via-white/10" />
                {g.items.map((n) => {
                  const i = idx++;
                  return (
                    <li key={n.id} className="dx-reveal relative flex items-start gap-3.5 sm:gap-4" style={{ ['--d' as any]: `${Math.min(i, 10) * 60}ms` }}>
                      {renderIcon(n.type, currentPage === 1 && i === 0 && filter === 'all')}
                      <div className={`${cardCls} min-w-0 flex-1 space-y-1.5 p-4 sm:p-5`}>
                        <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-center">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold tracking-tight text-zinc-900 dark:text-white sm:text-base">{n.title}</h3>
                            {renderBadge(n.badge, n.type)}
                          </div>
                          <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-zinc-400 dark:text-zinc-500">
                            <Clock className="h-3.5 w-3.5" />
                            {formatRelativeTime(n.date)}
                          </span>
                        </div>
                        <p className="whitespace-pre-line text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-sm">{n.message}</p>
                        <p className="flex items-center gap-1 pt-1 font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                          <Calendar className="h-3 w-3" />
                          {n.date ? new Date(n.date).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}

      {filtered.length > itemsPerPage && (
        <div className={`${cardCls} flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center`}>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Showing <b className="text-zinc-900 dark:text-white">{(currentPage - 1) * itemsPerPage + 1}</b>–
            <b className="text-zinc-900 dark:text-white">{Math.min(currentPage * itemsPerPage, filtered.length)}</b> of{' '}
            <b className="text-zinc-900 dark:text-white">{filtered.length}</b>
          </p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 disabled:opacity-40 dark:border-white/10 dark:text-zinc-300"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <span className="px-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400">{currentPage} / {totalPages}</span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 disabled:opacity-40 dark:border-white/10 dark:text-zinc-300"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
