import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import {
  Auth,
  GoogleAuthProvider,
  UserCredential,
  browserPopupRedirectResolver,
  getRedirectResult,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export function isCapacitorNativePlatform(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window !== 'undefined' && window.location?.protocol === 'capacitor:') {
    return true;
  }
  return false;
}

let nativeInitPromise: Promise<void> | null = null;

async function ensureNativeSocialLoginInitialized(): Promise<void> {
  if (!nativeInitPromise) {
    const webClientId = firebaseConfig.oAuthClientId;
    if (!webClientId) {
      throw new Error('Missing Google Web Client ID in firebase-applet-config.json.');
    }
    nativeInitPromise = SocialLogin.initialize({
      google: {
        webClientId,
        mode: 'online',
        skipAuthOnlyAuthorizationAfterSignIn: true,
      },
    }).catch((err) => {
      nativeInitPromise = null;
      throw err;
    });
  }
  await nativeInitPromise;
}

/**
 * Signs in with Google across both native Capacitor APKs (via Android Credential
 * Manager / @capgo/capacitor-social-login + Firebase signInWithCredential) and
 * desktop/mobile web browsers (popup primary with top-level redirect fallback).
 */
export async function signInWithGoogleSmart(
  auth: Auth,
  provider: GoogleAuthProvider
): Promise<UserCredential | null> {
  if (isCapacitorNativePlatform()) {
    if (!Capacitor.isPluginAvailable('SocialLogin')) {
      throw new Error(
        'Native Google Sign-In requires the updated APK build. Rebuild the APK or use Copy/Paste Save Code.'
      );
    }
    await ensureNativeSocialLoginInitialized();
    const response = await SocialLogin.login({
      provider: 'google',
      options: {},
    });
    const googleResult = response?.result as {
      idToken?: string | null;
      accessToken?: { token?: string | null } | string | null;
    } | null;
    const idToken = googleResult?.idToken ?? null;
    const rawAccess = googleResult?.accessToken;
    const accessToken =
      typeof rawAccess === 'string'
        ? rawAccess
        : rawAccess && typeof rawAccess === 'object'
        ? rawAccess.token ?? null
        : null;

    if (!idToken) {
      throw new Error('Google Sign-In did not return an ID token.');
    }
    const credential = GoogleAuthProvider.credential(idToken, accessToken || undefined);
    return signInWithCredential(auth, credential);
  }

  try {
    return await signInWithPopup(auth, provider, browserPopupRedirectResolver);
  } catch (err) {
    const code = (err as { code?: string })?.code;
    const isTopLevelWindow =
      typeof window !== 'undefined' && window.self === window.top;
    if (
      isTopLevelWindow &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment')
    ) {
      await signInWithRedirect(auth, provider, browserPopupRedirectResolver);
      return null;
    }
    throw err;
  }
}

export async function completeRedirectSignIn(auth: Auth): Promise<void> {
  if (isCapacitorNativePlatform()) return;
  try {
    await getRedirectResult(auth, browserPopupRedirectResolver);
  } catch {
    // Ignore benign startup redirect checks when no redirect flow is active
  }
}

export async function signOutNativeGoogleIfPresent(): Promise<void> {
  if (!isCapacitorNativePlatform() || !Capacitor.isPluginAvailable('SocialLogin')) return;
  try {
    await SocialLogin.logout({ provider: 'google' });
  } catch {
    // Ignore native logout errors if user wasn't signed in natively
  }
}

export function formatGoogleAuthError(err: unknown): string | null {
  const code = (err as { code?: string })?.code || '';
  const message = err instanceof Error ? err.message : String(err || '');
  const lower = message.toLowerCase();

  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    lower.includes('cancel') ||
    lower.includes('user dismissed')
  ) {
    return null;
  }

  if (code === 'auth/unauthorized-domain') {
    return 'This URL domain is not authorized yet in Firebase Console → Authentication → Authorized domains.';
  }

  if (code === 'auth/popup-blocked') {
    return 'Sign-in pop-up was blocked by your browser. Allow pop-ups and try again.';
  }

  if (
    isCapacitorNativePlatform() &&
    (lower.includes('developer_error') ||
      lower.includes('10:') ||
      lower.includes('no credentials') ||
      lower.includes('sha-1') ||
      lower.includes('reauth'))
  ) {
    return 'Android sign-in needs package com.thepass.game + your keystore SHA-1 added in Firebase Console.';
  }

  return message || 'Google sign-in failed.';
}
