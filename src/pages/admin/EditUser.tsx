import React, { useState, useEffect, useCallback } from 'react';
import { useSiteName } from '../../components/brand/BrandLogo';
import { useSearchParams, useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Shield,
  ShieldCheck,
  Coins,
  CreditCard,
  Send,
  Ban,
  CheckCircle2,
  Trash2,
  Edit3,
  Save,
  X,
  ExternalLink,
  Plus,
  Minus,
  Clock,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { adminService } from '../../services/api';
import { getAvatarUrl, handleAvatarError } from '../../utils/avatar';

interface UserDetailData {
  id: number;
  code: string;
  username: string;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  funds: string | number;
  verified: number | string;
  is_verified: number;
  country: string;
  city: string;
  address: string;
  date: string;
  time?: string;
  image?: string;
  nin?: string;
  gender?: string;
  countryname?: string;
  selfie_file_path?: string;
  doc_file_path?: string;
  kyc_status?: string;
}

export const EditUser: React.FC = () => {
  const site = useSiteName();
  const [searchParams] = useSearchParams();
  const routeParams = useParams<{ code?: string }>();
  const navigate = useNavigate();

  // Code can come from ?code=... or route param :code or ?username=... or ?id=...
  const userCode =
    searchParams.get('code') ||
    searchParams.get('username') ||
    searchParams.get('id') ||
    routeParams.code ||
    '';

  // Main State
  const [user, setUser] = useState<UserDetailData | null>(null);
  const [upline, setUpline] = useState<{ code: string; username: string; name?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Edit Profile Form State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    firstname: '',
    lastname: '',
    email: '',
    phone: '',
    country: '',
    city: '',
    address: '',
    funds: 0,
    status: 'active',
    verified: 0,
    is_verified: 0,
    password: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Credit / Debit Modal State
  const [creditDebitOpen, setCreditDebitOpen] = useState(false);
  const [creditDebitType, setCreditDebitType] = useState<'credit' | 'debit'>('credit');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustDescription, setAdjustDescription] = useState('');
  const [adjustLoading, setAdjustLoading] = useState(false);

  // Send Email Modal State
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailSending, setEmailSending] = useState(false);

  // Confirm Action Modal State (Ban / Activate / Delete)
  const [confirmModal, setConfirmModal] = useState<{
    action: 'suspendUser' | 'activate' | 'delete';
    title: string;
    message: string;
    btnClass: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch Full User Details
  const fetchUserDetails = useCallback(async () => {
    if (!userCode.trim()) {
      setErrorMsg('No user code provided. Please navigate from the users list.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');

      let data: any = null;
      try {
        const res = await adminService.getUserDetails({ code: userCode });
        data = res.data;
      } catch (primaryErr: any) {
        console.warn('Primary details fetch failed, falling back to basic user profile:', primaryErr.message);
        // Fallback to basic user lookup
        const fallbackRes = await adminService.getUser(userCode);
        if (fallbackRes.data?.user) {
          data = { user: fallbackRes.data.user, kyc: null, upline: null };
        } else {
          throw primaryErr;
        }
      }

      if (data && data.user) {
        setUser(data.user);
        setUpline(data.upline || null);

        setEditForm({
          firstname: data.user.firstname || '',
          lastname: data.user.lastname || '',
          email: data.user.email || '',
          phone: data.user.phone || '',
          country: data.user.country || '',
          city: data.user.city || '',
          address: data.user.address || '',
          funds: parseFloat(data.user.funds || 0),
          status: data.user.status || 'active',
          verified: typeof data.user.verified === 'number' ? data.user.verified : parseInt(data.user.verified, 10) || 0,
          is_verified: data.user.is_verified || 0,
          password: ''
        });
      } else {
        setErrorMsg('User record not found.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load user profile.');
    } finally {
      setLoading(false);
    }
  }, [userCode]);

  useEffect(() => {
    fetchUserDetails();
  }, [fetchUserDetails]);

  // Handle Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSavingProfile(true);
      setErrorMsg('');
      setSuccessMsg('');

      await adminService.processUserDetailsAction({
        action: 'update_profile',
        code: user.code,
        username: user.username,
        ...editForm
      });

      setSuccessMsg('User profile updated and saved to database successfully!');
      setIsEditing(false);
      await fetchUserDetails();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update user profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Handle Credit / Debit Submission
  const handleCreditDebitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const amountNum = parseFloat(adjustAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('Please enter a valid amount greater than 0.');
      return;
    }

    try {
      setAdjustLoading(true);
      setErrorMsg('');
      setSuccessMsg('');

      const res = await adminService.processUserDetailsAction({
        action: 'credit_debit',
        code: user.code,
        username: user.username,
        type: creditDebitType,
        amount: amountNum,
        description: adjustDescription
      });

      setSuccessMsg(res.data?.message || 'Balance updated successfully!');
      setCreditDebitOpen(false);
      setAdjustAmount('');
      setAdjustDescription('');
      await fetchUserDetails();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to adjust user balance.');
    } finally {
      setAdjustLoading(false);
    }
  };

  // Handle Send Email Submission
  const handleSendEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!emailSubject.trim()) {
      alert('Please enter an email subject.');
      return;
    }
    if (!emailMessage.trim()) {
      alert('Please enter an email message.');
      return;
    }

    try {
      setEmailSending(true);
      setErrorMsg('');
      setSuccessMsg('');

      const res = await adminService.processUserDetailsAction({
        action: 'send_email',
        code: user.code,
        username: user.username,
        subject: emailSubject,
        message: emailMessage
      });

      setSuccessMsg(res.data?.message || 'Email sent successfully!');
      setEmailModalOpen(false);
      setEmailSubject('');
      setEmailMessage('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to dispatch email.');
    } finally {
      setEmailSending(false);
    }
  };

  // Confirm Ban / Suspend
  const triggerSuspend = () => {
    if (!user) return;
    setConfirmModal({
      action: 'suspendUser',
      title: 'Suspend User Account',
      message: `${user.username} will be suspended and lose account access immediately.`,
      btnClass: 'bg-rose-600 text-white shadow-rose-500/20',
      onConfirm: async () => {
        await adminService.processUserDetailsAction({
          action: 'suspendUser',
          code: user.code,
          username: user.username
        });
        setSuccessMsg(`User ${user.username} has been suspended.`);
        await fetchUserDetails();
      }
    });
  };

  // Confirm Activate
  const triggerActivate = () => {
    if (!user) return;
    setConfirmModal({
      action: 'activate',
      title: 'Activate User Account',
      message: `${user.username} will be reactivated with full access to their dashboard.`,
      btnClass: 'bg-emerald-600 text-white shadow-emerald-500/20',
      onConfirm: async () => {
        await adminService.processUserDetailsAction({
          action: 'activate',
          code: user.code,
          username: user.username
        });
        setSuccessMsg(`User ${user.username} has been reactivated.`);
        await fetchUserDetails();
      }
    });
  };

  // Confirm Delete
  const triggerDelete = () => {
    if (!user) return;
    setConfirmModal({
      action: 'delete',
      title: 'Permanently Delete User',
      message: `Are you sure you want to delete ${user.username}? All earnings and records will be deleted permanently. This cannot be undone!`,
      btnClass: 'bg-rose-600 text-white shadow-rose-500/20',
      onConfirm: async () => {
        await adminService.processUserDetailsAction({
          action: 'delete',
          code: user.code,
          username: user.username
        });
        navigate('/admin/users');
      }
    });
  };

  // Helpers
  const isActive = user?.status === 'active';
  const fullname = [user?.firstname, user?.lastname].filter(Boolean).join(' ') || user?.username || '';
  const datejoined = user?.date ? new Date(user.date).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }) : 'N/A';

  const avatarSrc = getAvatarUrl(
    user?.image,
    (user as any)?.selfie_file_path || (user as any)?.kyc_selfie
  );

  if (errorMsg && !user) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="p-6 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-2xl text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
          <h3 className="text-xl font-bold text-rose-900 dark:text-rose-200">Unable to Load User</h3>
          <p className="text-sm text-rose-600 dark:text-rose-400">{errorMsg}</p>
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand dark:bg-brand text-white dark:text-white text-xs font-bold transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Users List
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto w-full space-y-8 animate-in fade-in duration-300">
      {/* Top Banner / Alerts */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-300 flex items-center justify-between text-sm font-semibold shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            className="text-emerald-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-rose-800 dark:text-rose-300 flex items-center justify-between text-sm font-semibold shadow-sm">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="text-rose-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <button
              type="button"
              onClick={() => navigate('/admin/users')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white transition-all group cursor-pointer"
              title="Back to Users"
            >
              <ArrowLeft className="w-5 h-5 transition-transform" />
            </button>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              User Profile
            </h2>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
            <span className="font-mono text-xs uppercase font-bold text-blue-600 dark:text-brand bg-blue-50 dark:bg-blue-500/10 px-2.5 py-0.5 rounded-md border border-blue-200 dark:border-blue-500/20">
              Code: {user?.code || 'N/A'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest font-bold mb-1">
              Account Status
            </span>
            <span
              className={`px-3 py-1 rounded-full border text-xs font-bold flex items-center gap-2 ${
                isActive
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  isActive ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              ></span>
              {isActive ? 'Active' : user?.status || 'Suspended'}
            </span>
          </div>
        </div>
      </div>

      {/* MAIN HERO CARD: USER PROFILE & BALANCE */}
      <div className="relative group">
        <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 lg:p-8 overflow-hidden shadow-xl">
          {/* Subtle Glow background */}

          <div className="relative z-10 flex flex-col justify-between gap-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
              {/* User Avatar + Name */}
              <div className="flex items-center gap-6">
                <div className="relative">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-slate-200 dark:border-white/10 flex items-center justify-center shadow-2xl shrink-0 overflow-hidden">
                    <img
                      src={avatarSrc}
                      alt={user?.username}
                      className="w-24 h-24 rounded-3xl object-cover border border-slate-200 dark:border-white/10 shadow-2xl shrink-0"
                      onError={handleAvatarError}
                    />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 flex items-center justify-center text-blue-500 shadow-lg">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>

                <div>
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-none mb-2">
                    {fullname}
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm font-mono tracking-widest uppercase">
                    • {user?.email}
                  </p>
                  <div className="flex items-center gap-2 mt-3">
                    <span
                      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-widest ${
                        isActive
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isActive ? 'bg-emerald-500' : 'bg-rose-500'
                        } animate-pulse`}
                      ></span>
                      {isActive ? 'Active' : user?.status || 'Suspended'}
                    </span>

                    {user?.is_verified === 1 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-500/10 text-sky-500 border border-sky-500/20 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Email Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Current Balance Display */}
              <div className="text-left md:text-right flex flex-col items-start md:items-end">
                <div className="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300 text-[10px] font-black uppercase tracking-widest mb-3">
                  Current Balance
                </div>
                <h3 className="text-5xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter drop-shadow-sm font-mono">
                  ₦{Number(user?.funds || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </h3>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ACTION BUTTONS TOOLBAR */}
      <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 rounded-3xl p-4 shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Ban or Activate Button */}
          {isActive ? (
            <button
              type="button"
              onClick={triggerSuspend}
              className="group flex items-center justify-center gap-2 px-4 py-3 bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 rounded-2xl transition-all font-bold text-[11px] uppercase tracking-wider cursor-pointer"
            >
              <Ban className="w-4 h-4" />
              Ban User
            </button>
          ) : (
            <button
              type="button"
              onClick={triggerActivate}
              className="group flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-2xl transition-all font-bold text-[11px] uppercase tracking-wider cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Activate User
            </button>
          )}

          {/* Credit / Debit Button */}
          <button
            type="button"
            onClick={() => setCreditDebitOpen(true)}
            className="group flex items-center justify-center gap-2 px-4 py-3 bg-blue-500/10 text-blue-600 dark:text-brand border border-blue-500/20 rounded-2xl transition-all font-bold text-[11px] uppercase tracking-wider cursor-pointer"
          >
            <Coins className="w-4 h-4" />
            Credit/Debit
          </button>

          {/* Send Email Button */}
          <button
            type="button"
            onClick={() => setEmailModalOpen(true)}
            className="group flex items-center justify-center gap-2 px-4 py-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 rounded-2xl transition-all font-bold text-[11px] uppercase tracking-wider cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Send Email
          </button>

          {/* Edit Profile Toggle Button */}
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className={`group flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all font-bold text-[11px] uppercase tracking-wider cursor-pointer border ${
              isEditing
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            {isEditing ? 'Cancel Edit' : 'Edit Profile'}
          </button>

          {/* Delete User Button */}
          <button
            type="button"
            onClick={triggerDelete}
            className="group flex items-center justify-center gap-2 px-4 py-3 bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 rounded-2xl transition-all font-bold text-[11px] uppercase tracking-wider cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Delete User
          </button>
        </div>
      </div>

      {/* EDIT PROFILE COLLAPSIBLE CARD (SAVES DIRECTLY TO DATABASE) */}
      {isEditing && (
        <div className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/30 rounded-3xl p-6 lg:p-8 shadow-xl animate-in fade-in duration-300">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 dark:border-white/10">
            <h4 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
              <Edit3 className="w-5 h-5 text-indigo-500" />
              Edit User & Save to Database
            </h4>
            <span className="text-xs text-slate-500">
              Username: <strong className="text-slate-900 dark:text-white font-mono">{user?.username}</strong>
            </span>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  First Name
                </label>
                <input
                  type="text"
                  value={editForm.firstname}
                  onChange={(e) => setEditForm({ ...editForm, firstname: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Last Name
                </label>
                <input
                  type="text"
                  value={editForm.lastname}
                  onChange={(e) => setEditForm({ ...editForm, lastname: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Country
                </label>
                <input
                  type="text"
                  value={editForm.country}
                  onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={editForm.city}
                  onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Residential Address
                </label>
                <input
                  type="text"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Account Status
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended / Banned</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>


              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Reset Password (Leave blank to keep current)
                </label>
                <input
                  type="password"
                  placeholder="New password (min 6 chars)"
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white font-semibold text-xs transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-lg shadow-indigo-500/20 transition-all cursor-pointer disabled:opacity-50"
              >
                {savingProfile ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Changes to Database
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INFORMATION CARDS (PERSONAL & LOCATION) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Information */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-blue-500" /> Personal Information
            </h4>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-5">
              <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-1">
                  Full Name
                </p>
                <p className="text-sm text-slate-900 dark:text-white font-semibold">{fullname || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-1">
                  Username
                </p>
                <p className="text-sm text-slate-900 dark:text-white font-mono font-bold">{user?.username}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-1">
                  Email
                </p>
                <p className="text-sm text-slate-900 dark:text-white font-semibold truncate">{user?.email || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-1">
                  Phone
                </p>
                <p className="text-sm text-slate-900 dark:text-white font-semibold">{user?.phone || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-1">
                  Joined Date
                </p>
                <p className="text-sm text-slate-900 dark:text-white font-semibold">{datejoined}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-1">
                  Referred By
                </p>
                <p className="text-sm text-blue-600 dark:text-brand font-bold">
                  {upline ? (
                    <Link
                      to={`/admin/edit-user?code=${encodeURIComponent(upline.code || upline.username)}`}
                      className="flex min-w-0 items-center gap-1"
                      title={upline.name || upline.username}
                    >
                      <span className="truncate">@{upline.username}</span> <ExternalLink className="h-3 w-3 shrink-0" />
                    </Link>
                  ) : (
                    <span className="text-slate-400">Direct</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Location & Security */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-500" /> Location &amp; Address
            </h4>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-5">
              <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-1">
                  Country
                </p>
                <p className="text-sm text-slate-900 dark:text-white font-semibold">
                  {user?.country || user?.countryname || '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-1">
                  City
                </p>
                <p className="text-sm text-slate-900 dark:text-white font-semibold">{user?.city || '—'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-1">
                  Residential Address
                </p>
                <p className="text-sm text-slate-900 dark:text-white font-semibold">{user?.address || '—'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== MODALS ==================== */}

      {/* 1. CREDIT / DEBIT MODAL */}
      {creditDebitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                  <Coins className="w-5 h-5" />
                </div>
                Adjust User Balance
              </h3>
              <button
                type="button"
                onClick={() => setCreditDebitOpen(false)}
                className="text-slate-400 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreditDebitSubmit} className="p-6 space-y-5">
              {/* Adjustment Type Radio */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  Adjustment Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCreditDebitType('credit')}
                    className={`flex flex-col items-center gap-1.5 p-4 rounded-xl border font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                      creditDebitType === 'credit'
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-white/10 text-slate-500'
                    }`}
                  >
                    <Plus className="w-5 h-5 text-emerald-500" />
                    Credit User
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreditDebitType('debit')}
                    className={`flex flex-col items-center gap-1.5 p-4 rounded-xl border font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                      creditDebitType === 'debit'
                        ? 'bg-rose-500/10 border-rose-500 text-rose-600 dark:text-rose-400 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-white/10 text-slate-500'
                    }`}
                  >
                    <Minus className="w-5 h-5 text-rose-500" />
                    Debit User
                  </button>
                </div>
              </div>

              {/* Amount Input */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  Amount (₦)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 font-bold">
                    ₦
                  </div>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-9 pr-4 text-slate-900 dark:text-white font-bold text-base outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Description Input */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  Description / Reason
                </label>
                <textarea
                  rows={3}
                  value={adjustDescription}
                  onChange={(e) => setAdjustDescription(e.target.value)}
                  placeholder="Reason for this balance adjustment..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl p-3 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setCreditDebitOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustLoading}
                  className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {adjustLoading ? 'Updating...' : 'Update Balance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. SEND EMAIL MODAL */}
      {emailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                Send Direct Email to {fullname || user?.username}
              </h3>
              <button
                type="button"
                onClick={() => setEmailModalOpen(false)}
                className="text-slate-400 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendEmailSubmit} className="p-6 space-y-5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  Recipient
                </label>
                <input
                  type="text"
                  disabled
                  value={`${fullname} <${user?.email}>`}
                  className="w-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-600 dark:text-slate-400 text-sm font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder={`e.g. Account update from ${site}...`}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  Message Body
                </label>
                <textarea
                  rows={6}
                  required
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  placeholder="Write your email message here..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl p-3 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-amber-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEmailModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={emailSending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {emailSending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send Email
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. CONFIRM ACTION MODAL */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl w-full max-w-sm p-6 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center bg-slate-100 dark:bg-white/5">
              {confirmModal.action.includes('suspend') || confirmModal.action === 'delete' ? (
                <Ban className="w-8 h-8 text-rose-500" />
              ) : (
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              )}
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              {confirmModal.title}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs mb-6 leading-relaxed">
              {confirmModal.message}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white font-bold text-xs transition-all cursor-pointer"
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
                    setConfirmModal(null);
                  } catch (err: any) {
                    setErrorMsg(err.message || 'Action failed.');
                  } finally {
                    setActionLoading(false);
                  }
                }}
                className={`flex-1 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-lg transition-all cursor-pointer disabled:opacity-50 ${confirmModal.btnClass}`}
              >
                {actionLoading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
