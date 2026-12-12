import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Code2,
  Compass,
  Crown,
  Gift,
  Loader2,
  LogIn,
  LogOut,
  Play,
  RotateCcw,
  Settings,
} from 'lucide-react';
import type { CloudSyncStatus, CloudUserIdentity } from '../systems/cloudSave';
import { hasRealProgress } from '../systems/storage';
import type { CollabSessionInfo } from '../types/collab';
import { SaveData } from '../types/game';

interface MainMenuProps {
  existingSave: SaveData | null;
  collabSession: CollabSessionInfo | null;
  cloudUser: CloudUserIdentity | null;
  cloudStatus: CloudSyncStatus;
  cloudAuthBusy: boolean;
  cloudAuthError?: string | null;
  cloudAuthSuccess?: string | null;
  isFirebaseConfigured: boolean;
  infiniteCoins?: boolean;
  isOwner?: boolean;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenRedeemCodes: () => void;
  onOpenPrivateMap: () => void;
  onOpenDeveloperStudio: () => void;
  onOpenSettings: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  existingSave,
  collabSession,
  cloudUser,
  cloudAuthBusy,
  cloudAuthError = null,
  cloudAuthSuccess = null,
  isFirebaseConfigured,
  isOwner = false,
  onSignInGoogle,
  onSignOutGoogle,
  onContinue,
  onNewGame,
  onOpenRedeemCodes,
  onOpenDeveloperStudio,
  onOpenSettings,
}) => {
  const [confirmNewGame, setConfirmNewGame] = useState(false);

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
      dir="ltr"
      className="fixed inset-0 z-20 flex items-stretch justify-start pointer-events-none overflow-y-auto"
    >
      {/* Atmospheric obsidian scrim: deeper across narrow mobile screens for crisp Arabic contrast, left-anchored on desktop so the 3D city breathes */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-[#050309]/72 sm:bg-transparent sm:bg-gradient-to-r sm:from-[#050309]/96 sm:via-[#090514]/76 sm:to-transparent"
      />
      <div
        aria-hidden="true"
        className="fixed inset-y-0 left-0 w-full max-w-[540px] pointer-events-none bg-[radial-gradient(ellipse_at_18%_28%,rgba(139,92,246,0.24),transparent_62%),radial-gradient(ellipse_at_10%_78%,rgba(225,29,72,0.13),transparent_55%)]"
      />

      <aside className="relative z-10 w-full sm:w-[460px] md:w-[500px] min-h-full px-6 sm:px-10 md:px-14 py-8 sm:py-12 flex flex-col justify-center pointer-events-auto">
        <div className="w-full max-w-[380px] flex flex-col gap-7">
          {/* Brand Title Lockup (English Title + Subtitle) */}
          <header className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="h-[2px] w-8 bg-gradient-to-r from-[#e11d48] to-[#a855f7] shadow-[0_0_12px_rgba(225,29,72,0.65)]"
              />
              <p className="font-title text-[11px] sm:text-xs font-bold uppercase tracking-[0.28em] text-[#d8b4fe]">
                RISE OF THE HOOD
              </p>
            </div>

            <h1 className="font-title text-5xl sm:text-6xl font-extrabold uppercase tracking-[0.04em] leading-[0.95] text-[#f8f5ff] drop-shadow-[0_0_28px_rgba(168,85,247,0.45)]">
              KIRO{' '}
              <span className="bg-gradient-to-r from-[#c084fc] via-[#a855f7] to-[#f43f5e] bg-clip-text text-transparent">
                CITY
              </span>
            </h1>

            {/* Exact Arabic Synopsis (no language switcher) */}
            <p
              dir="rtl"
              className="mt-1 text-right text-sm sm:text-[15px] text-[#d5cde8] leading-relaxed font-medium"
            >
              عِش عالمًا مفتوحًا مليئًا بالقتال والزعماء والبوابات السرية. اجمع الظلال، طوّر أسلحتك،
              ابنِ مملكتك وقاعدتك العسكرية، وسيطر على المدن.
            </p>
          </header>

          {/* Subtle Divider */}
          <div
            aria-hidden="true"
            className="h-px w-full bg-gradient-to-r from-[#a855f7]/55 via-[#e11d48]/35 to-transparent"
          />

          {/* Side Navigation Menu */}
          <nav aria-label="Main Menu" className="flex flex-col gap-2.5">
            <span className="font-title text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9b8eb8] mb-0.5">
              MAIN MENU
            </span>

            {existingSave ? (
              <>
                <button
                  type="button"
                  onClick={onContinue}
                  className="group relative min-h-[50px] w-full flex items-center justify-between px-5 py-3.5 rounded-lg bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#be123c]/85 hover:from-[#7c3aed] hover:via-[#8b5cf6] hover:to-[#e11d48] text-white font-title font-bold text-sm tracking-[0.14em] uppercase border border-[#c084fc]/55 shadow-[0_0_26px_rgba(139,92,246,0.38)] hover:shadow-[0_0_32px_rgba(168,85,247,0.55)] transition-[transform,box-shadow,border-color,background-color] duration-150 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c084fc] cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Play className="w-4 h-4 fill-current text-white" />
                    <span>CONTINUE</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-white/80 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>

                {!confirmNewGame ? (
                  <button
                    type="button"
                    onClick={handleNewGameClick}
                    className="group min-h-[46px] w-full flex items-center justify-between px-5 py-3 rounded-lg bg-[#0d0816]/88 hover:bg-[#170f28]/95 text-[#ede7fa] font-title font-semibold text-sm tracking-[0.12em] uppercase border border-[#a855f7]/25 hover:border-[#f43f5e]/55 shadow-[0_4px_20px_rgba(5,3,9,0.5)] transition-[transform,border-color,background-color] duration-150 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a855f7] cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <RotateCcw className="w-4 h-4 text-[#f43f5e]/90" />
                      <span>NEW GAME</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#9b8eb8] group-hover:text-[#f43f5e] transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                ) : (
                  <div className="p-3.5 rounded-lg bg-[#140816]/96 border border-[#f43f5e]/55 shadow-[0_0_22px_rgba(225,29,72,0.25)] flex flex-col gap-2.5">
                    <div dir="rtl" className="flex items-start gap-2 text-xs text-[#ffe4e6] leading-relaxed text-right">
                      <AlertTriangle className="w-4 h-4 text-[#f43f5e] shrink-0 mt-0.5" />
                      <span>
                        سيتم البدء من جديد مع حفظ نسخة احتياطية تلقائية للاستعادة من الإعدادات.
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleNewGameClick}
                        className="flex-1 min-h-[40px] py-2 px-3 rounded-md bg-[#e11d48] hover:bg-[#f43f5e] text-white font-title text-xs font-bold uppercase tracking-[0.1em] cursor-pointer transition-colors"
                      >
                        CONFIRM NEW GAME
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmNewGame(false)}
                        className="min-h-[40px] py-2 px-3 rounded-md bg-[#1a112a] hover:bg-[#25183c] text-[#d5cde8] font-title text-xs font-semibold uppercase tracking-[0.08em] cursor-pointer transition-colors"
                      >
                        CANCEL
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={handleNewGameClick}
                className="group relative min-h-[50px] w-full flex items-center justify-between px-5 py-3.5 rounded-lg bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#be123c]/85 hover:from-[#7c3aed] hover:via-[#8b5cf6] hover:to-[#e11d48] text-white font-title font-bold text-sm tracking-[0.14em] uppercase border border-[#c084fc]/55 shadow-[0_0_26px_rgba(139,92,246,0.38)] hover:shadow-[0_0_32px_rgba(168,85,247,0.55)] transition-[transform,box-shadow,border-color,background-color] duration-150 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c084fc] cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Compass className="w-4 h-4 text-white" />
                  <span>ENTER CITY</span>
                </span>
                <ChevronRight className="w-4 h-4 text-white/80 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            )}

            {/* Cloud Account Action */}
            {isFirebaseConfigured && (
              <div className="flex flex-col gap-1.5">
                {cloudUser ? (
                  <div className="min-h-[46px] w-full flex items-center justify-between gap-2 px-5 py-2.5 rounded-lg bg-[#0d0816]/88 border border-[#a855f7]/35 shadow-[0_4px_20px_rgba(5,3,9,0.5)]">
                    <div className="min-w-0 flex items-center gap-3">
                      {isOwner ? (
                        <Crown className="w-4 h-4 text-[#e11d48] shrink-0" />
                      ) : (
                        <Cloud className="w-4 h-4 text-[#a855f7] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-title text-xs font-bold uppercase tracking-[0.1em] text-[#f4f1fb] truncate">
                          {cloudUser.displayName}
                        </div>
                        <div className="font-title text-[10px] tracking-[0.06em] text-[#a79bc4] truncate">
                          {cloudUser.googleVerifiedEmail || cloudUser.email
                            ? `${isOwner ? 'OWNER · ' : ''}${cloudUser.googleVerifiedEmail || cloudUser.email}`
                            : isOwner
                              ? 'OWNER ACCOUNT'
                              : 'GOOGLE CLOUD SYNC'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onSignOutGoogle}
                      disabled={cloudAuthBusy}
                      aria-label="Sign out Google Cloud"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-[#b7aad6] hover:text-[#f43f5e] hover:bg-[#1f122d] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    disabled={cloudAuthBusy}
                    className="group min-h-[46px] w-full flex items-center justify-between px-5 py-3 rounded-lg bg-[#0d0816]/88 hover:bg-[#170f28]/95 text-[#ede7fa] font-title font-semibold text-sm tracking-[0.12em] uppercase border border-[#a855f7]/30 hover:border-[#a855f7]/65 shadow-[0_4px_20px_rgba(5,3,9,0.5)] transition-[transform,border-color,background-color] duration-150 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a855f7] cursor-pointer disabled:opacity-60"
                  >
                    <span className="flex items-center gap-3">
                      {cloudAuthBusy ? (
                        <Loader2 className="w-4 h-4 text-[#c084fc] animate-spin shrink-0" />
                      ) : (
                        <LogIn className="w-4 h-4 text-[#c084fc] shrink-0" />
                      )}
                      <span>CLOUD SYNC</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#9b8eb8] group-hover:text-[#c084fc] transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                )}

                {cloudAuthSuccess && !cloudAuthError && (
                  <div
                    dir="rtl"
                    role="status"
                    className="px-3.5 py-2.5 rounded-lg bg-[#072118]/95 border border-[#10b981]/50 text-[11px] text-[#d1fae5] leading-relaxed flex items-start gap-2 text-right"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#34d399] shrink-0 mt-0.5" />
                    <span>{cloudAuthSuccess}</span>
                  </div>
                )}

                {cloudAuthError && (
                  <div
                    dir="rtl"
                    role="alert"
                    className="px-3.5 py-2.5 rounded-lg bg-[#1d0710]/95 border border-[#f43f5e]/50 text-[11px] text-[#ffe4e6] leading-relaxed flex items-start gap-2 text-right"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-[#f43f5e] shrink-0 mt-0.5" />
                    <span>{cloudAuthError}</span>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              dir="rtl"
              data-testid="menu-redeem-codes-btn"
              onClick={onOpenRedeemCodes}
              className="group min-h-[46px] w-full flex items-center justify-between px-5 py-3 rounded-lg bg-[#160b29]/92 hover:bg-[#231240]/95 text-[#fde68a] font-bold text-sm border border-[#fbbf24]/45 hover:border-[#fbbf24]/80 shadow-[0_4px_20px_rgba(5,3,9,0.55)] transition-[transform,border-color,background-color] duration-150 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fbbf24] cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Gift className="w-4 h-4 text-[#fbbf24]" />
                <span>🎁 استبدال كود</span>
              </span>
              <span className="font-title text-[10px] tracking-[0.14em] uppercase text-[#e9d5ff]/85">
                REDEEM
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenDeveloperStudio}
              className="group min-h-[46px] w-full flex items-center justify-between px-5 py-3 rounded-lg bg-[#0d0816]/88 hover:bg-[#170f28]/95 text-[#ede7fa] font-title font-semibold text-sm tracking-[0.12em] uppercase border border-[#a855f7]/30 hover:border-[#a855f7]/70 shadow-[0_4px_20px_rgba(5,3,9,0.5)] transition-[transform,border-color,background-color] duration-150 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a855f7] cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Code2 className="w-4 h-4 text-[#c084fc]" />
                <span>DEVELOPER STUDIO</span>
              </span>
              <span className="flex items-center gap-2">
                {collabSession && (
                  <span className="text-[10px] font-bold text-[#f43f5e] tracking-[0.12em]">
                    {collabSession.user.role}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[#9b8eb8] group-hover:text-[#c084fc] transition-transform duration-150 group-hover:translate-x-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="group min-h-[46px] w-full flex items-center justify-between px-5 py-3 rounded-lg bg-[#0d0816]/88 hover:bg-[#170f28]/95 text-[#ede7fa] font-title font-semibold text-sm tracking-[0.12em] uppercase border border-[#a855f7]/25 hover:border-[#a855f7]/60 shadow-[0_4px_20px_rgba(5,3,9,0.5)] transition-[transform,border-color,background-color] duration-150 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a855f7] cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Settings className="w-4 h-4 text-[#b7aad6]" />
                <span>SETTINGS</span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#9b8eb8] group-hover:text-[#c084fc] transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </nav>
        </div>
      </aside>
    </div>
  );
};
