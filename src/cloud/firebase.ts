import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import type { FirestoreErrorInfo, FirestoreOperationType } from './types';

export interface FirebaseAppletConfig {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  measurementId?: string;
  firestoreDatabaseId?: string;
}

// Optional compile-time discovery: compiles cleanly even when
// firebase-applet-config.json has not been provisioned yet.
const configModules = import.meta.glob<FirebaseAppletConfig>(
  '/firebase-applet-config.json',
  { eager: true, import: 'default' },
);

const rawConfig = Object.values(configModules)[0] ?? null;

function isValidConfig(cfg: unknown): cfg is FirebaseAppletConfig {
  if (!cfg || typeof cfg !== 'object') return false;
  const candidate = cfg as Record<string, unknown>;
  return (
    typeof candidate.apiKey === 'string' &&
    candidate.apiKey.length > 0 &&
    typeof candidate.projectId === 'string' &&
    candidate.projectId.length > 0 &&
    typeof candidate.appId === 'string' &&
    candidate.appId.length > 0
  );
}

export const firebaseConfig: FirebaseAppletConfig | null = isValidConfig(rawConfig)
  ? rawConfig
  : null;

export const isFirebaseConfigured = firebaseConfig !== null;

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (firebaseConfig) {
  appInstance = getApps().length > 0 ? getApps()[0]! : initializeApp(firebaseConfig);
  authInstance = getAuth(appInstance);
  dbInstance = firebaseConfig.firestoreDatabaseId
    ? getFirestore(appInstance, firebaseConfig.firestoreDatabaseId)
    : getFirestore(appInstance);
}

export const app: FirebaseApp | null = appInstance;
export const auth: Auth | null = authInstance;
export const db: Firestore | null = dbInstance;

export function getStandaloneAuthUrl(): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export function isEmbeddedWebview(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export interface AuthActionResult {
  user: User | null;
  redirectedToLocalhost?: boolean;
  needsStandaloneLink?: boolean;
  standaloneUrl?: string;
  errorCode?: string;
  errorMessage?: string;
}

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/unauthorized-domain',
]);

export async function signInWithGoogle(): Promise<AuthActionResult> {
  if (!auth) {
    return {
      user: null,
      errorCode: 'cloud/unconfigured',
      errorMessage: 'Cloud sign-in is not available in this build yet.',
    };
  }

  if (typeof window !== 'undefined') {
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return { user: null, redirectedToLocalhost: true };
    }
  }

  const standalone = getStandaloneAuthUrl();

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);
    return { user: credential.user };
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
        ? err.code
        : 'auth/unknown';
    const message = err instanceof Error ? err.message : String(err);
    const needsLink = POPUP_FALLBACK_CODES.has(code) || isEmbeddedWebview();
    return {
      user: null,
      needsStandaloneLink: needsLink,
      standaloneUrl: standalone,
      errorCode: code,
      errorMessage: message,
    };
  }
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await firebaseSignOut(auth);
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export function handleFirestoreError(
  error: unknown,
  operationType: FirestoreOperationType,
  path: string | null,
): never {
  const u = auth?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          displayName: p.displayName ?? null,
          email: null,
        })) ?? [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
