import React, { useRef, useState } from 'react';
import { Coins, Compass, Eye, Ghost, PackageOpen, Shield, Sparkles, Sword, Wind, Zap } from 'lucide-react';
import { HudSnapshot } from '../types/game';

interface MobileControlsProps {
  hud: HudSnapshot;
  onMove: (x: number, y: number) => void;
  onSprint: (sprinting: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onAttack: () => void;
  onSpecial: () => void;
  onGuardianCombo: () => void;
  onPlayerInfinity?: () => void;
  onDodge: () => void;
  onJump: () => void;
  onInteract: () => void;
  onExtractShadow: () => void;
  onOpenShadows: () => void;
  onQuickSummonShadow: () => void;
  onOpenCityConquestCommand?: () => void;
  onOpenCityConquestEconomy?: () => void;
}

const MobileControlsInner: React.FC<MobileControlsProps> = ({
  hud,
  onMove,
  onSprint,
  onLookDelta,
  onAttack,
  onSpecial,
  onGuardianCombo,
  onPlayerInfinity,
  onDodge,
  onJump,
  onInteract,
  onExtractShadow,
  onOpenShadows,
  onQuickSummonShadow,
  onOpenCityConquestCommand,
  onOpenCityConquestEconomy,
}) => {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);
  const joyCenter = useRef({ x: 0, y: 0 });

  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });

  const maxRadius = 32;

  const safeCapturePointer = (el: HTMLDivElement, pointerId: number) => {
    try {
      el.setPointerCapture?.(pointerId);
    } catch {
      // Ignore InvalidStateError when pointer is synthetic or no longer active
    }
  };

  const safeReleasePointer = (el: HTMLDivElement, pointerId: number) => {
    try {
      if (el.hasPointerCapture?.(pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore release errors for already-detached pointers
    }
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerId.current !== null) return;
    joyPointerId.current = e.pointerId;
    safeCapturePointer(e.currentTarget, e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenter.current = {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
    updateJoystick(e.clientX, e.clientY);
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    let dx = clientX - joyCenter.current.x;
    let dy = clientY - joyCenter.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    const normX = dx / maxRadius;
    const normY = -dy / maxRadius; // Up on screen = forward (+1)
    onMove(normX, normY);
    onSprint(dist > maxRadius * 0.86);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    safeReleasePointer(e.currentTarget, e.pointerId);
    joyPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
    onSprint(false);
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    lookPointerId.current = e.pointerId;
    safeCapturePointer(e.currentTarget, e.pointerId);
    lookLast.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
    onLookDelta(dx, dy);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    safeReleasePointer(e.currentTarget, e.pointerId);
    lookPointerId.current = null;
  };

  const hasSword = Boolean(hud.equipped.swordId);
  const nearShadow = Boolean(hud.nearShadowRemnant);
  const canInteract =
    nearShadow ||
    (hud.nearStarterChest && !hud.starterChestClaimed) ||
    (hud.nearArsenalChest && !hud.arsenalChestClaimed) ||
    (hud.nearPreBossChest && !hud.preBossChestClaimed) ||
    Boolean(hud.activePrompt);
  const interactLabel = nearShadow
    ? hud.nearShadowRemnant?.isBossShadow &&
      (hud.boss?.awaitingFoundingExtraction || hud.boss?.awaitingAstralExtraction)
      ? 'أَنهَض'
      : 'استخراج'
    : hud.nearPreBossChest && !hud.preBossChestClaimed
      ? 'هدية الزعيم'
      : hud.activePrompt?.kind === 'shop'
        ? 'المتجر'
        : hud.activePrompt?.kind === 'npc'
          ? 'تحدث'
          : hud.activePrompt?.kind === 'door'
            ? 'الباب'
            : hud.activePrompt?.kind === 'arena_enter'
              ? 'الدهليز'
              : hud.activePrompt?.kind === 'second_arena_enter'
                ? 'الزعيم ٢'
                : hud.activePrompt?.kind === 'astral_arena_enter'
                  ? 'دخول البوابة'
                  : hud.activePrompt?.kind === 'itachi_arena_enter'
                    ? 'بوابة إيتاتشي'
                    : hud.activePrompt?.kind === 'ragna_arena_enter'
                    ? 'عرين راغنا'
                    : hud.activePrompt?.kind === 'muzan_tunnel_enter'
                      ? 'النفق السري'
                      : hud.activePrompt?.kind === 'k_plus_gate_enter'
                        ? 'بوابة K+'
                        : hud.activePrompt?.kind === 'k_plus_gate_sealed'
                          ? 'باب مختوم'
                          : hud.activePrompt?.kind === 'random_gate_enter'
                            ? 'دخول البوابة'
                            : hud.activePrompt?.kind === 'city_conquest_enter'
                              ? 'دخول الغزو'
                              : hud.activePrompt?.kind === 'city_conquest_exit'
                                ? 'KIRO CITY'
                                : hud.activePrompt?.kind === 'city_conquest_throne'
                                  ? 'العرش والقيادة'
                                  : hud.activePrompt?.kind === 'city_conquest_command_table'
                                    ? 'خريطة القيادة'
                                    : hud.activePrompt?.kind === 'city_conquest_treasury'
                                      ? 'خزينة القصر'
                                      : hud.activePrompt?.kind === 'city_conquest_admin_shop'
                                        ? 'متجر المدينة'
                                        : hud.activePrompt?.kind === 'city_conquest_royal_bed'
                                          ? 'استراحة 100%'
                                          : hud.activePrompt?.kind === 'citadel_elevator'
                                            ? 'المصعد'
                                            : hud.activePrompt?.kind === 'citadel_locked_gate'
                                              ? 'بوابة K+'
                                              : hud.activePrompt?.kind === 'citadel_secret_chest'
                                                ? 'صندوق سري'
                                                : hud.activePrompt?.kind === 'citadel_secret_wall'
                                                  ? 'حطم الجدار'
                                                  : hud.activePrompt?.kind === 'citadel_secret_puzzle'
                                                    ? 'لغز الغرفة'
                                                    : hud.activePrompt?.kind === 'arena_exit' ||
                                                        hud.activePrompt?.kind === 'second_arena_exit' ||
                                                        hud.activePrompt?.kind === 'astral_arena_exit' ||
                                                        hud.activePrompt?.kind === 'itachi_arena_exit' ||
                                                        hud.activePrompt?.kind === 'ragna_arena_exit' ||
                                                        hud.activePrompt?.kind === 'muzan_tunnel_exit' ||
                                                        hud.activePrompt?.kind === 'k_plus_gate_exit' ||
                                                        hud.activePrompt?.kind === 'random_gate_exit'
                                                      ? 'خروج'
                                                      : 'تفاعل';
  const cdReady = hud.abilityCooldownRemaining <= 0.05;
  const hoodieAbilityActive = hud.isGuardianAnimeComboActive || hud.isGuardianThunderActive;
  const guardianComboReady =
    hud.isGuardianHoodieEquipped &&
    !hoodieAbilityActive &&
    hud.hoodieAbilityCooldownRemaining <= 0.05;
  const isRagnaGatePrompt =
    hud.activePrompt?.kind === 'itachi_arena_enter' ||
    hud.activePrompt?.kind === 'itachi_arena_exit' ||
    hud.activePrompt?.kind === 'ragna_arena_enter' ||
    hud.activePrompt?.kind === 'ragna_arena_exit' ||
    hud.activePrompt?.kind === 'muzan_tunnel_enter' ||
    hud.activePrompt?.kind === 'muzan_tunnel_exit' ||
    hud.activePrompt?.kind === 'k_plus_gate_enter' ||
    hud.activePrompt?.kind === 'k_plus_gate_exit' ||
    hud.activePrompt?.kind === 'k_plus_gate_sealed';
  const isAstralGatePrompt =
    hud.activePrompt?.kind === 'astral_arena_enter' ||
    hud.activePrompt?.kind === 'astral_arena_exit';
  const isSecondGatePrompt =
    hud.activePrompt?.kind === 'second_arena_enter' ||
    hud.activePrompt?.kind === 'second_arena_exit';
  const isRandomGatePrompt =
    hud.activePrompt?.kind === 'random_gate_enter' ||
    hud.activePrompt?.kind === 'random_gate_exit';

  return (
    <div dir="ltr" className="fixed inset-0 z-15 pointer-events-none select-none">
      {/* Right-half touch drag area for camera rotation */}
      <div
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
        onLostPointerCapture={handleLookUp}
        className="pointer-events-auto absolute top-14 right-0 bottom-0 left-1/2 touch-none"
      />

      {/* Left Virtual Movement Joystick (compact, edge-aligned) */}
      <div className="pointer-events-auto absolute bottom-3 left-3 flex items-center justify-center">
        <div
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          onLostPointerCapture={handleJoyUp}
          className="relative w-[84px] h-[84px] rounded-full bg-[#090512]/70 border border-[#a855f7]/35 flex items-center justify-center touch-none"
        >
          <div className="w-9 h-9 rounded-full border border-[#a855f7]/20" />
          <div
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
            className="absolute w-9 h-9 rounded-full bg-[#8b5cf6]/90 border border-[#f4f1fb]/70 shadow-[0_0_12px_rgba(139,92,246,0.45)]"
          />
        </div>
      </div>

      {/* Right Action Buttons Cluster (compact, close to edge) */}
      <div className="pointer-events-auto absolute bottom-3 right-3 flex flex-col items-end gap-1.5">
        {hud.nearShadowRemnant && (
          <button
            type="button"
            data-testid="mobile-extract-shadow-btn"
            onClick={onExtractShadow}
            className="px-3 py-1.5 rounded-md bg-gradient-to-l from-[#6d28d9] to-[#a21caf] border border-[#e879f9]/85 text-white font-extrabold text-[10.5px] flex items-center gap-1 shadow-[0_0_16px_rgba(168,85,247,0.5)] active:scale-95 transition-transform"
          >
            <Ghost className="w-3.5 h-3.5" />
            <span>استخراج الظل ({hud.nearShadowRemnant.rankAr})</span>
          </button>
        )}

        {canInteract && !nearShadow && (
          <button
            onClick={onInteract}
            className={`px-2.5 py-1 rounded-md font-bold text-[10px] flex items-center gap-1 shadow-md active:scale-95 transition-transform ${
              isRagnaGatePrompt
                ? 'bg-[#2b0610] text-[#ffe4e6] border border-[#f43f5e]/90'
                : isAstralGatePrompt
                  ? 'bg-[#1c052b] text-[#fecdd3] border border-[#f43f5e]/85'
                  : isSecondGatePrompt
                    ? 'bg-[#3b0b3f] text-[#f3d4ff] border border-[#d946ef]/75'
                    : isRandomGatePrompt
                      ? 'bg-[#0b2529] text-[#cffafe] border border-[#22d3ee]/75'
                      : hud.activePrompt?.kind?.startsWith('citadel_')
                        ? 'bg-[#240e3d] text-[#f5d0fe] border border-[#c084fc]/85'
                        : 'bg-[#d4a359] text-[#14110d]'
            }`}
          >
            <PackageOpen className="w-3 h-3" />
            <span>{interactLabel}</span>
          </button>
        )}

        <div className="flex items-end gap-1.5">
          {hud.inCityConquest && (onOpenCityConquestCommand || onOpenCityConquestEconomy) && (
            <div className="flex flex-col gap-1.5 items-center">
              {onOpenCityConquestCommand && (
                <button
                  onClick={onOpenCityConquestCommand}
                  aria-label="خريطة القيادة"
                  className="w-11 h-11 rounded-full bg-[#241a0b]/90 active:bg-[#382811] border border-[#fbbf24]/65 text-[#fef3c7] flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform"
                >
                  <Compass className="w-3.5 h-3.5 text-[#fbbf24]" />
                  <span className="text-[7px] font-bold leading-none mt-0.5">القيادة</span>
                </button>
              )}
              {onOpenCityConquestEconomy && (
                <button
                  onClick={onOpenCityConquestEconomy}
                  aria-label="اقتصاد القصر"
                  className="w-11 h-11 rounded-full bg-[#102418]/90 active:bg-[#173623] border border-[#4ade80]/60 text-[#dcfce7] flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform"
                >
                  <Coins className="w-3.5 h-3.5 text-[#4ade80]" />
                  <span className="text-[7px] font-bold leading-none mt-0.5">الاقتصاد</span>
                </button>
              )}
            </div>
          )}

          {/* Shadow Controls Column */}
          <div className="flex flex-col gap-1.5 items-center">
            <button
              onClick={onOpenShadows}
              aria-label="الظلال"
              className="w-10 h-10 rounded-full bg-[#0e071c]/88 active:bg-[#1e103b] border border-[#8b5cf6]/60 text-[#ede9fe] flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform"
            >
              <Ghost className="w-3.5 h-3.5 text-[#c084fc]" />
              <span className="text-[8px] font-bold leading-none mt-0.5">الظلال</span>
            </button>

            <button
              onClick={onQuickSummonShadow}
              aria-label={hud.summonedShadowIds.length > 0 ? 'إخفاء كل الظلال' : 'استدعاء كل الظلال'}
              className={`w-10 h-10 rounded-full border flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform ${
                hud.summonedShadowIds.length > 0
                  ? 'bg-[#2a174a]/90 border-[#c084fc] text-[#f3e8ff]'
                  : 'bg-[#0f1f3d]/85 border-[#38bdf8]/55 text-[#bae6fd]'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span className="text-[7px] font-bold leading-none mt-0.5">
                {hud.summonedShadowIds.length > 0 ? 'إخفاء الكل' : 'استدعاء الكل'}
              </span>
            </button>
          </div>

          {/* Secondary Column: Dodge + Jump */}
          <div className="flex flex-col gap-1.5 items-center">
            <button
              onClick={onDodge}
              aria-label="مراوغة"
              className="w-10 h-10 rounded-full bg-[#161310]/82 active:bg-[#2a241e] border border-[#f5f0e8]/22 text-[#f5f0e8] flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform"
            >
              <Wind className="w-3.5 h-3.5 text-[#9cd2df]" />
              <span className="text-[8px] font-semibold leading-none mt-0.5">مراوغة</span>
            </button>

            <button
              onClick={onJump}
              aria-label="قفز"
              className="w-10 h-10 rounded-full bg-[#161310]/82 active:bg-[#2a241e] border border-[#f5f0e8]/22 text-[#f5f0e8] flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform"
            >
              <Shield className="w-3.5 h-3.5 text-[#d4a359]" />
              <span className="text-[8px] font-semibold leading-none mt-0.5">قفز</span>
            </button>
          </div>

          {/* Primary Combat Column: Player Infinity + Guardian Combo + Special Ability + Attack */}
          <div className="flex flex-col gap-1.5 items-center">
            {hud.playerInfinity?.unlocked && (() => {
              const inf = hud.playerInfinity;
              const infActive = inf.activeRemainingSec > 0.05;
              const infReady = !infActive && inf.cooldownRemainingSec <= 0.05;
              return (
                <button
                  onClick={onPlayerInfinity}
                  disabled={!infReady}
                  aria-label="قدرة INFINITY"
                  className={`w-11 h-11 rounded-full border flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform font-mono-tabular ${
                    infActive
                      ? 'bg-[#0c4a6e]/95 border-[#38bdf8] text-[#e0f2fe] shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                      : infReady
                        ? 'bg-[#0b1f3a]/92 border-[#38bdf8] text-[#bae6fd]'
                        : 'bg-[#12161f]/75 border-[#38bdf8]/25 text-[#6d7a88]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span className="text-[7px] font-bold leading-none mt-0.5">
                    {infActive
                      ? `${Math.ceil(inf.activeRemainingSec)}ث`
                      : infReady
                        ? 'INFINITY'
                        : `${Math.ceil(inf.cooldownRemainingSec)}ث`}
                  </span>
                </button>
              );
            })()}

            {hud.isGuardianHoodieEquipped && (
              <button
                onClick={onGuardianCombo}
                disabled={!guardianComboReady}
                aria-label="كومبو الحارس"
                className={`w-11 h-11 rounded-full border flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform font-mono-tabular ${
                  guardianComboReady
                    ? 'bg-[#0b2f45]/92 border-[#38d9ff] text-[#8ef6ff]'
                    : 'bg-[#12161f]/75 border-[#38d9ff]/25 text-[#6d7a88]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#38d9ff]" />
                <span className="text-[8px] font-bold leading-none mt-0.5">
                  {hoodieAbilityActive
                    ? 'نشط'
                    : guardianComboReady
                      ? 'كومبو'
                      : `${hud.hoodieAbilityCooldownRemaining}ث`}
                </span>
              </button>
            )}

            {hasSword && hud.activeAbility && (
              <button
                onClick={onSpecial}
                disabled={!cdReady}
                aria-label="قدرة خاصة"
                className={`w-11 h-11 rounded-full border flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform ${
                  cdReady
                    ? 'bg-[#2a2013]/88 border-[#d4a359] text-[#f5f0e8]'
                    : 'bg-[#14110e]/75 border-[#f5f0e8]/15 text-[#8f8576]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#d4a359]" />
                <span className="text-[8px] font-bold leading-none mt-0.5">
                  {cdReady ? 'قدرة' : `${hud.abilityCooldownRemaining}ث`}
                </span>
              </button>
            )}

            <button
              onClick={onAttack}
              disabled={!hasSword}
              aria-label="هجوم"
              className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center shadow-lg active:scale-95 transition-transform ${
                hasSword
                  ? 'bg-gradient-to-br from-[#7c3aed] to-[#e11d48] border-[#f4f1fb]/70 text-white shadow-[0_0_18px_rgba(168,85,247,0.5)]'
                  : 'bg-[#0d0816]/75 border-[#a855f7]/20 text-[#7c7099]'
              }`}
            >
              <Sword className="w-5 h-5" />
              <span className="text-[9px] font-bold leading-none mt-0.5">هجوم</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const MobileControls = React.memo(MobileControlsInner);
