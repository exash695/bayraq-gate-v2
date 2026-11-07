import React, { useState, useMemo } from 'react';
import { 
  LivingBookLesson, 
  LivingBookSubject, 
  LivingBookGrade,
  LivingBookLessonStatus 
} from './livingBookTypes';
import { 
  Search, 
  BookOpen, 
  Plus, 
  Award, 
  BarChart3, 
  MoreVertical, 
  Eye, 
  Copy, 
  Archive, 
  Trash2, 
  Bell,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Layers,
  ShieldCheck
} from 'lucide-react';
import { safeStorage } from '../../lib/storage';

interface LivingBookLibraryProps {
  lessons: LivingBookLesson[];
  isTeacher?: boolean;
  onOpenLesson: (lesson: LivingBookLesson) => void;
  onOpenNewLessonWizard: () => void;
  onOpenAssetManager?: () => void;
  onOpenAcceptanceSuite?: () => void;
  onApproveLesson?: (lessonId: string) => void;
  onOpenReports: (lesson: LivingBookLesson) => void;
  onDuplicateLesson?: (lesson: LivingBookLesson) => void;
  onToggleArchiveLesson?: (lessonId: string) => void;
  onDeleteLesson?: (lessonId: string) => void;
}

// Mayadeen Section Exact Subject Navigation Items (Matching Screenshot 2)
const MAYADEEN_SUBJECTS = [
  { id: 'all', name: 'كل المواد', shortName: 'الكل', icon: '📚', color: 'cyan' },
  { id: 'التربية الإسلامية', name: 'التربية الإسلامية', shortName: 'الإسلامية', icon: '📖', color: 'emerald' },
  { id: 'اللغة العربية', name: 'اللغة العربية', shortName: 'العربية', icon: '🖋️', color: 'amber' },
  { id: 'اللغة الإنكليزية', name: 'اللغة الانجليزية', shortName: 'الانجليزية', icon: '𝛢', color: 'blue' },
  { id: 'الرياضيات', name: 'الرياضيات', shortName: 'الرياضيات', icon: '🧮', color: 'orange' },
  { id: 'علم الأحياء', name: 'علم الأحياء / العلوم', shortName: 'العلوم', icon: '🔬', color: 'teal' },
  { id: 'الفيزياء', name: 'الفيزياء', shortName: 'الفيزياء', icon: '⚡', color: 'sky' },
  { id: 'الكيمياء', name: 'الكيمياء', shortName: 'الكيمياء', icon: '🧪', color: 'purple' },
  { id: 'التاريخ والجغرافيا', name: 'الاجتماعيات', shortName: 'الاجتماعيات', icon: '🧭', color: 'rose' },
];

