import React, { useState, useEffect } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { adminService } from '../../services/api';
import { LogoUploader } from '../../components/brand/LogoUploader';
import { setSiteName } from '../../components/brand/BrandLogo';
import { ReferralSettingsCard } from '../../components/admin/ReferralSettingsCard';
import { ManualDepositSettingsCard } from '../../components/admin/ManualDepositSettingsCard';
import { EmailVerificationCard } from '../../components/admin/EmailVerificationCard';
import { SmtpSettingsCard } from '../../components/admin/SmtpSettingsCard';
import { PaymentGatewayCard } from '../../components/admin/PaymentGatewayCard';
import { DsocioPayCard } from '../../components/admin/DsocioPayCard';
import { VirtualAccountCard } from '../../components/admin/VirtualAccountCard';import {
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  User,
  Globe,
  Mail,
  Phone,
  Headphones,
  Send,
} from 'lucide-react';

/** Admin → Settings is split into one page per section: /admin/settings/<section> */
export const SETTINGS_SECTIONS = [
  { key: 'referral', label: 'Referral Method', subtitle: 'How users earn from inviting others.' },
  { key: 'payment', label: 'Payment Gateway', subtitle: 'Bachs online payments, the Bachs virtual account and the manual (deposit slip) gateway.' },
  { key: 'email', label: 'Email Settings', subtitle: 'Mail server (SMTP) for every email the site sends, and email verification for new registrations.' },
  { key: 'site', label: 'Site Settings', subtitle: 'Logo, icon and site name.' },
  { key: 'personal', label: 'Personal Details', subtitle: 'Your admin name, email and phone.' },
] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]['key'];

