import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArchiveRestore,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  Film,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { CloudSyncStatus, CloudUserIdentity } from '../systems/cloudSave';
import { ControlMode, GameSettings, GraphicsQuality } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetSave?: () => void;
  onReplayIntro?: () => void;
  hasSave?: boolean;
  playerId: string;
  cloudUser: CloudUserIdentity | null;
  cloudStatus: CloudSyncStatus;
  cloudAuthBusy: boolean;
  cloudAuthError?: string | null;
  cloudAuthSuccess?: string | null;
  isFirebaseConfigured: boolean;
  isOwner?: boolean;
  hasBackupAvailable: boolean;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onSyncNow: () => void;
  onRestoreBackup: () => void;
  onExportBackup: () => void;
  onImportBackupText: (rawText: string) => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: { value: GraphicsQuality; label: string }[] = [
  { value: 'low', label: 'منخفض (أداء أسرع)' },
  { value: 'high', label: 'عالي (متوازن)' },
  { value: 'ultra', label: 'فائق (120Hz)' },
];

const CONTROL_OPTIONS: { value: ControlMode; label: string }[] = [
  { value: 'auto', label: 'تلقائي حسب الجهاز' },
  { value: 'pc', label: 'حاسوب (كيبورد)' },
  { value: 'mobile', label: 'هاتف (أزرار لمس)' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onResetSave,
  onReplayIntro,
  hasSave,
  playerId,
  cloudUser,
  cloudStatus,
  cloudAuthBusy,
  cloudAuthError = null,
  cloudAuthSuccess = null,
  isFirebaseConfigured,
  isOwner = false,
  hasBackupAvailable,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncNow,
  onRestoreBackup,
  onExportBackup,
  onImportBackupText,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  const handleCopyPlayerId = () => {
    if (!navigator.clipboard) return;
    void navigator.clipboard.writeText(playerId).then(() => {
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackupText(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0a08]/84"
    >
      <div className="w-full max-w-lg bg-[#171411] border border-[#f5f0e8]/15 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#f5f0e8]/10">
          <h2 className="font-display text-lg font-bold text-[#f5f0e8]">الإعدادات</h2>
          <button
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="p-1.5 text-[#a89e8e] hover:text-[#f5f0e8] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5 max-h-[75vh] overflow-y-auto">
          {/* Control Mode */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-[#c5bba9]">نمط التحكم</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#100e0c] rounded-lg border border-[#f5f0e8]/10">
              {CONTROL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update('controlMode', opt.value)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    settings.controlMode === opt.value
                      ? 'bg-[#d4a359] text-[#14110d]'
                      : 'text-[#b8ae9e] hover:text-[#f5f0e8]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-[#c5bba9]">دقة الرسومات</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#100e0c] rounded-lg border border-[#f5f0e8]/10">
              {QUALITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update('graphicsQuality', opt.value)}
                  className={`py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    settings.graphicsQuality === opt.value
                      ? 'bg-[#f5f0e8] text-[#14110d]'
                      : 'text-[#b8ae9e] hover:text-[#f5f0e8]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Shadows, Adaptive Quality, FPS Counter & Hints Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => update('adaptiveQuality', !settings.adaptiveQuality)}
              className="flex items-center justify-between px-4 py-2.5 bg-[#100e0c] border border-[#f5f0e8]/10 rounded-lg text-xs text-[#f5f0e8] cursor-pointer hover:border-[#f5f0e8]/25"
            >
              <span>التحسين التلقائي للأداء</span>
              <span className={settings.adaptiveQuality ? 'text-[#d4a359] font-semibold' : 'text-[#7c7468]'}>
                {settings.adaptiveQuality ? 'مفعل' : 'معطل'}
              </span>
            </button>
            <button
              onClick={() => update('showFpsCounter', !settings.showFpsCounter)}
              className="flex items-center justify-between px-4 py-2.5 bg-[#100e0c] border border-[#f5f0e8]/10 rounded-lg text-xs text-[#f5f0e8] cursor-pointer hover:border-[#f5f0e8]/25"
            >
              <span>عداد الإطارات FPS</span>
              <span className={settings.showFpsCounter ? 'text-[#d4a359] font-semibold' : 'text-[#7c7468]'}>
                {settings.showFpsCounter ? 'ظاهر' : 'مخفي'}
              </span>
            </button>
            <button
              onClick={() => update('shadowsEnabled', !settings.shadowsEnabled)}
              className="flex items-center justify-between px-4 py-2.5 bg-[#100e0c] border border-[#f5f0e8]/10 rounded-lg text-xs text-[#f5f0e8] cursor-pointer hover:border-[#f5f0e8]/25"
            >
              <span>الظلال الديناميكية</span>
              <span className={settings.shadowsEnabled ? 'text-[#d4a359] font-semibold' : 'text-[#7c7468]'}>
                {settings.shadowsEnabled ? 'مفعلة' : 'معطلة'}
              </span>
            </button>
            <button
              onClick={() => update('showControlHints', !settings.showControlHints)}
              className="flex items-center justify-between px-4 py-2.5 bg-[#100e0c] border border-[#f5f0e8]/10 rounded-lg text-xs text-[#f5f0e8] cursor-pointer hover:border-[#f5f0e8]/25"
            >
              <span>تلميحات التحكم</span>
              <span className={settings.showControlHints ? 'text-[#d4a359] font-semibold' : 'text-[#7c7468]'}>
                {settings.showControlHints ? 'ظاهرة' : 'مخفية'}
              </span>
            </button>
          </div>

          {/* Field of View */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#c5bba9]">مجال الرؤية</span>
              <span className="font-mono-tabular text-[#f5f0e8]">{settings.fov}°</span>
            </div>
            <input
              type="range"
              min={48}
              max={75}
              step={1}
              value={settings.fov}
              onChange={(e) => update('fov', Number(e.target.value))}
              className="kiro-slider w-full"
            />
          </div>

          {/* Mouse/Touch Sensitivity */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#c5bba9]">حساسية الكاميرا</span>
              <span className="font-mono-tabular text-[#f5f0e8]">{settings.mouseSensitivity.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.1}
              value={settings.mouseSensitivity}
              onChange={(e) => update('mouseSensitivity', Number(e.target.value))}
              className="kiro-slider w-full"
            />
          </div>

          {/* Audio Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#c5bba9]">الصوت العام</span>
                <span className="font-mono-tabular text-[#f5f0e8]">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => update('masterVolume', Number(e.target.value))}
                className="kiro-slider w-full"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#c5bba9]">أصوات المدينة</span>
                <span className="font-mono-tabular text-[#f5f0e8]">{Math.round(settings.ambientVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.ambientVolume}
                onChange={(e) => update('ambientVolume', Number(e.target.value))}
                className="kiro-slider w-full"
              />
            </div>
          </div>

          {/* Cinematic Intro Replay */}
          {onReplayIntro && (
            <div className="pt-3 border-t border-[#f5f0e8]/10 flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold text-[#f5f0e8]">المقدمة السينمائية (60 ثانية)</span>
                <span className="text-[11px] text-[#9e9484]">
                  إعادة تشغيل عرض البداية بتقنية الأنمي ثلاثي الأبعاد
                </span>
              </div>
              <button
                type="button"
                onClick={onReplayIntro}
                className="shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#191510] hover:bg-[#d4a359] text-[#f2cb8a] hover:text-[#14110d] border border-[#d4a359]/45 text-xs font-bold transition-colors cursor-pointer"
              >
                <Film className="w-3.5 h-3.5" />
                <span>إعادة المقدمة</span>
              </button>
            </div>
          )}

          {/* Permanent Cloud Save & Backup Section */}
          <div className="pt-3 border-t border-[#f5f0e8]/10 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#f5f0e8] flex items-center gap-1.5">
                <Cloud className="w-4 h-4 text-[#d4a359]" />
                <span>الحفظ السحابي والنسخ الاحتياطي الدائم</span>
              </span>
              <button
                onClick={handleCopyPlayerId}
                title="نسخ معرف اللاعب الثابت"
                className="flex items-center gap-1 text-[11px] font-mono-tabular text-[#9e9484] hover:text-[#f5f0e8] cursor-pointer"
              >
                <span className="max-w-[120px] truncate">{playerId}</span>
                {copiedId ? (
                  <Check className="w-3 h-3 text-[#4ade80]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>

            {isFirebaseConfigured ? (
              <div className="flex flex-col gap-2">
                {cloudUser ? (
                  <div className="p-3 rounded-lg bg-[#100e0c] border border-[#4ade80]/25 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#f5f0e8] truncate flex items-center gap-1.5">
                          <span className="truncate">{cloudUser.displayName}</span>
                          {isOwner && (
                            <span className="px-1.5 py-0.5 rounded bg-[#d4a359]/25 border border-[#d4a359]/50 text-[10px] font-extrabold text-[#facc15] shrink-0">
                              OWNER
                            </span>
                          )}
                        </div>
                        {(cloudUser.googleVerifiedEmail || cloudUser.email) && (
                          <div className="text-[11px] font-mono-tabular text-[#c5bba9] truncate">
                            {cloudUser.googleVerifiedEmail || cloudUser.email}
                          </div>
                        )}
                        <div className="text-[11px] text-[#9e9484]">
                          {isOwner
                            ? 'حساب المالك الموثق عبر Google · عملات غير محدودة وصلاحيات كاملة'
                            : cloudStatus === 'syncing'
                              ? 'جارٍ الحفظ في السحابة...'
                              : cloudStatus === 'offline'
                                ? 'محفوظ محلياً · ستتم المزامنة عند عودة الاتصال'
                                : cloudStatus === 'quota_exceeded'
                                  ? 'تم بلوغ حد القراءة/الكتابة اليومي — محفوظ محلياً'
                                  : cloudStatus === 'error'
                                    ? 'تعذر الاتصال بالسحابة حالياً — بياناتك محفوظة محلياً'
                                    : 'المزامنة السحابية التلقائية مفعّلة'}
                        </div>
                      </div>
                      <button
                        onClick={onSignOutGoogle}
                        disabled={cloudAuthBusy}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1d1915] hover:bg-[#2a241e] text-[#d5ccbe] text-[11px] cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>خروج</span>
                      </button>
                    </div>
                    <button
                      onClick={onSyncNow}
                      disabled={cloudStatus === 'syncing'}
                      className="w-full py-2 px-3 rounded-md bg-[#d4a359]/18 hover:bg-[#d4a359]/28 text-[#f2cb8a] border border-[#d4a359]/35 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {cloudStatus === 'syncing' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>حفظ ومزامنة السحابة الآن</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    disabled={cloudAuthBusy}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#100e0c] hover:bg-[#1a1612] border border-[#d4a359]/40 text-xs font-semibold text-[#f5f0e8] flex items-center justify-between cursor-pointer transition-colors disabled:opacity-60"
                  >
                    <span>تسجيل الدخول وربط حساب Google للحفظ الدائم</span>
                    {cloudAuthBusy ? (
                      <Loader2 className="w-4 h-4 text-[#d4a359] animate-spin" />
                    ) : (
                      <LogIn className="w-4 h-4 text-[#d4a359]" />
                    )}
                  </button>
                )}

                {cloudAuthSuccess && !cloudAuthError && (
                  <div
                    role="status"
                    className="px-3 py-2 rounded-lg bg-[#0d2419] border border-[#4ade80]/45 text-[11px] text-[#bbf7d0] leading-relaxed flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4ade80] shrink-0 mt-0.5" />
                    <span>{cloudAuthSuccess}</span>
                  </div>
                )}

                {cloudAuthError && (
                  <div
                    role="alert"
                    className="px-3 py-2 rounded-lg bg-[#2a1412] border border-[#e07a68]/45 text-[11px] text-[#f8d7d2] leading-relaxed flex items-start gap-2"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-[#f87171] shrink-0 mt-0.5" />
                    <span>{cloudAuthError}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-[#b8ae9e] bg-[#100e0c] border border-[#f5f0e8]/10 rounded-lg p-3">
                الحفظ السحابي غير مهيأ في هذه النسخة (Remix). يمكنك ربط مشروع Firebase أو استخدام التصدير والاستيراد أدناه لنقل تقدمك.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onExportBackup}
                disabled={!hasSave}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#100e0c] hover:bg-[#1d1915] border border-[#f5f0e8]/12 text-xs text-[#f5f0e8] cursor-pointer transition-colors disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5 text-[#d4a359]" />
                <span>تصدير نسخة (JSON)</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#100e0c] hover:bg-[#1d1915] border border-[#f5f0e8]/12 text-xs text-[#f5f0e8] cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-[#d4a359]" />
                <span>استيراد نسخة</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {hasBackupAvailable && (
              <button
                onClick={onRestoreBackup}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#1a201b] hover:bg-[#232c25] border border-[#4ade80]/30 text-xs font-medium text-[#d8f3dc] cursor-pointer transition-colors"
              >
                <ArchiveRestore className="w-3.5 h-3.5 text-[#4ade80]" />
                <span>استعادة آخر نسخة احتياطية محفوظة</span>
              </button>
            )}
          </div>

          {/* Safe Two-Step Reset Save */}
          {hasSave && onResetSave && (
            <div className="pt-2 border-t border-[#f5f0e8]/10 flex flex-col gap-2">
              {!confirmReset ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#9e9484]">
                    إعادة ضبط التقدم (مع حفظ نسخة احتياطية أولاً)
                  </span>
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#e07a68] hover:bg-[#e07a68]/10 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>مسح الحفظ</span>
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#1e1411] border border-[#e07a68]/40 flex items-center justify-between gap-2">
                  <span className="text-xs text-[#f5dcd6]">
                    هل أنت متأكد؟ سنحتفظ بنسخة احتياطية قابلة للاستعادة.
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setConfirmReset(false);
                        onResetSave();
                      }}
                      className="px-3 py-1.5 rounded bg-[#c95543] hover:bg-[#d96553] text-white text-xs font-bold cursor-pointer"
                    >
                      تأكيد
                    </button>
                    <button
                      onClick={() => setConfirmReset(false)}
                      className="px-2.5 py-1.5 rounded bg-[#27221d] text-[#d5ccbe] text-xs cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-[#12100d] border-t border-[#f5f0e8]/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            تم
          </button>
        </div>
      </div>
    </div>
  );
};
