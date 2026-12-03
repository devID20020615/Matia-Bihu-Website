import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import appletFirebaseConfig from '../firebase-applet-config.json';

export interface ResolvedFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
  firestoreDatabaseId: string;
  source: 'vercel_env' | 'browser_override' | 'aistudio_default';
}

export const CUSTOM_FIREBASE_STORAGE_KEY = 'marbs_custom_firebase_config_v1';

function readBrowserConfigOverride(): Partial<ResolvedFirebaseConfig> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CUSTOM_FIREBASE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ResolvedFirebaseConfig>;
    if (parsed && typeof parsed.apiKey === 'string' && parsed.apiKey.trim() && typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
      return parsed;
    }
  } catch {
    // Ignore malformed localStorage entries
  }
  return null;
}

function resolveFirebaseConfig(): ResolvedFirebaseConfig {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  const envApiKey = (env.VITE_FIREBASE_API_KEY || '').trim();
  const envProjectId = (env.VITE_FIREBASE_PROJECT_ID || '').trim();

  if (envApiKey && envProjectId) {
    return {
      apiKey: envApiKey,
      authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN || `${envProjectId}.firebaseapp.com`).trim(),
      projectId: envProjectId,
      storageBucket: (env.VITE_FIREBASE_STORAGE_BUCKET || `${envProjectId}.firebasestorage.app`).trim(),
      messagingSenderId: (env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
      appId: (env.VITE_FIREBASE_APP_ID || '').trim(),
      measurementId: (env.VITE_FIREBASE_MEASUREMENT_ID || '').trim(),
      firestoreDatabaseId: (env.VITE_FIREBASE_DATABASE_ID || '(default)').trim(),
      source: 'vercel_env',
    };
  }

  const browserOverride = readBrowserConfigOverride();
  if (browserOverride && browserOverride.apiKey && browserOverride.projectId) {
    const pid = browserOverride.projectId.trim();
    return {
      apiKey: browserOverride.apiKey.trim(),
      authDomain: (browserOverride.authDomain || `${pid}.firebaseapp.com`).trim(),
      projectId: pid,
      storageBucket: (browserOverride.storageBucket || `${pid}.firebasestorage.app`).trim(),
      messagingSenderId: (browserOverride.messagingSenderId || '').trim(),
      appId: (browserOverride.appId || '').trim(),
      measurementId: (browserOverride.measurementId || '').trim(),
      firestoreDatabaseId: (browserOverride.firestoreDatabaseId || '(default)').trim(),
      source: 'browser_override',
    };
  }

  return {
    apiKey: appletFirebaseConfig.apiKey,
    authDomain: appletFirebaseConfig.authDomain,
    projectId: appletFirebaseConfig.projectId,
    storageBucket: appletFirebaseConfig.storageBucket,
    messagingSenderId: appletFirebaseConfig.messagingSenderId,
    appId: appletFirebaseConfig.appId,
    measurementId: appletFirebaseConfig.measurementId || '',
    firestoreDatabaseId: appletFirebaseConfig.firestoreDatabaseId || '(default)',
    source: 'aistudio_default',
  };
}

export const activeFirebaseConfig: ResolvedFirebaseConfig = resolveFirebaseConfig();

const app = initializeApp({
  apiKey: activeFirebaseConfig.apiKey,
  authDomain: activeFirebaseConfig.authDomain,
  projectId: activeFirebaseConfig.projectId,
  storageBucket: activeFirebaseConfig.storageBucket,
  messagingSenderId: activeFirebaseConfig.messagingSenderId,
  appId: activeFirebaseConfig.appId,
  measurementId: activeFirebaseConfig.measurementId,
});

export const db =
  !activeFirebaseConfig.firestoreDatabaseId || activeFirebaseConfig.firestoreDatabaseId === '(default)'
    ? getFirestore(app)
    : getFirestore(app, activeFirebaseConfig.firestoreDatabaseId);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export const BOOTSTRAPPED_OWNER_EMAIL = 'nickdevdsx@gmail.com';
