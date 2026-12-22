import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import {
  Bell,
  Receipt,
  ShieldCheck,
  UserPlus,
  ArrowUpRight,
  Megaphone,
  Search,
  RefreshCw,
  CheckCheck,
  Plus,
  Trash2,
  ExternalLink,
  Clock,
  Filter,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  LogIn
} from 'lucide-react';

interface ActivityItem {
  id: string;
  type: 'remittance' | 'kyc' | 'registration' | 'system' | 'login';
  title: string;
  message: string;
  username?: string;
  amount?: number;
  status?: string;
  timestamp: number;
  date: string;
  link: string;
}

interface CategoryCounts {
  all: number;
  remittance: number;
  kyc: number;
  registration: number;
  system: number;
  login?: number;
}

export const AdminNotifications: React.FC = () => {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [counts, setCounts] = useState<CategoryCounts>({
    all: 0,
    remittance: 0,
    kyc: 0,
    registration: 0,
    system: 0,
    login: 0
  });
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  // Announcement Modal State
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [announcementTitle, setAnnouncementTitle] = useState<string>('');
  const [announcementMessage, setAnnouncementMessage] = useState<string>('');
  const [submittingAnnouncement, setSubmittingAnnouncement] = useState<boolean>(false);

  const fetchActivities = useCallback(async (cat: string, search: string, p: number) => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await adminService.getNotifications({
        category: cat,
        search,
        page: p,
        limit: 15
      });

      const payload = res.data?.data || res.data;
      setActivities(payload.activities || []);
      setTotalItems(payload.total || 0);
      setTotalPages(payload.totalPages || 1);
      setUnreadCount(payload.unreadCount || 0);
      if (payload.counts) {
        setCounts(payload.counts);
      }
    } catch (err: any) {
      console.error('Failed to fetch admin notifications:', err);
      setErrorMsg(err.message || 'Failed to load notifications feed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActivities(selectedCategory, searchQuery, page);
  }, [fetchActivities, selectedCategory, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchActivities(selectedCategory, searchQuery, 1);
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setPage(1);
  };

  const handleMarkAllRead = async () => {
    try {
      await adminService.markNotificationsRead();
      setUnreadCount(0);
      setSuccessMsg('All notifications marked as read.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle.trim() || !announcementMessage.trim()) {
      setErrorMsg('Announcement title and message are required.');
      return;
    }

    try {
      setSubmittingAnnouncement(true);
      setErrorMsg('');
      await adminService.createNotification({
        title: announcementTitle.trim(),
        message: announcementMessage.trim()
      });
      setSuccessMsg('Announcement broadcasted successfully to all platform members.');
      setModalOpen(false);
      setAnnouncementTitle('');
      setAnnouncementMessage('');
      fetchActivities(selectedCategory, searchQuery, 1);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to publish announcement.');
    } finally {
      setSubmittingAnnouncement(false);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    if (!window.confirm('Delete this system notification?')) return;
    try {
      await adminService.getNotifications(); // Refresh check
      // Call delete action
      const numId = id.replace(/^sys-/, '');
      await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: numId })
      });
      setSuccessMsg('Notification removed.');
      fetchActivities(selectedCategory, searchQuery, page);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete notification.');
    }
  };

  const formatRelativeTime = (ts: number, dateStr: string) => {
    if (!ts) return dateStr || '';
    const now = Date.now();
    const diffSec = Math.floor((now - ts) / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return dateStr;
  };

  const getEventIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'remittance':
        return (
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-sm">
            <Receipt className="w-5 h-5" />
          </div>
        );
      case 'kyc':
        return (
          <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
        );
      case 'registration':
        return (
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-sm">
            <UserPlus className="w-5 h-5" />
          </div>
        );
      case 'login':
        return (
          <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 shadow-sm">
            <LogIn className="w-5 h-5" />
          </div>
        );
      case 'system':
      default:
        return (
          <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 shadow-sm">
            <Megaphone className="w-5 h-5" />
          </div>
        );
    }
  };

  const getBadgeStyle = (type: ActivityItem['type'], status?: string) => {
    const s = (status || '').toLowerCase();
    if (type === 'remittance') {
      if (s === 'paid') return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20';
      if (s === 'overdue') return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20';
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20';
    }
    if (type === 'kyc') {
      if (s === 'approved') return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20';
      if (s === 'rejected') return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20';
      return 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/20';
    }
    if (type === 'registration') {
      return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20';
    }
    if (type === 'login') {
      return 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/10 dark:text-teal-400 dark:border-teal-500/20';
    }
    return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20';
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner / Heading */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Activity &amp; Notification Feed
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-rose-500 text-white shadow-sm shadow-rose-500/30">
                {unreadCount} New
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time feed of payments, driver registrations, KYC reviews, and platform activity.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => fetchActivities(selectedCategory, searchQuery, page)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Mark All as Read</span>
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-[#18181b] text-white shadow-md shadow-blue-500/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Post Announcement</span>
          </button>
        </div>
      </div>

      {/* Success & Error Feedback */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-emerald-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-800 dark:text-rose-300 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg('')} className="text-rose-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <button
          type="button"
          onClick={() => handleCategoryChange('all')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            selectedCategory === 'all'
              ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-600 ring-2 ring-blue-500/30'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">All Activities</span>
            <Bell className="w-4 h-4 text-blue-600 dark:text-brand" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-2">{counts.all}</p>
        </button>

        <button
          type="button"
          onClick={() => handleCategoryChange('remittance')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            selectedCategory === 'remittance'
              ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-600 ring-2 ring-emerald-500/30'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Payments</span>
            <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-2">{counts.remittance}</p>
        </button>

        <button
          type="button"
          onClick={() => handleCategoryChange('kyc')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            selectedCategory === 'kyc'
              ? 'bg-sky-50 dark:bg-sky-900/20 border-sky-300 dark:border-sky-600 ring-2 ring-sky-500/30'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">KYC Reviews</span>
            <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-2">{counts.kyc}</p>
        </button>

        <button
          type="button"
          onClick={() => handleCategoryChange('registration')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            selectedCategory === 'registration'
              ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300 dark:border-indigo-600 ring-2 ring-indigo-500/30'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Registrations</span>
            <UserPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-2">{counts.registration}</p>
        </button>

        <button
          type="button"
          onClick={() => handleCategoryChange('system')}
          className={`p-4 rounded-2xl border text-left transition-all col-span-2 sm:col-span-1 ${
            selectedCategory === 'system'
              ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-300 dark:border-purple-600 ring-2 ring-purple-500/30'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Announcements</span>
            <Megaphone className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-2">{counts.system}</p>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 custom-scroll">
          {[
            { id: 'all', label: 'All Activities' },
            { id: 'login', label: 'User Logins' },
            { id: 'remittance', label: 'Payments' },
            { id: 'kyc', label: 'KYC Checks' },
            { id: 'registration', label: 'Registrations' },
            { id: 'system', label: 'Announcements' }
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap transition cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#18181b] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search input */}
        <form onSubmit={handleSearchSubmit} className="relative min-w-[240px] sm:min-w-[300px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by username, title..."
            className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl py-2 pl-10 pr-4 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition"
          />
        </form>
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        {activities.length === 0 ? (
          <div className="p-16 text-center text-slate-500 dark:text-slate-400 space-y-3">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <Bell className="w-8 h-8" />
            </div>
            <p className="text-base font-bold text-slate-800 dark:text-slate-200">No activity logged in this view</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Any driver remittance, user registration or KYC submission will show up here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {activities.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex items-start gap-4 transition-colors group"
              >
                {getEventIcon(item.type)}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                        {item.title}
                      </h4>
                      {item.status && (
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getBadgeStyle(
                            item.type,
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 text-xs font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatRelativeTime(item.timestamp, item.date)}</span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.message}
                  </p>

                  <div className="pt-1.5 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                      {item.date}
                    </span>

                    <div className="flex items-center gap-2">
                      {item.type === 'system' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteNotification(item.id)}
                          className="text-xs text-slate-400 transition p-1"
                          title="Delete notification"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {item.link && (
                        <Link
                          to={item.link}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#18181b] dark:text-brand"
                        >
                          <span>View Details</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/40">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing page {page} of {totalPages} ({totalItems} total records)
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page <= 1}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-3.5 h-3.5 inline mr-1" />
                Previous
              </button>

              <button
                type="button"
                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-40 transition"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5 inline ml-1" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Broadcast Announcement Modal (Styled uniquely like Logout Modal) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity duration-200"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submittingAnnouncement) setModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 relative overflow-hidden shadow-2xl transition-all max-h-[92vh] flex flex-col">
            {/* Top ambient glow */}

            {/* Mobile drag handle */}
            <div className="flex justify-center pb-3 sm:hidden">
              <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700" />
            </div>

            {/* Close button */}
            <button
              type="button"
              disabled={submittingAnnouncement}
              onClick={() => setModalOpen(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 transition cursor-pointer disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Centered Icon badge */}
            <div className="relative mx-auto mb-3 w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/20 text-[#18181b] dark:text-brand flex items-center justify-center shadow-inner">
              <Megaphone className="w-6 h-6" />
            </div>

            {/* Title & Description */}
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white text-center tracking-tight">
              Post Announcement
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed">
              Broadcast an official system alert to all users across website and mobile app.
            </p>

            {/* Form */}
            <form onSubmit={handleCreateAnnouncement} className="mt-5 space-y-4 overflow-y-auto pr-0.5 styled-scroll flex-1">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                  Announcement Title
                </label>
                <input
                  type="text"
                  required
                  value={announcementTitle}
                  onChange={(e) => setAnnouncementTitle(e.target.value)}
                  placeholder="e.g., Scheduled Platform Maintenance"
                  className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18181b]/40 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                  Notification Message
                </label>
                <textarea
                  required
                  rows={4}
                  value={announcementMessage}
                  onChange={(e) => setAnnouncementMessage(e.target.value)}
                  placeholder="Type the message to broadcast to all members..."
                  className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18181b]/40 placeholder:text-slate-400 resize-none leading-relaxed"
                />
              </div>

              {/* Actions Grid */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={submittingAnnouncement}
                  onClick={() => setModalOpen(false)}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submittingAnnouncement}
                  className="py-2.5 px-4 rounded-xl bg-[#18181b] text-white text-xs sm:text-sm font-bold shadow-md shadow-blue-500/20 transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {submittingAnnouncement ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Posting...</span>
                    </>
                  ) : (
                    <span>Post Now</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
