import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  Check,
  ChevronDown,
  Coins,
  Footprints,
  Ghost,
  Hammer,
  Heart,
  Home,
  Lock,
  Minus,
  Navigation,
  Package,
  Plus,
  Search,
  Shield,
  Shirt,
  ShoppingCart,
  Sparkles,
  Sword,
  Tag,
  Utensils,
  X,
} from 'lucide-react';
import {
  getShadowEffectivePower,
  getShadowRankIndex,
  SHADOW_SELL_VALUES_BY_RANK,
  SHADOW_SHOP_CATALOG,
  ShadowShopOffer,
} from '../world/shadows';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import { getItemImageUrl } from '../systems/itemThumbnails';
import {
  ActiveHomeId,
  CityMission,
  EquippedGear,
  GameItem,
  HouseId,
  ItemCategory,
  ShadowCompanion,
  ShopType,
} from '../types/game';
import { HOUSE_CATALOG, HouseSpec } from '../world/houses';
import {
  DIMENSION_CUTTER_SWORD_ID,
  getEffectiveSwordDamage,
  getUpgradePreview,
  INFINITY_SWORD_ID,
  IRON_CHAIN_SWORD_ID,
  ITEM_CATALOG,
  JASMINE_TEA_ID,
  MUZAN_TWIN_BLADES_ID,
  QAMAR_DRINK_ID,
  SHOP_INVENTORIES,
  VOID_DESTROYER_SWORD_ID,
} from '../world/items';

interface ShopModalProps {
  shopType: ShopType;
  npcNameAr: string;
  buildingNameAr: string;
  coins: number;
  playerLevel?: number;
  shadowShards?: number;
  hp: number;
  maxHp: number;
  inventory: GameItem[];
  equipped: EquippedGear;
  shadows?: ShadowCompanion[];
  missions: CityMission[];
  ownedHouses?: HouseId[];
  activeHomeId?: ActiveHomeId;
  infiniteCoins?: boolean;
  isOwner?: boolean;
  onBuyItem: (itemId: string, consumeImmediately?: boolean, quantity?: number) => void;
  onBuyHouse?: (houseId: HouseId) => { ok: boolean; messageAr: string };
  onSelectActiveHome?: (houseId: ActiveHomeId) => void;
  onTeleportToHouse?: (houseId: HouseId) => void;
  onToggleEquip: (itemId: string) => void;
  onUpgradeItem: (itemId: string) => void;
  onBuyShadow?: (sourceEnemyId: string) => { ok: boolean; messageAr: string } | void;
  onSellShadow?: (shadowId: string) => { ok: boolean; coinsEarned: number; messageAr: string } | void;
  onClaimMission: (missionId: string) => void;
  onClose: () => void;
}

type SortMode = 'default' | 'price-asc' | 'price-desc' | 'rarity-desc' | 'owned-first';

type SidebarFilterId =
  | 'all'
  | 'missions'
  | 'drinks'
  | 'meals'
  | 'rank-k'
  | 'rank-ss-s'
  | 'rank-a-b'
  | 'rank-c-e'
  | ItemCategory;

interface SidebarEntry {
  id: SidebarFilterId;
  label: string;
  count: number;
}

const UNIFIED_STORE_SECTIONS: Array<{
  shopType: ShopType;
  labelAr: string;
  keeperNameAr: string;
}> = [
  { shopType: 'hoodie', labelAr: 'السيوف والهودي', keeperNameAr: 'الأستاذ كريم' },
  { shopType: 'food', labelAr: 'الطعام والمشروبات', keeperNameAr: 'المعلم أبو صبحي' },
  { shopType: 'clothing', labelAr: 'الأزياء والملابس', keeperNameAr: 'السيدة سلمى' },
  { shopType: 'shadows', labelAr: 'ركن الظلال', keeperNameAr: 'أمين الظلال زيد' },
  { shopType: 'houses', labelAr: 'العقارات والبيوت', keeperNameAr: 'المهندس سامر' },
];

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

const CATEGORY_LABEL_AR: Record<ItemCategory, string> = {
  hoodie: 'سترة',
  crown: 'تاج',
  shirt: 'قميص',
  pants: 'بنطال',
  shoes: 'حذاء',
  sword: 'سيف',
  food: 'طعام',
  material: 'مادة تطوير',
  other: 'مورد',
};

const CATEGORY_PLURAL_AR: Record<ItemCategory, string> = {
  hoodie: 'السترات',
  crown: 'التيجان',
  shirt: 'القمصان',
  pants: 'السراويل',
  shoes: 'الأحذية',
  sword: 'السيوف والأسلحة',
  food: 'الطعام والمشروبات',
  material: 'مواد التطوير',
  other: 'عناصر خاصة',
};

const DRINK_IDS = new Set<string>([JASMINE_TEA_ID, QAMAR_DRINK_ID]);

function isDrinkItem(item: GameItem): boolean {
  return item.category === 'food' && DRINK_IDS.has(item.id);
}

function getSectionIcon(shopType: ShopType): React.ReactNode {
  const cls = 'w-4 h-4 shrink-0';
  switch (shopType) {
    case 'hoodie':
      return <Sword className={cls} />;
    case 'food':
      return <Utensils className={cls} />;
    case 'clothing':
      return <Shirt className={cls} />;
    case 'shadows':
      return <Ghost className={cls} />;
    case 'houses':
      return <Home className={cls} />;
    default:
      return <ShoppingCart className={cls} />;
  }
}

