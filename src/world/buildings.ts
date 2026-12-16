import * as THREE from 'three';
import { ActivePromptInfo, ShopType, TimeOfDay } from '../types/game';
import {
  BASIC_SWORD_ID,
  BROOKS_SWORD_ID,
  CITADEL_SABRE_ID,
  CITADEL_WARDEN_HOODIE_ID,
  createHoodieDisplayModel,
  createSwordModelById,
  DAMASCUS_SWORD_ID,
  EquipmentMaterialSet,
  PRO_HOODIE_ID,
} from './items';
import { MaterialLibrary } from './materials';
import { CollisionWorld } from './physics';
import { batchStaticGroupMeshes } from './staticBatcher';
import { createSignTexture } from './textures';

export type EnterableBuildingKind =
  | ShopType
  | 'home'
  | 'shadow_evolution'
  | 'war_commander'
  | 'city_management_office';
export type BuildingFacing = 'N' | 'S' | 'E' | 'W';

export interface BuildingMapMarker {
  id: string;
  nameAr: string;
  kind: EnterableBuildingKind;
  x: number;
  z: number;
  doorX: number;
  doorZ: number;
  npcNameAr?: string;
}

export interface InternalShopStation {
  id: string;
  shopType: ShopType;
  sectionTitleAr: string;
  npcId: string;
  npcNameAr: string;
  npcPos: THREE.Vector3;
  promptPos: THREE.Vector3;
  facingYaw: number;
}

interface InternalBuilding {
  id: string;
  nameAr: string;
  subtitleAr: string;
  kind: EnterableBuildingKind;
  cx: number;
  cz: number;
  w: number;
  d: number;
  wallH: number;
  floorY: number;
  facing: BuildingFacing;
  doorPos: THREE.Vector3;
  outsideSpot: THREE.Vector3;
  insideSpot: THREE.Vector3;
  doorPivot: THREE.Group;
  doorOpenProgress: number;
  manualDoorLockTimer: number;
  doorLatchedOpen: boolean;
  npcId?: string;
  npcPos?: THREE.Vector3;
  npcNameAr?: string;
  stations?: InternalShopStation[];
  bedPos?: THREE.Vector3;
  storagePos?: THREE.Vector3;
  altarPos?: THREE.Vector3;
  guardianPos?: THREE.Vector3;
  officePos?: THREE.Vector3;
  interiorMinX: number;
  interiorMaxX: number;
  interiorMinZ: number;
  interiorMaxZ: number;
  interiorLights: THREE.PointLight[];
  lampShadeMats: THREE.MeshStandardMaterial[];
  windowMats: THREE.MeshStandardMaterial[];
  statusSignMat?: THREE.MeshStandardMaterial;
  statusLastOpen?: boolean;
  group: THREE.Group;
  interiorGroup: THREE.Group;
  boundingSphere: THREE.Sphere;
}

export const BUILDING_MAP_MARKERS: BuildingMapMarker[] = [
  {
    id: 'bldg-hoodie',
    nameAr: 'المتجر الكبير',
    kind: 'hoodie',
    x: -68,
    z: 30.5,
    doorX: -68,
    doorZ: 22.5,
    npcNameAr: 'السيوف · الطعام · الظلال · الأزياء · العقارات',
  },
  {
    id: 'bldg-upgrade',
    nameAr: 'ورشة الصقل والتطوير',
    kind: 'upgrade',
    x: 28.5,
    z: 38.0,
    doorX: 28.5,
    doorZ: 34.0,
    npcNameAr: 'الأسطى طارق',
  },
  {
    id: 'bldg-home',
    nameAr: 'دارك الدمشقية (المنزل)',
    kind: 'home',
    x: 44.5,
    z: 38.0,
    doorX: 44.5,
    doorZ: 34.0,
  },
  {
    id: 'bldg-market',
    nameAr: 'خان العاصي للتجارة والمهمات',
    kind: 'market',
    x: -61.5,
    z: 1.5,
    doorX: -61.5,
    doorZ: 5.8,
    npcNameAr: 'التاجر حسام',
  },
  {
    id: 'bldg-shadow-evolution',
    nameAr: 'بيت تطوير الظلال',
    kind: 'shadow_evolution',
    x: 11.5,
    z: 38.0,
    doorX: 11.5,
    doorZ: 33.5,
    npcNameAr: 'أومبرا الخالد — حارس التطوير',
  },
  {
    id: 'bldg-war-commander',
    nameAr: 'غرفة قيادة الجيش والقلعة',
    kind: 'war_commander',
    x: -16,
    z: 92,
    doorX: -11,
    doorZ: 92,
    npcNameAr: 'مذبح استدعاء قائد الجيش',
  },
  {
    id: 'bldg-city-management',
    nameAr: 'مكتب إدارة المدينة',
    kind: 'city_management_office',
    x: -16,
    z: 37.5,
    doorX: -16,
    doorZ: 33.0,
    npcNameAr: 'السجل المدني واقتصاد KIRO CITY',
  },
];

export class CityBuildingsSystem {
  public readonly root = new THREE.Group();
  private readonly buildings: InternalBuilding[] = [];
  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly texs: THREE.Texture[] = [];
  private evolutionAltarRing: THREE.Mesh | null = null;
  private evolutionGuardianGroup: THREE.Group | null = null;
  private evolutionGuardianPos: THREE.Vector3 | null = null;
  private evolutionGuardianBarrierMat: THREE.MeshBasicMaterial | null = null;
  private evolutionGuardianFlashTimer = 0;
  private commanderAltarRing: THREE.Mesh | null = null;
  private shadowShopRing: THREE.Mesh | null = null;
  private elapsedAcc = 0;
  private npcDoorAccum = 0;
  private readonly npcNearDoorCache = new Map<string, boolean>();
  private readonly winOpenCache = new Map<string, boolean>();
  private lowPowerLights = false;
  private readonly openStatusTex: THREE.CanvasTexture;
  private readonly closedStatusTex: THREE.CanvasTexture;

  constructor(
    materials: MaterialLibrary,
    equipMaterials: EquipmentMaterialSet,
    physics: CollisionWorld,
  ) {
    const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geos.push(g);
      return g;
    };
    const regMat = <T extends THREE.Material>(m: T): T => {
      this.mats.push(m);
      return m;
    };
    const regTex = <T extends THREE.Texture>(t: T): T => {
      this.texs.push(t);
      return t;
    };

