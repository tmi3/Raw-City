import React, { useEffect, useState } from 'react';
import {
  FloatingDamageEvent,
  GameSettings,
  HudSnapshot,
  LandmarkInfo,
} from '../types/game';
import { AnimeComboOverlay } from './AnimeComboOverlay';
import { CityEditorOverlay } from './CityEditorOverlay';
import { GameHUD, ItemCollectionNotice } from './GameHUD';
import { MobileControls } from './MobileControls';
import { ShadowExtractionOverlay } from './ShadowExtractionOverlay';
import { SurveillanceAlertModal } from './SurveillanceAlertModal';
import { UnlimitedVoidOverlay } from './UnlimitedVoidOverlay';

interface PlayingHudLayerProps {
  initialHud: HudSnapshot;
  subscribeHud: (cb: (snap: HudSnapshot) => void) => () => void;
  settings: GameSettings;
  isPaused: boolean;
  isMobileMode: boolean;
  canShowSurveillanceModal: boolean;
  canShowMobileControls: boolean;
  discoveredToast: LandmarkInfo | null;
  saveFeedback: string | null;
  gateNotice?: { id: number; message: string } | null;
  collectedNotice: ItemCollectionNotice | null;
  floatingDamages: FloatingDamageEvent[];
  worldModeLabel: string | null;
  isCloudSignedIn: boolean;
  onOpenDeveloperStudio?: () => void;
  onOpenOwnerAdmin?: () => void;
  onResume: () => void;
  onPause: () => void;
  onOpenMap: () => void;
  onOpenInventory: () => void;
  onOpenDailyMissions?: () => void;
  onOpenShadows: () => void;
  onOpenPlayerRank?: () => void;
  onQuickSummonShadow: () => void;
  onOpenRedeemCodes?: () => void;
  onOpenSettings: () => void;
  onInteractWorld: () => void;
  onExtractShadow: () => void;
  onExitBuilding: () => void;
  onClaimStarterChest: (equipImmediately: boolean) => void;
  onTriggerAttack: () => void;
  onTriggerSpecial: () => void;
  onTriggerGuardianCombo: () => void;
  onTriggerPlayerInfinity?: () => void;
  onTriggerDodge: () => void;
  onTriggerJump: () => void;
  onManualSave: () => void;
  onReturnToMenu: () => void;
  onOpenSurveillance: () => void;
  onOpenTvFromSofa: () => void;
  onStandUpFromSofa: () => void;
  onEnterCityConquest: () => void;
  onExitCityConquest: () => void;
  onOpenCityConquestCommand: () => void;
  onOpenCityConquestEconomy: () => void;
  onOpenMilitaryBase: (
    tab?: 'command' | 'missiles' | 'armory' | 'soldiers' | 'shadows' | 'expansion' | 'build_repair' | 'shop' | 'buildings' | 'logs',
  ) => void;
  onOpenSoldierControl: () => void;
  onOpenCitadelElevator?: () => void;
  onVirtualMove: (vx: number, vy: number) => void;
  onVirtualSprint: (sprinting: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  registerFeedCanvas: (el: HTMLCanvasElement | null) => void;
  onSurveillanceFocusMode: (mode: 'auto' | 'north' | 'east' | 'south' | 'west') => void;
  onDismissSurveillance: () => void;
  onEditorSelectBuilding: (buildingId: string) => void;
  onEditorNudge: (dx: number, dz: number) => void;
  onEditorRotate: () => void;
  onEditorConfirm: () => void;
  onEditorCancel: () => void;
}

export const PlayingHudLayer: React.FC<PlayingHudLayerProps> = React.memo(({
  initialHud,
  subscribeHud,
  settings,
  isPaused,
  isMobileMode,
  canShowSurveillanceModal,
  canShowMobileControls,
  discoveredToast,
  saveFeedback,
  gateNotice,
  collectedNotice,
  floatingDamages,
  worldModeLabel,
  isCloudSignedIn,
  onOpenDeveloperStudio,
  onOpenOwnerAdmin,
  onResume,
  onPause,
  onOpenMap,
  onOpenInventory,
  onOpenDailyMissions,
  onOpenShadows,
  onOpenPlayerRank,
  onQuickSummonShadow,
  onOpenRedeemCodes,
  onOpenSettings,
  onInteractWorld,
  onExtractShadow,
  onExitBuilding,
  onClaimStarterChest,
  onTriggerAttack,
  onTriggerSpecial,
  onTriggerGuardianCombo,
  onTriggerPlayerInfinity,
  onTriggerDodge,
  onTriggerJump,
  onManualSave,
  onReturnToMenu,
  onOpenSurveillance,
  onOpenTvFromSofa,
  onStandUpFromSofa,
  onEnterCityConquest,
  onExitCityConquest,
  onOpenCityConquestCommand,
  onOpenCityConquestEconomy,
  onOpenMilitaryBase,
  onOpenSoldierControl,
  onOpenCitadelElevator,
  onVirtualMove,
  onVirtualSprint,
  onLookDelta,
  registerFeedCanvas,
  onSurveillanceFocusMode,
  onDismissSurveillance,
  onEditorSelectBuilding,
  onEditorNudge,
  onEditorRotate,
  onEditorConfirm,
  onEditorCancel,
}) => {
  const [hud, setHud] = useState<HudSnapshot>(initialHud);

  useEffect(() => {
    setHud(initialHud);
    return subscribeHud((snap) => {
      setHud(snap);
    });
  }, [initialHud, subscribeHud]);

  return (
    <>
      <AnimeComboOverlay
        active={hud.isGuardianAnimeComboActive}
        stage={hud.animeComboStage}
        strikeCount={hud.animeComboStrikeCount}
        thunderActive={hud.isGuardianThunderActive}
        impactFrame={hud.impactFrame}
      />

      {!isPaused && <ShadowExtractionOverlay extraction={hud.foundingExtraction} />}

      <UnlimitedVoidOverlay
        active={Boolean(!isPaused && hud.unlimitedVoidOverlay?.active)}
        source={hud.unlimitedVoidOverlay?.source}
        titleAr={hud.unlimitedVoidOverlay?.titleAr}
        subtitleAr={hud.unlimitedVoidOverlay?.subtitleAr}
        startedAtMs={hud.unlimitedVoidOverlay?.startedAtMs}
      />

      {!isPaused && hud.astralPortalTransition?.active && (() => {
        const p = Math.max(0, Math.min(1, hud.astralPortalTransition.progress));
        const eyeScale = 0.62 + p * 0.52;
        const ringRot = p * 220;
        const irisRot = -p * 165;
        const blackout = p > 0.72 ? (p - 0.72) / 0.28 : 0;
        return (
          <div
            dir="rtl"
            className="fixed inset-0 z-30 pointer-events-none flex flex-col items-center justify-center overflow-hidden"
            style={{
              background: `radial-gradient(circle at 50% 48%, rgba(147, 51, 234, ${0.18 + p * 0.34}) 0%, rgba(16, 4, 28, ${0.72 + p * 0.24}) 54%, rgba(3, 1, 8, ${0.9 + blackout * 0.1}) 100%)`,
            }}
          >
            <div
              className="relative flex items-center justify-center"
              style={{
                width: 'min(58vmin, 310px)',
                height: 'min(58vmin, 310px)',
                transform: `scale(${eyeScale.toFixed(3)})`,
              }}
            >
              <svg viewBox="0 0 240 240" className="w-full h-full drop-shadow-[0_0_45px_rgba(244,63,94,0.65)]">
                <defs>
                  <radialGradient id="astralEyeIrisGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#09020e" />
                    <stop offset="22%" stopColor="#f43f5e" />
                    <stop offset="56%" stopColor="#dc2626" />
                    <stop offset="82%" stopColor="#7e22ce" />
                    <stop offset="100%" stopColor="#12041f" />
                  </radialGradient>
                  <radialGradient id="astralPortalHalo" cx="50%" cy="50%" r="50%">
                    <stop offset="55%" stopColor="rgba(168,85,247,0)" />
                    <stop offset="84%" stopColor="rgba(192,38,211,0.5)" />
                    <stop offset="100%" stopColor="rgba(244,63,94,0)" />
                  </radialGradient>
                </defs>
                <circle cx="120" cy="120" r="116" fill="url(#astralPortalHalo)" />
                <g transform={`rotate(${ringRot.toFixed(1)} 120 120)`}>
                  <circle
                    cx="120"
                    cy="120"
                    r="102"
                    fill="none"
                    stroke="#c084fc"
                    strokeWidth="2.4"
                    strokeDasharray="18 8 4 8"
                    strokeOpacity="0.9"
                  />
                  <circle cx="120" cy="120" r="90" fill="none" stroke="#f43f5e" strokeWidth="1.2" strokeOpacity="0.7" />
                  {[0, 90, 180, 270].map((deg) => (
                    <polygon
                      key={deg}
                      points="120,6 125,20 120,16 115,20"
                      fill="#f0abfc"
                      transform={`rotate(${deg} 120 120)`}
                    />
                  ))}
                </g>
                <path
                  d="M 24 120 Q 120 48 216 120 Q 120 192 24 120 Z"
                  fill="#120520"
                  stroke="#a855f7"
                  strokeWidth="3"
                />
                <circle cx="120" cy="120" r="52" fill="url(#astralEyeIrisGrad)" stroke="#fda4af" strokeWidth="1.6" />
                <g transform={`rotate(${irisRot.toFixed(1)} 120 120)`}>
                  <circle cx="120" cy="120" r="36" fill="none" stroke="#190314" strokeWidth="2.2" />
                  <circle cx="120" cy="120" r="24" fill="none" stroke="#fecdd3" strokeWidth="1.1" strokeDasharray="8 6" />
                  {[0, 120, 240].map((deg) => (
                    <g key={deg} transform={`rotate(${deg} 120 120)`}>
                      <path
                        d="M 120 74 L 124 88 L 120 84 L 116 88 Z"
                        fill="#0c0211"
                      />
                      <circle cx="120" cy="85" r="4.2" fill="#09020e" stroke="#fda4af" strokeWidth="1.1" />
                    </g>
                  ))}
                </g>
                <polygon points="120,70 126,120 120,170 114,120" fill="#09020e" fillOpacity="0.92" />
                <circle cx="120" cy="120" r="10.5" fill="#05010a" stroke="#f43f5e" strokeWidth="2" />
                <circle cx="120" cy="120" r="3.6" fill="#fff1f2" />
              </svg>
            </div>

            <div className="mt-5 flex flex-col items-center gap-2 px-4 text-center">
              <span className="text-[11px] font-mono-tabular tracking-[0.28em] text-[#e879f9] uppercase">
                ASTRAL EYE · DIMENSIONAL RIFT
              </span>
              <h2 className="font-display text-lg sm:text-2xl font-black text-[#fff1f2] drop-shadow-[0_2px_14px_rgba(244,63,94,0.85)]">
                {hud.astralPortalTransition.stageAr}
              </h2>
              <div className="w-56 sm:w-72 h-1.5 rounded-full bg-[#1a0a29] border border-[#c084fc]/50 overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-l from-[#f43f5e] via-[#c026d3] to-[#7c3aed]"
                  style={{ width: `${Math.round(p * 100)}%` }}
                />
              </div>
            </div>

            {blackout > 0 && (
              <div
                className="absolute inset-0 bg-[#05010a]"
                style={{ opacity: Math.min(0.96, blackout * 0.96) }}
              />
            )}
          </div>
        );
      })()}

      <GameHUD
        hud={hud}
        settings={settings}
        isPaused={isPaused}
        isMobileMode={isMobileMode}
        discoveredToast={discoveredToast}
        saveFeedback={saveFeedback}
        gateNotice={gateNotice}
        collectedNotice={collectedNotice}
        floatingDamages={floatingDamages}
        worldModeLabel={worldModeLabel}
        isCloudSignedIn={isCloudSignedIn}
        onOpenDeveloperStudio={onOpenDeveloperStudio}
        onOpenOwnerAdmin={onOpenOwnerAdmin}
        onResume={onResume}
        onPause={onPause}
        onOpenMap={onOpenMap}
        onOpenInventory={onOpenInventory}
        onOpenDailyMissions={onOpenDailyMissions}
        onOpenShadows={onOpenShadows}
        onOpenPlayerRank={onOpenPlayerRank}
        onQuickSummonShadow={onQuickSummonShadow}
        onOpenRedeemCodes={onOpenRedeemCodes}
        onOpenSettings={onOpenSettings}
        onInteractWorld={onInteractWorld}
        onExtractShadow={onExtractShadow}
        onExitBuilding={onExitBuilding}
        onClaimStarterChest={onClaimStarterChest}
        onTriggerAttack={onTriggerAttack}
        onTriggerSpecial={onTriggerSpecial}
        onTriggerGuardianCombo={onTriggerGuardianCombo}
        onTriggerPlayerInfinity={onTriggerPlayerInfinity}
        onTriggerDodge={onTriggerDodge}
        onManualSave={onManualSave}
        onReturnToMenu={onReturnToMenu}
        onOpenSurveillance={onOpenSurveillance}
        onOpenTvFromSofa={onOpenTvFromSofa}
        onStandUpFromSofa={onStandUpFromSofa}
        onEnterCityConquest={onEnterCityConquest}
        onExitCityConquest={onExitCityConquest}
        onOpenCityConquestCommand={onOpenCityConquestCommand}
        onOpenCityConquestEconomy={onOpenCityConquestEconomy}
        onOpenMilitaryBase={onOpenMilitaryBase}
        onOpenSoldierControl={onOpenSoldierControl}
        onOpenCitadelElevator={onOpenCitadelElevator}
      />

      {canShowSurveillanceModal &&
        !hud.inBossArena &&
        !hud.inSecondBossWorld &&
        !hud.inRandomGateWorld &&
        !hud.inAstralDimension &&
        !hud.inCityConquest &&
        !hud.bossGateEntering &&
        !hud.secondBossGateEntering &&
        !hud.astralPortalTransition?.active &&
        !hud.foundingExtraction?.active &&
        hud.kingdomDefense?.surveillance.visible && (
          <SurveillanceAlertModal
            defense={hud.kingdomDefense}
            registerFeedCanvas={registerFeedCanvas}
            onFocusModeChange={onSurveillanceFocusMode}
            onClose={onDismissSurveillance}
          />
        )}

      {canShowMobileControls &&
        !hud.bossGateEntering &&
        !hud.secondBossGateEntering &&
        !hud.astralPortalTransition?.active &&
        !hud.foundingExtraction?.active &&
        !hud.cityConquest?.editor.active && (
          <MobileControls
            hud={hud}
            onMove={onVirtualMove}
            onSprint={onVirtualSprint}
            onLookDelta={onLookDelta}
            onAttack={onTriggerAttack}
            onSpecial={onTriggerSpecial}
            onGuardianCombo={onTriggerGuardianCombo}
            onPlayerInfinity={onTriggerPlayerInfinity}
            onDodge={onTriggerDodge}
            onJump={onTriggerJump}
            onInteract={onInteractWorld}
            onExtractShadow={onExtractShadow}
            onOpenShadows={onOpenShadows}
            onQuickSummonShadow={onQuickSummonShadow}
            onOpenCityConquestCommand={onOpenCityConquestCommand}
            onOpenCityConquestEconomy={onOpenCityConquestEconomy}
          />
        )}

      {!isPaused && hud.inCityConquest && hud.cityConquest?.editor.active && (
        <CityEditorOverlay
          conquest={hud.cityConquest}
          onSelectBuilding={onEditorSelectBuilding}
          onNudge={onEditorNudge}
          onRotate={onEditorRotate}
          onConfirm={onEditorConfirm}
          onCancel={onEditorCancel}
        />
      )}
    </>
  );
});
