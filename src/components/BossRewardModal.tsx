import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Award, CheckCircle2, Coins, Sparkles, Trophy, XCircle } from 'lucide-react';
import { getItemImageUrl } from '../systems/itemThumbnails';
import { BossVictoryRewards } from '../types/game';
import { RAGNA_TOKEN_ID } from '../world/items';
import { createRagnaRig, createRagnaTokenMesh, createRagnaWeaponMesh } from '../world/ragnaModel';
import { RAGNA_SHADOW_ID } from '../world/shadows';

function isShadowRewardItem(itemId: string): boolean {
  return (
    itemId === 'gojo-shadow-m-rank' ||
    itemId === 'itachi-shadow-m-plus' ||
    itemId.startsWith('itachi-shadow-m-plus-') ||
    itemId === 'muzan-shadow-k-plus' ||
    itemId === 'ragna-shadow-m-plus' ||
    itemId === 'toji-shadow' ||
    itemId === 'sasuke-shadow-k-plus' ||
    itemId === 'k-plus-shadow' ||
    itemId === 'elemental-monster-shadow' ||
    itemId === 'astral-titan-shadow' ||
    itemId === 'darkness-king-shadow' ||
    itemId === 'varkon-shadow' ||
    itemId.startsWith('shadow-')
  );
}

interface RagnaReward3DPreviewProps {
  itemId: string;
  obtained: boolean;
  alt: string;
}

const RagnaReward3DPreview: React.FC<RagnaReward3DPreviewProps> = ({
  itemId,
  obtained,
  alt,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = 92;
    const height = 92;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);

    const keyLight = new THREE.DirectionalLight(0xffe4e6, 2.2);
    keyLight.position.set(2.5, 3.2, 3.6);
    scene.add(keyLight);

    const crimsonRim = new THREE.PointLight(0xf43f5e, 3.2, 12);
    crimsonRim.position.set(-2.2, 1.4, -1.8);
    scene.add(crimsonRim);

    const ambient = new THREE.AmbientLight(0xd4d4d8, 0.9);
    scene.add(ambient);

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const regMat = <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    };

    const pivot = new THREE.Group();
    scene.add(pivot);

    let disposeRig: (() => void) | null = null;

    if (itemId === RAGNA_SHADOW_ID) {
      const rig = createRagnaRig({ variant: 'shadow' });
      rig.setWeaponDrawn(true);
      rig.setOverdrive(1.1, 0);
      rig.root.scale.setScalar(0.64);
      rig.root.position.set(0, -1.05, 0);
      pivot.add(rig.root);
      disposeRig = () => rig.dispose();
      camera.position.set(0, 0.25, 3.4);
      camera.lookAt(0, -0.05, 0);
    } else if (itemId === RAGNA_TOKEN_ID) {
      const tokenMesh = createRagnaTokenMesh(regGeo, regMat);
      tokenMesh.scale.setScalar(1.15);
      pivot.add(tokenMesh);
      camera.position.set(0, 0.15, 2.45);
      camera.lookAt(0, 0, 0);
    } else {
      const { weapon } = createRagnaWeaponMesh(regGeo, regMat, 'boss');
      weapon.rotation.set(-Math.PI * 0.42, 0.2, Math.PI * 0.12);
      weapon.position.set(0, -0.58, 0);
      weapon.scale.setScalar(0.58);
      pivot.add(weapon);
      camera.position.set(0, 0.14, 2.5);
      camera.lookAt(0, 0.02, 0);
    }

    let rafId = 0;
    const start = performance.now();
    const renderFrame = (now: number) => {
      const t = (now - start) * 0.001;
      pivot.rotation.y = t * (obtained ? 1.15 : 0.45);
      pivot.position.y = Math.sin(t * 2.2) * 0.05;
      renderer?.render(scene, camera);
      rafId = window.requestAnimationFrame(renderFrame);
    };
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      disposeRig?.();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      renderer?.dispose();
      container.innerHTML = '';
    };
  }, [itemId, obtained]);

  if (webglFailed) {
    return (
      <img
        src={getItemImageUrl(itemId)}
        alt={alt}
        className="w-16 h-16 rounded-lg object-cover border border-[#f43f5e]/40 shrink-0 bg-[#0d1016]"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      aria-label={`${alt} (3D)`}
      className={`w-[92px] h-[92px] rounded-xl border shrink-0 overflow-hidden bg-gradient-to-b from-[#1f070f] via-[#100912] to-[#08090d] flex items-center justify-center ${
        obtained
          ? 'border-[#f43f5e]/75 shadow-[0_0_18px_rgba(244,63,94,0.38)]'
          : 'border-[#f5f0e8]/15 grayscale opacity-60'
      }`}
    />
  );
};

