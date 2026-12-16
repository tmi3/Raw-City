import * as THREE from 'three';
import { GameItem, ShopType } from '../types/game';

// Existing IDs (preserved for save compatibility)
export const BASIC_HOODIE_ID = 'basic-hoodie';
export const ALEPPO_HOODIE_ID = 'aleppo-hoodie';
export const BASIC_SWORD_ID = 'basic-sword';
export const DAMASCUS_SWORD_ID = 'damascus-sword';
export const CITADEL_SABRE_ID = 'citadel-sabre';
export const ALEPPO_WHETSTONE_ID = 'aleppo-whetstone';
export const DAMASCUS_SILK_ID = 'damascus-silk';
export const JASMINE_TONIC_ID = 'jasmine-tonic';

// New Hoodies & Guardian Boss Gear
export const DAMASCUS_ROYAL_HOODIE_ID = 'damascus-royal-hoodie';
export const CITADEL_WARDEN_HOODIE_ID = 'citadel-warden-hoodie';
export const GUARDIAN_HOODIE_ID = 'guardian-hoodie';
export const GUARDIAN_SWORD_ID = 'guardian-sword';
export const GUARDIAN_CROWN_ID = 'guardian-crown';
export const GUARDIAN_SLAYER_SWORD_ID = 'guardian-slayer-sword';
export const GUARDIAN_HUNTER_HOODIE_ID = 'guardian-hunter-hoodie';

// S-RANK Tunnel Guard (Muzan) Rewards: Timed Boosts (10 min) & Rare S-RANK Chest
export const COINS_BOOST_2X_10M_ID = 'coins-boost-2x-10m';
export const XP_BOOST_2X_10M_ID = 'xp-boost-2x-10m';
export const S_RANK_CHEST_RARE_ID = 's-rank-chest-rare';

// Redeem Code Exclusive Gear, Consumables & Mystery Boxes
export const WEAK_E_HOODIE_ID = 'weak-e-hoodie';
export const WEAK_E_SWORD_ID = 'weak-e-sword';
export const ROYAL_EXCLUSIVE_HOODIE_ID = 'exclusive-royal-hoodie';
export const UPGRADE_TOKEN_ID = 'upgrade-token';
export const LUCKY_BOX_K_ID = 'lucky-box-k';
export const LUCKY_BOX_SSS_ID = 'lucky-box-sss';

// New Legendary Shop Gear: Brooks Sword & Pro Hoodie
export const BROOKS_SWORD_ID = 'brooks-sword';
export const PRO_HOODIE_ID = 'pro-hoodie';
export const BROOKS_SWORD_DAMAGE_BY_LEVEL = [500, 750, 1100] as const;
export const PRO_HOODIE_SECOND_UPGRADE_CONFIG = {
  cost: 4500,
  defenseDelta: 8,
  bonusHpDelta: 400,
  speedBonusPctDelta: 5,
  swordDamagePctDelta: 8,
} as const;

// First Kingdom War Boss Legendary Weapons (exclusively dropped on defeating the 3 War Bosses)
export const WAR_DESTRUCTION_MACE_ID = 'war-boss-destruction-mace';
export const WAR_HUNTER_SCYTHE_ID = 'war-boss-hunter-scythe';
export const WAR_DARKNESS_BLADE_ID = 'war-boss-darkness-blade';

// Second Boss Gate: The Darkness King Legendary Drops
export const DARKNESS_KING_SWORD_ID = 'darkness-king-sword';
export const DARKNESS_KING_HOODIE_ID = 'darkness-king-hoodie';

// Third Boss: Astral Titan Guaranteed Legendary Drops
export const ASTRAL_TITAN_SWORD_ID = 'astral-titan-sword';
export const ASTRAL_TITAN_HOODIE_ID = 'astral-titan-hoodie';
export const ASTRAL_TITAN_HOODIE_MAX_HP = 3500;

// Kingdom Attack Victory Legendary Reward: ODO Sword (4,000 base -> 12,000 final upgrade)
export const ODO_SWORD_ID = 'odo-sword';
export const ODO_SWORD_BASE_DAMAGE = 4000;
export const ODO_SWORD_MAX_DAMAGE = 12000;
export const ODO_SWORD_DAMAGE_BY_LEVEL = [4000, 6000, 8000, 10000, 12000] as const;
export const ODO_SWORD_UPGRADE_REQUIREMENTS = [
  { targetLevel: 1, coins: 22500, shards: 10 },
  { targetLevel: 2, coins: 37500, shards: 15 },
  { targetLevel: 3, coins: 60000, shards: 25 },
  { targetLevel: 4, coins: 90000, shards: 40 },
] as const;

// Legendary Shop Weapon: Void Destroyer Sword (100,000 coins | 20,000 base -> 35,000 max | +30% speed | +20% max HP | 2 unique combos)
export const VOID_DESTROYER_SWORD_ID = 'void-destroyer-sword';
export const VOID_DESTROYER_SWORD_PRICE = 100000;
export const VOID_DESTROYER_SWORD_BASE_DAMAGE = 20000;
export const VOID_DESTROYER_SWORD_MAX_DAMAGE = 35000;
export const VOID_DESTROYER_SWORD_SPEED_BONUS_PCT = 30;
export const VOID_DESTROYER_SWORD_HP_BONUS_PCT = 20;
export const VOID_DESTROYER_SWORD_COMBO_COUNT = 2;
export const VOID_DESTROYER_SHOP_NOTIFICATION =
  'NEW LEGENDARY SWORD AVAILABLE IN THE SHOP!';
export const VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL = [
  20000, 23000, 26000, 29000, 32000, 35000,
] as const;
export const VOID_DESTROYER_SWORD_UPGRADE_REQUIREMENTS = [
  { targetLevel: 1, coins: 37500, shards: 15 },
  { targetLevel: 2, coins: 60000, shards: 25 },
  { targetLevel: 3, coins: 90000, shards: 35 },
  { targetLevel: 4, coins: 127500, shards: 50 },
  { targetLevel: 5, coins: 180000, shards: 70 },
] as const;

// Level-Gated Progression Shop Swords
export const KATANA_SWORD_ID = 'katana-sword';
export const SHADOW_SWORD_ID = 'shadow-sword';
export const DARKNESS_SWORD_ID = 'darkness-sword';
export const INFINITY_SWORD_ID = 'infinity-sword';
export const IRON_CHAIN_SWORD_ID = 'iron-chain-sword';
export const DIMENSION_CUTTER_SWORD_ID = 'dimension-cutter-sword';

// 100-Floor Citadel Swords (Weak mob drops Floors 1-19, Rare room secrets, Floor 20 SSS Boss Drop)
export const CITADEL_RUSTED_BLADE_ID = 'citadel-rusted-blade';
export const CITADEL_IRON_DAGGER_ID = 'citadel-iron-dagger';
export const CITADEL_GUARD_SABRE_ID = 'citadel-guard-sabre';
export const CITADEL_AMETHYST_KATANA_ID = 'citadel-amethyst-katana';
export const CITADEL_CRIMSON_GREATSWORD_ID = 'citadel-crimson-greatsword';
export const CITADEL_SSS_SOVEREIGN_SWORD_ID = 'citadel-sss-sovereign-sword';
export const CITADEL_TITAN_CLEAVER_ID = 'citadel-titan-cleaver';
export const CITADEL_FOUNDING_GREATSWORD_ID = 'citadel-founding-greatsword';
export const CITADEL_ECLIPSE_SOVEREIGN_SWORD_ID = 'citadel-eclipse-sovereign-sword';
export const CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL = [
  500_000, 625_000, 775_000, 950_000, 1_150_000, 1_400_000,
] as const;
export const CITADEL_SSS_SOVEREIGN_UPGRADE_COSTS = [
  120_000, 220_000, 360_000, 550_000, 800_000,
] as const;
export const CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL = [
  750_000, 925_000, 1_125_000, 1_360_000, 1_620_000, 1_920_000,
] as const;
export const CITADEL_FOUNDING_GREATSWORD_UPGRADE_COSTS = [
  180_000, 320_000, 520_000, 780_000, 1_100_000,
] as const;
export const CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL = [
  1_250_000, 1_550_000, 1_900_000, 2_300_000, 2_750_000, 3_300_000,
] as const;
export const CITADEL_ECLIPSE_SOVEREIGN_UPGRADE_COSTS = [
  280_000, 480_000, 760_000, 1_150_000, 1_650_000,
] as const;

export interface FixedWeaponUpgradeCurve {
  damageByLevel: readonly number[];
  upgradeCoinCosts: readonly number[];
}

export const FIXED_SWORD_UPGRADE_CURVES: Record<string, FixedWeaponUpgradeCurve> = {
  [BASIC_SWORD_ID]: {
    damageByLevel: [8, 11, 15, 20, 26, 34],
    upgradeCoinCosts: [60, 95, 140, 200, 280],
  },
  [WEAK_E_SWORD_ID]: {
    damageByLevel: [14, 19, 25, 32],
    upgradeCoinCosts: [75, 120, 180],
  },
  [DAMASCUS_SWORD_ID]: {
    damageByLevel: [15, 20, 26, 34, 44, 56],
    upgradeCoinCosts: [95, 150, 220, 310, 430],
  },
  [CITADEL_SABRE_ID]: {
    damageByLevel: [22, 29, 38, 49, 62, 78],
    upgradeCoinCosts: [140, 220, 320, 460, 640],
  },
  [CITADEL_RUSTED_BLADE_ID]: {
    damageByLevel: [28, 36, 46, 58],
    upgradeCoinCosts: [110, 180, 280],
  },
  [GUARDIAN_SWORD_ID]: {
    damageByLevel: [30, 40, 52, 67, 85, 108],
    upgradeCoinCosts: [220, 360, 550, 820, 1_200],
  },
  [GUARDIAN_SLAYER_SWORD_ID]: {
    damageByLevel: [42, 56, 74, 96, 124, 160],
    upgradeCoinCosts: [320, 520, 800, 1_200, 1_750],
  },
  [CITADEL_IRON_DAGGER_ID]: {
    damageByLevel: [72, 92, 118, 150],
    upgradeCoinCosts: [260, 420, 650],
  },
  [CITADEL_GUARD_SABRE_ID]: {
    damageByLevel: [180, 230, 290, 360, 445],
    upgradeCoinCosts: [650, 1_050, 1_600, 2_400],
  },
  [WAR_HUNTER_SCYTHE_ID]: {
    damageByLevel: [580, 720, 890, 1_100, 1_350, 1_650],
    upgradeCoinCosts: [2_500, 4_200, 6_500, 9_500, 13_500],
  },
  [WAR_DESTRUCTION_MACE_ID]: {
    damageByLevel: [620, 770, 950, 1_180, 1_450, 1_780],
    upgradeCoinCosts: [2_800, 4_600, 7_200, 10_500, 15_000],
  },
  [WAR_DARKNESS_BLADE_ID]: {
    damageByLevel: [700, 875, 1_080, 1_330, 1_640, 2_000],
    upgradeCoinCosts: [3_200, 5_200, 8_200, 12_000, 17_000],
  },
  [DARKNESS_KING_SWORD_ID]: {
    damageByLevel: [3_000, 3_600, 4_200, 4_800],
    upgradeCoinCosts: [7_500, 7_500, 7_500],
  },
  [CITADEL_AMETHYST_KATANA_ID]: {
    damageByLevel: [18_000, 21_500, 25_500, 30_000, 35_000, 41_000],
    upgradeCoinCosts: [16_000, 28_000, 44_000, 66_000, 95_000],
  },
  [ASTRAL_TITAN_SWORD_ID]: {
    damageByLevel: [25_000, 30_000, 35_000, 40_000],
    upgradeCoinCosts: [15_000, 15_000, 15_000],
  },
  [CITADEL_CRIMSON_GREATSWORD_ID]: {
    damageByLevel: [125_000, 148_000, 174_000, 204_000, 238_000, 278_000],
    upgradeCoinCosts: [110_000, 180_000, 275_000, 400_000, 560_000],
  },
  [CITADEL_TITAN_CLEAVER_ID]: {
    damageByLevel: [310_000, 365_000, 428_000, 500_000, 580_000, 675_000],
    upgradeCoinCosts: [150_000, 250_000, 390_000, 580_000, 820_000],
  },
};

export interface FixedHoodieUpgradeCurve {
  defenseByLevel: readonly number[];
  upgradeCoinCosts: readonly number[];
}

export const FIXED_HOODIE_UPGRADE_CURVES: Record<string, FixedHoodieUpgradeCurve> = {
  [BASIC_HOODIE_ID]: {
    defenseByLevel: [2, 4, 6, 8, 10, 12],
    upgradeCoinCosts: [53, 80, 106, 133, 159],
  },
  [WEAK_E_HOODIE_ID]: {
    defenseByLevel: [2, 4, 6, 8],
    upgradeCoinCosts: [53, 80, 106],
  },
  [ALEPPO_HOODIE_ID]: {
    defenseByLevel: [6, 9, 12, 15, 18, 21],
    upgradeCoinCosts: [78, 117, 156, 195, 234],
  },
  [DAMASCUS_ROYAL_HOODIE_ID]: {
    defenseByLevel: [9, 12, 15, 18, 21, 24],
    upgradeCoinCosts: [110, 165, 220, 275, 330],
  },
  [CITADEL_WARDEN_HOODIE_ID]: {
    defenseByLevel: [14, 18, 22, 26, 30, 34],
    upgradeCoinCosts: [150, 225, 300, 375, 450],
  },
  [GUARDIAN_HOODIE_ID]: {
    defenseByLevel: [15, 20, 25, 30, 35, 40],
    upgradeCoinCosts: [240, 380, 560, 780, 1_050],
  },
  [GUARDIAN_HUNTER_HOODIE_ID]: {
    defenseByLevel: [18, 23, 28, 33, 38, 43],
    upgradeCoinCosts: [300, 480, 720, 1_050, 1_450],
  },
  [DARKNESS_KING_HOODIE_ID]: {
    defenseByLevel: [35, 45, 55, 65],
    upgradeCoinCosts: [7_500, 7_500, 7_500],
  },
  [ASTRAL_TITAN_HOODIE_ID]: {
    defenseByLevel: [60, 75, 90, 105],
    upgradeCoinCosts: [15_000, 15_000, 15_000],
  },
  [ROYAL_EXCLUSIVE_HOODIE_ID]: {
    defenseByLevel: [85, 99, 113, 127, 141, 155],
    upgradeCoinCosts: [25_000, 45_000, 75_000, 115_000, 170_000],
  },
};

// Floors 21-30 Exclusive Upgrade Materials (4 Independent Lines, Gradual & Capped, NO x2 multipliers)
export const CITADEL_MAT_SWORD_T1_ID = 'citadel-mat-sword-t1';
export const CITADEL_MAT_SWORD_T2_ID = 'citadel-mat-sword-t2';
export const CITADEL_MAT_SWORD_T3_ID = 'citadel-mat-sword-t3';

export const CITADEL_MAT_SHADOW_T1_ID = 'citadel-mat-shadow-t1';
export const CITADEL_MAT_SHADOW_T2_ID = 'citadel-mat-shadow-t2';
export const CITADEL_MAT_SHADOW_T3_ID = 'citadel-mat-shadow-t3';

export const CITADEL_MAT_ARMOR_T1_ID = 'citadel-mat-armor-t1';
export const CITADEL_MAT_ARMOR_T2_ID = 'citadel-mat-armor-t2';
export const CITADEL_MAT_ARMOR_T3_ID = 'citadel-mat-armor-t3';

export const CITADEL_MAT_SKILL_T1_ID = 'citadel-mat-skill-t1';
export const CITADEL_MAT_SKILL_T2_ID = 'citadel-mat-skill-t2';
export const CITADEL_MAT_SKILL_T3_ID = 'citadel-mat-skill-t3';

// Floors 21-30 Exclusive Chests (4 Rarities + Floor 30 Sasuke Exclusive Chest)
export const CITADEL_CHEST_RARE_ID = 'citadel-chest-rare';
export const CITADEL_CHEST_EPIC_ID = 'citadel-chest-epic';
export const CITADEL_CHEST_LEGENDARY_ID = 'citadel-chest-legendary';
export const CITADEL_CHEST_SECRET_ID = 'citadel-chest-secret';
export const CITADEL_SASUKE_CHEST_ID = 'citadel-sasuke-chest';
export const CITADEL_BOSS_50_CHEST_ID = 'citadel-chest-eclipse-50';

// Floors 21-30 Rare Passive Artifacts (balanced capped stats, NO x2 damage)
export const CITADEL_ARTIFACT_ABYSSAL_HEART_ID = 'citadel-artifact-abyssal-heart';
export const CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ID = 'citadel-artifact-susanoo-fragment';
export const CITADEL_ARTIFACT_UCHIHA_CREST_ID = 'citadel-artifact-uchiha-crest';

export const CITADEL_UPGRADE_LIMITS = {
  maxSwordEnhanceCount: 8,
  maxSwordBonusPct: 48,
  maxShadowEnhanceCount: 10,
  maxArmorEnhanceCount: 10,
  maxArmorBonusDefense: 220,
  maxArmorBonusDefensePct: 25,
  maxArmorBonusHp: 11_000,
  maxSkillLevel: 10,
  maxCooldownLevel: 10,
  maxSkillDamageBonusPct: 30,
  maxCooldownReductionPct: 30,
} as const;

export const CITADEL_SWORD_MATERIAL_SPECS: Record<string, { tier: 1 | 2 | 3; pctBonus: number }> = {
  [CITADEL_MAT_SWORD_T1_ID]: { tier: 1, pctBonus: 2.5 },
  [CITADEL_MAT_SWORD_T2_ID]: { tier: 2, pctBonus: 4 },
  [CITADEL_MAT_SWORD_T3_ID]: { tier: 3, pctBonus: 6 },
};

export const CITADEL_SHADOW_MATERIAL_SPECS: Record<
  string,
  { tier: 1 | 2 | 3; attackPct: number; hpPct: number }
> = {
  [CITADEL_MAT_SHADOW_T1_ID]: { tier: 1, attackPct: 4, hpPct: 5 },
  [CITADEL_MAT_SHADOW_T2_ID]: { tier: 2, attackPct: 6, hpPct: 8 },
  [CITADEL_MAT_SHADOW_T3_ID]: { tier: 3, attackPct: 8, hpPct: 11 },
};

export const CITADEL_ARMOR_MATERIAL_SPECS: Record<
  string,
  { tier: 1 | 2 | 3; defense: number; defensePct: number; bonusHp: number }
> = {
  [CITADEL_MAT_ARMOR_T1_ID]: { tier: 1, defense: 8, defensePct: 1, bonusHp: 350 },
  [CITADEL_MAT_ARMOR_T2_ID]: { tier: 2, defense: 14, defensePct: 2, bonusHp: 650 },
  [CITADEL_MAT_ARMOR_T3_ID]: { tier: 3, defense: 22, defensePct: 3, bonusHp: 1_100 },
};

export const CITADEL_SKILL_MATERIAL_SPECS: Record<
  string,
  { tier: 1 | 2 | 3; skillDamagePct: number; cooldownReductionPct: number }
> = {
  [CITADEL_MAT_SKILL_T1_ID]: { tier: 1, skillDamagePct: 2, cooldownReductionPct: 2 },
  [CITADEL_MAT_SKILL_T2_ID]: { tier: 2, skillDamagePct: 3, cooldownReductionPct: 3 },
  [CITADEL_MAT_SKILL_T3_ID]: { tier: 3, skillDamagePct: 4, cooldownReductionPct: 4 },
};

export const CITADEL_PASSIVE_ARTIFACT_SPECS: Record<
  string,
  { bonusHp: number; defensePct: number; attackPowerPct: number; speedBonusPct: number }
> = {
  [CITADEL_ARTIFACT_ABYSSAL_HEART_ID]: {
    bonusHp: 1_200,
    defensePct: 5,
    attackPowerPct: 0,
    speedBonusPct: 4,
  },
  [CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ID]: {
    bonusHp: 2_000,
    defensePct: 8,
    attackPowerPct: 8,
    speedBonusPct: 4,
  },
  [CITADEL_ARTIFACT_UCHIHA_CREST_ID]: {
    bonusHp: 2_800,
    defensePct: 10,
    attackPowerPct: 12,
    speedBonusPct: 8,
  },
};

export const CITADEL_EXCLUSIVE_F21_30_ITEM_IDS = new Set<string>([
  CITADEL_MAT_SWORD_T1_ID,
  CITADEL_MAT_SWORD_T2_ID,
  CITADEL_MAT_SWORD_T3_ID,
  CITADEL_MAT_SHADOW_T1_ID,
  CITADEL_MAT_SHADOW_T2_ID,
  CITADEL_MAT_SHADOW_T3_ID,
  CITADEL_MAT_ARMOR_T1_ID,
  CITADEL_MAT_ARMOR_T2_ID,
  CITADEL_MAT_ARMOR_T3_ID,
  CITADEL_MAT_SKILL_T1_ID,
  CITADEL_MAT_SKILL_T2_ID,
  CITADEL_MAT_SKILL_T3_ID,
  CITADEL_CHEST_RARE_ID,
  CITADEL_CHEST_EPIC_ID,
  CITADEL_CHEST_LEGENDARY_ID,
  CITADEL_CHEST_SECRET_ID,
  CITADEL_SASUKE_CHEST_ID,
  CITADEL_ARTIFACT_ABYSSAL_HEART_ID,
  CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ID,
  CITADEL_ARTIFACT_UCHIHA_CREST_ID,
]);

export interface LevelGatedSwordUpgradeSpec {
  requiredLevel: number;
  buyPrice: number;
  damageByLevel: readonly number[];
  upgradeCoinCosts: readonly number[];
}

export const LEVEL_GATED_SWORD_SPECS: Record<string, LevelGatedSwordUpgradeSpec> = {
  [KATANA_SWORD_ID]: {
    requiredLevel: 10,
    buyPrice: 20_000,
    damageByLevel: [8_000, 9_500, 11_200, 13_000, 15_000, 17_500],
    upgradeCoinCosts: [6_000, 10_000, 16_000, 24_000, 35_000],
  },
  [SHADOW_SWORD_ID]: {
    requiredLevel: 15,
    buyPrice: 200_000,
    damageByLevel: [25_000, 29_000, 33_500, 38_500, 44_000, 50_000],
    upgradeCoinCosts: [22_000, 36_000, 54_000, 78_000, 110_000],
  },
  [DARKNESS_SWORD_ID]: {
    requiredLevel: 18,
    buyPrice: 350_000,
    damageByLevel: [40_000, 46_500, 54_000, 62_000, 71_000, 81_000],
    upgradeCoinCosts: [45_000, 75_000, 115_000, 165_000, 230_000],
  },
  [INFINITY_SWORD_ID]: {
    requiredLevel: 20,
    buyPrice: 600_000,
    damageByLevel: [70_000, 82_000, 95_000, 110_000, 126_000, 145_000],
    upgradeCoinCosts: [90_000, 145_000, 220_000, 320_000, 450_000],
  },
  [IRON_CHAIN_SWORD_ID]: {
    requiredLevel: 25,
    buyPrice: 900_000,
    damageByLevel: [150_000, 175_000, 202_000, 232_000, 265_000, 300_000],
    upgradeCoinCosts: [140_000, 225_000, 340_000, 480_000, 650_000],
  },
  [DIMENSION_CUTTER_SWORD_ID]: {
    requiredLevel: 30,
    buyPrice: 1_400_000,
    damageByLevel: [300_000, 345_000, 395_000, 450_000, 515_000, 590_000],
    upgradeCoinCosts: [260_000, 420_000, 620_000, 880_000, 1_200_000],
  },
};

export function getLevelGatedSwordSpec(id: string): LevelGatedSwordUpgradeSpec | undefined {
  return LEVEL_GATED_SWORD_SPECS[id];
}

// Level-Gated Progression Shop Hoodies
export const KATANA_HOODIE_ID = 'katana-hoodie';
export const SHADOW_HOODIE_ID = 'shadow-hoodie';
export const DARKNESS_HOODIE_ID = 'darkness-hoodie';
export const INFINITY_HOODIE_ID = 'infinity-hoodie';
export const IRON_CHAIN_HOODIE_ID = 'iron-chain-hoodie';
export const DIMENSION_CUTTER_HOODIE_ID = 'dimension-cutter-hoodie';

export interface LevelGatedHoodieSpec {
  requiredLevel: number;
  buyPrice: number;
  bonusHp: number;
  baseDefense: number;
  defensePerLevel: number;
  upgradeCoinCosts: readonly number[];
}

export const LEVEL_GATED_HOODIE_SPECS: Record<string, LevelGatedHoodieSpec> = {
  [KATANA_HOODIE_ID]: {
    requiredLevel: 10,
    buyPrice: 10_000,
    bonusHp: 200,
    baseDefense: 22,
    defensePerLevel: 5,
    upgradeCoinCosts: [4_000, 7_500, 12_000, 18_000, 26_000],
  },
  [SHADOW_HOODIE_ID]: {
    requiredLevel: 15,
    buyPrice: 50_000,
    bonusHp: 1_000,
    baseDefense: 34,
    defensePerLevel: 8,
    upgradeCoinCosts: [14_000, 24_000, 38_000, 56_000, 80_000],
  },
  [DARKNESS_HOODIE_ID]: {
    requiredLevel: 18,
    buyPrice: 250_000,
    bonusHp: 2_000,
    baseDefense: 52,
    defensePerLevel: 12,
    upgradeCoinCosts: [32_000, 55_000, 85_000, 125_000, 175_000],
  },
  [INFINITY_HOODIE_ID]: {
    requiredLevel: 20,
    buyPrice: 350_000,
    bonusHp: 3_250,
    baseDefense: 74,
    defensePerLevel: 16,
    upgradeCoinCosts: [60_000, 100_000, 155_000, 225_000, 315_000],
  },
  [IRON_CHAIN_HOODIE_ID]: {
    requiredLevel: 25,
    buyPrice: 500_000,
    bonusHp: 4_000,
    baseDefense: 98,
    defensePerLevel: 20,
    upgradeCoinCosts: [95_000, 160_000, 240_000, 345_000, 480_000],
  },
  [DIMENSION_CUTTER_HOODIE_ID]: {
    requiredLevel: 30,
    buyPrice: 1_000_000,
    bonusHp: 6_800,
    baseDefense: 135,
    defensePerLevel: 28,
    upgradeCoinCosts: [175_000, 285_000, 420_000, 600_000, 840_000],
  },
};

export function getLevelGatedHoodieSpec(id: string): LevelGatedHoodieSpec | undefined {
  return LEVEL_GATED_HOODIE_SPECS[id];
}

// Clothing Store: Shirts
export const LINEN_SHIRT_ID = 'linen-damascus-shirt';
export const INDIGO_SHIRT_ID = 'indigo-artisan-shirt';
export const SILK_TUNIC_ID = 'silk-emperor-tunic';

// Clothing Store: Pants
export const COTTON_PANTS_ID = 'cotton-cargo-pants';
export const OLIVE_PANTS_ID = 'olive-traveler-pants';
export const OBSIDIAN_PANTS_ID = 'reinforced-obsidian-pants';

// Clothing Store: Shoes
export const LEATHER_BOOTS_ID = 'leather-souq-boots';
export const SWIFT_SHOES_ID = 'swift-runner-shoes';
export const CITADEL_GREAVES_ID = 'citadel-greaves-boots';

// Food Shop / Restaurant Items
export const SHAWARMA_ID = 'damascus-shawarma';
export const KEBAB_ID = 'aleppo-kebab';
export const FALAFEL_ID = 'falafel-plate';
export const QAMAR_DRINK_ID = 'qamar-al-din';
export const JASMINE_TEA_ID = 'jasmine-tea';
export const KUNAFA_ID = 'kunafa-nabulsia';

// Sasuke Boss Drop & Shop Items
export const SASUKE_SWORD_ID = 'sasuke-sword';
export const SASUKE_DEVELOPED_SWORD_ID = 'sasuke-developed-sword';
export const SHARINGAN_EYE_ID = 'sharingan-eye';
export const RINNEGAN_EYE_ID = 'rinnegan-eye';

export const SASUKE_SWORD_DAMAGE_BY_LEVEL = [1500, 2200, 3100, 4200] as const;
export const SASUKE_SWORD_UPGRADE_COSTS = [100_000, 200_000, 350_000] as const;
export const SASUKE_DEVELOPED_SWORD_DAMAGE_BY_LEVEL = [95_000, 125_000, 160_000, 200_000] as const;
export const SASUKE_DEVELOPED_SWORD_UPGRADE_COSTS = [500_000, 750_000, 1_100_000] as const;

// RAGNA Boss Legendary Drops
export const RAGNA_SWORD_ID = 'ragna-sword';
export const RAGNA_TOKEN_ID = 'ragna-token';
export const RAGNA_SWORD_DAMAGE_BY_LEVEL = [
  600_000,
  750_000,
  920_000,
  1_120_000,
  1_350_000,
  1_650_000,
] as const;
export const RAGNA_SWORD_UPGRADE_COSTS = [
  500_000,
  750_000,
  1_000_000,
  1_500_000,
  2_000_000,
] as const;

// TOJI INVASION Guaranteed Rewards (exclusively awarded 1x upon defeating TOJI)
export const TOJI_CURSED_SWORD_ID = 'toji-cursed-sword';
export const TOJI_HOODIE_ID = 'toji-hoodie';
export const TOJI_CURSED_SWORD_DAMAGE_BY_LEVEL = [
  180_000,
  240_000,
  320_000,
  420_000,
  540_000,
  700_000,
] as const;
export const TOJI_CURSED_SWORD_UPGRADE_COSTS = [
  180_000,
  300_000,
  460_000,
  680_000,
  960_000,
] as const;
export const TOJI_HOODIE_DEFENSE_BY_LEVEL = [32, 42, 54, 68, 84, 105] as const;
export const TOJI_HOODIE_UPGRADE_COSTS = [
  35_000,
  65_000,
  105_000,
  160_000,
  240_000,
] as const;

// M-RANK GOJO Defeat Guaranteed Outfit (complete Gojo appearance transformation)
export const GOJO_OUTFIT_ID = 'gojo-manga-outfit';
export const GOJO_OUTFIT_DEFENSE_BY_LEVEL = [48, 62, 78, 96, 118, 145] as const;
export const GOJO_OUTFIT_UPGRADE_COSTS = [
  120_000,
  200_000,
  320_000,
  480_000,
  700_000,
] as const;

// M-RANK GOJO Boss Exclusive Drop (50% drop rate, 10M base -> 30M across 3 upgrades)
export const GOJO_SWORD_ID = 'gojo-sword';
export const GOJO_SWORD_DROP_RATE = 0.5;
export const GOJO_SWORD_DAMAGE_BY_LEVEL = [
  10_000_000,
  15_500_000,
  22_000_000,
  30_000_000,
] as const;
export const GOJO_SWORD_UPGRADE_COSTS = [
  2_000_000,
  3_500_000,
  5_500_000,
] as const;

export function rollGojoSwordDrop(
  rng: () => number = Math.random,
  luckMultiplier = 1,
): boolean {
  const safeLuck = Number.isFinite(luckMultiplier) && luckMultiplier > 1 ? luckMultiplier : 1;
  return rng() < Math.min(1, GOJO_SWORD_DROP_RATE * safeLuck);
}

// ELEMENTAL MONSTER Boss Exclusive Drop (5% drop rate, 800,000 coin merge/upgrade cost)
export const ELEMENTAL_SWORD_ID = 'elemental-sword';
export const ELEMENTAL_SWORD_DAMAGE_BY_LEVEL = [
  240_000,
  320_000,
  415_000,
  525_000,
  650_000,
] as const;
export const ELEMENTAL_SWORD_UPGRADE_COSTS = [
  800_000,
  1_150_000,
  1_600_000,
  2_200_000,
] as const;

// MUZAN Boss Guaranteed Token & Shop Dual Blades (3 Tokens + 2,000,000 Coins)
export const MUZAN_TOKEN_ID = 'muzan-token';
export const MUZAN_TWIN_BLADES_ID = 'muzan-twin-blades';
export const MUZAN_TWIN_BLADES_PRICE = 2_000_000;
export const MUZAN_TWIN_BLADES_TOKEN_COST = 3;
export const MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL = [
  2_000_000,
  2_500_000,
  3_100_000,
  3_800_000,
  4_600_000,
  5_600_000,
] as const;
export const MUZAN_TWIN_BLADES_UPGRADE_COSTS = [
  600_000,
  950_000,
  1_400_000,
  2_000_000,
  2_800_000,
] as const;

// ITACHI Boss Exclusive Drop (20% drop rate, base damage 10,000,000, upgradeable)
export const TOTSUKA_SWORD_ID = 'totsuka-sword';
export const TOTSUKA_SWORD_DAMAGE_BY_LEVEL = [
  10_000_000,
  14_000_000,
  19_000_000,
  25_000_000,
  32_000_000,
  40_000_000,
] as const;
export const TOTSUKA_SWORD_UPGRADE_COSTS = [
  2_500_000,
  4_000_000,
  6_000_000,
  8_500_000,
  12_000_000,
] as const;

export function getEffectiveSwordDamage(item: GameItem | null | undefined): number {
  if (!item) return 0;
  const base = Math.max(0, item.stats?.damage ?? 0);
  const mult =
    typeof item.powerMultiplier === 'number' && Number.isFinite(item.powerMultiplier)
      ? Math.max(1, item.powerMultiplier)
      : 1;
  const citadelPct =
    typeof item.citadelDamageBonusPct === 'number' && Number.isFinite(item.citadelDamageBonusPct)
      ? Math.min(CITADEL_UPGRADE_LIMITS.maxSwordBonusPct, Math.max(0, item.citadelDamageBonusPct))
      : 0;
  return Math.round(base * mult * (1 + citadelPct / 100));
}

// =========================================================================
// HOODIES
// =========================================================================
export const BASIC_HOODIE_ITEM: GameItem = {
  id: BASIC_HOODIE_ID,
  name: 'Basic Hoodie',
  nameAr: 'السترة الأساسية',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'hoodie',
  description: 'Simple black cotton-fleece hoodie.',
  descriptionAr:
    'أبسط سترة قطنية سوداء في مدينة كيرو. تمنح حماية ودفئاً أساسياً دون قدرات خاصة.',
  stats: {
    defense: 2,
    weightKg: 0.6,
  },
  specialAbility: null,
  buyPrice: 53,
  sellPrice: 18,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const ALEPPO_HOODIE_ITEM: GameItem = {
  id: ALEPPO_HOODIE_ID,
  name: 'Aleppo Padded Hoodie',
  nameAr: 'سترة حلب المبطنة',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'hoodie',
  description: 'Quilted olive-charcoal winter hoodie.',
  descriptionAr:
    'سترة حلبية مبطنة بخياطة متينة ونسيج سميك يمتص الصدمات الخفيفة أثناء التدريب.',
  stats: {
    defense: 6,
    weightKg: 0.8,
  },
  specialAbility: null,
  buyPrice: 143,
  sellPrice: 65,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const DAMASCUS_ROYAL_HOODIE_ITEM: GameItem = {
  id: DAMASCUS_ROYAL_HOODIE_ID,
  name: 'Damascene Embroidered Hoodie',
  nameAr: 'سترة الشام المطرزة',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'hoodie',
  description: 'Deep burgundy Damascene fleece with golden trim.',
  descriptionAr:
    'سترة دمشقية عنابية مزينة بخيوط ذهبية تمنح دفاعاً قوياً وخفة في الحركة.',
  stats: {
    defense: 9,
    speedBonusPct: 4,
    weightKg: 0.7,
  },
  specialAbility: null,
  buyPrice: 218,
  sellPrice: 75,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const CITADEL_WARDEN_HOODIE_ITEM: GameItem = {
  id: CITADEL_WARDEN_HOODIE_ID,
  name: 'Citadel Warden Hoodie',
  nameAr: 'سترة حارس القلعة',
  rarity: 'Epic',
  rarityAr: 'ملحمي',
  category: 'hoodie',
  description: 'Reinforced slate-and-brass warden cloak hoodie.',
  descriptionAr:
    'سترة نخبوية من نسيج حراس قلعة حلب المقوى بلمسات نحاسية، توفر أعلى حماية دفاعية.',
  stats: {
    defense: 14,
    speedBonusPct: 6,
    weightKg: 0.9,
  },
  specialAbility: null,
  buyPrice: 360,
  sellPrice: 120,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const GUARDIAN_HOODIE_ITEM: GameItem = {
  id: GUARDIAN_HOODIE_ID,
  name: 'Legendary Guardian Hoodie',
  nameAr: 'سترة الحارس الأسطورية',
  rarity: 'Legendary',
  rarityAr: 'أسطوري',
  category: 'hoodie',
  description:
    'Legendary obsidian-black Guardian hoodie etched with glowing cyan-blue seams, silver trim, and the Guardian Anime Combo.',
  descriptionAr:
    'سترة أسطورية سوداء فاخرة بخياطة دقيقة وخطوط طاقة زرقاء سماوية متوهجة وشعار الحارس على الظهر. تمنح +50 صحة، +8% دفاع، +5% هجوم، +3% سرعة، +5% طاقة خاصة، وتفتح قدرة الضربة المتتالية للأنمي (GUARDIAN ANIME COMBO).',
  stats: {
    defense: 15,
    bonusHp: 50,
    defensePct: 8,
    attackPowerPct: 5,
    speedBonusPct: 3,
    specialEnergyPct: 5,
    weightKg: 0.85,
  },
  specialAbility: null,
  sellPrice: 650,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const PRO_HOODIE_ITEM: GameItem = {
  id: PRO_HOODIE_ID,
  name: 'PRO HOODIE',
  nameAr: 'هودي برو',
  rarity: 'Legendary',
  rarityAr: 'أسطوري',
  category: 'hoodie',
  description:
    'Legendary PRO HOODIE infused with ember-orange aura energy: +600 Health, +20% Movement Speed, and +20% Sword Damage across all normal and combo sword attacks.',
  descriptionAr:
    'سترة هودي برو الأسطورية بهالة نارية متوهجة. تمنح +600 نقطة صحة قصوى، +20% سرعة حركة، و+20% ضرراً إضافياً لجميع هجمات السيوف والكومبو.',
  stats: {
    defense: 18,
    bonusHp: 600,
    speedBonusPct: 20,
    swordDamagePct: 20,
    weightKg: 0.8,
  },
  specialAbility: null,
  buyPrice: 3750,
  sellPrice: 1250,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 2,
};

export const DARKNESS_KING_HOODIE_MAX_HP = 2000;

export const DARKNESS_KING_HOODIE_ITEM: GameItem = {
  id: DARKNESS_KING_HOODIE_ID,
  name: 'Darkness King Hoodie',
  nameAr: 'سترة ملك الظلام الأسطورية',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · ملك الظلام',
  category: 'hoodie',
  description:
    'Abyssal obsidian hoodie forged from the Darkness King aura: adds +2,000 bonus Max HP while worn, boosts Movement Speed by +30%, and surrounds the wearer in a royal purple-crimson aura.',
  descriptionAr:
    'سترة ملك الظلام الأسطورية المنسوجة من لهيب الهاوية. تمنح +2,000 نقطة صحة قصوى إضافية أثناء ارتدائها، وتزيد سرعة الحركة بنسبة +30%، وتحيط بالمقاتل بهالة ملكية أرجوانية متوهجة.',
  stats: {
    defense: 35,
    fixedMaxHp: DARKNESS_KING_HOODIE_MAX_HP,
    speedBonusPct: 30,
    weightKg: 0.7,
  },
  specialAbility: null,
  sellPrice: 5000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

export const ASTRAL_TITAN_SWORD_ITEM: GameItem = {
  id: ASTRAL_TITAN_SWORD_ID,
  name: 'Astral Titan Energy Greatsword',
  nameAr: 'سيف العملاق النجمي الأسطوري',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · العملاق النجمي',
  category: 'sword',
  description:
    'Black-violet energy greatsword forged from ASTRAL TITAN itself, crowned with an Astral Eye core. Deals 25,000 base damage, grants +15% speed & +15% max HP, and pierces all hidden boss damage reductions.',
  descriptionAr:
    'سيف طاقة أسود بنفسجي أسطوري مستخلص من العملاق النجمي مع نواة ASTRAL EYE. يسبب 25,000 ضرر أساسي ويمنح +15% سرعة و+15% صحة قصوى ويخترق كافة تقليصات الضرر المخفية للزعماء.',
  stats: {
    damage: 25000,
    attackSpeed: 1.4,
    speedBonusPct: 15,
    maxHpBonusPct: 15,
    weightKg: 1.45,
  },
  specialAbility: {
    id: 'void-destroyer-cataclysm',
    nameAr: 'قاطعة الكسوف النجمي',
    descriptionAr:
      'ضربة طاقة كونية بنفسجية وقرمزية تطلق موجة صدع بُعدي بقوة مضاعفة مع دفع هائل للعدو.',
    cooldownSec: 9,
    damageMultiplier: 3.5,
  },
  sellPrice: 18000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

export const ASTRAL_TITAN_HOODIE_ITEM: GameItem = {
  id: ASTRAL_TITAN_HOODIE_ID,
  name: 'Astral Titan Hoodie',
  nameAr: 'هودي العملاق النجمي الأسطوري',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · العملاق النجمي',
  category: 'hoodie',
  description:
    'Cosmic obsidian-violet hoodie forged from the Astral Titan eclipse aura: adds +3,500 bonus Max HP while worn, grants +35% Movement Speed, and wraps the wearer in radiant violet-crimson energy.',
  descriptionAr:
    'هودي العملاق النجمي الأسود البنفسجي المنسوج من طاقة الكسوف الكوني. يمنح +3,500 نقطة صحة قصوى إضافية أثناء ارتدائه ويزيد سرعة الحركة بنسبة +35% مع هالة نجمية قرمزية.',
  stats: {
    defense: 60,
    fixedMaxHp: ASTRAL_TITAN_HOODIE_MAX_HP,
    speedBonusPct: 35,
    weightKg: 0.65,
  },
  specialAbility: null,
  sellPrice: 15000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

/**
 * Normalizes legacy saved copies of the Darkness King Hoodie so existing player
 * saves automatically adopt the exact 2000 Max HP rule while preserving upgrade
 * level, upgraded defense, speed bonus, quantity, and sell value.
 */
export function normalizeSavedItem(item: GameItem): GameItem {
  const mult =
    typeof item.powerMultiplier === 'number' && Number.isFinite(item.powerMultiplier) && item.powerMultiplier > 1
      ? item.powerMultiplier
      : undefined;

  if (item.id === VOID_DESTROYER_SWORD_ID) {
    const clampedLevel = Math.max(
      0,
      Math.min(
        VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL.length - 1,
        Math.floor(item.upgradeLevel ?? 0),
      ),
    );
    return {
      ...VOID_DESTROYER_SWORD_ITEM,
      ...item,
      name: VOID_DESTROYER_SWORD_ITEM.name,
      nameAr: VOID_DESTROYER_SWORD_ITEM.nameAr,
      rarity: VOID_DESTROYER_SWORD_ITEM.rarity,
      rarityAr: VOID_DESTROYER_SWORD_ITEM.rarityAr,
      description: VOID_DESTROYER_SWORD_ITEM.description,
      descriptionAr: VOID_DESTROYER_SWORD_ITEM.descriptionAr,
      stats: {
        ...VOID_DESTROYER_SWORD_ITEM.stats,
        damage: VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL[clampedLevel],
        speedBonusPct: VOID_DESTROYER_SWORD_SPEED_BONUS_PCT,
        maxHpBonusPct: VOID_DESTROYER_SWORD_HP_BONUS_PCT,
      },
      specialAbility: VOID_DESTROYER_SWORD_ITEM.specialAbility
        ? { ...VOID_DESTROYER_SWORD_ITEM.specialAbility }
        : null,
      buyPrice: VOID_DESTROYER_SWORD_PRICE,
      quantity: 1,
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL.length - 1,
      powerMultiplier: mult,
    };
  }
  if (item.id === ODO_SWORD_ID) {
    const clampedLevel = Math.max(
      0,
      Math.min(ODO_SWORD_DAMAGE_BY_LEVEL.length - 1, Math.floor(item.upgradeLevel ?? 0)),
    );
    return {
      ...ODO_SWORD_ITEM,
      ...item,
      name: ODO_SWORD_ITEM.name,
      nameAr: ODO_SWORD_ITEM.nameAr,
      rarity: ODO_SWORD_ITEM.rarity,
      rarityAr: ODO_SWORD_ITEM.rarityAr,
      description: ODO_SWORD_ITEM.description,
      descriptionAr: ODO_SWORD_ITEM.descriptionAr,
      stats: {
        ...ODO_SWORD_ITEM.stats,
        damage: ODO_SWORD_DAMAGE_BY_LEVEL[clampedLevel],
      },
      specialAbility: ODO_SWORD_ITEM.specialAbility
        ? { ...ODO_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: ODO_SWORD_DAMAGE_BY_LEVEL.length - 1,
      powerMultiplier: mult,
    };
  }
  if (item.id === SASUKE_SWORD_ID) {
    const maxLevel = SASUKE_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...SASUKE_SWORD_ITEM,
      ...item,
      name: SASUKE_SWORD_ITEM.name,
      nameAr: SASUKE_SWORD_ITEM.nameAr,
      description: SASUKE_SWORD_ITEM.description,
      descriptionAr: SASUKE_SWORD_ITEM.descriptionAr,
      stats: {
        ...SASUKE_SWORD_ITEM.stats,
        damage: SASUKE_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ?? SASUKE_SWORD_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: SASUKE_SWORD_ITEM.specialAbility
        ? { ...SASUKE_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      powerMultiplier: mult,
    };
  }
  if (item.id === SASUKE_DEVELOPED_SWORD_ID) {
    const maxLevel = SASUKE_DEVELOPED_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...SASUKE_DEVELOPED_SWORD_ITEM,
      ...item,
      name: SASUKE_DEVELOPED_SWORD_ITEM.name,
      nameAr: SASUKE_DEVELOPED_SWORD_ITEM.nameAr,
      description: SASUKE_DEVELOPED_SWORD_ITEM.description,
      descriptionAr: SASUKE_DEVELOPED_SWORD_ITEM.descriptionAr,
      stats: {
        ...SASUKE_DEVELOPED_SWORD_ITEM.stats,
        damage:
          SASUKE_DEVELOPED_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ??
          SASUKE_DEVELOPED_SWORD_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: SASUKE_DEVELOPED_SWORD_ITEM.specialAbility
        ? { ...SASUKE_DEVELOPED_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      powerMultiplier: mult,
    };
  }
  if (item.id === RAGNA_SWORD_ID) {
    const maxLevel = RAGNA_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...RAGNA_SWORD_ITEM,
      ...item,
      name: RAGNA_SWORD_ITEM.name,
      nameAr: RAGNA_SWORD_ITEM.nameAr,
      description: RAGNA_SWORD_ITEM.description,
      descriptionAr: RAGNA_SWORD_ITEM.descriptionAr,
      stats: {
        ...RAGNA_SWORD_ITEM.stats,
        damage: RAGNA_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ?? RAGNA_SWORD_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: RAGNA_SWORD_ITEM.specialAbility
        ? { ...RAGNA_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      powerMultiplier: mult,
    };
  }
  if (item.id === TOJI_CURSED_SWORD_ID) {
    const maxLevel = TOJI_CURSED_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...TOJI_CURSED_SWORD_ITEM,
      ...item,
      name: TOJI_CURSED_SWORD_ITEM.name,
      nameAr: TOJI_CURSED_SWORD_ITEM.nameAr,
      description: TOJI_CURSED_SWORD_ITEM.description,
      descriptionAr: TOJI_CURSED_SWORD_ITEM.descriptionAr,
      stats: {
        ...TOJI_CURSED_SWORD_ITEM.stats,
        damage: TOJI_CURSED_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ?? TOJI_CURSED_SWORD_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: TOJI_CURSED_SWORD_ITEM.specialAbility
        ? { ...TOJI_CURSED_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      powerMultiplier: mult,
    };
  }
  if (item.id === TOJI_HOODIE_ID) {
    const maxLevel = TOJI_HOODIE_DEFENSE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const baseDef = TOJI_HOODIE_DEFENSE_BY_LEVEL[clampedLevel] ?? TOJI_HOODIE_DEFENSE_BY_LEVEL[0];
    return {
      ...TOJI_HOODIE_ITEM,
      ...item,
      name: TOJI_HOODIE_ITEM.name,
      nameAr: TOJI_HOODIE_ITEM.nameAr,
      rarity: TOJI_HOODIE_ITEM.rarity,
      rarityAr: TOJI_HOODIE_ITEM.rarityAr,
      description: TOJI_HOODIE_ITEM.description,
      descriptionAr: TOJI_HOODIE_ITEM.descriptionAr,
      stats: {
        ...TOJI_HOODIE_ITEM.stats,
        defense: Math.max(baseDef, item.stats?.defense ?? baseDef),
        ...(typeof item.stats?.defensePct === 'number'
          ? {
              defensePct: Math.max(
                TOJI_HOODIE_ITEM.stats.defensePct ?? 0,
                item.stats.defensePct,
              ),
            }
          : {}),
        ...(typeof item.stats?.bonusHp === 'number'
          ? {
              bonusHp: Math.max(
                TOJI_HOODIE_ITEM.stats.bonusHp ?? 0,
                item.stats.bonusHp,
              ),
            }
          : {}),
      },
      specialAbility: null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  if (item.id === CITADEL_ECLIPSE_SOVEREIGN_SWORD_ID) {
    const maxLevel = CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM,
      ...item,
      name: CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM.name,
      nameAr: CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM.nameAr,
      rarity: CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM.rarity,
      rarityAr: CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM.rarityAr,
      description: CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM.description,
      descriptionAr: CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM.descriptionAr,
      stats: {
        ...CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM.stats,
        damage:
          CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL[clampedLevel] ??
          CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM.specialAbility
        ? { ...CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  if (item.id === GOJO_OUTFIT_ID) {
    const maxLevel = GOJO_OUTFIT_DEFENSE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const baseDef = GOJO_OUTFIT_DEFENSE_BY_LEVEL[clampedLevel] ?? GOJO_OUTFIT_DEFENSE_BY_LEVEL[0];
    return {
      ...GOJO_OUTFIT_ITEM,
      ...item,
      name: GOJO_OUTFIT_ITEM.name,
      nameAr: GOJO_OUTFIT_ITEM.nameAr,
      rarity: GOJO_OUTFIT_ITEM.rarity,
      rarityAr: GOJO_OUTFIT_ITEM.rarityAr,
      description: GOJO_OUTFIT_ITEM.description,
      descriptionAr: GOJO_OUTFIT_ITEM.descriptionAr,
      stats: {
        ...GOJO_OUTFIT_ITEM.stats,
        defense: Math.max(baseDef, item.stats?.defense ?? baseDef),
        ...(typeof item.stats?.defensePct === 'number'
          ? {
              defensePct: Math.max(
                GOJO_OUTFIT_ITEM.stats.defensePct ?? 0,
                item.stats.defensePct,
              ),
            }
          : {}),
        ...(typeof item.stats?.bonusHp === 'number'
          ? {
              bonusHp: Math.max(
                GOJO_OUTFIT_ITEM.stats.bonusHp ?? 0,
                item.stats.bonusHp,
              ),
            }
          : {}),
      },
      specialAbility: null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  if (item.id === GOJO_SWORD_ID) {
    const maxLevel = GOJO_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...GOJO_SWORD_ITEM,
      ...item,
      name: GOJO_SWORD_ITEM.name,
      nameAr: GOJO_SWORD_ITEM.nameAr,
      rarity: GOJO_SWORD_ITEM.rarity,
      rarityAr: GOJO_SWORD_ITEM.rarityAr,
      description: GOJO_SWORD_ITEM.description,
      descriptionAr: GOJO_SWORD_ITEM.descriptionAr,
      stats: {
        ...GOJO_SWORD_ITEM.stats,
        damage: GOJO_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ?? GOJO_SWORD_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: GOJO_SWORD_ITEM.specialAbility
        ? { ...GOJO_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  if (item.id === ELEMENTAL_SWORD_ID) {
    const maxLevel = ELEMENTAL_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...ELEMENTAL_SWORD_ITEM,
      ...item,
      name: ELEMENTAL_SWORD_ITEM.name,
      nameAr: ELEMENTAL_SWORD_ITEM.nameAr,
      description: ELEMENTAL_SWORD_ITEM.description,
      descriptionAr: ELEMENTAL_SWORD_ITEM.descriptionAr,
      stats: {
        ...ELEMENTAL_SWORD_ITEM.stats,
        damage: ELEMENTAL_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ?? ELEMENTAL_SWORD_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: ELEMENTAL_SWORD_ITEM.specialAbility
        ? { ...ELEMENTAL_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      powerMultiplier: mult,
    };
  }
  if (item.id === MUZAN_TWIN_BLADES_ID) {
    const maxLevel = MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...MUZAN_TWIN_BLADES_ITEM,
      ...item,
      name: MUZAN_TWIN_BLADES_ITEM.name,
      nameAr: MUZAN_TWIN_BLADES_ITEM.nameAr,
      rarity: MUZAN_TWIN_BLADES_ITEM.rarity,
      rarityAr: MUZAN_TWIN_BLADES_ITEM.rarityAr,
      description: MUZAN_TWIN_BLADES_ITEM.description,
      descriptionAr: MUZAN_TWIN_BLADES_ITEM.descriptionAr,
      stats: {
        ...MUZAN_TWIN_BLADES_ITEM.stats,
        damage: MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL[clampedLevel] ?? MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: MUZAN_TWIN_BLADES_ITEM.specialAbility
        ? { ...MUZAN_TWIN_BLADES_ITEM.specialAbility }
        : null,
      buyPrice: MUZAN_TWIN_BLADES_ITEM.buyPrice,
      requiredTokens: MUZAN_TWIN_BLADES_ITEM.requiredTokens
        ? { ...MUZAN_TWIN_BLADES_ITEM.requiredTokens }
        : undefined,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  if (item.id === MUZAN_TOKEN_ID) {
    return {
      ...MUZAN_TOKEN_ITEM,
      ...item,
      name: MUZAN_TOKEN_ITEM.name,
      nameAr: MUZAN_TOKEN_ITEM.nameAr,
      rarity: MUZAN_TOKEN_ITEM.rarity,
      rarityAr: MUZAN_TOKEN_ITEM.rarityAr,
      description: MUZAN_TOKEN_ITEM.description,
      descriptionAr: MUZAN_TOKEN_ITEM.descriptionAr,
      stats: { ...MUZAN_TOKEN_ITEM.stats },
      specialAbility: null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
    };
  }
  if (item.id === TOTSUKA_SWORD_ID) {
    const maxLevel = TOTSUKA_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...TOTSUKA_SWORD_ITEM,
      ...item,
      name: TOTSUKA_SWORD_ITEM.name,
      nameAr: TOTSUKA_SWORD_ITEM.nameAr,
      rarity: TOTSUKA_SWORD_ITEM.rarity,
      rarityAr: TOTSUKA_SWORD_ITEM.rarityAr,
      description: TOTSUKA_SWORD_ITEM.description,
      descriptionAr: TOTSUKA_SWORD_ITEM.descriptionAr,
      stats: {
        ...TOTSUKA_SWORD_ITEM.stats,
        damage: TOTSUKA_SWORD_DAMAGE_BY_LEVEL[clampedLevel] ?? TOTSUKA_SWORD_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: TOTSUKA_SWORD_ITEM.specialAbility
        ? { ...TOTSUKA_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  if (item.id === CITADEL_SSS_SOVEREIGN_SWORD_ID) {
    const maxLevel = CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...CITADEL_SSS_SOVEREIGN_SWORD_ITEM,
      ...item,
      name: CITADEL_SSS_SOVEREIGN_SWORD_ITEM.name,
      nameAr: CITADEL_SSS_SOVEREIGN_SWORD_ITEM.nameAr,
      rarity: CITADEL_SSS_SOVEREIGN_SWORD_ITEM.rarity,
      rarityAr: CITADEL_SSS_SOVEREIGN_SWORD_ITEM.rarityAr,
      description: CITADEL_SSS_SOVEREIGN_SWORD_ITEM.description,
      descriptionAr: CITADEL_SSS_SOVEREIGN_SWORD_ITEM.descriptionAr,
      stats: {
        ...CITADEL_SSS_SOVEREIGN_SWORD_ITEM.stats,
        damage:
          CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL[clampedLevel] ??
          CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: CITADEL_SSS_SOVEREIGN_SWORD_ITEM.specialAbility
        ? { ...CITADEL_SSS_SOVEREIGN_SWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  if (item.id === CITADEL_FOUNDING_GREATSWORD_ID) {
    const maxLevel = CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...CITADEL_FOUNDING_GREATSWORD_ITEM,
      ...item,
      name: CITADEL_FOUNDING_GREATSWORD_ITEM.name,
      nameAr: CITADEL_FOUNDING_GREATSWORD_ITEM.nameAr,
      rarity: CITADEL_FOUNDING_GREATSWORD_ITEM.rarity,
      rarityAr: CITADEL_FOUNDING_GREATSWORD_ITEM.rarityAr,
      description: CITADEL_FOUNDING_GREATSWORD_ITEM.description,
      descriptionAr: CITADEL_FOUNDING_GREATSWORD_ITEM.descriptionAr,
      stats: {
        ...CITADEL_FOUNDING_GREATSWORD_ITEM.stats,
        damage:
          CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL[clampedLevel] ??
          CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL[0],
      },
      specialAbility: CITADEL_FOUNDING_GREATSWORD_ITEM.specialAbility
        ? { ...CITADEL_FOUNDING_GREATSWORD_ITEM.specialAbility }
        : null,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }

  const gatedSpec = LEVEL_GATED_SWORD_SPECS[item.id];
  const gatedCatalog = ITEM_CATALOG[item.id];
  if (gatedSpec && gatedCatalog) {
    const maxLevel = gatedSpec.damageByLevel.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...gatedCatalog,
      ...item,
      name: gatedCatalog.name,
      nameAr: gatedCatalog.nameAr,
      rarity: gatedCatalog.rarity,
      rarityAr: gatedCatalog.rarityAr,
      description: gatedCatalog.description,
      descriptionAr: gatedCatalog.descriptionAr,
      stats: {
        ...gatedCatalog.stats,
        damage: gatedSpec.damageByLevel[clampedLevel] ?? gatedSpec.damageByLevel[0],
      },
      specialAbility: gatedCatalog.specialAbility
        ? { ...gatedCatalog.specialAbility }
        : null,
      buyPrice: gatedSpec.buyPrice,
      requiredLevel: gatedSpec.requiredLevel,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      powerMultiplier: mult,
    };
  }
  const gatedHoodieSpec = LEVEL_GATED_HOODIE_SPECS[item.id];
  if (gatedHoodieSpec && gatedCatalog) {
    const maxLevel = gatedHoodieSpec.upgradeCoinCosts.length;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const baseDef = gatedHoodieSpec.baseDefense + clampedLevel * gatedHoodieSpec.defensePerLevel;
    return {
      ...gatedCatalog,
      ...item,
      name: gatedCatalog.name,
      nameAr: gatedCatalog.nameAr,
      rarity: gatedCatalog.rarity,
      rarityAr: gatedCatalog.rarityAr,
      description: gatedCatalog.description,
      descriptionAr: gatedCatalog.descriptionAr,
      stats: {
        ...gatedCatalog.stats,
        bonusHp: Math.max(gatedHoodieSpec.bonusHp, item.stats?.bonusHp ?? gatedHoodieSpec.bonusHp),
        defense: Math.max(baseDef, item.stats?.defense ?? baseDef),
        ...(typeof item.stats?.defensePct === 'number'
          ? {
              defensePct: Math.max(
                gatedCatalog.stats.defensePct ?? 0,
                item.stats.defensePct,
              ),
            }
          : {}),
      },
      specialAbility: null,
      buyPrice: gatedHoodieSpec.buyPrice,
      requiredLevel: gatedHoodieSpec.requiredLevel,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  if (item.id === PRO_HOODIE_ID) {
    const maxLevel = 2;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const baseDef =
      (PRO_HOODIE_ITEM.stats.defense ?? 18) +
      (clampedLevel >= 1 ? 5 : 0) +
      (clampedLevel >= 2 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.defenseDelta : 0);
    const minBonusHp =
      (PRO_HOODIE_ITEM.stats.bonusHp ?? 600) +
      (clampedLevel >= 2 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.bonusHpDelta : 0);
    const minSpeedPct =
      (PRO_HOODIE_ITEM.stats.speedBonusPct ?? 20) +
      (clampedLevel >= 2 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.speedBonusPctDelta : 0);
    const minSwordPct =
      (PRO_HOODIE_ITEM.stats.swordDamagePct ?? 20) +
      (clampedLevel >= 2 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.swordDamagePctDelta : 0);
    return {
      ...PRO_HOODIE_ITEM,
      ...item,
      name: PRO_HOODIE_ITEM.name,
      nameAr: PRO_HOODIE_ITEM.nameAr,
      rarity: PRO_HOODIE_ITEM.rarity,
      rarityAr: PRO_HOODIE_ITEM.rarityAr,
      description: PRO_HOODIE_ITEM.description,
      descriptionAr: PRO_HOODIE_ITEM.descriptionAr,
      stats: {
        ...PRO_HOODIE_ITEM.stats,
        ...item.stats,
        defense: Math.max(baseDef, item.stats?.defense ?? baseDef),
        bonusHp: Math.max(minBonusHp, item.stats?.bonusHp ?? minBonusHp),
        speedBonusPct: Math.max(minSpeedPct, item.stats?.speedBonusPct ?? minSpeedPct),
        swordDamagePct: Math.max(minSwordPct, item.stats?.swordDamagePct ?? minSwordPct),
        weightKg: PRO_HOODIE_ITEM.stats.weightKg,
      },
      specialAbility: null,
      buyPrice: PRO_HOODIE_ITEM.buyPrice,
      sellPrice: PRO_HOODIE_ITEM.sellPrice,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  const fixedSwordCurve = FIXED_SWORD_UPGRADE_CURVES[item.id];
  if (fixedSwordCurve && gatedCatalog) {
    const maxLevel = fixedSwordCurve.damageByLevel.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    return {
      ...gatedCatalog,
      ...item,
      name: gatedCatalog.name,
      nameAr: gatedCatalog.nameAr,
      rarity: gatedCatalog.rarity,
      rarityAr: gatedCatalog.rarityAr,
      description: gatedCatalog.description,
      descriptionAr: gatedCatalog.descriptionAr,
      stats: {
        ...gatedCatalog.stats,
        damage: fixedSwordCurve.damageByLevel[clampedLevel] ?? fixedSwordCurve.damageByLevel[0],
      },
      specialAbility: gatedCatalog.specialAbility
        ? { ...gatedCatalog.specialAbility }
        : null,
      buyPrice: gatedCatalog.buyPrice,
      sellPrice: item.sellPrice ?? gatedCatalog.sellPrice,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  if (item.id === DARKNESS_KING_HOODIE_ID || item.id === ASTRAL_TITAN_HOODIE_ID) {
    const template =
      item.id === DARKNESS_KING_HOODIE_ID
        ? DARKNESS_KING_HOODIE_ITEM
        : ASTRAL_TITAN_HOODIE_ITEM;
    const curve = FIXED_HOODIE_UPGRADE_CURVES[item.id];
    const maxLevel = curve ? curve.defenseByLevel.length - 1 : (template.maxUpgradeLevel ?? 3);
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const expectedDef = curve?.defenseByLevel[clampedLevel] ?? template.stats.defense ?? 35;
    const preservedDefense =
      typeof item.stats?.defense === 'number' && Number.isFinite(item.stats.defense)
        ? Math.max(expectedDef, item.stats.defense)
        : expectedDef;
    const { hpMultiplier: _legacyMult, ...restStats } = item.stats ?? {
      weightKg: template.stats.weightKg,
    };
    void _legacyMult;
    return {
      ...template,
      ...item,
      name: template.name,
      nameAr: template.nameAr,
      rarity: template.rarity,
      rarityAr: template.rarityAr,
      description: template.description,
      descriptionAr: template.descriptionAr,
      stats: {
        ...restStats,
        defense: preservedDefense,
        fixedMaxHp:
          item.id === DARKNESS_KING_HOODIE_ID
            ? DARKNESS_KING_HOODIE_MAX_HP
            : ASTRAL_TITAN_HOODIE_MAX_HP,
        speedBonusPct: template.stats.speedBonusPct,
        weightKg: template.stats.weightKg,
        ...(typeof item.stats?.defensePct === 'number'
          ? { defensePct: item.stats.defensePct }
          : {}),
        ...(typeof item.stats?.bonusHp === 'number' ? { bonusHp: item.stats.bonusHp } : {}),
      },
      specialAbility: null,
      sellPrice: item.sellPrice ?? template.sellPrice,
      maxUpgradeLevel: maxLevel,
      upgradeLevel: clampedLevel,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  const fixedHoodieCurve = FIXED_HOODIE_UPGRADE_CURVES[item.id];
  if (fixedHoodieCurve && gatedCatalog) {
    const maxLevel = fixedHoodieCurve.defenseByLevel.length - 1;
    const clampedLevel = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const expectedDef =
      fixedHoodieCurve.defenseByLevel[clampedLevel] ?? fixedHoodieCurve.defenseByLevel[0];
    return {
      ...gatedCatalog,
      ...item,
      name: gatedCatalog.name,
      nameAr: gatedCatalog.nameAr,
      rarity: gatedCatalog.rarity,
      rarityAr: gatedCatalog.rarityAr,
      description: gatedCatalog.description,
      descriptionAr: gatedCatalog.descriptionAr,
      stats: {
        ...gatedCatalog.stats,
        ...item.stats,
        defense: Math.max(expectedDef, item.stats?.defense ?? expectedDef),
        ...(typeof gatedCatalog.stats.bonusHp === 'number' || typeof item.stats?.bonusHp === 'number'
          ? {
              bonusHp: Math.max(
                gatedCatalog.stats.bonusHp ?? 0,
                item.stats?.bonusHp ?? 0,
              ),
            }
          : {}),
        ...(typeof gatedCatalog.stats.defensePct === 'number' ||
        typeof item.stats?.defensePct === 'number'
          ? {
              defensePct: Math.max(
                gatedCatalog.stats.defensePct ?? 0,
                item.stats?.defensePct ?? 0,
              ),
            }
          : {}),
      },
      specialAbility: null,
      buyPrice: gatedCatalog.buyPrice,
      sellPrice: item.sellPrice ?? gatedCatalog.sellPrice,
      quantity: Math.max(1, Math.floor(item.quantity ?? 1)),
      upgradeLevel: clampedLevel,
      maxUpgradeLevel: maxLevel,
      ...(mult ? { powerMultiplier: mult } : {}),
    };
  }
  return { ...item, ...(mult ? { powerMultiplier: mult } : {}) };
}

/**
 * Computes player maximum HP cleanly without stacking duplicate item bonuses.
 * - `fixedMaxHp` (e.g. Darkness King Hoodie +2,000 HP, Astral Titan Hoodie +3,500 HP)
 *   acts as additive bonus Max HP so it never replaces or reduces the player's current Max HP.
 * - Percentage bonuses (e.g. Void Destroyer Sword +20% max HP) apply ONCE per unique item ID
 *   and cleanly disappear when unequipped.
 */
export function computePlayerMaxHp(baseMaxHp: number, equippedItems: readonly GameItem[]): number {
  let bonusHp = 0;
  let hpMult = 1;
  let bonusPct = 0;
  const seenIds = new Set<string>();
  for (const it of equippedItems) {
    if (!it || seenIds.has(it.id)) continue;
    seenIds.add(it.id);
    if (typeof it.stats.fixedMaxHp === 'number' && it.stats.fixedMaxHp > 0) {
      bonusHp += Math.round(it.stats.fixedMaxHp);
    } else if (it.id === DARKNESS_KING_HOODIE_ID) {
      bonusHp += DARKNESS_KING_HOODIE_MAX_HP;
    } else if (it.id === ASTRAL_TITAN_HOODIE_ID) {
      bonusHp += ASTRAL_TITAN_HOODIE_MAX_HP;
    }
    if (it.stats.bonusHp && it.stats.bonusHp > 0) {
      bonusHp += it.stats.bonusHp;
    }
    if (it.stats.hpMultiplier && it.stats.hpMultiplier > 1) {
      hpMult *= it.stats.hpMultiplier;
    }
    if (typeof it.stats.maxHpBonusPct === 'number' && it.stats.maxHpBonusPct > 0) {
      bonusPct += it.stats.maxHpBonusPct;
    }
  }
  const pctMult = 1 + bonusPct / 100;
  return Math.max(100, Math.round((baseMaxHp + bonusHp) * hpMult * pctMult));
}

/**
 * Computes player movement speed multiplier cleanly without stacking duplicate item IDs.
 */
export function computePlayerSpeedMultiplier(equippedItems: readonly GameItem[]): number {
  let pct = 0;
  const seenIds = new Set<string>();
  for (const it of equippedItems) {
    if (!it || seenIds.has(it.id)) continue;
    seenIds.add(it.id);
    if (typeof it.stats.speedBonusPct === 'number' && it.stats.speedBonusPct > 0) {
      pct += it.stats.speedBonusPct;
    }
  }
  return 1 + pct / 100;
}

export const GUARDIAN_SWORD_ITEM: GameItem = {
  id: GUARDIAN_SWORD_ID,
  name: 'First Guardian Greatsword',
  nameAr: 'سيف الحارس الأول',
  rarity: 'Epic',
  rarityAr: 'ملحمي',
  category: 'sword',
  description: 'Forged dark-silver greatsword infused with azure Guardian energy.',
  descriptionAr:
    'سيف الحارس الأول المصقول من الفضة الداكنة وطاقة الحارس الزرقاء؛ يطلق موجة طاقة قاطعة ويُحصل عليه بنسبة 10% عند هزيمة الحارس الأول.',
  stats: {
    damage: 30,
    attackSpeed: 1.2,
    attackPowerPct: 6,
    weightKg: 1.6,
  },
  specialAbility: {
    id: 'crescent-wave',
    nameAr: 'نصل الحارس السماوي',
    descriptionAr: 'ضربة قاطعة مشحونة بطاقة زرقاء عميقة تشق الحلبة وتضاعف الضرر.',
    cooldownSec: 7,
    damageMultiplier: 2.55,
  },
  sellPrice: 480,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const GUARDIAN_CROWN_ITEM: GameItem = {
  id: GUARDIAN_CROWN_ID,
  name: 'Crown of the First Guardian',
  nameAr: 'تاج الحارس الأول',
  rarity: 'Epic',
  rarityAr: 'ملحمي',
  category: 'crown',
  description: 'Ancient dark-silver crown inlaid with a glowing azure Guardian crystal.',
  descriptionAr:
    'تاج أثري من الفضة الداكنة يتوسطه بلور سماوي متوهج؛ يُمنح بنسبة 5% عند الانتصار الأول على الحارس الأول.',
  stats: {
    defense: 6,
    bonusHp: 25,
    defensePct: 4,
    attackPowerPct: 4,
    specialEnergyPct: 5,
    weightKg: 0.4,
  },
  specialAbility: null,
  sellPrice: 520,
  quantity: 1,
};

export const GUARDIAN_HUNTER_HOODIE_ITEM: GameItem = {
  id: GUARDIAN_HUNTER_HOODIE_ID,
  name: 'Guardian Hunter Hoodie',
  nameAr: 'سترة صائد الحارس الحصرية',
  rarity: 'Legendary',
  rarityAr: 'حصرية · أسطوري',
  category: 'hoodie',
  description:
    'Exclusive obsidian-black Guardian Hunter hoodie with gilded-silver accents, bright blue energy lines, glowing back Guardian crest, and the Guardian Thunder ability.',
  descriptionAr:
    'سترة حصرية من صندوق البوابة المركزية باللون الأسود الفاخر وخطوط الطاقة الزرقاء. تمنح +18 دفاعاً أساسياً، +24% تقليل ضرر إضافي، +320 صحة، +15% سرعة حركة، +15% ضرر السيف، وتفتح قدرة صاعقة الحارس (Guardian Thunder).',
  stats: {
    defense: 18,
    bonusHp: 320,
    defensePct: 24,
    speedBonusPct: 15,
    swordDamagePct: 15,
    specialEnergyPct: 12,
    weightKg: 0.8,
  },
  specialAbility: null,
  sellPrice: 540,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const GUARDIAN_SLAYER_SWORD_ITEM: GameItem = {
  id: GUARDIAN_SLAYER_SWORD_ID,
  name: 'Guardian Slayer Sword',
  nameAr: 'سيف قاهر الحارس الحصري',
  rarity: 'Legendary',
  rarityAr: 'حصري · أسطوري',
  category: 'sword',
  description:
    'Exclusive dark-obsidian and silver slayer blade infused with a radiant blue energy edge and the Guardian Execution thrust ability.',
  descriptionAr:
    'سيف حصري من صندوق البوابة المركزية بنصل طاقة أزرق متوهج وتفاصيل فضية؛ يمنح ضرراً أساسياً 42 مع زيادة +55% لضرر السيوف و+15% سرعة حركة ويطلق قدرة إعدام الحارس.',
  stats: {
    damage: 42,
    attackSpeed: 1.25,
    swordDamagePct: 55,
    speedBonusPct: 15,
    weightKg: 1.35,
  },
  specialAbility: {
    id: 'guardian-execution',
    nameAr: 'إعدام الحارس (Guardian Execution)',
    descriptionAr:
      'يرصد الهدف ويقفل عليه، يندفع نحوه بسرعة خاطفة، ثم يوجّه طعنة نصل طاقة أزرق مركّزة تسبب ضرراً هائلاً عند الإصابة الفعلية.',
    cooldownSec: 8,
    damageMultiplier: 3.1,
  },
  sellPrice: 580,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

// =========================================================================
// SHIRTS
// =========================================================================
export const LINEN_SHIRT_ITEM: GameItem = {
  id: LINEN_SHIRT_ID,
  name: 'Damascus Linen Shirt',
  nameAr: 'قميص كتان دمشقي',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'shirt',
  description: 'Breathable cream Syrian linen shirt.',
  descriptionAr: 'قميص كتان خفيف ومريح بألوان دمشق الهادئة، مثالي للتجوال تحت شمس الظهيرة.',
  stats: {
    defense: 1,
    weightKg: 0.3,
  },
  specialAbility: null,
  buyPrice: 42,
  sellPrice: 14,
  quantity: 1,
};

export const INDIGO_SHIRT_ITEM: GameItem = {
  id: INDIGO_SHIRT_ID,
  name: 'Indigo Artisan Shirt',
  nameAr: 'قميص نيلي مطرز',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'shirt',
  description: 'Deep indigo shirt with Damascene collar embroidery.',
  descriptionAr: 'قميص مصبوغ بالنيلة التقليدية ومطرز بدقة، يرفع الحماية والأناقة معاً.',
  stats: {
    defense: 3,
    speedBonusPct: 2,
    weightKg: 0.35,
  },
  specialAbility: null,
  buyPrice: 83,
  sellPrice: 28,
  quantity: 1,
};

export const SILK_TUNIC_ITEM: GameItem = {
  id: SILK_TUNIC_ID,
  name: 'Emperor Silk Shirt',
  nameAr: 'قميص الحرير الدمشقي',
  rarity: 'Epic',
  rarityAr: 'ملحمي',
  category: 'shirt',
  description: 'Lustrous woven silk tunic from Souq Al-Harir.',
  descriptionAr: 'قميص منسوج من أرقى خيوط سوق الحرير، يمنح حماية متماسكة وراحة فائقة.',
  stats: {
    defense: 5,
    speedBonusPct: 4,
    weightKg: 0.25,
  },
  specialAbility: null,
  buyPrice: 143,
  sellPrice: 48,
  quantity: 1,
};

// =========================================================================
// PANTS
// =========================================================================
export const COTTON_PANTS_ITEM: GameItem = {
  id: COTTON_PANTS_ID,
  name: 'Cotton City Trousers',
  nameAr: 'بنطال قطني عملي',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'pants',
  description: 'Sturdy sand-toned cotton trousers.',
  descriptionAr: 'بنطال قطني عملي بلون الحجر الرملي مناسب للمشي الطويل في حارات المدينة.',
  stats: {
    defense: 1,
    weightKg: 0.5,
  },
  specialAbility: null,
  buyPrice: 48,
  sellPrice: 16,
  quantity: 1,
};

export const OLIVE_PANTS_ITEM: GameItem = {
  id: OLIVE_PANTS_ID,
  name: 'Olive Traveler Pants',
  nameAr: 'بنطال الرحالة الزيتوني',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'pants',
  description: 'Reinforced olive cargo trousers.',
  descriptionAr: 'بنطال رحالة زيتوني مقوى عند الركبتين، يتحمل القفز والمراوغة السريعة.',
  stats: {
    defense: 3,
    speedBonusPct: 3,
    weightKg: 0.55,
  },
  specialAbility: null,
  buyPrice: 90,
  sellPrice: 30,
  quantity: 1,
};

export const OBSIDIAN_PANTS_ITEM: GameItem = {
  id: OBSIDIAN_PANTS_ID,
  name: 'Obsidian Guard Trousers',
  nameAr: 'بنطال الحارس الداكن',
  rarity: 'Epic',
  rarityAr: 'ملحمي',
  category: 'pants',
  description: 'Dark basalt-weave reinforced trousers.',
  descriptionAr: 'بنطال داكن محصن بنسيج البازلت المتين لامتصاص صدمات السقوط والقتال.',
  stats: {
    defense: 5,
    speedBonusPct: 4,
    weightKg: 0.65,
  },
  specialAbility: null,
  buyPrice: 158,
  sellPrice: 52,
  quantity: 1,
};

// =========================================================================
// SHOES
// =========================================================================
export const LEATHER_BOOTS_ID_ITEM: GameItem = {
  id: LEATHER_BOOTS_ID,
  name: 'Damascus Leather Boots',
  nameAr: 'حذاء جلدي دمشقي',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'shoes',
  description: 'Hand-stitched chestnut leather shoes.',
  descriptionAr: 'حذاء جلدي مصنوع يدوياً في سوق الدباغين، متين ومريح على الحجر المرصوف.',
  stats: {
    defense: 1,
    speedBonusPct: 4,
    weightKg: 0.6,
  },
  specialAbility: null,
  buyPrice: 45,
  sellPrice: 15,
  quantity: 1,
};

export const SWIFT_SHOES_ITEM: GameItem = {
  id: SWIFT_SHOES_ID,
  name: 'Orontes Swift Runners',
  nameAr: 'حذاء العاصي السريع',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'shoes',
  description: 'Lightweight teal-trimmed athletic shoes.',
  descriptionAr: 'حذاء خفيف بنعل مرن يزيد سرعة الحركة والركض في أرجاء المدينة بنسبة 10%.',
  stats: {
    defense: 2,
    speedBonusPct: 10,
    weightKg: 0.4,
  },
  specialAbility: null,
  buyPrice: 102,
  sellPrice: 34,
  quantity: 1,
};

export const CITADEL_GREAVES_ITEM: GameItem = {
  id: CITADEL_GREAVES_ID,
  name: 'Citadel Brass-Trimmed Boots',
  nameAr: 'جزمة القلعة المدرعة',
  rarity: 'Epic',
  rarityAr: 'ملحمي',
  category: 'shoes',
  description: 'Heavy dark boots reinforced with brass plates.',
  descriptionAr: 'جزمة قتالية مقواة بصفائح نحاسية لحماية القدمين وزيادة التوازن والسرعة.',
  stats: {
    defense: 4,
    speedBonusPct: 7,
    weightKg: 0.85,
  },
  specialAbility: null,
  buyPrice: 173,
  sellPrice: 58,
  quantity: 1,
};

// =========================================================================
// FOOD ITEMS
// =========================================================================
export const FALAFEL_ITEM: GameItem = {
  id: FALAFEL_ID,
  name: 'Syrian Falafel & Hummus',
  nameAr: 'صحن فلافل وحمص',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'food',
  description: 'Crispy Damascene falafel with tahini and fresh herbs.',
  descriptionAr: 'وجبة شعبية مقرمشة بالحمص والسمسم، تستعيد +22 نقطة صحة فوراً.',
  stats: {
    healHp: 22,
    weightKg: 0.35,
  },
  specialAbility: null,
  buyPrice: 18,
  sellPrice: 6,
  quantity: 1,
};

export const JASMINE_TEA_ITEM: GameItem = {
  id: JASMINE_TEA_ID,
  name: 'Damascus Jasmine Tea',
  nameAr: 'شاي بالياسمين والنعناع',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'food',
  description: 'Aromatic hot Syrian tea.',
  descriptionAr: 'كوب دافئ من الشاي الدمشقي المنعش بالياسمين، يستعيد +18 نقطة صحة.',
  stats: {
    healHp: 18,
    weightKg: 0.2,
  },
  specialAbility: null,
  buyPrice: 15,
  sellPrice: 5,
  quantity: 1,
};

export const QAMAR_DRINK_ITEM: GameItem = {
  id: QAMAR_DRINK_ID,
  name: 'Qamar Al-Din Apricot Nectar',
  nameAr: 'شراب قمر الدين المبرد',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'food',
  description: 'Chilled Damascus apricot nectar.',
  descriptionAr: 'عصير قمر الدين الغوطي المثلج والمنعش؛ يستعيد +25 نقطة صحة فوراً.',
  stats: {
    healHp: 25,
    weightKg: 0.3,
  },
  specialAbility: null,
  buyPrice: 21,
  sellPrice: 7,
  quantity: 1,
};

export const SHAWARMA_ITEM: GameItem = {
  id: SHAWARMA_ID,
  name: 'Damascene Shawarma Wrap',
  nameAr: 'شاورما دمشقية',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'food',
  description: 'Charcoal-roasted Damascus shawarma with garlic sauce.',
  descriptionAr: 'شاورما شامية ساخنة محمصة على الفحم، تستعيد +38 نقطة صحة.',
  stats: {
    healHp: 38,
    weightKg: 0.4,
  },
  specialAbility: null,
  buyPrice: 27,
  sellPrice: 9,
  quantity: 1,
};

export const KUNAFA_ITEM: GameItem = {
  id: KUNAFA_ID,
  name: 'Syrian Cheese Kunafa',
  nameAr: 'كنافة شامية بالجبن والفستق',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'food',
  description: 'Golden pastry soaked in blossom syrup and Aleppo pistachio.',
  descriptionAr: 'حلوى شامية دافئة بالفستق الحلبي وماء الزهر، تستعيد +50 نقطة صحة.',
  stats: {
    healHp: 50,
    weightKg: 0.35,
  },
  specialAbility: null,
  buyPrice: 36,
  sellPrice: 12,
  quantity: 1,
};

export const KEBAB_ITEM: GameItem = {
  id: KEBAB_ID,
  name: 'Aleppo Charcoal Kebab Platter',
  nameAr: 'كباب حلبي مشوي',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'food',
  description: 'Full Aleppo kebab feast with grilled tomatoes and flatbread.',
  descriptionAr: 'وجبة دسمة فاخرة من المطبخ الحلبي تستعيد +70 نقطة صحة.',
  stats: {
    healHp: 70,
    weightKg: 0.6,
  },
  specialAbility: null,
  buyPrice: 48,
  sellPrice: 16,
  quantity: 1,
};

// =========================================================================
// SWORDS & SUPPLIES
// =========================================================================
export const BASIC_SWORD_ITEM: GameItem = {
  id: BASIC_SWORD_ID,
  name: 'Basic Sword',
  nameAr: 'السيف الأساسي',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'sword',
  description: 'Plain forged-steel short sword with a cinematic running jump combo.',
  descriptionAr:
    'سيف البداية الفولاذي؛ يمتلك ضربة القفزة السينمائية بالركض نحو الهدف وتوجيه ضربة قاضية من الأعلى.',
  stats: {
    damage: 8,
    attackSpeed: 1.0,
    weightKg: 1.3,
  },
  specialAbility: {
    id: 'jump-combo',
    nameAr: 'قفزة الفولاذ السينمائية',
    descriptionAr: 'انطلاقة ركض سريعة نحو الهدف تتبعها قفزة جوية وضربة سيف قاضية بزاوية سينمائية.',
    cooldownSec: 6,
    damageMultiplier: 2.35,
  },
  buyPrice: 68,
  sellPrice: 25,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const DAMASCUS_SWORD_ITEM: GameItem = {
  id: DAMASCUS_SWORD_ID,
  name: 'Damascus Wave Blade',
  nameAr: 'سيف دمشق المموج',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'sword',
  description: 'Watered Damascus steel blade.',
  descriptionAr:
    'نصل من الفولاذ الدمشقي المموج ذو حدة عالية ومقبض نحاسي، يطلق موجة قاطعة واسعة.',
  stats: {
    damage: 15,
    attackSpeed: 1.15,
    weightKg: 1.2,
  },
  specialAbility: {
    id: 'crescent-wave',
    nameAr: 'شق دمشق القاطع',
    descriptionAr: 'ضربة هلالية عريضة تطلق موجة فولاذية زرقاء تصيب الهدف بضرر مضاعف.',
    cooldownSec: 7,
    damageMultiplier: 2.2,
  },
  buyPrice: 240,
  sellPrice: 95,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const CITADEL_SABRE_ITEM: GameItem = {
  id: CITADEL_SABRE_ID,
  name: 'Aleppo Citadel Sabre',
  nameAr: 'نصل قلعة حلب',
  rarity: 'Epic',
  rarityAr: 'ملحمي',
  category: 'sword',
  description: 'Curved golden-hilted Syrian sabre.',
  descriptionAr:
    'سيف احتفالي مقوس من حديد القلعة بمقبض مذهب؛ يمنح ضربات دورانية عاتية.',
  stats: {
    damage: 22,
    attackSpeed: 1.1,
    weightKg: 1.5,
  },
  specialAbility: {
    id: 'whirlwind',
    nameAr: 'إعصار القلعة',
    descriptionAr: 'دورة قتالية كاملة بزاوية 360 درجة تحيط بالمقاتل وتوجه ضربة عاتية.',
    cooldownSec: 10,
    damageMultiplier: 2.8,
  },
  buyPrice: 420,
  sellPrice: 170,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const BROOKS_SWORD_ITEM: GameItem = {
  id: BROOKS_SWORD_ID,
  name: 'BROOKS SWORD',
  nameAr: 'سيف بروكس',
  rarity: 'Legendary',
  rarityAr: 'أسطوري',
  category: 'sword',
  description:
    'Legendary obsidian-and-ember fire greatsword wreathed in living flames. Deals 500 / 750 / 1100 damage across Levels 1-3 and unleashes the cinematic Brooks Fire Combo.',
  descriptionAr:
    'سيف بروكس الأسطوري المشتعل بنيران بركانية حية وجزيئات لهب متطايرة. يسبب 500 ضرر في المستوى 1، 750 في المستوى 2، و1100 في المستوى 3، ويطلق ضربة بروكس النارية السينمائية.',
  stats: {
    damage: BROOKS_SWORD_DAMAGE_BY_LEVEL[0],
    attackSpeed: 1.25,
    weightKg: 1.4,
  },
  specialAbility: {
    id: 'brooks-fire-combo',
    nameAr: 'ضربة بروكس النارية (Fire Combo)',
    descriptionAr:
      'وقفة تركيز واقتراب للكاميرا نحو النصل المشتعل، تليها قفزة قوية نحو رأس الخصم وطعنة نارية متفجرة.',
    cooldownSec: 8,
    damageMultiplier: 1.5,
  },
  buyPrice: 7500,
  sellPrice: 2500,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 2,
};

export const DESTRUCTION_WAR_MACE_ITEM: GameItem = {
  id: WAR_DESTRUCTION_MACE_ID,
  name: 'DESTRUCTION WAR-MACE',
  nameAr: 'مطرقة التدمير البركانية',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · سلاح زعيم',
  category: 'sword',
  description:
    'Volcanic spiked morning-star war mace dropped by the Boss of Destruction. Delivers crushing molten shockwaves.',
  descriptionAr:
    'صولجان التدمير المسنن الملتهب الخاص بزعيم التدمير. يسبب ضرراً ساحقاً ويطلق انفجاراً بركانياً أرضياً مدمراً.',
  stats: {
    damage: 620,
    attackSpeed: 1.05,
    attackPowerPct: 14,
    weightKg: 2.3,
  },
  specialAbility: {
    id: 'seismic-lava-smash',
    nameAr: 'سحق التدمير البركاني',
    descriptionAr: 'ضربة مسننة ساحقة تفجر موجة حمم نارية حول اللاعب وتطيح بالأعداء.',
    cooldownSec: 8,
    damageMultiplier: 1.75,
  },
  sellPrice: 3200,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const HUNTER_CRIMSON_SCYTHE_ITEM: GameItem = {
  id: WAR_HUNTER_SCYTHE_ID,
  name: 'HUNTER CRIMSON SCYTHE',
  nameAr: 'نصل الصياد القرمزي',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · سلاح زعيم',
  category: 'sword',
  description:
    'Curved crimson-edged assassin scythe dropped by the Hunter Boss. Grants lethal speed and crescent blood-moon slashes.',
  descriptionAr:
    'منجل الصياد القرمزي المنحني الخاص بزعيم الصياد. يمنح سرعة هجوم وحركة فائقة وضربة قمر دموي قاطعة.',
  stats: {
    damage: 580,
    attackSpeed: 1.45,
    speedBonusPct: 12,
    swordDamagePct: 12,
    weightKg: 1.15,
  },
  specialAbility: {
    id: 'crimson-blood-slash',
    nameAr: 'وميض الصياد القرمزي',
    descriptionAr: 'اندفاع خاطف بقطع هلالي مزدوج يمزق الخصوم بضرر قرمزي حاد.',
    cooldownSec: 6.5,
    damageMultiplier: 1.65,
  },
  sellPrice: 3500,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const SOVEREIGN_DARKNESS_BLADE_ITEM: GameItem = {
  id: WAR_DARKNESS_BLADE_ID,
  name: 'SOVEREIGN DARKNESS BLADE',
  nameAr: 'سيف سيادة الظلام',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · سلاح زعيم',
  category: 'sword',
  description:
    'Radiant violet-obsidian sovereign greatsword dropped by the Boss of Darkness. Unleashes abyssal void cleaves.',
  descriptionAr:
    'سيف الظلام الأرجواني المهيب الخاص بزعيم الظلام. يمتلك أعلى ضرر أساسي ويطلق موجة هاوية مظلمة بعيدة المدى.',
  stats: {
    damage: 700,
    attackSpeed: 1.22,
    swordDamagePct: 18,
    specialEnergyPct: 15,
    weightKg: 1.55,
  },
  specialAbility: {
    id: 'abyssal-void-cleave',
    nameAr: 'شفق الظلام القاطع',
    descriptionAr: 'شق طاقة ظلامية أرجوانية يخترق الأعداء ويفجر طاقة الهاوية حولهم.',
    cooldownSec: 8,
    damageMultiplier: 1.85,
  },
  sellPrice: 4200,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const DARKNESS_KING_SWORD_ITEM: GameItem = {
  id: DARKNESS_KING_SWORD_ID,
  name: 'Darkness King Greatsword',
  nameAr: 'سيف ملك الظلام الأسطوري',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · ملك الظلام',
  category: 'sword',
  description:
    'Pitch-black obsidian greatsword wreathed in blazing red and purple abyssal flames. Deals 3,000 normal damage, unleashes a devastating 15,000-damage Darkness King Combo with strong knockback every 10s, and pierces all hidden boss damage reductions.',
  descriptionAr:
    'نصل ملك الظلام الأسود المشتعل بنيران وأشعة حمراء وأرجوانية حية. يسبب 3000 ضرر بالضربة العادية و15000 ضرر بقدرة الكومبو مع دفع قوي للخلف (تهدئة 10 ثوانٍ) ويخترق كافة تقليصات الضرر المخفية.',
  stats: {
    damage: 3000,
    attackSpeed: 1.35,
    weightKg: 1.55,
  },
  specialAbility: {
    id: 'darkness-king-combo',
    nameAr: 'كومبو ملك الظلام المدمر',
    descriptionAr:
      'قفزة وانقضاض جحيمي بلهيب أحمر وأرجواني يوجه قاطعة بقوة 15,000 ضرر مع دفع هائل للعدو.',
    cooldownSec: 10,
    damageMultiplier: 5,
  },
  sellPrice: 6000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

export const ODO_SWORD_ITEM: GameItem = {
  id: ODO_SWORD_ID,
  name: 'ODO Sovereign Blade',
  nameAr: 'سيف أودو الأسطوري (ODO)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · نصر المملكة',
  category: 'sword',
  description:
    'Mythic sovereign blade forged for the savior of KIRO CITY. Starts at 4,000 base combo hit damage and upgrades up to 12,000 damage across 4 legendary tiers (requires coins & Shadow Shards).',
  descriptionAr:
    'نصل ODO السيادي الأسطوري الممنوح لمحرر المملكة. يبدأ بضرر كومبو أساسي 4,000 ويصل بالتطوير النهائي (+4) إلى 12,000 ضرر باستخدام العملات وشظايا الظلال، ويطلق قاطعة ذهبية قرمزية مدمرة.',
  stats: {
    damage: ODO_SWORD_BASE_DAMAGE,
    attackSpeed: 1.42,
    weightKg: 1.45,
  },
  specialAbility: {
    id: 'odo-sovereign-slash',
    nameAr: 'قاطعة أودو السيادية',
    descriptionAr:
      'وثبة ودوران أسطوري بهالة ذهبية وقرمزية تطلق قاطعة واسعة النطاق بضعف ضرر السيف مع اختراق الدفاعات.',
    cooldownSec: 8,
    damageMultiplier: 2.0,
  },
  sellPrice: 12000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: ODO_SWORD_DAMAGE_BY_LEVEL.length - 1,
};

export const VOID_DESTROYER_SWORD_ITEM: GameItem = {
  id: VOID_DESTROYER_SWORD_ID,
  name: 'Void Destroyer Sword',
  nameAr: 'سيف مدمّر الفراغ',
  rarity: 'Legendary',
  rarityAr: 'أسطوري',
  category: 'sword',
  description:
    'Pitch-black obsidian greatsword surging with purple void energy, dark flames, and crackling lightning. Grants +30% speed, +20% max HP, and 2 unique combo attacks.',
  descriptionAr:
    'سيف أسطوري أسود فاحم يتوهج بطاقة الفراغ البنفسجية واللهب المظلم والبرق. ضرر أساسي 20,000 (يصل إلى 35,000 بالترقية النهائية)، +30% سرعة، +20% صحة قصوى، وهجومان كومبو فريدان.',
  stats: {
    damage: VOID_DESTROYER_SWORD_BASE_DAMAGE,
    attackSpeed: 1.5,
    speedBonusPct: VOID_DESTROYER_SWORD_SPEED_BONUS_PCT,
    maxHpBonusPct: VOID_DESTROYER_SWORD_HP_BONUS_PCT,
    weightKg: 1.55,
  },
  specialAbility: {
    id: 'void-destroyer-cataclysm',
    nameAr: 'انفجار مدمّر الفراغ',
    descriptionAr:
      'شقّ مظلم مدعوم بصاعقة بنفسجية ولهب فراغي يكتسح جميع الأعداء حولك بضرر مضاعف ويخترق الدفاعات.',
    cooldownSec: 9,
    damageMultiplier: 2.25,
  },
  buyPrice: VOID_DESTROYER_SWORD_PRICE,
  sellPrice: 75000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL.length - 1,
};

export const KATANA_SWORD_ITEM: GameItem = {
  id: KATANA_SWORD_ID,
  name: 'KATANA',
  nameAr: 'سيف الكاتانا (KATANA)',
  rarity: 'Rare',
  rarityAr: 'نادر · مستوى 10',
  category: 'sword',
  description:
    'Razor-balanced Damascus-tempered steel katana forged for agile dualists. Unlocks at Level 10 with 8,000 base damage and an Iaido dash slash.',
  descriptionAr:
    'سيف كاتانا حاد ومتوازن بتقنية الطيّ الفولاذي، يفتح عند المستوى 10 بضرر أساسي 8,000 وضربة إيايدو سريعة وقابلة للتطوير.',
  stats: {
    damage: 8_000,
    attackSpeed: 1.38,
    speedBonusPct: 6,
    weightKg: 1.05,
  },
  specialAbility: {
    id: 'katana-iaido-slash',
    nameAr: 'قاطعة الإيايدو الخاطفة',
    descriptionAr: 'سحب سريع للنصل متبوع بقطع مزدوج يخترق الخصوم بدقة عالية.',
    cooldownSec: 6,
    damageMultiplier: 1.65,
  },
  buyPrice: 20_000,
  sellPrice: 7_500,
  requiredLevel: 10,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const SHADOW_SWORD_ITEM: GameItem = {
  id: SHADOW_SWORD_ID,
  name: 'SHADOW SWORD',
  nameAr: 'سيف الظل (SHADOW SWORD)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · مستوى 15',
  category: 'sword',
  description:
    'Phantom black-violet shadow blade tempered in umbral smoke. Unlocks at Level 15 with 25,000 base damage and a shadowy phantom strike.',
  descriptionAr:
    'نصل الظل الأسود المشبع بدخان الأطياف والبرق البنفسجي، يفتح عند المستوى 15 بضرر أساسي 25,000 وهجوم طيفي سريع.',
  stats: {
    damage: 25_000,
    attackSpeed: 1.44,
    speedBonusPct: 10,
    weightKg: 1.15,
  },
  specialAbility: {
    id: 'shadow-phantom-strike',
    nameAr: 'وثبة الظل الشبحية',
    descriptionAr: 'اندفاع ظلامي صامت يطلق قاطعة شبحية تضاعف الضرر حول الهدف.',
    cooldownSec: 7,
    damageMultiplier: 1.8,
  },
  buyPrice: 200_000,
  sellPrice: 55_000,
  requiredLevel: 15,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const DARKNESS_SWORD_ITEM: GameItem = {
  id: DARKNESS_SWORD_ID,
  name: 'DARKNESS SWORD',
  nameAr: 'سيف الظلام (DARKNESS SWORD)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · مستوى 18',
  category: 'sword',
  description:
    'Obsidian abyssal greatsword pulsing with dark crimson-violet energy. Unlocks at Level 18 with 40,000 base damage and Abyssal Rend.',
  descriptionAr:
    'سيف الظلام الثقيل المصقول من حجر الأوبسيديان بطاقة قرمزية وبنفسجية متفجرة، يفتح عند المستوى 18 بضرر أساسي 40,000.',
  stats: {
    damage: 40_000,
    attackSpeed: 1.36,
    swordDamagePct: 10,
    weightKg: 1.35,
  },
  specialAbility: {
    id: 'darkness-abyss-rend',
    nameAr: 'تمزيق الهاوية المظلم',
    descriptionAr: 'شقّ ظلامي عميق يطلق موجة صدمة بنفسجية قرمزية تكتسح الأعداء.',
    cooldownSec: 7.5,
    damageMultiplier: 1.9,
  },
  buyPrice: 350_000,
  sellPrice: 185_000,
  requiredLevel: 18,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const INFINITY_SWORD_ITEM: GameItem = {
  id: INFINITY_SWORD_ID,
  name: 'INFINITY SWORD',
  nameAr: 'سيف اللانهاية (INFINITY SWORD)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · مستوى 20',
  category: 'sword',
  description:
    'Celestial prism blade harnessing endless energy. Unlocks at Level 20 with 70,000 base damage and an unbroken 10-hit consecutive combo.',
  descriptionAr:
    'سيف اللانهاية السماوي المضاء بحلقات الطاقة الأبدية، يفتح عند المستوى 20 بضرر أساسي 70,000 وكومبو متواصل من 10 ضربات متتالية.',
  stats: {
    damage: 70_000,
    attackSpeed: 1.56,
    speedBonusPct: 16,
    weightKg: 1.25,
  },
  specialAbility: {
    id: 'infinity-ten-slash',
    nameAr: 'سلسلة اللانهاية (10 ضربات)',
    descriptionAr: 'يُطلق 10 ضربات متتالية خاطفة دون توقف تُنهي الخصوم بموجة طاقة لا متناهية.',
    cooldownSec: 8,
    damageMultiplier: 0.45,
  },
  buyPrice: 600_000,
  sellPrice: 550_000,
  requiredLevel: 20,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const IRON_CHAIN_SWORD_ITEM: GameItem = {
  id: IRON_CHAIN_SWORD_ID,
  name: 'IRON CHAIN',
  nameAr: 'السلسلة الحديدية (IRON CHAIN)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · مستوى 25',
  category: 'sword',
  description:
    'Heavy articulated iron war-chain tipped with a spiked iron flail head. Unlocks at Level 25 with 150,000 base damage and extended sweeping chain combos.',
  descriptionAr:
    'سلسلة حديدية طويلة مفصلية تنتهي برأس حديدي مسنن، تفتح عند المستوى 25 بضرر أساسي 150,000 وأسلوب قتال واسع المدى بكومبو مترابط من 4 حركات.',
  stats: {
    damage: 150_000,
    attackSpeed: 1.38,
    speedBonusPct: 14,
    weightKg: 1.75,
  },
  specialAbility: {
    id: 'iron-chain-tempest',
    nameAr: 'إعصار السلسلة الحديدية',
    descriptionAr: 'تدوير السلسلة الحديدية بزاوية 360 درجة متبوعاً بسحق أرضي واسع المدى.',
    cooldownSec: 8.5,
    damageMultiplier: 2.2,
  },
  buyPrice: 900_000,
  sellPrice: 750_000,
  requiredLevel: 25,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const DIMENSION_CUTTER_SWORD_ITEM: GameItem = {
  id: DIMENSION_CUTTER_SWORD_ID,
  name: 'DIMENSION CUTTER',
  nameAr: 'قاطع الأبعاد (DIMENSION CUTTER)',
  rarity: 'Legendary',
  rarityAr: 'خرافي · مستوى 30',
  category: 'sword',
  description:
    'Mythic spatial-rift blade forged beyond reality. Unlocks at Level 30 with 300,000 base damage and a spatial-splitting combo without harming the wielder.',
  descriptionAr:
    'نصل قاطع الأبعاد الأسطوري، يفتح عند المستوى 30 بضرر أساسي 300,000 وكومبو خاص يشق الفضاء ويقسم الهدف مكانياً دون أي ضرر على اللاعب.',
  stats: {
    damage: 300_000,
    attackSpeed: 1.54,
    speedBonusPct: 24,
    swordDamagePct: 18,
    weightKg: 1.4,
  },
  specialAbility: {
    id: 'dimension-cutter-rift',
    nameAr: 'انشطار الأبعاد المكاني',
    descriptionAr: 'ضربة فضائية تفتح صدعاً مكانياً يقسم الهدف بصرياً إلى شقين مع موجة طاقة قاطعة.',
    cooldownSec: 10,
    damageMultiplier: 2.5,
  },
  buyPrice: 1_400_000,
  sellPrice: 1_850_000,
  requiredLevel: 30,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const ALEPPO_WHETSTONE_ITEM: GameItem = {
  id: ALEPPO_WHETSTONE_ID,
  name: 'Aleppo Whetstone',
  nameAr: 'حجر شحذ حلبي',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'material',
  description: 'Fine limestone sharpening stone.',
  descriptionAr:
    'حجر صقل طبيعي من محاجر حلب. استخدمه لزيادة ضرر السيف المجهز بمقدار +2 أو بِعه في السوق.',
  stats: {
    upgradeBonus: 2,
    weightKg: 0.4,
  },
  specialAbility: null,
  buyPrice: 42,
  sellPrice: 15,
  quantity: 2,
};

export const DAMASCUS_SILK_ITEM: GameItem = {
  id: DAMASCUS_SILK_ID,
  name: 'Damascene Silk Thread',
  nameAr: 'خيط حرير دمشقي',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'material',
  description: 'Reinforced Syrian silk spool.',
  descriptionAr:
    'بكرة حرير دمشقي متين. استخدمها لتقوية دفاع السترة المجهزة بمقدار +2 أو بِعها.',
  stats: {
    upgradeBonus: 2,
    weightKg: 0.2,
  },
  specialAbility: null,
  buyPrice: 72,
  sellPrice: 28,
  quantity: 2,
};

export const JASMINE_TONIC_ITEM: GameItem = {
  id: JASMINE_TONIC_ID,
  name: 'Jasmine Healing Tonic',
  nameAr: 'جرعة الياسمين الشافية',
  rarity: 'Common',
  rarityAr: 'شائع',
  category: 'other',
  description: 'Herbal Damascus jasmine elixir.',
  descriptionAr:
    'خلاصة أعشاب وياسمين دمشقي منعشة تستعيد +35 نقطة من الصحة فوراً عند استخدامها.',
  stats: {
    healHp: 35,
    staminaRestore: 0.2,
    weightKg: 0.3,
  },
  specialAbility: null,
  buyPrice: 48,
  sellPrice: 20,
  quantity: 3,
};

export const KATANA_HOODIE_ITEM: GameItem = {
  id: KATANA_HOODIE_ID,
  name: 'KATANA HOODIE',
  nameAr: 'هودي الكاتانا (KATANA HOODIE)',
  rarity: 'Rare',
  rarityAr: 'نادر · مستوى 10',
  category: 'hoodie',
  description:
    'Reinforced Damascus steel-weave hoodie. Unlocks at Level 10 and grants +200 Max HP.',
  descriptionAr:
    'سترة الكاتانا المنسوجة بخيوط فولاذية، تفتح عند المستوى 10 وتمنح +200 صحة قصوى إضافية.',
  stats: {
    defense: 22,
    bonusHp: 200,
    speedBonusPct: 8,
    weightKg: 0.78,
  },
  specialAbility: null,
  buyPrice: 10_000,
  sellPrice: 3_500,
  requiredLevel: 10,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const SHADOW_HOODIE_ITEM: GameItem = {
  id: SHADOW_HOODIE_ID,
  name: 'SHADOW HOODIE',
  nameAr: 'هودي الظل (SHADOW HOODIE)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · مستوى 15',
  category: 'hoodie',
  description:
    'Violet-trimmed phantom hoodie woven from shadow mist. Unlocks at Level 15 and grants +1,000 Max HP.',
  descriptionAr:
    'هودي الظل الأرجواني المنسوج من طاقة الظلال، يفتح عند المستوى 15 ويمنح +1,000 صحة قصوى إضافية.',
  stats: {
    defense: 34,
    bonusHp: 1_000,
    speedBonusPct: 12,
    weightKg: 0.76,
  },
  specialAbility: null,
  buyPrice: 50_000,
  sellPrice: 18_000,
  requiredLevel: 15,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const DARKNESS_HOODIE_ITEM: GameItem = {
  id: DARKNESS_HOODIE_ID,
  name: 'DARKNESS HOODIE',
  nameAr: 'هودي الظلام (DARKNESS HOODIE)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · مستوى 18',
  category: 'hoodie',
  description:
    'Obsidian-crimson abyssal hoodie crackling with dark energy. Unlocks at Level 18 and grants +2,000 Max HP.',
  descriptionAr:
    'هودي الظلام الأسود القرمزي المشحون بطاقة الهاوية، يفتح عند المستوى 18 ويمنح +2,000 صحة قصوى إضافية.',
  stats: {
    defense: 52,
    bonusHp: 2_000,
    speedBonusPct: 15,
    weightKg: 0.78,
  },
  specialAbility: null,
  buyPrice: 250_000,
  sellPrice: 85_000,
  requiredLevel: 18,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const INFINITY_HOODIE_ITEM: GameItem = {
  id: INFINITY_HOODIE_ID,
  name: 'INFINITY HOODIE',
  nameAr: 'هودي اللانهاية (INFINITY HOODIE)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · مستوى 20',
  category: 'hoodie',
  description:
    'Celestial cyan prism hoodie infused with endless vitality. Unlocks at Level 20 and grants +3,250 Max HP.',
  descriptionAr:
    'هودي اللانهاية السماوي الفاخر، يفتح عند المستوى 20 ويمنح +3,250 صحة قصوى إضافية.',
  stats: {
    defense: 74,
    bonusHp: 3_250,
    speedBonusPct: 18,
    weightKg: 0.74,
  },
  specialAbility: null,
  buyPrice: 350_000,
  sellPrice: 125_000,
  requiredLevel: 20,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const IRON_CHAIN_HOODIE_ITEM: GameItem = {
  id: IRON_CHAIN_HOODIE_ID,
  name: 'IRON CHAIN HOODIE',
  nameAr: 'هودي السلسلة الحديدية (IRON CHAIN HOODIE)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · مستوى 25',
  category: 'hoodie',
  description:
    'Heavy iron-plated battle hoodie reinforced with forged chainmail. Unlocks at Level 25 and grants +4,000 Max HP.',
  descriptionAr:
    'هودي السلسلة الحديدية المدرّع بصفائح الحديد المترابطة، يفتح عند المستوى 25 ويمنح +4,000 صحة قصوى إضافية.',
  stats: {
    defense: 98,
    bonusHp: 4_000,
    speedBonusPct: 20,
    weightKg: 0.92,
  },
  specialAbility: null,
  buyPrice: 500_000,
  sellPrice: 185_000,
  requiredLevel: 25,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const DIMENSION_CUTTER_HOODIE_ITEM: GameItem = {
  id: DIMENSION_CUTTER_HOODIE_ID,
  name: 'DIMENSION CUTTER HOODIE',
  nameAr: 'هودي قاطع الأبعاد (DIMENSION CUTTER HOODIE)',
  rarity: 'Legendary',
  rarityAr: 'خرافي · مستوى 30',
  category: 'hoodie',
  description:
    'Mythic spatial-rift battle hoodie pulsing with cyan-magenta aura. Unlocks at Level 30 and grants +6,800 Max HP.',
  descriptionAr:
    'هودي قاطع الأبعاد الأسطوري بهالة الفضاء المتشعبة، يفتح عند المستوى 30 ويمنح +6,800 صحة قصوى إضافية.',
  stats: {
    defense: 135,
    bonusHp: 6_800,
    speedBonusPct: 26,
    weightKg: 0.7,
  },
  specialAbility: null,
  buyPrice: 1_000_000,
  sellPrice: 375_000,
  requiredLevel: 30,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const SASUKE_SWORD_ITEM: GameItem = {
  id: SASUKE_SWORD_ID,
  name: 'SASUKE SWORD',
  nameAr: 'سيف ساسكي (SASUKE SWORD)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · زعيم ساسكي',
  category: 'sword',
  description:
    'Straight obsidian-hilted Kusanagi katana dropped by Sasuke (10% drop rate). Base merge/upgrade cost without upgrades: 100,000 coins.',
  descriptionAr:
    'سيف كوساناغي المستقيم الخاص بساسكي (نسبة سقوط 10%). تكلفة الدمج/التطوير الأساسية بدون تطوير: 100,000 عملة، ويُستخدم مع 3 عيون شارينغان لفتح Sasuke Shadow K+.',
  stats: {
    damage: 1500,
    attackSpeed: 1.45,
    speedBonusPct: 12,
    weightKg: 1.3,
  },
  specialAbility: {
    id: 'crescent-wave',
    nameAr: 'قاطعة تشيدوري',
    descriptionAr: 'ضربة سريعة بسيف كوساناغي مشحونة ببرق التشيدوري الأزرق.',
    cooldownSec: 7,
    damageMultiplier: 1.85,
  },
  sellPrice: 5000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

export const SASUKE_DEVELOPED_SWORD_ITEM: GameItem = {
  id: SASUKE_DEVELOPED_SWORD_ID,
  name: 'SASUKE DEVELOPED SWORD',
  nameAr: 'سيف ساسكي المتطور (SASUKE DEVELOPED SWORD)',
  rarity: 'Legendary',
  rarityAr: 'خرافي · سقوط 3% من ساسكي',
  category: 'sword',
  description:
    'Awakened crimson-violet Amaterasu & Chidori Kusanagi blade dropped independently by Sasuke (3% drop rate). Base damage 95,000; base upgrade/merge cost 500,000 coins.',
  descriptionAr:
    'سيف ساسكي المتطور بنصل أماتيراسُ القرمزي وبرق تشيدوري (نسبة سقوط مستقلة 3% ويمكن سقوطه مع السيف العادي). الضرر الأساسي 95,000 وتكلفة الدمج/التطوير الأساسية 500,000 عملة.',
  stats: {
    damage: 95_000,
    attackSpeed: 1.56,
    speedBonusPct: 18,
    swordDamagePct: 14,
    weightKg: 1.25,
  },
  specialAbility: {
    id: 'sasuke-amaterasu-chidori',
    nameAr: 'وميض أماتيراسُ وتشيدوري',
    descriptionAr: 'اندفاع خاطف يطلق موجة برق أسود وقرمزي تضاعف الضرر عبر الحلبة.',
    cooldownSec: 7.5,
    damageMultiplier: 2.35,
  },
  sellPrice: 85_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

export const SHARINGAN_EYE_ITEM: GameItem = {
  id: SHARINGAN_EYE_ID,
  name: 'Sharingan Eye',
  nameAr: 'عين الشارينغان',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · متطلب ظل',
  category: 'material',
  description:
    'Crimson three-tomoe Sharingan orb dropped by Sasuke (15% drop rate). Collect 3 along with Sasuke Sword to unlock Sasuke Shadow K+.',
  descriptionAr:
    'عين الشارينغان القرمزية بثلاث فواصل (نسبة سقوط 15%). اجمع 3 عيون مع سيف ساسكي واحد للحصول على Sasuke Shadow K+ من متجر الظلال.',
  stats: {
    weightKg: 0.1,
  },
  specialAbility: null,
  sellPrice: 0,
  quantity: 1,
};

export const RINNEGAN_EYE_ITEM: GameItem = {
  id: RINNEGAN_EYE_ID,
  name: 'RINNEGAN EYE',
  nameAr: 'عين الرينغان (RINNEGAN EYE)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · المتجر',
  category: 'material',
  description:
    'Six-ringed violet Rinnegan Eye orb sold exclusively in the shop for 50,000 coins.',
  descriptionAr:
    'عين الرينغان الأسطورية بالحلقات البنفسجية المتداخلة. متوفرة حصرياً في المتجر بسعر 50,000 عملة.',
  stats: {
    weightKg: 0.1,
  },
  specialAbility: null,
  buyPrice: 50_000,
  sellPrice: 15_000,
  quantity: 1,
};

export const RAGNA_SWORD_ITEM: GameItem = {
  id: RAGNA_SWORD_ID,
  name: 'RAGNA SWORD',
  nameAr: 'سيف راغنا (RAGNA SWORD)',
  rarity: 'Legendary',
  rarityAr: 'خرافي · الزعيم راغنا',
  category: 'sword',
  description:
    'Colossal cracked obsidian greatsword bound in heavy chains and pulsing crimson energy, dropped free exclusively by RAGNA. Base damage: 600,000, upgradable, zero buy or merge cost.',
  descriptionAr:
    'سيف راغنا العملاق الأسود المتصدع بالطاقة القرمزية الحمراء والسلاسل الحديدية الضخمة. يسقط مجاناً وحصرياً عند هزيمة الزعيم RAGNA بدون تكاليف دمج أو شراء، ضرره الأساسي 600,000 وقابل للتطوير.',
  stats: {
    damage: 600_000,
    attackSpeed: 1.62,
    speedBonusPct: 24,
    swordDamagePct: 22,
    weightKg: 1.45,
  },
  specialAbility: {
    id: 'ragna-heaven-inversion',
    nameAr: 'انشقاق الجحيم والسلاسل',
    descriptionAr: 'ضربة عملاقة قاطعة بالسيف المتصدع والسلاسل الحديدية تخترق الدفاع وتطلق موجة طاقة حمراء مدمرة.',
    cooldownSec: 8,
    damageMultiplier: 2.6,
  },
  sellPrice: 250_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const RAGNA_TOKEN_ITEM: GameItem = {
  id: RAGNA_TOKEN_ID,
  name: 'RAGNA TOKEN',
  nameAr: 'رمز راغنا (RAGNA TOKEN)',
  rarity: 'Legendary',
  rarityAr: 'نادر جداً 5% · مضاعف ×2',
  category: 'other',
  description:
    'Rare 5% drop from defeating RAGNA. Use from Inventory to permanently double (×2) the power of ONE owned sword or ONE owned shadow, then consumed.',
  descriptionAr:
    'عملة راغنا النادرة (نسبة سقوط 5% عند هزيمة RAGNA). تُستخدم من الحقيبة لمضاعفة قوة سيف واحد أو ظل واحد (×2) وتُستهلك بعد الاستخدام الناجح.',
  stats: {
    weightKg: 0.1,
  },
  specialAbility: null,
  sellPrice: 120_000,
  quantity: 1,
};

export const TOJI_CURSED_SWORD_ITEM: GameItem = {
  id: TOJI_CURSED_SWORD_ID,
  name: 'TOJI CURSED SWORD',
  nameAr: 'نصل توجي الملعون (TOJI CURSED SWORD)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · غزو توجي',
  category: 'sword',
  description:
    'Inverted Spear of Heaven wielded by Toji Fushiguro. Jagged forked cursed blade with luminous blue nullification slot, high combo speed, and crimson flash-step special finisher. Upgradable up to +5.',
  descriptionAr:
    'الرمح المقلوب للسماء الذي استخدمه توجي فوشيغورو؛ نصل ملعون مسنن بنقوش متوهجة يمزق الدفاعات بسرعة خاطفة مع ضربة وميض قرمزية خاصة. قابل للتطوير حتى +5.',
  stats: {
    damage: 180_000,
    attackSpeed: 1.65,
    speedBonusPct: 26,
    swordDamagePct: 20,
    weightKg: 1.1,
  },
  specialAbility: {
    id: 'toji-inverted-spear',
    nameAr: 'ومضة الرمح المقلوب القرمزية',
    descriptionAr: 'انقضاض خاطف بسرعة توجي مع سلاسل قاطعة قرمزية وضربة اختراق نهائية مدمرة.',
    cooldownSec: 6.5,
    damageMultiplier: 2.85,
  },
  sellPrice: 140_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const TOJI_HOODIE_ITEM: GameItem = {
  id: TOJI_HOODIE_ID,
  name: 'TOJI HOODIE',
  nameAr: 'سترة توجي النادرة (TOJI HOODIE)',
  rarity: 'Rare',
  rarityAr: 'نادر',
  category: 'hoodie',
  description:
    'Rare black athletic compression gear worn by Toji during the city invasion. Grants +28% Movement Speed, +35% Attack Power, +40% Sword Damage, and +1,200 Max HP.',
  descriptionAr:
    'سترة توجي التكتيكية النادرة باللون الأسود الداكن؛ تمنح +1,200 صحة قصوى، +28% سرعة حركة، +35% قوة هجوم، و+40% ضرر سيوف، وقابلة للتطوير.',
  stats: {
    defense: 32,
    bonusHp: 1200,
    speedBonusPct: 28,
    attackPowerPct: 35,
    swordDamagePct: 40,
    weightKg: 0.55,
  },
  specialAbility: null,
  sellPrice: 65_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const GOJO_OUTFIT_ITEM: GameItem = {
  id: GOJO_OUTFIT_ID,
  name: 'GOJO OUTFIT (M-RANK)',
  nameAr: 'لباس غوجو الكامل (GOJO OUTFIT)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · M-RANK GOJO',
  category: 'hoodie',
  description:
    'Complete M-Rank Satoru Gojo transformation outfit from the Sukuna manga showdown: spiky white hair, uncovered luminous Six Eyes, dark compression shirt, loose pale-grey hakama pants, and black waist sash. Grants +20,000 Max HP without upgrading, +30% Movement Speed, +45% Attack Power, and +35% Sword Damage.',
  descriptionAr:
    'لباس غوجو الكامل المستوحى من قتال المانغا: شعر أبيض، عيون الستة الزرقاء الساطعة دون عصابة، قميص ضيق أسود، وسروال هاكاما رمادي فاتح بحزام أسود. يحوّل مظهر اللاعب بالكامل إلى غوجو ويمنح +20,000 صحة قصوى إضافية دون تطوير مع +45% قوة هجوم.',
  stats: {
    defense: GOJO_OUTFIT_DEFENSE_BY_LEVEL[0],
    bonusHp: 20_000,
    speedBonusPct: 30,
    attackPowerPct: 45,
    swordDamagePct: 35,
    weightKg: 0.5,
  },
  specialAbility: null,
  sellPrice: 120_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: GOJO_OUTFIT_DEFENSE_BY_LEVEL.length - 1,
};

export const GOJO_SWORD_ITEM: GameItem = {
  id: GOJO_SWORD_ID,
  name: 'Gojo Sword (M+)',
  nameAr: 'سيف غوجو – رتبة M+',
  rarity: 'Legendary',
  rarityAr: 'رتبة M+ · سقوط 50% من غوجو',
  category: 'sword',
  description:
    'Limitless-forged M+ Rank katana dropped by M-RANK GOJO (50% drop chance). Deals 10,000,000 base damage and scales up to 30,000,000 at final upgrade level +3.',
  descriptionAr:
    'سيف غوجو الأسطوري برتبة M+ يسقط عند هزيمة زعيم غوجو بنسبة 50%؛ يمتلك ضرراً أساسياً 10,000,000 ويصل عبر 3 تطويرات متدرجة إلى 30,000,000 ضرر في التطوير الأخير.',
  stats: {
    damage: GOJO_SWORD_DAMAGE_BY_LEVEL[0],
    attackSpeed: 1.72,
    speedBonusPct: 28,
    swordDamagePct: 30,
    weightKg: 1.15,
  },
  specialAbility: {
    id: 'gojo-limitless-slash',
    nameAr: 'قاطعة اللانهاية M+',
    descriptionAr:
      'ضربة لا نهائية سماوية-بنفسجية تخترق الدفاعات وتُحدث موجة صدمة مدمرة بضرر ×3.2.',
    cooldownSec: 6.5,
    damageMultiplier: 3.2,
  },
  sellPrice: 2_500_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: GOJO_SWORD_DAMAGE_BY_LEVEL.length - 1,
};

export const ELEMENTAL_SWORD_ITEM: GameItem = {
  id: ELEMENTAL_SWORD_ID,
  name: 'ELEMENTAL MONSTER BLADE',
  nameAr: 'نصل العناصر الأربعة (ELEMENTAL SWORD)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · سقوط 5% من الوحش العنصري',
  category: 'sword',
  description:
    'Forged from the four primal elements (Water, Lightning, Air, Earth) of the Elemental Monster. Features chained WATER COMBO normal strikes and the devastating LIGHTNING & THUNDER COMBO special. Upgradable/mergeable starting at 800,000 coins.',
  descriptionAr:
    'سيف العناصر الأربعة النادر (احتمال سقوط 5% من ELEMENTAL MONSTER)؛ يجمع قوة المياه والبرق والهواء والأرض مع ضربات WATER COMBO المترابطة وقدرة LIGHTNING & THUNDER COMBO الرعدية. تكلفة الدمـج الأساسية 800,000 عملة.',
  stats: {
    damage: 240_000,
    attackSpeed: 1.55,
    speedBonusPct: 24,
    swordDamagePct: 22,
    weightKg: 1.4,
  },
  specialAbility: {
    id: 'elemental-lightning-thunder',
    nameAr: 'LIGHTNING & THUNDER COMBO',
    descriptionAr: 'عاصفة برق ورعد متتابعة تُنزل 3 صواعق رعدية مدمرة متصلة مع موجات صدمة كهربائية.',
    cooldownSec: 7.0,
    damageMultiplier: 2.95,
  },
  sellPrice: 400_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 4,
};

export const TOTSUKA_SWORD_ITEM: GameItem = {
  id: TOTSUKA_SWORD_ID,
  name: 'Sword of Totsuka',
  nameAr: 'سيف توتسوكا (Totsuka Sword)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · سقوط 20% من إيتاتشي',
  category: 'sword',
  description:
    'The ethereal sealing blade wielded by Itachi Uchiha’s crimson Susanoo, emerging from a golden sake gourd with burning crimson-amber flames. Base damage 10,000,000, upgradeable.',
  descriptionAr:
    'سيف توتسوكا الأسطوري المستخرج من سوسانو إيتاتشي أوتشيها (احتمال سقوط 20%)؛ نصل ختم أثيري متّقد يخرج من قرعة ختم ذهبية-قرمزية بضرر أساسي 10,000,000 وقابل للتطوير.',
  stats: {
    damage: 10_000_000,
    attackSpeed: 1.62,
    speedBonusPct: 26,
    swordDamagePct: 28,
    weightKg: 1.2,
  },
  specialAbility: {
    id: 'totsuka-sealing-slash',
    nameAr: 'ختم توتسوكا الأثيري',
    descriptionAr: 'ضربة سوسانو قرمزية-ذهبية واسعة تختم الأعداء بلهيب الأمانتيراسو وموجة ختم مدمرة.',
    cooldownSec: 6.5,
    damageMultiplier: 3.2,
  },
  sellPrice: 2_500_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const COINS_BOOST_2X_10M_ITEM: GameItem = {
  id: COINS_BOOST_2X_10M_ID,
  name: '×2 Coins Boost (10 min)',
  nameAr: 'تعزيز ×2 العملات (10 دقائق)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · تعزيز مؤقت',
  category: 'other',
  description:
    'Doubles all earned Coins from battles, bosses, missions, and chests for 10 minutes upon activation.',
  descriptionAr:
    'يُضاعف جميع العملات المكتسبة (×2 Coins) من المعارك والزعماء والمهام والصناديق لمدة 10 دقائق كاملة فور تفعيله من الحقيبة.',
  stats: {
    weightKg: 0.1,
  },
  specialAbility: null,
  sellPrice: 600,
  quantity: 1,
};

export const XP_BOOST_2X_10M_ITEM: GameItem = {
  id: XP_BOOST_2X_10M_ID,
  name: '×2 XP Boost (10 min)',
  nameAr: 'تعزيز ×2 الخبرة XP (10 دقائق)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · تعزيز مؤقت',
  category: 'other',
  description:
    'Doubles all earned XP from battles, bosses, and missions for 10 minutes upon activation.',
  descriptionAr:
    'يُضاعف جميع نقاط الخبرة المكتسبة (×2 XP) لمدة 10 دقائق كاملة فور تفعيله من الحقيبة في الوقت الذي تختاره.',
  stats: {
    weightKg: 0.1,
  },
  specialAbility: null,
  sellPrice: 600,
  quantity: 1,
};

export const S_RANK_CHEST_RARE_ITEM: GameItem = {
  id: S_RANK_CHEST_RARE_ID,
  name: 'Rare S-RANK Chest',
  nameAr: 'صندوق S-RANK النادر',
  rarity: 'Legendary',
  rarityAr: 'نادر · رتبة S-RANK',
  category: 'other',
  description:
    'A rare crimson-sealed S-RANK supply chest dropped by the S-RANK Tunnel Guard. Open from inventory for Shadow Shards, Coins, and upgrade treasures.',
  descriptionAr:
    'صندوق S-RANK النادر مختوم بالدم القرمزي من حارس النفق رتبة S؛ افتحه من الحقيبة للحصول على عملات وشظايا ظلال ومواد تطوير نادرة.',
  stats: {
    weightKg: 1.0,
  },
  specialAbility: null,
  sellPrice: 2500,
  quantity: 1,
};

export const MUZAN_TOKEN_ITEM: GameItem = {
  id: MUZAN_TOKEN_ID,
  name: 'MUZAN TOKEN',
  nameAr: 'MUZAN TOKEN',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · توكن موزان',
  category: 'other',
  description:
    'A guaranteed crimson token dropped every time Muzan is defeated. Collect 3 tokens alongside 2,000,000 Coins to unlock MUZAN TWIN BLADES in the Sword Shop.',
  descriptionAr:
    'توكن قرمزي مضمون يسقط في كل هزيمة لموزان. اجمع 3 MUZAN TOKENS مع 2,000,000 Coins لشراء سلاح MUZAN TWIN BLADES من متجر السيوف.',
  stats: {
    weightKg: 0.1,
  },
  specialAbility: null,
  sellPrice: 0,
  quantity: 1,
};

export const MUZAN_TWIN_BLADES_ITEM: GameItem = {
  id: MUZAN_TWIN_BLADES_ID,
  name: 'MUZAN TWIN BLADES',
  nameAr: 'MUZAN TWIN BLADES',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · نصلان مزدوجان',
  category: 'sword',
  description:
    'Paired obsidian-crimson twin blades wielding a seamless 10-hit chained dual-slash combo with 2,000,000 base damage.',
  descriptionAr:
    'نصلان شيطانيان مزدوجان بيدين معاً؛ ضرر الضربة الأساسي 2,000,000 دون تطوير، وكومبو من 10 ضربات متتالية بأنيميشنات مترابطة، وقابل للتطوير في نظام السيوف.',
  stats: {
    damage: MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL[0],
    attackSpeed: 1.85,
    speedBonusPct: 26,
    swordDamagePct: 25,
    weightKg: 1.5,
  },
  specialAbility: {
    id: 'muzan-crimson-twin-storm',
    nameAr: 'عاصفة النصلين القرمزية',
    descriptionAr: 'انقضاضة قرمزية مزدوجة تقطع الساحة بسلسلة ضربات متقاطعة حاسمة.',
    cooldownSec: 7.5,
    damageMultiplier: 2.65,
  },
  buyPrice: MUZAN_TWIN_BLADES_PRICE,
  requiredTokens: {
    itemId: MUZAN_TOKEN_ID,
    count: MUZAN_TWIN_BLADES_TOKEN_COST,
    labelAr: 'MUZAN TOKEN',
  },
  sellPrice: 500_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL.length - 1,
};

export const WEAK_E_HOODIE_ITEM: GameItem = {
  id: WEAK_E_HOODIE_ID,
  name: 'Weak E-Rank Hoodie',
  nameAr: 'هودي E ضعيف',
  rarity: 'Common',
  rarityAr: 'شائع · رتبة E',
  category: 'hoodie',
  description: 'A worn starter E-rank training hoodie obtained from the KIRO12M redeem bundle.',
  descriptionAr: 'هودي تدريبي خفيف من رتبة E مخصّص لبداية الرحلة عبر كود الهدايا.',
  stats: {
    defense: 2,
    weightKg: 0.5,
  },
  specialAbility: null,
  sellPrice: 25,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

export const WEAK_E_SWORD_ITEM: GameItem = {
  id: WEAK_E_SWORD_ID,
  name: 'E-Rank Starter Sword',
  nameAr: 'سيف E',
  rarity: 'Common',
  rarityAr: 'شائع · رتبة E',
  category: 'sword',
  description: 'A simple E-rank iron training blade obtained from the KIRO12M redeem bundle.',
  descriptionAr: 'سيف حديدي بسيط من رتبة E لبداية القتال والتدريب في المدينة.',
  stats: {
    damage: 14,
    attackSpeed: 1.0,
    weightKg: 1.1,
  },
  specialAbility: null,
  sellPrice: 30,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

export const ROYAL_EXCLUSIVE_HOODIE_ITEM: GameItem = {
  id: ROYAL_EXCLUSIVE_HOODIE_ID,
  name: 'Exclusive Royal Hoodie',
  nameAr: 'هودي ملكي حصري',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · ملكي حصري',
  category: 'hoodie',
  description:
    'An exclusive imperial violet-and-gold armored coat hoodie granted only via KINGHOOD redeem code.',
  descriptionAr:
    'هودي ملكي حصري مطرز بالذهب والطاقة البنفسجية؛ يمنح دفاعاً قوياً وصحة إضافية +2,500 وقوة هجوم +12% وسرعة +10%.',
  stats: {
    defense: 85,
    bonusHp: 2_500,
    attackPowerPct: 12,
    speedBonusPct: 10,
    weightKg: 1.1,
    upgradeBonus: 14,
  },
  specialAbility: null,
  sellPrice: 80_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const UPGRADE_TOKEN_ITEM: GameItem = {
  id: UPGRADE_TOKEN_ID,
  name: 'Gear Upgrade Token',
  nameAr: 'توكن تطوير',
  rarity: 'Epic',
  rarityAr: 'ملحمي · تطوير مجاني',
  category: 'material',
  description:
    'Use from inventory to upgrade your currently equipped sword or hoodie by +1 level without spending coins or shards.',
  descriptionAr:
    'استخدمه من الحقيبة لتطوير السيف أو الهودي المرتدى حالياً مستوى إضافياً مجاناً دون عملات أو شظايا.',
  stats: {
    weightKg: 0.1,
  },
  specialAbility: null,
  sellPrice: 2_500,
  quantity: 1,
};

export const LUCKY_BOX_K_ITEM: GameItem = {
  id: LUCKY_BOX_K_ID,
  name: 'Lucky Box K',
  nameAr: 'صندوق حظ K',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · رتبة K',
  category: 'other',
  description:
    'An imperial K-rank mystery chest. Open from inventory for massive Coins, Shadow Shards, Upgrade Tokens, and rare combat boosts.',
  descriptionAr:
    'صندوق حظ ملكي من رتبة K! افتحه من الحقيبة للحصول على عملات ضخمة وشظايا ظلال وتوكنات تطوير ومضاعفات قوة.',
  stats: {
    weightKg: 1.2,
  },
  specialAbility: null,
  sellPrice: 25_000,
  quantity: 1,
};

export const LUCKY_BOX_SSS_ITEM: GameItem = {
  id: LUCKY_BOX_SSS_ID,
  name: 'Lucky Box SSS',
  nameAr: 'صندوق حظ SSS',
  rarity: 'Epic',
  rarityAr: 'أسطوري · رتبة SSS',
  category: 'other',
  description:
    'A radiant SSS-rank mystery box. Open from inventory for high Coins, Shadow Shards, Upgrade Tokens, and timed boosts.',
  descriptionAr:
    'صندوق حظ متوهج من رتبة SSS! افتحه من الحقيبة للحصول على عملات وفيرة وشظايا ظلال وتوكن تطوير وتعزيزات مؤقتة.',
  stats: {
    weightKg: 1.0,
  },
  specialAbility: null,
  sellPrice: 12_000,
  quantity: 1,
};

export const CITADEL_RUSTED_BLADE_ITEM: GameItem = {
  id: CITADEL_RUSTED_BLADE_ID,
  name: 'Citadel Rusted Blade',
  nameAr: 'نصل القلعة الصدئ (ضعيف)',
  rarity: 'Common',
  rarityAr: 'شائع · سقوط طوابق 1-4',
  category: 'sword',
  description: 'A worn iron blade dropped by low-floor Citadel monsters.',
  descriptionAr: 'نصل حديدي قديم يسقط من وحوش الطوابق الأولى داخل القلعة (ضرر 28).',
  stats: {
    damage: 28,
    attackSpeed: 1.05,
    weightKg: 1.1,
  },
  specialAbility: null,
  sellPrice: 140,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

export const CITADEL_IRON_DAGGER_ITEM: GameItem = {
  id: CITADEL_IRON_DAGGER_ID,
  name: 'Citadel Iron Dagger',
  nameAr: 'خنجر الحرس الحديدي',
  rarity: 'Common',
  rarityAr: 'شائع · سقوط طوابق 3-6',
  category: 'sword',
  description: 'A light iron dagger carried by early Citadel sentries.',
  descriptionAr: 'خنجر حديدي خفيف يسقط من وحوش الطوابق السفلية في القلعة (ضرر 72).',
  stats: {
    damage: 72,
    attackSpeed: 1.18,
    weightKg: 0.85,
  },
  specialAbility: null,
  sellPrice: 320,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 3,
};

export const CITADEL_GUARD_SABRE_ITEM: GameItem = {
  id: CITADEL_GUARD_SABRE_ID,
  name: 'Citadel Guard Sabre',
  nameAr: 'سيف حارس القلعة',
  rarity: 'Rare',
  rarityAr: 'نادر · سقوط وحوش القلعة',
  category: 'sword',
  description: 'Standard-issue steel sabre recovered from Citadel defenders.',
  descriptionAr: 'سيف فولاذي متوازن يسقط من حرس القلعة في الطوابق المتوسطة (ضرر 180).',
  stats: {
    damage: 180,
    attackSpeed: 1.15,
    weightKg: 1.2,
  },
  specialAbility: null,
  sellPrice: 820,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 4,
};

export const CITADEL_AMETHYST_KATANA_ITEM: GameItem = {
  id: CITADEL_AMETHYST_KATANA_ID,
  name: 'Amethyst Secret Katana',
  nameAr: 'كاتانا الجمشت السرية',
  rarity: 'Epic',
  rarityAr: 'ملحمي · كنز سري',
  category: 'sword',
  description: 'A hidden amethyst-infused katana sealed inside Citadel secret chambers.',
  descriptionAr: 'سيف كاتانا سري مخبأ خلف جدران القلعة بضرر 18,000 وضربة إيايدو خاطفة.',
  stats: {
    damage: 18_000,
    attackSpeed: 1.45,
    speedBonusPct: 12,
    weightKg: 1.05,
  },
  specialAbility: {
    id: 'katana-iaido-slash',
    nameAr: 'قاطعة الجمشت الخاطفة',
    descriptionAr: 'اندفاع قاطع سريع يضاعف الضرر ضد حرس القلعة.',
    cooldownSec: 6,
    damageMultiplier: 1.75,
  },
  sellPrice: 18_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const CITADEL_CRIMSON_GREATSWORD_ITEM: GameItem = {
  id: CITADEL_CRIMSON_GREATSWORD_ID,
  name: 'Crimson Secret Greatsword',
  nameAr: 'السيف القرمزي السري',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · جائزة لغز القلعة',
  category: 'sword',
  description: 'A crimson greatsword unlocked from Citadel rune puzzles.',
  descriptionAr: 'سيف قرمزي ثقيل من خزائن الألغاز السرية بضرر 125,000 وموجة تمزيق هاوية.',
  stats: {
    damage: 125_000,
    attackSpeed: 1.42,
    swordDamagePct: 14,
    speedBonusPct: 14,
    weightKg: 1.45,
  },
  specialAbility: {
    id: 'darkness-abyss-rend',
    nameAr: 'موجة العرش القرمزية',
    descriptionAr: 'شقّ قرمزي واسع يكتسح الوحوش بضرر مضاعف.',
    cooldownSec: 7.5,
    damageMultiplier: 2.0,
  },
  sellPrice: 75_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const CITADEL_SSS_SOVEREIGN_SWORD_ITEM: GameItem = {
  id: CITADEL_SSS_SOVEREIGN_SWORD_ID,
  name: 'Citadel Sovereign SSS Blade',
  nameAr: 'سيف السيادة SSS (قلعة الـ100 طابق)',
  rarity: 'Legendary',
  rarityAr: 'خرافي · رتبة SSS · سقوط الطابق 20',
  category: 'sword',
  description:
    'Imperial SSS-rank relic dropped by Azrael on Floor 20. Deals 500,000 base damage per hit before any upgrades.',
  descriptionAr:
    'سيف خرافي من رتبة SSS يسقط من زعيم الطابق العشرين؛ ضرره الأساسي 500,000 لكل ضربة بدون تطوير وقابل للترقية!',
  stats: {
    damage: CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL[0],
    attackSpeed: 1.65,
    speedBonusPct: 24,
    swordDamagePct: 22,
    weightKg: 1.35,
  },
  specialAbility: {
    id: 'citadel-sss-sovereign-slash',
    nameAr: 'قاطعة السيادة SSS',
    descriptionAr: 'تُطلق صدمة إمبراطورية ذهبية بنفسجية بضرر هائل تتجاوز الدروع.',
    cooldownSec: 7.5,
    damageMultiplier: 2.35,
  },
  sellPrice: 320_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL.length - 1,
};

export const CITADEL_TITAN_CLEAVER_ITEM: GameItem = {
  id: CITADEL_TITAN_CLEAVER_ID,
  name: 'Titan Cleaver of the 4th Tier',
  nameAr: 'ساطور العمالقة النادر (ط 31-40)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · سلاح الطوابق 31-40',
  category: 'sword',
  description: 'Forged from hardened basalt and abyssal bone inside Citadel Floors 31-40.',
  descriptionAr:
    'سلاح نادر من الطوابق 31-40 بضرر أساسي 310,000 ومضاعفة قوية ضد وحوش القلعة.',
  stats: {
    damage: 310_000,
    attackSpeed: 1.52,
    swordDamagePct: 16,
    speedBonusPct: 14,
    weightKg: 1.5,
  },
  specialAbility: {
    id: 'citadel-sss-sovereign-slash',
    nameAr: 'ضربة ساطور العمالقة',
    descriptionAr: 'ضربة ساحقة تفتح صدعاً أرضياً بضرر عالٍ.',
    cooldownSec: 7.0,
    damageMultiplier: 2.15,
  },
  sellPrice: 240_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: 5,
};

export const CITADEL_FOUNDING_GREATSWORD_ITEM: GameItem = {
  id: CITADEL_FOUNDING_GREATSWORD_ID,
  name: 'Founding Titan Sovereign Greatsword',
  nameAr: 'نصل العملاق المؤسس الأسطوري',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · سلاح الطابق 40 والصناديق السرية',
  category: 'sword',
  description:
    'Colossal primordial blade sealed within Floor 40 and Mythic Secret Chests. Deals 750,000 base damage.',
  descriptionAr:
    'أندر أسلحة الطوابق 31-40 من عرش العملاق المؤسس والصناديق السرية؛ ضرره الأساسي 750,000 لكل ضربة وقابل للترقية!',
  stats: {
    damage: CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL[0],
    attackSpeed: 1.7,
    speedBonusPct: 24,
    swordDamagePct: 26,
    weightKg: 1.6,
  },
  specialAbility: {
    id: 'citadel-sss-sovereign-slash',
    nameAr: 'زئير ونصل المؤسس',
    descriptionAr: 'تُطلق صدمة عملاقة قرمزية ذهبية تمزق أعتى الدروع.',
    cooldownSec: 7.0,
    damageMultiplier: 2.45,
  },
  sellPrice: 650_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL.length - 1,
};

export const CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM: GameItem = {
  id: CITADEL_ECLIPSE_SOVEREIGN_SWORD_ID,
  name: 'Nocturne Eclipse Sovereign Blade',
  nameAr: 'نصل لورد الكسوف الأبدي (ط50)',
  rarity: 'Legendary',
  rarityAr: 'خرافي · سلاح زعيم الطابق 50 (N)',
  category: 'sword',
  description:
    'Abyssal sovereign greatsword forged from Floor 50 Eclipse Lord Nocturne. Deals 1,250,000 base damage.',
  descriptionAr:
    'سيف لورد الكسوف نوكتورن الحصري من الطابق 50؛ ضرره الأساسي 1,250,000 لكل ضربة مع تعزيز سرعة وهجوم عالٍ!',
  stats: {
    damage: CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL[0],
    attackSpeed: 1.85,
    speedBonusPct: 28,
    swordDamagePct: 32,
    weightKg: 1.5,
  },
  specialAbility: {
    id: 'citadel-sss-sovereign-slash',
    nameAr: 'خسوف الهاوية القاطع',
    descriptionAr: 'تُطلق موجة كسوف أرجوانية ذهبية تمحو دفاعات الزعماء.',
    cooldownSec: 6.5,
    damageMultiplier: 2.65,
  },
  sellPrice: 1_200_000,
  quantity: 1,
  upgradeLevel: 0,
  maxUpgradeLevel: CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL.length - 1,
};

// =========================================================================
// FLOORS 21-30 EXCLUSIVE MATERIALS (4 LINES, BALANCED & CAPPED, NO x2 WEAPON MULTIPLIER)
// =========================================================================
export const CITADEL_MAT_SWORD_T1_ITEM: GameItem = {
  id: CITADEL_MAT_SWORD_T1_ID,
  name: 'Abyss Blade Shard (Tier 1)',
  nameAr: 'شظية نصل الهاوية (تطوير سيوف 1)',
  rarity: 'Rare',
  rarityAr: 'نادر · مواد سيوف',
  category: 'material',
  description: 'Refines the equipped sword for +2.5% base damage (max 8 refinements / +48% cap).',
  descriptionAr:
    'مادة حصرية لصقل السيف المجهز بنسبة +2.5% ضرر أساسي بطريقة متدرجة ومتوازنة (حد أقصى 8 تطويرات / سقف +48%).',
  stats: { upgradeBonus: 2.5, weightKg: 0.2 },
  specialAbility: null,
  sellPrice: 8_500,
  quantity: 1,
};

export const CITADEL_MAT_SWORD_T2_ITEM: GameItem = {
  id: CITADEL_MAT_SWORD_T2_ID,
  name: 'Dark Honing Stone (Tier 2)',
  nameAr: 'حجر صقل الظلام (تطوير سيوف 2)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · مواد سيوف',
  category: 'material',
  description: 'Refines the equipped sword for +4% base damage (max 8 refinements / +48% cap).',
  descriptionAr:
    'حجر صقل داكن يرفع ضرر السيف المجهز بنسبة +4% بتوازن تدريجي (حد أقصى 8 تطويرات / سقف +48%).',
  stats: { upgradeBonus: 4, weightKg: 0.25 },
  specialAbility: null,
  sellPrice: 18_000,
  quantity: 1,
};

export const CITADEL_MAT_SWORD_T3_ITEM: GameItem = {
  id: CITADEL_MAT_SWORD_T3_ID,
  name: 'Obsidian Kusanagi Gem (Tier 3)',
  nameAr: 'جوهرة كوساناغي المظلمة (تطوير سيوف 3)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · مواد سيوف',
  category: 'material',
  description: 'Refines the equipped sword for +6% base damage (max 8 refinements / +48% cap).',
  descriptionAr:
    'جوهرة عليا من الطوابق 28–30 تزيد ضرر السيف المجهز بنسبة +6% بشكل متوازن (سقف +48%، بدون مضاعفة ×2).',
  stats: { upgradeBonus: 6, weightKg: 0.3 },
  specialAbility: null,
  sellPrice: 36_000,
  quantity: 1,
};

export const CITADEL_MAT_SHADOW_T1_ITEM: GameItem = {
  id: CITADEL_MAT_SHADOW_T1_ID,
  name: 'Royal Shadow Essence (Tier 1)',
  nameAr: 'جوهر الظل الملكي (تطوير ظلال 1)',
  rarity: 'Rare',
  rarityAr: 'نادر · مواد ظلال',
  category: 'material',
  description: 'Strengthens active shadow by +4% attack and +5% Max HP (max 10 enhancements).',
  descriptionAr:
    'مادة حصرية لتقوية الظل المجهز أو المستدعى: +4% هجوم و+5% صحة قصوى (حد أقصى 10 تطويرات).',
  stats: { upgradeBonus: 4, weightKg: 0.15 },
  specialAbility: null,
  sellPrice: 9_000,
  quantity: 1,
};

export const CITADEL_MAT_SHADOW_T2_ITEM: GameItem = {
  id: CITADEL_MAT_SHADOW_T2_ID,
  name: 'SSS Soul Core (Tier 2)',
  nameAr: 'نواة الأرواح SSS (تطوير ظلال 2)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · مواد ظلال',
  category: 'material',
  description: 'Strengthens active shadow by +6% attack and +8% Max HP (max 10 enhancements).',
  descriptionAr:
    'نواة طاقة من رتبة SSS تقوّي الظل المجهز بنسبة +6% هجوم و+8% صحة قصوى (حد أقصى 10 تطويرات).',
  stats: { upgradeBonus: 6, weightKg: 0.2 },
  specialAbility: null,
  sellPrice: 19_000,
  quantity: 1,
};

export const CITADEL_MAT_SHADOW_T3_ITEM: GameItem = {
  id: CITADEL_MAT_SHADOW_T3_ID,
  name: 'Dark Sharingan Heart (Tier 3)',
  nameAr: 'قلب الشارينغان المظلم (تطوير ظلال 3)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · مواد ظلال',
  category: 'material',
  description: 'Strengthens active shadow by +8% attack and +11% Max HP (max 10 enhancements).',
  descriptionAr:
    'قلب طاقة نادر يرفع هجوم الظل المجهز بنسبة +8% وصحته القصوى بنسبة +11% بشكل متوازن.',
  stats: { upgradeBonus: 8, weightKg: 0.25 },
  specialAbility: null,
  sellPrice: 38_000,
  quantity: 1,
};

export const CITADEL_MAT_ARMOR_T1_ITEM: GameItem = {
  id: CITADEL_MAT_ARMOR_T1_ID,
  name: 'Black Iron Plate (Tier 1)',
  nameAr: 'صفيحة الحديد الأسود (تطوير دروع 1)',
  rarity: 'Rare',
  rarityAr: 'نادر · مواد دروع',
  category: 'material',
  description: 'Reinforces equipped armor/hoodie: +8 Defense, +1% Defense%, +350 Bonus HP.',
  descriptionAr:
    'صفيحة مدرعة تقوّي السترة المجهزة: +8 دفاع، +1% نسبة دفاع، و+350 صحة إضافية (حد أقصى 10 تطويرات).',
  stats: { upgradeBonus: 8, weightKg: 0.3 },
  specialAbility: null,
  sellPrice: 8_500,
  quantity: 1,
};

export const CITADEL_MAT_ARMOR_T2_ITEM: GameItem = {
  id: CITADEL_MAT_ARMOR_T2_ID,
  name: 'Crimson Dragon Scale (Tier 2)',
  nameAr: 'حراشف التنين القرمزي (تطوير دروع 2)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · مواد دروع',
  category: 'material',
  description: 'Reinforces equipped armor/hoodie: +14 Defense, +2% Defense%, +650 Bonus HP.',
  descriptionAr:
    'حراشف متينة تمنح السترة المجهزة +14 دفاع، +2% نسبة دفاع، و+650 صحة إضافية.',
  stats: { upgradeBonus: 14, weightKg: 0.35 },
  specialAbility: null,
  sellPrice: 18_500,
  quantity: 1,
};

export const CITADEL_MAT_ARMOR_T3_ITEM: GameItem = {
  id: CITADEL_MAT_ARMOR_T3_ID,
  name: 'Susanoo Armored Weave (Tier 3)',
  nameAr: 'نسيج السوسانو المدرع (تطوير دروع 3)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · مواد دروع',
  category: 'material',
  description: 'Reinforces equipped armor/hoodie: +22 Defense, +3% Defense%, +1,100 Bonus HP.',
  descriptionAr:
    'نسيج دفاعي فائق يدعّم السترة المجهزة بـ +22 دفاع، +3% نسبة دفاع، و+1,100 صحة إضافية.',
  stats: { upgradeBonus: 22, weightKg: 0.4 },
  specialAbility: null,
  sellPrice: 37_000,
  quantity: 1,
};

export const CITADEL_MAT_SKILL_T1_ITEM: GameItem = {
  id: CITADEL_MAT_SKILL_T1_ID,
  name: 'Cooldown Reduction Scroll (Tier 1)',
  nameAr: 'لفافة تقليص الانتظار (تطوير مهارات 1)',
  rarity: 'Rare',
  rarityAr: 'نادر · مهارات وتبريد',
  category: 'material',
  description: 'Permanently grants +2% Skill Damage and -2% Skill Cooldown (capped at 30%).',
  descriptionAr:
    'مادة مستقلة ترفع ضرر المهارات والقدرات بنسبة +2% وتقلل وقت انتظار المهارات بنسبة 2% (سقف 30%).',
  stats: { upgradeBonus: 2, weightKg: 0.1 },
  specialAbility: null,
  sellPrice: 9_500,
  quantity: 1,
};

export const CITADEL_MAT_SKILL_T2_ITEM: GameItem = {
  id: CITADEL_MAT_SKILL_T2_ID,
  name: 'Combat Mastery Crystal (Tier 2)',
  nameAr: 'بلورة المهارات القتالية (تطوير مهارات 2)',
  rarity: 'Epic',
  rarityAr: 'ملحمي · مهارات وتبريد',
  category: 'material',
  description: 'Permanently grants +3% Skill Damage and -3% Skill Cooldown (capped at 30%).',
  descriptionAr:
    'بلورة مركّزة تزيد ضرر المهارات +3% وتخفض وقت الانتظار بنسبة 3% بشكل دائم ومتوازن.',
  stats: { upgradeBonus: 3, weightKg: 0.15 },
  specialAbility: null,
  sellPrice: 20_000,
  quantity: 1,
};

export const CITADEL_MAT_SKILL_T3_ITEM: GameItem = {
  id: CITADEL_MAT_SKILL_T3_ID,
  name: 'Eternal Focus Seal (Tier 3)',
  nameAr: 'ختم التركيز الأبدي (تطوير مهارات 3)',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · مهارات وتبريد',
  category: 'material',
  description: 'Permanently grants +4% Skill Damage and -4% Skill Cooldown (capped at 30%).',
  descriptionAr:
    'ختم أسمى يرفع ضرر المهارات +4% ويقلص وقت انتظار جميع المهارات بنسبة 4% حتى سقف 30%.',
  stats: { upgradeBonus: 4, weightKg: 0.2 },
  specialAbility: null,
  sellPrice: 40_000,
  quantity: 1,
};

// =========================================================================
// FLOORS 21-30 EXCLUSIVE CHESTS (4 RARITIES + SASUKE EXCLUSIVE CHEST)
// =========================================================================
export const CITADEL_CHEST_RARE_ITEM: GameItem = {
  id: CITADEL_CHEST_RARE_ID,
  name: 'Citadel Rare Chest (F21-30)',
  nameAr: 'صندوق القلعة النادر',
  rarity: 'Rare',
  rarityAr: 'نادر · صندوق حصري',
  category: 'other',
  description: 'Contains coins, Shadow Shards, Tier-1 upgrade materials, and a chance for a rare artifact.',
  descriptionAr:
    'صندوق نادر من الطوابق 21–30 يحتوي على عملات وشظايا ظل ومواد تطوير مستوى 1 مع فرصة لأثر نادر.',
  stats: { weightKg: 1.5 },
  specialAbility: null,
  sellPrice: 35_000,
  quantity: 1,
};

export const CITADEL_CHEST_EPIC_ITEM: GameItem = {
  id: CITADEL_CHEST_EPIC_ID,
  name: 'Citadel Epic Chest (F21-30)',
  nameAr: 'صندوق القلعة الملحمي',
  rarity: 'Epic',
  rarityAr: 'ملحمي · صندوق حصري',
  category: 'other',
  description: 'Contains higher coins, Shadow Shards, Tier 1-2 upgrade materials, and a higher artifact chance.',
  descriptionAr:
    'صندوق ملحمي يحتوي على عملات وشظايا ظل أوفر ومواد تطوير من المستويين 1–2 وفرصة أعلى للآثار النادرة.',
  stats: { weightKg: 1.8 },
  specialAbility: null,
  sellPrice: 75_000,
  quantity: 1,
};

export const CITADEL_CHEST_LEGENDARY_ITEM: GameItem = {
  id: CITADEL_CHEST_LEGENDARY_ID,
  name: 'Citadel Legendary Chest (F21-30)',
  nameAr: 'صندوق القلعة الأسطوري',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · صندوق حصري',
  category: 'other',
  description: 'Rich coins, Shadow Shards, Tier 2-3 materials, and high chance of rare Citadel artifacts.',
  descriptionAr:
    'صندوق أسطوري نفيس يضم عملات كثيرة وشظايا ظل ومواد تطوير متقدمة (2–3) وفرصة كبيرة لقطعة أثرية نادرة.',
  stats: { weightKg: 2.0 },
  specialAbility: null,
  sellPrice: 150_000,
  quantity: 1,
};

export const CITADEL_CHEST_SECRET_ITEM: GameItem = {
  id: CITADEL_CHEST_SECRET_ID,
  name: 'Secret Ultra-Rare Citadel Chest',
  nameAr: 'الصندوق السري شديد الندرة',
  rarity: 'Legendary',
  rarityAr: 'سري · شديد الندرة',
  category: 'other',
  description: 'Ultra-rare secret vault chest granting abundant coins, Shadow Shards, 3 high-tier materials, and rare artifacts.',
  descriptionAr:
    'صندوق سري شديد الندرة من أعماق الطوابق 21–30: عملات ضخمة، شظايا ظل وفيرة، 3 مواد تطوير متقدمة وفرصة عالية لأندر الآثار.',
  stats: { weightKg: 2.2 },
  specialAbility: null,
  sellPrice: 260_000,
  quantity: 1,
};

export const CITADEL_SASUKE_CHEST_ITEM: GameItem = {
  id: CITADEL_SASUKE_CHEST_ID,
  name: "Sasuke's Floor 30 Exclusive Chest",
  nameAr: 'صندوق ساسكي الخاص (الطابق 30)',
  rarity: 'Legendary',
  rarityAr: 'حصري · زعيم الطابق 30 SSS+',
  category: 'other',
  description:
    'Exclusive chest obtainable ONLY by defeating Sasuke Uchiha (SSS+) on Floor 30. Grants elite Tier-3 materials for Swords, Shadows, Armor, Skills, Shadow Shards, Coins, and a rare Uchiha Artifact.',
  descriptionAr:
    'صندوق حصري لا يمكن الحصول عليه إلا بهزيمة ساسكي أوتشيها (SSS+) في الطابق 30! يمنح مواد تطوير من المستوى 3 للسيوف والظلال والدروع والمهارات مع عملات وشظايا ظل وأثر أوتشيها الخالد.',
  stats: { weightKg: 2.5 },
  specialAbility: null,
  sellPrice: 450_000,
  quantity: 1,
};

export const CITADEL_BOSS_50_CHEST_ITEM: GameItem = {
  id: CITADEL_BOSS_50_CHEST_ID,
  name: "Nocturne's Floor 50 Eclipse Chest",
  nameAr: 'صندوق لورد الكسوف النادر (ط50)',
  rarity: 'Legendary',
  rarityAr: 'خرافي · صندوق زعيم الطابق 50 (N)',
  category: 'other',
  description:
    'Exclusive mythic chest from defeating Floor 50 Boss Nocturne. Grants abundant Coins, Shadow Shards, Tier-3 materials, and high drop chance for the Eclipse Sovereign Blade.',
  descriptionAr:
    'صندوق زعيم الطابق الخمسين (لورد الكسوف نوكتورن): يمنح ملايين العملات وشظايا الظل ومواد تطوير المستوى 3 وفرصة عالية لسلاح لورد الكسوف.',
  stats: { weightKg: 2.6 },
  specialAbility: null,
  sellPrice: 750_000,
  quantity: 1,
};

// =========================================================================
// FLOORS 21-30 RARE PASSIVE ARTIFACTS (CAPPED, NO x2 MULTIPLIERS)
// =========================================================================
export const CITADEL_ARTIFACT_ABYSSAL_HEART_ITEM: GameItem = {
  id: CITADEL_ARTIFACT_ABYSSAL_HEART_ID,
  name: 'Abyssal Heart Relic',
  nameAr: 'أثر قلب الهاوية الصامد',
  rarity: 'Epic',
  rarityAr: 'ملحمي · قطعة أثرية نادرة',
  category: 'other',
  description: 'Passive artifact kept in inventory: +1,200 Max HP, +5% Defense, +4% Speed.',
  descriptionAr:
    'قطعة أثرية نادرة تمنح تأثيراً تلقائياً من الحقيبة دون استهلاك: +1,200 صحة قصوى، +5% دفاع، +4% سرعة.',
  stats: { bonusHp: 1_200, defensePct: 5, speedBonusPct: 4, weightKg: 0.4 },
  specialAbility: null,
  sellPrice: 95_000,
  quantity: 1,
};

export const CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ITEM: GameItem = {
  id: CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ID,
  name: 'Susanoo Armor Fragment',
  nameAr: 'شظية درع السوسانو',
  rarity: 'Legendary',
  rarityAr: 'أسطوري · قطعة أثرية نادرة',
  category: 'other',
  description: 'Passive artifact kept in inventory: +2,000 Max HP, +8% Defense, +8% Balanced Attack.',
  descriptionAr:
    'قطعة أثرية نادرة من طاقة السوسانو تفعّل تلقائياً من الحقيبة: +2,000 صحة قصوى، +8% دفاع، +8% هجوم متوازن.',
  stats: { bonusHp: 2_000, defensePct: 8, attackPowerPct: 8, speedBonusPct: 4, weightKg: 0.45 },
  specialAbility: null,
  sellPrice: 185_000,
  quantity: 1,
};

export const CITADEL_ARTIFACT_UCHIHA_CREST_ITEM: GameItem = {
  id: CITADEL_ARTIFACT_UCHIHA_CREST_ID,
  name: 'Eternal Uchiha Crest',
  nameAr: 'شعار أوتشيها الخالد',
  rarity: 'Legendary',
  rarityAr: 'خرافي · قطعة أثرية حصرية',
  category: 'other',
  description: 'Passive artifact kept in inventory: +2,800 Max HP, +10% Defense, +12% Attack, +8% Speed.',
  descriptionAr:
    'أندر أثر من قمة الطابق 30 يعمل تلقائياً من الحقيبة: +2,800 صحة قصوى، +10% دفاع، +12% هجوم، +8% سرعة.',
  stats: { bonusHp: 2_800, defensePct: 10, attackPowerPct: 12, speedBonusPct: 8, weightKg: 0.5 },
  specialAbility: null,
  sellPrice: 320_000,
  quantity: 1,
};

export const ITEM_CATALOG: Record<string, GameItem> = {
  [BASIC_HOODIE_ID]: BASIC_HOODIE_ITEM,
  [ALEPPO_HOODIE_ID]: ALEPPO_HOODIE_ITEM,
  [DAMASCUS_ROYAL_HOODIE_ID]: DAMASCUS_ROYAL_HOODIE_ITEM,
  [CITADEL_WARDEN_HOODIE_ID]: CITADEL_WARDEN_HOODIE_ITEM,
  [PRO_HOODIE_ID]: PRO_HOODIE_ITEM,
  [KATANA_HOODIE_ID]: KATANA_HOODIE_ITEM,
  [SHADOW_HOODIE_ID]: SHADOW_HOODIE_ITEM,
  [DARKNESS_HOODIE_ID]: DARKNESS_HOODIE_ITEM,
  [INFINITY_HOODIE_ID]: INFINITY_HOODIE_ITEM,
  [IRON_CHAIN_HOODIE_ID]: IRON_CHAIN_HOODIE_ITEM,
  [DIMENSION_CUTTER_HOODIE_ID]: DIMENSION_CUTTER_HOODIE_ITEM,
  [GUARDIAN_HOODIE_ID]: GUARDIAN_HOODIE_ITEM,
  [GUARDIAN_SWORD_ID]: GUARDIAN_SWORD_ITEM,
  [GUARDIAN_CROWN_ID]: GUARDIAN_CROWN_ITEM,
  [GUARDIAN_HUNTER_HOODIE_ID]: GUARDIAN_HUNTER_HOODIE_ITEM,
  [GUARDIAN_SLAYER_SWORD_ID]: GUARDIAN_SLAYER_SWORD_ITEM,
  [LINEN_SHIRT_ID]: LINEN_SHIRT_ITEM,
  [INDIGO_SHIRT_ID]: INDIGO_SHIRT_ITEM,
  [SILK_TUNIC_ID]: SILK_TUNIC_ITEM,
  [COTTON_PANTS_ID]: COTTON_PANTS_ITEM,
  [OLIVE_PANTS_ID]: OLIVE_PANTS_ITEM,
  [OBSIDIAN_PANTS_ID]: OBSIDIAN_PANTS_ITEM,
  [LEATHER_BOOTS_ID]: LEATHER_BOOTS_ID_ITEM,
  [SWIFT_SHOES_ID]: SWIFT_SHOES_ITEM,
  [CITADEL_GREAVES_ID]: CITADEL_GREAVES_ITEM,
  [FALAFEL_ID]: FALAFEL_ITEM,
  [JASMINE_TEA_ID]: JASMINE_TEA_ITEM,
  [QAMAR_DRINK_ID]: QAMAR_DRINK_ITEM,
  [SHAWARMA_ID]: SHAWARMA_ITEM,
  [KUNAFA_ID]: KUNAFA_ITEM,
  [KEBAB_ID]: KEBAB_ITEM,
  [BASIC_SWORD_ID]: BASIC_SWORD_ITEM,
  [DAMASCUS_SWORD_ID]: DAMASCUS_SWORD_ITEM,
  [CITADEL_SABRE_ID]: CITADEL_SABRE_ITEM,
  [BROOKS_SWORD_ID]: BROOKS_SWORD_ITEM,
  [WAR_DESTRUCTION_MACE_ID]: DESTRUCTION_WAR_MACE_ITEM,
  [WAR_HUNTER_SCYTHE_ID]: HUNTER_CRIMSON_SCYTHE_ITEM,
  [WAR_DARKNESS_BLADE_ID]: SOVEREIGN_DARKNESS_BLADE_ITEM,
  [DARKNESS_KING_SWORD_ID]: DARKNESS_KING_SWORD_ITEM,
  [DARKNESS_KING_HOODIE_ID]: DARKNESS_KING_HOODIE_ITEM,
  [ASTRAL_TITAN_SWORD_ID]: ASTRAL_TITAN_SWORD_ITEM,
  [ASTRAL_TITAN_HOODIE_ID]: ASTRAL_TITAN_HOODIE_ITEM,
  [ODO_SWORD_ID]: ODO_SWORD_ITEM,
  [VOID_DESTROYER_SWORD_ID]: VOID_DESTROYER_SWORD_ITEM,
  [KATANA_SWORD_ID]: KATANA_SWORD_ITEM,
  [SHADOW_SWORD_ID]: SHADOW_SWORD_ITEM,
  [DARKNESS_SWORD_ID]: DARKNESS_SWORD_ITEM,
  [INFINITY_SWORD_ID]: INFINITY_SWORD_ITEM,
  [IRON_CHAIN_SWORD_ID]: IRON_CHAIN_SWORD_ITEM,
  [DIMENSION_CUTTER_SWORD_ID]: DIMENSION_CUTTER_SWORD_ITEM,
  [SASUKE_SWORD_ID]: SASUKE_SWORD_ITEM,
  [SASUKE_DEVELOPED_SWORD_ID]: SASUKE_DEVELOPED_SWORD_ITEM,
  [SHARINGAN_EYE_ID]: SHARINGAN_EYE_ITEM,
  [RINNEGAN_EYE_ID]: RINNEGAN_EYE_ITEM,
  [RAGNA_SWORD_ID]: RAGNA_SWORD_ITEM,
  [RAGNA_TOKEN_ID]: RAGNA_TOKEN_ITEM,
  [TOJI_CURSED_SWORD_ID]: TOJI_CURSED_SWORD_ITEM,
  [TOJI_HOODIE_ID]: TOJI_HOODIE_ITEM,
  [GOJO_OUTFIT_ID]: GOJO_OUTFIT_ITEM,
  [GOJO_SWORD_ID]: GOJO_SWORD_ITEM,
  [ELEMENTAL_SWORD_ID]: ELEMENTAL_SWORD_ITEM,
  [MUZAN_TOKEN_ID]: MUZAN_TOKEN_ITEM,
  [MUZAN_TWIN_BLADES_ID]: MUZAN_TWIN_BLADES_ITEM,
  [TOTSUKA_SWORD_ID]: TOTSUKA_SWORD_ITEM,
  [COINS_BOOST_2X_10M_ID]: COINS_BOOST_2X_10M_ITEM,
  [XP_BOOST_2X_10M_ID]: XP_BOOST_2X_10M_ITEM,
  [S_RANK_CHEST_RARE_ID]: S_RANK_CHEST_RARE_ITEM,
  [ALEPPO_WHETSTONE_ID]: ALEPPO_WHETSTONE_ITEM,
  [DAMASCUS_SILK_ID]: DAMASCUS_SILK_ITEM,
  [JASMINE_TONIC_ID]: JASMINE_TONIC_ITEM,
  [WEAK_E_HOODIE_ID]: WEAK_E_HOODIE_ITEM,
  [WEAK_E_SWORD_ID]: WEAK_E_SWORD_ITEM,
  [ROYAL_EXCLUSIVE_HOODIE_ID]: ROYAL_EXCLUSIVE_HOODIE_ITEM,
  [UPGRADE_TOKEN_ID]: UPGRADE_TOKEN_ITEM,
  [LUCKY_BOX_K_ID]: LUCKY_BOX_K_ITEM,
  [LUCKY_BOX_SSS_ID]: LUCKY_BOX_SSS_ITEM,
  [CITADEL_RUSTED_BLADE_ID]: CITADEL_RUSTED_BLADE_ITEM,
  [CITADEL_IRON_DAGGER_ID]: CITADEL_IRON_DAGGER_ITEM,
  [CITADEL_GUARD_SABRE_ID]: CITADEL_GUARD_SABRE_ITEM,
  [CITADEL_AMETHYST_KATANA_ID]: CITADEL_AMETHYST_KATANA_ITEM,
  [CITADEL_CRIMSON_GREATSWORD_ID]: CITADEL_CRIMSON_GREATSWORD_ITEM,
  [CITADEL_SSS_SOVEREIGN_SWORD_ID]: CITADEL_SSS_SOVEREIGN_SWORD_ITEM,
  [CITADEL_TITAN_CLEAVER_ID]: CITADEL_TITAN_CLEAVER_ITEM,
  [CITADEL_FOUNDING_GREATSWORD_ID]: CITADEL_FOUNDING_GREATSWORD_ITEM,
  [CITADEL_ECLIPSE_SOVEREIGN_SWORD_ID]: CITADEL_ECLIPSE_SOVEREIGN_SWORD_ITEM,
  [CITADEL_MAT_SWORD_T1_ID]: CITADEL_MAT_SWORD_T1_ITEM,
  [CITADEL_MAT_SWORD_T2_ID]: CITADEL_MAT_SWORD_T2_ITEM,
  [CITADEL_MAT_SWORD_T3_ID]: CITADEL_MAT_SWORD_T3_ITEM,
  [CITADEL_MAT_SHADOW_T1_ID]: CITADEL_MAT_SHADOW_T1_ITEM,
  [CITADEL_MAT_SHADOW_T2_ID]: CITADEL_MAT_SHADOW_T2_ITEM,
  [CITADEL_MAT_SHADOW_T3_ID]: CITADEL_MAT_SHADOW_T3_ITEM,
  [CITADEL_MAT_ARMOR_T1_ID]: CITADEL_MAT_ARMOR_T1_ITEM,
  [CITADEL_MAT_ARMOR_T2_ID]: CITADEL_MAT_ARMOR_T2_ITEM,
  [CITADEL_MAT_ARMOR_T3_ID]: CITADEL_MAT_ARMOR_T3_ITEM,
  [CITADEL_MAT_SKILL_T1_ID]: CITADEL_MAT_SKILL_T1_ITEM,
  [CITADEL_MAT_SKILL_T2_ID]: CITADEL_MAT_SKILL_T2_ITEM,
  [CITADEL_MAT_SKILL_T3_ID]: CITADEL_MAT_SKILL_T3_ITEM,
  [CITADEL_CHEST_RARE_ID]: CITADEL_CHEST_RARE_ITEM,
  [CITADEL_CHEST_EPIC_ID]: CITADEL_CHEST_EPIC_ITEM,
  [CITADEL_CHEST_LEGENDARY_ID]: CITADEL_CHEST_LEGENDARY_ITEM,
  [CITADEL_CHEST_SECRET_ID]: CITADEL_CHEST_SECRET_ITEM,
  [CITADEL_SASUKE_CHEST_ID]: CITADEL_SASUKE_CHEST_ITEM,
  [CITADEL_BOSS_50_CHEST_ID]: CITADEL_BOSS_50_CHEST_ITEM,
  [CITADEL_ARTIFACT_ABYSSAL_HEART_ID]: CITADEL_ARTIFACT_ABYSSAL_HEART_ITEM,
  [CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ID]: CITADEL_ARTIFACT_SUSANOO_FRAGMENT_ITEM,
  [CITADEL_ARTIFACT_UCHIHA_CREST_ID]: CITADEL_ARTIFACT_UCHIHA_CREST_ITEM,
};

export const SHOP_INVENTORIES: Record<ShopType, string[]> = {
  food: [
    FALAFEL_ID,
    JASMINE_TEA_ID,
    QAMAR_DRINK_ID,
    SHAWARMA_ID,
    KUNAFA_ID,
    KEBAB_ID,
  ],
  hoodie: [
    BASIC_SWORD_ID,
    DAMASCUS_SWORD_ID,
    CITADEL_SABRE_ID,
    BROOKS_SWORD_ID,
    VOID_DESTROYER_SWORD_ID,
    KATANA_SWORD_ID,
    SHADOW_SWORD_ID,
    DARKNESS_SWORD_ID,
    INFINITY_SWORD_ID,
    IRON_CHAIN_SWORD_ID,
    DIMENSION_CUTTER_SWORD_ID,
    MUZAN_TWIN_BLADES_ID,
    BASIC_HOODIE_ID,
    ALEPPO_HOODIE_ID,
    DAMASCUS_ROYAL_HOODIE_ID,
    CITADEL_WARDEN_HOODIE_ID,
    PRO_HOODIE_ID,
    KATANA_HOODIE_ID,
    SHADOW_HOODIE_ID,
    DARKNESS_HOODIE_ID,
    INFINITY_HOODIE_ID,
    IRON_CHAIN_HOODIE_ID,
    DIMENSION_CUTTER_HOODIE_ID,
    RINNEGAN_EYE_ID,
  ],
  clothing: [
    LINEN_SHIRT_ID,
    INDIGO_SHIRT_ID,
    SILK_TUNIC_ID,
    COTTON_PANTS_ID,
    OLIVE_PANTS_ID,
    OBSIDIAN_PANTS_ID,
    LEATHER_BOOTS_ID,
    SWIFT_SHOES_ID,
    CITADEL_GREAVES_ID,
  ],
  shadows: [],
  upgrade: [],
  market: [
    VOID_DESTROYER_SWORD_ID,
    BROOKS_SWORD_ID,
    RINNEGAN_EYE_ID,
    JASMINE_TONIC_ID,
    ALEPPO_WHETSTONE_ID,
    DAMASCUS_SILK_ID,
    SHAWARMA_ID,
    QAMAR_DRINK_ID,
  ],
  houses: [],
};

export function getItemById(id: string): GameItem | undefined {
  return ITEM_CATALOG[id];
}

function isStackableResourceCategory(category: GameItem['category']): boolean {
  return category === 'food' || category === 'material' || category === 'other';
}

function cloneCatalogItemForInventory(template: GameItem): GameItem {
  const minQty = isStackableResourceCategory(template.category) ? 10 : 1;
  return {
    ...template,
    stats: { ...template.stats },
    specialAbility: template.specialAbility ? { ...template.specialAbility } : null,
    quantity: Math.max(minQty, template.quantity || 1),
  };
}

/**
 * Dynamically collects every sword and hoodie currently present in ITEM_CATALOG
 * or SHOP_INVENTORIES.
 */
export function getAllCatalogSwordsAndHoodies(): GameItem[] {
  const seen = new Set<string>();
  const collected: GameItem[] = [];

  const register = (item: GameItem | undefined) => {
    if (!item || seen.has(item.id)) return;
    if (
      item.id === SASUKE_SWORD_ID ||
      item.id === SASUKE_DEVELOPED_SWORD_ID ||
      item.id === RAGNA_SWORD_ID ||
      item.id === TOJI_CURSED_SWORD_ID ||
      item.id === TOJI_HOODIE_ID ||
      item.id === GOJO_OUTFIT_ID ||
      item.id === GOJO_SWORD_ID ||
      item.id === ELEMENTAL_SWORD_ID
    ) {
      return;
    }
    if (item.category !== 'sword' && item.category !== 'hoodie') return;
    seen.add(item.id);
    collected.push(item);
  };

  for (const item of Object.values(ITEM_CATALOG)) {
    register(item);
  }
  for (const ids of Object.values(SHOP_INVENTORIES)) {
    for (const id of ids) {
      register(ITEM_CATALOG[id]);
    }
  }

  return collected;
}

/**
 * Dynamically collects EVERY item and resource released in the game across all
 * categories (swords, hoodies, crowns, shirts, pants, shoes, food, materials, other).
 */
export function getAllCatalogItems(): GameItem[] {
  const seen = new Set<string>();
  const collected: GameItem[] = [];

  const register = (item: GameItem | undefined) => {
    if (!item || seen.has(item.id)) return;
    if (
      item.id === RAGNA_SWORD_ID ||
      item.id === RAGNA_TOKEN_ID ||
      item.id === TOJI_CURSED_SWORD_ID ||
      item.id === TOJI_HOODIE_ID ||
      item.id === GOJO_OUTFIT_ID ||
      item.id === GOJO_SWORD_ID ||
      item.id === ELEMENTAL_SWORD_ID ||
      item.id === MUZAN_TOKEN_ID ||
      item.id === MUZAN_TWIN_BLADES_ID ||
      item.id === COINS_BOOST_2X_10M_ID ||
      item.id === XP_BOOST_2X_10M_ID ||
      item.id === S_RANK_CHEST_RARE_ID ||
      item.id === WEAK_E_HOODIE_ID ||
      item.id === WEAK_E_SWORD_ID ||
      item.id === ROYAL_EXCLUSIVE_HOODIE_ID ||
      item.id === UPGRADE_TOKEN_ID ||
      item.id === LUCKY_BOX_K_ID ||
      item.id === LUCKY_BOX_SSS_ID ||
      CITADEL_EXCLUSIVE_F21_30_ITEM_IDS.has(item.id)
    ) {
      return;
    }
    seen.add(item.id);
    collected.push(item);
  };

  for (const item of Object.values(ITEM_CATALOG)) {
    register(item);
  }
  for (const ids of Object.values(SHOP_INVENTORIES)) {
    for (const id of ids) {
      register(ITEM_CATALOG[id]);
    }
  }

  return collected;
}

function coalesceInventoryDuplicates(items: GameItem[]): { items: GameItem[]; changed: boolean } {
  const ownedById = new Map<string, GameItem>();
  const result: GameItem[] = [];
  let changed = false;

  for (const item of items) {
    if (!item || typeof item.id !== 'string' || item.id.length === 0) continue;
    const isPassiveArtifact = Boolean(CITADEL_PASSIVE_ARTIFACT_SPECS[item.id]);
    const isStack = !isPassiveArtifact && isStackableResourceCategory(item.category);
    const existing = ownedById.get(item.id);
    if (!existing) {
      const copy: GameItem = {
        ...item,
        stats: { ...item.stats },
        specialAbility: item.specialAbility ? { ...item.specialAbility } : null,
        quantity: isStack
          ? Math.max(1, Math.min(9999, Math.floor(item.quantity ?? 1)))
          : 1,
      };
      ownedById.set(copy.id, copy);
      result.push(copy);
      continue;
    }

    changed = true;
    existing.upgradeLevel = Math.max(existing.upgradeLevel ?? 0, item.upgradeLevel ?? 0);
    existing.citadelEnhanceCount = Math.max(
      existing.citadelEnhanceCount ?? 0,
      item.citadelEnhanceCount ?? 0,
    );
    existing.citadelDamageBonusPct = Math.max(
      existing.citadelDamageBonusPct ?? 0,
      item.citadelDamageBonusPct ?? 0,
    );
    const bestMult = Math.max(existing.powerMultiplier ?? 1, item.powerMultiplier ?? 1);
    if (bestMult > 1) {
      existing.powerMultiplier = bestMult;
    }
    if (typeof item.stats?.damage === 'number' || typeof existing.stats.damage === 'number') {
      existing.stats.damage = Math.max(existing.stats.damage ?? 0, item.stats?.damage ?? 0);
    }
    if (typeof item.stats?.defense === 'number' || typeof existing.stats.defense === 'number') {
      existing.stats.defense = Math.max(existing.stats.defense ?? 0, item.stats?.defense ?? 0);
    }
    if (typeof item.stats?.defensePct === 'number' || typeof existing.stats.defensePct === 'number') {
      existing.stats.defensePct = Math.max(
        existing.stats.defensePct ?? 0,
        item.stats?.defensePct ?? 0,
      );
    }
    if (typeof item.stats?.bonusHp === 'number' || typeof existing.stats.bonusHp === 'number') {
      existing.stats.bonusHp = Math.max(existing.stats.bonusHp ?? 0, item.stats?.bonusHp ?? 0);
    }
    if (isStack) {
      existing.quantity = Math.min(
        9999,
        Math.max(1, Math.floor(existing.quantity ?? 1)) + Math.max(1, Math.floor(item.quantity ?? 1)),
      );
    } else {
      existing.quantity = 1;
    }
  }

  return { items: result, changed };
}

/**
 * Automatically grants every current and future game item & resource to the verified OWNER
 * without removing or overwriting any existing owned/upgraded equipment.
 */
export function syncOwnerCatalogInventory(existingInventory: GameItem[]): {
  inventory: GameItem[];
  addedItems: GameItem[];
  syncedIds: string[];
  changed: boolean;
} {
  const coalesced = coalesceInventoryDuplicates(existingInventory);
  const next = coalesced.items;
  const ownedById = new Map<string, GameItem>();
  for (const item of next) {
    ownedById.set(item.id, item);
  }

  const catalogItems = getAllCatalogItems();
  const addedItems: GameItem[] = [];
  let updatedStackQty = false;

  for (const template of catalogItems) {
    const existing = ownedById.get(template.id);
    if (existing) {
      if (isStackableResourceCategory(existing.category) && (existing.quantity ?? 1) < 10) {
        existing.quantity = 10;
        updatedStackQty = true;
      }
      continue;
    }
    if (next.length >= 250) break;
    const cloned = cloneCatalogItemForInventory(template);
    next.push(cloned);
    ownedById.set(cloned.id, cloned);
    addedItems.push(cloned);
  }

  const syncedIds = catalogItems
    .filter((item) => ownedById.has(item.id))
    .map((item) => item.id);

  return {
    inventory: next,
    addedItems,
    syncedIds,
    changed: coalesced.changed || addedItems.length > 0 || updatedStackQty,
  };
}

/**
 * Unlocks EVERY item in ITEM_CATALOG (all swords, hoodies, crowns, outfits, tokens, boosts, and consumables)
 * strictly in memory during Developer Test Mode without modifying saved player inventory on disk/cloud.
 */
export function syncDeveloperTestCatalogInventory(existingInventory: GameItem[]): {
  inventory: GameItem[];
  addedItems: GameItem[];
  syncedIds: string[];
  changed: boolean;
} {
  const coalesced = coalesceInventoryDuplicates(existingInventory);
  const next = coalesced.items;
  const ownedById = new Map<string, GameItem>();
  for (const item of next) {
    ownedById.set(item.id, item);
  }

  const allItems = Object.values(ITEM_CATALOG);
  const addedItems: GameItem[] = [];
  let updatedStackQty = false;

  for (const template of allItems) {
    if (!template || typeof template.id !== 'string' || !template.id) continue;
    const existing = ownedById.get(template.id);
    if (existing) {
      if (isStackableResourceCategory(existing.category) && (existing.quantity ?? 1) < 10) {
        existing.quantity = 10;
        updatedStackQty = true;
      }
      continue;
    }
    const cloned = cloneCatalogItemForInventory(template);
    next.push(cloned);
    ownedById.set(cloned.id, cloned);
    addedItems.push(cloned);
  }

  const syncedIds = allItems
    .filter((item) => item && ownedById.has(item.id))
    .map((item) => item.id);

  return {
    inventory: next,
    addedItems,
    syncedIds,
    changed: coalesced.changed || addedItems.length > 0 || updatedStackQty,
  };
}

/**
 * Dynamically collects every item currently available across all city shops
 * (food, hoodies, clothing, market, upgrade, and any future shop categories).
 */
export function getAllShopItems(): GameItem[] {
  const seen = new Set<string>();
  const collected: GameItem[] = [];

  for (const ids of Object.values(SHOP_INVENTORIES)) {
    for (const id of ids) {
      const item = ITEM_CATALOG[id];
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      collected.push(item);
    }
  }

  return collected;
}

/**
 * Automatically adds every item sold in city shops (current and future) into
 * the player's inventory while preserving existing items and upgrade levels.
 */
export function syncShopCatalogInventory(existingInventory: GameItem[]): {
  inventory: GameItem[];
  addedItems: GameItem[];
  syncedIds: string[];
  changed: boolean;
} {
  const coalesced = coalesceInventoryDuplicates(existingInventory);
  const next = coalesced.items;
  const ownedById = new Map<string, GameItem>();
  for (const item of next) {
    ownedById.set(item.id, item);
  }

  const shopItems = getAllShopItems();
  const addedItems: GameItem[] = [];
  let updatedStackQty = false;

  for (const template of shopItems) {
    if (
      (template.requiredLevel ?? 0) > 0 ||
      template.id === RINNEGAN_EYE_ID ||
      template.id === RAGNA_TOKEN_ID ||
      template.id === MUZAN_TOKEN_ID ||
      template.id === MUZAN_TWIN_BLADES_ID
    ) {
      continue;
    }
    const existing = ownedById.get(template.id);
    if (existing) {
      if (isStackableResourceCategory(existing.category) && (existing.quantity ?? 1) < 10) {
        existing.quantity = 10;
        updatedStackQty = true;
      }
      continue;
    }
    if (next.length >= 250) break;
    const cloned = cloneCatalogItemForInventory(template);
    next.push(cloned);
    ownedById.set(cloned.id, cloned);
    addedItems.push(cloned);
  }

  const syncedIds = shopItems
    .filter((item) => ownedById.has(item.id))
    .map((item) => item.id);

  return {
    inventory: next,
    addedItems,
    syncedIds,
    changed: coalesced.changed || addedItems.length > 0 || updatedStackQty,
  };
}

export interface UpgradePreviewResult {
  canUpgrade: boolean;
  level: number;
  maxLevel: number;
  cost: number;
  requiredShards?: number;
  requirementsLabelAr?: string;
  statLabelAr: string;
  currentStat: number;
  nextStat: number;
  bonusPerLevel: number;
  extraDeltas?: {
    bonusHp?: number;
    speedBonusPct?: number;
    swordDamagePct?: number;
    attackPowerPct?: number;
    defensePct?: number;
  };
  extraBonusesSummaryAr?: string[];
}

export function getUpgradePreview(item: GameItem): UpgradePreviewResult {
  if (item.id === VOID_DESTROYER_SWORD_ID) {
    const maxLevel = VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat =
      VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL[level] ?? VOID_DESTROYER_SWORD_BASE_DAMAGE;
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade
      ? VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL[level + 1]
      : currentStat;
    const req = canUpgrade ? VOID_DESTROYER_SWORD_UPGRADE_REQUIREMENTS[level] : null;
    const cost = req ? req.coins : 0;
    const requiredShards = req ? req.shards : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      requiredShards,
      requirementsLabelAr: canUpgrade
        ? `${cost.toLocaleString('en-US')} د.س + ${requiredShards} شظية ظل`
        : 'مكتمل (35,000 ضرر)',
      statLabelAr: 'ضرر الضربة الأساسي',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === ODO_SWORD_ID) {
    const maxLevel = ODO_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat = ODO_SWORD_DAMAGE_BY_LEVEL[level] ?? ODO_SWORD_BASE_DAMAGE;
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? ODO_SWORD_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const req = canUpgrade ? ODO_SWORD_UPGRADE_REQUIREMENTS[level] : null;
    const cost = req ? req.coins : 0;
    const requiredShards = req ? req.shards : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      requiredShards,
      requirementsLabelAr: canUpgrade
        ? `${cost.toLocaleString('en-US')} د.س + ${requiredShards} شظية ظل`
        : 'مكتمل (12,000 ضرر)',
      statLabelAr: 'ضرر الكومبو الأساسي',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === BROOKS_SWORD_ID) {
    const level = Math.max(0, Math.min(2, item.upgradeLevel ?? 0));
    const maxLevel = 2;
    const currentStat = BROOKS_SWORD_DAMAGE_BY_LEVEL[level] ?? BROOKS_SWORD_DAMAGE_BY_LEVEL[0];
    const nextStat =
      level < maxLevel
        ? BROOKS_SWORD_DAMAGE_BY_LEVEL[level + 1]
        : currentStat;
    const bonusPerLevel = nextStat - currentStat;
    const cost = level === 0 ? 2250 : level === 1 ? 3750 : 0;
    return {
      canUpgrade: level < maxLevel,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel,
    };
  }

  if (item.id === PRO_HOODIE_ID) {
    const level = Math.max(0, Math.min(2, item.upgradeLevel ?? 0));
    const maxLevel = 2;
    const baseDef =
      (PRO_HOODIE_ITEM.stats.defense ?? 18) +
      (level >= 1 ? 5 : 0) +
      (level >= 2 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.defenseDelta : 0);
    const currentStat = Math.max(baseDef, item.stats.defense ?? baseDef);
    const bonusPerLevel =
      level === 0 ? 5 : level === 1 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.defenseDelta : 0;
    const cost =
      level === 0 ? 143 : level === 1 ? PRO_HOODIE_SECOND_UPGRADE_CONFIG.cost : 0;
    const extraDeltas =
      level === 1
        ? {
            bonusHp: PRO_HOODIE_SECOND_UPGRADE_CONFIG.bonusHpDelta,
            speedBonusPct: PRO_HOODIE_SECOND_UPGRADE_CONFIG.speedBonusPctDelta,
            swordDamagePct: PRO_HOODIE_SECOND_UPGRADE_CONFIG.swordDamagePctDelta,
          }
        : undefined;
    const extraBonusesSummaryAr =
      level === 1
        ? [
            `+${PRO_HOODIE_SECOND_UPGRADE_CONFIG.bonusHpDelta.toLocaleString('en-US')} صحة إضافية`,
            `+${PRO_HOODIE_SECOND_UPGRADE_CONFIG.speedBonusPctDelta}% سرعة حركة`,
            `+${PRO_HOODIE_SECOND_UPGRADE_CONFIG.swordDamagePctDelta}% ضرر السيف`,
          ]
        : undefined;
    return {
      canUpgrade: level < maxLevel,
      level,
      maxLevel,
      cost,
      statLabelAr: 'الدفاع',
      currentStat,
      nextStat: currentStat + bonusPerLevel,
      bonusPerLevel,
      ...(extraDeltas ? { extraDeltas } : {}),
      ...(extraBonusesSummaryAr ? { extraBonusesSummaryAr } : {}),
    };
  }

  if (item.id === SASUKE_SWORD_ID) {
    const maxLevel = SASUKE_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat = SASUKE_SWORD_DAMAGE_BY_LEVEL[level] ?? SASUKE_SWORD_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? SASUKE_SWORD_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const cost = canUpgrade ? SASUKE_SWORD_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === CITADEL_ECLIPSE_SOVEREIGN_SWORD_ID) {
    const maxLevel = CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat =
      CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL[level] ??
      CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade
      ? CITADEL_ECLIPSE_SOVEREIGN_DAMAGE_BY_LEVEL[level + 1]
      : currentStat;
    const cost = canUpgrade ? CITADEL_ECLIPSE_SOVEREIGN_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === SASUKE_DEVELOPED_SWORD_ID) {
    const maxLevel = SASUKE_DEVELOPED_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat =
      SASUKE_DEVELOPED_SWORD_DAMAGE_BY_LEVEL[level] ??
      SASUKE_DEVELOPED_SWORD_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? SASUKE_DEVELOPED_SWORD_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const cost = canUpgrade ? SASUKE_DEVELOPED_SWORD_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === RAGNA_SWORD_ID) {
    const maxLevel = RAGNA_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat = RAGNA_SWORD_DAMAGE_BY_LEVEL[level] ?? RAGNA_SWORD_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? RAGNA_SWORD_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const cost = canUpgrade ? RAGNA_SWORD_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === TOJI_CURSED_SWORD_ID) {
    const maxLevel = TOJI_CURSED_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat =
      TOJI_CURSED_SWORD_DAMAGE_BY_LEVEL[level] ?? TOJI_CURSED_SWORD_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? TOJI_CURSED_SWORD_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const cost = canUpgrade ? TOJI_CURSED_SWORD_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === TOJI_HOODIE_ID) {
    const maxLevel = TOJI_HOODIE_DEFENSE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const baseDef = TOJI_HOODIE_DEFENSE_BY_LEVEL[level] ?? TOJI_HOODIE_DEFENSE_BY_LEVEL[0];
    const extraDef = Math.max(0, (item.stats?.defense ?? baseDef) - baseDef);
    const currentStat = baseDef + extraDef;
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade
      ? TOJI_HOODIE_DEFENSE_BY_LEVEL[level + 1] + extraDef
      : currentStat;
    const cost = canUpgrade ? TOJI_HOODIE_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'الدفاع',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === GOJO_OUTFIT_ID) {
    const maxLevel = GOJO_OUTFIT_DEFENSE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const baseDef = GOJO_OUTFIT_DEFENSE_BY_LEVEL[level] ?? GOJO_OUTFIT_DEFENSE_BY_LEVEL[0];
    const extraDef = Math.max(0, (item.stats?.defense ?? baseDef) - baseDef);
    const currentStat = baseDef + extraDef;
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade
      ? GOJO_OUTFIT_DEFENSE_BY_LEVEL[level + 1] + extraDef
      : currentStat;
    const cost = canUpgrade ? GOJO_OUTFIT_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'الدفاع',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === GOJO_SWORD_ID) {
    const maxLevel = GOJO_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat = GOJO_SWORD_DAMAGE_BY_LEVEL[level] ?? GOJO_SWORD_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? GOJO_SWORD_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const cost = canUpgrade ? GOJO_SWORD_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === ELEMENTAL_SWORD_ID) {
    const maxLevel = ELEMENTAL_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat =
      ELEMENTAL_SWORD_DAMAGE_BY_LEVEL[level] ?? ELEMENTAL_SWORD_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? ELEMENTAL_SWORD_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const cost = canUpgrade ? ELEMENTAL_SWORD_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === MUZAN_TWIN_BLADES_ID) {
    const maxLevel = MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat =
      MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL[level] ?? MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? MUZAN_TWIN_BLADES_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const cost = canUpgrade ? MUZAN_TWIN_BLADES_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === TOTSUKA_SWORD_ID) {
    const maxLevel = TOTSUKA_SWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat =
      TOTSUKA_SWORD_DAMAGE_BY_LEVEL[level] ?? TOTSUKA_SWORD_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? TOTSUKA_SWORD_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const cost = canUpgrade ? TOTSUKA_SWORD_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === CITADEL_SSS_SOVEREIGN_SWORD_ID) {
    const maxLevel = CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat =
      CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL[level] ?? CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? CITADEL_SSS_SOVEREIGN_DAMAGE_BY_LEVEL[level + 1] : currentStat;
    const cost = canUpgrade ? CITADEL_SSS_SOVEREIGN_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  if (item.id === CITADEL_FOUNDING_GREATSWORD_ID) {
    const maxLevel = CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat =
      CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL[level] ??
      CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade
      ? CITADEL_FOUNDING_GREATSWORD_DAMAGE_BY_LEVEL[level + 1]
      : currentStat;
    const cost = canUpgrade ? CITADEL_FOUNDING_GREATSWORD_UPGRADE_COSTS[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  const fixedSwordCurve = FIXED_SWORD_UPGRADE_CURVES[item.id];
  if (fixedSwordCurve) {
    const maxLevel = fixedSwordCurve.damageByLevel.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat = fixedSwordCurve.damageByLevel[level] ?? fixedSwordCurve.damageByLevel[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? fixedSwordCurve.damageByLevel[level + 1] : currentStat;
    const cost = canUpgrade ? fixedSwordCurve.upgradeCoinCosts[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  const fixedHoodieCurve = FIXED_HOODIE_UPGRADE_CURVES[item.id];
  if (fixedHoodieCurve) {
    const maxLevel = fixedHoodieCurve.defenseByLevel.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const baseDef = fixedHoodieCurve.defenseByLevel[level] ?? fixedHoodieCurve.defenseByLevel[0];
    const extraDef = Math.max(0, (item.stats?.defense ?? baseDef) - baseDef);
    const currentStat = baseDef + extraDef;
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade
      ? fixedHoodieCurve.defenseByLevel[level + 1] + extraDef
      : currentStat;
    const cost = canUpgrade ? fixedHoodieCurve.upgradeCoinCosts[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'الدفاع',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  const gatedSpec = LEVEL_GATED_SWORD_SPECS[item.id];
  if (gatedSpec) {
    const maxLevel = gatedSpec.damageByLevel.length - 1;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const currentStat = gatedSpec.damageByLevel[level] ?? gatedSpec.damageByLevel[0];
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? gatedSpec.damageByLevel[level + 1] : currentStat;
    const cost = canUpgrade ? gatedSpec.upgradeCoinCosts[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  const gatedHoodieSpec = LEVEL_GATED_HOODIE_SPECS[item.id];
  if (gatedHoodieSpec) {
    const maxLevel = gatedHoodieSpec.upgradeCoinCosts.length;
    const level = Math.max(0, Math.min(maxLevel, Math.floor(item.upgradeLevel ?? 0)));
    const baseDef = gatedHoodieSpec.baseDefense + level * gatedHoodieSpec.defensePerLevel;
    const extraDef = Math.max(0, (item.stats?.defense ?? baseDef) - baseDef);
    const currentStat = baseDef + extraDef;
    const canUpgrade = level < maxLevel;
    const nextStat = canUpgrade ? currentStat + gatedHoodieSpec.defensePerLevel : currentStat;
    const cost = canUpgrade ? gatedHoodieSpec.upgradeCoinCosts[level] : 0;
    return {
      canUpgrade,
      level,
      maxLevel,
      cost,
      statLabelAr: 'الدفاع',
      currentStat,
      nextStat,
      bonusPerLevel: nextStat - currentStat,
    };
  }

  const level = item.upgradeLevel ?? 0;
  const maxLevel = item.maxUpgradeLevel ?? 5;
  if (item.category === 'sword') {
    const current = item.stats.damage ?? 8;
    const bonus = Math.max(
      3,
      Math.round(current * (item.rarity === 'Legendary' ? 0.22 : item.rarity === 'Epic' ? 0.2 : item.rarity === 'Rare' ? 0.18 : 0.15)),
    );
    const cost = Math.round((item.rarity === 'Legendary' ? 165 : item.rarity === 'Epic' ? 128 : item.rarity === 'Rare' ? 90 : 60) * (1 + level * 0.55));
    return {
      canUpgrade: level < maxLevel,
      level,
      maxLevel,
      cost,
      statLabelAr: 'قوة الضرر',
      currentStat: current,
      nextStat: level < maxLevel ? current + bonus : current,
      bonusPerLevel: level < maxLevel ? bonus : 0,
    };
  }
  const current = item.stats.defense ?? 2;
  const bonus = item.rarity === 'Legendary' ? 5 : item.rarity === 'Epic' ? 4 : item.rarity === 'Rare' ? 3 : 2;
  const cost = Math.round((item.rarity === 'Legendary' ? 143 : item.rarity === 'Epic' ? 113 : item.rarity === 'Rare' ? 78 : 53) * (1 + level * 0.5));
  return {
    canUpgrade: level < maxLevel,
    level,
    maxLevel,
    cost,
    statLabelAr: 'الدفاع',
    currentStat: current,
    nextStat: level < maxLevel ? current + bonus : current,
    bonusPerLevel: level < maxLevel ? bonus : 0,
  };
}

export interface EquipmentMaterialSet {
  hoodieFabric: THREE.MeshStandardMaterial;
  hoodieRib: THREE.MeshStandardMaterial;
  hoodieCord: THREE.MeshStandardMaterial;
  aleppoHoodieFabric: THREE.MeshStandardMaterial;
  aleppoHoodieRib: THREE.MeshStandardMaterial;
  damascusRoyalHoodieFabric: THREE.MeshStandardMaterial;
  damascusRoyalHoodieRib: THREE.MeshStandardMaterial;
  citadelWardenHoodieFabric: THREE.MeshStandardMaterial;
  citadelWardenHoodieRib: THREE.MeshStandardMaterial;
  guardianHoodieFabric: THREE.MeshStandardMaterial;
  guardianHoodieRib: THREE.MeshStandardMaterial;
  guardianHoodieSilver: THREE.MeshStandardMaterial;
  guardianHoodieCyanGlow: THREE.MeshStandardMaterial;
  guardianHunterFabric: THREE.MeshStandardMaterial;
  guardianHunterRib: THREE.MeshStandardMaterial;
  guardianHunterBlueTrim: THREE.MeshStandardMaterial;
  guardianSlayerBladeBlack: THREE.MeshStandardMaterial;
  guardianSlayerSilverEdge: THREE.MeshStandardMaterial;
  guardianSlayerBlueGlow: THREE.MeshStandardMaterial;
  brooksBladeObsidian: THREE.MeshStandardMaterial;
  brooksFireCore: THREE.MeshStandardMaterial;
  brooksFlameOuter: THREE.MeshStandardMaterial;
  brooksGuardCrimson: THREE.MeshStandardMaterial;
  warBossIronMat: THREE.MeshStandardMaterial;
  warBossLavaGlow: THREE.MeshStandardMaterial;
  warBossCrimsonGlow: THREE.MeshStandardMaterial;
  warBossVioletGlow: THREE.MeshStandardMaterial;
  proHoodieFabric: THREE.MeshStandardMaterial;
  proHoodieRib: THREE.MeshStandardMaterial;
  proHoodieFlameTrim: THREE.MeshStandardMaterial;
  proHoodieGoldTrim: THREE.MeshStandardMaterial;
  darknessBladeObsidian: THREE.MeshStandardMaterial;
  darknessFlameRed: THREE.MeshStandardMaterial;
  darknessFlamePurple: THREE.MeshStandardMaterial;
  darknessHoodieFabric: THREE.MeshStandardMaterial;
  darknessHoodieRib: THREE.MeshStandardMaterial;
  darknessHoodiePurpleTrim: THREE.MeshStandardMaterial;
  bladeSteel: THREE.MeshStandardMaterial;
  damascusBladeSteel: THREE.MeshStandardMaterial;
  citadelBladeGold: THREE.MeshStandardMaterial;
  guardianBladeSilver: THREE.MeshStandardMaterial;
  sasukeBladeSteel: THREE.MeshStandardMaterial;
  sasukeObsidianMat: THREE.MeshStandardMaterial;
  sasukeChidoriGlow: THREE.MeshStandardMaterial;
  katanaEdgeSteel: THREE.MeshStandardMaterial;
  infinityCyanGlow: THREE.MeshStandardMaterial;
  dimensionRiftCyan: THREE.MeshStandardMaterial;
  dimensionRiftMagenta: THREE.MeshStandardMaterial;
  ironChainSteel: THREE.MeshStandardMaterial;
  katanaHoodieFabric: THREE.MeshStandardMaterial;
  katanaHoodieRib: THREE.MeshStandardMaterial;
  shadowHoodieFabric: THREE.MeshStandardMaterial;
  shadowHoodieRib: THREE.MeshStandardMaterial;
  darknessGatedHoodieFabric: THREE.MeshStandardMaterial;
  darknessGatedHoodieRib: THREE.MeshStandardMaterial;
  infinityHoodieFabric: THREE.MeshStandardMaterial;
  infinityHoodieRib: THREE.MeshStandardMaterial;
  ironChainHoodieFabric: THREE.MeshStandardMaterial;
  ironChainHoodieRib: THREE.MeshStandardMaterial;
  dimensionHoodieFabric: THREE.MeshStandardMaterial;
  dimensionHoodieRib: THREE.MeshStandardMaterial;
  tojiHoodieFabric: THREE.MeshStandardMaterial;
  tojiHoodieRib: THREE.MeshStandardMaterial;
  gojoOutfitFabric: THREE.MeshStandardMaterial;
  gojoOutfitRib: THREE.MeshStandardMaterial;
  tojiSpearSteel: THREE.MeshStandardMaterial;
  tojiSpearSlotGlow: THREE.MeshStandardMaterial;
  elementalBladeSteel: THREE.MeshStandardMaterial;
  elementalWaterGlow: THREE.MeshStandardMaterial;
  elementalThunderGlow: THREE.MeshStandardMaterial;
  muzanObsidianSteel: THREE.MeshStandardMaterial;
  muzanCrimsonBladeGlow: THREE.MeshStandardMaterial;
  totsukaGourdGold: THREE.MeshStandardMaterial;
  totsukaFlameBlade: THREE.MeshStandardMaterial;
  totsukaFlameCore: THREE.MeshStandardMaterial;
  weakEHoodieFabric: THREE.MeshStandardMaterial;
  weakEHoodieRib: THREE.MeshStandardMaterial;
  royalExclusiveHoodieFabric: THREE.MeshStandardMaterial;
  royalExclusiveHoodieRib: THREE.MeshStandardMaterial;
  royalExclusiveGoldTrim: THREE.MeshStandardMaterial;
  guardSteel: THREE.MeshStandardMaterial;
  guardBrass: THREE.MeshStandardMaterial;
  gripLeather: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createBlackFleeceTextures(anisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  fleeceNormalMap: THREE.CanvasTexture;
  steelNormalMap: THREE.CanvasTexture;
  steelRoughnessMap: THREE.CanvasTexture;
  leatherNormalMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#1d1e21';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  let seed = 7109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 14; i++) {
    const y = rand() * size;
    const h = 14 + rand() * 24;
    const g = cCtx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(0, y, size, h);
  }

  const cImg = cCtx.getImageData(0, 0, size, size);
  const bImg = bCtx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const knit = ((x + y) % 3 === 0 ? 5 : -3) + (rand() - 0.5) * 8;
      cImg.data[idx] = Math.max(12, Math.min(60, cImg.data[idx] + knit));
      cImg.data[idx + 1] = Math.max(12, Math.min(60, cImg.data[idx + 1] + knit));
      cImg.data[idx + 2] = Math.max(14, Math.min(66, cImg.data[idx + 2] + knit + 1));

      const bv = Math.max(0, Math.min(255, 128 + knit * 4));
      bImg.data[idx] = bv;
      bImg.data[idx + 1] = bv;
      bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const heightToNormalTex = (
    srcData: Uint8ClampedArray,
    w: number,
    h: number,
    strength: number,
    rx: number,
    ry: number,
  ): THREE.CanvasTexture => {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const oCtx = outCanvas.getContext('2d')!;
    const outImg = oCtx.createImageData(w, h);
    const dst = outImg.data;
    const at = (px: number, py: number) =>
      srcData[((((py % h) + h) % h) * w + (((px % w) + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tl = at(x - 1, y - 1);
        const t = at(x, y - 1);
        const tr = at(x + 1, y - 1);
        const l = at(x - 1, y);
        const r = at(x + 1, y);
        const bl = at(x - 1, y + 1);
        const b = at(x, y + 1);
        const br = at(x + 1, y + 1);
        const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
        const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
        let nx = -dx * strength;
        let ny = -dy * strength;
        let nz = 1;
        const inv = 1 / Math.hypot(nx, ny, nz);
        nx *= inv;
        ny *= inv;
        nz *= inv;
        const idx = (y * w + x) * 4;
        dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        dst[idx + 3] = 255;
      }
    }
    oCtx.putImageData(outImg, 0, 0);
    const t = new THREE.CanvasTexture(outCanvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = Math.min(8, Math.max(1, anisotropy));
    t.needsUpdate = true;
    return t;
  };

  // Damascus folded-steel height & roughness map (128x128)
  const sSize = 128;
  const sCanvas = document.createElement('canvas');
  sCanvas.width = sSize;
  sCanvas.height = sSize;
  const sCtx = sCanvas.getContext('2d')!;
  const sImg = sCtx.createImageData(sSize, sSize);
  const rCanvas = document.createElement('canvas');
  rCanvas.width = sSize;
  rCanvas.height = sSize;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(sSize, sSize);
  for (let y = 0; y < sSize; y++) {
    for (let x = 0; x < sSize; x++) {
      const wave =
        Math.sin(x * 0.24 + Math.sin(y * 0.14) * 2.2) * 0.5 +
        Math.cos(y * 0.35 - Math.sin(x * 0.11) * 1.6) * 0.35;
      const brush = (rand() - 0.5) * 0.28;
      const idx = (y * sSize + x) * 4;
      const hVal = Math.max(0, Math.min(255, Math.round(128 + (wave * 26 + brush * 30))));
      sImg.data[idx] = hVal;
      sImg.data[idx + 1] = hVal;
      sImg.data[idx + 2] = hVal;
      sImg.data[idx + 3] = 255;

      // Etched bands vary slightly between 0.13 (mirror-honed steel) and 0.34 (acid-etched ripple)
      const rough = Math.max(28, Math.min(92, Math.round(52 - wave * 18 + brush * 16)));
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  sCtx.putImageData(sImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Pebble leather height map (128x128)
  const lCanvas = document.createElement('canvas');
  lCanvas.width = sSize;
  lCanvas.height = sSize;
  const lCtx = lCanvas.getContext('2d')!;
  lCtx.fillStyle = '#505050';
  lCtx.fillRect(0, 0, sSize, sSize);
  for (let i = 0; i < 240; i++) {
    const px = rand() * sSize;
    const py = rand() * sSize;
    const pr = 2 + rand() * 3.5;
    const pv = Math.round(145 + rand() * 75);
    lCtx.fillStyle = `rgb(${pv},${pv},${pv})`;
    lCtx.beginPath();
    lCtx.arc(px, py, pr, 0, Math.PI * 2);
    lCtx.fill();
  }
  const lImg = lCtx.getImageData(0, 0, sSize, sSize);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(2, 2);
  colorMap.anisotropy = Math.min(8, Math.max(1, anisotropy));
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = Math.min(8, Math.max(1, anisotropy));
  bumpMap.needsUpdate = true;

  const fleeceNormalMap = heightToNormalTex(bImg.data, size, size, 1.4, 3, 3);
  const steelNormalMap = heightToNormalTex(sImg.data, sSize, sSize, 1.3, 2, 2);
  const leatherNormalMap = heightToNormalTex(lImg.data, sSize, sSize, 2.0, 2, 2);

  const steelRoughnessMap = new THREE.CanvasTexture(rCanvas);
  steelRoughnessMap.wrapS = THREE.RepeatWrapping;
  steelRoughnessMap.wrapT = THREE.RepeatWrapping;
  steelRoughnessMap.repeat.set(2, 2);
  steelRoughnessMap.anisotropy = Math.min(8, Math.max(1, anisotropy));
  steelRoughnessMap.needsUpdate = true;

  return { colorMap, bumpMap, fleeceNormalMap, steelNormalMap, steelRoughnessMap, leatherNormalMap };
}

export function createEquipmentMaterials(maxAnisotropy: number): EquipmentMaterialSet {
  const {
    colorMap,
    bumpMap,
    fleeceNormalMap,
    steelNormalMap,
    steelRoughnessMap,
    leatherNormalMap,
  } = createBlackFleeceTextures(maxAnisotropy);

  const hoodieFabric = new THREE.MeshPhysicalMaterial({
    map: colorMap,
    bumpMap,
    bumpScale: 0.014,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color(0x52565e),
  });

  const hoodieRib = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    bumpMap,
    bumpScale: 0.025,
    roughness: 0.94,
    metalness: 0.0,
  });

  const aleppoHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x2d3c34,
    bumpMap,
    bumpScale: 0.015,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.86,
    metalness: 0.02,
    sheen: 0.4,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0x4b6356),
  });

  const aleppoHoodieRib = new THREE.MeshStandardMaterial({
    color: 0x1a241f,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.9,
    metalness: 0.0,
  });

  const damascusRoyalHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x61262c,
    bumpMap,
    bumpScale: 0.015,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.82,
    metalness: 0.05,
    sheen: 0.48,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xa64652),
  });

  const damascusRoyalHoodieRib = new THREE.MeshStandardMaterial({
    color: 0xb68b44,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.25, 0.25),
    roughness: 0.52,
    metalness: 0.42,
    envMapIntensity: 1.25,
  });

  const citadelWardenHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x2a3342,
    bumpMap,
    bumpScale: 0.016,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.76,
    metalness: 0.16,
    sheen: 0.38,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(0x526480),
  });

  const citadelWardenHoodieRib = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.3,
    metalness: 0.78,
    envMapIntensity: 1.45,
  });

  const guardianHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x101319,
    map: colorMap,
    bumpMap,
    bumpScale: 0.018,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughness: 0.78,
    metalness: 0.14,
    sheen: 0.44,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x3a485e),
  });

  const guardianHoodieRib = new THREE.MeshStandardMaterial({
    color: 0x0b0d12,
    bumpMap,
    bumpScale: 0.02,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.84,
    metalness: 0.14,
  });

  const guardianHoodieSilver = new THREE.MeshStandardMaterial({
    color: 0xa5b4c7,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughnessMap: steelRoughnessMap,
    roughness: 0.8,
    metalness: 0.9,
    envMapIntensity: 1.65,
  });

  const guardianHoodieCyanGlow = new THREE.MeshStandardMaterial({
    color: 0x4de8ff,
    emissive: new THREE.Color(0x1bdcff),
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.1,
    toneMapped: false,
  });

  const guardianHunterFabric = new THREE.MeshPhysicalMaterial({
    color: 0x0e1118,
    map: colorMap,
    bumpMap,
    bumpScale: 0.018,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughness: 0.76,
    metalness: 0.16,
    sheen: 0.44,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x364a6b),
  });

  const guardianHunterRib = new THREE.MeshStandardMaterial({
    color: 0x090b10,
    bumpMap,
    bumpScale: 0.02,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.82,
    metalness: 0.15,
  });

  const guardianHunterBlueTrim = new THREE.MeshStandardMaterial({
    color: 0x45b3ff,
    emissive: new THREE.Color(0x1b8cff),
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.15,
    toneMapped: false,
  });

  const guardianSlayerBladeBlack = new THREE.MeshPhysicalMaterial({
    color: 0x101520,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: steelRoughnessMap,
    roughness: 0.85,
    metalness: 0.92,
    clearcoat: 0.45,
    clearcoatRoughness: 0.14,
    emissive: new THREE.Color(0x0d3f8f),
    emissiveIntensity: 0.55,
    envMapIntensity: 1.75,
  });

  const guardianSlayerSilverEdge = new THREE.MeshPhysicalMaterial({
    color: 0xd0dceb,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: steelRoughnessMap,
    roughness: 0.72,
    metalness: 0.96,
    clearcoat: 0.5,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.9,
  });

  const guardianSlayerBlueGlow = new THREE.MeshStandardMaterial({
    color: 0x62ceff,
    emissive: new THREE.Color(0x1f9bff),
    emissiveIntensity: 1.45,
    roughness: 0.16,
    metalness: 0.12,
    toneMapped: false,
  });

  const brooksBladeObsidian = new THREE.MeshPhysicalMaterial({
    color: 0x1e1312,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: steelRoughnessMap,
    roughness: 0.82,
    metalness: 0.9,
    clearcoat: 0.45,
    clearcoatRoughness: 0.15,
    emissive: new THREE.Color(0x7a1a05),
    emissiveIntensity: 0.72,
    envMapIntensity: 1.8,
  });

  const brooksFireCore = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: new THREE.Color(0xff5a0a),
    emissiveIntensity: 2.0,
    roughness: 0.14,
    metalness: 0.08,
    toneMapped: false,
  });

  const brooksFlameOuter = new THREE.MeshStandardMaterial({
    color: 0xff4500,
    emissive: new THREE.Color(0xff2e00),
    emissiveIntensity: 1.75,
    transparent: true,
    opacity: 0.82,
    roughness: 0.25,
    metalness: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });

  const brooksGuardCrimson = new THREE.MeshStandardMaterial({
    color: 0xb8411f,
    emissive: new THREE.Color(0x521204),
    emissiveIntensity: 0.45,
    roughness: 0.26,
    metalness: 0.88,
    envMapIntensity: 1.65,
  });

  const proHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x161214,
    map: colorMap,
    bumpMap,
    bumpScale: 0.018,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughness: 0.76,
    metalness: 0.16,
    sheen: 0.44,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x523228),
  });

  const proHoodieRib = new THREE.MeshStandardMaterial({
    color: 0x2c140e,
    bumpMap,
    bumpScale: 0.02,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.82,
    metalness: 0.12,
  });

  const proHoodieFlameTrim = new THREE.MeshStandardMaterial({
    color: 0xff7b29,
    emissive: new THREE.Color(0xff4208),
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.12,
    toneMapped: false,
  });

  const proHoodieGoldTrim = new THREE.MeshStandardMaterial({
    color: 0xffbe55,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.2,
    metalness: 0.92,
    envMapIntensity: 1.75,
  });

  const darknessBladeObsidian = new THREE.MeshPhysicalMaterial({
    color: 0x09080d,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughnessMap: steelRoughnessMap,
    roughness: 0.75,
    metalness: 0.94,
    clearcoat: 0.55,
    clearcoatRoughness: 0.1,
    emissive: new THREE.Color(0x3a0728),
    emissiveIntensity: 0.72,
    envMapIntensity: 1.9,
  });

  const darknessFlameRed = new THREE.MeshStandardMaterial({
    color: 0xff2b48,
    emissive: new THREE.Color(0xff1434),
    emissiveIntensity: 2.1,
    transparent: true,
    opacity: 0.88,
    roughness: 0.16,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });

  const darknessFlamePurple = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: new THREE.Color(0x9333ea),
    emissiveIntensity: 2.0,
    transparent: true,
    opacity: 0.86,
    roughness: 0.18,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });

  const darknessHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x0b0812,
    map: colorMap,
    bumpMap,
    bumpScale: 0.018,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughness: 0.74,
    metalness: 0.2,
    sheen: 0.46,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0x4c1d95),
    emissive: new THREE.Color(0x1f0a36),
    emissiveIntensity: 0.35,
  });

  const darknessHoodieRib = new THREE.MeshStandardMaterial({
    color: 0x160922,
    bumpMap,
    bumpScale: 0.02,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.8,
    metalness: 0.16,
  });

  const darknessHoodiePurpleTrim = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: new THREE.Color(0xa855f7),
    emissiveIntensity: 1.65,
    roughness: 0.18,
    metalness: 0.2,
    toneMapped: false,
  });

  const hoodieCord = new THREE.MeshStandardMaterial({
    color: 0xd4cbbd,
    roughness: 0.82,
    metalness: 0.02,
  });

  const bladeSteel = new THREE.MeshStandardMaterial({
    color: 0xc9ced4,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: steelRoughnessMap,
    roughness: 0.9,
    metalness: 0.92,
    envMapIntensity: 1.55,
  });

  const damascusBladeSteel = new THREE.MeshPhysicalMaterial({
    color: 0x9cd2df,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: steelRoughnessMap,
    roughness: 0.78,
    metalness: 0.95,
    clearcoat: 0.45,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.85,
  });

  const citadelBladeGold = new THREE.MeshPhysicalMaterial({
    color: 0xf2d18c,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughnessMap: steelRoughnessMap,
    roughness: 0.76,
    metalness: 0.94,
    clearcoat: 0.4,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.85,
  });

  const guardianBladeSilver = new THREE.MeshStandardMaterial({
    color: 0x455366,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: steelRoughnessMap,
    roughness: 0.78,
    metalness: 0.95,
    emissive: new THREE.Color(0x0b3a4a),
    emissiveIntensity: 0.45,
    envMapIntensity: 1.85,
  });

  const sasukeBladeSteel = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.26, 0.26),
    roughnessMap: steelRoughnessMap,
    roughness: 0.72,
    metalness: 0.96,
    emissive: new THREE.Color(0x0a2540),
    emissiveIntensity: 0.25,
    envMapIntensity: 1.9,
  });

  const sasukeObsidianMat = new THREE.MeshStandardMaterial({
    color: 0x15171d,
    normalMap: leatherNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.46,
    metalness: 0.38,
    envMapIntensity: 1.25,
  });

  const sasukeChidoriGlow = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 1.85,
    roughness: 0.15,
    metalness: 0.1,
    toneMapped: false,
  });

  const katanaEdgeSteel = new THREE.MeshPhysicalMaterial({
    color: 0xe6edf6,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: steelRoughnessMap,
    roughness: 0.68,
    metalness: 0.97,
    clearcoat: 0.55,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.95,
  });

  const infinityCyanGlow = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: new THREE.Color(0x06b6d4),
    emissiveIntensity: 2.05,
    roughness: 0.14,
    metalness: 0.18,
    toneMapped: false,
  });

  const dimensionRiftCyan = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: new THREE.Color(0x0891b2),
    emissiveIntensity: 2.25,
    roughness: 0.12,
    metalness: 0.15,
    toneMapped: false,
  });

  const dimensionRiftMagenta = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: new THREE.Color(0xd946ef),
    emissiveIntensity: 2.2,
    roughness: 0.12,
    metalness: 0.15,
    toneMapped: false,
  });

  const ironChainSteel = new THREE.MeshStandardMaterial({
    color: 0x3b4250,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: steelRoughnessMap,
    roughness: 1.0,
    metalness: 0.9,
    envMapIntensity: 1.55,
  });

  const guardSteel = new THREE.MeshStandardMaterial({
    color: 0x676b70,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.38,
    metalness: 0.86,
    envMapIntensity: 1.35,
  });

  const guardBrass = new THREE.MeshStandardMaterial({
    color: 0xd4a348,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.55,
  });

  const gripLeather = new THREE.MeshStandardMaterial({
    color: 0x3b271c,
    normalMap: leatherNormalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.68,
    metalness: 0.05,
    envMapIntensity: 0.95,
  });

  const warBossIronMat = new THREE.MeshStandardMaterial({
    color: 0x16171c,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: steelRoughnessMap,
    roughness: 0.95,
    metalness: 0.88,
    envMapIntensity: 1.45,
  });
  const warBossLavaGlow = new THREE.MeshStandardMaterial({
    color: 0xff6a1a,
    emissive: new THREE.Color(0xff4200),
    emissiveIntensity: 1.75,
    roughness: 0.25,
    toneMapped: false,
  });
  const warBossCrimsonGlow = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: new THREE.Color(0xdc2626),
    emissiveIntensity: 1.75,
    roughness: 0.22,
    toneMapped: false,
  });
  const warBossVioletGlow = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: new THREE.Color(0x9333ea),
    emissiveIntensity: 1.9,
    roughness: 0.2,
    toneMapped: false,
  });

  const katanaHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x162231,
    map: colorMap,
    bumpMap,
    bumpScale: 0.016,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.76,
    metalness: 0.16,
    sheen: 0.42,
    sheenRoughness: 0.74,
    sheenColor: new THREE.Color(0x3b597d),
  });
  const katanaHoodieRib = new THREE.MeshStandardMaterial({
    color: 0xd4a348,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.25, 0.25),
    roughness: 0.34,
    metalness: 0.74,
    envMapIntensity: 1.45,
  });

  const shadowHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x171024,
    map: colorMap,
    bumpMap,
    bumpScale: 0.018,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.76,
    metalness: 0.16,
    sheen: 0.45,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x6b21a8),
    emissive: new THREE.Color(0x280d4a),
    emissiveIntensity: 0.25,
  });
  const shadowHoodieRib = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: new THREE.Color(0x7e22ce),
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.28,
  });

  const darknessGatedHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x130a0f,
    map: colorMap,
    bumpMap,
    bumpScale: 0.018,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.74,
    metalness: 0.18,
    sheen: 0.44,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x881337),
    emissive: new THREE.Color(0x3b0714),
    emissiveIntensity: 0.3,
  });
  const darknessGatedHoodieRib = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: new THREE.Color(0xbe123c),
    emissiveIntensity: 1.0,
    roughness: 0.24,
    metalness: 0.22,
  });

  const infinityHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x0c2130,
    map: colorMap,
    bumpMap,
    bumpScale: 0.016,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.68,
    metalness: 0.24,
    sheen: 0.44,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0x0e7490),
    emissive: new THREE.Color(0x064e63),
    emissiveIntensity: 0.35,
  });
  const infinityHoodieRib = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: new THREE.Color(0x06b6d4),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.2,
    toneMapped: false,
  });

  const ironChainHoodieFabric = new THREE.MeshStandardMaterial({
    color: 0x252b36,
    map: colorMap,
    bumpMap,
    bumpScale: 0.02,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: steelRoughnessMap,
    roughness: 0.9,
    metalness: 0.58,
    envMapIntensity: 1.35,
  });
  const ironChainHoodieRib = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.24,
    metalness: 0.88,
    envMapIntensity: 1.55,
  });

  const dimensionHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x100b26,
    map: colorMap,
    bumpMap,
    bumpScale: 0.018,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.68,
    metalness: 0.25,
    sheen: 0.48,
    sheenRoughness: 0.66,
    sheenColor: new THREE.Color(0x9d174d),
    emissive: new THREE.Color(0x2a0f4d),
    emissiveIntensity: 0.42,
  });
  const dimensionHoodieRib = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.22,
    toneMapped: false,
  });

  const tojiHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x0f1117,
    map: colorMap,
    bumpMap,
    bumpScale: 0.016,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.72,
    metalness: 0.16,
    sheen: 0.38,
    sheenRoughness: 0.74,
    sheenColor: new THREE.Color(0x3f2234),
    emissive: new THREE.Color(0x1f070c),
    emissiveIntensity: 0.25,
  });
  const tojiHoodieRib = new THREE.MeshStandardMaterial({
    color: 0x2a1426,
    emissive: new THREE.Color(0xe11d48),
    emissiveIntensity: 0.65,
    roughness: 0.32,
    metalness: 0.32,
  });
  const gojoOutfitFabric = new THREE.MeshPhysicalMaterial({
    color: 0x14161b,
    map: colorMap,
    bumpMap,
    bumpScale: 0.015,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.6,
    metalness: 0.14,
    sheen: 0.4,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0x2b4569),
    emissive: new THREE.Color(0x0c1b33),
    emissiveIntensity: 0.25,
  });
  const gojoOutfitRib = new THREE.MeshStandardMaterial({
    color: 0xd0d6df,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.52,
    roughness: 0.4,
    metalness: 0.2,
  });
  const tojiSpearSteel = new THREE.MeshPhysicalMaterial({
    color: 0xc2cddb,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: steelRoughnessMap,
    roughness: 0.72,
    metalness: 0.96,
    clearcoat: 0.45,
    clearcoatRoughness: 0.1,
    emissive: new THREE.Color(0x0c2438),
    emissiveIntensity: 0.32,
    envMapIntensity: 1.9,
  });
  const tojiSpearSlotGlow = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 1.95,
    roughness: 0.14,
    metalness: 0.15,
    toneMapped: false,
  });

  const elementalBladeSteel = new THREE.MeshPhysicalMaterial({
    color: 0x16293d,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: steelRoughnessMap,
    roughness: 0.78,
    metalness: 0.92,
    clearcoat: 0.45,
    clearcoatRoughness: 0.12,
    emissive: new THREE.Color(0x0b3b54),
    emissiveIntensity: 0.42,
    envMapIntensity: 1.85,
  });

  const elementalWaterGlow = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 2.05,
    roughness: 0.14,
    metalness: 0.15,
    toneMapped: false,
  });

  const elementalThunderGlow = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: new THREE.Color(0xfacc15),
    emissiveIntensity: 2.2,
    roughness: 0.12,
    metalness: 0.12,
    toneMapped: false,
  });

  const muzanObsidianSteel = new THREE.MeshPhysicalMaterial({
    color: 0x160a10,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: steelRoughnessMap,
    roughness: 0.76,
    metalness: 0.94,
    clearcoat: 0.5,
    clearcoatRoughness: 0.1,
    emissive: new THREE.Color(0x3b0714),
    emissiveIntensity: 0.45,
    envMapIntensity: 1.9,
  });

  const muzanCrimsonBladeGlow = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: new THREE.Color(0xe11d48),
    emissiveIntensity: 2.3,
    roughness: 0.14,
    metalness: 0.15,
    toneMapped: false,
  });

  const totsukaGourdGold = new THREE.MeshStandardMaterial({
    color: 0xd9a451,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.24,
    metalness: 0.78,
    emissive: new THREE.Color(0x5c2308),
    emissiveIntensity: 0.35,
    envMapIntensity: 1.5,
  });

  const totsukaFlameBlade = new THREE.MeshStandardMaterial({
    color: 0xff6b2c,
    emissive: new THREE.Color(0xdc2626),
    emissiveIntensity: 2.35,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.9,
    toneMapped: false,
  });

  const totsukaFlameCore = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: new THREE.Color(0xf97316),
    emissiveIntensity: 2.8,
    roughness: 0.1,
    metalness: 0.05,
    toneMapped: false,
  });

  const weakEHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x3b424c,
    map: colorMap,
    bumpMap,
    bumpScale: 0.015,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.3,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(0x606875),
  });
  const weakEHoodieRib = new THREE.MeshStandardMaterial({
    color: 0x262b32,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.94,
    metalness: 0.0,
  });

  const royalExclusiveHoodieFabric = new THREE.MeshPhysicalMaterial({
    color: 0x1b0f2e,
    map: colorMap,
    bumpMap,
    bumpScale: 0.016,
    normalMap: fleeceNormalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.66,
    metalness: 0.24,
    sheen: 0.48,
    sheenRoughness: 0.66,
    sheenColor: new THREE.Color(0x6d28d9),
    emissive: new THREE.Color(0x3b0764),
    emissiveIntensity: 0.45,
  });
  const royalExclusiveHoodieRib = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.45,
    roughness: 0.26,
    metalness: 0.82,
    envMapIntensity: 1.5,
  });
  const royalExclusiveGoldTrim = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    normalMap: steelNormalMap,
    normalScale: new THREE.Vector2(0.25, 0.25),
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.92,
    envMapIntensity: 1.75,
  });

  return {
    hoodieFabric,
    hoodieRib,
    hoodieCord,
    aleppoHoodieFabric,
    aleppoHoodieRib,
    damascusRoyalHoodieFabric,
    damascusRoyalHoodieRib,
    citadelWardenHoodieFabric,
    citadelWardenHoodieRib,
    guardianHoodieFabric,
    guardianHoodieRib,
    guardianHoodieSilver,
    guardianHoodieCyanGlow,
    guardianHunterFabric,
    guardianHunterRib,
    guardianHunterBlueTrim,
    guardianSlayerBladeBlack,
    guardianSlayerSilverEdge,
    guardianSlayerBlueGlow,
    brooksBladeObsidian,
    brooksFireCore,
    brooksFlameOuter,
    brooksGuardCrimson,
    warBossIronMat,
    warBossLavaGlow,
    warBossCrimsonGlow,
    warBossVioletGlow,
    proHoodieFabric,
    proHoodieRib,
    proHoodieFlameTrim,
    proHoodieGoldTrim,
    darknessBladeObsidian,
    darknessFlameRed,
    darknessFlamePurple,
    darknessHoodieFabric,
    darknessHoodieRib,
    darknessHoodiePurpleTrim,
    bladeSteel,
    damascusBladeSteel,
    citadelBladeGold,
    guardianBladeSilver,
    sasukeBladeSteel,
    sasukeObsidianMat,
    sasukeChidoriGlow,
    katanaEdgeSteel,
    infinityCyanGlow,
    dimensionRiftCyan,
    dimensionRiftMagenta,
    ironChainSteel,
    katanaHoodieFabric,
    katanaHoodieRib,
    shadowHoodieFabric,
    shadowHoodieRib,
    darknessGatedHoodieFabric,
    darknessGatedHoodieRib,
    infinityHoodieFabric,
    infinityHoodieRib,
    ironChainHoodieFabric,
    ironChainHoodieRib,
    dimensionHoodieFabric,
    dimensionHoodieRib,
    tojiHoodieFabric,
    tojiHoodieRib,
    gojoOutfitFabric,
    gojoOutfitRib,
    tojiSpearSteel,
    tojiSpearSlotGlow,
    elementalBladeSteel,
    elementalWaterGlow,
    elementalThunderGlow,
    muzanObsidianSteel,
    muzanCrimsonBladeGlow,
    totsukaGourdGold,
    totsukaFlameBlade,
    totsukaFlameCore,
    weakEHoodieFabric,
    weakEHoodieRib,
    royalExclusiveHoodieFabric,
    royalExclusiveHoodieRib,
    royalExclusiveGoldTrim,
    guardSteel,
    guardBrass,
    gripLeather,
    dispose: () => {
      colorMap.dispose();
      bumpMap.dispose();
      fleeceNormalMap.dispose();
      steelNormalMap.dispose();
      steelRoughnessMap.dispose();
      leatherNormalMap.dispose();
      hoodieFabric.dispose();
      hoodieRib.dispose();
      hoodieCord.dispose();
      aleppoHoodieFabric.dispose();
      aleppoHoodieRib.dispose();
      damascusRoyalHoodieFabric.dispose();
      damascusRoyalHoodieRib.dispose();
      citadelWardenHoodieFabric.dispose();
      citadelWardenHoodieRib.dispose();
      guardianHoodieFabric.dispose();
      guardianHoodieRib.dispose();
      guardianHoodieSilver.dispose();
      guardianHoodieCyanGlow.dispose();
      guardianHunterFabric.dispose();
      guardianHunterRib.dispose();
      guardianHunterBlueTrim.dispose();
      guardianSlayerBladeBlack.dispose();
      guardianSlayerSilverEdge.dispose();
      guardianSlayerBlueGlow.dispose();
      brooksBladeObsidian.dispose();
      brooksFireCore.dispose();
      brooksFlameOuter.dispose();
      brooksGuardCrimson.dispose();
      warBossIronMat.dispose();
      warBossLavaGlow.dispose();
      warBossCrimsonGlow.dispose();
      warBossVioletGlow.dispose();
      proHoodieFabric.dispose();
      proHoodieRib.dispose();
      proHoodieFlameTrim.dispose();
      proHoodieGoldTrim.dispose();
      darknessBladeObsidian.dispose();
      darknessFlameRed.dispose();
      darknessFlamePurple.dispose();
      darknessHoodieFabric.dispose();
      darknessHoodieRib.dispose();
      darknessHoodiePurpleTrim.dispose();
      bladeSteel.dispose();
      damascusBladeSteel.dispose();
      citadelBladeGold.dispose();
      guardianBladeSilver.dispose();
      sasukeBladeSteel.dispose();
      sasukeObsidianMat.dispose();
      sasukeChidoriGlow.dispose();
      katanaEdgeSteel.dispose();
      infinityCyanGlow.dispose();
      dimensionRiftCyan.dispose();
      dimensionRiftMagenta.dispose();
      ironChainSteel.dispose();
      katanaHoodieFabric.dispose();
      katanaHoodieRib.dispose();
      shadowHoodieFabric.dispose();
      shadowHoodieRib.dispose();
      darknessGatedHoodieFabric.dispose();
      darknessGatedHoodieRib.dispose();
      infinityHoodieFabric.dispose();
      infinityHoodieRib.dispose();
      ironChainHoodieFabric.dispose();
      ironChainHoodieRib.dispose();
      dimensionHoodieFabric.dispose();
      dimensionHoodieRib.dispose();
      tojiHoodieFabric.dispose();
      tojiHoodieRib.dispose();
      gojoOutfitFabric.dispose();
      gojoOutfitRib.dispose();
      tojiSpearSteel.dispose();
      tojiSpearSlotGlow.dispose();
      elementalBladeSteel.dispose();
      elementalWaterGlow.dispose();
      elementalThunderGlow.dispose();
      muzanObsidianSteel.dispose();
      muzanCrimsonBladeGlow.dispose();
      totsukaGourdGold.dispose();
      totsukaFlameBlade.dispose();
      totsukaFlameCore.dispose();
      weakEHoodieFabric.dispose();
      weakEHoodieRib.dispose();
      royalExclusiveHoodieFabric.dispose();
      royalExclusiveHoodieRib.dispose();
      royalExclusiveGoldTrim.dispose();
      guardSteel.dispose();
      guardBrass.dispose();
      gripLeather.dispose();
    },
  };
}

export function createSwordModelById(
  swordId: string,
  mats: EquipmentMaterialSet,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const reg = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  if (swordId === WAR_DESTRUCTION_MACE_ID) {
    const mace = new THREE.Group();
    const shaft = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.018, 0.022, 0.72, 10)),
      mats.warBossIronMat,
    );
    shaft.position.y = 0.28;
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.021, 0.023, 0.18, 10)),
      mats.gripLeather,
    );
    grip.position.y = 0.0;
    const lavaCore = new THREE.Mesh(
      reg(new THREE.IcosahedronGeometry(0.11, 1)),
      mats.warBossLavaGlow,
    );
    lavaCore.position.y = 0.68;
    const ironCage = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.125, 0)),
      mats.warBossIronMat,
    );
    ironCage.position.y = 0.68;
    mace.add(shaft, grip, lavaCore, ironCage);

    const spikeGeo = reg(new THREE.ConeGeometry(0.026, 0.095, 5));
    const dirs: Array<[number, number, number]> = [
      [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
      [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7],
    ];
    const up = new THREE.Vector3(0, 1, 0);
    const dv = new THREE.Vector3();
    for (const [dx, dy, dz] of dirs) {
      const sp = new THREE.Mesh(spikeGeo, mats.warBossIronMat);
      dv.set(dx, dy, dz).normalize();
      sp.position.set(dv.x * 0.12, 0.68 + dv.y * 0.12, dv.z * 0.12);
      sp.quaternion.setFromUnitVectors(up, dv);
      mace.add(sp);
    }
    const lavaLight = new THREE.PointLight(0xff5a18, 1.8, 3.8, 1.8);
    lavaLight.position.set(0, 0.7, 0.04);
    mace.add(lavaLight);
    return mace;
  }

  if (swordId === WAR_HUNTER_SCYTHE_ID) {
    const scythe = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.017, 0.02, 0.42, 10)),
      mats.warBossIronMat,
    );
    grip.position.y = 0.15;
    const crescentShape = new THREE.Shape();
    crescentShape.moveTo(0, 0);
    crescentShape.quadraticCurveTo(0.08, 0.24, -0.02, 0.56);
    crescentShape.quadraticCurveTo(-0.08, 0.72, -0.22, 0.8);
    crescentShape.quadraticCurveTo(-0.04, 0.64, 0.02, 0.44);
    crescentShape.quadraticCurveTo(0.04, 0.22, -0.025, 0.0);
    crescentShape.closePath();
    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(crescentShape, {
        depth: 0.012,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.24, -0.006);
    const blade = new THREE.Mesh(bladeGeo, mats.warBossIronMat);
    const crimsonEdge = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.32, 0.011, 6, 18, Math.PI * 0.65)),
      mats.warBossCrimsonGlow,
    );
    crimsonEdge.position.set(-0.24, 0.55, 0);
    crimsonEdge.rotation.z = -Math.PI * 0.18;
    const gem = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.028, 0)),
      mats.warBossCrimsonGlow,
    );
    gem.position.set(0, 0.24, 0);
    scythe.add(grip, blade, crimsonEdge, gem);
    return scythe;
  }

  if (swordId === WAR_DARKNESS_BLADE_ID) {
    const darkSword = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.016, 0.019, 0.2, 10)),
      mats.gripLeather,
    );
    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.032, 0)),
      mats.warBossVioletGlow,
    );
    pommel.position.y = -0.12;
    const guard = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.24, 0.036, 0.045)),
      mats.warBossIronMat,
    );
    guard.position.y = 0.11;
    const blade = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.068, 0.84, 0.016)),
      mats.warBossIronMat,
    );
    blade.position.y = 0.55;
    const runeCore = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.022, 0.78, 0.021)),
      mats.warBossVioletGlow,
    );
    runeCore.position.y = 0.55;
    const tip = new THREE.Mesh(
      reg(new THREE.ConeGeometry(0.044, 0.16, 4)),
      mats.warBossVioletGlow,
    );
    tip.scale.set(0.95, 1, 0.35);
    tip.position.y = 1.04;
    const voidLight = new THREE.PointLight(0xa855f7, 2.0, 4.2, 1.8);
    voidLight.position.set(0, 0.62, 0.05);
    darkSword.userData.voidLightningArcs = undefined;
    darkSword.add(grip, pommel, guard, blade, runeCore, tip, voidLight);
    return darkSword;
  }

  if (swordId === TOJI_CURSED_SWORD_ID) {
    // Inverted Spear of Heaven: jagged forked cursed steel blade with glowing curse-breaking slot,
    // brass habaki collar, dark rounded tsuba guard, dark grip, and pommel chain ring.
    const spear = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.017, 0.017, 0.24, 12)),
      mats.sasukeObsidianMat,
    );
    grip.castShadow = true;
    const pommelRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.027, 0.0055, 8, 16)),
      mats.tojiSpearSteel,
    );
    pommelRing.position.y = -0.142;

    const tsuba = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 16)),
      mats.sasukeObsidianMat,
    );
    tsuba.scale.set(1.25, 1, 0.85);
    tsuba.position.y = 0.115;

    const habaki = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.025, 0.023, 0.032, 12)),
      mats.guardBrass,
    );
    habaki.position.y = 0.14;

    const spearShape = new THREE.Shape();
    spearShape.moveTo(-0.048, 0);
    spearShape.lineTo(-0.076, 0.15);
    spearShape.lineTo(-0.044, 0.26);
    spearShape.lineTo(-0.066, 0.37);
    spearShape.lineTo(-0.028, 0.5);
    spearShape.lineTo(0.016, 0.72);
    spearShape.lineTo(0.056, 0.46);
    spearShape.lineTo(0.046, 0.23);
    spearShape.lineTo(0.072, 0.12);
    spearShape.lineTo(0.046, 0);
    spearShape.closePath();

    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(spearShape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.0045,
        bevelSize: 0.005,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.155, -0.007);
    const blade = new THREE.Mesh(bladeGeo, mats.tojiSpearSteel);
    blade.castShadow = true;

    const slot = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.015, 0.31, 0.024)),
      mats.tojiSpearSlotGlow,
    );
    slot.position.set(0, 0.38, 0);

    const spearLight = new THREE.PointLight(0x38bdf8, 1.55, 3.8, 1.8);
    spearLight.position.set(0, 0.44, 0.05);
    spear.add(grip, pommelRing, tsuba, habaki, blade, slot, spearLight);
    return spear;
  }

  if (swordId === ELEMENTAL_SWORD_ID) {
    // 4-Element Sovereign Sword: stormsteel core, aqua water stream fuller, crackling golden-cyan thunder edges, storm ring guard
    const elemSword = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.019, 0.018, 0.27, 12)),
      mats.sasukeObsidianMat,
    );
    grip.castShadow = true;
    elemSword.add(grip);

    const wrapGeo = reg(new THREE.TorusGeometry(0.02, 0.0032, 6, 12));
    wrapGeo.rotateX(Math.PI / 2);
    for (const wy of [-0.08, -0.02, 0.04, 0.1]) {
      const wrap = new THREE.Mesh(wrapGeo, mats.guardBrass);
      wrap.position.y = wy;
      elemSword.add(wrap);
    }

    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.032, 1)),
      mats.elementalWaterGlow,
    );
    pommel.position.y = -0.15;
    elemSword.add(pommel);

    const guard = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.32, 0.04, 0.054)),
      mats.elementalBladeSteel,
    );
    guard.position.y = 0.142;
    elemSword.add(guard);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        reg(new THREE.ConeGeometry(0.02, 0.11, 5)),
        mats.guardBrass,
      );
      wing.position.set(side * 0.165, 0.175, 0);
      wing.rotation.z = -side * 0.62;
      elemSword.add(wing);
    }

    const prismCore = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.036, 0)),
      mats.elementalThunderGlow,
    );
    prismCore.position.set(0, 0.145, 0.026);
    elemSword.add(prismCore);

    const elemHalo = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.068, 0.005, 8, 22)),
      mats.elementalWaterGlow,
    );
    elemHalo.position.set(0, 0.145, 0);
    elemSword.add(elemHalo);

    const elemShape = new THREE.Shape();
    elemShape.moveTo(-0.04, 0);
    elemShape.lineTo(-0.048, 0.42);
    elemShape.lineTo(-0.032, 0.62);
    elemShape.lineTo(-0.046, 0.88);
    elemShape.lineTo(0, 1.14);
    elemShape.lineTo(0.046, 0.88);
    elemShape.lineTo(0.032, 0.62);
    elemShape.lineTo(0.048, 0.42);
    elemShape.lineTo(0.04, 0);
    elemShape.closePath();

    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(elemShape, {
        depth: 0.015,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.0055,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.16, -0.0075);
    const blade = new THREE.Mesh(bladeGeo, mats.elementalBladeSteel);
    blade.castShadow = true;
    elemSword.add(blade);

    const waterCore = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.018, 0.92, 0.025)),
      mats.elementalWaterGlow,
    );
    waterCore.position.set(0, 0.66, 0);
    elemSword.add(waterCore);

    const thunderLeft = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.006, 0.88, 0.018)),
      mats.elementalThunderGlow,
    );
    thunderLeft.position.set(-0.043, 0.64, 0);
    const thunderRight = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.006, 0.88, 0.018)),
      mats.elementalWaterGlow,
    );
    thunderRight.position.set(0.043, 0.64, 0);
    elemSword.add(thunderLeft, thunderRight);

    const moteGeo = reg(new THREE.OctahedronGeometry(0.012, 0));
    const motes: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const mote = new THREE.Mesh(
        moteGeo,
        i % 2 === 0 ? mats.elementalWaterGlow : mats.elementalThunderGlow,
      );
      const yPos = 0.24 + i * 0.105;
      const angle = i * 1.15;
      mote.position.set(Math.cos(angle) * 0.064, yPos, Math.sin(angle) * 0.05);
      mote.userData.baseY = yPos;
      mote.userData.angle = angle;
      mote.userData.speed = 2.1 + (i % 3) * 0.45;
      motes.push(mote);
      elemSword.add(mote);
    }

    const elemLight = new THREE.PointLight(0x38bdf8, 1.9, 4.8, 1.8);
    elemLight.position.set(0, 0.65, 0.07);
    elemSword.add(elemLight);
    elemSword.userData.brooksEmbers = motes;
    elemSword.userData.odoHaloRing = elemHalo;
    return elemSword;
  }

  if (swordId === SASUKE_SWORD_ID) {
    // Sasuke's straight Kusanagi chokuto katana: guardless cylindrical matte-black hilt,
    // silver habaki collar, straight double-tapered katana blade & blue Chidori fuller glint.
    const kusanagi = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.017, 0.017, 0.24, 12)),
      mats.sasukeObsidianMat,
    );
    grip.castShadow = true;
    const endCap = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.0185, 0.017, 0.022, 12)),
      mats.sasukeObsidianMat,
    );
    endCap.position.y = -0.125;
    const habakiCollar = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.0195, 0.0185, 0.028, 12)),
      mats.guardianHoodieSilver,
    );
    habakiCollar.position.y = 0.126;

    const kBladeShape = new THREE.Shape();
    kBladeShape.moveTo(-0.018, 0);
    kBladeShape.lineTo(-0.017, 0.8);
    kBladeShape.lineTo(0.004, 0.96);
    kBladeShape.lineTo(0.016, 0.78);
    kBladeShape.lineTo(0.018, 0);
    kBladeShape.closePath();

    const kBladeGeo = reg(
      new THREE.ExtrudeGeometry(kBladeShape, {
        depth: 0.007,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.0035,
        bevelSegments: 2,
      }),
    );
    kBladeGeo.translate(0, 0.138, -0.0035);
    const kBlade = new THREE.Mesh(kBladeGeo, mats.sasukeBladeSteel);
    kBlade.castShadow = true;

    const chidoriEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.0045, 0.78, 0.013)),
      mats.sasukeChidoriGlow,
    );
    chidoriEdge.position.set(0, 0.56, 0);

    const chidoriLight = new THREE.PointLight(0x38bdf8, 1.4, 3.6, 1.9);
    chidoriLight.position.set(0, 0.62, 0.04);

    kusanagi.add(grip, endCap, habakiCollar, kBlade, chidoriEdge, chidoriLight);
    return kusanagi;
  }

  if (swordId === SASUKE_DEVELOPED_SWORD_ID) {
    // Awakened Amaterasu + Chidori Kusanagi blade: obsidian spine, twin crimson & electric cyan edges, guard ring
    const devBlade = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.017, 0.017, 0.24, 12)),
      mats.sasukeObsidianMat,
    );
    grip.castShadow = true;
    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.026, 0)),
      mats.darknessFlameRed,
    );
    pommel.position.y = -0.135;
    const habaki = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.044, 0.032, 0.024)),
      mats.darknessFlamePurple,
    );
    habaki.position.y = 0.125;

    const halo = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.058, 0.0048, 8, 22)),
      mats.sasukeChidoriGlow,
    );
    halo.position.y = 0.125;

    const shape = new THREE.Shape();
    shape.moveTo(-0.02, 0);
    shape.lineTo(-0.018, 0.78);
    shape.lineTo(0.014, 0.98);
    shape.lineTo(0.018, 0.76);
    shape.lineTo(0.02, 0);
    shape.closePath();
    const bGeo = reg(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.009,
        bevelEnabled: true,
        bevelThickness: 0.0035,
        bevelSize: 0.004,
        bevelSegments: 2,
      }),
    );
    bGeo.translate(0, 0.14, -0.0045);
    const blade = new THREE.Mesh(bGeo, mats.darknessBladeObsidian);
    blade.castShadow = true;

    const amaterasuEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.006, 0.86, 0.014)),
      mats.darknessFlameRed,
    );
    amaterasuEdge.position.set(-0.021, 0.59, 0);
    const chidoriEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.006, 0.84, 0.014)),
      mats.sasukeChidoriGlow,
    );
    chidoriEdge.position.set(0.021, 0.58, 0);

    const flameLight = new THREE.PointLight(0xdc2626, 1.9, 4.4, 1.8);
    flameLight.position.set(-0.03, 0.65, 0.05);
    const thunderLight = new THREE.PointLight(0x38bdf8, 1.8, 4.4, 1.8);
    thunderLight.position.set(0.03, 0.52, -0.05);

    devBlade.add(
      grip,
      pommel,
      habaki,
      halo,
      blade,
      amaterasuEdge,
      chidoriEdge,
      flameLight,
      thunderLight,
    );
    devBlade.userData.odoHaloRing = halo;
    return devBlade;
  }

  if (swordId === RAGNA_SWORD_ID) {
    // Colossal cracked obsidian greatsword with crimson energy fissures and heavy iron chains
    const ragnaBlade = new THREE.Group();

    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.024, 0.022, 0.34, 12)),
      mats.darknessGatedHoodieRib,
    );
    grip.castShadow = true;
    ragnaBlade.add(grip);

    // Heavy spiked ring pommel with trailing iron chain links
    const ringPommel = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.042, 0.0085, 8, 18)),
      mats.ironChainSteel,
    );
    ringPommel.position.y = -0.195;
    ragnaBlade.add(ringPommel);

    const chainGeo = reg(new THREE.TorusGeometry(0.022, 0.0065, 6, 12));
    for (let c = 0; c < 6; c++) {
      const link = new THREE.Mesh(chainGeo, mats.ironChainSteel);
      link.position.set(Math.sin(c * 0.7) * 0.012, -0.24 - c * 0.032, -c * 0.014);
      link.rotation.y = c % 2 === 0 ? 0 : Math.PI / 2;
      ragnaBlade.add(link);
    }

    // Jagged obsidian cross-guard with crimson core gem
    const collar = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.36, 0.062, 0.068)),
      mats.warBossIronMat,
    );
    collar.position.y = 0.17;
    ragnaBlade.add(collar);

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(reg(new THREE.ConeGeometry(0.028, 0.12, 4)), mats.warBossIronMat);
      horn.position.set(side * 0.2, 0.205, 0);
      horn.rotation.z = -side * 0.55;
      ragnaBlade.add(horn);
    }

    const guardCore = new THREE.Mesh(reg(new THREE.OctahedronGeometry(0.042, 0)), mats.warBossCrimsonGlow);
    guardCore.position.set(0, 0.175, 0.032);
    ragnaBlade.add(guardCore);

    // Massive broad cracked obsidian greatsword blade
    const greatShape = new THREE.Shape();
    greatShape.moveTo(-0.085, 0);
    greatShape.lineTo(-0.105, 0.42);
    greatShape.lineTo(-0.072, 0.54);
    greatShape.lineTo(-0.112, 0.78);
    greatShape.lineTo(-0.095, 1.06);
    greatShape.lineTo(0, 1.32);
    greatShape.lineTo(0.095, 1.06);
    greatShape.lineTo(0.108, 0.68);
    greatShape.lineTo(0.078, 0.52);
    greatShape.lineTo(0.102, 0.34);
    greatShape.lineTo(0.085, 0);
    greatShape.closePath();

    const swordGeo = reg(
      new THREE.ExtrudeGeometry(greatShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.007,
        bevelSize: 0.007,
        bevelSegments: 2,
      }),
    );
    swordGeo.translate(0, 0.185, -0.011);
    const bladeMesh = new THREE.Mesh(swordGeo, mats.warBossIronMat);
    bladeMesh.castShadow = true;
    ragnaBlade.add(bladeMesh);

    // Glowing crimson central fissure & crack veins across the colossal blade
    const centralVein = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.024, 1.04, 0.032)),
      mats.warBossCrimsonGlow,
    );
    centralVein.position.set(0, 0.74, 0);
    ragnaBlade.add(centralVein);

    for (let k = 0; k < 5; k++) {
      const side = k % 2 === 0 ? 1 : -1;
      const crack = new THREE.Mesh(
        reg(new THREE.BoxGeometry(0.078, 0.014, 0.034)),
        mats.warBossCrimsonGlow,
      );
      crack.position.set(side * 0.042, 0.34 + k * 0.17, 0);
      crack.rotation.z = side * 0.44;
      ragnaBlade.add(crack);
    }

    // Iron chain wrapped tightly around lower-mid blade
    for (let w = 0; w < 3; w++) {
      const wrapRing = new THREE.Mesh(
        reg(new THREE.TorusGeometry(0.112, 0.011, 6, 16)),
        mats.ironChainSteel,
      );
      wrapRing.position.set(0, 0.32 + w * 0.14, 0);
      wrapRing.rotation.x = Math.PI * 0.42;
      wrapRing.rotation.y = (w % 2 === 0 ? 1 : -1) * 0.32;
      ragnaBlade.add(wrapRing);
    }

    const ragnaLight = new THREE.PointLight(0xe11d48, 2.5, 5.6, 1.7);
    ragnaLight.position.set(0, 0.75, 0.09);
    ragnaBlade.add(ragnaLight);
    ragnaBlade.userData.brooksFireLight = ragnaLight;
    return ragnaBlade;
  }

  if (swordId === TOTSUKA_SWORD_ID) {
    // Sword of Totsuka: Golden-crimson sake sealing gourd vessel + surging ethereal sealing flame blade
    const totsuka = new THREE.Group();

    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.019, 0.017, 0.25, 12)),
      mats.darknessBladeObsidian,
    );
    grip.castShadow = true;
    totsuka.add(grip);

    // Gourd sealing vessel mounted at base/guard
    const gourdLower = new THREE.Mesh(
      reg(new THREE.SphereGeometry(0.058, 14, 12)),
      mats.totsukaGourdGold,
    );
    gourdLower.scale.set(1.0, 1.28, 1.0);
    gourdLower.position.set(0, -0.14, 0);
    const gourdUpper = new THREE.Mesh(
      reg(new THREE.SphereGeometry(0.044, 14, 12)),
      mats.totsukaGourdGold,
    );
    gourdUpper.position.set(0, -0.05, 0);
    const gourdBand = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.046, 0.008, 8, 18)),
      mats.brooksGuardCrimson,
    );
    gourdBand.rotation.x = Math.PI / 2;
    gourdBand.position.set(0, -0.09, 0);
    totsuka.add(gourdLower, gourdUpper, gourdBand);

    // Gourd mouth nozzle & crimson sealing halo guard
    const guardCollar = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.056, 0.036, 0.055, 16)),
      mats.totsukaGourdGold,
    );
    guardCollar.position.set(0, 0.145, 0);
    const sealRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.088, 0.0065, 8, 24)),
      mats.totsukaFlameCore,
    );
    sealRing.position.set(0, 0.175, 0);
    totsuka.add(guardCollar, sealRing);

    // Ethereal wavy sealing flame outer blade
    const flameShape = new THREE.Shape();
    flameShape.moveTo(-0.025, 0);
    flameShape.quadraticCurveTo(-0.072, 0.22, -0.045, 0.44);
    flameShape.quadraticCurveTo(-0.078, 0.68, -0.034, 0.96);
    flameShape.lineTo(0, 1.24);
    flameShape.quadraticCurveTo(0.052, 0.94, 0.036, 0.68);
    flameShape.quadraticCurveTo(0.078, 0.42, 0.044, 0.18);
    flameShape.lineTo(0.025, 0);
    flameShape.closePath();

    const flameGeo = reg(
      new THREE.ExtrudeGeometry(flameShape, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 2,
      }),
    );
    flameGeo.translate(0, 0.17, -0.008);
    const flameMesh = new THREE.Mesh(flameGeo, mats.totsukaFlameBlade);
    totsuka.add(flameMesh);

    // Incandescent amber-gold core tongue inside the flame blade
    const coreShape = new THREE.Shape();
    coreShape.moveTo(-0.01, 0);
    coreShape.quadraticCurveTo(-0.028, 0.35, -0.016, 0.72);
    coreShape.lineTo(0, 1.06);
    coreShape.quadraticCurveTo(0.024, 0.72, 0.016, 0.35);
    coreShape.lineTo(0.01, 0);
    coreShape.closePath();

    const coreGeo = reg(
      new THREE.ExtrudeGeometry(coreShape, {
        depth: 0.022,
        bevelEnabled: false,
      }),
    );
    coreGeo.translate(0, 0.18, -0.011);
    const coreMesh = new THREE.Mesh(coreGeo, mats.totsukaFlameCore);
    totsuka.add(coreMesh);

    const totsukaLight = new THREE.PointLight(0xff5a1f, 2.35, 5.2, 1.7);
    totsukaLight.position.set(0, 0.68, 0.08);
    totsuka.add(totsukaLight);
    totsuka.userData.brooksFireLight = totsukaLight;
    return totsuka;
  }

  if (swordId === GOJO_SWORD_ID) {
    // M+ Rank Gojo Sword: Sleek Six-Eyes silver-obsidian katana with Limitless cyan core & Void violet aura
    const gojoBlade = new THREE.Group();

    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.0175, 0.019, 0.27, 12)),
      mats.sasukeObsidianMat,
    );
    grip.castShadow = true;
    gojoBlade.add(grip);

    const wrapGeo = reg(new THREE.TorusGeometry(0.0195, 0.003, 6, 14));
    wrapGeo.rotateX(Math.PI / 2);
    for (const wy of [-0.09, -0.045, 0, 0.045, 0.09]) {
      const wrap = new THREE.Mesh(wrapGeo, mats.infinityCyanGlow);
      wrap.position.y = wy;
      gojoBlade.add(wrap);
    }

    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.036, 0)),
      mats.infinityCyanGlow,
    );
    pommel.position.y = -0.155;
    gojoBlade.add(pommel);

    const tsuba = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.072, 0.072, 0.016, 24)),
      mats.guardianSlayerSilverEdge,
    );
    tsuba.position.y = 0.135;
    gojoBlade.add(tsuba);

    const infinityHalo = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.094, 0.007, 8, 28)),
      mats.infinityCyanGlow,
    );
    infinityHalo.position.set(0, 0.145, 0);
    gojoBlade.add(infinityHalo);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.032, 0);
    bladeShape.lineTo(-0.026, 0.88);
    bladeShape.quadraticCurveTo(-0.018, 1.06, 0.016, 1.24);
    bladeShape.quadraticCurveTo(0.036, 0.96, 0.034, 0.56);
    bladeShape.lineTo(0.03, 0);
    bladeShape.closePath();

    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.0045,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.15, -0.006);
    const bladeMesh = new THREE.Mesh(bladeGeo, mats.katanaEdgeSteel);
    bladeMesh.castShadow = true;
    gojoBlade.add(bladeMesh);

    const coreBeam = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.011, 0.94, 0.022)),
      mats.infinityCyanGlow,
    );
    coreBeam.position.set(0.001, 0.65, 0);
    gojoBlade.add(coreBeam);

    const violetEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.006, 0.92, 0.016)),
      mats.warBossVioletGlow,
    );
    violetEdge.position.set(0.03, 0.63, 0);
    gojoBlade.add(violetEdge);

    const embers: THREE.Mesh[] = [];
    const shardGeo = reg(new THREE.OctahedronGeometry(0.013, 0));
    for (let i = 0; i < 8; i++) {
      const shard = new THREE.Mesh(
        shardGeo,
        i % 2 === 0 ? mats.infinityCyanGlow : mats.warBossVioletGlow,
      );
      const yPos = 0.25 + i * 0.11;
      const angle = i * 1.4;
      shard.position.set(Math.cos(angle) * 0.065, yPos, Math.sin(angle) * 0.05);
      shard.userData.baseY = yPos;
      shard.userData.angle = angle;
      shard.userData.speed = 2.8 + (i % 3) * 0.55;
      embers.push(shard);
      gojoBlade.add(shard);
    }

    const gojoLight = new THREE.PointLight(0x38bdf8, 2.5, 5.5, 1.7);
    gojoLight.position.set(0, 0.72, 0.08);
    gojoBlade.add(gojoLight);
    gojoBlade.userData.odoHaloRing = infinityHalo;
    gojoBlade.userData.brooksEmbers = embers;
    gojoBlade.userData.brooksFireLight = gojoLight;
    return gojoBlade;
  }

  if (swordId === KATANA_SWORD_ID) {
    const katana = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.016, 0.0175, 0.24, 12)),
      mats.sasukeObsidianMat,
    );
    grip.castShadow = true;
    katana.add(grip);

    const wrapGeo = reg(new THREE.TorusGeometry(0.0175, 0.0028, 6, 12));
    wrapGeo.rotateX(Math.PI / 2);
    for (const wy of [-0.08, -0.04, 0, 0.04, 0.08]) {
      const wrap = new THREE.Mesh(wrapGeo, mats.guardBrass);
      wrap.position.y = wy;
      katana.add(wrap);
    }

    const tsuba = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 20)),
      mats.guardBrass,
    );
    tsuba.position.y = 0.125;
    katana.add(tsuba);

    const habaki = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.026, 0.032, 0.018)),
      mats.guardianSlayerSilverEdge,
    );
    habaki.position.y = 0.146;
    katana.add(habaki);

    const katanaShape = new THREE.Shape();
    katanaShape.moveTo(-0.014, 0);
    katanaShape.quadraticCurveTo(-0.026, 0.44, -0.008, 0.88);
    katanaShape.lineTo(0.014, 0.78);
    katanaShape.quadraticCurveTo(0.004, 0.42, 0.015, 0);
    katanaShape.closePath();

    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(katanaShape, {
        depth: 0.0065,
        bevelEnabled: true,
        bevelThickness: 0.0025,
        bevelSize: 0.003,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.155, -0.0032);
    const blade = new THREE.Mesh(bladeGeo, mats.katanaEdgeSteel);
    blade.castShadow = true;
    katana.add(blade);

    const edgeGlint = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.0038, 0.72, 0.01)),
      mats.sasukeChidoriGlow,
    );
    edgeGlint.position.set(-0.015, 0.54, 0);
    edgeGlint.rotation.z = -0.018;
    katana.add(edgeGlint);
    return katana;
  }

  if (swordId === SHADOW_SWORD_ID) {
    const shadowBlade = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.018, 0.017, 0.23, 12)),
      mats.sasukeObsidianMat,
    );
    grip.castShadow = true;
    shadowBlade.add(grip);

    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.028, 0)),
      mats.darknessFlamePurple,
    );
    pommel.position.y = -0.13;
    shadowBlade.add(pommel);

    const guard = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.28, 0.028, 0.04)),
      mats.warBossIronMat,
    );
    guard.position.y = 0.118;
    shadowBlade.add(guard);

    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(
        reg(new THREE.ConeGeometry(0.015, 0.09, 4)),
        mats.darknessFlamePurple,
      );
      fang.position.set(side * 0.14, 0.15, 0);
      fang.rotation.z = -side * 0.6;
      shadowBlade.add(fang);
    }

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.026, 0);
    bladeShape.lineTo(-0.022, 0.68);
    bladeShape.lineTo(0, 0.94);
    bladeShape.lineTo(0.022, 0.68);
    bladeShape.lineTo(0.026, 0);
    bladeShape.closePath();

    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.011,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.0045,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.13, -0.005);
    const blade = new THREE.Mesh(bladeGeo, mats.darknessBladeObsidian);
    blade.castShadow = true;
    shadowBlade.add(blade);

    const coreStreak = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.01, 0.72, 0.02)),
      mats.warBossVioletGlow,
    );
    coreStreak.position.y = 0.52;
    shadowBlade.add(coreStreak);

    const embers: THREE.Mesh[] = [];
    const emberGeo = reg(new THREE.OctahedronGeometry(0.011, 0));
    for (let i = 0; i < 8; i++) {
      const ember = new THREE.Mesh(emberGeo, mats.darknessFlamePurple);
      const yPos = 0.22 + i * 0.082;
      const angle = i * 1.1;
      ember.position.set(Math.cos(angle) * 0.048, yPos, Math.sin(angle) * 0.036);
      ember.userData.baseY = yPos;
      ember.userData.angle = angle;
      ember.userData.speed = 1.9 + (i % 3) * 0.4;
      embers.push(ember);
      shadowBlade.add(ember);
    }
    const shadowLight = new THREE.PointLight(0x9333ea, 1.8, 4.0, 1.8);
    shadowLight.position.set(0, 0.58, 0.05);
    shadowBlade.add(shadowLight);
    shadowBlade.userData.brooksEmbers = embers;
    return shadowBlade;
  }

  if (swordId === DARKNESS_SWORD_ID) {
    const darkSword = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.019, 0.018, 0.25, 12)),
      mats.gripLeather,
    );
    grip.castShadow = true;
    darkSword.add(grip);

    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.034, 0)),
      mats.darknessFlameRed,
    );
    pommel.position.y = -0.14;
    darkSword.add(pommel);

    const guard = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.35, 0.038, 0.048)),
      mats.warBossIronMat,
    );
    guard.position.y = 0.125;
    darkSword.add(guard);

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        reg(new THREE.ConeGeometry(0.02, 0.12, 5)),
        mats.darknessBladeObsidian,
      );
      horn.position.set(side * 0.175, 0.17, 0);
      horn.rotation.z = -side * 0.68;
      darkSword.add(horn);
    }

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.038, 0);
    bladeShape.lineTo(-0.033, 0.74);
    bladeShape.lineTo(0, 1.0);
    bladeShape.lineTo(0.033, 0.74);
    bladeShape.lineTo(0.038, 0);
    bladeShape.closePath();

    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.0055,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.14, -0.007);
    const blade = new THREE.Mesh(bladeGeo, mats.darknessBladeObsidian);
    blade.castShadow = true;
    darkSword.add(blade);

    const crimsonSpine = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.013, 0.76, 0.026)),
      mats.darknessFlameRed,
    );
    crimsonSpine.position.y = 0.56;
    darkSword.add(crimsonSpine);

    const leftEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.006, 0.78, 0.016)),
      mats.darknessFlamePurple,
    );
    leftEdge.position.set(-0.037, 0.56, 0);
    const rightEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.006, 0.78, 0.016)),
      mats.darknessFlameRed,
    );
    rightEdge.position.set(0.037, 0.56, 0);
    darkSword.add(leftEdge, rightEdge);

    const light = new THREE.PointLight(0xdc2626, 2.0, 4.4, 1.8);
    light.position.set(0, 0.6, 0.06);
    darkSword.add(light);
    return darkSword;
  }

  if (swordId === INFINITY_SWORD_ID) {
    const infinity = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.019, 0.017, 0.26, 12)),
      mats.sasukeObsidianMat,
    );
    grip.castShadow = true;
    infinity.add(grip);

    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.034, 0)),
      mats.infinityCyanGlow,
    );
    pommel.position.y = -0.145;
    infinity.add(pommel);

    const guard = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.38, 0.034, 0.048)),
      mats.guardianSlayerSilverEdge,
    );
    guard.position.y = 0.13;
    infinity.add(guard);

    const haloRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.075, 0.006, 8, 28)),
      mats.infinityCyanGlow,
    );
    haloRing.position.set(0, 0.13, 0);
    infinity.add(haloRing);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.036, 0);
    bladeShape.lineTo(-0.03, 0.84);
    bladeShape.lineTo(0, 1.12);
    bladeShape.lineTo(0.03, 0.84);
    bladeShape.lineTo(0.036, 0);
    bladeShape.closePath();

    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.0045,
        bevelSize: 0.005,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.145, -0.006);
    const blade = new THREE.Mesh(bladeGeo, mats.katanaEdgeSteel);
    blade.castShadow = true;
    infinity.add(blade);

    const centerGlow = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.012, 0.86, 0.022)),
      mats.infinityCyanGlow,
    );
    centerGlow.position.y = 0.62;
    infinity.add(centerGlow);

    const edgeGeo = reg(new THREE.BoxGeometry(0.006, 0.88, 0.015));
    const leftEdge = new THREE.Mesh(edgeGeo, mats.infinityCyanGlow);
    leftEdge.position.set(-0.034, 0.6, 0);
    const rightEdge = new THREE.Mesh(edgeGeo, mats.warBossVioletGlow);
    rightEdge.position.set(0.034, 0.6, 0);
    infinity.add(leftEdge, rightEdge);

    const embers: THREE.Mesh[] = [];
    const shardGeo = reg(new THREE.OctahedronGeometry(0.012, 0));
    for (let i = 0; i < 10; i++) {
      const shard = new THREE.Mesh(
        shardGeo,
        i % 2 === 0 ? mats.infinityCyanGlow : mats.warBossVioletGlow,
      );
      const yPos = 0.24 + i * 0.085;
      const angle = i * 1.25;
      shard.position.set(Math.cos(angle) * 0.062, yPos, Math.sin(angle) * 0.048);
      shard.userData.baseY = yPos;
      shard.userData.angle = angle;
      shard.userData.speed = 2.6 + (i % 4) * 0.5;
      embers.push(shard);
      infinity.add(shard);
    }

    const infLight = new THREE.PointLight(0x22d3ee, 2.3, 5.2, 1.7);
    infLight.position.set(0, 0.68, 0.06);
    infinity.add(infLight);
    infinity.userData.odoHaloRing = haloRing;
    infinity.userData.brooksEmbers = embers;
    return infinity;
  }

  if (swordId === IRON_CHAIN_SWORD_ID) {
    // Long articulated iron chain weapon ending in a heavy spiked iron head
    const ironChain = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.02, 0.018, 0.24, 12)),
      mats.gripLeather,
    );
    grip.castShadow = true;
    ironChain.add(grip);

    const handleCollar = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.03, 0.025, 0.045, 12)),
      mats.ironChainSteel,
    );
    handleCollar.position.y = 0.13;
    ironChain.add(handleCollar);

    const pommelRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.032, 0.006, 8, 16)),
      mats.ironChainSteel,
    );
    pommelRing.position.y = -0.145;
    ironChain.add(pommelRing);

    const chainJoints: THREE.Group[] = [];
    const linkGeo = reg(new THREE.TorusGeometry(0.026, 0.0075, 8, 14));
    const linkCount = 9;
    let parentGroup: THREE.Group = ironChain;

    for (let i = 0; i < linkCount; i++) {
      const joint = new THREE.Group();
      joint.position.set(0, i === 0 ? 0.165 : 0.105, 0);
      const linkMesh = new THREE.Mesh(linkGeo, mats.ironChainSteel);
      linkMesh.scale.set(0.74, 1.25, 0.85);
      linkMesh.position.y = 0.052;
      if (i % 2 === 1) {
        linkMesh.rotation.y = Math.PI / 2;
      }
      linkMesh.castShadow = true;
      joint.add(linkMesh);
      parentGroup.add(joint);
      chainJoints.push(joint);
      parentGroup = joint;
    }

    const ironHead = new THREE.Group();
    ironHead.position.set(0, 0.125, 0);
    const coreBall = new THREE.Mesh(
      reg(new THREE.DodecahedronGeometry(0.115, 0)),
      mats.ironChainSteel,
    );
    coreBall.castShadow = true;
    ironHead.add(coreBall);

    const coreBand = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.112, 0.014, 8, 18)),
      mats.guardSteel,
    );
    ironHead.add(coreBand);

    const spikeGeo = reg(new THREE.ConeGeometry(0.024, 0.088, 5));
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const spikeDirs: Array<[number, number, number]> = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0.7, 0.7, 0],
      [-0.7, 0.7, 0],
      [0, 0.7, 0.7],
      [0, 0.7, -0.7],
    ];
    for (const [dx, dy, dz] of spikeDirs) {
      const spike = new THREE.Mesh(spikeGeo, mats.guardianSlayerSilverEdge);
      dir.set(dx, dy, dz).normalize();
      spike.position.set(dir.x * 0.108, dir.y * 0.108, dir.z * 0.108);
      spike.quaternion.setFromUnitVectors(up, dir);
      ironHead.add(spike);
    }

    parentGroup.add(ironHead);
    ironChain.userData.chainJoints = chainJoints;
    ironChain.userData.ironHead = ironHead;
    return ironChain;
  }

  if (swordId === DIMENSION_CUTTER_SWORD_ID) {
    const dimSword = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.02, 0.018, 0.28, 12)),
      mats.sasukeObsidianMat,
    );
    grip.castShadow = true;
    dimSword.add(grip);

    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.036, 0)),
      mats.dimensionRiftCyan,
    );
    pommel.position.y = -0.155;
    dimSword.add(pommel);

    const guard = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.42, 0.04, 0.05)),
      mats.darknessBladeObsidian,
    );
    guard.position.y = 0.14;
    dimSword.add(guard);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        reg(new THREE.ConeGeometry(0.026, 0.15, 4)),
        side < 0 ? mats.dimensionRiftCyan : mats.dimensionRiftMagenta,
      );
      wing.position.set(side * 0.22, 0.18, 0);
      wing.rotation.z = -side * 0.85;
      dimSword.add(wing);
    }

    const haloRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.088, 0.006, 8, 28)),
      mats.dimensionRiftMagenta,
    );
    haloRing.position.set(0, 0.14, 0);
    dimSword.add(haloRing);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.042, 0);
    bladeShape.lineTo(-0.036, 0.9);
    bladeShape.lineTo(0, 1.2);
    bladeShape.lineTo(0.036, 0.9);
    bladeShape.lineTo(0.042, 0);
    bladeShape.closePath();

    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.013,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.0055,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.155, -0.0065);
    const blade = new THREE.Mesh(bladeGeo, mats.darknessBladeObsidian);
    blade.castShadow = true;
    dimSword.add(blade);

    const leftRiftEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.007, 0.94, 0.017)),
      mats.dimensionRiftCyan,
    );
    leftRiftEdge.position.set(-0.041, 0.64, 0);
    const rightRiftEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.007, 0.94, 0.017)),
      mats.dimensionRiftMagenta,
    );
    rightRiftEdge.position.set(0.041, 0.64, 0);
    dimSword.add(leftRiftEdge, rightRiftEdge);

    const riftSpine = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.013, 0.92, 0.024)),
      mats.dimensionRiftCyan,
    );
    riftSpine.position.y = 0.65;
    dimSword.add(riftSpine);

    const embers: THREE.Mesh[] = [];
    const shardGeo = reg(new THREE.OctahedronGeometry(0.014, 0));
    for (let i = 0; i < 12; i++) {
      const shard = new THREE.Mesh(
        shardGeo,
        i % 2 === 0 ? mats.dimensionRiftCyan : mats.dimensionRiftMagenta,
      );
      const yPos = 0.24 + i * 0.088;
      const angle = i * 1.15;
      shard.position.set(Math.cos(angle) * 0.075, yPos, Math.sin(angle) * 0.056);
      shard.userData.baseY = yPos;
      shard.userData.angle = angle;
      shard.userData.speed = 2.8 + (i % 4) * 0.55;
      embers.push(shard);
      dimSword.add(shard);
    }

    const cyanLight = new THREE.PointLight(0x22d3ee, 2.4, 5.4, 1.7);
    cyanLight.position.set(-0.04, 0.72, 0.07);
    const magentaLight = new THREE.PointLight(0xe879f9, 2.2, 5.0, 1.7);
    magentaLight.position.set(0.04, 0.52, -0.06);
    dimSword.add(cyanLight, magentaLight);
    dimSword.userData.odoHaloRing = haloRing;
    dimSword.userData.brooksEmbers = embers;
    dimSword.userData.brooksFireLight = cyanLight;
    dimSword.userData.darknessRedLight = magentaLight;
    return dimSword;
  }

  if (swordId === MUZAN_TWIN_BLADES_ID) {
    const muzanBlade = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.017, 0.015, 0.24, 12)),
      mats.gripLeather,
    );
    grip.castShadow = true;
    muzanBlade.add(grip);

    const wrapGeo = reg(new THREE.TorusGeometry(0.019, 0.0036, 6, 12));
    wrapGeo.rotateX(Math.PI / 2);
    for (const ry of [-0.075, -0.02, 0.035, 0.088]) {
      const wrap = new THREE.Mesh(wrapGeo, mats.muzanCrimsonBladeGlow);
      wrap.position.y = ry;
      muzanBlade.add(wrap);
    }

    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.028, 0)),
      mats.muzanCrimsonBladeGlow,
    );
    pommel.position.y = -0.135;
    muzanBlade.add(pommel);

    const guard = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.24, 0.03, 0.04)),
      mats.muzanObsidianSteel,
    );
    guard.position.y = 0.125;
    muzanBlade.add(guard);

    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(
        reg(new THREE.ConeGeometry(0.018, 0.11, 4)),
        mats.muzanCrimsonBladeGlow,
      );
      horn.position.set(side * 0.13, 0.165, 0);
      horn.rotation.z = -side * 0.72;
      muzanBlade.add(horn);
    }

    // Demonic blood-blade silhouette
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.028, 0);
    bladeShape.lineTo(-0.024, 0.76);
    bladeShape.lineTo(0.008, 1.02);
    bladeShape.lineTo(0.034, 0.74);
    bladeShape.lineTo(0.03, 0);
    bladeShape.closePath();

    const bladeGeo = reg(
      new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.011,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.0045,
        bevelSegments: 2,
      }),
    );
    bladeGeo.translate(0, 0.14, -0.0055);
    const bladeCore = new THREE.Mesh(bladeGeo, mats.muzanObsidianSteel);
    bladeCore.castShadow = true;
    muzanBlade.add(bladeCore);

    const crimsonEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.009, 0.82, 0.017)),
      mats.muzanCrimsonBladeGlow,
    );
    crimsonEdge.position.set(0.026, 0.56, 0);
    crimsonEdge.rotation.z = -0.025;
    muzanBlade.add(crimsonEdge);

    const crimsonVein = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.008, 0.78, 0.021)),
      mats.muzanCrimsonBladeGlow,
    );
    crimsonVein.position.set(-0.004, 0.55, 0);
    muzanBlade.add(crimsonVein);

    const bladeLight = new THREE.PointLight(0xe11d48, 1.9, 4.4, 1.8);
    bladeLight.position.set(0, 0.58, 0.05);
    muzanBlade.add(bladeLight);
    return muzanBlade;
  }

  if (swordId === ASTRAL_TITAN_SWORD_ID) {
    const sword = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.02, 0.017, 0.28, 12)),
      mats.gripLeather,
    );
    grip.castShadow = true;
    sword.add(grip);

    const wrapGeo = reg(new THREE.TorusGeometry(0.021, 0.0038, 6, 12));
    wrapGeo.rotateX(Math.PI / 2);
    for (const ry of [-0.08, -0.02, 0.04, 0.095]) {
      const w = new THREE.Mesh(wrapGeo, mats.darknessFlamePurple);
      w.position.y = ry;
      sword.add(w);
    }

    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.036, 0)),
      mats.darknessFlamePurple,
    );
    pommel.position.y = -0.155;
    sword.add(pommel);

    // Winged obsidian crossguard with Astral Eye crimson core
    const guardBar = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.32, 0.044, 0.048)),
      mats.darknessBladeObsidian,
    );
    guardBar.position.y = 0.145;
    sword.add(guardBar);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        reg(new THREE.ConeGeometry(0.036, 0.14, 4)),
        mats.darknessFlamePurple,
      );
      wing.position.set(side * 0.195, 0.185, 0);
      wing.rotation.z = -side * 0.92;
      sword.add(wing);
    }

    const eyeCore = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.038, 1)),
      mats.darknessFlameRed,
    );
    eyeCore.scale.set(0.92, 1.25, 0.6);
    eyeCore.position.set(0, 0.148, 0);
    sword.add(eyeCore);

    const eyeHalo = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.068, 0.006, 8, 24)),
      mats.darknessFlamePurple,
    );
    eyeHalo.position.set(0, 0.148, 0);
    sword.add(eyeHalo);

    // Tall obsidian cosmic blade with glowing violet edges & crimson fuller spine
    const bladeCore = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.072, 1.18, 0.018)),
      mats.darknessBladeObsidian,
    );
    bladeCore.position.y = 0.76;
    bladeCore.castShadow = true;
    sword.add(bladeCore);

    const bladeEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.104, 1.14, 0.008)),
      mats.darknessFlamePurple,
    );
    bladeEdge.position.y = 0.76;
    sword.add(bladeEdge);

    const bladeSpine = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.018, 1.02, 0.024)),
      mats.darknessFlameRed,
    );
    bladeSpine.position.y = 0.72;
    sword.add(bladeSpine);

    const bladeTip = new THREE.Mesh(
      reg(new THREE.ConeGeometry(0.056, 0.24, 4)),
      mats.darknessFlamePurple,
    );
    bladeTip.scale.set(1.0, 1.0, 0.3);
    bladeTip.rotation.y = Math.PI / 4;
    bladeTip.position.y = 1.46;
    sword.add(bladeTip);

    const runeCollar = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.092, 0.006, 8, 24)),
      mats.darknessFlamePurple,
    );
    runeCollar.rotation.x = Math.PI / 2;
    runeCollar.position.y = 0.42;
    sword.add(runeCollar);

    return sword;
  }

  if (
    swordId === CITADEL_SSS_SOVEREIGN_SWORD_ID ||
    swordId === CITADEL_TITAN_CLEAVER_ID ||
    swordId === CITADEL_FOUNDING_GREATSWORD_ID ||
    swordId === CITADEL_ECLIPSE_SOVEREIGN_SWORD_ID
  ) {
    const sovereign = new THREE.Group();
    const grip = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(0.019, 0.017, 0.27, 12)),
      mats.gripLeather,
    );
    grip.castShadow = true;
    sovereign.add(grip);

    const pommel = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.036, 0)),
      mats.proHoodieGoldTrim,
    );
    pommel.position.y = -0.15;
    sovereign.add(pommel);

    const guard = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.38, 0.034, 0.052)),
      mats.proHoodieGoldTrim,
    );
    guard.position.y = 0.135;
    sovereign.add(guard);

    const gem = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.034, 1)),
      mats.warBossVioletGlow,
    );
    gem.position.set(0, 0.145, 0.018);
    sovereign.add(gem);

    const bladeCore = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.068, 1.18, 0.017)),
      mats.darknessBladeObsidian,
    );
    bladeCore.position.y = 0.76;
    bladeCore.castShadow = true;
    sovereign.add(bladeCore);

    const goldEdge = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.095, 1.15, 0.008)),
      mats.proHoodieGoldTrim,
    );
    goldEdge.position.y = 0.76;
    sovereign.add(goldEdge);

    const tip = new THREE.Mesh(
      reg(new THREE.ConeGeometry(0.052, 0.24, 4)),
      mats.warBossVioletGlow,
    );
    tip.scale.set(1.0, 1.0, 0.32);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 1.45;
    sovereign.add(tip);

    const halo = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.092, 0.006, 8, 22)),
      mats.warBossVioletGlow,
    );
    halo.position.set(0, 0.36, 0);
    halo.rotation.x = Math.PI / 2;
    sovereign.add(halo);

    const light = new THREE.PointLight(0xfacc15, 2.2, 4.8, 1.7);
    light.position.set(0, 0.75, 0.06);
    sovereign.add(light);
    return sovereign;
  }

  if (swordId === CITADEL_AMETHYST_KATANA_ID) {
    return createSwordModelById(KATANA_SWORD_ID, mats, disposables);
  }
  if (swordId === CITADEL_CRIMSON_GREATSWORD_ID) {
    return createSwordModelById(DARKNESS_SWORD_ID, mats, disposables);
  }

  const isDamascus = swordId === DAMASCUS_SWORD_ID || swordId === CITADEL_IRON_DAGGER_ID;
  const isCitadel = swordId === CITADEL_SABRE_ID || swordId === CITADEL_GUARD_SABRE_ID;
  const isGuardian = swordId === GUARDIAN_SWORD_ID;
  const isSlayer = swordId === GUARDIAN_SLAYER_SWORD_ID;
  const isBrooks = swordId === BROOKS_SWORD_ID;
  const isDarknessKing = swordId === DARKNESS_KING_SWORD_ID;
  const isOdo = swordId === ODO_SWORD_ID;
  const isVoidDestroyer = swordId === VOID_DESTROYER_SWORD_ID;

  const bladeMat = isVoidDestroyer
    ? mats.darknessBladeObsidian
    : isOdo
      ? mats.darknessBladeObsidian
      : isDarknessKing
        ? mats.darknessBladeObsidian
        : isBrooks
          ? mats.brooksBladeObsidian
          : isSlayer
            ? mats.guardianSlayerBladeBlack
            : isGuardian
              ? mats.guardianBladeSilver
              : isCitadel
                ? mats.citadelBladeGold
                : isDamascus
                  ? mats.damascusBladeSteel
                  : mats.bladeSteel;
  const guardMat = isVoidDestroyer
    ? mats.warBossIronMat
    : isOdo
      ? mats.proHoodieGoldTrim
      : isDarknessKing
        ? mats.warBossIronMat
        : isBrooks
          ? mats.brooksGuardCrimson
          : isSlayer
            ? mats.guardianSlayerSilverEdge
            : isGuardian
              ? mats.guardianHoodieSilver
              : isCitadel || isDamascus
                ? mats.guardBrass
                : mats.guardSteel;

  const sword = new THREE.Group();

  const gripGeo = reg(
    new THREE.CylinderGeometry(
      0.019,
      0.017,
      isVoidDestroyer || isOdo || isGuardian || isSlayer || isBrooks ? 0.25 : 0.19,
      12,
    ),
  );
  const grip = new THREE.Mesh(gripGeo, mats.gripLeather);
  grip.castShadow = true;
  sword.add(grip);

  const ringGeo = reg(new THREE.TorusGeometry(0.0195, 0.0035, 6, 12));
  ringGeo.rotateX(Math.PI / 2);
  for (const ry of [-0.055, 0.0, 0.055]) {
    const ring = new THREE.Mesh(
      ringGeo,
      isVoidDestroyer
        ? mats.darknessFlamePurple
        : isOdo || isBrooks
          ? mats.proHoodieGoldTrim
          : isSlayer
            ? mats.guardianSlayerSilverEdge
            : mats.gripLeather,
    );
    ring.position.y = ry;
    sword.add(ring);
  }

  const pommelCollar = new THREE.Mesh(
    reg(new THREE.CylinderGeometry(0.024, 0.019, 0.022, 10)),
    guardMat,
  );
  pommelCollar.position.y = -0.105;
  sword.add(pommelCollar);

  const pommelGeo = reg(new THREE.OctahedronGeometry(0.028, 1));
  pommelGeo.scale(1.0, 0.78, 0.72);
  const pommel = new THREE.Mesh(
    pommelGeo,
    isVoidDestroyer
      ? mats.warBossVioletGlow
      : isOdo
        ? mats.brooksFireCore
        : isDarknessKing
          ? mats.darknessFlamePurple
          : isBrooks
            ? mats.brooksFireCore
            : isSlayer
              ? mats.guardianSlayerBlueGlow
              : isGuardian
                ? mats.guardianHoodieCyanGlow
                : guardMat,
  );
  pommel.position.y = -0.128;
  pommel.castShadow = true;
  sword.add(pommel);

  const guardW = isVoidDestroyer
    ? 0.4
    : isOdo
      ? 0.37
      : isDarknessKing
        ? 0.34
        : isBrooks
          ? 0.31
          : isGuardian
            ? 0.3
            : isSlayer
              ? 0.27
              : isCitadel
                ? 0.25
                : isDamascus
                  ? 0.23
                  : 0.21;
  const guard = new THREE.Mesh(reg(new THREE.BoxGeometry(guardW, 0.032, 0.048)), guardMat);
  guard.position.y = 0.105;
  guard.castShadow = true;
  sword.add(guard);

  const tipCapGeo = reg(new THREE.CylinderGeometry(0.014, 0.014, 0.038, 8));
  tipCapGeo.rotateX(Math.PI / 2);
  const leftCap = new THREE.Mesh(tipCapGeo, guardMat);
  leftCap.position.set(-guardW * 0.5, 0.105, 0);
  const rightCap = new THREE.Mesh(tipCapGeo, guardMat);
  rightCap.position.set(guardW * 0.5, 0.105, 0);
  sword.add(leftCap, rightCap);

  const bladeShape = new THREE.Shape();
  if (isCitadel) {
    bladeShape.moveTo(-0.024, 0);
    bladeShape.quadraticCurveTo(-0.044, 0.42, -0.01, 0.78);
    bladeShape.lineTo(0.018, 0.65);
    bladeShape.quadraticCurveTo(0.016, 0.35, 0.026, 0);
  } else {
    const halfW = isVoidDestroyer
      ? 0.046
      : isOdo
        ? 0.041
        : isDarknessKing
          ? 0.038
          : isGuardian
            ? 0.034
            : isBrooks
              ? 0.033
              : isSlayer
                ? 0.03
                : 0.024;
    const len = isVoidDestroyer
      ? 1.09
      : isOdo
        ? 1.04
        : isDarknessKing
          ? 0.96
          : isGuardian
            ? 0.92
            : isBrooks
              ? 0.9
              : isSlayer
                ? 0.84
                : isDamascus
                  ? 0.77
                  : 0.72;
    const mid = isVoidDestroyer
      ? 0.87
      : isOdo
        ? 0.84
        : isDarknessKing
          ? 0.76
          : isGuardian
            ? 0.74
            : isBrooks
              ? 0.7
              : isSlayer
                ? 0.67
                : isDamascus
                  ? 0.6
                  : 0.56;
    bladeShape.moveTo(-halfW, 0);
    bladeShape.lineTo(-halfW * 0.82, mid);
    bladeShape.lineTo(0, len);
    bladeShape.lineTo(halfW * 0.82, mid);
    bladeShape.lineTo(halfW, 0);
  }
  bladeShape.closePath();

  const bladeGeo = reg(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth:
        isVoidDestroyer || isOdo || isDarknessKing || isGuardian || isBrooks
          ? 0.014
          : isSlayer
            ? 0.0095
            : 0.008,
      bevelEnabled: true,
      bevelThickness: 0.0048,
      bevelSize: 0.0058,
      bevelSegments: 2,
    }),
  );
  bladeGeo.translate(0, 0.115, -0.004);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.castShadow = true;
  blade.receiveShadow = true;
  sword.add(blade);

  const fuller = new THREE.Mesh(
    reg(
      new THREE.BoxGeometry(
        isVoidDestroyer || isOdo || isDarknessKing || isGuardian || isSlayer || isBrooks
          ? 0.015
          : 0.009,
        isVoidDestroyer
          ? 0.82
          : isOdo
            ? 0.76
            : isDarknessKing
              ? 0.68
              : isGuardian || isBrooks
                ? 0.64
                : isSlayer
                  ? 0.58
                  : 0.48,
        0.025,
      ),
    ),
    isVoidDestroyer
      ? mats.warBossVioletGlow
      : isOdo
        ? mats.proHoodieGoldTrim
        : isDarknessKing
          ? mats.darknessFlameRed
          : isBrooks
            ? mats.brooksFireCore
            : isSlayer
              ? mats.guardianSlayerBlueGlow
              : isGuardian
                ? mats.guardianHoodieCyanGlow
                : guardMat,
  );
  fuller.position.set(
    0,
    isVoidDestroyer
      ? 0.55
      : isOdo
        ? 0.52
        : isDarknessKing
          ? 0.48
          : isGuardian || isBrooks
            ? 0.45
            : isSlayer
              ? 0.42
              : 0.38,
    0,
  );
  sword.add(fuller);

  if (isVoidDestroyer) {
    // Legendary Void Destroyer Sword: pitch-black obsidian greatsword surging with
    // purple energy edges, serrated black crossguard wings, 6 glowing runes, floating void halo,
    // dark flame fins, orbiting embers, and crackling jagged purple lightning arcs.
    const edgeGeo = reg(new THREE.BoxGeometry(0.008, 0.86, 0.018));
    const leftVoidEdge = new THREE.Mesh(edgeGeo, mats.warBossVioletGlow);
    leftVoidEdge.position.set(-0.043, 0.55, 0);
    const rightVoidEdge = new THREE.Mesh(edgeGeo, mats.darknessFlamePurple);
    rightVoidEdge.position.set(0.043, 0.55, 0);

    const wingGeo = reg(new THREE.ConeGeometry(0.025, 0.165, 4));
    const leftWing = new THREE.Mesh(wingGeo, mats.warBossIronMat);
    leftWing.position.set(-guardW * 0.52, 0.175, 0);
    leftWing.rotation.z = 0.78;
    const rightWing = new THREE.Mesh(wingGeo, mats.warBossIronMat);
    rightWing.position.set(guardW * 0.52, 0.175, 0);
    rightWing.rotation.z = -0.78;

    const spikeGeo = reg(new THREE.ConeGeometry(0.014, 0.095, 4));
    const leftSpike = new THREE.Mesh(spikeGeo, mats.warBossVioletGlow);
    leftSpike.position.set(-guardW * 0.36, 0.155, 0);
    leftSpike.rotation.z = 0.32;
    const rightSpike = new THREE.Mesh(spikeGeo, mats.warBossVioletGlow);
    rightSpike.position.set(guardW * 0.36, 0.155, 0);
    rightSpike.rotation.z = -0.32;

    const lowerWingGeo = reg(new THREE.ConeGeometry(0.016, 0.1, 4));
    const leftLower = new THREE.Mesh(lowerWingGeo, mats.warBossIronMat);
    leftLower.position.set(-guardW * 0.4, 0.062, 0);
    leftLower.rotation.z = 2.48;
    const rightLower = new THREE.Mesh(lowerWingGeo, mats.warBossIronMat);
    rightLower.position.set(guardW * 0.4, 0.062, 0);
    rightLower.rotation.z = -2.48;

    const guardCoreGem = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.038, 0)),
      mats.warBossVioletGlow,
    );
    guardCoreGem.position.set(0, 0.108, 0);

    const haloRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.072, 0.0055, 8, 24)),
      mats.darknessFlamePurple,
    );
    haloRing.position.set(0, 0.108, 0);

    const runeGeo = reg(new THREE.OctahedronGeometry(0.012, 0));
    runeGeo.scale(0.82, 1.95, 0.65);
    for (let r = 0; r < 6; r++) {
      const rune = new THREE.Mesh(
        runeGeo,
        r % 2 === 0 ? mats.warBossVioletGlow : mats.darknessFlamePurple,
      );
      rune.position.set(0, 0.24 + r * 0.132, 0.014);
      sword.add(rune);
    }

    // Dark flame fins (alternating pitch-black obsidian smoke & deep purple void flame)
    const tipFlameGeo = reg(new THREE.ConeGeometry(0.036, 0.3, 5));
    tipFlameGeo.scale(1.0, 1.0, 0.46);
    const tipFlame = new THREE.Mesh(tipFlameGeo, mats.darknessFlamePurple);
    tipFlame.position.set(0, 1.14, 0);

    const flameFinGeo = reg(new THREE.ConeGeometry(0.026, 0.16, 4));
    flameFinGeo.scale(0.88, 1.0, 0.44);
    const flameFins: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const finMat = i % 3 === 0 ? mats.darknessBladeObsidian : mats.darknessFlamePurple;
      const fin = new THREE.Mesh(flameFinGeo, finMat);
      const yPos = 0.22 + i * 0.07;
      fin.position.set(side * 0.048, yPos, ((i % 3) - 1) * 0.009);
      fin.rotation.z = side * -0.46;
      fin.userData.baseX = fin.position.x;
      fin.userData.baseY = yPos;
      fin.userData.phase = i * 0.9;
      fin.userData.side = side;
      flameFins.push(fin);
      sword.add(fin);
    }
    flameFins.push(tipFlame);
    tipFlame.userData.baseX = 0;
    tipFlame.userData.baseY = 1.14;
    tipFlame.userData.phase = 0.3;
    tipFlame.userData.side = 0;

    // Orbiting dark-purple energy embers
    const emberGeo = reg(new THREE.OctahedronGeometry(0.013, 0));
    const embers: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const ember = new THREE.Mesh(
        emberGeo,
        i % 2 === 0 ? mats.warBossVioletGlow : mats.darknessFlamePurple,
      );
      const yPos = 0.22 + i * 0.074;
      const angle = i * 1.18;
      ember.position.set(Math.cos(angle) * 0.072, yPos, Math.sin(angle) * 0.056);
      ember.userData.baseY = yPos;
      ember.userData.angle = angle;
      ember.userData.speed = 2.4 + (i % 4) * 0.52;
      embers.push(ember);
      sword.add(ember);
    }

    // Crackling jagged purple lightning arcs wrapping along the obsidian blade
    const boltGeo = reg(new THREE.BoxGeometry(0.0055, 0.145, 0.0055));
    const lightningArcs: THREE.Mesh[] = [];
    for (let b = 0; b < 6; b++) {
      const bolt = new THREE.Mesh(boltGeo, mats.warBossVioletGlow);
      const side = b % 2 === 0 ? -1 : 1;
      const yPos = 0.28 + b * 0.135;
      bolt.position.set(side * 0.052, yPos, (b % 2 === 0 ? 1 : -1) * 0.018);
      bolt.rotation.set(0.22 * side, b * 0.5, side * 0.58);
      bolt.userData.baseY = yPos;
      bolt.userData.phase = b * 1.73;
      bolt.userData.side = side;
      lightningArcs.push(bolt);
      sword.add(bolt);
    }

    const voidPurpleLight = new THREE.PointLight(0x9333ea, 2.7, 5.6, 1.7);
    voidPurpleLight.position.set(0.03, 0.64, 0.08);
    const voidSparkLight = new THREE.PointLight(0xd946ef, 1.7, 4.4, 1.9);
    voidSparkLight.position.set(-0.03, 0.45, -0.06);
    sword.add(
      leftVoidEdge,
      rightVoidEdge,
      leftWing,
      rightWing,
      leftSpike,
      rightSpike,
      leftLower,
      rightLower,
      guardCoreGem,
      haloRing,
      tipFlame,
      voidPurpleLight,
      voidSparkLight,
    );
    sword.userData.brooksFlameFins = flameFins;
    sword.userData.brooksEmbers = embers;
    sword.userData.brooksFireLight = voidPurpleLight;
    sword.userData.darknessRedLight = voidSparkLight;
    sword.userData.odoHaloRing = haloRing;
    sword.userData.voidLightningArcs = lightningArcs;
  } else if (isOdo) {
    // Legendary ODO Sovereign Blade: imperial obsidian-gold-crimson odachi with winged guard,
    // glowing fuller runes, floating crown halo, plasma edge fins, starlight embers, and warm dual light.
    const edgeGeo = reg(new THREE.BoxGeometry(0.007, 0.82, 0.017));
    const leftGoldEdge = new THREE.Mesh(edgeGeo, mats.brooksFireCore);
    leftGoldEdge.position.set(-0.039, 0.53, 0);
    const rightCrimsonEdge = new THREE.Mesh(edgeGeo, mats.darknessFlameRed);
    rightCrimsonEdge.position.set(0.039, 0.53, 0);

    const wingGeo = reg(new THREE.ConeGeometry(0.022, 0.145, 4));
    const leftWing = new THREE.Mesh(wingGeo, mats.proHoodieGoldTrim);
    leftWing.position.set(-guardW * 0.52, 0.165, 0);
    leftWing.rotation.z = 0.74;
    const rightWing = new THREE.Mesh(wingGeo, mats.proHoodieGoldTrim);
    rightWing.position.set(guardW * 0.52, 0.165, 0);
    rightWing.rotation.z = -0.74;

    const lowerWingGeo = reg(new THREE.ConeGeometry(0.015, 0.09, 4));
    const leftLower = new THREE.Mesh(lowerWingGeo, mats.warBossIronMat);
    leftLower.position.set(-guardW * 0.38, 0.068, 0);
    leftLower.rotation.z = 2.45;
    const rightLower = new THREE.Mesh(lowerWingGeo, mats.warBossIronMat);
    rightLower.position.set(guardW * 0.38, 0.068, 0);
    rightLower.rotation.z = -2.45;

    const guardCoreGem = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.034, 0)),
      mats.darknessFlameRed,
    );
    guardCoreGem.position.set(0, 0.105, 0);

    const haloRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.064, 0.005, 8, 24)),
      mats.brooksFireCore,
    );
    haloRing.position.set(0, 0.105, 0);

    const runeGeo = reg(new THREE.OctahedronGeometry(0.011, 0));
    runeGeo.scale(0.85, 1.8, 0.6);
    for (let r = 0; r < 5; r++) {
      const rune = new THREE.Mesh(
        runeGeo,
        r % 2 === 0 ? mats.brooksFireCore : mats.darknessFlameRed,
      );
      rune.position.set(0, 0.25 + r * 0.14, 0.013);
      sword.add(rune);
    }

    const tipFlameGeo = reg(new THREE.ConeGeometry(0.032, 0.27, 5));
    tipFlameGeo.scale(1.0, 1.0, 0.45);
    const tipFlame = new THREE.Mesh(tipFlameGeo, mats.brooksFireCore);
    tipFlame.position.set(0, 1.08, 0);

    const flameFinGeo = reg(new THREE.ConeGeometry(0.024, 0.145, 4));
    flameFinGeo.scale(0.84, 1.0, 0.42);
    const flameFins: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const finMat = i % 2 === 0 ? mats.brooksFireCore : mats.darknessFlameRed;
      const fin = new THREE.Mesh(flameFinGeo, finMat);
      const yPos = 0.22 + i * 0.068;
      fin.position.set(side * 0.044, yPos, ((i % 3) - 1) * 0.007);
      fin.rotation.z = side * -0.42;
      fin.userData.baseX = fin.position.x;
      fin.userData.baseY = yPos;
      fin.userData.phase = i * 0.82;
      fin.userData.side = side;
      flameFins.push(fin);
      sword.add(fin);
    }
    flameFins.push(tipFlame);
    tipFlame.userData.baseX = 0;
    tipFlame.userData.baseY = 1.08;
    tipFlame.userData.phase = 0.2;
    tipFlame.userData.side = 0;

    const emberGeo = reg(new THREE.OctahedronGeometry(0.012, 0));
    const embers: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const ember = new THREE.Mesh(
        emberGeo,
        i % 2 === 0 ? mats.brooksFireCore : mats.darknessFlameRed,
      );
      const yPos = 0.22 + i * 0.072;
      const angle = i * 1.15;
      ember.position.set(Math.cos(angle) * 0.065, yPos, Math.sin(angle) * 0.05);
      ember.userData.baseY = yPos;
      ember.userData.angle = angle;
      ember.userData.speed = 2.0 + (i % 4) * 0.45;
      embers.push(ember);
      sword.add(ember);
    }

    const odoGoldLight = new THREE.PointLight(0xf59e0b, 2.2, 5.2, 1.8);
    odoGoldLight.position.set(0.04, 0.62, 0.08);
    const odoCrimsonLight = new THREE.PointLight(0xef4444, 1.8, 4.6, 1.8);
    odoCrimsonLight.position.set(-0.04, 0.48, -0.06);
    sword.add(
      leftGoldEdge,
      rightCrimsonEdge,
      leftWing,
      rightWing,
      leftLower,
      rightLower,
      guardCoreGem,
      haloRing,
      tipFlame,
      odoGoldLight,
      odoCrimsonLight,
    );
    sword.userData.brooksFlameFins = flameFins;
    sword.userData.brooksEmbers = embers;
    sword.userData.brooksFireLight = odoGoldLight;
    sword.userData.darknessRedLight = odoCrimsonLight;
    sword.userData.odoHaloRing = haloRing;
  } else if (isDarknessKing) {
    // Pitch-black obsidian greatsword wreathed in red & purple flames, embers, horned guard & abyssal light
    const edgeGeo = reg(new THREE.BoxGeometry(0.0065, 0.74, 0.016));
    const leftRedEdge = new THREE.Mesh(edgeGeo, mats.darknessFlameRed);
    leftRedEdge.position.set(-0.036, 0.49, 0);
    const rightPurpleEdge = new THREE.Mesh(edgeGeo, mats.darknessFlamePurple);
    rightPurpleEdge.position.set(0.036, 0.49, 0);

    const hornGeo = reg(new THREE.ConeGeometry(0.018, 0.11, 5));
    const leftHorn = new THREE.Mesh(hornGeo, mats.warBossIronMat);
    leftHorn.position.set(-guardW * 0.49, 0.148, 0);
    leftHorn.rotation.z = 0.62;
    const rightHorn = new THREE.Mesh(hornGeo, mats.warBossIronMat);
    rightHorn.position.set(guardW * 0.49, 0.148, 0);
    rightHorn.rotation.z = -0.62;

    const guardCoreGem = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.03, 0)),
      mats.darknessFlameRed,
    );
    guardCoreGem.position.set(0, 0.105, 0);

    const tipFlameGeo = reg(new THREE.ConeGeometry(0.028, 0.24, 5));
    tipFlameGeo.scale(1.0, 1.0, 0.48);
    const tipFlame = new THREE.Mesh(tipFlameGeo, mats.darknessFlamePurple);
    tipFlame.position.set(0, 0.99, 0);

    const flameFinGeo = reg(new THREE.ConeGeometry(0.024, 0.14, 4));
    flameFinGeo.scale(0.88, 1.0, 0.44);
    const flameFins: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const finMat = i % 2 === 0 ? mats.darknessFlameRed : mats.darknessFlamePurple;
      const fin = new THREE.Mesh(flameFinGeo, finMat);
      const yPos = 0.2 + i * 0.064;
      fin.position.set(side * 0.04, yPos, ((i % 3) - 1) * 0.008);
      fin.rotation.z = side * -0.46;
      fin.userData.baseX = fin.position.x;
      fin.userData.baseY = yPos;
      fin.userData.phase = i * 0.78;
      fin.userData.side = side;
      flameFins.push(fin);
      sword.add(fin);
    }
    flameFins.push(tipFlame);
    tipFlame.userData.baseX = 0;
    tipFlame.userData.baseY = 0.99;
    tipFlame.userData.phase = 0.35;
    tipFlame.userData.side = 0;

    const emberGeo = reg(new THREE.OctahedronGeometry(0.012, 0));
    const embers: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const ember = new THREE.Mesh(
        emberGeo,
        i % 2 === 0 ? mats.darknessFlameRed : mats.darknessFlamePurple,
      );
      const yPos = 0.22 + i * 0.066;
      const angle = i * 1.08;
      ember.position.set(Math.cos(angle) * 0.06, yPos, Math.sin(angle) * 0.048);
      ember.userData.baseY = yPos;
      ember.userData.angle = angle;
      ember.userData.speed = 1.8 + (i % 4) * 0.45;
      embers.push(ember);
      sword.add(ember);
    }

    const abyssRedLight = new THREE.PointLight(0xff1e42, 2.0, 4.8, 1.8);
    abyssRedLight.position.set(-0.04, 0.56, 0.07);
    const abyssPurpleLight = new THREE.PointLight(0xa855f7, 2.1, 5.0, 1.8);
    abyssPurpleLight.position.set(0.04, 0.62, -0.05);
    sword.add(
      leftRedEdge,
      rightPurpleEdge,
      leftHorn,
      rightHorn,
      guardCoreGem,
      tipFlame,
      abyssRedLight,
      abyssPurpleLight,
    );
    sword.userData.brooksFlameFins = flameFins;
    sword.userData.brooksEmbers = embers;
    sword.userData.brooksFireLight = abyssPurpleLight;
    sword.userData.darknessRedLight = abyssRedLight;
  } else if (isBrooks) {
    // Glowing fire cutting edges, winged crimson-gold guard, dynamic flame fins, embers & fire point light
    const fireEdgeGeo = reg(new THREE.BoxGeometry(0.007, 0.69, 0.016));
    const leftFireEdge = new THREE.Mesh(fireEdgeGeo, mats.brooksFireCore);
    leftFireEdge.position.set(-0.032, 0.46, 0);
    const rightFireEdge = new THREE.Mesh(fireEdgeGeo, mats.brooksFireCore);
    rightFireEdge.position.set(0.032, 0.46, 0);

    const guardWingGeo = reg(new THREE.ConeGeometry(0.018, 0.085, 4));
    const leftWing = new THREE.Mesh(guardWingGeo, mats.proHoodieGoldTrim);
    leftWing.position.set(-guardW * 0.48, 0.138, 0);
    leftWing.rotation.z = 0.55;
    const rightWing = new THREE.Mesh(guardWingGeo, mats.proHoodieGoldTrim);
    rightWing.position.set(guardW * 0.48, 0.138, 0);
    rightWing.rotation.z = -0.55;

    const tipFlameGeo = reg(new THREE.ConeGeometry(0.026, 0.22, 5));
    tipFlameGeo.scale(1.0, 1.0, 0.48);
    const tipFlame = new THREE.Mesh(tipFlameGeo, mats.brooksFireCore);
    tipFlame.position.set(0, 0.93, 0);

    const guardCoreGem = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.026, 0)),
      mats.brooksFireCore,
    );
    guardCoreGem.position.set(0, 0.105, 0);

    const flameFinGeo = reg(new THREE.ConeGeometry(0.022, 0.13, 4));
    flameFinGeo.scale(0.85, 1.0, 0.42);
    const flameFins: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const fin = new THREE.Mesh(flameFinGeo, mats.brooksFlameOuter);
      const yPos = 0.2 + i * 0.068;
      fin.position.set(side * 0.036, yPos, (i % 3 - 1) * 0.008);
      fin.rotation.z = side * -0.45;
      fin.userData.baseX = fin.position.x;
      fin.userData.baseY = yPos;
      fin.userData.phase = i * 0.85;
      fin.userData.side = side;
      flameFins.push(fin);
      sword.add(fin);
    }
    flameFins.push(tipFlame);
    tipFlame.userData.baseX = 0;
    tipFlame.userData.baseY = 0.93;
    tipFlame.userData.phase = 0.2;
    tipFlame.userData.side = 0;

    const emberGeo = reg(new THREE.OctahedronGeometry(0.011, 0));
    const embers: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const ember = new THREE.Mesh(emberGeo, mats.brooksFireCore);
      const yPos = 0.22 + i * 0.072;
      const angle = i * 1.15;
      ember.position.set(Math.cos(angle) * 0.055, yPos, Math.sin(angle) * 0.045);
      ember.userData.baseY = yPos;
      ember.userData.angle = angle;
      ember.userData.speed = 1.6 + (i % 4) * 0.45;
      embers.push(ember);
      sword.add(ember);
    }

    const fireLight = new THREE.PointLight(0xff5a18, 2.2, 4.8, 1.8);
    fireLight.position.set(0, 0.56, 0.06);
    sword.add(
      leftFireEdge,
      rightFireEdge,
      leftWing,
      rightWing,
      tipFlame,
      guardCoreGem,
      fireLight,
    );
    sword.userData.brooksFlameFins = flameFins;
    sword.userData.brooksEmbers = embers;
    sword.userData.brooksFireLight = fireLight;
  } else if (isSlayer) {
    // Unique Ultimate Blue Energy Blade: glowing blue energy cutting edges, core runes & silver guard framing
    const energyEdgeGeo = reg(new THREE.BoxGeometry(0.0065, 0.65, 0.015));
    const leftEnergyEdge = new THREE.Mesh(energyEdgeGeo, mats.guardianSlayerBlueGlow);
    leftEnergyEdge.position.set(-0.029, 0.44, 0);
    const rightEnergyEdge = new THREE.Mesh(energyEdgeGeo, mats.guardianSlayerBlueGlow);
    rightEnergyEdge.position.set(0.029, 0.44, 0);

    const tipAuraGeo = reg(new THREE.ConeGeometry(0.022, 0.18, 4));
    tipAuraGeo.scale(1.0, 1.0, 0.42);
    const tipAura = new THREE.Mesh(tipAuraGeo, mats.guardianSlayerBlueGlow);
    tipAura.position.set(0, 0.85, 0);

    const silverRailGeo = reg(new THREE.BoxGeometry(0.005, 0.56, 0.019));
    const leftRail = new THREE.Mesh(silverRailGeo, mats.guardianSlayerSilverEdge);
    leftRail.position.set(-0.018, 0.41, 0);
    const rightRail = new THREE.Mesh(silverRailGeo, mats.guardianSlayerSilverEdge);
    rightRail.position.set(0.018, 0.41, 0);

    const gem = new THREE.Mesh(reg(new THREE.OctahedronGeometry(0.023, 0)), mats.guardianSlayerBlueGlow);
    gem.position.set(0, 0.105, 0);
    sword.add(leftEnergyEdge, rightEnergyEdge, tipAura, leftRail, rightRail, gem);
  } else if (isGuardian) {
    const coreGem = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.022, 0)),
      mats.guardianHoodieCyanGlow,
    );
    coreGem.position.set(0, 0.105, 0);
    sword.add(coreGem);
  }

  return sword;
}

export function createBasicSwordModel(
  mats: EquipmentMaterialSet,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  return createSwordModelById(BASIC_SWORD_ID, mats, disposables);
}

export function createHoodieDisplayModel(
  hoodieId: string,
  mats: EquipmentMaterialSet,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const reg = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  let fabricMat = mats.hoodieFabric;
  let ribMat = mats.hoodieRib;
  if (hoodieId === ALEPPO_HOODIE_ID) {
    fabricMat = mats.aleppoHoodieFabric;
    ribMat = mats.aleppoHoodieRib;
  } else if (hoodieId === DAMASCUS_ROYAL_HOODIE_ID) {
    fabricMat = mats.damascusRoyalHoodieFabric;
    ribMat = mats.damascusRoyalHoodieRib;
  } else if (hoodieId === CITADEL_WARDEN_HOODIE_ID) {
    fabricMat = mats.citadelWardenHoodieFabric;
    ribMat = mats.citadelWardenHoodieRib;
  } else if (hoodieId === GUARDIAN_HOODIE_ID) {
    fabricMat = mats.guardianHoodieFabric;
    ribMat = mats.guardianHoodieRib;
  } else if (hoodieId === GUARDIAN_HUNTER_HOODIE_ID) {
    fabricMat = mats.guardianHunterFabric;
    ribMat = mats.guardianHunterRib;
  } else if (hoodieId === PRO_HOODIE_ID) {
    fabricMat = mats.proHoodieFabric;
    ribMat = mats.proHoodieRib;
  } else if (hoodieId === DARKNESS_KING_HOODIE_ID || hoodieId === ASTRAL_TITAN_HOODIE_ID) {
    fabricMat = mats.darknessHoodieFabric;
    ribMat = mats.darknessHoodieRib;
  } else if (hoodieId === KATANA_HOODIE_ID) {
    fabricMat = mats.katanaHoodieFabric;
    ribMat = mats.katanaHoodieRib;
  } else if (hoodieId === SHADOW_HOODIE_ID) {
    fabricMat = mats.shadowHoodieFabric;
    ribMat = mats.shadowHoodieRib;
  } else if (hoodieId === DARKNESS_HOODIE_ID) {
    fabricMat = mats.darknessGatedHoodieFabric;
    ribMat = mats.darknessGatedHoodieRib;
  } else if (hoodieId === INFINITY_HOODIE_ID) {
    fabricMat = mats.infinityHoodieFabric;
    ribMat = mats.infinityHoodieRib;
  } else if (hoodieId === IRON_CHAIN_HOODIE_ID) {
    fabricMat = mats.ironChainHoodieFabric;
    ribMat = mats.ironChainHoodieRib;
  } else if (hoodieId === DIMENSION_CUTTER_HOODIE_ID) {
    fabricMat = mats.dimensionHoodieFabric;
    ribMat = mats.dimensionHoodieRib;
  } else if (hoodieId === TOJI_HOODIE_ID) {
    fabricMat = mats.tojiHoodieFabric;
    ribMat = mats.tojiHoodieRib;
  } else if (hoodieId === GOJO_OUTFIT_ID) {
    fabricMat = mats.gojoOutfitFabric;
    ribMat = mats.gojoOutfitRib;
  } else if (hoodieId === WEAK_E_HOODIE_ID) {
    fabricMat = mats.weakEHoodieFabric;
    ribMat = mats.weakEHoodieRib;
  } else if (hoodieId === ROYAL_EXCLUSIVE_HOODIE_ID) {
    fabricMat = mats.royalExclusiveHoodieFabric;
    ribMat = mats.royalExclusiveHoodieRib;
  }

  const hoodie = new THREE.Group();

  const torsoGeo = reg(new THREE.CylinderGeometry(0.185, 0.165, 0.48, 18));
  torsoGeo.scale(1.18, 1, 0.72);
  const torso = new THREE.Mesh(torsoGeo, fabricMat);
  torso.position.y = 0.28;
  torso.castShadow = true;
  hoodie.add(torso);

  const foldGeo = reg(new THREE.TorusGeometry(0.172, 0.014, 8, 20));
  foldGeo.rotateX(Math.PI / 2);
  foldGeo.scale(1.15, 0.72, 1);
  for (const fy of [0.16, 0.27, 0.39]) {
    const fold = new THREE.Mesh(foldGeo, fabricMat);
    fold.position.y = fy;
    fold.rotation.z = (fy - 0.27) * 0.18;
    hoodie.add(fold);
  }

  const hemGeo = reg(new THREE.CylinderGeometry(0.168, 0.162, 0.065, 18));
  hemGeo.scale(1.18, 1, 0.72);
  const hem = new THREE.Mesh(hemGeo, ribMat);
  hem.position.y = 0.055;
  hoodie.add(hem);

  const pocketGeo = reg(new THREE.BoxGeometry(0.24, 0.145, 0.04));
  const pocket = new THREE.Mesh(pocketGeo, fabricMat);
  pocket.position.set(0, 0.17, 0.125);
  pocket.castShadow = true;
  hoodie.add(pocket);

  const shoulderGeo = reg(new THREE.CapsuleGeometry(0.068, 0.31, 6, 12));
  shoulderGeo.rotateZ(Math.PI / 2);
  const shoulders = new THREE.Mesh(shoulderGeo, fabricMat);
  shoulders.position.set(0, 0.49, 0);
  shoulders.castShadow = true;
  hoodie.add(shoulders);

  const collarGeo = reg(new THREE.TorusGeometry(0.095, 0.028, 10, 18));
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, fabricMat);
  collar.position.set(0, 0.545, -0.01);
  hoodie.add(collar);

  const hoodBackGeo = reg(
    new THREE.SphereGeometry(0.135, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
  );
  hoodBackGeo.scale(0.95, 1.0, 1.18);
  const hoodBack = new THREE.Mesh(hoodBackGeo, fabricMat);
  hoodBack.position.set(0, 0.56, -0.075);
  hoodBack.rotation.x = -0.82;
  hoodBack.castShadow = true;
  hoodie.add(hoodBack);

  const cordGeo = reg(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 6));
  const cordL = new THREE.Mesh(cordGeo, mats.hoodieCord);
  cordL.position.set(0.036, 0.44, 0.128);
  cordL.rotation.z = -0.06;
  const cordR = new THREE.Mesh(cordGeo, mats.hoodieCord);
  cordR.position.set(-0.036, 0.44, 0.128);
  cordR.rotation.z = 0.06;
  hoodie.add(cordL, cordR);

  const sleeveGeo = reg(new THREE.CylinderGeometry(0.058, 0.044, 0.42, 12));
  const cuffGeo = reg(new THREE.CylinderGeometry(0.045, 0.039, 0.055, 12));
  for (const side of [-1, 1] as const) {
    const sleeveGroup = new THREE.Group();
    sleeveGroup.position.set(side * 0.22, 0.48, 0);
    sleeveGroup.rotation.z = side * 0.24;
    const sleeve = new THREE.Mesh(sleeveGeo, fabricMat);
    sleeve.position.y = -0.2;
    sleeve.castShadow = true;
    const cuff = new THREE.Mesh(cuffGeo, ribMat);
    cuff.position.y = -0.42;
    sleeveGroup.add(sleeve, cuff);
    hoodie.add(sleeveGroup);
  }

  if (hoodieId === GUARDIAN_HUNTER_HOODIE_ID) {
    const zip = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.014, 0.42, 0.016)),
      mats.guardianHoodieSilver,
    );
    zip.position.set(0, 0.28, 0.14);
    hoodie.add(zip);

    for (const sx of [-1, 1]) {
      const clasp = new THREE.Mesh(
        reg(new THREE.BoxGeometry(0.022, 0.016, 0.016)),
        mats.guardianHoodieSilver,
      );
      clasp.position.set(sx * 0.068, 0.48, 0.125);
      hoodie.add(clasp);
    }

    const chestBadge = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.032, 0)),
      mats.guardianHunterBlueTrim,
    );
    chestBadge.scale.set(0.9, 1.25, 0.3);
    chestBadge.position.set(0.082, 0.36, 0.135);
    hoodie.add(chestBadge);

    const shoulderBand = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.42, 0.016, 0.026)),
      mats.guardianHunterBlueTrim,
    );
    shoulderBand.position.set(0, 0.52, 0);
    hoodie.add(shoulderBand);

    const backRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.056, 0.006, 6, 16)),
      mats.guardianHunterBlueTrim,
    );
    backRing.position.set(0, 0.34, -0.14);
    hoodie.add(backRing);

    const backDiamond = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.032, 0)),
      mats.guardianHunterBlueTrim,
    );
    backDiamond.scale.set(0.85, 1.3, 0.3);
    backDiamond.position.set(0, 0.34, -0.142);
    hoodie.add(backDiamond);
  } else if (hoodieId === PRO_HOODIE_ID) {
    const zip = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.014, 0.42, 0.016)),
      mats.proHoodieGoldTrim,
    );
    zip.position.set(0, 0.28, 0.14);
    hoodie.add(zip);

    const chestBadge = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.036, 0)),
      mats.proHoodieFlameTrim,
    );
    chestBadge.scale.set(0.95, 1.3, 0.32);
    chestBadge.position.set(0.082, 0.36, 0.136);
    hoodie.add(chestBadge);

    const shoulderBand = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.43, 0.018, 0.028)),
      mats.proHoodieFlameTrim,
    );
    shoulderBand.position.set(0, 0.52, 0);
    hoodie.add(shoulderBand);

    const backRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.06, 0.007, 6, 16)),
      mats.proHoodieFlameTrim,
    );
    backRing.position.set(0, 0.34, -0.14);
    hoodie.add(backRing);
  } else if (hoodieId === DARKNESS_KING_HOODIE_ID || hoodieId === ASTRAL_TITAN_HOODIE_ID) {
    const zip = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.015, 0.42, 0.016)),
      mats.darknessHoodiePurpleTrim,
    );
    zip.position.set(0, 0.28, 0.14);
    hoodie.add(zip);

    const chestBadge = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.036, 0)),
      mats.darknessFlameRed,
    );
    chestBadge.scale.set(0.95, 1.3, 0.32);
    chestBadge.position.set(0.082, 0.36, 0.136);
    hoodie.add(chestBadge);

    const shoulderBand = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.43, 0.018, 0.028)),
      mats.darknessHoodiePurpleTrim,
    );
    shoulderBand.position.set(0, 0.52, 0);
    hoodie.add(shoulderBand);

    const backRing = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.064, 0.007, 6, 16)),
      mats.darknessHoodiePurpleTrim,
    );
    backRing.position.set(0, 0.34, -0.14);
    hoodie.add(backRing);
  } else if (hoodieId === ROYAL_EXCLUSIVE_HOODIE_ID) {
    const zip = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.015, 0.43, 0.016)),
      mats.royalExclusiveGoldTrim,
    );
    zip.position.set(0, 0.28, 0.14);
    hoodie.add(zip);

    const royalCrest = new THREE.Mesh(
      reg(new THREE.OctahedronGeometry(0.038, 0)),
      mats.royalExclusiveGoldTrim,
    );
    royalCrest.scale.set(0.95, 1.35, 0.32);
    royalCrest.position.set(0.082, 0.36, 0.136);
    hoodie.add(royalCrest);

    const shoulderBand = new THREE.Mesh(
      reg(new THREE.BoxGeometry(0.44, 0.02, 0.028)),
      mats.royalExclusiveGoldTrim,
    );
    shoulderBand.position.set(0, 0.52, 0);
    hoodie.add(shoulderBand);

    const backCrown = new THREE.Mesh(
      reg(new THREE.TorusGeometry(0.066, 0.007, 6, 16)),
      mats.royalExclusiveGoldTrim,
    );
    backCrown.position.set(0, 0.34, -0.14);
    hoodie.add(backCrown);
  }

  return hoodie;
}

export function createBasicHoodieDisplayModel(
  mats: EquipmentMaterialSet,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  return createHoodieDisplayModel(BASIC_HOODIE_ID, mats, disposables);
}
