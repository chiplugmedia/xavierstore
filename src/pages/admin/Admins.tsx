import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import { MakeAdminModal } from '../../components/admin/MakeAdminModal';
import { AlertCircle, CheckCircle2, Loader2, Search, ShieldCheck, ShieldMinus, ShieldPlus, UserPlus, X } from 'lucide-react';

/**
 * Admin → Users Management → Admins
 * Every admin account, plus "Make admin" for an existing user (found by username, email or phone).
 */

const card = 'bg-white dark:bg-secondary border border-slate-200 dark:border-white/5 rounded-3xl p-5 sm:p-6 shadow-sm';
const input =
  'w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white outline-none focus:border-brand dark:focus:border-brand';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-3.5 py-2 text-sm font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-50 hover:bg-brand-600';
const btnDanger =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 transition-transform active:scale-[0.97] disabled:opacity-50 dark:border-rose-500/30 dark:text-rose-400';

const fullName = (u: any) => [u.firstname, u.lastname].filter(Boolean).join(' ') || u.username;
const initials = (u: any) =>
  (fullName(u)
    .split(/\s+/)
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2) || '?'
  ).toUpperCase();

const Avatar: React.FC<{ u: any }> = ({ u }) => (
  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-sm font-black text-brand">{initials(u)}</span>
);

export const Admins: React.FC = () => {
  const [admins, setAdmins] = useState<any[]>([]);
  const [me, setMe] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const [find, setFind] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [finding, setFinding] = useState(false);

  // confirmation popup
  const [pending, setPending] = useState<{ user: any; mode: 'promote' | 'demote' } | null>(null);
  const closePopup = useCallback(() => setPending(null), []);

  const notify = (type: 'ok' | 'err', text: string) => setFlash({ type, text });

  const load = useCallback(async () => {
    try {
      const res = await adminService.getAdmins();
      setAdmins(res.data?.admins || []);
      setMe(res.data?.me ?? null);
    } catch (e: any) {
      notify('err', e.message || 'Failed to load admins.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // search users to promote
  useEffect(() => {
    const q = find.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setFinding(true);
    const t = setTimeout(async () => {
      try {
        const res = await adminService.findUsersForAdmin(q);
        setResults(res.data?.users || []);
      } catch {
        setResults([]);
      } finally {
        setFinding(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [find]);

  const promote = async (u: any) => {
    setBusy(u.id);
    try {
      const res = await adminService.setAdmin('promote', u.id);
      notify('ok', res.data?.message || 'Admin added.');
      setPending(null);
      setFind('');
      setResults([]);
      load();
    } catch (e: any) {
      notify('err', e.message || 'Could not make this user an admin.');
    } finally {
      setBusy(null);
    }
  };

  const demote = async (u: any) => {
    setBusy(u.id);
    try {
      const res = await adminService.setAdmin('demote', u.id);
      notify('ok', res.data?.message || 'Admin removed.');
      setPending(null);
      load();
    } catch (e: any) {
      notify('err', e.message || 'Could not remove this admin.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <MakeAdminModal
        user={pending?.user || null}
        mode={pending?.mode || 'promote'}
        busy={!!pending && busy === pending.user.id}
        onClose={closePopup}
        onConfirm={() => pending && (pending.mode === 'promote' ? promote(pending.user) : demote(pending.user))}
      />
      <div>
        <ol className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <li><Link to="/admin">Dashboard</Link></li>
          <li className="text-slate-400 dark:text-slate-600">/</li>
          <li>Users Management</li>
          <li className="text-slate-400 dark:text-slate-600">/</li>
          <li className="font-medium text-slate-900 dark:text-white">Admins</li>
        </ol>
        <h1 className="mt-1 flex items-center gap-3 text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          Admins
          <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand">{loading ? '…' : admins.length}</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Everyone with access to this admin dashboard. Make an existing user an admin, or remove admin access.
        </p>
      </div>

      {flash && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm shadow-sm ${
            flash.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400'
              : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400'
          }`}
        >
          <span className="flex items-center gap-3">
            {flash.type === 'ok' ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <AlertCircle className="h-5 w-5 shrink-0" />}
            {flash.text}
          </span>
          <button type="button" onClick={() => setFlash(null)} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Make a user admin */}
        <div className={`${card} space-y-4 lg:col-span-2`}>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <UserPlus className="h-4 w-4" />
            </span>
            <div>
              <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">Make a user admin</h5>
              <p className="text-xs text-slate-500 dark:text-slate-400">Search by username, email or phone</p>
            </div>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className={input} placeholder="e.g. john or john@mail.com" value={find} onChange={(e) => setFind(e.target.value)} />
            {finding && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />}
          </div>

          {find.trim().length >= 2 && !finding && results.length === 0 && (
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-white/5 dark:text-slate-400">No user found (admins are not listed here).</p>
          )}
          <div className="space-y-2">
            {results.map((u) => {
              const banned = /suspended|banned/i.test(String(u.status || ''));
              return (
                <div key={u.id} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3 dark:border-white/5">
                  <Avatar u={u} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{fullName(u)}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      @{u.username} · {u.email || 'no email'}
                    </p>
                    {banned && <p className="text-[11px] font-bold text-rose-500">Banned: unban first</p>}
                  </div>
                  <button type="button" onClick={() => setPending({ user: u, mode: 'promote' })} disabled={busy === u.id || banned} className={btnPrimary}>
                    {busy === u.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldPlus className="h-4 w-4" />} Make admin
                  </button>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Admins can see and change everything here, including wallets and API keys. The new admin gets access the next time they log in.
          </p>
        </div>

        {/* All admins */}
        <div className={`${card} lg:col-span-3`}>
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">All admins</h5>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Loading…</p>
          ) : admins.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No admins found.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {admins.map((u) => {
                const isMe = u.id === me;
                return (
                  <div key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Avatar u={u} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate text-sm font-bold text-slate-900 dark:text-white">
                        {fullName(u)}
                        {isMe && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">You</span>}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        @{u.username} · {u.email || 'no email'}
                        {u.phone ? ` · ${u.phone}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Joined {u.date || '—'} · <span className="capitalize">{u.status || 'active'}</span>
                      </p>
                    </div>
                    {!isMe && (
                      <button type="button" onClick={() => setPending({ user: u, mode: 'demote' })} disabled={busy === u.id} className={btnDanger}>
                        {busy === u.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldMinus className="h-3.5 w-3.5" />} Remove admin
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Admins;
