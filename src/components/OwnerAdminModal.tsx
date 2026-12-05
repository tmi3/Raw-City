import React from 'react';
import {
  Code2,
  Coins,
  Crown,
  HeartPulse,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import type { HudSnapshot } from '../types/game';

interface OwnerAdminModalProps {
  hud: HudSnapshot;
  ownerEmail: string;
  syncedCatalogCount: number;
  onToggleGodMode: (enabled: boolean) => void;
  onFullRestore: () => void;
  onGrantShards: (amount: number) => void;
  onGrantLevels: (levels: number) => void;
  onResetCooldowns: () => void;
  onResyncCatalog: () => void;
  onOpenDeveloperStudio: () => void;
  onClose: () => void;
}

export const OwnerAdminModal: React.FC<OwnerAdminModalProps> = ({
  hud,
  ownerEmail,
  syncedCatalogCount,
  onToggleGodMode,
  onFullRestore,
  onGrantShards,
  onGrantLevels,
  onResetCooldowns,
  onResyncCatalog,
  onOpenDeveloperStudio,
  onClose,
}) => {
  const godMode = Boolean(hud.ownerGodMode);

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0b0a08]/90"
    >
      <div className="w-full max-w-2xl bg-[#161310] border border-[#d4a359]/45 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 bg-[#12100d] border-b border-[#d4a359]/25">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#271e12] border border-[#d4a359]/60 flex items-center justify-center shrink-0">
              <Crown className="w-6 h-6 text-[#facc15]" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#f5f0e8]">
                  لوحة تحكم المالك · OWNER
                </h2>
                <span className="px-2 py-0.5 rounded bg-[#d4a359]/20 border border-[#d4a359]/50 text-[10px] font-bold text-[#f3cd86]">
                  موثق بـ Google
                </span>
              </div>
              <span className="text-xs text-[#b8ae9e] font-mono-tabular" dir="ltr">
                {ownerEmail}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق لوحة المالك"
            className="w-9 h-9 rounded-lg bg-[#201c17] hover:bg-[#2a241d] border border-[#f5f0e8]/15 flex items-center justify-center text-[#d5ccbe] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex flex-col gap-5">
          {/* Status Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-[#1b1712] border border-[#d4a359]/35 flex flex-col gap-1">
              <span className="text-[11px] text-[#b8ae9e] flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-[#facc15]" />
                <span>الرصيد المالي</span>
              </span>
              <span className="text-sm font-extrabold text-[#facc15] font-mono-tabular">
                ∞ غير محدود
              </span>
              <span className="text-[10px] text-[#9e9484]">دون خصم عند الشراء أو التطوير</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#161a24] border border-[#38bdf8]/30 flex flex-col gap-1">
              <span className="text-[11px] text-[#b8ae9e] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
                <span>ترسانة المالك التلقائية</span>
              </span>
              <span className="text-sm font-extrabold text-[#bae6fd] font-mono-tabular">
                {syncedCatalogCount} عنصر ومورد
              </span>
              <span className="text-[10px] text-[#9e9484]">تشمل جميع السيوف والملابس والطعام والموارد</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#181424] border border-[#a855f7]/30 flex flex-col gap-1">
              <span className="text-[11px] text-[#b8ae9e] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#c084fc]" />
                <span>المستوى وشظايا الظلال</span>
              </span>
              <span className="text-sm font-extrabold text-[#e9d5ff] font-mono-tabular">
                م {hud.level} · {hud.shadowShards.toLocaleString('en-US')} شظية
              </span>
              <span className="text-[10px] text-[#9e9484]">الصحة {hud.hp}/{hud.maxHp}</span>
            </div>
          </div>

          {/* Combat & Survival Admin Controls */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold text-[#d4a359]">صلاحيات القتال والإدارة المباشرة</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onToggleGodMode(!godMode)}
                className={`p-3.5 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  godMode
                    ? 'bg-[#17281e] border-[#4ade80]/60 text-[#dcfce7]'
                    : 'bg-[#1c1814] hover:bg-[#241f19] border-[#f5f0e8]/12 text-[#f5f0e8]'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-bold">
                  <Shield className={`w-4 h-4 ${godMode ? 'text-[#4ade80]' : 'text-[#d4a359]'}`} />
                  <span>حصانة المالك المطلقة (God Mode)</span>
                </span>
                <span className="text-[11px] font-mono-tabular font-bold">
                  {godMode ? 'مفعّل' : 'معطّل'}
                </span>
              </button>

              <button
                type="button"
                onClick={onFullRestore}
                className="p-3.5 rounded-xl bg-[#1c1814] hover:bg-[#26201a] border border-[#f5f0e8]/12 text-right flex items-center justify-between gap-2 text-xs font-bold text-[#f5f0e8] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 text-[#6bd498]" />
                  <span>استعادة كاملة للصحة والطاقة واللياقة</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onGrantShards(500)}
                className="p-3.5 rounded-xl bg-[#1a1526] hover:bg-[#241c36] border border-[#a855f7]/35 text-right flex items-center justify-between gap-2 text-xs font-bold text-[#f3e8ff] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#c084fc]" />
                  <span>إضافة +500 شظية ظل</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onGrantLevels(1)}
                className="p-3.5 rounded-xl bg-[#1c1814] hover:bg-[#26201a] border border-[#d4a359]/30 text-right flex items-center justify-between gap-2 text-xs font-bold text-[#fde68a] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#d4a359]" />
                  <span>ترقية المستوى +1 فوراً</span>
                </span>
              </button>

              <button
                type="button"
                onClick={onResetCooldowns}
                className="p-3.5 rounded-xl bg-[#141d29] hover:bg-[#1a2738] border border-[#38bdf8]/35 text-right flex items-center justify-between gap-2 text-xs font-bold text-[#e0f2fe] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#38bdf8]" />
                  <span>تصفير تبريد المهارات الخاصة</span>
                </span>
              </button>

              <button
                type="button"
                onClick={onResyncCatalog}
                className="p-3.5 rounded-xl bg-[#1c1814] hover:bg-[#26201a] border border-[#d4a359]/40 text-right flex items-center justify-between gap-2 text-xs font-bold text-[#f5f0e8] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-[#d4a359]" />
                  <span>مزامنة جميع موارد وعناصر اللعبة الآن</span>
                </span>
              </button>
            </div>
          </div>

          {/* Developer Studio Direct Entry */}
          <div className="pt-3 border-t border-[#f5f0e8]/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-bold text-[#f5f0e8]">إدارة العالم والمطورين والنسخ</span>
              <span className="text-[11px] text-[#9e9484]">
                دخول فوري بصلاحيات OWNER الكاملة باستخدام توثيق Google
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenDeveloperStudio}
              className="px-4 py-2.5 rounded-xl bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
            >
              <Code2 className="w-4 h-4" />
              <span>فتح استوديو المالك والمطورين</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
