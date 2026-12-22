import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService, onSessionExpired } from '../services/api';
import { secureStorage, SessionMeta } from '../utils/secureStorage';
import { SessionTimeoutModal } from '../components/common/SessionTimeoutModal';

interface SessionTimeoutContextType {
  inactivityExpiresAt: number | null;
  maxLifetimeExpiresAt: number | null;
  remainingSeconds: number;
  isWarningOpen: boolean;
  isRefreshing: boolean;
  refreshSession: () => Promise<boolean>;
  terminateSession: (reason?: string) => Promise<void>;
  syncSessionWithServer: () => Promise<boolean>;
}

const defaultSessionTimeoutContext: SessionTimeoutContextType = {
  inactivityExpiresAt: null,
  maxLifetimeExpiresAt: null,
  remainingSeconds: 1800,
  isWarningOpen: false,
  isRefreshing: false,
  refreshSession: async () => false,
  terminateSession: async () => {},
  syncSessionWithServer: async () => false,
};

const SessionTimeoutContext = createContext<SessionTimeoutContextType>(defaultSessionTimeoutContext);

interface SessionTimeoutProviderProps {
  children: ReactNode;
  isAuthenticated: boolean;
  userRole?: string | null;
  onLogout: () => Promise<void>;
}

export const SessionTimeoutProvider: React.FC<SessionTimeoutProviderProps> = ({
  children,
  isAuthenticated,
  userRole,
  onLogout,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Role-based defaults (fallback if server timestamps not yet received)
  const isAdmin = userRole?.toLowerCase() === 'admin';
  const defaultInactivityMs = isAdmin ? 15 * 60 * 1000 : 30 * 60 * 1000;
  const defaultMaxLifetimeMs = isAdmin ? 12 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  const defaultWarningWindowMs = 2 * 60 * 1000; // 2 minutes

  const [inactivityExpiresAt, setInactivityExpiresAt] = useState<number | null>(() => {
    const meta = secureStorage.getSessionMeta();
    return meta?.inactivityExpiresAt || null;
  });

  const [maxLifetimeExpiresAt, setMaxLifetimeExpiresAt] = useState<number | null>(() => {
    const meta = secureStorage.getSessionMeta();
    return meta?.maxLifetimeExpiresAt || null;
  });

  const [warningWindowMs, setWarningWindowMs] = useState<number>(() => {
    const meta = secureStorage.getSessionMeta();
    return meta?.warningWindowMs || defaultWarningWindowMs;
  });

  const [remainingSeconds, setRemainingSeconds] = useState<number>(30 * 60);
  const [isWarningOpen, setIsWarningOpen] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [refreshError, setRefreshError] = useState<string>('');

  const lastUserActivityRef = useRef<number>(Date.now());
  const lastServerTouchRef = useRef<number>(Date.now());
  const isWarningOpenRef = useRef<boolean>(false);
  isWarningOpenRef.current = isWarningOpen;
  const isTerminatingRef = useRef<boolean>(false);
  const syncInFlightRef = useRef<boolean>(false);

  // Terminate session and redirect to login with expiration message
  const terminateSession = useCallback(
    async (reason: string = 'SESSION_EXPIRED') => {
      if (isTerminatingRef.current) return;
      isTerminatingRef.current = true;
      setIsWarningOpen(false);

      try {
        await onLogout();
      } catch (_) {}

      secureStorage.clearAllAuthData();

      // Don't redirect if already on login or public page
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login') && !currentPath.includes('/register')) {
        navigate('/login?expired=1', {
          replace: true,
          state: {
            sessionExpired: true,
            expiredReason: reason,
            message: 'Your session has expired due to inactivity. Please log in again to continue.',
          },
        });
      }

      setTimeout(() => {
        isTerminatingRef.current = false;
      }, 1000);
    },
    [navigate, onLogout]
  );

  // Synchronize session timestamps with Next.js backend
  const syncSessionWithServer = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated || syncInFlightRef.current || isTerminatingRef.current) return false;

    syncInFlightRef.current = true;
    try {
      const res = await authService.getSessionStatus();
      // The backend spreads fields into the body (no `data` wrapper) — accept both shapes.
      const data = res.data?.data || res.data;
      if (res.data?.success && data?.inactivityExpiresAt) {
        setInactivityExpiresAt(data.inactivityExpiresAt);
        setMaxLifetimeExpiresAt(data.maxLifetimeExpiresAt);
        if (data.warningWindowMs) setWarningWindowMs(data.warningWindowMs);

        secureStorage.setSessionMeta({
          sessionId: data.sessionId,
          inactivityExpiresAt: data.inactivityExpiresAt,
          maxLifetimeExpiresAt: data.maxLifetimeExpiresAt,
          warningWindowMs: data.warningWindowMs || defaultWarningWindowMs,
          lastActiveClientTime: Date.now(),
        });
        return true;
      }
      return false;
    } catch (err: any) {
      const code = err.response?.data?.code;
      const reason = err.response?.data?.reason;
      if (
        code === 'SESSION_EXPIRED' ||
        code === 'SESSION_REVOKED' ||
        reason === 'INACTIVITY_TIMEOUT' ||
        reason === 'MAX_LIFETIME_EXCEEDED'
      ) {
        terminateSession('SERVER_EXPIRED');
      }
      return false;
    } finally {
      syncInFlightRef.current = false;
    }
  }, [isAuthenticated, defaultWarningWindowMs, terminateSession]);

  // "Stay Logged In" refresh handler
  const refreshSession = useCallback(async (): Promise<boolean> => {
    if (isRefreshing || isTerminatingRef.current) return false;

    setIsRefreshing(true);
    try {
      const res = await authService.refreshSession();
      const data = res.data?.data || res.data;
      if (res.data?.success && data?.inactivityExpiresAt) {
        const newInact = data.inactivityExpiresAt;
        const newMax = data.maxLifetimeExpiresAt;

        setInactivityExpiresAt(newInact);
        setMaxLifetimeExpiresAt(newMax);
        setIsWarningOpen(false);
        setRefreshError('');

        secureStorage.setSessionMeta({
          ...(secureStorage.getSessionMeta() || {}),
          inactivityExpiresAt: newInact,
          maxLifetimeExpiresAt: newMax,
          warningWindowMs: data.warningWindowMs || warningWindowMs,
          lastActiveClientTime: Date.now(),
        } as SessionMeta);

        lastUserActivityRef.current = Date.now();
        lastServerTouchRef.current = Date.now();
        return true;
      }
      throw new Error('Could not extend your session.');
    } catch (err: any) {
      // A real expiry comes back as 401 and the API interceptor already logs out.
      // Anything else (weak network, server hiccup) must NOT kick the user out — keep the popup and let them retry.
      console.warn('Session refresh failed:', err);
      setRefreshError(
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? 'You are offline. Reconnect and tap Stay Logged In again.'
          : 'Could not reach the server. Tap Stay Logged In to try again.'
      );
      return false;
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, warningWindowMs]);

  // 1. Initial Sync when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      syncSessionWithServer();
    } else {
      setIsWarningOpen(false);
      setInactivityExpiresAt(null);
      setMaxLifetimeExpiresAt(null);
    }
  }, [isAuthenticated, syncSessionWithServer]);

  // 2. Listen to global 401 session expiration from API interceptor
  useEffect(() => {
    const unsubscribe = onSessionExpired(({ reason }) => {
      terminateSession(reason || 'HTTP_401');
    });
    return unsubscribe;
  }, [terminateSession]);

  // 3. User Activity Monitoring (Website & Mobile App Interactions)
  useEffect(() => {
    if (!isAuthenticated) return;

    let lastInteractionSent = Date.now();

    const handleUserActivity = () => {
      const now = Date.now();
      lastUserActivityRef.current = now;

      // While the warning popup is open, only the "Stay Logged In" button extends the session.
      if (isWarningOpenRef.current) return;

      // The user is active: tell the server at most once a minute so the inactivity clock restarts
      // on both sides. Without this the popup appeared after 30 min even while the user was busy.
      if (now - lastServerTouchRef.current > 60 * 1000) {
        lastServerTouchRef.current = now;
        syncSessionWithServer();
      }
    };

    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    const throttledHandler = () => {
      const now = Date.now();
      if (now - lastInteractionSent > 1000) {
        lastInteractionSent = now;
        handleUserActivity();
      }
    };

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, throttledHandler, { passive: true });
    });

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, throttledHandler);
      });
    };
  }, [isAuthenticated, syncSessionWithServer]);

  // 4. Foreground / Background Lifecycle (Mobile App & Website Tab Switch)
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleForegroundReturn = () => {
      if (document.visibilityState === 'visible') {
        // App or tab returned to foreground: verify session with backend immediately
        syncSessionWithServer();
      }
    };

    // Standard Web Page Visibility
    document.addEventListener('visibilitychange', handleForegroundReturn);
    window.addEventListener('focus', handleForegroundReturn);

    // Capacitor Native Mobile App State Listener
    let capListenerHandle: any = null;
    try {
      const cap = (window as any).Capacitor;
      if (cap?.Plugins?.App?.addListener) {
        capListenerHandle = cap.Plugins.App.addListener('appStateChange', (state: { isActive: boolean }) => {
          if (state.isActive) {
            syncSessionWithServer();
          }
        });
      }
    } catch (_) {}

    return () => {
      document.removeEventListener('visibilitychange', handleForegroundReturn);
      window.removeEventListener('focus', handleForegroundReturn);
      if (capListenerHandle && typeof capListenerHandle.remove === 'function') {
        capListenerHandle.remove();
      }
    };
  }, [isAuthenticated, syncSessionWithServer]);

  // 5. 1-Second Master Countdown & Expiration Evaluator
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      const now = Date.now();

      // Effective expiration is the sooner of inactivity timeout or maximum lifetime
      const effectiveInactivityMs = inactivityExpiresAt || now + defaultInactivityMs;
      const effectiveMaxLifetimeMs = maxLifetimeExpiresAt || now + defaultMaxLifetimeMs;

      const remainingInactivity = Math.max(0, Math.floor((effectiveInactivityMs - now) / 1000));
      const remainingLifetime = Math.max(0, Math.floor((effectiveMaxLifetimeMs - now) / 1000));
      const effectiveRemaining = Math.min(remainingInactivity, remainingLifetime);

      setRemainingSeconds(effectiveRemaining);

      const warningThresholdSec = Math.floor(warningWindowMs / 1000);

      // Check Expiration
      if (effectiveRemaining <= 0) {
        clearInterval(interval);
        terminateSession(
          remainingLifetime <= 0 ? 'MAX_LIFETIME_EXCEEDED' : 'INACTIVITY_TIMEOUT'
        );
        return;
      }

      // Check Warning Window (2 minutes before logout)
      if (effectiveRemaining <= warningThresholdSec) {
        setIsWarningOpen(true);
      } else {
        setIsWarningOpen(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    isAuthenticated,
    inactivityExpiresAt,
    maxLifetimeExpiresAt,
    warningWindowMs,
    defaultInactivityMs,
    defaultMaxLifetimeMs,
    terminateSession,
  ]);

  return (
    <SessionTimeoutContext.Provider
      value={{
        inactivityExpiresAt,
        maxLifetimeExpiresAt,
        remainingSeconds,
        isWarningOpen,
        isRefreshing,
        refreshSession,
        terminateSession,
        syncSessionWithServer,
      }}
    >
      {children}

      {/* 2-Minute Expiration Warning Modal */}
      <SessionTimeoutModal
        isOpen={isWarningOpen && isAuthenticated}
        remainingSeconds={remainingSeconds}
        isRefreshing={isRefreshing}
        error={refreshError}
        onStayLoggedIn={() => { void refreshSession(); }}
        onLogout={() => terminateSession('USER_CONFIRMED_LOGOUT')}
      />
    </SessionTimeoutContext.Provider>
  );
};

export const useSessionTimeout = () => {
  const context = useContext(SessionTimeoutContext);
  return context || defaultSessionTimeoutContext;
};
