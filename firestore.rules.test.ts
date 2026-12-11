import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { FieldValue } from 'firebase/firestore';

// Minimal in-memory localStorage shim for Node verification runs
const memoryStorage = new Map<string, string>();
const localStorageShim = {
  getItem: (k: string) => memoryStorage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memoryStorage.set(k, String(v));
  },
  removeItem: (k: string) => {
    memoryStorage.delete(k);
  },
  clear: () => {
    memoryStorage.clear();
  },
};
Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageShim,
  configurable: true,
});

import {
  buildFullCloudSaveDoc,
  buildMutableCloudSavePayload,
  buildPlayerProfileRoleFields,
  cloudDocToSaveData,
  CloudSaveCoordinator,
  computeSaveContentFingerprint,
  type CloudUserIdentity,
} from './src/systems/cloudSave.ts';
import {
  buildAdminOwnerCreatePayload,
  isVerifiedCloudOwnerIdentity,
  OWNER_AUTO_SYNC_CATEGORIES,
  OWNER_EMAIL,
  OWNER_FULL_PERMISSIONS,
  PLAYER_DEFAULT_PERMISSIONS,
} from './src/systems/ownerAccount.ts';
import {
  archiveLocalBackupSave,
  chooseSafestSave,
  clearActiveSessionIfBelongsToUid,
  clearSaveData,
  createFreshSave,
  CURRENT_SAVE_SCHEMA_VERSION,
  deduplicateInventoryItems,
  deduplicateShadows,
  DEFAULT_SETTINGS,
  getOrCreateStableLocalPlayerId,
  getUidBackupStorageKey,
  getUidHealthyCheckpointStorageKey,
  getUidSaveStorageKey,
  hasRealProgress,
  isUntouchedDefaultSave,
  loadBackupSaveForUid,
  loadLocalBackupSave,
  loadSaveData,
  loadSaveDataForUid,
  normalizeSaveData,
  parseAndMigrateSaveBackup,
  persistSaveData,
  serializeSaveBackup,
  STARTING_POSITION,
} from './src/systems/storage.ts';
import type { SaveData } from './src/types/game.ts';
import {
  ALEPPO_WHETSTONE_ID,
  BROOKS_SWORD_ID,
  DAMASCUS_SILK_ID,
  DARKNESS_KING_HOODIE_ID,
  DARKNESS_KING_HOODIE_MAX_HP,
  getAllCatalogItems,
  getAllShopItems,
  ITEM_CATALOG,
  JASMINE_TONIC_ID,
  normalizeSavedItem,
  ODO_SWORD_ID,
  PRO_HOODIE_ID,
  RAGNA_SWORD_ID,
  RAGNA_TOKEN_ID,
  RINNEGAN_EYE_ID,
  SASUKE_SWORD_ID,
  SHARINGAN_EYE_ID,
  SHOP_INVENTORIES,
  syncOwnerCatalogInventory,
  syncShopCatalogInventory,
  TOJI_CURSED_SWORD_ID,
  TOJI_HOODIE_ID,
  VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL,
  VOID_DESTROYER_SWORD_ID,
} from './src/world/items.ts';
import {
  RAGNA_SHADOW_ID,
  STARTER_S_SHADOW_ID,
  STARTER_SUPPORT_SHADOW_ID,
  TOJI_SHADOW_ID,
} from './src/world/shadows.ts';
import { verifyGoogleOwnerFirebaseIdToken } from './server/auth.ts';

const MOCK_SERVER_TS = { _sentinel: 'request.time' } as unknown as FieldValue;

function buildRichSaveFixture(): SaveData {
  const fresh = createFreshSave();
  return {
    ...fresh,
    version: 4,
    playerPosition: { x: 42.5, y: 1.2, z: -18.75 },
    currentDistrict: 'قلعة حلب والمرتفعات',
    discoveredLandmarks: ['sahat-al-yasmin', 'aleppo-citadel', 'hama-norias'],
    playTimeSeconds: 1945,
    lastSavedAt: 1733300000000,
    hp: 1850,
    maxHp: 140,
    energy: 92,
    maxEnergy: 120,
    level: 14,
    xp: 4820,
    coins: 38450,
    shadowShards: 175,
    starterChestOpened: true,
    starterChestClaimed: true,
    arsenalChestClaimed: true,
    preBossGiftOpened: true,
    preBossGiftClaimed: true,
    firstGuardianDefeated: true,
    guardianClearCount: 3,
    secondBossDefeated: true,
    darknessKingClearCount: 2,
    darknessKingIntroSeen: true,
    sasukeClearCount: 2,
    unlockedAchievements: ['ach-first-chest', 'ach-first-guardian', 'ach-sasuke-slayer'],
    settings: {
      ...DEFAULT_SETTINGS,
      graphicsQuality: 'ultra',
      fov: 64,
      masterVolume: 0.9,
      timeOfDay: 'dusk',
      controlMode: 'pc',
    },
    devCoinsClaimed: true,
    voidSwordShopNotified: true,
    completedMissionIds: ['mission-starter-chest', 'mission-first-guardian', 'mission-market-run'],
    claimedBossShardRewardIds: ['founder-run-1', 'darkness-run-2'],
    bossRewardRunSeq: 5,
    bossExtractionAttempts: { 'varkon-guardian': 2, 'darkness-king': 1 },
    inventory: [
      { ...ITEM_CATALOG[VOID_DESTROYER_SWORD_ID], upgradeLevel: 3, quantity: 1 },
      { ...ITEM_CATALOG[ODO_SWORD_ID], upgradeLevel: 2, quantity: 1 },
      { ...ITEM_CATALOG[BROOKS_SWORD_ID], upgradeLevel: 2, quantity: 1 },
      { ...ITEM_CATALOG['guardian-slayer-sword'], upgradeLevel: 4, quantity: 1 },
      {
        ...ITEM_CATALOG[DARKNESS_KING_HOODIE_ID],
        upgradeLevel: 2,
        stats: {
          ...ITEM_CATALOG[DARKNESS_KING_HOODIE_ID].stats,
          defense: 55,
          hpMultiplier: 99, // legacy deprecated field that must be stripped
        },
      },
      { ...ITEM_CATALOG[PRO_HOODIE_ID], upgradeLevel: 2, quantity: 1 },
      { ...ITEM_CATALOG['guardian-hunter-hoodie'], upgradeLevel: 3, quantity: 1 },
    ],
    equipped: {
      hoodieId: DARKNESS_KING_HOODIE_ID,
      shirtId: null,
      pantsId: null,
      shoesId: null,
      swordId: VOID_DESTROYER_SWORD_ID,
      crownId: null,
    },
    shadows: [
      {
        ...fresh.shadows![0],
        id: STARTER_S_SHADOW_ID,
        rank: 'SS',
        rankAr: 'الرتبة SS',
        level: 8,
        attackPower: 420,
        hp: 1100,
        maxHp: 1200,
      },
      {
        ...fresh.shadows![1],
        id: STARTER_SUPPORT_SHADOW_ID,
        rank: 'A',
        rankAr: 'رتبة A',
        level: 5,
      },
      {
        id: 'darkness-king-shadow-1',
        sourceEnemyId: 'darkness-king',
        nameEn: 'MALAKOR — KING OF DARKNESS',
        nameAr: 'ملك الظلام',
        roleAr: 'زعيم أسطوري',
        rank: 'K',
        rankAr: 'الرتبة K · ملكي',
        kind: 'extracted',
        isBossShadow: true,
        attackPower: 2500,
        hp: 9500,
        maxHp: 9500,
        level: 10,
        extractedAt: 1733290000000,
        evolvedToKAt: 1733295000000,
        accentHex: 0x9333ea,
        abilities: ['abyss-slash', 'void-domain'],
      },
      {
        id: 'varkon-shadow-1',
        sourceEnemyId: 'varkon-guardian',
        nameEn: 'VARKON',
        nameAr: 'فاركون',
        roleAr: 'زعيم أول',
        rank: 'SSS',
        rankAr: 'الرتبة SSS',
        kind: 'extracted',
        isBossShadow: true,
        attackPower: 1400,
        hp: 4800,
        maxHp: 5000,
        level: 6,
        extractedAt: 1733280000000,
        accentHex: 0x22d3ee,
      },
    ],
    summonedShadowIds: ['darkness-king-shadow-1', STARTER_S_SHADOW_ID],
    equippedShadowId: 'darkness-king-shadow-1',
  };
}

