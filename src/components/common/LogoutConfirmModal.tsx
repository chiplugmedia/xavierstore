import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Modal, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface LogoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

export const LogoutConfirmModal: React.FC<LogoutConfirmModalProps> = ({ isOpen, onClose, onConfirm }) => {
  const [loggingOut, setLoggingOut] = useState(false);

  const handleConfirm = async () => {
    try {
      setLoggingOut(true);
      await onConfirm();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <Modal open={isOpen} onClose={onClose} dismissible={!loggingOut} titleInChildren zIndex={100} className="sm:max-w-sm sm:p-7 dark:bg-zinc-900 dark:border-zinc-800">
      {/* Mobile drag handle */}
      <div className="flex justify-center pb-3 sm:hidden">
        <div className="h-1.5 w-10 rounded-full bg-zinc-200 dark:bg-zinc-700" />
      </div>

      <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50 text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
        <LogOut className="h-6 w-6" />
      </div>

      <DialogTitle className="text-center text-lg font-extrabold tracking-tight">Are you sure you want to logout?</DialogTitle>
      <DialogDescription className="mt-1.5 text-center text-xs leading-relaxed sm:text-sm">
        Your current session will end safely and you will need to sign in again to access your account.
      </DialogDescription>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="outline" disabled={loggingOut} onClick={onClose} className="bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
          Cancel
        </Button>
        <Button variant="destructive" disabled={loggingOut} onClick={handleConfirm}>
          {loggingOut ? 'Signing out...' : 'Yes, Logout'}
        </Button>
      </div>
    </Modal>
  );
};
