import React from 'react';
import { Clock, ShieldAlert, RefreshCw, LogOut } from 'lucide-react';
import { Modal, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface SessionTimeoutModalProps {
  isOpen: boolean;
  remainingSeconds: number;
  isRefreshing: boolean;
  error?: string;
  onStayLoggedIn: () => void;
  onLogout: () => void;
}

export const SessionTimeoutModal: React.FC<SessionTimeoutModalProps> = ({ isOpen, remainingSeconds, isRefreshing, error, onStayLoggedIn, onLogout }) => {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const isUrgent = remainingSeconds <= 30;

  return (
    // must choose: no backdrop / Esc dismiss
    <Modal open={isOpen} onClose={() => {}} dismissible={false} titleInChildren zIndex={9999} className="flex flex-col items-center space-y-5 text-center sm:p-8">
      <div className="relative">
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${
            isUrgent ? 'border border-rose-500/30 bg-rose-500/10 text-rose-500' : 'border border-amber-500/30 bg-amber-500/10 text-amber-500'
          }`}
        >
          <Clock className={`h-8 w-8 ${isUrgent ? 'animate-pulse' : ''}`} />
        </div>
        <div className={`absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full text-xs text-white ${isUrgent ? 'animate-ping bg-rose-500' : 'bg-amber-500'}`}>
          <ShieldAlert className="h-3.5 w-3.5" />
        </div>
      </div>

      <div className="space-y-1.5">
        <DialogTitle className="text-xl tracking-tight">Session Expiring Soon</DialogTitle>
        <DialogDescription className="mx-auto max-w-xs text-xs leading-relaxed">
          You have been inactive. For your account security, your session will automatically end in:
        </DialogDescription>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-zinc-100 px-6 py-3 dark:border-zinc-800 dark:bg-zinc-950">
        {/* not aria-live: a ticking clock would be read out every second */}
        <span className={`font-mono text-3xl font-black tracking-wider ${isUrgent ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-900 dark:text-white'}`}>{formattedTime}</span>
      </div>

      {error ? (
        <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">{error}</p>
      ) : (
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          Tap <strong>Stay Logged In</strong> to keep working, or <strong>Log Out</strong> to exit securely.
        </p>
      )}

      <div className="flex w-full flex-col-reverse gap-3 pt-2 sm:flex-row">
        <Button variant="outline" onClick={onLogout} disabled={isRefreshing} className="flex-1 text-xs">
          <LogOut className="h-4 w-4" /> Log Out
        </Button>
        <Button onClick={onStayLoggedIn} disabled={isRefreshing} autoFocus className="flex-1 text-xs font-bold">
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Extending...' : 'Stay Logged In'}
        </Button>
      </div>
    </Modal>
  );
};
