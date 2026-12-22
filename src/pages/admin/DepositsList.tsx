import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminService } from '../../services/api';
import {
  Wallet,
  CheckCircle2,
  Clock,
  XCircle,
  Coins,
  Search,
  FileDown,
  Trash2,
  Check,
  Ban,
  Calendar,
  X,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  AlertCircle,
  Eye,
  Copy,
  CheckCheck
} from 'lucide-react';

interface DepositRecord {
  id: number;
  code: string;
  username: string;
  email?: string;
  amount: number | string;
  fee?: number | string;
  settlement?: string;
  responseCode?: string;
  channel: string;
  status: string;
  trxid?: string;
  initiatedfrom?: string;
  message?: string;
  currency?: string;
  balancebefore?: number | string;
  balanceafter?: number | string;
  date: string;
  user_image?: string;
}

interface StatsData {
  totalDeposits: number;
  successfulDeps: number;
  pendingDeps: number;
  failedDeps: number;
  totalAmount: number;
}

export const DepositsList: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [stats, setStats] = useState<StatsData>({
    totalDeposits: 0,
    successfulDeps: 0,
    pendingDeps: 0,
    failedDeps: 0,
    totalAmount: 0
  });
  const [charts, setCharts] = useState<{
    daily: { label: string; total: number }[];
    byChannel: { channel: string; total: number }[];
  }>({ daily: [], byChannel: [] });
  const [channelsList, setChannelsList] = useState<string[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1
  });

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Read URL search params
  const urlStatus = searchParams.get('status') || 'all';
  const urlSearch = searchParams.get('search') || '';
  const urlChannel = searchParams.get('channel') || 'all';
  const urlDateFrom = searchParams.get('date_from') || '';
  const urlDateTo = searchParams.get('date_to') || '';
  const urlPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10));

  // Local form filter states
  const [search, setSearch] = useState(urlSearch);
  const [statusFilter, setStatusFilter] = useState(urlStatus);
  const [channelFilter, setChannelFilter] = useState(urlChannel);
  const [dateFrom, setDateFrom] = useState(urlDateFrom);
  const [dateTo, setDateTo] = useState(urlDateTo);

  // Multi-selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkActionType, setBulkActionType] = useState('');

  // Toggle full / compact currency for total deposited stat card
  const [showFullAmount, setShowFullAmount] = useState(false);

  // Detail & Action Modals
  const [detailDeposit, setDetailDeposit] = useState<DepositRecord | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    action: string;
    id?: number;
    name?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<'csv' | 'pdf' | 'sql'>('csv');

  const formatCompactCurrency = (amount: number | string) => {
    const num = Number(amount || 0);
    if (num >= 1_000_000_000) {
      const v = num / 1_000_000_000;
      return `${v % 1 === 0 ? v : v.toFixed(1)}B`;
    }
    if (num >= 1_000_000) {
      const v = num / 1_000_000;
      return `${v % 1 === 0 ? v : v.toFixed(1)}M`;
    }
    if (num >= 1_000) {
      const v = num / 1_000;
      return `${v % 1 === 0 ? v : v.toFixed(1)}K`;
    }
    return num.toLocaleString(undefined, { minimumFractionDigits: 2 });
  };

  const copyToClipboard = (text: string, field: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  // Fetch Deposits
  const fetchDeposits = useCallback(
    async (
      page = 1,
      filterOverrides?: {
        status?: string;
        search?: string;
        channel?: string;
        date_from?: string;
        date_to?: string;
      }
    ) => {
      try {
        setLoading(true);
        setErrorMsg('');

        const activeStatus =
          filterOverrides?.status !== undefined
            ? filterOverrides.status
            : searchParams.get('status') || statusFilter;
        const activeSearch =
          filterOverrides?.search !== undefined
            ? filterOverrides.search
            : searchParams.get('search') ?? search.trim();
        const activeChannel =
          filterOverrides?.channel !== undefined
            ? filterOverrides.channel
            : searchParams.get('channel') || channelFilter;
        const activeDateFrom =
          filterOverrides?.date_from !== undefined
            ? filterOverrides.date_from
            : searchParams.get('date_from') || dateFrom;
        const activeDateTo =
          filterOverrides?.date_to !== undefined
            ? filterOverrides.date_to
            : searchParams.get('date_to') || dateTo;

        const params: any = {
          page,
          limit: pagination.limit,
          search: activeSearch ? String(activeSearch).trim() : undefined,
          status: activeStatus && activeStatus !== 'all' ? activeStatus : undefined,
          channel: activeChannel && activeChannel !== 'all' ? activeChannel : undefined,
          date_from: activeDateFrom || undefined,
          date_to: activeDateTo || undefined
        };

        const res = await adminService.getDeposits(params);
        const data = res.data;
        setDeposits(data.deposits || []);
        if (data.stats) setStats(data.stats);
        if (data.charts) setCharts(data.charts);
        if (data.channelsList) setChannelsList(data.channelsList);
        if (data.pagination) setPagination(data.pagination);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to fetch deposits.');
      } finally {
        setLoading(false);
      }
    },
    [searchParams, pagination.limit]
  );

  // Sync state & query backend whenever searchParams changes
  useEffect(() => {
    const s = searchParams.get('status') || 'all';
    const q = searchParams.get('search') || '';
    const c = searchParams.get('channel') || 'all';
    const df = searchParams.get('date_from') || '';
    const dt = searchParams.get('date_to') || '';
    const p = Math.max(1, parseInt(searchParams.get('page') || '1', 10));

    setStatusFilter(s);
    setSearch(q);
    setChannelFilter(c);
    setDateFrom(df);
    setDateTo(dt);

    fetchDeposits(p, {
      status: s !== 'all' ? s : undefined,
      search: q.trim() || undefined,
      channel: c !== 'all' ? c : undefined,
      date_from: df || undefined,
      date_to: dt || undefined
    });
  }, [searchParams]);

  // Click on a status (e.g. from Stat Cards or Dropdown)
  const handleFilterByStatus = (newStatus: string) => {
    setStatusFilter(newStatus);
    const next = new URLSearchParams(searchParams);
    if (newStatus && newStatus !== 'all') {
      next.set('status', newStatus);
    } else {
      next.delete('status');
    }
    next.delete('page');
    setSearchParams(next);
  };

  // Submit search / channel / date filter form
  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (statusFilter && statusFilter !== 'all') {
      next.set('status', statusFilter);
    } else {
      next.delete('status');
    }

    if (search.trim()) {
      next.set('search', search.trim());
    } else {
      next.delete('search');
    }

    if (channelFilter && channelFilter !== 'all') {
      next.set('channel', channelFilter);
    } else {
      next.delete('channel');
    }

    if (dateFrom) {
      next.set('date_from', dateFrom);
    } else {
      next.delete('date_from');
    }

    if (dateTo) {
      next.set('date_to', dateTo);
    } else {
      next.delete('date_to');
    }

    next.delete('page');
    setSearchParams(next);
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setChannelFilter('all');
    setDateFrom('');
    setDateTo('');
    setSearchParams({});
  };

  // Pagination navigation
  const handlePageChange = (newPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(newPage));
    setSearchParams(next);
  };

  const hasActiveFilters = Boolean(
    (statusFilter && statusFilter !== 'all') ||
      search.trim() ||
      (channelFilter && channelFilter !== 'all') ||
      dateFrom ||
      dateTo
  );

  // Selection Handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(deposits.map((d) => d.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Action Confirmation
  const openActionConfirm = (action: 'approve' | 'decline' | 'delete', deposit: DepositRecord) => {
    const actionTitles = {
      approve: 'Approve Deposit',
      decline: 'Decline Deposit',
      delete: 'Delete Deposit Record'
    };
    const actionMessages = {
      approve: `Deposit #${deposit.id} (₦${Number(deposit.amount).toLocaleString()}) for ${deposit.username} will be marked as successful and credited to the user's wallet.`,
      decline: `Deposit #${deposit.id} for ${deposit.username} will be marked as failed.`,
      delete: `Deposit #${deposit.id} for ${deposit.username} will be permanently deleted from the database. This cannot be undone.`
    };

    setConfirmModal({
      action,
      id: deposit.id,
      name: actionTitles[action],
      onConfirm: async () => {
        try {
          await adminService.processDeposit({
            action,
            id: deposit.id
          });
          setSuccessMsg(`Deposit #${deposit.id} ${action}d successfully in database.`);
          await fetchDeposits(pagination.page);
        } catch (err: any) {
          setErrorMsg(err.message || `Failed to ${action} deposit.`);
        }
      }
    });
  };

  // Bulk Action Execution
  const handleApplyBulk = () => {
    if (!bulkActionType) return;
    if (selectedIds.length === 0) {
      alert('Please select at least one deposit from the table.');
      return;
    }

    const actionNames: Record<string, string> = {
      approve: 'Approve Selected Deposits',
      decline: 'Decline Selected Deposits',
      delete: 'Delete Selected Deposits'
    };

    setConfirmModal({
      action: bulkActionType,
      name: actionNames[bulkActionType] || 'Bulk Action',
      onConfirm: async () => {
        try {
          await adminService.processDeposit({
            action: 'bulk',
            bulkAction: bulkActionType,
            ids: selectedIds
          });
          setSuccessMsg(`Bulk action "${bulkActionType}" applied successfully.`);
          setSelectedIds([]);
          setBulkActionType('');
          await fetchDeposits(pagination.page);
        } catch (err: any) {
          setErrorMsg(err.message || 'Bulk action failed.');
        }
      }
    });
  };

  // Export Data Handler
  const handleExport = () => {
    try {
      const dateStr = new Date().toISOString().split('T')[0];

      if (exportFormat === 'csv') {
        const headers = ['ID', 'Username', 'Email', 'Amount (NGN)', 'Fee (NGN)', 'Channel', 'Status', 'Code', 'TrxID', 'Balance After', 'Date'];
        const rows = deposits.map((d) => [
          d.id,
          `"${d.username}"`,
          `"${d.email || ''}"`,
          d.amount,
          d.fee || 0,
          `"${d.channel}"`,
          `"${d.status}"`,
          `"${d.code || ''}"`,
          `"${d.trxid || ''}"`,
          d.balanceafter || '',
          `"${d.date || ''}"`
        ]);
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `deposits_${dateStr}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (exportFormat === 'sql') {
        const sqlRows = deposits
          .map(
            (d) =>
              `INSERT INTO fundwallet (id, code, username, email, amount, fee, channel, status, trxid, balanceafter, date) VALUES (${d.id}, '${d.code || ''}', '${d.username}', '${d.email || ''}', '${d.amount}', '${d.fee || '0'}', '${d.channel}', '${d.status}', '${d.trxid || ''}', '${d.balanceafter || ''}', '${d.date}');`
          )
          .join('\n');
        const blob = new Blob([sqlRows], { type: 'application/sql' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `deposits_${dateStr}.sql`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        window.print();
      }
      setExportModalOpen(false);
    } catch {
      alert('Failed to generate export file.');
    }
  };

  // Chart Max values for proportional bars
  const maxDaily = Math.max(...charts.daily.map((d) => d.total), 1);
  const maxChannel = Math.max(...charts.byChannel.map((c) => c.total), 1);

  // Status Styling Helper
  const getStatusBadge = (status: string) => {
    const s = String(status || '').toLowerCase().trim();
    if (s === 'successful' || s === 'success') {
      return {
        bg: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
        icon: CheckCircle2,
        label: 'Successful'
      };
    }
    if (s === 'pending') {
      return {
        bg: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
        icon: Clock,
        label: 'Pending'
      };
    }
    return {
      bg: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
      icon: XCircle,
      label: 'Failed'
    };
  };

  return (
    <div className="space-y-6">
      {/* Toast Messages */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <p>{successMsg}</p>
          </div>
          <button onClick={() => setSuccessMsg('')} className="p-1 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>{errorMsg}</p>
          </div>
          <button onClick={() => setErrorMsg('')} className="p-1 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ============================= STAT CARDS ============================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Deposits */}
        <div
          onClick={() => handleFilterByStatus('all')}
          title="Click to view all deposits"
          className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 transition-all shadow-sm cursor-pointer select-none group active:scale-[0.99] ${
            statusFilter === 'all'
              ? 'border-sky-500 ring-2 ring-sky-500/20 bg-sky-50/40 dark:bg-sky-500/10'
              : 'border-slate-200 dark:border-white/[0.08]'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <div className="p-3 bg-sky-500/15 rounded-xl text-sky-500 transition-transform">
              <Wallet className="w-5 h-5" />
            </div>
            {statusFilter === 'all' && (
              <span className="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400">
                Active
              </span>
            )}
          </div>
          <div className="min-w-0 mt-2">
            <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
              Total Deposits
            </p>
            <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {stats.totalDeposits.toLocaleString()}
            </h4>
          </div>
        </div>

        {/* Successful */}
        <div
          onClick={() => handleFilterByStatus('successful')}
          title="Click to filter by Successful deposits"
          className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 transition-all shadow-sm cursor-pointer select-none group active:scale-[0.99] ${
            statusFilter === 'successful' || statusFilter === 'success' || statusFilter === 'approved'
              ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-500/10'
              : 'border-slate-200 dark:border-white/[0.08]'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <div className="p-3 bg-emerald-500/15 rounded-xl text-emerald-500 transition-transform">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            {(statusFilter === 'successful' || statusFilter === 'success' || statusFilter === 'approved') && (
              <span className="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                Active
              </span>
            )}
          </div>
          <div className="min-w-0 mt-2">
            <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
              Successful
            </p>
            <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {stats.successfulDeps.toLocaleString()}
            </h4>
          </div>
        </div>

        {/* Pending */}
        <div
          onClick={() => handleFilterByStatus('pending')}
          title="Click to filter by Pending deposits"
          className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 transition-all shadow-sm cursor-pointer select-none group active:scale-[0.99] ${
            statusFilter === 'pending'
              ? 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/40 dark:bg-amber-500/10'
              : 'border-slate-200 dark:border-white/[0.08]'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <div className="p-3 bg-amber-500/15 rounded-xl text-amber-500 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
            {statusFilter === 'pending' && (
              <span className="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                Active
              </span>
            )}
          </div>
          <div className="min-w-0 mt-2">
            <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
              Pending
            </p>
            <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {stats.pendingDeps.toLocaleString()}
            </h4>
          </div>
        </div>

        {/* Failed */}
        <div
          onClick={() => handleFilterByStatus('failed')}
          title="Click to filter by Failed deposits"
          className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 transition-all shadow-sm cursor-pointer select-none group active:scale-[0.99] ${
            statusFilter === 'failed' || statusFilter === 'declined' || statusFilter === 'rejected'
              ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/40 dark:bg-rose-500/10'
              : 'border-slate-200 dark:border-white/[0.08]'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <div className="p-3 bg-rose-500/15 rounded-xl text-rose-500 transition-transform">
              <XCircle className="w-5 h-5" />
            </div>
            {(statusFilter === 'failed' || statusFilter === 'declined' || statusFilter === 'rejected') && (
              <span className="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400">
                Active
              </span>
            )}
          </div>
          <div className="min-w-0 mt-2">
            <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
              Failed
            </p>
            <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {stats.failedDeps.toLocaleString()}
            </h4>
          </div>
        </div>

        {/* Total Deposited Amount (Click to toggle Full vs Compact) */}
        <div
          onClick={() => setShowFullAmount(!showFullAmount)}
          title="Click to toggle Full / Compact currency"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 transition-all shadow-sm cursor-pointer select-none group"
        >
          <div className="flex items-center justify-between mb-1">
            <div className="p-3 bg-indigo-500/15 rounded-xl text-indigo-500 transition-transform">
              <Coins className="w-5 h-5" />
            </div>
            <span className="text-[9px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
              {showFullAmount ? 'Full' : 'Compact'}
            </span>
          </div>
          <div className="min-w-0 mt-2">
            <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
              Total Deposited
            </p>
            <h4 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white font-mono tracking-tight break-all">
              {showFullAmount
                ? `₦${stats.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : `₦${formatCompactCurrency(stats.totalAmount)}`}
            </h4>
          </div>
        </div>
      </div>

      {/* ============================= CHARTS ============================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Daily Deposits (Last 14 Days) */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-sky-500" />
              Deposits — Last 14 Days
            </h3>
            <span className="text-xs text-slate-500 font-medium">Successful Only</span>
          </div>

          <div className="h-64 flex items-end gap-1.5 sm:gap-2 pt-6">
            {charts.daily.map((item, idx) => {
              const heightPct = Math.max(8, Math.round((item.total / maxDaily) * 100));
              return (
                <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group">
                  <div className="relative w-full flex justify-center">
                    {/* Hover Tooltip */}
                    <div className="absolute bottom-full mb-1.5 hidden flex-col items-center z-20 pointer-events-none">
                      <div className="px-2 py-1 bg-brand dark:bg-brand text-white dark:text-white text-[10px] font-bold rounded shadow-lg whitespace-nowrap">
                        ₦{item.total.toLocaleString()}
                      </div>
                      <div className="w-1.5 h-1.5 bg-brand dark:bg-brand rotate-45 -mt-0.5" />
                    </div>

                    {/* Bar */}
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-[28px] bg-sky-400/70 rounded-t-md transition-all duration-300 shadow-sm"
                    />
                  </div>
                  <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-2 truncate max-w-full">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Deposits by Channel (Horizontal Bars) */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-500" />
              Deposits by Channel
            </h3>
            <span className="text-xs text-slate-500 font-medium">All-time</span>
          </div>

          <div className="space-y-4 max-h-64 overflow-y-auto pr-1">
            {charts.byChannel.length === 0 ? (
              <p className="text-center text-slate-400 text-xs py-10">No deposit channel telemetry available yet.</p>
            ) : (
              charts.byChannel.map((item, idx) => {
                const widthPct = Math.max(10, Math.round((item.total / maxChannel) * 100));
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 capitalize">
                        {item.channel}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 font-bold">
                        ₦{item.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ============================= TABLE CARD ============================= */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-sm relative">
        {/* Card Header + Filters */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-white/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Wallet className="w-5 h-5 text-sky-500" />
              Deposits
            </h3>
            {statusFilter && statusFilter !== 'all' && (
              <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30">
                {statusFilter}
              </span>
            )}
          </div>

          <form onSubmit={handleApplyFilter} className="flex flex-wrap gap-2.5 items-center">
            {/* Search */}
            <div className="relative w-full sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Username, code, trx ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-black/25 border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>

            {/* Status Dropdown */}
            <select
              value={statusFilter}
              onChange={(e) => handleFilterByStatus(e.target.value)}
              className="bg-slate-50 dark:bg-[#111113] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="successful">Successful</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>

            {/* Channel Dropdown */}
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="bg-slate-50 dark:bg-[#111113] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
            >
              <option value="all">All Channels</option>
              <option value="card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              {channelsList
                .filter((c) => c.toLowerCase() !== 'card' && c !== 'Bank Transfer' && c !== 'Unknown')
                .map((ch, idx) => (
                  <option key={idx} value={ch}>
                    {ch}
                  </option>
                ))}
            </select>

            {/* Date Filters */}
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-slate-50 dark:bg-[#111113] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-white focus:outline-none"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-slate-50 dark:bg-[#111113] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-white focus:outline-none"
            />

            <button
              type="submit"
              className="bg-sky-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-sky-500/20 transition cursor-pointer"
            >
              Apply
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="bg-slate-100 dark:bg-white/[0.05] text-rose-500 dark:text-rose-400 border border-slate-200 dark:border-white/[0.08] px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                title="Reset all filters"
              >
                <X className="w-3.5 h-3.5" />
                Reset
              </button>
            )}

            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-white border border-slate-200 dark:border-white/[0.08] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-slate-400" />
              Export
            </button>
          </form>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[1200px]">
            <thead>
              <tr className="bg-slate-50/75 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/[0.06] text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                <th className="px-5 sm:px-6 py-3.5 text-left w-10">
                  <input
                    type="checkbox"
                    checked={deposits.length > 0 && selectedIds.length === deposits.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 dark:border-white/20 text-sky-500 focus:ring-sky-500 cursor-pointer"
                  />
                </th>
                <th className="px-5 sm:px-6 py-3.5 text-left">User</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Amount</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Fee</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Channel</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Balance After</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Date</th>
                <th className="px-5 sm:px-6 py-3.5 text-center">Status</th>
                <th className="px-3 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {deposits.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-400">
                    <Wallet className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-600 mb-2" />
                    No deposits found matching this filter.
                  </td>
                </tr>
              ) : (
                deposits.map((dep) => {
                  const statusMeta = getStatusBadge(dep.status);
                  const StatusIcon = statusMeta.icon;
                  const numAmount = parseFloat(String(dep.amount || 0));
                  const numFee = parseFloat(String(dep.fee || 0));
                  const numBalAfter = dep.balanceafter ? parseFloat(String(dep.balanceafter)) : null;

                  return (
                    <tr
                      key={dep.id}
                      className="transition-colors"
                    >
                      <td className="px-5 sm:px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(dep.id)}
                          onChange={() => handleSelectOne(dep.id)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-white/20 text-sky-500 focus:ring-sky-500 cursor-pointer"
                        />
                      </td>

                      <td className="px-5 sm:px-6 py-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {dep.user_image ? (
                            <img
                              src={`/dashboard/assets/img/profilephotos/${dep.user_image}`}
                              alt={dep.username}
                              className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-white/10 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
                              {dep.username.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="text-sm font-bold text-slate-900 dark:text-white block truncate">
                              {dep.username}
                            </span>
                            <span className="text-[11px] text-slate-400 block truncate font-mono">
                              {dep.code || dep.trxid || '—'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 sm:px-6 py-4 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        ₦{numAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-5 sm:px-6 py-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        ₦{numFee.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-5 sm:px-6 py-4 text-slate-600 dark:text-slate-300 capitalize whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.05] text-xs font-medium">
                          {dep.channel || 'Card'}
                        </span>
                      </td>

                      <td className="px-5 sm:px-6 py-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {numBalAfter !== null
                          ? `₦${numBalAfter.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                          : '—'}
                      </td>

                      <td className="px-5 sm:px-6 py-4 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">
                        {dep.date}
                      </td>

                      <td className="px-5 sm:px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusMeta.bg}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="px-3 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* View Detail */}
                          <button
                            type="button"
                            title="View Full Details"
                            onClick={() => setDetailDeposit(dep)}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Approve (if pending) */}
                          {String(dep.status || '').toLowerCase() === 'pending' && (
                            <button
                              type="button"
                              title="Approve & Credit Wallet"
                              onClick={() => openActionConfirm('approve', dep)}
                              className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 transition cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Decline (if pending) */}
                          {String(dep.status || '').toLowerCase() === 'pending' && (
                            <button
                              type="button"
                              title="Decline Deposit"
                              onClick={() => openActionConfirm('decline', dep)}
                              className="p-1.5 rounded-lg bg-amber-500/15 text-amber-500 transition cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Delete */}
                          <button
                            type="button"
                            title="Delete Record"
                            onClick={() => openActionConfirm('delete', dep)}
                            className="p-1.5 rounded-lg bg-rose-500/15 text-rose-500 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Bulk Actions & Pagination Footer */}
        <div className="p-5 sm:p-6 border-t border-slate-200 dark:border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <select
              value={bulkActionType}
              onChange={(e) => setBulkActionType(e.target.value)}
              className="bg-slate-50 dark:bg-[#111113] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="">Bulk Actions</option>
              <option value="approve">Approve Selected</option>
              <option value="decline">Decline Selected</option>
              <option value="delete">Delete Selected</option>
            </select>
            <button
              type="button"
              onClick={handleApplyBulk}
              className="bg-sky-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Go
            </button>
            {selectedIds.length > 0 && (
              <span className="text-xs text-slate-400 ml-1">
                ({selectedIds.length} selected)
              </span>
            )}
          </div>

          <span className="text-xs text-slate-500">
            Showing {pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0}–
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total.toLocaleString()}
          </span>

          {pagination.totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.08] text-slate-500 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                const p = i + 1;
                return (
                  <button
                    key={p}
                    onClick={() => handlePageChange(p)}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition cursor-pointer ${
                      pagination.page === p
                        ? 'bg-sky-500 text-white'
                        : 'border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => handlePageChange(pagination.page + 1)}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.08] text-slate-500 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ============================= DETAIL MODAL ============================= */}
      {detailDeposit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setDetailDeposit(null)}
          />
          <div className="relative w-full max-w-lg bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden z-10">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Deposit Details</h3>
                  <p className="text-xs text-slate-500">Record ID #{detailDeposit.id}</p>
                </div>
              </div>
              <button
                onClick={() => setDetailDeposit(null)}
                className="p-1.5 rounded-lg text-slate-400 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* User + Amount Banner */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold">Username</p>
                  <p className="text-base font-bold text-slate-900 dark:text-white">{detailDeposit.username}</p>
                  {detailDeposit.email && (
                    <p className="text-xs text-slate-400">{detailDeposit.email}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 uppercase font-semibold">Amount</p>
                  <p className="text-xl font-extrabold text-emerald-500 font-mono">
                    ₦{Number(detailDeposit.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              {/* Grid details */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.01]">
                  <span className="text-slate-400 block mb-0.5">Status</span>
                  <span className="font-semibold text-slate-900 dark:text-white capitalize">
                    {detailDeposit.status}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.01]">
                  <span className="text-slate-400 block mb-0.5">Payment Channel</span>
                  <span className="font-semibold text-slate-900 dark:text-white capitalize">
                    {detailDeposit.channel || 'Card'}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.01]">
                  <span className="text-slate-400 block mb-0.5">Processing Fee</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    ₦{Number(detailDeposit.fee || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.01]">
                  <span className="text-slate-400 block mb-0.5">Balance After</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {detailDeposit.balanceafter ? `₦${Number(detailDeposit.balanceafter).toLocaleString()}` : '—'}
                  </span>
                </div>
              </div>

              {/* References with Copy buttons */}
              {detailDeposit.code && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.01] flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Payment Code / Reference</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white select-all">
                      {detailDeposit.code}
                    </span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(detailDeposit.code, 'code')}
                    className="p-1.5 rounded-lg bg-slate-200 dark:bg-white/[0.08] text-slate-600 dark:text-slate-300 transition cursor-pointer"
                  >
                    {copiedField === 'code' ? <CheckCheck className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              )}

              {detailDeposit.trxid && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.01] flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Gateway Checkout ID</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white select-all">
                      {detailDeposit.trxid}
                    </span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(detailDeposit.trxid!, 'trxid')}
                    className="p-1.5 rounded-lg bg-slate-200 dark:bg-white/[0.08] text-slate-600 dark:text-slate-300 transition cursor-pointer"
                  >
                    {copiedField === 'trxid' ? <CheckCheck className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              )}

              {detailDeposit.date && (
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                  Recorded at: <span className="font-semibold text-slate-700 dark:text-slate-300">{detailDeposit.date}</span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-white/[0.08] flex justify-end gap-2 bg-slate-50 dark:bg-white/[0.02]">
              <button
                type="button"
                onClick={() => setDetailDeposit(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-white text-xs font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================= CONFIRM MODAL ============================= */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setConfirmModal(null)}
          />
          <div className="relative w-full max-w-sm bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl p-6 text-center z-10">
            <div
              className={`w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl ${
                confirmModal.action === 'approve'
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : confirmModal.action === 'decline'
                  ? 'bg-amber-500/15 text-amber-500'
                  : 'bg-rose-500/15 text-rose-500'
              }`}
            >
              {confirmModal.action === 'approve' ? (
                <Check className="w-7 h-7" />
              ) : confirmModal.action === 'decline' ? (
                <Ban className="w-7 h-7" />
              ) : (
                <Trash2 className="w-7 h-7" />
              )}
            </div>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5 capitalize">
              {confirmModal.name}
            </h3>
            <p className="text-slate-500 text-xs mb-6">
              Are you sure you want to proceed? This will immediately apply and save to the database.
            </p>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-white text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const onConfirm = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await onConfirm();
                }}
                className={`flex-1 py-2.5 rounded-xl text-white text-xs font-bold transition shadow-lg cursor-pointer ${
                  confirmModal.action === 'approve'
                    ? 'bg-emerald-500 shadow-emerald-500/20'
                    : confirmModal.action === 'decline'
                    ? 'bg-amber-500 shadow-amber-500/20'
                    : 'bg-rose-500 shadow-rose-500/20'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================= EXPORT MODAL ============================= */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setExportModalOpen(false)}
          />
          <div className="relative w-full max-w-md bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl p-6 z-10">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.08] mb-5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileDown className="w-5 h-5 text-sky-500" />
                Export Deposits
              </h3>
              <button
                onClick={() => setExportModalOpen(false)}
                className="p-1 rounded-lg text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Format</p>
            <div className="grid grid-cols-3 gap-2 mb-6">
              {(['csv', 'pdf', 'sql'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setExportFormat(fmt)}
                  className={`py-3 rounded-xl border text-xs font-bold uppercase transition cursor-pointer ${
                    exportFormat === fmt
                      ? 'border-sky-500 bg-sky-500/10 text-sky-500 dark:text-sky-400'
                      : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-white text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="flex-1 py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold shadow-lg shadow-sky-500/20 transition cursor-pointer"
              >
                Generate Export
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DepositsList;
