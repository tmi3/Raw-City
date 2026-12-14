import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type FieldValue,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  isOfflineError,
  isQuotaExceededError,
  OperationType,
} from './firebase';

export const OWNER_EMAIL = 'haifaamohamed862@gmail.com';
export const OWNER_AUTO_SYNC_CATEGORIES = [
  'sword',
  'hoodie',
  'crown',
  'shirt',
  'pants',
  'shoes',
  'food',
  'material',
  'other',
] as const;

const VALID_OWNER_UID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function clampUtf8String(
  raw: string | null | undefined,
  maxBytes: number,
  fallback = '',
): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return fallback;
  if (typeof TextEncoder === 'undefined') {
    return trimmed.slice(0, maxBytes) || fallback;
  }
  const encoder = new TextEncoder();
  let result = '';
  let byteCount = 0;
  for (const ch of trimmed) {
    const chBytes = encoder.encode(ch).length;
    if (byteCount + chBytes > maxBytes) break;
    result += ch;
    byteCount += chBytes;
  }
  return result.trim() || fallback;
}

export interface OwnerAdminPermissions {
  canEditCity: boolean;
  canEditBuildingsAndShops: boolean;
  canEditNpcsAndEnemies: boolean;
  canEditQuestsAndAssets: boolean;
  canTestPlay: boolean;
  canSubmitProposals: boolean;
  canSyncGithub: boolean;
  canManageDevelopers: boolean;
  canManageAccessCodes: boolean;
  canPublishMaps: boolean;
  canUseOwnerAdminTools: boolean;
}

export const OWNER_FULL_PERMISSIONS: OwnerAdminPermissions = {
  canEditCity: true,
  canEditBuildingsAndShops: true,
  canEditNpcsAndEnemies: true,
  canEditQuestsAndAssets: true,
  canTestPlay: true,
  canSubmitProposals: true,
  canSyncGithub: true,
  canManageDevelopers: true,
  canManageAccessCodes: true,
  canPublishMaps: true,
  canUseOwnerAdminTools: true,
};

export const PLAYER_DEFAULT_PERMISSIONS: OwnerAdminPermissions = {
  canEditCity: false,
  canEditBuildingsAndShops: false,
  canEditNpcsAndEnemies: false,
  canEditQuestsAndAssets: false,
  canTestPlay: false,
  canSubmitProposals: false,
  canSyncGithub: false,
  canManageDevelopers: false,
  canManageAccessCodes: false,
  canPublishMaps: false,
  canUseOwnerAdminTools: false,
};

export interface VerifiedOwnerIdentityLike {
  uid?: string | null;
  email?: string | null;
  emailVerified?: boolean | null;
  isAnonymous?: boolean | null;
  providerId?: string | null;
  googleVerifiedEmail?: string | null;
  authSource?: 'firebase' | 'server_oauth';
  isVerifiedOwner?: boolean;
}

/**
 * Verifies the live Firebase Auth User directly from Google Auth + verified OWNER email.
 * Never trusts unverified emails, anonymous users, or client-mutable flags.
 */
export function isVerifiedFirebaseOwner(user: User | null | undefined): boolean {
  if (!user) return false;
  if (user.isAnonymous) return false;
  if (typeof user.uid !== 'string' || !VALID_OWNER_UID_PATTERN.test(user.uid)) return false;
  if (!user.emailVerified) return false;
  const normalizedEmail = (user.email ?? '').trim().toLowerCase();
  if (normalizedEmail !== OWNER_EMAIL) return false;

  const hasVerifiedGoogleProvider = Array.isArray(user.providerData)
    ? user.providerData.some(
        (provider) =>
          provider.providerId === 'google.com' &&
          (provider.email ?? '').trim().toLowerCase() === OWNER_EMAIL,
      )
    : false;

  return hasVerifiedGoogleProvider;
}

/**
 * Verifies an immutable CloudUserIdentity derived from Firebase Auth onAuthStateChanged
 * or from the server's cryptographically verified Google OAuth session endpoint.
 */
export function isVerifiedCloudOwnerIdentity(
  identity: VerifiedOwnerIdentityLike | null | undefined,
): boolean {
  if (!identity) return false;
  if (identity.isAnonymous) return false;
  if (typeof identity.uid !== 'string' || !VALID_OWNER_UID_PATTERN.test(identity.uid)) return false;
  if (!identity.emailVerified) return false;
  if (identity.providerId !== 'google.com') return false;
  const email = (identity.email ?? '').trim().toLowerCase();
  const providerEmail = (identity.googleVerifiedEmail ?? '').trim().toLowerCase();
  return email === OWNER_EMAIL && providerEmail === OWNER_EMAIL;
}

/**
 * Runtime guard for active owner sessions supporting both Firebase Auth and
 * server-verified Google OAuth sessions (never trusting unverified/anonymous users).
 */
export function isVerifiedActiveOwnerIdentity(
  identity: VerifiedOwnerIdentityLike | null | undefined,
): boolean {
  if (!identity || !identity.isVerifiedOwner || !isVerifiedCloudOwnerIdentity(identity)) {
    return false;
  }
  if (identity.authSource === 'server_oauth') {
    return true;
  }
  return Boolean(auth?.currentUser?.uid === identity.uid && isVerifiedFirebaseOwner(auth?.currentUser));
}

