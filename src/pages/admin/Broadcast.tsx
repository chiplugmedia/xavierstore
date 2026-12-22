import React, { useState } from 'react';
import { adminService } from '../../services/api';
import {
  Send,
  Mail,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Info,
  X,
  Users
} from 'lucide-react';

export const Broadcast: React.FC = () => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState('all');
  const [sending, setSending] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setErrorMsg('Subject and announcement message content are required.');
      return;
    }
    setErrorMsg('');
    setConfirmModalOpen(true);
  };

  const handleConfirmSend = async () => {
    try {
      setSending(true);
      setErrorMsg('');
      setSuccessMsg('');
      const res = await adminService.broadcastEmail({
        subject: subject.trim(),
        message: message.trim(),
        targetRole,
      });
      setSuccessMsg(res.data.message || 'Broadcast message sent successfully!');
      setSubject('');
      setMessage('');
      setConfirmModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to dispatch broadcast.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Mass Email Announcement Dispatcher</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Broadcast official newsletters, dividend distribution notices, and platform updates to your user base.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-sm">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-400 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handlePreSubmit} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
        {/* Recipient Audience */}
        <div>
          <label className="block text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 mb-2">Target Audience</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { id: 'all', label: 'All Users' },
              { id: 'user', label: 'Users Only' },
              { id: 'driver', label: 'Fleet Drivers' },
              { id: 'manager', label: 'Managers' },
            ].map((tgt) => {
              const isSelected = targetRole === tgt.id;
              return (
                <button
                  key={tgt.id}
                  type="button"
                  onClick={() => setTargetRole(tgt.id)}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    isSelected
                      ? 'border-[#18181b] bg-blue-50 text-[#18181b] dark:border-amber-500 dark:bg-amber-500/10 dark:text-amber-400 font-bold'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400'
                  }`}
                >
                  <p className="text-xs">{tgt.label}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Subject */}
        <div>
          <label className="block text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 mb-2">Email Subject Line</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              placeholder="e.g. Weekly Operations Update"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#18181b] dark:focus:border-amber-500"
            />
          </div>
        </div>

        {/* Message */}
        <div>
          <label className="block text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 mb-2">Announcement Content</label>
          <textarea
            rows={8}
            required
            placeholder="Type your official email message to all platform members..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#18181b] dark:focus:border-amber-500 leading-relaxed font-sans"
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="w-full py-3.5 rounded-xl bg-[#18181b] dark:bg-amber-500 text-white dark:text-slate-950 font-bold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {sending ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              Dispatching Broadcast Emails...
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              Dispatch Broadcast to Selected Audience
            </>
          )}
        </button>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Info className="w-4 h-4 text-slate-400" />
          <span>Emails are delivered using the platform&apos;s configured SMTP credentials.</span>
        </div>
      </form>

      {/* Confirmation Modal Styled Uniquely like Logout Modal */}
      {confirmModalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity duration-200"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !sending) setConfirmModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 relative overflow-hidden shadow-2xl transition-all">
            {/* Top ambient glow */}

            {/* Mobile drag handle */}
            <div className="flex justify-center pb-3 sm:hidden">
              <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700" />
            </div>

            {/* Close button */}
            <button
              type="button"
              disabled={sending}
              onClick={() => setConfirmModalOpen(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 transition cursor-pointer disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Icon badge */}
            <div className="relative mx-auto mb-3 w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/20 text-[#18181b] dark:text-brand flex items-center justify-center shadow-inner">
              <Send className="w-6 h-6" />
            </div>

            {/* Title & Copy */}
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white text-center tracking-tight">
              Confirm Broadcast Dispatch
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed">
              Are you sure you want to broadcast this announcement to all{' '}
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {targetRole === 'all'
                  ? 'All Registered Users'
                  : targetRole === 'user'
                  ? 'Users'
                  : targetRole === 'driver'
                  ? 'Fleet Drivers'
                  : 'Managers'}
              </span>
              ?
            </p>

            <div className="my-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-left">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Subject</p>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{subject}</p>
            </div>

            {/* Actions Grid */}
            <div className="grid grid-cols-2 gap-3 mt-5">
              <button
                type="button"
                disabled={sending}
                onClick={() => setConfirmModalOpen(false)}
                className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={sending}
                onClick={handleConfirmSend}
                className="py-2.5 px-4 rounded-xl bg-[#18181b] text-white text-xs sm:text-sm font-bold shadow-md shadow-blue-500/20 transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {sending ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <span>Send Broadcast</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
