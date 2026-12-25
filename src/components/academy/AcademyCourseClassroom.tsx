import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Play,
  Lock,
  FileText,
  ExternalLink,
  CheckCircle2,
  Zap,
  FileCheck2,
  Radio,
  MessageSquare,
  Send,
  GraduationCap,
  Award,
  Layers,
  Bell,
  Timer,
  BookOpen,
  ShieldCheck,
  AlertCircle,
  MapPin,
  Phone,
  KeyRound,
} from 'lucide-react';
import {
  AcademyCourseDoc,
  AcademyExam,
  AcademyLecture,
  AcademyQAItem,
  AcademyStudentGrant,
  AcademyStudentProfile,
  buildWhatsAppOrderUrl,
  hasAnyCourseAccess,
  hasChapterAccess,
  hasFullCourseAccess,
  hasLectureAccess,
} from '../../types/academy';
import { getOrCreateDeviceId } from '../../services/customAuthService';

interface AcademyCourseClassroomProps {
  course: AcademyCourseDoc;
  isUnlocked: boolean;
  studentProfile?: AcademyStudentProfile | null;
  studentId?: string;
  studentName?: string;
  studentGrade?: string;
  studentCode?: string;
  orderWhatsAppNumber?: string;
  initialShowActivateModal?: boolean;
  onClose: () => void;
  onRequestActivate?: () => void;
  onCourseUnlocked?: (unlockedCourseId: string, code: string, grant?: AcademyStudentGrant) => void;
  onOpenBookstores?: () => void;
  onOpenOnlineOrder?: () => void;
  onCourseUpdated?: (updated: AcademyCourseDoc) => void;
}

type ClassroomTab = 'curriculum' | 'exams' | 'live' | 'qa';

