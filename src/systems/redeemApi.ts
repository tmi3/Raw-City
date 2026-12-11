import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type { RedeemCodeHistoryEntry } from '../types/game';
import { ensurePlayerProfile, type CloudUserIdentity } from './cloudSave';
import {
  db,
  getDocFresh,
  handleFirestoreError,
  isFirebaseConfigured,
  isOfflineError,
  isQuotaExceededError,
  OperationType,
} from './firebase';

export function normalizeClientRedeemCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export interface RedeemHistoryFetchResult {
  redeemedCodes: string[];
  history: RedeemCodeHistoryEntry[];
}

export interface RedeemSubmitResult {
  ok: boolean;
  entry?: RedeemCodeHistoryEntry;
  redeemedCodes?: string[];
  errorCode?: string;
  messageAr: string;
}

export async function fetchServerRedeemHistory(
  idToken: string,
): Promise<RedeemHistoryFetchResult> {
  const res = await fetch('/api/redeem-codes/history', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  const data = (await res.json().catch(() => ({}))) as {
    redeemedCodes?: string[];
    history?: RedeemCodeHistoryEntry[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'تعذر جلب سجل الأكواد من السيرفر');
  }
  return {
    redeemedCodes: Array.isArray(data.redeemedCodes) ? data.redeemedCodes : [],
    history: Array.isArray(data.history) ? data.history : [],
  };
}

export async function fetchFirestoreRedeemedCodeIds(uid: string): Promise<string[]> {
  if (!db || !isFirebaseConfigured || !uid) return [];
  const path = `players/${uid}/redeemedCodes`;
  try {
    const colRef = collection(db, 'players', uid, 'redeemedCodes');
    const q = query(colRef, limit(50));
    const snap = await getDocs(q);
    const codes: string[] = [];
    snap.forEach((docSnap) => {
      const codeVal = (docSnap.data()?.code as string | undefined) ?? docSnap.id;
      const clean = normalizeClientRedeemCode(codeVal);
      if (clean.length >= 3 && !codes.includes(clean)) {
        codes.push(clean);
      }
    });
    return codes;
  } catch (error) {
    if (isOfflineError(error) || isQuotaExceededError(error)) {
      return [];
    }
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch {
      return [];
    }
    return [];
  }
}

export async function hasFirestoreRedeemReceipt(
  uid: string,
  normalizedCode: string,
): Promise<boolean> {
  if (!db || !isFirebaseConfigured || !uid || !normalizedCode) return false;
  const path = `players/${uid}/redeemedCodes/${normalizedCode}`;
  try {
    const ref = doc(db, 'players', uid, 'redeemedCodes', normalizedCode);
    const snap = await getDocFresh(ref);
    return snap.exists();
  } catch (error) {
    if (isOfflineError(error) || isQuotaExceededError(error)) {
      return false;
    }
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      return false;
    }
    return false;
  }
}

export async function saveFirestoreRedeemReceipt(
  identity: CloudUserIdentity,
  entry: RedeemCodeHistoryEntry,
): Promise<boolean> {
  if (!db || !isFirebaseConfigured || !identity.uid) return false;
  const normalizedCode = normalizeClientRedeemCode(entry.code);
  if (normalizedCode.length < 3 || normalizedCode.length > 32) return false;
  const path = `players/${identity.uid}/redeemedCodes/${normalizedCode}`;
  try {
    await ensurePlayerProfile(identity);
    const receiptRef = doc(db, 'players', identity.uid, 'redeemedCodes', normalizedCode);
    await setDoc(receiptRef, {
      ownerUid: identity.uid,
      code: normalizedCode,
      titleAr: entry.titleAr.slice(0, 160) || normalizedCode,
      summaryAr: entry.summaryAr.slice(0, 240) || normalizedCode,
      redeemedAt: entry.redeemedAt,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    if (isOfflineError(error) || isQuotaExceededError(error)) {
      return false;
    }
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch {
      return false;
    }
    return false;
  }
}

export async function submitRedeemCode(params: {
  identity: CloudUserIdentity | null;
  firebaseUser: User | null | undefined;
  code: string;
  existingRedeemedCodes?: readonly string[];
}): Promise<RedeemSubmitResult> {
  const normalized = normalizeClientRedeemCode(params.code);
  if (normalized.length < 3 || normalized.length > 32) {
    return {
      ok: false,
      errorCode: 'INVALID_FORMAT',
      messageAr: 'صيغة الكود غير صالحة — يرجى إدخال كود صحيح.',
    };
  }

  if (!params.identity || !params.firebaseUser) {
    return {
      ok: false,
      errorCode: 'AUTH_REQUIRED',
      messageAr: 'يلزم تسجيل الدخول بحساب Google أولاً لاستبدال الأكواد وحفظها لحسابك.',
    };
  }

  const localAlreadyUsed = (params.existingRedeemedCodes ?? []).some(
    (c) => normalizeClientRedeemCode(c) === normalized,
  );
  if (localAlreadyUsed) {
    return {
      ok: false,
      errorCode: 'ALREADY_REDEEMED',
      messageAr: 'لقد قمت باستخدام هذا الكود مسبقاً على حسابك ولا يمكن استبداله مرتين.',
    };
  }

  // Check Firestore per-account receipt if configured (protects across server restarts)
  const cloudAlreadyUsed = await hasFirestoreRedeemReceipt(params.identity.uid, normalized);
  if (cloudAlreadyUsed) {
    return {
      ok: false,
      errorCode: 'ALREADY_REDEEMED',
      messageAr: 'هذا الكود مستخدم مسبقاً على حسابك السحابي.',
    };
  }

  let idToken: string;
  try {
    idToken = await params.firebaseUser.getIdToken();
  } catch {
    return {
      ok: false,
      errorCode: 'TOKEN_ERROR',
      messageAr: 'تعذر التحقق من جلسة حسابك — أعد تسجيل الدخول وحاول مجدداً.',
    };
  }

  const res = await fetch('/api/redeem-code', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ code: normalized }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    entry?: RedeemCodeHistoryEntry;
    redeemedCodes?: string[];
    errorCode?: string;
    error?: string;
    messageAr?: string;
  };

  if (!res.ok || !payload.ok || !payload.entry) {
    return {
      ok: false,
      errorCode: payload.errorCode || 'REDEEM_FAILED',
      messageAr:
        payload.error ||
        payload.messageAr ||
        'تعذر استبدال الكود — تأكد من صحة الكود وحاول مرة أخرى.',
    };
  }

  // Write immutable per-account Firestore receipt (best-effort; never blocks already verified reward)
  void saveFirestoreRedeemReceipt(params.identity, payload.entry);

  return {
    ok: true,
    entry: payload.entry,
    redeemedCodes: payload.redeemedCodes,
    messageAr:
      payload.messageAr ||
      `تم استبدال الكود ${payload.entry.code} بنجاح: ${payload.entry.summaryAr}`,
  };
}
