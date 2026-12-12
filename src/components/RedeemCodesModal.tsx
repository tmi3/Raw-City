import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Cloud,
  Gift,
  Loader2,
  LogIn,
  Sparkles,
  X,
} from 'lucide-react';
import type { CloudUserIdentity } from '../systems/cloudSave';
import { normalizeClientRedeemCode } from '../systems/redeemApi';
import type { RedeemCodeHistoryEntry } from '../types/game';

interface RedeemCodesModalProps {
  cloudUser: CloudUserIdentity | null;
  cloudAuthBusy: boolean;
  cloudAuthError?: string | null;
  cloudAuthSuccess?: string | null;
  isFirebaseConfigured: boolean;
  redeemedCodes: string[];
  redeemHistory: RedeemCodeHistoryEntry[];
  activeBonuses: {
    coinsBoost2xRemainingSec: number;
    xpBoost2xRemainingSec: number;
    luckBoost2xRemainingSec: number;
    powerBoost50RemainingSec: number;
    damageBoost25RemainingSec: number;
    lifelongCoinBonusPct: number;
    temporaryInfinityRemainingSec: number;
    temporaryGojoOutfitRemainingSec: number;
  };
  onSignInGoogle: () => void;
  onSubmitCode: (code: string) => Promise<{ ok: boolean; messageAr: string }>;
  onClose: () => void;
}

