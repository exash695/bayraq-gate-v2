import React from 'react';

interface CauseEffectControllerProps {
  label: string;
  variableName: string;
  value: number;
  min: number;
  max: number;
  step: number;
  options?: string[];
  liveSentence: string;
  liveDescription: string;
  onChange: (newVal: number) => void;
  isTeacherMode?: boolean;
}

export const CauseEffectController: React.FC<CauseEffectControllerProps> = ({
  label,
  value,
  min,
  max,
  step,
  options,
  liveSentence,
  liveDescription,
  onChange,
  isTeacherMode = false
}) => {
  return (
    <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl border border-cyan-500/30 p-4 md:p-5 shadow-2xl relative overflow-hidden transition-all duration-300">
      {/* Top Accent Line */}
      <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-cyan-500 via-teal-300 to-emerald-500"></div>

      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-lg font-bold shadow-inner">
            🎛️
          </span>
          <div>
            <h4 className="text-cyan-300 font-black text-sm md:text-base flex items-center gap-1.5">
              مختبر السبب والنتيجة الحي (Cause & Effect)
            </h4>
            <p className="text-[11px] text-slate-400">
              غيّر المعامل أو الفاعل وشاهد تغير الجملة والنموذج ثلاثي الأبعاد في آن واحد!
            </p>
          </div>
        </div>

        <span className="px-2.5 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold">
          القيمة: {options && options[value - 1] ? options[value - 1] : value}
        </span>
      </div>

      {/* Live Sentence Display Box (The center stage) */}
      <div className="bg-gradient-to-br from-slate-950 to-slate-900 border-2 border-cyan-500/40 p-4 rounded-xl mb-4 text-center shadow-lg relative group">
        <div className="text-[11px] text-cyan-400/90 font-medium mb-1 flex items-center justify-center gap-1">
          <span>⚡ الجملة / الحالة الحية المتغيرة:</span>
        </div>
        <div className="text-lg md:text-2xl font-black text-white tracking-wide transition-all duration-200">
          {liveSentence}
        </div>
        <div className="mt-2 text-xs md:text-sm text-cyan-200/90 font-medium bg-cyan-950/40 py-1.5 px-3 rounded-lg border border-cyan-500/20 inline-block">
          {liveDescription}
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-300">
          <span>{label}</span>
          <span className="text-slate-400">
            {min} ↔ {max}
          </span>
        </div>

        {/* Range Slider */}
        <div className="relative flex items-center">
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full h-3 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          />
        </div>

        {/* Quick Stepper Buttons */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => onChange(Math.max(min, value - step))}
            disabled={value <= min}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-200 border border-slate-700 transition-colors flex items-center gap-1"
          >
            <span>➖ نقص</span>
          </button>

          {/* Preset Buttons if options exist */}
          {options && options.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto py-1 px-1">
              {options.map((opt, idx) => {
                const optVal = idx + 1;
                const isActive = value === optVal;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onChange(optVal)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30 font-black'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => onChange(Math.min(max, value + step))}
            disabled={value >= max}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-200 border border-slate-700 transition-colors flex items-center gap-1"
          >
            <span>➕ زيـد</span>
          </button>
        </div>
      </div>

      {/* Teacher Smart Board Indicator */}
      {isTeacherMode && (
        <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-cyan-400/80 flex items-center justify-between">
          <span>📺 وضع السبورة الذكية مفعّل: استجابة فورية للمس المباشر من الطلاب</span>
          <span className="animate-pulse">● متصل بالحاسوب</span>
        </div>
      )}
    </div>
  );
};