export const Settings: React.FC = () => {
  const { section: rawSection } = useParams();
  const meta = SETTINGS_SECTIONS.find((x) => x.key === rawSection);
  const section = meta?.key;
  const [loading, setLoading] = useState(true);

  // Per-form loading states
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [savingSite, setSavingSite] = useState(false);

  // Feedback notifications
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Column 1: Personal Details State
  const [personalForm, setPersonalForm] = useState({
    firstname: '',
    lastname: '',
    email: '',
    phone: ''
  });

  // Column 3: Site Settings State
  const [siteForm, setSiteForm] = useState({
    sitename: 'Xavierstore',
    sitetag: '',
    siteDesc: '',
    spinWheel: true
  });

  // Fetch settings & personal details
  const fetchSettings = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await adminService.getSettings();
      const payload = res.data?.data || res.data;

      if (payload) {
        if (payload.user) {
          setPersonalForm({
            firstname: payload.user.firstname || '',
            lastname: payload.user.lastname || '',
            email: payload.user.email || '',
            phone: payload.user.phone || ''
          });
        }

        if (payload.settings) {
          const s = payload.settings;
          setSiteForm({
            sitename: s.sitename && !/^(emmmar motors|trendeve)/i.test(s.sitename) ? s.sitename : 'Xavierstore',
            sitetag: s.sitetag || '',
            siteDesc: s.sitedesc || '',
            spinWheel: s.spinwheel === 1 || s.spinwheel === '1' || s.spinwheel === true
          });
        }
      }
    } catch (err: any) {
      console.error('Failed to load settings:', err);
      setErrorMsg(err?.response?.data?.message || err.message || 'Failed to fetch platform settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // Handler: Save Personal Details (Column 1)
  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingPersonal(true);
      setErrorMsg('');
      setSuccessMsg('');

      const res = await adminService.updateSettings({
        action: 'saveDetails',
        ...personalForm
      });

      setSuccessMsg(res.data?.message || 'Personal details updated successfully!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Personal save error:', err);
      setErrorMsg(err?.response?.data?.message || err.message || 'Failed to save personal details.');
    } finally {
      setSavingPersonal(false);
    }
  };

  // Handler: Save Site Settings (Column 3)
  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSite(true);
      setErrorMsg('');
      setSuccessMsg('');

      const res = await adminService.updateSettings({
        action: 'siteDetails',
        ...siteForm
      });

      setSiteName(siteForm.sitename); // show the new name across the site right away
      setSuccessMsg(res.data?.message || 'Site settings updated successfully!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Site settings save error:', err);
      setErrorMsg(err?.response?.data?.message || err.message || 'Failed to save site settings.');
    } finally {
      setSavingSite(false);
    }
  };

  useEffect(() => {
    setSuccessMsg('');
    setErrorMsg('');
  }, [section]);

  if (!meta) return <Navigate to="/admin/settings/site" replace />;

  return (
    <div className="space-y-6">
      {/* ============================= PAGE HEADER ============================= */}
      <div className="px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <nav aria-label="breadcrumb">
              <ol className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <li>Dashboard</li>
                <li className="text-slate-400 dark:text-slate-600">/</li>
                <li>Settings</li>
                <li className="text-slate-400 dark:text-slate-600">/</li>
                <li className="text-sky-500 dark:text-sky-300 font-medium">{meta.label}</li>
              </ol>
            </nav>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
              {meta.label}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{meta.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Global Alerts */}
      <div className="px-4 sm:px-6 lg:px-8">
        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-between text-sm shadow-sm mb-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg('')}
              className="text-emerald-600 dark:text-emerald-400"
            >
              ✕
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-400 flex items-center justify-between text-sm shadow-sm mb-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="text-rose-600 dark:text-rose-400"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* ============================= SECTION ============================= */}
      <div className="px-4 sm:px-6 lg:px-8 pb-8">
        {section === 'referral' && (
          <div className="max-w-3xl">
            <ReferralSettingsCard />
          </div>
        )}

        {section === 'payment' && (
          <div className="grid max-w-5xl gap-6">
            <PaymentGatewayCard />
            <DsocioPayCard />
            <VirtualAccountCard />
            <ManualDepositSettingsCard />
          </div>
        )}

        {section === 'email' && (
          <div className="grid max-w-3xl gap-6">
            <SmtpSettingsCard />
            <EmailVerificationCard />
          </div>
        )}

        {section === 'site' && (
          <div className="grid gap-6 xl:grid-cols-2">
            <LogoUploader />
          {/* ============================= COLUMN 3: SITE SETTINGS ============================= */}
          <div className="bg-white dark:bg-secondary border border-slate-200 dark:border-white/5 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 dark:text-amber-400">
                <Globe className="w-4 h-4" />
              </div>
              <h5 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Site Settings
              </h5>
            </div>

            <form onSubmit={handleSaveSite} className="space-y-4">
              {/* Site Name */}
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5">
                  Site Name
                </label>
                <div className="relative">
                  <Globe className="text-slate-400 dark:text-text-secondary/50 absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" />
                  <input
                    type="text"
                    name="sitename"
                    placeholder="My Website"
                    value={siteForm.sitename}
                    onChange={(e) => setSiteForm({ ...siteForm, sitename: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#27272a] border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-slate-900 dark:text-white text-sm font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-text-secondary/30"
                  />
                </div>
              </div>

              {/* Customer Service 1: Telegram support link (floating Telegram button on the site) */}
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5">
                  Customer Support 1 · Telegram link
                </label>
                <div className="relative">
                  <Send className="text-slate-400 dark:text-text-secondary/50 absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" />
                  <input
                    type="text"
                    name="sitetag"
                    placeholder="https://t.me/yoursupport"
                    value={siteForm.sitetag}
                    onChange={(e) => setSiteForm({ ...siteForm, sitetag: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#27272a] border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-slate-900 dark:text-white text-sm font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-text-secondary/30"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-text-secondary">
                  Your Telegram support link (https://t.me/yoursupport or @yoursupport). It shows as a Telegram chat button on every page. Leave empty to hide the button.
                </p>
              </div>

              {/* Customer Service 2 */}
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5">
                  Customer Support 2 · WhatsApp number
                </label>
                <div className="relative">
                  <Headphones className="text-slate-400 dark:text-text-secondary/50 absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" />
                  <input
                    type="text"
                    name="siteDesc"
                    placeholder="080XXXXXXXX"
                    value={siteForm.siteDesc}
                    onChange={(e) => setSiteForm({ ...siteForm, siteDesc: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#27272a] border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-slate-900 dark:text-white text-sm font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-text-secondary/30"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-text-secondary">
                  Your WhatsApp number, e.g. 08031234567 or +2348031234567. The eSIM and Flight Tickets buttons open a WhatsApp chat with this number. Leave empty to use the normal eSIM and Flight Tickets pages instead.
                </p>
              </div>


              <button
                type="submit"
                name="siteDetails"
                disabled={savingSite}
                className="w-full px-6 py-3 rounded-xl text-white font-bold text-sm shadow-lg shadow-blue-500/20 bg-gradient-to-r from-[#27272a] to-[#71717a] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {savingSite ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{savingSite ? 'Saving...' : 'Save Site Settings'}</span>
              </button>
            </form>
          </div>
          </div>
        )}

        {section === 'personal' && (
          <div className="max-w-2xl">
          {/* ============================= COLUMN 1: PERSONAL DETAILS ============================= */}
          <div className="bg-white dark:bg-secondary border border-slate-200 dark:border-white/5 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 dark:text-accent-primary">
                <User className="w-4 h-4" />
              </div>
              <h5 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Personal Details
              </h5>
            </div>

            <form onSubmit={handleSavePersonal} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* First Name */}
                <div>
                  <label className="block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5">
                    First Name
                  </label>
                  <div className="relative">
                    <User className="text-slate-400 dark:text-text-secondary/50 absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" />
                    <input
                      name="firstname"
                      id="first"
                      type="text"
                      required
                      value={personalForm.firstname}
                      onChange={(e) =>
                        setPersonalForm({ ...personalForm, firstname: e.target.value })
                      }
                      placeholder="First Name"
                      className="w-full bg-slate-50 dark:bg-[#27272a] border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-slate-900 dark:text-white text-sm font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-text-secondary/30"
                    />
                  </div>
                </div>

                {/* Last Name */}
                <div>
                  <label className="block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5">
                    Last Name
                  </label>
                  <div className="relative">
                    <User className="text-slate-400 dark:text-text-secondary/50 absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" />
                    <input
                      name="lastname"
                      id="last"
                      type="text"
                      required
                      value={personalForm.lastname}
                      onChange={(e) =>
                        setPersonalForm({ ...personalForm, lastname: e.target.value })
                      }
                      placeholder="Last Name"
                      className="w-full bg-slate-50 dark:bg-[#27272a] border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-slate-900 dark:text-white text-sm font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-text-secondary/30"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="text-slate-400 dark:text-text-secondary/50 absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" />
                    <input
                      name="email"
                      id="email"
                      type="email"
                      required
                      value={personalForm.email}
                      onChange={(e) =>
                        setPersonalForm({ ...personalForm, email: e.target.value })
                      }
                      placeholder="your@email.com"
                      className="w-full bg-slate-50 dark:bg-[#27272a] border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-slate-900 dark:text-white text-sm font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-text-secondary/30"
                    />
                  </div>
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="text-slate-400 dark:text-text-secondary/50 absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" />
                    <input
                      name="phone"
                      id="number"
                      type="tel"
                      required
                      value={personalForm.phone}
                      onChange={(e) =>
                        setPersonalForm({ ...personalForm, phone: e.target.value })
                      }
                      placeholder="080XXXXXXXX"
                      className="w-full bg-slate-50 dark:bg-[#27272a] border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-11 pr-4 text-slate-900 dark:text-white text-sm font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-text-secondary/30"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                id="submit"
                name="saveDetails"
                disabled={savingPersonal}
                className="w-full px-6 py-3 rounded-xl text-white font-bold text-sm shadow-lg shadow-blue-500/20 bg-gradient-to-r from-[#27272a] to-[#71717a] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {savingPersonal ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{savingPersonal ? 'Saving...' : 'Save Personal Details'}</span>
              </button>
            </form>
          </div>
          </div>
        )}
      </div>
    </div>
  );
};
