import React, { useState } from 'react';
import { LivingBookLesson } from './livingBookTypes';
import { X, Award, AlertTriangle, Users, CheckCircle2, BarChart3, HelpCircle, ArrowRight } from 'lucide-react';

interface LivingBookReportsModalProps {
  lesson: LivingBookLesson;
  onClose: () => void;
}

export const LivingBookReportsModal: React.FC<LivingBookReportsModalProps> = ({
  lesson,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'questions' | 'struggling'>('overview');
  const reports = lesson.reports;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5" dir="rtl">
      <div className="bg-[#070d1e] border border-cyan-500/40 rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-[0_10px_50px_rgba(0,240,255,0.15)] overflow-hidden text-white animate-fadeIn">
        
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-white/10 bg-gradient-to-r from-cyan-950/60 via-slate-900 to-[#070d1e] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center justify-center text-2xl shadow-lg shadow-cyan-500/20">
              📊
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white">
                  تقارير أداء الدرس (لوحة الأستاذ)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  {lesson.subject} • {lesson.grade}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 font-medium truncate max-w-md">
                {lesson.title}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors border border-white/5"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Nav */}
        <div className="flex items-center gap-2 px-6 pt-4 border-b border-white/10 bg-slate-900/50">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'overview'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 size={15} />
            <span>نظرة عامة ومعدل الإكمال</span>
          </button>

          <button
            onClick={() => setActiveTab('questions')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'questions'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <HelpCircle size={15} />
            <span>تحليل الأسئلة والأخطاء الشائعة</span>
          </button>

          <button
            onClick={() => setActiveTab('struggling')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'struggling'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlertTriangle size={15} />
            <span>الطلاب المتعثرون ({reports.strugglingStudents.length})</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 no-scrollbar flex-1">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-bold text-slate-400">نسبة إكمال الدرس</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-2xl sm:text-3xl font-black text-cyan-400">{reports.completionRate}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${reports.completionRate}%` }} />
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-bold text-slate-400">صواب من أول محاولة</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-2xl sm:text-3xl font-black text-emerald-400">{reports.firstAttemptAccuracy}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${reports.firstAttemptAccuracy}%` }} />
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-bold text-slate-400">الطلاب الذين أتموا</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-2xl sm:text-3xl font-black text-purple-400">{reports.totalStudentsCompleted}</span>
                    <span className="text-xs text-slate-400">طالب</span>
                  </div>
                  <span className="text-[10px] text-purple-300 mt-2">من أصل {reports.totalAttempts} محاولة</span>
                </div>

                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-bold text-slate-400">حالات التعثر</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-2xl sm:text-3xl font-black text-amber-400">{reports.strugglingStudents.length}</span>
                    <span className="text-xs text-slate-400">طلاب بحاجة لدعم</span>
                  </div>
                  <span className="text-[10px] text-amber-300 mt-2">وقعوا في الخطأ الشائع</span>
                </div>
              </div>

              {/* Major Common Misconception Highlight */}
              {reports.mostCommonMisconception && (
                <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-amber-950/30 border border-amber-500/40 rounded-2xl p-4 sm:p-5 space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                    <AlertTriangle size={16} />
                    <span>أكثر خطأ شائع وقع فيه طلاب الصف في هذا الدرس:</span>
                    <span className="mr-auto px-2 py-0.5 rounded-full bg-amber-500/20 text-[10px]">
                      {reports.mostCommonMisconception.frequencyPercent}% من الطلاب وقعوا فيه
                    </span>
                  </div>

                  <p className="text-sm font-black text-white bg-black/30 p-3 rounded-xl border border-white/5">
                    "{reports.mostCommonMisconception.misconceptionText}"
                  </p>

                  <div className="text-xs text-slate-300 leading-relaxed pt-1">
                    <span className="text-amber-300 font-bold">لماذا أخطأ الطلاب؟ </span>
                    {reports.mostCommonMisconception.why}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'questions' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                توزيع إجابات الطلاب على كل سؤال في صفحات التوقع وتمارين الكتاب، لمعرفة ما يحتاج لإعادة شرح في الحصة:
              </p>

              {reports.questionsBreakdown.map((q, idx) => (
                <div key={idx} className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-300 text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <h4 className="text-xs sm:text-sm font-bold text-white">
                        {q.question}
                      </h4>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                      دقة أول مرة: {q.firstAttemptAccuracy}%
                    </span>
                  </div>

                  {/* Options Distribution */}
                  <div className="space-y-2 pt-2 border-t border-white/5">
                    {q.optionsCounts.map((opt, oIdx) => (
                      <div key={oIdx} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className={`font-medium ${opt.isMisconception ? 'text-amber-300 flex items-center gap-1' : 'text-slate-300'}`}>
                            {opt.isMisconception && '⚠️ '}
                            {opt.text}
                          </span>
                          <span className="font-bold text-slate-400">{opt.percent}% ({opt.count} طالب)</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              opt.isMisconception
                                ? 'bg-amber-400'
                                : opt.percent > 50
                                ? 'bg-emerald-400'
                                : 'bg-slate-600'
                            }`}
                            style={{ width: `${opt.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'struggling' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  قائمة الطلاب الذين تعثروا أو اختاروا المفاهيم الخاطئة مراراً، لجدولة جلسة علاجية:
                </p>
                <span className="text-xs font-bold text-amber-400">
                  إجمالي المتعثرين: {reports.strugglingStudents.length}
                </span>
              </div>

              {reports.strugglingStudents.length === 0 ? (
                <div className="text-center py-10 bg-slate-900/40 rounded-2xl border border-white/5">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2 opacity-80" />
                  <p className="text-xs font-bold text-white">ممتاز! لا يوجد طلاب متعثرون في هذا الدرس.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {reports.strugglingStudents.map((student, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-900/80 border border-white/10 hover:border-amber-500/40 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-600 to-orange-500 text-white font-black flex items-center justify-center text-sm shadow-md">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs sm:text-sm font-bold text-white">{student.name}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-white/5">
                              {student.grade}
                            </span>
                          </div>
                          <div className="text-[11px] text-amber-300/90 mt-0.5 flex items-center gap-1">
                            <span>الخطأ الشائع:</span>
                            <span className="font-medium underline decoration-amber-500/40">
                              {student.misconceptionsEncountered.join('، ')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-white/5">
                        <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          {student.errorCount} محاولات خاطئة
                        </span>
                        <span className="text-[10px] text-slate-500">{student.lastActivity}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>💡</span>
            <span>التقارير تتحدث لحظياً مع كل محاولة يقوم بها الطلاب.</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
