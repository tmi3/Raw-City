import React from 'react';
import {
  Backpack,
  BedDouble,
  Building2,
  Heart,
  Home,
  Save,
  ShieldCheck,
  Snowflake,
  Tv,
  X,
} from 'lucide-react';
import { ActiveHomeId, HouseId } from '../types/game';
import { MASTER_HOUSE_SPEC, MEDIUM_HOUSE_SPEC } from '../world/houses';

interface PlayerHomeModalProps {
  hp: number;
  maxHp: number;
  stamina?: number;
  activeHomeId?: ActiveHomeId;
  ownedHouses?: HouseId[];
  onRest: () => void;
  onOpenWardrobe: () => void;
  onSaveProgress: () => void;
  onOpenTvCameras?: () => void;
  onOpenFridge?: () => void;
  onOpenGateGuards?: () => void;
  onOpenRealEstateShop?: () => void;
  onClose: () => void;
}

export const PlayerHomeModal: React.FC<PlayerHomeModalProps> = ({
  hp,
  maxHp,
  activeHomeId = 'default',
  ownedHouses = [],
  onRest,
  onOpenWardrobe,
  onSaveProgress,
  onOpenTvCameras,
  onOpenFridge,
  onOpenGateGuards,
  onOpenRealEstateShop,
  onClose,
}) => {
  const isMaster = activeHomeId === 'master-house' || ownedHouses.includes('master-house');
  const titleAr =
    activeHomeId === 'master-house'
      ? MASTER_HOUSE_SPEC.nameAr
      : activeHomeId === 'medium-house'
        ? MEDIUM_HOUSE_SPEC.nameAr
        : 'دارك الدمشقية';
  const subtitleAr =
    activeHomeId === 'master-house'
      ? 'قصر من طابقين مع كاميرات المدينة وبراد ذكي وحراسة الظلال'
      : activeHomeId === 'medium-house'
        ? 'منزلك الدمشقي المتوسط في سوق الحرير'
        : 'مقر إقامتك الشخصي في ساحة الياسمين';

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0a08]/86"
    >
      <div className="w-full max-w-md bg-[#161310] border border-[#d4a359]/35 rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#f5f0e8]/10 bg-[#12100d]">
          <div className="flex items-center gap-2.5">
            <Home className="w-5 h-5 text-[#d4a359]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#f5f0e8]">{titleAr}</h2>
              <p className="text-[11px] text-[#9e9484]">{subtitleAr}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 text-[#a89e8e] hover:text-[#f5f0e8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-2.5">
          <div className="p-3 rounded-lg bg-[#1c1814] border border-[#f5f0e8]/10 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-[#d5ccbe]">
              <Heart className="w-4 h-4 text-[#d9534f] fill-[#d9534f]" />
              الحالة الصحية:
            </span>
            <span className="font-mono-tabular font-bold text-[#f5f0e8]">
              {hp}/{maxHp}
            </span>
          </div>

          <button
            onClick={() => {
              onRest();
              onClose();
            }}
            className="w-full min-h-[44px] py-3 px-4 rounded-lg bg-[#3b8a60] hover:bg-[#469d6f] text-white text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              <BedDouble className="w-4 h-4" />
              الاستراحة والنوم (استعادة الصحة 100%)
            </span>
            <span>مجاني</span>
          </button>

          <button
            onClick={() => {
              onOpenWardrobe();
            }}
            className="w-full py-3 px-4 rounded-lg bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              <Backpack className="w-4 h-4" />
              فتح الخزانة وتبديل الملابس والمعدات
            </span>
            <span>الحقيبة</span>
          </button>

          {isMaster && (
            <div className="grid grid-cols-1 gap-2 pt-1 border-t border-[#f5f0e8]/10">
              {onOpenTvCameras && (
                <button
                  type="button"
                  onClick={onOpenTvCameras}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#132238] hover:bg-[#192f4d] text-[#bae6fd] border border-[#38bdf8]/35 text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Tv className="w-4 h-4 text-[#38bdf8]" />
                    فتح شاشة كاميرات المدينة
                  </span>
                  <span>11 كاميرا</span>
                </button>
              )}

              {onOpenFridge && (
                <button
                  type="button"
                  onClick={onOpenFridge}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#11242b] hover:bg-[#16313b] text-[#a5f3fc] border border-[#22d3ee]/35 text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Snowflake className="w-4 h-4 text-[#38bdf8]" />
                    فتح البراد وتناول طعامك
                  </span>
                  <span>المطبخ</span>
                </button>
              )}

              {onOpenGateGuards && (
                <button
                  type="button"
                  onClick={onOpenGateGuards}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#1c1330] hover:bg-[#271b42] text-[#e9d5ff] border border-[#a855f7]/35 text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#c084fc]" />
                    تعيين ظلال حراسة البوابة
                  </span>
                  <span>حارسان</span>
                </button>
              )}
            </div>
          )}

          {onOpenRealEstateShop && (
            <button
              type="button"
              onClick={onOpenRealEstateShop}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1d1822] hover:bg-[#282030] text-[#fde68a] border border-[#f59e0b]/30 text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#fbbf24]" />
                استعراض وشراء البيوت من المتجر
              </span>
              <span>العقارات</span>
            </button>
          )}

          <button
            onClick={onSaveProgress}
            className="w-full py-2.5 px-4 rounded-lg bg-[#221d18] hover:bg-[#2d261f] text-[#f5f0e8] border border-[#f5f0e8]/12 text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              <Save className="w-4 h-4 text-[#d4a359]" />
              حفظ التقدم في المنزل
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
