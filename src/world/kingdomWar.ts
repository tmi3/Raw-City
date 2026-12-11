import * as THREE from 'three';
import { IS_DEVELOPER_TEST_MODE } from '../systems/devTestMode';
import {
  ActivePromptInfo,
  KingdomWarHudSnapshot,
  KingdomWarPhase,
  KingdomWarSaveState,
  PreservedWarBossState,
  PreservedWarCommanderState,
  PreservedWarEnemyCommanderState,
  PreservedWarGuardState,
  PreservedWarMonsterState,
  PreservedWarProjectileState,
  PreservedWarRemnantState,
  ShadowRank,
  ShopType,
  WarBossHudEntry,
  WarBossId,
  WarMonsterType,
} from '../types/game';
import {
  ODO_SWORD_ID,
  WAR_DARKNESS_BLADE_ID,
  WAR_DESTRUCTION_MACE_ID,
  WAR_HUNTER_SCYTHE_ID,
} from './items';
import {
  UPGRADE_TO_S_SHARD_COST,
  MERGE_SHADOW_SHARD_COST,
  SHADOW_RANK_ORDER,
} from './shadows';
import { CombatVfxSystem } from './combatVfx';
import { GojoDomainOverride } from './gojoVoidArena';
import { CollisionWorld } from './physics';
import { createDefaultKingdomWarState } from '../systems/storage';
import { WarArmyModelPool, WarArticulatedRig } from './warArmyModels';

export const COMMANDER_SUMMON_COST = 12000;
export const WAR_BOSS_MAX_HP = 6000; // Strictly 2x Founding Titan HP (3000 * 2)
export const WAR_ENEMY_COMMANDER_ID = 'war-enemy-commander';
export const WAR_ENEMY_COMMANDER_MAX_HP = 9000;
export const WAR_ENEMY_COMMANDER_NAME_AR = 'قائد جيش الغزو الأعلى';
export const WAR_ENEMY_COMMANDER_NAME_EN = 'INVASION WAR COMMANDER';
export const LEVEL5_WAR_TRIGGER_LEVEL = 5;
export const KINGDOM_ATTACK_SOLDIER_COUNT = 100;
export const KINGDOM_ATTACK_VICTORY_XP = 4000;
export const KINGDOM_ATTACK_VICTORY_COINS = 100000;
export const WAR_SQUAD_COUNT = 10;
export const WAR_SQUAD_SIZE = 10;
export const WAR_GUARD_COUNT = 8;
export type WarSquadRole = 'player' | 'shadows' | 'guards' | 'structures';
export const WAR_SQUAD_ROLES: readonly WarSquadRole[] = [
  'player',     // Squad 0 (North vanguard, 10)
  'shadows',    // Squad 1 (North vanguard, 10)
  'guards',     // Squad 2 (North vanguard, 10)
  'structures', // Squad 3 (North siege, 10)
  'shadows',    // Squad 4 (East flank, 10)
  'guards',     // Squad 5 (East flank, 10)
  'player',     // Squad 6 (South flank, 10)
  'structures', // Squad 7 (South siege, 10)
  'shadows',    // Squad 8 (West flank, 10)
  'guards',     // Squad 9 (West flank, 10)
] as const;
export const WAVE1_MONSTER_COUNTS: Record<WarMonsterType, number> = {
  fast: 26,
  massive: 24,
  ranged: 24,
  armored: 26,
}; // Exact total = 100 soldiers in 10 organized squads
export const WAVE2_MONSTER_COUNTS: Record<WarMonsterType, number> = {
  fast: 26,
  massive: 24,
  ranged: 24,
  armored: 26,
}; // Exact total = 100 empowered soldiers in 10 organized squads

export interface WarBossSpec {
  id: WarBossId;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  maxHp: number;
  lightDamage: number;
  heavyDamage: number;
  moveSpeed: number;
  rewardCoins: number;
  rewardWeaponId: string;
  extractionChancePct: number;
  accentHex: number;
}

export const WAR_BOSS_SPECS: Record<WarBossId, WarBossSpec> = {
  'war-boss-destruction': {
    id: 'war-boss-destruction',
    nameAr: 'زعيم التدمير — عملاق الحمم الساحق',
    nameEn: 'DESTRUCTION OVERLORD',
    roleAr: 'يحطم مباني المملكة ودفاعاتها بمطرقته البركانية',
    maxHp: WAR_BOSS_MAX_HP,
    lightDamage: 88, // 2x Founding light (~44)
    heavyDamage: 132, // 2x Founding heavy (~65)
    moveSpeed: 5.0,
    rewardCoins: 4000,
    rewardWeaponId: WAR_DESTRUCTION_MACE_ID,
    extractionChancePct: 100,
    accentHex: 0xff5a1f,
  },
  'war-boss-hunter': {
    id: 'war-boss-hunter',
    nameAr: 'زعيم الصياد — شبح المناجل القرمزية',
    nameEn: 'CRIMSON HUNTER',
    roleAr: 'يطارد اللاعب والحراس بسرعة خاطفة ومناجل مزدوجة',
    maxHp: WAR_BOSS_MAX_HP,
    lightDamage: 78,
    heavyDamage: 124,
    moveSpeed: 8.6,
    rewardCoins: 5000,
    rewardWeaponId: WAR_HUNTER_SCYTHE_ID,
    extractionChancePct: 100,
    accentHex: 0xf43f5e,
  },
  'war-boss-darkness': {
    id: 'war-boss-darkness',
    nameAr: 'زعيم الظلام — ملك الهاوية البنفسجية',
    nameEn: 'SOVEREIGN OF DARKNESS',
    roleAr: 'يطلق أعمدة الظلام وصواعق الفراغ على الجيش والقلعة',
    maxHp: WAR_BOSS_MAX_HP,
    lightDamage: 80,
    heavyDamage: 128,
    moveSpeed: 5.8,
    rewardCoins: 6500,
    rewardWeaponId: WAR_DARKNESS_BLADE_ID,
    extractionChancePct: 100,
    accentHex: 0xa855f7,
  },
};

export interface KingdomStructureAnchor {
  id: string;
  nameAr: string;
  pos: THREE.Vector3;
  radius: number;
}

export const KINGDOM_STRUCTURE_ANCHORS: KingdomStructureAnchor[] = [
  { id: 'struct-gate', nameAr: 'بوابة باب السلام المركزية', pos: new THREE.Vector3(0, 0, -10), radius: 5.2 },
  { id: 'struct-chamber', nameAr: 'غرفة قيادة الجيش', pos: new THREE.Vector3(0, 0, 35), radius: 5.0 },
  { id: 'struct-upgrade', nameAr: 'ورشة الصقل والتطوير', pos: new THREE.Vector3(21, 0, -8), radius: 4.5 },
  { id: 'struct-mosque', nameAr: 'جامع النور الكبير', pos: new THREE.Vector3(36, 0, 10), radius: 6.5 },
  { id: 'struct-hoodie', nameAr: 'المتجر الكبير', pos: new THREE.Vector3(19, 0, 34), radius: 7.5 },
  { id: 'struct-souq', nameAr: 'سوق الحرير التراثي', pos: new THREE.Vector3(-34, 0, 14), radius: 5.2 },
  { id: 'struct-market', nameAr: 'خان العاصي', pos: new THREE.Vector3(-22, 0, -40), radius: 4.8 },
];

export const OCCUPIED_DISTRICT_CONFIG: Array<{
  id: string;
  nameAr: string;
  centerX: number;
  centerZ: number;
  blockedShops: ShopType[];
}> = [
  {
    id: 'modern-boulevard',
    nameAr: 'جادة الجلاء الحديثة',
    centerX: 4,
    centerZ: -40,
    blockedShops: ['market'],
  },
  {
    id: 'bab-al-salam',
    nameAr: 'باب السلام وساحة الياسمين',
    centerX: 0,
    centerZ: 8,
    blockedShops: ['food', 'hoodie', 'clothing', 'shadows', 'upgrade'],
  },
  {
    id: 'souq-al-harir',
    nameAr: 'سوق الحرير وخان الجمرك',
    centerX: -36,
    centerZ: 14,
    blockedShops: [],
  },
  {
    id: 'old-damascus',
    nameAr: 'حارات دمشق القديمة',
    centerX: 10,
    centerZ: 45,
    blockedShops: [],
  },
];

interface WarMonsterActor {
  id: string;
  type: WarMonsterType;
  districtId?: string;
  rig: WarArticulatedRig;
  pos: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  damage: number;
  moveSpeed: number;
  armorReduction: number; // e.g., 0.48 for armored
  attackRange: number;
  attackCooldown: number;
  swingTimer: number;
  hitFlashTimer: number;
  targetStructureIdx: number;
  phaseOffset: number;
  alive: boolean;
  squadId: number;
  squadSlot: number;
  squadRole: WarSquadRole;
}

interface WarEnemyCommanderActor {
  rig: WarArticulatedRig;
  pos: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  lightDamage: number;
  heavyDamage: number;
  moveSpeed: number;
  attackCooldown: number;
  skillCooldown: number;
  swingTimer: number;
  telegraphTimer: number;
  telegraphPos: THREE.Vector3;
  telegraphMesh: THREE.Mesh;
  hitFlashTimer: number;
  phaseOffset: number;
  alive: boolean;
}

interface WarBossActor {
  spec: WarBossSpec;
  rig: WarArticulatedRig;
  pos: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  skillCooldown: number;
  swingTimer: number;
  telegraphTimer: number;
  telegraphKind: 'none' | 'lava-smash' | 'crimson-dash' | 'dark-pillar';
  telegraphPos: THREE.Vector3;
  telegraphMesh: THREE.Mesh;
  hitFlashTimer: number;
  targetStructureIdx: number;
  phaseOffset: number;
  alive: boolean;
  districtId?: string;
}

interface WarGuardActor {
  id: string;
  index: number;
  rig: WarArticulatedRig;
  pos: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  damage: number;
  attackCooldown: number;
  swingTimer: number;
  respawnTimer: number;
  phaseOffset: number;
}

interface WarCommanderActor {
  rig: WarArticulatedRig;
  pos: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  skillCooldown: number;
  warCryCooldown: number;
  warCryBuffTimer: number;
  swingTimer: number;
  respawnTimer: number;
  phaseOffset: number;
}

interface WarProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  fromEnemy: boolean;
  isBoss: boolean;
  life: number;
  active: boolean;
}

interface WarBossRemnant {
  bossId: WarBossId;
  pos: THREE.Vector3;
  group: THREE.Group;
  ring: THREE.Mesh;
  core: THREE.Mesh;
  chancePct: number;
}

interface RebuildBeacon {
  id: string;
  labelAr: string;
  pos: THREE.Vector3;
  repaired: boolean;
  group: THREE.Group;
  ring: THREE.Mesh;
}

export interface WarSimulationCallbacks {
  physics: CollisionWorld;
  combatVfx: CombatVfxSystem;
  playerPos: THREE.Vector3;
  playerRotY: number;
  inBossArena: boolean;
  onPlayerDamaged: (damage: number, reasonAr: string, knockDir: THREE.Vector3) => void;
  onFloatingDamage: (
    pos: THREE.Vector3,
    damage: number,
    labelAr: string,
    kind: 'normal' | 'combo' | 'special',
  ) => void;
  onGrantBossReward: (bossId: WarBossId, coins: number, weaponId: string, nameAr: string) => void;
  onApplyDefeatPenalty: (wave: 1 | 2) => { coinsLost: number; shardsLost: number };
  onGrantWarVictoryBonus: (wave: 1 | 2 | 'liberation', coins: number, shards: number) => void;
  onGrantLevel5VictoryReward?: (xp: number, coins: number, weaponId: string) => void;
  onExtractBossShadow: (bossId: WarBossId, success: boolean, chancePct: number, nameAr: string) => void;
  getPlayerShadowTargets?: () => Array<{ id: string; pos: THREE.Vector3 }>;
  getDefenseGuardTargets?: () => THREE.Vector3[];
  onShadowDamaged?: (shadowId: string, damage: number) => void;
  onWarHornSound?: () => void;
  onDistantArmyAmbience?: () => void;
  onBossSkillSound?: (bossId: WarBossId) => void;
  onCommanderSkillSound?: () => void;
  onRebuildSound?: () => void;
  onAbsorbStructureDamage?: (rawLoss: number) => number;
  onMonsterDefeated?: () => void;
  onToast?: (msgAr: string) => void;
  onStateDirty: () => void;
}

const _tmpVec = new THREE.Vector3();
const _steerTmpVec = new THREE.Vector3();
const _formationTmpVec = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _dummyMatrix = new THREE.Matrix4();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3(1, 1, 1);

const MAX_CONTACT_SHADOWS = 135;
const PROJECTILE_POOL_SIZE = 36;

export class KingdomWarSystem {
  public readonly root = new THREE.Group();
  private readonly modelPool = new WarArmyModelPool();

  private state: KingdomWarSaveState = createDefaultKingdomWarState();
  private monsters: WarMonsterActor[] = [];
  private bosses: WarBossActor[] = [];
  private enemyCommander: WarEnemyCommanderActor | null = null;
  private guards: WarGuardActor[] = [];
  private commander: WarCommanderActor | null = null;
  private remnants: WarBossRemnant[] = [];
  private readonly enemyCmdCrownGeo = new THREE.TorusGeometry(0.62, 0.08, 8, 20);
  private readonly enemyCmdCrownMat = new THREE.MeshBasicMaterial({
    color: 0xff1e42,
    transparent: true,
    opacity: 0.92,
  });
  private rebuildBeacons: RebuildBeacon[] = [];
  private projectiles: WarProjectile[] = [];

  private readonly shadowDiscMesh: THREE.InstancedMesh;
  private readonly shadowDiscGeo: THREE.CircleGeometry;
  private readonly shadowDiscMat: THREE.MeshBasicMaterial;
  private readonly projGeo: THREE.OctahedronGeometry;
  private readonly enemyProjMat: THREE.MeshBasicMaterial;
  private readonly bossProjMat: THREE.MeshBasicMaterial;
  private readonly remnantGeo: THREE.OctahedronGeometry;
  private readonly remnantRingGeo: THREE.RingGeometry;
  private readonly remnantMat: THREE.MeshBasicMaterial;
  private readonly rebuildMat: THREE.MeshBasicMaterial;
  private readonly telegraphRingGeo: THREE.RingGeometry;
  private readonly telegraphMat: THREE.MeshBasicMaterial;

  private elapsed = 0;
  private animFrameTick = 0;
  private ambienceTimer = 8;
  private activeBannerTimer = 0;
  private resultBannerTimer = 0;
  private warResultBannerAr: string | null = null;
  private activeBannerAr: string | null = null;
  private spawnSequenceSeed = 1;
  private readonly threatPosCache: Array<{ pos: THREE.Vector3; isBoss: boolean }> = [];
  private readonly hostileTargetsCache: Array<{
    kind: 'boss' | 'mob';
    id: string;
    pos: THREE.Vector3;
    radius: number;
  }> = [];
  private readonly enemyProjCache: Array<{ index: number; pos: THREE.Vector3; vel: THREE.Vector3 }> = [];
  private domainLockedTarget: { kind: 'war_mob' | 'war_boss' | 'war_commander'; id: string } | null = null;
  private domainOverride: GojoDomainOverride | null = null;

  constructor() {
    this.shadowDiscGeo = new THREE.CircleGeometry(0.68, 12);
    this.shadowDiscGeo.rotateX(-Math.PI / 2);
    this.shadowDiscMat = new THREE.MeshBasicMaterial({
      color: 0x050508,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.shadowDiscMesh = new THREE.InstancedMesh(
      this.shadowDiscGeo,
      this.shadowDiscMat,
      MAX_CONTACT_SHADOWS,
    );
    this.shadowDiscMesh.count = 0;
    this.shadowDiscMesh.frustumCulled = false;
    this.root.add(this.shadowDiscMesh);

    this.projGeo = new THREE.OctahedronGeometry(0.24, 0);
    this.enemyProjMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
    this.bossProjMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
      const mesh = new THREE.Mesh(this.projGeo, this.enemyProjMat);
      mesh.visible = false;
      this.root.add(mesh);
      this.projectiles.push({
        mesh,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        damage: 20,
        fromEnemy: true,
        isBoss: false,
        life: 0,
        active: false,
      });
    }

    this.remnantGeo = new THREE.OctahedronGeometry(0.42, 0);
    this.remnantRingGeo = new THREE.RingGeometry(0.9, 1.35, 24);
    this.remnantRingGeo.rotateX(-Math.PI / 2);
    this.remnantMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.rebuildMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });

    this.telegraphRingGeo = new THREE.RingGeometry(0.2, 1.0, 28);
    this.telegraphRingGeo.rotateX(-Math.PI / 2);
    this.telegraphMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
  }

  private syncEntityVisibilityForPauseState(): void {
    for (const m of this.monsters) {
      m.rig.root.visible = m.alive;
    }
    for (const b of this.bosses) {
      b.rig.root.visible = b.alive;
      b.telegraphMesh.visible = b.alive && b.telegraphTimer > 0;
    }
    if (this.enemyCommander) {
      this.enemyCommander.rig.root.visible = this.enemyCommander.alive;
      this.enemyCommander.telegraphMesh.visible =
        this.enemyCommander.alive && this.enemyCommander.telegraphTimer > 0;
    }
    for (const p of this.projectiles) {
      p.mesh.visible = p.active;
    }
  }

  private updateContactShadows(): void {
    let shadowIdx = 0;
    const pushShadow = (pos: THREE.Vector3, scale: number) => {
      if (shadowIdx >= MAX_CONTACT_SHADOWS) return;
      _tmpVec.set(pos.x, Math.max(0.03, pos.y + 0.03), pos.z);
      _dummyScale.setScalar(scale);
      _dummyMatrix.compose(_tmpVec, _dummyQuat, _dummyScale);
      this.shadowDiscMesh.setMatrixAt(shadowIdx++, _dummyMatrix);
    };

    for (const m of this.monsters) {
      if (!m.alive) continue;
      pushShadow(m.pos, m.type === 'massive' ? 1.55 : 0.95);
    }
    for (const b of this.bosses) {
      if (!b.alive) continue;
      pushShadow(b.pos, 2.3);
    }
    if (this.enemyCommander && this.enemyCommander.alive) {
      pushShadow(this.enemyCommander.pos, 2.05);
    }
    for (const g of this.guards) {
      if (g.respawnTimer > 0) continue;
      pushShadow(g.pos, 0.9);
    }
    if (this.commander && this.commander.respawnTimer <= 0) {
      pushShadow(this.commander.pos, 1.45);
    }
    this.shadowDiscMesh.count = shadowIdx;
    this.shadowDiscMesh.instanceMatrix.needsUpdate = true;
  }

  private restorePreservedEntities(saved: KingdomWarSaveState): void {
    if (Array.isArray(saved.preservedMonsters)) {
      for (let idx = 0; idx < saved.preservedMonsters.length; idx++) {
        const pm = saved.preservedMonsters[idx];
        const rig = this.modelPool.createWarMonsterRig(pm.type);
        rig.root.position.set(pm.pos.x, pm.pos.y, pm.pos.z);
        rig.root.rotation.y = pm.yaw;
        this.root.add(rig.root);
        const squadId =
          typeof pm.squadId === 'number'
            ? pm.squadId % WAR_SQUAD_COUNT
            : Math.floor(idx / WAR_SQUAD_SIZE) % WAR_SQUAD_COUNT;
        const squadSlot =
          typeof pm.squadSlot === 'number' ? pm.squadSlot % WAR_SQUAD_SIZE : idx % WAR_SQUAD_SIZE;
        const squadRole: WarSquadRole =
          pm.squadRole ?? WAR_SQUAD_ROLES[squadId] ?? 'guards';
        const actor: WarMonsterActor = {
          id: pm.id,
          type: pm.type,
          districtId: pm.districtId,
          rig,
          pos: new THREE.Vector3(pm.pos.x, pm.pos.y, pm.pos.z),
          yaw: pm.yaw,
          hp: pm.hp,
          maxHp: pm.maxHp,
          damage: pm.damage,
          moveSpeed: pm.moveSpeed,
          armorReduction: pm.armorReduction,
          attackRange: pm.attackRange,
          attackCooldown: pm.attackCooldown,
          swingTimer: pm.swingTimer,
          hitFlashTimer: pm.hitFlashTimer,
          targetStructureIdx: pm.targetStructureIdx,
          phaseOffset: pm.phaseOffset,
          alive: pm.alive,
          squadId,
          squadSlot,
          squadRole,
        };
        this.modelPool.animateRig(actor.rig, 0, 0, this.elapsed, actor.phaseOffset, 0);
        this.monsters.push(actor);
      }
    }

    if (Array.isArray(saved.preservedBosses)) {
      for (const pb of saved.preservedBosses) {
        const spec = WAR_BOSS_SPECS[pb.id];
        if (!spec) continue;
        const rig = this.modelPool.createWarBossRig(pb.id, false);
        rig.root.position.set(pb.pos.x, pb.pos.y, pb.pos.z);
        rig.root.rotation.y = pb.yaw;
        this.root.add(rig.root);
        const telegraphMesh = new THREE.Mesh(this.telegraphRingGeo, this.telegraphMat);
        telegraphMesh.position.set(pb.telegraphPos.x, 0.08, pb.telegraphPos.z);
        telegraphMesh.scale.setScalar(5.8);
        telegraphMesh.visible = false;
        this.root.add(telegraphMesh);
        const actor: WarBossActor = {
          spec,
          rig,
          pos: new THREE.Vector3(pb.pos.x, pb.pos.y, pb.pos.z),
          yaw: pb.yaw,
          hp: pb.hp,
          maxHp: pb.maxHp,
          attackCooldown: pb.attackCooldown,
          skillCooldown: pb.skillCooldown,
          swingTimer: pb.swingTimer,
          telegraphTimer: pb.telegraphTimer,
          telegraphKind: pb.telegraphKind,
          telegraphPos: new THREE.Vector3(pb.telegraphPos.x, pb.telegraphPos.y, pb.telegraphPos.z),
          telegraphMesh,
          hitFlashTimer: pb.hitFlashTimer,
          targetStructureIdx: pb.targetStructureIdx,
          phaseOffset: pb.phaseOffset,
          alive: pb.alive,
          districtId: pb.districtId,
        };
        this.modelPool.animateRig(actor.rig, 0, 0, this.elapsed, actor.phaseOffset, 0);
        this.bosses.push(actor);
      }
    }

    if (saved.preservedEnemyCommander && !this.state.enemyCommanderDefeated) {
      const pec = saved.preservedEnemyCommander;
      const ec = this.createEnemyCommanderActor(pec.pos.x, pec.pos.z);
      ec.pos.set(pec.pos.x, pec.pos.y, pec.pos.z);
      ec.yaw = pec.yaw;
      ec.hp = pec.hp;
      ec.maxHp = pec.maxHp;
      ec.attackCooldown = pec.attackCooldown;
      ec.skillCooldown = pec.skillCooldown;
      ec.swingTimer = pec.swingTimer;
      ec.telegraphTimer = pec.telegraphTimer;
      ec.telegraphPos.set(pec.telegraphPos.x, pec.telegraphPos.y, pec.telegraphPos.z);
      ec.hitFlashTimer = pec.hitFlashTimer;
      ec.phaseOffset = pec.phaseOffset;
      ec.alive = pec.alive && pec.hp > 0;
      ec.rig.root.position.copy(ec.pos);
      ec.rig.root.rotation.y = ec.yaw;
      this.modelPool.animateRig(ec.rig, 0, 0, this.elapsed, ec.phaseOffset, 0);
      this.enemyCommander = ec;
    }

    if (Array.isArray(saved.preservedProjectiles)) {
      for (let i = 0; i < saved.preservedProjectiles.length && i < this.projectiles.length; i++) {
        const pp = saved.preservedProjectiles[i];
        const slot = this.projectiles[i];
        slot.active = true;
        slot.pos.set(pp.pos.x, pp.pos.y, pp.pos.z);
        slot.vel.set(pp.vel.x, pp.vel.y, pp.vel.z);
        slot.damage = pp.damage;
        slot.fromEnemy = pp.fromEnemy;
        slot.isBoss = pp.isBoss;
        slot.life = pp.life;
        slot.mesh.material = pp.isBoss ? this.bossProjMat : this.enemyProjMat;
        slot.mesh.scale.setScalar(pp.isBoss ? 1.8 : 1.0);
        slot.mesh.position.copy(slot.pos);
        slot.mesh.visible = false;
      }
    }
  }

  public loadState(saved: KingdomWarSaveState | undefined, nowEpochMs = Date.now()): void {
    this.clearDynamicEntities();
    this.state = saved ? {
      ...createDefaultKingdomWarState(nowEpochMs),
      ...saved,
      defeatedBossIds: [...(saved.defeatedBossIds ?? [])],
      bossRewardClaimedIds: [...(saved.bossRewardClaimedIds ?? [])],
      bossExtractionAttemptedIds: [...(saved.bossExtractionAttemptedIds ?? [])],
      occupiedDistrictsCleared: [...(saved.occupiedDistrictsCleared ?? [])],
    } : createDefaultKingdomWarState(nowEpochMs);

    // Kingdom Attack runs strictly automatically without manual pause/stop controls.
    if (
      saved?.phase === 'countdown' &&
      saved?.attackPaused &&
      typeof saved.pausedCountdownRemainingMs === 'number' &&
      Number.isFinite(saved.pausedCountdownRemainingMs)
    ) {
      this.state.attackStartAtEpochMs =
        nowEpochMs + Math.max(0, Math.floor(saved.pausedCountdownRemainingMs));
    }
    this.state.attackPaused = false;
    this.state.pauseStateManaged = true;
    this.state.pausedCountdownRemainingMs = null;
    this.state.pausedMonstersRemaining = null;

    this.elapsed = typeof saved?.elapsedSeconds === 'number' ? saved.elapsedSeconds : 0;
    this.ambienceTimer = typeof saved?.ambienceTimer === 'number' ? saved.ambienceTimer : 8;
    this.spawnSequenceSeed =
      typeof saved?.spawnSequenceSeed === 'number' ? Math.max(1, saved.spawnSequenceSeed) : 1;

    this.spawnGuards();
    if (saved?.preservedGuards && saved.preservedGuards.length > 0) {
      for (const pg of saved.preservedGuards) {
        const g = this.guards.find((x) => x.index === pg.index || x.id === pg.id);
        if (!g) continue;
        g.pos.set(pg.pos.x, pg.pos.y, pg.pos.z);
        g.yaw = pg.yaw;
        g.maxHp = Math.min(Math.max(1, pg.maxHp), 210);
        g.hp = Math.min(Math.max(0, pg.hp), g.maxHp);
        g.damage = Math.min(Math.max(1, pg.damage), 18);
        g.attackCooldown = pg.attackCooldown;
        g.swingTimer = pg.swingTimer;
        g.respawnTimer = pg.respawnTimer;
        g.phaseOffset = pg.phaseOffset;
        g.rig.root.position.copy(g.pos);
        g.rig.root.rotation.y = g.yaw;
        g.rig.root.visible = g.respawnTimer <= 0;
      }
    }

    if (this.state.commanderSummoned) {
      this.spawnCommanderActor();
      if (this.commander && saved?.preservedCommander) {
        const pc = saved.preservedCommander;
        this.commander.pos.set(pc.pos.x, pc.pos.y, pc.pos.z);
        this.commander.yaw = pc.yaw;
        this.commander.hp = pc.hp;
        this.commander.maxHp = pc.maxHp;
        this.commander.attackCooldown = pc.attackCooldown;
        this.commander.skillCooldown = pc.skillCooldown;
        this.commander.warCryCooldown = pc.warCryCooldown;
        this.commander.warCryBuffTimer = pc.warCryBuffTimer;
        this.commander.swingTimer = pc.swingTimer;
        this.commander.respawnTimer = pc.respawnTimer;
        this.commander.phaseOffset = pc.phaseOffset;
        this.commander.rig.root.position.copy(this.commander.pos);
        this.commander.rig.root.rotation.y = this.commander.yaw;
        this.commander.rig.root.visible = this.commander.respawnTimer <= 0;
      }
    }

    if (Array.isArray(saved?.preservedRemnants)) {
      for (const rem of saved.preservedRemnants) {
        if (this.state.bossExtractionAttemptedIds.includes(rem.bossId)) continue;
        const group = new THREE.Group();
        group.position.set(rem.pos.x, rem.pos.y + 0.08, rem.pos.z);
        const ring = new THREE.Mesh(this.remnantRingGeo, this.remnantMat);
        ring.scale.setScalar(1.45);
        const core = new THREE.Mesh(this.remnantGeo, this.remnantMat);
        core.position.y = 1.25;
        group.add(ring, core);
        this.root.add(group);
        this.remnants.push({
          bossId: rem.bossId,
          pos: new THREE.Vector3(rem.pos.x, rem.pos.y, rem.pos.z),
          group,
          ring,
          core,
          chancePct: rem.chancePct,
        });
      }
    }

    const hasPreservedEntities =
      saved &&
      (Array.isArray(saved.preservedMonsters) || Array.isArray(saved.preservedBosses));

    if (hasPreservedEntities && saved) {
      this.restorePreservedEntities(saved);
      if (this.state.phase === 'countdown') {
        if (this.state.attackStartAtEpochMs - nowEpochMs <= 0) {
          this.state.level5AttackTriggered = true;
          this.beginAttackWave(this.state.wave, this.monsters.length === 0 && this.bosses.length === 0);
        }
      } else if (this.state.phase === 'rebuilding') {
        this.spawnRebuildBeacons();
      }
      this.syncEntityVisibilityForPauseState();
      this.updateContactShadows();
      return;
    }

    if (this.state.phase === 'countdown') {
      const rem = this.state.attackStartAtEpochMs - nowEpochMs;
      if (rem <= 0) {
        this.state.level5AttackTriggered = true;
        this.beginAttackWave(this.state.wave, false);
      } else {
        this.spawnStagedArmy(this.state.wave);
      }
    } else if (this.state.phase === 'attack_active') {
      this.beginAttackWave(this.state.wave, true);
    } else if (this.state.phase === 'rebuilding') {
      this.spawnRebuildBeacons();
    } else if (this.state.phase === 'occupied') {
      this.spawnOccupiedGarrisons();
    }
    this.syncEntityVisibilityForPauseState();
    this.updateContactShadows();
  }

  public exportState(): KingdomWarSaveState {
    const preservedMonsters: PreservedWarMonsterState[] = this.monsters.map((m) => ({
      id: m.id,
      type: m.type,
      ...(m.districtId !== undefined ? { districtId: m.districtId } : {}),
      pos: { x: m.pos.x, y: m.pos.y, z: m.pos.z },
      yaw: m.yaw,
      hp: m.hp,
      maxHp: m.maxHp,
      damage: m.damage,
      moveSpeed: m.moveSpeed,
      armorReduction: m.armorReduction,
      attackRange: m.attackRange,
      attackCooldown: m.attackCooldown,
      swingTimer: m.swingTimer,
      hitFlashTimer: m.hitFlashTimer,
      targetStructureIdx: m.targetStructureIdx,
      phaseOffset: m.phaseOffset,
      alive: m.alive,
      squadId: m.squadId,
      squadSlot: m.squadSlot,
      squadRole: m.squadRole,
    }));

    const preservedBosses: PreservedWarBossState[] = this.bosses.map((b) => ({
      id: b.spec.id,
      pos: { x: b.pos.x, y: b.pos.y, z: b.pos.z },
      yaw: b.yaw,
      hp: b.hp,
      maxHp: b.maxHp,
      attackCooldown: b.attackCooldown,
      skillCooldown: b.skillCooldown,
      swingTimer: b.swingTimer,
      telegraphTimer: b.telegraphTimer,
      telegraphKind: b.telegraphKind,
      telegraphPos: { x: b.telegraphPos.x, y: b.telegraphPos.y, z: b.telegraphPos.z },
      hitFlashTimer: b.hitFlashTimer,
      targetStructureIdx: b.targetStructureIdx,
      phaseOffset: b.phaseOffset,
      alive: b.alive,
      ...(b.districtId !== undefined ? { districtId: b.districtId } : {}),
    }));

    const preservedProjectiles: PreservedWarProjectileState[] = this.projectiles
      .filter((p) => p.active)
      .map((p) => ({
        pos: { x: p.pos.x, y: p.pos.y, z: p.pos.z },
        vel: { x: p.vel.x, y: p.vel.y, z: p.vel.z },
        damage: p.damage,
        fromEnemy: p.fromEnemy,
        life: p.life,
        isBoss: p.isBoss,
      }));

    const preservedRemnants: PreservedWarRemnantState[] = this.remnants.map((r) => ({
      bossId: r.bossId,
      pos: { x: r.pos.x, y: r.pos.y, z: r.pos.z },
      chancePct: r.chancePct,
    }));

    const preservedGuards: PreservedWarGuardState[] = this.guards.map((g) => ({
      id: g.id,
      index: g.index,
      pos: { x: g.pos.x, y: g.pos.y, z: g.pos.z },
      yaw: g.yaw,
      hp: g.hp,
      maxHp: g.maxHp,
      damage: g.damage,
      attackCooldown: g.attackCooldown,
      swingTimer: g.swingTimer,
      respawnTimer: g.respawnTimer,
      phaseOffset: g.phaseOffset,
    }));

    const preservedCommander: PreservedWarCommanderState | null = this.commander
      ? {
          pos: { x: this.commander.pos.x, y: this.commander.pos.y, z: this.commander.pos.z },
          yaw: this.commander.yaw,
          hp: this.commander.hp,
          maxHp: this.commander.maxHp,
          attackCooldown: this.commander.attackCooldown,
          skillCooldown: this.commander.skillCooldown,
          warCryCooldown: this.commander.warCryCooldown,
          warCryBuffTimer: this.commander.warCryBuffTimer,
          swingTimer: this.commander.swingTimer,
          respawnTimer: this.commander.respawnTimer,
          phaseOffset: this.commander.phaseOffset,
        }
      : null;

    return {
      ...this.state,
      attackPaused: false,
      pauseStateManaged: true,
      pausedCountdownRemainingMs: null,
      pausedMonstersRemaining: null,
      elapsedSeconds: this.elapsed,
      ambienceTimer: this.ambienceTimer,
      spawnSequenceSeed: this.spawnSequenceSeed,
      defeatedBossIds: [...this.state.defeatedBossIds],
      bossRewardClaimedIds: [...this.state.bossRewardClaimedIds],
      bossExtractionAttemptedIds: [...this.state.bossExtractionAttemptedIds],
      occupiedDistrictsCleared: [...this.state.occupiedDistrictsCleared],
      preservedMonsters,
      preservedBosses,
      preservedProjectiles,
      preservedRemnants,
      preservedGuards,
      preservedCommander,
      level5AttackTriggered: Boolean(this.state.level5AttackTriggered),
      level5VictoryRewardClaimed: Boolean(this.state.level5VictoryRewardClaimed),
      enemyCommanderDefeated: Boolean(this.state.enemyCommanderDefeated),
      preservedEnemyCommander: this.enemyCommander
        ? ({
            pos: {
              x: this.enemyCommander.pos.x,
              y: this.enemyCommander.pos.y,
              z: this.enemyCommander.pos.z,
            },
            yaw: this.enemyCommander.yaw,
            hp: this.enemyCommander.hp,
            maxHp: this.enemyCommander.maxHp,
            attackCooldown: this.enemyCommander.attackCooldown,
            skillCooldown: this.enemyCommander.skillCooldown,
            swingTimer: this.enemyCommander.swingTimer,
            telegraphTimer: this.enemyCommander.telegraphTimer,
            telegraphPos: {
              x: this.enemyCommander.telegraphPos.x,
              y: this.enemyCommander.telegraphPos.y,
              z: this.enemyCommander.telegraphPos.z,
            },
            hitFlashTimer: this.enemyCommander.hitFlashTimer,
            phaseOffset: this.enemyCommander.phaseOffset,
            alive: this.enemyCommander.alive,
          } satisfies PreservedWarEnemyCommanderState)
        : null,
    };
  }

  /**
   * Immediately triggers the Kingdom Attack when the player reaches Level 5 on the surface.
   * Strictly silent (zero countdowns, warnings, or pre-announcements) and idempotent across saves/reloads.
   */
  public tryTriggerSuddenLevel5Attack(playerLevel: number, inBossWorld: boolean): boolean {
    if (playerLevel < LEVEL5_WAR_TRIGGER_LEVEL || inBossWorld) return false;
    if (this.state.level5AttackTriggered) return false;
    if (
      this.state.phase === 'attack_active' ||
      this.state.phase === 'victory' ||
      this.state.phase === 'liberated' ||
      this.state.phase === 'rebuilding' ||
      this.state.phase === 'occupied'
    ) {
      this.state.level5AttackTriggered = true;
      return false;
    }

    this.state.level5AttackTriggered = true;
    this.state.attackPaused = false;
    this.state.pauseStateManaged = true;
    this.state.pausedCountdownRemainingMs = 0;
    this.state.pausedMonstersRemaining = null;
    this.state.wave = 1;
    this.state.defeatedBossIds = [];
    this.state.enemyCommanderDefeated = false;
    this.state.warOutcomeProcessedWave = 0;
    this.state.kingdomIntegrity = 100;

    this.beginAttackWave(1, true, true);
    this.activeBannerAr = null;
    this.activeBannerTimer = 0;
    this.warResultBannerAr = null;
    this.resultBannerTimer = 0;
    this.updateContactShadows();
    return true;
  }

  public isLevel5AttackTriggered(): boolean {
    return Boolean(this.state.level5AttackTriggered);
  }

  public isLevel5VictoryRewardClaimed(): boolean {
    return Boolean(this.state.level5VictoryRewardClaimed);
  }

  public getSquadDistributionSummary(): Record<WarSquadRole, number> {
    const counts: Record<WarSquadRole, number> = {
      player: 0,
      shadows: 0,
      guards: 0,
      structures: 0,
    };
    for (const m of this.monsters) {
      if (!m.alive) continue;
      counts[m.squadRole] += 1;
    }
    return counts;
  }

  public getPhase(): KingdomWarPhase {
    return this.state.phase;
  }

  public isAttackPaused(): boolean {
    return false;
  }

  public isBlockedShop(shopType: ShopType): { blocked: boolean; districtAr?: string } {
    if (this.state.phase !== 'occupied') return { blocked: false };
    for (const d of OCCUPIED_DISTRICT_CONFIG) {
      if (this.state.occupiedDistrictsCleared.includes(d.id)) continue;
      if (d.blockedShops.includes(shopType)) {
        return { blocked: true, districtAr: d.nameAr };
      }
    }
    return { blocked: false };
  }

  public getCommanderUpgradeCoinCost(): number {
    return 1800 * Math.max(1, this.state.commanderLevel);
  }

  public getCommanderNextRankShardCost(): { nextRank: ShadowRank | null; shardCost: number } {
    const idx = SHADOW_RANK_ORDER.indexOf(this.state.commanderRank);
    const maxCommanderIdx = SHADOW_RANK_ORDER.indexOf('SSS');
    if (idx < 0 || idx >= maxCommanderIdx) {
      return { nextRank: null, shardCost: 0 };
    }
    const nextRank = SHADOW_RANK_ORDER[idx + 1];
    const shardCost = nextRank === 'S' ? UPGRADE_TO_S_SHARD_COST : MERGE_SHADOW_SHARD_COST;
    return { nextRank, shardCost };
  }

  public getCommanderStats(): { attackPower: number; maxHp: number } {
    const rankIdx = Math.max(5, SHADOW_RANK_ORDER.indexOf(this.state.commanderRank));
    const rankMult = 1 + (rankIdx - 5) * 0.45;
    const lvl = this.state.commanderLevel;
    return {
      attackPower: Math.round((135 + (lvl - 1) * 28) * rankMult),
      maxHp: Math.round((2400 + (lvl - 1) * 320) * rankMult),
    };
  }

  public summonCommander(
    availableCoins: number,
  ): { ok: boolean; coinsSpent: number; messageAr: string } {
    if (this.state.commanderSummoned) {
      return { ok: false, coinsSpent: 0, messageAr: 'قائد الجيش الأسطوري مستدعى بالفعل ويقاتل مع جيشك!' };
    }
    if (!IS_DEVELOPER_TEST_MODE && availableCoins < COMMANDER_SUMMON_COST) {
      return {
        ok: false,
        coinsSpent: 0,
        messageAr: `تحتاج إلى ${COMMANDER_SUMMON_COST.toLocaleString('en-US')} د.س لاستدعاء قائد الجيش`,
      };
    }
    this.state.commanderSummoned = true;
    this.spawnCommanderActor();
    this.activeBannerAr = 'تم استدعاء قائد الجيش الأسطوري لقيادة حراس المملكة!';
    this.activeBannerTimer = 3.8;
    return {
      ok: true,
      coinsSpent: IS_DEVELOPER_TEST_MODE ? 0 : COMMANDER_SUMMON_COST,
      messageAr: 'انضم قائد الجيش الأسطوري إلى المعركة بقيادتك!',
    };
  }

  public upgradeCommanderLevel(
    availableCoins: number,
  ): { ok: boolean; coinsSpent: number; messageAr: string } {
    if (!this.state.commanderSummoned) {
      return { ok: false, coinsSpent: 0, messageAr: 'استدعِ قائد الجيش أولاً من الغرفة!' };
    }
    if (this.state.commanderLevel >= 10) {
      return { ok: false, coinsSpent: 0, messageAr: 'وصل قائد الجيش إلى أقصى مستوى (+10)!' };
    }
    const cost = this.getCommanderUpgradeCoinCost();
    if (!IS_DEVELOPER_TEST_MODE && availableCoins < cost) {
      return {
        ok: false,
        coinsSpent: 0,
        messageAr: `تحتاج إلى ${cost.toLocaleString('en-US')} د.س لتطوير مستوى قائد الجيش`,
      };
    }
    this.state.commanderLevel += 1;
    const stats = this.getCommanderStats();
    if (this.commander) {
      this.commander.maxHp = stats.maxHp;
      this.commander.hp = stats.maxHp;
    }
    return {
      ok: true,
      coinsSpent: IS_DEVELOPER_TEST_MODE ? 0 : cost,
      messageAr: `ارتقى قائد الجيش إلى المستوى +${this.state.commanderLevel} (هجوم ${stats.attackPower})!`,
    };
  }

  public evolveCommanderRank(
    availableShards: number,
  ): { ok: boolean; shardsSpent: number; messageAr: string } {
    if (!this.state.commanderSummoned) {
      return { ok: false, shardsSpent: 0, messageAr: 'استدعِ قائد الجيش أولاً من الغرفة!' };
    }
    const { nextRank, shardCost } = this.getCommanderNextRankShardCost();
    if (!nextRank) {
      return { ok: false, shardsSpent: 0, messageAr: 'وصل قائد الجيش إلى أعلى رتبة أسطورية (SSS)!' };
    }
    if (!IS_DEVELOPER_TEST_MODE && availableShards < shardCost) {
      return {
        ok: false,
        shardsSpent: 0,
        messageAr: `تحتاج إلى ${shardCost} من شظايا الظلال لترقية رتبة القائد إلى ${nextRank}`,
      };
    }
    this.state.commanderRank = nextRank;
    const stats = this.getCommanderStats();
    if (this.commander) {
      this.commander.maxHp = stats.maxHp;
      this.commander.hp = stats.maxHp;
      this.commander.rig.root.scale.setScalar(1 + Math.max(0, SHADOW_RANK_ORDER.indexOf(nextRank) - 5) * 0.1);
    }
    return {
      ok: true,
      shardsSpent: IS_DEVELOPER_TEST_MODE ? 0 : shardCost,
      messageAr: `تطورت رتبة قائد الجيش إلى ${nextRank}!`,
    };
  }

  private clearDynamicEntities(): void {
    for (const m of this.monsters) this.root.remove(m.rig.root);
    this.monsters.length = 0;

    for (const b of this.bosses) {
      this.root.remove(b.rig.root);
      this.root.remove(b.telegraphMesh);
    }
    this.bosses.length = 0;

    if (this.enemyCommander) {
      this.root.remove(this.enemyCommander.rig.root);
      this.root.remove(this.enemyCommander.telegraphMesh);
      this.enemyCommander = null;
    }

    for (const g of this.guards) this.root.remove(g.rig.root);
    this.guards.length = 0;

    if (this.commander) {
      this.root.remove(this.commander.rig.root);
      this.commander = null;
    }

    for (const r of this.remnants) this.root.remove(r.group);
    this.remnants.length = 0;

    for (const rb of this.rebuildBeacons) this.root.remove(rb.group);
    this.rebuildBeacons.length = 0;

    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    this.shadowDiscMesh.count = 0;
  }

  private clearWaveEnemiesOnly(): void {
    for (const m of this.monsters) this.root.remove(m.rig.root);
    this.monsters.length = 0;
    for (const b of this.bosses) {
      this.root.remove(b.rig.root);
      this.root.remove(b.telegraphMesh);
    }
    this.bosses.length = 0;
    if (this.enemyCommander) {
      this.root.remove(this.enemyCommander.rig.root);
      this.root.remove(this.enemyCommander.telegraphMesh);
      this.enemyCommander = null;
    }
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  private spawnGuards(): void {
    for (let i = 0; i < WAR_GUARD_COUNT; i++) {
      const rig = this.modelPool.createRoyalGuardRig();
      const angle = (i / WAR_GUARD_COUNT) * Math.PI * 2;
      const x = Math.cos(angle) * 6.5;
      const z = -6 + Math.sin(angle) * 4.5;
      rig.root.position.set(x, 0, z);
      this.root.add(rig.root);
      this.guards.push({
        id: `royal-guard-${i + 1}`,
        index: i,
        rig,
        pos: new THREE.Vector3(x, 0, z),
        yaw: Math.PI,
        hp: 210,
        maxHp: 210,
        damage: 18,
        attackCooldown: 0.3 * (i % 3),
        swingTimer: 0,
        respawnTimer: 0,
        phaseOffset: i * 0.77,
      });
    }
  }

  private spawnCommanderActor(): void {
    if (this.commander) return;
    const rig = this.modelPool.createShadowCommanderRig();
    const rankScale = 1 + Math.max(0, SHADOW_RANK_ORDER.indexOf(this.state.commanderRank) - 5) * 0.1;
    rig.root.scale.setScalar(rankScale);
    const pos = new THREE.Vector3(0, 0, 2);
    rig.root.position.copy(pos);
    this.root.add(rig.root);
    const stats = this.getCommanderStats();
    this.commander = {
      rig,
      pos,
      yaw: Math.PI,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      attackCooldown: 0.25,
      skillCooldown: 4.5,
      warCryCooldown: 9.0,
      warCryBuffTimer: 0,
      swingTimer: 0,
      respawnTimer: 0,
      phaseOffset: 0.4,
    };
  }

  private createMonsterActor(
    type: WarMonsterType,
    x: number,
    z: number,
    wave: 1 | 2,
    districtId?: string,
    squadId = 0,
    squadSlot = 0,
    squadRole: WarSquadRole = 'guards',
  ): WarMonsterActor {
    const rig = this.modelPool.createWarMonsterRig(type);
    const hpBoost = wave === 2 ? 1.45 : 1.0;
    const dmgBoost = wave === 2 ? 1.3 : 1.0;
    const baseStats =
      type === 'fast'
        ? { hp: 250, dmg: 26, spd: 7.4, armor: 0, range: 2.1 }
        : type === 'massive'
          ? { hp: 620, dmg: 44, spd: 4.2, armor: 0.12, range: 3.1 }
          : type === 'ranged'
            ? { hp: 300, dmg: 28, spd: 3.9, armor: 0, range: 15.5 }
            : { hp: 500, dmg: 34, spd: 4.1, armor: 0.48, range: 2.35 };

    const maxHp = Math.round(baseStats.hp * hpBoost);
    const damage = Math.round(baseStats.dmg * dmgBoost);
    rig.root.position.set(x, 0, z);
    this.root.add(rig.root);

    return {
      id: `war-mob-${this.spawnSequenceSeed++}`,
      type,
      districtId,
      rig,
      pos: new THREE.Vector3(x, 0, z),
      yaw: 0,
      hp: maxHp,
      maxHp,
      damage,
      moveSpeed: baseStats.spd,
      armorReduction: baseStats.armor,
      attackRange: baseStats.range,
      attackCooldown: 0.4 + Math.random() * 0.7,
      swingTimer: 0,
      hitFlashTimer: 0,
      targetStructureIdx: squadId % KINGDOM_STRUCTURE_ANCHORS.length,
      phaseOffset: Math.random() * Math.PI * 2,
      alive: true,
      squadId,
      squadSlot,
      squadRole,
    };
  }

  private createEnemyCommanderActor(x: number, z: number): WarEnemyCommanderActor {
    const rig = this.modelPool.createShadowCommanderRig();
    rig.root.scale.setScalar(1.32);
    // Attach a distinct floating crimson command halo so the enemy commander is unmistakable
    // without mutating shared allied Shadow Commander materials.
    const crownHalo = new THREE.Mesh(this.enemyCmdCrownGeo, this.enemyCmdCrownMat);
    crownHalo.rotation.x = Math.PI * 0.5;
    crownHalo.position.y = 2.75;
    rig.root.add(crownHalo);
    const groundSeal = new THREE.Mesh(this.enemyCmdCrownGeo, this.enemyCmdCrownMat);
    groundSeal.rotation.x = Math.PI * 0.5;
    groundSeal.scale.setScalar(2.15);
    groundSeal.position.y = 0.08;
    rig.root.add(groundSeal);

    rig.root.position.set(x, 0, z);
    this.root.add(rig.root);

    const telegraphMesh = new THREE.Mesh(this.telegraphRingGeo, this.telegraphMat);
    telegraphMesh.visible = false;
    this.root.add(telegraphMesh);

    return {
      rig,
      pos: new THREE.Vector3(x, 0, z),
      yaw: 0,
      hp: WAR_ENEMY_COMMANDER_MAX_HP,
      maxHp: WAR_ENEMY_COMMANDER_MAX_HP,
      lightDamage: 95,
      heavyDamage: 145,
      moveSpeed: 6.2,
      attackCooldown: 1.1,
      skillCooldown: 5.5,
      swingTimer: 0,
      telegraphTimer: 0,
      telegraphPos: new THREE.Vector3(),
      telegraphMesh,
      hitFlashTimer: 0,
      phaseOffset: 0.7,
      alive: true,
    };
  }

  private createBossActor(bossId: WarBossId, x: number, z: number, districtId?: string): WarBossActor {
    const spec = WAR_BOSS_SPECS[bossId];
    const rig = this.modelPool.createWarBossRig(bossId, false);
    rig.root.position.set(x, 0, z);
    this.root.add(rig.root);
    const telegraphMesh = new THREE.Mesh(this.telegraphRingGeo, this.telegraphMat);
    telegraphMesh.visible = false;
    this.root.add(telegraphMesh);
    return {
      spec,
      rig,
      pos: new THREE.Vector3(x, 0, z),
      yaw: 0,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      attackCooldown: 1.0,
      skillCooldown: 4.5 + Math.random() * 2.5,
      swingTimer: 0,
      telegraphTimer: 0,
      telegraphKind: 'none',
      telegraphPos: new THREE.Vector3(),
      telegraphMesh,
      hitFlashTimer: 0,
      targetStructureIdx: 0,
      phaseOffset: Math.random() * Math.PI * 2,
      alive: true,
      districtId,
    };
  }

  private getSquadStagingSlot(
    squadId: number,
    squadSlot: number,
    outPos: THREE.Vector3,
  ): number {
    // 10 organized 5x2 tactical phalanx blocks positioned outside the four Kingdom gates:
    // Squads 0..3 -> North vanguard (40 soldiers)
    // Squads 4..5 -> East gate flank (20 soldiers)
    // Squads 6..7 -> South gate flank (20 soldiers)
    // Squads 8..9 -> West gate flank (20 soldiers)
    const col = (squadSlot % 5) - 2; // -2..+2
    const row = Math.floor(squadSlot / 5); // 0 = front rank, 1 = rear rank
    const lateralStep = 2.4;
    const depthStep = 2.7;

    if (squadId < 4) {
      const centersX = [-30, -10, 10, 30];
      const baseZ = squadId === 1 || squadId === 2 ? -86 : -90;
      outPos.set(centersX[squadId] + col * lateralStep, 0, baseZ - row * depthStep);
      return 0;
    }
    if (squadId < 6) {
      const centersZ = [14, 34];
      const baseX = 99;
      outPos.set(baseX + row * depthStep, 0, centersZ[squadId - 4] + col * lateralStep);
      return -Math.PI * 0.5;
    }
    if (squadId < 8) {
      const centersX = [-14, 14];
      const baseZ = 76;
      outPos.set(centersX[squadId - 6] + col * lateralStep, 0, baseZ + row * depthStep);
      return Math.PI;
    }
    const centersZ = [-20, 0];
    const baseX = -96;
    outPos.set(baseX - row * depthStep, 0, centersZ[squadId - 8] + col * lateralStep);
    return Math.PI * 0.5;
  }

  private spawnStagedArmy(wave: 1 | 2): void {
    this.clearWaveEnemiesOnly();
    const counts = wave === 2 ? WAVE2_MONSTER_COUNTS : WAVE1_MONSTER_COUNTS;
    const pool: Record<WarMonsterType, number> = {
      armored: counts.armored,
      fast: counts.fast,
      massive: counts.massive,
      ranged: counts.ranged,
    };
    const takeType = (preferred: WarMonsterType[]): WarMonsterType => {
      for (const t of preferred) {
        if (pool[t] > 0) {
          pool[t] -= 1;
          return t;
        }
      }
      for (const t of ['armored', 'fast', 'massive', 'ranged'] as WarMonsterType[]) {
        if (pool[t] > 0) {
          pool[t] -= 1;
          return t;
        }
      }
      return 'armored';
    };

    // Compose 10 balanced 10-soldier tactical squads (front rank melee/shields, rear rank support/ranged)
    // Exact sum = 10 * 10 = 100 soldiers matching WAVE1/WAVE2 counts.
    for (let squadId = 0; squadId < WAR_SQUAD_COUNT; squadId++) {
      const role = WAR_SQUAD_ROLES[squadId] ?? 'guards';
      for (let slot = 0; slot < WAR_SQUAD_SIZE; slot++) {
        const isFrontRank = slot < 5;
        let type: WarMonsterType;
        if (role === 'structures') {
          type = isFrontRank
            ? takeType(['massive', 'armored', 'fast', 'ranged'])
            : takeType(['massive', 'ranged', 'armored', 'fast']);
        } else if (role === 'player') {
          type = isFrontRank
            ? takeType(['fast', 'armored', 'massive', 'ranged'])
            : takeType(['ranged', 'fast', 'armored', 'massive']);
        } else {
          type = isFrontRank
            ? takeType(['armored', 'fast', 'massive', 'ranged'])
            : takeType(['ranged', 'massive', 'armored', 'fast']);
        }
        const yaw = this.getSquadStagingSlot(squadId, slot, _tmpVec);
        const mob = this.createMonsterActor(
          type,
          _tmpVec.x,
          _tmpVec.z,
          wave,
          undefined,
          squadId,
          slot,
          role,
        );
        mob.yaw = yaw;
        mob.rig.root.rotation.y = yaw;
        this.monsters.push(mob);
      }
    }

    const livingBossIds = (['war-boss-destruction', 'war-boss-hunter', 'war-boss-darkness'] as WarBossId[])
      .filter((bid) => !this.state.defeatedBossIds.includes(bid));
    livingBossIds.forEach((bid, idx) => {
      const x = (idx - (livingBossIds.length - 1) * 0.5) * 18;
      this.bosses.push(this.createBossActor(bid, x, -95));
    });

    if (!this.state.enemyCommanderDefeated) {
      this.enemyCommander = this.createEnemyCommanderActor(0, -101);
    }
    this.syncEntityVisibilityForPauseState();
  }

  private beginAttackWave(wave: 1 | 2, freshSpawn: boolean, silent = false): void {
    this.state.phase = 'attack_active';
    this.state.wave = wave;
    if (freshSpawn || this.monsters.length === 0) {
      this.spawnStagedArmy(wave);
    }
    this.syncEntityVisibilityForPauseState();
    if (silent) {
      this.activeBannerAr = null;
      this.activeBannerTimer = 0;
    } else {
      this.activeBannerAr =
        wave === 2
          ? 'الموجة الثانية بدأت! الجيش الأقوى يقتحم المملكة الآن!'
          : null;
      this.activeBannerTimer = this.activeBannerAr ? 5.5 : 0;
    }
  }

  private spawnRebuildBeacons(): void {
    for (const rb of this.rebuildBeacons) this.root.remove(rb.group);
    this.rebuildBeacons.length = 0;
    const spots = KINGDOM_STRUCTURE_ANCHORS.slice(0, 4);
    spots.forEach((s, idx) => {
      const done = idx < Math.floor(this.state.rebuildProgress / 25);
      const group = new THREE.Group();
      group.position.set(s.pos.x, 0.08, s.pos.z + 3.8);
      const ring = new THREE.Mesh(this.remnantRingGeo, this.rebuildMat);
      ring.scale.setScalar(1.3);
      group.add(ring);
      const pillar = new THREE.Mesh(this.remnantGeo, this.rebuildMat);
      pillar.position.y = 1.1;
      group.add(pillar);
      group.visible = !done;
      this.root.add(group);
      this.rebuildBeacons.push({
        id: `rebuild-${s.id}`,
        labelAr: `إصلاح وترميم ${s.nameAr}`,
        pos: new THREE.Vector3(s.pos.x, 0, s.pos.z + 3.8),
        repaired: done,
        group,
        ring,
      });
    });
  }

  private spawnOccupiedGarrisons(): void {
    this.clearWaveEnemiesOnly();
    const survivingBosses = (['war-boss-destruction', 'war-boss-hunter', 'war-boss-darkness'] as WarBossId[])
      .filter((bid) => !this.state.defeatedBossIds.includes(bid));

    let bossCursor = 0;
    for (const dist of OCCUPIED_DISTRICT_CONFIG) {
      if (this.state.occupiedDistrictsCleared.includes(dist.id)) continue;
      const garrisonTypes: WarMonsterType[] = [
        'armored',
        'armored',
        'fast',
        'fast',
        'massive',
        'massive',
        'ranged',
        'ranged',
      ];
      garrisonTypes.forEach((t, idx) => {
        const ang = (idx / garrisonTypes.length) * Math.PI * 2;
        const x = dist.centerX + Math.cos(ang) * 7.5;
        const z = dist.centerZ + Math.sin(ang) * 7.5;
        this.monsters.push(this.createMonsterActor(t, x, z, 2, dist.id));
      });
      if (bossCursor < survivingBosses.length) {
        this.bosses.push(
          this.createBossActor(survivingBosses[bossCursor++], dist.centerX, dist.centerZ - 4, dist.id),
        );
      }
    }
    this.syncEntityVisibilityForPauseState();
  }

  public contributeRebuild(playerPos: THREE.Vector3, cb: WarSimulationCallbacks): boolean {
    if (this.state.phase !== 'rebuilding') return false;
    for (const rb of this.rebuildBeacons) {
      if (rb.repaired) continue;
      if (Math.hypot(playerPos.x - rb.pos.x, playerPos.z - rb.pos.z) <= 5.2) {
        rb.repaired = true;
        rb.group.visible = false;
        this.state.rebuildProgress = Math.min(100, this.state.rebuildProgress + 25);
        cb.combatVfx.spawnShadowExtractBurst(rb.pos, true, false);
        cb.onRebuildSound?.();

        if (this.state.rebuildProgress >= 100) {
          this.state.kingdomIntegrity = 100;
          this.state.wave = 2;
          this.state.attackPaused = false;
          this.state.pauseStateManaged = true;
          this.state.pausedCountdownRemainingMs = null;
          this.state.pausedMonstersRemaining = null;
          this.state.warningBroadcastedWave = 2;
          this.state.defeatedBossIds = [];
          this.state.enemyCommanderDefeated = false;
          this.beginAttackWave(2, true, true);
          this.activeBannerAr =
            'اكتمل إعمار المملكة بنسبة 100%! انطلقت الموجة الثانية الآن — اسحق جميع الأعداء والزعماء!';
          this.activeBannerTimer = 5.5;
          cb.onWarHornSound?.();
          cb.onToast?.('تم إعمار المملكة بالكامل! بدأت الموجة الثانية فوراً!');
        } else {
          cb.onToast?.(`تم الترميم (${this.state.rebuildProgress}%) — أكمل بقية النقاط المتضررة`);
        }
        cb.onStateDirty();
        return true;
      }
    }
    return false;
  }

  public getNearestPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    // 1. Check Boss Extraction Remnant first
    for (const rem of this.remnants) {
      if (Math.hypot(playerPos.x - rem.pos.x, playerPos.z - rem.pos.z) <= 6.2) {
        const spec = WAR_BOSS_SPECS[rem.bossId];
        return {
          id: `war-extract-${rem.bossId}`,
          kind: 'war_commander',
          labelAr: `اضغط F · استخراج ظل ${spec.nameAr} (مضمون 100%)`,
          sublabelAr: 'ظل زعيم حرب أسطوري',
        };
      }
    }

    // 2. Check Rebuild beacons
    if (this.state.phase === 'rebuilding') {
      for (const rb of this.rebuildBeacons) {
        if (rb.repaired) continue;
        if (Math.hypot(playerPos.x - rb.pos.x, playerPos.z - rb.pos.z) <= 5.2) {
          return {
            id: rb.id,
            kind: 'war_rebuild',
            labelAr: `اضغط F · ${rb.labelAr} (+25% إعمار)`,
            sublabelAr: `التقدم الحالي: ${this.state.rebuildProgress}%`,
          };
        }
      }
    }
    return null;
  }

  public attemptExtractNearestBossRemnant(
    playerPos: THREE.Vector3,
    cb: WarSimulationCallbacks,
  ): boolean {
    for (let i = 0; i < this.remnants.length; i++) {
      const rem = this.remnants[i];
      if (Math.hypot(playerPos.x - rem.pos.x, playerPos.z - rem.pos.z) <= 6.2) {
        const spec = WAR_BOSS_SPECS[rem.bossId];
        this.root.remove(rem.group);
        this.remnants.splice(i, 1);

        if (this.state.bossExtractionAttemptedIds.includes(rem.bossId)) {
          cb.onToast?.('تمت محاولة استخراج ظل هذا الزعيم مسبقاً في هذه الحرب');
          return true;
        }
        this.state.bossExtractionAttemptedIds.push(rem.bossId);

        const success = rem.chancePct >= 100 || Math.random() * 100 <= rem.chancePct;
        cb.combatVfx.spawnShadowExtractBurst(rem.pos, success, true);
        cb.onExtractBossShadow(rem.bossId, success, rem.chancePct, spec.nameAr);
        cb.onStateDirty();
        return true;
      }
    }
    return false;
  }

  public setDomainLockedTarget(
    target: { kind: 'war_mob' | 'war_boss' | 'war_commander'; id: string } | null,
    override: GojoDomainOverride | null,
  ): void {
    this.domainLockedTarget = target;
    this.domainOverride = override;
    if (!target) {
      for (const b of this.bosses) {
        b.telegraphTimer = 0;
        b.telegraphKind = 'none';
        b.telegraphMesh.visible = false;
      }
      if (this.enemyCommander) {
        this.enemyCommander.telegraphTimer = 0;
        this.enemyCommander.telegraphMesh.visible = false;
      }
    }
  }

  private isDomainLocked(kind: 'war_mob' | 'war_boss' | 'war_commander', id: string): boolean {
    return Boolean(
      this.domainLockedTarget &&
        this.domainLockedTarget.kind === kind &&
        this.domainLockedTarget.id === id,
    );
  }

  private getMonsterNameAr(type: WarMonsterType): string {
    if (type === 'massive') return 'وحش الحرب العملاق';
    if (type === 'armored') return 'جندي الحرب المدرع';
    if (type === 'fast') return 'مغير الحرب السريع';
    if (type === 'ranged') return 'رامي الظلام';
    return 'جندي الغزو';
  }

  public findClosestHostileWithId(
    origin: THREE.Vector3,
    maxRange: number,
  ): {
    kind: 'war_mob' | 'war_boss' | 'war_commander';
    id: string;
    pos: THREE.Vector3;
    dist: number;
    nameAr: string;
    rootObject: THREE.Object3D;
    hp: number;
    maxHp: number;
    yaw: number;
  } | null {
    if (this.state.phase !== 'attack_active' && this.state.phase !== 'occupied') return null;
    let best: {
      kind: 'war_mob' | 'war_boss' | 'war_commander';
      id: string;
      pos: THREE.Vector3;
      dist: number;
      nameAr: string;
      rootObject: THREE.Object3D;
      hp: number;
      maxHp: number;
      yaw: number;
    } | null = null;

    for (const b of this.bosses) {
      if (!b.alive) continue;
      const d = Math.hypot(b.pos.x - origin.x, b.pos.z - origin.z);
      if (d <= maxRange && (!best || d < best.dist)) {
        best = {
          kind: 'war_boss',
          id: b.spec.id,
          pos: b.pos,
          dist: d,
          nameAr: b.spec.nameAr,
          rootObject: b.rig.root,
          hp: b.hp,
          maxHp: b.maxHp,
          yaw: b.yaw,
        };
      }
    }
    if (this.enemyCommander && this.enemyCommander.alive) {
      const ec = this.enemyCommander;
      const d = Math.hypot(ec.pos.x - origin.x, ec.pos.z - origin.z);
      if (d <= maxRange && (!best || d < best.dist)) {
        best = {
          kind: 'war_commander',
          id: WAR_ENEMY_COMMANDER_ID,
          pos: ec.pos,
          dist: d,
          nameAr: WAR_ENEMY_COMMANDER_NAME_AR,
          rootObject: ec.rig.root,
          hp: ec.hp,
          maxHp: ec.maxHp,
          yaw: ec.yaw,
        };
      }
    }
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const d = Math.hypot(m.pos.x - origin.x, m.pos.z - origin.z);
      if (d <= maxRange && (!best || d < best.dist)) {
        best = {
          kind: 'war_mob',
          id: m.id,
          pos: m.pos,
          dist: d,
          nameAr: this.getMonsterNameAr(m.type),
          rootObject: m.rig.root,
          hp: m.hp,
          maxHp: m.maxHp,
          yaw: m.yaw,
        };
      }
    }
    return best;
  }

  public getDomainTargetSnapshot(
    kind: 'war_mob' | 'war_boss' | 'war_commander',
    id: string,
  ): {
    pos: THREE.Vector3;
    yaw: number;
    hp: number;
    maxHp: number;
    alive: boolean;
    nameAr: string;
    rootObject: THREE.Object3D;
  } | null {
    if (kind === 'war_commander') {
      const ec = this.enemyCommander;
      if (!ec) return null;
      return {
        pos: ec.pos,
        yaw: ec.yaw,
        hp: ec.hp,
        maxHp: ec.maxHp,
        alive: ec.alive && ec.hp > 0,
        nameAr: WAR_ENEMY_COMMANDER_NAME_AR,
        rootObject: ec.rig.root,
      };
    }
    if (kind === 'war_boss') {
      const b = this.bosses.find((x) => x.spec.id === id);
      if (!b) return null;
      return {
        pos: b.pos,
        yaw: b.yaw,
        hp: b.hp,
        maxHp: b.maxHp,
        alive: b.alive && b.hp > 0,
        nameAr: b.spec.nameAr,
        rootObject: b.rig.root,
      };
    }
    const m = this.monsters.find((x) => x.id === id);
    if (!m) return null;
    return {
      pos: m.pos,
      yaw: m.yaw,
      hp: m.hp,
      maxHp: m.maxHp,
      alive: m.alive && m.hp > 0,
      nameAr: this.getMonsterNameAr(m.type),
      rootObject: m.rig.root,
    };
  }

  public updateSingleDomainTarget(
    kind: 'war_mob' | 'war_boss' | 'war_commander',
    id: string,
    dt: number,
    playerPos: THREE.Vector3,
    cb: WarSimulationCallbacks,
    override: GojoDomainOverride,
  ): void {
    const clampDomainPos = (pos: THREE.Vector3, margin: number) => {
      const dx = pos.x - override.center.x;
      const dz = pos.z - override.center.z;
      const dist = Math.hypot(dx, dz);
      const maxR = Math.max(2, override.radius - margin);
      if (dist > maxR && dist > 0.0001) {
        pos.x = override.center.x + (dx / dist) * maxR;
        pos.z = override.center.z + (dz / dist) * maxR;
      }
      pos.y = override.floorY;
    };

    if (kind === 'war_commander') {
      const ec = this.enemyCommander;
      if (!ec || !ec.alive) return;
      ec.telegraphMesh.visible = false;
      if (ec.attackCooldown > 0) ec.attackCooldown = Math.max(0, ec.attackCooldown - dt);
      if (ec.skillCooldown > 0) ec.skillCooldown = Math.max(0, ec.skillCooldown - dt);
      if (ec.swingTimer > 0) ec.swingTimer = Math.max(0, ec.swingTimer - dt);
      if (ec.hitFlashTimer > 0) ec.hitFlashTimer = Math.max(0, ec.hitFlashTimer - dt);

      if (ec.telegraphTimer > 0) {
        ec.telegraphTimer = Math.max(0, ec.telegraphTimer - dt);
        if (ec.telegraphTimer === 0) {
          ec.swingTimer = 0.48;
          cb.combatVfx.spawnJumpComboSlam(ec.pos);
          if (Math.hypot(playerPos.x - ec.pos.x, playerPos.z - ec.pos.z) <= 5.8) {
            _tmpDir.subVectors(playerPos, ec.pos).setY(0);
            if (_tmpDir.lengthSq() < 0.01) _tmpDir.set(0, 0, 1);
            _tmpDir.normalize();
            cb.onPlayerDamaged(ec.heavyDamage, `${WAR_ENEMY_COMMANDER_NAME_AR} · صدمة القيادة`, _tmpDir);
          }
          cb.onCommanderSkillSound?.();
        }
        this.modelPool.animateRig(ec.rig, 0, 0.25, this.elapsed, ec.phaseOffset, dt);
        return;
      }

      const dx = playerPos.x - ec.pos.x;
      const dz = playerPos.z - ec.pos.z;
      const dist = Math.hypot(dx, dz);
      ec.yaw = Math.atan2(dx, dz);
      let moveSpd = 0;
      if (dist > 3.2) {
        moveSpd = ec.moveSpeed;
        ec.pos.x += (dx / dist) * moveSpd * dt;
        ec.pos.z += (dz / dist) * moveSpd * dt;
      }
      if (ec.skillCooldown <= 0 && dist <= 9.5) {
        ec.skillCooldown = 7.2;
        ec.telegraphTimer = 1.0;
        ec.telegraphPos.copy(playerPos);
      } else if (ec.attackCooldown <= 0 && dist <= 4.4) {
        ec.attackCooldown = 1.3;
        ec.swingTimer = 0.42;
        _tmpDir.set(dx, 0, dz);
        if (_tmpDir.lengthSq() < 0.01) _tmpDir.set(0, 0, 1);
        _tmpDir.normalize();
        cb.onPlayerDamaged(ec.lightDamage, WAR_ENEMY_COMMANDER_NAME_AR, _tmpDir);
        cb.combatVfx.spawnHitSparks(ec.pos, 'special', 0xff1e42);
      }
      clampDomainPos(ec.pos, 1.3);
      ec.rig.root.position.copy(ec.pos);
      ec.rig.root.rotation.y = ec.yaw;
      const sp = ec.swingTimer > 0 ? 1 - ec.swingTimer / 0.42 : 0;
      this.modelPool.animateRig(ec.rig, moveSpd, sp, this.elapsed, ec.phaseOffset, dt);
      return;
    }

    if (kind === 'war_boss') {
      const b = this.bosses.find((x) => x.spec.id === id);
      if (!b || !b.alive) return;
      b.telegraphMesh.visible = false;
      if (b.attackCooldown > 0) b.attackCooldown = Math.max(0, b.attackCooldown - dt);
      if (b.skillCooldown > 0) b.skillCooldown = Math.max(0, b.skillCooldown - dt);
      if (b.swingTimer > 0) b.swingTimer = Math.max(0, b.swingTimer - dt);
      if (b.hitFlashTimer > 0) b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);

      if (b.telegraphTimer > 0) {
        b.telegraphTimer = Math.max(0, b.telegraphTimer - dt);
        if (b.telegraphTimer === 0) {
          if (b.telegraphKind === 'crimson-dash') {
            const dashDx = b.telegraphPos.x - b.pos.x;
            const dashDz = b.telegraphPos.z - b.pos.z;
            const dashDist = Math.hypot(dashDx, dashDz);
            const stopShort = dashDist > 1.6 ? (dashDist - 1.2) / dashDist : 1;
            b.pos.x += dashDx * stopShort;
            b.pos.z += dashDz * stopShort;
            clampDomainPos(b.pos, 1.4);
            b.yaw = Math.atan2(dashDx, dashDz);
            b.rig.root.position.copy(b.pos);
            b.rig.root.rotation.y = b.yaw;
            b.swingTimer = 0.4;
          }
          cb.combatVfx.spawnShadowExtractBurst(b.pos, true, true);
          cb.onBossSkillSound?.(b.spec.id);
          if (Math.hypot(playerPos.x - b.pos.x, playerPos.z - b.pos.z) <= 6.2) {
            _tmpDir.subVectors(playerPos, b.pos).setY(0);
            if (_tmpDir.lengthSq() < 0.01) _tmpDir.set(0, 0, 1);
            _tmpDir.normalize();
            cb.onPlayerDamaged(b.spec.heavyDamage, b.spec.nameAr, _tmpDir);
          }
          b.telegraphKind = 'none';
        }
        this.modelPool.animateRig(b.rig, 0, 0.28, this.elapsed, b.phaseOffset, dt);
        return;
      }

      const dx = playerPos.x - b.pos.x;
      const dz = playerPos.z - b.pos.z;
      const dist = Math.hypot(dx, dz);
      b.yaw = Math.atan2(dx, dz);
      let moveSpd = 0;
      const desiredStop = b.spec.id === 'war-boss-darkness' ? 8.5 : 3.4;
      if (dist > desiredStop) {
        moveSpd = b.spec.moveSpeed;
        b.pos.x += (dx / dist) * moveSpd * dt;
        b.pos.z += (dz / dist) * moveSpd * dt;
      }
      if (b.skillCooldown <= 0 && dist <= 10) {
        b.skillCooldown = 6.5;
        b.telegraphTimer = 1.05;
        b.telegraphPos.copy(playerPos);
        b.telegraphKind =
          b.spec.id === 'war-boss-destruction'
            ? 'lava-smash'
            : b.spec.id === 'war-boss-hunter'
              ? 'crimson-dash'
              : 'dark-pillar';
      } else if (b.attackCooldown <= 0 && dist <= desiredStop + 1.5) {
        b.attackCooldown = b.spec.id === 'war-boss-hunter' ? 1.0 : 1.5;
        b.swingTimer = 0.45;
        _tmpDir.set(dx, 0, dz);
        if (_tmpDir.lengthSq() < 0.01) _tmpDir.set(0, 0, 1);
        _tmpDir.normalize();
        cb.onPlayerDamaged(b.spec.lightDamage, b.spec.nameAr, _tmpDir);
        cb.combatVfx.spawnHitSparks(playerPos, 'special', b.spec.accentHex);
        cb.onBossSkillSound?.(b.spec.id);
      }
      clampDomainPos(b.pos, 1.4);
      b.rig.root.position.copy(b.pos);
      b.rig.root.rotation.y = b.yaw;
      const sp = b.swingTimer > 0 ? 1 - b.swingTimer / 0.45 : 0;
      this.modelPool.animateRig(b.rig, moveSpd, sp, this.elapsed, b.phaseOffset, dt);
      return;
    }

    const m = this.monsters.find((x) => x.id === id);
    if (!m || !m.alive) return;
    if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);
    if (m.swingTimer > 0) m.swingTimer = Math.max(0, m.swingTimer - dt);
    if (m.hitFlashTimer > 0) m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);

    const dx = playerPos.x - m.pos.x;
    const dz = playerPos.z - m.pos.z;
    const dist = Math.hypot(dx, dz);
    m.yaw = Math.atan2(dx, dz);
    let moveSpd = 0;
    const stopDist = m.type === 'ranged' ? 8.5 : Math.max(2.0, m.attackRange);
    if (dist > stopDist) {
      moveSpd = m.moveSpeed;
      m.pos.x += (dx / dist) * moveSpd * dt;
      m.pos.z += (dz / dist) * moveSpd * dt;
    } else if (m.type === 'ranged' && dist < 5.0) {
      moveSpd = m.moveSpeed * 0.65;
      m.pos.x -= (dx / Math.max(0.1, dist)) * moveSpd * dt;
      m.pos.z -= (dz / Math.max(0.1, dist)) * moveSpd * dt;
    }
    if (m.attackCooldown <= 0 && dist <= stopDist + 1.2) {
      m.attackCooldown = m.type === 'fast' ? 0.95 : m.type === 'ranged' ? 1.85 : 1.45;
      m.swingTimer = 0.36;
      _tmpDir.set(dx, 0, dz);
      if (_tmpDir.lengthSq() < 0.01) _tmpDir.set(0, 0, 1);
      _tmpDir.normalize();
      cb.onPlayerDamaged(m.damage, this.getMonsterNameAr(m.type), _tmpDir);
      if (m.type === 'ranged') {
        cb.combatVfx.spawnHitSparks(playerPos, 'combo', 0xc084fc);
      }
    }
    clampDomainPos(m.pos, m.type === 'massive' ? 1.4 : 0.9);
    m.rig.root.position.copy(m.pos);
    m.rig.root.rotation.y = m.yaw;
    const sp = m.swingTimer > 0 ? 1 - m.swingTimer / 0.36 : 0;
    this.modelPool.animateRig(m.rig, moveSpd, sp, this.elapsed, m.phaseOffset, dt);
  }

  public applyDomainTargetHit(
    kind: 'war_mob' | 'war_boss' | 'war_commander',
    id: string,
    rawDamage: number,
    attackerPos: THREE.Vector3,
    isShadowOrSpecial: boolean,
    labelAr: string,
    cb: WarSimulationCallbacks,
    override: GojoDomainOverride,
  ): { hitApplied: boolean; finalDamage: number; hitPos: THREE.Vector3 | null; defeated: boolean } {
    if (kind === 'war_commander') {
      const ec = this.enemyCommander;
      if (!ec || !ec.alive) return { hitApplied: false, finalDamage: 0, hitPos: null, defeated: false };
      const dmg = Math.max(10, Math.round(rawDamage));
      ec.hp = Math.max(0, ec.hp - dmg);
      ec.hitFlashTimer = 0.16;
      cb.combatVfx.spawnHitSparks(ec.pos, isShadowOrSpecial ? 'special' : 'combo', 0xff1e42);
      cb.onFloatingDamage(ec.pos, dmg, labelAr, isShadowOrSpecial ? 'special' : 'normal');
      const defeated = ec.hp <= 0;
      if (defeated) {
        this.handleEnemyCommanderDefeated(ec, cb);
      }
      return { hitApplied: true, finalDamage: dmg, hitPos: ec.pos.clone(), defeated };
    }
    if (kind === 'war_boss') {
      const b = this.bosses.find((x) => x.alive && x.spec.id === id);
      if (!b) return { hitApplied: false, finalDamage: 0, hitPos: null, defeated: false };
      const dmg = Math.max(10, Math.round(rawDamage));
      b.hp = Math.max(0, b.hp - dmg);
      b.hitFlashTimer = 0.16;
      cb.combatVfx.spawnHitSparks(b.pos, isShadowOrSpecial ? 'special' : 'combo', b.spec.accentHex);
      cb.onFloatingDamage(b.pos, dmg, labelAr, isShadowOrSpecial ? 'special' : 'normal');
      const defeated = b.hp <= 0;
      if (defeated) {
        this.handleBossDefeated(b, cb);
      }
      return { hitApplied: true, finalDamage: dmg, hitPos: b.pos.clone(), defeated };
    }
    const m = this.monsters.find((x) => x.alive && x.id === id);
    if (!m) return { hitApplied: false, finalDamage: 0, hitPos: null, defeated: false };
    const dmg = Math.max(8, Math.round(rawDamage * (1 - m.armorReduction)));
    m.hp = Math.max(0, m.hp - dmg);
    m.hitFlashTimer = 0.14;
    const kdx = m.pos.x - attackerPos.x;
    const kdz = m.pos.z - attackerPos.z;
    const kl = Math.max(0.1, Math.hypot(kdx, kdz));
    m.pos.x += (kdx / kl) * 0.45;
    m.pos.z += (kdz / kl) * 0.45;
    const dx = m.pos.x - override.center.x;
    const dz = m.pos.z - override.center.z;
    const dist = Math.hypot(dx, dz);
    const maxR = Math.max(2, override.radius - 1.0);
    if (dist > maxR && dist > 0.0001) {
      m.pos.x = override.center.x + (dx / dist) * maxR;
      m.pos.z = override.center.z + (dz / dist) * maxR;
    }
    m.pos.y = override.floorY;
    m.rig.root.position.copy(m.pos);
    cb.combatVfx.spawnHitSparks(m.pos, isShadowOrSpecial ? 'combo' : 'normal', 0xf97316);
    cb.onFloatingDamage(m.pos, dmg, labelAr, isShadowOrSpecial ? 'combo' : 'normal');
    const defeated = m.hp <= 0;
    if (defeated) {
      this.handleMonsterDefeated(m, cb);
    }
    return { hitApplied: true, finalDamage: dmg, hitPos: m.pos.clone(), defeated };
  }

  public getNearestCombatTarget(origin: THREE.Vector3, maxRange: number): THREE.Vector3 | null {
    if (this.state.phase !== 'attack_active' && this.state.phase !== 'occupied') return null;
    let bestPos: THREE.Vector3 | null = null;
    let bestDist = maxRange;

    for (const b of this.bosses) {
      if (!b.alive || this.isDomainLocked('war_boss', b.spec.id)) continue;
      const d = Math.hypot(b.pos.x - origin.x, b.pos.z - origin.z);
      if (d < bestDist) {
        bestDist = d;
        bestPos = b.pos;
      }
    }
    if (
      this.enemyCommander &&
      this.enemyCommander.alive &&
      !this.isDomainLocked('war_commander', WAR_ENEMY_COMMANDER_ID)
    ) {
      const d = Math.hypot(
        this.enemyCommander.pos.x - origin.x,
        this.enemyCommander.pos.z - origin.z,
      );
      if (d < bestDist) {
        bestDist = d;
        bestPos = this.enemyCommander.pos;
      }
    }
    for (const m of this.monsters) {
      if (!m.alive || this.isDomainLocked('war_mob', m.id)) continue;
      const d = Math.hypot(m.pos.x - origin.x, m.pos.z - origin.z);
      if (d < bestDist) {
        bestDist = d;
        bestPos = m.pos;
      }
    }
    return bestPos;
  }

  public applyPlayerOrShadowAoE(
    origin: THREE.Vector3,
    range: number,
    rawDamage: number,
    attackerPos: THREE.Vector3,
    isShadowOrSpecial: boolean,
    labelAr: string,
    cb: WarSimulationCallbacks,
    maxTargets = 8,
  ): { hitsApplied: number; totalDamage: number } {
    if (this.state.phase !== 'attack_active' && this.state.phase !== 'occupied') {
      return { hitsApplied: 0, totalDamage: 0 };
    }

    let hitsApplied = 0;
    let totalDamage = 0;

    if (
      this.enemyCommander &&
      this.enemyCommander.alive &&
      !this.isDomainLocked('war_commander', WAR_ENEMY_COMMANDER_ID) &&
      hitsApplied < maxTargets
    ) {
      const ec = this.enemyCommander;
      const dist = Math.hypot(ec.pos.x - origin.x, ec.pos.z - origin.z);
      if (dist <= range + 1.8) {
        const dmg = Math.max(10, Math.round(rawDamage));
        ec.hp = Math.max(0, ec.hp - dmg);
        ec.hitFlashTimer = 0.16;
        hitsApplied += 1;
        totalDamage += dmg;
        cb.combatVfx.spawnHitSparks(ec.pos, isShadowOrSpecial ? 'special' : 'combo', 0xff1e42);
        cb.onFloatingDamage(ec.pos, dmg, labelAr, isShadowOrSpecial ? 'special' : 'normal');
        if (ec.hp <= 0) {
          this.handleEnemyCommanderDefeated(ec, cb);
        }
      }
    }

    for (const b of this.bosses) {
      if (!b.alive || this.isDomainLocked('war_boss', b.spec.id) || hitsApplied >= maxTargets) continue;
      const dist = Math.hypot(b.pos.x - origin.x, b.pos.z - origin.z);
      if (dist <= range + 1.8) {
        const dmg = Math.max(10, Math.round(rawDamage));
        b.hp = Math.max(0, b.hp - dmg);
        b.hitFlashTimer = 0.16;
        hitsApplied += 1;
        totalDamage += dmg;
        cb.combatVfx.spawnHitSparks(b.pos, isShadowOrSpecial ? 'special' : 'combo', b.spec.accentHex);
        cb.onFloatingDamage(b.pos, dmg, labelAr, isShadowOrSpecial ? 'special' : 'normal');
        if (b.hp <= 0) {
          this.handleBossDefeated(b, cb);
        }
      }
    }

    for (const m of this.monsters) {
      if (!m.alive || this.isDomainLocked('war_mob', m.id) || hitsApplied >= maxTargets) continue;
      const dist = Math.hypot(m.pos.x - origin.x, m.pos.z - origin.z);
      const mobRadius = m.type === 'massive' ? 1.45 : 0.95;
      if (dist <= range + mobRadius) {
        const dmg = Math.max(8, Math.round(rawDamage * (1 - m.armorReduction)));
        m.hp = Math.max(0, m.hp - dmg);
        m.hitFlashTimer = 0.14;
        // Minor knockback away from attacker
        const kdx = m.pos.x - attackerPos.x;
        const kdz = m.pos.z - attackerPos.z;
        const kl = Math.max(0.1, Math.hypot(kdx, kdz));
        m.pos.x += (kdx / kl) * 0.45;
        m.pos.z += (kdz / kl) * 0.45;

        hitsApplied += 1;
        totalDamage += dmg;
        cb.combatVfx.spawnHitSparks(m.pos, isShadowOrSpecial ? 'combo' : 'normal', 0xf97316);
        cb.onFloatingDamage(m.pos, dmg, labelAr, isShadowOrSpecial ? 'combo' : 'normal');
        if (m.hp <= 0) {
          this.handleMonsterDefeated(m, cb);
        }
      }
    }

    return { hitsApplied, totalDamage };
  }

  public getThreatPositions(): Array<{ pos: THREE.Vector3; isBoss: boolean }> {
    const out = this.threatPosCache;
    out.length = 0;
    if (
      this.state.phase !== 'countdown' &&
      this.state.phase !== 'attack_active' &&
      this.state.phase !== 'occupied'
    ) {
      return out;
    }
    if (this.enemyCommander && this.enemyCommander.alive) {
      out.push({ pos: this.enemyCommander.pos, isBoss: true });
    }
    for (const b of this.bosses) {
      if (b.alive) out.push({ pos: b.pos, isBoss: true });
    }
    for (const m of this.monsters) {
      if (m.alive) out.push({ pos: m.pos, isBoss: false });
    }
    return out;
  }

  public getActiveHostileTargets(): Array<{
    kind: 'boss' | 'mob';
    id: string;
    pos: THREE.Vector3;
    radius: number;
  }> {
    const out = this.hostileTargetsCache;
    out.length = 0;
    if (this.state.phase !== 'attack_active' && this.state.phase !== 'occupied') {
      return out;
    }
    if (this.enemyCommander && this.enemyCommander.alive) {
      out.push({
        kind: 'boss',
        id: WAR_ENEMY_COMMANDER_ID,
        pos: this.enemyCommander.pos,
        radius: 1.8,
      });
    }
    for (const b of this.bosses) {
      if (!b.alive) continue;
      out.push({ kind: 'boss', id: b.spec.id, pos: b.pos, radius: 1.8 });
    }
    for (const m of this.monsters) {
      if (!m.alive) continue;
      out.push({
        kind: 'mob',
        id: m.id,
        pos: m.pos,
        radius: m.type === 'massive' ? 1.4 : 0.9,
      });
    }
    return out;
  }

  public applyDefenseDamageToTarget(
    kind: 'boss' | 'mob',
    id: string,
    rawDamage: number,
    accentHex: number,
    labelAr: string,
    cb: WarSimulationCallbacks,
  ): boolean {
    if (this.state.phase !== 'attack_active' && this.state.phase !== 'occupied') {
      return false;
    }
    if (kind === 'boss') {
      if (id === WAR_ENEMY_COMMANDER_ID && this.enemyCommander && this.enemyCommander.alive) {
        const ec = this.enemyCommander;
        const dmg = Math.max(12, Math.round(rawDamage));
        ec.hp = Math.max(0, ec.hp - dmg);
        ec.hitFlashTimer = 0.14;
        cb.combatVfx.spawnHitSparks(ec.pos, 'special', accentHex);
        cb.onFloatingDamage(ec.pos, dmg, labelAr, 'special');
        if (ec.hp <= 0) {
          this.handleEnemyCommanderDefeated(ec, cb);
        }
        return true;
      }
      const b = this.bosses.find((x) => x.alive && x.spec.id === id);
      if (!b) return false;
      const dmg = Math.max(12, Math.round(rawDamage));
      b.hp = Math.max(0, b.hp - dmg);
      b.hitFlashTimer = 0.14;
      cb.combatVfx.spawnHitSparks(b.pos, 'special', accentHex);
      cb.onFloatingDamage(b.pos, dmg, labelAr, 'special');
      if (b.hp <= 0) {
        this.handleBossDefeated(b, cb);
      }
      return true;
    }

    const m = this.monsters.find((x) => x.alive && x.id === id);
    if (!m) return false;
    const dmg = Math.max(10, Math.round(rawDamage * (1 - m.armorReduction * 0.5)));
    m.hp = Math.max(0, m.hp - dmg);
    m.hitFlashTimer = 0.14;
    cb.combatVfx.spawnHitSparks(m.pos, 'combo', accentHex);
    cb.onFloatingDamage(m.pos, dmg, labelAr, 'combo');
    if (m.hp <= 0) {
      this.handleMonsterDefeated(m, cb);
    }
    return true;
  }

  public getActiveEnemyProjectiles(): Array<{ index: number; pos: THREE.Vector3; vel: THREE.Vector3 }> {
    const out = this.enemyProjCache;
    out.length = 0;
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.active && p.fromEnemy) {
        out.push({ index: i, pos: p.pos, vel: p.vel });
      }
    }
    return out;
  }

  public interceptEnemyProjectile(index: number): THREE.Vector3 | null {
    const p = this.projectiles[index];
    if (!p || !p.active || !p.fromEnemy) return null;
    p.active = false;
    p.mesh.visible = false;
    return p.pos.clone();
  }

  private handleMonsterDefeated(m: WarMonsterActor, cb: WarSimulationCallbacks): void {
    m.alive = false;
    m.rig.root.visible = false;
    cb.combatVfx.spawnDefeatPuff(m.pos);
    cb.onMonsterDefeated?.();

    if (this.state.phase === 'occupied' && m.districtId) {
      this.checkOccupiedDistrictCleared(m.districtId, cb);
    }
  }

  private handleEnemyCommanderDefeated(
    ec: WarEnemyCommanderActor,
    cb: WarSimulationCallbacks,
  ): void {
    ec.alive = false;
    ec.rig.root.visible = false;
    ec.telegraphTimer = 0;
    ec.telegraphMesh.visible = false;
    this.state.enemyCommanderDefeated = true;
    cb.combatVfx.spawnShadowExtractBurst(ec.pos, true, true);
    this.activeBannerAr = `تم القضاء على ${WAR_ENEMY_COMMANDER_NAME_AR}!`;
    this.activeBannerTimer = 4.5;
    cb.onStateDirty();
  }

  private handleBossDefeated(b: WarBossActor, cb: WarSimulationCallbacks): void {
    b.alive = false;
    b.rig.root.visible = false;
    b.telegraphTimer = 0;
    b.telegraphMesh.visible = false;
    cb.combatVfx.spawnShadowExtractBurst(b.pos, true, true);

    if (!this.state.defeatedBossIds.includes(b.spec.id)) {
      this.state.defeatedBossIds.push(b.spec.id);
    }

    // Strictly single-grant boss reward
    if (!this.state.bossRewardClaimedIds.includes(b.spec.id)) {
      this.state.bossRewardClaimedIds.push(b.spec.id);
      cb.onGrantBossReward(b.spec.id, b.spec.rewardCoins, b.spec.rewardWeaponId, b.spec.nameAr);
    }

    // Spawn an extractable shadow remnant (100% guaranteed using EXTRACT; never auto-added on defeat)
    const canExtract =
      !this.state.bossExtractionAttemptedIds.includes(b.spec.id) &&
      !this.remnants.some((r) => r.bossId === b.spec.id);
    if (canExtract) {
      const group = new THREE.Group();
      group.position.set(b.pos.x, b.pos.y + 0.08, b.pos.z);
      const ring = new THREE.Mesh(this.remnantRingGeo, this.remnantMat);
      ring.scale.setScalar(1.45);
      const core = new THREE.Mesh(this.remnantGeo, this.remnantMat);
      core.position.y = 1.25;
      group.add(ring, core);
      this.root.add(group);
      this.remnants.push({
        bossId: b.spec.id,
        pos: b.pos.clone(),
        group,
        ring,
        core,
        chancePct: 100,
      });
      this.activeBannerAr = `تم القضاء على ${b.spec.nameAr}! اقترب واضغط F (EXTRACT) لاستخراج ظله (مضمون 100%)!`;
    } else {
      this.activeBannerAr = `تم القضاء على ${b.spec.nameAr}!`;
    }
    this.activeBannerTimer = 5.0;

    if (this.state.phase === 'occupied' && b.districtId) {
      this.checkOccupiedDistrictCleared(b.districtId, cb);
    }
    cb.onStateDirty();
  }

  private checkOccupiedDistrictCleared(districtId: string, cb: WarSimulationCallbacks): void {
    const anyLeft =
      this.monsters.some((m) => m.alive && m.districtId === districtId) ||
      this.bosses.some((b) => b.alive && b.districtId === districtId);
    if (!anyLeft && !this.state.occupiedDistrictsCleared.includes(districtId)) {
      this.state.occupiedDistrictsCleared.push(districtId);
      const cfg = OCCUPIED_DISTRICT_CONFIG.find((d) => d.id === districtId);
      cb.onToast?.(`تم تحرير ${cfg?.nameAr ?? districtId}!`);
      if (this.state.occupiedDistrictsCleared.length >= OCCUPIED_DISTRICT_CONFIG.length) {
        this.state.phase = 'liberated';
        this.state.kingdomIntegrity = 100;
        this.warResultBannerAr = 'تم تحرير المملكة بالكامل وعادت المتاجر للعمل!';
        this.resultBannerTimer = 7.0;
        cb.onGrantWarVictoryBonus('liberation', 10000, 15);
        cb.onWarHornSound?.();
      }
      cb.onStateDirty();
    }
  }

  private spawnProjectile(
    origin: THREE.Vector3,
    target: THREE.Vector3,
    speed: number,
    damage: number,
    isBoss: boolean,
  ): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 2.6;
    slot.damage = damage;
    slot.fromEnemy = true;
    slot.isBoss = isBoss;
    slot.pos.set(origin.x, origin.y + 1.45, origin.z);
    _tmpDir.subVectors(target, origin);
    _tmpDir.y = 0;
    if (_tmpDir.lengthSq() < 0.01) _tmpDir.set(0, 0, 1);
    _tmpDir.normalize();
    slot.vel.copy(_tmpDir).multiplyScalar(speed);
    slot.mesh.material = isBoss ? this.bossProjMat : this.enemyProjMat;
    slot.mesh.scale.setScalar(isBoss ? 1.8 : 1.0);
    slot.mesh.position.copy(slot.pos);
    slot.mesh.visible = true;
  }

  public step(dt: number, cb: WarSimulationCallbacks, nowEpochMs = Date.now()): void {
    this.elapsed += dt;
    if (this.activeBannerTimer > 0) {
      this.activeBannerTimer = Math.max(0, this.activeBannerTimer - dt);
      if (this.activeBannerTimer === 0) this.activeBannerAr = null;
    }
    if (this.resultBannerTimer > 0) {
      this.resultBannerTimer = Math.max(0, this.resultBannerTimer - dt);
      if (this.resultBannerTimer === 0) this.warResultBannerAr = null;
    }

    // Rotate remnants & rebuild beacons
    for (const r of this.remnants) {
      r.ring.rotation.z += dt * 1.4;
      r.core.rotation.y += dt * 2.2;
      r.core.position.y = 1.2 + Math.sin(this.elapsed * 3.1) * 0.15;
    }
    for (const rb of this.rebuildBeacons) {
      if (rb.repaired) continue;
      rb.ring.rotation.z += dt * 1.5;
    }

    if (this.state.phase === 'countdown') {
      // Automatic countdown handling — starts Wave 1 automatically upon reaching 0
      const rem = this.state.attackStartAtEpochMs - nowEpochMs;
      if (rem <= 0) {
        this.state.level5AttackTriggered = true;
        this.beginAttackWave(this.state.wave, this.monsters.length === 0);
        cb.onWarHornSound?.();
        cb.onStateDirty();
      } else {
        this.ambienceTimer -= dt;
        if (this.ambienceTimer <= 0) {
          this.ambienceTimer = 9 + Math.random() * 5;
          cb.onDistantArmyAmbience?.();
        }
        // Distance-throttle idle animations for distant northern ridge staged army
        this.animFrameTick = (this.animFrameTick + 1) & 1023;
        for (let i = 0; i < this.monsters.length; i++) {
          const m = this.monsters[i];
          const dx = m.pos.x - cb.playerPos.x;
          const dz = m.pos.z - cb.playerPos.z;
          const distSq = dx * dx + dz * dz;
          if (distSq <= 2500) {
            this.modelPool.animateRig(m.rig, 0, 0, this.elapsed, m.phaseOffset, dt);
          } else if (distSq <= 7225 && (i + this.animFrameTick) % 4 === 0) {
            this.modelPool.animateRig(m.rig, 0, 0, this.elapsed, m.phaseOffset, dt * 4);
          }
        }
        for (const b of this.bosses) {
          this.modelPool.animateRig(b.rig, 0, 0, this.elapsed, b.phaseOffset, dt);
        }
      }
    }

    // Autonomous AI Kingdom Guards + Shadow Commander
    this.updateGuardsAndCommander(dt, cb);

    // Autonomous AI Attacking / Occupied Monsters, Bosses, Enemy Commander & Projectiles
    if (this.state.phase === 'attack_active' || this.state.phase === 'occupied') {
      this.updateWarMonsters(dt, cb);
      this.updateWarBosses(dt, cb);
      this.updateEnemyCommander(dt, cb);
      this.updateProjectiles(dt, cb);
      this.checkWaveOutcome(cb);
    }

    this.updateContactShadows();
  }

  private getGuardTargetPosition(guardIdx: number): THREE.Vector3 {
    const ang = (guardIdx / WAR_GUARD_COUNT) * Math.PI * 2;
    if (guardIdx < 4) {
      // Front-line autonomous gate & northern defense perimeter
      _tmpVec.set(Math.cos(ang) * 7.5, 0, -10 + Math.sin(ang) * 4.5);
    } else {
      // Inner kingdom courtyard defensive patrol
      _tmpVec.set(Math.cos(ang) * 14, 0, 12 + Math.sin(ang) * 11);
    }
    return _tmpVec;
  }

  private steerDefenderThroughGates(pos: THREE.Vector3, targetPos: THREE.Vector3): THREE.Vector3 {
    const posOutside =
      pos.z < -77.2 || pos.z > 67.2 || pos.x < -86.2 || pos.x > 90.2;
    const targetOutsideNorth = targetPos.z < -77.2;
    const targetOutsideSouth = targetPos.z > 67.2;
    const targetOutsideWest = targetPos.x < -86.2;
    const targetOutsideEast = targetPos.x > 90.2;
    const targetOutside =
      targetOutsideNorth || targetOutsideSouth || targetOutsideWest || targetOutsideEast;

    if (posOutside && !targetOutside) {
      return this.steerAroundPerimeterWalls(pos, targetPos);
    }
    if (!posOutside && targetOutside) {
      if (targetOutsideNorth && Math.abs(pos.x) > 3.6) {
        return _steerTmpVec.set(0, 0, -73.5);
      }
      if (targetOutsideNorth) {
        return _steerTmpVec.set(0, 0, -78.5);
      }
      if (targetOutsideSouth && Math.abs(pos.x) > 3.6) {
        return _steerTmpVec.set(0, 0, 63.5);
      }
      if (targetOutsideSouth) {
        return _steerTmpVec.set(0, 0, 68.5);
      }
      if (targetOutsideWest && Math.abs(pos.z + 10) > 3.6) {
        return _steerTmpVec.set(-82.5, 0, -10);
      }
      if (targetOutsideWest) {
        return _steerTmpVec.set(-87.5, 0, -10);
      }
      if (targetOutsideEast && Math.abs(pos.z - 25) > 3.2) {
        return _steerTmpVec.set(86.5, 0, 25);
      }
      return _steerTmpVec.set(91.5, 0, 25);
    }
    return targetPos;
  }

  private findClosestActiveEnemy(
    origin: THREE.Vector3,
    maxSearchRange: number,
  ):
    | { kind: 'boss'; actor: WarBossActor }
    | { kind: 'enemy-commander'; actor: WarEnemyCommanderActor }
    | { kind: 'mob'; actor: WarMonsterActor }
    | null {
    let bestMob: WarMonsterActor | null = null;
    let bestBoss: WarBossActor | null = null;
    let bestCmd = false;
    let bestDist = maxSearchRange;

    if (
      this.enemyCommander &&
      this.enemyCommander.alive &&
      !this.isDomainLocked('war_commander', WAR_ENEMY_COMMANDER_ID)
    ) {
      const d = Math.hypot(
        this.enemyCommander.pos.x - origin.x,
        this.enemyCommander.pos.z - origin.z,
      );
      if (d < bestDist) {
        bestDist = d;
        bestCmd = true;
      }
    }
    for (const b of this.bosses) {
      if (!b.alive || this.isDomainLocked('war_boss', b.spec.id)) continue;
      const d = Math.hypot(b.pos.x - origin.x, b.pos.z - origin.z);
      if (d < bestDist) {
        bestDist = d;
        bestBoss = b;
        bestCmd = false;
      }
    }
    for (const m of this.monsters) {
      if (!m.alive || this.isDomainLocked('war_mob', m.id)) continue;
      const d = Math.hypot(m.pos.x - origin.x, m.pos.z - origin.z);
      if (d < bestDist) {
        bestDist = d;
        bestMob = m;
        bestBoss = null;
        bestCmd = false;
      }
    }

    if (bestCmd && this.enemyCommander) {
      return { kind: 'enemy-commander', actor: this.enemyCommander };
    }
    if (bestBoss) return { kind: 'boss', actor: bestBoss };
    if (bestMob) return { kind: 'mob', actor: bestMob };
    return null;
  }

  private updateGuardsAndCommander(dt: number, cb: WarSimulationCallbacks): void {
    const isFighting = this.state.phase === 'attack_active' || this.state.phase === 'occupied';
    const cmdAlive = Boolean(this.commander && this.commander.respawnTimer <= 0);
    const buffMult =
      this.commander && this.commander.warCryBuffTimer > 0
        ? 1.25
        : cmdAlive
          ? 1.15
          : 1.0;

    // Update 8 Kingdom Guards (100% Autonomous AI)
    for (const g of this.guards) {
      if (g.respawnTimer > 0) {
        g.respawnTimer = Math.max(0, g.respawnTimer - dt);
        if (g.respawnTimer === 0) {
          g.hp = g.maxHp;
          g.pos.set(((g.index % 4) - 1.5) * 4, 0, -10);
          g.rig.root.visible = true;
        }
        continue;
      }
      if (g.attackCooldown > 0) g.attackCooldown = Math.max(0, g.attackCooldown - dt);
      if (g.swingTimer > 0) g.swingTimer = Math.max(0, g.swingTimer - dt);

      const enemy = isFighting ? this.findClosestActiveEnemy(g.pos, 130) : null;
      let moveSpd = 0;

      if (enemy) {
        const ePos = enemy.actor.pos;
        const steerPos = this.steerDefenderThroughGates(g.pos, ePos);
        const dx = steerPos.x - g.pos.x;
        const dz = steerPos.z - g.pos.z;
        const distSteer = Math.hypot(dx, dz);
        const distCombat = Math.hypot(ePos.x - g.pos.x, ePos.z - g.pos.z);
        g.yaw = distSteer > 0.25 ? Math.atan2(dx, dz) : Math.atan2(ePos.x - g.pos.x, ePos.z - g.pos.z);
        const reach = enemy.kind === 'mob' ? 2.3 : 3.1;
        if (distCombat > reach && distSteer > 0.4) {
          moveSpd = 5.8;
          g.pos.x += (dx / distSteer) * moveSpd * dt;
          g.pos.z += (dz / distSteer) * moveSpd * dt;
        } else if (distCombat <= reach && g.attackCooldown <= 0) {
          g.attackCooldown = 1.05;
          g.swingTimer = 0.34;
          const dmg = Math.round(g.damage * buffMult);
          if (enemy.kind === 'boss') {
            enemy.actor.hp = Math.max(0, enemy.actor.hp - dmg);
            if (enemy.actor.hp <= 0) this.handleBossDefeated(enemy.actor, cb);
          } else if (enemy.kind === 'enemy-commander') {
            enemy.actor.hp = Math.max(0, enemy.actor.hp - dmg);
            if (enemy.actor.hp <= 0) this.handleEnemyCommanderDefeated(enemy.actor, cb);
          } else {
            const finalD = Math.max(6, Math.round(dmg * (1 - enemy.actor.armorReduction)));
            enemy.actor.hp = Math.max(0, enemy.actor.hp - finalD);
            if (enemy.actor.hp <= 0) this.handleMonsterDefeated(enemy.actor, cb);
          }
          cb.combatVfx.spawnHitSparks(ePos, 'normal', 0x22c55e);
        }
      } else {
        const goal = this.getGuardTargetPosition(g.index);
        const steerGoal = this.steerDefenderThroughGates(g.pos, goal);
        const dx = steerGoal.x - g.pos.x;
        const dz = steerGoal.z - g.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.7) {
          g.yaw = Math.atan2(dx, dz);
          moveSpd = dist > 5 ? 5.8 : 3.8;
          g.pos.x += (dx / dist) * moveSpd * dt;
          g.pos.z += (dz / dist) * moveSpd * dt;
        }
      }

      cb.physics.resolveHorizontal(g.pos, 0.36, 1.7);
      g.pos.y = cb.physics.getGroundAt(g.pos.x, g.pos.z, g.pos.y + 1.0).height;
      g.rig.root.position.copy(g.pos);
      g.rig.root.rotation.y = g.yaw;
      const sp = g.swingTimer > 0 ? 1 - g.swingTimer / 0.34 : 0;
      this.modelPool.animateRig(g.rig, moveSpd, sp, this.elapsed, g.phaseOffset, dt);
    }

    // Update Shadow Commander (100% Autonomous AI)
    const cmd = this.commander;
    if (!cmd) return;
    if (cmd.respawnTimer > 0) {
      cmd.respawnTimer = Math.max(0, cmd.respawnTimer - dt);
      if (cmd.respawnTimer === 0) {
        cmd.hp = cmd.maxHp;
        cmd.pos.set(0, 0, -4);
        cmd.rig.root.visible = true;
      }
      return;
    }
    if (cmd.attackCooldown > 0) cmd.attackCooldown = Math.max(0, cmd.attackCooldown - dt);
    if (cmd.skillCooldown > 0) cmd.skillCooldown = Math.max(0, cmd.skillCooldown - dt);
    if (cmd.warCryCooldown > 0) cmd.warCryCooldown = Math.max(0, cmd.warCryCooldown - dt);
    if (cmd.warCryBuffTimer > 0) cmd.warCryBuffTimer = Math.max(0, cmd.warCryBuffTimer - dt);
    if (cmd.swingTimer > 0) cmd.swingTimer = Math.max(0, cmd.swingTimer - dt);

    const cmdStats = this.getCommanderStats();
    const enemy = isFighting ? this.findClosestActiveEnemy(cmd.pos, 140) : null;
    let cmdSpeed = 0;

    if (enemy) {
      const ePos = enemy.actor.pos;
      const steerPos = this.steerDefenderThroughGates(cmd.pos, ePos);
      const dx = steerPos.x - cmd.pos.x;
      const dz = steerPos.z - cmd.pos.z;
      const distSteer = Math.hypot(dx, dz);
      const distCombat = Math.hypot(ePos.x - cmd.pos.x, ePos.z - cmd.pos.z);
      cmd.yaw = distSteer > 0.25 ? Math.atan2(dx, dz) : Math.atan2(ePos.x - cmd.pos.x, ePos.z - cmd.pos.z);

      if (cmd.warCryCooldown <= 0) {
        cmd.warCryCooldown = 14;
        cmd.warCryBuffTimer = 6.5;
        cb.combatVfx.spawnShadowExtractBurst(cmd.pos, true, false);
        cb.onCommanderSkillSound?.();
      }

      if (distCombat > 3.2 && distSteer > 0.4) {
        cmdSpeed = 7.2;
        cmd.pos.x += (dx / distSteer) * cmdSpeed * dt;
        cmd.pos.z += (dz / distSteer) * cmdSpeed * dt;
      } else if (distCombat <= 3.2 && cmd.skillCooldown <= 0) {
        cmd.skillCooldown = 5.5;
        cmd.attackCooldown = 1.1;
        cmd.swingTimer = 0.44;
        // Shadow Cleave AoE around Commander
        this.applyPlayerOrShadowAoE(
          cmd.pos,
          6.2,
          Math.round(cmdStats.attackPower * 1.65),
          cmd.pos,
          true,
          'موجة قائد الجيش',
          cb,
          10,
        );
        cb.combatVfx.spawnShadowSlash(cmd.pos, cmd.yaw, true);
        cb.onCommanderSkillSound?.();
      } else if (distCombat <= 3.2 && cmd.attackCooldown <= 0) {
        cmd.attackCooldown = 0.95;
        cmd.swingTimer = 0.36;
        this.applyPlayerOrShadowAoE(
          ePos,
          2.6,
          cmdStats.attackPower,
          cmd.pos,
          true,
          'قائد الجيش',
          cb,
          3,
        );
      }
    } else {
      const anchor = _tmpVec.set(0, 0, -6);
      const steerAnchor = this.steerDefenderThroughGates(cmd.pos, anchor);
      const dx = steerAnchor.x - cmd.pos.x;
      const dz = steerAnchor.z - cmd.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.8) {
        cmd.yaw = Math.atan2(dx, dz);
        cmdSpeed = 5.4;
        cmd.pos.x += (dx / dist) * cmdSpeed * dt;
        cmd.pos.z += (dz / dist) * cmdSpeed * dt;
      }
    }

    cb.physics.resolveHorizontal(cmd.pos, 0.55, 2.2);
    cmd.pos.y = cb.physics.getGroundAt(cmd.pos.x, cmd.pos.z, cmd.pos.y + 1.0).height;
    cmd.rig.root.position.copy(cmd.pos);
    cmd.rig.root.rotation.y = cmd.yaw;
    const sp = cmd.swingTimer > 0 ? 1 - cmd.swingTimer / 0.4 : 0;
    this.modelPool.animateRig(cmd.rig, cmdSpeed, sp, this.elapsed, cmd.phaseOffset, dt);
  }

  private damageNearestFriendly(
    attackerPos: THREE.Vector3,
    damage: number,
    reasonAr: string,
    maxRange: number,
    cb: WarSimulationCallbacks,
  ): boolean {
    // Check Commander first if close
    if (
      this.commander &&
      this.commander.respawnTimer <= 0 &&
      Math.hypot(this.commander.pos.x - attackerPos.x, this.commander.pos.z - attackerPos.z) <= maxRange
    ) {
      this.commander.hp = Math.max(0, this.commander.hp - damage);
      cb.combatVfx.spawnHitSparks(this.commander.pos, 'normal', 0xef4444);
      if (this.commander.hp <= 0) {
        this.commander.respawnTimer = 14;
        this.commander.rig.root.visible = false;
      }
      return true;
    }

    // Check guards
    for (const g of this.guards) {
      if (g.respawnTimer > 0) continue;
      if (Math.hypot(g.pos.x - attackerPos.x, g.pos.z - attackerPos.z) <= maxRange) {
        g.hp = Math.max(0, g.hp - damage);
        cb.combatVfx.spawnHitSparks(g.pos, 'normal', 0xef4444);
        if (g.hp <= 0) {
          g.respawnTimer = 12;
          g.rig.root.visible = false;
        }
        return true;
      }
    }

    // Check summoned player shadows (shadows absorb hits & spark VFX without losing ownership)
    const shadowTargets = cb.getPlayerShadowTargets?.();
    if (shadowTargets && shadowTargets.length > 0) {
      for (const st of shadowTargets) {
        if (Math.hypot(st.pos.x - attackerPos.x, st.pos.z - attackerPos.z) <= maxRange) {
          cb.combatVfx.spawnHitSparks(st.pos, 'normal', 0x8b5cf6);
          cb.onShadowDamaged?.(st.id, damage);
          return true;
        }
      }
    }

    // Check player
    if (!cb.inBossArena && Math.hypot(cb.playerPos.x - attackerPos.x, cb.playerPos.z - attackerPos.z) <= maxRange) {
      _tmpDir.subVectors(cb.playerPos, attackerPos);
      _tmpDir.y = 0;
      if (_tmpDir.lengthSq() < 0.01) _tmpDir.set(0, 0, 1);
      _tmpDir.normalize();
      cb.onPlayerDamaged(damage, reasonAr, _tmpDir);
      return true;
    }
    return false;
  }

  private findClosestFriendlyTarget(
    origin: THREE.Vector3,
    cb: WarSimulationCallbacks,
    preferPlayer: boolean,
  ): THREE.Vector3 {
    let bestDist = Infinity;
    let bestPos: THREE.Vector3 = cb.playerPos;

    if (!preferPlayer) {
      for (const g of this.guards) {
        if (g.respawnTimer > 0) continue;
        const d = Math.hypot(g.pos.x - origin.x, g.pos.z - origin.z);
        if (d < bestDist) {
          bestDist = d;
          bestPos = g.pos;
        }
      }
      if (this.commander && this.commander.respawnTimer <= 0) {
        const d = Math.hypot(this.commander.pos.x - origin.x, this.commander.pos.z - origin.z);
        if (d < bestDist) {
          bestDist = d;
          bestPos = this.commander.pos;
        }
      }
    }

    if (!cb.inBossArena) {
      const dp = Math.hypot(cb.playerPos.x - origin.x, cb.playerPos.z - origin.z);
      if (dp < bestDist + (preferPlayer ? 12 : 0)) {
        bestPos = cb.playerPos;
      }
    }
    return bestPos;
  }

  private steerAroundPerimeterWalls(pos: THREE.Vector3, targetPos: THREE.Vector3): THREE.Vector3 {
    const outsideNorth = pos.z < -77.2;
    const outsideSouth = pos.z > 67.2;
    const outsideWest = pos.x < -86.2;
    const outsideEast = pos.x > 90.2;

    if (!outsideNorth && !outsideSouth && !outsideWest && !outsideEast) {
      return targetPos;
    }

    // Funnel outside units cleanly toward the closest Kingdom Gate archway before charging inside
    if (outsideNorth && Math.abs(pos.x) > 3.6) {
      return _steerTmpVec.set(0, 0, -76.5);
    }
    if (outsideNorth) {
      return _steerTmpVec.set(0, 0, -72.5);
    }
    if (outsideSouth && Math.abs(pos.x) > 3.6) {
      return _steerTmpVec.set(0, 0, 66.5);
    }
    if (outsideSouth) {
      return _steerTmpVec.set(0, 0, 62.5);
    }
    if (outsideWest && Math.abs(pos.z + 10) > 3.6) {
      return _steerTmpVec.set(-85.5, 0, -10);
    }
    if (outsideWest) {
      return _steerTmpVec.set(-81.5, 0, -10);
    }
    if (outsideEast && Math.abs(pos.z - 25) > 3.2) {
      return _steerTmpVec.set(89.5, 0, 25);
    }
    return _steerTmpVec.set(85.5, 0, 25);
  }

  private resolveSquadAnchorTarget(
    role: WarSquadRole,
    squadId: number,
    origin: THREE.Vector3,
    cb: WarSimulationCallbacks,
    shadowTargets: ReadonlyArray<{ id: string; pos: THREE.Vector3 }>,
    wallGuards: ReadonlyArray<THREE.Vector3>,
  ): { anchor: THREE.Vector3; isBuilding: boolean; structure: KingdomStructureAnchor | null } {
    if (role === 'structures' && this.state.phase === 'attack_active') {
      const structure = KINGDOM_STRUCTURE_ANCHORS[squadId % KINGDOM_STRUCTURE_ANCHORS.length];
      return { anchor: structure.pos, isBuilding: true, structure };
    }

    if (role === 'player' && !cb.inBossArena) {
      return { anchor: cb.playerPos, isBuilding: false, structure: null };
    }

    if (role === 'shadows' && shadowTargets.length > 0 && !cb.inBossArena) {
      const assigned = shadowTargets[squadId % shadowTargets.length];
      let bestPos = assigned.pos;
      let bestDist = Math.hypot(bestPos.x - origin.x, bestPos.z - origin.z);
      for (let i = 0; i < shadowTargets.length; i++) {
        const d = Math.hypot(shadowTargets[i].pos.x - origin.x, shadowTargets[i].pos.z - origin.z);
        if (d + 4.0 < bestDist) {
          bestDist = d;
          bestPos = shadowTargets[i].pos;
        }
      }
      return { anchor: bestPos, isBuilding: false, structure: null };
    }

    // 'guards' role (and graceful fallback when shadows are unsummoned or player is in boss arena):
    // distribute across the 8 Royal War Guards, allied Commander, and 12 permanent Kingdom wall guards.
    let bestGuard: THREE.Vector3 | null = null;
    let bestDist = Infinity;
    for (const g of this.guards) {
      if (g.respawnTimer > 0) continue;
      const d = Math.hypot(g.pos.x - origin.x, g.pos.z - origin.z);
      if (d < bestDist) {
        bestDist = d;
        bestGuard = g.pos;
      }
    }
    if (this.commander && this.commander.respawnTimer <= 0) {
      const d = Math.hypot(this.commander.pos.x - origin.x, this.commander.pos.z - origin.z);
      if (d < bestDist) {
        bestDist = d;
        bestGuard = this.commander.pos;
      }
    }
    if (!bestGuard && wallGuards.length > 0) {
      bestGuard = wallGuards[squadId % wallGuards.length];
    }
    if (bestGuard) {
      return { anchor: bestGuard, isBuilding: false, structure: null };
    }
    const fallbackStruct = KINGDOM_STRUCTURE_ANCHORS[squadId % KINGDOM_STRUCTURE_ANCHORS.length];
    return { anchor: fallbackStruct.pos, isBuilding: true, structure: fallbackStruct };
  }

  private updateWarMonsters(dt: number, cb: WarSimulationCallbacks): void {
    const shadowTargets = cb.getPlayerShadowTargets?.() ?? [];
    const wallGuards = cb.getDefenseGuardTargets?.() ?? [];

    for (const m of this.monsters) {
      if (!m.alive || this.isDomainLocked('war_mob', m.id)) continue;
      if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      if (m.swingTimer > 0) m.swingTimer = Math.max(0, m.swingTimer - dt);
      if (m.hitFlashTimer > 0) m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);

      const resolved = this.resolveSquadAnchorTarget(
        m.squadRole,
        m.squadId,
        m.pos,
        cb,
        shadowTargets,
        wallGuards,
      );
      const anchorPos = resolved.anchor;
      const isTargetingBuilding = resolved.isBuilding;
      const structure = resolved.structure;

      // Compute organized 5x2 squad formation slot offset around the squad's anchor
      const col = (m.squadSlot % 5) - 2; // -2..+2
      const row = Math.floor(m.squadSlot / 5); // 0 = front rank, 1 = rear rank
      const toAnchorX = anchorPos.x - m.pos.x;
      const toAnchorZ = anchorPos.z - m.pos.z;
      const rawDistToAnchor = Math.hypot(toAnchorX, toAnchorZ);
      const heading = rawDistToAnchor > 0.2 ? Math.atan2(toAnchorX, toAnchorZ) : m.yaw;
      const fwdX = Math.sin(heading);
      const fwdZ = Math.cos(heading);
      const rightX = Math.cos(heading);
      const rightZ = -Math.sin(heading);

      let slotX = anchorPos.x;
      let slotZ = anchorPos.z;
      if (rawDistToAnchor > 10.5) {
        // Disciplined two-rank marching phalanx while advancing
        const lateral = col * 2.05;
        const trail = row * 2.25;
        slotX = anchorPos.x + rightX * lateral - fwdX * trail;
        slotZ = anchorPos.z + rightZ * lateral - fwdZ * trail;
      } else {
        // Fan cleanly into a semicircle/arc around the assigned target so soldiers do not pile onto one point
        const ringRadius =
          m.type === 'ranged'
            ? 11.5 + row * 1.8
            : isTargetingBuilding && structure
              ? structure.radius + 1.1 + row * 1.4
              : Math.max(1.85, m.attackRange - 0.1) + row * 1.35;
        const arcAngle = heading + Math.PI + col * 0.44 + (row === 1 ? 0.22 : 0);
        slotX = anchorPos.x + Math.sin(arcAngle) * ringRadius;
        slotZ = anchorPos.z + Math.cos(arcAngle) * ringRadius;
      }

      _formationTmpVec.set(slotX, anchorPos.y, slotZ);
      const steerPos = this.steerAroundPerimeterWalls(m.pos, _formationTmpVec);
      const dx = steerPos.x - m.pos.x;
      const dz = steerPos.z - m.pos.z;
      const distSteer = Math.hypot(dx, dz);
      const distCombat = rawDistToAnchor;
      m.yaw = distSteer > 0.35 ? Math.atan2(dx, dz) : heading;

      let moveSpd = 0;
      const isDirectFormation = steerPos === _formationTmpVec;
      const stopDist =
        m.type === 'ranged' && isDirectFormation
          ? 1.6
          : isDirectFormation
            ? 0.85
            : 0.9;

      if (distSteer > stopDist) {
        moveSpd = m.moveSpeed;
        m.pos.x += (dx / distSteer) * moveSpd * dt;
        m.pos.z += (dz / distSteer) * moveSpd * dt;
      } else if (m.type === 'ranged' && isDirectFormation && distCombat < 8.0) {
        moveSpd = m.moveSpeed * 0.65;
        m.pos.x -= fwdX * moveSpd * dt;
        m.pos.z -= fwdZ * moveSpd * dt;
      }

      if (
        m.attackCooldown <= 0 &&
        (distCombat <= m.attackRange + (isTargetingBuilding && structure ? structure.radius : 1.1) ||
          (m.type === 'ranged' && distCombat <= 28))
      ) {
        m.attackCooldown = m.type === 'fast' ? 0.95 : m.type === 'ranged' ? 1.85 : 1.45;
        m.swingTimer = 0.36;
        if (m.type === 'ranged') {
          this.spawnProjectile(m.pos, anchorPos, 17.5, m.damage, false);
        } else if (isTargetingBuilding && structure && this.state.phase === 'attack_active') {
          const loss = cb.onAbsorbStructureDamage ? cb.onAbsorbStructureDamage(0.32) : 0.32;
          this.state.kingdomIntegrity = Math.max(0, this.state.kingdomIntegrity - loss);
          cb.combatVfx.spawnHitSparks(structure.pos, 'combo', loss < 0.25 ? 0x38bdf8 : 0xf97316);
          this.damageNearestFriendly(m.pos, Math.round(m.damage * 0.7), 'وحش ضخم', m.attackRange + 0.8, cb);
        } else {
          this.damageNearestFriendly(
            m.pos,
            m.damage,
            m.type === 'fast' ? 'جندي سريع' : m.type === 'armored' ? 'جندي مدرع' : 'جندي غازٍ',
            m.attackRange + 1.0,
            cb,
          );
        }
      }

      // Enforce physical collisions against walls, gates & city structures
      cb.physics.resolveHorizontal(m.pos, m.type === 'massive' ? 0.85 : 0.48, 2.0, 0.5);
      m.pos.x = THREE.MathUtils.clamp(m.pos.x, -118, 122);
      m.pos.z = THREE.MathUtils.clamp(m.pos.z, -118, 98);
      m.pos.y = cb.physics.getGroundAt(m.pos.x, m.pos.z, m.pos.y + 1.0).height;
      m.rig.root.position.copy(m.pos);
      m.rig.root.rotation.y = m.yaw;

      const sp = m.swingTimer > 0 ? 1 - m.swingTimer / 0.36 : 0;
      const dxCam = m.pos.x - cb.playerPos.x;
      const dzCam = m.pos.z - cb.playerPos.z;
      const distSqCam = dxCam * dxCam + dzCam * dzCam;
      if (distSqCam <= 2025) {
        this.modelPool.animateRig(m.rig, moveSpd, sp, this.elapsed, m.phaseOffset, dt);
      } else if (distSqCam <= 5625 && ((this.animFrameTick + m.squadId) & 1) === 0) {
        this.modelPool.animateRig(m.rig, moveSpd, sp, this.elapsed, m.phaseOffset, dt * 2);
      }
    }
  }

  private updateWarBosses(dt: number, cb: WarSimulationCallbacks): void {
    for (const b of this.bosses) {
      if (!b.alive) {
        b.telegraphMesh.visible = false;
        continue;
      }
      if (this.isDomainLocked('war_boss', b.spec.id)) {
        b.telegraphMesh.visible = false;
        continue;
      }
      if (b.attackCooldown > 0) b.attackCooldown = Math.max(0, b.attackCooldown - dt);
      if (b.skillCooldown > 0) b.skillCooldown = Math.max(0, b.skillCooldown - dt);
      if (b.swingTimer > 0) b.swingTimer = Math.max(0, b.swingTimer - dt);

      // Handle active telegraph skill windup
      if (b.telegraphTimer > 0) {
        b.telegraphTimer = Math.max(0, b.telegraphTimer - dt);
        b.telegraphMesh.position.set(b.telegraphPos.x, 0.08, b.telegraphPos.z);
        b.telegraphMesh.scale.setScalar(5.8);
        b.telegraphMesh.visible = true;

        if (b.telegraphTimer === 0) {
          b.telegraphMesh.visible = false;
          if (b.telegraphKind === 'crimson-dash') {
            const dashDx = b.telegraphPos.x - b.pos.x;
            const dashDz = b.telegraphPos.z - b.pos.z;
            const dashDist = Math.hypot(dashDx, dashDz);
            const stopShort = dashDist > 1.6 ? (dashDist - 1.2) / dashDist : 1;
            b.pos.x = THREE.MathUtils.clamp(b.pos.x + dashDx * stopShort, -116, 120);
            b.pos.z = THREE.MathUtils.clamp(b.pos.z + dashDz * stopShort, -116, 96);
            cb.physics.resolveHorizontal(b.pos, 0.95, 2.6, 0.5);
            b.pos.y = cb.physics.getGroundAt(b.pos.x, b.pos.z, b.pos.y + 1.2).height;
            b.yaw = Math.atan2(dashDx, dashDz);
            b.rig.root.position.copy(b.pos);
            b.rig.root.rotation.y = b.yaw;
            b.swingTimer = 0.4;
          }
          cb.combatVfx.spawnShadowExtractBurst(b.telegraphPos, true, true);
          cb.onBossSkillSound?.(b.spec.id);
          if (b.telegraphKind === 'lava-smash' && this.state.phase === 'attack_active') {
            const loss = cb.onAbsorbStructureDamage ? cb.onAbsorbStructureDamage(4.5) : 4.5;
            this.state.kingdomIntegrity = Math.max(0, this.state.kingdomIntegrity - loss);
          }
          this.damageNearestFriendly(
            b.telegraphPos,
            b.spec.heavyDamage,
            b.spec.nameAr,
            6.2,
            cb,
          );
          b.telegraphKind = 'none';
        }
        this.modelPool.animateRig(b.rig, 0, 0.28, this.elapsed, b.phaseOffset, dt);
        continue;
      }

      b.telegraphMesh.visible = false;
      let targetPos: THREE.Vector3;
      let structure: KingdomStructureAnchor | null = null;
      if (b.spec.id === 'war-boss-destruction' && this.state.phase === 'attack_active') {
        structure = KINGDOM_STRUCTURE_ANCHORS[b.targetStructureIdx % KINGDOM_STRUCTURE_ANCHORS.length];
        targetPos = structure.pos;
      } else {
        targetPos = this.findClosestFriendlyTarget(b.pos, cb, b.spec.id === 'war-boss-hunter');
      }

      const steerPos = this.steerAroundPerimeterWalls(b.pos, targetPos);
      const dx = steerPos.x - b.pos.x;
      const dz = steerPos.z - b.pos.z;
      const dist = Math.hypot(dx, dz);
      const distCombat = Math.hypot(targetPos.x - b.pos.x, targetPos.z - b.pos.z);
      b.yaw = Math.atan2(dx, dz);

      let moveSpd = 0;
      const desiredStop =
        b.spec.id === 'war-boss-darkness' && steerPos === targetPos
          ? 14
          : structure && steerPos === targetPos
            ? structure.radius + 1.8
            : steerPos === targetPos
              ? 3.4
              : 0.9;

      if (dist > desiredStop) {
        moveSpd = b.spec.moveSpeed;
        b.pos.x += (dx / dist) * moveSpd * dt;
        b.pos.z += (dz / dist) * moveSpd * dt;
      }

      if (b.skillCooldown <= 0 && distCombat <= (b.spec.id === 'war-boss-darkness' ? 24 : 8.5)) {
        b.skillCooldown = 6.5;
        b.telegraphTimer = 1.05;
        b.telegraphPos.copy(targetPos);
        b.telegraphKind =
          b.spec.id === 'war-boss-destruction'
            ? 'lava-smash'
            : b.spec.id === 'war-boss-hunter'
              ? 'crimson-dash'
              : 'dark-pillar';
      } else if (
        b.attackCooldown <= 0 &&
        (distCombat <= desiredStop + 1.4 || (b.spec.id === 'war-boss-darkness' && distCombat <= 30))
      ) {
        b.attackCooldown = b.spec.id === 'war-boss-hunter' ? 1.0 : 1.5;
        b.swingTimer = 0.45;
        if (b.spec.id === 'war-boss-darkness') {
          this.spawnProjectile(b.pos, targetPos, 20, b.spec.lightDamage, true);
        } else if (structure && this.state.phase === 'attack_active') {
          const loss = cb.onAbsorbStructureDamage ? cb.onAbsorbStructureDamage(2.6) : 2.6;
          this.state.kingdomIntegrity = Math.max(0, this.state.kingdomIntegrity - loss);
          cb.combatVfx.spawnHitSparks(structure.pos, 'special', loss < 2.0 ? 0x38bdf8 : 0xff5a1f);
          this.damageNearestFriendly(b.pos, b.spec.lightDamage, b.spec.nameAr, 4.8, cb);
        } else {
          this.damageNearestFriendly(b.pos, b.spec.lightDamage, b.spec.nameAr, 4.4, cb);
        }
        cb.onBossSkillSound?.(b.spec.id);
      }

      cb.physics.resolveHorizontal(b.pos, 0.95, 2.6, 0.5);
      b.pos.x = THREE.MathUtils.clamp(b.pos.x, -118, 122);
      b.pos.z = THREE.MathUtils.clamp(b.pos.z, -118, 98);
      b.pos.y = cb.physics.getGroundAt(b.pos.x, b.pos.z, b.pos.y + 1.2).height;
      b.rig.root.position.copy(b.pos);
      b.rig.root.rotation.y = b.yaw;

      const sp = b.swingTimer > 0 ? 1 - b.swingTimer / 0.45 : 0;
      this.modelPool.animateRig(b.rig, moveSpd, sp, this.elapsed, b.phaseOffset, dt);
    }
  }

  private updateEnemyCommander(dt: number, cb: WarSimulationCallbacks): void {
    const ec = this.enemyCommander;
    if (!ec || !ec.alive) {
      if (ec) ec.telegraphMesh.visible = false;
      return;
    }
    if (this.isDomainLocked('war_commander', WAR_ENEMY_COMMANDER_ID)) {
      ec.telegraphMesh.visible = false;
      return;
    }

    if (ec.attackCooldown > 0) ec.attackCooldown = Math.max(0, ec.attackCooldown - dt);
    if (ec.skillCooldown > 0) ec.skillCooldown = Math.max(0, ec.skillCooldown - dt);
    if (ec.swingTimer > 0) ec.swingTimer = Math.max(0, ec.swingTimer - dt);
    if (ec.hitFlashTimer > 0) ec.hitFlashTimer = Math.max(0, ec.hitFlashTimer - dt);

    if (ec.telegraphTimer > 0) {
      ec.telegraphTimer = Math.max(0, ec.telegraphTimer - dt);
      ec.telegraphMesh.visible = true;
      ec.telegraphMesh.position.set(ec.telegraphPos.x, 0.08, ec.telegraphPos.z);
      ec.telegraphMesh.scale.setScalar(6.2);
      if (ec.telegraphTimer === 0) {
        ec.telegraphMesh.visible = false;
        ec.swingTimer = 0.48;
        cb.combatVfx.spawnJumpComboSlam(ec.telegraphPos);
        this.damageNearestFriendly(
          ec.telegraphPos,
          ec.heavyDamage,
          `${WAR_ENEMY_COMMANDER_NAME_AR} · صدمة القيادة`,
          5.6,
          cb,
        );
        cb.onCommanderSkillSound?.();
      }
      this.modelPool.animateRig(ec.rig, 0, 0.25, this.elapsed, ec.phaseOffset, dt);
      return;
    }

    const targetPos = this.findClosestFriendlyTarget(ec.pos, cb, false);
    const steerPos = this.steerAroundPerimeterWalls(ec.pos, targetPos);
    const dx = steerPos.x - ec.pos.x;
    const dz = steerPos.z - ec.pos.z;
    const dist = Math.hypot(dx, dz);
    const distCombat = Math.hypot(targetPos.x - ec.pos.x, targetPos.z - ec.pos.z);
    ec.yaw = Math.atan2(dx, dz);

    let moveSpd = 0;
    if (dist > 3.2) {
      moveSpd = ec.moveSpeed;
      ec.pos.x += (dx / dist) * moveSpd * dt;
      ec.pos.z += (dz / dist) * moveSpd * dt;
    }

    if (ec.skillCooldown <= 0 && distCombat <= 11.5) {
      ec.skillCooldown = 7.2;
      ec.telegraphTimer = 1.0;
      ec.telegraphPos.copy(targetPos);
    } else if (ec.attackCooldown <= 0 && distCombat <= 4.4) {
      ec.attackCooldown = 1.3;
      ec.swingTimer = 0.42;
      this.damageNearestFriendly(ec.pos, ec.lightDamage, WAR_ENEMY_COMMANDER_NAME_AR, 4.4, cb);
      cb.combatVfx.spawnHitSparks(ec.pos, 'special', 0xff1e42);
    }

    cb.physics.resolveHorizontal(ec.pos, 0.9, 2.5, 0.5);
    ec.pos.x = THREE.MathUtils.clamp(ec.pos.x, -118, 122);
    ec.pos.z = THREE.MathUtils.clamp(ec.pos.z, -118, 98);
    ec.pos.y = cb.physics.getGroundAt(ec.pos.x, ec.pos.z, ec.pos.y + 1.2).height;
    ec.rig.root.position.copy(ec.pos);
    ec.rig.root.rotation.y = ec.yaw;

    const sp = ec.swingTimer > 0 ? 1 - ec.swingTimer / 0.42 : 0;
    this.modelPool.animateRig(ec.rig, moveSpd, sp, this.elapsed, ec.phaseOffset, dt);
  }

  private updateProjectiles(dt: number, cb: WarSimulationCallbacks): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y += dt * 7;

      const hit = this.damageNearestFriendly(p.pos, p.damage, 'قذيفة ظل بعيدة المدى', 1.25, cb);
      if (hit || p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private checkWaveOutcome(cb: WarSimulationCallbacks): void {
    if (this.state.phase !== 'attack_active') return;

    // Defeat Condition: Kingdom integrity drops to 0
    if (this.state.kingdomIntegrity <= 0) {
      const wave = this.state.wave;
      if (this.state.warOutcomeProcessedWave !== wave) {
        this.state.warOutcomeProcessedWave = wave;
        const loss = cb.onApplyDefeatPenalty(wave);
        this.clearWaveEnemiesOnly();

        if (wave === 1) {
          this.state.phase = 'rebuilding';
          this.state.rebuildProgress = 0;
          this.spawnRebuildBeacons();
          this.warResultBannerAr = `انهارت دفاعات الموجة الأولى! خسرت ${loss.coinsLost} عملة و${loss.shardsLost} شظية — رمّم المملكة لإطلاق الموجة الثانية`;
          this.resultBannerTimer = 8.0;
        } else {
          this.state.phase = 'occupied';
          this.state.occupiedDistrictsCleared = [];
          this.spawnOccupiedGarrisons();
          this.warResultBannerAr =
            'تم احتلال أحياء المملكة! انطلق مع جيشك في مهمة تحرير الأحياء الأربعة وإعادة فتح المتاجر!';
          this.resultBannerTimer = 8.0;
        }
        cb.onStateDirty();
      }
      return;
    }

    // Victory Condition: ALL 100 enemy soldiers, all 3 bosses, AND the enemy commander must be defeated
    const mobsLeft = this.monsters.some((m) => m.alive);
    const bossesLeft = this.bosses.some((b) => b.alive);
    const enemyCmdLeft = Boolean(this.enemyCommander && this.enemyCommander.alive);
    if (!mobsLeft && !bossesLeft && !enemyCmdLeft) {
      const wave = this.state.wave;
      if (this.state.warOutcomeProcessedWave !== wave) {
        this.state.warOutcomeProcessedWave = wave;
        this.state.phase = 'victory';
        if (!this.state.level5VictoryRewardClaimed) {
          this.state.level5VictoryRewardClaimed = true;
          this.warResultBannerAr =
            'نصر أسطوري! سحقت الـ100 جندي والزعماء الثلاثة والقائد — +4,000 XP و+100,000 عملة وسيف ODO الأسطوري!';
          this.resultBannerTimer = 9.0;
          if (cb.onGrantLevel5VictoryReward) {
            cb.onGrantLevel5VictoryReward(
              KINGDOM_ATTACK_VICTORY_XP,
              KINGDOM_ATTACK_VICTORY_COINS,
              ODO_SWORD_ID,
            );
          } else {
            cb.onGrantWarVictoryBonus(wave, KINGDOM_ATTACK_VICTORY_COINS, 0);
          }
        } else {
          this.warResultBannerAr =
            wave === 2
              ? 'نصر أسطوري! سحقت الموجة الثانية وحميت المملكة بالكامل!'
              : 'تم صد الهجوم بنجاح وحماية المملكة!';
          this.resultBannerTimer = 8.0;
          cb.onGrantWarVictoryBonus(wave, wave === 2 ? 9000 : 5000, wave === 2 ? 12 : 6);
        }
        cb.onWarHornSound?.();
        cb.onStateDirty();
      }
    }
  }

  public getHudSnapshot(
    nearCommanderAltar: boolean,
    nowEpochMs = Date.now(),
  ): KingdomWarHudSnapshot {
    const attackPaused = false;
    const countdownMs =
      this.state.phase === 'countdown'
        ? Math.max(0, this.state.attackStartAtEpochMs - nowEpochMs)
        : 0;
    const totalSec = Math.ceil(countdownMs / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const countdownFormatted = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const monstersAlive = this.monsters.reduce((acc, m) => acc + (m.alive ? 1 : 0), 0);
    const monstersTotal =
      this.state.phase === 'occupied'
        ? OCCUPIED_DISTRICT_CONFIG.length * 8
        : KINGDOM_ATTACK_SOLDIER_COUNT;

    const bossesHud: WarBossHudEntry[] = (
      ['war-boss-destruction', 'war-boss-hunter', 'war-boss-darkness'] as WarBossId[]
    ).map((bid) => {
      const spec = WAR_BOSS_SPECS[bid];
      const actor = this.bosses.find((b) => b.spec.id === bid);
      const defeated =
        this.state.defeatedBossIds.includes(bid) || (actor ? !actor.alive : false);
      return {
        id: bid,
        nameAr: spec.nameAr,
        nameEn: spec.nameEn,
        roleAr: spec.roleAr,
        hp: defeated ? 0 : actor ? Math.round(actor.hp) : spec.maxHp,
        maxHp: spec.maxHp,
        defeated,
        accentColor: `#${spec.accentHex.toString(16).padStart(6, '0')}`,
        extractionAttempted: this.state.bossExtractionAttemptedIds.includes(bid),
        extractionChancePct: spec.extractionChancePct,
      };
    });

    const cmdStats = this.getCommanderStats();
    // Strictly ZERO warnings, countdowns, or announcements prior to sudden Level 5 activation
    const level5Triggered = Boolean(this.state.level5AttackTriggered);
    const warningNoticeAr = null;

    const guardsAlive = this.guards.filter((g) => g.respawnTimer <= 0).length;
    const enemyCommanderDefeated =
      Boolean(this.state.enemyCommanderDefeated) ||
      (this.enemyCommander ? !this.enemyCommander.alive : false);

    return {
      phase: this.state.phase,
      attackPaused,
      wave: this.state.wave,
      countdownMs,
      countdownFormatted,
      monstersAlive,
      monstersTotal,
      bosses: bossesHud,
      guardOrder: this.state.guardOrder,
      guardsAlive,
      guardsTotal: WAR_GUARD_COUNT,
      commanderSummoned: this.state.commanderSummoned,
      commanderLevel: this.state.commanderLevel,
      commanderRank: this.state.commanderRank,
      commanderHp: this.commander ? Math.round(this.commander.hp) : 0,
      commanderMaxHp: this.commander ? this.commander.maxHp : cmdStats.maxHp,
      commanderAlive: Boolean(this.commander && this.commander.respawnTimer <= 0),
      kingdomIntegrity: Math.round(this.state.kingdomIntegrity),
      rebuildProgress: this.state.rebuildProgress,
      occupiedDistrictsTotal: OCCUPIED_DISTRICT_CONFIG.length,
      occupiedDistrictsClearedCount: this.state.occupiedDistrictsCleared.length,
      occupiedDistricts: OCCUPIED_DISTRICT_CONFIG.map((d) => ({
        id: d.id,
        nameAr: d.nameAr,
        cleared: this.state.occupiedDistrictsCleared.includes(d.id),
        enemiesAlive:
          this.monsters.filter((m) => m.alive && m.districtId === d.id).length +
          this.bosses.filter((b) => b.alive && b.districtId === d.id).length,
      })),
      activeBannerAr: this.activeBannerAr,
      warningNoticeAr,
      warResultBannerAr: this.warResultBannerAr,
      nearCommanderChamberAltar: nearCommanderAltar,
      level5AttackTriggered: level5Triggered,
      enemyCommander:
        this.state.phase === 'attack_active' || this.enemyCommander
          ? {
              nameAr: WAR_ENEMY_COMMANDER_NAME_AR,
              nameEn: WAR_ENEMY_COMMANDER_NAME_EN,
              hp: enemyCommanderDefeated
                ? 0
                : this.enemyCommander
                  ? Math.round(this.enemyCommander.hp)
                  : WAR_ENEMY_COMMANDER_MAX_HP,
              maxHp: WAR_ENEMY_COMMANDER_MAX_HP,
              defeated: enemyCommanderDefeated,
            }
          : null,
    };
  }

  public dispose(): void {
    this.clearDynamicEntities();
    this.modelPool.dispose();
    this.shadowDiscGeo.dispose();
    this.shadowDiscMat.dispose();
    this.projGeo.dispose();
    this.enemyProjMat.dispose();
    this.bossProjMat.dispose();
    this.remnantGeo.dispose();
    this.remnantRingGeo.dispose();
    this.remnantMat.dispose();
    this.rebuildMat.dispose();
    this.telegraphRingGeo.dispose();
    this.telegraphMat.dispose();
    this.enemyCmdCrownGeo.dispose();
    this.enemyCmdCrownMat.dispose();
  }
}
