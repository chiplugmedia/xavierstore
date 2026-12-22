import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { walletService, userService, type UserVirtualAccount } from '../../services/api';
import {
  CreditCard,
  Building2,
  UploadCloud,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Copy,
  Check,
  ShieldCheck,
  Clock,
  Landmark,
  Wallet
} from 'lucide-react';
import { PageHeader } from '../../components/dashboard/ServiceKit';
import { PersonalAccountPanel } from '../../components/dashboard/PersonalAccount';
import { DsocioReceivePanel } from '../../components/dashboard/DsocioReceivePanel';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ArrowDownLeft as ArrowDownLeftIcon } from 'lucide-react';

type Tab = 'ACCOUNT' | 'CARD' | 'BANK' | 'DSOCIO' | 'MANUAL';
type DsocioMode = 'link' | 'account' | 'wallet';
type Online = {
  enabled: boolean;
  methods: ('card' | 'bank_transfer')[];
  min: number;
  sandbox: boolean;
  dsociopay?: { enabled: boolean; min: number; methods?: DsocioMode[]; usdtRate?: number };
};
const DSOCIO_LABEL: Record<DsocioMode, string> = { link: 'Pay now', account: 'Account number', wallet: 'USDT' };

const naira = (n: number) => `₦${Number(n).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;

export const Deposit: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab | null>(null);
  // pre-filled when sent here from "Insufficient Funds" (?amount=<what's missing>)
  const [amount, setAmount] = useState<number | ''>(() => {
    const n = Math.ceil(Number(searchParams.get('amount')));
    return Number.isFinite(n) && n >= 100 && n <= 5_000_000 ? n : '';
  });
  const [senderName, setSenderName] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptName, setReceiptName] = useState('');
  // online payment (Bachs): which methods the admin has switched on
  const [online, setOnline] = useState<Online | null>(null);
  // the user's personal Bachs account number (or the form to get one)
  const [va, setVa] = useState<UserVirtualAccount | null>(null);
  // manual (bank slip) deposit: only shown when the admin has switched it on
  const [manual, setManual] = useState<{
    enabled: boolean;
    min?: number;
    account: { bankName: string; accountName: string; accountNumber: string; note: string } | null;
    recent: { id: number; ref: string; amount: number; creditedAmount: number | null; status: 'pending' | 'approved' | 'rejected'; adminNote: string | null; createdAt: string }[];
  } | null>(null);
  const loadManual = async () => {
    try {
      const res = await walletService.manualDepositInfo();
      setManual(res.data);
    } catch {
      setManual({ enabled: false, account: null, recent: [] });
    }
  };
  useEffect(() => {
    loadManual();
    walletService
      .depositOptions()
      .then((res) => setOnline(res.data))
      .catch(() => setOnline({ enabled: false, methods: [], min: 100, sandbox: false, dsociopay: { enabled: false, min: 100, methods: [] } }));
    userService
      .getVirtualAccount()
      .then((res) => setVa(res.data?.enabled ? res.data : { enabled: false }))
      .catch(() => setVa({ enabled: false }));
  }, []);

  const tabs: Tab[] = [
    ...(va?.enabled ? (['ACCOUNT'] as Tab[]) : []),
    ...(online?.enabled && online.methods.includes('card') ? (['CARD'] as Tab[]) : []),
    ...(online?.enabled && online.methods.includes('bank_transfer') ? (['BANK'] as Tab[]) : []),
    ...(online?.dsociopay?.enabled ? (['DSOCIO'] as Tab[]) : []),
    ...(manual?.enabled ? (['MANUAL'] as Tab[]) : []),
  ];
  // pick the first available tab; move off a tab the admin has switched off
  useEffect(() => {
    if (!online || !manual || !va) return;
    if (!tab || !tabs.includes(tab)) setTab(tabs[0] ?? null);
  }, [online, manual, va, tab, tabs.join()]);

  // DsocioPay: which of its options (payment link / account number / USDT) is showing
  const dsocioModes: DsocioMode[] = online?.dsociopay?.methods ?? (online?.dsociopay?.enabled ? ['link'] : []);
  const [dsocioMode, setDsocioMode] = useState<DsocioMode>('link');
  useEffect(() => {
    if (dsocioModes.length && !dsocioModes.includes(dsocioMode)) setDsocioMode(dsocioModes[0]);
  }, [dsocioModes.join(), dsocioMode]);

  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [copiedAccount, setCopiedAccount] = useState(false);
  const pollRef = useRef<number | null>(null);
  useEffect(() => () => { if (pollRef.current) window.clearTimeout(pollRef.current); }, []);

  // Back from a checkout: Bachs ?checkout_id=… (paid) or ?cancelled=1; DsocioPay ?gw=dsociopay&ref=DSP_…
  useEffect(() => {
    const checkoutId = searchParams.get('checkout_id') || '';
    const cancelled = searchParams.get('cancelled') === '1';
    const dsocioRef = searchParams.get('gw') === 'dsociopay' ? searchParams.get('ref') || '' : '';
    if (!checkoutId && !cancelled && !/^DSP_\d+$/.test(dsocioRef)) return;
    navigate('/dashboard/deposit', { replace: true }); // a refresh must not re-run this

    if (cancelled) {
      setInfoMsg('Payment cancelled. Nothing was charged.');
      return;
    }

    let tries = 0;
    const check = async () => {
      try {
        setVerifying(true);
        setErrorMsg('');
        const res = await walletService.verifyDeposit(checkoutId ? { checkoutId } : { reference: dsocioRef });
        const st = res.data?.status;
        if (st === 'credited') {
          setInfoMsg('');
          setSuccessMsg(
            res.data?.balanceAfter != null
              ? `Payment confirmed! ${naira(res.data.amount)} was added to your wallet. New balance: ${naira(res.data.balanceAfter)}.`
              : res.data?.message || 'Payment confirmed and added to your wallet.'
          );
          setVerifying(false);
          return;
        }
        if (st === 'pending' && tries < (dsocioRef ? 12 : 8)) {
          // bank transfers can take a little while to confirm — keep checking for ~1 minute
          tries += 1;
          setInfoMsg('Waiting for the bank to confirm your payment…');
          pollRef.current = window.setTimeout(check, 7000);
          return;
        }
        setVerifying(false);
        if (st === 'pending') setInfoMsg('Your payment is still being confirmed. Your wallet will be credited automatically once it clears — no need to pay again.');
        else setErrorMsg(res.data?.message || 'This payment was not completed.');
      } catch (err: any) {
        setVerifying(false);
        setErrorMsg(err.response?.data?.error || err.response?.data?.message || err.message || 'Could not confirm the payment. If you were charged, your wallet will be credited automatically.');
      }
    };
    check();
  }, [searchParams, navigate]);

  // Start an online deposit: create a Bachs checkout and go to its secure page
  const handleOnlineDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const min = (tab === 'DSOCIO' ? online?.dsociopay?.min : online?.min) ?? 100;
    if (!amount || Number(amount) < min) {
      setErrorMsg(`Minimum deposit amount is ₦${min.toLocaleString()}.`);
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');
      setSuccessMsg('');
      setInfoMsg('');
      const res = await walletService.initializeDeposit(
        tab === 'DSOCIO' ? { amount: Number(amount), gateway: 'dsociopay' } : { amount: Number(amount), method: tab === 'BANK' ? 'bank_transfer' : 'card' }
      );
      const url = res.data?.checkoutUrl;
      if (!url) throw new Error('The payment gateway did not return a payment link.');
      window.location.href = url; // keep the spinner until the browser leaves
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.response?.data?.message || err.message || 'Payment could not be started.');
      setLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  const handleManualFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Receipt exceeds the maximum 5MB size.');
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(file.type)) {
      setErrorMsg('Receipt must be a JPG, PNG, WEBP or PDF file.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setReceiptUrl(reader.result as string);
      setReceiptName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleManualDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) < 500) {
      setErrorMsg('Minimum bank deposit amount is ₦500.');
      return;
    }
    if (!receiptUrl) {
      setErrorMsg('Please upload a clear screenshot or scan of your bank transfer receipt.');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      setSuccessMsg('');
      const res = await walletService.submitManualDeposit({
        amount: Number(amount),
        senderName,
        receipt: receiptUrl,
      });
      setSuccessMsg(res.data?.message || 'Your deposit slip has been submitted and is awaiting verification.');
      setAmount('');
      setSenderName('');
      setReceiptUrl('');
      setReceiptName('');
      loadManual();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to submit deposit slip.');
    } finally {
      setLoading(false);
    }
  };

  const tabMeta: Record<Tab, { icon: React.ElementType; label: string }> = {
    ACCOUNT: { icon: Landmark, label: 'My Account Number' },
    CARD: { icon: CreditCard, label: 'Card' },
    BANK: { icon: Building2, label: 'One-time Transfer' },
    DSOCIO: { icon: Wallet, label: 'DsocioPay' },
    MANUAL: { icon: UploadCloud, label: 'Deposit Slip' },
  };
  const ready = !!online && !!manual && !!va;

  return (
    <div className="dx-stagger mx-auto max-w-3xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={ArrowDownLeftIcon} title="Add Funds" subtitle="Top up instantly by card, bank transfer or deposit slip." />

      {/* Verifying Notification Banner */}
      {verifying && (
        <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-white/4 border border-zinc-200 dark:border-white/12 text-zinc-900 dark:text-zinc-300 flex items-center gap-3 text-sm font-semibold shadow-sm">
          <RefreshCw className="w-5 h-5 animate-spin shrink-0 text-zinc-950 dark:text-zinc-300" />
          <span>Confirming your payment and crediting your wallet…</span>
        </div>
      )}

      {/* Info (cancelled / still confirming) */}
      {infoMsg && !verifying && (
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 flex items-start gap-3 text-sm font-medium shadow-sm">
          <Clock className="w-5 h-5 shrink-0 mt-0.5" />
          <span className="flex-1 leading-relaxed">{infoMsg}</span>
        </div>
      )}

      {/* Success Notification Alert */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-300 flex items-start gap-3 text-sm font-medium shadow-sm">
          <CheckCircle className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <span className="flex-1 leading-relaxed">{successMsg}</span>
        </div>
      )}

      {/* Error Notification Alert */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-800 dark:text-rose-300 flex items-start gap-3 text-sm font-medium shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
          <span className="flex-1 leading-relaxed">{errorMsg}</span>
        </div>
      )}

      <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-sm">
        {!ready && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-zinc-500">
            <RefreshCw className="w-4 h-4 animate-spin" /> Loading payment options…
          </div>
        )}

        {ready && tabs.length === 0 && (
          <div className="py-10 text-center">
            <AlertCircle className="mx-auto mb-3 h-8 w-8 text-zinc-400" />
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">Deposits are unavailable right now</p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Please check back shortly or contact support.</p>
          </div>
        )}

        {/* Method Switcher Tabs (Radix: arrow keys, aria roles) */}
        {ready && tab && (
        <Tabs value={tab} onValueChange={(v) => { setTab(v as Tab); setErrorMsg(''); setSuccessMsg(''); }}>
        {tabs.length > 1 && (
          <TabsList aria-label="Deposit method">
            {tabs.map((t) => {
              const { icon: Icon, label } = tabMeta[t];
              return (
                <TabsTrigger key={t} value={t}>
                  <Icon className="w-4 h-4" />
                  {label}
                </TabsTrigger>
              );
            })}
          </TabsList>
        )}
        <TabsContent key={tab} value={tab}>

        {/* 0. PERSONAL ACCOUNT NUMBER (Bachs): the user's own number, or the one-time form to get it */}
        {tab === 'ACCOUNT' && va?.enabled && <PersonalAccountPanel va={va} onChange={setVa} />}

        {/* 1 + 2. ONLINE (Bachs checkout): card or bank transfer */}
        {/* DsocioPay: choose between its options */}
        {tab === 'DSOCIO' && dsocioModes.length > 1 && (
          <div className="mb-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${dsocioModes.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label="DsocioPay option">
            {dsocioModes.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={dsocioMode === m}
                onClick={() => { setDsocioMode(m); setErrorMsg(''); }}
                className={`rounded-xl border py-2.5 text-xs font-bold sm:text-sm ${
                  dsocioMode === m ? 'border-brand bg-brand text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
                }`}
              >
                {DSOCIO_LABEL[m]}
              </button>
            ))}
          </div>
        )}
        {tab === 'DSOCIO' && (dsocioMode === 'account' || dsocioMode === 'wallet') && dsocioModes.includes(dsocioMode) && (
          <DsocioReceivePanel key={dsocioMode} kind={dsocioMode} usdtRate={online?.dsociopay?.usdtRate ?? 0} />
        )}

        {((tab === 'CARD' || tab === 'BANK') && online?.enabled || (tab === 'DSOCIO' && dsocioMode === 'link' && dsocioModes.includes('link'))) && online && (
          <form onSubmit={handleOnlineDeposit} className="space-y-6">
            {online.sandbox && tab !== 'DSOCIO' && (
              <p className="rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
                Test mode — payments here use test money only.
              </p>
            )}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                Deposit Amount (₦)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-bold">₦</span>
                <input
                  type="number"
                  min={tab === 'DSOCIO' ? online.dsociopay?.min ?? 100 : online.min}
                  max={5000000}
                  required
                  placeholder="e.g. 50,000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : '')}
                  className="w-full pl-9 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-white font-bold text-lg focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-brand/40"
                />
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-2 mt-3">
                {[5000, 10000, 25000, 50000, 100000, 500000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors"
                  >
                    ₦{preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 space-y-1">
              <div className="flex items-center gap-2 font-semibold text-zinc-800 dark:text-zinc-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Secure checkout</span>
              </div>
              {tab === 'DSOCIO' ? (
                <p>Pay on DsocioPay's secure page by card, bank transfer or USSD. Pay the exact amount: your wallet is credited automatically once DsocioPay confirms it, usually within a minute.</p>
              ) : tab === 'CARD' ? (
                <p>Pay with your debit card (Mastercard, Visa, Verve) on a secure payment page. Your wallet is credited as soon as the payment goes through.</p>
              ) : (
                <p>You'll get a bank account number for this payment. Transfer the exact amount from any Nigerian bank app — your wallet is credited automatically once it arrives.</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || verifying}
              className="w-full py-3.5 rounded-xl dx-accent text-white font-semibold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 text-sm cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Opening secure payment…
                </>
              ) : (
                <>
                  <span>{tab === 'DSOCIO' ? 'Pay with DsocioPay' : tab === 'CARD' ? 'Pay with Card' : 'Get Account Number'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* 3. MANUAL BANK TRANSFER TAB */}
        {tab === 'MANUAL' && manual?.enabled && manual.account && (
          <form onSubmit={handleManualDeposit} className="space-y-6">
            {/* where to pay — set by the admin in Settings */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Pay into this account, then upload your slip</p>
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-500 dark:text-zinc-400">Bank</span>
                  <span className="font-semibold text-zinc-900 dark:text-white">{manual.account.bankName}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-500 dark:text-zinc-400">Account name</span>
                  <span className="truncate font-semibold text-zinc-900 dark:text-white">{manual.account.accountName}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-500 dark:text-zinc-400">Account number</span>
                  <span className="flex items-center gap-1.5">
                    <span className="font-mono text-lg font-extrabold tracking-wider text-zinc-900 dark:text-white">{manual.account.accountNumber}</span>
                    <button type="button" onClick={() => handleCopy(manual.account!.accountNumber)} aria-label="Copy account number" className="rounded-lg p-1.5 text-zinc-500 active:scale-90">
                      {copiedAccount ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </span>
                </div>
              </div>
              {manual.account.note && <p className="mt-3 border-t border-zinc-200 pt-3 text-xs text-zinc-600 dark:border-white/10 dark:text-zinc-300">{manual.account.note}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                Transferred Amount (₦)
              </label>
              <input
                type="number"
                min="500"
                required
                placeholder="e.g. 100,000"
                value={amount}
                onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : '')}
                className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-white font-bold text-base focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-brand/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                Sender Account Name / Depositor
              </label>
              <input
                type="text"
                required
                placeholder="Name on the sender's bank account"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-brand/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                Upload Payment Receipt (JPG, PNG or PDF)
              </label>
              <div className="border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-2xl p-5 text-center cursor-pointer transition-colors relative bg-zinc-50/50 dark:bg-zinc-900/40">
                <input
                  type="file"
                  required
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  onChange={handleManualFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <UploadCloud className="w-8 h-8 text-zinc-950 dark:text-zinc-300 mx-auto mb-2" />
                <p className="text-xs text-zinc-700 dark:text-zinc-300 font-medium">Click to attach your payment slip</p>
                <p className="text-[11px] text-zinc-500 mt-1">JPG, PNG, WEBP or PDF · max 5MB</p>
                {receiptUrl && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 font-bold flex items-center justify-center gap-1">
                    <CheckCircle className="w-4 h-4" /> {receiptName || 'Slip attached'}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl dx-accent text-white font-semibold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 text-sm cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Submitting Deposit...
                </>
              ) : (
                <>
                  <span>Submit Deposit Slip</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {manual.recent.length > 0 && (
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Your recent slips</p>
                <ul className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 dark:divide-white/[0.06] dark:border-white/10">
                  {manual.recent.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 p-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold tabular-nums text-zinc-900 dark:text-white">
                          ₦{Number(r.creditedAmount ?? r.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                        </span>
                        <span className="block truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {r.ref} · {new Date(r.createdAt).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                          {r.status === 'rejected' && r.adminNote ? ` · ${r.adminNote}` : ''}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          r.status === 'approved'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : r.status === 'rejected'
                            ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {r.status === 'approved' ? 'Credited' : r.status === 'rejected' ? 'Rejected' : 'Under review'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>
        )}
        </TabsContent>
        </Tabs>
        )}
      </div>
    </div>
  );
};
