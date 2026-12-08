import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Crosshair,
  Lock,
  RotateCcw,
  Shield,
  ShieldAlert,
  Swords,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  MilitaryBaseHudSnapshot,
  MilitarySoldierState,
  SoldierTacticalOrder,
} from '../types/game';
import {
  getMilitaryRankSpec,
  getSoldierXpForNextLevel,
  isSoldierEligibleForCompanion,
  MILITARY_GEAR_CATALOG,
  MILITARY_TACTICAL_ORDERS,
  MILITARY_WEAPONS_CATALOG,
} from '../world/militaryBaseData';

interface SoldierControlModalProps {
  military: MilitaryBaseHudSnapshot;
  playerCoins: number;
  infiniteCoins: boolean;
  onSetSoldiersAccompany: (soldierIds: string[], accompany: boolean) => void;
  onSetCompanionOrder: (order: SoldierTacticalOrder) => void;
  onRecallAllCompanions: () => void;
  onTrainSoldierManual: (soldierId: string) => void;
  onOpenMilitaryRecruit?: () => void;
  onClose: () => void;
}

export const SoldierControlModal: React.FC<SoldierControlModalProps> = ({
  military,
  playerCoins,
  infiniteCoins,
  onSetSoldiersAccompany,
  onSetCompanionOrder,
  onRecallAllCompanions,
  onTrainSoldierManual,
  onOpenMilitaryRecruit,
  onClose,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { eligibleSoldiers, untrainedRecruits, lockedNonRecruited } = useMemo(() => {
    const alive = military.soldiers.filter((s) => s.alive);
    const eligible: MilitarySoldierState[] = [];
    const untrained: MilitarySoldierState[] = [];
    const locked: MilitarySoldierState[] = [];

    for (const s of alive) {
      if (!s.recruitedByPlayer) {
        locked.push(s);
      } else if ((s.trainingCount ?? 0) <= 0) {
        untrained.push(s);
      } else {
        eligible.push(s);
      }
    }
    return {
      eligibleSoldiers: eligible,
      untrainedRecruits: untrained,
      lockedNonRecruited: locked,
    };
  }, [military.soldiers]);

  const deployableIds = useMemo(
    () => eligibleSoldiers.filter((s) => isSoldierEligibleForCompanion(s)).map((s) => s.id),
    [eligibleSoldiers],
  );

  const activeOrderSpec =
    MILITARY_TACTICAL_ORDERS.find((o) => o.id === military.companionOrder) ??
    MILITARY_TACTICAL_ORDERS[0];

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const validSelectedForDeploy = selectedIds.filter((id) => deployableIds.includes(id));

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl bg-slate-900 border border-slate-700/70 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-slate-950/70 border-b border-slate-700/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-sky-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-50 truncate">
                لوحة التحكم بالجنود والمرافقة القتالية
              </h2>
              <p className="text-xs text-slate-400 truncate">
                إرسال الجنود المجرّبين والمدرّبين لمرافقتك والقتال بجانبك بأسلحتهم ورتبهم الكاملة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenMilitaryRecruit && (
              <button
                type="button"
                onClick={onOpenMilitaryRecruit}
                className="min-h-10 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                التجنيد والقاعدة
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق لوحة الجنود"
              className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary Metrics & Tactical Orders */}
        <div className="px-4 py-3 bg-slate-900 border-b border-slate-700/60 flex flex-col gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-[11px] text-slate-400">المرافقون الآن</div>
              <div className="text-base font-bold text-emerald-400 tabular-nums mt-0.5">
                {military.accompaniedSoldiersCount}
              </div>
            </div>
            <div className="px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-[11px] text-slate-400">المؤهلون للقتال</div>
              <div className="text-base font-bold text-sky-400 tabular-nums mt-0.5">
                {military.eligibleCompanionSoldiersCount}
              </div>
            </div>
            <div className="px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-[11px] text-slate-400">الأمر التكتيكي</div>
              <div className="text-sm font-bold text-amber-300 mt-0.5 truncate">
                {activeOrderSpec.labelAr}
              </div>
            </div>
            <div className="px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-[11px] text-slate-400">رصيدك للتدريب</div>
              <div className="text-sm font-bold text-slate-100 tabular-nums mt-0.5">
                {infiniteCoins ? '∞' : `${playerCoins.toLocaleString()} د.س`}
              </div>
            </div>
          </div>

          {/* 4 Tactical Orders Bar */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-semibold flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-sky-400" />
                أوامر الحركة والقتال التكتيكية
              </span>
              {military.companionOrder === 'defend' && military.defendAnchor && (
                <span className="text-[11px] text-amber-300 tabular-nums">
                  نقطة الدفاع: ({Math.round(military.defendAnchor.x)}, {Math.round(military.defendAnchor.z)})
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MILITARY_TACTICAL_ORDERS.map((ord) => {
                const active = military.companionOrder === ord.id;
                return (
                  <button
                    key={ord.id}
                    type="button"
                    data-testid={`soldier-order-${ord.id}`}
                    onClick={() => onSetCompanionOrder(ord.id)}
                    className={`min-h-11 px-3 py-2 rounded-lg border text-right transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                        : 'bg-slate-950/50 hover:bg-slate-800 border-slate-700/70 text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold whitespace-nowrap">{ord.labelAr}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                      {ord.shortDescAr}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bulk Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={deployableIds.length === 0}
                onClick={() => setSelectedIds(deployableIds)}
                className="min-h-10 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
                <span className="tabular-nums">تحديد الجاهزين ({deployableIds.length})</span>
              </button>
              <button
                type="button"
                disabled={validSelectedForDeploy.length === 0}
                onClick={() => {
                  onSetSoldiersAccompany(validSelectedForDeploy, true);
                  setSelectedIds([]);
                }}
                className="min-h-10 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" />
                <span className="tabular-nums">
                  إرسال المحددين للمرافقة ({validSelectedForDeploy.length})
                </span>
              </button>
            </div>

            <button
              type="button"
              disabled={military.accompaniedSoldiersCount === 0}
              onClick={onRecallAllCompanions}
              className="min-h-10 px-3.5 rounded-lg bg-amber-600/90 hover:bg-amber-500 disabled:opacity-40 text-xs font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إرجاع جميع المرافقين للقاعدة</span>
            </button>
          </div>
        </div>

        {/* Scrollable Soldiers Roster */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5">
          {/* Eligible Recruited & Trained Soldiers */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>الجنود المجنّدون والمدرّبون ({eligibleSoldiers.length})</span>
              </h3>
              <span className="text-[11px] text-slate-400">
                يحتفظون بأسلحتهم ودروعهم ورتبهم ومستوياتهم عند المرافقة
              </span>
            </div>

            {eligibleSoldiers.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-950/60 border border-slate-800 text-xs text-slate-400 text-center">
                لا يوجد جنود مجنّدون ومدرّبون بعد. جنّد مواطناً بالغاً من القاعدة العسكرية ثم درّبه يدوياً ليتأهل لمرافقتك.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {eligibleSoldiers.map((s) => {
                  const rankSpec = getMilitaryRankSpec(s.rank);
                  const wSpec = MILITARY_WEAPONS_CATALOG[s.weaponId];
                  const gSpec = MILITARY_GEAR_CATALOG[s.gearId];
                  const nextXp = getSoldierXpForNextLevel(s.level);
                  const hpPct = Math.round((s.hp / Math.max(1, s.maxHp)) * 100);
                  const xpPct = Math.min(100, Math.round((s.xp / Math.max(1, nextXp)) * 100));
                  const canDeploy = isSoldierEligibleForCompanion(s);
                  const isChecked = selectedIds.includes(s.id);

                  return (
                    <div
                      key={s.id}
                      className={`p-3.5 rounded-lg border flex flex-col gap-2.5 ${
                        s.accompanyingPlayer
                          ? 'bg-emerald-950/25 border-emerald-500/50'
                          : isChecked
                            ? 'bg-sky-950/30 border-sky-400/70'
                            : 'bg-slate-950/50 border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <label className="flex items-start gap-2.5 cursor-pointer min-w-0">
                          <input
                            type="checkbox"
                            disabled={!canDeploy}
                            checked={isChecked}
                            onChange={() => toggleSelect(s.id)}
                            className="mt-0.5 w-4 h-4 accent-sky-400 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-50">{s.nameAr}</span>
                              <span
                                className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-950 tabular-nums"
                                style={{ backgroundColor: rankSpec.color }}
                              >
                                {rankSpec.nameAr} · م.{s.level}
                              </span>
                              {s.accompanyingPlayer && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-300">
                                  يرافقك الآن
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                              تدريبات: {s.trainingCount ?? 0} · قتلى: {s.kills} · حي {s.originDistrictAr}
                            </div>
                          </div>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px] tabular-nums">
                        <div>
                          <div className="flex justify-between text-slate-400 mb-1">
                            <span>الصحة</span>
                            <span>
                              {s.hp}/{s.maxHp}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{ width: `${hpPct}%` }} />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-slate-400 mb-1">
                            <span>الخبرة</span>
                            <span>{xpPct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div className="h-full bg-sky-400" style={{ width: `${xpPct}%` }} />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                        <span className="text-slate-300 truncate">
                          {wSpec.nameAr} · {gSpec.nameAr}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {s.activeMission ? (
                            <span className="text-[10px] font-semibold text-amber-300">
                              في مهمة عسكرية
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onTrainSoldierManual(s.id)}
                                className="min-h-9 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-sky-300 whitespace-nowrap cursor-pointer"
                              >
                                تدريب
                              </button>
                              {s.accompanyingPlayer ? (
                                <button
                                  type="button"
                                  onClick={() => onSetSoldiersAccompany([s.id], false)}
                                  className="min-h-9 px-2.5 rounded-md bg-amber-600/85 hover:bg-amber-500 text-[11px] font-bold text-white whitespace-nowrap cursor-pointer"
                                >
                                  إرجاع للقاعدة
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onSetSoldiersAccompany([s.id], true)}
                                  className="min-h-9 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold text-white whitespace-nowrap cursor-pointer"
                                >
                                  إرسال للمرافقة
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recruited but Untrained Soldiers */}
          {untrainedRecruits.length > 0 && (
            <section className="flex flex-col gap-2.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  <span>مجنّدون بانتظار التدريب الميداني ({untrainedRecruits.length})</span>
                </h3>
                <span className="text-[11px] text-slate-400">
                  درّبهم مرة واحدة على الأقل لتفعيل مرافقتهم
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {untrainedRecruits.map((s) => {
                  const rankSpec = getMilitaryRankSpec(s.rank);
                  const wSpec = MILITARY_WEAPONS_CATALOG[s.weaponId];
                  const gSpec = MILITARY_GEAR_CATALOG[s.gearId];
                  return (
                    <div
                      key={s.id}
                      className="p-3 rounded-lg bg-slate-950/60 border border-amber-500/30 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-100">{s.nameAr}</span>
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-950"
                            style={{ backgroundColor: rankSpec.color }}
                          >
                            {rankSpec.nameAr}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {wSpec.nameAr} · {gSpec.nameAr} · غير مدرّب بعد
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onTrainSoldierManual(s.id)}
                        className="min-h-10 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        تدريب الآن (120 د.س)
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Locked Non-Player-Recruited Garrison Units */}
          {lockedNonRecruited.length > 0 && (
            <section className="flex flex-col gap-2 pt-2 border-t border-slate-800">
              <h3 className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                <Lock className="w-4 h-4" />
                <span>حرس القاعدة الأساسيون — غير مصرح لهم بالمرافقة ({lockedNonRecruited.length})</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {lockedNonRecruited.map((s) => {
                  const rankSpec = getMilitaryRankSpec(s.rank);
                  return (
                    <div
                      key={s.id}
                      className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80 flex items-center justify-between gap-2 opacity-80"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="text-xs font-semibold text-slate-300">{s.nameAr}</span>
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-950"
                            style={{ backgroundColor: rankSpec.color }}
                          >
                            {rankSpec.nameAr}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          لم يجنّده اللاعب — مخصص لحراسة القاعدة فقط
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[10px] font-semibold text-slate-400 whitespace-nowrap shrink-0">
                        غير مؤهل
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