export const LivingBookLibrary: React.FC<LivingBookLibraryProps> = ({
  lessons,
  isTeacher = false,
  onOpenLesson,
  onOpenNewLessonWizard,
  onOpenAssetManager,
  onOpenAcceptanceSuite,
  onApproveLesson,
  onOpenReports,
  onDuplicateLesson,
  onToggleArchiveLesson,
  onDeleteLesson
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [activeMenuLessonId, setActiveMenuLessonId] = useState<string | null>(null);

  // Track seen lesson IDs for notification badges via safeStorage
  const [seenLessonIds, setSeenLessonIds] = useState<string[]>(() => {
    try {
      const saved = safeStorage.getItem('seen_living_book_lessons');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn("Could not read seen living book lessons:", e);
    }
    return [];
  });

  const markSubjectLessonsAsSeen = (subjectName: string) => {
    const subjectLessonIds = lessons
      .filter((l) => subjectName === 'all' || l.subject === subjectName)
      .map((l) => l.id);

    const updated = Array.from(new Set([...seenLessonIds, ...subjectLessonIds]));
    setSeenLessonIds(updated);
    safeStorage.setItem('seen_living_book_lessons', JSON.stringify(updated));
  };

  const getUnseenCountForSubject = (subjectId: string) => {
    if (subjectId === 'all') {
      return lessons.filter((l) => !seenLessonIds.includes(l.id)).length;
    }
    return lessons.filter((l) => (l.subject === subjectId || (subjectId === 'علم الأحياء' && l.subject.includes('أحياء'))) && !seenLessonIds.includes(l.id)).length;
  };

  const [isSidebarExpanded, setIsSidebarExpanded] = useState<boolean>(true);

  // Filter lessons
  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      const matchSearch = (
        l.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (l.unit || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
      const matchSubject = selectedSubject === 'all' || l.subject === selectedSubject || (selectedSubject === 'علم الأحياء' && l.subject.includes('أحياء'));
      const matchGrade = isTeacher ? (selectedGrade === 'all' || l.grade === selectedGrade) : true;
      // Phase 9 Strict Rule: Never show a lesson to students unless it is published AND teacherApproved !== false
      const matchStatus = isTeacher
        ? (selectedStatus === 'all' || l.status === selectedStatus)
        : (l.status === 'published' && l.teacherApproved !== false);
      return matchSearch && matchSubject && matchGrade && matchStatus;
    });
  }, [lessons, searchTerm, selectedSubject, selectedGrade, selectedStatus, isTeacher]);

  const uniqueSubjects = useMemo(() => {
    return Array.from(new Set(lessons.map(l => l.subject)));
  }, [lessons]);

  const uniqueGrades = useMemo(() => {
    return Array.from(new Set(lessons.map(l => l.grade)));
  }, [lessons]);

  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubject(subjectId);
    markSubjectLessonsAsSeen(subjectId);
  };

  const handleLessonOpenClick = (lesson: LivingBookLesson) => {
    markSubjectLessonsAsSeen(lesson.subject);
    onOpenLesson(lesson);
  };

  return (
    <div className="w-full flex flex-col gap-6 text-white" dir="rtl">
      
      {/* Top Banner & Control Deck */}
      <div className="bg-gradient-to-r from-[#070e24] via-[#0b1536] to-[#060a1d] border border-cyan-500/30 rounded-3xl p-5 sm:p-6 shadow-[0_4px_30px_rgba(0,240,255,0.12)]">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-600 via-sky-500 to-indigo-600 flex items-center justify-center text-3xl shadow-xl shadow-cyan-500/25 shrink-0">
              🌌
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-white to-sky-300">
                  مكتبة «الكتاب الحي» ثلاثي الأبعاد
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold">
                  مناهج العراق 🇮🇶
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                ينقل الدرس من صفحة تُقرأ إلى تجربة ثلاثية الأبعاد يصنعها الطالب بلمسة، مع كشف الخطأ الشائع ومتحكم السبب والنتيجة.
              </p>
            </div>
          </div>

          {/* Action buttons for teachers & asset library management */}
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {onOpenAcceptanceSuite && (
              <button
                type="button"
                onClick={onOpenAcceptanceSuite}
                className="w-full sm:w-auto px-4 py-3 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 font-black text-xs sm:text-sm flex items-center justify-center gap-2 border border-sky-500/40 shadow-lg shadow-sky-500/10 transition-all active:scale-95 cursor-pointer"
              >
                <Award size={18} className="text-sky-400" />
                <span>فحص معايير القبول (12/12) ✓</span>
              </button>
            )}
            {onOpenAssetManager && (
              <button
                type="button"
                onClick={onOpenAssetManager}
                className="w-full sm:w-auto px-4 py-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-black text-xs sm:text-sm flex items-center justify-center gap-2 border border-emerald-500/40 shadow-lg shadow-emerald-500/10 transition-all active:scale-95 cursor-pointer"
              >
                <ShieldCheck size={18} className="text-emerald-400" />
                <span>لوحة إدارة مكتبة الأصول 🛡️</span>
              </button>
            )}
            {isTeacher && (
              <button
                onClick={onOpenNewLessonWizard}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-500 text-black font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-500/25 transition-all active:scale-95 border border-amber-300/50 cursor-pointer"
              >
                <Sparkles size={18} />
                <span>+ محادثة مع كلود لإنشاء كتاب حي ✨</span>
              </button>
            )}
          </div>
        </div>

        {/* Search Bar Row (Cleaned: Dropdowns completely removed for teachers as requested) */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 absolute right-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث بالعنوان أو المفهوم أو الوحدة..."
              className="w-full pr-10 pl-3 py-2 rounded-xl bg-slate-900/90 border border-white/10 text-white text-xs font-medium focus:outline-none focus:border-cyan-400 placeholder:text-slate-500"
            />
          </div>

          {/* Specialty Badge */}
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
            <span className="px-3.5 py-1.5 rounded-xl bg-cyan-950/60 border border-cyan-500/30 flex items-center gap-2">
              <Sparkles size={14} className="text-cyan-400" />
              <span>{isTeacher ? 'جميع دروس المادة والصف موجهة لطلابك تلقائياً' : `المادة الحالية: ${selectedSubject === 'all' ? 'جميع المواد الدراسية' : selectedSubject}`}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Container with Right Vertical Subject Sidebar (Exact Mayadeen Style) */}
      <div className="flex flex-row items-start gap-4 relative">
        
        {/* Main Cards Content Area */}
        <div className="flex-1 w-full min-w-0">
          {filteredLessons.length === 0 ? (
            <div className="bg-slate-900/40 border border-white/5 rounded-3xl p-12 text-center space-y-3">
              <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">لا توجد دروس متاحة في هذه المادة حالياً</h3>
              <p className="text-xs text-slate-400">
                عند إضافة دروس جديدة من قبل الأستاذ ستظهر مباشرة هنا مع إشعار تنبيه.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredLessons.map((lesson) => {
                const hasStarted = (lesson.userProgressPercent || 0) > 0;
                const isCompleted = (lesson.userProgressPercent || 0) >= 100;
                const isUnseen = !seenLessonIds.includes(lesson.id);

                return (
                  <div
                    key={lesson.id}
                    className="group relative bg-[#070e24] hover:bg-[#0a1435] border border-white/10 hover:border-cyan-500/50 rounded-3xl p-5 flex flex-col justify-between shadow-xl hover:shadow-[0_8px_30px_rgba(0,240,255,0.15)] transition-all duration-300"
                  >
                    {/* Unseen Lesson Ribbon */}
                    {isUnseen && !isTeacher && (
                      <div className="absolute top-3 left-3 z-10">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/90 text-white border border-rose-300/40 shadow-lg shadow-rose-500/40 animate-pulse flex items-center gap-1">
                          <Bell size={10} />
                          <span>درس جديد!</span>
                        </span>
                      </div>
                    )}

                    {/* Card Top Header */}
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shadow-sm"
                            style={{ backgroundColor: lesson.coverColor || '#0284c7' }}
                          >
                            {lesson.subject}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-white/5">
                            {lesson.grade}
                          </span>
                          {(lesson.standaloneHtmlUrl || lesson.customHtmlCode) && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 shadow-sm">
                              ✨ كتاب كلود تفاعلي
                            </span>
                          )}
                          {isTeacher && (
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              lesson.status === 'published'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : lesson.status === 'draft'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-slate-700 text-slate-400'
                            }`}>
                              {lesson.status === 'published' ? 'منشور' : lesson.status === 'draft' ? 'مسودة' : 'مؤرشف'}
                            </span>
                          )}
                        </div>

                        {/* Teacher Menu */}
                        {isTeacher && (
                          <div className="relative">
                            <button
                              onClick={() => setActiveMenuLessonId(activeMenuLessonId === lesson.id ? null : lesson.id)}
                              className="w-7 h-7 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
                            >
                              <MoreVertical size={14} />
                            </button>

                            {activeMenuLessonId === lesson.id && (
                              <div className="absolute left-0 top-8 z-30 w-44 bg-[#0a1330] border border-cyan-500/40 rounded-2xl p-1.5 shadow-2xl space-y-1 animate-fadeIn">
                                <button
                                  onClick={() => {
                                    setActiveMenuLessonId(null);
                                    handleLessonOpenClick(lesson);
                                  }}
                                  className="w-full px-3 py-1.5 rounded-xl text-right text-xs font-bold text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-300 flex items-center gap-2"
                                >
                                  <Eye size={13} />
                                  <span>معاينة وتعديل الدرس</span>
                                </button>

                                {(lesson.status === 'draft' || lesson.teacherApproved === false) && onApproveLesson && (
                                  <button
                                    onClick={() => {
                                      setActiveMenuLessonId(null);
                                      onApproveLesson(lesson.id);
                                    }}
                                    className="w-full px-3 py-1.5 rounded-xl text-right text-xs font-black text-emerald-300 hover:bg-emerald-500/20 flex items-center gap-2"
                                  >
                                    <ShieldCheck size={13} />
                                    <span>اعتماد ونشر للطلاب ✓</span>
                                  </button>
                                )}

                                <button
                                  onClick={() => {
                                    setActiveMenuLessonId(null);
                                    onOpenReports(lesson);
                                  }}
                                  className="w-full px-3 py-1.5 rounded-xl text-right text-xs font-bold text-slate-200 hover:bg-purple-500/20 hover:text-purple-300 flex items-center gap-2"
                                >
                                  <BarChart3 size={13} />
                                  <span>تقارير الطلاب</span>
                                </button>

                                {onDuplicateLesson && (
                                  <button
                                    onClick={() => {
                                      setActiveMenuLessonId(null);
                                      onDuplicateLesson(lesson);
                                    }}
                                    className="w-full px-3 py-1.5 rounded-xl text-right text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                                  >
                                    <Copy size={13} />
                                    <span>تكرار الدرس</span>
                                  </button>
                                )}

                                {onToggleArchiveLesson && (
                                  <button
                                    onClick={() => {
                                      setActiveMenuLessonId(null);
                                      onToggleArchiveLesson(lesson.id);
                                    }}
                                    className="w-full px-3 py-1.5 rounded-xl text-right text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                                  >
                                    <Archive size={13} />
                                    <span>{lesson.status === 'archived' ? 'إلغاء الأرشفة' : 'أرشفة الدرس'}</span>
                                  </button>
                                )}

                                {onDeleteLesson && (
                                  <button
                                    onClick={() => {
                                      setActiveMenuLessonId(null);
                                      onDeleteLesson(lesson.id);
                                    }}
                                    className="w-full px-3 py-1.5 rounded-xl text-right text-xs font-bold text-red-400 hover:bg-red-500/20 flex items-center gap-2"
                                  >
                                    <Trash2 size={13} />
                                    <span>حذف الدرس</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Title & Unit */}
                      <h3 className="text-base sm:text-lg font-black text-white group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">
                        {lesson.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 font-medium truncate">
                        {lesson.unit} {lesson.lessonNumber ? `• ${lesson.lessonNumber}` : ''}
                      </p>
                    </div>

                    {/* Progress Ring & XP Info */}
                    <div className="my-4 pt-3 border-t border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="relative w-11 h-11 flex items-center justify-center">
                          <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                            <path
                              className="text-slate-800"
                              strokeWidth="3.5"
                              stroke="currentColor"
                              fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                            <path
                              className={isCompleted ? "text-emerald-400" : "text-cyan-400"}
                              strokeDasharray={`${lesson.userProgressPercent || 0}, 100`}
                              strokeWidth="3.5"
                              strokeLinecap="round"
                              stroke="currentColor"
                              fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                          </svg>
                          <span className="absolute text-[10px] font-black text-white">
                            {lesson.userProgressPercent || 0}%
                          </span>
                        </div>

                        <div>
                          <span className="text-[10px] text-slate-400 block font-bold">
                            {isCompleted ? 'مكتمل بالكامل' : hasStarted ? 'قيد التعلم' : 'لم يبدأ بعد'}
                          </span>
                          <span className="text-xs font-bold text-slate-200">
                            {lesson.pages.length} صفحات تفاعلية
                          </span>
                        </div>
                      </div>

                      <div className="bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-2xl flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-400" />
                        <div className="text-right">
                          <span className="text-[11px] font-black text-amber-300">
                            +{lesson.userEarnedXp || 0} / {lesson.totalXp} XP
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Primary Button */}
                    <div className="space-y-2">
                      <button
                        onClick={() => handleLessonOpenClick(lesson)}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 transition-all cursor-pointer group-hover:scale-[1.01]"
                      >
                        <BookOpen size={15} />
                        <span>
                          {hasStarted ? `تابع من صفحة ${(lesson.lastReadPageIndex || 0) + 1}` : 'افتح الكتاب الحي 📖'}
                        </span>
                      </button>

                      {isTeacher && (
                        <button
                          onClick={() => onOpenReports(lesson)}
                          className="w-full py-1.5 rounded-xl bg-purple-950/40 hover:bg-purple-900/40 border border-purple-500/30 text-purple-300 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <BarChart3 size={13} />
                          <span>تقارير إتقان الصف والطلاب المتعثرين</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Vertical Subject Sidebar (Collapsible & Expandable Mayadeen Style for Students) */}
        {!isTeacher && (
          <aside
            className={`shrink-0 bg-[#070e24]/95 border border-purple-500/30 rounded-3xl p-3 flex flex-col gap-3 shadow-2xl sticky top-4 z-20 transition-all duration-300 ${
              isSidebarExpanded ? 'w-56 sm:w-64' : 'w-16 sm:w-20 items-center'
            }`}
          >
            {/* Top Toggle Header */}
            <div className={`flex items-center justify-between w-full ${!isSidebarExpanded ? 'flex-col gap-2' : ''}`}>
              {isSidebarExpanded && (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  <span className="text-xs font-black text-cyan-200">مواد الصف الدراسية</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsSidebarExpanded((prev) => !prev)}
                className="w-9 h-9 rounded-2xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 flex items-center justify-center text-purple-300 shadow-md transition-all cursor-pointer active:scale-95"
                title={isSidebarExpanded ? "طي قائمة المواد" : "توسيع شريط المواد"}
              >
                {isSidebarExpanded ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
              </button>
            </div>

            <div className="w-full h-[1px] bg-white/10 my-0.5" />

            {/* Vertical Subject Stack Buttons */}
            <div className="flex flex-col gap-2 w-full overflow-y-auto no-scrollbar max-h-[75vh]">
              {MAYADEEN_SUBJECTS.map((sub) => {
                const isSelected = selectedSubject === sub.id;
                const unseenCount = getUnseenCountForSubject(sub.id);

                return (
                  <button
                    key={sub.id}
                    onClick={() => handleSelectSubject(sub.id)}
                    className={`group relative py-2.5 px-3 rounded-2xl flex items-center gap-3 transition-all duration-300 cursor-pointer ${
                      !isSidebarExpanded ? 'justify-center w-12 sm:w-14 mx-auto py-2 px-1 flex-col gap-1' : 'w-full'
                    } ${
                      isSelected
                        ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 text-white shadow-[0_0_20px_rgba(168,85,247,0.5)] border border-purple-300 scale-[1.02]'
                        : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-white/10 hover:border-purple-400/50'
                    }`}
                    title={sub.name}
                  >
                    {/* Unread Notification Badge */}
                    {unseenCount > 0 && (
                      <span className={`absolute rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow-lg animate-bounce border border-white ${
                        isSidebarExpanded ? '-top-1.5 -right-1.5 px-2 py-0.5' : '-top-1 -right-1 w-4 h-4'
                      }`}>
                        {unseenCount}
                      </span>
                    )}

                    {/* Subject Icon */}
                    <span className="text-xl shrink-0 group-hover:scale-110 transition-transform">
                      {sub.icon}
                    </span>

                    {/* Subject Text Label */}
                    {isSidebarExpanded ? (
                      <div className="flex flex-col text-right min-w-0 flex-1">
                        <span className={`text-xs font-black truncate ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                          {sub.name}
                        </span>
                      </div>
                    ) : (
                      <span className={`text-[9px] font-black leading-none truncate max-w-full ${
                        isSelected ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                      }`}>
                        {sub.shortName}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>
        )}

      </div>
    </div>
  );
};
