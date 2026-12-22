import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getAvatarUrl, handleAvatarError } from '../../utils/avatar';
import { AlertTriangle, CheckCircle2, AlertCircle, User as UserIcon, AtSign, Mail, Globe2, Lock, Loader2, Save, Trash2 } from 'lucide-react';
import { PageHeader, cardCls } from '../../components/dashboard/ServiceKit';

const COUNTRY_DATA: Record<string, { code: string; flag: string }> = {
  nigeria: { code: '+234', flag: 'https://flagcdn.com/24x18/ng.png' },
  ghana: { code: '+233', flag: 'https://flagcdn.com/24x18/gh.png' },
  cameroon: { code: '+237', flag: 'https://flagcdn.com/24x18/cm.png' },
  kenya: { code: '+254', flag: 'https://flagcdn.com/24x18/ke.png' },
  uganda: { code: '+256', flag: 'https://flagcdn.com/24x18/ug.png' },
  'south africa': { code: '+27', flag: 'https://flagcdn.com/24x18/za.png' },
  'sierra leone': { code: '+232', flag: 'https://flagcdn.com/24x18/sl.png' },
  tanzania: { code: '+255', flag: 'https://flagcdn.com/24x18/tz.png' },
  liberia: { code: '+231', flag: 'https://flagcdn.com/24x18/lr.png' },
  zambia: { code: '+260', flag: 'https://flagcdn.com/24x18/zm.png' },
  gambia: { code: '+220', flag: 'https://flagcdn.com/24x18/gm.png' },
  'united states': { code: '+1', flag: 'https://flagcdn.com/24x18/us.png' },
  'united kingdom': { code: '+44', flag: 'https://flagcdn.com/24x18/gb.png' },
};

