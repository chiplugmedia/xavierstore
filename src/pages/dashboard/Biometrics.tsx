import React, { useState, useEffect, useCallback } from 'react';
import { webauthnService } from '../../services/api';
import {
  getBiometricSupport,
  registerBiometricDevice,
  isCapacitorNative,
  BiometricSupportInfo
} from '../../utils/webauthn';
import {
  Fingerprint,
  ScanFace,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  Laptop,
  Key,
  Trash2,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Clock,
  Check,
  Loader2,
  Lock,
  Unlock,
  Eye,
  EyeOff
} from 'lucide-react';
import { PageHeader } from '../../components/dashboard/ServiceKit';
import { Fingerprint as FingerprintIcon } from 'lucide-react';

interface DeviceItem {
  id: number;
  deviceName: string;
  createdAt: string;
  lastUsedAt: string | null;
  transports: string[];
}

export const Biometrics: React.FC = () => {
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [loadingDevices, setLoadingDevices] = useState<boolean>(true);
  const [supportInfo, setSupportInfo] = useState<BiometricSupportInfo | null>(null);

  // In-Page Password Verification State
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [enteredPassword, setEnteredPassword] = useState<string>('');
  const [verifiedPassword, setVerifiedPassword] = useState<string>('');
  const [showPasswordText, setShowPasswordText] = useState<boolean>(false);
  const [verifyingPassword, setVerifyingPassword] = useState<boolean>(false);

  // Toggle & Device Management State
  const [toggling, setToggling] = useState<boolean>(false);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [customDeviceName, setCustomDeviceName] = useState<string>('');

  // Status banners
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Device removal state
  const [removingId, setRemovingId] = useState<number | null>(null);

  // Bottom Sheet Modal confirmation state (styled like Logout UI)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    mode: 'turn_on' | 'turn_off' | 'remove_device';
    targetDeviceId?: number;
    targetDeviceName?: string;
  }>({
    isOpen: false,
    mode: 'turn_off'
  });

  // Close confirmation modal on Escape key
  useEffect(() => {
    if (!confirmModal.isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !toggling && removingId === null) {
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmModal.isOpen, toggling, removingId]);

  const fetchDevices = useCallback(async () => {
    try {
      setLoadingDevices(true);
      const res = await webauthnService.getDevices();
      const payload = res.data?.data || res.data;
      const fetched: DeviceItem[] = Array.isArray(payload.devices) ? [...payload.devices] : [];

      // If running inside mobile app and native biometrics is active, guarantee this device is displayed
      const isNative = isCapacitorNative();
      const nativeEnabled = typeof window !== 'undefined' && localStorage.getItem('logtek_native_biometric_enabled') === 'true';

      if (isNative && nativeEnabled) {
        const hasNative = fetched.some((d) =>
          d.deviceName?.toLowerCase().includes('android') ||
          d.deviceName?.toLowerCase().includes('iphone') ||
          d.deviceName?.toLowerCase().includes('mobile') ||
          d.transports?.includes('internal')
        );

        if (!hasNative) {
          const storedName = localStorage.getItem('logtek_biometric_device_name') || 'Android Mobile App (Fingerprint / Face)';
          fetched.unshift({
            id: -99,
            deviceName: `${storedName} (This Device)`,
            createdAt: new Date().toISOString(),
            lastUsedAt: new Date().toISOString(),
            transports: ['internal']
          });
        }
      }

      setDevices(fetched);
    } catch (err: any) {
      console.warn('Failed to load registered passkeys:', err);
      if (isCapacitorNative() && localStorage.getItem('logtek_native_biometric_enabled') === 'true') {
        const storedName = localStorage.getItem('logtek_biometric_device_name') || 'Android Mobile App (Fingerprint / Face)';
        setDevices([
          {
            id: -99,
            deviceName: `${storedName} (This Device)`,
            createdAt: new Date().toISOString(),
            lastUsedAt: new Date().toISOString(),
            transports: ['internal']
          }
        ]);
      }
    } finally {
      setLoadingDevices(false);
    }
  }, []);

  useEffect(() => {
    getBiometricSupport().then((info) => {
      setSupportInfo(info);
      if (!customDeviceName) {
        if (info.deviceType === 'apple') setCustomDeviceName('Apple Device (Face ID / Touch ID)');
        else if (info.deviceType === 'android') setCustomDeviceName('Android Device (Biometrics)');
        else if (info.deviceType === 'windows') setCustomDeviceName('Windows PC (Windows Hello)');
        else setCustomDeviceName('My Personal Device');
      }
    });

    fetchDevices();
  }, [fetchDevices]);

  const isBiometricOn = devices.length > 0 || (typeof window !== 'undefined' && localStorage.getItem('logtek_native_biometric_enabled') === 'true');

  // Step 1: Verify Password on Same Page to Unlock the ON / OFF Toggle
  const handleVerifyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (!enteredPassword || enteredPassword.trim() === '') {
      setErrorMsg('Please enter your account password to continue.');
      return;
    }

    setVerifyingPassword(true);
    try {
      // Validate password against backend
      await webauthnService.getRegisterOptions(enteredPassword);
      setVerifiedPassword(enteredPassword);
      setIsUnlocked(true);
      setSuccessMsg('Identity verified! You can now turn biometric authentication ON or OFF.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Incorrect password. Please try again.');
    } finally {
      setVerifyingPassword(false);
    }
  };

  // Step 2: Handle ON / OFF Toggle (Opens bottom popup modal like logout UI)
  const handleToggle = () => {
    setSuccessMsg('');
    setErrorMsg('');

    if (supportInfo && !supportInfo.supported) {
      setErrorMsg('WebAuthn / Biometrics are not supported by your current browser.');
      return;
    }

    if (isBiometricOn) {
      // Trigger bottom confirmation sheet to turn OFF
      setConfirmModal({
        isOpen: true,
        mode: 'turn_off'
      });
    } else {
      // Trigger bottom confirmation sheet to turn ON
      setConfirmModal({
        isOpen: true,
        mode: 'turn_on'
      });
    }
  };

  const handleManualRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    setToggling(true);
    try {
      const res = await registerBiometricDevice(customDeviceName.trim() || undefined, verifiedPassword);
      setSuccessMsg(res?.message || 'New biometric device registered successfully!');
      setShowAddForm(false);
      fetchDevices();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to register biometric device.');
    } finally {
      setToggling(false);
    }
  };

  // Open bottom confirmation sheet to remove a device
  const handlePromptRemoveDevice = (id: number, name: string) => {
    setConfirmModal({
      isOpen: true,
      mode: 'remove_device',
      targetDeviceId: id,
      targetDeviceName: name
    });
  };

  // Handle Confirmed Action from Bottom Sheet Popup
  const handleConfirmModalAction = async () => {
    if (confirmModal.mode === 'turn_off') {
      setToggling(true);
      try {
        for (const device of devices) {
          await webauthnService.removeDevice(device.id);
        }
        try {
          localStorage.removeItem('logtek_native_biometric_enabled');
          localStorage.removeItem('logtek_biometric_token');
          localStorage.removeItem('logtek_biometric_user');
          localStorage.removeItem('logtek_biometric_device_name');
        } catch {}
        setSuccessMsg('Biometric authentication has been turned OFF.');
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        await fetchDevices();
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to turn off biometrics.');
      } finally {
        setToggling(false);
      }
    } else if (confirmModal.mode === 'turn_on') {
      setToggling(true);
      try {
        const defaultName = customDeviceName.trim() || (
          supportInfo?.deviceType === 'windows'
            ? 'Windows PC (Windows Hello)'
            : supportInfo?.deviceType === 'apple'
            ? 'Apple Device (Face ID / Touch ID)'
            : supportInfo?.deviceType === 'android'
            ? 'Android Device (Biometrics)'
            : 'Personal Device'
        );

        const res = await registerBiometricDevice(defaultName, verifiedPassword);
        setSuccessMsg(
          res?.message || 'Biometric authentication turned ON! You can now sign in using your sensor.'
        );
        setShowAddForm(false);
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        await fetchDevices();
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to complete biometric device registration.');
      } finally {
        setToggling(false);
      }
    } else if (confirmModal.mode === 'remove_device' && confirmModal.targetDeviceId) {
      setRemovingId(confirmModal.targetDeviceId);
      try {
        if (confirmModal.targetDeviceId === -99) {
          try {
            localStorage.removeItem('logtek_native_biometric_enabled');
            localStorage.removeItem('logtek_biometric_token');
            localStorage.removeItem('logtek_biometric_user');
            localStorage.removeItem('logtek_biometric_device_name');
          } catch {}
          setSuccessMsg('Biometric authentication removed from this mobile device.');
        } else {
          const res = await webauthnService.removeDevice(confirmModal.targetDeviceId);
          if (isCapacitorNative()) {
            try {
              localStorage.removeItem('logtek_native_biometric_enabled');
              localStorage.removeItem('logtek_biometric_token');
              localStorage.removeItem('logtek_biometric_user');
              localStorage.removeItem('logtek_biometric_device_name');
            } catch {}
          }
          setSuccessMsg(res.data?.message || 'Registered device removed.');
        }
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        await fetchDevices();
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to remove biometric device.');
      } finally {
        setRemovingId(null);
      }
    }
  };

  const handleLockSettings = () => {
    setIsUnlocked(false);
    setEnteredPassword('');
    setVerifiedPassword('');
    setSuccessMsg('');
    setErrorMsg('');
  };

  const getDeviceIcon = (name: string, transports: string[]) => {
    const n = name.toLowerCase();
    if (n.includes('iphone') || n.includes('android') || n.includes('phone') || transports.includes('internal')) {
      return <Smartphone className="w-5 h-5 text-zinc-900 dark:text-zinc-300" />;
    }
    if (n.includes('macbook') || n.includes('windows') || n.includes('pc') || n.includes('laptop')) {
      return <Laptop className="w-5 h-5 text-zinc-900 dark:text-zinc-300" />;
    }
    return <Key className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
  };

  return (
    <div className="dx-stagger mx-auto max-w-xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={FingerprintIcon} title="Biometrics" subtitle="Sign in and approve payments with your face or fingerprint." />
      {/* Notifications */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-sm flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-medium">{successMsg}</span>
          </div>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-emerald-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-800 dark:text-rose-300 text-sm flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span className="font-medium">{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg('')} className="text-rose-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================
          BIOMETRIC ACCESS & TOGGLE CARD
      ========================================================= */}
      <div className="rounded-3xl p-6 sm:p-7 transition-all">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/80 dark:border-emerald-500/20 shadow-sm shrink-0">
              {supportInfo?.deviceType === 'apple' ? (
                <ScanFace className="w-6 h-6" strokeWidth={1.8} />
              ) : (
                <Fingerprint className="w-6 h-6" strokeWidth={1.8} />
              )}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
                {supportInfo?.deviceType === 'windows' ? 'Windows Hello Access' : 'Biometric Access'}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                {isBiometricOn ? 'Sensor unlock is turned ON' : 'Sensor unlock is turned OFF'}
              </p>
            </div>
          </div>

          {/* The Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isBiometricOn}
            disabled={toggling || (supportInfo ? !supportInfo.supported : false)}
            onClick={() => {
              if (!isUnlocked) {
                setErrorMsg('Please confirm your account password below to unlock biometric settings.');
                const input = document.getElementById('biometric-password-input');
                if (input) input.focus();
              } else {
                handleToggle();
              }
            }}
            className={`relative inline-flex h-8 w-15 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-brand/40 focus:ring-offset-2 disabled:opacity-50 ${
              isBiometricOn ? 'bg-emerald-600' : 'bg-zinc-300 dark:bg-zinc-700'
            }`}
            title={
              !isUnlocked
                ? 'Confirm password below to toggle'
                : isBiometricOn
                ? 'Click to turn OFF'
                : 'Click to turn ON'
            }
          >
            <span className="sr-only">Toggle Biometric Sign-in</span>
            <span
              className={`pointer-events-none flex items-center justify-center h-7 w-7 transform rounded-full bg-white shadow-md ring-0 transition duration-300 ease-in-out ${
                isBiometricOn ? 'translate-x-7 text-emerald-600' : 'translate-x-0 text-zinc-400'
              }`}
            >
              {toggling ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-600" />
              ) : isBiometricOn ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={3} />
              ) : (
                <X className="w-3.5 h-3.5 text-zinc-400" strokeWidth={3} />
              )}
            </span>
          </button>
        </div>
      </div>

      {/* ========================================================
          STEP 1: IN-PAGE PASSWORD VERIFICATION FORM
          (Shown to authenticate user before toggling)
      ========================================================= */}
      {!isUnlocked ? (
        <div className="rounded-3xl p-6 sm:p-8">
          <div className="max-w-md mx-auto space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-zinc-100 dark:bg-white/14 text-zinc-950 dark:text-zinc-300 flex items-center justify-center border border-zinc-200 dark:border-white/30 shadow-sm shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Confirm Account Password
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Enter your password to configure biometric settings.
                </p>
              </div>
            </div>

            <form onSubmit={handleVerifyPassword} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Account Password
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5 text-zinc-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="biometric-password-input"
                    type={showPasswordText ? 'text' : 'password'}
                    required
                    value={enteredPassword}
                    onChange={(e) => setEnteredPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-11 pr-11 py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-brand/40 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordText(!showPasswordText)}
                    className="absolute right-3.5 top-3.5 text-zinc-400 transition cursor-pointer"
                  >
                    {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={verifyingPassword || !enteredPassword}
                className="w-full py-3.5 px-4 rounded-xl dx-accent text-white font-semibold text-sm transition shadow-md shadow-zinc-800/20 dark:shadow-white/7 flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer active:scale-[0.99]"
              >
                {verifyingPassword ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Identity...</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    <span>Unlock Biometric Settings</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* ========================================================
            STEP 2: ENROLLED DEVICES & MANAGEMENT (When Unlocked)
        ========================================================= */
        <div className="space-y-6 animate-fade-in">
          {/* Quick Lock & Status Bar */}
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Settings Unlocked
            </span>
            <button
              type="button"
              onClick={handleLockSettings}
              className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1 transition"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Settings</span>
            </button>
          </div>

          {/* Optional: Add Another Device Accordion */}
          {isBiometricOn && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => setShowAddForm(!showAddForm)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-950 dark:text-zinc-300 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddForm ? 'Cancel' : 'Enroll Another Device'}</span>
              </button>
            </div>
          )}

          {showAddForm && (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-3xl p-5 shadow-sm animate-fade-in">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white mb-1">
                Register Another Device
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                Give this device a label (e.g. Work Laptop, iPad, Phone).
              </p>

              <form onSubmit={handleManualRegister} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  required
                  value={customDeviceName}
                  onChange={(e) => setCustomDeviceName(e.target.value)}
                  placeholder="e.g. Work Laptop, iPad Pro"
                  className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-800/40 dark:focus:ring-brand/24"
                />
                <button
                  type="submit"
                  disabled={toggling}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl dx-accent text-white font-semibold text-sm transition-all shadow-sm active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                >
                  {toggling ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Fingerprint className="w-4 h-4" />}
                  <span>Enroll Device</span>
                </button>
              </form>
            </div>
          )}

          {/* Registered Devices List */}
          <div className="rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                    Authorized Devices
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Devices allowed to sign in with biometrics
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={fetchDevices}
                disabled={loadingDevices}
                className="p-1.5 text-zinc-500 rounded-lg dark:bg-zinc-800 transition cursor-pointer"
                title="Refresh devices"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingDevices ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {devices.length === 0 ? (
              <div className="p-8 text-center text-zinc-500 dark:text-zinc-400 space-y-2">
                <Fingerprint className="w-9 h-9 mx-auto text-zinc-300 dark:text-zinc-600" />
                <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  No devices currently enrolled
                </p>
                <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                  Turn the toggle switch ON above to enroll this device.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {devices.map((device) => (
                  <div
                    key={device.id}
                    className="p-4 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0 border border-zinc-200 dark:border-zinc-700">
                        {getDeviceIcon(device.deviceName, device.transports)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                            {device.deviceName}
                          </p>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 shrink-0">
                            Active
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(device.createdAt).toLocaleDateString()}
                          </span>
                          {device.lastUsedAt && (
                            <span>
                              Used: {new Date(device.lastUsedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePromptRemoveDevice(device.id, device.deviceName)}
                      disabled={removingId === device.id}
                      className="p-2 text-rose-500 rounded-xl transition cursor-pointer"
                      title="Remove device"
                    >
                      {removingId === device.id ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          BOTTOM SHEET CONFIRMATION POPUP (Matching Logout UI)
      ========================================================= */}
      {confirmModal.isOpen && (
        <div
          className="fixed inset-0 z-[100] bg-zinc-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity duration-200"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !toggling && removingId === null) {
              setConfirmModal((prev) => ({ ...prev, isOpen: false }));
            }
          }}
        >
          <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 sm:p-7 relative overflow-hidden shadow-2xl transition-all">
            {/* Subtle top ambient glow */}

            {/* Mobile drag handle */}
            <div className="flex justify-center pb-3 sm:hidden">
              <div className="w-10 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-700" />
            </div>

            {/* Close button */}
            <button
              type="button"
              disabled={toggling || removingId !== null}
              onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
              aria-label="Close modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition cursor-pointer disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Icon badge */}
            <div
              className={`relative mx-auto mb-4 w-14 h-14 rounded-2xl flex items-center justify-center border ${
                confirmModal.mode === 'turn_on'
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-500/20 text-rose-600 dark:text-rose-400'
              }`}
            >
              {confirmModal.mode === 'turn_on' ? (
                supportInfo?.deviceType === 'apple' ? (
                  <ScanFace className="w-6 h-6" />
                ) : (
                  <Fingerprint className="w-6 h-6" />
                )
              ) : confirmModal.mode === 'remove_device' ? (
                <Trash2 className="w-6 h-6" />
              ) : (
                <ShieldAlert className="w-6 h-6" />
              )}
            </div>

            {/* Copy */}
            <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white text-center tracking-tight">
              {confirmModal.mode === 'turn_on'
                ? `Enable ${supportInfo?.biometricLabel?.replace(/^Sign in with /i, '') || 'Biometrics'}?`
                : confirmModal.mode === 'remove_device'
                ? 'Remove Biometric Device?'
                : 'Turn Off Biometrics?'}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 text-center leading-relaxed">
              {confirmModal.mode === 'turn_on'
                ? 'Scan your fingerprint or face using your sensor to activate fast, secure sign-in on this device.'
                : confirmModal.mode === 'remove_device'
                ? `Are you sure you want to remove "${confirmModal.targetDeviceName || 'this device'}"? It will no longer be authorized for biometric sign-in.`
                : 'Are you sure you want to turn OFF biometric sign-in? You will need your account password to sign in next time.'}
            </p>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-3 mt-6">
              <button
                type="button"
                disabled={toggling || removingId !== null}
                onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="py-3 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={toggling || removingId !== null}
                onClick={handleConfirmModalAction}
                className={`py-3 px-4 rounded-xl text-white text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50 ${
                  confirmModal.mode === 'turn_on'
                    ? 'dx-accent shadow-zinc-800/20 dark:shadow-white/7'
                    : 'bg-rose-600 shadow-rose-500/20'
                }`}
              >
                {(toggling || removingId !== null) && (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                )}
                <span>
                  {confirmModal.mode === 'turn_on'
                    ? 'Enable Now'
                    : confirmModal.mode === 'remove_device'
                    ? 'Yes, Remove'
                    : 'Yes, Turn Off'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Biometrics;