function assertNoUndefinedOrNonFinite(val: unknown, trace = 'root'): void {
  assert.notEqual(val, undefined, `Found undefined at ${trace}`);
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `Found non-finite number ${val} at ${trace}`);
  } else if (Array.isArray(val)) {
    val.forEach((item, idx) => assertNoUndefinedOrNonFinite(item, `${trace}[${idx}]`));
  } else if (val && typeof val === 'object' && val !== MOCK_SERVER_TS) {
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      assertNoUndefinedOrNonFinite(v, `${trace}.${k}`);
    }
  }
}

function extractListFromRules(rulesSrc: string, fnName: string): string[] {
  const re = new RegExp(`function ${fnName}\\([^)]*\\)\\s*\\{[\\s\\S]*?\\[([\\s\\S]*?)\\]`);
  const match = rulesSrc.match(re);
  assert.ok(match, `Could not find array literal in rules function ${fnName}`);
  return Array.from(match[1].matchAll(/'([^']+)'/g)).map((m) => m[1]);
}

async function runSuite(): Promise<void> {
  const rootDir = process.cwd();
  const rulesSrc = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
  const blueprint = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'firebase-blueprint.json'), 'utf8'),
  ) as {
    entities: {
      PlayerSaveSlot: { required: string[] };
      PlayerProfile: { required: string[] };
      AdminOwnerRecord: { required: string[] };
    };
    firestore: Record<string, unknown>;
  };

  // 1. Structural Security Rules & Dirty Dozen Invariants Check
  assert.ok(rulesSrc.includes("rules_version = '2';"), 'Rules must use v2');
  assert.ok(
    /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/.test(rulesSrc),
    'Dirty Dozen #1: Global default-deny catch-all missing',
  );
  assert.ok(
    rulesSrc.includes('request.auth.token.email_verified == true'),
    'Dirty Dozen #3: Email verification check missing',
  );
  assert.equal(
    (rulesSrc.match(/allow list: if false;/g) ?? []).length,
    3,
    'Dirty Dozen #4: /admins, /players, and /saves must forbid list queries',
  );
  assert.equal(
    (rulesSrc.match(/allow delete: if false;/g) ?? []).length,
    4,
    'Admin records, player profiles, save slots, and redeemedCodes must forbid hard delete',
  );
  assert.ok(
    rulesSrc.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"),
    'Dirty Dozen #7: Path ID regex guard missing',
  );
  assert.ok(
    rulesSrc.includes('isParentProfileOwned(playerId)'),
    'Dirty Dozen #8: Master Gate parent profile lookup missing',
  );
  assert.ok(
    rulesSrc.includes('incoming().updatedAt == request.time'),
    'Dirty Dozen #9: Server timestamp check missing',
  );
  assert.ok(
    rulesSrc.includes('incoming().createdAt == existing().createdAt'),
    'Dirty Dozen #10: Immutable createdAt check missing',
  );
  assert.ok(
    rulesSrc.includes('(!hasRealProgress(existing()) || !isUntouchedDefault(incoming()))'),
    'Dirty Dozen #11: Anti-empty-default overwrite guard missing in rules',
  );
  assert.ok(
    rulesSrc.includes('existsAfter(/databases/$(database)/documents/players/$(playerId)/saves/backup)'),
    'Dirty Dozen #12: Atomic backup existsAfter guard missing for explicit_reset',
  );

  // 2. Exact Blueprint <-> Rules <-> Client Payload Key Sync
  const richSave = buildRichSaveFixture();
  const fullDoc = buildFullCloudSaveDoc(
    'uid_Player_ABC123',
    'main',
    richSave,
    7,
    'autosave',
    MOCK_SERVER_TS,
    MOCK_SERVER_TS,
  );
  const mutableDoc = buildMutableCloudSavePayload(richSave, 8, 'manual', MOCK_SERVER_TS);

  assertNoUndefinedOrNonFinite(fullDoc);
  assertNoUndefinedOrNonFinite(mutableDoc);

  const fullKeys = Object.keys(fullDoc).sort();
  const ruleRequiredKeys = extractListFromRules(rulesSrc, 'hasRequiredSaveKeys').sort();
  const blueprintRequiredKeys = [...blueprint.entities.PlayerSaveSlot.required].sort();
  assert.deepEqual(fullKeys, ruleRequiredKeys, 'Full cloud doc keys must match firestore.rules hasRequiredSaveKeys');
  assert.deepEqual(fullKeys, blueprintRequiredKeys, 'Full cloud doc keys must match firebase-blueprint.json required');

  const mutableKeys = Object.keys(mutableDoc).sort();
  const ruleMutableKeys = extractListFromRules(rulesSrc, 'allowedMutableSaveKeys').sort();
  assert.deepEqual(mutableKeys, ruleMutableKeys, 'Mutable cloud doc keys must match allowedMutableSaveKeys');

  // Strict integer type checks matching `is int` rules
  const intFields: Array<[string, unknown]> = [
    ['schemaVersion', fullDoc.schemaVersion],
    ['saveRevision', fullDoc.saveRevision],
    ['lastSavedAt', fullDoc.lastSavedAt],
    ['version', fullDoc.version],
    ['level', fullDoc.level],
    ['shadowShards', fullDoc.shadowShards],
    ['flags.guardianClearCount', fullDoc.flags.guardianClearCount],
    ['flags.darknessKingClearCount', fullDoc.flags.darknessKingClearCount],
    ['flags.bossRewardRunSeq', fullDoc.flags.bossRewardRunSeq],
  ];
  for (const [name, value] of intFields) {
    assert.ok(typeof value === 'number' && Number.isInteger(value), `${name} must be integer, got ${value}`);
  }

  // Native Maps & Lists check (no JSON strings)
  assert.ok(Array.isArray(fullDoc.inventory) && typeof fullDoc.inventory[0] === 'object');
  assert.ok(Array.isArray(fullDoc.shadows) && typeof fullDoc.shadows[0] === 'object');
  assert.ok(typeof fullDoc.equipped === 'object' && fullDoc.equipped !== null);
  assert.ok(typeof fullDoc.kingdomWar === 'object' && fullDoc.kingdomWar !== null);

  // 3. Reload & Remix (empty localStorage -> cloud doc restore) full roundtrip
  const restoredFromCloud = cloudDocToSaveData(fullDoc as unknown as Record<string, unknown>);
  assert.ok(restoredFromCloud, 'Cloud doc should deserialize cleanly');
  assert.equal(restoredFromCloud.level, 14);
  assert.equal(restoredFromCloud.xp, 4820);
  assert.equal(restoredFromCloud.coins, 38450);
  assert.equal(restoredFromCloud.shadowShards, 175);
  assert.equal(restoredFromCloud.devCoinsClaimed, true);
  assert.deepEqual(restoredFromCloud.completedMissionIds, [
    'mission-starter-chest',
    'mission-first-guardian',
    'mission-market-run',
  ]);
  assert.equal(restoredFromCloud.equipped.swordId, VOID_DESTROYER_SWORD_ID);
  assert.equal(restoredFromCloud.equipped.hoodieId, DARKNESS_KING_HOODIE_ID);

  const voidSword = restoredFromCloud.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID);
  assert.ok(voidSword);
  assert.equal(voidSword.upgradeLevel, 3);
  assert.equal(voidSword.stats.damage, VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL[3]);

  const dkHoodie = restoredFromCloud.inventory.find((i) => i.id === DARKNESS_KING_HOODIE_ID);
  assert.ok(dkHoodie);
  assert.equal(dkHoodie.upgradeLevel, 2);
  assert.equal(dkHoodie.stats.defense, 55);
  assert.equal(dkHoodie.stats.fixedMaxHp, DARKNESS_KING_HOODIE_MAX_HP);
  assert.equal(dkHoodie.stats.hpMultiplier, undefined);

  const dkShadow = restoredFromCloud.shadows?.find((s) => s.id === 'darkness-king-shadow-1');
  assert.ok(dkShadow);
  assert.equal(dkShadow.rank, 'K');
  assert.equal(dkShadow.level, 10);
  assert.equal(dkShadow.evolvedToKAt, 1733295000000);
  assert.deepEqual(dkShadow.abilities, ['abyss-slash', 'void-domain']);

  const starterS = restoredFromCloud.shadows?.find((s) => s.id === STARTER_S_SHADOW_ID);
  assert.equal(starterS?.rank, 'SS');
  assert.equal(starterS?.level, 8);

  // 4. Legacy v1 save migration without playerPosition (previously dropped & returned null!)
  const legacyNoPos = normalizeSaveData({
    version: 1,
    level: 6,
    xp: 900,
    coins: 5200,
    shadowShards: 44,
    completedMissionIds: ['mission-1'],
    inventory: [{ id: PRO_HOODIE_ID, upgradeLevel: 2 } as SaveData['inventory'][number]],
  });
  assert.ok(legacyNoPos, 'Legacy save missing playerPosition MUST NOT be discarded');
  assert.deepEqual(legacyNoPos.playerPosition, STARTING_POSITION);
  assert.equal(legacyNoPos.level, 6);
  assert.equal(legacyNoPos.coins, 5200);
  assert.equal(legacyNoPos.shadowShards, 44);
  assert.equal(legacyNoPos.migratedFromLegacy, true);
  assert.equal(legacyNoPos.inventory[0].upgradeLevel, 2);

  // Legacy localStorage key migration
  localStorageShim.clear();
  localStorageShim.setItem(
    'raw_city_save_v2',
    JSON.stringify({ version: 2, level: 9, coins: 9999, shadowShards: 30 }),
  );
  const migratedLocal = loadSaveData();
  assert.ok(migratedLocal);
  assert.equal(migratedLocal.level, 9);
  assert.equal(migratedLocal.coins, 9999);
  assert.equal(migratedLocal.shadowShards, 30);

  // 5. Anti-empty-default overwrite guard & backup recovery
  localStorageShim.clear();
  const wroteRich = persistSaveData(richSave);
  assert.equal(wroteRich, true);
  const blockedOverwrite = persistSaveData(createFreshSave());
  assert.equal(blockedOverwrite, false, 'Untouched default save MUST NOT overwrite progressed save');
  const stillRich = loadSaveData();
  assert.equal(stillRich?.level, 14);
  assert.equal(stillRich?.coins, 38450);

  // Corrupt primary key recovery via automatic backup
  archiveLocalBackupSave(richSave);
  localStorageShim.setItem('raw_city_save_v1', '{broken-json');
  const recovered = loadSaveData();
  assert.ok(recovered, 'Corrupt primary save should recover from backup');
  assert.equal(recovered.level, 14);
  assert.equal(recovered.shadowShards, 175);

  // Clear save preserves local backup
  clearSaveData();
  const preservedBackup = loadLocalBackupSave();
  assert.equal(preservedBackup?.level, 14);

  // 6. Reconciliation (chooseSafestSave) across Reload / Remix / Legacy / Conflict
  const fresh = createFreshSave();
  assert.equal(isUntouchedDefaultSave(fresh), true);
  assert.equal(hasRealProgress(richSave), true);

  // Remix: empty local storage + cloud save -> restores cloud
  const remixDecision = chooseSafestSave(null, restoredFromCloud);
  assert.equal(remixDecision?.source, 'remote');
  assert.equal(remixDecision?.chosen.level, 14);

  // Accidental fresh local vs progressed cloud -> restores cloud
  const antiDefault1 = chooseSafestSave(fresh, restoredFromCloud);
  assert.equal(antiDefault1?.source, 'remote');
  assert.equal(antiDefault1?.chosen.level, 14);

  // Progressed legacy local vs empty cloud -> migrates local to cloud
  const firstSignIn = chooseSafestSave(richSave, null);
  assert.equal(firstSignIn?.source, 'local');
  assert.equal(firstSignIn?.shouldUploadLocal, true);

  // Same account higher saveRevision wins
  const revOld: SaveData = { ...richSave, playerId: 'uid_1', saveRevision: 10, coins: 100 };
  const revNew: SaveData = { ...richSave, playerId: 'uid_1', saveRevision: 12, coins: 500 };
  assert.equal(chooseSafestSave(revOld, revNew)?.source, 'remote');
  assert.equal(chooseSafestSave(revNew, revOld)?.source, 'local');

  // 7. Portable backup export/import roundtrip
  const exported = serializeSaveBackup(richSave, 'uid_Player_ABC123');
  const imported = parseAndMigrateSaveBackup(exported);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.save.level, 14);
    assert.equal(imported.save.xp, 4820);
    assert.equal(imported.save.shadowShards, 175);
    assert.equal(imported.save.inventory.length, richSave.inventory.length);
  }
  assert.equal(parseAndMigrateSaveBackup('not json').ok, false);

  // 8. Stable local player ID persistence across reloads & legacy visitor ID migration
  localStorageShim.clear();
  localStorageShim.setItem('raw_city_visitor_id_v1', 'plr_legacy_777');
  assert.equal(getOrCreateStableLocalPlayerId(), 'plr_legacy_777');
  assert.equal(getOrCreateStableLocalPlayerId(), 'plr_legacy_777');

  // 9. Array capping prevents oversized Firestore docs
  const bloated: SaveData = {
    ...richSave,
    inventory: Array.from({ length: 300 }, (_, i) => ({
      ...ITEM_CATALOG['basic-sword'],
      id: `sword-${i}`,
    })),
    completedMissionIds: Array.from({ length: 260 }, (_, i) => `m-${i}`),
  };
  const cappedDoc = buildMutableCloudSavePayload(bloated, 2, 'autosave', MOCK_SERVER_TS);
  assert.equal(cappedDoc.inventory.length, 250);
  assert.equal(cappedDoc.completedMissionIds.length, 200);

  // 10. Sole Google OWNER Rules, Permissions & Anti-Impersonation Contract
  assert.equal(OWNER_EMAIL, 'haifaamohamed862@gmail.com');
  assert.ok(
    rulesSrc.includes("request.auth.token.firebase.sign_in_provider == 'google.com'"),
    'Rules must require Google Auth provider for sole OWNER',
  );
  assert.ok(
    rulesSrc.includes(`request.auth.token.email == '${OWNER_EMAIL}'`),
    'Rules must require trusted OWNER email',
  );
  assert.ok(
    rulesSrc.includes(`data.email == '${OWNER_EMAIL}'`),
    'Admin doc rule must require trusted OWNER email',
  );
  assert.ok(
    rulesSrc.includes('playerId == request.auth.uid'),
    'Player role rule must require playerId == request.auth.uid for OWNER',
  );

  const ruleProfileKeys = extractListFromRules(rulesSrc, 'hasRequiredProfileKeys').sort();
  const blueprintProfileKeys = [...blueprint.entities.PlayerProfile.required].sort();
  assert.deepEqual(
    ruleProfileKeys,
    blueprintProfileKeys,
    'PlayerProfile rules keys must match firebase-blueprint.json',
  );

  const ruleAdminKeys = extractListFromRules(rulesSrc, 'hasRequiredAdminKeys').sort();
  const blueprintAdminKeys = [...blueprint.entities.AdminOwnerRecord.required].sort();
  assert.deepEqual(
    ruleAdminKeys,
    blueprintAdminKeys,
    'AdminOwnerRecord rules keys must match firebase-blueprint.json',
  );

  const rulePermissionKeys = extractListFromRules(rulesSrc, 'isValidPermissionsMap').sort();
  assert.deepEqual(
    Object.keys(OWNER_FULL_PERMISSIONS).sort(),
    rulePermissionKeys,
    'OWNER_FULL_PERMISSIONS keys must match isValidPermissionsMap in firestore.rules',
  );
  assert.deepEqual(
    Object.keys(PLAYER_DEFAULT_PERMISSIONS).sort(),
    rulePermissionKeys,
    'PLAYER_DEFAULT_PERMISSIONS keys must match isValidPermissionsMap in firestore.rules',
  );
  assert.ok(Object.values(OWNER_FULL_PERMISSIONS).every((v) => v === true));
  assert.ok(Object.values(PLAYER_DEFAULT_PERMISSIONS).every((v) => v === false));

  const mockOwnerUid = 'VerifiedOwnerGoogleUid_01';
  const validOwnerIdentity: CloudUserIdentity = {
    uid: mockOwnerUid,
    displayName: 'Haifaa Mohamed',
    email: 'HaifaaMohamed862@GMAIL.COM',
    emailVerified: true,
    photoURL: null,
    providerId: 'google.com',
    googleVerifiedEmail: OWNER_EMAIL,
    isVerifiedOwner: true,
  };
  assert.equal(isVerifiedCloudOwnerIdentity(validOwnerIdentity), true);

  // Reject impersonation / partial-match attempts
  assert.equal(
    isVerifiedCloudOwnerIdentity({
      ...validOwnerIdentity,
      email: 'other@gmail.com',
      googleVerifiedEmail: 'other@gmail.com',
    }),
    false,
    'Different email MUST be rejected',
  );
  assert.equal(
    isVerifiedCloudOwnerIdentity({ ...validOwnerIdentity, emailVerified: false }),
    false,
    'Unverified email MUST be rejected',
  );
  assert.equal(
    isVerifiedCloudOwnerIdentity({ ...validOwnerIdentity, providerId: 'password' }),
    false,
    'Non-Google provider MUST be rejected',
  );
  assert.equal(
    isVerifiedCloudOwnerIdentity({ ...validOwnerIdentity, isAnonymous: true }),
    false,
    'Anonymous auth MUST be rejected',
  );
  assert.equal(
    isVerifiedCloudOwnerIdentity({ ...validOwnerIdentity, googleVerifiedEmail: 'other@gmail.com' }),
    false,
    'Mismatched Google provider email MUST be rejected',
  );

  // 11. Admin Payload Contract & Fail-Closed Client Profile Role Fields
  const adminPayload = buildAdminOwnerCreatePayload(
    mockOwnerUid,
    'KIRO CITY OWNER',
    ['basic-sword', 'darkness-king-hoodie', SHARINGAN_EYE_ID],
    1733300000000,
    MOCK_SERVER_TS,
    MOCK_SERVER_TS,
  );
  assertNoUndefinedOrNonFinite(adminPayload);
  assert.deepEqual(
    Object.keys(adminPayload).sort(),
    ruleAdminKeys,
    'AdminOwnerRecord payload keys must match firestore.rules hasRequiredAdminKeys',
  );
  assert.equal(adminPayload.role, 'OWNER');
  assert.equal(adminPayload.isOwner, true);
  assert.equal(adminPayload.unlimitedCoins, true);
  assert.equal(adminPayload.email, OWNER_EMAIL);
  assert.deepEqual(adminPayload.autoSyncCatalogCategories, [...OWNER_AUTO_SYNC_CATEGORIES]);
  assert.ok(adminPayload.autoSyncCatalogCategories.length <= 10);
  assert.equal(adminPayload.catalogItemCount, 3);

  // Without live verified Firebase auth.currentUser, even forged identity falls back to PLAYER
  const failClosedRole = buildPlayerProfileRoleFields(validOwnerIdentity);
  assert.equal(failClosedRole.role, 'PLAYER');
  assert.equal(failClosedRole.isOwner, false);
  assert.equal(failClosedRole.unlimitedCoins, false);

  // 12. Dynamic Current + Future Catalog Items & Resources Sync Preserving Upgraded Items
  const allCatalog = getAllCatalogItems();
  const bossExclusiveIds = new Set([RAGNA_SWORD_ID, RAGNA_TOKEN_ID, TOJI_CURSED_SWORD_ID, TOJI_HOODIE_ID]);
  assert.equal(
    allCatalog.length,
    Object.keys(ITEM_CATALOG).filter((id) => !bossExclusiveIds.has(id)).length,
  );
  assert.ok(allCatalog.some((i) => i.id === VOID_DESTROYER_SWORD_ID));
  assert.ok(allCatalog.some((i) => i.id === DARKNESS_KING_HOODIE_ID));
  assert.ok(allCatalog.some((i) => i.id === SASUKE_SWORD_ID));
  assert.ok(allCatalog.some((i) => i.id === SHARINGAN_EYE_ID));
  assert.ok(allCatalog.some((i) => i.id === ALEPPO_WHETSTONE_ID));
  assert.ok(allCatalog.some((i) => i.id === DAMASCUS_SILK_ID));
  assert.ok(allCatalog.some((i) => i.id === JASMINE_TONIC_ID));
  assert.ok(allCatalog.some((i) => i.category === 'crown'));
  assert.ok(allCatalog.some((i) => i.category === 'shirt'));
  assert.ok(allCatalog.some((i) => i.category === 'pants'));
  assert.ok(allCatalog.some((i) => i.category === 'shoes'));
  assert.ok(allCatalog.some((i) => i.category === 'food'));

  const preUpgraded = richSave.inventory.map((i) => ({ ...i, stats: { ...i.stats } }));
  const synced1 = syncOwnerCatalogInventory(preUpgraded);
  assert.equal(synced1.changed, true);
  for (const catalogItem of allCatalog) {
    assert.ok(
      synced1.inventory.some((owned) => owned.id === catalogItem.id),
      `OWNER inventory missing catalog item ${catalogItem.id}`,
    );
  }
  const sharinganOwned = synced1.inventory.find((i) => i.id === SHARINGAN_EYE_ID);
  assert.ok(sharinganOwned && sharinganOwned.quantity >= 10, 'Stackable resources must be >= 10');
  const preservedVoid = synced1.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID);
  assert.equal(preservedVoid?.upgradeLevel, 3, 'Existing upgraded sword level must be preserved');

  // Simulate adding future shop sword & material resource at runtime without touching sync code
  const futureSwordId = '__test_future_plasma_sword__';
  const futureMaterialId = '__test_future_mythic_ore__';
  try {
    ITEM_CATALOG[futureSwordId] = {
      id: futureSwordId,
      name: 'Future Plasma Sword',
      nameAr: 'سيف المستقبل التجريبي',
      category: 'sword',
      description: 'Simulated future sword item',
      descriptionAr: 'سيف تجريبي مستقبلي',
      buyPrice: 99000,
      sellPrice: 49500,
      rarity: 'Legendary',
      rarityAr: 'أسطوري',
      stats: { damage: 500, weightKg: 2.4 },
      specialAbility: null,
      maxUpgradeLevel: 10,
      quantity: 1,
    };
    ITEM_CATALOG[futureMaterialId] = {
      id: futureMaterialId,
      name: 'Future Mythic Ore',
      nameAr: 'معدن أسطوري مستقبلي',
      category: 'material',
      description: 'Simulated future material resource',
      descriptionAr: 'مورد تجريبي مستقبلي',
      buyPrice: 5000,
      sellPrice: 2500,
      rarity: 'Legendary',
      rarityAr: 'أسطوري',
      stats: { weightKg: 0.2 },
      specialAbility: null,
      quantity: 1,
    };

    const syncedFuture = syncOwnerCatalogInventory(synced1.inventory);
    assert.equal(syncedFuture.changed, true);
    assert.ok(syncedFuture.inventory.some((i) => i.id === futureSwordId));
    assert.ok(syncedFuture.inventory.some((i) => i.id === futureMaterialId));
    assert.equal(
      syncedFuture.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID)?.upgradeLevel,
      3,
    );
  } finally {
    delete ITEM_CATALOG[futureSwordId];
    delete ITEM_CATALOG[futureMaterialId];
  }

  // 13. Server-Side Firebase ID Token Verification Rejects Missing / Spoofed Tokens
  const emptyCheck = await verifyGoogleOwnerFirebaseIdToken('');
  assert.equal(emptyCheck.ok, false);
  assert.equal(emptyCheck.status, 401);

  const forgedCheck = await verifyGoogleOwnerFirebaseIdToken('eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmb3JnZWQifQ.invalid');
  assert.equal(forgedCheck.ok, false);
  assert.equal(forgedCheck.status, 401);

  // 14. Owner saves/main Create Payload & Set-Based Key Validation with All Catalog Items
  assert.ok(
    rulesSrc.includes('m.keys().toSet()'),
    'hasExactKeys must convert map keys to Set for O(1) Set.hasOnly rule evaluation',
  );
  const ownerCreateSave = createFreshSave();
  const ownerCatalogSync = syncOwnerCatalogInventory(ownerCreateSave.inventory);
  const ownerWithAllItems: SaveData = {
    ...ownerCreateSave,
    inventory: ownerCatalogSync.inventory,
    playerId: mockOwnerUid,
  };
  const ownerFullDoc = buildFullCloudSaveDoc(
    mockOwnerUid,
    'main',
    ownerWithAllItems,
    1,
    'migration',
    MOCK_SERVER_TS,
    MOCK_SERVER_TS,
  );
  assertNoUndefinedOrNonFinite(ownerFullDoc);
  assert.deepEqual(Object.keys(ownerFullDoc).sort(), ruleRequiredKeys);
  assert.equal(ownerFullDoc.ownerUid, mockOwnerUid);
  assert.equal(ownerFullDoc.playerId, mockOwnerUid);
  assert.equal(ownerFullDoc.slotId, 'main');
  assert.equal(ownerFullDoc.lastWriteKind, 'migration');
  assert.equal(ownerFullDoc.saveRevision, 1);
  assert.ok(Number.isInteger(ownerFullDoc.lastSavedAt) && ownerFullDoc.lastSavedAt >= 0);
  assert.equal(ownerFullDoc.inventory.length, allCatalog.length);
  assert.ok(ownerFullDoc.inventory.length <= 250);
  assert.ok(ownerFullDoc.shadows.length <= 150);
  assert.ok(Object.keys(ownerFullDoc.kingdomWar).length <= 60);
  assert.ok(Object.keys(ownerFullDoc.kingdomDefense).length <= 30);
  assert.ok(Object.keys(ownerFullDoc.randomGates).length <= 30);

  // 15. Settings, Unlocked Achievements, & Sasuke Boss Counter Contract Sync
  const ruleSettingsKeys = extractListFromRules(rulesSrc, 'isValidSettings').sort();
  assert.deepEqual(
    Object.keys(fullDoc.settings).sort(),
    ruleSettingsKeys,
    'Save settings keys must match firestore.rules isValidSettings',
  );
  assert.ok(Number.isInteger(fullDoc.settings.fov) && fullDoc.settings.fov >= 48 && fullDoc.settings.fov <= 75);
  assert.ok(Number.isInteger(fullDoc.flags.sasukeClearCount) && fullDoc.flags.sasukeClearCount === 2);
  assert.deepEqual(restoredFromCloud.unlockedAchievements, [
    'ach-first-chest',
    'ach-first-guardian',
    'ach-sasuke-slayer',
  ]);
  assert.equal(restoredFromCloud.sasukeClearCount, 2);
  assert.equal(restoredFromCloud.settings?.graphicsQuality, 'ultra');
  assert.equal(restoredFromCloud.settings?.fov, 64);
  assert.equal(restoredFromCloud.settings?.timeOfDay, 'dusk');

  // 16. Fingerprint Deduplication vs Immediate Mutation Sensitivity
  const fpA1 = computeSaveContentFingerprint(richSave);
  const fpA2 = computeSaveContentFingerprint({
    ...richSave,
    lastSavedAt: (richSave.lastSavedAt ?? 0) + 99999,
    saveRevision: 99,
    playTimeSeconds: (richSave.playTimeSeconds ?? 0) + 5, // same 60s bucket
  });
  assert.equal(fpA1, fpA2, 'Idle timestamp/rev jitter inside 60s bucket must deduplicate');
  assert.notEqual(
    fpA1,
    computeSaveContentFingerprint({ ...richSave, coins: richSave.coins + 50 }),
    'Coin mutation must invalidate fingerprint immediately',
  );
  assert.notEqual(
    fpA1,
    computeSaveContentFingerprint({ ...richSave, shadowShards: (richSave.shadowShards ?? 0) + 1 }),
    'Shadow shard mutation must invalidate fingerprint immediately',
  );
  assert.notEqual(
    fpA1,
    computeSaveContentFingerprint({
      ...richSave,
      settings: { ...richSave.settings!, masterVolume: 0.35 },
    }),
    'Settings mutation must invalidate fingerprint immediately',
  );

  // 17. UID Isolation on Sign-Out & Cross-Device Restore Without Data Loss
  localStorageShim.clear();
  const uidA = 'GoogleUid_Alpha_01';
  const uidB = 'GoogleUid_Beta_02';
  const saveUserA: SaveData = { ...richSave, playerId: uidA, saveRevision: 5, coins: 77777 };
  persistSaveData(saveUserA);
  const remainingAfterSignOut = clearActiveSessionIfBelongsToUid(uidA);
  assert.equal(remainingAfterSignOut, null, 'Signed-out menu should not expose User A save');
  assert.equal(loadSaveData(), null, 'Global active SAVE_KEY must be cleared after User A sign-out');
  assert.equal(
    loadSaveDataForUid(uidA)?.coins,
    77777,
    'User A UID-scoped archive must remain intact for instant restore on re-login',
  );
  assert.equal(
    loadBackupSaveForUid(uidA)?.coins,
    77777,
    'User A UID-scoped backup must remain intact after sign-out',
  );
  // User B signing in must not inherit User A's save
  assert.equal(loadSaveDataForUid(uidB), null);

  // 18. Offline Queued Work Beats Stale Remote While Higher Remote Revision Wins Over Clean Device B
  const deviceARemote: SaveData = {
    ...richSave,
    playerId: uidA,
    saveRevision: 15,
    coins: 92000,
    settings: { ...DEFAULT_SETTINGS, fov: 70, timeOfDay: 'dawn' },
  };
  const deviceBStaleClean: SaveData = {
    ...richSave,
    playerId: uidA,
    saveRevision: 12,
    coins: 80000,
    pendingCloudSync: false,
  };
  const deviceBOfflinePending: SaveData = {
    ...richSave,
    playerId: uidA,
    saveRevision: 12,
    coins: 115000,
    shadowShards: 310,
    pendingCloudSync: true,
    lastSavedAt: (richSave.lastSavedAt ?? 0) + 500000,
  };
  const crossDevicePull = chooseSafestSave(deviceBStaleClean, deviceARemote);
  assert.equal(crossDevicePull?.source, 'remote');
  assert.equal(crossDevicePull?.chosen.settings?.fov, 70);
  const offlineResumePush = chooseSafestSave(deviceBOfflinePending, deviceARemote);
  assert.equal(offlineResumePush?.source, 'local');
  assert.equal(offlineResumePush?.shouldUploadLocal, true);
  assert.equal(offlineResumePush?.chosen.shadowShards, 310);

  // 19. Pre-settings Existing Live Firestore v5 Document Safe Upgrade
  const legacyLiveFirestoreDoc: Record<string, unknown> = { ...fullDoc };
  delete legacyLiveFirestoreDoc.settings;
  delete legacyLiveFirestoreDoc.unlockedAchievements;
  legacyLiveFirestoreDoc.flags = { ...(fullDoc.flags as unknown as Record<string, unknown>) };
  delete (legacyLiveFirestoreDoc.flags as Record<string, unknown>).sasukeClearCount;
  const upgradedFromLive = cloudDocToSaveData(legacyLiveFirestoreDoc);
  assert.ok(upgradedFromLive, 'Old live Firestore save doc missing new fields must still load safely');
  assert.equal(upgradedFromLive.level, 14);
  assert.equal(upgradedFromLive.coins, 38450);
  assert.equal(upgradedFromLive.sasukeClearCount, 0);
  assert.deepEqual(upgradedFromLive.unlockedAchievements, []);

  // 20. Owner Identity Isolation & Backwards-Compatible Create Keys
  assert.equal(
    isVerifiedCloudOwnerIdentity({
      ...validOwnerIdentity,
      uid: 'AnotherValidFirebaseUid_99',
    }),
    true,
  );
  assert.equal(
    isVerifiedCloudOwnerIdentity({
      ...validOwnerIdentity,
      uid: 'invalid uid with spaces',
    }),
    false,
  );
  assert.equal(
    isVerifiedCloudOwnerIdentity({
      ...validOwnerIdentity,
      email: 'other@example.com',
      googleVerifiedEmail: 'other@example.com',
    }),
    false,
  );
  assert.ok(rulesSrc.includes('function hasKeysInRange('), 'hasKeysInRange must be defined in firestore.rules');
  const legacyCreateKeys = Object.keys(legacyLiveFirestoreDoc);
  const saveAllowedKeys = extractListFromRules(rulesSrc, 'hasRequiredSaveKeys');
  assert.ok(
    legacyCreateKeys.every((k) => saveAllowedKeys.includes(k)),
    'Every legacy 36-key save field must be in hasRequiredSaveKeys allowlist',
  );
  const legacyFlagsKeys = Object.keys(legacyLiveFirestoreDoc.flags as Record<string, unknown>);
  const ruleFlagsKeys = extractListFromRules(rulesSrc, 'isValidFlags');
  assert.ok(
    legacyFlagsKeys.every((k) => ruleFlagsKeys.includes(k)),
    'Every legacy 14-key flag must be in isValidFlags allowlist',
  );

  // 21. Rules anti-empty-default parity & snapshot structured error handling check
  assert.ok(
    rulesSrc.includes('data.discoveredLandmarks.size() > 1') &&
      rulesSrc.includes('data.shadows.size() > 2'),
    'firestore.rules hasRealProgress must match client discoveredLandmarks/shadows guards',
  );

  // 22. Dynamic Shop Catalog Sync into Normal Player Inventory (Current + Future Shop Items)
  const allShopItems = getAllShopItems();
  assert.ok(allShopItems.length >= 20, 'Should collect all unique items across SHOP_INVENTORIES');
  for (const ids of Object.values(SHOP_INVENTORIES)) {
    for (const id of ids) {
      assert.ok(
        allShopItems.some((item) => item.id === id),
        `getAllShopItems missing shop item ${id}`,
      );
    }
  }

  const baseShopSync = syncShopCatalogInventory(preUpgraded);
  assert.equal(baseShopSync.changed, true);
  for (const shopItem of allShopItems) {
    const isExcluded =
      (shopItem.requiredLevel ?? 0) > 0 ||
      shopItem.id === RINNEGAN_EYE_ID ||
      shopItem.id === RAGNA_TOKEN_ID;
    assert.equal(
      baseShopSync.inventory.some((owned) => owned.id === shopItem.id),
      !isExcluded,
      `Shop sync expectation mismatch for ${shopItem.id}`,
    );
  }
  assert.equal(
    baseShopSync.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID)?.upgradeLevel,
    3,
    'Shop sync must preserve existing upgraded weapon levels',
  );
  const tonicOwned = baseShopSync.inventory.find((i) => i.id === JASMINE_TONIC_ID);
  assert.ok(tonicOwned && tonicOwned.quantity >= 10, 'Stackable shop items must sync with >= 10 quantity');

  const futureShopSwordId = '__test_future_market_blade__';
  try {
    ITEM_CATALOG[futureShopSwordId] = {
      id: futureShopSwordId,
      name: 'Future Market Blade',
      nameAr: 'نصل المتجر المستقبلي',
      category: 'sword',
      description: 'Simulated future shop weapon',
      descriptionAr: 'سلاح متجر مستقبلي تجريبي',
      buyPrice: 45000,
      sellPrice: 22500,
      rarity: 'Epic',
      rarityAr: 'ملحمي',
      stats: { damage: 350, weightKg: 2.1 },
      specialAbility: null,
      maxUpgradeLevel: 5,
      quantity: 1,
    };
    SHOP_INVENTORIES.market.push(futureShopSwordId);

    const dynamicShopSync = syncShopCatalogInventory(baseShopSync.inventory);
    assert.equal(dynamicShopSync.changed, true);
    assert.ok(dynamicShopSync.inventory.some((i) => i.id === futureShopSwordId));
    assert.equal(
      dynamicShopSync.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID)?.upgradeLevel,
      3,
    );
  } finally {
    const idx = SHOP_INVENTORIES.market.indexOf(futureShopSwordId);
    if (idx >= 0) SHOP_INVENTORIES.market.splice(idx, 1);
    delete ITEM_CATALOG[futureShopSwordId];
  }

  // 23. Full Preservation of powerMultiplier (Ragna Token x2/x4) Across Swords, Hoodies & Shadows
  const boostedSave: SaveData = {
    ...richSave,
    inventory: [
      { ...ITEM_CATALOG[VOID_DESTROYER_SWORD_ID], upgradeLevel: 4, powerMultiplier: 4, quantity: 1 },
      { ...ITEM_CATALOG[BROOKS_SWORD_ID], upgradeLevel: 2, powerMultiplier: 2, quantity: 1 },
      { ...ITEM_CATALOG[DARKNESS_KING_HOODIE_ID], upgradeLevel: 3, powerMultiplier: 2, quantity: 1 },
      { ...ITEM_CATALOG[PRO_HOODIE_ID], upgradeLevel: 2, powerMultiplier: 2, quantity: 1 },
    ],
    shadows: [
      ...(richSave.shadows ?? []),
      {
        id: RAGNA_SHADOW_ID,
        sourceEnemyId: 'ragna-boss',
        nameEn: 'RAGNA SHADOW M+',
        nameAr: 'ظل راغنا M+',
        roleAr: 'زعيم سري',
        rank: 'M+',
        rankAr: 'الرتبة M+',
        kind: 'extracted',
        isBossShadow: true,
        attackPower: 1_500_000,
        powerMultiplier: 4,
        hp: 25_000_000,
        maxHp: 25_000_000,
        level: 6,
        extractedAt: 1733300000000,
        accentHex: 0xf43f5e,
      },
    ],
  };
  const normBoosted = normalizeSaveData(boostedSave)!;
  assert.equal(normBoosted.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID)?.powerMultiplier, 4);
  assert.equal(normBoosted.inventory.find((i) => i.id === BROOKS_SWORD_ID)?.powerMultiplier, 2);
  assert.equal(normBoosted.inventory.find((i) => i.id === DARKNESS_KING_HOODIE_ID)?.powerMultiplier, 2);
  assert.equal(normBoosted.inventory.find((i) => i.id === PRO_HOODIE_ID)?.powerMultiplier, 2);
  assert.equal(normBoosted.shadows?.find((s) => s.id === RAGNA_SHADOW_ID)?.powerMultiplier, 4);
  const directNormDK = normalizeSavedItem(normBoosted.inventory.find((i) => i.id === DARKNESS_KING_HOODIE_ID)!);
  assert.equal(directNormDK.powerMultiplier, 2, 'normalizeSavedItem must preserve powerMultiplier on Darkness King Hoodie');

  // 24. Game Update / Catalog Isolation (Removed/Legacy Item IDs Stay Owned & Upgraded)
  const retiredLegacyItem: SaveData['inventory'][number] = {
    id: 'retired-season-1-eclipse-blade',
    name: 'Eclipse Legacy Blade',
    nameAr: 'نصل الكسوف القديم',
    rarity: 'Legendary',
    rarityAr: 'أسطوري',
    category: 'sword',
    description: 'Legacy item from earlier patch',
    descriptionAr: 'سيف حصري من تحديث قديم',
    sellPrice: 45000,
    quantity: 1,
    upgradeLevel: 7,
    maxUpgradeLevel: 10,
    powerMultiplier: 2,
    stats: { damage: 8800, weightKg: 2.1 },
    specialAbility: null,
  };
  const updatedWorldSave = normalizeSaveData({
    ...richSave,
    inventory: [...richSave.inventory, retiredLegacyItem],
  })!;
  const afterShopSyncUpdate = syncShopCatalogInventory(updatedWorldSave.inventory);
  const preservedRetired = afterShopSyncUpdate.inventory.find((i) => i.id === 'retired-season-1-eclipse-blade');
  assert.ok(preservedRetired, 'Game catalog updates MUST NEVER remove legacy/retired player items');
  assert.equal(preservedRetired.upgradeLevel, 7);
  assert.equal(preservedRetired.powerMultiplier, 2);
  assert.equal(preservedRetired.stats.damage, 8800);

  // 25. Zero Duplication on Backup Restore, Import, and Sync (Items & Shadows)
  const duplicatedSave: SaveData = {
    ...richSave,
    inventory: [
      { ...ITEM_CATALOG[VOID_DESTROYER_SWORD_ID], upgradeLevel: 1, quantity: 1 },
      { ...ITEM_CATALOG[VOID_DESTROYER_SWORD_ID], upgradeLevel: 4, powerMultiplier: 2, quantity: 1 },
      { ...ITEM_CATALOG[DARKNESS_KING_HOODIE_ID], upgradeLevel: 0, quantity: 1 },
      { ...ITEM_CATALOG[DARKNESS_KING_HOODIE_ID], upgradeLevel: 3, quantity: 1 },
      { ...ITEM_CATALOG[SHARINGAN_EYE_ID], quantity: 3 },
      { ...ITEM_CATALOG[SHARINGAN_EYE_ID], quantity: 5 },
    ],
    shadows: [
      {
        ...richSave.shadows![2], // darkness-king-shadow-1, rank K, lvl 10
        level: 4,
        rank: 'SSS',
        attackPower: 1800,
      },
      {
        ...richSave.shadows![2], // stronger copy of same ID
        level: 10,
        rank: 'K',
        attackPower: 2500,
        powerMultiplier: 2,
      },
    ],
  };
  const dedupedNorm = normalizeSaveData(duplicatedSave)!;
  const voidMatches = dedupedNorm.inventory.filter((i) => i.id === VOID_DESTROYER_SWORD_ID);
  assert.equal(voidMatches.length, 1, 'Unique swords MUST NOT duplicate on normalize/restore');
  assert.equal(voidMatches[0].upgradeLevel, 4, 'Deduplication must retain highest upgradeLevel');
  assert.equal(voidMatches[0].powerMultiplier, 2, 'Deduplication must retain highest powerMultiplier');
  assert.equal(dedupedNorm.inventory.find((i) => i.id === SHARINGAN_EYE_ID)?.quantity, 8, 'Stackable materials coalesce cleanly');
  const dkShadowMatches = (dedupedNorm.shadows ?? []).filter((s) => s.id === 'darkness-king-shadow-1');
  assert.equal(dkShadowMatches.length, 1, 'Shadows MUST NOT duplicate on normalize/restore');
  assert.equal(dkShadowMatches[0].rank, 'K');
  assert.equal(dkShadowMatches[0].level, 10);
  assert.equal(dkShadowMatches[0].powerMultiplier, 2);

  // Also test direct utility exports + syncShopCatalogInventory coalescing
  const coalescedDirect = deduplicateInventoryItems(duplicatedSave.inventory);
  assert.equal(coalescedDirect.filter((i) => i.id === VOID_DESTROYER_SWORD_ID).length, 1);
  assert.equal(deduplicateShadows(duplicatedSave.shadows!).length, 1);
  assert.equal(
    syncShopCatalogInventory(duplicatedSave.inventory).inventory.filter((i) => i.id === VOID_DESTROYER_SWORD_ID).length,
    1,
  );

  // 26. Auto-Populated Shop-Sync Baseline Fresh Save Must Not Beat Cloud Progress on Remix/Reload
  const freshWithShopSync: SaveData = {
    ...createFreshSave(),
    inventory: syncShopCatalogInventory(createFreshSave().inventory).inventory,
  };
  assert.equal(
    isUntouchedDefaultSave(freshWithShopSync),
    true,
    'Untouched fresh game populated with baseline shop items must still count as untouched default',
  );
  assert.equal(hasRealProgress(freshWithShopSync), false);
  const earlyCloudSave: SaveData = {
    ...createFreshSave(),
    playerId: uidA,
    level: 2,
    coins: 450,
    playTimeSeconds: 180,
    saveRevision: 2,
  };
  const remixVsShopBaseline = chooseSafestSave(freshWithShopSync, earlyCloudSave);
  assert.equal(
    remixVsShopBaseline?.source,
    'remote',
    'Early progressed cloud save MUST win over untouched Remix local save with baseline shop items',
  );

  // 27. Healthy Checkpoint Double-Fault Recovery & UID Persistence
  localStorageShim.clear();
  const uidProtectedSave: SaveData = { ...boostedSave, playerId: uidA, saveRevision: 9, coins: 123456 };
  assert.equal(persistSaveData(uidProtectedSave), true);
  // Corrupt BOTH active UID save and primary UID backup, leaving only healthy checkpoint intact
  localStorageShim.removeItem('raw_city_save_v1');
  localStorageShim.removeItem('raw_city_save_backup_v1');
  localStorageShim.setItem(`raw_city_save_uid_v1_${uidA}`, '{corrupt');
  localStorageShim.setItem(getUidBackupStorageKey(uidA), '{corrupt');
  assert.ok(localStorageShim.getItem(getUidHealthyCheckpointStorageKey(uidA)), 'Healthy checkpoint must exist');
  const recoveredUid = loadSaveDataForUid(uidA);
  assert.ok(recoveredUid, 'UID save must recover from healthy checkpoint when primary & backup fail');
  assert.equal(recoveredUid.coins, 123456);
  assert.equal(recoveredUid.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID)?.powerMultiplier, 4);
  const recoveredBackupViaUid = loadBackupSaveForUid(uidA);
  assert.equal(recoveredBackupViaUid?.coins, 123456);

  // 28. CloudSaveCoordinator Retains Pending Work on Offline/Unreachable Errors Without Data Loss
  const origNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  try {
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: false },
      configurable: true,
    });
    const coordinator = new CloudSaveCoordinator();
    coordinator.setSession(
      {
        uid: uidA,
        displayName: 'Test Player',
        email: 'player@example.com',
        emailVerified: true,
        photoURL: null,
        providerId: 'google.com',
        googleVerifiedEmail: 'player@example.com',
        isVerifiedOwner: false,
      },
      true,
      5,
      richSave,
    );
    const unsyncedProgress: SaveData = { ...boostedSave, playerId: uidA, coins: 222222, pendingCloudSync: true };
    coordinator.scheduleSave(unsyncedProgress, 'autosave', false);
    assert.equal(coordinator.hasPendingSave(), true);
    assert.equal(coordinator.getPendingSaveSnapshot()?.coins, 222222);
    coordinator.dispose();
  } finally {
    if (origNavigatorDesc) {
      Object.defineProperty(globalThis, 'navigator', origNavigatorDesc);
    }
  }

  // 29. Full Possessions + TOJI Rewards Cloud Roundtrip, Doc Size & Bounds Verification
  const tojiFullSave: SaveData = {
    ...boostedSave,
    playerId: uidA,
    level: 25,
    xp: 4850,
    coins: 987654,
    shadowShards: 77,
    unlockedAchievements: ['ach-first-chest', 'ach-first-upgrade', 'ach-level-10'],
    inventory: [
      ...boostedSave.inventory,
      { ...ITEM_CATALOG[TOJI_CURSED_SWORD_ID], upgradeLevel: 4, powerMultiplier: 2, quantity: 1 },
      { ...ITEM_CATALOG[TOJI_HOODIE_ID], upgradeLevel: 3, quantity: 1 },
    ],
    shadows: [
      ...(boostedSave.shadows ?? []),
      {
        id: TOJI_SHADOW_ID,
        sourceEnemyId: 'toji-zenin-boss',
        nameEn: 'TOJI SHADOW',
        nameAr: 'ظل توجي',
        roleAr: 'قاتل السحرة',
        rank: 'K',
        rankAr: 'رتبة K',
        kind: 'extracted',
        isBossShadow: true,
        level: 5,
        attackPower: 42000,
        maxHp: 350000,
        hp: 350000,
        extractedAt: 1733300500000,
        accentHex: 0x10b981,
        powerMultiplier: 3,
      },
    ],
    tojiInvasion: {
      triggered: true,
      active: false,
      defeated: true,
      rewardClaimed: true,
      savedHp: 0,
      maxHp: 75_000_000,
      elapsedSec: 94.5,
      escalationLevel: 3,
      wallBreached: true,
      pos: { x: 14, y: 0.12, z: 88 },
    },
  };
  const fullCloudDoc = buildFullCloudSaveDoc(
    uidA,
    'main',
    tojiFullSave,
    12,
    'manual',
    MOCK_SERVER_TS,
    MOCK_SERVER_TS,
  );
  assertNoUndefinedOrNonFinite(fullCloudDoc);
  const encodedBytes = Buffer.byteLength(JSON.stringify(fullCloudDoc), 'utf8');
  assert.ok(encodedBytes < 512 * 1024, `Cloud save doc size ${encodedBytes} must stay well below 1 MiB`);
  assert.ok(Object.keys(fullCloudDoc.randomGates).length <= 30, 'randomGates keys must remain <= 30');
  const restoredFull = cloudDocToSaveData(fullCloudDoc as unknown as Record<string, unknown>)!;
  assert.ok(restoredFull);
  assert.equal(restoredFull.level, 25);
  assert.equal(restoredFull.xp, 4850);
  assert.equal(restoredFull.coins, 987654);
  assert.equal(restoredFull.shadowShards, 77);
  assert.deepEqual(restoredFull.unlockedAchievements, ['ach-first-chest', 'ach-first-upgrade', 'ach-level-10']);
  assert.equal(restoredFull.tojiInvasion?.defeated, true);
  assert.equal(restoredFull.tojiInvasion?.rewardClaimed, true);
  assert.equal(restoredFull.inventory.find((i) => i.id === TOJI_CURSED_SWORD_ID)?.upgradeLevel, 4);
  assert.equal(restoredFull.inventory.find((i) => i.id === TOJI_CURSED_SWORD_ID)?.powerMultiplier, 2);
  assert.equal(restoredFull.inventory.find((i) => i.id === TOJI_HOODIE_ID)?.upgradeLevel, 3);
  assert.equal(restoredFull.shadows?.find((s) => s.id === TOJI_SHADOW_ID)?.level, 5);
  assert.equal(restoredFull.shadows?.find((s) => s.id === TOJI_SHADOW_ID)?.rank, 'K');
  assert.equal(restoredFull.shadows?.find((s) => s.id === TOJI_SHADOW_ID)?.powerMultiplier, 3);

  // 30. Consecutive Multi-Edit + Catalog Addition + Restart + Login + Remix Simulation
  localStorageShim.clear();
  const initialStored: SaveData = { ...tojiFullSave, version: 3, saveRevision: 12 };
  localStorageShim.setItem('raw_city_save_v1', JSON.stringify(initialStored));
  localStorageShim.setItem(getUidSaveStorageKey(uidA), JSON.stringify(initialStored));
  // Edit Round 1: Code update adds a new item to shop catalog + schema version check
  const tempShopItemId = '__test_edit_round1_katana__';
  try {
    ITEM_CATALOG[tempShopItemId] = {
      id: tempShopItemId,
      name: 'Edit Round 1 Katana',
      nameAr: 'كاتانا التحديث الأول',
      category: 'sword',
      description: 'New sword added in update',
      descriptionAr: 'سيف مضاف في تحديث اللعبة',
      rarity: 'Rare',
      rarityAr: 'نادر',
      stats: { damage: 65, weightKg: 1.5 },
      specialAbility: null,
      buyPrice: 350,
      sellPrice: 120,
      quantity: 1,
      upgradeLevel: 0,
      maxUpgradeLevel: 3,
    };
    SHOP_INVENTORIES.hoodie.push(tempShopItemId);

    const afterEdit1 = loadSaveData()!;
    assert.equal(afterEdit1.version, CURRENT_SAVE_SCHEMA_VERSION);
    assert.ok(loadLocalBackupSave(), 'Schema bump on edit must archive pre-migration backup');
    const syncedAfterEdit1 = {
      ...afterEdit1,
      inventory: syncShopCatalogInventory(afterEdit1.inventory).inventory,
    };
    assert.equal(persistSaveData(syncedAfterEdit1), true);

    // Edit Round 2: Restart & UID reload preserves every upgraded sword, hoodie, shadow & new item
    const afterEdit2 = loadSaveDataForUid(uidA)!;
    assert.equal(afterEdit2.coins, 987654);
    assert.equal(afterEdit2.shadowShards, 77);
    assert.equal(afterEdit2.inventory.filter((i) => i.id === VOID_DESTROYER_SWORD_ID).length, 1);
    assert.equal(afterEdit2.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID)?.upgradeLevel, 4);
    assert.equal(afterEdit2.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID)?.powerMultiplier, 4);
    assert.equal(afterEdit2.inventory.find((i) => i.id === TOJI_CURSED_SWORD_ID)?.upgradeLevel, 4);
    assert.equal(afterEdit2.inventory.find((i) => i.id === TOJI_HOODIE_ID)?.upgradeLevel, 3);
    assert.equal(afterEdit2.shadows?.filter((s) => s.id === TOJI_SHADOW_ID).length, 1);
    assert.equal(afterEdit2.shadows?.find((s) => s.id === TOJI_SHADOW_ID)?.powerMultiplier, 3);

    // Edit Round 3: Full Remix (brand-new origin with empty localStorage + baseline fresh save)
    // followed by UID cloud login & restore
    const cloudSnapshotDoc = buildFullCloudSaveDoc(
      uidA,
      'main',
      afterEdit2,
      13,
      'autosave',
      MOCK_SERVER_TS,
      MOCK_SERVER_TS,
    );
    localStorageShim.clear();
    const remixFreshBoot: SaveData = {
      ...createFreshSave(),
      inventory: syncShopCatalogInventory(createFreshSave().inventory).inventory,
      playerId: getOrCreateStableLocalPlayerId(),
    };
    assert.equal(isUntouchedDefaultSave(remixFreshBoot), true, 'Remix boot with updated shop catalog is untouched');
    const cloudRecoveredOnRemix = cloudDocToSaveData(cloudSnapshotDoc as unknown as Record<string, unknown>)!;
    const remixMerge = chooseSafestSave(remixFreshBoot, cloudRecoveredOnRemix);
    assert.equal(remixMerge?.source, 'remote', 'Remix must restore UID cloud save over fresh boot');
    assert.equal(persistSaveData(remixMerge!.chosen), true);
    const verifiedRemixLoad = loadSaveDataForUid(uidA)!;
    assert.equal(verifiedRemixLoad.level, 25);
    assert.equal(verifiedRemixLoad.coins, 987654);
    assert.equal(verifiedRemixLoad.shadows?.find((s) => s.id === TOJI_SHADOW_ID)?.powerMultiplier, 3);
    assert.equal(verifiedRemixLoad.inventory.find((i) => i.id === TOJI_CURSED_SWORD_ID)?.upgradeLevel, 4);
  } finally {
    delete ITEM_CATALOG[tempShopItemId];
    const idx = SHOP_INVENTORIES.hoodie.indexOf(tempShopItemId);
    if (idx !== -1) SHOP_INVENTORIES.hoodie.splice(idx, 1);
  }

  // 31. Accidental Untouched-Default Primary Overwrite Auto-Recovers vs Intentional Reset
  localStorageShim.clear();
  const healthyUidSave: SaveData = { ...tojiFullSave, playerId: uidA, coins: 654321, saveRevision: 20 };
  assert.equal(persistSaveData(healthyUidSave), true);
  // Simulate an external script/corrupt bug writing an untouched default WITHOUT explicitResetAt
  const accidentalDefault: SaveData = { ...createFreshSave(), playerId: uidA, lastSavedAt: Date.now() + 99999 };
  localStorageShim.setItem('raw_city_save_v1', JSON.stringify(accidentalDefault));
  localStorageShim.setItem(getUidSaveStorageKey(uidA), JSON.stringify(accidentalDefault));
  const recoveredGlobal = loadSaveData();
  const recoveredForUid = loadSaveDataForUid(uidA);
  assert.equal(recoveredGlobal?.coins, 654321, 'loadSaveData must auto-recover backup when primary is an un-reset default');
  assert.equal(recoveredForUid?.coins, 654321, 'loadSaveDataForUid must auto-recover backup when primary is an un-reset default');

  // Intentional New Game reset WITH explicitResetAt must be respected cleanly
  const deliberateReset: SaveData = {
    ...createFreshSave(),
    playerId: uidA,
    lastSavedAt: Date.now() + 200000,
    explicitResetAt: Date.now() + 200000,
  };
  assert.equal(persistSaveData(deliberateReset, { allowOverwriteWithDefault: true, skipBackupArchive: true }), true);
  assert.equal(hasRealProgress(loadSaveData()), false, 'Intentional explicitResetAt must stay fresh on reload');
  assert.equal(hasRealProgress(loadSaveDataForUid(uidA)), false);
  assert.equal(loadBackupSaveForUid(uidA)?.coins, 654321, 'Backup remains intact after intentional reset');

  // 32. Pending Cloud Sync Never Skips Initial Push When mainExists === false
  const coord2 = new CloudSaveCoordinator();
  coord2.setSession(
    {
      uid: uidA,
      displayName: 'Test Player',
      email: 'player@example.com',
      emailVerified: true,
      photoURL: null,
      providerId: 'google.com',
      googleVerifiedEmail: 'player@example.com',
      isVerifiedOwner: false,
    },
    false,
    0,
    tojiFullSave,
  );
  coord2.scheduleSave({ ...tojiFullSave, pendingCloudSync: true }, 'autosave', false);
  assert.equal(coord2.hasPendingSave(), true);
  coord2.dispose();

  // 33. Per-Account Immutable Redeem Code Subcollection Rules & Blueprint Contract
  assert.ok(
    Boolean(blueprint.firestore['/players/{playerId}/redeemedCodes/{codeId}']),
    'Blueprint must register /players/{playerId}/redeemedCodes/{codeId}',
  );
  assert.ok(
    rulesSrc.includes('match /redeemedCodes/{codeId}'),
    'firestore.rules must enforce immutable redeemedCodes subcollection',
  );
  assert.ok(
    rulesSrc.includes('allow update: if false;') && rulesSrc.includes('incoming().code == codeId'),
    'redeemedCodes rule must forbid updates and bind document ID to code',
  );

  console.log(
    'ALL SAVE, MIGRATION, OWNER SECURITY, CATALOG SYNC, SHOP SYNC, SETTINGS, CROSS-DEVICE, PLAYER DATA PROTECTION & FIRESTORE RULES CONTRACT TESTS PASSED (33/33).',
  );
}

runSuite().catch((err) => {
  console.error(err);
  process.exit(1);
});
