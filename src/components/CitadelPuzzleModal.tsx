import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  HelpCircle,
  Lightbulb,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { getCitadelFloorConfig } from '../world/citadelData';
import { getItemById } from '../world/items';

interface CitadelPuzzleModalProps {
  floor: number;
  secretClaimed: boolean;
  onSubmitAnswer: (
    floor: number,
    choiceIndex: number,
  ) => { correct: boolean; messageAr: string };
  onClose: () => void;
}

export const CitadelPuzzleModal: React.FC<CitadelPuzzleModalProps> = ({
  floor,
  secretClaimed,
  onSubmitAnswer,
  onClose,
}) => {
  const floorConfig = getCitadelFloorConfig(floor);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    messageAr: string;
  } | null>(null);
  const [solvedNow, setSolvedNow] = useState(false);

  if (!floorConfig || floorConfig.secret.kind !== 'puzzle' || !floorConfig.secret.puzzle) {
    return null;
  }

  const secret = floorConfig.secret;
  const puzzle = secret.puzzle!;
  const rewardItem = secret.itemId ? getItemById(secret.itemId) : undefined;
  const isSolved = secretClaimed || solvedNow;

  const handleSelectOption = (idx: number) => {
    if (isSolved) return;
    const res = onSubmitAnswer(floor, idx);
    setFeedback(res);
    if (res.correct) {
      setSolvedNow(true);
    }
  };

  return (
    <div
      dir="rtl"
      data-testid="citadel-puzzle-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050309]/88 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl bg-[#0b0616] border border-[#c084fc]/55 rounded-2xl shadow-[0_24px_65px_rgba(109,40,217,0.38)] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-l from-[#24103d] via-[#140a26] to-[#0b0616] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#2b144d] border border-[#c084fc]/60 flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5 text-[#e879f9]" />
            </div>
            <div className="min-w-0">
              <span className="text-[10.5px] font-mono-tabular font-bold text-[#c084fc]">
                الطابق {floor} · لغز سري مخفي
              </span>
              <h2 className="font-display text-base sm:text-lg font-black text-[#f4f1fb] truncate">
                {secret.titleAr}
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-citadel-puzzle"
            onClick={onClose}
            aria-label="إغلاق اللغز"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-[#e9d5ff] cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          <div className="p-4 rounded-xl bg-[#130b24] border border-[#a855f7]/35 text-sm font-bold text-[#f4f1fb] leading-relaxed">
            {puzzle.questionAr}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="px-3 py-1.5 rounded-lg bg-[#1c1130] hover:bg-[#291847] border border-[#fbbf24]/40 text-xs font-bold text-[#fde68a] flex items-center gap-1.5 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#fbbf24]" />
              <span>{showHint ? 'إخفاء التلميح' : 'إظهار التلميح'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#d8b4fe]">
              {secret.coins && (
                <span className="inline-flex items-center gap-1 font-mono-tabular font-bold text-[#fde68a]">
                  <Coins className="w-3.5 h-3.5 text-[#fbbf24]" />
                  {secret.coins.toLocaleString('en-US')}
                </span>
              )}
              {secret.shadowShards && (
                <span className="font-bold text-[#c084fc]">
                  +{secret.shadowShards} شظايا ظل
                </span>
              )}
              {rewardItem && (
                <span className="font-bold text-[#6ee7b7]">
                  +{rewardItem.nameAr}
                </span>
              )}
              {secret.xpBoost2xSec && (
                <span className="font-bold text-[#38bdf8]">
                  +XP ×2
                </span>
              )}
              {secret.coinsBoost2xSec && (
                <span className="font-bold text-[#facc15]">
                  +عملات ×2
                </span>
              )}
            </div>
          </div>

          {showHint && (
            <div className="p-3 rounded-lg bg-[#1e170a] border border-[#fbbf24]/45 text-xs text-[#fef3c7]">
              {puzzle.hintAr}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2">
            {puzzle.optionsAr.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                data-testid={`citadel-puzzle-opt-${idx}`}
                disabled={isSolved}
                onClick={() => handleSelectOption(idx)}
                className={`p-3 rounded-xl border text-right text-xs sm:text-sm font-bold transition-colors flex items-center justify-between gap-2 ${
                  isSolved
                    ? idx === puzzle.correctIndex
                      ? 'bg-[#0b2a20] border-[#34d399]/70 text-[#a7f3d0]'
                      : 'bg-[#0f0a1c] border-white/10 text-[#64748b] opacity-60'
                    : 'bg-[#160e29] hover:bg-[#231542] border-[#a855f7]/35 hover:border-[#e879f9]/70 text-[#f4f1fb] cursor-pointer'
                }`}
              >
                <span>{opt}</span>
                {isSolved && idx === puzzle.correctIndex && (
                  <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" />
                )}
              </button>
            ))}
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                feedback.correct
                  ? 'bg-[#0b291f] border-[#34d399]/60 text-[#a7f3d0]'
                  : 'bg-[#2a0a14] border-[#f43f5e]/60 text-[#fecdd3]'
              }`}
            >
              {feedback.correct ? (
                <Sparkles className="w-4 h-4 text-[#34d399] shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-[#fb7185] shrink-0" />
              )}
              <span>{feedback.messageAr}</span>
            </div>
          )}

          {isSolved && !feedback && (
            <div className="p-3 rounded-xl bg-[#0b291f] border border-[#34d399]/55 text-xs font-bold text-[#a7f3d0] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" />
              <span>تم حل لغز هذا الطابق واستلام المكافأة السرية مسبقاً.</span>
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-[#090512] border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#1d1233] hover:bg-[#2b1a4d] border border-[#a855f7]/40 text-xs font-bold text-[#e9d5ff] cursor-pointer"
          >
            {isSolved ? 'إتمام والعودة للقتال' : 'إغلاق'}
          </button>
        </div>
      </div>
    </div>
  );
};
