import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export const Delete: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleBlockModal = (show: boolean) => {
    setModalOpen(show);
    setError('');
    if (show) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isAuthenticated) {
        // Authenticated deletion
        await api.post('/user/delete-account', {});
      } else {
        // Public deletion (Google Play Store compliance requirement)
        if (!identifier.trim()) {
          throw new Error('Please enter your username or registered email address.');
        }
        await api.post('/user/delete-account', {
          identifier: identifier.trim(),
          password: password.trim()
        });
      }

      setSuccess('Your account has been deleted successfully.');
      toggleBlockModal(false);

      if (isAuthenticated) {
        setTimeout(async () => {
          await logout();
          navigate('/login', {
            state: { message: 'Your account has been deleted and access restricted.' }
          });
        }, 1500);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to process account deletion. Please verify your details.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100 flex flex-col justify-start pt-8 pb-16">
      {/* Section Block Container */}
      <section className="max-w-4xl mx-auto px-4 w-full space-y-6 mt-[60px] sm:mt-[100px] transition-all duration-300">
        {success && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-5 text-emerald-800 dark:text-emerald-300 shadow-sm text-sm">
            <p className="font-bold">{success}</p>
            <p className="text-xs mt-1 text-emerald-700 dark:text-emerald-400">
              Your account access has been restricted immediately.
            </p>
          </div>
        )}

        {/* Danger Zone Card */}
        <div
          className="rounded-2xl border border-red-200 bg-white/90 p-6 sm:p-8 shadow-lg transition-all duration-300
                     dark:border-red-900/40 dark:bg-slate-900/80 dark:shadow-none"
        >
          <h3 className="text-lg sm:text-xl font-bold text-red-700 dark:text-red-400">
            Danger Zone
          </h3>

          <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
            Deleting this user will restrict their access immediately and log them out of the system.
          </p>

          {isAuthenticated && user && (
            <p className="mt-2 text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
              Active Account: <span className="text-red-600 dark:text-red-400">{user.username}</span> ({user.email})
            </p>
          )}

          <div className="mt-5">
            <button
              type="button"
              onClick={() => toggleBlockModal(true)}
              className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-all duration-200
                          
                         focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2
                         dark:bg-red-600 dark:focus:ring-offset-slate-950 cursor-pointer"
            >
              Delete Account
            </button>
          </div>
        </div>
      </section>

      {/* Modal Overlay */}
      {modalOpen && (
        <div
          id="blockUserModal"
          className="fixed inset-0 z-50 bg-black/50 transition-all duration-300 dark:bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) toggleBlockModal(false);
          }}
        >
          {/* Modal Card */}
          <div
            className="w-full overflow-hidden rounded-t-3xl border border-gray-200
                       bg-white text-gray-900 shadow-2xl transition-all duration-300
                       dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100
                       sm:max-w-md sm:rounded-3xl"
          >
            <div className="p-6">
              <div className="flex flex-col items-center sm:flex-row sm:items-start">
                {/* Alert Icon */}
                <div
                  className="mx-auto flex h-14 w-14 shrink-0 items-center justify-center rounded-full
                             bg-red-100 dark:bg-red-950/60 sm:mx-0"
                >
                  <svg
                    className="h-7 w-7 text-red-600 dark:text-red-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="1.5"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                    />
                  </svg>
                </div>

                {/* Content */}
                <div className="mt-4 text-center sm:ml-4 sm:mt-0 sm:text-left">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Delete Account
                  </h3>

                  <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
                    Are you sure you want to delete this account? This action cannot be undone.
                  </p>
                </div>
              </div>

              {error && (
                <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              {/* Public verification form if not logged in */}
              {!isAuthenticated && (
                <div className="mt-4 space-y-3 text-left">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Username or Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Enter registered username or email"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Account Password (Optional Verification)
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password to confirm ownership"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>
              )}

              {/* Actions */}
              <form
                onSubmit={handleConfirmDelete}
                className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"
              >
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => toggleBlockModal(false)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5
                             text-sm font-semibold text-gray-700 shadow-sm transition-all
                             
                             dark:border-slate-700 dark:bg-slate-800
                             dark:text-slate-200 
                             sm:w-auto cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  name="blockUser"
                  className="w-full rounded-xl bg-red-600 px-4 py-2.5
                             text-sm font-semibold text-white shadow-lg
                             transition-all 
                             
                             sm:w-auto cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? 'Processing...' : 'Confirm Delete'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