function getCategoryIcon(id: SidebarFilterId): React.ReactNode {
  const cls = 'w-4 h-4 shrink-0';
  switch (id) {
    case 'all':
      return <Package className={cls} />;
    case 'sword':
      return <Sword className={cls} />;
    case 'material':
      return <Hammer className={cls} />;
    case 'hoodie':
    case 'crown':
      return <Shield className={cls} />;
    case 'shirt':
    case 'pants':
      return <Shirt className={cls} />;
    case 'shoes':
      return <Footprints className={cls} />;
    case 'food':
    case 'meals':
    case 'drinks':
      return <Utensils className={cls} />;
    case 'missions':
      return <Award className={cls} />;
    case 'rank-k':
    case 'rank-ss-s':
    case 'rank-a-b':
    case 'rank-c-e':
      return <Ghost className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

const DEFAULT_CATEGORY_GROUP_ORDER: Record<ItemCategory, number> = {
  sword: 1,
  hoodie: 2,
  crown: 3,
  shirt: 4,
  pants: 5,
  shoes: 6,
  food: 7,
  material: 8,
  other: 9,
};

function getItemPowerScore(item: GameItem): number {
  const s = item.stats;
  if (item.category === 'sword') {
    return getEffectiveSwordDamage(item);
  }
  if (
    item.category === 'hoodie' ||
    item.category === 'crown' ||
    item.category === 'shirt' ||
    item.category === 'pants' ||
    item.category === 'shoes'
  ) {
    return (
      (s.defense ?? 0) * 100 +
      (s.bonusHp ?? 0) +
      (s.fixedMaxHp ?? 0) +
      (s.defensePct ?? 0) * 80 +
      (s.attackPowerPct ?? 0) * 80 +
      (s.swordDamagePct ?? 0) * 80 +
      (s.speedBonusPct ?? 0) * 40
    );
  }
  if (item.category === 'food') {
    return s.healHp ?? 0;
  }
  if (item.category === 'material') {
    return (s.upgradeBonus ?? 0) * 100 + (item.buyPrice ?? item.sellPrice * 2);
  }
  return (s.healHp ?? 0) * 10 + (item.buyPrice ?? item.sellPrice * 2);
}

function compareShopItemsAscending(a: GameItem, b: GameItem, shopType: ShopType): number {
  if (shopType === 'hoodie' || shopType === 'upgrade') {
    const groupDiff =
      (DEFAULT_CATEGORY_GROUP_ORDER[a.category] ?? 99) -
      (DEFAULT_CATEGORY_GROUP_ORDER[b.category] ?? 99);
    if (groupDiff !== 0) return groupDiff;
  }

  const priceA = a.buyPrice ?? a.sellPrice * 2;
  const priceB = b.buyPrice ?? b.sellPrice * 2;
  const powerA = getItemPowerScore(a);
  const powerB = getItemPowerScore(b);
  const levelA = a.requiredLevel ?? 0;
  const levelB = b.requiredLevel ?? 0;

  if (shopType === 'upgrade') {
    return powerA - powerB || levelA - levelB || priceA - priceB;
  }

  return priceA - priceB || powerA - powerB || levelA - levelB;
}

function getShortStatSummary(item: GameItem): string {
  const parts: string[] = [];
  if (item.stats.damage !== undefined) {
    const effDmg = getEffectiveSwordDamage(item);
    const mult = (item.powerMultiplier ?? 1) > 1 ? ` (×${item.powerMultiplier})` : '';
    parts.push(`ضرر ${effDmg.toLocaleString('en-US')}${mult}`);
  }
  if (item.stats.bonusHp !== undefined) {
    parts.push(`+${item.stats.bonusHp.toLocaleString('en-US')} صحة`);
  }
  if (item.stats.fixedMaxHp !== undefined) {
    parts.push(`+${item.stats.fixedMaxHp.toLocaleString('en-US')} صحة`);
  }
  if (item.stats.defense !== undefined) parts.push(`دفاع +${item.stats.defense}`);
  if (item.stats.healHp !== undefined) parts.push(`+${item.stats.healHp} صحة`);
  if (item.stats.upgradeBonus !== undefined) parts.push(`تطوير +${item.stats.upgradeBonus}`);
  if (item.stats.speedBonusPct !== undefined) parts.push(`سرعة +${item.stats.speedBonusPct}%`);
  if (parts.length === 0) return CATEGORY_LABEL_AR[item.category];
  return parts.slice(0, 2).join(' · ');
}

export const ShopModal: React.FC<ShopModalProps> = ({
  shopType,
  npcNameAr,
  buildingNameAr,
  coins,
  playerLevel = 1,
  shadowShards = 0,
  hp,
  maxHp,
  inventory,
  equipped,
  shadows = [],
  missions,
  ownedHouses = [],
  activeHomeId = 'default',
  infiniteCoins = true,
  isOwner = false,
  onBuyItem,
  onBuyHouse,
  onSelectActiveHome,
  onTeleportToHouse,
  onToggleEquip,
  onUpgradeItem,
  onBuyShadow,
  onSellShadow,
  onClaimMission,
  onClose,
}) => {
  const hasUnlimitedCoins = isOwner || infiniteCoins || IS_DEVELOPER_TEST_MODE;
  const isUnifiedGrandStore =
    buildingNameAr === 'المتجر' ||
    shopType === 'hoodie' ||
    shopType === 'food' ||
    shopType === 'clothing' ||
    shopType === 'shadows' ||
    shopType === 'houses';

  const [activeShopType, setActiveShopType] = useState<ShopType>(shopType);
  const [shadowShopTab, setShadowShopTab] = useState<'buy' | 'sell'>('buy');
  const [sidebarFilter, setSidebarFilter] = useState<SidebarFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [buyQuantity, setBuyQuantity] = useState<number>(1);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const claimingMissionIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setActiveShopType(shopType);
  }, [shopType]);

  useEffect(() => {
    setSidebarFilter('all');
    setSearchQuery('');
    setSortMode('default');
    setBuyQuantity(1);
    setSelectedId(null);
    if (activeShopType === 'shadows') {
      setShadowShopTab('buy');
    }
  }, [activeShopType]);

  const activeSectionMeta = useMemo(
    () => UNIFIED_STORE_SECTIONS.find((s) => s.shopType === activeShopType) ?? null,
    [activeShopType],
  );

  const displayedTitleAr = isUnifiedGrandStore
    ? `المتجر · ${activeSectionMeta?.labelAr ?? buildingNameAr}`
    : buildingNameAr;
  const displayedKeeperAr = isUnifiedGrandStore
    ? (activeSectionMeta?.keeperNameAr ?? npcNameAr)
    : npcNameAr;

  const baseShopItems = useMemo(() => {
    if (activeShopType === 'shadows') return [];
    if (activeShopType === 'upgrade') {
      return inventory.filter((i) => i.category === 'sword' || i.category === 'hoodie');
    }
    const ids = SHOP_INVENTORIES[activeShopType] ?? [];
    return ids.map((id) => ITEM_CATALOG[id]).filter(Boolean);
  }, [activeShopType, inventory]);

  const ownedShadowSourceSet = useMemo(
    () => new Set(shadows.map((s) => s.sourceEnemyId)),
    [shadows],
  );
  const ownedShadowIdSet = useMemo(
    () => new Set(shadows.map((s) => s.id)),
    [shadows],
  );

  const buyableShadows = useMemo(
    () =>
      SHADOW_SHOP_CATALOG.map((offer) => ({
        offer,
        isOwned: ownedShadowSourceSet.has(offer.sourceEnemyId) || ownedShadowIdSet.has(offer.id),
      })),
    [ownedShadowSourceSet, ownedShadowIdSet],
  );

  const sellableShadows = useMemo(() => {
    const bagIds = new Set(inventory.map((it) => it.id));
    return shadows.map((s) => ({
      shadow: s,
      sellPrice: SHADOW_SELL_VALUES_BY_RANK[s.rank] ?? 500,
      effectivePower: getShadowEffectivePower(s),
      inBag: bagIds.has(s.id),
    }));
  }, [shadows, inventory]);

  const sidebarEntries = useMemo<SidebarEntry[]>(() => {
    if (activeShopType === 'shadows') {
      const rankItems: Array<{ rank: ShadowShopOffer['rank'] }> =
        shadowShopTab === 'buy'
          ? buyableShadows.map(({ offer }) => ({ rank: offer.rank }))
          : sellableShadows.map(({ shadow }) => ({ rank: shadow.rank }));
      const entries: SidebarEntry[] = [
        { id: 'all', label: 'كل الظلال', count: rankItems.length },
      ];
      const kCount = rankItems.filter(
        ({ rank }) => getShadowRankIndex(rank) >= getShadowRankIndex('K'),
      ).length;
      const ssCount = rankItems.filter(
        ({ rank }) => rank === 'SSS' || rank === 'SS' || rank === 'S',
      ).length;
      const abCount = rankItems.filter(({ rank }) => rank === 'A' || rank === 'B').length;
      const ceCount = rankItems.filter(
        ({ rank }) => rank === 'C' || rank === 'D' || rank === 'E',
      ).length;
      if (kCount > 0) entries.push({ id: 'rank-k', label: 'رتب K .. Z+', count: kCount });
      if (ssCount > 0) entries.push({ id: 'rank-ss-s', label: 'رتب SSS / SS / S', count: ssCount });
      if (abCount > 0) entries.push({ id: 'rank-a-b', label: 'رتب A / B', count: abCount });
      if (ceCount > 0) entries.push({ id: 'rank-c-e', label: 'رتب C / D / E', count: ceCount });
      return entries;
    }

    const entries: SidebarEntry[] = [
      { id: 'all', label: 'الكل', count: baseShopItems.length },
    ];

    if (activeShopType === 'food') {
      const mealCount = baseShopItems.filter((i) => !isDrinkItem(i)).length;
      const drinkCount = baseShopItems.filter((i) => isDrinkItem(i)).length;
      if (mealCount > 0) entries.push({ id: 'meals', label: 'الوجبات والحلويات', count: mealCount });
      if (drinkCount > 0) entries.push({ id: 'drinks', label: 'المشروبات', count: drinkCount });
    } else {
      const categoryOrder: ItemCategory[] = [
        'sword',
        'hoodie',
        'shirt',
        'pants',
        'shoes',
        'crown',
        'material',
        'food',
        'other',
      ];
      for (const cat of categoryOrder) {
        const count = baseShopItems.filter((i) => i.category === cat).length;
        if (count > 0) {
          entries.push({ id: cat, label: CATEGORY_PLURAL_AR[cat], count });
        }
      }
    }

    if (activeShopType === 'market') {
      entries.push({
        id: 'missions',
        label: 'مهمات المدينة',
        count: missions.filter((m) => !m.completed).length,
      });
    }

    return entries;
  }, [baseShopItems, activeShopType, missions, buyableShadows, sellableShadows, shadowShopTab]);

  const filteredShadowOffers = useMemo(() => {
    if (activeShopType !== 'shadows' || shadowShopTab !== 'buy') return [];
    let list = [...buyableShadows];
    if (sidebarFilter === 'rank-k') {
      list = list.filter(({ offer }) => getShadowRankIndex(offer.rank) >= getShadowRankIndex('K'));
    } else if (sidebarFilter === 'rank-ss-s') {
      list = list.filter(({ offer }) => offer.rank === 'SSS' || offer.rank === 'SS' || offer.rank === 'S');
    } else if (sidebarFilter === 'rank-a-b') {
      list = list.filter(({ offer }) => offer.rank === 'A' || offer.rank === 'B');
    } else if (sidebarFilter === 'rank-c-e') {
      list = list.filter(({ offer }) => offer.rank === 'C' || offer.rank === 'D' || offer.rank === 'E');
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        ({ offer }) =>
          offer.nameAr.toLowerCase().includes(q) ||
          offer.nameEn.toLowerCase().includes(q) ||
          offer.rankAr.toLowerCase().includes(q) ||
          offer.roleAr.toLowerCase().includes(q),
      );
    }

    if (sortMode === 'price-asc') {
      list.sort(
        (a, b) =>
          a.offer.buyPrice - b.offer.buyPrice ||
          getShadowRankIndex(a.offer.rank) - getShadowRankIndex(b.offer.rank) ||
          a.offer.attackPower - b.offer.attackPower,
      );
    } else if (sortMode === 'price-desc') {
      list.sort((a, b) => b.offer.buyPrice - a.offer.buyPrice);
    } else if (sortMode === 'rarity-desc') {
      list.sort(
        (a, b) =>
          getShadowRankIndex(b.offer.rank) - getShadowRankIndex(a.offer.rank) ||
          b.offer.attackPower - a.offer.attackPower,
      );
    } else if (sortMode === 'owned-first') {
      list.sort((a, b) => Number(b.isOwned) - Number(a.isOwned) || a.offer.buyPrice - b.offer.buyPrice);
    } else {
      list.sort(
        (a, b) =>
          getShadowRankIndex(a.offer.rank) - getShadowRankIndex(b.offer.rank) ||
          a.offer.attackPower - b.offer.attackPower ||
          a.offer.buyPrice - b.offer.buyPrice,
      );
    }
    return list;
  }, [activeShopType, shadowShopTab, buyableShadows, sidebarFilter, searchQuery, sortMode]);

  const filteredShadows = useMemo(() => {
    if (activeShopType !== 'shadows' || shadowShopTab !== 'sell') return [];
    let list = [...sellableShadows];
    if (sidebarFilter === 'rank-k') {
      list = list.filter(({ shadow }) => getShadowRankIndex(shadow.rank) >= getShadowRankIndex('K'));
    } else if (sidebarFilter === 'rank-ss-s') {
      list = list.filter(({ shadow }) => shadow.rank === 'SSS' || shadow.rank === 'SS' || shadow.rank === 'S');
    } else if (sidebarFilter === 'rank-a-b') {
      list = list.filter(({ shadow }) => shadow.rank === 'A' || shadow.rank === 'B');
    } else if (sidebarFilter === 'rank-c-e') {
      list = list.filter(({ shadow }) => shadow.rank === 'C' || shadow.rank === 'D' || shadow.rank === 'E');
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        ({ shadow }) =>
          shadow.nameAr.toLowerCase().includes(q) ||
          shadow.nameEn.toLowerCase().includes(q) ||
          shadow.rankAr.toLowerCase().includes(q) ||
          shadow.roleAr.toLowerCase().includes(q),
      );
    }

    if (sortMode === 'price-asc') {
      list.sort((a, b) => a.sellPrice - b.sellPrice || a.effectivePower - b.effectivePower);
    } else if (sortMode === 'price-desc') {
      list.sort((a, b) => b.sellPrice - a.sellPrice);
    } else if (sortMode === 'rarity-desc') {
      list.sort(
        (a, b) =>
          getShadowRankIndex(b.shadow.rank) - getShadowRankIndex(a.shadow.rank) ||
          b.effectivePower - a.effectivePower,
      );
    } else {
      list.sort(
        (a, b) =>
          getShadowRankIndex(a.shadow.rank) - getShadowRankIndex(b.shadow.rank) ||
          a.effectivePower - b.effectivePower ||
          a.sellPrice - b.sellPrice,
      );
    }
    return list;
  }, [activeShopType, shadowShopTab, sellableShadows, sidebarFilter, searchQuery, sortMode]);

  const filteredItems = useMemo(() => {
    if (activeShopType === 'shadows' || sidebarFilter === 'missions') return [];

    let items = [...baseShopItems];

    if (sidebarFilter === 'meals') {
      items = items.filter((i) => !isDrinkItem(i));
    } else if (sidebarFilter === 'drinks') {
      items = items.filter((i) => isDrinkItem(i));
    } else if (sidebarFilter !== 'all') {
      items = items.filter((i) => i.category === sidebarFilter);
    }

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

    if (sortMode === 'price-asc') {
      items.sort(
        (a, b) =>
          (a.buyPrice ?? a.sellPrice * 2) - (b.buyPrice ?? b.sellPrice * 2) ||
          getItemPowerScore(a) - getItemPowerScore(b),
      );
    } else if (sortMode === 'price-desc') {
      items.sort(
        (a, b) =>
          (b.buyPrice ?? b.sellPrice * 2) - (a.buyPrice ?? a.sellPrice * 2) ||
          getItemPowerScore(b) - getItemPowerScore(a),
      );
    } else if (sortMode === 'rarity-desc') {
      items.sort(
        (a, b) =>
          (RARITY_ORDER[b.rarity] ?? 0) - (RARITY_ORDER[a.rarity] ?? 0) ||
          getItemPowerScore(b) - getItemPowerScore(a),
      );
    } else if (sortMode === 'owned-first') {
      const ownedSet = new Set(inventory.map((inv) => inv.id));
      items.sort(
        (a, b) =>
          Number(ownedSet.has(b.id)) - Number(ownedSet.has(a.id)) ||
          compareShopItemsAscending(a, b, activeShopType),
      );
    } else {
      items.sort((a, b) => compareShopItemsAscending(a, b, activeShopType));
    }

    return items;
  }, [activeShopType, baseShopItems, sidebarFilter, searchQuery, sortMode, inventory]);

  useEffect(() => {
    if (activeShopType === 'shadows') {
      if (shadowShopTab === 'buy') {
        if (filteredShadowOffers.length === 0) {
          setSelectedId(null);
          return;
        }
        if (
          !selectedId ||
          !filteredShadowOffers.some((entry) => entry.offer.sourceEnemyId === selectedId)
        ) {
          setSelectedId(filteredShadowOffers[0].offer.sourceEnemyId);
        }
        return;
      }
      if (filteredShadows.length === 0) {
        setSelectedId(null);
        return;
      }
      if (!selectedId || !filteredShadows.some((entry) => entry.shadow.id === selectedId)) {
        setSelectedId(filteredShadows[0].shadow.id);
      }
      return;
    }
    if (filteredItems.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !filteredItems.some((i) => i.id === selectedId)) {
      setSelectedId(filteredItems[0].id);
    }
  }, [activeShopType, shadowShopTab, filteredItems, filteredShadowOffers, filteredShadows, selectedId]);

  useEffect(() => {
    setBuyQuantity(1);
  }, [selectedId]);

  const selectedShadowOffer =
    activeShopType === 'shadows' && shadowShopTab === 'buy'
      ? filteredShadowOffers.find((entry) => entry.offer.sourceEnemyId === selectedId) ??
        filteredShadowOffers[0] ??
        null
      : null;

  const selectedShadowEntry =
    activeShopType === 'shadows' && shadowShopTab === 'sell'
      ? filteredShadows.find((entry) => entry.shadow.id === selectedId) ?? filteredShadows[0] ?? null
      : null;

  const selectedItem =
    activeShopType !== 'shadows'
      ? filteredItems.find((i) => i.id === selectedId) ?? filteredItems[0] ?? null
      : null;

  const { ownedById, quantityById } = useMemo(() => {
    const map = new Map<string, GameItem>();
    const qtyMap = new Map<string, number>();
    for (const item of inventory) {
      if (!map.has(item.id)) map.set(item.id, item);
      qtyMap.set(item.id, (qtyMap.get(item.id) ?? 0) + Math.max(1, item.quantity ?? 1));
    }
    return { ownedById: map, quantityById: qtyMap };
  }, [inventory]);

  const isEquipped = (item: GameItem) =>
    (item.category === 'hoodie' && equipped.hoodieId === item.id) ||
    (item.category === 'shirt' && equipped.shirtId === item.id) ||
    (item.category === 'pants' && equipped.pantsId === item.id) ||
    (item.category === 'shoes' && equipped.shoesId === item.id) ||
    (item.category === 'sword' && equipped.swordId === item.id) ||
    (item.category === 'crown' && equipped.crownId === item.id);

  const isWearableOrSword = (cat: ItemCategory) =>
    cat === 'hoodie' ||
    cat === 'shirt' ||
    cat === 'pants' ||
    cat === 'shoes' ||
    cat === 'sword' ||
    cat === 'crown';

  const selectedOwnedItem = selectedItem ? ownedById.get(selectedItem.id) ?? null : null;
  const selectedUpgradePreview =
    activeShopType === 'upgrade' && selectedOwnedItem ? getUpgradePreview(selectedOwnedItem) : null;
  const isSelectedStackable =
    selectedItem !== null && activeShopType !== 'upgrade' && !isWearableOrSword(selectedItem.category);
  const selectedUnitPrice = selectedItem
    ? (selectedItem.buyPrice ?? selectedItem.sellPrice * 2)
    : 0;
  const selectedTotalPrice = selectedUnitPrice * (isSelectedStackable ? buyQuantity : 1);

  const selectedRequiredLevel = selectedItem?.requiredLevel ?? 0;
  const isSelectedLevelGated = activeShopType !== 'upgrade' && selectedRequiredLevel > 0;
  const isSelectedLevelLocked =
    !IS_DEVELOPER_TEST_MODE && isSelectedLevelGated && playerLevel < selectedRequiredLevel;
  const selectedTokenReq = activeShopType !== 'upgrade' ? selectedItem?.requiredTokens : undefined;
  const selectedOwnedTokens = selectedTokenReq ? (quantityById.get(selectedTokenReq.itemId) ?? 0) : 0;
  const selectedRequiredTokens = selectedTokenReq
    ? selectedTokenReq.count * (isSelectedStackable ? buyQuantity : 1)
    : 0;
  const canAffordSelectedTokens =
    IS_DEVELOPER_TEST_MODE || !selectedTokenReq || selectedOwnedTokens >= selectedRequiredTokens;
  const canBypassSelectedCoins =
    IS_DEVELOPER_TEST_MODE ||
    (isSelectedLevelGated || Boolean(selectedTokenReq) ? isOwner : hasUnlimitedCoins);
  const canAffordSelectedCoins = canBypassSelectedCoins || coins >= selectedTotalPrice;
  const showNumericCoinBalance =
    !isOwner &&
    !IS_DEVELOPER_TEST_MODE &&
    (activeShopType === 'hoodie' ||
      activeShopType === 'shadows' ||
      baseShopItems.some((i) => (i.requiredLevel ?? 0) > 0 || Boolean(i.requiredTokens)));

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#040308]/94 overflow-hidden"
    >
      <div className="w-full max-w-[97vw] xl:max-w-[1440px] bg-[#0b0813] border border-[#7c3aed]/35 rounded-2xl shadow-[0_0_50px_rgba(88,28,135,0.28)] overflow-hidden flex flex-col h-[94vh] max-h-[880px]">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#7c3aed]/25 bg-gradient-to-l from-[#140e26] via-[#0e0a1a] to-[#0a0712] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#7e22ce]/35 to-[#3b0764]/50 border border-[#a855f7]/55 shadow-[0_0_18px_rgba(168,85,247,0.32)] flex items-center justify-center shrink-0">
              <ShoppingCart className="w-5 h-5 text-[#e9d5ff]" />
            </div>
            <div className="flex flex-col min-w-0">
              <h2 className="font-display text-base sm:text-xl font-extrabold text-[#f8f6ff] truncate">
                {displayedTitleAr}
              </h2>
              <span className="text-[11px] text-[#a79bc2] truncate">
                البائع المسؤول: {displayedKeeperAr}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#111526] border border-[#38bdf8]/35 text-xs font-mono-tabular text-[#7dd3fc] font-bold"
              data-testid="shop-player-level"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
              <span className="whitespace-nowrap">المستوى {playerLevel}</span>
            </div>

            {activeShopType === 'food' && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#111b19] border border-[#34d399]/35 text-xs font-mono-tabular text-[#6ee7b7] font-bold">
                <Heart className="w-3.5 h-3.5 fill-[#34d399]" />
                <span>
                  {hp}/{maxHp}
                </span>
              </div>
            )}

            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-mono-tabular font-bold ${
                hasUnlimitedCoins && !showNumericCoinBalance
                  ? 'bg-[#140f24] border-[#8b5cf6]/45 text-[#fde68a]'
                  : coins < 0
                    ? 'bg-[#261119] border-[#fb7185]/45 text-[#fda4af]'
                    : 'bg-[#130f1e] border-[#8b5cf6]/35 text-[#fde68a]'
              }`}
              data-testid="shop-coins-balance"
            >
              <Coins className="w-4 h-4 text-[#facc15] shrink-0" />
              <span className="whitespace-nowrap">
                {isOwner
                  ? '∞ غير محدود'
                  : hasUnlimitedCoins && !showNumericCoinBalance
                    ? '∞ لا نهائية'
                    : `${coins.toLocaleString('en-US')} د.س`}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المتجر"
              className="w-10 h-10 rounded-xl bg-[#130f1f] hover:bg-[#1e1733] border border-[#8b5cf6]/30 text-[#c4b5fd] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Department Switcher inside Unified Store "المتجر" */}
        {isUnifiedGrandStore && (
          <div className="px-4 sm:px-6 py-2.5 border-b border-[#7c3aed]/20 bg-[#0d0917] flex flex-wrap items-center gap-2 shrink-0">
            {UNIFIED_STORE_SECTIONS.map((sec) => {
              const active = activeShopType === sec.shopType;
              return (
                <button
                  key={sec.shopType}
                  type="button"
                  onClick={() => setActiveShopType(sec.shopType)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-l from-[#7e22ce] via-[#6d28d9] to-[#4c1d95] text-white border border-[#a855f7]/70 shadow-[0_0_16px_rgba(126,34,206,0.4)]'
                      : 'bg-[#130f20] hover:bg-[#1b142e] text-[#b4a7d1] hover:text-white border border-[#7c3aed]/25'
                  }`}
                >
                  {getSectionIcon(sec.shopType)}
                  <span>{sec.labelAr}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Main Responsive Body */}
        {activeShopType === 'houses' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-[#090710]">
            <div className="max-w-5xl mx-auto flex flex-col gap-4">
              <div className="rounded-2xl bg-gradient-to-l from-[#171128] to-[#110d1e] border border-[#7c3aed]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-[#f8f6ff]">
                    مكتب العقارات والقصور الملكية · مدينة كيرو
                  </h3>
                  <p className="text-xs text-[#b8b0cc] mt-0.5 leading-relaxed">
                    كل منزل موجود فعلياً في المدينة لكنه مقفل حتى تشتريه — وعند الشراء يتم رسبونك داخله مباشرة ويصبح مقر إقامتك الرسمي.
                  </p>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-[#0b0815] border border-[#8b5cf6]/35 text-xs font-bold text-[#e9d5ff] shrink-0">
                  المملوك: {ownedHouses.length}/{HOUSE_CATALOG.length} منازل
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {HOUSE_CATALOG.map((house: HouseSpec) => {
                  const isOwned = ownedHouses.includes(house.id);
                  const isActiveSpawn = activeHomeId === house.id;
                  const canAfford = hasUnlimitedCoins || coins >= house.price;
                  const isMaster = house.id === 'master-house';
                  return (
                    <div
                      key={house.id}
                      data-testid={`house-card-${house.id}`}
                      className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 transition-all ${
                        isMaster
                          ? 'bg-gradient-to-b from-[#171127] to-[#0e0a18] border-[#f59e0b]/45 shadow-[0_0_28px_rgba(245,158,11,0.12)]'
                          : 'bg-gradient-to-b from-[#121424] to-[#0b0c16] border-[#38bdf8]/40'
                      }`}
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${
                                isMaster
                                  ? 'bg-[#281b0c] border-[#f59e0b]/60 text-[#fbbf24]'
                                  : 'bg-[#0e2030] border-[#38bdf8]/55 text-[#38bdf8]'
                              }`}
                            >
                              <Home className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-display text-base sm:text-lg font-extrabold text-[#f8f6ff] truncate">
                                {house.nameAr}
                              </h4>
                              <span className="text-[11px] font-bold text-[#a79bc2]">
                                {house.badgeAr} · {house.districtAr}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 flex items-center gap-1 ${
                              isOwned
                                ? 'bg-[#122a20] border border-[#34d399]/50 text-[#6ee7b7]'
                                : 'bg-[#211524] border border-[#fb7185]/40 text-[#fda4af]'
                            }`}
                          >
                            {isOwned ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>مملوك</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>مقفل حتى الشراء</span>
                              </>
                            )}
                          </span>
                        </div>

                        <p className="text-xs text-[#d4cae8] leading-relaxed">
                          {house.subtitleAr}
                        </p>

                        <div className="rounded-xl bg-[#090710]/90 border border-[#7c3aed]/20 p-3 flex flex-col gap-1.5">
                          <span className="text-[11px] font-extrabold text-[#e9d5ff] mb-0.5">
                            مواصفات ومميزات العقار:
                          </span>
                          {house.featuresAr.map((feat, i) => (
                            <div
                              key={i}
                              className="text-[11px] text-[#b8b0cc] flex items-start gap-2 leading-snug"
                            >
                              <span
                                className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${
                                  isMaster ? 'bg-[#fbbf24]' : 'bg-[#38bdf8]'
                                }`}
                              />
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#7c3aed]/20 flex flex-col gap-2">
                        {!isOwned ? (
                          <button
                            type="button"
                            data-testid={`buy-house-${house.id}`}
                            disabled={!canAfford || !onBuyHouse}
                            onClick={() => {
                              const res = onBuyHouse?.(house.id);
                              if (res?.ok) {
                                onClose();
                              }
                            }}
                            className={`w-full min-h-[48px] py-3 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2.5 transition-all ${
                              canAfford && onBuyHouse
                                ? isMaster
                                  ? 'bg-gradient-to-l from-[#d97706] via-[#f59e0b] to-[#b45309] hover:from-[#f59e0b] hover:to-[#d97706] text-[#140e04] shadow-[0_4px_20px_rgba(245,158,11,0.35)] cursor-pointer'
                                  : 'bg-gradient-to-l from-[#0284c7] via-[#0ea5e9] to-[#0369a1] hover:from-[#0ea5e9] hover:to-[#0284c7] text-white shadow-[0_4px_20px_rgba(14,165,233,0.35)] cursor-pointer'
                                : 'bg-[#1a1526] text-[#73698c] border border-[#7c3aed]/15 cursor-not-allowed'
                            }`}
                          >
                            <span>شراء والانتقال لداخل المنزل</span>
                            <span className="flex items-center gap-1 font-mono-tabular">
                              <Coins className="w-4 h-4" />
                              {house.price.toLocaleString('en-US')} د.س
                            </span>
                          </button>
                        ) : (
                          <div className="flex flex-col sm:flex-row gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onTeleportToHouse?.(house.id);
                                onClose();
                              }}
                              className="flex-1 min-h-[44px] py-2.5 px-3 rounded-xl bg-gradient-to-l from-[#7e22ce] to-[#6d28d9] hover:from-[#9333ea] hover:to-[#7c3aed] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                            >
                              <Navigation className="w-4 h-4" />
                              <span>الدخول للمنزل الآن</span>
                            </button>

                            <button
                              type="button"
                              disabled={isActiveSpawn}
                              onClick={() => onSelectActiveHome?.(house.id)}
                              className={`flex-1 min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                                isActiveSpawn
                                  ? 'bg-[#122a20] border border-[#34d399]/50 text-[#6ee7b7] cursor-default'
                                  : 'bg-[#171229] hover:bg-[#221a3d] border border-[#a855f7]/40 text-[#e9d5ff] cursor-pointer'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                              <span>
                                {isActiveSpawn ? 'نقطة الرسبون النشطة ✓' : 'تعيين كنقطة الرسبون'}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto overflow-x-hidden lg:overflow-hidden">
          {/* Zone 1: Categories Sidebar */}
          <aside className="lg:w-44 xl:w-48 shrink-0 bg-[#0d0a17] border-b lg:border-b-0 lg:border-l border-[#7c3aed]/25 p-2.5 sm:p-3 lg:overflow-y-auto overflow-x-hidden">
            <nav aria-label="تصنيفات المتجر" className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-col gap-1.5">
              {sidebarEntries.map((entry) => {
                const active = sidebarFilter === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSidebarFilter(entry.id)}
                    className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer text-right ${
                      active
                        ? 'bg-gradient-to-l from-[#7e22ce] via-[#6d28d9] to-[#4c1d95] text-white border border-[#a855f7]/70 shadow-[0_0_16px_rgba(126,34,206,0.42)]'
                        : 'bg-[#120e1e]/70 lg:bg-transparent hover:bg-[#181229] text-[#a79bc2] hover:text-[#f3e8ff] border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {getCategoryIcon(entry.id)}
                      <span className="truncate">{entry.label}</span>
                    </span>
                    <span
                      className={`text-[11px] font-mono-tabular shrink-0 ${
                        active ? 'text-[#e9d5ff]' : 'text-[#6e6487]'
                      }`}
                    >
                      {entry.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Zone 2 & 3 Content */}
          {sidebarFilter === 'missions' && activeShopType === 'market' ? (
            <div className="flex-1 min-w-0 lg:overflow-y-auto overflow-x-hidden p-4 sm:p-5 bg-[#090710]">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 items-stretch">
                {missions.map((m) => {
                  const isDone = m.completed;
                  return (
                    <div
                      key={m.id}
                      className="h-full p-3.5 rounded-xl bg-[#120e1f] border border-[#7c3aed]/25 flex flex-col justify-between gap-3"
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm sm:text-base font-bold text-[#f8f6ff]">
                            {m.titleAr}
                          </h3>
                          <span className="text-xs sm:text-sm font-mono-tabular text-[#fde68a] font-bold shrink-0">
                            +{m.rewardCoins} د.س
                          </span>
                        </div>
                        <p className="text-xs text-[#b8b0cc] leading-relaxed">{m.descriptionAr}</p>
                        <span className="text-xs text-[#c084fc] font-semibold">
                          التقدم: {m.progressTextAr}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (isDone || claimingMissionIdsRef.current.has(m.id)) return;
                          claimingMissionIdsRef.current.add(m.id);
                          onClaimMission(m.id);
                          window.setTimeout(() => {
                            claimingMissionIdsRef.current.delete(m.id);
                          }, 450);
                        }}
                        disabled={isDone}
                        className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-bold transition-colors ${
                          isDone
                            ? 'bg-[#122620] text-[#6ee7b7] border border-[#34d399]/35 cursor-default'
                            : 'bg-gradient-to-l from-[#7e22ce] to-[#6d28d9] hover:from-[#9333ea] hover:to-[#7c3aed] text-white cursor-pointer'
                        }`}
                      >
                        {isDone ? 'تم استلام المكافأة ✓' : 'استلام المكافأة'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1 min-w-0 flex flex-col lg:flex-row lg:overflow-hidden">
              {/* Zone 2: Search, Category Sort & Product Grid */}
              <section className="flex-1 min-w-0 flex flex-col lg:overflow-hidden bg-[#090710]">
                {/* Search & Sort Controls */}
                <div className="p-3 sm:p-4 border-b border-[#7c3aed]/20 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-[#8b7fa8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        activeShopType === 'shadows'
                          ? 'ابحث عن ظل أو رتبة...'
                          : 'ابحث عن مورد أو غرض...'
                      }
                      aria-label="ابحث في المتجر"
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
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      aria-label="الفرز حسب التصنيف أو السعر"
                      className="w-full min-h-[42px] appearance-none pr-3.5 pl-9 py-2 rounded-xl bg-[#120e1e] border border-[#7c3aed]/30 focus:border-[#a855f7] focus:outline-none text-xs font-bold text-[#e9d5ff] cursor-pointer"
                    >
                      <option value="default">الترتيب: الأضعف للأقوى</option>
                      <option value="price-asc">السعر: الأقل أولاً</option>
                      <option value="price-desc">السعر: الأعلى أولاً</option>
                      <option value="rarity-desc">
                        {activeShopType === 'shadows' ? 'الرتبة: الأعلى' : 'الندرة: الأعلى'}
                      </option>
                      <option value="owned-first">المملوك أولاً</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#a79bc2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Equal Product / Shadow Cards Grid */}
                <div className="flex-1 lg:overflow-y-auto overflow-x-hidden p-3 sm:p-4">
                  {activeShopType === 'shadows' ? (
                    <div className="flex flex-col gap-3">
                      <div className="px-4 py-3 rounded-2xl bg-gradient-to-l from-[#1a102b] to-[#110c1f] border border-[#8b5cf6]/40 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5">
                          <Ghost className="w-5 h-5 text-[#c084fc] shrink-0" />
                          <div className="flex flex-col">
                            <span className="text-xs sm:text-sm font-extrabold text-[#f5f3ff]">
                              {shadowShopTab === 'buy'
                                ? 'سوق الظلال · اختر رفيقاً لضمّه إلى جيشك وحقيبتك'
                                : 'بيع ظلال الحقيبة · استبدل الظلال غير المستخدمة بالعملات'}
                            </span>
                            <span className="text-[11px] text-[#c4b5fd]">
                              {shadowShopTab === 'buy'
                                ? 'تُخصم العملات بدقة ويُضاف الظل مرة واحدة إلى حقيبتك وقائمة الظلال.'
                                : `ظلال الحقيبة المتاحة: ${shadows.length}`}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-testid="shadow-shop-tab-buy"
                            onClick={() => setShadowShopTab('buy')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                              shadowShopTab === 'buy'
                                ? 'bg-gradient-to-l from-[#7e22ce] to-[#6d28d9] text-white border border-[#a855f7]/70'
                                : 'bg-[#0b0815] text-[#c4b5fd] hover:text-white border border-[#7c3aed]/30'
                            }`}
                          >
                            شراء الظلال ({buyableShadows.length})
                          </button>
                          <button
                            type="button"
                            data-testid="shadow-shop-tab-sell"
                            onClick={() => setShadowShopTab('sell')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                              shadowShopTab === 'sell'
                                ? 'bg-gradient-to-l from-[#b45309] to-[#d97706] text-white border border-[#f59e0b]/70'
                                : 'bg-[#0b0815] text-[#fde68a] hover:text-white border border-[#7c3aed]/30'
                            }`}
                          >
                            بيع ({sellableShadows.length})
                          </button>
                        </div>
                      </div>

                      {shadowShopTab === 'buy' ? (
                        filteredShadowOffers.length === 0 ? (
                          <div className="min-h-[240px] flex flex-col items-center justify-center text-center p-6 gap-2.5 rounded-2xl bg-[#100c1b] border border-[#7c3aed]/25">
                            <Ghost className="w-10 h-10 text-[#6d5f8d]" />
                            <p className="text-sm sm:text-base font-bold text-[#f5f3ff]">
                              لا توجد ظلال مطابقة لبحثك في المتجر
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 items-stretch">
                            {filteredShadowOffers.map(({ offer, isOwned }) => {
                              const isSelected =
                                selectedShadowOffer?.offer.sourceEnemyId === offer.sourceEnemyId;
                              const isUniqueOwned = offer.uniqueOwned && isOwned;
                              const canAffordOffer =
                                isOwner || IS_DEVELOPER_TEST_MODE || coins >= offer.buyPrice;
                              const canBuyOffer =
                                Boolean(onBuyShadow) && !isUniqueOwned && canAffordOffer;
                              return (
                                <div
                                  key={offer.sourceEnemyId}
                                  data-testid={`shop-buy-shadow-card-${offer.sourceEnemyId}`}
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => setSelectedId(offer.sourceEnemyId)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      setSelectedId(offer.sourceEnemyId);
                                    }
                                  }}
                                  className={`h-full p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 text-center select-none ${
                                    isSelected
                                      ? 'bg-[#171128] border-[#a855f7] shadow-[0_0_22px_rgba(168,85,247,0.34)]'
                                      : 'bg-[#110d1c] hover:bg-[#161125] border-[#7c3aed]/25 hover:border-[#8b5cf6]/50'
                                  }`}
                                >
                                  <div className="relative h-20 w-full rounded-lg bg-[#090710] border border-[#7c3aed]/20 flex items-center justify-center overflow-hidden p-1.5 shrink-0">
                                    {!imgErrors[offer.id] ? (
                                      <img
                                        src={getItemImageUrl(offer.id)}
                                        alt={offer.nameAr}
                                        referrerPolicy="no-referrer"
                                        onError={() =>
                                          setImgErrors((prev) => ({ ...prev, [offer.id]: true }))
                                        }
                                        className="w-16 h-16 object-contain rounded-md"
                                      />
                                    ) : (
                                      <Ghost className="w-8 h-8 text-[#a855f7]" />
                                    )}

                                    <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded-md bg-[#1a1033]/95 border border-[#a855f7]/50 text-[10px] font-extrabold text-[#e9d5ff]">
                                      {offer.rank}
                                    </span>
                                    {isOwned && (
                                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-[#0e231c]/95 border border-[#34d399]/50 text-[10px] font-bold text-[#6ee7b7]">
                                        مملوك
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex-1 flex flex-col items-center justify-start gap-0.5 min-w-0 w-full">
                                    <h3 className="text-xs font-bold text-[#f8f6ff] line-clamp-2 leading-tight min-h-[2rem] flex items-center justify-center w-full">
                                      {offer.nameAr}
                                    </h3>
                                    <span className="text-[10.5px] truncate w-full font-semibold text-[#c4b5fd] font-mono-tabular">
                                      هجوم {offer.attackPower.toLocaleString('en-US')}
                                    </span>
                                    <span className="text-[10px] truncate w-full text-[#9c90b8] min-h-[15px]">
                                      {offer.maxHp.toLocaleString('en-US')} HP
                                    </span>
                                  </div>

                                  <div className="mt-auto pt-1.5 border-t border-[#7c3aed]/15 flex flex-col gap-1.5 w-full shrink-0">
                                    <div className="w-full min-h-[28px] px-2 py-1 rounded-lg bg-[#090710] border border-[#7c3aed]/25 flex items-center justify-center gap-1 text-[11px] font-mono-tabular font-bold text-[#fde68a]">
                                      <Coins className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                                      <span>{offer.buyPrice.toLocaleString('en-US')}</span>
                                    </div>

                                    <button
                                      type="button"
                                      data-testid={`shop-buy-shadow-${offer.sourceEnemyId}`}
                                      disabled={!canBuyOffer}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedId(offer.sourceEnemyId);
                                        onBuyShadow?.(offer.sourceEnemyId);
                                      }}
                                      className={`w-full min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap flex items-center justify-center gap-1 ${
                                        canBuyOffer
                                          ? 'bg-gradient-to-l from-[#7e22ce] to-[#6d28d9] hover:from-[#9333ea] hover:to-[#7c3aed] text-white cursor-pointer'
                                          : 'bg-[#1b1629] text-[#7c7199] border border-[#7c3aed]/15 cursor-not-allowed'
                                      }`}
                                    >
                                      <span>
                                        {isUniqueOwned
                                          ? 'مملوك'
                                          : !canAffordOffer
                                            ? 'عملات ناقصة'
                                            : 'شراء'}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )
                      ) : filteredShadows.length === 0 ? (
                        <div className="min-h-[240px] flex flex-col items-center justify-center text-center p-6 gap-2.5 rounded-2xl bg-[#100c1b] border border-[#7c3aed]/25">
                          <Ghost className="w-10 h-10 text-[#6d5f8d]" />
                          <p className="text-sm sm:text-base font-bold text-[#f5f3ff]">
                            {shadows.length === 0
                              ? 'لا توجد ظلال في حقيبتك للبيع حالياً'
                              : 'لا توجد ظلال مطابقة لبحثك'}
                          </p>
                          <p className="text-xs text-[#9c90b8] max-w-md leading-relaxed">
                            يمكنك استخراج الظلال أو شراؤها من تبويب الشراء، أو بيع أي ظل غير مستخدم هنا مقابل العملات.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 items-stretch">
                          {filteredShadows.map(({ shadow, sellPrice, effectivePower }) => {
                            const isSelected = selectedShadowEntry?.shadow.id === shadow.id;
                            return (
                              <div
                                key={shadow.id}
                                data-testid={`shop-shadow-card-${shadow.id}`}
                                role="button"
                                tabIndex={0}
                                onClick={() => setSelectedId(shadow.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setSelectedId(shadow.id);
                                  }
                                }}
                                className={`h-full p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 text-center select-none ${
                                  isSelected
                                    ? 'bg-[#171128] border-[#a855f7] shadow-[0_0_22px_rgba(168,85,247,0.34)]'
                                    : 'bg-[#110d1c] hover:bg-[#161125] border-[#7c3aed]/25 hover:border-[#8b5cf6]/50'
                                }`}
                              >
                                <div className="relative h-20 w-full rounded-lg bg-[#090710] border border-[#7c3aed]/20 flex items-center justify-center overflow-hidden p-1.5 shrink-0">
                                  {!imgErrors[shadow.id] ? (
                                    <img
                                      src={getItemImageUrl(shadow.id)}
                                      alt={shadow.nameAr}
                                      referrerPolicy="no-referrer"
                                      onError={() =>
                                        setImgErrors((prev) => ({ ...prev, [shadow.id]: true }))
                                      }
                                      className="w-16 h-16 object-contain rounded-md"
                                    />
                                  ) : (
                                    <Ghost className="w-8 h-8 text-[#a855f7]" />
                                  )}

                                  <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded-md bg-[#1a1033]/95 border border-[#a855f7]/50 text-[10px] font-extrabold text-[#e9d5ff]">
                                    {shadow.rank}
                                  </span>
                                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-[#0a0812]/95 border border-[#38bdf8]/45 text-[10px] font-mono-tabular font-bold text-[#bae6fd]">
                                    Lv {shadow.level}
                                  </span>
                                </div>

                                <div className="flex-1 flex flex-col items-center justify-start gap-0.5 min-w-0 w-full">
                                  <h3 className="text-xs font-bold text-[#f8f6ff] line-clamp-2 leading-tight min-h-[2rem] flex items-center justify-center w-full">
                                    {shadow.nameAr}
                                  </h3>
                                  <span className="text-[10.5px] truncate w-full font-semibold text-[#c4b5fd] font-mono-tabular">
                                    هجوم {effectivePower.toLocaleString('en-US')}
                                  </span>
                                  <span className="text-[10px] truncate w-full text-[#9c90b8] min-h-[15px]">
                                    {shadow.rankAr}
                                  </span>
                                </div>

                                <div className="mt-auto pt-1.5 border-t border-[#7c3aed]/15 flex flex-col gap-1.5 w-full shrink-0">
                                  <div className="w-full min-h-[28px] px-2 py-1 rounded-lg bg-[#090710] border border-[#7c3aed]/25 flex items-center justify-center gap-1 text-[11px] font-mono-tabular font-bold text-[#fde68a]">
                                    <Coins className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                                    <span>{sellPrice.toLocaleString('en-US')}</span>
                                  </div>

                                  <button
                                    type="button"
                                    data-testid={`shop-sell-shadow-${shadow.id}`}
                                    disabled={!onSellShadow}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedId(shadow.id);
                                      onSellShadow?.(shadow.id);
                                    }}
                                    className="w-full min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap flex items-center justify-center gap-1 bg-gradient-to-l from-[#b45309] to-[#d97706] hover:from-[#d97706] hover:to-[#f59e0b] text-white cursor-pointer"
                                  >
                                    <Tag className="w-3 h-3 shrink-0" />
                                    <span>بيع</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : filteredItems.length === 0 ? (
                    <div className="min-h-[260px] flex flex-col items-center justify-center text-center p-6 gap-3">
                      <Sword className="w-10 h-10 text-[#6d5f8d]" />
                      <p className="text-sm sm:text-base font-bold text-[#f5f3ff]">
                        {activeShopType === 'upgrade'
                          ? 'لا تملك سيوفاً أو سترات لتطويرها بعد'
                          : 'لا توجد عناصر مطابقة لبحثك'}
                      </p>
                      <p className="text-xs text-[#9c90b8] max-w-sm leading-relaxed">
                        {activeShopType === 'upgrade'
                          ? 'افتح صندوق البداية في ساحة الياسمين أو اقتنِ سترة لتطويرها هنا.'
                          : 'جرّب تغيير كلمة البحث أو اختيار تصنيف آخر من القائمة الجانبية.'}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 items-stretch">
                      {filteredItems.map((item) => {
                        const isSelected = selectedItem?.id === item.id;
                        const ownedItem = ownedById.get(item.id) ?? null;
                        const owned = ownedItem !== null;
                        const ownedQty = ownedItem?.quantity ?? 0;
                        const equippedNow = isEquipped(item);
                        const price = item.buyPrice ?? item.sellPrice * 2;
                        const preview = activeShopType === 'upgrade' ? getUpgradePreview(item) : null;
                        const reqShards = preview?.requiredShards ?? 0;
                        const displayPrice = preview ? preview.cost : price;
                        const requiredLevel = item.requiredLevel ?? 0;
                        const isLevelGated = activeShopType !== 'upgrade' && requiredLevel > 0;
                        const isLevelLocked =
                          !IS_DEVELOPER_TEST_MODE && isLevelGated && playerLevel < requiredLevel;
                        const tokenReq = activeShopType !== 'upgrade' ? item.requiredTokens : undefined;
                        const ownedTokenQty = tokenReq ? (quantityById.get(tokenReq.itemId) ?? 0) : 0;
                        const hasEnoughTokens =
                          IS_DEVELOPER_TEST_MODE || !tokenReq || ownedTokenQty >= tokenReq.count;
                        const canBypassCoins =
                          IS_DEVELOPER_TEST_MODE ||
                          (isLevelGated || Boolean(tokenReq) ? isOwner : hasUnlimitedCoins);
                        const canAffordCoins = canBypassCoins || coins >= price;
                        const canAfford = preview
                          ? (hasUnlimitedCoins || coins >= preview.cost) &&
                            (IS_DEVELOPER_TEST_MODE || shadowShards >= reqShards)
                          : canAffordCoins && hasEnoughTokens;
                        const wearable = isWearableOrSword(item.category);

                        const cardActionLabel =
                          activeShopType === 'upgrade'
                            ? preview?.canUpgrade
                              ? 'تطوير'
                              : 'مكتمل'
                            : wearable && owned
                              ? equippedNow
                                ? 'مجهز'
                                : 'تجهيز'
                              : isLevelLocked
                                ? `مستوى ${requiredLevel}`
                                : !hasEnoughTokens && tokenReq
                                  ? `${ownedTokenQty}/${tokenReq.count} توكن`
                                  : !canAffordCoins
                                    ? 'عملات ناقصة'
                                    : 'شراء';

                        const cardActionDisabled =
                          activeShopType === 'upgrade'
                            ? !preview?.canUpgrade || !canAfford
                            : !(wearable && owned) && (isLevelLocked || !canAfford);

                        return (
                          <div
                            key={item.id}
                            data-testid={`shop-card-${item.id}`}
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedId(item.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedId(item.id);
                              }
                            }}
                            className={`h-full p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 text-center select-none ${
                              isSelected
                                ? 'bg-[#171128] border-[#a855f7] shadow-[0_0_22px_rgba(168,85,247,0.34)]'
                                : isLevelLocked
                                  ? 'bg-[#100c19] hover:bg-[#151021] border-[#fb7185]/25 hover:border-[#fb7185]/45'
                                  : 'bg-[#110d1c] hover:bg-[#161125] border-[#7c3aed]/25 hover:border-[#8b5cf6]/50'
                            }`}
                          >
                            {/* Centered Image Container with Corner Qty / Level Badge */}
                            <div className="relative h-20 w-full rounded-lg bg-[#090710] border border-[#7c3aed]/20 flex items-center justify-center overflow-hidden p-1.5 shrink-0">
                              {!imgErrors[item.id] ? (
                                <img
                                  src={getItemImageUrl(item.id)}
                                  alt={item.nameAr}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setImgErrors((prev) => ({ ...prev, [item.id]: true }))
                                  }
                                  className={`w-16 h-16 object-contain rounded-md transition-opacity ${
                                    isLevelLocked && !owned ? 'opacity-65' : ''
                                  }`}
                                />
                              ) : (
                                <Package className="w-8 h-8 text-[#8b5cf6]" />
                              )}

                              {isLevelGated && (
                                <span
                                  className={`absolute top-1 right-1 px-1.5 py-0.5 rounded-md border text-[10px] font-mono-tabular font-bold flex items-center gap-0.5 ${
                                    isLevelLocked
                                      ? 'bg-[#261019]/95 border-[#fb7185]/55 text-[#fda4af]'
                                      : 'bg-[#0e231c]/95 border-[#34d399]/50 text-[#6ee7b7]'
                                  }`}
                                >
                                  {isLevelLocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                                  <span>Lv {requiredLevel}</span>
                                </span>
                              )}

                              {(owned || item.upgradeLevel) && (
                                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-[#0a0812]/95 border border-[#8b5cf6]/45 text-[10px] font-mono-tabular font-bold text-[#e9d5ff]">
                                  {activeShopType === 'upgrade'
                                    ? `+${item.upgradeLevel ?? 0}`
                                    : wearable
                                      ? equippedNow
                                        ? 'مجهز'
                                        : 'مملوك'
                                      : `×${ownedQty}`}
                                </span>
                              )}
                            </div>

                            {/* Item Name, Stat & Requirement Slot */}
                            <div className="flex-1 flex flex-col items-center justify-start gap-0.5 min-w-0 w-full">
                              <h3 className="text-xs font-bold text-[#f8f6ff] line-clamp-2 leading-tight min-h-[2rem] flex items-center justify-center w-full">
                                {item.nameAr}
                                {item.upgradeLevel ? ` +${item.upgradeLevel}` : ''}
                              </h3>
                              <span
                                className={`text-[10.5px] truncate w-full font-semibold leading-tight ${
                                  RARITY_COLOR[item.rarity] ?? 'text-[#a79bc2]'
                                }`}
                              >
                                {getShortStatSummary(item)}
                              </span>
                              <div className="min-h-[15px] w-full flex items-center justify-center">
                                {isLevelGated ? (
                                  <span
                                    className={`text-[10px] font-mono-tabular font-bold truncate ${
                                      isLevelLocked ? 'text-[#fda4af]' : 'text-[#6ee7b7]'
                                    }`}
                                  >
                                    المستوى {requiredLevel}
                                  </span>
                                ) : tokenReq ? (
                                  <span
                                    className={`text-[10px] font-mono-tabular font-extrabold truncate ${
                                      hasEnoughTokens ? 'text-[#fda4af]' : 'text-[#fb7185]'
                                    }`}
                                  >
                                    {tokenReq.count} توكن ({ownedTokenQty}/{tokenReq.count})
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-[#7c7199] truncate">
                                    {CATEGORY_LABEL_AR[item.category]} · {item.rarityAr.split('·')[0].trim()}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Uniform Price & Action Button Footer */}
                            <div className="mt-auto pt-1.5 border-t border-[#7c3aed]/15 flex flex-col gap-1.5 w-full shrink-0">
                              <div className="w-full min-h-[28px] px-2 py-1 rounded-lg bg-[#090710] border border-[#7c3aed]/25 flex items-center justify-center gap-1 text-[11px] font-mono-tabular font-bold text-[#fde68a]">
                                <Coins className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                                <span>{displayPrice.toLocaleString('en-US')}</span>
                                {tokenReq && (
                                  <span className="text-[#fda4af]">+{tokenReq.count}T</span>
                                )}
                              </div>

                              <button
                                type="button"
                                data-testid={`shop-action-${item.id}`}
                                disabled={cardActionDisabled}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedId(item.id);
                                  if (activeShopType === 'upgrade') {
                                    onUpgradeItem(item.id);
                                  } else if (wearable && owned) {
                                    onToggleEquip(ownedItem?.id ?? item.id);
                                  } else {
                                    onBuyItem(item.id, false, 1);
                                  }
                                }}
                                className={`w-full min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap flex items-center justify-center gap-1 ${
                                  cardActionDisabled
                                    ? 'bg-[#1b1629] text-[#7c7199] border border-[#7c3aed]/15 cursor-not-allowed'
                                    : wearable && owned && equippedNow
                                      ? 'bg-[#1b2938] hover:bg-[#233549] text-[#bae6fd] border border-[#38bdf8]/40 cursor-pointer'
                                      : 'bg-gradient-to-l from-[#7e22ce] to-[#6d28d9] hover:from-[#9333ea] hover:to-[#7c3aed] text-white shadow-[0_2px_10px_rgba(126,34,206,0.35)] cursor-pointer'
                                }`}
                              >
                                {isLevelLocked && !owned && <Lock className="w-3 h-3 shrink-0" />}
                                <span>{cardActionLabel}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              {/* Zone 3: Selected Item / Shadow Details Sidebar */}
              <aside className="lg:w-[270px] xl:w-[300px] shrink-0 bg-[#0d0a17] border-t lg:border-t-0 lg:border-r border-[#7c3aed]/25 p-3.5 sm:p-4 lg:overflow-y-auto overflow-x-hidden flex flex-col justify-between gap-4">
                {activeShopType === 'shadows' ? (
                  shadowShopTab === 'buy' && selectedShadowOffer ? (
                    (() => {
                      const offer = selectedShadowOffer.offer;
                      const isUniqueOwned = offer.uniqueOwned && selectedShadowOffer.isOwned;
                      const canAffordOffer =
                        isOwner || IS_DEVELOPER_TEST_MODE || coins >= offer.buyPrice;
                      const canBuyOffer = Boolean(onBuyShadow) && !isUniqueOwned && canAffordOffer;
                      return (
                        <>
                          <div className="flex flex-col gap-3.5">
                            <div className="text-center flex flex-col gap-1">
                              <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#f8f6ff] leading-snug">
                                {offer.nameAr}
                              </h3>
                              <div className="text-[11px] font-semibold flex items-center justify-center gap-1.5">
                                <span className="text-[#c084fc]">{offer.rankAr}</span>
                                <span className="text-[#5e5378]" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-[#7dd3fc]">
                                  {offer.uniqueOwned ? 'زعيم فريد' : 'قابل للتكرار والدمج'}
                                </span>
                              </div>
                            </div>

                            <div className="w-36 h-36 sm:w-44 sm:h-44 mx-auto rounded-2xl bg-[#080610] border border-[#8b5cf6]/35 p-3 flex items-center justify-center shadow-[0_0_28px_rgba(109,40,217,0.22)]">
                              {!imgErrors[offer.id] ? (
                                <img
                                  src={getItemImageUrl(offer.id)}
                                  alt={offer.nameAr}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setImgErrors((prev) => ({ ...prev, [offer.id]: true }))
                                  }
                                  className="w-full h-full object-contain rounded-xl"
                                />
                              ) : (
                                <Ghost className="w-14 h-14 text-[#a855f7]" />
                              )}
                            </div>

                            <p className="text-xs sm:text-[13px] text-[#d4cae8] leading-relaxed text-center">
                              {offer.descriptionAr}
                            </p>

                            <div className="pt-3 border-t border-[#7c3aed]/20 flex flex-col gap-1.5 text-xs">
                              <div className="flex justify-between items-center">
                                <span className="text-[#9c90b8]">القوة الهجومية</span>
                                <span className="font-mono-tabular font-bold text-[#fde68a]">
                                  {offer.attackPower.toLocaleString('en-US')}
                                </span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-[#9c90b8]">الصحة القصوى</span>
                                <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                                  {offer.maxHp.toLocaleString('en-US')} HP
                                </span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-[#9c90b8]">سعر الشراء</span>
                                <span className="font-mono-tabular font-bold text-[#facc15]">
                                  {offer.buyPrice.toLocaleString('en-US')} د.س
                                </span>
                              </div>
                            </div>

                            {offer.abilities.length > 0 && (
                              <div className="pt-2.5 border-t border-[#7c3aed]/20 flex flex-col gap-1 text-[11px] text-[#b8b0cc]">
                                {offer.abilities.map((ab) => (
                                  <div key={ab} className="flex items-start gap-1.5">
                                    <span className="text-[#38bdf8]">•</span>
                                    <span>{ab}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="pt-3 border-t border-[#7c3aed]/25 flex flex-col gap-2">
                            <button
                              type="button"
                              data-testid="shop-detail-buy-shadow-btn"
                              disabled={!canBuyOffer}
                              onClick={() => onBuyShadow?.(offer.sourceEnemyId)}
                              className={`w-full min-h-[48px] py-3 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-all ${
                                canBuyOffer
                                  ? 'bg-gradient-to-l from-[#7e22ce] via-[#6d28d9] to-[#5b21b6] hover:from-[#9333ea] hover:via-[#7c3aed] hover:to-[#6d28d9] text-white shadow-[0_4px_20px_rgba(126,34,206,0.45)] cursor-pointer'
                                  : 'bg-[#1a1526] text-[#8b7fa8] border border-[#fb7185]/25 cursor-not-allowed'
                              }`}
                            >
                              {isUniqueOwned ? (
                                <>
                                  <Check className="w-4 h-4 text-[#6ee7b7]" />
                                  <span>مملوك بالفعل</span>
                                </>
                              ) : !canAffordOffer ? (
                                <>
                                  <Coins className="w-4 h-4 text-[#facc15]" />
                                  <span>عملات غير كافية ({offer.buyPrice.toLocaleString('en-US')})</span>
                                </>
                              ) : (
                                <>
                                  <span>شراء الظل</span>
                                  <span className="flex items-center gap-1 font-mono-tabular text-[#fde68a]">
                                    <Coins className="w-4 h-4 text-[#facc15]" />
                                    {offer.buyPrice.toLocaleString('en-US')} د.س
                                  </span>
                                </>
                              )}
                            </button>
                          </div>
                        </>
                      );
                    })()
                  ) : selectedShadowEntry ? (
                    <>
                      <div className="flex flex-col gap-3.5">
                        <div className="text-center flex flex-col gap-1">
                          <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#f8f6ff] leading-snug">
                            {selectedShadowEntry.shadow.nameAr}
                          </h3>
                          <div className="text-[11px] font-semibold flex items-center justify-center gap-1.5">
                            <span className="text-[#c084fc]">
                              {selectedShadowEntry.shadow.rankAr}
                            </span>
                            <span className="text-[#5e5378]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#7dd3fc] font-mono-tabular">
                              Lv {selectedShadowEntry.shadow.level}
                            </span>
                          </div>
                        </div>

                        <div className="w-36 h-36 sm:w-44 sm:h-44 mx-auto rounded-2xl bg-[#080610] border border-[#8b5cf6]/35 p-3 flex items-center justify-center shadow-[0_0_28px_rgba(109,40,217,0.22)]">
                          {!imgErrors[selectedShadowEntry.shadow.id] ? (
                            <img
                              src={getItemImageUrl(selectedShadowEntry.shadow.id)}
                              alt={selectedShadowEntry.shadow.nameAr}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setImgErrors((prev) => ({
                                  ...prev,
                                  [selectedShadowEntry.shadow.id]: true,
                                }))
                              }
                              className="w-full h-full object-contain rounded-xl"
                            />
                          ) : (
                            <Ghost className="w-14 h-14 text-[#a855f7]" />
                          )}
                        </div>

                        <p className="text-xs sm:text-[13px] text-[#d4cae8] leading-relaxed text-center">
                          {selectedShadowEntry.shadow.roleAr}
                        </p>

                        <div className="pt-3 border-t border-[#7c3aed]/20 flex flex-col gap-1.5 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="text-[#9c90b8]">الضرر الفعلي</span>
                            <span className="font-mono-tabular font-bold text-[#fde68a]">
                              {selectedShadowEntry.effectivePower.toLocaleString('en-US')}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[#9c90b8]">الصحة القصوى</span>
                            <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                              {selectedShadowEntry.shadow.maxHp.toLocaleString('en-US')} HP
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[#9c90b8]">سعر البيع من الحقيبة</span>
                            <span className="font-mono-tabular font-bold text-[#facc15]">
                              {selectedShadowEntry.sellPrice.toLocaleString('en-US')} د.س
                            </span>
                          </div>
                        </div>

                        {selectedShadowEntry.shadow.abilities &&
                          selectedShadowEntry.shadow.abilities.length > 0 && (
                            <div className="pt-2.5 border-t border-[#7c3aed]/20 flex flex-col gap-1 text-[11px] text-[#b8b0cc]">
                              {selectedShadowEntry.shadow.abilities.map((ab) => (
                                <div key={ab} className="flex items-start gap-1.5">
                                  <span className="text-[#38bdf8]">•</span>
                                  <span>{ab}</span>
                                </div>
                              ))}
                            </div>
                          )}
                      </div>

                      <div className="pt-3 border-t border-[#7c3aed]/25 flex flex-col gap-2">
                        <button
                          type="button"
                          data-testid="shop-detail-sell-shadow-btn"
                          disabled={!onSellShadow}
                          onClick={() => onSellShadow?.(selectedShadowEntry.shadow.id)}
                          className="w-full min-h-[48px] py-3 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 bg-gradient-to-l from-[#b45309] via-[#d97706] to-[#f59e0b] hover:brightness-110 text-white shadow-[0_4px_18px_rgba(217,119,6,0.35)] transition-all cursor-pointer"
                        >
                          <Tag className="w-4 h-4" />
                          <span>
                            بيع الظل ({selectedShadowEntry.sellPrice.toLocaleString('en-US')} د.س)
                          </span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-8">
                      <Ghost className="w-11 h-11 text-[#8b5cf6]" />
                      <p className="text-sm font-extrabold text-[#f5f3ff]">
                        {shadowShopTab === 'buy' ? 'سوق الظلال' : 'بيع ظلال الحقيبة'}
                      </p>
                      <p className="text-xs text-[#9c90b8] leading-relaxed">
                        {shadowShopTab === 'buy'
                          ? 'اختر ظلاً لعرض تفاصيله وقوته وسعر شرائه.'
                          : 'اختر ظلاً من حقيبتك لبيعه مقابل العملات.'}
                      </p>
                    </div>
                  )
                ) : selectedItem ? (
                  <>
                    <div className="flex flex-col gap-3.5">
                      {/* Title & Rarity */}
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
                          {selectedOwnedItem && (
                            <>
                              <span className="text-[#5e5378]" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[#86efac] font-mono-tabular">
                                في الحقيبة: {selectedOwnedItem.quantity}
                              </span>
                            </>
                          )}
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

                      {/* Short Clear Explanation */}
                      <p className="text-xs sm:text-[13px] text-[#d4cae8] leading-relaxed text-center">
                        {selectedItem.descriptionAr}
                      </p>

                      {/* Clean Hairline Stats Summary */}
                      {activeShopType === 'upgrade' && selectedUpgradePreview ? (
                        <div className="pt-3 border-t border-[#7c3aed]/20 flex flex-col gap-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[#9c90b8]">المستوى الحالي</span>
                            <span className="font-mono-tabular font-bold text-[#c084fc]">
                              +{selectedUpgradePreview.level} / +{selectedUpgradePreview.maxLevel}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#9c90b8]">
                              {selectedUpgradePreview.statLabelAr}
                            </span>
                            <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                              {selectedUpgradePreview.canUpgrade
                                ? `${selectedUpgradePreview.currentStat.toLocaleString('en-US')} ← ${selectedUpgradePreview.nextStat.toLocaleString('en-US')}`
                                : `الحد الأقصى (${selectedUpgradePreview.currentStat.toLocaleString('en-US')})`}
                            </span>
                          </div>
                          {selectedUpgradePreview.extraBonusesSummaryAr &&
                            selectedUpgradePreview.extraBonusesSummaryAr.length > 0 && (
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-[#9c90b8] shrink-0">إضافات التطوير</span>
                                <span className="font-mono-tabular font-bold text-[#fde68a] text-left">
                                  {selectedUpgradePreview.extraBonusesSummaryAr.join(' · ')}
                                </span>
                              </div>
                            )}
                          {(selectedUpgradePreview.requiredShards ?? 0) > 0 &&
                            selectedUpgradePreview.canUpgrade && (
                              <div className="flex items-center justify-between">
                                <span className="text-[#9c90b8]">شظايا الظلال</span>
                                <span
                                  className={`font-mono-tabular font-bold ${
                                    shadowShards >= (selectedUpgradePreview.requiredShards ?? 0)
                                      ? 'text-[#c084fc]'
                                      : 'text-[#fda4af]'
                                  }`}
                                >
                                  {shadowShards} / {selectedUpgradePreview.requiredShards}
                                </span>
                              </div>
                            )}
                        </div>
                      ) : (
                        <div className="pt-3 border-t border-[#7c3aed]/20 flex flex-col gap-1.5 text-xs">
                          {selectedRequiredLevel > 0 && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">المستوى المطلوب</span>
                              <span
                                className={`font-mono-tabular font-bold ${
                                  isSelectedLevelLocked ? 'text-[#fda4af]' : 'text-[#6ee7b7]'
                                }`}
                              >
                                {selectedRequiredLevel}{' '}
                                {isSelectedLevelLocked ? `(مستواك: ${playerLevel})` : '✓ مفتوح'}
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.damage !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">
                                {(selectedItem.powerMultiplier ?? 1) > 1
                                  ? 'الضرر الفعلي (×2 راغنا)'
                                  : 'الضرر الأساسي'}
                              </span>
                              <span className="font-mono-tabular font-bold text-[#fde68a]">
                                {getEffectiveSwordDamage(selectedItem).toLocaleString('en-US')}
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.bonusHp !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">زيادة الصحة (HP)</span>
                              <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                                +{selectedItem.stats.bonusHp.toLocaleString('en-US')}
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.fixedMaxHp !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">صحة إضافية</span>
                              <span className="font-mono-tabular font-bold text-[#e879f9]">
                                +{selectedItem.stats.fixedMaxHp.toLocaleString('en-US')} HP
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.defense !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">الدفاع الإضافي</span>
                              <span className="font-mono-tabular font-bold text-[#7dd3fc]">
                                +{selectedItem.stats.defense}
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.defensePct !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">نسبة الدفاع</span>
                              <span className="font-mono-tabular font-bold text-[#7dd3fc]">
                                +{selectedItem.stats.defensePct}%
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.attackPowerPct !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">قوة الهجوم</span>
                              <span className="font-mono-tabular font-bold text-[#fde68a]">
                                +{selectedItem.stats.attackPowerPct}%
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.swordDamagePct !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">ضرر السيف الإضافي</span>
                              <span className="font-mono-tabular font-bold text-[#fde68a]">
                                +{selectedItem.stats.swordDamagePct}%
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.specialEnergyPct !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">طاقة خاصة</span>
                              <span className="font-mono-tabular font-bold text-[#67d4f5]">
                                +{selectedItem.stats.specialEnergyPct}%
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.healHp !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">استعادة الصحة</span>
                              <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                                +{selectedItem.stats.healHp} نقطة
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.speedBonusPct !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">سرعة الحركة</span>
                              <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                                +{selectedItem.stats.speedBonusPct}%
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.maxHpBonusPct !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">الصحة القصوى</span>
                              <span className="font-mono-tabular font-bold text-[#c084fc]">
                                +{selectedItem.stats.maxHpBonusPct}%
                              </span>
                            </div>
                          )}
                          {selectedItem.stats.upgradeBonus !== undefined && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">قوة الصقل والتدعيم</span>
                              <span className="font-mono-tabular font-bold text-[#c084fc]">
                                +{selectedItem.stats.upgradeBonus}
                              </span>
                            </div>
                          )}
                          {selectedItem.id === VOID_DESTROYER_SWORD_ID && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">سلسلة الهجوم</span>
                              <span className="font-semibold text-[#e9d5ff]">2 كومبو فريد</span>
                            </div>
                          )}
                          {selectedTokenReq && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">
                                {selectedTokenReq.labelAr ?? 'MUZAN TOKEN'} المطلوب
                              </span>
                              <span
                                className={`font-mono-tabular font-bold ${
                                  canAffordSelectedTokens ? 'text-[#6ee7b7]' : 'text-[#fda4af]'
                                }`}
                              >
                                {selectedOwnedTokens} / {selectedRequiredTokens}
                              </span>
                            </div>
                          )}
                          {selectedItem.id === INFINITY_SWORD_ID && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">سلسلة الهجوم</span>
                              <span className="font-semibold text-[#7dd3fc]">10 ضربات متتالية</span>
                            </div>
                          )}
                          {selectedItem.id === MUZAN_TWIN_BLADES_ID && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">سلسلة الهجوم</span>
                              <span className="font-semibold text-[#fda4af]">
                                10 ضربات مترابطة (نصلان معاً)
                              </span>
                            </div>
                          )}
                          {selectedItem.id === IRON_CHAIN_SWORD_ID && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">أسلوب القتال</span>
                              <span className="font-semibold text-[#fde68a]">سلسلة 4 حركات واسعة</span>
                            </div>
                          )}
                          {selectedItem.id === DIMENSION_CUTTER_SWORD_ID && (
                            <div className="flex justify-between items-center">
                              <span className="text-[#9c90b8]">أسلوب القتال</span>
                              <span className="font-semibold text-[#67e8f9]">انشطار مكاني (4 حركات)</span>
                            </div>
                          )}
                          <div className="flex justify-between items-center">
                            <span className="text-[#9c90b8]">الوزن</span>
                            <span className="font-mono-tabular text-[#b8b0cc]">
                              {selectedItem.stats.weightKg.toFixed(1)} كغ
                            </span>
                          </div>
                        </div>
                      )}

                      {selectedItem.specialAbility && (
                        <div className="pt-2.5 border-t border-[#7c3aed]/20 flex flex-col gap-1 text-xs">
                          <div className="flex items-center justify-between font-bold text-[#c084fc]">
                            <span>{selectedItem.specialAbility.nameAr}</span>
                            <span className="font-mono-tabular text-[11px]">
                              تهدئة {selectedItem.specialAbility.cooldownSec} ث
                            </span>
                          </div>
                          <p className="text-[11px] text-[#b8b0cc] leading-relaxed">
                            {selectedItem.specialAbility.descriptionAr}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Quantity Stepper & Primary Action CTA */}
                    <div className="pt-3 border-t border-[#7c3aed]/25 flex flex-col gap-3">
                      {isSelectedStackable && (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#a79bc2] font-semibold">الكمية</span>
                            <span className="font-mono-tabular text-[#fde68a] font-bold">
                              السعر الفردي: {selectedUnitPrice.toLocaleString('en-US')} د.س
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 p-1.5 rounded-xl bg-[#120e1e] border border-[#7c3aed]/30">
                            <button
                              type="button"
                              aria-label="إنقاص الكمية"
                              onClick={() => setBuyQuantity((q) => Math.max(1, q - 1))}
                              className="w-10 h-10 rounded-lg bg-[#1b142e] hover:bg-[#271d42] border border-[#8b5cf6]/30 text-[#e9d5ff] flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="font-mono-tabular text-base font-extrabold text-white select-none">
                              {buyQuantity}
                            </span>
                            <button
                              type="button"
                              aria-label="زيادة الكمية"
                              onClick={() => setBuyQuantity((q) => Math.min(99, q + 1))}
                              className="w-10 h-10 rounded-lg bg-[#1b142e] hover:bg-[#271d42] border border-[#8b5cf6]/30 text-[#e9d5ff] flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}

                      {activeShopType === 'upgrade' && selectedUpgradePreview ? (
                        <button
                          type="button"
                          onClick={() => onUpgradeItem(selectedItem.id)}
                          disabled={
                            !selectedUpgradePreview.canUpgrade ||
                            (!hasUnlimitedCoins && coins < selectedUpgradePreview.cost) ||
                            (!IS_DEVELOPER_TEST_MODE &&
                              shadowShards < (selectedUpgradePreview.requiredShards ?? 0))
                          }
                          className={`w-full min-h-[48px] py-3 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-all ${
                            !selectedUpgradePreview.canUpgrade ||
                            (!hasUnlimitedCoins && coins < selectedUpgradePreview.cost) ||
                            (!IS_DEVELOPER_TEST_MODE &&
                              shadowShards < (selectedUpgradePreview.requiredShards ?? 0))
                              ? 'bg-[#1a1526] text-[#73698c] border border-[#7c3aed]/15 cursor-not-allowed'
                              : 'bg-gradient-to-l from-[#7e22ce] via-[#6d28d9] to-[#5b21b6] hover:from-[#9333ea] hover:via-[#7c3aed] hover:to-[#6d28d9] text-white shadow-[0_4px_20px_rgba(126,34,206,0.45)] cursor-pointer'
                          }`}
                        >
                          <ArrowUpCircle className="w-5 h-5" />
                          {!selectedUpgradePreview.canUpgrade ? (
                            <span>مكتمل التطوير</span>
                          ) : !hasUnlimitedCoins && coins < selectedUpgradePreview.cost ? (
                            <span>
                              عملات غير كافية ({selectedUpgradePreview.cost.toLocaleString('en-US')})
                            </span>
                          ) : !IS_DEVELOPER_TEST_MODE &&
                            shadowShards < (selectedUpgradePreview.requiredShards ?? 0) ? (
                            <span>
                              تحتاج {selectedUpgradePreview.requiredShards} شظية ظل
                            </span>
                          ) : (
                            <span>
                              تطوير الآن ({selectedUpgradePreview.cost.toLocaleString('en-US')})
                            </span>
                          )}
                        </button>
                      ) : isWearableOrSword(selectedItem.category) && selectedOwnedItem ? (
                        <button
                          type="button"
                          onClick={() => onToggleEquip(selectedOwnedItem.id)}
                          className={`w-full min-h-[48px] py-3 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            isEquipped(selectedItem)
                              ? 'bg-[#1a2636] hover:bg-[#223247] text-[#bae6fd] border border-[#38bdf8]/45'
                              : 'bg-gradient-to-l from-[#7e22ce] via-[#6d28d9] to-[#5b21b6] hover:from-[#9333ea] hover:via-[#7c3aed] hover:to-[#6d28d9] text-white shadow-[0_4px_20px_rgba(126,34,206,0.45)]'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          <span>
                            {isEquipped(selectedItem)
                              ? 'مجهز حالياً (اضغط للإزالة)'
                              : 'تجهيز على الشخصية الآن'}
                          </span>
                        </button>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            data-testid="shop-detail-buy-btn"
                            onClick={() =>
                              onBuyItem(
                                selectedItem.id,
                                false,
                                isSelectedStackable ? buyQuantity : 1,
                              )
                            }
                            disabled={
                              isSelectedLevelLocked ||
                              !canAffordSelectedTokens ||
                              !canAffordSelectedCoins
                            }
                            className={`w-full min-h-[48px] py-3 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2.5 transition-all ${
                              !isSelectedLevelLocked &&
                              canAffordSelectedTokens &&
                              canAffordSelectedCoins
                                ? 'bg-gradient-to-l from-[#7e22ce] via-[#6d28d9] to-[#5b21b6] hover:from-[#9333ea] hover:via-[#7c3aed] hover:to-[#6d28d9] text-white shadow-[0_4px_20px_rgba(126,34,206,0.45)] cursor-pointer'
                                : 'bg-[#1a1526] text-[#8b7fa8] border border-[#fb7185]/25 cursor-not-allowed'
                            }`}
                          >
                            {isSelectedLevelLocked ? (
                              <>
                                <Lock className="w-4 h-4 text-[#fda4af] shrink-0" />
                                <span>مقفل — يتطلب المستوى {selectedRequiredLevel}</span>
                              </>
                            ) : !canAffordSelectedTokens && selectedTokenReq ? (
                              <>
                                <Lock className="w-4 h-4 text-[#fda4af] shrink-0" />
                                <span>
                                  تحتاج {selectedRequiredTokens} {selectedTokenReq.labelAr ?? 'MUZAN TOKEN'} ({selectedOwnedTokens}/{selectedRequiredTokens})
                                </span>
                              </>
                            ) : !canAffordSelectedCoins ? (
                              <>
                                <Coins className="w-4 h-4 text-[#facc15] shrink-0" />
                                <span>عملات غير كافية ({selectedTotalPrice.toLocaleString('en-US')})</span>
                              </>
                            ) : (
                              <>
                                <span>شراء</span>
                                <span className="flex items-center gap-1 font-mono-tabular text-[#fde68a]">
                                  {selectedTokenReq && (
                                    <span className="text-[#fda4af]">
                                      {selectedRequiredTokens} توكن +
                                    </span>
                                  )}
                                  <Coins className="w-4 h-4 text-[#facc15]" />
                                  {selectedTotalPrice.toLocaleString('en-US')}
                                </span>
                              </>
                            )}
                          </button>

                          {selectedItem.category === 'food' && (
                            <button
                              type="button"
                              onClick={() =>
                                onBuyItem(
                                  selectedItem.id,
                                  true,
                                  isSelectedStackable ? buyQuantity : 1,
                                )
                              }
                              disabled={isSelectedLevelLocked || !canAffordSelectedCoins}
                              className={`w-full min-h-[42px] py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                                !isSelectedLevelLocked && canAffordSelectedCoins
                                  ? 'bg-[#132920] hover:bg-[#19382c] text-[#6ee7b7] border border-[#34d399]/35 cursor-pointer'
                                  : 'bg-[#171321] text-[#69607d] cursor-not-allowed'
                              }`}
                            >
                              <Utensils className="w-3.5 h-3.5" />
                              <span>شراء وتناول الآن</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center gap-2 text-xs text-[#8b7fa8]">
                    <Package className="w-8 h-8 text-[#6d28d9]" />
                    <span>اختر مورداً أو غرضاً لعرض تفاصيله</span>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
};
