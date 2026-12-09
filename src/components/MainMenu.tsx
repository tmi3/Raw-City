import React, { useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  CloudOff,
  Code2,
  Compass,
  Crown,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Play,
  RotateCcw,
  Settings,
} from 'lucide-react';
import type { CloudSyncStatus, CloudUserIdentity } from '../systems/cloudSave';
import { hasRealProgress } from '../systems/storage';
import type { CollabSessionInfo } from '../types/collab';
import { SaveData, TEMPORARY_ALL_PLAYERS_LEVEL_35 } from '../types/game';
import { LANDMARKS } from '../world/cityData';

interface MainMenuProps {
  existingSave: SaveData | null;
  collabSession: CollabSessionInfo | null;
  cloudUser: CloudUserIdentity | null;
  cloudStatus: CloudSyncStatus;
  cloudAuthBusy: boolean;
  cloudAuthError?: string | null;
  isFirebaseConfigured: boolean;
  infiniteCoins?: boolean;
  isOwner?: boolean;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenPrivateMap: () => void;
  onOpenDeveloperStudio: () => void;
  onOpenSettings: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  existingSave,
  collabSession,
  cloudUser,
  cloudStatus,
  cloudAuthBusy,
  cloudAuthError = null,
  isFirebaseConfigured,
  infiniteCoins = true,
  isOwner = false,
  onSignInGoogle,
  onSignOutGoogle,
  onContinue,
  onNewGame,
  onOpenDeveloperStudio,
  onOpenSettings,
}) => {
  const [confirmNewGame, setConfirmNewGame] = useState(false);

  const formatPlayTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return mins > 0 ? `${mins} د ${rem} ث` : `${rem} ث`;
  };

  const hasProgressedSave = hasRealProgress(existingSave);

  const handleNewGameClick = () => {
    if (hasProgressedSave && !confirmNewGame) {
      setConfirmNewGame(true);
      return;
    }
    setConfirmNewGame(false);
    onNewGame();
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-20 flex items-center justify-start px-6 md:px-16 py-10 pointer-events-none bg-gradient-to-l from-[#0e0c0a]/90 via-[#0e0c0a]/50 to-transparent overflow-y-auto"
    >
      <div className="max-w-lg w-full pointer-events-auto flex flex-col gap-6 my-auto">
        {/* Title & Regional Setting */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs text-[#d4a359] font-semibold">
            <span>دمشق</span>
            <span aria-hidden="true">·</span>
            <span>حلب</span>
            <span aria-hidden="true">·</span>
            <span>حماة</span>
          </div>
          <h1 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-[#f5f0e8] leading-tight">
            المدينة الخام
          </h1>
          <span className="text-xs font-mono-tabular tracking-widest text-[#b8ae9e]">
            RAW CITY
          </span>
          <p className="text-sm md:text-base text-[#d5ccbe] leading-relaxed max-w-md">
            استكشف مدينة سورية مفتوحة مبنية من الحجر الأبلق الدمشقي، الأسواق المسقوفة،
            نواعير حماة، مرتفعات قلعة حلب، والجادة الحديثة مع نظام قتال بالسيوف وحقيبة عتاد كاملة.
          </p>
        </div>

        {/* Saved Progress Summary */}
        {existingSave && (
          <div className="border-y border-[#f5f0e8]/15 py-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-[#b8ae9e]">
              <span className="flex items-center gap-1.5">
                {cloudUser ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-[#d4a359]" />
                    <span>
                      {cloudStatus === 'syncing'
                        ? 'جارٍ مزامنة الحفظ السحابي...'
                        : cloudStatus === 'offline'
                          ? 'محفوظ محلياً (بانتظار الاتصال)'
                          : cloudStatus === 'quota_exceeded'
                            ? 'محفوظ محلياً (تجاوز حد السحابة اليومي)'
                            : cloudStatus === 'error'
                              ? 'محفوظ محلياً (تعذر الاتصال بالسحابة)'
                              : 'حفظ سحابي دائم'}
                    </span>
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-[#9e9484]" />
                    <span>حفظ محلي على هذا الجهاز</span>
                  </>
                )}
              </span>
              <span className="font-mono-tabular">
                {existingSave.discoveredLandmarks.length}/{LANDMARKS.length} معالم
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#f5f0e8] flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#d4a359]" />
                {existingSave.currentDistrict}
              </span>
              <span className="text-xs text-[#9e9484] font-mono-tabular">
                {formatPlayTime(existingSave.playTimeSeconds)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#d5ccbe] font-mono-tabular">
              <span>
                المستوى{' '}
                {TEMPORARY_ALL_PLAYERS_LEVEL_35 || isOwner || Boolean(collabSession)
                  ? Math.max(35, existingSave.level ?? 1)
                  : (existingSave.level ?? 1)}
              </span>
              <span className={isOwner || infiniteCoins ? 'text-[#facc15] font-bold' : ''}>
                {isOwner
                  ? '∞ عملات غير محدودة (OWNER)'
                  : infiniteCoins
                    ? '∞ عملات لا نهائية'
                    : `${(existingSave.coins ?? 0).toLocaleString('en-US')} عملة`}
              </span>
              <span>{(existingSave.shadowShards ?? 0).toLocaleString('en-US')} شظية</span>
              <span>{existingSave.shadows?.length ?? 0} ظلال</span>
              <span>{existingSave.inventory?.length ?? 0} أغراض</span>
            </div>
          </div>
        )}

        {/* Primary Menu Actions */}
        <div className="flex flex-col gap-2.5 max-w-xs">
          {existingSave ? (
            <>
              <button
                onClick={onContinue}
                className="flex items-center justify-between px-5 py-3.5 bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] font-bold text-sm rounded-lg transition-colors cursor-pointer"
              >
                <span>متابعة الاستكشاف</span>
                <Play className="w-4 h-4 fill-current" />
              </button>

              {!confirmNewGame ? (
                <button
                  onClick={handleNewGameClick}
                  className="flex items-center justify-between px-5 py-3 bg-[#1a1714]/92 hover:bg-[#25211c] text-[#f5f0e8] border border-[#f5f0e8]/15 text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  <span>بداية جديدة من ساحة الياسمين</span>
                  <RotateCcw className="w-4 h-4 text-[#b8ae9e]" />
                </button>
              ) : (
                <div className="p-3 rounded-lg bg-[#1c1411]/95 border border-[#e07a68]/45 flex flex-col gap-2">
                  <div className="flex items-start gap-2 text-xs text-[#f5dcd6] leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-[#e07a68] shrink-0 mt-0.5" />
                    <span>
                      سيتم البدء من جديد مع حفظ نسخة احتياطية تلقائية من تقدمك الحالي للاستعادة من الإعدادات.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleNewGameClick}
                      className="flex-1 py-2 px-3 rounded-md bg-[#c95543] hover:bg-[#d96553] text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      تأكيد البداية الجديدة
                    </button>
                    <button
                      onClick={() => setConfirmNewGame(false)}
                      className="py-2 px-3 rounded-md bg-[#25211c] hover:bg-[#312b24] text-[#d5ccbe] text-xs font-medium cursor-pointer transition-colors"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <button
              onClick={handleNewGameClick}
              className="flex items-center justify-between px-5 py-3.5 bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] font-bold text-sm rounded-lg transition-colors cursor-pointer"
            >
              <span>دخول المدينة</span>
              <Compass className="w-4 h-4" />
            </button>
          )}

          {/* Cloud Save Google Account Action */}
          {isFirebaseConfigured && (
            cloudUser ? (
              <div
                className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-lg text-xs border ${
                  isOwner
                    ? 'bg-[#1f1911]/95 border-[#facc15]/45'
                    : 'bg-[#151a17]/95 border-[#4ade80]/30'
                }`}
              >
                <div className="min-w-0 flex items-center gap-2">
                  {isOwner ? (
                    <Crown className="w-4 h-4 text-[#facc15] shrink-0" />
                  ) : (
                    <Cloud className="w-4 h-4 text-[#4ade80] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-[#f5f0e8] truncate flex items-center gap-1.5">
                      <span className="truncate">{cloudUser.displayName}</span>
                      {isOwner && (
                        <span className="px-1.5 py-0.5 rounded bg-[#d4a359]/25 border border-[#d4a359]/50 text-[10px] font-extrabold text-[#facc15] shrink-0">
                          OWNER
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#9eb5a6] truncate">
                      {isOwner
                        ? 'حساب المالك الموثق · عملات غير محدودة وصلاحيات كاملة'
                        : 'الحفظ السحابي مفعل (يبقى بعد Remix)'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={onSignOutGoogle}
                  disabled={cloudAuthBusy}
                  title="تسجيل الخروج من الحساب السحابي"
                  className="p-1.5 text-[#a89e8e] hover:text-[#f5f0e8] rounded cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  disabled={cloudAuthBusy}
                  className="flex items-center justify-between px-5 py-3 bg-[#151a1d]/95 hover:bg-[#1d2529] text-[#f5f0e8] border border-[#d4a359]/40 text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span className="flex flex-col items-start text-right">
                    <span>ربط الحفظ السحابي (Google)</span>
                    <span className="text-[11px] font-normal text-[#b8ae9e]">
                      لحفظ التقدم بشكل دائم بعد إعادة التحميل و Remix
                    </span>
                  </span>
                  {cloudAuthBusy ? (
                    <Loader2 className="w-4 h-4 text-[#d4a359] animate-spin shrink-0" />
                  ) : (
                    <LogIn className="w-4 h-4 text-[#d4a359] shrink-0" />
                  )}
                </button>
                {cloudAuthError && (
                  <div className="px-3 py-2 rounded-lg bg-[#2a1412]/95 border border-[#e07a68]/45 text-[11px] text-[#f8d7d2] leading-relaxed flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#f87171] shrink-0 mt-0.5" />
                    <span>{cloudAuthError}</span>
                  </div>
                )}
              </div>
            )
          )}

          <button
            onClick={onOpenDeveloperStudio}
            className="flex items-center justify-between px-5 py-3 bg-[#1b1724]/95 hover:bg-[#251f33] text-[#f3ebff] border border-[#a855f7]/35 text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <span>استوديو المالك والمطورين</span>
              {collabSession && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#a855f7]/25 text-[#e9d5ff]">
                  {collabSession.user.role === 'OWNER' ? 'مالك' : 'مطور'}
                </span>
              )}
            </span>
            <Code2 className="w-4 h-4 text-[#c084fc]" />
          </button>

          <button
            onClick={onOpenSettings}
            className="flex items-center justify-between px-5 py-3 bg-[#1a1714]/92 hover:bg-[#25211c] text-[#f5f0e8] border border-[#f5f0e8]/15 text-sm font-medium rounded-lg transition-colors cursor-pointer"
          >
            <span>الإعدادات</span>
            <Settings className="w-4 h-4 text-[#b8ae9e]" />
          </button>
        </div>

        {/* Clean Controls Reference */}
        <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#a89e8e]">
          <span>
            <strong className="text-[#f5f0e8] font-medium">WASD</strong> حركة
          </span>
          <span>
            <strong className="text-[#f5f0e8] font-medium">Shift</strong> ركض
          </span>
          <span>
            <strong className="text-[#f5f0e8] font-medium">Space</strong> قفز
          </span>
          <span>
            <strong className="text-[#f5f0e8] font-medium">F</strong> تفاعل
          </span>
          <span>
            <strong className="text-[#f5f0e8] font-medium">R</strong> قدرة خاصة
          </span>
          <span>
            <strong className="text-[#f5f0e8] font-medium">C</strong> مراوغة
          </span>
        </div>
      </div>
    </div>
  );
};
