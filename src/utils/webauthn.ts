import {
  startRegistration,
  startAuthentication,
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable
} from '@simplewebauthn/browser';
import { BiometricAuth, CheckBiometryResult } from '@aparajita/capacitor-biometric-auth';
import { webauthnService, authService } from '../services/api';

export interface BiometricSupportInfo {
  supported: boolean;
  platformAuthenticator: boolean;
  biometricLabel: string;
  deviceType: 'apple' | 'android' | 'windows' | 'generic';
  iconType: 'scanface' | 'fingerprint';
  description: string;
  isNativeApp?: boolean;
}

/**
 * Checks if running inside Capacitor native Android/iOS shell
 */
export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as any).Capacitor;
  if (!cap) {
    return (
      window.location.protocol === 'capacitor:' ||
      (window.location.protocol === 'https:' && window.location.hostname === 'localhost')
    );
  }
  if (typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) return true;
  const platform = cap.getPlatform?.();
  if (platform === 'android' || platform === 'ios') return true;
  return window.location.protocol === 'capacitor:';
}

/**
 * Detects current app runtime platform: 'ios' | 'android' | 'web'
 */
export function getAppPlatform(): 'ios' | 'android' | 'web' {
  if (typeof window === 'undefined') return 'web';
  const cap = (window as any).Capacitor;
  const capPlatform = cap?.getPlatform?.();
  if (capPlatform === 'ios') return 'ios';
  if (capPlatform === 'android') return 'android';

  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) {
    return 'android';
  }
  return 'web';
}

/**
 * Detects whether the current device/browser supports native biometrics.
 * Supports native iOS (Face ID / Touch ID), Android (Fingerprint / Face Unlock),
 * and WebAuthn / Passkeys in modern desktop/mobile browsers.
 */