interface BossRewardModalProps {
  rewards: BossVictoryRewards;
  onOpenInventory: () => void;
  onClose: () => void;
}

export const BossRewardModal: React.FC<BossRewardModalProps> = ({
  rewards,
  onOpenInventory,
  onClose,
}) => {
  const isAstral = rewards.bossId === 'astral-titan';
  const isGojo = rewards.bossId === 'm-rank-gojo';
  const isItachi = rewards.bossId === 'itachi-boss';
  const isRagna = rewards.bossId === 'ragna-boss';
  const isToji = rewards.bossId === 'toji-boss';
  const isElemental = rewards.bossId === 'elemental-monster';
  const isMuzanGuard = rewards.bossId === 'muzan-guard';
  const isKPlusBoss = rewards.bossId === 'k-plus-boss';
  const isCitadelBoss50 = rewards.bossId === 'citadel-boss-50';
  const isCitadelFloorClear = rewards.bossId === 'citadel-floor-clear' || isCitadelBoss50;
  const isCrimsonElite = isRagna || isToji || isMuzanGuard || isKPlusBoss || isItachi;
  const isDarkness =
    !isCitadelFloorClear && !isAstral && !isGojo && !isCrimsonElite && !isElemental && (rewards.bossId === 'darkness-king' || rewards.accentTheme === 'purple');
  const isSasuke = rewards.bossId === 'sasuke-boss' || (!isCitadelFloorClear && !isGojo && !isCrimsonElite && !isElemental && rewards.accentTheme === 'crimson');

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-45 flex items-center justify-center p-4 bg-[#070b12]/90"
    >
      <div
        className={`w-full max-w-2xl bg-[#11151d] rounded-2xl shadow-2xl overflow-hidden flex flex-col border ${
          isCitadelBoss50
            ? 'border-[#14b8a6]/85 shadow-[0_0_45px_rgba(20,184,166,0.38)]'
            : isCitadelFloorClear
              ? 'border-[#2dd4bf]/75 shadow-[0_0_32px_rgba(45,212,191,0.25)]'
              : isGojo
                ? 'border-[#38bdf8]/80 shadow-[0_0_40px_rgba(56,189,248,0.35)]'
                : isCrimsonElite
                  ? 'border-[#f43f5e]/80 shadow-[0_0_40px_rgba(225,29,72,0.35)]'
                  : isAstral
                    ? 'border-[#f43f5e]/65'
                    : isSasuke
                      ? 'border-[#dc2626]/65'
                      : isDarkness
                        ? 'border-[#c026d3]/50'
                        : 'border-[#38d9ff]/40'
        }`}
      >
        {/* Header */}
        <div
          className={`px-6 py-5 border-b flex items-center justify-between gap-4 ${
            isCitadelBoss50
              ? 'bg-gradient-to-l from-[#042f2e] via-[#131836] to-[#0a0e17] border-[#14b8a6]/50'
              : isCitadelFloorClear
                ? 'bg-gradient-to-l from-[#042f2e] via-[#0f172a] to-[#090d16] border-[#2dd4bf]/40'
                : isGojo
                  ? 'bg-gradient-to-l from-[#0c2d48] via-[#13193b] to-[#0a0f1e] border-[#38bdf8]/45'
                  : isCrimsonElite
                    ? 'bg-gradient-to-l from-[#3d0611] via-[#1b080e] to-[#0d0e14] border-[#f43f5e]/45'
                    : isAstral
                      ? 'bg-gradient-to-l from-[#330827] via-[#1f0a35] to-[#110c19] border-[#c084fc]/40'
                      : isSasuke
                        ? 'bg-gradient-to-l from-[#2e0910] to-[#131018] border-[#dc2626]/35'
                        : isDarkness
                          ? 'bg-gradient-to-l from-[#240a2e] to-[#12101a] border-[#c026d3]/30'
                          : 'bg-gradient-to-l from-[#0f1d2e] to-[#12161f] border-[#38d9ff]/25'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${
                isCitadelFloorClear
                  ? 'bg-[#073634] border-[#2dd4bf]/85'
                  : isGojo
                    ? 'bg-[#0c2640] border-[#38bdf8]/85'
                    : isCrimsonElite
                      ? 'bg-[#3b0714] border-[#f43f5e]/85'
                      : isAstral
                        ? 'bg-[#2a0730] border-[#f43f5e]/75'
                        : isSasuke
                          ? 'bg-[#360b14] border-[#f87171]/60'
                          : isDarkness
                            ? 'bg-[#2e0c3a] border-[#e879f9]/60'
                            : 'bg-[#0e2a3b] border-[#38d9ff]/60'
              }`}
            >
              <Trophy
                className={`w-6 h-6 ${
                  isCitadelFloorClear
                    ? 'text-[#5eead4]'
                    : isGojo
                      ? 'text-[#38bdf8]'
                      : isCrimsonElite
                        ? 'text-[#fb7185]'
                        : isAstral
                          ? 'text-[#fb7185]'
                          : isSasuke
                            ? 'text-[#f87171]'
                            : isDarkness
                              ? 'text-[#e879f9]'
                              : 'text-[#38d9ff]'
                }`}
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <span
                className={`text-xs font-bold ${
                  isCitadelFloorClear
                    ? 'text-[#5eead4]'
                    : isGojo
                      ? 'text-[#7dd3fc]'
                      : isCrimsonElite
                        ? 'text-[#fda4af]'
                        : isAstral
                          ? 'text-[#f5d0fe]'
                          : isSasuke
                            ? 'text-[#fca5a5]'
                            : isDarkness
                              ? 'text-[#e879f9]'
                              : 'text-[#38d9ff]'
                }`}
              >
                {isCitadelBoss50
                  ? `قمة طوابق الكسوف · زعيم الطابق ${rewards.floorNumber ?? 50} (رتبة N)`
                  : isCitadelFloorClear
                    ? `طوابق الكسوف بقلعة KIRO · طابق ${rewards.floorNumber ?? 41}`
                    : isGojo
                      ? 'انتصار أسطوري في ساحة M-RANK GOJO'
                      : isItachi
                        ? 'انتصار في بوابة السوسانو القرمزي · M+ ITACHI'
                        : isToji
                          ? 'حدث لمرة واحدة · إيقاف غزو TOJI INVASION نهائياً'
                          : isMuzanGuard
                            ? 'انتصار على حارس النفق · رتبة S-RANK (ظل K+ وMUZAN TOKEN مضمونان)'
                            : isKPlusBoss
                              ? 'انتصار في بوابة K+ المنفصلة · رتبة K+'
                              : rewards.isFirstClear
                                ? 'أول انتصار أسطوري!'
                                : isRagna
                                  ? 'انتصار في عرين راغنا السري · عرض غنائم ثلاثي الأبعاد'
                                  : isElemental
                                    ? 'انتصار في ساحة وحش العناصر الأربعة · ELEMENTAL MONSTER'
                                    : isAstral
                                      ? 'انتصار في البُعد النجمي'
                                      : isSasuke
                                        ? 'انتصار في ساحة ساسكي'
                                        : 'انتصار متكرر في الدهليز'}
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#f5f0e8]">
                {rewards.titleAr
                  ? rewards.titleAr
                  : isGojo
                    ? 'هزيمة الزعيم M-RANK GOJO · ساتورو غوجو'
                    : isItachi
                      ? 'هزيمة إيتاتشي أوتشيها · السوسانو القرمزي (M+)'
                      : isToji
                      ? 'هزيمة TOJI — إيقاف الغزو الأسطوري!'
                      : isRagna
                        ? 'هزيمة الزعيم راغنا · RAGNA'
                        : isElemental
                          ? 'هزيمة وحش العناصر الأربعة · ELEMENTAL MONSTER'
                          : isKPlusBoss
                            ? 'هزيمة سيد بوابة K+ · الإمبراطور القرمزي'
                            : isMuzanGuard
                              ? 'هزيمة حارس النفق S-RANK · موزان'
                              : isAstral
                                ? 'هزيمة العملاق النجمي · ASTRAL TITAN'
                                : isDarkness
                                  ? 'هزيمة ملك الظلام · THE DARKNESS KING'
                                  : 'هزيمة العملاق المؤسس والعملاق المهاجم · THE FOUNDING TITAN'}
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-5 max-h-[75vh] overflow-y-auto">
          {/* Coins, XP & Shadow Shards Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-[#171c26] border border-[#d4a359]/35 flex flex-col gap-1">
              <span className="text-xs text-[#b8ae9e]">
                {isMuzanGuard && rewards.totalCoinsEarned === 0 ? 'مكافأة العملات (تعزيز)' : 'العملات المكتسبة'}
              </span>
              <div className="flex items-center gap-2 font-mono-tabular text-2xl font-extrabold text-[#e8be74]">
                <Coins className="w-5 h-5" />
                <span>
                  {isMuzanGuard && rewards.totalCoinsEarned === 0
                    ? '×2 Coins (10د)'
                    : `+${rewards.totalCoinsEarned.toLocaleString('en-US')} د.س`}
                </span>
              </div>
              {isMuzanGuard && rewards.totalCoinsEarned === 0 && (
                <span className="text-[11px] font-bold text-[#fde68a]">
                  في المخزون · فعّله وقت ما تريد
                </span>
              )}
              {rewards.bonusCoins10kWon && (
                <span className="text-xs font-bold text-[#6bd498]">
                  +10,000 د.س مكافأة حظ إضافية (40%)!
                </span>
              )}
              {rewards.bonusCoins50kWon && (
                <span className="text-xs font-extrabold text-[#fbbf24]">
                  +50,000 د.س الجائزة الأسطورية الكبرى (1%)!
                </span>
              )}
              {!rewards.bonusCoins10kWon &&
                !rewards.bonusCoins50kWon &&
                rewards.bonusCoinsWon &&
                rewards.bonusCoinsAmount > 0 && (
                  <span className="text-xs font-bold text-[#6bd498]">
                    شامل مكافأة الحظ الكبرى (+{rewards.bonusCoinsAmount.toLocaleString('en-US')} د.س)!
                  </span>
                )}
            </div>

            <div className="p-4 rounded-xl bg-[#171c26] border border-[#a855f7]/50 flex flex-col gap-1">
              <span className="text-xs text-[#d8b4fe]">شظايا الظلال</span>
              <div className="flex items-center gap-2 font-mono-tabular text-2xl font-extrabold text-[#e9d5ff]">
                <img
                  src={getItemImageUrl('shadow-shard')}
                  alt="شظايا الظلال"
                  className="w-6 h-6 rounded object-cover"
                />
                <span>+{rewards.shadowShardsEarned}</span>
              </div>
              <span className="text-[11px] text-[#c4b5fd]">
                تُستخدم لترقية ودمج الظلال
              </span>
            </div>

            <div
              className={`p-4 rounded-xl bg-[#171c26] border flex flex-col gap-1 ${
                isGojo
                  ? 'border-[#38bdf8]/60'
                  : isRagna
                    ? 'border-[#f43f5e]/55'
                    : isAstral
                      ? 'border-[#f43f5e]/45'
                      : isSasuke
                        ? 'border-[#dc2626]/40'
                        : isDarkness
                          ? 'border-[#e879f9]/35'
                          : 'border-[#38d9ff]/35'
              }`}
            >
              <span className="text-xs text-[#b8ae9e]">نقاط الخبرة (XP)</span>
              <div
                className={`flex items-center gap-2 font-mono-tabular text-2xl font-extrabold ${
                  isGojo
                    ? 'text-[#7dd3fc]'
                    : isRagna
                      ? 'text-[#fda4af]'
                      : isAstral
                        ? 'text-[#f5d0fe]'
                        : isSasuke
                          ? 'text-[#fca5a5]'
                          : isDarkness
                            ? 'text-[#f0abfc]'
                            : 'text-[#6ae4ff]'
                }`}
              >
                <Sparkles className="w-5 h-5" />
                <span>+{rewards.xpEarned.toLocaleString('en-US')} XP</span>
              </div>
              {rewards.leveledUp ? (
                <span className="text-xs font-bold text-[#6bd498] flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  ترقية! وصلت إلى المستوى {rewards.newLevel}
                </span>
              ) : (
                <span className="text-xs text-[#9e9484]">
                  المستوى الحالي: {rewards.newLevel}
                </span>
              )}
            </div>
          </div>

          {/* Boss Drops (100% Boss Gate Sword + Special Loot) */}
          {rewards.dropEntries.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-bold text-[#d5ccbe]">
                {isCitadelBoss50
                  ? 'غنائم زعيم الطابق 50 (صندوق الكسوف الأبدي · سيف حاكم الكسوف N · استخراج ظل بضرر 10,000,000 عبر F)'
                  : isCitadelFloorClear
                    ? `مكافآت إتمام الطابق ${rewards.floorNumber ?? ''} في قلعة KIRO (صناديق وخامات وفرصة سلاح نادر)`
                    : isGojo
                      ? 'مكافآت هزيمة غوجو M+: 1,000,000 عملة · لباس غوجو (مضمون +20,000 صحة) · سيف غوجو M+ (50%)'
                      : isItachi
                        ? 'غنائم بوابة إيتاتشي (سيف توتسوكا 20% · ظل إيتاتشي M+ مضمون 100% عبر EXTRACT)'
                        : isToji
                          ? 'المكافآت المضمونة 100% (مرة واحدة فقط — تم الحفظ الدائم)'
                          : isMuzanGuard
                            ? 'غنائم هزيمة موزان — أُضيفت مباشرة إلى المخزون وجيش الظلال'
                            : isKPlusBoss
                              ? 'غنائم بوابة K+ المنفصلة'
                              : isRagna
                                ? 'غنائم عرين راغنا السري ثلاثية الأبعاد (تُضاف تلقائياً دون تكرار · مجانية وقابلة للتطوير)'
                                : isElemental
                                  ? 'غنائم ساحة وحش العناصر (سيف العناصر الأربعة 5% · تكلفة الدمـج 800,000 د.س)'
                                  : isSasuke
                                    ? 'غنائم ساحة ساسكي (سيف ساسكي 10% · سيف ساسكي المطور 3% · عيون الشارينغان 15%)'
                                    : rewards.isFirstClear
                                      ? 'غنائم الانتصار الأول والمضمونة'
                                      : 'غنائم بوابة الزعيم'}
              </span>
              <div className="grid grid-cols-1 gap-2.5">
                {rewards.dropEntries.map((drop, idx) => (
                  <div
                    key={`${drop.item.id}-${idx}`}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      drop.obtained
                        ? isCitadelFloorClear
                          ? 'bg-gradient-to-l from-[#062d2b] to-[#111926] border-[#2dd4bf]/70'
                          : isGojo
                            ? 'bg-gradient-to-l from-[#0b2742] to-[#131933] border-[#38bdf8]/70'
                            : isCrimsonElite
                              ? 'bg-gradient-to-l from-[#2b0913] to-[#15131c] border-[#f43f5e]/70'
                              : isSasuke
                                ? 'bg-[#281016] border-[#f87171]/60'
                                : isDarkness
                                  ? 'bg-[#21112b] border-[#e879f9]/55'
                                  : 'bg-[#13222e] border-[#38d9ff]/55'
                        : 'bg-[#16181f] border-[#f5f0e8]/10 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isRagna ? (
                        <RagnaReward3DPreview
                          itemId={drop.item.id}
                          obtained={drop.obtained}
                          alt={drop.item.nameAr}
                        />
                      ) : (
                        <img
                          src={getItemImageUrl(drop.item.id)}
                          alt={drop.item.nameAr}
                          className="w-14 h-14 rounded-lg object-cover border border-[#f5f0e8]/20 shrink-0 bg-[#0d1016]"
                        />
                      )}
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[11px] font-bold ${
                              isGojo
                                ? 'text-[#7dd3fc]'
                                : isCrimsonElite
                                  ? 'text-[#fda4af]'
                                  : isSasuke
                                    ? 'text-[#fca5a5]'
                                    : isDarkness
                                      ? 'text-[#f0abfc]'
                                      : 'text-[#3de8ff]'
                            }`}
                          >
                            {drop.item.rarityAr}
                          </span>
                          <span className="text-[11px] text-[#9e9484]">
                            · {drop.chanceLabelAr}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-[#f5f0e8] truncate">
                          {drop.item.nameAr}
                        </span>
                        {(isCrimsonElite || isGojo) && (
                          <span className="text-[11px] text-[#cbd5e1] line-clamp-2">
                            {drop.item.descriptionAr}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {drop.obtained ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#163a2a] border border-[#6bd498]/40 text-xs font-bold text-[#6bd498]">
                          <CheckCircle2 className="w-4 h-4" />
                          تمت الإضافة
                        </span>
                      ) : isShadowRewardItem(drop.item.id) ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#111c3a] border border-[#38bdf8]/55 text-xs font-bold text-[#7dd3fc]">
                          <Sparkles className="w-4 h-4" />
                          متاح عبر EXTRACT (100%)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#232022] border border-[#f5f0e8]/12 text-xs font-medium text-[#9e9484]">
                          <XCircle className="w-4 h-4" />
                          لم تسقط هذه المرة
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {rewards.footerSummaryAr && (
                <div className="p-3 rounded-xl bg-[#161a22] border border-[#f5f0e8]/10 text-xs text-[#cbd5e1] leading-relaxed">
                  {rewards.footerSummaryAr}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#161a22] border border-[#f5f0e8]/10 text-xs text-[#b8ae9e] leading-relaxed">
              {rewards.footerSummaryAr
                ? rewards.footerSummaryAr
                : isAstral
                  ? 'تم القضاء على العملاق النجمي (ASTRAL TITAN) وحفظ المكافآت لمرة واحدة! اقترب من هالته النجمية واضغط F لاستخراج ظله بنسبة نجاح مضمونة 100%.'
                  : isDarkness
                    ? 'تم القضاء على ملك الظلام بنجاح! اقترب من هالته الأرجوانية لاستخراج ظله (محاولة واحدة)، أو غادر عبر البوابة الأرجوانية للعودة إلى مدينة كيرو.'
                    : 'تم إكمال تحدي العملاق المهاجم والعملاق المؤسس واستخراج ظله وهزيمة عمالقة السقف بنجاح! بوابة الخروج الشمالية مفتوحة للعودة إلى مدينة كيرو.'}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#0d1017] border-t border-[#f5f0e8]/10 flex flex-wrap items-center justify-end gap-3">
          {rewards.dropEntries.some((d) => d.obtained) && (
            <button
              onClick={onOpenInventory}
              className={`px-5 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isGojo
                  ? 'bg-[#0e2a47] hover:bg-[#143a63] border-[#38bdf8]/65 text-[#e0f2fe]'
                  : isCrimsonElite
                    ? 'bg-[#3b0b18] hover:bg-[#521022] border-[#f43f5e]/65 text-[#ffe4e6]'
                    : isSasuke
                      ? 'bg-[#361119] hover:bg-[#4c1622] border-[#f87171]/55 text-[#fecaca]'
                      : isDarkness
                        ? 'bg-[#2a1438] hover:bg-[#3a1c4d] border-[#e879f9]/55 text-[#f5d0fe]'
                        : 'bg-[#1c2f3f] hover:bg-[#243d52] border-[#38d9ff]/55 text-[#7ef3ff]'
              }`}
            >
              فتح الحقيبة وتجهيز الغنائم
            </button>
          )}
          <button
            onClick={onClose}
            className={`px-6 py-2.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
              isCitadelFloorClear
                ? 'bg-gradient-to-l from-[#0d9488] to-[#0284c7] hover:from-[#14b8a6] hover:to-[#38bdf8] text-white'
                : isGojo
                  ? 'bg-gradient-to-l from-[#0284c7] to-[#4f46e5] hover:from-[#38bdf8] hover:to-[#6366f1] text-white'
                  : isCrimsonElite
                    ? 'bg-gradient-to-l from-[#e11d48] to-[#991b1b] hover:from-[#f43f5e] hover:to-[#dc2626] text-white'
                    : isAstral
                      ? 'bg-gradient-to-l from-[#e11d48] to-[#9333ea] hover:from-[#f43f5e] hover:to-[#a855f7] text-white'
                      : isSasuke
                        ? 'bg-[#dc2626] hover:bg-[#ef4444] text-white'
                        : isDarkness
                          ? 'bg-[#d946ef] hover:bg-[#e879f9] text-[#17061d]'
                          : 'bg-[#38d9ff] hover:bg-[#5ce2ff] text-[#08131d]'
            }`}
          >
            {isCitadelBoss50
              ? 'متابعة داخل قلعة KIRO · استخرج الظل (F)'
              : isCitadelFloorClear
                ? 'متابعة داخل قلعة KIRO'
                : isGojo
                  ? 'العودة إلى ساحة غوجو · يعاد إحياؤه تلقائياً'
                  : isItachi
                    ? 'متابعة · استخرج ظل إيتاتشي M+ أو واجهه مجدداً خلال 10ث'
                    : isToji
                      ? 'متابعة · إصلاح الأضرار عبر BUILD & REPAIR'
                      : isMuzanGuard
                        ? 'متابعة · الباب الضخم مفتوح نحو بوابة K+'
                        : isKPlusBoss
                          ? 'متابعة · بوابة K+ جاهزة للمواجهة مجدداً'
                          : isRagna
                            ? 'متابعة · راغنا جاهز للمواجهة مجدداً'
                            : isElemental
                              ? 'العودة إلى ساحة وحش العناصر · يعاد ظهوره تلقائياً'
                              : isAstral
                                ? 'متابعة · استخرج الظل (مضمون 100%)'
                                : isSasuke
                                  ? 'العودة إلى ساحة ساسكي · واصل القتال'
                                  : isDarkness
                                    ? 'متابعة · استخرج الظل أو غادر الساحة'
                                    : 'متابعة · استخدم بوابة الخروج'}
          </button>
        </div>
      </div>
    </div>
  );
};
