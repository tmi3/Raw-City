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
  computeSaveContentFingerprint,
  type CloudUserIdentity,
} from './src/systems/cloudSave.ts';
import {
  buildAdminOwnerCreatePayload,
  isVerifiedCloudOwnerIdentity,
  OWNER_EMAIL,
  OWNER_FULL_PERMISSIONS,
  OWNER_TRUSTED_UID,
  PLAYER_DEFAULT_PERMISSIONS,
} from './src/systems/ownerAccount.ts';
import {
  archiveLocalBackupSave,
  chooseSafestSave,
  clearActiveSessionIfBelongsToUid,
  clearSaveData,
  createFreshSave,
  DEFAULT_SETTINGS,
  getOrCreateStableLocalPlayerId,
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
  BROOKS_SWORD_ID,
  DARKNESS_KING_HOODIE_ID,
  DARKNESS_KING_HOODIE_MAX_HP,
  getAllCatalogSwordsAndHoodies,
  ITEM_CATALOG,
  ODO_SWORD_ID,
  PRO_HOODIE_ID,
  syncOwnerCatalogInventory,
  VOID_DESTROYER_SWORD_DAMAGE_BY_LEVEL,
  VOID_DESTROYER_SWORD_ID,
} from './src/world/items.ts';
import { STARTER_S_SHADOW_ID, STARTER_SUPPORT_SHADOW_ID } from './src/world/shadows.ts';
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
    3,
    'Admin records, player profiles, and save slots must forbid hard delete',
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
  assert.ok(
    rulesSrc.includes("request.auth.token.firebase.sign_in_provider == 'google.com'"),
    'Rules must require Google Auth provider for sole OWNER',
  );
  assert.ok(
    rulesSrc.includes(OWNER_TRUSTED_UID) &&
      rulesSrc.includes('55IMXNZthTeFx94GR3jSu4DaxWi2') &&
      rulesSrc.includes('9aWAPaFRPrc7goLVwOFcsNOj9vE2') &&
      rulesSrc.includes('Gnm2Pc4jO0RPYKdXjgzx6JKS7Aj1') &&
      rulesSrc.includes('ZxDu424IfEdcV6E0Mcp1hVYXZJf2'),
    'Rules must require trusted Firebase UIDs for sole OWNER',
  );
  assert.ok(
    rulesSrc.includes(`request.auth.token.email == '${OWNER_EMAIL}'`),
    'Rules must require trusted OWNER email',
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

  const validOwnerIdentity: CloudUserIdentity = {
    uid: OWNER_TRUSTED_UID,
    displayName: 'Khaldon Gohar',
    email: 'KhaldonGohar74@GMAIL.COM',
    emailVerified: true,
    photoURL: null,
    providerId: 'google.com',
    googleVerifiedEmail: OWNER_EMAIL,
    isVerifiedOwner: true,
  };
  assert.equal(isVerifiedCloudOwnerIdentity(validOwnerIdentity), true);

  // Reject impersonation / partial-match attempts
  assert.equal(
    isVerifiedCloudOwnerIdentity({ ...validOwnerIdentity, uid: 'imposter_uid_999' }),
    false,
    'Wrong UID with owner email MUST be rejected',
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
    OWNER_TRUSTED_UID,
    'Khaldon Owner',
    ['basic-sword', 'darkness-king-hoodie'],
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
  assert.equal(adminPayload.catalogItemCount, 2);

  // Without live verified Firebase auth.currentUser, even forged identity falls back to PLAYER
  const failClosedRole = buildPlayerProfileRoleFields(validOwnerIdentity);
  assert.equal(failClosedRole.role, 'PLAYER');
  assert.equal(failClosedRole.isOwner, false);
  assert.equal(failClosedRole.unlimitedCoins, false);

  // 12. Dynamic Current + Future Catalog Sword & Hoodie Sync Preserving Upgraded Items
  const allCatalog = getAllCatalogSwordsAndHoodies();
  assert.ok(allCatalog.some((i) => i.id === VOID_DESTROYER_SWORD_ID));
  assert.ok(allCatalog.some((i) => i.id === DARKNESS_KING_HOODIE_ID));
  assert.ok(allCatalog.every((i) => i.category === 'sword' || i.category === 'hoodie'));

  const preUpgraded = richSave.inventory.map((i) => ({ ...i, stats: { ...i.stats } }));
  const synced1 = syncOwnerCatalogInventory(preUpgraded);
  assert.equal(synced1.changed, true);
  for (const catalogItem of allCatalog) {
    assert.ok(
      synced1.inventory.some((owned) => owned.id === catalogItem.id),
      `OWNER inventory missing catalog item ${catalogItem.id}`,
    );
  }
  const preservedVoid = synced1.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID);
  assert.equal(preservedVoid?.upgradeLevel, 3, 'Existing upgraded sword level must be preserved');

  // Simulate adding future shop sword & hoodie at runtime without touching sync code
  const futureSwordId = '__test_future_plasma_sword__';
  const futureHoodieId = '__test_future_eclipse_hoodie__';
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
    ITEM_CATALOG[futureHoodieId] = {
      id: futureHoodieId,
      name: 'Future Eclipse Hoodie',
      nameAr: 'هودي الكسوف التجريبي',
      category: 'hoodie',
      description: 'Simulated future hoodie item',
      descriptionAr: 'هودي تجريبي مستقبلي',
      buyPrice: 88000,
      sellPrice: 44000,
      rarity: 'Legendary',
      rarityAr: 'أسطوري',
      stats: { defense: 120, fixedMaxHp: 9000, weightKg: 1.5 },
      specialAbility: null,
      maxUpgradeLevel: 10,
      quantity: 1,
    };

    const syncedFuture = syncOwnerCatalogInventory(synced1.inventory);
    assert.equal(syncedFuture.changed, true);
    assert.ok(syncedFuture.inventory.some((i) => i.id === futureSwordId));
    assert.ok(syncedFuture.inventory.some((i) => i.id === futureHoodieId));
    assert.equal(
      syncedFuture.inventory.find((i) => i.id === VOID_DESTROYER_SWORD_ID)?.upgradeLevel,
      3,
    );
  } finally {
    delete ITEM_CATALOG[futureSwordId];
    delete ITEM_CATALOG[futureHoodieId];
  }

  // 13. Server-Side Firebase ID Token Verification Rejects Missing / Spoofed Tokens
  const emptyCheck = await verifyGoogleOwnerFirebaseIdToken('');
  assert.equal(emptyCheck.ok, false);
  assert.equal(emptyCheck.status, 401);

  const forgedCheck = await verifyGoogleOwnerFirebaseIdToken('eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmb3JnZWQifQ.invalid');
  assert.equal(forgedCheck.ok, false);
  assert.equal(forgedCheck.status, 401);

  // 14. Owner UID 9aWAPaFRPrc7goLVwOFcsNOj9vE2 saves/main Create Payload & Set-Based Key Validation
  assert.ok(
    rulesSrc.includes('m.keys().toSet()'),
    'hasExactKeys must convert map keys to Set for O(1) Set.hasOnly rule evaluation',
  );
  const ownerCreateSave = createFreshSave();
  const ownerCatalogSync = syncOwnerCatalogInventory(ownerCreateSave.inventory);
  const ownerWithSasuke: SaveData = {
    ...ownerCreateSave,
    inventory: [
      ...ownerCatalogSync.inventory,
      { ...ITEM_CATALOG['sasuke-sword'], quantity: 1 },
      { ...ITEM_CATALOG['sharingan-eye'], quantity: 3 },
    ],
    playerId: '9aWAPaFRPrc7goLVwOFcsNOj9vE2',
  };
  const ownerFullDoc = buildFullCloudSaveDoc(
    '9aWAPaFRPrc7goLVwOFcsNOj9vE2',
    'main',
    ownerWithSasuke,
    1,
    'migration',
    MOCK_SERVER_TS,
    MOCK_SERVER_TS,
  );
  assertNoUndefinedOrNonFinite(ownerFullDoc);
  assert.deepEqual(Object.keys(ownerFullDoc).sort(), ruleRequiredKeys);
  assert.equal(ownerFullDoc.ownerUid, '9aWAPaFRPrc7goLVwOFcsNOj9vE2');
  assert.equal(ownerFullDoc.playerId, '9aWAPaFRPrc7goLVwOFcsNOj9vE2');
  assert.equal(ownerFullDoc.slotId, 'main');
  assert.equal(ownerFullDoc.lastWriteKind, 'migration');
  assert.equal(ownerFullDoc.saveRevision, 1);
  assert.ok(Number.isInteger(ownerFullDoc.lastSavedAt) && ownerFullDoc.lastSavedAt >= 0);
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

  // 20. Project-scoped Owner UIDs (incl. ZxDu424IfEdcV6E0Mcp1hVYXZJf2) & backwards-compatible create keys
  assert.equal(
    isVerifiedCloudOwnerIdentity({
      ...validOwnerIdentity,
      uid: 'Gnm2Pc4jO0RPYKdXjgzx6JKS7Aj1',
    }),
    true,
  );
  assert.equal(
    isVerifiedCloudOwnerIdentity({
      ...validOwnerIdentity,
      uid: 'ZxDu424IfEdcV6E0Mcp1hVYXZJf2',
    }),
    true,
  );
  assert.equal(
    isVerifiedCloudOwnerIdentity({
      ...validOwnerIdentity,
      uid: 'ZxDu424IfEdcV6E0Mcp1hVYXZJf2',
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

  console.log(
    'ALL SAVE, MIGRATION, OWNER SECURITY, CATALOG SYNC, SETTINGS, CROSS-DEVICE & FIRESTORE RULES CONTRACT TESTS PASSED (21/21).',
  );
}

runSuite().catch((err) => {
  console.error(err);
  process.exit(1);
});
