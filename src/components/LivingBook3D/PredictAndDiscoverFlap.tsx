import React, { useState } from 'react';
import confetti from 'canvas-confetti';

interface Option {
  text: string;
  isCorrect: boolean;
  isCommonMisconception?: boolean;
  why?: string;
  misconception_basis?: string;
  misconceptionFeedback?: string;
}

interface PredictAndDiscoverFlapProps {
  question: string;
  hint?: string;
  options: Option[];
  correctExplanation: string;
  flapSecretNote: string;
  isTeacherMode?: boolean;
  onAttempt?: (optionText: string, isCorrect: boolean, isMisconception: boolean) => void;
}

export const PredictAndDiscoverFlap: React.FC<PredictAndDiscoverFlapProps> = ({
  question,
  hint,
  options,
  correctExplanation,
  flapSecretNote,
  isTeacherMode = false,
  onAttempt
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [isFlapOpen, setIsFlapOpen] = useState<boolean>(false);
  const [showTeacherSecret, setShowTeacherSecret] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);

  const handleSelectOption = (idx: number) => {
    setSelectedIdx(idx);
    const opt = options[idx];
    if (onAttempt && opt) {
      onAttempt(opt.text, opt.isCorrect, !!opt.isCommonMisconception);
    }
  };

  const handleToggleFlap = () => {
    if (selectedIdx === null && !isFlapOpen) {
      // Prompt user to pick a prediction first
      return;
    }
    const nextState = !isFlapOpen;
    setIsFlapOpen(nextState);

    if (nextState && selectedIdx !== null && options[selectedIdx]?.isCorrect) {
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 }
        });
      } catch (e) {
        // Confetti fallback
      }
    }
  };

  const selectedOpt = selectedIdx !== null ? options[selectedIdx] : null;

  return (
    <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl border border-amber-500/30 p-4 md:p-5 shadow-2xl relative overflow-hidden transition-all duration-300">
      {/* Decorative Golden Ribbon / Seal */}
      <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-600"></div>

      {/* Header Badge */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/40 text-lg font-bold shadow-inner">
            💡
          </span>
          <div>
            <h4 className="text-amber-300 font-black text-sm md:text-base flex items-center gap-1.5">
              توقّع ثم اكتشف (اللسان الورقي)
            </h4>
            <p className="text-[11px] text-slate-400">
              اختر توقعك أولاً، ثم ارفع اللسان لتكتشف الحقيقة والخطأ الشائع!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {hint && (
            <button
              type="button"
              onClick={() => setShowHint(!showHint)}
              className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 flex items-center gap-1 transition-all"
            >
              💡 {showHint ? 'إخفاء التلميح' : 'تلميح'}
            </button>
          )}

          {(selectedIdx !== null || isFlapOpen) && (
            <button
              type="button"
              onClick={() => {
                setSelectedIdx(null);
                setIsFlapOpen(false);
              }}
              className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-white/10 flex items-center gap-1 transition-all"
              title="إعادة التوقع من جديد"
            >
              🔄 إعادة المحاولة
            </button>
          )}

          {isTeacherMode && (
            <button
              onClick={() => setShowTeacherSecret(!showTeacherSecret)}
              className="text-xs px-2.5 py-1 rounded-md bg-purple-900/50 hover:bg-purple-800/70 text-purple-200 border border-purple-500/40 flex items-center gap-1 transition-all"
              title="ملاحظة خاصة بالمعلم"
            >
              🎓 {showTeacherSecret ? 'إخفاء سر الشرح' : 'سر المعلم'}
            </button>
          )}
        </div>
      </div>

      {/* Hint Alert Box */}
      {showHint && hint && (
        <div className="mb-3 p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs leading-relaxed animate-fadeIn flex items-start gap-2">
          <span className="text-sm">💡</span>
          <div>
            <span className="font-bold text-amber-300">تلميح لمساعدتك في التفكير: </span>
            <span>{hint}</span>
          </div>
        </div>
      )}

      {/* Teacher Secret Insight Box */}
      {showTeacherSecret && (
        <div className="mb-4 p-3 rounded-xl bg-purple-950/60 border border-purple-500/40 text-purple-200 text-xs leading-relaxed animate-fadeIn">
          <div className="font-bold flex items-center gap-1 text-purple-300 mb-1">
            <span>🔍 ملاحظة تشخيصية للأستاذ:</span>
          </div>
          <p>{flapSecretNote}</p>
        </div>
      )}

      {/* Question Text */}
      <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 mb-4">
        <div className="text-amber-100 font-semibold text-sm md:text-base leading-relaxed">
          {question}
        </div>
      </div>

      {/* Prediction Options */}
      <div className="space-y-2 mb-4">
        <div className="text-xs font-bold text-slate-300 mb-1 flex items-center gap-1">
          <span>🎯 حدّد توقعك الذهني:</span>
          {selectedIdx === null && (
            <span className="text-[10px] text-amber-400/80 animate-pulse">(مطلوب قبل فتح اللسان)</span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {options.map((option, idx) => {
            const isSelected = selectedIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectOption(idx)}
                className={`w-full text-right p-3 rounded-xl border transition-all duration-200 flex items-center justify-between group ${
                  isSelected
                    ? 'bg-amber-500/20 border-amber-400 shadow-md shadow-amber-500/10 text-white'
                    : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/80 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 flex-1">
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs font-bold transition-all ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500 text-slate-950'
                        : 'border-slate-500 text-slate-400 group-hover:border-slate-400'
                    }`}
                  >
                    {isSelected ? '✓' : idx + 1}
                  </div>
                  <span className="text-xs md:text-sm font-medium">{option.text}</span>
                </div>

                {isFlapOpen && option.isCommonMisconception && (
                  <span className="text-[10px] bg-red-950/80 text-red-300 border border-red-500/50 px-1.5 py-0.5 rounded font-bold mr-1">
                    ⚠️ الخطأ الشائع
                  </span>
                )}
                {isFlapOpen && option.isCorrect && (
                  <span className="text-[10px] bg-emerald-950/80 text-emerald-300 border border-emerald-500/50 px-1.5 py-0.5 rounded font-bold mr-1">
                    ✓ الإجابة الصحيحة
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D Interactive Paper Flap (اللسان الورقي القابل للرفع) */}
      <div className="perspective-1000 mt-2">
        <div
          onClick={handleToggleFlap}
          className={`relative rounded-xl cursor-pointer select-none transition-all duration-500 border overflow-hidden ${
            selectedIdx === null
              ? 'opacity-70 cursor-not-allowed bg-slate-800/40 border-slate-700'
              : isFlapOpen
              ? 'bg-slate-950 border-amber-500/50 shadow-inner'
              : 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 border-amber-400 hover:brightness-105 shadow-lg shadow-amber-500/20'
          }`}
          style={{ minHeight: '90px' }}
        >
          {/* Flap Cover (The physical paper sheet that curls up) */}
          <div
            className={`p-3 text-center transition-all duration-500 flex flex-col items-center justify-center ${
              isFlapOpen
                ? 'opacity-0 pointer-events-none -translate-y-8 h-0 overflow-hidden'
                : 'opacity-100'
            }`}
          >
            <div className="flex items-center gap-2 text-slate-950 font-black text-sm md:text-base">
              <span>📜</span>
              <span>{selectedIdx === null ? 'حدّد توقعك أولاً ثم اسحب لفتح اللسان' : 'ارفع اللسان الورقي لرؤية الحقيقة!'}</span>
              <span className="animate-bounce text-xs">👆</span>
            </div>
            <p className="text-[11px] text-amber-950 font-semibold mt-1">
              (انقر هنا لطي اللسان للأعلى وكشف سر السؤال)
            </p>
          </div>

          {/* Under The Flap (The Revealed Content) */}
          {isFlapOpen && (
            <div className="p-4 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                  <span>📖</span> ما وراء اللسان الورقي:
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFlapOpen(false);
                  }}
                  className="text-[11px] text-slate-400 hover:text-white bg-slate-800 px-2 py-0.5 rounded border border-slate-700"
                >
                  إغلاق اللسان ✕
                </button>
              </div>

              {/* Feedback on Selected Option */}
              {selectedOpt && (
                <div
                  className={`p-3 rounded-lg border text-xs leading-relaxed ${
                    selectedOpt.isCorrect
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                      : selectedOpt.isCommonMisconception
                      ? 'bg-red-950/60 border-red-500/40 text-red-200'
                      : 'bg-amber-950/50 border-amber-500/30 text-amber-200'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5 mb-1 text-sm">
                    {selectedOpt.isCorrect ? (
                      <>
                        <span className="text-emerald-400">🎉 رائع! توقعك صحيح:</span>
                        <span>{selectedOpt.text}</span>
                      </>
                    ) : selectedOpt.isCommonMisconception ? (
                      <>
                        <span className="text-red-400">⚠️ وقعت في الخطأ الشائع!</span>
                        <span className="text-xs opacity-90">(وهذا أمر طبيعي وممتاز للتعلم)</span>
                      </>
                    ) : (
                      <>
                        <span>توقع غير دقيق:</span>
                        <span>{selectedOpt.text}</span>
                      </>
                    )}
                  </div>

                  {selectedOpt.isCommonMisconception && selectedOpt.misconceptionFeedback && (
                    <div className="text-red-300 font-medium mt-1 mb-2">
                      {selectedOpt.misconceptionFeedback}
                    </div>
                  )}

                  <div className="text-slate-300 mt-2 pt-2 border-t border-slate-800">
                    <span className="font-bold text-amber-300">💡 الشرح التأسيسي: </span>
                    {correctExplanation}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
