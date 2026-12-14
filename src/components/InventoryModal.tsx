import React, { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  ChevronDown,
  Coins,
  Crown,
  Footprints,
  Hammer,
  Heart,
  Package,
  Search,
  Shield,
  Shirt,
  Sparkles,
  Sword,
  Tag,
  Utensils,
  X,
} from 'lucide-react';
import { getItemImageUrl } from '../systems/itemThumbnails';
import { EquippedGear, GameItem, ItemCategory } from '../types/game';
import {
  CITADEL_ARMOR_MATERIAL_SPECS,
  CITADEL_CHEST_EPIC_ID,
  CITADEL_CHEST_LEGENDARY_ID,
  CITADEL_CHEST_RARE_ID,
  CITADEL_CHEST_SECRET_ID,
  CITADEL_PASSIVE_ARTIFACT_SPECS,
  CITADEL_SASUKE_CHEST_ID,
  CITADEL_SHADOW_MATERIAL_SPECS,
  CITADEL_SKILL_MATERIAL_SPECS,
  CITADEL_SWORD_MATERIAL_SPECS,
  CITADEL_UPGRADE_LIMITS,
  COINS_BOOST_2X_10M_ID,
  getEffectiveSwordDamage,
  LUCKY_BOX_K_ID,
  LUCKY_BOX_SSS_ID,
  MUZAN_TOKEN_ID,
  RAGNA_TOKEN_ID,
  S_RANK_CHEST_RARE_ID,
  UPGRADE_TOKEN_ID,
  XP_BOOST_2X_10M_ID,
} from '../world/items';

import { SHADOW_SELL_VALUES_BY_RANK } from '../world/shadows';

interface InventoryModalProps {
  inventory: GameItem[];
  equipped: EquippedGear;
  coins: number;
  hp: number;
  maxHp: number;
  level?: number;
  xp?: number;
  xpToNextLevel?: number;
  infiniteCoins?: boolean;
  isOwner?: boolean;
  onToggleEquip: (itemId: string) => void;
  onUseItem: (itemId: string) => void;
  onSellItem: (itemId: string) => void;
  onAutoAssignShadows?: () => void;
  onClose: () => void;
}

type FilterTab = 'all' | ItemCategory;
type InventorySortMode = 'default' | 'equipped-first' | 'qty-desc' | 'rarity-desc' | 'sell-desc';

const TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'sword', label: 'السيوف' },
  { id: 'hoodie', label: 'السترات' },
  { id: 'crown', label: 'التيجان' },
  { id: 'shirt', label: 'القمصان' },
  { id: 'pants', label: 'السراويل' },
  { id: 'shoes', label: 'الأحذية' },
  { id: 'food', label: 'الطعام' },
  { id: 'material', label: 'المواد' },
  { id: 'other', label: 'أغراض أخرى' },
];

const CATEGORY_LABEL_AR: Record<ItemCategory, string> = {
  hoodie: 'سترة',
  crown: 'تاج',
  shirt: 'قميص',
  pants: 'بنطال',
  shoes: 'حذاء',
  sword: 'سيف',
  food: 'طعام',
  material: 'مادة تطوير',
  other: 'غرض',
};

const RARITY_COLOR: Record<string, string> = {
  Common: 'text-[#b8b0cc]',
  Rare: 'text-[#67d4f5]',
  Epic: 'text-[#c084fc]',
  Legendary: 'text-[#fbbf24]',
};

const RARITY_ORDER: Record<string, number> = {
  Common: 1,
  Rare: 2,
  Epic: 3,
  Legendary: 4,
};

