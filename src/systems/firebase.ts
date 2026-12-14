import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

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
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function hasValidConfig(cfg: typeof firebaseConfig): boolean {
  if (!cfg || typeof cfg !== 'object') return false;
  const projectId = (cfg.projectId ?? '').trim();
  const apiKey = (cfg.apiKey ?? '').trim();
  const appId = (cfg.appId ?? '').trim();
  if (!projectId || !apiKey || !appId) return false;
  if (projectId === 'remixed-project-id' || projectId.includes('placeholder')) return false;
  return true;
}

export const isFirebaseConfigured = hasValidConfig(firebaseConfig);
export const firebaseProjectId = firebaseConfig.projectId || '';
export const firestoreDatabaseId = firebaseConfig.firestoreDatabaseId || '(default)';

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let googleProviderInstance: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  if (typeof window !== 'undefined') {
    try {
      dbInstance = initializeFirestore(
        appInstance,
        { experimentalForceLongPolling: true },
        firebaseConfig.firestoreDatabaseId,
      );
    } catch {
      dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
    }
  } else {
    dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
  }
  authInstance = getAuth(appInstance);
  if (typeof window !== 'undefined') {
    void setPersistence(authInstance, browserLocalPersistence).catch(() => {});
  }
  googleProviderInstance = new GoogleAuthProvider();
  googleProviderInstance.setCustomParameters({ prompt: 'select_account' });
}

export const firebaseApp = appInstance;
export const db = dbInstance;
export const auth = authInstance;
export const googleProvider = googleProviderInstance;

export function isQuotaExceededError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    msg.toLowerCase().includes('quota exceeded') ||
    msg.toLowerCase().includes('resource-exhausted')
  );
}

export function isOfflineError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  const code =
    error && typeof error === 'object' && 'code' in error && typeof (error as { code?: unknown }).code === 'string'
      ? ((error as { code: string }).code || '').toLowerCase()
      : '';
  if (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'network-request-failed' ||
    code === 'aborted' ||
    code.endsWith('/unavailable') ||
    code.endsWith('/network-request-failed')
  ) {
    return true;
  }
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    msg.includes('client is offline') ||
    msg.includes('unavailable') ||
    msg.includes('network-request-failed') ||
    msg.includes('deadline-exceeded') ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror')
  );
}

export async function getDocFresh<T = DocumentData>(
  ref: DocumentReference<T>,
): Promise<DocumentSnapshot<T>> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Failed to get document because the client is offline.');
  }
  return getDocFromServer(ref);
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const currentUser = auth?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<boolean> {
  if (!db || !isFirebaseConfigured) return false;
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission-denied on the probe doc confirms live server reachability
    return true;
  }
}

if (typeof window !== 'undefined' && isFirebaseConfigured) {
  const scheduleProbe = () => {
    window.setTimeout(() => {
      void testFirestoreConnection();
    }, 1500);
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(scheduleProbe, { timeout: 2500 });
  } else {
    scheduleProbe();
  }
}
