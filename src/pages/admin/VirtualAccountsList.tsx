import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminService } from '../../services/api';
import {
  Building2,
  Users,
  Landmark,
  Search,
  FileDown,
  Trash2,
  Calendar,
  X,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  AlertCircle,
  Eye,
  Copy,
  CheckCheck,
  CheckCircle2,
  Plus,
  Loader2
} from 'lucide-react';

interface VirtualAccountRecord {
  id: number;
  username: string;
  email?: string;
  nin?: string;
  kycphoto?: string;
  accountreference?: string;
  reservationreference?: string;
  accountnumber: string;
  accountname: string;
  bankname: string;
  date: string;
  user_image?: string;
}

interface StatsData {
  totalVAs: number;
  uniqueUsers: number;
  uniqueBanks: number;
}

export const VirtualAccountsList: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [accounts, setAccounts] = useState<VirtualAccountRecord[]>([]);
  const [stats, setStats] = useState<StatsData>({
    totalVAs: 0,
    uniqueUsers: 0,
    uniqueBanks: 0
  });
  const [charts, setCharts] = useState<{
    daily: { label: string; total: number }[];
    byBank: { bankname: string; count: number }[];
  }>({ daily: [], byBank: [] });
  const [banksList, setBanksList] = useState<string[]>([]);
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
  const urlSearch = searchParams.get('search') || '';
  const urlBank = searchParams.get('bank') || 'all';
  const urlDateFrom = searchParams.get('date_from') || '';
  const urlDateTo = searchParams.get('date_to') || '';
  const urlPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10));

  // Local form filter states
  const [search, setSearch] = useState(urlSearch);
  const [bankFilter, setBankFilter] = useState(urlBank);
  const [dateFrom, setDateFrom] = useState(urlDateFrom);
  const [dateTo, setDateTo] = useState(urlDateTo);

  // Multi-selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkActionType, setBulkActionType] = useState('');

  // Modals
  const [detailAccount, setDetailAccount] = useState<VirtualAccountRecord | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    action: string;
    id?: number;
    name?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<'csv' | 'pdf' | 'sql'>('csv');

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newAccountData, setNewAccountData] = useState({
    username: '',
    email: '',
    accountnumber: '',
    accountname: '',
    bankname: ''
  });
  const [createLoading, setCreateLoading] = useState(false);

  const copyToClipboard = (text: string, field: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  // Best-effort date formatting
  const formatDateDisplay = (raw: string) => {
    if (!raw || !raw.trim()) return 'N/A';
    const s = raw.trim();
    // Check if ISO or standard string
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
    return s;
  };

  // Fetch Virtual Accounts
  const fetchAccounts = useCallback(
    async (
      page = 1,
      filterOverrides?: {
        search?: string;
        bank?: string;
        date_from?: string;
        date_to?: string;
      }
    ) => {
      try {
        setLoading(true);
        setErrorMsg('');

        const activeSearch =
          filterOverrides?.search !== undefined
            ? filterOverrides.search
            : searchParams.get('search') ?? search.trim();
        const activeBank =
          filterOverrides?.bank !== undefined
            ? filterOverrides.bank
            : searchParams.get('bank') || bankFilter;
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
          bank: activeBank && activeBank !== 'all' ? activeBank : undefined,
          date_from: activeDateFrom || undefined,
          date_to: activeDateTo || undefined
        };

        const res = await adminService.getVirtualAccounts(params);
        const data = res.data;
        setAccounts(data.accounts || []);
        if (data.stats) setStats(data.stats);
        if (data.charts) setCharts(data.charts);
        if (data.banksList) setBanksList(data.banksList);
        if (data.pagination) setPagination(data.pagination);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to fetch virtual accounts.');
      } finally {
        setLoading(false);
      }
    },
    [searchParams, pagination.limit]
  );

  // Sync state & query backend whenever searchParams changes
  useEffect(() => {
    const q = searchParams.get('search') || '';
    const b = searchParams.get('bank') || 'all';
    const df = searchParams.get('date_from') || '';
    const dt = searchParams.get('date_to') || '';
    const p = Math.max(1, parseInt(searchParams.get('page') || '1', 10));

    setSearch(q);
    setBankFilter(b);
    setDateFrom(df);
    setDateTo(dt);

    fetchAccounts(p, {
      search: q.trim() || undefined,
      bank: b !== 'all' ? b : undefined,
      date_from: df || undefined,
      date_to: dt || undefined
    });
  }, [searchParams]);

  // Click on a Bank to filter
  const handleFilterByBank = (newBank: string) => {
    setBankFilter(newBank);
    const next = new URLSearchParams(searchParams);
    if (newBank && newBank !== 'all') {
      next.set('bank', newBank);
    } else {
      next.delete('bank');
    }
    next.delete('page');
    setSearchParams(next);
  };

  // Submit search / date filter form
  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (search.trim()) {
      next.set('search', search.trim());
    } else {
      next.delete('search');
    }

    if (bankFilter && bankFilter !== 'all') {
      next.set('bank', bankFilter);
    } else {
      next.delete('bank');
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
    setBankFilter('all');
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
    search.trim() ||
      (bankFilter && bankFilter !== 'all') ||
      dateFrom ||
      dateTo
  );

  // Selection Handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(accounts.map((a) => a.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Single Delete
  const handleDeleteOne = (account: VirtualAccountRecord) => {
    setConfirmModal({
      action: 'delete',
      id: account.id,
      name: `Virtual Account #${account.id} (${account.accountnumber}) for "${account.username}"`,
      onConfirm: async () => {
        try {
          await adminService.deleteVirtualAccount(account.id);
          setSuccessMsg(`Virtual account #${account.id} deleted successfully from database.`);
          setSelectedIds((prev) => prev.filter((id) => id !== account.id));
          await fetchAccounts(pagination.page);
        } catch (err: any) {
          setErrorMsg(err.message || 'Failed to delete virtual account.');
        }
      }
    });
  };

  // Bulk Delete
  const handleApplyBulk = () => {
    if (!bulkActionType) return;
    if (selectedIds.length === 0) {
      alert('Please select at least one virtual account from the table first.');
      return;
    }

    setConfirmModal({
      action: 'delete',
      name: `${selectedIds.length} selected virtual account(s)`,
      onConfirm: async () => {
        try {
          await adminService.deleteVirtualAccountsBulk(selectedIds);
          setSuccessMsg(`Successfully deleted ${selectedIds.length} virtual account(s) from database.`);
          setSelectedIds([]);
          setBulkActionType('');
          await fetchAccounts(pagination.page);
        } catch (err: any) {
          setErrorMsg(err.message || 'Failed to delete selected accounts.');
        }
      }
    });
  };

  // Create Virtual Account Form Submission
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccountData.username || !newAccountData.accountnumber || !newAccountData.bankname) {
      setErrorMsg('Please fill in username, account number, and bank name.');
      return;
    }

    try {
      setCreateLoading(true);
      setErrorMsg('');
      await adminService.processVirtualAccount({
        action: 'create',
        ...newAccountData
      });
      setSuccessMsg(`Virtual account created successfully for ${newAccountData.username}!`);
      setCreateModalOpen(false);
      setNewAccountData({
        username: '',
        email: '',
        accountnumber: '',
        accountname: '',
        bankname: ''
      });
      await fetchAccounts(1);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create virtual account.');
    } finally {
      setCreateLoading(false);
    }
  };

  // Export Generation
  const handleExport = () => {
    try {
      const dateStr = new Date().toISOString().split('T')[0];

      if (exportFormat === 'csv') {
        const headers = [
          'ID',
          'Username',
          'Email',
          'Account Name',
          'Account Number',
          'Bank Name',
          'Reference',
          'Date'
        ];
        const rows = accounts.map((a) => [
          a.id,
          `"${a.username}"`,
          `"${a.email || ''}"`,
          `"${a.accountname || ''}"`,
          `"${a.accountnumber}"`,
          `"${a.bankname}"`,
          `"${a.accountreference || ''}"`,
          `"${a.date || ''}"`
        ]);
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `virtual-accounts-export-${dateStr}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      } else if (exportFormat === 'sql') {
        const statements = accounts.map((a) => {
          return `INSERT INTO virtualaccounts (id, username, email, accountreference, accountnumber, accountname, bankname, date) VALUES (${
            a.id
          }, '${a.username.replace(/'/g, "''")}', '${(a.email || '').replace(/'/g, "''")}', '${(
            a.accountreference || ''
          ).replace(/'/g, "''")}', '${a.accountnumber}', '${(a.accountname || '').replace(
            /'/g,
            "''"
          )}', '${(a.bankname || '').replace(/'/g, "''")}', '${a.date}');`;
        });
        const sqlContent = statements.join('\n');
        const blob = new Blob([sqlContent], { type: 'text/sql;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `virtual-accounts-export-${dateStr}.sql`;
        link.click();
        URL.revokeObjectURL(url);
      } else if (exportFormat === 'pdf') {
        window.print();
      }

      setExportModalOpen(false);
    } catch {
      setErrorMsg('Failed to generate export file.');
    }
  };

  const maxDaily = useMemo(() => {
    const vals = charts.daily.map((d) => d.total);
    const max = Math.max(...vals, 0);
    return max > 0 ? max : 1;
  }, [charts.daily]);

  const maxBank = useMemo(() => {
    const vals = charts.byBank.map((b) => b.count);
    const max = Math.max(...vals, 0);
    return max > 0 ? max : 1;
  }, [charts.byBank]);

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Toast Notifications */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <p>{successMsg}</p>
          </div>
          <button
            onClick={() => setSuccessMsg('')}
            className="p-1 rounded-lg"
          >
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
          <button
            onClick={() => setErrorMsg('')}
            className="p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ============================= STAT CARDS ============================= */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Virtual Accounts */}
        <div
          onClick={() => handleFilterByBank('all')}
          title="Click to view all virtual accounts"
          className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 transition-all shadow-sm cursor-pointer select-none group active:scale-[0.99] ${
            bankFilter === 'all'
              ? 'border-sky-500 ring-2 ring-sky-500/20 bg-sky-50/40 dark:bg-sky-500/10'
              : 'border-slate-200 dark:border-white/[0.08]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-sky-500/15 rounded-xl text-sky-500 transition-transform">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                Total Virtual Accounts
              </p>
              <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {stats.totalVAs.toLocaleString()}
              </h4>
            </div>
          </div>
        </div>

        {/* Unique Users */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 transition-all shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-indigo-500/15 rounded-xl text-indigo-500">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                Unique Users
              </p>
              <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {stats.uniqueUsers.toLocaleString()}
              </h4>
            </div>
          </div>
        </div>

        {/* Banks Used */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 transition-all shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-amber-500/15 rounded-xl text-amber-500">
              <Landmark className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                Banks Used
              </p>
              <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {stats.uniqueBanks.toLocaleString()}
              </h4>
            </div>
          </div>
        </div>
      </div>

      {/* ============================= CHARTS ============================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Virtual Accounts Created (Last 14 Days) */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-sky-500" />
              Virtual Accounts Created — Last 14 Days
            </h3>
            <span className="text-xs text-slate-500 font-medium">Daily Created</span>
          </div>

          <div className="h-64 flex items-end gap-1.5 sm:gap-2 pt-6">
            {charts.daily.map((item, idx) => {
              const heightPct = Math.max(8, Math.round((item.total / maxDaily) * 100));
              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center h-full justify-end group"
                >
                  <div className="relative w-full flex justify-center">
                    {/* Hover Tooltip */}
                    <div className="absolute bottom-full mb-1.5 hidden flex-col items-center z-20 pointer-events-none">
                      <div className="px-2 py-1 bg-brand dark:bg-brand text-white dark:text-white text-[10px] font-bold rounded shadow-lg whitespace-nowrap">
                        {item.total} account{item.total !== 1 ? 's' : ''}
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

        {/* Virtual Accounts by Bank */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Landmark className="w-4 h-4 text-emerald-500" />
              Virtual Accounts by Bank
            </h3>
            <span className="text-xs text-slate-500 font-medium">All-time</span>
          </div>

          <div className="space-y-4 max-h-64 overflow-y-auto pr-1">
            {charts.byBank.length === 0 ? (
              <p className="text-center text-slate-400 text-xs py-10">
                No bank telemetry available yet.
              </p>
            ) : (
              charts.byBank.map((item, idx) => {
                const widthPct = Math.max(10, Math.round((item.count / maxBank) * 100));
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {item.bankname}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 font-bold">
                        {item.count} account{item.count !== 1 ? 's' : ''}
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
              <Building2 className="w-5 h-5 text-sky-500" />
              Virtual Accounts
            </h3>
            {bankFilter && bankFilter !== 'all' && (
              <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30">
                {bankFilter}
              </span>
            )}
          </div>

          <form onSubmit={handleApplyFilter} className="flex flex-wrap gap-2.5 items-center">
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Username, account name or number…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-black/25 border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>

            {/* Bank Dropdown */}
            <select
              value={bankFilter}
              onChange={(e) => handleFilterByBank(e.target.value)}
              className="bg-slate-50 dark:bg-[#111113] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
            >
              <option value="all">All Banks</option>
              {banksList.map((b, idx) => (
                <option key={idx} value={b}>
                  {b}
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

            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Account
            </button>
          </form>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[1300px]">
            <thead>
              <tr className="bg-slate-50/75 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/[0.06] text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                <th className="px-5 sm:px-6 py-3.5 text-left w-10">
                  <input
                    type="checkbox"
                    checked={accounts.length > 0 && selectedIds.length === accounts.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 dark:border-white/20 bg-white dark:bg-white/5 text-sky-500 focus:ring-sky-500 cursor-pointer"
                  />
                </th>
                <th className="px-5 sm:px-6 py-3.5 text-left">User</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Account Name</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Account Number</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Bank</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Date Created</th>
                <th className="px-5 sm:px-6 py-3.5 text-center">Actions / Delete</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 dark:divide-white/[0.05]">
              {accounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center text-slate-400">
                    <Building2 className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-semibold">
                      No virtual accounts found matching this filter.
                    </p>
                  </td>
                </tr>
              ) : (
                accounts.map((a) => {
                  const avatarSrc = a.user_image
                    ? `/dashboard/assets/img/profilephotos/${a.user_image}`
                    : null;

                  return (
                    <tr
                      key={a.id}
                      className="transition-colors"
                    >
                      <td className="px-5 sm:px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(a.id)}
                          onChange={() => handleSelectOne(a.id)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-white/20 bg-white dark:bg-white/5 text-sky-500 focus:ring-sky-500 cursor-pointer"
                        />
                      </td>

                      <td className="px-5 sm:px-6 py-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {avatarSrc ? (
                            <img
                              src={avatarSrc}
                              alt={a.username}
                              className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-white/10 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm">
                              {a.username.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="text-sm font-bold text-slate-900 dark:text-white block truncate">
                              {a.username}
                            </span>
                            <span className="text-[11px] text-slate-400 block truncate">
                              {a.email || '—'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td
                        className="px-5 sm:px-6 py-4 text-slate-700 dark:text-slate-300 whitespace-nowrap max-w-[220px] truncate"
                        title={a.accountname}
                      >
                        {a.accountname || '—'}
                      </td>

                      <td className="px-5 sm:px-6 py-4 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{a.accountnumber || '—'}</span>
                          {a.accountnumber && (
                            <button
                              type="button"
                              onClick={() => copyToClipboard(a.accountnumber, `acct-${a.id}`)}
                              className="text-slate-400 transition cursor-pointer"
                              title="Copy Account Number"
                            >
                              {copiedField === `acct-${a.id}` ? (
                                <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="px-5 sm:px-6 py-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.05] text-xs font-semibold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/[0.08]">
                          {a.bankname || '—'}
                        </span>
                      </td>

                      <td className="px-5 sm:px-6 py-4 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">
                        {formatDateDisplay(a.date)}
                      </td>

                      <td className="px-5 sm:px-6 py-4 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          {/* View Details */}
                          <button
                            type="button"
                            onClick={() => setDetailAccount(a)}
                            title="View Details"
                            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 transition text-[11px] font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleDeleteOne(a)}
                            title="Delete Virtual Account"
                            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 transition-all whitespace-nowrap text-[11px] font-semibold cursor-pointer shadow-sm"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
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
              <option value="delete">Delete Selected</option>
            </select>
            <button
              type="button"
              onClick={handleApplyBulk}
              className="bg-sky-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-sky-500/20"
            >
              Apply
            </button>
            {selectedIds.length > 0 && (
              <span className="text-xs text-slate-400 ml-1">
                ({selectedIds.length} selected)
              </span>
            )}
          </div>

          <span className="text-xs text-slate-500">
            Showing {pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0}–
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total.toLocaleString()}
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
      {detailAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setDetailAccount(null)}
          />
          <div className="relative w-full max-w-lg bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden z-10">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Virtual Account Details
                  </h3>
                  <p className="text-xs text-slate-500">Record ID #{detailAccount.id}</p>
                </div>
              </div>
              <button
                onClick={() => setDetailAccount(null)}
                className="p-1.5 rounded-lg text-slate-400 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold">User</p>
                  <p className="text-base font-bold text-slate-900 dark:text-white">
                    {detailAccount.username}
                  </p>
                  {detailAccount.email && (
                    <p className="text-xs text-slate-400">{detailAccount.email}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 uppercase font-semibold">Bank</p>
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-500 font-bold text-xs border border-sky-500/20">
                    {detailAccount.bankname}
                  </span>
                </div>
              </div>

              {/* Account Numbers Card */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-3">
                <div>
                  <span className="text-slate-400 text-xs block">Account Number</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                      {detailAccount.accountnumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(detailAccount.accountnumber, 'modal-acct')}
                      className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-white text-xs flex items-center gap-1 transition cursor-pointer"
                    >
                      {copiedField === 'modal-acct' ? (
                        <>
                          <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-500">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 text-xs block">Account Name</span>
                  <span className="font-semibold text-sm text-slate-800 dark:text-slate-200 block mt-0.5">
                    {detailAccount.accountname}
                  </span>
                </div>
              </div>

              {/* References */}
              <div className="space-y-2 text-xs">
                {detailAccount.accountreference && (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-slate-500">Account Reference:</span>
                    <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800 dark:text-slate-200 max-w-[240px] truncate">
                      <span className="truncate">{detailAccount.accountreference}</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(detailAccount.accountreference!, 'modal-ref')}
                        className="text-slate-400"
                        title="Copy Reference"
                      >
                        {copiedField === 'modal-ref' ? (
                          <CheckCheck className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {detailAccount.reservationreference && (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-slate-500">Reservation Reference:</span>
                    <span className="font-mono text-slate-400">
                      {detailAccount.reservationreference}
                    </span>
                  </div>
                )}

                {detailAccount.nin && (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-slate-500">NIN:</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">
                      {detailAccount.nin}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.02]">
                  <span className="text-slate-500">Created Date:</span>
                  <span className="text-slate-800 dark:text-slate-200">
                    {detailAccount.date || 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-2 bg-slate-50/50 dark:bg-white/[0.02]">
              <button
                type="button"
                onClick={() => {
                  const target = detailAccount;
                  setDetailAccount(null);
                  handleDeleteOne(target);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Account</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailAccount(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-white transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================= CREATE MODAL ============================= */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setCreateModalOpen(false)}
          />
          <div className="relative w-full max-w-md bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden z-10">
            <div className="p-5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-500" />
                Add Virtual Account
              </h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="p-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. JohnDoe"
                  value={newAccountData.username}
                  onChange={(e) =>
                    setNewAccountData({ ...newAccountData, username: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Account Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 9614283464"
                  value={newAccountData.accountnumber}
                  onChange={(e) =>
                    setNewAccountData({ ...newAccountData, accountnumber: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Account Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. XAVIERSTORE/JOHN DOE"
                  value={newAccountData.accountname}
                  onChange={(e) =>
                    setNewAccountData({ ...newAccountData, accountname: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Bank Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wema Bank"
                  value={newAccountData.bankname}
                  onChange={(e) =>
                    setNewAccountData({ ...newAccountData, bankname: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Email (optional)
                </label>
                <input
                  type="email"
                  placeholder="user@example.com"
                  value={newAccountData.email}
                  onChange={(e) =>
                    setNewAccountData({ ...newAccountData, email: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
                >
                  {createLoading ? 'Saving…' : 'Save Account'}
                </button>
              </div>
            </form>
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
            <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center bg-rose-500/15 text-rose-500">
              <Trash2 className="w-7 h-7" />
            </div>

            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              Delete Virtual Account
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              Are you sure you want to delete {confirmModal.name}? This will be permanently deleted from the database.
            </p>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-white transition cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleteLoading}
                onClick={async () => {
                  try {
                    setDeleteLoading(true);
                    await confirmModal.onConfirm();
                  } finally {
                    setDeleteLoading(false);
                    setConfirmModal(null);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white shadow-lg transition cursor-pointer bg-rose-500 shadow-rose-500/20 disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {deleteLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Delete</span>
                  </>
                )}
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
          <div className="relative w-full max-w-sm bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl p-6 z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileDown className="w-5 h-5 text-sky-500" />
                Export Virtual Accounts
              </h3>
              <button
                onClick={() => setExportModalOpen(false)}
                className="text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Select Format
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['csv', 'pdf', 'sql'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportFormat(fmt)}
                    className={`py-2.5 rounded-xl text-xs font-bold uppercase transition border ${
                      exportFormat === fmt
                        ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                        : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-white transition cursor-pointer"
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

export default VirtualAccountsList;