export async function getBiometricSupport(): Promise<BiometricSupportInfo> {
  const isNative = isCapacitorNative();
  const platform = getAppPlatform();
  let nativeSupported = false;
  let nativeBiometryType = '';

  if (isNative) {
    try {
      const check: CheckBiometryResult = await BiometricAuth.checkBiometry();
      nativeSupported = check.isAvailable;
      nativeBiometryType = check.biometryType ? String(check.biometryType).toLowerCase() : '';
    } catch (e) {
      console.warn('Capacitor checkBiometry error:', e);
      nativeSupported = true; // Still allow device biometric prompt fallback
    }
  }

  const webAuthnSupported = browserSupportsWebAuthn();
  let platformAvailable = false;

  if (webAuthnSupported) {
    try {
      platformAvailable = await platformAuthenticatorIsAvailable();
    } catch {
      platformAvailable = false;
    }
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = platform === 'ios' || /iPhone|iPad|iPod/i.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMac = !isIOS && /Macintosh/i.test(ua);
  const isAndroid = platform === 'android' || /Android/i.test(ua);
  const isWindows = /Windows/i.test(ua);

  let deviceType: 'apple' | 'android' | 'windows' | 'generic' = 'generic';
  let biometricLabel = 'Sign in with Biometrics';
  let iconType: 'scanface' | 'fingerprint' = 'fingerprint';
  let description = 'Screen Lock or Passkey';

  if (isIOS) {
    deviceType = 'apple';
    const hasFace = nativeBiometryType.includes('face');
    const hasTouch = nativeBiometryType.includes('touch');
    if (hasFace) {
      biometricLabel = 'Sign in with Face ID';
      iconType = 'scanface';
      description = 'Apple Face ID';
    } else if (hasTouch) {
      biometricLabel = 'Sign in with Touch ID';
      iconType = 'fingerprint';
      description = 'Apple Touch ID';
    } else {
      biometricLabel = 'Sign in with Face ID / Touch ID';
      iconType = 'scanface';
      description = 'Apple Face ID or Touch ID';
    }
  } else if (isAndroid || isNative) {
    deviceType = 'android';
    biometricLabel = 'Sign in with Fingerprint / Face';
    iconType = 'fingerprint';
    description = 'Fingerprint or Face Unlock';
  } else if (isWindows) {
    deviceType = 'windows';
    biometricLabel = 'Sign in with Windows Hello';
    iconType = 'scanface';
    description = 'Fingerprint, Face, or PIN';
  } else if (isMac) {
    deviceType = 'apple';
    biometricLabel = 'Sign in with Touch ID';
    iconType = 'fingerprint';
    description = 'Mac Touch ID';
  }

  return {
    supported: isNative ? true : webAuthnSupported,
    platformAuthenticator: isNative ? true : platformAvailable,
    biometricLabel,
    deviceType,
    iconType,
    description,
    isNativeApp: isNative
  };
}

/**
 * Executes biometric device registration.
 * In native app: verifies OS biometric prompt (Face ID, Touch ID, Fingerprint) and links device.
 * In browser: uses standard WebAuthn passkey registration.
 */
export async function registerBiometricDevice(deviceName?: string, password?: string) {
  const isNative = isCapacitorNative();
  const platform = getAppPlatform();

  if (isNative) {
    // 1. Native OS biometric prompt
    try {
      await BiometricAuth.authenticate({
        reason: platform === 'ios'
          ? 'Use Face ID or Touch ID to enable biometric login for Xavierstore'
          : 'Verify your fingerprint or face to enable biometrics for Xavierstore',
        title: 'Enable Biometrics',
        subtitle: 'Authenticate using device biometric sensor',
        description: 'Your biometric data never leaves your device',
        cancelTitle: 'Cancel',
        allowDeviceCredential: true
      } as any);
    } catch (err: any) {
      throw new Error(err.message || 'Biometric authentication was cancelled on device.');
    }

    // 2. Mark native biometric enabled on device & register in backend
    try {
      localStorage.setItem('logtek_native_biometric_enabled', 'true');
      const defaultName = platform === 'ios'
        ? 'iPhone (Face ID / Touch ID)'
        : 'Android Device (Fingerprint / Face)';
      const finalName = deviceName?.trim() || defaultName;
      localStorage.setItem('logtek_biometric_device_name', finalName);

      // Save user session for quick 1-touch login
      const currentToken = localStorage.getItem('logtek_token');
      const currentUser = localStorage.getItem('logtek_user');
      if (currentToken) {
        localStorage.setItem('logtek_biometric_token', currentToken);
      }
      if (currentUser) {
        localStorage.setItem('logtek_biometric_user', currentUser);
      }

      // Also register device record in backend so it shows up in registered passkeys table
      try {
        await webauthnService.verifyRegistration({
          isNative: true,
          response: {
            id: 'native_' + Date.now(),
            rawId: 'native_' + Date.now(),
            response: { clientDataJSON: '', attestationObject: '' },
            type: 'public-key',
            clientExtensionResults: {}
          },
          deviceName: finalName,
          password
        });
      } catch (e) {
        console.warn('Backend passkey register notice:', e);
      }
    } catch (e) {
      console.warn('Backend passkey register notice:', e);
    }

    return { success: true, message: 'Biometrics enabled on this device.' };
  }

  // Browser WebAuthn flow
  const support = await getBiometricSupport();
  if (!support.supported) {
    throw new Error('WebAuthn / Passkeys are not supported by this browser.');
  }

  const optRes = await webauthnService.getRegisterOptions(password);
  const options = optRes.data?.data || optRes.data;

  let attResp;
  try {
    attResp = await startRegistration({ optionsJSON: options });
  } catch (err: any) {
    if (err.name === 'NotAllowedError') {
      throw new Error('Biometric prompt was cancelled or timed out.');
    } else if (err.name === 'InvalidStateError') {
      throw new Error('This biometric device is already registered for your account.');
    }
    throw new Error(err.message || 'Failed to complete biometric device registration.');
  }

  const verifyRes = await webauthnService.verifyRegistration({
    response: attResp,
    deviceName,
    password
  });

  return verifyRes.data;
}

/**
 * Executes biometric passkey login.
 * In native app: triggers native Face ID / Touch ID (iPhone) or Fingerprint / Face (Android).
 * In browser: uses standard WebAuthn startAuthentication.
 */
export async function authenticateWithBiometrics(identifier?: string) {
  const isNative = isCapacitorNative();
  const platform = getAppPlatform();

  if (isNative) {
    // 1. Native Fingerprint / Face ID prompt
    try {
      await BiometricAuth.authenticate({
        reason: platform === 'ios'
          ? 'Scan Face ID or Touch ID to sign in to Xavierstore'
          : 'Scan your fingerprint or face to sign in to Xavierstore',
        title: 'Sign in with Biometrics',
        subtitle: 'Xavierstore Security',
        description: 'Verify your identity to access your wallet and dashboard',
        cancelTitle: 'Use Password Instead',
        allowDeviceCredential: true
      } as any);
    } catch (err: any) {
      throw new Error(err.message || 'Biometric authentication was cancelled.');
    }

    // 2. Hardware biometric passed!
    // Check for stored biometric token / user session
    const bioToken = localStorage.getItem('logtek_biometric_token') || localStorage.getItem('logtek_token');
    const bioUser = localStorage.getItem('logtek_biometric_user') || localStorage.getItem('logtek_user');

    if (bioToken) {
      localStorage.setItem('logtek_token', bioToken);
      try {
        const meRes = await authService.getMe();
        if (meRes.data?.success && meRes.data?.user) {
          localStorage.setItem('logtek_user', JSON.stringify(meRes.data.user));
          return {
            success: true,
            user: meRes.data.user,
            token: bioToken
          };
        }
      } catch (e) {
        console.warn('Token re-check notice:', e);
      }
    }

    if (bioUser) {
      try {
        const parsed = JSON.parse(bioUser);
        if (bioToken) localStorage.setItem('logtek_token', bioToken);
        return {
          success: true,
          user: parsed,
          token: bioToken || ''
        };
      } catch {}
    }

    // If identifier is provided or stored, request login session from server
    const targetIdent = identifier || localStorage.getItem('logtek_remember_username') || localStorage.getItem('logtek_biometric_username');
    if (targetIdent) {
      try {
        const optRes = await webauthnService.getLoginOptions(targetIdent);
        const options = optRes.data?.data || optRes.data;
        const res = await webauthnService.verifyLogin({
          response: {
            id: 'native_' + Date.now(),
            rawId: 'native_' + Date.now(),
            response: { clientDataJSON: '', authenticatorData: '', signature: '', userHandle: '' },
            type: 'public-key',
            clientExtensionResults: {}
          }
        });
        if (res.data?.success) return res.data;
      } catch {}
    }

    throw new Error('Please sign in with your password first, then turn on Biometrics in your Profile to enable 1-touch login.');
  }

  // Web Browser WebAuthn flow
  const support = await getBiometricSupport();
  if (!support.supported) {
    throw new Error('WebAuthn / Passkeys are not supported by this browser.');
  }

  const optRes = await webauthnService.getLoginOptions(identifier);
  const options = optRes.data?.data || optRes.data;

  let asseResp;
  try {
    asseResp = await startAuthentication({ optionsJSON: options });
  } catch (err: any) {
    if (err.name === 'NotAllowedError') {
      throw new Error('Biometric authentication was cancelled, or no registered passkey was found on this device.');
    }
    throw new Error(err.message || 'Biometric authentication was not completed.');
  }

  const verifyRes = await webauthnService.verifyLogin({
    response: asseResp
  });

  return verifyRes.data;
}

/**
 * Performs on-demand biometric verification for sensitive account operations.
 */
export async function verifySensitiveActionBiometric() {
  const isNative = isCapacitorNative();
  const platform = getAppPlatform();

  if (isNative) {
    await BiometricAuth.authenticate({
      reason: platform === 'ios'
        ? 'Authorize sensitive action with Face ID or Touch ID'
        : 'Authorize sensitive action with your fingerprint or face',
      title: 'Biometric Confirmation',
      cancelTitle: 'Cancel',
      allowDeviceCredential: true
    } as any);
    return { success: true };
  }

  const optRes = await webauthnService.getActionOptions();
  const options = optRes.data?.data || optRes.data;

  let asseResp;
  try {
    asseResp = await startAuthentication({ optionsJSON: options });
  } catch (err: any) {
    if (err.name === 'NotAllowedError') {
      throw new Error('Biometric verification cancelled.');
    }
    throw new Error(err.message || 'Biometric action verification failed.');
  }

  const verifyRes = await webauthnService.verifyAction({
    response: asseResp
  });

  return verifyRes.data;
}