    const interiorWallMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xefe3ce,
        normalMap: materials.plasterWarm.normalMap,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.86,
        metalness: 0.0,
        envMapIntensity: 0.85,
      }),
    );
    const warmFloorTileMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xccb899,
        normalMap: materials.travertine.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: materials.travertine.roughnessMap,
        roughness: 0.92,
        metalness: 0.04,
        envMapIntensity: 1.05,
      }),
    );
    const rugMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x7d2921,
        normalMap: materials.fabricAwningWarm.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.92,
        metalness: 0.02,
        sheen: 0.55,
        sheenRoughness: 0.82,
        sheenColor: new THREE.Color(0xc45848),
      }),
    );
    const rugBorderMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xc99c4a,
        normalMap: materials.fabricAwningWarm.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.78,
        metalness: 0.14,
      }),
    );
    const fabricIndigoMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2a4563,
        normalMap: materials.fabricAwningWarm.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.84,
        sheen: 0.5,
        sheenRoughness: 0.78,
        sheenColor: new THREE.Color(0x6389b0),
      }),
    );
    const fabricTealMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2e6661,
        normalMap: materials.fabricAwningTeal.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.84,
        sheen: 0.5,
        sheenRoughness: 0.78,
        sheenColor: new THREE.Color(0x5fa69e),
      }),
    );
    const fabricCreamMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe6dcc8,
        normalMap: materials.fabricAwningWarm.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.85,
        sheen: 0.45,
        sheenRoughness: 0.82,
        sheenColor: new THREE.Color(0xf7efe0),
      }),
    );
    const emberMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xa63112,
        emissive: 0xff6224,
        emissiveIntensity: 1.6,
        roughness: 0.6,
      }),
    );
    const mirrorMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc8dae6,
        roughness: 0.04,
        metalness: 0.96,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.8,
      }),
    );
    const bedBlanketMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b6359,
        normalMap: materials.fabricAwningTeal.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.88,
        sheen: 0.5,
        sheenRoughness: 0.8,
        sheenColor: new THREE.Color(0x689e90),
      }),
    );
    const ceilingLampMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xffebc2,
        emissive: 0xffb347,
        emissiveIntensity: 1.25,
        roughness: 0.28,
      }),
    );

    this.openStatusTex = regTex(
      createSignTexture('مفتوح الآن · أهلاً بالزبائن', 'OPEN NOW · WELCOME', '#0f3d26', '#bbf7d0'),
    );
    this.closedStatusTex = regTex(
      createSignTexture('مغلق الآن · خارج الدوام', 'CLOSED · AFTER HOURS', '#331218', '#fecaca'),
    );

    const addPart = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      castShadow = true,
      receiveShadow = true,
    ): THREE.Mesh => {
      const m = new THREE.Mesh(regGeo(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      m.castShadow = castShadow;
      m.receiveShadow = receiveShadow;
      parent.add(m);
      return m;
    };

    const createShell = (opts: {
      id: string;
      nameAr: string;
      subtitleAr: string;
      signLatin: string;
      kind: EnterableBuildingKind;
      cx: number;
      cz: number;
      w: number;
      d: number;
      wallH?: number;
      doorW?: number;
      doorH?: number;
      floorY: number;
      facing: BuildingFacing;
      wallMat: THREE.Material;
      accentBg: string;
      accentFg: string;
      npcId?: string;
      npcNameAr?: string;
    }): { group: THREE.Group; interiorGroup: THREE.Group; building: InternalBuilding; localToWorld: (lx: number, ly: number, lz: number) => THREE.Vector3 } => {
      const { id, nameAr, subtitleAr, signLatin, kind, cx, cz, w, d, floorY, facing, wallMat } = opts;
      const wallH = opts.wallH ?? 4.35;
      const wallT = 0.42;
      const doorW = opts.doorW ?? 2.45;
      const doorH = opts.doorH ?? 2.9;

      // Local coordinate frame: +Z is front (door side) before rotation!
      // Rotations from local (+Z front) to world facing:
      // 'S' -> rotY = 0 (+Z)
      // 'N' -> rotY = Math.PI (-Z)
      // 'E' -> rotY = Math.PI / 2 (+X)
      // 'W' -> rotY = -Math.PI / 2 (-X)
      let rotY = 0;
      let localW = w;
      let localD = d;
      if (facing === 'N') {
        rotY = Math.PI;
      } else if (facing === 'E') {
        rotY = Math.PI / 2;
        localW = d;
        localD = w;
      } else if (facing === 'W') {
        rotY = -Math.PI / 2;
        localW = d;
        localD = w;
      }

      const group = new THREE.Group();
      group.position.set(cx, 0, cz);
      group.rotation.y = rotY;
      this.root.add(group);

      const interiorGroup = new THREE.Group();
      interiorGroup.userData.noStaticBatch = true;
      group.add(interiorGroup);

      const localToWorld = (lx: number, ly: number, lz: number): THREE.Vector3 => {
        const v = new THREE.Vector3(lx, ly, lz);
        v.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
        v.x += cx;
        v.z += cz;
        return v;
      };

      const addLocalCollider = (lx: number, ly: number, lz: number, cw: number, ch: number, cd: number, boxKind: 'solid' | 'platform' = 'solid', surface: 'stone' | 'wood' = 'stone') => {
        const wp = localToWorld(lx, ly, lz);
        const swapped = facing === 'E' || facing === 'W';
        physics.addCenteredBox(
          wp.x,
          wp.y,
          wp.z,
          swapped ? cd : cw,
          ch,
          swapped ? cw : cd,
          boxKind,
          surface,
        );
      };

      // 1. Floor Slab (walkable platform)
      addPart(group, localW, floorY, localD, 0, floorY * 0.5, 0, warmFloorTileMat, false, true);
      addLocalCollider(0, floorY * 0.5, 0, localW, floorY, localD, 'platform', 'stone');

      // Entrance stone threshold ramp/step
      addPart(group, doorW + 1.0, floorY * 0.92, 0.9, 0, floorY * 0.46, localD * 0.5 + 0.35, materials.limestoneTrim, false, true);

      // 2. Back wall (-Z local)
      addPart(group, localW, wallH, wallT, 0, floorY + wallH * 0.5, -localD * 0.5 + wallT * 0.5, wallMat);
      addPart(group, localW - wallT * 2, wallH - 0.1, 0.06, 0, floorY + wallH * 0.5, -localD * 0.5 + wallT + 0.02, interiorWallMat, false, true);
      addLocalCollider(0, floorY + wallH * 0.5, -localD * 0.5 + wallT * 0.5, localW, wallH, wallT);

      // 3. Left & Right walls
      addPart(group, wallT, wallH, localD, -localW * 0.5 + wallT * 0.5, floorY + wallH * 0.5, 0, wallMat);
      addPart(group, 0.06, wallH - 0.1, localD - wallT * 2, -localW * 0.5 + wallT + 0.02, floorY + wallH * 0.5, 0, interiorWallMat, false, true);
      addLocalCollider(-localW * 0.5 + wallT * 0.5, floorY + wallH * 0.5, 0, wallT, wallH, localD);

      addPart(group, wallT, wallH, localD, localW * 0.5 - wallT * 0.5, floorY + wallH * 0.5, 0, wallMat);
      addPart(group, 0.06, wallH - 0.1, localD - wallT * 2, localW * 0.5 - wallT - 0.02, floorY + wallH * 0.5, 0, interiorWallMat, false, true);
      addLocalCollider(localW * 0.5 - wallT * 0.5, floorY + wallH * 0.5, 0, wallT, wallH, localD);

      // 4. Front wall (+Z local) split around doorway
      const sidePierW = (localW - doorW) * 0.5;
      const pierOffsetX = doorW * 0.5 + sidePierW * 0.5;
      addPart(group, sidePierW, wallH, wallT, -pierOffsetX, floorY + wallH * 0.5, localD * 0.5 - wallT * 0.5, wallMat);
      addPart(group, sidePierW, wallH, wallT, pierOffsetX, floorY + wallH * 0.5, localD * 0.5 - wallT * 0.5, wallMat);
      addLocalCollider(-pierOffsetX, floorY + wallH * 0.5, localD * 0.5 - wallT * 0.5, sidePierW, wallH, wallT);
      addLocalCollider(pierOffsetX, floorY + wallH * 0.5, localD * 0.5 - wallT * 0.5, sidePierW, wallH, wallT);

      // Lintel above door
      const lintelH = wallH - doorH;
      addPart(group, doorW + 0.4, lintelH, wallT + 0.06, 0, floorY + doorH + lintelH * 0.5, localD * 0.5 - wallT * 0.5, materials.limestoneTrim);
      addLocalCollider(0, floorY + doorH + lintelH * 0.5, localD * 0.5 - wallT * 0.5, doorW, lintelH, wallT);

      // Door trim pillars + front glass storefront windows + colorful window flower boxes
      addPart(group, 0.22, doorH + 0.12, wallT + 0.18, -doorW * 0.5 - 0.08, floorY + doorH * 0.5, localD * 0.5 - wallT * 0.5, materials.limestoneTrim);
      addPart(group, 0.22, doorH + 0.12, wallT + 0.18, doorW * 0.5 + 0.08, floorY + doorH * 0.5, localD * 0.5 - wallT * 0.5, materials.limestoneTrim);
      const buildingWindowMat = regMat(
        (materials.modernGlass as THREE.MeshStandardMaterial).clone(),
      );
      buildingWindowMat.emissive = new THREE.Color(0xffb85c);
      buildingWindowMat.emissiveIntensity = 0.25;
      const windowMats: THREE.MeshStandardMaterial[] = [buildingWindowMat];

      if (sidePierW > 1.8) {
        const winW = localW >= 18 ? Math.min(4.6, sidePierW * 0.54) : Math.min(2.1, sidePierW * 0.62);
        const winH = localW >= 18 ? 2.15 : 1.55;
        const winY = localW >= 18 ? floorY + 2.25 : floorY + 2.0;
        addPart(group, winW, winH, 0.1, -pierOffsetX, winY, localD * 0.5 + 0.02, buildingWindowMat, false, false);
        addPart(group, winW, winH, 0.1, pierOffsetX, winY, localD * 0.5 + 0.02, buildingWindowMat, false, false);
        // Colorful exterior flower boxes beneath storefront windows
        addPart(group, winW + 0.14, 0.28, 0.36, -pierOffsetX, floorY + 1.05, localD * 0.5 + 0.18, materials.plasterTerracotta);
        addPart(group, winW + 0.14, 0.28, 0.36, pierOffsetX, floorY + 1.05, localD * 0.5 + 0.18, materials.plasterTerracotta);
        addPart(
          group,
          winW,
          0.18,
          0.26,
          -pierOffsetX,
          floorY + 1.24,
          localD * 0.5 + 0.18,
          kind === 'hoodie' || kind === 'clothing' ? materials.flowerPink : materials.flowerGold,
        );
        addPart(
          group,
          winW,
          0.18,
          0.26,
          pierOffsetX,
          floorY + 1.24,
          localD * 0.5 + 0.18,
          kind === 'food' ? materials.foliageOlive : materials.flowerPink,
        );
      }

      // 5. Roof slab + colorful accent cornice band + interior ceiling lamps
      const facadeTrimMat =
        kind === 'food'
          ? materials.accentCoral
          : kind === 'hoodie'
            ? materials.accentTurquoise
            : kind === 'clothing'
              ? materials.plasterMutedBlue
              : kind === 'home'
                ? materials.plasterOlive
                : kind === 'shadow_evolution'
                  ? regMat(
                      new THREE.MeshStandardMaterial({
                        color: 0x6b21a8,
                        emissive: 0x9333ea,
                        emissiveIntensity: 0.75,
                        roughness: 0.4,
                      }),
                    )
                  : kind === 'war_commander'
                    ? regMat(
                        new THREE.MeshStandardMaterial({
                          color: 0x991b1b,
                          emissive: 0xef4444,
                          emissiveIntensity: 0.65,
                          roughness: 0.35,
                        }),
                      )
                    : materials.limestoneTrim;

      addPart(group, localW + 0.35, 0.36, localD + 0.35, 0, floorY + wallH + 0.18, 0, materials.limestoneTrim);
      addPart(group, localW + 0.18, 0.24, localD + 0.18, 0, floorY + wallH - 0.08, 0, facadeTrimMat);
      addPart(group, localW - 0.3, 0.5, 0.28, 0, floorY + wallH + 0.55, localD * 0.5 - 0.1, wallMat);
      addPart(group, localW - 0.3, 0.5, 0.28, 0, floorY + wallH + 0.55, -localD * 0.5 + 0.1, wallMat);

      // Warm ceiling brass pendant lantern inside (per-building material + dynamic PointLight)
      const buildingLampMat = regMat(ceilingLampMat.clone());
      const lampShadeMats: THREE.MeshStandardMaterial[] = [buildingLampMat];
      const interiorLights: THREE.PointLight[] = [];

      const lampStem = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8)), materials.brass);
      lampStem.position.set(0, floorY + wallH - 0.28, 0);
      interiorGroup.add(lampStem);
      const lampShade = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.32, 0.45, 0.28, 8)), buildingLampMat);
      lampShade.position.set(0, floorY + wallH - 0.62, 0);
      interiorGroup.add(lampShade);

      if (localW >= 18) {
        for (const lx of [-6.4, 6.4]) {
          const pLight = new THREE.PointLight(0xffcb80, 1.35, 19, 1.6);
          pLight.position.set(lx, floorY + wallH - 1.05, 0);
          interiorGroup.add(pLight);
          interiorLights.push(pLight);
        }
      } else {
        const pLight = new THREE.PointLight(0xffcb80, 1.25, 12.5, 1.6);
        pLight.position.set(0, floorY + wallH - 0.92, 0);
        interiorGroup.add(pLight);
        interiorLights.push(pLight);
      }

      // Overhead fabric awning over entrance
      const awning = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(doorW + 1.4, 0.08, 1.35)),
        kind === 'hoodie' || kind === 'clothing' || kind === 'shadow_evolution'
          ? materials.fabricAwningTeal
          : materials.fabricAwningWarm,
      );
      awning.position.set(0, floorY + doorH + 0.18, localD * 0.5 + 0.65);
      awning.rotation.x = 0.24;
      awning.castShadow = true;
      group.add(awning);

      // Bilingual shop sign above entrance
      const signTex = regTex(createSignTexture(nameAr, signLatin, opts.accentBg, opts.accentFg));
      const signMat = regMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }));
      const sign = new THREE.Mesh(
        regGeo(new THREE.PlaneGeometry(localW >= 18 ? 7.6 : Math.min(5.0, localW - 1.2), localW >= 18 ? 1.45 : 1.15)),
        signMat,
      );
      sign.position.set(0, floorY + wallH - 0.35, localD * 0.5 + 0.24);
      group.add(sign);

      // Live Open/Closed storefront plaque for active shops
      let statusSignMat: THREE.MeshStandardMaterial | undefined;
      if (kind === 'hoodie' || kind === 'upgrade' || kind === 'market') {
        statusSignMat = regMat(
          new THREE.MeshStandardMaterial({
            map: this.openStatusTex,
            emissive: new THREE.Color(0x166534),
            emissiveMap: this.openStatusTex,
            emissiveIntensity: 0.5,
            roughness: 0.38,
          }),
        );
        const statusPlaque = new THREE.Mesh(
          regGeo(new THREE.PlaneGeometry(2.25, 0.64)),
          statusSignMat,
        );
        statusPlaque.userData.noStaticBatch = true;
        statusPlaque.position.set(0, floorY + doorH + 0.46, localD * 0.5 + 0.34);
        group.add(statusPlaque);
      }

      // 6. Hinged animated door (pivots outward/inward smoothly on approach)
      const doorPivot = new THREE.Group();
      doorPivot.userData.noStaticBatch = true;
      doorPivot.position.set(-doorW * 0.5, floorY, localD * 0.5 - wallT * 0.45);
      group.add(doorPivot);
      const doorLeaf = addPart(
        doorPivot,
        doorW - 0.12,
        doorH - 0.06,
        0.1,
        (doorW - 0.12) * 0.5,
        (doorH - 0.06) * 0.5,
        0,
        materials.woodDark,
      );
      // Brass door handle
      addPart(doorLeaf, 0.08, 0.32, 0.16, (doorW - 0.12) * 0.4, 0, 0, materials.brass);

      const doorWorld = localToWorld(0, floorY, localD * 0.5);
      const outsideWorld = localToWorld(0, floorY, localD * 0.5 + 1.75);
      const insideWorld = localToWorld(0, floorY, localD * 0.5 - 1.75);

      const interiorHalfX = (facing === 'E' || facing === 'W' ? localD : localW) * 0.5 - 0.35;
      const interiorHalfZ = (facing === 'E' || facing === 'W' ? localW : localD) * 0.5 - 0.35;

      const radius = Math.hypot(w * 0.5, d * 0.5, wallH * 0.5 + 1.5);
      const building: InternalBuilding = {
        id,
        nameAr,
        subtitleAr,
        kind,
        cx,
        cz,
        w,
        d,
        wallH,
        floorY,
        facing,
        doorPos: doorWorld,
        outsideSpot: outsideWorld,
        insideSpot: insideWorld,
        doorPivot,
        doorOpenProgress: 0,
        manualDoorLockTimer: 0,
        doorLatchedOpen: false,
        npcId: opts.npcId,
        npcNameAr: opts.npcNameAr,
        interiorMinX: cx - interiorHalfX,
        interiorMaxX: cx + interiorHalfX,
        interiorMinZ: cz - interiorHalfZ,
        interiorMaxZ: cz + interiorHalfZ,
        interiorLights,
        lampShadeMats,
        windowMats,
        statusSignMat,
        statusLastOpen: statusSignMat ? true : undefined,
        group,
        interiorGroup,
        boundingSphere: new THREE.Sphere(
          new THREE.Vector3(cx, floorY + wallH * 0.5, cz),
          radius + 2.5,
        ),
      };
      this.buildings.push(building);

      return { group, interiorGroup, building, localToWorld };
    };

    // =========================================================================
    // 1. GRAND UNIFIED STORE "المتجر" (-68, 26, 24×16m, facing North onto Commercial St)
    //    Houses 5 corners: Swords & Hoodies | Food | Shadows | Clothing | Real Estate
    // =========================================================================
    {
      const { interiorGroup, building, localToWorld } = createShell({
        id: 'bldg-hoodie',
        nameAr: 'المتجر الكبير',
        subtitleAr: 'السيوف والهودي · الطعام · الظلال · الأزياء · بيع البيوت',
        signLatin: 'AL-MATJAR · COMMERCIAL STREET EMPORIUM',
        kind: 'hoodie',
        cx: -68,
        cz: 30.5,
        w: 24,
        d: 16,
        wallH: 5.4,
        doorW: 3.6,
        doorH: 3.4,
        floorY: 0.18,
        facing: 'N',
        wallMat: materials.plasterSage,
        accentBg: '#120a24',
        accentFg: '#f5d078',
      });
      const fy = building.floorY;
      const wallH = building.wallH;

      const shadowObsidianMat = regMat(
        new THREE.MeshStandardMaterial({ color: 0x161124, roughness: 0.45, metalness: 0.35 }),
      );
      const shadowPurpleMat = regMat(
        new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x9333ea,
          emissiveIntensity: 1.75,
          roughness: 0.25,
        }),
      );

      // Central grand aisle carpet & 4 extra brass pendant ceiling lamps over the 4 corners
      addPart(interiorGroup, 4.6, 0.03, 11.4, 0, fy + 0.015, 0.4, rugBorderMat, false, true);
      addPart(interiorGroup, 3.9, 0.04, 10.7, 0, fy + 0.02, 0.4, rugMat, false, true);
      for (const [lx, lz] of [
        [-6.4, -3.0],
        [6.4, -3.0],
        [-7.0, 2.8],
        [7.0, 2.8],
      ]) {
        const stem = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 8)), materials.brass);
        stem.position.set(lx, fy + wallH - 0.38, lz);
        interiorGroup.add(stem);
        const shade = new THREE.Mesh(
          regGeo(new THREE.CylinderGeometry(0.36, 0.5, 0.3, 8)),
          building.lampShadeMats[0] ?? ceilingLampMat,
        );
        shade.position.set(lx, fy + wallH - 0.78, lz);
        interiorGroup.add(shade);
      }

      const addSectionSign = (
        ar: string,
        en: string,
        bg: string,
        fg: string,
        sx: number,
        sy: number,
        sz: number,
        rotY = 0,
      ) => {
        const tex = regTex(createSignTexture(ar, en, bg, fg));
        const mat = regMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
        const mesh = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(4.2, 1.05)), mat);
        mesh.position.set(sx, sy, sz);
        mesh.rotation.y = rotY;
        interiorGroup.add(mesh);
      };

      // -----------------------------------------------------------------------
      // SECTION A (Back-Left): ركن السيوف والهودي (Swords & Hoodies)
      // -----------------------------------------------------------------------
      addPart(interiorGroup, 4.6, 1.04, 0.95, -6.4, fy + 0.52, -3.4, materials.woodDark);
      addPart(interiorGroup, 4.7, 0.1, 1.05, -6.4, fy + 1.06, -3.4, materials.limestoneTrim);
      const hCounter = localToWorld(-6.4, fy + 0.54, -3.4);
      physics.addCenteredBox(hCounter.x, hCounter.y, hCounter.z, 4.65, 1.12, 1.0, 'solid', 'wood');
      addSectionSign('ركن السيوف والهودي', 'SWORDS & HOODIES', '#16272a', '#f2cc78', -6.4, fy + 3.25, -7.52, 0);

      for (const spec of [
        { id: PRO_HOODIE_ID, x: -9.8, z: -1.7 },
        { id: CITADEL_WARDEN_HOODIE_ID, x: -9.8, z: -4.7 },
      ]) {
        addPart(interiorGroup, 1.0, 0.82, 1.0, spec.x, fy + 0.41, spec.z, materials.limestoneTrim);
        const pw = localToWorld(spec.x, fy + 0.42, spec.z);
        physics.addCenteredBox(pw.x, pw.y, pw.z, 1.0, 0.9, 1.0, 'solid', 'stone');
        const hModel = createHoodieDisplayModel(spec.id, equipMaterials, this.geos);
        hModel.position.set(spec.x, fy + 1.05, spec.z);
        hModel.scale.setScalar(1.22);
        interiorGroup.add(hModel);
      }

      addPart(interiorGroup, 0.85, 0.86, 2.6, -3.2, fy + 0.43, -4.6, materials.woodDark);
      const swStandW = localToWorld(-3.2, fy + 0.45, -4.6);
      physics.addCenteredBox(swStandW.x, swStandW.y, swStandW.z, 0.9, 0.95, 2.6, 'solid', 'wood');
      [BROOKS_SWORD_ID, DAMASCUS_SWORD_ID, CITADEL_SABRE_ID].forEach((sid, idx) => {
        const s = createSwordModelById(sid, equipMaterials, this.geos);
        s.position.set(-3.2, fy + 1.02, -5.3 + idx * 0.72);
        s.rotation.z = 0.24;
        interiorGroup.add(s);
      });

      // -----------------------------------------------------------------------
      // SECTION B (Back-Right): ركن الظلال (Shadows Corner)
      // -----------------------------------------------------------------------
      const shadowRug = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(3.2, 3.3, 0.035, 24)),
        shadowObsidianMat,
      );
      shadowRug.position.set(6.4, fy + 0.018, -3.4);
      shadowRug.receiveShadow = true;
      interiorGroup.add(shadowRug);

      addPart(interiorGroup, 4.6, 1.04, 0.95, 6.4, fy + 0.52, -3.4, shadowObsidianMat);
      addPart(interiorGroup, 4.72, 0.1, 1.04, 6.4, fy + 1.06, -3.4, shadowPurpleMat, false, false);
      const shCounter = localToWorld(6.4, fy + 0.54, -3.4);
      physics.addCenteredBox(shCounter.x, shCounter.y, shCounter.z, 4.65, 1.12, 1.0, 'solid', 'stone');
      addSectionSign('ركن الظلال', 'SHADOWS SANCTUARY', '#140b24', '#d8b4fe', 6.4, fy + 3.25, -7.52, 0);

      for (const [px, pz] of [
        [3.3, -4.8],
        [9.7, -4.8],
      ]) {
        addPart(interiorGroup, 0.56, 2.4, 0.56, px, fy + 1.2, pz, shadowObsidianMat);
        const gem = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.24, 0)), shadowPurpleMat);
        gem.position.set(px, fy + 2.7, pz);
        interiorGroup.add(gem);
        const pw = localToWorld(px, fy + 1.2, pz);
        physics.addCenteredBox(pw.x, pw.y, pw.z, 0.62, 2.4, 0.62, 'solid', 'stone');
      }

      addPart(interiorGroup, 1.1, 0.9, 1.1, 9.7, fy + 0.45, -1.7, shadowObsidianMat);
      const shPedW = localToWorld(9.7, fy + 0.45, -1.7);
      physics.addCenteredBox(shPedW.x, shPedW.y, shPedW.z, 1.12, 0.95, 1.12, 'solid', 'stone');
      const shOrb = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.26, 0)), shadowPurpleMat);
      shOrb.position.set(9.7, fy + 1.38, -1.7);
      interiorGroup.add(shOrb);
      const shRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.56, 0.045, 8, 22)), shadowPurpleMat);
      shRing.userData.noStaticBatch = true;
      shRing.rotation.x = Math.PI * 0.42;
      shRing.position.set(9.7, fy + 1.36, -1.7);
      interiorGroup.add(shRing);
      this.shadowShopRing = shRing;

      // -----------------------------------------------------------------------
      // SECTION C (Front-Left): ركن الطعام (Food Corner)
      // -----------------------------------------------------------------------
      addPart(interiorGroup, 0.95, 1.04, 4.4, -8.0, fy + 0.52, 2.6, materials.woodDark);
      addPart(interiorGroup, 1.05, 0.1, 4.5, -8.0, fy + 1.06, 2.6, materials.limestoneTrim);
      const foodCounterW = localToWorld(-8.0, fy + 0.54, 2.6);
      physics.addCenteredBox(foodCounterW.x, foodCounterW.y, foodCounterW.z, 1.0, 1.12, 4.45, 'solid', 'wood');
      addSectionSign('ركن الطعام والمشروبات', 'FOOD & DRINKS', '#3a1b14', '#ffd17a', -11.52, fy + 3.15, 2.6, Math.PI / 2);

      // Charcoal grill & brass pot
      addPart(interiorGroup, 0.85, 0.95, 1.6, -10.5, fy + 0.475, 4.0, materials.basaltDark);
      addPart(interiorGroup, 0.6, 0.08, 1.25, -10.5, fy + 0.98, 4.0, emberMat, false, false);
      const grillW = localToWorld(-10.5, fy + 0.5, 4.0);
      physics.addCenteredBox(grillW.x, grillW.y, grillW.z, 0.9, 1.0, 1.65, 'solid', 'stone');
      const pot = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.36, 12)), materials.brass);
      pot.position.set(-8.0, fy + 1.28, 1.4);
      pot.castShadow = true;
      interiorGroup.add(pot);

      // Damascene dining table
      addPart(interiorGroup, 1.4, 0.78, 1.4, -5.2, fy + 0.39, 5.6, materials.woodDark);
      const tableW = localToWorld(-5.2, fy + 0.4, 5.6);
      physics.addCenteredBox(tableW.x, tableW.y, tableW.z, 1.4, 0.85, 1.4, 'solid', 'wood');
      const tray = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.4, 0.36, 0.05, 12)), materials.brass);
      tray.position.set(-5.2, fy + 0.81, 5.6);
      interiorGroup.add(tray);

      // -----------------------------------------------------------------------
      // SECTION D (Front-Right): ركن الأزياء (Clothing & Outfits Corner)
      // -----------------------------------------------------------------------
      addPart(interiorGroup, 0.95, 1.04, 4.4, 8.0, fy + 0.52, 2.6, materials.woodDark);
      addPart(interiorGroup, 1.05, 0.1, 4.5, 8.0, fy + 1.06, 2.6, materials.limestoneTrim);
      const clothCounterW = localToWorld(8.0, fy + 0.54, 2.6);
      physics.addCenteredBox(clothCounterW.x, clothCounterW.y, clothCounterW.z, 1.0, 1.12, 4.45, 'solid', 'wood');
      addSectionSign('ركن الأزياء والملابس', 'FASHION & OUTFITS', '#1b2b3a', '#f5d288', 11.52, fy + 3.15, 2.6, -Math.PI / 2);

      // Hanging garment rack
      addPart(interiorGroup, 2.6, 1.8, 0.8, 5.4, fy + 0.9, 5.6, materials.woodDark);
      addPart(interiorGroup, 0.52, 0.85, 0.48, 4.6, fy + 1.15, 5.6, fabricIndigoMat);
      addPart(interiorGroup, 0.52, 0.85, 0.48, 5.4, fy + 1.15, 5.6, fabricCreamMat);
      addPart(interiorGroup, 0.52, 0.85, 0.48, 6.2, fy + 1.15, 5.6, fabricTealMat);
      const rackW = localToWorld(5.4, fy + 0.9, 5.6);
      physics.addCenteredBox(rackW.x, rackW.y, rackW.z, 2.6, 1.8, 0.85, 'solid', 'wood');

      // Shoe display shelf + brass dressing mirror on right wall
      addPart(interiorGroup, 1.6, 1.1, 0.85, 10.3, fy + 0.55, 0.2, materials.woodDark);
      addPart(interiorGroup, 0.5, 0.2, 0.34, 9.95, fy + 1.2, 0.2, materials.basaltDark);
      addPart(interiorGroup, 0.5, 0.2, 0.34, 10.65, fy + 1.2, 0.2, materials.fabricAwningTeal);
      const shoeRackW = localToWorld(10.3, fy + 0.55, 0.2);
      physics.addCenteredBox(shoeRackW.x, shoeRackW.y, shoeRackW.z, 1.6, 1.2, 0.88, 'solid', 'wood');

      addPart(interiorGroup, 0.12, 2.2, 1.2, 11.46, fy + 1.35, -0.4, materials.brass);
      addPart(interiorGroup, 0.08, 1.98, 0.98, 11.4, fy + 1.35, -0.4, mirrorMat, false, false);

      // -----------------------------------------------------------------------
      // SECTION E (Rear-Center): ركن العقارات وبيع البيوت (Real Estate)
      // -----------------------------------------------------------------------
      addPart(interiorGroup, 3.4, 1.02, 0.9, 0, fy + 0.51, -4.4, materials.woodDark);
      addPart(interiorGroup, 3.55, 0.1, 1.0, 0, fy + 1.04, -4.4, materials.brass);
      const reCounterW = localToWorld(0, fy + 0.52, -4.4);
      physics.addCenteredBox(reCounterW.x, reCounterW.y, reCounterW.z, 3.45, 1.1, 0.95, 'solid', 'wood');
      addSectionSign('ركن العقارات والبيوت', 'LUXURY HOUSES & VILLAS', '#1e293b', '#fcd34d', 0, fy + 3.25, -7.52, 0);
      // Miniature architectural house maquette on display desk
      addPart(interiorGroup, 0.72, 0.42, 0.56, 0, fy + 1.3, -4.4, materials.travertine);
      addPart(interiorGroup, 0.76, 0.12, 0.6, 0, fy + 1.54, -4.4, materials.accentTurquoise);
      addPart(interiorGroup, 0.36, 0.24, 0.34, 0, fy + 1.72, -4.4, materials.limestoneTrim);

      // Register all 5 interior shop stations + NPCs
      building.stations = [
        {
          id: 'bldg-hoodie-station-hoodie',
          shopType: 'hoodie',
          sectionTitleAr: 'ركن السيوف والهودي',
          npcId: 'npc-keeper-hoodie',
          npcNameAr: 'الأستاذ كريم',
          npcPos: localToWorld(-6.4, fy, -5.2),
          promptPos: localToWorld(-6.4, fy, -1.9),
          facingYaw: Math.PI,
        },
        {
          id: 'bldg-hoodie-station-shadows',
          shopType: 'shadows',
          sectionTitleAr: 'ركن الظلال',
          npcId: 'npc-keeper-shadows',
          npcNameAr: 'تاجر الظلال زيد',
          npcPos: localToWorld(6.4, fy, -5.2),
          promptPos: localToWorld(6.4, fy, -1.9),
          facingYaw: Math.PI,
        },
        {
          id: 'bldg-hoodie-station-houses',
          shopType: 'houses',
          sectionTitleAr: 'ركن العقارات والبيوت',
          npcId: 'npc-keeper-houses',
          npcNameAr: 'المهندس سامر',
          npcPos: localToWorld(0, fy, -5.9),
          promptPos: localToWorld(0, fy, -2.7),
          facingYaw: Math.PI,
        },
        {
          id: 'bldg-hoodie-station-food',
          shopType: 'food',
          sectionTitleAr: 'ركن الطعام',
          npcId: 'npc-keeper-food',
          npcNameAr: 'المعلم أبو صبحي',
          npcPos: localToWorld(-9.7, fy, 2.6),
          promptPos: localToWorld(-6.4, fy, 2.6),
          facingYaw: -Math.PI / 2,
        },
        {
          id: 'bldg-hoodie-station-clothing',
          shopType: 'clothing',
          sectionTitleAr: 'ركن الأزياء',
          npcId: 'npc-keeper-clothing',
          npcNameAr: 'السيدة سلمى',
          npcPos: localToWorld(9.7, fy, 2.6),
          promptPos: localToWorld(6.4, fy, 2.6),
          facingYaw: Math.PI / 2,
        },
      ];
    }

    // =========================================================================
    // 4. UPGRADE FORGE (26, 34.5, facing North in Upgrades & Shadows Courtyard)
    // =========================================================================
    {
      const { interiorGroup, building, localToWorld } = createShell({
        id: 'bldg-upgrade',
        nameAr: 'ورشة الصقل والتطوير',
        subtitleAr: 'تطوير السيوف والسترات بالمعادن الحلبية',
        signLatin: 'UPGRADE & SHADOWS ZONE · FORGE',
        kind: 'upgrade',
        cx: 28.5,
        cz: 38.0,
        w: 9,
        d: 8,
        floorY: 0.16,
        facing: 'N',
        wallMat: materials.basaltDark,
        accentBg: '#2b1912',
        accentFg: '#ffb95e',
        npcId: 'npc-keeper-upgrade',
        npcNameAr: 'الأسطى طارق',
      });
      const fy = building.floorY;

      // Glowing Stone Forge Hearth at back-left
      addPart(interiorGroup, 2.0, 1.45, 1.2, -2.4, fy + 0.725, -2.5, materials.aleppoStone);
      addPart(interiorGroup, 1.3, 0.22, 0.75, -2.4, fy + 1.48, -2.5, emberMat, false, false);
      const fw = localToWorld(-2.4, fy + 0.75, -2.5);
      physics.addCenteredBox(fw.x, fw.y, fw.z, 2.0, 1.5, 1.25, 'solid', 'stone');

      // Iron Anvil
      addPart(interiorGroup, 0.88, 0.75, 0.55, -0.4, fy + 0.375, -1.4, materials.wroughtIron);
      const aw = localToWorld(-0.4, fy + 0.4, -1.4);
      physics.addCenteredBox(aw.x, aw.y, aw.z, 0.9, 0.85, 0.6, 'solid', 'stone');

      // Blacksmith counter + Sword display rack on right side
      addPart(interiorGroup, 3.0, 0.98, 0.88, 1.5, fy + 0.49, -1.85, materials.woodDark);
      const cw = localToWorld(1.5, fy + 0.5, -1.85);
      physics.addCenteredBox(cw.x, cw.y, cw.z, 3.0, 1.0, 0.92, 'solid', 'wood');

      addPart(interiorGroup, 0.78, 0.85, 2.4, 3.1, fy + 0.425, 0.55, materials.woodDark);
      const swRack = localToWorld(3.1, fy + 0.45, 0.55);
      physics.addCenteredBox(swRack.x, swRack.y, swRack.z, 0.82, 0.95, 2.4, 'solid', 'wood');

      const swordIds = [BROOKS_SWORD_ID, DAMASCUS_SWORD_ID, CITADEL_SABRE_ID, BASIC_SWORD_ID].slice(0, 3);
      swordIds.forEach((sid, i) => {
        const s = createSwordModelById(sid, equipMaterials, this.geos);
        s.position.set(3.1, fy + 1.0, -0.15 + i * 0.7);
        s.rotation.z = 0.25;
        interiorGroup.add(s);
      });

      building.npcPos = localToWorld(1.5, fy, -2.75);
    }

    // =========================================================================
    // 5. PLAYER HOME (39, 33, facing North toward Mosque Courtyard & Plaza)
    // =========================================================================
    {
      const { interiorGroup, building, localToWorld } = createShell({
        id: 'bldg-home',
        nameAr: 'دارك الدمشقية (المنزل)',
        subtitleAr: 'الراحة واستعادة الصحة وخزانة الملابس',
        signLatin: 'YOUR DAMASCUS HOME',
        kind: 'home',
        cx: 44.5,
        cz: 38.0,
        w: 9,
        d: 8,
        floorY: 0.16,
        facing: 'N',
        wallMat: materials.plasterOlive,
        accentBg: '#1c261f',
        accentFg: '#f2cc78',
      });
      const fy = building.floorY;

      // Center Damascene carpet
      addPart(interiorGroup, 3.4, 0.03, 3.6, 0, fy + 0.015, 0.2, rugBorderMat, false, true);
      addPart(interiorGroup, 2.9, 0.04, 3.1, 0, fy + 0.02, 0.2, rugMat, false, true);

      // Wooden Bed (back-left)
      addPart(interiorGroup, 1.85, 0.48, 2.4, -2.8, fy + 0.24, -2.0, materials.woodDark);
      addPart(interiorGroup, 1.7, 0.22, 2.15, -2.8, fy + 0.56, -2.0, bedBlanketMat);
      addPart(interiorGroup, 1.4, 0.18, 0.5, -2.8, fy + 0.72, -2.85, fabricCreamMat);
      const bw = localToWorld(-2.8, fy + 0.4, -2.0);
      physics.addCenteredBox(bw.x, bw.y, bw.z, 1.9, 0.85, 2.4, 'solid', 'wood');
      building.bedPos = localToWorld(-2.1, fy, -1.1);

      // Personal Storage & Wardrobe Chest (back-right)
      addPart(interiorGroup, 1.55, 0.82, 0.9, 2.75, fy + 0.41, -2.3, materials.woodDark);
      addPart(interiorGroup, 1.62, 0.12, 0.95, 2.75, fy + 0.75, -2.3, materials.brass);
      const sw = localToWorld(2.75, fy + 0.45, -2.3);
      physics.addCenteredBox(sw.x, sw.y, sw.z, 1.6, 0.9, 0.95, 'solid', 'wood');
      building.storagePos = localToWorld(2.2, fy, -1.4);

      // Low Diwan seating (right wall)
      addPart(interiorGroup, 0.88, 0.52, 2.4, 3.05, fy + 0.26, 0.85, rugMat);
      const dw = localToWorld(3.05, fy + 0.3, 0.85);
      physics.addCenteredBox(dw.x, dw.y, dw.z, 0.92, 0.65, 2.4, 'solid', 'wood');
    }

    // =========================================================================
    // 6. MARKET & MISSIONS HALL (-62, 4, facing South onto Commercial Street)
    // =========================================================================
    {
      const { interiorGroup, building, localToWorld } = createShell({
        id: 'bldg-market',
        nameAr: 'خان العاصي للتجارة والمهمات',
        subtitleAr: 'سوق الإمدادات ولوحة مهمات المدينة',
        signLatin: 'AL-ASSI TRADE & MISSIONS HALL',
        kind: 'market',
        cx: -61.5,
        cz: 1.5,
        w: 10,
        d: 8.6,
        floorY: 0.2,
        facing: 'S',
        wallMat: materials.plasterOchre,
        accentBg: '#1e1d22',
        accentFg: '#f2c874',
        npcId: 'npc-keeper-market',
        npcNameAr: 'التاجر حسام',
      });
      const fy = building.floorY;

      // Merchant counter (facing S: local width 4.2 along X, depth 0.95 along Z)
      addPart(interiorGroup, 4.2, 1.02, 0.95, 0, fy + 0.51, -2.0, materials.woodDark);
      const cw = localToWorld(0, fy + 0.52, -2.0);
      physics.addCenteredBox(cw.x, cw.y, cw.z, 4.2, 1.05, 1.0, 'solid', 'wood');

      // Supply crates & spice sacks
      addPart(interiorGroup, 1.15, 0.9, 1.15, -3.1, fy + 0.45, 0.75, materials.woodDark);
      addPart(interiorGroup, 0.9, 0.7, 0.9, -3.0, fy + 1.25, 0.75, fabricCreamMat);
      const crw = localToWorld(-3.1, fy + 0.6, 0.75);
      physics.addCenteredBox(crw.x, crw.y, crw.z, 1.2, 1.3, 1.2, 'solid', 'wood');

      // Wall Mission Board inside on right wall
      const boardTex = regTex(createSignTexture('لوحة مهمات المدينة', 'CITY MISSIONS BOARD', '#241b12', '#f2cb78'));
      const boardMat = regMat(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.6 }));
      const board = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(2.5, 1.35)), boardMat);
      board.rotation.y = -Math.PI / 2;
      board.position.set(4.0, fy + 2.1, 0.4);
      interiorGroup.add(board);

      building.npcPos = localToWorld(0, fy, -3.0);
    }

    // =========================================================================
    // 7. SHADOW EVOLUTION HOUSE (13, 34, facing North in Upgrades & Shadows Courtyard)
    // =========================================================================
    {
      const { group, interiorGroup, building, localToWorld } = createShell({
        id: 'bldg-shadow-evolution',
        nameAr: 'بيت تطوير الظلال',
        subtitleAr: 'مذبح الترقية والدمج · بحراسة أومبرا الخالد',
        signLatin: 'SHADOW EVOLUTION HOUSE',
        kind: 'shadow_evolution',
        cx: 11.5,
        cz: 38.0,
        w: 9,
        d: 9,
        floorY: 0.18,
        facing: 'N',
        wallMat: materials.basaltDark,
        accentBg: '#160d29',
        accentFg: '#c084fc',
        npcId: 'npc-guardian-shadow-evolution',
        npcNameAr: 'أومبرا الخالد — حارس التطوير',
      });
      const fy = building.floorY;

      const obsidianMat = regMat(
        new THREE.MeshStandardMaterial({ color: 0x181326, roughness: 0.46, metalness: 0.35 }),
      );
      const runePurpleMat = regMat(
        new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x9333ea,
          emissiveIntensity: 1.9,
          roughness: 0.25,
          metalness: 0.2,
        }),
      );
      const crimsonEyeMat = regMat(
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xe11d48,
          emissiveIntensity: 2.4,
          roughness: 0.15,
        }),
      );
      const barrierMat = regMat(
        new THREE.MeshBasicMaterial({
          color: 0xa855f7,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      this.evolutionGuardianBarrierMat = barrierMat;

      // Exterior rooftop spire beacon so players spot the Evolution House nearby
      const roofCrystal = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.62, 0)), runePurpleMat);
      roofCrystal.position.set(0, fy + 5.25, 0);
      group.add(roofCrystal);
      const roofRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.95, 0.08, 8, 24)), runePurpleMat);
      roofRing.rotation.x = Math.PI / 2;
      roofRing.position.set(0, fy + 4.8, 0);
      group.add(roofRing);

      // Interior Obsidian Circle Floor Carpet + Side Crystal Pylons
      const circleRug = new THREE.Mesh(
        regGeo(new THREE.CylinderGeometry(3.2, 3.3, 0.04, 24)),
        obsidianMat,
      );
      circleRug.position.set(0, fy + 0.02, -0.35);
      circleRug.receiveShadow = true;
      interiorGroup.add(circleRug);

      const pylonOffsets: Array<[number, number]> = [
        [-3.4, -2.5],
        [3.4, -2.5],
        [-3.4, 1.5],
        [3.4, 1.5],
      ];
      for (const [px, pz] of pylonOffsets) {
        addPart(interiorGroup, 0.55, 2.8, 0.55, px, fy + 1.4, pz, obsidianMat);
        const gem = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.28, 0)), runePurpleMat);
        gem.position.set(px, fy + 3.12, pz);
        interiorGroup.add(gem);
        const pw = localToWorld(px, fy + 1.4, pz);
        physics.addCenteredBox(pw.x, pw.y, pw.z, 0.65, 2.8, 0.65, 'solid', 'stone');
      }

      // Central Shadow Evolution Altar Pedestal (at local (0, fy, 0.35))
      addPart(interiorGroup, 1.65, 0.34, 1.65, 0, fy + 0.17, 0.35, obsidianMat);
      addPart(interiorGroup, 1.15, 0.72, 1.15, 0, fy + 0.68, 0.35, obsidianMat);
      const altarCore = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.32, 0)), runePurpleMat);
      altarCore.position.set(0, fy + 1.52, 0.35);
      interiorGroup.add(altarCore);
      const altarRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.74, 0.055, 10, 28)), runePurpleMat);
      altarRing.userData.noStaticBatch = true;
      altarRing.rotation.x = Math.PI * 0.42;
      altarRing.position.set(0, fy + 1.5, 0.35);
      interiorGroup.add(altarRing);
      this.evolutionAltarRing = altarRing;

      const aw = localToWorld(0, fy + 0.55, 0.35);
      physics.addCenteredBox(aw.x, aw.y, aw.z, 1.55, 1.35, 1.55, 'solid', 'stone');
      building.altarPos = localToWorld(0, fy, 0.35);

      // Towering (~2.45m) Invincible Shadow Guardian standing behind altar at local (0, fy, -2.45)
      const guardian = new THREE.Group();
      guardian.userData.noStaticBatch = true;
      guardian.position.set(0, fy, -2.45);
      interiorGroup.add(guardian);
      this.evolutionGuardianGroup = guardian;

      // Legs & Sabatons
      addPart(guardian, 0.32, 0.92, 0.34, -0.24, 0.46, 0, obsidianMat);
      addPart(guardian, 0.32, 0.92, 0.34, 0.24, 0.46, 0, obsidianMat);
      // Heavy Armored Torso & Glowing Core
      addPart(guardian, 0.94, 0.95, 0.56, 0, 1.38, 0, obsidianMat);
      addPart(guardian, 0.28, 0.34, 0.08, 0, 1.44, 0.29, runePurpleMat, false, false);
      // Pauldrons with glowing violet crystal horns
      addPart(guardian, 0.44, 0.34, 0.52, -0.64, 1.72, 0, obsidianMat);
      addPart(guardian, 0.44, 0.34, 0.52, 0.64, 1.72, 0, obsidianMat);
      const hornL = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.11, 0.56, 6)), runePurpleMat);
      hornL.position.set(-0.68, 2.08, 0);
      hornL.rotation.z = 0.28;
      guardian.add(hornL);
      const hornR = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.11, 0.56, 6)), runePurpleMat);
      hornR.position.set(0.68, 2.08, 0);
      hornR.rotation.z = -0.28;
      guardian.add(hornR);

      // Arms + Massive Shadow Rune Greataxe
      addPart(guardian, 0.26, 0.86, 0.28, -0.64, 1.24, 0.08, obsidianMat);
      addPart(guardian, 0.26, 0.86, 0.28, 0.64, 1.24, 0.16, obsidianMat);
      addPart(guardian, 0.09, 2.45, 0.09, 0.72, 1.22, 0.44, obsidianMat);
      addPart(guardian, 0.08, 0.78, 0.58, 0.72, 2.08, 0.66, runePurpleMat);

      // Horned Helm & Glowing Crimson Eyes
      addPart(guardian, 0.46, 0.52, 0.46, 0, 2.12, 0, obsidianMat);
      const helmHornL = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.08, 0.44, 6)), obsidianMat);
      helmHornL.position.set(-0.26, 2.44, 0.04);
      helmHornL.rotation.z = 0.35;
      guardian.add(helmHornL);
      const helmHornR = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.08, 0.44, 6)), obsidianMat);
      helmHornR.position.set(0.26, 2.44, 0.04);
      helmHornR.rotation.z = -0.35;
      guardian.add(helmHornR);
      addPart(guardian, 0.12, 0.07, 0.06, -0.1, 2.14, 0.24, crimsonEyeMat, false, false);
      addPart(guardian, 0.12, 0.07, 0.06, 0.1, 2.14, 0.24, crimsonEyeMat, false, false);

      // Billowing Cloak
      addPart(guardian, 0.98, 1.56, 0.14, 0, 1.05, -0.34, obsidianMat);

      // Invincible Barrier Sphere surrounding Guardian
      const barrierSphere = new THREE.Mesh(
        regGeo(new THREE.SphereGeometry(1.42, 20, 16)),
        barrierMat,
      );
      barrierSphere.position.set(0, 1.32, 0);
      guardian.add(barrierSphere);

      const gPos = localToWorld(0, fy, -2.45);
      this.evolutionGuardianPos = gPos.clone();
      building.guardianPos = gPos.clone();
      physics.addCenteredBox(gPos.x, fy + 1.25, gPos.z, 1.35, 2.5, 1.35, 'solid', 'stone');
    }

    // =========================================================================
    // 8. ROYAL ARMY COMMANDER CHAMBER (-16, 92, facing East into Military Base)
    // =========================================================================
    {
      const { group, interiorGroup, building, localToWorld } = createShell({
        id: 'bldg-war-commander',
        nameAr: 'غرفة قيادة الجيش والقلعة',
        subtitleAr: 'استدعاء قائد الجيش · خطط الحرب والدفاع الملكي',
        signLatin: 'MILITARY ZONE · WAR COMMAND CHAMBER',
        kind: 'war_commander',
        cx: -16,
        cz: 92,
        w: 10,
        d: 9,
        floorY: 0.18,
        facing: 'E',
        wallMat: materials.basaltDark,
        accentBg: '#1c1014',
        accentFg: '#facc15',
        npcId: 'war-commander-altar',
        npcNameAr: 'مذبح استدعاء قائد الجيش',
      });
      const fy = building.floorY;

      const cmdObsidian = regMat(
        new THREE.MeshStandardMaterial({ color: 0x141622, roughness: 0.44, metalness: 0.45 }),
      );
      const cmdGoldGlow = regMat(
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xd97706,
          emissiveIntensity: 1.55,
          roughness: 0.25,
        }),
      );
      const cmdBannerMat = regMat(
        new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 }),
      );

      // Exterior rooftop Royal War Beacon
      const roofBeacon = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.55, 0)), cmdGoldGlow);
      roofBeacon.position.set(0, fy + 5.15, 0);
      group.add(roofBeacon);

      // Tactical War Floor Carpet
      addPart(interiorGroup, 4.8, 0.03, 5.2, 0, fy + 0.015, -0.2, rugMat, false, true);

      // Four Corner War Standards / Banners
      for (const [bx, bz] of [
        [-3.6, -2.8],
        [3.6, -2.8],
        [-3.6, 1.8],
        [3.6, 1.8],
      ]) {
        addPart(interiorGroup, 0.28, 3.3, 0.28, bx, fy + 1.65, bz, materials.wroughtIron);
        addPart(interiorGroup, 0.08, 1.9, 0.75, bx * 0.9, fy + 2.25, bz, cmdBannerMat);
        const bw = localToWorld(bx, fy + 1.65, bz);
        physics.addCenteredBox(bw.x, bw.y, bw.z, 0.45, 3.3, 0.45, 'solid', 'stone');
      }

      // Central War Command Table & Commander Summoning Sigil Altar
      addPart(interiorGroup, 2.2, 0.92, 1.5, 0, fy + 0.46, -0.5, cmdObsidian);
      addPart(interiorGroup, 2.35, 0.1, 1.65, 0, fy + 0.96, -0.5, materials.brass);
      const holoOrb = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.32, 0)), cmdGoldGlow);
      holoOrb.position.set(0, fy + 1.48, -0.5);
      interiorGroup.add(holoOrb);
      const cmdRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.86, 0.055, 10, 28)), cmdGoldGlow);
      cmdRing.userData.noStaticBatch = true;
      cmdRing.rotation.x = Math.PI * 0.44;
      cmdRing.position.set(0, fy + 1.46, -0.5);
      interiorGroup.add(cmdRing);
      this.commanderAltarRing = cmdRing;

      const aw = localToWorld(0, fy + 0.52, -0.5);
      physics.addCenteredBox(aw.x, aw.y, aw.z, 1.6, 1.25, 2.3, 'solid', 'stone');
      building.altarPos = localToWorld(0, fy, -0.5);
    }

    // =========================================================================
    // 9. KIRO CITY MANAGEMENT OFFICE (-16, 35, facing North toward Yasmin Plaza)
    // =========================================================================
    {
      const { group, interiorGroup, building, localToWorld } = createShell({
        id: 'bldg-city-management',
        nameAr: 'مكتب إدارة المدينة',
        subtitleAr: 'السجل المدني · السكان والبيوت · الضرائب والأرباح',
        signLatin: 'CITY MANAGEMENT OFFICE',
        kind: 'city_management_office',
        cx: -16,
        cz: 37.5,
        w: 10,
        d: 9,
        floorY: 0.18,
        facing: 'N',
        wallMat: materials.ablaq,
        accentBg: '#12222b',
        accentFg: '#f5cb75',
        npcId: 'city-management-desk',
        npcNameAr: 'منصة إدارة KIRO CITY',
      });
      const fy = building.floorY;

      const tealGlowMat = regMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 1.35,
          roughness: 0.25,
        }),
      );
      const darkWalnutMat = regMat(
        new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.68, metalness: 0.08 }),
      );
      const ledgerPaperMat = regMat(
        new THREE.MeshStandardMaterial({ color: 0xf4ebd9, roughness: 0.85 }),
      );

      // Exterior rooftop civic dome & golden lantern beacon
      const roofDome = new THREE.Mesh(
        regGeo(new THREE.SphereGeometry(1.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        materials.copperPatina,
      );
      roofDome.position.set(0, fy + 4.45, 0);
      roofDome.castShadow = true;
      group.add(roofDome);

      const roofSpire = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.36, 0)), materials.brass);
      roofSpire.position.set(0, fy + 5.75, 0);
      group.add(roofSpire);

      // Interior civic carpet
      addPart(interiorGroup, 5.4, 0.03, 5.0, 0, fy + 0.016, -0.3, rugMat, false, true);
      addPart(interiorGroup, 5.7, 0.02, 5.3, 0, fy + 0.01, -0.3, rugBorderMat, false, true);

      // Archive ledger bookshelves along East and West walls
      for (const sx of [-4.05, 4.05]) {
        addPart(interiorGroup, 0.72, 2.5, 3.6, sx, fy + 1.25, -0.4, darkWalnutMat);
        for (const ly of [0.65, 1.35, 2.05]) {
          addPart(interiorGroup, 0.48, 0.22, 3.1, sx * 0.96, fy + ly, -0.4, ledgerPaperMat);
        }
        const sw = localToWorld(sx, fy + 1.25, -0.4);
        physics.addCenteredBox(sw.x, sw.y, sw.z, 0.85, 2.5, 3.6, 'solid', 'wood');
      }

      // Waiting bench near West-front corner
      addPart(interiorGroup, 2.2, 0.45, 0.65, -2.5, fy + 0.23, 2.4, darkWalnutMat);
      const benchW = localToWorld(-2.5, fy + 0.35, 2.4);
      physics.addCenteredBox(benchW.x, benchW.y, benchW.z, 2.2, 0.7, 0.7, 'solid', 'wood');

      // Back wall City Seal Panel
      addPart(interiorGroup, 2.8, 1.45, 0.14, 0, fy + 2.25, -3.95, darkWalnutMat);
      addPart(interiorGroup, 2.55, 1.2, 0.08, 0, fy + 2.25, -3.86, tealGlowMat, false, false);

      // Central City Management Ledger Desk & Glowing Civic Terminal
      addPart(interiorGroup, 2.8, 0.94, 1.35, 0, fy + 0.47, -0.65, darkWalnutMat);
      addPart(interiorGroup, 2.95, 0.09, 1.5, 0, fy + 0.98, -0.65, materials.brass);
      addPart(interiorGroup, 0.85, 0.06, 0.6, -0.55, fy + 1.04, -0.65, ledgerPaperMat);

      const dashboardScreen = new THREE.Mesh(
        regGeo(new THREE.BoxGeometry(1.1, 0.68, 0.08)),
        tealGlowMat,
      );
      dashboardScreen.position.set(0.42, fy + 1.44, -0.78);
      dashboardScreen.rotation.x = -0.22;
      interiorGroup.add(dashboardScreen);

      const deskW = localToWorld(0, fy + 0.55, -0.65);
      physics.addCenteredBox(deskW.x, deskW.y, deskW.z, 2.95, 1.25, 1.5, 'solid', 'wood');
      building.officePos = localToWorld(0, fy, -0.65);
    }

    for (let i = 0; i < this.buildings.length; i++) {
      const b = this.buildings[i];
      batchStaticGroupMeshes(b.group, {
        cellSize: 40,
        skipCheck: (obj) => obj === b.interiorGroup,
        trackGeo: regGeo,
        disableSmallShadows: true,
        freezeMatrices: true,
      });
      batchStaticGroupMeshes(b.interiorGroup, {
        cellSize: 40,
        trackGeo: regGeo,
        disableSmallShadows: true,
        freezeMatrices: true,
      });
    }
  }

  public getEvolutionGuardianTarget(): {
    id: string;
    nameAr: string;
    pos: THREE.Vector3;
    radius: number;
  } | null {
    if (!this.evolutionGuardianPos) return null;
    return {
      id: 'bldg-shadow-evolution-guardian',
      nameAr: 'أومبرا الخالد (حارس التطوير)',
      pos: this.evolutionGuardianPos,
      radius: 1.45,
    };
  }

  public triggerEvolutionGuardianBarrierFlash(): void {
    this.evolutionGuardianFlashTimer = 0.65;
  }

  public getShopkeeperAnchors(): Array<{
    npcId: string;
    nameAr: string;
    shopType: ShopType;
    buildingNameAr: string;
    position: THREE.Vector3;
    facingYaw: number;
  }> {
    const out: Array<{
      npcId: string;
      nameAr: string;
      shopType: ShopType;
      buildingNameAr: string;
      position: THREE.Vector3;
      facingYaw: number;
    }> = [];

    for (const b of this.buildings) {
      if (b.stations && b.stations.length > 0) {
        for (const st of b.stations) {
          out.push({
            npcId: st.npcId,
            nameAr: st.npcNameAr,
            shopType: st.shopType,
            buildingNameAr: `${b.nameAr} · ${st.sectionTitleAr}`,
            position: st.npcPos.clone(),
            facingYaw: st.facingYaw,
          });
        }
        continue;
      }
      if (
        b.kind === 'home' ||
        b.kind === 'shadow_evolution' ||
        b.kind === 'war_commander' ||
        b.kind === 'city_management_office' ||
        !b.npcId ||
        !b.npcPos ||
        !b.npcNameAr
      ) {
        continue;
      }
      let yaw = 0;
      if (b.facing === 'N') yaw = Math.PI;
      else if (b.facing === 'E') yaw = Math.PI / 2;
      else if (b.facing === 'W') yaw = -Math.PI / 2;
      out.push({
        npcId: b.npcId,
        nameAr: b.npcNameAr,
        shopType: b.kind,
        buildingNameAr: b.nameAr,
        position: b.npcPos.clone(),
        facingYaw: yaw,
      });
    }
    return out;
  }

  public setLowPowerLights(lowPower: boolean): void {
    this.lowPowerLights = lowPower;
  }

  public update(
    delta: number,
    playerPos: THREE.Vector3,
    npcPositions: THREE.Vector3[],
    shopStates?: Record<string, { isOpen: boolean; activeVisitorsCount: number }>,
    timeOfDay: TimeOfDay = 'noon',
    cameraFrustum?: THREE.Frustum | null,
    distScale = 1.0,
  ): boolean {
    this.elapsedAcc += delta;
    if (this.evolutionGuardianFlashTimer > 0) {
      this.evolutionGuardianFlashTimer = Math.max(0, this.evolutionGuardianFlashTimer - delta);
    }

    const todBoost =
      timeOfDay === 'dusk' ? 1.48 : timeOfDay === 'golden' ? 1.24 : timeOfDay === 'dawn' ? 1.08 : 0.82;
    const lightPowerScale = this.lowPowerLights ? 0.65 : 1.0;

    this.npcDoorAccum += delta;
    const scanNpcs = this.npcDoorAccum >= 0.14;
    if (scanNpcs) {
      this.npcDoorAccum = 0;
    }

    const maxExtDistSq = (155 * distScale) * (155 * distScale);
    const maxIntDistSq = (34 * Math.max(0.75, distScale)) * (34 * Math.max(0.75, distScale));

    let anyOpenedNow = false;
    for (let i = 0; i < this.buildings.length; i++) {
      const b = this.buildings[i];
      if (b.manualDoorLockTimer > 0) {
        b.manualDoorLockTimer = Math.max(0, b.manualDoorLockTimer - delta);
      }

      const bdx = playerPos.x - b.cx;
      const bdz = playerPos.z - b.cz;
      const distCenterSq = bdx * bdx + bdz * bdz;
      const inDist = distCenterSq < maxExtDistSq;
      const inFrustum =
        !cameraFrustum || distCenterSq < 26 * 26 || cameraFrustum.intersectsSphere(b.boundingSphere);
      const extVis = inDist && inFrustum;
      if (b.group.visible !== extVis) {
        b.group.visible = extVis;
      }
      const intVis = extVis && distCenterSq < maxIntDistSq;
      if (b.interiorGroup.visible !== intVis) {
        b.interiorGroup.visible = intVis;
        for (let li = 0; li < b.interiorLights.length; li++) {
          b.interiorLights[li].visible = intVis;
        }
      }
      if (!extVis) {
        continue;
      }

      if (intVis) {
        if (b.kind === 'shadow_evolution') {
          if (this.evolutionAltarRing) {
            this.evolutionAltarRing.rotation.z += delta * 1.4;
            this.evolutionAltarRing.rotation.y += delta * 0.7;
          }
          if (this.evolutionGuardianGroup) {
            this.evolutionGuardianGroup.position.y = 0.18 + Math.sin(this.elapsedAcc * 1.9) * 0.04;
          }
          if (this.evolutionGuardianBarrierMat) {
            const pulse = 0.12 + 0.05 * Math.sin(this.elapsedAcc * 3.1);
            this.evolutionGuardianBarrierMat.opacity = Math.min(
              0.65,
              pulse + this.evolutionGuardianFlashTimer * 0.72,
            );
          }
        } else if (b.kind === 'war_commander' && this.commanderAltarRing) {
          this.commanderAltarRing.rotation.z -= delta * 1.2;
          this.commanderAltarRing.rotation.y += delta * 0.65;
        } else if (b.kind === 'hoodie' && this.shadowShopRing) {
          this.shadowShopRing.rotation.z += delta * 1.6;
          this.shadowShopRing.rotation.y -= delta * 0.85;
        }
      }

      let isShopOpen = true;
      if (shopStates) {
        if (b.id === 'bldg-hoodie') {
          isShopOpen = Boolean(
            shopStates['shop-souq-food']?.isOpen || shopStates['shop-souq-clothing']?.isOpen,
          );
        } else if (b.id === 'bldg-upgrade') {
          isShopOpen = Boolean(shopStates['shop-upgrade-workshop']?.isOpen ?? true);
        } else if (b.id === 'bldg-market') {
          isShopOpen = Boolean(shopStates['shop-khan-market']?.isOpen ?? true);
        }
      }

      if (b.statusSignMat && b.statusLastOpen !== isShopOpen) {
        b.statusLastOpen = isShopOpen;
        const nextTex = isShopOpen ? this.openStatusTex : this.closedStatusTex;
        b.statusSignMat.map = nextTex;
        b.statusSignMat.emissiveMap = nextTex;
        b.statusSignMat.emissive.setHex(isShopOpen ? 0x166534 : 0x7f1d1d);
        b.statusSignMat.emissiveIntensity = isShopOpen ? 0.55 : 0.24;
        b.statusSignMat.needsUpdate = true;
      }

      if (intVis) {
        const targetLightIntensity = (isShopOpen ? 1.45 * todBoost : 0.16) * lightPowerScale;
        for (let li = 0; li < b.interiorLights.length; li++) {
          const l = b.interiorLights[li];
          l.visible = true;
          if (Math.abs(l.intensity - targetLightIntensity) > 0.004) {
            l.intensity = THREE.MathUtils.damp(l.intensity, targetLightIntensity, 4.5, delta);
          }
        }

        const targetLampEmissive = isShopOpen ? 1.15 * todBoost : 0.12;
        for (let mi = 0; mi < b.lampShadeMats.length; mi++) {
          const lm = b.lampShadeMats[mi];
          if (Math.abs(lm.emissiveIntensity - targetLampEmissive) > 0.004) {
            lm.emissiveIntensity = THREE.MathUtils.damp(lm.emissiveIntensity, targetLampEmissive, 4.5, delta);
          }
        }
      }

      const targetWinEmissive = isShopOpen
        ? timeOfDay === 'dusk' || timeOfDay === 'golden'
          ? 0.86
          : 0.36
        : 0.03;
      const winHex = isShopOpen ? 0xffb85c : 0x1e293b;
      const winColorChanged = this.winOpenCache.get(b.id) !== isShopOpen;
      if (winColorChanged) {
        this.winOpenCache.set(b.id, isShopOpen);
      }
      for (let wi = 0; wi < b.windowMats.length; wi++) {
        const wm = b.windowMats[wi];
        if (winColorChanged) {
          wm.emissive.setHex(winHex);
        }
        if (Math.abs(wm.emissiveIntensity - targetWinEmissive) > 0.004) {
          wm.emissiveIntensity = THREE.MathUtils.damp(wm.emissiveIntensity, targetWinEmissive, 4.5, delta);
        }
      }

      const dpx = playerPos.x - b.doorPos.x;
      const dpz = playerPos.z - b.doorPos.z;
      let shouldOpen = b.doorLatchedOpen || dpx * dpx + dpz * dpz < 3.6 * 3.6;

      if (!shouldOpen && distCenterSq < 58 * 58) {
        if (scanNpcs) {
          let npcNear = false;
          for (let j = 0; j < npcPositions.length; j++) {
            const np = npcPositions[j];
            const ndx = np.x - b.doorPos.x;
            const ndz = np.z - b.doorPos.z;
            if (ndx * ndx + ndz * ndz < 3.35 * 3.35) {
              npcNear = true;
              break;
            }
          }
          this.npcNearDoorCache.set(b.id, npcNear);
          shouldOpen = npcNear;
        } else {
          shouldOpen = this.npcNearDoorCache.get(b.id) ?? false;
        }
      }

      const prev = b.doorOpenProgress;
      const target = shouldOpen ? 1 : 0;
      if (Math.abs(prev - target) > 0.001) {
        b.doorOpenProgress = THREE.MathUtils.damp(prev, target, 8, delta);
        if (Math.abs(b.doorOpenProgress - target) <= 0.001) {
          b.doorOpenProgress = target;
        }
        if (prev < 0.25 && b.doorOpenProgress >= 0.25) {
          anyOpenedNow = true;
        }
        // Swing inward cleanly (-95 deg) so it never blocks outside approach
        b.doorPivot.rotation.y = -b.doorOpenProgress * (Math.PI * 0.54);
      }
    }
    return anyOpenedNow;
  }

  public getInsideBuilding(playerPos: THREE.Vector3): InternalBuilding | null {
    for (let i = 0; i < this.buildings.length; i++) {
      const b = this.buildings[i];
      if (
        playerPos.x >= b.interiorMinX &&
        playerPos.x <= b.interiorMaxX &&
        playerPos.z >= b.interiorMinZ &&
        playerPos.z <= b.interiorMaxZ &&
        playerPos.y < b.floorY + b.wallH
      ) {
        return b;
      }
    }
    return null;
  }

  public getNearestPrompt(playerPos: THREE.Vector3): ActivePromptInfo | null {
    const inside = this.getInsideBuilding(playerPos);

    if (inside) {
      if (inside.kind === 'home') {
        if (inside.bedPos && Math.hypot(playerPos.x - inside.bedPos.x, playerPos.z - inside.bedPos.z) < 2.6) {
          return {
            id: `${inside.id}-bed`,
            kind: 'home_bed',
            labelAr: 'اضغط F · الراحة في السرير (استعادة الصحة)',
            sublabelAr: inside.nameAr,
            buildingId: inside.id,
          };
        }
        if (inside.storagePos && Math.hypot(playerPos.x - inside.storagePos.x, playerPos.z - inside.storagePos.z) < 2.6) {
          return {
            id: `${inside.id}-storage`,
            kind: 'home_storage',
            labelAr: 'اضغط F · فتح الخزانة الشخصية والحقيبة',
            sublabelAr: inside.nameAr,
            buildingId: inside.id,
          };
        }
      } else if (inside.kind === 'shadow_evolution') {
        const dAltar = inside.altarPos
          ? Math.hypot(playerPos.x - inside.altarPos.x, playerPos.z - inside.altarPos.z)
          : 99;
        const dGuardian = inside.guardianPos
          ? Math.hypot(playerPos.x - inside.guardianPos.x, playerPos.z - inside.guardianPos.z)
          : 99;
        if (dAltar < 4.2 || dGuardian < 4.0) {
          return {
            id: `${inside.id}-altar`,
            kind: 'shadow_evolution',
            labelAr: 'اضغط F · فتح مذبح تطوير ودمج الظلال',
            sublabelAr: 'أومبرا الخالد (حارس منيع) · شظايا الظلال',
            buildingId: inside.id,
          };
        }
      } else if (inside.kind === 'war_commander') {
        const dAltar = inside.altarPos
          ? Math.hypot(playerPos.x - inside.altarPos.x, playerPos.z - inside.altarPos.z)
          : 99;
        if (dAltar < 4.5) {
          return {
            id: `${inside.id}-commander-altar`,
            kind: 'war_commander',
            labelAr: 'اضغط F · فتح غرفة قيادة الجيش واستدعاء القائد',
            sublabelAr: 'الأوامر العسكرية · القائد الأسطوري · الإعمار',
            buildingId: inside.id,
          };
        }
      } else if (inside.kind === 'city_management_office') {
        const dDesk = inside.officePos
          ? Math.hypot(playerPos.x - inside.officePos.x, playerPos.z - inside.officePos.z)
          : 99;
        if (dDesk < 4.6) {
          return {
            id: `${inside.id}-dashboard`,
            kind: 'city_management_office',
            labelAr: 'اضغط F · فتح لوحة مكتب إدارة المدينة',
            sublabelAr: 'السكان والبيوت · الضرائب والأرباح · السجل المالي',
            buildingId: inside.id,
          };
        }
      } else if (inside.stations && inside.stations.length > 0) {
        let bestStation: InternalShopStation | null = null;
        let bestDist = 3.4;
        for (const st of inside.stations) {
          const dPrompt = Math.hypot(playerPos.x - st.promptPos.x, playerPos.z - st.promptPos.z);
          const dNpc = Math.hypot(playerPos.x - st.npcPos.x, playerPos.z - st.npcPos.z);
          const d = Math.min(dPrompt, dNpc);
          if (d < bestDist) {
            bestDist = d;
            bestStation = st;
          }
        }
        if (bestStation) {
          return {
            id: bestStation.id,
            kind: 'shop',
            labelAr: `اضغط F · فتح ${bestStation.sectionTitleAr} (${bestStation.npcNameAr})`,
            sublabelAr: inside.nameAr,
            shopType: bestStation.shopType,
            buildingId: inside.id,
            npcId: bestStation.npcId,
          };
        }
      } else if (inside.npcPos && inside.npcId) {
        const dNpc = Math.hypot(playerPos.x - inside.npcPos.x, playerPos.z - inside.npcPos.z);
        if (dNpc < 3.8) {
          return {
            id: `${inside.id}-shop`,
            kind: 'shop',
            labelAr: `اضغط F · التحدث مع ${inside.npcNameAr} وفتح المتجر`,
            sublabelAr: inside.nameAr,
            shopType: inside.kind,
            buildingId: inside.id,
            npcId: inside.npcId,
          };
        }
      }

      if (Math.hypot(playerPos.x - inside.doorPos.x, playerPos.z - inside.doorPos.z) < 2.7) {
        return {
          id: `${inside.id}-exit`,
          kind: 'door',
          labelAr: `اضغط F · الخروج من ${inside.nameAr}`,
          buildingId: inside.id,
        };
      }
      return null;
    }

    // Outside: check nearest doorway
    let best: InternalBuilding | null = null;
    let bestDist = 3.2;
    for (let i = 0; i < this.buildings.length; i++) {
      const b = this.buildings[i];
      const d = Math.hypot(playerPos.x - b.doorPos.x, playerPos.z - b.doorPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }

    if (best) {
      return {
        id: `${best.id}-enter`,
        kind: 'door',
        labelAr: `اضغط F · دخول ${best.nameAr}`,
        sublabelAr: best.subtitleAr,
        buildingId: best.id,
      };
    }

    return null;
  }

  public getBuildingById(id: string): InternalBuilding | null {
    return this.buildings.find((b) => b.id === id) ?? null;
  }

  public dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.texs.forEach((t) => t.dispose());
  }
}
