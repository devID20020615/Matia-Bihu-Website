import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { Database, getDatabase } from 'firebase/database';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem('marbs_custom_firebase_config_v1');
    window.localStorage.removeItem('marbs_custom_firebase_config_v2');
    window.localStorage.removeItem('marbs_migration_snapshot_v1');
  } catch {
    // Ignore localStorage cleanup errors
  }
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const configuredDatabaseUrl = String(
  import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    (firebaseConfig as { databaseURL?: string }).databaseURL ||
    ''
).trim();

let rtdbInstance: Database | null = null;
if (
  configuredDatabaseUrl &&
  /^https:\/\/[a-z0-9-]+\.(?:firebasedatabase\.app|firebaseio\.com)\/?$/i.test(configuredDatabaseUrl)
) {
  try {
    rtdbInstance = getDatabase(app, configuredDatabaseUrl);
  } catch {
    rtdbInstance = null;
  }
}

export const rtdb: Database | null = rtdbInstance;
export const HAS_REALTIME_DB = Boolean(rtdbInstance);

// Ensure admin sessions persist across page reloads & browser tabs
if (typeof window !== 'undefined') {
  void setPersistence(auth, browserLocalPersistence).catch(() => {
    // Ignore persistence initialization warnings in restricted iframe contexts
  });
}

export const FIREBASE_PROJECT_INFO = {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  databaseURL: configuredDatabaseUrl,
};

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const msg = error instanceof Error ? error.message : String(error || '');
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'current domain';

  if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
    return `Domain "${hostname}" is not yet listed in Firebase Authorized Domains. Open Firebase Console → project "${firebaseConfig.projectId}" → Authentication → Settings → Authorized domains, and add "${hostname}".`;
  }
  if (code === 'auth/popup-blocked' || msg.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google sign-in popup window. Please allow popups for this site and click "Continue with Google" again.';
  }
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    msg.includes('auth/popup-closed-by-user') ||
    msg.includes('auth/cancelled-popup-request')
  ) {
    return 'Google sign-in window was closed before completing authentication. Click "Continue with Google" to try again.';
  }
  if (code === 'auth/network-request-failed' || msg.includes('auth/network-request-failed')) {
    return 'Network connection error while contacting Google Authentication. Please check your internet connection or ad-blocker settings.';
  }
  if (code === 'auth/operation-not-allowed' || msg.includes('auth/operation-not-allowed')) {
    return `Google Sign-In provider is disabled in Firebase project "${firebaseConfig.projectId}". Enable Google under Firebase Console → Authentication → Sign-in method.`;
  }
  return msg || 'Google sign-in could not be completed. Please try again.';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: boolean | string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface FirebaseDiagnosticResult {
  connected: boolean;
  latencyMs: number;
  projectId: string;
  databaseId: string;
  authDomain: string;
  currentHostname: string;
  errorMessage?: string;
}

export async function runFirebaseDiagnostics(): Promise<FirebaseDiagnosticResult> {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const currentHostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      connected: true,
      latencyMs: Math.max(1, Math.round(end - start)),
      projectId: firebaseConfig.projectId,
      databaseId: firebaseConfig.firestoreDatabaseId,
      authDomain: firebaseConfig.authDomain,
      currentHostname,
    };
  } catch (error) {
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      return {
        connected: false,
        latencyMs: Math.max(1, Math.round(end - start)),
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        authDomain: firebaseConfig.authDomain,
        currentHostname,
        errorMessage: 'Firestore client is offline or unable to reach the server.',
      };
    }
    return {
      connected: true,
      latencyMs: Math.max(1, Math.round(end - start)),
      projectId: firebaseConfig.projectId,
      databaseId: firebaseConfig.firestoreDatabaseId,
      authDomain: firebaseConfig.authDomain,
      currentHostname,
    };
  }
}

export async function testConnection(): Promise<boolean> {
  const res = await runFirebaseDiagnostics();
  if (!res.connected && res.errorMessage) {
    console.error('Please check your Firebase configuration:', res.errorMessage);
  }
  return res.connected;
}

export const BOOTSTRAPPED_OWNER_EMAIL = 'nickdevdsx@gmail.com';
