import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { adminService, adminPaymentGatewayService } from '../../services/api';
import {
  Users,
  Wallet,
  ArrowDown,
  RefreshCw,
  Search,
  Filter,
  FileDown,
  Eye,
  Trash2,
  CheckCircle2,
  Ban,
  X,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  ShieldCheck,
  DollarSign,
  Activity,
  Layers,
  Calendar,
  AlertCircle,
  LogIn,
  Smartphone,
  Monitor,
  Clock
} from 'lucide-react';

export const AdminOverview: React.FC = () => {
  // Data states
  const [stats, setStats] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [typesList, setTypesList] = useState<string[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1
  });

  // UI / Loading states
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [error, setError] = useState('');
  const [liveTime, setLiveTime] = useState('');

  // Currency toggle format state: 'short' | 'full'
  const [shortMode, setShortMode] = useState<Record<string, boolean>>({});

  // User Logins state
  const [logins, setLogins] = useState<any[]>([]);
  const [loginsLoading, setLoginsLoading] = useState(false);
  const [loginPagination, setLoginPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1
  });
  const [loginSearch, setLoginSearch] = useState('');

  // Fetch paginated user logins
  const fetchUserLogins = async (page = 1) => {
    try {
      setLoginsLoading(true);
      const params: any = { page, limit: 10 };
      if (loginSearch.trim()) params.search = loginSearch.trim();
      const res = await adminService.getUserLogins(params);
      const data = res.data;
      setLogins(data.logins || []);
      setLoginPagination(
        data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 }
      );
    } catch (e) {
      console.warn('Failed to load user logins:', e);
    } finally {
      setLoginsLoading(false);
    }
  };

  // Filter form state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Selection & Bulk action
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkAction, setBulkAction] = useState('');

  // Modals state
  const [previewItem, setPreviewItem] = useState<any>(null);
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    ids: number[];
    title: string;
    message: string;
  }>({
    open: false,
    ids: [],
    title: '',
    message: ''
  });
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<'csv' | 'sql' | 'pdf'>('csv');

  // Payment gateway (Bachs) status tile
  const [gateway, setGateway] = useState<{ enabled: boolean; mode: 'sandbox' | 'live' } | null>(null);
  useEffect(() => {
    adminPaymentGatewayService
      .get()
      .then((res) => setGateway(res.data?.gateway || null))
      .catch(() => setGateway(null));
  }, []);

  // Live Clock effect
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setLiveTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        }) + ' UTC'
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch telemetry overview stats
  const fetchOverviewStats = async () => {
    try {
      const res = await adminService.getStats();
      setStats(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch platform telemetry.');
    }
  };

  // Fetch paginated activities
  const fetchActivities = async (page = 1) => {
    try {
      setTableLoading(true);
      const params: any = {
        page,
        limit: 10
      };
      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (selectedType && selectedType !== 'all') params.type = selectedType;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const res = await adminService.getActivities(params);
      const data = res.data;
      setActivities(data.activities || []);
      setPagination(
        data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 }
      );
      if (data.types && Array.isArray(data.types)) {
        setTypesList(data.types);
      }
      setSelectedIds([]);
    } catch {
      // silent fallback
    } finally {
      setTableLoading(false);
    }
  };

  // Initial Load
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchOverviewStats(), fetchActivities(1), fetchUserLogins(1)]);
      setLoading(false);
    };
    init();
  }, []);

  // Handle Filter submit
  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchActivities(1);
  };

  // Format Helper Functions
  const formatShortCurrency = (amount: number | string) => {
    const num = Number(amount || 0);
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatFullCurrency = (amount: number | string) => {
    const num = Number(amount || 0);
    return num.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const renderSmartCurrency = (key: string, amount: number | string) => {
    const isFull = shortMode[key];
    const val = isFull ? formatFullCurrency(amount) : formatShortCurrency(amount);
    return (
      <span
        onClick={() => setShortMode(prev => ({ ...prev, [key]: !prev[key] }))}
        title="Click to toggle full / short format"
        className="cursor-pointer select-none transition-all duration-200"
      >
        ₦{val}
      </span>
    );
  };

  // Activity Type Badge styling helper
  const getActivityBadge = (type: string) => {
    const t = String(type || '').toLowerCase();
    if (t.includes('roi')) {
      return {
        bg: 'bg-emerald-400/10 dark:bg-emerald-400/15',
        text: 'text-emerald-500 dark:text-emerald-400',
        border: 'border-emerald-500/30'
      };
    }
    if (t.includes('deposit') || t.includes('fund') || t.includes('credit')) {
      return {
        bg: 'bg-sky-400/10 dark:bg-sky-400/15',
        text: 'text-sky-500 dark:text-sky-400',
        border: 'border-sky-500/30'
      };
    }
    if (t.includes('withdraw') || t.includes('debit')) {
      return {
        bg: 'bg-rose-400/10 dark:bg-rose-400/15',
        text: 'text-rose-500 dark:text-rose-400',
        border: 'border-rose-500/30'
      };
    }
    if (t.includes('bonus')) {
      return {
        bg: 'bg-amber-400/10 dark:bg-amber-400/15',
        text: 'text-amber-500 dark:text-amber-400',
        border: 'border-amber-500/30'
      };
    }
    return {
      bg: 'bg-indigo-400/10 dark:bg-indigo-400/15',
      text: 'text-indigo-500 dark:text-indigo-400',
      border: 'border-indigo-500/30'
    };
  };

  // Selection handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(activities.map(a => a.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Delete Action Execution
  const executeDelete = async () => {
    if (confirmModal.ids.length === 0) return;
    try {
      await adminService.deleteActivities({ ids: confirmModal.ids });
      setConfirmModal({ open: false, ids: [], title: '', message: '' });
      await Promise.all([fetchOverviewStats(), fetchActivities(pagination.page)]);
    } catch (err: any) {
      alert(err.message || 'Failed to delete activity records.');
    }
  };

  // Trigger Bulk Action
  const handleApplyBulk = () => {
    if (!bulkAction) return;
    if (selectedIds.length === 0) {
      alert('Please select at least one activity first.');
      return;
    }
    setConfirmModal({
      open: true,
      ids: selectedIds,
      title: 'Delete Selected Activities',
      message: `${selectedIds.length} activity record(s) will be permanently deleted from the database. This cannot be undone.`
    });
  };

  // Export Generation
  const handleConfirmExport = () => {
    const filename = `activities_export_${new Date().toISOString().slice(0, 10)}`;
    if (exportFormat === 'csv') {
      const headers = ['ID', 'Username', 'Type', 'Amount (NGN)', 'Reference', 'Date'];
      const rows = activities.map(a => [
        a.id,
        `"${a.username}"`,
        `"${a.type}"`,
        a.amount,
        `"${a.reference || ''}"`,
        `"${a.date || ''}"`
      ]);
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `${filename}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (exportFormat === 'sql') {
      let sql = `-- Activities Export\n-- Generated on: ${new Date().toISOString()}\n\n`;
      activities.forEach(a => {
        sql += `INSERT INTO \`userearnings\` (\`id\`, \`username\`, \`type\`, \`amount\`, \`reference\`, \`date\`) VALUES (${a.id}, '${a.username}', '${a.type}', ${a.amount}, '${a.reference || ''}', '${a.date || ''}');\n`;
      });
      const blob = new Blob([sql], { type: 'application/sql' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filename}.sql`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      window.print();
    }
    setExportModalOpen(false);
  };

  const u = stats?.users || {};
  const eq = stats?.systemEquity || {};
  const plat = stats?.platform || {};
  const actSummary = stats?.activitiesSummary || {};
  const dailyChart = stats?.charts?.daily || [];
  const byTypeChart = stats?.charts?.byType || [];

  // Max calculations for simple pure-CSS dynamic bar charts
  const maxDaily = Math.max(...dailyChart.map((d: any) => d.total), 1);
  const maxType = Math.max(...byTypeChart.map((t: any) => t.total), 1);

  return (
    <div className="space-y-6">
      {/* ======================================================== */}
      {/* HERO SECTION */}
      {/* ======================================================== */}
      <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 dark:border-white/[0.08] pb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
            <span className="text-slate-900 dark:text-white">Admin Command </span>
            <span className="bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-400 dark:from-violet-400 dark:via-indigo-300 dark:to-sky-300 bg-clip-text text-transparent">
              Center
            </span>
          </h2>
          <p className="text-[10px] sm:text-[11px] tracking-[0.2em] text-slate-500 font-semibold mt-2 uppercase">
            REAL-TIME PLATFORM TELEMETRY
          </p>
        </div>

      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* QUICK STATS (Link Clicks & Payment Gateway) */}
      {/* ======================================================== */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
            NORMAL LINK CLICKS
          </p>
          <p className="text-lg font-bold text-sky-600 dark:text-sky-400 mt-1">
            {Number(plat.normalClicks || 0).toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
            PAYMENT GATEWAY
          </p>
          <Link to="/admin/settings/payment" className={`block text-lg font-bold mt-1 ${gateway?.enabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {gateway ? `Bachs · ${gateway.enabled ? (gateway.mode === 'live' ? 'Live' : 'Sandbox') : 'Off'}` : '—'}
          </Link>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MAIN TELEMETRY CARDS (Users, Equity) */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        
        {/* 1. USERS CARD */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10 px-2.5 py-1 rounded-full uppercase">
              <Users className="w-3.5 h-3.5" /> USERS
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
              today <span className="text-emerald-600 dark:text-emerald-400 font-semibold">+{u.today || 0}</span>
            </span>
          </div>

          <p className="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white mt-4">
            {Number(u.total || 0).toLocaleString()}
          </p>
          <p className="text-[11px] tracking-wider text-slate-500 font-semibold mt-1">
            TOTAL REGISTERED USERS
          </p>

          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 mt-5">
            <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-3">
              <p className="text-[10px] tracking-wider text-slate-500 font-semibold">ACTIVE</p>
              <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                <span>{u.active || 0}</span>
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-3">
              <p className="text-[10px] tracking-wider text-slate-500 font-semibold">BANNED</p>
              <p className="text-base sm:text-lg font-bold text-rose-500 dark:text-rose-400 mt-1 flex items-center gap-1">
                <Ban className="w-3.5 h-3.5 shrink-0" />
                <span>{u.suspended || 0}</span>
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-3">
              <p className="text-[10px] tracking-wider text-slate-500 font-semibold">TODAY</p>
              <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1">
                {u.today || 0}
              </p>
            </div>
          </div>

          <div className="mt-2 sm:mt-2.5">
            <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-3">
              <p className="text-[10px] tracking-wider text-slate-500 font-semibold">EMAIL VERIFIED</p>
              <div className="flex items-end justify-between mt-1">
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {u.emailVerified || 0}
                </p>
                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mb-0.5">
                  {u.emailPending || 0} Pending
                </span>
              </div>
            </div>
          </div>

          <Link to="/admin/users" className="block mt-3">
            <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-sky-400/30 text-sky-600 dark:text-sky-300 text-xs font-bold tracking-wide active:scale-[0.98] transition">
              <Users className="w-3.5 h-3.5" />
              <span>MANAGE USERS</span>
            </button>
          </Link>
        </div>

        {/* 2. SYSTEM EQUITY CARD */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between flex-nowrap gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 rounded-full whitespace-nowrap">
              <Wallet className="w-3.5 h-3.5" /> SYSTEM EQUITY
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>Live
            </span>
          </div>

          <p className="text-4xl font-extrabold text-slate-900 dark:text-white mt-4">
            {renderSmartCurrency('userFunds', eq.totalUserFunds || 0)}
          </p>
          <p className="text-[11px] tracking-wider text-slate-500 font-semibold mt-1">
            TOTAL USERS BALANCE
          </p>

          {/* Users Deposits Card */}
          <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 mt-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Users Deposits</h3>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl p-2.5 min-w-0 overflow-hidden">
                <p className="text-[9px] font-semibold tracking-wide text-slate-600 dark:text-slate-400 uppercase truncate">
                  Successful
                </p>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1 truncate">
                  {renderSmartCurrency('depPaid', eq.deposits?.paid || 0)}
                </p>
              </div>

              <div className="bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl p-2.5 min-w-0 overflow-hidden">
                <p className="text-[9px] font-semibold tracking-wide text-slate-600 dark:text-slate-400 uppercase truncate">
                  Pending
                </p>
                <p className="text-sm font-bold text-amber-600 dark:text-yellow-400 mt-1 truncate">
                  {renderSmartCurrency('depPending', eq.deposits?.pending || 0)}
                </p>
              </div>

              <div className="bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl p-2.5 min-w-0 overflow-hidden">
                <p className="text-[9px] font-semibold tracking-wide text-slate-600 dark:text-slate-400 uppercase truncate">
                  Rejected
                </p>
                <p className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-1 truncate">
                  {renderSmartCurrency('depRejected', eq.deposits?.rejected || 0)}
                </p>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* ======================================================== */}
      {/* PILL NAVIGATION ROW */}
      {/* ======================================================== */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <Link
          to="/admin/users"
          className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-sky-50 dark:bg-sky-400/10 border border-sky-300 dark:border-sky-400/30 text-sky-600 dark:text-sky-300 text-xs font-bold tracking-wide active:scale-[0.97] transition"
        >
          <Users className="w-3.5 h-3.5" />
          <span>USERS</span>
        </Link>

        <Link
          to="/admin/deposits"
          className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-400/10 border border-emerald-300 dark:border-emerald-400/40 text-emerald-600 dark:text-emerald-300 text-xs font-bold tracking-wide active:scale-[0.97] transition"
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>DEPOSITS</span>
        </Link>


      </div>

      {/* ======================================================== */}
      {/* ACTIVITY SUMMARY STAT CARDS (5 Cards with Left Borders) */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 border-l-4 border-l-sky-500 dark:border-l-sky-400 shadow-sm">
          <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1">Total Activities</p>
          <h4 className="text-xl font-bold text-slate-900 dark:text-white">
            {Number(actSummary.totalActivities || 0).toLocaleString()}
          </h4>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 border-l-4 border-l-emerald-500 shadow-sm">
          <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1">Total Amount</p>
          <h4 className="text-xl font-bold text-slate-900 dark:text-white">
            ₦{Number(actSummary.totalAmount || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h4>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 border-l-4 border-l-amber-500 shadow-sm">
          <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1">Today's Activities</p>
          <h4 className="text-xl font-bold text-slate-900 dark:text-white">
            {Number(actSummary.todayActivities || 0).toLocaleString()}
          </h4>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 border-l-4 border-l-indigo-500 shadow-sm">
          <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1">Today's Amount</p>
          <h4 className="text-xl font-bold text-slate-900 dark:text-white">
            ₦{Number(actSummary.todayAmount || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h4>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 border-l-4 border-l-rose-500 shadow-sm">
          <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1">Distinct Types</p>
          <h4 className="text-xl font-bold text-slate-900 dark:text-white">
            {Number(actSummary.distinctTypes || 0).toLocaleString()}
          </h4>
        </div>
      </div>

      {/* ======================================================== */}
      {/* CHARTS ROW (Last 14 Days & Earnings by Type) */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Daily Earnings Bar Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-500 dark:text-sky-400" />
            <span>Earnings — Last 14 Days</span>
          </h3>

          <div className="h-64 flex items-end justify-between gap-1 sm:gap-2 pt-6 pb-2 border-b border-slate-200 dark:border-slate-800">
            {dailyChart.map((d: any, idx: number) => {
              const heightPercent = maxDaily > 0 ? (d.total / maxDaily) * 100 : 0;
              return (
                <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                  {/* Tooltip on hover */}
                  <div className="absolute -top-10 opacity-0 transition-opacity bg-slate-900 text-white text-[10px] font-semibold px-2 py-1 rounded shadow-lg pointer-events-none z-20 whitespace-nowrap">
                    ₦{d.total.toLocaleString()}
                  </div>
                  {/* Bar */}
                  <div
                    className="w-full bg-sky-500/60 dark:bg-sky-400/60 rounded-t transition-all duration-300 min-h-[4px]"
                    style={{ height: `${Math.max(4, heightPercent)}%` }}
                  ></div>
                  {/* Label */}
                  <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-2 rotate-[-45deg] origin-top-left hidden sm:inline">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Earnings by Type Horizontal Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            <span>Earnings by Type</span>
          </h3>

          <div className="h-64 overflow-y-auto space-y-3 pr-2 styled-scroll">
            {byTypeChart.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-20">No categorized activities found.</p>
            ) : (
              byTypeChart.map((t: any, idx: number) => {
                const widthPercent = maxType > 0 ? (t.total / maxType) * 100 : 0;
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 uppercase">
                        {t.type}
                      </span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        ₦{t.total.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500/60 dark:bg-emerald-400/60 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(2, widthPercent)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* USER LOGINS TABLE CARD (Username, Login Time, Platform, IP) */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm relative">
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <LogIn className="w-4 h-4 text-emerald-500" />
              <span>User Login Activity</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live tracking of users logging in across Website and Mobile App with exact timestamps.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search username, role, IP..."
                value={loginSearch}
                onChange={e => setLoginSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') fetchUserLogins(1); }}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <button
              type="button"
              onClick={() => fetchUserLogins(1)}
              disabled={loginsLoading}
              className="bg-emerald-500 text-white px-3.5 py-2 rounded-lg text-xs font-bold shadow-md shadow-emerald-500/20 transition flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loginsLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto styled-scroll">
          <table className="w-full text-xs min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                <th className="px-5 py-3 text-left">User</th>
                <th className="px-5 py-3 text-left">Role</th>
                <th className="px-5 py-3 text-left">Login Time</th>
                <th className="px-5 py-3 text-left">Platform</th>
                <th className="px-5 py-3 text-left">IP Address</th>
                <th className="px-5 py-3 text-center">Session Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {loginsLoading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
                    <span>Loading user logins...</span>
                  </td>
                </tr>
              ) : logins.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    No recent logins recorded.
                  </td>
                </tr>
              ) : (
                logins.map((item, idx) => {
                  const loginDate = item.login_time ? new Date(item.login_time) : null;
                  const isAndroid = item.platform === 'android';
                  const isIos = item.platform === 'ios';
                  const isMobile = isAndroid || isIos;
                  const isRevoked = item.is_revoked === 1;

                  return (
                    <tr key={item.id || idx} className=" transition">
                      {/* User */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center shrink-0 border border-emerald-500/20">
                            {item.username ? item.username.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white text-xs">
                              @{item.username}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {[item.firstname, item.lastname].filter(Boolean).join(' ') || item.email || 'User'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {item.role || 'user'}
                        </span>
                      </td>

                      {/* Login Time */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-medium">
                          <Clock className="w-3.5 h-3.5 text-emerald-500" />
                          <span>
                            {loginDate
                              ? loginDate.toLocaleString(undefined, {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  second: '2-digit'
                                })
                              : '—'}
                          </span>
                        </div>
                      </td>

                      {/* Platform */}
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                          isMobile
                            ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-brand border-blue-200 dark:border-blue-500/30'
                            : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                        }`}>
                          {isMobile ? <Smartphone className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}
                          <span>{isAndroid ? 'Android App' : isIos ? 'iOS App' : 'Website'}</span>
                        </span>
                      </td>

                      {/* IP Address */}
                      <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {item.ip_address || '127.0.0.1'}
                      </td>

                      {/* Session Status */}
                      <td className="px-5 py-3.5 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isRevoked
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
                            : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                        }`}>
                          {isRevoked ? 'Expired / Logged Out' : 'Active'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Logins Pagination */}
        {loginPagination.totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Showing page {loginPagination.page} of {loginPagination.totalPages} ({loginPagination.total} total logins)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fetchUserLogins(loginPagination.page - 1)}
                disabled={loginPagination.page <= 1}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => fetchUserLogins(loginPagination.page + 1)}
                disabled={loginPagination.page >= loginPagination.totalPages}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* ACTIVITIES TABLE CARD (Filter, Search, Table, Pagination) */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm relative">

        {/* Card Header: Title + Filters */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 shrink-0">
            <Activity className="w-4 h-4 text-sky-500 dark:text-sky-400" />
            <span>Activities</span>
          </h3>

          <form onSubmit={handleFilterSubmit} className="flex flex-col sm:flex-row flex-wrap gap-2 items-stretch sm:items-center w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Username, ref or type…"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>

            {/* Type Filter */}
            <select
              value={selectedType}
              onChange={e => setSelectedType(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
            >
              <option value="all">All Types</option>
              {typesList.map((t, idx) => (
                <option key={idx} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Date Range */}
            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              <input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="w-full sm:w-auto bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none"
              />
              <input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="w-full sm:w-auto bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto mt-1 sm:mt-0">
              <button
                type="submit"
                className="flex-1 sm:flex-initial justify-center bg-sky-500 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-md shadow-sky-500/20 transition flex items-center gap-1.5"
              >
                <Filter className="w-3 h-3" />
                <span>Apply</span>
              </button>

              <button
                type="button"
                onClick={() => setExportModalOpen(true)}
                className="flex-1 sm:flex-initial justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 transition flex items-center gap-1.5"
              >
                <FileDown className="w-3.5 h-3.5 text-slate-400" />
                <span>Export</span>
              </button>
            </div>
          </form>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto styled-scroll">
          <table className="w-full text-xs min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
                <th className="px-5 py-3 text-left w-10">
                  <input
                    type="checkbox"
                    checked={
                      activities.length > 0 &&
                      selectedIds.length === activities.length
                    }
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sky-500 focus:ring-sky-400 cursor-pointer"
                  />
                </th>
                <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Reference
                </th>
                <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-3 py-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {activities.length > 0 ? (
                activities.map(act => {
                  const badge = getActivityBadge(act.type);
                  const isChecked = selectedIds.includes(act.id);
                  const avatarSrc = act.user_image
                    ? `/dashboard/assets/img/profilephotos/${act.user_image}`
                    : '/WhiteManBG.jfif';

                  return (
                    <tr
                      key={act.id}
                      className={`transition ${
                        isChecked ? 'bg-sky-50/50 dark:bg-sky-500/[0.08]' : ''
                      }`}
                    >
                      <td className="px-5 py-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectRow(act.id)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sky-500 focus:ring-sky-400 cursor-pointer"
                        />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={avatarSrc}
                            alt={act.username || 'User'}
                            onError={(e: any) => {
                              e.target.src = '/WhiteManBG.jfif';
                            }}
                            className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <span className="font-bold text-slate-900 dark:text-white truncate">
                            {act.username || 'Unknown'}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${badge.bg} ${badge.text} ${badge.border}`}
                        >
                          {act.type || 'Activity'}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        ₦{Number(act.amount || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-5 py-4 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                        {act.reference || '—'}
                      </td>

                      <td className="px-5 py-4 text-slate-500 whitespace-nowrap">
                        {act.date || act.created_at || '—'}
                      </td>

                      <td className="px-3 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(act)}
                            title="Preview Activity"
                            className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-sky-50 dark:bg-sky-500/20 text-sky-600 dark:text-sky-300 transition text-[11px] font-semibold"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Preview</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setConfirmModal({
                                open: true,
                                ids: [act.id],
                                title: 'Delete Activity Record',
                                message: `Activity #${act.id} for "${act.username}" will be permanently removed.`
                              });
                            }}
                            title="Delete Activity"
                            className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition text-[11px] font-semibold"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <Activity className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p>No activities found matching this filter.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bulk Actions Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 flex-wrap text-xs">
          <div className="flex items-center gap-2">
            <select
              value={bulkAction}
              onChange={e => setBulkAction(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none"
            >
              <option value="">Bulk Actions</option>
              <option value="delete">Delete Selected</option>
            </select>
            <button
              type="button"
              onClick={handleApplyBulk}
              className="bg-sky-500 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition shadow-sm"
            >
              Go
            </button>
          </div>

          <span className="text-slate-500">
            Showing {activities.length > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0}–
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
          </span>

          {pagination.totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => fetchActivities(pagination.page - 1)}
                className="h-8 px-2.5 flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-30 disabled:pointer-events-none transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                .filter(p => Math.abs(p - pagination.page) <= 2)
                .map(p => (
                  <button
                    key={p}
                    onClick={() => fetchActivities(p)}
                    className={`w-8 h-8 rounded-lg font-semibold transition ${
                      pagination.page === p
                        ? 'bg-sky-500 text-white'
                        : 'border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {p}
                  </button>
                ))}

              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchActivities(pagination.page + 1)}
                className="h-8 px-2.5 flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-30 disabled:pointer-events-none transition"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* PREVIEW MODAL */}
      {/* ======================================================== */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-sky-500 dark:text-sky-400" />
                <span>Activity Preview</span>
              </h3>
              <button
                onClick={() => setPreviewItem(null)}
                className="text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src={
                    previewItem.user_image
                      ? `/dashboard/assets/img/profilephotos/${previewItem.user_image}`
                      : '/WhiteManBG.jfif'
                  }
                  alt={previewItem.username}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                />
                <div>
                  <h4 className="font-bold text-base text-slate-900 dark:text-white">
                    {previewItem.username}
                  </h4>
                  <p className="text-xs text-slate-500">Activity #{previewItem.id}</p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs border-t border-slate-200 dark:border-slate-800 pt-4">
                <dt className="text-slate-500 font-semibold uppercase">Type</dt>
                <dd className="font-semibold text-right text-slate-900 dark:text-white">
                  {previewItem.type}
                </dd>

                <dt className="text-slate-500 font-semibold uppercase">Amount</dt>
                <dd className="font-bold text-right text-emerald-600 dark:text-emerald-400 font-mono">
                  ₦{Number(previewItem.amount || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                </dd>

                <dt className="text-slate-500 font-semibold uppercase">Reference</dt>
                <dd className="text-slate-600 dark:text-slate-300 font-mono text-[11px] text-right break-all">
                  {previewItem.reference || '—'}
                </dd>

                <dt className="text-slate-500 font-semibold uppercase">Date</dt>
                <dd className="text-slate-600 dark:text-slate-300 text-right">
                  {previewItem.date || previewItem.created_at || '—'}
                </dd>
              </dl>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white font-medium transition text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* CONFIRM DELETE MODAL */}
      {/* ======================================================== */}
      {confirmModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center">
            <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center text-xl bg-rose-50 dark:bg-rose-500/15 text-rose-500">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
              {confirmModal.title}
            </h3>
            <p className="text-slate-500 text-xs mb-6 leading-relaxed">
              {confirmModal.message}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal({ open: false, ids: [], title: '', message: '' })}
                className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white font-medium transition text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                className="flex-1 py-2 rounded-xl bg-rose-500 text-white font-bold transition text-xs shadow-md"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* EXPORT MODAL */}
      {/* ======================================================== */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileDown className="w-4 h-4 text-sky-500 dark:text-sky-400" />
                <span>Export Activities</span>
              </h3>
              <button
                onClick={() => setExportModalOpen(false)}
                className="text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2.5">
                  Select Format
                </p>
                <div className="flex gap-2">
                  {(['csv', 'pdf', 'sql'] as const).map(fmt => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setExportFormat(fmt)}
                      className={`flex-1 py-2.5 rounded-xl border text-xs font-bold uppercase transition ${
                        exportFormat === fmt
                          ? 'border-sky-500 bg-sky-50 text-sky-600 dark:border-sky-400 dark:bg-sky-400/10 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setExportModalOpen(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmExport}
                  className="flex-1 py-2 rounded-xl bg-sky-500 text-white font-bold text-xs shadow-md transition"
                >
                  Download / Generate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