export const Profile: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await userService.getProfile();
      const u = res.data.user;
      setProfile(u);
      setPhone(u?.phone || '');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to fetch user profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const countryInfo = useMemo(() => {
    const rawCountry = String(profile?.countryname || '').trim().toLowerCase();
    return COUNTRY_DATA[rawCountry] || COUNTRY_DATA.nigeria;
  }, [profile?.countryname]);

  const avatarSrc = useMemo(() => {
    return getAvatarUrl(profile?.image, profile?.kyc_selfie);
  }, [profile?.image, profile?.kyc_selfie]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setErrorMsg('Enter phone number');
      setSuccessMsg('');
      return;
    }

    try {
      setSaving(true);
      setErrorMsg('');
      setSuccessMsg('');
      await userService.updateProfile({ phone: phone.trim() });
      setSuccessMsg('Details have been saved');
      await fetchProfile();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save details');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setDeleting(true);
      setErrorMsg('');
      await userService.deleteAccount();
      await logout();
      navigate('/login', { replace: true });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete account');
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  const fullName = [profile?.firstname, profile?.lastname].filter(Boolean).join(' ');
  const details: { label: string; value: string; icon: React.ElementType }[] = [
    { label: 'First name', value: profile?.firstname || '—', icon: UserIcon },
    { label: 'Last name', value: profile?.lastname || '—', icon: UserIcon },
    { label: 'Username', value: profile?.username ? `@${profile.username}` : '—', icon: AtSign },
    { label: 'Gender', value: profile?.gender || '—', icon: UserIcon },
    { label: 'Email', value: profile?.email || '—', icon: Mail },
    { label: 'Country', value: profile?.countryname || 'Nigeria', icon: Globe2 },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={UserIcon} title="Profile" subtitle="Your personal details and account settings." onRefresh={fetchProfile} />

      {/* ============ PROFILE CARD ============ */}
      <section className="dx-silver dx-glow-border dx-reveal relative overflow-hidden rounded-3xl" style={{ ['--d' as any]: '60ms' }}>
        <div className="dx-dots absolute inset-0 text-zinc-900/10 dark:text-white/10" />
        <span className="dx-orb -right-16 -top-20 h-64 w-64" />
        <div className="relative flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:p-8 sm:text-left">
          <div className="relative shrink-0">
            <span className="dx-pulse-ring absolute inset-0 rounded-full" />
            <span className="dx-silver-ring relative block rounded-full p-[3px]">
              <img
                src={avatarSrc}
                onError={handleAvatarError}
                className="dx-float h-24 w-24 rounded-full border-4 border-white object-cover dark:border-zinc-900 sm:h-28 sm:w-28"
                alt="Profile"
              />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            {loading ? (
              <div className="space-y-2">
                <span className="mx-auto block h-7 w-48 animate-pulse rounded-lg bg-black/10 dark:bg-white/10 sm:mx-0" />
                <span className="mx-auto block h-4 w-32 animate-pulse rounded bg-black/10 dark:bg-white/10 sm:mx-0" />
              </div>
            ) : (
              <>
                <h2 className="truncate text-[clamp(1.4rem,5vw,2rem)] font-extrabold capitalize tracking-tight">{fullName || profile?.username}</h2>
                <p className="truncate text-sm opacity-70">{profile?.email}</p>
              </>
            )}
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {profile?.username && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-3 py-1 text-xs font-bold dark:bg-black/30">
                  <AtSign className="h-3.5 w-3.5" />{profile.username}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {successMsg && (
        <div className="dx-reveal flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="dx-reveal flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* ============ DETAILS ============ */}
        <section className={`${cardCls} dx-reveal p-5 sm:p-7`} style={{ ['--d' as any]: '120ms' }}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="font-bold text-zinc-900 dark:text-white">Personal details</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400">
              <Lock className="h-3 w-3" /> Locked
            </span>
          </div>
          <dl className="grid gap-2.5 sm:grid-cols-2">
            {details.map((d, i) => {
              const Icon = d.icon;
              return (
                <div
                  key={d.label}
                  className="dx-reveal flex min-w-0 items-center gap-3 rounded-2xl border border-zinc-100 bg-zinc-50 p-3.5 dark:border-white/[0.05] dark:bg-white/[0.03]"
                  style={{ ['--d' as any]: `${160 + i * 50}ms` }}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-700 shadow-sm dark:bg-white/[0.06] dark:text-zinc-200">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">{d.label}</dt>
                    <dd className="truncate text-sm font-semibold capitalize text-zinc-900 dark:text-white">
                      {loading ? <span className="inline-block h-4 w-24 animate-pulse rounded bg-zinc-200 dark:bg-white/10" /> : d.label === 'Email' ? <span className="normal-case">{d.value}</span> : d.value}
                    </dd>
                  </div>
                </div>
              );
            })}
          </dl>
          <p className="mt-3 text-[11px] text-zinc-500 dark:text-zinc-400">Need to change your name or email? Contact support.</p>
        </section>

        {/* ============ PHONE + DANGER ============ */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <form onSubmit={handleUpdateProfile} className={`${cardCls} dx-glow-border dx-reveal relative space-y-4 p-5`} style={{ ['--d' as any]: '180ms' }}>
            <div>
              <h3 className="font-bold text-zinc-900 dark:text-white">Phone number</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Used for alerts and account recovery.</p>
            </div>
            <div className="flex items-center overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 transition-all focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/5 dark:border-white/[0.08] dark:bg-white/[0.03] dark:focus-within:border-brand dark:focus-within:ring-brand/5">
              <span className="flex items-center gap-2 border-r border-zinc-200 px-3 py-3.5 dark:border-white/[0.08]">
                <img src={countryInfo.flag} alt="" className="h-4 w-6 rounded-[2px] object-cover" />
                <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">{countryInfo.code}</span>
              </span>
              <input
                type="tel"
                name="phone"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="8012345678"
                className="min-w-0 flex-1 bg-transparent px-3 py-3.5 text-sm text-zinc-900 outline-none dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="dx-btn-glow flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold transition-transform active:scale-95 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </form>

          <section className="dx-reveal rounded-3xl border-2 border-dashed border-rose-300 p-5 dark:border-rose-500/30" style={{ ['--d' as any]: '240ms' }}>
            <h3 className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" /> Danger zone
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              Deleting your account logs you out immediately and removes your access. This can’t be undone.
            </p>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-transform active:scale-95"
            >
              <Trash2 className="h-4 w-4" /> Delete account
            </button>
          </section>
        </aside>
      </div>

      {/* ============ DELETE SHEET ============ */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="dx-backdrop absolute inset-0 bg-black/60" onClick={() => !deleting && setShowDeleteModal(false)} />
          <div className="dx-sheet relative w-full max-w-md rounded-t-3xl border border-zinc-200 bg-white p-6 pb-8 shadow-2xl dark:border-white/10 dark:bg-[#111113] sm:rounded-3xl">
            <span className="mx-auto mb-4 block h-1 w-10 rounded-full bg-zinc-200 dark:bg-white/15 sm:hidden" />
            <div className="flex items-start gap-4">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-500/15">
                <span className="dx-pulse-ring absolute inset-0 rounded-2xl" />
                <AlertTriangle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
              </span>
              <div>
                <h3 className="font-bold text-zinc-900 dark:text-white">Delete your account?</h3>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">You’ll be logged out right away and lose access to your wallet and history.</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="rounded-2xl border border-zinc-200 py-3 text-sm font-semibold text-zinc-700 disabled:opacity-50 dark:border-white/10 dark:text-zinc-200"
              >
                Keep account
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="flex items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                {deleting ? 'Deleting…' : 'Yes, delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