export interface AdminOwnerDocPayload {
  ownerUid: string;
  email: string;
  displayName: string;
  role: 'OWNER';
  isOwner: true;
  unlimitedCoins: true;
  autoSyncCatalogCategories: string[];
  permissions: OwnerAdminPermissions;
  syncedItemIds: string[];
  catalogItemCount: number;
  verifiedAt: number;
  createdAt: FieldValue;
  updatedAt: FieldValue;
}

export function buildAdminOwnerCreatePayload(
  uid: string,
  displayName: string,
  syncedItemIds: string[],
  verifiedAt: number,
  createdAt: FieldValue = serverTimestamp(),
  updatedAt: FieldValue = serverTimestamp(),
): AdminOwnerDocPayload {
  const cleanIds = Array.from(
    new Set(
      syncedItemIds.filter(
        (id): id is string => typeof id === 'string' && id.length >= 1 && id.length <= 128,
      ),
    ),
  ).slice(0, 250);
  return {
    ownerUid: uid,
    email: OWNER_EMAIL,
    displayName: clampUtf8String(displayName, 80, 'KIRO CITY OWNER'),
    role: 'OWNER',
    isOwner: true,
    unlimitedCoins: true,
    autoSyncCatalogCategories: [...OWNER_AUTO_SYNC_CATEGORIES],
    permissions: { ...OWNER_FULL_PERMISSIONS },
    syncedItemIds: cleanIds,
    catalogItemCount: cleanIds.length,
    verifiedAt: Math.max(0, Math.trunc(verifiedAt)),
    createdAt,
    updatedAt,
  };
}

let adminSyncInFlight: Promise<boolean> | null = null;

/**
 * Persists OWNER role, complete admin permissions, and auto-synced sword/hoodie catalog IDs
 * permanently inside /admins/{uid} in Firestore.
 * Serialized so concurrent sign-in / catalog callbacks never race on setDoc vs updateDoc.
 */
export async function syncOwnerAdminDocInFirestore(
  user: User | null | undefined,
  syncedCatalogItemIds: string[],
): Promise<boolean> {
  if (!db || !isFirebaseConfigured || !isVerifiedFirebaseOwner(user) || !user) {
    return false;
  }

  if (adminSyncInFlight) {
    try {
      await adminSyncInFlight;
    } catch {
      // Allow subsequent sync attempt to proceed cleanly
    }
  }

  const run = (async (): Promise<boolean> => {
    const adminPath = `admins/${user.uid}`;
    const adminRef = doc(db, 'admins', user.uid);

    const cleanIds = Array.from(
      new Set(
        syncedCatalogItemIds.filter(
          (id): id is string => typeof id === 'string' && id.length >= 1 && id.length <= 128,
        ),
      ),
    ).slice(0, 250);
    const displayName = clampUtf8String(user.displayName, 80, 'KIRO CITY OWNER');

    let snap;
    try {
      snap = await getDoc(adminRef);
    } catch (error) {
      if (isOfflineError(error) || isQuotaExceededError(error)) {
        return false;
      }
      handleFirestoreError(error, OperationType.GET, adminPath);
    }

    if (!snap.exists()) {
      try {
        await setDoc(
          adminRef,
          buildAdminOwnerCreatePayload(user.uid, displayName, cleanIds, Date.now()),
        );
        return true;
      } catch (error) {
        if (isOfflineError(error) || isQuotaExceededError(error)) {
          return false;
        }
        // Recover cleanly if a concurrent session just created /admins/{uid}
        try {
          const retrySnap = await getDoc(adminRef);
          if (retrySnap.exists()) {
            await updateDoc(adminRef, {
              displayName,
              isOwner: true,
              unlimitedCoins: true,
              autoSyncCatalogCategories: [...OWNER_AUTO_SYNC_CATEGORIES],
              permissions: { ...OWNER_FULL_PERMISSIONS },
              syncedItemIds: cleanIds,
              catalogItemCount: cleanIds.length,
              updatedAt: serverTimestamp(),
            });
            return true;
          }
        } catch {
          // Fall through to structured permission error reporting
        }
        handleFirestoreError(error, OperationType.CREATE, adminPath);
      }
    }

    try {
      await updateDoc(adminRef, {
        displayName,
        isOwner: true,
        unlimitedCoins: true,
        autoSyncCatalogCategories: [...OWNER_AUTO_SYNC_CATEGORIES],
        permissions: { ...OWNER_FULL_PERMISSIONS },
        syncedItemIds: cleanIds,
        catalogItemCount: cleanIds.length,
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch (error) {
      if (isOfflineError(error) || isQuotaExceededError(error)) {
        return false;
      }
      handleFirestoreError(error, OperationType.UPDATE, adminPath);
    }
  })();

  adminSyncInFlight = run;
  try {
    return await run;
  } finally {
    if (adminSyncInFlight === run) {
      adminSyncInFlight = null;
    }
  }
}

export async function getVerifiedOwnerFirebaseIdToken(): Promise<string | null> {
  const currentUser = auth?.currentUser ?? null;
  if (!isVerifiedFirebaseOwner(currentUser) || !currentUser) {
    return null;
  }
  try {
    return await currentUser.getIdToken();
  } catch {
    return null;
  }
}