export const AcademyCourseClassroom: React.FC<AcademyCourseClassroomProps> = ({
  course: initialCourse,
  isUnlocked,
  studentProfile,
  studentId,
  studentName,
  studentGrade,
  studentCode,
  orderWhatsAppNumber,
  initialShowActivateModal = false,
  onClose,
  onRequestActivate,
  onCourseUnlocked,
  onOpenBookstores,
  onOpenOnlineOrder,
  onCourseUpdated,
}) => {
  const [course, setCourse] = useState<AcademyCourseDoc>(initialCourse);
  const [activeTab, setActiveTab] = useState<ClassroomTab>('curriculum');
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const [showActivateModal, setShowActivateModal] = useState<boolean>(
    Boolean(initialShowActivateModal && !isUnlocked)
  );
  const [activateCodeInput, setActivateCodeInput] = useState('');
  const [activateError, setActivateError] = useState('');
  const [activateSuccess, setActivateSuccess] = useState('');
  const [isRedeeming, setIsRedeeming] = useState(false);

  const courseKey = course.instructorId || course.id;
  const isFullyUnlocked = Boolean(isUnlocked || hasFullCourseAccess(studentProfile, courseKey));
  const hasAnySubscription = Boolean(isFullyUnlocked || hasAnyCourseAccess(studentProfile, courseKey));

  const isChapterOpen = (chapterId: string) =>
    Boolean(isFullyUnlocked || hasChapterAccess(studentProfile, courseKey, chapterId));

  const isLectureOpen = (chapterId: string, lectureId: string, isFreePreview?: boolean) =>
    Boolean(
      isFreePreview ||
        isFullyUnlocked ||
        hasLectureAccess(studentProfile, courseKey, chapterId, lectureId, isFreePreview)
    );

  const openActivationFlow = () => {
    setActivateError('');
    setActivateSuccess('');
    setShowActivateModal(true);
  };

  const handleRedeemCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = activateCodeInput.trim().toUpperCase();
    if (!clean) {
      setActivateError('يرجى إدخال كود اشتراك هذه الدورة');
      return;
    }
    if (!studentId) {
      setActivateError('يرجى تسجيل اسم الطالب والصف الدراسي أولاً قبل تفعيل الكود');
      return;
    }
    const deviceId = getOrCreateDeviceId();
    setIsRedeeming(true);
    setActivateError('');
    setActivateSuccess('');
    try {
      const res = await fetch('/api/academy/redeem-course-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-device-id': deviceId,
        },
        body: JSON.stringify({
          code: clean,
          courseId: courseKey,
          studentId,
          deviceId,
          studentName: studentName || undefined,
          studentGrade: studentGrade || course.grade || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setActivateError(data?.message || 'تعذر تفعيل الكود، يرجى التأكد من صحته');
        return;
      }

      const unlockedId = String(data.unlockedCourseId || courseKey);
      const scopeType = data.scopeType || 'course';
      const scopeTitle = data.scopeTitle || 'الدورة الكاملة';
      const redeemedGrant: AcademyStudentGrant = data.grant || {
        courseId: unlockedId,
        scopeType,
        scopeId: data.scopeId,
        scopeTitle,
        code: clean,
        redeemedAt: new Date().toISOString(),
      };

      setActivateSuccess(
        data.isAllAccess
          ? 'تم تفعيل الباقة الشاملة بنجاح! جميع دورات الأكاديمية مفتوحة لك الآن.'
          : scopeType === 'course'
          ? 'تم تفعيل الدورة الكاملة بنجاح! جميع المحاضرات والاختبارات مفتوحة لك الآن.'
          : `تم تفعيل «${scopeTitle}» بنجاح! يمكنك المشاهدة الآن.`
      );
      setActivateCodeInput('');
      onCourseUnlocked?.(unlockedId, clean, redeemedGrant);
      window.setTimeout(() => {
        setShowActivateModal(false);
        setActivateSuccess('');
      }, 950);
    } catch {
      setActivateError('تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى');
    } finally {
      setIsRedeeming(false);
    }
  };

  // Flatten lectures to select first playable lecture automatically
  const allLectures = useMemo(() => {
    const items: { chapterId: string; chapterTitle: string; lecture: AcademyLecture }[] = [];
    for (const ch of course.chapters || []) {
      for (const lec of ch.lectures || []) {
        items.push({ chapterId: ch.id, chapterTitle: ch.title, lecture: lec });
      }
    }
    return items;
  }, [course.chapters]);

  const [selectedLectureId, setSelectedLectureId] = useState<string | null>(() => {
    const firstPlayable = allLectures.find(item =>
      isLectureOpen(item.chapterId, item.lecture.id, item.lecture.isFreePreview)
    );
    return firstPlayable?.lecture.id || allLectures[0]?.lecture.id || null;
  });

  const activeLectureItem = useMemo(
    () => allLectures.find(i => i.lecture.id === selectedLectureId) || allLectures[0] || null,
    [allLectures, selectedLectureId]
  );

  const canPlaySelected = Boolean(
    activeLectureItem &&
      isLectureOpen(
        activeLectureItem.chapterId,
        activeLectureItem.lecture.id,
        activeLectureItem.lecture.isFreePreview
      )
  );

  // Interactive Exam Runner state
  const [runningExam, setRunningExam] = useState<AcademyExam | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [examScore, setExamScore] = useState<{ score: number; total: number; pct: number } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  // Q&A composer state
  const [qaText, setQaText] = useState('');
  const [qaSending, setQaSending] = useState(false);
  const [qaSuccess, setQaSuccess] = useState('');

  // Countdown timer for active exams / 60s challenges
  useEffect(() => {
    if (!runningExam || examSubmitted || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      handleSubmitExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft(prev => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [runningExam, examSubmitted, secondsLeft]);

  const persistCoursePatch = async (updated: AcademyCourseDoc) => {
    setCourse(updated);
    onCourseUpdated?.(updated);
    try {
      await fetch(`/api/firestore-docs/academy_courses/${encodeURIComponent(updated.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
    } catch (err) {
      console.error('[AcademyCourseClassroom] persist error:', err);
    }
  };

  // Track completed exams per student & course (persisted locally + matched against course.submissions)
  const studentAttemptKey = String(studentCode || studentId || studentName || 'guest').trim().toLowerCase();
  const completedStorageKey = `bayraq_acad_completed_exams_${studentAttemptKey}_${courseKey}`;
  const [completedExamsMap, setCompletedExamsMap] = useState<
    Record<string, { score: number; total: number; pct: number; submittedAt: string }>
  >(() => {
    try {
      const raw = localStorage.getItem(completedStorageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const getExamCompletion = (examId: string) => {
    if (completedExamsMap[examId]) return completedExamsMap[examId];
    const match = (course.submissions || []).find(sub => {
      if (sub.examId !== examId) return false;
      const subCode = String(sub.studentCode || '').trim().toLowerCase();
      const subName = String(sub.studentName || '').trim().toLowerCase();
      if (studentCode && subCode && subCode === String(studentCode).trim().toLowerCase()) return true;
      if (studentName && subName && subName === String(studentName).trim().toLowerCase()) return true;
      return false;
    });
    if (match) {
      return {
        score: Number(match.score) || 0,
        total: Number(match.total) || 1,
        pct: Number(match.percentage) || 0,
        submittedAt: match.submittedAt || '',
      };
    }
    return null;
  };

  const handleStartExam = (exam: AcademyExam) => {
    if (getExamCompletion(exam.id)) return;
    setRunningExam(exam);
    setExamAnswers({});
    setExamSubmitted(false);
    setExamScore(null);
    setSecondsLeft(exam.type === 'challenge60' ? 60 : Math.max(60, (exam.durationMinutes || 10) * 60));
  };

  const handleSubmitExam = async () => {
    if (!runningExam || examSubmitted) return;
    let correct = 0;
    for (const q of runningExam.questions) {
      if (examAnswers[q.id] === q.correctIndex) correct += 1;
    }
    const total = runningExam.questions.length || 1;
    const pct = Math.round((correct / total) * 100);
    const submittedAt = new Date().toISOString();
    setExamSubmitted(true);
    setExamScore({ score: correct, total, pct });

    setCompletedExamsMap(prev => {
      const next = {
        ...prev,
        [runningExam.id]: { score: correct, total, pct, submittedAt },
      };
      try {
        localStorage.setItem(completedStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    const newSubmission = {
      id: `sub_${Date.now()}`,
      examId: runningExam.id,
      examTitle: runningExam.title,
      studentCode: studentCode || 'GUEST',
      studentName: studentName || 'طالب الأكاديمية',
      score: correct,
      total,
      percentage: pct,
      submittedAt,
    };

    const updated: AcademyCourseDoc = {
      ...course,
      submissions: [newSubmission, ...(course.submissions || [])],
      updatedAt: submittedAt,
    };
    await persistCoursePatch(updated);
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaText.trim()) return;
    setQaSending(true);
    setQaSuccess('');
    try {
      const newQa: AcademyQAItem = {
        id: `qa_${Date.now()}`,
        lectureId: activeLectureItem?.lecture.id,
        lectureTitle: activeLectureItem?.lecture.title || course.courseTitle,
        studentName: studentName || 'طالب مشترك',
        studentCode: studentCode || 'ACAD',
        question: qaText.trim(),
        createdAt: new Date().toISOString(),
      };
      const updated: AcademyCourseDoc = {
        ...course,
        qaItems: [newQa, ...(course.qaItems || [])],
        updatedAt: new Date().toISOString(),
      };
      await persistCoursePatch(updated);
      setQaText('');
      setQaSuccess('تم إرسال سؤالك للأستاذ بنجاح، ستظهر إجابته هنا فور الرد.');
    } finally {
      setQaSending(false);
    }
  };

  const publishedExams = useMemo(
    () => (course.exams || []).filter(e => e.isPublished),
    [course.exams]
  );

  const liveNowCount = useMemo(
    () => (course.liveSessions || []).filter(s => s.status === 'live').length,
    [course.liveSessions]
  );

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const seenStorageKey = `bayraq_acad_student_seen_${studentAttemptKey}_${courseKey}`;
  const [seenTabCounts, setSeenTabCounts] = useState<Partial<Record<ClassroomTab, number>>>(() => {
    try {
      const raw = localStorage.getItem(seenStorageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const tabTotals: Record<ClassroomTab, number> = {
    curriculum: allLectures.length,
    exams: publishedExams.length,
    live: liveNowCount,
    qa: (course.qaItems || []).length,
  };

  useEffect(() => {
    const curTotal =
      activeTab === 'curriculum'
        ? allLectures.length
        : activeTab === 'exams'
        ? publishedExams.length
        : activeTab === 'live'
        ? liveNowCount
        : (course.qaItems || []).length;
    setSeenTabCounts(prev => {
      if (prev[activeTab] === curTotal) return prev;
      const next = { ...prev, [activeTab]: curTotal };
      try {
        localStorage.setItem(seenStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, [activeTab, allLectures.length, publishedExams.length, liveNowCount, course.qaItems, seenStorageKey]);

  const getTabUnread = (tab: ClassroomTab): number | undefined => {
    const total = tabTotals[tab];
    if (activeTab === tab || total <= 0) return undefined;
    const seen = seenTabCounts[tab] ?? 0;
    return total > seen ? total - seen : undefined;
  };

  const bottomNavItems: {
    id: ClassroomTab;
    label: string;
    icon: React.ComponentType<any>;
    accent: 'teal' | 'indigo' | 'rose' | 'cyan';
    count?: number;
  }[] = [
    { id: 'curriculum', label: 'المحاضرات', icon: BookOpen, accent: 'teal', count: getTabUnread('curriculum') },
    { id: 'exams', label: 'الاختبارات', icon: FileCheck2, accent: 'indigo', count: getTabUnread('exams') },
    { id: 'live', label: 'البث', icon: Radio, accent: 'rose', count: getTabUnread('live') },
    { id: 'qa', label: 'الأسئلة', icon: MessageSquare, accent: 'cyan', count: getTabUnread('qa') },
  ];

  const accentThemes = {
    teal: { bar: 'bg-teal-400', box: 'bg-teal-400/15 text-teal-300', text: 'text-teal-300' },
    indigo: { bar: 'bg-indigo-400', box: 'bg-indigo-400/15 text-indigo-300', text: 'text-indigo-300' },
    rose: { bar: 'bg-rose-400', box: 'bg-rose-400/15 text-rose-300', text: 'text-rose-300' },
    cyan: { bar: 'bg-cyan-400', box: 'bg-cyan-400/15 text-cyan-300', text: 'text-cyan-300' },
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#090F1E] flex flex-col overflow-hidden text-slate-100 font-sans" dir="rtl">
      {/* Calm Atmospheric Aurora Background */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-28 right-1/4 w-[440px] h-[300px] rounded-full bg-teal-500/10 blur-[130px]" />
        <div className="absolute top-1/3 -left-24 w-[400px] h-[320px] rounded-full bg-indigo-500/10 blur-[130px]" />
      </div>

      {/* Refined Top Header — Full Title Visible */}
      <header className="relative z-20 bg-gradient-to-l from-[#0C1730]/96 via-[#0B1224]/95 to-[#0E1A33]/96 backdrop-blur-xl border-b border-teal-400/20 shadow-[0_8px_32px_rgba(2,6,23,0.5)] px-3.5 sm:px-6 py-3 shrink-0">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400/25 via-cyan-500/15 to-indigo-500/25 border border-teal-400/35 text-teal-300 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(45,212,191,0.14)] mt-0.5 sm:mt-0">
              <GraduationCap size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm sm:text-base font-black text-white leading-snug break-words">
                {course.courseTitle}
              </h2>
              <p className="text-[11px] font-medium text-slate-300/80 leading-snug break-words mt-0.5">
                {course.instructorName} · {course.subject} · {course.grade}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="sm:hidden w-9 h-9 rounded-xl bg-slate-800/85 hover:bg-slate-700/85 border border-slate-700/60 text-slate-200 flex items-center justify-center shrink-0"
              title="إغلاق"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            {!isFullyUnlocked ? (
              <button
                type="button"
                onClick={openActivationFlow}
                className="h-9 px-3.5 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 hover:brightness-105 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap shadow-sm"
              >
                <KeyRound size={14} />
                <span>
                  {hasAnySubscription ? 'إضافة كود فصل / دورة' : 'تفعيل هذه الدورة'}
                </span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                <ShieldCheck size={14} />
                <span>الدورة مفعّلة بالكامل</span>
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="hidden sm:flex w-9 h-9 rounded-xl bg-slate-800/85 hover:bg-slate-700/85 border border-slate-700/60 text-slate-200 items-center justify-center shrink-0"
              title="إغلاق"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Area (padded at bottom for Fixed Bottom Navigation Bar) */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 pt-5 pb-28 lg:pb-32">
        <div className="max-w-5xl mx-auto">
          {/* ========================================================== */}
          {/* TAB 1: CURRICULUM & YOUTUBE PLAYER                         */}
          {/* ========================================================== */}
          {activeTab === 'curriculum' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Video Player & Lecture Details */}
              <div className="lg:col-span-2 space-y-4">
                {!activeLectureItem ? (
                  <div className="bg-[#111B30]/90 border border-slate-700/50 rounded-3xl p-10 text-center space-y-2.5">
                    <div className="w-12 h-12 rounded-2xl bg-teal-400/15 border border-teal-400/30 text-teal-300 flex items-center justify-center mx-auto">
                      <Layers size={24} />
                    </div>
                    <h3 className="text-sm font-black text-white">جاري تجهيز محاضرات هذه الدورة</h3>
                    <p className="text-xs text-slate-400">
                      سيقوم الأستاذ {course.instructorName} بإضافة الفصول والمحاضرات قريباً.
                    </p>
                  </div>
                ) : canPlaySelected ? (
                  <>
                    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-700/60 shadow-[0_12px_35px_rgba(2,6,23,0.6)]">
                      <iframe
                        key={activeLectureItem.lecture.videoId}
                        src={`https://www.youtube.com/embed/${activeLectureItem.lecture.videoId}?rel=0&modestbranding=1`}
                        title={activeLectureItem.lecture.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                        allowFullScreen
                      />
                    </div>

                    <div className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-700/50 pb-3">
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-bold text-teal-300">
                            {activeLectureItem.chapterTitle}
                          </p>
                          <h3 className="text-base font-black text-white">
                            {activeLectureItem.lecture.title}
                          </h3>
                        </div>
                        <span className="text-xs font-bold text-emerald-400 whitespace-nowrap">
                          {activeLectureItem.lecture.isFreePreview ? 'معاينة مجانية مفتوحة' : 'مفتوحة بالاشتراك'}
                        </span>
                      </div>

                      {activeLectureItem.lecture.notesText && (
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {activeLectureItem.lecture.notesText}
                        </p>
                      )}

                      {activeLectureItem.lecture.pdfUrl && (
                        <a
                          href={activeLectureItem.lecture.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-xs font-bold hover:bg-cyan-500/25 transition-colors"
                        >
                          <FileText size={14} />
                          <span>تحميل ملزمة المحاضرة PDF</span>
                          <ExternalLink size={12} />
                        </a>
                      )}

                      {activeLectureItem.lecture.summaryPoints &&
                        activeLectureItem.lecture.summaryPoints.length > 0 && (
                          <div className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-4 space-y-2">
                            <h4 className="text-xs font-black text-teal-300">الملخص الذهبي للمحاضرة</h4>
                            <ul className="space-y-1.5">
                              {activeLectureItem.lecture.summaryPoints.map((pt, i) => (
                                <li key={i} className="text-xs text-slate-200 flex items-start gap-2">
                                  <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                                  <span>{pt}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {activeLectureItem.lecture.flashcards &&
                        activeLectureItem.lecture.flashcards.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="text-xs font-black text-indigo-300">
                              بطاقات الحفظ السريع (اضغط على البطاقة لإظهار الإجابة)
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {activeLectureItem.lecture.flashcards.map(fc => {
                                const flipped = Boolean(flippedCards[fc.id]);
                                return (
                                  <button
                                    key={fc.id}
                                    type="button"
                                    onClick={() =>
                                      setFlippedCards(prev => ({ ...prev, [fc.id]: !prev[fc.id] }))
                                    }
                                    className={`p-3.5 rounded-xl border text-right transition-colors ${
                                      flipped
                                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                                        : 'bg-[#0A1122] border-slate-700/60 text-white hover:border-teal-400/50'
                                    }`}
                                  >
                                    <p className="text-[10px] font-bold opacity-60 mb-1">
                                      {flipped ? 'الإجابة' : 'السؤال / المصطلح'}
                                    </p>
                                    <p className="text-xs font-bold leading-relaxed">
                                      {flipped ? fc.back : fc.front}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    {/* Motivating Locked Cover Preview (shows real YouTube/Course cover behind measured dark scrim) */}
                    <div className="relative w-full aspect-video rounded-3xl overflow-hidden bg-[#111B30] border border-teal-400/30 shadow-[0_14px_40px_rgba(2,6,23,0.65)]">
                      {(activeLectureItem.lecture.videoId || course.coverImageUrl) ? (
                        <img
                          src={
                            activeLectureItem.lecture.videoId
                              ? `https://img.youtube.com/vi/${activeLectureItem.lecture.videoId}/hqdefault.jpg`
                              : course.coverImageUrl
                          }
                          alt={activeLectureItem.lecture.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover scale-[1.02]"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#162646] via-[#111B30] to-[#090F1E]" />
                      )}

                      {/* Measured Contrast Scrim for crisp readability */}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#090F1E] via-[#090F1E]/75 to-[#090F1E]/35" />

                      {/* Center Overlay */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-5 sm:p-8 text-center space-y-3.5">
                        <div className="w-14 h-14 rounded-2xl bg-[#090F1E]/75 backdrop-blur-md border border-teal-400/45 text-teal-300 flex items-center justify-center shadow-lg">
                          <Lock size={25} />
                        </div>

                        <div className="space-y-1 max-w-md">
                          <p className="text-[11px] font-bold text-teal-300">
                            {activeLectureItem.chapterTitle} · {activeLectureItem.lecture.title}
                          </p>
                          <h3 className="text-base sm:text-lg font-black text-white leading-snug">
                            هذه المحاضرة مخصصة للمشتركين في الدورة
                          </h3>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            فعّل كود الاشتراك لفتح جميع المحاضرات، الملخصات الذهبية، الاختبارات، وتحديات الـ 60 ثانية.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={openActivationFlow}
                          className="h-11 px-6 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 hover:brightness-105 text-slate-950 text-xs sm:text-sm font-black inline-flex items-center gap-2 shadow-lg transition-all"
                        >
                          <KeyRound size={16} />
                          <span>أدخل كود الاشتراك الآن</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Chapters & Lectures Playlist */}
              <div className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-4 space-y-4 h-fit">
                <div className="border-b border-slate-700/50 pb-3">
                  <h3 className="text-sm font-black text-white">فصول ومحاضرات الدورة</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {(course.chapters || []).length} فصول · {allLectures.length} محاضرات
                  </p>
                </div>

                {(course.chapters || []).length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">لا توجد فصول منشورة بعد</p>
                ) : (
                  <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                    {(course.chapters || []).map((ch, cIdx) => {
                      const chapterUnlocked = isChapterOpen(ch.id);
                      return (
                      <div key={ch.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-black text-teal-300">
                            {cIdx + 1}. {ch.title}
                          </p>
                          {chapterUnlocked && !isFullyUnlocked && (
                            <span className="text-[10px] font-bold text-emerald-400">فصل مفتوح</span>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          {(ch.lectures || []).map((lec, lIdx) => {
                            const playable = isLectureOpen(ch.id, lec.id, lec.isFreePreview);
                            const isSelected = activeLectureItem?.lecture.id === lec.id;
                            return (
                              <button
                                key={lec.id}
                                type="button"
                                onClick={() => {
                                  setSelectedLectureId(lec.id);
                                  if (!playable) {
                                    openActivationFlow();
                                  }
                                }}
                                className={`w-full p-2.5 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors ${
                                  isSelected
                                    ? 'bg-teal-400/15 border-teal-400/50 text-white'
                                    : 'bg-[#0A1122] border-slate-800 text-slate-300 hover:border-slate-600'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {playable ? (
                                    <Play size={13} className="text-teal-300 shrink-0" />
                                  ) : (
                                    <Lock size={13} className="text-slate-500 shrink-0" />
                                  )}
                                  <span className="text-xs font-bold truncate">
                                    {lIdx + 1}. {lec.title}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                                  {lec.isFreePreview && !isFullyUnlocked && (
                                    <span className="text-emerald-400 font-black">مجاني</span>
                                  )}
                                  {lec.duration && (
                                    <span className="text-slate-400 font-mono tabular-nums">
                                      {lec.duration}
                                    </span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* TAB 2: INTERACTIVE EXAMS & 60-SECOND CHALLENGES            */}
          {/* ========================================================== */}
          {activeTab === 'exams' && (
            <div className="space-y-4">
              {!hasAnySubscription ? (
                <div className="bg-[#111B30]/90 border border-indigo-400/25 rounded-3xl p-10 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 flex items-center justify-center mx-auto">
                    <Lock size={24} />
                  </div>
                  <h3 className="text-sm font-black text-white">الاختبارات وتحديات الـ 60 ثانية للمشتركين</h3>
                  <p className="text-xs text-slate-400">
                    فعّل كود الاشتراك لخوض الاختبارات والتحديات وتثبيت نتيجتك لدى الأستاذ.
                  </p>
                  <button
                    type="button"
                    onClick={openActivationFlow}
                    className="h-10 px-5 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black"
                  >
                    تفعيل الدورة بالكود
                  </button>
                </div>
              ) : runningExam ? (
                <div className="bg-[#111B30]/95 border border-slate-700/60 rounded-3xl p-5 space-y-5 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-700/50 pb-3">
                    <div>
                      <h3 className="text-base font-black text-white">{runningExam.title}</h3>
                      <p className="text-xs text-slate-400">{runningExam.questions.length} أسئلة</p>
                    </div>
                    {secondsLeft !== null && !examSubmitted && (
                      <div className="px-3 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-indigo-200 font-mono font-black text-sm tabular-nums flex items-center gap-1.5">
                        <Timer size={15} />
                        <span>{formatTimer(secondsLeft)}</span>
                      </div>
                    )}
                  </div>

                  {examSubmitted && examScore && (
                    <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Award size={26} className="text-emerald-300 shrink-0" />
                        <div>
                          <p className="text-sm font-black text-white">
                            نتيجتك: {examScore.score} من {examScore.total} ({examScore.pct}%)
                          </p>
                          <p className="text-xs text-emerald-200">تم حفظ درجتك تلقائياً في سجل الأستاذ المحاضر</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRunningExam(null)}
                        className="h-9 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                      >
                        العودة للاختبارات
                      </button>
                    </div>
                  )}

                  <div className="space-y-4">
                    {runningExam.questions.map((q, idx) => {
                      const picked = examAnswers[q.id];
                      return (
                        <div key={q.id} className="bg-[#0A1122] border border-slate-700/60 rounded-2xl p-4 space-y-3">
                          <p className="text-sm font-bold text-white">
                            {idx + 1}. {q.question}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt, oi) => {
                              const isSelected = picked === oi;
                              const isCorrect = oi === q.correctIndex;
                              let cls = 'bg-[#111B30] border-slate-700/60 text-slate-200 hover:border-teal-400/50';
                              if (examSubmitted) {
                                if (isCorrect) cls = 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200 font-bold';
                                else if (isSelected && !isCorrect) cls = 'bg-rose-500/15 border-rose-400/50 text-rose-200';
                              } else if (isSelected) {
                                cls = 'bg-teal-400/20 border-teal-400 text-teal-100 font-bold';
                              }
                              return (
                                <button
                                  key={oi}
                                  type="button"
                                  disabled={examSubmitted}
                                  onClick={() => setExamAnswers(prev => ({ ...prev, [q.id]: oi }))}
                                  className={`p-3 rounded-xl border text-right text-xs transition-colors ${cls}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {examSubmitted && q.explanation && (
                            <p className="text-xs text-teal-300/90 pt-1">التوضيح: {q.explanation}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {!examSubmitted && (
                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setRunningExam(null)}
                        className="h-10 px-4 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
                      >
                        انسحاب
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitExam}
                        className="h-10 px-6 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black"
                      >
                        تسليم الإجابات وعرض الدرجة
                      </button>
                    </div>
                  )}
                </div>
              ) : publishedExams.length === 0 ? (
                <div className="bg-[#111B30]/90 border border-slate-700/50 rounded-3xl p-10 text-center space-y-2">
                  <FileCheck2 size={24} className="text-indigo-300 mx-auto" />
                  <p className="text-sm font-black text-white">لا توجد اختبارات منشورة حالياً</p>
                  <p className="text-xs text-slate-400">سيقوم الأستاذ بإضافة الاختبارات وتحديات الـ 60 ثانية قريباً.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {publishedExams.map(ex => {
                    const completion = getExamCompletion(ex.id);
                    return (
                      <div
                        key={ex.id}
                        className={`bg-[#111B30]/90 border rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                          completion ? 'border-emerald-500/35' : 'border-slate-700/50'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {completion ? (
                                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                              ) : ex.type === 'challenge60' ? (
                                <Zap size={16} className="text-teal-300 shrink-0" />
                              ) : (
                                <FileCheck2 size={16} className="text-indigo-300 shrink-0" />
                              )}
                              <h3 className="text-sm font-black text-white leading-snug break-words">{ex.title}</h3>
                            </div>
                          </div>
                          <p className="text-xs text-slate-400">
                            {ex.type === 'challenge60'
                              ? 'تحدي سريع لمدة 60 ثانية'
                              : `اختبار مؤقت (${ex.durationMinutes} دقيقة)`}
                            {' · '}
                            <span className="font-mono tabular-nums">{ex.questions.length}</span> أسئلة
                          </p>
                          {completion && (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-bold text-emerald-300 mt-1">
                              <Award size={13} />
                              <span>
                                نتيجتك: {completion.score} من {completion.total} ({completion.pct}%)
                              </span>
                            </div>
                          )}
                        </div>
                        {completion ? (
                          <button
                            type="button"
                            disabled
                            className="h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-black flex items-center justify-center gap-1.5 cursor-not-allowed"
                          >
                            <CheckCircle2 size={15} />
                            <span>
                              {ex.type === 'challenge60' ? 'تم إتمام التحدي' : 'تمت الإجابة على الاختبار'}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStartExam(ex)}
                            className="h-10 rounded-xl bg-gradient-to-l from-indigo-500 to-violet-500 hover:brightness-110 text-white text-xs font-black"
                          >
                            {ex.type === 'challenge60' ? 'ابدأ تحدي الـ 60 ثانية' : 'ابدأ الاختبار الآن'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* TAB 3: LIVE SESSIONS & ANNOUNCEMENTS                       */}
          {/* ========================================================== */}
          {activeTab === 'live' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <Radio size={16} className="text-rose-400" />
                  <span>جلسات البث المباشر</span>
                </h3>
                {(course.liveSessions || []).length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">لا توجد جلسات بث مجدولة حالياً.</p>
                ) : (
                  <div className="space-y-3">
                    {(course.liveSessions || []).map(s => (
                      <div key={s.id} className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-black text-white">{s.title}</p>
                          <span
                            className={`text-[11px] font-bold ${
                              s.status === 'live'
                                ? 'text-rose-400'
                                : s.status === 'ended'
                                ? 'text-slate-500'
                                : 'text-teal-300'
                            }`}
                          >
                            {s.status === 'live' ? 'مباشر الآن' : s.status === 'ended' ? 'انتهى' : 'مجدول'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                          {s.scheduledDate} · {s.scheduledTime}
                        </p>
                        {hasAnySubscription ? (
                          <a
                            href={s.streamUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs font-bold"
                          >
                            <span>دخول البث المباشر</span>
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={openActivationFlow}
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-300 hover:underline"
                          >
                            <Lock size={12} />
                            <span>اضغط هنا لتفعيل الدورة ودخول البث المباشر</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <Bell size={16} className="text-teal-300" />
                  <span>إشعارات وتنبيهات الأستاذ</span>
                </h3>
                {(course.announcements || []).length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">لا توجد إشعارات جديدة.</p>
                ) : (
                  <div className="space-y-3">
                    {(course.announcements || []).map(a => (
                      <div key={a.id} className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-4 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-black text-white">{a.title}</p>
                          <span className="text-[10px] text-slate-500">
                            {new Date(a.createdAt).toLocaleDateString('ar-IQ')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{a.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ========================================================== */}
          {/* TAB 4: STUDENT Q&A                                         */}
          {/* ========================================================== */}
          {activeTab === 'qa' && (
            <div className="max-w-3xl mx-auto space-y-5">
              {hasAnySubscription ? (
                <form
                  onSubmit={handleSubmitQuestion}
                  className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-3"
                >
                  <h3 className="text-sm font-black text-white">اطرح سؤالك للأستاذ {course.instructorName}</h3>
                  <textarea
                    rows={3}
                    required
                    value={qaText}
                    onChange={e => setQaText(e.target.value)}
                    placeholder="اكتب سؤالك العلمي حول المحاضرة وسيرد عليك الأستاذ هنا..."
                    className="w-full p-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-cyan-400"
                  />
                  {qaSuccess && <p className="text-xs text-emerald-400 font-bold">{qaSuccess}</p>}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={qaSending}
                      className="h-9 px-4 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black flex items-center gap-1.5"
                    >
                      <Send size={13} />
                      <span>{qaSending ? 'جاري الإرسال...' : 'إرسال السؤال'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="bg-[#111B30]/90 border border-cyan-400/25 rounded-2xl p-5 text-center space-y-2.5">
                  <p className="text-xs text-slate-300">فعّل كود الاشتراك لطرح أسئلتك مباشرة على الأستاذ المحاضر.</p>
                  <button
                    type="button"
                    onClick={openActivationFlow}
                    className="h-10 px-5 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black"
                  >
                    تفعيل الدورة بالكود
                  </button>
                </div>
              )}

              <div className="space-y-3">
                {(course.qaItems || []).length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">لا توجد أسئلة مطروحة بعد.</p>
                ) : (
                  (course.qaItems || []).map(q => (
                    <div key={q.id} className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-4 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-bold text-white">{q.studentName}</span>
                        <span className="text-teal-300/80">{q.lectureTitle}</span>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed">{q.question}</p>
                      {q.answer ? (
                        <div className="bg-emerald-500/15 border border-emerald-400/30 rounded-xl p-3 text-xs text-emerald-200">
                          <span className="font-black text-emerald-300 block mb-0.5">
                            إجابة {course.instructorName}:
                          </span>
                          {q.answer}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400">بانتظار إجابة الأستاذ...</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* FIXED BOTTOM NAVIGATION BAR (أقسام منصة الطالب السفلية)        */}
      {/* ============================================================== */}
      <nav
        aria-label="أقسام منصة الطالب"
        className="fixed bottom-0 inset-x-0 z-50 bg-[#0D162A]/95 backdrop-blur-2xl border-t border-slate-700/60 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:bottom-5 lg:inset-x-auto lg:left-1/2 lg:-translate-x-1/2 lg:rounded-2xl lg:border lg:border-slate-700/70 lg:px-3 lg:py-2 lg:shadow-[0_16px_48px_rgba(0,0,0,0.65)]"
      >
        <div className="max-w-lg mx-auto flex items-center justify-around lg:justify-center gap-1 sm:gap-2">
          {bottomNavItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const theme = accentThemes[item.accent];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setRunningExam(null);
                }}
                className={`relative flex-1 lg:flex-initial lg:min-w-[96px] flex flex-col items-center justify-center gap-1 py-1.5 px-2 rounded-xl transition-all ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  className={`w-6 h-0.5 rounded-full transition-all ${
                    isActive ? theme.bar : 'bg-transparent'
                  }`}
                />

                <span
                  className={`relative w-9 h-8 rounded-xl flex items-center justify-center transition-all ${
                    isActive ? theme.box : 'bg-transparent'
                  }`}
                >
                  <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
                  {item.count !== undefined && (
                    <span className="absolute -top-1 -left-1.5 min-w-[16px] h-4 px-1 rounded-full bg-slate-800 border border-slate-600/80 text-slate-200 text-[10px] font-mono font-black flex items-center justify-center">
                      {item.count}
                    </span>
                  )}
                </span>

                <span
                  className={`text-[10px] sm:text-[11px] leading-none whitespace-nowrap ${
                    isActive ? `font-black ${theme.text}` : 'font-bold text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ============================================================== */}
      {/* IN-COURSE ACTIVATION MODAL (تفعيل الدورة بالكود داخل القاعة)   */}
      {/* ============================================================== */}
      {showActivateModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
          dir="rtl"
          onClick={() => !isRedeeming && setShowActivateModal(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md bg-[#111B30] border border-slate-700/70 rounded-3xl p-6 shadow-2xl space-y-5 text-right"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-700/50 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-teal-400/15 border border-teal-400/30 text-teal-300 flex items-center justify-center shrink-0">
                  <KeyRound size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white truncate">
                    تفعيل الدورة بكود الاشتراك
                  </h3>
                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    {course.instructorName} · {course.subject}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isRedeeming && setShowActivateModal(false)}
                className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 flex items-center justify-center shrink-0"
                aria-label="إغلاق"
              >
                <X size={17} />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              أدخل كود الكرت الخاص بهذه الدورة لفتح جميع المحاضرات المسجلة، الملخصات الذهبية، الاختبارات، والبث المباشر فوراً.
            </p>

            <form onSubmit={handleRedeemCode} className="space-y-3">
              <input
                type="text"
                autoFocus
                value={activateCodeInput}
                onChange={e => {
                  setActivateCodeInput(e.target.value.toUpperCase());
                  setActivateError('');
                }}
                placeholder="أدخل كود اشتراك الدورة هنا"
                dir={activateCodeInput ? 'ltr' : 'rtl'}
                className={`w-full h-12 px-4 rounded-xl bg-[#090F1E] border border-teal-400/40 focus:border-teal-400 focus:ring-1 focus:ring-teal-400/30 text-center text-white placeholder:text-slate-400/70 text-sm font-bold tracking-wider outline-none ${
                  activateCodeInput ? 'font-mono' : 'font-sans'
                }`}
              />

              {activateError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs font-bold flex items-start gap-2">
                  <AlertCircle size={15} className="text-rose-400 shrink-0 mt-0.5" />
                  <span>{activateError}</span>
                </div>
              )}

              {activateSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-xs font-bold flex items-start gap-2">
                  <ShieldCheck size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                  <span>{activateSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isRedeeming}
                className="w-full h-12 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 hover:brightness-105 text-slate-950 text-sm font-black flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <ShieldCheck size={17} />
                <span>{isRedeeming ? 'جاري التحقق وتفعيل الدورة...' : 'تفعيل وفتح جميع المحاضرات'}</span>
              </button>
            </form>

            {(onOpenBookstores || onOpenOnlineOrder || onRequestActivate || orderWhatsAppNumber) && (
              <div className="pt-3 border-t border-slate-700/50 space-y-2.5">
                {(() => {
                  const waUrl = buildWhatsAppOrderUrl(
                    orderWhatsAppNumber,
                    `مرحباً، أرغب بطلب كود اشتراك دورة «${course.courseTitle}» للأستاذ ${course.instructorName} (${course.grade}).`
                  );
                  if (!waUrl) return null;
                  return (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-11 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-black flex items-center justify-center gap-2 transition-colors"
                    >
                      <Phone size={15} className="text-emerald-400" />
                      <span>طلب الكود أونلاين عبر واتساب</span>
                    </a>
                  );
                })()}

                <div className="flex items-center justify-between gap-2 text-xs">
                  {onOpenBookstores && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowActivateModal(false);
                        onClose();
                        onOpenBookstores();
                      }}
                      className="text-teal-300 hover:underline font-bold flex items-center gap-1.5"
                    >
                      <MapPin size={14} />
                      <span>مكاتب بيع الكروت</span>
                    </button>
                  )}
                  {onOpenOnlineOrder && !orderWhatsAppNumber && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowActivateModal(false);
                        onClose();
                        onOpenOnlineOrder();
                      }}
                      className="text-cyan-300 hover:underline font-bold flex items-center gap-1.5"
                    >
                      <Phone size={14} />
                      <span>طلب كود أونلاين</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