function getCategoryIcon(id: FilterTab): React.ReactNode {
  const cls = 'w-4 h-4 shrink-0';
  switch (id) {
    case 'all':
      return <Package className={cls} />;
    case 'sword':
      return <Sword className={cls} />;
    case 'hoodie':
      return <Shield className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
    case 'shirt':
    case 'pants':
      return <Shirt className={cls} />;
    case 'shoes':
      return <Footprints className={cls} />;
    case 'food':
      return <Utensils className={cls} />;
    case 'material':
      return <Hammer className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

function isShadowBagItem(item: GameItem): boolean {
  return (
    item.id === 'varkon-shadow' ||
    item.id.startsWith('varkon-shadow-') ||
    item.id === 'darkness-king-shadow' ||
    item.id.startsWith('darkness-king-shadow-') ||
    item.id === 'astral-titan-shadow' ||
    item.id === 'gojo-shadow-m-rank' ||
    item.id === 'itachi-shadow-m-plus' ||
    item.id.startsWith('itachi-shadow-m-plus-') ||
    item.id === 'muzan-shadow-k-plus' ||
    item.id === 'ragna-shadow-m-plus' ||
    item.id === 'toji-shadow' ||
    item.id === 'sasuke-shadow-k-plus' ||
    item.id === 'k-plus-shadow' ||
    item.id === 'elemental-monster-shadow' ||
    item.id.startsWith('shadow-war-boss-') ||
    item.id.startsWith('shadow-enemy-') ||
    item.id.startsWith('shadow-giant-') ||
    item.id.startsWith('redeem-')
  );
}

function isCitadelChestId(itemId: string): boolean {
  return (
    itemId === CITADEL_CHEST_RARE_ID ||
    itemId === CITADEL_CHEST_EPIC_ID ||
    itemId === CITADEL_CHEST_LEGENDARY_ID ||
    itemId === CITADEL_CHEST_SECRET_ID ||
    itemId === CITADEL_SASUKE_CHEST_ID
  );
}

function getShortStatSummary(item: GameItem): string {
  const parts: string[] = [];
  if (item.stats.damage !== undefined) {
    const effDmg = getEffectiveSwordDamage(item);
    const mult = (item.powerMultiplier ?? 1) > 1 ? ` (×${item.powerMultiplier})` : '';
    parts.push(`ضرر ${effDmg.toLocaleString('en-US')}${mult}`);
  }
  if (item.citadelDamageBonusPct && item.citadelDamageBonusPct > 0) {
    parts.push(`صقل +${item.citadelDamageBonusPct}%`);
  }
  if (item.stats.bonusHp !== undefined) {
    parts.push(`+${item.stats.bonusHp.toLocaleString('en-US')} صحة`);
  }
  if (item.stats.defense !== undefined) parts.push(`دفاع +${item.stats.defense}`);
  if (item.stats.healHp !== undefined) parts.push(`+${item.stats.healHp} صحة`);
  if (item.stats.upgradeBonus !== undefined) parts.push(`تطوير +${item.stats.upgradeBonus}`);
  if (item.stats.speedBonusPct !== undefined) parts.push(`سرعة +${item.stats.speedBonusPct}%`);
  if (CITADEL_PASSIVE_ARTIFACT_SPECS[item.id]) {
    parts.push('مفعّل تلقائياً');
  }
  if (parts.length === 0) return `${item.rarityAr} · ${CATEGORY_LABEL_AR[item.category]}`;
  return parts.slice(0, 2).join(' · ');
}

function getEffectiveSellPrice(item: GameItem): number {
  if (item.sellPrice > 0) return item.sellPrice;
  if (!isShadowBagItem(item)) return item.sellPrice;
  const r = item.rarityAr ?? '';
  const orderedRanks: Array<keyof typeof SHADOW_SELL_VALUES_BY_RANK> = [
    'Z+',
    'Z',
    'T++',
    'T+',
    'T',
    'G+',
    'G',
    'N+',
    'N',
    'M++',
    'M+',
    'M',
    'K+',
    'K',
    'SSS',
    'SS',
    'S',
    'A',
    'B',
    'C',
    'D',
    'E',
  ];
  for (const rank of orderedRanks) {
    if (r.includes(rank)) return SHADOW_SELL_VALUES_BY_RANK[rank];
  }
  return 500;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  inventory,
  equipped,
  coins,
  hp,
  maxHp,
  level = 1,
  xp = 0,
  xpToNextLevel = 250,
  infiniteCoins = true,
  isOwner = false,
  onToggleEquip,
  onUseItem,
  onSellItem,
  onAutoAssignShadows,
  onClose,
}) => {
  const hasUnlimitedCoins = isOwner || infiniteCoins;
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<InventorySortMode>('default');
  const [selectedId, setSelectedId] = useState<string | null>(
    inventory[0]?.id ?? null,
  );
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const isEquipped = (item: GameItem) =>
    (item.category === 'hoodie' && equipped.hoodieId === item.id) ||
    (item.category === 'shirt' && equipped.shirtId === item.id) ||
    (item.category === 'pants' && equipped.pantsId === item.id) ||
    (item.category === 'shoes' && equipped.shoesId === item.id) ||
    (item.category === 'sword' && equipped.swordId === item.id) ||
    (item.category === 'crown' && equipped.crownId === item.id);

  const isEquipableCategory = (cat: ItemCategory) =>
    cat === 'hoodie' ||
    cat === 'crown' ||
    cat === 'shirt' ||
    cat === 'pants' ||
    cat === 'shoes' ||
    cat === 'sword';

  const filteredItems = useMemo(() => {
    let items =
      activeTab === 'all'
        ? [...inventory]
        : inventory.filter((item) => item.category === activeTab);

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      items = items.filter(
        (i) =>
          i.nameAr.toLowerCase().includes(q) ||
          i.name.toLowerCase().includes(q) ||
          i.descriptionAr.toLowerCase().includes(q) ||
          CATEGORY_LABEL_AR[i.category].includes(q),
      );
    }

    if (sortMode === 'equipped-first') {
      items.sort((a, b) => Number(isEquipped(b)) - Number(isEquipped(a)));
    } else if (sortMode === 'qty-desc') {
      items.sort((a, b) => (b.quantity ?? 1) - (a.quantity ?? 1));
    } else if (sortMode === 'rarity-desc') {
      items.sort((a, b) => (RARITY_ORDER[b.rarity] ?? 0) - (RARITY_ORDER[a.rarity] ?? 0));
    } else if (sortMode === 'sell-desc') {
      items.sort((a, b) => b.sellPrice - a.sellPrice);
    }

    return items;
  }, [inventory, activeTab, searchQuery, sortMode, equipped]);

  useEffect(() => {
    if (filteredItems.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !filteredItems.some((i) => i.id === selectedId)) {
      setSelectedId(filteredItems[0].id);
    }
  }, [filteredItems, selectedId]);

  const selectedItem =
    filteredItems.find((i) => i.id === selectedId) ?? filteredItems[0] ?? null;

  const equippedHoodie = inventory.find((i) => i.id === equipped.hoodieId) ?? null;
  const equippedCrown = inventory.find((i) => i.id === equipped.crownId) ?? null;
  const equippedShirt = inventory.find((i) => i.id === equipped.shirtId) ?? null;
  const equippedPants = inventory.find((i) => i.id === equipped.pantsId) ?? null;
  const equippedShoes = inventory.find((i) => i.id === equipped.shoesId) ?? null;
  const equippedSword = inventory.find((i) => i.id === equipped.swordId) ?? null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#040308]/94 overflow-hidden"
    >
      <div className="w-full max-w-6xl bg-[#0b0813] border border-[#7c3aed]/35 rounded-2xl shadow-[0_0_50px_rgba(88,28,135,0.28)] overflow-hidden flex flex-col h-[94vh] max-h-[860px]">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#7c3aed]/25 bg-gradient-to-l from-[#140e26] via-[#0e0a1a] to-[#0a0712] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#7e22ce]/35 to-[#3b0764]/50 border border-[#a855f7]/55 shadow-[0_0_18px_rgba(168,85,247,0.32)] flex items-center justify-center shrink-0">
              <Backpack className="w-5 h-5 text-[#e9d5ff]" />
            </div>
            <div className="flex flex-col min-w-0">
              <h2 className="font-display text-base sm:text-xl font-extrabold text-[#f8f6ff] truncate">
                الحقيبة والمعدات
              </h2>
              <span className="text-[11px] text-[#a79bc2] truncate font-mono-tabular">
                المستوى {level} ({xp}/{xpToNextLevel} XP) · {inventory.length} عنصر
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#111b19] border border-[#34d399]/35 text-xs font-mono-tabular text-[#6ee7b7] font-bold">
              <Heart className="w-3.5 h-3.5 fill-[#34d399]" />
              <span>
                {hp}/{maxHp}
              </span>
            </div>

            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-mono-tabular font-bold ${
                hasUnlimitedCoins
                  ? 'bg-[#140f24] border-[#8b5cf6]/45 text-[#fde68a]'
                  : coins < 0
                    ? 'bg-[#261119] border-[#fb7185]/45 text-[#fda4af]'
                    : 'bg-[#130f1e] border-[#8b5cf6]/35 text-[#fde68a]'
              }`}
            >
              <Coins className="w-4 h-4 text-[#facc15] shrink-0" />
              <span className="whitespace-nowrap">
                {isOwner
                  ? '∞ غير محدود'
                  : hasUnlimitedCoins
                    ? '∞ لا نهائية'
                    : coins.toLocaleString('en-US')}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الحقيبة"
              className="w-10 h-10 rounded-xl bg-[#130f1f] hover:bg-[#1e1733] border border-[#8b5cf6]/30 text-[#c4b5fd] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Equipped Loadout Strip (6 slots) */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#0c0916] border-b border-[#7c3aed]/20 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 shrink-0">
          {(
            [
              { label: 'السترة', item: equippedHoodie, fallback: 'افتراضية', icon: 'shield' },
              { label: 'التاج', item: equippedCrown, fallback: 'بدون تاج', icon: 'shield' },
              { label: 'القميص', item: equippedShirt, fallback: 'قميص عادي', icon: 'shield' },
              { label: 'البنطال', item: equippedPants, fallback: 'بنطال عادي', icon: 'shield' },
              { label: 'الحذاء', item: equippedShoes, fallback: 'حذاء عادي', icon: 'shield' },
              { label: 'السلاح', item: equippedSword, fallback: 'بدون سلاح', icon: 'sword' },
            ] as const
          ).map((slot) => (
            <button
              key={slot.label}
              type="button"
              onClick={() => {
                if (slot.item) {
                  setActiveTab('all');
                  setSelectedId(slot.item.id);
                }
              }}
              className={`px-2.5 py-1.5 rounded-xl bg-[#120e1e] border text-right flex items-center gap-2 min-w-0 transition-colors ${
                slot.item
                  ? 'border-[#8b5cf6]/35 hover:border-[#a855f7]/70 cursor-pointer'
                  : 'border-[#7c3aed]/15 cursor-default opacity-75'
              }`}
            >
              {slot.item && !imgErrors[slot.item.id] ? (
                <img
                  src={getItemImageUrl(slot.item.id)}
                  alt={slot.item.nameAr}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-contain bg-[#090710] border border-[#7c3aed]/25 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#090710] border border-[#7c3aed]/20 flex items-center justify-center shrink-0">
                  {slot.icon === 'sword' ? (
                    <Sword className="w-3.5 h-3.5 text-[#7a6f96]" />
                  ) : (
                    <Shield className="w-3.5 h-3.5 text-[#7a6f96]" />
                  )}
                </div>
              )}
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] text-[#8b7fa8]">{slot.label}</span>
                <span className="text-[11px] font-bold text-[#f3e8ff] truncate">
                  {slot.item ? slot.item.nameAr : slot.fallback}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Main Responsive Three-Zone Body */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto overflow-x-hidden lg:overflow-hidden">
          {/* Zone 1: Categories Sidebar */}
          <aside className="lg:w-52 shrink-0 bg-[#0d0a17] border-b lg:border-b-0 lg:border-l border-[#7c3aed]/25 p-3 sm:p-4 lg:overflow-y-auto overflow-x-hidden">
            <nav aria-label="تصنيفات الحقيبة" className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-col gap-1.5">
              {TABS.map((tab) => {
                const count =
                  tab.id === 'all'
                    ? inventory.length
                    : inventory.filter((i) => i.category === tab.id).length;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer text-right ${
                      active
                        ? 'bg-gradient-to-l from-[#7e22ce] via-[#6d28d9] to-[#4c1d95] text-white border border-[#a855f7]/70 shadow-[0_0_16px_rgba(126,34,206,0.42)]'
                        : 'bg-[#120e1e]/70 lg:bg-transparent hover:bg-[#181229] text-[#a79bc2] hover:text-[#f3e8ff] border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {getCategoryIcon(tab.id)}
                      <span className="truncate">{tab.label}</span>
                    </span>
                    <span
                      className={`text-[11px] font-mono-tabular shrink-0 ${
                        active ? 'text-[#e9d5ff]' : 'text-[#6e6487]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Zone 2 & 3 */}
          <div className="flex-1 min-w-0 flex flex-col lg:flex-row lg:overflow-hidden">
            {/* Zone 2: Search, Sort & Item Cards Grid */}
            <section className="flex-1 min-w-0 flex flex-col lg:overflow-hidden bg-[#090710]">
              {/* Search & Sort Controls */}
              <div className="p-3 sm:p-4 border-b border-[#7c3aed]/20 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-[#8b7fa8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث في الحقيبة..."
                    aria-label="ابحث في الحقيبة"
                    className="w-full min-h-[42px] pr-10 pl-8 py-2 rounded-xl bg-[#120e1e] border border-[#7c3aed]/30 focus:border-[#a855f7] focus:outline-none text-xs sm:text-sm text-[#f5f3ff] placeholder-[#786e91]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="مسح البحث"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8b7fa8] hover:text-white p-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="relative sm:w-44 shrink-0">
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as InventorySortMode)}
                    aria-label="الفرز حسب التصنيف أو الكمية"
                    className="w-full min-h-[42px] appearance-none pr-3.5 pl-9 py-2 rounded-xl bg-[#120e1e] border border-[#7c3aed]/30 focus:border-[#a855f7] focus:outline-none text-xs font-bold text-[#e9d5ff] cursor-pointer"
                  >
                    <option value="default">الكل · افتراضي</option>
                    <option value="equipped-first">المجهز أولاً</option>
                    <option value="qty-desc">الكمية: الأعلى</option>
                    <option value="rarity-desc">الندرة: الأعلى</option>
                    <option value="sell-desc">القيمة: الأعلى</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#a79bc2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {onAutoAssignShadows && (
                  <button
                    type="button"
                    data-testid="inventory-auto-assign-btn"
                    onClick={onAutoAssignShadows}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-gradient-to-l from-[#0284c7] to-[#7e22ce] hover:brightness-110 border border-[#38bdf8]/50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#fde047]" />
                    <span>AUTO ASSIGN</span>
                  </button>
                )}
              </div>

              {/* Equal Cards Grid */}
              <div className="flex-1 lg:overflow-y-auto overflow-x-hidden p-3 sm:p-4">
                {filteredItems.length === 0 ? (
                  <div className="min-h-[240px] flex flex-col items-center justify-center text-center p-6 gap-2.5">
                    <Backpack className="w-10 h-10 text-[#6d5f8d]" />
                    <span className="text-sm sm:text-base font-bold text-[#f5f3ff]">
                      {searchQuery.trim()
                        ? 'لا توجد عناصر مطابقة لبحثك'
                        : 'لا توجد عناصر في هذا القسم'}
                    </span>
                    <span className="text-xs text-[#9c90b8] max-w-sm leading-relaxed">
                      زر المتاجر في ساحة الياسمين أو افتح صناديق الساحة لجمع الملابس والطعام والسيوف.
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {filteredItems.map((item) => {
                      const active = selectedItem?.id === item.id;
                      const eq = isEquipped(item);
                      const equipable = isEquipableCategory(item.category);
                      const isShadowItem = isShadowBagItem(item);
                      const isPassiveArtifact = Boolean(CITADEL_PASSIVE_ARTIFACT_SPECS[item.id]);
                      const actionLabel = equipable
                        ? eq
                          ? 'إزالة'
                          : 'تجهيز'
                        : isShadowItem
                          ? 'استدعاء'
                          : item.category === 'food'
                            ? 'تناول'
                            : item.id === RAGNA_TOKEN_ID
                              ? 'تفعيل ×2'
                              : item.id === UPGRADE_TOKEN_ID
                                ? 'تطوير مجاني'
                                : CITADEL_SWORD_MATERIAL_SPECS[item.id]
                                  ? 'صقل السيف'
                                  : CITADEL_SHADOW_MATERIAL_SPECS[item.id]
                                    ? 'تطوير الظل'
                                    : CITADEL_ARMOR_MATERIAL_SPECS[item.id]
                                      ? 'تدعيم الدرع'
                                      : CITADEL_SKILL_MATERIAL_SPECS[item.id]
                                        ? 'تطوير المهارات'
                                        : isPassiveArtifact
                                          ? 'مفعّل تلقائياً'
                                          : item.id === LUCKY_BOX_K_ID ||
                                              item.id === LUCKY_BOX_SSS_ID ||
                                              isCitadelChestId(item.id)
                                            ? 'فتح الصندوق'
                                            : item.id === MUZAN_TOKEN_ID
                                              ? 'للمتجر'
                                              : 'استخدام';

                      return (
                        <div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedId(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedId(item.id);
                            }
                          }}
                          className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 text-center select-none ${
                            active
                              ? 'bg-[#171128] border-[#a855f7] shadow-[0_0_22px_rgba(168,85,247,0.34)]'
                              : 'bg-[#110d1c] hover:bg-[#161125] border-[#7c3aed]/25 hover:border-[#8b5cf6]/50'
                          }`}
                        >
                          {/* Image Frame */}
                          <div className="relative h-24 w-full rounded-xl bg-[#090710] border border-[#7c3aed]/20 flex items-center justify-center overflow-hidden p-1.5">
                            {!imgErrors[item.id] ? (
                              <img
                                src={getItemImageUrl(item.id)}
                                alt={item.nameAr}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setImgErrors((prev) => ({ ...prev, [item.id]: true }))
                                }
                                className="w-20 h-20 object-contain rounded-lg"
                              />
                            ) : (
                              <Package className="w-9 h-9 text-[#8b5cf6]" />
                            )}

                            {item.quantity > 1 && (
                              <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#0a0812]/95 border border-[#8b5cf6]/45 text-[10px] font-mono-tabular font-bold text-[#e9d5ff]">
                                ×{item.quantity}
                              </span>
                            )}

                            {eq && (
                              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#7e22ce] border border-[#c084fc]/60 text-[10px] font-bold text-white">
                                مجهز
                              </span>
                            )}

                            {isShadowItem && (
                              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#1e1b4b] border border-[#38bdf8]/65 text-[10px] font-bold text-[#bae6fd]">
                                ظل مستخرج
                              </span>
                            )}

                            {isPassiveArtifact && (
                              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#0c2d23] border border-[#34d399]/65 text-[10px] font-bold text-[#6ee7b7]">
                                أثر نشط
                              </span>
                            )}

                            {(item.powerMultiplier ?? 1) > 1 && (
                              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#4c0519] border border-[#f43f5e]/75 text-[10px] font-mono-tabular font-extrabold text-[#fda4af]">
                                ×{item.powerMultiplier}
                              </span>
                            )}
                          </div>

                          {/* Item Name & Stat */}
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <h3 className="text-xs sm:text-sm font-bold text-[#f8f6ff] truncate leading-snug">
                              {item.nameAr}
                              {item.upgradeLevel ? ` +${item.upgradeLevel}` : ''}
                            </h3>
                            <span
                              className={`text-[11px] truncate ${
                                RARITY_COLOR[item.rarity] ?? 'text-[#a79bc2]'
                              }`}
                            >
                              {getShortStatSummary(item)}
                            </span>
                          </div>

                          {/* Bottom Row: Sell Price & Action Button */}
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#7c3aed]/15">
                            <div
                              title={`سعر البيع: ${getEffectiveSellPrice(item).toLocaleString('en-US')} د.س`}
                              className="px-2 py-1.5 rounded-lg bg-[#090710] border border-[#7c3aed]/25 flex items-center gap-1 text-[11px] font-mono-tabular font-bold text-[#fde68a] shrink-0"
                            >
                              <Coins className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                              <span>{getEffectiveSellPrice(item).toLocaleString('en-US')}</span>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(item.id);
                                if (equipable) {
                                  onToggleEquip(item.id);
                                } else {
                                  onUseItem(item.id);
                                }
                              }}
                              className={`flex-1 min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                                equipable && eq
                                  ? 'bg-[#1b2938] hover:bg-[#233549] text-[#bae6fd] border border-[#38bdf8]/40'
                                  : 'bg-gradient-to-l from-[#7e22ce] to-[#6d28d9] hover:from-[#9333ea] hover:to-[#7c3aed] text-white shadow-[0_2px_10px_rgba(126,34,206,0.35)]'
                              }`}
                            >
                              {actionLabel}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* Zone 3: Selected Item Details Sidebar */}
            <aside className="lg:w-[320px] xl:w-[345px] shrink-0 bg-[#0d0a17] border-t lg:border-t-0 lg:border-r border-[#7c3aed]/25 p-4 sm:p-5 lg:overflow-y-auto overflow-x-hidden flex flex-col justify-between gap-4">
              {selectedItem ? (
                <>
                  <div className="flex flex-col gap-3.5">
                    {/* Title & Meta */}
                    <div className="text-center flex flex-col gap-1">
                      <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#f8f6ff] leading-snug">
                        {selectedItem.nameAr}
                        {selectedItem.upgradeLevel ? ` (+${selectedItem.upgradeLevel})` : ''}
                      </h3>
                      <div className="text-[11px] font-semibold flex items-center justify-center gap-1.5">
                        <span className={RARITY_COLOR[selectedItem.rarity] ?? 'text-[#c4b5fd]'}>
                          {selectedItem.rarityAr}
                        </span>
                        <span className="text-[#5e5378]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#a79bc2]">
                          {CATEGORY_LABEL_AR[selectedItem.category]}
                        </span>
                        <span className="text-[#5e5378]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#e9d5ff] font-mono-tabular">
                          الكمية: {selectedItem.quantity}
                        </span>
                      </div>
                    </div>

                    {/* Large Showcase Image */}
                    <div className="w-36 h-36 sm:w-44 sm:h-44 mx-auto rounded-2xl bg-[#080610] border border-[#8b5cf6]/35 p-3 flex items-center justify-center shadow-[0_0_28px_rgba(109,40,217,0.22)]">
                      {!imgErrors[selectedItem.id] ? (
                        <img
                          src={getItemImageUrl(selectedItem.id)}
                          alt={selectedItem.nameAr}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImgErrors((prev) => ({ ...prev, [selectedItem.id]: true }))
                          }
                          className="w-full h-full object-contain rounded-xl"
                        />
                      ) : (
                        <Package className="w-14 h-14 text-[#8b5cf6]" />
                      )}
                    </div>

                    {/* Description */}
                    <p className="text-xs sm:text-[13px] text-[#d4cae8] leading-relaxed text-center">
                      {selectedItem.descriptionAr}
                    </p>

                    {/* Hairline Stats */}
                    <div className="pt-3 border-t border-[#7c3aed]/20 flex flex-col gap-1.5 text-xs">
                      {selectedItem.stats.damage !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">
                            {(selectedItem.powerMultiplier ?? 1) > 1
                              ? 'قوة الضرر (×2 راغنا)'
                              : 'قوة الضرر'}
                          </span>
                          <span className="font-mono-tabular font-bold text-[#fde68a]">
                            {getEffectiveSwordDamage(selectedItem).toLocaleString('en-US')}
                          </span>
                        </div>
                      )}
                      {(selectedItem.citadelDamageBonusPct ?? 0) > 0 && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">صقل القلعة (الضرر)</span>
                          <span className="font-mono-tabular font-bold text-[#fbbf24]">
                            +{selectedItem.citadelDamageBonusPct}% (
                            {selectedItem.citadelEnhanceCount ?? 0}/
                            {CITADEL_UPGRADE_LIMITS.maxSwordEnhanceCount})
                          </span>
                        </div>
                      )}
                      {selectedItem.category === 'hoodie' &&
                        (selectedItem.citadelEnhanceCount ?? 0) > 0 && (
                          <div className="flex justify-between">
                            <span className="text-[#9c90b8]">تدعيم القلعة</span>
                            <span className="font-mono-tabular font-bold text-[#7dd3fc]">
                              {selectedItem.citadelEnhanceCount}/
                              {CITADEL_UPGRADE_LIMITS.maxArmorEnhanceCount}
                            </span>
                          </div>
                        )}
                      {selectedItem.stats.attackSpeed !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">سرعة الهجوم</span>
                          <span className="font-mono-tabular font-semibold text-[#f3e8ff]">
                            {selectedItem.stats.attackSpeed.toFixed(2)}×
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.defense !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">الدفاع</span>
                          <span className="font-mono-tabular font-bold text-[#7dd3fc]">
                            +{selectedItem.stats.defense}
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.fixedMaxHp !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">الصحة القصوى</span>
                          <span className="font-mono-tabular font-bold text-[#e879f9]">
                            {selectedItem.stats.fixedMaxHp} HP
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.fixedMaxHp === undefined &&
                        selectedItem.stats.hpMultiplier !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-[#9c90b8]">مضاعف الصحة</span>
                            <span className="font-mono-tabular font-bold text-[#e879f9]">
                              ×{selectedItem.stats.hpMultiplier}
                            </span>
                          </div>
                        )}
                      {selectedItem.stats.maxHpBonusPct !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">زيادة الصحة القصوى</span>
                          <span className="font-mono-tabular font-bold text-[#c084fc]">
                            +{selectedItem.stats.maxHpBonusPct}%
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.bonusHp !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">صحة إضافية</span>
                          <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                            +{selectedItem.stats.bonusHp.toLocaleString('en-US')}
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.defensePct !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">نسبة الدفاع</span>
                          <span className="font-mono-tabular font-bold text-[#7dd3fc]">
                            +{selectedItem.stats.defensePct}%
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.attackPowerPct !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">قوة الهجوم</span>
                          <span className="font-mono-tabular font-bold text-[#fde68a]">
                            +{selectedItem.stats.attackPowerPct}%
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.swordDamagePct !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">ضرر السيف الإضافي</span>
                          <span className="font-mono-tabular font-bold text-[#fde68a]">
                            +{selectedItem.stats.swordDamagePct}%
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.specialEnergyPct !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">طاقة خاصة</span>
                          <span className="font-mono-tabular font-bold text-[#67d4f5]">
                            +{selectedItem.stats.specialEnergyPct}%
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.speedBonusPct !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">زيادة السرعة</span>
                          <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                            +{selectedItem.stats.speedBonusPct}%
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.healHp !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">استعادة الصحة</span>
                          <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                            +{selectedItem.stats.healHp}
                          </span>
                        </div>
                      )}
                      {selectedItem.stats.upgradeBonus !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-[#9c90b8]">مكافأة التطوير</span>
                          <span className="font-mono-tabular font-bold text-[#c084fc]">
                            +{selectedItem.stats.upgradeBonus}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-[#9c90b8]">الوزن</span>
                        <span className="font-mono-tabular text-[#b8b0cc]">
                          {selectedItem.stats.weightKg.toFixed(1)} كغ
                        </span>
                      </div>
                    </div>

                    {selectedItem.specialAbility ? (
                      <div className="pt-2.5 border-t border-[#7c3aed]/20 flex flex-col gap-1 text-xs">
                        <div className="flex items-center justify-between font-bold text-[#c084fc]">
                          <span className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            {selectedItem.specialAbility.nameAr}
                          </span>
                          <span className="font-mono-tabular text-[11px]">
                            {selectedItem.specialAbility.cooldownSec} ث
                          </span>
                        </div>
                        <p className="text-[11px] text-[#b8b0cc] leading-relaxed">
                          {selectedItem.specialAbility.descriptionAr}
                        </p>
                      </div>
                    ) : (
                      <div className="text-[11px] text-[#7a6f96] text-center">
                        بدون قدرة قتالية خاصة
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-[#7c3aed]/25 flex flex-col gap-2">
                    {isEquipableCategory(selectedItem.category) && (
                      <button
                        type="button"
                        onClick={() => onToggleEquip(selectedItem.id)}
                        className={`w-full min-h-[46px] py-2.5 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          isEquipped(selectedItem)
                            ? 'bg-[#1a2636] hover:bg-[#223247] text-[#bae6fd] border border-[#38bdf8]/45'
                            : 'bg-gradient-to-l from-[#7e22ce] via-[#6d28d9] to-[#5b21b6] hover:from-[#9333ea] hover:via-[#7c3aed] hover:to-[#6d28d9] text-white shadow-[0_4px_20px_rgba(126,34,206,0.45)]'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {isEquipped(selectedItem) ? 'إزالة التجهيز' : 'تجهيز على الشخصية'}
                        </span>
                      </button>
                    )}

                    {selectedItem.id === MUZAN_TOKEN_ID ? (
                      <div className="w-full py-2.5 px-3 rounded-xl text-xs font-extrabold text-center bg-[#2b0914] border border-[#fb7185]/45 text-[#fecdd3] leading-relaxed">
                        عملة موزان (MUZAN TOKEN) — اجمع 3 توكنات مع 1,000,000 د.س لشراء MUZAN TWIN BLADES من متجر السيوف
                      </div>
                    ) : (
                      <>
                        {CITADEL_PASSIVE_ARTIFACT_SPECS[selectedItem.id] && (
                          <div className="w-full py-2 px-3 rounded-xl text-[11px] font-bold text-center bg-[#0c2d23] border border-[#34d399]/50 text-[#a7f3d0] leading-relaxed">
                            أثر نادر مفعّل تلقائياً — يمنح تعزيزه المتوازن طالما يوجد في الحقيبة
                          </div>
                        )}
                        {(selectedItem.category === 'food' ||
                          selectedItem.category === 'material' ||
                          selectedItem.category === 'other') && (
                          <button
                            type="button"
                            onClick={() => onUseItem(selectedItem.id)}
                            className="w-full min-h-[46px] py-2.5 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 bg-gradient-to-l from-[#7e22ce] via-[#6d28d9] to-[#5b21b6] hover:from-[#9333ea] hover:via-[#7c3aed] hover:to-[#6d28d9] text-white shadow-[0_4px_20px_rgba(126,34,206,0.45)] transition-all cursor-pointer"
                          >
                            {selectedItem.category === 'food' ? (
                              <>
                                <Utensils className="w-4 h-4" />
                                <span>تناول الآن</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4" />
                                <span>
                                  {isShadowBagItem(selectedItem)
                                    ? 'استدعاء / إخفاء الظل'
                                    : selectedItem.id === RAGNA_TOKEN_ID
                                      ? 'تفعيل رمز راغنا (مضاعفة ×2)'
                                      : selectedItem.id === UPGRADE_TOKEN_ID
                                        ? 'تطوير مجاني +1 للمعدات المرتداة'
                                        : CITADEL_SWORD_MATERIAL_SPECS[selectedItem.id]
                                          ? `صقل السيف المجهّز (+${CITADEL_SWORD_MATERIAL_SPECS[selectedItem.id].pctBonus}% ضرر)`
                                          : CITADEL_SHADOW_MATERIAL_SPECS[selectedItem.id]
                                            ? `تطوير الظل المجهّز (+${CITADEL_SHADOW_MATERIAL_SPECS[selectedItem.id].attackPct}% هجوم)`
                                            : CITADEL_ARMOR_MATERIAL_SPECS[selectedItem.id]
                                              ? `تدعيم الدرع المجهّز (+${CITADEL_ARMOR_MATERIAL_SPECS[selectedItem.id].defense} دفاع)`
                                              : CITADEL_SKILL_MATERIAL_SPECS[selectedItem.id]
                                                ? `تطوير المهارات (+${CITADEL_SKILL_MATERIAL_SPECS[selectedItem.id].skillDamagePct}% ضرر · -${CITADEL_SKILL_MATERIAL_SPECS[selectedItem.id].cooldownReductionPct}% انتظار)`
                                                : CITADEL_PASSIVE_ARTIFACT_SPECS[selectedItem.id]
                                                  ? 'معاينة الأثر (مفعّل تلقائياً)'
                                                  : selectedItem.id === CITADEL_SASUKE_CHEST_ID
                                                    ? 'فتح صندوق ساسكي الخاص'
                                                    : isCitadelChestId(selectedItem.id)
                                                      ? `فتح ${selectedItem.nameAr}`
                                                      : selectedItem.id === LUCKY_BOX_K_ID
                                                        ? 'فتح صندوق حظ K'
                                                        : selectedItem.id === LUCKY_BOX_SSS_ID
                                                          ? 'فتح صندوق حظ SSS'
                                                          : selectedItem.id === COINS_BOOST_2X_10M_ID
                                                            ? 'تفعيل تعزيز ×2 عملات (10 د)'
                                                            : selectedItem.id === XP_BOOST_2X_10M_ID
                                                              ? 'تفعيل تعزيز ×2 XP (10 د)'
                                                              : selectedItem.id === S_RANK_CHEST_RARE_ID
                                                                ? 'فتح صندوق S-RANK النادر'
                                                                : 'استخدام'}
                                </span>
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          data-testid={`inventory-sell-${selectedItem.id}`}
                          onClick={() => onSellItem(selectedItem.id)}
                          className="w-full min-h-[42px] py-2 px-4 rounded-xl text-xs font-bold bg-[#140f22] hover:bg-[#1e1633] text-[#fde68a] border border-[#8b5cf6]/30 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Tag className="w-3.5 h-3.5 text-[#facc15]" />
                          <span>
                            بيع ({getEffectiveSellPrice(selectedItem).toLocaleString('en-US')} د.س)
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center gap-2 text-xs text-[#8b7fa8]">
                  <Backpack className="w-8 h-8 text-[#6d28d9]" />
                  <span>اختر عنصراً لعرض تفاصيله وإدارته</span>
                </div>
              )}
            </aside>
          </div>
        </div>

        {/* Footer */}
        <footer className="px-4 sm:px-6 py-2.5 bg-[#0a0712] border-t border-[#7c3aed]/20 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-[#8b7fa8] truncate">
            اختصارات الحاسوب: 1 السيف · 2 السترة · R القدرة الخاصة · X قدرة السترة · C مراوغة
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 py-1.5 bg-[#19132b] hover:bg-[#241b3d] border border-[#8b5cf6]/35 text-[#f3e8ff] text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0"
          >
            إغلاق
          </button>
        </footer>
      </div>
    </div>
  );
};
