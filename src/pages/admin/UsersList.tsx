import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSiteName } from '../../components/brand/BrandLogo';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import {
  Users,
  CheckCircle2,
  Ban,
  MailCheck,
  Search,
  FileDown,
  Trash2,
  Check,
  Eye,
  UserCheck,
  X,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
  DollarSign,
  Phone,
  Mail,
  Calendar,
  Lock,
  Edit,
  UserX,
  ShieldCheck,
  ShieldAlert,
  ArrowUpDown
} from 'lucide-react';

interface UserRecord {
  id: number;
  code?: string;
  username: string;
  firstname?: string;
  lastname?: string;
  email: string;
  phone?: string;
  role: string;
  status: string;
  funds: string | number;
  verified: number | string;
  is_verified: number;
  date: string;
  time?: string;
  image?: string;
  nin?: string;
  gender?: string;
  countryname?: string;
}

interface StatsData {
  totalUsers: number;
  activeUsers: number;
  bannedUsers: number;
  emailUnverified: number;
  kycPending: number;
}

export const UsersList: React.FC = () => {
  const site = useSiteName();
  const [searchParams, setSearchParams] = useSearchParams();

  // State
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [stats, setStats] = useState<StatsData>({
    totalUsers: 0,
    activeUsers: 0,
    bannedUsers: 0,
    emailUnverified: 0,
    kycPending: 0
  });

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters (controlled inputs)
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kycFilter, setKycFilter] = useState('all');
  const [emailFilter, setEmailFilter] = useState('all');

  // Pagination
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1
  });

  // Checkbox Selection
  const [selectedUsernames, setSelectedUsernames] = useState<string[]>([]);
  const [bulkActionType, setBulkActionType] = useState('');

  // Modals
  const [confirmModal, setConfirmModal] = useState<{
    action: 'vendor' | 'suspendUser' | 'activate' | 'delete' | 'unverify';
    username?: string;
    name?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Profile View & Edit Modal
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({
    firstname: '',
    lastname: '',
    email: '',
    phone: '',
    funds: 0,
    status: 'active',
    verified: 0,
    is_verified: 0,
    password: ''
  });
  const [editSaving, setEditSaving] = useState(false);

  // Export Modal
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<'csv' | 'pdf' | 'sql'>('csv');

  // Fetch Users
  const fetchUsers = useCallback(
    async (
      page = 1,
      filterOverrides?: {
        search?: string;
        status?: string;
        verified?: string;
        is_verified?: string;
      }
    ) => {
      try {
        setLoading(true);
        setErrorMsg('');

        const activeSearch =
          filterOverrides && 'search' in filterOverrides
            ? (filterOverrides.search || '')
            : (searchParams.get('search') || '');

        const activeStatus =
          filterOverrides && 'status' in filterOverrides
            ? (filterOverrides.status || 'all')
            : (searchParams.get('status') || 'all');

        const activeKyc =
          filterOverrides && 'verified' in filterOverrides
            ? (filterOverrides.verified || 'all')
            : (searchParams.get('verified') || 'all');

        const activeEmail =
          filterOverrides && 'is_verified' in filterOverrides
            ? (filterOverrides.is_verified || 'all')
            : (searchParams.get('is_verified') || 'all');

        const params: any = {
          page,
          limit: pagination.limit,
          search: activeSearch.trim() ? activeSearch.trim() : undefined,
          status: activeStatus && activeStatus !== 'all' ? activeStatus : undefined,
          verified: activeKyc && activeKyc !== 'all' ? activeKyc : undefined,
          is_verified: activeEmail && activeEmail !== 'all' ? activeEmail : undefined
        };

        const res = await adminService.getUsers(params);
        const data = res.data;

        setUsers(data.users || []);
        if (data.stats) setStats(data.stats);
        if (data.pagination) setPagination(data.pagination);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to fetch users list.');
      } finally {
        setLoading(false);
      }
    },
    [searchParams, pagination.limit]
  );

  // Sync state with URL params
  useEffect(() => {
    const q = searchParams.get('search') || '';
    const st = searchParams.get('status') || 'all';
    const kyc = searchParams.get('verified') || 'all';
    const em = searchParams.get('is_verified') || 'all';
    const p = Math.max(1, parseInt(searchParams.get('page') || '1', 10));

    setSearch(q);
    setStatusFilter(st === 'banned' ? 'suspended' : st);
    setKycFilter(kyc === '2' ? 'approved' : kyc);
    setEmailFilter(em);

    fetchUsers(p, {
      search: q,
      status: st,
      verified: kyc,
      is_verified: em
    });
  }, [searchParams]);

  // Apply Form Filters
  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();

    if (search.trim()) next.set('search', search.trim());
    if (statusFilter && statusFilter !== 'all') next.set('status', statusFilter);
    if (kycFilter && kycFilter !== 'all') next.set('verified', kycFilter);
    if (emailFilter && emailFilter !== 'all') next.set('is_verified', emailFilter);

    setSearchParams(next);
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setKycFilter('all');
    setEmailFilter('all');
    setSearchParams(new URLSearchParams());
  };

  // Stat Card Quick Filter
  const handleStatCardClick = (filterType: 'all' | 'active' | 'suspended' | 'unverified' | 'kyc') => {
    const next = new URLSearchParams();
    if (filterType === 'active') {
      next.set('status', 'active');
    } else if (filterType === 'suspended') {
      next.set('status', 'suspended');
    } else if (filterType === 'unverified') {
      next.set('is_verified', '0');
    } else if (filterType === 'kyc') {
      next.set('verified', '2');
    }
    setSearchParams(next);
  };

  // Checkbox handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedUsernames(users.map((u) => u.username));
    } else {
      setSelectedUsernames([]);
    }
  };

  const handleSelectOne = (username: string) => {
    setSelectedUsernames((prev) =>
      prev.includes(username) ? prev.filter((u) => u !== username) : [...prev, username]
    );
  };

  // Helper metadata for confirmation modal
  const actionMeta = {
    vendor: {
      icon: UserCheck,
      color: 'indigo',
      title: 'Verify User Email',
      msg: 'email will be verified.',
      btnText: 'Verify Email',
      btnClass: 'bg-indigo-600 shadow-indigo-600/20 text-white'
    },
    unverify: {
      icon: Mail,
      color: 'amber',
      title: 'Unverify Email',
      msg: 'email verification badge will be removed.',
      btnText: 'Unverify',
      btnClass: 'bg-amber-600 shadow-amber-600/20 text-white'
    },
    suspendUser: {
      icon: Ban,
      color: 'rose',
      title: 'Suspend User',
      msg: 'will be suspended and lose account access immediately.',
      btnText: 'Suspend User',
      btnClass: 'bg-rose-600 shadow-rose-600/20 text-white'
    },
    activate: {
      icon: Check,
      color: 'emerald',
      title: 'Activate User',
      msg: 'will be reactivated and regain full platform access.',
      btnText: 'Activate User',
      btnClass: 'bg-emerald-600 shadow-emerald-600/20 text-white'
    },
    delete: {
      icon: Trash2,
      color: 'rose',
      title: 'Delete User',
      msg: 'will be permanently deleted along with all transactions and records. This cannot be undone.',
      btnText: 'Delete User',
      btnClass: 'bg-rose-600 shadow-rose-600/20 text-white'
    }
  };

  // Single Action Triggers
  const openSingleAction = (
    action: 'vendor' | 'suspendUser' | 'activate' | 'delete' | 'unverify',
    user: UserRecord
  ) => {
    setConfirmModal({
      action,
      username: user.username,
      name: `${user.username} (${user.email || 'No email'})`,
      onConfirm: async () => {
        try {
          await adminService.processUserAction({
            action,
            username: user.username,
            id: user.id
          });
          setSuccessMsg(`User ${user.username} action '${action}' completed successfully.`);
          setSelectedUsernames((prev) => prev.filter((u) => u !== user.username));
          await fetchUsers(pagination.page);
          if (selectedUser?.username === user.username) {
            // Update modal state if open
            setSelectedUser((prev) =>
              prev
                ? {
                    ...prev,
                    status:
                      action === 'suspendUser'
                        ? 'suspended'
                        : action === 'activate'
                        ? 'active'
                        : prev.status,
                    is_verified: action === 'vendor' ? 1 : action === 'unverify' ? 0 : prev.is_verified
                  }
                : null
            );
          }
        } catch (err: any) {
          setErrorMsg(err.message || 'Failed to complete user action.');
        }
      }
    });
  };

  // Bulk Action Execution
  const handleApplyBulk = () => {
    if (!bulkActionType) return;
    if (selectedUsernames.length === 0) {
      alert('Please select at least one user from the table first.');
      return;
    }

    const type = bulkActionType as 'delete' | 'suspendUser' | 'activate' | 'vendor';

    setConfirmModal({
      action: type,
      name: `${selectedUsernames.length} selected user(s)`,
      onConfirm: async () => {
        try {
          await adminService.processUserAction({
            bulk_action: type,
            usernames: selectedUsernames
          });
          setSuccessMsg(
            `Successfully executed '${type}' for ${selectedUsernames.length} user(s).`
          );
          setSelectedUsernames([]);
          setBulkActionType('');
          await fetchUsers(pagination.page);
        } catch (err: any) {
          setErrorMsg(err.message || 'Failed to execute bulk action.');
        }
      }
    });
  };

  // View User Profile
  const openUserDetails = (u: UserRecord) => {
    setSelectedUser(u);
    setIsEditing(false);
    setEditFormData({
      firstname: u.firstname || '',
      lastname: u.lastname || '',
      email: u.email || '',
      phone: u.phone || '',
      funds: Number(u.funds || 0),
      status: u.status || 'active',
      verified: Number(u.verified || 0),
      is_verified: u.is_verified || 0,
      password: ''
    });
  };

  // Save User Edit Form
  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    try {
      setEditSaving(true);
      setErrorMsg('');
      await adminService.processUserAction({
        action: 'edit',
        username: selectedUser.username,
        id: selectedUser.id,
        ...editFormData
      });
      setSuccessMsg(`User ${selectedUser.username} updated successfully!`);
      setIsEditing(false);
      await fetchUsers(pagination.page);
      setSelectedUser((prev) =>
        prev
          ? {
              ...prev,
              ...editFormData,
              funds: String(editFormData.funds),
            }
          : null
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update user.');
    } finally {
      setEditSaving(false);
    }
  };

  // Format Display Helpers
  const formatJoinedDate = (dateStr: string) => {
    if (!dateStr || !dateStr.trim()) return 'N/A';
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric'
      });
    }
    return dateStr;
  };

  // Export generation
  const handleExport = () => {
    try {
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `users-export-${dateStr}.${exportFormat}`;

      if (exportFormat === 'csv') {
        const headers = ['ID', 'Username', 'First Name', 'Last Name', 'Email', 'Phone', 'Balance', 'Status', 'Email Verified', 'Joined Date'];
        const csvRows = users.map((u) => [
          u.id,
          `"${u.username || ''}"`,
          `"${u.firstname || ''}"`,
          `"${u.lastname || ''}"`,
          `"${u.email || ''}"`,
          `"${u.phone || ''}"`,
          Number(u.funds || 0).toFixed(2),
          u.status || 'inactive',
          u.is_verified ? 'Verified' : 'Unverified',
          `"${u.date || ''}"`
        ]);
        const content = [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      } else if (exportFormat === 'sql') {
        const sqlStatements = users.map((u) => {
          return `INSERT INTO users (id, username, email, phone, funds, status, verified, is_verified, date) VALUES (${u.id}, '${u.username}', '${u.email || ''}', '${u.phone || ''}', '${u.funds}', '${u.status}', ${u.verified || 0}, ${u.is_verified || 0}, '${u.date}');`;
        });
        const content = sqlStatements.join('\n');
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        // PDF fallback as structured print window
        const printWin = window.open('', '_blank');
        if (printWin) {
          printWin.document.write(`
            <html>
              <head><title>Users Directory Export</title><style>
                body { font-family: sans-serif; font-size: 11px; padding: 20px; color: #27272a; }
                table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                th, td { border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; }
                th { background-color: #f1f5f9; font-weight: bold; }
                h2 { margin: 0; color: #0284c7; }
              </style></head>
              <body>
                <h2>${site} — Users Directory Export</h2>
                <p>Generated: ${new Date().toLocaleString()} | Total Users: ${users.length}</p>
                <table>
                  <thead>
                    <tr><th>User</th><th>Email</th><th>Phone</th><th>Balance</th><th>Status</th><th>Joined</th></tr>
                  </thead>
                  <tbody>
                    ${users
                      .map(
                        (u) => `<tr>
                          <td><strong>${u.username}</strong></td>
                          <td>${u.email || '—'}</td>
                          <td>${u.phone || '—'}</td>
                          <td>₦${Number(u.funds || 0).toLocaleString()}</td>
                          <td>${u.status}</td>
                          <td>${u.date}</td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
                <script>window.print();</script>
              </body>
            </html>
          `);
          printWin.document.close();
        }
      }
      setExportModalOpen(false);
      setSuccessMsg(`Export file generated successfully (${exportFormat.toUpperCase()}).`);
    } catch {
      setErrorMsg('Failed to generate export file.');
    }
  };


  const hasActiveFilters = Boolean(
    search.trim() ||
      statusFilter !== 'all' ||
      kycFilter !== 'all' ||
      emailFilter !== 'all'
  );

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Toast Notifications */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <p className="font-medium">{successMsg}</p>
          </div>
          <button
            onClick={() => setSuccessMsg('')}
            className="p-1 rounded-lg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="font-medium">{errorMsg}</p>
          </div>
          <button
            onClick={() => setErrorMsg('')}
            className="p-1 rounded-lg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ============================= STAT CARDS ============================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <div
          onClick={() => handleStatCardClick('all')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 transition-all cursor-pointer shadow-sm group"
        >
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-sky-500/15 rounded-xl text-sky-500 transition-transform">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                Total Users
              </p>
              <h4 className="text-xl font-extrabold text-slate-900 dark:text-white truncate">
                {stats.totalUsers.toLocaleString()}
              </h4>
            </div>
          </div>
        </div>

        {/* Active */}
        <div
          onClick={() => handleStatCardClick('active')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 transition-all cursor-pointer shadow-sm group"
        >
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-emerald-500/15 rounded-xl text-emerald-500 transition-transform">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                Active
              </p>
              <h4 className="text-xl font-extrabold text-slate-900 dark:text-white truncate">
                {stats.activeUsers.toLocaleString()}
              </h4>
            </div>
          </div>
        </div>

        {/* Banned / Suspended */}
        <div
          onClick={() => handleStatCardClick('suspended')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 transition-all cursor-pointer shadow-sm group"
        >
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-rose-500/15 rounded-xl text-rose-500 transition-transform">
              <Ban className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                Banned
              </p>
              <h4 className="text-xl font-extrabold text-slate-900 dark:text-white truncate">
                {stats.bannedUsers.toLocaleString()}
              </h4>
            </div>
          </div>
        </div>

        {/* Email Unverified */}
        <div
          onClick={() => handleStatCardClick('unverified')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 transition-all cursor-pointer shadow-sm group"
        >
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-amber-500/15 rounded-xl text-amber-500 transition-transform">
              <MailCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                Email Unverified
              </p>
              <h4 className="text-xl font-extrabold text-slate-900 dark:text-white truncate">
                {stats.emailUnverified.toLocaleString()}
              </h4>
            </div>
          </div>
        </div>

      </div>

      {/* ============================= USERS TABLE CARD ============================= */}
      <div
        id="users-wrapper"
        className="bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.07] rounded-2xl overflow-hidden shadow-sm relative"
      >

        {/* Card Header: Title + Filters */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-white/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 shrink-0">
            <Users className="w-5 h-5 text-sky-500" />
            Users List
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400 font-normal">
              {pagination.total} registered
            </span>
          </h3>

          <form onSubmit={handleApplyFilter} className="flex flex-wrap gap-2 items-center">
            {/* Search Input */}
            <div className="relative w-full lg:w-56">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Name, username or email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 dark:bg-black/25 border border-slate-200 dark:border-white/[0.08] rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 dark:bg-[#111113] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/40 cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended / Banned</option>
            </select>

            {/* Email Verification Filter */}
            <select
              value={emailFilter}
              onChange={(e) => setEmailFilter(e.target.value)}
              className="bg-slate-50 dark:bg-[#111113] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/40 cursor-pointer"
            >
              <option value="all">All Emails</option>
              <option value="1">Verified</option>
              <option value="0">Unverified</option>
            </select>

            {/* Apply Button */}
            <button
              type="submit"
              className="bg-sky-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-sky-500/20 transition-all cursor-pointer flex items-center gap-1.5"
            >
              Apply
            </button>

            {/* Reset Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Reset
              </button>
            )}

            {/* Export Trigger */}
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2 text-xs text-slate-700 dark:text-white transition flex items-center gap-1.5 cursor-pointer ml-1"
            >
              <FileDown className="w-3.5 h-3.5 text-slate-400" />
              Export
            </button>
          </form>
        </div>

        {/* ============================= DATA TABLE ============================= */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[1400px]">
            <thead>
              <tr className="bg-slate-50/75 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/[0.06] text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                <th className="px-5 sm:px-6 py-3.5 text-left w-10">
                  <input
                    type="checkbox"
                    checked={users.length > 0 && selectedUsernames.length === users.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 dark:border-white/20 bg-white dark:bg-white/5 text-sky-500 focus:ring-sky-500 cursor-pointer"
                  />
                </th>
                <th className="px-5 sm:px-6 py-3.5 text-left">User</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Balance</th>
                <th className="px-5 sm:px-6 py-3.5 text-left">Joined</th>
                <th className="px-5 sm:px-6 py-3.5 text-center">Status</th>
                <th className="px-3 py-3.5 text-center">View</th>
                <th className="px-3 py-3.5 text-center">Verify</th>
                <th className="px-3 py-3.5 text-center">Suspend</th>
                <th className="px-3 py-3.5 text-center">Activate</th>
                {/* <th className="px-3 py-3.5 text-center">Delete</th> */}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 dark:divide-white/[0.05]">
              {loading ? (
                <tr>
                  <td colSpan={11} className="px-6 py-14 text-center text-slate-400">
                    <div className="w-8 h-8 border-3 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading users…
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-6 py-16 text-center text-slate-400">
                    <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-semibold">No users found matching this filter.</p>
                  </td>
                </tr>
              ) : (
                users.map((row) => {
                  const isActive = row.status?.toLowerCase() === 'active';
                  const avatarSrc =
                    row.image && row.image !== 'no-avatar.png'
                      ? `/dashboard/assets/img/profilephotos/${row.image}`
                      : null;

                  return (
                    <tr
                      key={row.id}
                      className="transition"
                    >
                      {/* Checkbox */}
                      <td className="px-5 sm:px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedUsernames.includes(row.username)}
                          onChange={() => handleSelectOne(row.username)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-white/20 bg-white dark:bg-white/5 text-sky-500 focus:ring-sky-500 cursor-pointer"
                        />
                      </td>

                      {/* User (Avatar, Username, Email) */}
                      <td className="px-5 sm:px-6 py-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {avatarSrc ? (
                            <img
                              src={avatarSrc}
                              alt={row.username}
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-white/10 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm">
                              {row.username ? row.username.charAt(0).toUpperCase() : 'U'}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Link
                                to={`/admin/edit-user?code=${encodeURIComponent(row.code || row.username)}`}
                                className="text-sm font-bold text-slate-900 dark:text-white block truncate transition-colors"
                              >
                                {row.username}
                              </Link>
                              {row.is_verified === 1 && (
                                <span title="Email Verified">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-500" />
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                              {row.email || '—'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Balance */}
                      <td className="px-5 sm:px-6 py-4 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        ₦{Number(row.funds || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      {/* Joined Date */}
                      <td className="px-5 sm:px-6 py-4 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">
                        {formatJoinedDate(row.date)}
                      </td>

                      {/* Account Status Badge */}
                      <td className="px-5 sm:px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase whitespace-nowrap ${
                            isActive
                              ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                          }`}
                        >
                          {isActive ? (
                            <CheckCircle2 className="w-2.5 h-2.5" />
                          ) : (
                            <Ban className="w-2.5 h-2.5" />
                          )}
                          {row.status || 'inactive'}
                        </span>
                      </td>

                      {/* View Button */}
                      <td className="px-3 py-4 text-center">
                        <Link
                          to={`/admin/edit-user?code=${encodeURIComponent(row.code || row.username)}`}
                          title="View Profile"
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-white transition-all whitespace-nowrap text-[11px] font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </Link>
                      </td>

                      {/* Verify Email Button */}
                      <td className="px-3 py-4 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            openSingleAction(row.is_verified === 1 ? 'unverify' : 'vendor', row)
                          }
                          title={row.is_verified === 1 ? 'Unverify Email' : 'Verify User Email'}
                          className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg transition-all whitespace-nowrap text-[11px] font-semibold cursor-pointer ${
                            row.is_verified === 1
                              ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                              : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>{row.is_verified === 1 ? 'Verified' : 'Verify'}</span>
                        </button>
                      </td>

                      {/* Suspend Button */}
                      <td className="px-3 py-4 text-center">
                        <button
                          type="button"
                          disabled={!isActive}
                          onClick={() => openSingleAction('suspendUser', row)}
                          title="Suspend User"
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 disabled:opacity-30 disabled:pointer-events-none transition-all whitespace-nowrap text-[11px] font-semibold cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Suspend</span>
                        </button>
                      </td>

                      {/* Activate Button */}
                      <td className="px-3 py-4 text-center">
                        <button
                          type="button"
                          disabled={isActive}
                          onClick={() => openSingleAction('activate', row)}
                          title="Activate User"
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 disabled:opacity-30 disabled:pointer-events-none transition-all whitespace-nowrap text-[11px] font-semibold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Activate</span>
                        </button>
                      </td>

                      {/* Delete Button */}
                      {/* <td className="px-3 py-4 text-center">
                        <button
                          type="button"
                          onClick={() => openSingleAction('delete', row)}
                          title="Delete User"
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-all whitespace-nowrap text-[11px] font-semibold cursor-pointer shadow-sm"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </td> */}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ============================= BULK ACTIONS & PAGINATION FOOTER ============================= */}
        <div className="p-5 sm:p-6 border-t border-slate-200 dark:border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <select
              value={bulkActionType}
              onChange={(e) => setBulkActionType(e.target.value)}
              className="bg-slate-50 dark:bg-[#111113] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="">Bulk Actions</option>
              <option value="delete">Delete Selected</option>
              <option value="suspendUser">Suspend Selected</option>
              <option value="activate">Activate Selected</option>
              <option value="vendor">Verify Email Selected</option>
            </select>
            <button
              type="button"
              onClick={handleApplyBulk}
              className="bg-sky-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-sky-500/20"
            >
              Apply
            </button>
            {selectedUsernames.length > 0 && (
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium ml-1">
                ({selectedUsernames.length} selected)
              </span>
            )}
          </div>

          <span className="text-xs text-slate-500">
            Total Filtered Rows Shown: {pagination.total.toLocaleString()}
          </span>

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                disabled={pagination.page <= 1}
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.set('page', String(pagination.page - 1));
                  setSearchParams(next);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.08] text-slate-500 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                const p = i + 1;
                return (
                  <button
                    key={p}
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      next.set('page', String(p));
                      setSearchParams(next);
                    }}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition cursor-pointer ${
                      pagination.page === p
                        ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                        : 'border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.set('page', String(pagination.page + 1));
                  setSearchParams(next);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.08] text-slate-500 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ============================= CONFIRM MODAL ============================= */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => !actionLoading && setConfirmModal(null)}
          />
          <div className="relative w-full max-w-sm bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl p-6 text-center z-10 animate-in zoom-in-95 duration-150">
            {/* Modal Icon Container */}
            {(() => {
              const meta = actionMeta[confirmModal.action] || actionMeta.delete;
              const IconComp = meta.icon;
              return (
                <div
                  className={`w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl ${
                    meta.color === 'emerald'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : meta.color === 'indigo'
                      ? 'bg-indigo-500/15 text-indigo-500'
                      : meta.color === 'amber'
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-rose-500/15 text-rose-500'
                  }`}
                >
                  <IconComp className="w-7 h-7" />
                </div>
              );
            })()}

            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              {(actionMeta[confirmModal.action] || actionMeta.delete).title}
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              Are you sure? <strong className="text-slate-800 dark:text-slate-200">{confirmModal.name}</strong>{' '}
              {(actionMeta[confirmModal.action] || actionMeta.delete).msg}
            </p>

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-white transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={async () => {
                  try {
                    setActionLoading(true);
                    await confirmModal.onConfirm();
                  } finally {
                    setActionLoading(false);
                    setConfirmModal(null);
                  }
                }}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold shadow-lg transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 ${
                  (actionMeta[confirmModal.action] || actionMeta.delete).btnClass
                }`}
              >
                {actionLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing…</span>
                  </>
                ) : (
                  <span>{(actionMeta[confirmModal.action] || actionMeta.delete).btnText}</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================= USER DETAILS / EDIT MODAL ============================= */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setSelectedUser(null)}
          />
          <div className="relative w-full max-w-2xl bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden z-10 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-slate-50/50 dark:bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                  {selectedUser.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {selectedUser.username}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        selectedUser.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : 'bg-rose-500/10 text-rose-500'
                      }`}
                    >
                      {selectedUser.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{selectedUser.email || 'No email registered'}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(!isEditing)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                    isEditing
                      ? 'bg-sky-500 text-white'
                      : 'border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-white'
                  }`}
                >
                  <Edit className="w-3.5 h-3.5" />
                  {isEditing ? 'View Details' : 'Edit Profile'}
                </button>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="text-slate-400 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {isEditing ? (
                /* Edit Form */
                <form onSubmit={handleSaveEditUser} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        First Name
                      </label>
                      <input
                        type="text"
                        value={editFormData.firstname}
                        onChange={(e) =>
                          setEditFormData({ ...editFormData, firstname: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={editFormData.lastname}
                        onChange={(e) =>
                          setEditFormData({ ...editFormData, lastname: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={editFormData.email}
                        onChange={(e) =>
                          setEditFormData({ ...editFormData, email: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={editFormData.phone}
                        onChange={(e) =>
                          setEditFormData({ ...editFormData, phone: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Main Balance (₦)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={editFormData.funds}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          funds: parseFloat(e.target.value) || 0
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Account Status
                      </label>
                      <select
                        value={editFormData.status}
                        onChange={(e) =>
                          setEditFormData({ ...editFormData, status: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                      >
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Email Verified
                      </label>
                      <select
                        value={editFormData.is_verified}
                        onChange={(e) =>
                          setEditFormData({
                            ...editFormData,
                            is_verified: parseInt(e.target.value, 10)
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                      >
                        <option value={1}>Yes (Verified)</option>
                        <option value={0}>No (Unverified)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Reset Password (leave empty to keep current)
                    </label>
                    <input
                      type="password"
                      placeholder="Enter new password…"
                      value={editFormData.password}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, password: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-3">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-white transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={editSaving}
                      className="flex-1 py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold shadow-lg shadow-sky-500/20 transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                      {editSaving ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving…</span>
                        </>
                      ) : (
                        <span>Save Changes</span>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                /* Profile View Details */
                <div className="space-y-4">
                  {/* Financial Overview Cards */}
                  <div>
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06]">
                      <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                        Main Funds Balance
                      </p>
                      <h4 className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                        ₦{Number(selectedUser.funds || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </h4>
                    </div>
                  </div>

                  {/* Attributes List */}
                  <div className="divide-y divide-slate-100 dark:divide-white/[0.05] border border-slate-200 dark:border-white/[0.06] rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between p-3 bg-white dark:bg-transparent">
                      <span className="text-slate-500">Full Name:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {selectedUser.firstname || selectedUser.lastname
                          ? `${selectedUser.firstname || ''} ${selectedUser.lastname || ''}`.trim()
                          : 'Not set'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-slate-50/50 dark:bg-white/[0.01]">
                      <span className="text-slate-500">Phone Number:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                        {selectedUser.phone || '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-white dark:bg-transparent">
                      <span className="text-slate-500">Role:</span>
                      <span className="font-semibold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        {selectedUser.role}
                      </span>
                    </div>


                    <div className="flex items-center justify-between p-3 bg-white dark:bg-transparent">
                      <span className="text-slate-500">Email Verification:</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          selectedUser.is_verified === 1
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : 'bg-amber-500/10 text-amber-500'
                        }`}
                      >
                        {selectedUser.is_verified === 1 ? 'Verified' : 'Unverified'}
                      </span>
                    </div>

                    {selectedUser.nin && (
                      <div className="flex items-center justify-between p-3 bg-slate-50/50 dark:bg-white/[0.01]">
                        <span className="text-slate-500">National ID (NIN):</span>
                        <span className="font-mono text-slate-800 dark:text-slate-200 font-semibold">
                          {selectedUser.nin}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between p-3 bg-white dark:bg-transparent">
                      <span className="text-slate-500">Date Joined:</span>
                      <span className="text-slate-800 dark:text-slate-200">
                        {selectedUser.date || 'N/A'} {selectedUser.time || ''}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Quick Actions */}
            <div className="p-4 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-2 bg-slate-50/50 dark:bg-white/[0.02]">
              <div className="flex items-center gap-1.5">
                {/* Verify / Unverify */}
                <button
                  type="button"
                  onClick={() => {
                    const u = selectedUser;
                    openSingleAction(u.is_verified === 1 ? 'unverify' : 'vendor', u);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 transition font-semibold text-[11px] cursor-pointer"
                >
                  {selectedUser.is_verified === 1 ? 'Unverify Email' : 'Verify Email'}
                </button>

                {/* Suspend / Activate */}
                {selectedUser.status === 'active' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const u = selectedUser;
                      openSingleAction('suspendUser', u);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 transition font-semibold text-[11px] cursor-pointer"
                  >
                    Suspend
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const u = selectedUser;
                      openSingleAction('activate', u);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 transition font-semibold text-[11px] cursor-pointer"
                  >
                    Activate
                  </button>
                )}

                {/* Delete */}
                <button
                  type="button"
                  onClick={() => {
                    const u = selectedUser;
                    setSelectedUser(null);
                    openSingleAction('delete', u);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 text-rose-600 dark:text-rose-400 transition font-semibold text-[11px] cursor-pointer flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-white transition cursor-pointer"
              >
                Close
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
          <div className="relative w-full max-w-sm bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl p-6 z-10 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileDown className="w-5 h-5 text-sky-500" />
                Export Users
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
                Generate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersList;