function formatRemainingDuration(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const RedeemCodesModal: React.FC<RedeemCodesModalProps> = ({
  cloudUser,
  cloudAuthBusy,
  cloudAuthError = null,
  cloudAuthSuccess = null,
  isFirebaseConfigured,
  redeemedCodes,
  redeemHistory,
  activeBonuses,
  onSignInGoogle,
  onSubmitCode,
  onClose,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; messageAr: string } | null>(null);

  const normalizedSet = useMemo(
    () => new Set(redeemedCodes.map((c) => normalizeClientRedeemCode(c)).filter(Boolean)),
    [redeemedCodes],
  );

  const mergedHistory = useMemo(() => {
    const byCode = new Map<string, RedeemCodeHistoryEntry>();
    for (const item of redeemHistory) {
      const norm = normalizeClientRedeemCode(item.code);
      if (norm && !byCode.has(norm)) {
        byCode.set(norm, { ...item, code: norm });
      }
    }
    for (const code of normalizedSet) {
      if (!byCode.has(code)) {
        byCode.set(code, {
          code,
          redeemedAt: 0,
          titleAr: `كود ${code}`,
          summaryAr: 'تم استبدال هذا الكود وإضافة مكافآته لحسابك.',
          reward: {
            code,
            titleAr: `كود ${code}`,
            summaryAr: 'تم استبدال الكود مسبقاً.',
          },
        });
      }
    }
    return Array.from(byCode.values()).sort((a, b) => (b.redeemedAt || 0) - (a.redeemedAt || 0));
  }, [normalizedSet, redeemHistory]);

  const activeBadgeList = useMemo(() => {
    const badges: Array<{ id: string; labelAr: string; timerText?: string }> = [];
    if (activeBonuses.lifelongCoinBonusPct > 0) {
      badges.push({
        id: 'lifelong-coins',
        labelAr: `+${activeBonuses.lifelongCoinBonusPct}% عملات مدى الحياة`,
      });
    }
    if (activeBonuses.powerBoost50RemainingSec > 0) {
      badges.push({
        id: 'power-50',
        labelAr: '+50% قوة اللاعب والظلال',
        timerText: formatRemainingDuration(activeBonuses.powerBoost50RemainingSec),
      });
    }
    if (activeBonuses.damageBoost25RemainingSec > 0) {
      badges.push({
        id: 'damage-25',
        labelAr: '+25% ضرر',
        timerText: formatRemainingDuration(activeBonuses.damageBoost25RemainingSec),
      });
    }
    if (activeBonuses.luckBoost2xRemainingSec > 0) {
      badges.push({
        id: 'luck-2x',
        labelAr: '×2 حظ',
        timerText: formatRemainingDuration(activeBonuses.luckBoost2xRemainingSec),
      });
    }
    if (activeBonuses.coinsBoost2xRemainingSec > 0) {
      badges.push({
        id: 'coins-2x',
        labelAr: '×2 عملات',
        timerText: formatRemainingDuration(activeBonuses.coinsBoost2xRemainingSec),
      });
    }
    if (activeBonuses.xpBoost2xRemainingSec > 0) {
      badges.push({
        id: 'xp-2x',
        labelAr: '×2 لفل (XP)',
        timerText: formatRemainingDuration(activeBonuses.xpBoost2xRemainingSec),
      });
    }
    if (activeBonuses.temporaryInfinityRemainingSec > 0) {
      badges.push({
        id: 'temp-infinity',
        labelAr: 'اللانهائية المؤقتة',
        timerText: formatRemainingDuration(activeBonuses.temporaryInfinityRemainingSec),
      });
    }
    if (activeBonuses.temporaryGojoOutfitRemainingSec > 0) {
      badges.push({
        id: 'temp-gojo',
        labelAr: 'لبس غوجو المؤقت',
        timerText: formatRemainingDuration(activeBonuses.temporaryGojoOutfitRemainingSec),
      });
    }
    return badges;
  }, [activeBonuses]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleaned = normalizeClientRedeemCode(codeInput);
    if (!cleaned) {
      setFeedback({ ok: false, messageAr: 'أدخل كود الهدايا أولاً ثم اضغط استبدال.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await onSubmitCode(cleaned);
      setFeedback(res);
      if (res.ok) {
        setCodeInput('');
      }
    } catch {
      setFeedback({
        ok: false,
        messageAr: 'تعذر الاتصال بالسيرفر حالياً — حاول مرة أخرى.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050309]/86 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="redeem-codes-title"
        className="w-full max-w-xl bg-[#0b0714] border border-[#a855f7]/45 rounded-2xl shadow-[0_0_50px_rgba(139,92,246,0.32)] overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-l from-[#261147] via-[#150b26] to-[#0b0714] border-b border-[#a855f7]/35 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7c3aed] to-[#db2777] border border-[#fde68a]/60 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(168,85,247,0.45)]">
              <Gift className="w-5 h-5 text-[#fef08a]" />
            </div>
            <div className="flex flex-col min-w-0">
              <h2
                id="redeem-codes-title"
                className="font-display text-lg font-extrabold text-[#f8f5ff] truncate"
              >
                🎁 استبدال كود · REDEEM CODES
              </h2>
              <span className="text-xs text-[#c7bddb]">
                كل كود متاح لجميع اللاعبين ويُستخدم مرة واحدة لكل حساب
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg bg-[#1a102b] hover:bg-[#2a1945] border border-[#a855f7]/35 flex items-center justify-center text-[#ede9fe] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          {/* Account Authentication Notice */}
          {!cloudUser && (
            <div className="p-3.5 rounded-xl bg-[#180d29] border border-[#fbbf24]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-[#fde68a] leading-relaxed">
                <Cloud className="w-4 h-4 text-[#fbbf24] shrink-0 mt-0.5" />
                <span>
                  {isFirebaseConfigured
                    ? 'سجّل الدخول بحساب Google أولاً للتحقق من الكود وحفظ سجل المكافآت في حسابك.'
                    : 'خدمة تسجيل الدخول السحابي غير مهيأة حالياً لاستبدال الأكواد.'}
                </span>
              </div>
              {isFirebaseConfigured && (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  disabled={cloudAuthBusy}
                  className="shrink-0 px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#7c3aed] to-[#db2777] hover:from-[#8b5cf6] hover:to-[#ec4899] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {cloudAuthBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LogIn className="w-3.5 h-3.5" />
                  )}
                  <span>تسجيل الدخول بحساب Google</span>
                </button>
              )}
            </div>
          )}

          {cloudUser && (
            <div className="px-3.5 py-2 rounded-xl bg-[#120b20] border border-[#a855f7]/30 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#c7bddb] flex items-center gap-2 truncate">
                <Cloud className="w-3.5 h-3.5 text-[#a855f7] shrink-0" />
                <span>الحساب النشط:</span>
                <strong className="text-[#f4f1fb] truncate">{cloudUser.displayName}</strong>
              </span>
              <span className="font-mono-tabular text-[11px] text-[#c084fc] shrink-0">
                {normalizedSet.size} كود مستبدل
              </span>
            </div>
          )}

          {cloudAuthSuccess && !cloudAuthError && (
            <div
              role="status"
              className="px-3.5 py-2.5 rounded-xl bg-[#072118] border border-[#10b981]/50 text-xs text-[#a7f3d0] leading-relaxed flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
              <span>{cloudAuthSuccess}</span>
            </div>
          )}

          {cloudAuthError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#240a14] border border-[#f43f5e]/50 text-xs text-[#fecdd3] leading-relaxed flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-[#fb7185] shrink-0 mt-0.5" />
              <span>{cloudAuthError}</span>
            </div>
          )}

          {/* Code Input Form */}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              dir="ltr"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="ENTER REDEEM CODE..."
              maxLength={32}
              autoFocus
              data-testid="redeem-code-input"
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#07040d] border border-[#a855f7]/45 focus:border-[#fbbf24] focus:outline-none text-sm font-mono-tabular font-bold tracking-[0.12em] text-[#f8f5ff] placeholder:text-[#6d6287]"
            />
            <button
              type="submit"
              disabled={submitting}
              data-testid="redeem-code-submit"
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#7c3aed] via-[#9333ea] to-[#be123c] hover:from-[#8b5cf6] hover:via-[#a855f7] hover:to-[#e11d48] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(147,51,234,0.4)] transition-all cursor-pointer disabled:opacity-60 shrink-0"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري التحقق...</span>
                </>
              ) : (
                <>
                  <Gift className="w-4 h-4 text-[#fde68a]" />
                  <span>استبدال الكود</span>
                </>
              )}
            </button>
          </form>

          {/* Status Feedback Banner */}
          {feedback && (
            <div
              role={feedback.ok ? 'status' : 'alert'}
              data-testid="redeem-code-feedback"
              className={`p-3.5 rounded-xl border text-xs font-semibold leading-relaxed flex items-start gap-2.5 ${
                feedback.ok
                  ? 'bg-[#072118] border-[#10b981]/55 text-[#a7f3d0]'
                  : 'bg-[#240a14] border-[#f43f5e]/55 text-[#fecdd3]'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#fb7185] shrink-0 mt-0.5" />
              )}
              <span>{feedback.messageAr}</span>
            </div>
          )}

          {/* Active Redeem Boosts & Permanent Bonuses */}
          {activeBadgeList.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#fde68a]">
                <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" />
                <span>التعزيزات والمزايا النشطة</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeBadgeList.map((badge) => (
                  <div
                    key={badge.id}
                    className="px-2.5 py-1.5 rounded-lg bg-[#160e29] border border-[#a855f7]/45 text-[11px] font-bold text-[#f3e8ff] flex items-center gap-1.5"
                  >
                    <span>{badge.labelAr}</span>
                    {badge.timerText && (
                      <span className="font-mono-tabular text-[#fde68a] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#fbbf24]" />
                        {badge.timerText}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Redeemed Codes History for this Player */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#d8b4fe]">
              <span>سجل الأكواد المستبدلة على حسابك</span>
              <span className="font-mono-tabular text-[#a79bc4]">{mergedHistory.length}</span>
            </div>

            {mergedHistory.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#110b1d] border border-[#a855f7]/20 text-center text-xs text-[#9b8eb8]">
                لم تقم باستبدال أي كود على هذا الحساب بعد.
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pl-1">
                {mergedHistory.map((item) => (
                  <div
                    key={item.code}
                    className="p-3 rounded-xl bg-[#120b20] border border-[#a855f7]/30 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="font-mono-tabular text-xs font-extrabold tracking-wider text-[#fde68a]"
                      >
                        {item.code}
                      </span>
                      <span className="text-[11px] font-bold text-[#e9d5ff] truncate">
                        {item.titleAr}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#c7bddb] leading-relaxed">{item.summaryAr}</p>
                    {item.redeemedAt > 0 && (
                      <span className="text-[10px] font-mono-tabular text-[#8b7fa8]">
                        {new Date(item.redeemedAt).toLocaleString('ar-EG')}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
