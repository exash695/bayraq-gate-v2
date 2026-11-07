import React from 'react';

export interface StudentAttemptRecord {
  id: string;
  timestamp: string;
  pageNumber: number;
  question: string;
  selectedOption: string;
  isCorrect: boolean;
  isMisconception: boolean;
}

interface TeacherMisconceptionStatsProps {
  attempts: StudentAttemptRecord[];
  onClear: () => void;
  onClose: () => void;
}

export const TeacherMisconceptionStats: React.FC<TeacherMisconceptionStatsProps> = ({
  attempts,
  onClear,
  onClose
}) => {
  const total = attempts.length;
  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const misconceptionCount = attempts.filter((a) => a.isMisconception).length;
  const otherWrongCount = Math.max(0, total - correctCount - misconceptionCount);

  const misconceptionPercent = total > 0 ? Math.round((misconceptionCount / total) * 100) : 0;
  const correctPercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-purple-500/40 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-fadeIn text-right">
        {/* Header */}
        <div className="p-4 md:p-5 border-b border-slate-800 bg-gradient-to-r from-purple-950/60 to-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center justify-center text-xl">
              📊
            </span>
            <div>
              <h3 className="text-base md:text-lg font-black text-white">
                رادار الأخطاء الشائعة في الفصل (لوحة الأستاذ)
              </h3>
              <p className="text-xs text-purple-300/80">
                تشخيص فوري للأفكار المشوشة لمعالجتها في الحصة القادمة
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-lg transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 md:p-6 overflow-y-auto space-y-5">
          {/* Metrics Overview */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800 text-center">
              <div className="text-[11px] text-slate-400 font-medium">إجمالي التوقعات</div>
              <div className="text-xl md:text-2xl font-black text-white mt-1">{total}</div>
            </div>

            <div className="bg-emerald-950/40 p-3 rounded-xl border border-emerald-500/30 text-center">
              <div className="text-[11px] text-emerald-300 font-medium">التوقعات الصحيحة</div>
              <div className="text-xl md:text-2xl font-black text-emerald-400 mt-1">
                {correctPercent}% <span className="text-xs font-normal text-emerald-300">({correctCount})</span>
              </div>
            </div>

            <div className="bg-red-950/40 p-3 rounded-xl border border-red-500/40 text-center">
              <div className="text-[11px] text-red-300 font-medium">الوقوع في الخطأ الشائع</div>
              <div className="text-xl md:text-2xl font-black text-red-400 mt-1">
                {misconceptionPercent}% <span className="text-xs font-normal text-red-300">({misconceptionCount})</span>
              </div>
            </div>
          </div>

          {/* Teacher Action Plan / Next Class Recommendation */}
          <div className="p-4 rounded-xl bg-purple-950/50 border border-purple-500/40 space-y-2">
            <h4 className="text-sm font-black text-purple-200 flex items-center gap-1.5">
              <span>🎯 خطة العلاج السريع للحصة القادمة:</span>
            </h4>
            {misconceptionPercent >= 40 ? (
              <p className="text-xs text-purple-300 leading-relaxed">
                🚨 <strong className="text-amber-300">تنبيه تربوي:</strong> أكثر من {misconceptionPercent}% من الطلاب انزلقوا نحو الخطأ الشائع. يُوصى ببدء الدرس القادم بـ "ميزان الإعراب الحركي" أو "مقارنة ثنائية" وكتابة الخطأ الشائع على السبورة باللون الأحمر، وطلب تعليله من الطلاب أنفسهم قبل الشرح النظري.
              </p>
            ) : total === 0 ? (
              <p className="text-xs text-slate-400">
                لم يتم تسجيل أي توقعات بعد من الطلاب في هذه الجلسة. اطلب من الطلاب فتح الكتاب الحي وتحديد توقعهم وسحب اللسان الورقي.
              </p>
            ) : (
              <p className="text-xs text-emerald-300 leading-relaxed">
                ✅ استيعاب الفصل ممتاز! نسبة التوقعات الصحيحة مرتفعة. يمكنك الانتقال إلى التطبيقات المتقدمة والأسئلة الوزارية المركبة.
              </p>
            )}
          </div>

          {/* Attempts Log */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 mb-2 flex items-center justify-between">
              <span>سجل التوقعات الأخير:</span>
              {total > 0 && (
                <button
                  onClick={onClear}
                  className="text-[11px] text-red-400 hover:text-red-300 underline"
                >
                  إعادة تعيين السجل
                </button>
              )}
            </h4>

            {attempts.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-slate-800">
                لا توجد سجلات حالياً
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {attempts.slice(-15).reverse().map((att) => (
                  <div
                    key={att.id}
                    className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                      att.isCorrect
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200'
                        : att.isMisconception
                        ? 'bg-red-950/30 border-red-500/40 text-red-200'
                        : 'bg-slate-800/40 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="flex-1 truncate">
                      <span className="font-bold ml-1 text-slate-400">ص {att.pageNumber}:</span>
                      <span>{att.selectedOption}</span>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        att.isCorrect
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : att.isMisconception
                          ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {att.isCorrect ? 'صحيح ✓' : att.isMisconception ? 'خطأ شائع ⚠️' : 'غير صحيح'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/70 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors"
          >
            إغلاق ومتابعة الدرس
          </button>
        </div>
      </div>
    </div>
  );
};
