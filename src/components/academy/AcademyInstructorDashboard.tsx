import React, { useState, useEffect, useMemo } from 'react';
import {
  GraduationCap,
  BookOpen,
  Sparkles,
  FileCheck2,
  Radio,
  Users,
  Wallet,
  Plus,
  Trash2,
  Play,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  Clock,
  ChevronDown,
  ChevronUp,
  Save,
  LogOut,
  ArrowRight,
  Send,
  MessageSquare,
  Youtube,
  FileText,
  Zap,
  Award,
  Layers,
  Search,
  RefreshCw,
  Edit3,
  X,
  Check,
  TrendingUp,
  Image as ImageIcon,
  Upload,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import {
  AcademyChapter,
  AcademyCourseDoc,
  AcademyExam,
  AcademyExamQuestion,
  AcademyFlashcard,
  AcademyInstructorAuditReport,
  AcademyLecture,
  AcademyLiveSession,
  AcademySettings,
  DEFAULT_ACADEMY_SETTINGS,
  fetchAcademySettings,
  getChannelLabel,
  parseYouTubeUrl,
} from '../../types/academy';
import { printAcademySettlementReport } from '../../lib/academySettlementPrint';

interface AcademyInstructorProps {
  teacher: {
    id: string;
    name: string;
    code?: string;
    subject?: string;
    specialization?: string;
    grade?: string;
    schoolId?: string;
    bio?: string;
  } | null;
  onBack: () => void;
  onLogout: () => void;
  onPreviewAsStudent?: () => void;
}

type StudioTab = 'courses' | 'ai_copilot' | 'exams' | 'live_qa' | 'students' | 'wallet';
type AiToolMode = 'quiz' | 'summary_flashcards' | 'copywriter' | 'challenge60';

interface StudentActivationCode {
  id: string;
  code: string;
  role?: string;
  schoolId?: string;
  used?: boolean;
  usedBy?: string;
  studentName?: string;
  createdAt?: string;
}

function createInitialCourseDoc(teacher: AcademyInstructorProps['teacher']): AcademyCourseDoc {
  const id = teacher?.id || `acad_${Date.now()}`;
  const subject = teacher?.subject || teacher?.specialization || 'المنهج الدراسي';
  const grade = teacher?.grade || 'السادس العلمي';
  const name = teacher?.name || 'الأستاذ المحاضر';
  return {
    id,
    instructorId: id,
    instructorName: name,
    instructorCode: teacher?.code || '',
    subject,
    grade,
    courseTitle: `دورة ${subject} المتكاملة — ${grade}`,
    description:
      teacher?.bio ||
      `شرح تفصيلي ومنهجي لمادة ${subject} (${grade}) مع ملخصات مركزة، اختبارات إلكترونية، وتحديات الـ 60 ثانية.`,
    learningOutcomes: [
      `إتقان جميع مفردات منهج ${subject} بأسلوب مبسّط وتطبيقي`,
      'التدرّب على حل الأسئلة الوزارية والنماذج الإثرائية بدقة',
      'تقييم مستمر عبر اختبارات مؤقتة وبطاقات مراجعة سريعة',
    ],
    priceLabel: '15,000 د.ع',
    chapters: [],
    exams: [],
    submissions: [],
    liveSessions: [],
    qaItems: [],
    announcements: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Resizes and compresses an uploaded image file to JPEG base64 (max 1600px)
 * so phone camera photos upload swiftly and reliably for AI analysis.
 */
async function compressImageToBase64(
  file: File,
  maxDimension = 1600
): Promise<{ base64: string; mimeType: string; previewUrl: string; name: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new window.Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            base64: dataUrl.split(',')[1] || '',
            mimeType: file.type || 'image/jpeg',
            previewUrl: dataUrl,
            name: file.name,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve({
          base64: compressedUrl.split(',')[1] || '',
          mimeType: 'image/jpeg',
          previewUrl: compressedUrl,
          name: file.name,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const AcademyInstructorDashboard: React.FC<AcademyInstructorProps> = ({
  teacher,
  onBack,
  onLogout,
}) => {
  const [resolvedTeacher, setResolvedTeacher] = useState(teacher);
  const instructorId = resolvedTeacher?.id || resolvedTeacher?.code || 'academy_instructor_default';

  const [activeTab, setActiveTab] = useState<StudioTab>('courses');
  const [courseDoc, setCourseDoc] = useState<AcademyCourseDoc>(() => createInitialCourseDoc(teacher));
  const [academySettings, setAcademySettings] = useState<AcademySettings>(DEFAULT_ACADEMY_SETTINGS);
  const [studentCodes, setStudentCodes] = useState<StudentActivationCode[]>([]);
  const [auditReport, setAuditReport] = useState<AcademyInstructorAuditReport | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Courses & Chapters UI state
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [newChapterDesc, setNewChapterDesc] = useState('');
  const [editingCourseInfo, setEditingCourseInfo] = useState(false);
  const [outcomesDraft, setOutcomesDraft] = useState('');

  // Add / Edit Lecture Modal State
  const [lectureModalChapterId, setLectureModalChapterId] = useState<string | null>(null);
  const [editingLectureId, setEditingLectureId] = useState<string | null>(null);
  const [lectureTitle, setLectureTitle] = useState('');
  const [lectureYoutubeUrl, setLectureYoutubeUrl] = useState('');
  const [lectureDuration, setLectureDuration] = useState('');
  const [lectureIsFree, setLectureIsFree] = useState(false);
  const [lecturePdfUrl, setLecturePdfUrl] = useState('');
  const [lectureNotes, setLectureNotes] = useState('');

  // Video Preview Modal
  const [previewLecture, setPreviewLecture] = useState<AcademyLecture | null>(null);
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const [lectureDeleteTarget, setLectureDeleteTarget] = useState<{
    chapterId: string;
    lectureId: string;
    lectureTitle: string;
  } | null>(null);

  // AI Co-Pilot state
  const [aiMode, setAiMode] = useState<AiToolMode>('quiz');
  const [aiTopic, setAiTopic] = useState('');
  const [aiContent, setAiContent] = useState('');
  const [aiCount, setAiCount] = useState(5);
  const [aiDifficulty, setAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [aiImage, setAiImage] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    name: string;
  } | null>(null);
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState<any>(null);
  const [targetLectureForAi, setTargetLectureForAi] = useState('');

  // Exams Tab — Dedicated Image-to-Exam AI Generator state
  const [showImageExamPanel, setShowImageExamPanel] = useState(false);
  const [examAiImage, setExamAiImage] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    name: string;
  } | null>(null);
  const [examAiMode, setExamAiMode] = useState<'quiz' | 'challenge60'>('quiz');
  const [examAiTopic, setExamAiTopic] = useState('');
  const [examAiCount, setExamAiCount] = useState(5);
  const [examAiDifficulty, setExamAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [isExamAiRunning, setIsExamAiRunning] = useState(false);
  const [examAiError, setExamAiError] = useState('');
  const [examAiResult, setExamAiResult] = useState<any>(null);

  // Manual Exam Builder state
  const [showExamBuilder, setShowExamBuilder] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examType, setExamType] = useState<'exam' | 'challenge60'>('exam');
  const [examDuration, setExamDuration] = useState(15);
  const [examQuestions, setExamQuestions] = useState<AcademyExamQuestion[]>([]);
  const [draftQText, setDraftQText] = useState('');
  const [draftOptions, setDraftOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [draftCorrect, setDraftCorrect] = useState(0);
  const [draftExplanation, setDraftExplanation] = useState('');
  const [inspectExamId, setInspectExamId] = useState<string | null>(null);

  // Edit Exam / Challenge Modal state
  const [editingExam, setEditingExam] = useState<AcademyExam | null>(null);

  // Edit Lecture Summary & Flashcards Modal state
  const [editingSummaryTarget, setEditingSummaryTarget] = useState<{
    chapterId: string;
    lectureId: string;
    lectureTitle: string;
    summaryPoints: string[];
    flashcards: AcademyFlashcard[];
  } | null>(null);

  // Seen Q&A badge snapshot (clears immediately when teacher opens live_qa tab)
  const seenQaStorageKey = `bayraq_acad_teacher_seen_qa_${instructorId}`;
  const [seenQaCount, setSeenQaCount] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(seenQaStorageKey) || 0) || 0;
    } catch {
      return 0;
    }
  });

  // Live Sessions & Q&A state
  const [liveTitle, setLiveTitle] = useState('');
  const [liveChapterTag, setLiveChapterTag] = useState('');
  const [liveDate, setLiveDate] = useState('');
  const [liveTime, setLiveTime] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [qaReplyDrafts, setQaReplyDrafts] = useState<Record<string, string>>({});
  const [qaFilter, setQaFilter] = useState<'all' | 'unanswered'>('all');

  // Students & Announcements state
  const [studentSearch, setStudentSearch] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast(prev => (prev?.text === text ? null : prev));
    }, 4000);
  };

  // Load real teacher profile, course doc, developer settings, and academy student codes
  const loadStudioData = async () => {
    setIsLoading(true);
    try {
      const [settingsRes, teachersGenRes, teachersLegacyRes, codesGenRes, codesLegacyRes] =
        await Promise.all([
          fetchAcademySettings(),
          fetch('/api/teachers?schoolId=general'),
          fetch('/api/teachers?schoolId=school8'),
          fetch('/api/activation-codes?schoolId=general'),
          fetch('/api/activation-codes?schoolId=school8'),
        ]);

      setAcademySettings(settingsRes);
      if (!settingsRes.showWalletTab && activeTab === 'wallet') {
        setActiveTab('courses');
      }

      // Match actual teacher profile from database so real name, subject, grade & teacher ID always appear
      let activeTeacher = teacher;
      const allTeachers: any[] = [];
      if (teachersGenRes.ok) {
        const d = await teachersGenRes.json();
        allTeachers.push(...(d.teachers || []));
      }
      if (teachersLegacyRes.ok) {
        const d = await teachersLegacyRes.json();
        allTeachers.push(...(d.teachers || []));
      }

      const targetCode = String(teacher?.code || '').trim().toUpperCase();
      const targetId = String(teacher?.id || '').trim();
      const matchedDbTeacher = allTeachers.find(
        t =>
          (targetCode && String(t.code || '').trim().toUpperCase() === targetCode) ||
          (targetId && String(t.id || '').trim() === targetId)
      );

      if (matchedDbTeacher) {
        activeTeacher = {
          id: matchedDbTeacher.id,
          name: matchedDbTeacher.name || teacher?.name || 'الأستاذ المحاضر',
          code: matchedDbTeacher.code || teacher?.code,
          subject: matchedDbTeacher.subject || teacher?.subject || teacher?.specialization,
          specialization: matchedDbTeacher.subject || teacher?.specialization,
          grade: matchedDbTeacher.grade || teacher?.grade,
          schoolId: matchedDbTeacher.schoolId || 'general',
          bio: matchedDbTeacher.bio || teacher?.bio,
        };
        setResolvedTeacher(activeTeacher);
      }

      const resolvedId = activeTeacher?.id || activeTeacher?.code || 'academy_instructor_default';

      // Fetch course document for resolvedId
      let loadedDoc: AcademyCourseDoc | null = null;
      const courseRes = await fetch(
        `/api/firestore-docs/academy_courses/${encodeURIComponent(resolvedId)}`
      );
      if (courseRes.ok) {
        const courseJson = await courseRes.json();
        if (courseJson?.data && typeof courseJson.data === 'object') {
          const base = createInitialCourseDoc(activeTeacher);
          const storedTitle = courseJson.data.courseTitle;
          const isPlaceholderTitle =
            !storedTitle || storedTitle.includes('المنهج الوزاري المتكاملة');

          loadedDoc = {
            ...base,
            ...courseJson.data,
            id: resolvedId,
            instructorId: resolvedId,
            instructorName: activeTeacher?.name || courseJson.data.instructorName || base.instructorName,
            instructorCode: activeTeacher?.code || courseJson.data.instructorCode || base.instructorCode,
            subject: activeTeacher?.subject || courseJson.data.subject || base.subject,
            grade: activeTeacher?.grade || courseJson.data.grade || base.grade,
            courseTitle: isPlaceholderTitle ? base.courseTitle : storedTitle,
            chapters: Array.isArray(courseJson.data.chapters) ? courseJson.data.chapters : [],
            exams: Array.isArray(courseJson.data.exams) ? courseJson.data.exams : [],
            submissions: Array.isArray(courseJson.data.submissions) ? courseJson.data.submissions : [],
            liveSessions: Array.isArray(courseJson.data.liveSessions) ? courseJson.data.liveSessions : [],
            qaItems: Array.isArray(courseJson.data.qaItems) ? courseJson.data.qaItems : [],
            announcements: Array.isArray(courseJson.data.announcements) ? courseJson.data.announcements : [],
            learningOutcomes: Array.isArray(courseJson.data.learningOutcomes)
              ? courseJson.data.learningOutcomes
              : base.learningOutcomes,
          };
        }
      }

      if (!loadedDoc) {
        try {
          const cached = localStorage.getItem(`bairaq_academy_course_${resolvedId}`);
          if (cached) {
            loadedDoc = { ...createInitialCourseDoc(activeTeacher), ...JSON.parse(cached) };
          }
        } catch {}
      }

      const finalDoc = loadedDoc || createInitialCourseDoc(activeTeacher);
      setCourseDoc(finalDoc);
      setOutcomesDraft((finalDoc.learningOutcomes || []).join('\n'));
      if (finalDoc.chapters.length > 0) {
        setExpandedChapterId(prev => prev || finalDoc.chapters[0].id);
      }

      // Fetch instructor-scoped Live Transparency Audit Ledger directly from server
      try {
        const auditRes = await fetch(
          `/api/academy/instructor-audit/${encodeURIComponent(resolvedId)}?instructorCode=${encodeURIComponent(activeTeacher?.code || '')}`
        );
        if (auditRes.ok) {
          const auditJson = await auditRes.json();
          if (auditJson?.success && auditJson?.summary) {
            setAuditReport(auditJson as AcademyInstructorAuditReport);
          }
        }
      } catch {}

      // Fallback gather academy student codes
      const mergedCodes: StudentActivationCode[] = [];
      const seenCodes = new Set<string>();
      const ingestCodes = (list: any[], onlyAcademyPrefix: boolean) => {
        for (const c of list || []) {
          const codeStr = String(c.code || '').toUpperCase();
          if (!codeStr || seenCodes.has(codeStr)) continue;
          if (codeStr.startsWith('PROF-')) continue;
          if (c.role && String(c.role).toLowerCase() === 'teacher') continue;
          if (onlyAcademyPrefix && !codeStr.startsWith('ACAD')) continue;
          seenCodes.add(codeStr);
          mergedCodes.push(c);
        }
      };

      if (codesGenRes.ok) {
        const d = await codesGenRes.json();
        ingestCodes(d.codes || [], false);
      }
      if (codesLegacyRes.ok) {
        const d = await codesLegacyRes.json();
        ingestCodes(d.codes || [], true);
      }
      setStudentCodes(mergedCodes);
    } catch (err) {
      console.error('[AcademyInstructorDashboard] load error:', err);
      showToast('error', 'تعذر تحميل بعض البيانات من الخادم، يتم عرض النسخة المحلية');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStudioData();
  }, [teacher?.id, teacher?.code]);

  const persistCourseDoc = async (updated: AcademyCourseDoc, successMsg?: string) => {
    const payload: AcademyCourseDoc = {
      ...updated,
      id: instructorId,
      instructorId,
      updatedAt: new Date().toISOString(),
    };
    setCourseDoc(payload);
    try {
      localStorage.setItem(`bairaq_academy_course_${instructorId}`, JSON.stringify(payload));
    } catch {}

    setIsSaving(true);
    try {
      const res = await fetch(`/api/firestore-docs/academy_courses/${encodeURIComponent(instructorId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('فشل حفظ البيانات في الخادم');
      if (successMsg) showToast('success', successMsg);
    } catch (err: any) {
      showToast('error', err?.message || 'حدث خطأ أثناء الحفظ السحابي');
    } finally {
      setIsSaving(false);
    }
  };

  // Derived metrics
  const allLectures = useMemo(() => {
    const list: { chapterId: string; chapterTitle: string; lecture: AcademyLecture }[] = [];
    for (const ch of courseDoc.chapters) {
      for (const lec of ch.lectures) {
        list.push({ chapterId: ch.id, chapterTitle: ch.title, lecture: lec });
      }
    }
    return list;
  }, [courseDoc.chapters]);

  const freeLecturesCount = useMemo(
    () =>
      allLectures.filter(
        item => Boolean(item.lecture.isFreePreview && item.lecture.id && (item.lecture.videoId || item.lecture.youtubeUrl))
      ).length,
    [allLectures]
  );

  const unansweredQaCount = useMemo(
    () => courseDoc.qaItems.filter(q => !q.answer || !q.answer.trim()).length,
    [courseDoc.qaItems]
  );

  useEffect(() => {
    if (activeTab === 'live_qa') {
      setSeenQaCount(prev => {
        if (prev === unansweredQaCount) return prev;
        try {
          localStorage.setItem(seenQaStorageKey, String(unansweredQaCount));
        } catch {}
        return unansweredQaCount;
      });
    }
  }, [activeTab, unansweredQaCount, seenQaStorageKey]);

  const activatedStudentCodes = useMemo(
    () => studentCodes.filter(c => Boolean(c.used)),
    [studentCodes]
  );

  const availableStudentCodes = useMemo(
    () => studentCodes.filter(c => !c.used),
    [studentCodes]
  );

  const verifiedRedeemedCount = auditReport
    ? auditReport.summary.totalRedeemed
    : activatedStudentCodes.length;
  const verifiedAvailableCount = auditReport
    ? auditReport.summary.totalAvailable
    : availableStudentCodes.length;
  const paidRedeemedCount = auditReport
    ? Math.max(0, auditReport.summary.totalRedeemed - auditReport.summary.grantRedeemed)
    : activatedStudentCodes.length;

  const walletOverride = academySettings.teacherWalletOverrides?.[instructorId];
  const effectiveSharePercent =
    walletOverride?.sharePercent !== undefined
      ? walletOverride.sharePercent
      : academySettings.defaultTeacherSharePercent;
  const grossRevenueIqd = paidRedeemedCount * academySettings.defaultCardPriceIqd;
  const autoTeacherNetIqd = Math.round((grossRevenueIqd * effectiveSharePercent) / 100);
  const hasManualEstimatedShare = walletOverride?.estimatedShareIqd !== undefined;
  const teacherNetIqd = hasManualEstimatedShare
    ? walletOverride!.estimatedShareIqd!
    : autoTeacherNetIqd;

  const filteredAuditStudents = useMemo(() => {
    const list = auditReport?.students || [];
    const q = studentSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      st =>
        st.studentName.toLowerCase().includes(q) ||
        st.maskedCode.toLowerCase().includes(q) ||
        st.batchId.toLowerCase().includes(q) ||
        st.bookstore.toLowerCase().includes(q) ||
        st.scopeTitle.toLowerCase().includes(q)
    );
  }, [auditReport, studentSearch]);

  const handlePrintMySettlement = () => {
    const fallbackAudit: AcademyInstructorAuditReport = auditReport || {
      instructorId,
      summary: {
        totalGenerated: studentCodes.length,
        totalRedeemed: activatedStudentCodes.length,
        totalAvailable: availableStudentCodes.length,
        totalRevoked: 0,
        bookstoreGenerated: studentCodes.length,
        bookstoreRedeemed: activatedStudentCodes.length,
        onlineGenerated: 0,
        onlineRedeemed: 0,
        grantGenerated: 0,
        grantRedeemed: 0,
        allPassRedeemed: 0,
      },
      batches: [],
      students: [],
      revokedCodes: [],
    };
    printAcademySettlementReport({
      instructorName: resolvedTeacher?.name || courseDoc.instructorName,
      subject: resolvedTeacher?.subject || courseDoc.subject,
      grade: resolvedTeacher?.grade || courseDoc.grade,
      instructorCode: resolvedTeacher?.code || courseDoc.instructorCode,
      audit: fallbackAudit,
      cardPriceIqd: academySettings.defaultCardPriceIqd,
      sharePercent: effectiveSharePercent,
      manualEstimatedShareIqd: hasManualEstimatedShare ? walletOverride!.estimatedShareIqd : undefined,
    });
  };

  const parsedYouTubePreview = useMemo(() => parseYouTubeUrl(lectureYoutubeUrl), [lectureYoutubeUrl]);

  // --- Handlers: Course Info & Chapters & Lectures ---
  const handleSaveCourseProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const outcomes = outcomesDraft
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    await persistCourseDoc(
      {
        ...courseDoc,
        learningOutcomes: outcomes,
      },
      'تم حفظ ملف وتعريف الدورة بنجاح'
    );
    setEditingCourseInfo(false);
  };

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterTitle.trim()) return;
    const newCh: AcademyChapter = {
      id: `ch_${Date.now()}`,
      title: newChapterTitle.trim(),
      description: newChapterDesc.trim(),
      lectures: [],
    };
    const nextDoc: AcademyCourseDoc = {
      ...courseDoc,
      chapters: [...courseDoc.chapters, newCh],
    };
    setNewChapterTitle('');
    setNewChapterDesc('');
    setExpandedChapterId(newCh.id);
    await persistCourseDoc(nextDoc, 'تمت إضافة الفصل الجديد إلى المنهج');
  };

  const handleDeleteChapter = async (chapterId: string) => {
    const nextDoc: AcademyCourseDoc = {
      ...courseDoc,
      chapters: courseDoc.chapters.filter(c => c.id !== chapterId),
    };
    await persistCourseDoc(nextDoc, 'تم حذف الفصل من المنهج');
  };

  const openAddLectureModal = (chapterId: string) => {
    setLectureModalChapterId(chapterId);
    setEditingLectureId(null);
    setLectureTitle('');
    setLectureYoutubeUrl('');
    setLectureDuration('');
    setLectureIsFree(allLectures.length === 0);
    setLecturePdfUrl('');
    setLectureNotes('');
  };

  const openEditLectureModal = (chapterId: string, lec: AcademyLecture) => {
    setLectureModalChapterId(chapterId);
    setEditingLectureId(lec.id);
    setLectureTitle(lec.title);
    setLectureYoutubeUrl(lec.youtubeUrl);
    setLectureDuration(lec.duration || '');
    setLectureIsFree(Boolean(lec.isFreePreview));
    setLecturePdfUrl(lec.pdfUrl || '');
    setLectureNotes(lec.notesText || '');
  };

  const handleSaveLecture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lectureModalChapterId) return;
    if (!lectureTitle.trim()) {
      showToast('error', 'يرجى كتابة عنوان المحاضرة');
      return;
    }
    const parsed = parseYouTubeUrl(lectureYoutubeUrl);
    if (!parsed) {
      showToast('error', 'رابط اليوتيوب غير صالح — يرجى لصق رابط فيديو يوتيوب صحيح');
      return;
    }

    const updatedChapters = courseDoc.chapters.map(ch => {
      if (ch.id !== lectureModalChapterId) return ch;
      if (editingLectureId) {
        return {
          ...ch,
          lectures: ch.lectures.map(l =>
            l.id === editingLectureId
              ? {
                  ...l,
                  title: lectureTitle.trim(),
                  youtubeUrl: parsed.watchUrl,
                  videoId: parsed.videoId,
                  duration: lectureDuration.trim() || undefined,
                  isFreePreview: lectureIsFree,
                  pdfUrl: lecturePdfUrl.trim() || undefined,
                  notesText: lectureNotes.trim() || undefined,
                }
              : l
          ),
        };
      }

      const newLecture: AcademyLecture = {
        id: `lec_${Date.now()}`,
        title: lectureTitle.trim(),
        youtubeUrl: parsed.watchUrl,
        videoId: parsed.videoId,
        duration: lectureDuration.trim() || undefined,
        isFreePreview: lectureIsFree,
        pdfUrl: lecturePdfUrl.trim() || undefined,
        notesText: lectureNotes.trim() || undefined,
        summaryPoints: [],
        flashcards: [],
        viewsCount: 0,
        createdAt: new Date().toISOString(),
      };
      return {
        ...ch,
        lectures: [...ch.lectures, newLecture],
      };
    });

    setLectureModalChapterId(null);
    setEditingLectureId(null);
    await persistCourseDoc(
      { ...courseDoc, chapters: updatedChapters },
      editingLectureId ? 'تم تحديث المحاضرة بنجاح' : 'تمت إضافة المحاضرة ونشرها في الدورة'
    );
  };

  const handleToggleLectureFree = async (chapterId: string, lectureId: string) => {
    const updatedChapters = courseDoc.chapters.map(ch => {
      if (ch.id !== chapterId) return ch;
      return {
        ...ch,
        lectures: ch.lectures.map(l =>
          l.id === lectureId ? { ...l, isFreePreview: !l.isFreePreview } : l
        ),
      };
    });
    await persistCourseDoc({ ...courseDoc, chapters: updatedChapters }, 'تم تحديث صلاحية المعاينة المجانية');
  };

  const handleDeleteLecture = async (chapterId: string, lectureId: string) => {
    const updatedChapters = courseDoc.chapters.map(ch => {
      if (ch.id !== chapterId) return ch;
      return {
        ...ch,
        lectures: ch.lectures.filter(l => l.id !== lectureId),
      };
    });
    await persistCourseDoc({ ...courseDoc, chapters: updatedChapters }, 'تم حذف المحاضرة');
    setLectureDeleteTarget(null);
  };

  // --- Handlers: AI Co-Pilot (Text OR Image) ---
  const handlePickAiImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'copilot' | 'exams'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'يرجى اختيار ملف صورة صالح (JPG / PNG / WEBP)');
      return;
    }
    try {
      const compressed = await compressImageToBase64(file);
      if (target === 'copilot') {
        setAiImage(compressed);
        setAiError('');
      } else {
        setExamAiImage(compressed);
        setExamAiError('');
      }
    } catch (err: any) {
      showToast('error', err?.message || 'تعذر معالجة الصورة المختارة');
    }
  };

  const handlePickCourseCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressImageToBase64(file, 960);
      setCourseDoc(prev => ({ ...prev, coverImageUrl: compressed.previewUrl }));
    } catch {
      showToast('error', 'تعذر قراءة صورة الغلاف');
    }
  };

  const handleRunAiCopilot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim() && !aiContent.trim() && !aiImage) {
      setAiError('يرجى كتابة عنوان الدرس أو رفع صورة من الكتاب/الملزمة أولاً');
      return;
    }
    setIsAiRunning(true);
    setAiError('');
    setAiResult(null);

    try {
      const res = await fetch('/api/academy/ai-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: aiMode,
          subject: courseDoc.subject,
          grade: courseDoc.grade,
          topic: aiTopic.trim(),
          content: aiContent.trim(),
          count: aiCount,
          difficulty: aiDifficulty,
          instructorName: courseDoc.instructorName,
          imageBase64: aiImage?.base64 || undefined,
          imageMimeType: aiImage?.mimeType || undefined,
        }),
      });
      const rawText = await res.text();
      let data: any = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        throw new Error(
          res.status === 413
            ? 'حجم الصورة كبير جداً، يرجى اختيار صورة أصغر'
            : 'استجابة غير صالحة من الخادم، يرجى المحاولة مرة أخرى'
        );
      }
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'تعذر توليد المحتوى من الذكاء الاصطناعي');
      }
      setAiResult(data.result);
    } catch (err: any) {
      setAiError(err?.message || 'حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي');
    } finally {
      setIsAiRunning(false);
    }
  };

  const handleRunExamImageAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examAiImage && !examAiTopic.trim()) {
      setExamAiError('يرجى رفع صورة من الكتاب أو الملزمة (أو كتابة عنوان الموضوع)');
      return;
    }
    setIsExamAiRunning(true);
    setExamAiError('');
    setExamAiResult(null);
    try {
      const res = await fetch('/api/academy/ai-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: examAiMode,
          subject: courseDoc.subject,
          grade: courseDoc.grade,
          topic: examAiTopic.trim(),
          count: examAiCount,
          difficulty: examAiDifficulty,
          instructorName: courseDoc.instructorName,
          imageBase64: examAiImage?.base64 || undefined,
          imageMimeType: examAiImage?.mimeType || undefined,
        }),
      });
      const rawText = await res.text();
      let data: any = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        throw new Error(
          res.status === 413
            ? 'حجم الصورة كبير جداً، يرجى اختيار صورة أصغر'
            : 'استجابة غير صالحة من الخادم، يرجى المحاولة مرة أخرى'
        );
      }
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'تعذر تحليل الصورة وتوليد الأسئلة');
      }
      setExamAiResult(data.result);
    } catch (err: any) {
      setExamAiError(err?.message || 'حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي');
    } finally {
      setIsExamAiRunning(false);
    }
  };

  const handleSaveExamImageResult = async () => {
    if (!examAiResult?.questions || !Array.isArray(examAiResult.questions) || examAiResult.questions.length === 0) return;
    const type: 'exam' | 'challenge60' = examAiMode === 'challenge60' ? 'challenge60' : 'exam';
    const mappedQuestions: AcademyExamQuestion[] = examAiResult.questions.map((q: any, idx: number) => ({
      id: `q_${Date.now()}_${idx}`,
      question: String(q.question || '').trim(),
      options: Array.isArray(q.options) && q.options.length >= 2 ? q.options.map(String) : ['أ', 'ب', 'ج', 'د'],
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
      explanation: q.explanation ? String(q.explanation) : '',
      difficulty: q.difficulty === 'easy' || q.difficulty === 'hard' ? q.difficulty : 'medium',
    }));

    const newExam: AcademyExam = {
      id: `exam_${Date.now()}`,
      title: String(examAiResult.examTitle || examAiTopic || (type === 'challenge60' ? 'تحدي 60 ثانية' : 'اختبار مولّد من صورة')),
      type,
      durationMinutes: type === 'challenge60' ? 1 : Math.max(5, mappedQuestions.length * 2),
      isPublished: true,
      questions: mappedQuestions,
      createdAt: new Date().toISOString(),
    };

    await persistCourseDoc(
      { ...courseDoc, exams: [newExam, ...courseDoc.exams] },
      'تم حفظ ونشر الاختبار المولّد من الصورة لطلاب الدورة'
    );
    setExamAiResult(null);
    setExamAiImage(null);
    setExamAiTopic('');
    setShowImageExamPanel(false);
  };

  const handleSaveAiExamToBank = async (type: 'exam' | 'challenge60') => {
    if (!aiResult?.questions || !Array.isArray(aiResult.questions) || aiResult.questions.length === 0) return;
    const mappedQuestions: AcademyExamQuestion[] = aiResult.questions.map((q: any, idx: number) => ({
      id: `q_${Date.now()}_${idx}`,
      question: String(q.question || '').trim(),
      options: Array.isArray(q.options) && q.options.length >= 2 ? q.options.map(String) : ['أ', 'ب', 'ج', 'د'],
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
      explanation: q.explanation ? String(q.explanation) : '',
      difficulty: q.difficulty === 'easy' || q.difficulty === 'hard' ? q.difficulty : 'medium',
    }));

    const newExam: AcademyExam = {
      id: `exam_${Date.now()}`,
      title: String(aiResult.examTitle || aiTopic || (type === 'challenge60' ? 'تحدي 60 ثانية' : 'اختبار ذكي')),
      type,
      durationMinutes: type === 'challenge60' ? 1 : Math.max(5, mappedQuestions.length * 2),
      isPublished: true,
      questions: mappedQuestions,
      createdAt: new Date().toISOString(),
    };

    await persistCourseDoc(
      { ...courseDoc, exams: [newExam, ...courseDoc.exams] },
      type === 'challenge60'
        ? 'تم حفظ ونشر تحدي الـ 60 ثانية في مركز الامتحانات'
        : 'تم حفظ ونشر الاختبار الوزاري في مركز الامتحانات'
    );
    setActiveTab('exams');
  };

  const handleAttachAiSummaryToLecture = async () => {
    if (!aiResult || !targetLectureForAi) {
      showToast('error', 'يرجى اختيار المحاضرة التي تريد إرفاق الملخص والبطاقات بها');
      return;
    }

    const summaryPoints: string[] = Array.isArray(aiResult.summaryPoints)
      ? aiResult.summaryPoints.map(String)
      : [];
    const flashcards: AcademyFlashcard[] = Array.isArray(aiResult.flashcards)
      ? aiResult.flashcards.map((f: any, i: number) => ({
          id: `fc_${Date.now()}_${i}`,
          front: String(f.front || ''),
          back: String(f.back || ''),
        }))
      : [];

    const updatedChapters = courseDoc.chapters.map(ch => ({
      ...ch,
      lectures: ch.lectures.map(l =>
        l.id === targetLectureForAi
          ? {
              ...l,
              summaryPoints,
              flashcards,
            }
          : l
      ),
    }));

    await persistCourseDoc(
      { ...courseDoc, chapters: updatedChapters },
      'تم إرفاق الملخص الذهبي وبطاقات الحفظ بالمحاضرة بنجاح'
    );
    // Clear the attached summary preview so the green button and summary disappear cleanly
    setAiResult(null);
    setTargetLectureForAi('');
    setAiTopic('');
    setAiContent('');
    setAiImage(null);
  };

  const handleApplyAiCopywriter = async () => {
    if (!aiResult) return;
    const outcomes = Array.isArray(aiResult.learningOutcomes)
      ? aiResult.learningOutcomes.map(String)
      : courseDoc.learningOutcomes;
    const updated: AcademyCourseDoc = {
      ...courseDoc,
      courseTitle: aiResult.courseTitle ? String(aiResult.courseTitle) : courseDoc.courseTitle,
      description: aiResult.courseDescription ? String(aiResult.courseDescription) : courseDoc.description,
      learningOutcomes: outcomes,
    };
    setOutcomesDraft(outcomes.join('\n'));
    await persistCourseDoc(updated, 'تم تطبيق الوصف والمخرجات التعليمية على ملف الدورة');
  };

  // --- Handlers: Manual Exam Builder ---
  const handleAddDraftQuestion = () => {
    if (!draftQText.trim() || draftOptions.some(o => !o.trim())) {
      showToast('error', 'يرجى كتابة نص السؤال والخيارات الأربعة كاملة');
      return;
    }
    const q: AcademyExamQuestion = {
      id: `q_${Date.now()}`,
      question: draftQText.trim(),
      options: [...draftOptions.map(o => o.trim())],
      correctIndex: draftCorrect,
      explanation: draftExplanation.trim() || undefined,
      difficulty: 'medium',
    };
    setExamQuestions(prev => [...prev, q]);
    setDraftQText('');
    setDraftOptions(['', '', '', '']);
    setDraftCorrect(0);
    setDraftExplanation('');
  };

  const handleSaveManualExam = async () => {
    if (!examTitle.trim() || examQuestions.length === 0) {
      showToast('error', 'يرجى إدخال عنوان الاختبار وإضافة سؤال واحد على الأقل');
      return;
    }
    const newExam: AcademyExam = {
      id: `exam_${Date.now()}`,
      title: examTitle.trim(),
      type: examType,
      durationMinutes: examType === 'challenge60' ? 1 : Math.max(1, Number(examDuration) || 15),
      isPublished: true,
      questions: examQuestions,
      createdAt: new Date().toISOString(),
    };
    setShowExamBuilder(false);
    setExamTitle('');
    setExamQuestions([]);
    await persistCourseDoc({ ...courseDoc, exams: [newExam, ...courseDoc.exams] }, 'تم نشر الاختبار بنجاح');
  };

  const handleToggleExamPublish = async (examId: string) => {
    const nextExams = courseDoc.exams.map(ex =>
      ex.id === examId ? { ...ex, isPublished: !ex.isPublished } : ex
    );
    await persistCourseDoc({ ...courseDoc, exams: nextExams }, 'تم تحديث حالة نشر الاختبار');
  };

  const handleDeleteExam = async (examId: string) => {
    await persistCourseDoc(
      { ...courseDoc, exams: courseDoc.exams.filter(ex => ex.id !== examId) },
      'تم حذف الاختبار'
    );
  };

  const handleSaveEditedExam = async () => {
    if (!editingExam) return;
    if (!editingExam.title.trim()) {
      showToast('error', 'يرجى إدخال عنوان الاختبار أو التحدي');
      return;
    }
    const validQuestions = editingExam.questions.filter(
      q => q.question.trim() && q.options.some(o => o.trim())
    );
    if (validQuestions.length === 0) {
      showToast('error', 'يجب أن يحتوي الاختبار على سؤال واحد على الأقل');
      return;
    }
    const normalized: AcademyExam = {
      ...editingExam,
      title: editingExam.title.trim(),
      durationMinutes: editingExam.type === 'challenge60' ? 1 : Math.max(1, Number(editingExam.durationMinutes) || 10),
      questions: validQuestions.map(q => ({
        ...q,
        question: q.question.trim(),
        options: q.options.map(o => o.trim()),
        explanation: q.explanation?.trim() || undefined,
      })),
    };
    const nextExams = courseDoc.exams.map(ex => (ex.id === normalized.id ? normalized : ex));
    setEditingExam(null);
    await persistCourseDoc({ ...courseDoc, exams: nextExams }, 'تم حفظ تعديلات الاختبار بنجاح');
  };

  const openEditSummaryModal = (chapterId: string, lec: AcademyLecture) => {
    setEditingSummaryTarget({
      chapterId,
      lectureId: lec.id,
      lectureTitle: lec.title,
      summaryPoints: Array.isArray(lec.summaryPoints) ? [...lec.summaryPoints] : [],
      flashcards: Array.isArray(lec.flashcards) ? lec.flashcards.map(fc => ({ ...fc })) : [],
    });
  };

  const handleSaveEditedSummary = async () => {
    if (!editingSummaryTarget) return;
    const cleanedPoints = editingSummaryTarget.summaryPoints.map(p => p.trim()).filter(Boolean);
    const cleanedCards = editingSummaryTarget.flashcards
      .map((fc, idx) => ({
        id: fc.id || `fc_${Date.now()}_${idx}`,
        front: fc.front.trim(),
        back: fc.back.trim(),
      }))
      .filter(fc => fc.front || fc.back);

    const updatedChapters = courseDoc.chapters.map(ch =>
      ch.id !== editingSummaryTarget.chapterId
        ? ch
        : {
            ...ch,
            lectures: ch.lectures.map(l =>
              l.id === editingSummaryTarget.lectureId
                ? {
                    ...l,
                    summaryPoints: cleanedPoints,
                    flashcards: cleanedCards,
                  }
                : l
            ),
          }
    );
    setEditingSummaryTarget(null);
    await persistCourseDoc(
      { ...courseDoc, chapters: updatedChapters },
      'تم تحديث الملخص الذهبي وبطاقات الحفظ بنجاح'
    );
  };

  // --- Handlers: Live Sessions & Q&A ---
  const handleCreateLiveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveTitle.trim() || !liveDate || !liveTime || !liveUrl.trim()) {
      showToast('error', 'يرجى ملء عنوان البث، التاريخ، الوقت، والرابط');
      return;
    }
    const session: AcademyLiveSession = {
      id: `live_${Date.now()}`,
      title: liveTitle.trim(),
      chapterTag: liveChapterTag.trim() || undefined,
      scheduledDate: liveDate,
      scheduledTime: liveTime,
      streamUrl: liveUrl.trim(),
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    };
    setLiveTitle('');
    setLiveChapterTag('');
    setLiveDate('');
    setLiveTime('');
    setLiveUrl('');
    await persistCourseDoc(
      { ...courseDoc, liveSessions: [session, ...courseDoc.liveSessions] },
      'تم جدولة جلسة البث المباشر للطلاب'
    );
  };

  const handleUpdateLiveStatus = async (sessionId: string, status: AcademyLiveSession['status']) => {
    const nextSessions = courseDoc.liveSessions.map(s =>
      s.id === sessionId ? { ...s, status } : s
    );
    await persistCourseDoc({ ...courseDoc, liveSessions: nextSessions }, 'تم تحديث حالة البث المباشر');
  };

  const handleDeleteLiveSession = async (sessionId: string) => {
    await persistCourseDoc(
      { ...courseDoc, liveSessions: courseDoc.liveSessions.filter(s => s.id !== sessionId) },
      'تم حذف جلسة البث'
    );
  };

  const handleReplyQa = async (qaId: string) => {
    const reply = (qaReplyDrafts[qaId] || '').trim();
    if (!reply) return;
    const nextQa = courseDoc.qaItems.map(item =>
      item.id === qaId
        ? { ...item, answer: reply, answeredAt: new Date().toISOString() }
        : item
    );
    await persistCourseDoc({ ...courseDoc, qaItems: nextQa }, 'تم إرسال إجابتك للطالب بنجاح');
  };

  const handleDeleteQa = async (qaId: string) => {
    await persistCourseDoc(
      { ...courseDoc, qaItems: courseDoc.qaItems.filter(q => q.id !== qaId) },
      'تم حذف السؤال'
    );
  };

  // --- Handlers: Announcements ---
  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) {
      showToast('error', 'يرجى كتابة عنوان الإشعار ونص الرسالة');
      return;
    }
    const newAnn = {
      id: `ann_${Date.now()}`,
      title: annTitle.trim(),
      message: annMessage.trim(),
      createdAt: new Date().toISOString(),
    };
    setAnnTitle('');
    setAnnMessage('');
    await persistCourseDoc(
      { ...courseDoc, announcements: [newAnn, ...courseDoc.announcements] },
      'تم إرسال الإشعار لجميع طلاب الدورة'
    );
  };

  const handleDeleteAnnouncement = async (annId: string) => {
    await persistCourseDoc(
      { ...courseDoc, announcements: courseDoc.announcements.filter(a => a.id !== annId) },
      'تم حذف الإشعار'
    );
  };

  const unreadQaBadge =
    activeTab !== 'live_qa' && unansweredQaCount > seenQaCount
      ? unansweredQaCount - seenQaCount
      : undefined;

  const bottomNavItems = useMemo(() => {
    const items: {
      id: StudioTab;
      label: string;
      icon: React.ComponentType<any>;
      accent: 'teal' | 'indigo' | 'cyan' | 'rose' | 'sky' | 'emerald';
      badge?: number;
    }[] = [
      { id: 'courses', label: 'المنهج', icon: BookOpen, accent: 'teal' },
      { id: 'ai_copilot', label: 'الذكاء', icon: Sparkles, accent: 'indigo' },
      { id: 'exams', label: 'الاختبارات', icon: FileCheck2, accent: 'cyan' },
      {
        id: 'live_qa',
        label: 'البث',
        icon: Radio,
        accent: 'rose',
        badge: unreadQaBadge,
      },
      { id: 'students', label: 'الطلاب', icon: Users, accent: 'sky' },
    ];
    if (academySettings.showWalletTab) {
      items.push({ id: 'wallet', label: 'المحفظة', icon: Wallet, accent: 'emerald' });
    }
    return items;
  }, [academySettings.showWalletTab, unreadQaBadge]);

  const filteredStudentCodes = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return activatedStudentCodes;
    return activatedStudentCodes.filter(
      c =>
        c.code.toLowerCase().includes(q) ||
        String(c.usedBy || '').toLowerCase().includes(q) ||
        String(c.studentName || '').toLowerCase().includes(q)
    );
  }, [activatedStudentCodes, studentSearch]);

  const avgExamPercentage = useMemo(() => {
    if (courseDoc.submissions.length === 0) return null;
    const sum = courseDoc.submissions.reduce((acc, s) => acc + (Number(s.percentage) || 0), 0);
    return Math.round(sum / courseDoc.submissions.length);
  }, [courseDoc.submissions]);

  const activeTabColors: Record<string, { bar: string; box: string; text: string }> = {
    teal: { bar: 'bg-teal-400', box: 'bg-teal-400/15 text-teal-300', text: 'text-teal-300' },
    indigo: { bar: 'bg-indigo-400', box: 'bg-indigo-400/15 text-indigo-300', text: 'text-indigo-300' },
    cyan: { bar: 'bg-cyan-400', box: 'bg-cyan-400/15 text-cyan-300', text: 'text-cyan-300' },
    rose: { bar: 'bg-rose-400', box: 'bg-rose-400/15 text-rose-300', text: 'text-rose-300' },
    sky: { bar: 'bg-sky-400', box: 'bg-sky-400/15 text-sky-300', text: 'text-sky-300' },
    emerald: { bar: 'bg-emerald-400', box: 'bg-emerald-400/15 text-emerald-300', text: 'text-emerald-300' },
  };

  return (
    <div
      className="min-h-screen w-full bg-[#090F1E] text-slate-100 flex flex-col font-sans relative overflow-x-hidden"
      dir="rtl"
    >
      {/* Calm Atmospheric Background Glow (Eye-Comfortable Aurora Slate) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-32 right-1/4 w-[460px] h-[320px] rounded-full bg-teal-500/10 blur-[130px]" />
        <div className="absolute top-1/3 -left-24 w-[420px] h-[340px] rounded-full bg-indigo-500/10 blur-[130px]" />
        <div className="absolute bottom-0 right-0 w-[360px] h-[280px] rounded-full bg-cyan-500/5 blur-[120px]" />
      </div>

      {/* Refined Top App Bar — Full Title Always Visible */}
      <header className="sticky top-0 z-30 bg-gradient-to-l from-[#0C1730]/96 via-[#0B1224]/95 to-[#0E1A33]/96 backdrop-blur-xl border-b border-teal-400/20 shadow-[0_8px_32px_rgba(2,6,23,0.48)] px-3.5 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              title="الرجوع"
              className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 text-slate-200 flex items-center justify-center shrink-0 transition-colors mt-0.5 sm:mt-0"
            >
              <ArrowRight size={17} />
            </button>

            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400/25 via-cyan-500/15 to-indigo-500/25 border border-teal-400/35 text-teal-300 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(45,212,191,0.14)] mt-0.5 sm:mt-0">
              <GraduationCap size={20} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm sm:text-base font-black text-white leading-snug break-words">
                {courseDoc.instructorName}
              </p>
              <p className="text-[11px] font-medium text-teal-300/85 leading-snug break-words mt-0.5">
                {courseDoc.courseTitle || `${courseDoc.subject} · ${courseDoc.grade}`}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={loadStudioData}
              disabled={isLoading || isSaving}
              title="تحديث البيانات"
              className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 text-slate-200 flex items-center justify-center transition-colors shrink-0"
            >
              <RefreshCw size={15} className={isLoading || isSaving ? 'animate-spin text-teal-300' : ''} />
            </button>

            <button
              type="button"
              onClick={onLogout}
              title="تسجيل الخروج"
              className="h-9 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors shrink-0"
            >
              <LogOut size={14} />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Canvas (padded at bottom for Fixed Bottom Navigation) */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 pb-28 lg:pb-32 space-y-5">
        {/* Feedback Toast */}
        {toast && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 shadow-lg backdrop-blur-md ${
              toast.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
            }`}
          >
            <span className="flex items-center gap-2">
              {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{toast.text}</span>
            </span>
            <button type="button" onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">
              <X size={14} />
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 1: المنهج والدورات (COURSES & CHAPTERS)                 */}
        {/* ============================================================== */}
        {activeTab === 'courses' && (
          <div className="space-y-5">
            {/* Compact Aurora Hero Overview Card */}
            <section className="rounded-3xl bg-gradient-to-br from-[#162646] via-[#121D36] to-[#0E172B] border border-teal-400/20 p-5 shadow-[0_12px_40px_rgba(2,6,23,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-teal-300">
                    <span>استوديو أكاديمية بيرق الرقمية</span>
                    {courseDoc.instructorCode && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span className="font-mono text-slate-300" dir="ltr">
                          {courseDoc.instructorCode}
                        </span>
                      </>
                    )}
                  </div>
                  <h1 className="text-lg sm:text-xl font-black text-white leading-snug">
                    {courseDoc.courseTitle}
                  </h1>
                  <p className="text-xs text-slate-300/85 leading-relaxed line-clamp-2">
                    {courseDoc.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingCourseInfo(v => !v)}
                  className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 self-start whitespace-nowrap shrink-0 transition-colors"
                >
                  <Edit3 size={14} className="text-teal-300" />
                  <span>{editingCourseInfo ? 'إغلاق التعديل' : 'تعديل التعريف'}</span>
                </button>
              </div>

              {/* Compact 4-Column Inline Metrics Bar */}
              <div className="grid grid-cols-4 divide-x divide-x-reverse divide-slate-700/60 bg-[#0A1122]/65 border border-slate-700/50 rounded-2xl py-3">
                <div className="text-center px-2">
                  <p className="text-lg sm:text-xl font-black text-teal-300 font-mono tabular-nums">
                    {allLectures.length}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-bold text-slate-400">محاضرة</p>
                </div>
                <div className="text-center px-2">
                  <p className="text-lg sm:text-xl font-black text-sky-300 font-mono tabular-nums">
                    {verifiedRedeemedCount}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-bold text-slate-400">مشترك</p>
                </div>
                <div className="text-center px-2">
                  <p className="text-lg sm:text-xl font-black text-indigo-300 font-mono tabular-nums">
                    {courseDoc.exams.length}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-bold text-slate-400">اختبار</p>
                </div>
                <div className="text-center px-2">
                  <p className="text-lg sm:text-xl font-black text-emerald-300 font-mono tabular-nums">
                    {freeLecturesCount}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-bold text-slate-400">معاينة مجانية</p>
                </div>
              </div>

              {/* Inline Course Profile Editor (when toggled) */}
              {editingCourseInfo && (
                <form
                  onSubmit={handleSaveCourseProfile}
                  className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4 border-t border-slate-700/60"
                >
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">عنوان الدورة *</label>
                    <input
                      type="text"
                      required
                      value={courseDoc.courseTitle}
                      onChange={e => setCourseDoc(prev => ({ ...prev, courseTitle: e.target.value }))}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white focus:border-teal-400 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">سعر الاشتراك المعروض</label>
                    <input
                      type="text"
                      value={courseDoc.priceLabel || ''}
                      onChange={e => setCourseDoc(prev => ({ ...prev, priceLabel: e.target.value }))}
                      placeholder="مثال: 15,000 د.ع"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white focus:border-teal-400 outline-none"
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-slate-300">
                      صورة غلاف الدورة (اختياري — يُستخدم غلاف أول محاضرة تلقائياً إن تُرك فارغاً)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="h-10 px-4 rounded-xl bg-teal-400/15 hover:bg-teal-400/25 border border-teal-400/35 text-teal-200 text-xs font-bold inline-flex items-center gap-2 cursor-pointer">
                        <Upload size={14} />
                        <span>رفع صورة غلاف</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePickCourseCover}
                          className="hidden"
                        />
                      </label>
                      {courseDoc.coverImageUrl && (
                        <div className="flex items-center gap-2">
                          <img
                            src={courseDoc.coverImageUrl}
                            alt="غلاف الدورة"
                            className="w-16 h-10 rounded-lg object-cover border border-slate-600"
                          />
                          <button
                            type="button"
                            onClick={() => setCourseDoc(prev => ({ ...prev, coverImageUrl: undefined }))}
                            className="text-xs text-rose-300 hover:underline font-bold"
                          >
                            إزالة
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-slate-300">وصف الدورة</label>
                    <textarea
                      rows={3}
                      value={courseDoc.description}
                      onChange={e => setCourseDoc(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full p-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white leading-relaxed focus:border-teal-400 outline-none"
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-slate-300">
                      مخرجات الدورة (نقطة واحدة في كل سطر)
                    </label>
                    <textarea
                      rows={3}
                      value={outcomesDraft}
                      onChange={e => setOutcomesDraft(e.target.value)}
                      className="w-full p-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white leading-relaxed focus:border-teal-400 outline-none"
                    />
                  </div>
                  <div className="md:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="h-10 px-5 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black flex items-center gap-2 whitespace-nowrap shadow-md"
                    >
                      <Save size={14} />
                      <span>حفظ ملف الدورة</span>
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Add Chapter Card */}
            <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-black text-white">الفصول والمحاضرات</h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    أضف فصول المادة ثم ارفع المحاضرات بلصق رابط يوتيوب
                  </p>
                </div>
              </div>

              <form onSubmit={handleAddChapter} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  required
                  value={newChapterTitle}
                  onChange={e => setNewChapterTitle(e.target.value)}
                  placeholder="اسم الفصل الجديد (مثال: الفصل الأول — الأساسيات)"
                  className="md:col-span-5 h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white placeholder:text-slate-500 focus:border-teal-400 outline-none"
                />
                <input
                  type="text"
                  value={newChapterDesc}
                  onChange={e => setNewChapterDesc(e.target.value)}
                  placeholder="وصف مختصر للفصل (اختياري)"
                  className="md:col-span-4 h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white placeholder:text-slate-500 focus:border-teal-400 outline-none"
                />
                <button
                  type="submit"
                  className="md:col-span-3 h-10 px-4 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 hover:brightness-105 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm"
                >
                  <Plus size={15} />
                  <span>إضافة فصل</span>
                </button>
              </form>
            </section>

            {/* Chapters List */}
            {courseDoc.chapters.length === 0 ? (
              <div className="bg-[#111B30]/70 border border-dashed border-slate-700/80 rounded-2xl p-8 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-teal-400/15 border border-teal-400/30 text-teal-300 flex items-center justify-center mx-auto">
                  <Layers size={22} />
                </div>
                <h3 className="text-sm font-black text-white">ابدأ ببناء منهجك الأول</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  أنشئ الفصل الأول من الأعلى، ثم أضف محاضراتك عبر لصق روابط يوتيوب مع فتح محاضرة مجانية للمعاينة.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {courseDoc.chapters.map((chapter, chIdx) => {
                  const isExpanded = expandedChapterId === chapter.id;
                  return (
                    <div
                      key={chapter.id}
                      className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl overflow-hidden"
                    >
                      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setExpandedChapterId(isExpanded ? null : chapter.id)}
                          className="flex items-center gap-3 text-right flex-1 min-w-0"
                        >
                          <span className="w-8 h-8 rounded-xl bg-teal-400/15 border border-teal-400/25 text-teal-300 font-mono font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                            {chIdx + 1}
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-black text-white truncate">{chapter.title}</h3>
                            <p className="text-[11px] text-slate-400 truncate">
                              {chapter.lectures.length} محاضرات
                              {chapter.description ? ` · ${chapter.description}` : ''}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedChapterId(chapter.id);
                              openAddLectureModal(chapter.id);
                            }}
                            className="h-8 px-3 rounded-xl bg-teal-400/15 hover:bg-teal-400/25 border border-teal-400/35 text-teal-200 text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition-colors"
                          >
                            <Youtube size={14} className="text-rose-400" />
                            <span>إضافة محاضرة</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteChapter(chapter.id)}
                            title="حذف الفصل"
                            className="w-8 h-8 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center"
                          >
                            <Trash2 size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setExpandedChapterId(isExpanded ? null : chapter.id)}
                            className="w-8 h-8 rounded-xl bg-slate-800/80 text-slate-300 flex items-center justify-center"
                          >
                            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="border-t border-slate-700/50 bg-[#0B1222]/80 p-3.5 space-y-2.5">
                          {chapter.lectures.length === 0 ? (
                            <div className="text-center py-5 space-y-2">
                              <p className="text-xs text-slate-400">لا توجد محاضرات في هذا الفصل بعد</p>
                              <button
                                type="button"
                                onClick={() => openAddLectureModal(chapter.id)}
                                className="h-8 px-3.5 rounded-xl bg-teal-400/15 hover:bg-teal-400/25 border border-teal-400/30 text-xs font-bold text-teal-200 inline-flex items-center gap-1.5"
                              >
                                <Plus size={14} />
                                <span>أضف أول محاضرة عبر رابط يوتيوب</span>
                              </button>
                            </div>
                          ) : (
                            chapter.lectures.map((lec, lecIdx) => {
                              const thumb = `https://img.youtube.com/vi/${lec.videoId}/hqdefault.jpg`;
                              return (
                                <div
                                  key={lec.id}
                                  className="bg-[#121D34] border border-slate-700/50 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewLecture(lec)}
                                      className="relative w-24 h-14 rounded-lg overflow-hidden bg-slate-950 border border-slate-700/60 shrink-0 group"
                                    >
                                      <img
                                        src={thumb}
                                        alt={lec.title}
                                        className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                                      />
                                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                        <div className="w-7 h-7 rounded-full bg-teal-400 text-slate-950 flex items-center justify-center shadow">
                                          <Play size={13} className="fill-current" />
                                        </div>
                                      </div>
                                    </button>

                                    <div className="min-w-0 space-y-1">
                                      <p className="text-xs sm:text-sm font-bold text-white truncate">
                                        {lecIdx + 1}. {lec.title}
                                      </p>
                                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                                        {lec.duration && (
                                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                            <Clock size={11} />
                                            {lec.duration}
                                          </span>
                                        )}
                                        <span
                                          className={
                                            lec.isFreePreview
                                              ? 'text-emerald-400 font-bold'
                                              : 'text-slate-400'
                                          }
                                        >
                                          {lec.isFreePreview ? 'معاينة مجانية' : 'للمشتركين بالكود'}
                                        </span>
                                        {lec.pdfUrl && <span className="text-cyan-300">· PDF</span>}
                                        {lec.flashcards && lec.flashcards.length > 0 && (
                                          <span className="text-indigo-300">
                                            · {lec.flashcards.length} بطاقة
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewLecture(lec)}
                                      className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1 whitespace-nowrap"
                                    >
                                      <Play size={12} className="text-teal-300" />
                                      <span>تشغيل</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleToggleLectureFree(chapter.id, lec.id)}
                                      className={`h-8 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 whitespace-nowrap ${
                                        lec.isFreePreview
                                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                                          : 'bg-slate-800/80 border-slate-700/60 text-slate-300'
                                      }`}
                                    >
                                      {lec.isFreePreview ? <Unlock size={12} /> : <Lock size={12} />}
                                      <span>{lec.isFreePreview ? 'مجانية' : 'بالكود'}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => openEditSummaryModal(chapter.id, lec)}
                                      title="تعديل الملخص والبطاقات"
                                      className="h-8 px-2.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/30 text-xs font-bold text-indigo-200 flex items-center gap-1 whitespace-nowrap"
                                    >
                                      <Sparkles size={12} className="text-indigo-300" />
                                      <span>الملخص</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => openEditLectureModal(chapter.id, lec)}
                                      title="تعديل بيانات المحاضرة"
                                      className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
                                    >
                                      <Edit3 size={13} />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setLectureDeleteTarget({
                                          chapterId: chapter.id,
                                          lectureId: lec.id,
                                          lectureTitle: lec.title,
                                        })
                                      }
                                      title="حذف المحاضرة"
                                      className="w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 2: استوديو الذكاء الاصطناعي (AI CO-PILOT)               */}
        {/* ============================================================== */}
        {activeTab === 'ai_copilot' && (
          <div className="space-y-5">
            <div className="rounded-3xl bg-gradient-to-br from-[#1B1F44] via-[#151B36] to-[#10182C] border border-indigo-400/25 p-5 space-y-1">
              <div className="flex items-center gap-2 text-indigo-300 text-xs font-black">
                <Sparkles size={15} />
                <span>مساعد المحاضر بالذكاء الاصطناعي</span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-white">
                جهّز اختباراتك وملخصاتك وتحدياتك خلال ثوانٍ
              </h2>
              <p className="text-xs text-slate-300/80">
                اختر الأداة المناسبة واكتب عنوان الدرس لتوليد محتوى تعليمي مخصص لمادة {courseDoc.subject} ({courseDoc.grade})
              </p>
            </div>

            {/* 4 Clean Tool Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  id: 'quiz' as AiToolMode,
                  title: 'اختبارات وزارية',
                  desc: 'أسئلة متعددة الخيارات مع الحل',
                  icon: FileCheck2,
                },
                {
                  id: 'summary_flashcards' as AiToolMode,
                  title: 'ملخصات وبطاقات',
                  desc: 'نقاط ذهبية + Flashcards',
                  icon: Layers,
                },
                {
                  id: 'copywriter' as AiToolMode,
                  title: 'وصف وخطة الدورة',
                  desc: 'صياغة جذابة وخطة محاضرات',
                  icon: Sparkles,
                },
                {
                  id: 'challenge60' as AiToolMode,
                  title: 'تحدي 60 ثانية',
                  desc: 'أسئلة سريعة للتنافس',
                  icon: Zap,
                },
              ].map(tool => {
                const Icon = tool.icon;
                const active = aiMode === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      setAiMode(tool.id);
                      setAiResult(null);
                      setAiError('');
                    }}
                    className={`p-3.5 rounded-2xl border text-right transition-all space-y-1.5 ${
                      active
                        ? 'bg-indigo-500/20 border-indigo-400/60 text-white shadow-[0_6px_24px_rgba(99,102,241,0.18)]'
                        : 'bg-[#111B30]/90 border-slate-700/50 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon size={16} className={active ? 'text-indigo-300' : 'text-slate-400'} />
                      <span className="text-xs font-black">{tool.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">{tool.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleRunAiCopilot}
              className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Image Upload Zone (Generate directly from textbook/notes photo instead of typing text) */}
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold text-indigo-200 flex items-center gap-1.5">
                    <ImageIcon size={14} className="text-indigo-300" />
                    <span>رفع صورة من الكتاب أو الملزمة أو السبورة (بديل سريع عن كتابة النص)</span>
                  </label>

                  {aiImage ? (
                    <div className="p-3 rounded-2xl bg-[#0A1122] border border-indigo-400/40 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={aiImage.previewUrl}
                          alt="الصورة المرفوعة للتحليل"
                          className="w-16 h-16 rounded-xl object-cover border border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-black text-white truncate">{aiImage.name}</p>
                          <p className="text-[11px] text-emerald-400 font-bold mt-0.5">
                            جاهزة للتحليل والتوليد التلقائي بالذكاء الاصطناعي
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAiImage(null)}
                        className="w-9 h-9 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 flex items-center justify-center shrink-0"
                        title="إزالة الصورة"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col sm:flex-row items-center justify-center gap-2.5 p-4 rounded-2xl bg-[#0A1122] border border-dashed border-indigo-400/40 hover:border-indigo-400 hover:bg-indigo-500/5 cursor-pointer transition-colors text-center">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center shrink-0">
                        <Upload size={18} />
                      </div>
                      <div className="text-center sm:text-right">
                        <p className="text-xs font-black text-white">
                          اضغط لاختيار صورة أو التقاط صورة لصفحة الدرس
                        </p>
                        <p className="text-[11px] text-slate-400">
                          سيقرأ الذكاء الاصطناعي النص والمعادلات في الصورة ويولّد الأسئلة أو الملخصات تلقائياً
                        </p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => handlePickAiImage(e, 'copilot')}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-300">
                    {aiMode === 'copywriter'
                      ? `محاور الدورة أو الفكرة الأساسية ${aiImage ? '(اختياري مع الصورة)' : '*'}`
                      : `عنوان الدرس أو الموضوع ${aiImage ? '(اختياري مع الصورة)' : '*'}`}
                  </label>
                  <input
                    type="text"
                    required={!aiImage}
                    value={aiTopic}
                    onChange={e => setAiTopic(e.target.value)}
                    placeholder={`مثال: موضوع من منهج ${courseDoc.subject} (${courseDoc.grade})`}
                    className="w-full h-11 px-4 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 outline-none"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-300">
                    نص إضافي من الملزمة أو ملاحظات المحاضرة (اختياري)
                  </label>
                  <textarea
                    rows={3}
                    value={aiContent}
                    onChange={e => setAiContent(e.target.value)}
                    placeholder="الصق هنا فقرة من الملزمة أو القوانين والتعاريف (أو اكتفِ برفع الصورة أعلاه)..."
                    className="w-full p-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white placeholder:text-slate-500 leading-relaxed focus:border-indigo-400 outline-none"
                  />
                </div>

                {(aiMode === 'quiz' || aiMode === 'challenge60') && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300">عدد الأسئلة</label>
                      <select
                        value={aiCount}
                        onChange={e => setAiCount(Number(e.target.value))}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white focus:border-indigo-400 outline-none"
                      >
                        <option value={3}>3 أسئلة</option>
                        <option value={5}>5 أسئلة</option>
                        <option value={8}>8 أسئلة</option>
                        <option value={10}>10 أسئلة</option>
                        <option value={15}>15 سؤالاً</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300">مستوى الصعوبة</label>
                      <select
                        value={aiDifficulty}
                        onChange={e => setAiDifficulty(e.target.value as any)}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white focus:border-indigo-400 outline-none"
                      >
                        <option value="easy">تأسيسي / سهل</option>
                        <option value="medium">وزاري متوسط</option>
                        <option value="hard">وزاري إثرائي متقدم</option>
                      </select>
                    </div>
                  </>
                )}
              </div>

              {aiError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2">
                  <AlertCircle size={15} />
                  <span>{aiError}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isAiRunning}
                  className="w-full sm:w-auto h-11 px-6 rounded-xl bg-gradient-to-l from-indigo-500 to-violet-500 hover:brightness-110 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-2 whitespace-nowrap shadow-lg"
                >
                  <Sparkles size={15} className={isAiRunning ? 'animate-spin' : ''} />
                  <span>{isAiRunning ? 'جاري التوليد...' : 'توليد المحتوى بالذكاء الاصطناعي'}</span>
                </button>
              </div>
            </form>

            {/* AI Results Preview & 1-Click Save */}
            {aiResult && (
              <div className="bg-[#111B30]/95 border border-indigo-400/35 rounded-2xl p-5 space-y-4">
                {(aiMode === 'quiz' || aiMode === 'challenge60') && Array.isArray(aiResult.questions) && (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700/60 pb-3">
                      <div>
                        <h3 className="text-sm font-black text-white">
                          {aiResult.examTitle || 'الأسئلة المولّدة'}
                        </h3>
                        <p className="text-xs text-slate-400">
                          {aiResult.questions.length} أسئلة جاهزة للنشر للطلاب
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveAiExamToBank(aiMode === 'challenge60' ? 'challenge60' : 'exam')}
                        className="h-10 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Check size={15} />
                        <span>
                          {aiMode === 'challenge60' ? 'حفظ ونشر كتحدي 60 ثانية' : 'حفظ ونشر في الاختبارات'}
                        </span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {aiResult.questions.map((q: any, idx: number) => (
                        <div key={idx} className="bg-[#0A1122] border border-slate-700/50 rounded-xl p-4 space-y-2.5">
                          <p className="text-xs sm:text-sm font-bold text-white">
                            {idx + 1}. {q.question}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(q.options || []).map((opt: string, oIdx: number) => (
                              <div
                                key={oIdx}
                                className={`px-3 py-2 rounded-lg text-xs border ${
                                  oIdx === Number(q.correctIndex)
                                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 font-bold'
                                    : 'bg-slate-800/50 border-slate-700/40 text-slate-300'
                                }`}
                              >
                                {opt}
                              </div>
                            ))}
                          </div>
                          {q.explanation && (
                            <p className="text-[11px] text-teal-300/90 pt-1">التوضيح: {q.explanation}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {aiMode === 'summary_flashcards' && (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700/60 pb-3">
                      <div>
                        <h3 className="text-sm font-black text-white">الملخص الذهبي وبطاقات الحفظ</h3>
                        <p className="text-xs text-slate-400">اختر محاضرة لإرفاق الملخص والبطاقات بها</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={targetLectureForAi}
                          onChange={e => setTargetLectureForAi(e.target.value)}
                          className="h-9 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none"
                        >
                          <option value="">-- اختر محاضرة --</option>
                          {allLectures.map(item => (
                            <option key={item.lecture.id} value={item.lecture.id}>
                              {item.chapterTitle} — {item.lecture.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleAttachAiSummaryToLecture}
                          disabled={!targetLectureForAi}
                          className="h-9 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Check size={14} />
                          <span>إرفاق بالمحاضرة</span>
                        </button>
                      </div>
                    </div>

                    {Array.isArray(aiResult.summaryPoints) && (
                      <ul className="space-y-1.5">
                        {aiResult.summaryPoints.map((pt: string, idx: number) => (
                          <li key={idx} className="text-xs text-slate-200 flex items-start gap-2">
                            <CheckCircle2 size={14} className="text-teal-400 shrink-0 mt-0.5" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {Array.isArray(aiResult.flashcards) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        {aiResult.flashcards.map((fc: any, idx: number) => (
                          <div key={idx} className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-3.5 space-y-2">
                            <p className="text-xs font-bold text-white">{fc.front}</p>
                            <p className="text-xs text-teal-300 border-t border-slate-700/60 pt-2">{fc.back}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {aiMode === 'copywriter' && (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700/60 pb-3">
                      <h3 className="text-sm font-black text-white">مسودة وصف وخطة الدورة</h3>
                      <button
                        type="button"
                        onClick={handleApplyAiCopywriter}
                        className="h-9 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Check size={14} />
                        <span>تطبيق على ملف الدورة</span>
                      </button>
                    </div>
                    <div className="space-y-3 text-xs">
                      <p className="text-sm font-black text-white">{aiResult.courseTitle}</p>
                      <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                        {aiResult.courseDescription}
                      </p>
                      {Array.isArray(aiResult.suggestedLectures) && (
                        <ol className="space-y-1 list-decimal list-inside text-slate-300 pt-1">
                          {aiResult.suggestedLectures.map((l: string, i: number) => (
                            <li key={i}>{l}</li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 3: الاختبارات والتحديات (EXAMS & CHALLENGES)            */}
        {/* ============================================================== */}
        {activeTab === 'exams' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-white">الاختبارات وتحديات الـ 60 ثانية</h2>
                <p className="text-xs text-slate-400">أنشئ اختباراتك يدوياً أو ارفع صورة من الكتاب لتوليدها بالذكاء الاصطناعي فوراً</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setShowImageExamPanel(v => !v);
                    setShowExamBuilder(false);
                  }}
                  className={`h-9 px-3.5 rounded-xl border text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    showImageExamPanel
                      ? 'bg-indigo-500 text-white border-indigo-400'
                      : 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-400/35 text-indigo-200'
                  }`}
                >
                  <ImageIcon size={14} />
                  <span>{showImageExamPanel ? 'إغلاق التوليد بالصورة' : 'توليد من صورة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExamBuilder(v => !v);
                    setShowImageExamPanel(false);
                  }}
                  className="h-9 px-3.5 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus size={14} />
                  <span>{showExamBuilder ? 'إغلاق المنشئ' : 'إنشاء يدوي'}</span>
                </button>
              </div>
            </div>

            {/* Dedicated Image-to-Exam AI Generator Panel right inside Exams Tab */}
            {showImageExamPanel && (
              <div className="bg-[#111B30]/95 border border-indigo-400/40 rounded-2xl p-5 space-y-4">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <Sparkles size={15} className="text-indigo-300" />
                    <span>توليد اختبار أو تحدي 60 ثانية من صورة مباشرة</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    ارفع صورة صفحة من الكتاب أو الملزمة وسيقوم الذكاء الاصطناعي بقراءتها وتوليد أسئلة جاهزة للنشر بدون كتابة نصوص.
                  </p>
                </div>

                <form onSubmit={handleRunExamImageAi} className="space-y-3.5">
                  {examAiImage ? (
                    <div className="p-3 rounded-2xl bg-[#0A1122] border border-indigo-400/40 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={examAiImage.previewUrl}
                          alt="صورة صفحة الاختبار"
                          className="w-16 h-16 rounded-xl object-cover border border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-black text-white truncate">{examAiImage.name}</p>
                          <p className="text-[11px] text-emerald-400 font-bold mt-0.5">
                            تم تجهيز الصورة لاستخراج الأسئلة
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExamAiImage(null)}
                        className="w-9 h-9 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 flex items-center justify-center shrink-0"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col sm:flex-row items-center justify-center gap-2.5 p-5 rounded-2xl bg-[#0A1122] border border-dashed border-indigo-400/45 hover:border-indigo-400 hover:bg-indigo-500/5 cursor-pointer transition-colors text-center">
                      <div className="w-11 h-11 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center shrink-0">
                        <Upload size={19} />
                      </div>
                      <div className="text-center sm:text-right">
                        <p className="text-xs font-black text-white">
                          اضغط لرفع صورة من الكتاب أو الملزمة أو السبورة
                        </p>
                        <p className="text-[11px] text-slate-400">
                          يدعم الكاميرا والمعرض (JPG / PNG / WEBP)
                        </p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => handlePickAiImage(e, 'exams')}
                        className="hidden"
                      />
                    </label>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <select
                      value={examAiMode}
                      onChange={e => setExamAiMode(e.target.value as 'quiz' | 'challenge60')}
                      className="h-10 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-indigo-400"
                    >
                      <option value="quiz">اختبار فصل / وزاري</option>
                      <option value="challenge60">تحدي الـ 60 ثانية</option>
                    </select>

                    <select
                      value={examAiCount}
                      onChange={e => setExamAiCount(Number(e.target.value))}
                      className="h-10 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-indigo-400"
                    >
                      <option value={3}>3 أسئلة</option>
                      <option value={5}>5 أسئلة</option>
                      <option value={8}>8 أسئلة</option>
                      <option value={10}>10 أسئلة</option>
                      <option value={15}>15 سؤالاً</option>
                    </select>

                    <select
                      value={examAiDifficulty}
                      onChange={e => setExamAiDifficulty(e.target.value as any)}
                      className="h-10 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-indigo-400"
                    >
                      <option value="easy">تأسيسي / سهل</option>
                      <option value="medium">وزاري متوسط</option>
                      <option value="hard">وزاري إثرائي متقدم</option>
                    </select>

                    <input
                      type="text"
                      value={examAiTopic}
                      onChange={e => setExamAiTopic(e.target.value)}
                      placeholder="عنوان اختياري للاختبار..."
                      className="h-10 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white placeholder:text-slate-500 outline-none focus:border-indigo-400"
                    />
                  </div>

                  {examAiError && (
                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs font-bold flex items-center gap-2">
                      <AlertCircle size={15} />
                      <span>{examAiError}</span>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isExamAiRunning}
                      className="w-full sm:w-auto h-10 px-5 rounded-xl bg-gradient-to-l from-indigo-500 to-violet-500 hover:brightness-110 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-2"
                    >
                      <Sparkles size={15} className={isExamAiRunning ? 'animate-spin' : ''} />
                      <span>{isExamAiRunning ? 'جاري قراءة الصورة وتوليد الأسئلة...' : 'تحليل الصورة وتوليد الاختبار'}</span>
                    </button>
                  </div>
                </form>

                {examAiResult?.questions && Array.isArray(examAiResult.questions) && (
                  <div className="pt-4 border-t border-slate-700/60 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-black text-white">
                          {examAiResult.examTitle || 'الأسئلة المستخرجة من الصورة'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {examAiResult.questions.length} أسئلة جاهزة للنشر الفوري
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveExamImageResult}
                        className="h-10 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Check size={15} />
                        <span>حفظ ونشر الاختبار للطلاب</span>
                      </button>
                    </div>

                    <div className="space-y-2.5 max-h-80 overflow-y-auto">
                      {examAiResult.questions.map((q: any, idx: number) => (
                        <div key={idx} className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-3.5 space-y-2">
                          <p className="text-xs font-bold text-white">
                            {idx + 1}. {q.question}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {(q.options || []).map((opt: string, oi: number) => (
                              <div
                                key={oi}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] border ${
                                  oi === Number(q.correctIndex)
                                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 font-bold'
                                    : 'bg-slate-800/50 border-slate-700/40 text-slate-300'
                                }`}
                              >
                                {opt}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {showExamBuilder && (
              <div className="bg-[#111B30]/95 border border-teal-400/35 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-black text-white">إنشاء اختبار أو تحدي جديد</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={examTitle}
                    onChange={e => setExamTitle(e.target.value)}
                    placeholder="عنوان الاختبار *"
                    className="h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-teal-400"
                  />
                  <select
                    value={examType}
                    onChange={e => setExamType(e.target.value as any)}
                    className="h-10 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none"
                  >
                    <option value="exam">اختبار فصل / وزاري</option>
                    <option value="challenge60">تحدي الـ 60 ثانية</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    disabled={examType === 'challenge60'}
                    value={examType === 'challenge60' ? 1 : examDuration}
                    onChange={e => setExamDuration(Number(e.target.value) || 10)}
                    dir="ltr"
                    placeholder="المدة (دقيقة)"
                    className="h-10 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white font-mono outline-none disabled:opacity-50"
                  />
                </div>

                <div className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-bold text-teal-300">
                    إضافة سؤال ({examQuestions.length} مضافة)
                  </p>
                  <input
                    type="text"
                    value={draftQText}
                    onChange={e => setDraftQText(e.target.value)}
                    placeholder="نص السؤال..."
                    className="w-full h-10 px-3 rounded-xl bg-[#111B30] border border-slate-700/60 text-xs text-white outline-none focus:border-teal-400"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {draftOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correct_option"
                          checked={draftCorrect === idx}
                          onChange={() => setDraftCorrect(idx)}
                          className="accent-teal-400"
                        />
                        <input
                          type="text"
                          value={opt}
                          onChange={e => {
                            const next = [...draftOptions] as [string, string, string, string];
                            next[idx] = e.target.value;
                            setDraftOptions(next);
                          }}
                          placeholder={`الخيار ${idx + 1}${draftCorrect === idx ? ' (الصحيح)' : ''}`}
                          className="flex-1 h-9 px-3 rounded-lg bg-[#111B30] border border-slate-700/60 text-xs text-white outline-none focus:border-teal-400"
                        />
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={draftExplanation}
                    onChange={e => setDraftExplanation(e.target.value)}
                    placeholder="توضيح الإجابة الصحيحة (اختياري)"
                    className="w-full h-9 px-3 rounded-lg bg-[#111B30] border border-slate-700/60 text-xs text-white outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleAddDraftQuestion}
                      className="h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5"
                    >
                      <Plus size={14} />
                      <span>إضافة السؤال</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveManualExam}
                      disabled={examQuestions.length === 0 || !examTitle.trim()}
                      className="h-9 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-slate-950 text-xs font-black"
                    >
                      حفظ ونشر الاختبار ({examQuestions.length})
                    </button>
                  </div>
                </div>
              </div>
            )}

            {courseDoc.exams.length === 0 ? (
              <div className="bg-[#111B30]/70 border border-dashed border-slate-700/80 rounded-2xl p-8 text-center space-y-2">
                <FileCheck2 size={24} className="text-cyan-400 mx-auto" />
                <p className="text-sm font-black text-white">لا توجد اختبارات منشورة بعد</p>
                <p className="text-xs text-slate-400">
                  استخدم زر «توليد ذكي» أو «إنشاء اختبار» لإضافة أول اختبار لطلابك.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {courseDoc.exams.map(ex => {
                  const isOpen = inspectExamId === ex.id;
                  return (
                    <div key={ex.id} className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl overflow-hidden">
                      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {ex.type === 'challenge60' ? (
                              <Zap size={15} className="text-teal-300 shrink-0" />
                            ) : (
                              <FileCheck2 size={15} className="text-cyan-300 shrink-0" />
                            )}
                            <h3 className="text-sm font-black text-white">{ex.title}</h3>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {ex.type === 'challenge60' ? 'تحدي 60 ثانية' : `اختبار (${ex.durationMinutes} د)`}
                            {' · '}
                            <span className="font-mono tabular-nums">{ex.questions.length}</span> أسئلة
                            {' · '}
                            <span className={ex.isPublished ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                              {ex.isPublished ? 'منشور' : 'مخفي'}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setInspectExamId(isOpen ? null : ex.id)}
                            className="h-8 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 whitespace-nowrap"
                          >
                            {isOpen ? 'إخفاء' : 'الأسئلة'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingExam({
                                ...ex,
                                questions: ex.questions.map(q => ({ ...q, options: [...q.options] })),
                              })
                            }
                            title="تعديل الاختبار أو التحدي"
                            className="h-8 px-2.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/30 text-indigo-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                          >
                            <Edit3 size={13} />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleExamPublish(ex.id)}
                            className={`h-8 px-3 rounded-lg border text-xs font-bold whitespace-nowrap ${
                              ex.isPublished
                                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                                : 'bg-slate-800 border-slate-700 text-slate-300'
                            }`}
                          >
                            {ex.isPublished ? 'إخفاء' : 'نشر'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExam(ex.id)}
                            title="حذف"
                            className="w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="border-t border-slate-700/50 bg-[#0A1122] p-4 space-y-2.5">
                          {ex.questions.map((q, idx) => (
                            <div key={q.id} className="bg-[#111B30] border border-slate-700/50 rounded-xl p-3 space-y-2">
                              <p className="text-xs font-bold text-white">
                                {idx + 1}. {q.question}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {q.options.map((o, oi) => (
                                  <div
                                    key={oi}
                                    className={`px-2.5 py-1.5 rounded-lg text-[11px] ${
                                      oi === q.correctIndex
                                        ? 'bg-emerald-500/15 text-emerald-200 font-bold border border-emerald-400/35'
                                        : 'bg-slate-800/50 text-slate-300'
                                    }`}
                                  >
                                    {o}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Submissions Leaderboard */}
            <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <Award size={16} className="text-teal-300" />
                  <span>نتائج الطلاب</span>
                </h3>
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  {courseDoc.submissions.length} محاولة
                </span>
              </div>
              {courseDoc.submissions.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  ستظهر هنا درجات الطلاب تلقائياً فور حلّهم لأي اختبار أو تحدٍ.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-slate-700/60 text-slate-400">
                      <tr>
                        <th className="py-2.5 px-3">الطالب</th>
                        <th className="py-2.5 px-3">الاختبار</th>
                        <th className="py-2.5 px-3">الدرجة</th>
                        <th className="py-2.5 px-3">النسبة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {courseDoc.submissions.slice(0, 30).map(sub => (
                        <tr key={sub.id} className="hover:bg-slate-800/40">
                          <td className="py-2.5 px-3 font-bold text-white">{sub.studentName}</td>
                          <td className="py-2.5 px-3 text-slate-300">{sub.examTitle}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-white">
                            {sub.score} / {sub.total}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-emerald-400">
                            {sub.percentage}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 4: البث المباشر وغرفة الأسئلة (LIVE & Q&A)              */}
        {/* ============================================================== */}
        {activeTab === 'live_qa' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Live Sessions */}
            <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-black text-white flex items-center gap-2">
                  <Radio size={16} className="text-rose-400" />
                  <span>جلسات البث المباشر (YouTube Live)</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">جدول مراجعاتك المباشرة ليراها طلاب الدورة فوراً</p>
              </div>

              <form onSubmit={handleCreateLiveSession} className="space-y-3 border-b border-slate-700/60 pb-4">
                <input
                  type="text"
                  required
                  value={liveTitle}
                  onChange={e => setLiveTitle(e.target.value)}
                  placeholder="عنوان البث (مثال: مراجعة الفصل الأول)"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-rose-400"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 pr-1">التاريخ</label>
                    <div className="relative">
                      <input
                        type="date"
                        required
                        dir="ltr"
                        lang="en"
                        value={liveDate}
                        onChange={e => setLiveDate(e.target.value)}
                        className={`w-full h-10 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs font-mono outline-none focus:border-rose-400 ${
                          liveDate ? 'text-white' : 'text-transparent'
                        }`}
                      />
                      {!liveDate && (
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400 font-bold">
                          اختر التاريخ
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 pr-1">الوقت</label>
                    <div className="relative">
                      <input
                        type="time"
                        required
                        dir="ltr"
                        lang="en"
                        value={liveTime}
                        onChange={e => setLiveTime(e.target.value)}
                        className={`w-full h-10 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs font-mono outline-none focus:border-rose-400 ${
                          liveTime ? 'text-white' : 'text-transparent'
                        }`}
                      />
                      {!liveTime && (
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400 font-bold">
                          اختر الوقت
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <input
                  type="text"
                  value={liveChapterTag}
                  onChange={e => setLiveChapterTag(e.target.value)}
                  placeholder="الفصل المرتبط (اختياري)"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none"
                />
                <input
                  type="url"
                  required
                  dir="ltr"
                  value={liveUrl}
                  onChange={e => setLiveUrl(e.target.value)}
                  placeholder="https://youtube.com/live/..."
                  className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white font-mono outline-none focus:border-rose-400"
                />
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-gradient-to-l from-rose-500 to-pink-500 hover:brightness-110 text-white text-xs font-black flex items-center justify-center gap-1.5"
                >
                  <Plus size={14} />
                  <span>جدولة ونشر البث المباشر</span>
                </button>
              </form>

              {courseDoc.liveSessions.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">لا توجد جلسات بث مجدولة حالياً</p>
              ) : (
                <div className="space-y-2.5">
                  {courseDoc.liveSessions.map(s => (
                    <div key={s.id} className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-white">{s.title}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                            {s.scheduledDate} · {s.scheduledTime}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteLiveSession(s.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {(['scheduled', 'live', 'ended'] as const).map(st => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleUpdateLiveStatus(s.id, st)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                s.status === st
                                  ? st === 'live'
                                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                                    : 'bg-teal-400/15 border-teal-400/40 text-teal-200'
                                  : 'bg-slate-800/70 border-slate-700/50 text-slate-400'
                              }`}
                            >
                              {st === 'scheduled' ? 'مجدول' : st === 'live' ? 'مباشر الآن' : 'منتهي'}
                            </button>
                          ))}
                        </div>
                        <a
                          href={s.streamUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-cyan-300 hover:underline inline-flex items-center gap-1 font-bold"
                        >
                          <span>الرابط</span>
                          <ExternalLink size={11} />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Student Q&A Inbox */}
            <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-black text-white flex items-center gap-2">
                    <MessageSquare size={16} className="text-cyan-300" />
                    <span>أسئلة الطلاب (Q&A)</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">رد على استفسارات الطلاب حول المحاضرات</p>
                </div>
                <div className="flex items-center gap-1 bg-[#0A1122] p-1 rounded-xl border border-slate-700/60">
                  <button
                    type="button"
                    onClick={() => setQaFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                      qaFilter === 'all' ? 'bg-teal-400 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    الكل
                  </button>
                  <button
                    type="button"
                    onClick={() => setQaFilter('unanswered')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                      qaFilter === 'unanswered' ? 'bg-teal-400 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    معلّق ({unansweredQaCount})
                  </button>
                </div>
              </div>

              {courseDoc.qaItems.filter(q => (qaFilter === 'unanswered' ? !q.answer : true)).length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <MessageSquare size={22} className="text-slate-500 mx-auto" />
                  <p className="text-xs text-slate-400">
                    {qaFilter === 'unanswered' ? 'لا توجد أسئلة معلّقة حالياً' : 'لم يطرح الطلاب أسئلة بعد'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[500px] overflow-y-auto">
                  {courseDoc.qaItems
                    .filter(q => (qaFilter === 'unanswered' ? !q.answer : true))
                    .map(q => (
                      <div key={q.id} className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-white">{q.studentName}</p>
                            <p className="text-[11px] text-teal-300/80">{q.lectureTitle}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteQa(q.id)}
                            className="p-1 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed">{q.question}</p>
                        {q.answer && (
                          <div className="bg-emerald-500/10 border border-emerald-400/25 rounded-lg p-2.5 text-xs text-emerald-200">
                            <span className="font-bold text-emerald-300 block mb-0.5">إجابتك:</span>
                            {q.answer}
                          </div>
                        )}
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={qaReplyDrafts[q.id] ?? q.answer ?? ''}
                            onChange={e => setQaReplyDrafts(prev => ({ ...prev, [q.id]: e.target.value }))}
                            placeholder="اكتب ردك العلمي..."
                            className="flex-1 h-9 px-3 rounded-lg bg-[#111B30] border border-slate-700/60 text-xs text-white outline-none focus:border-teal-400"
                          />
                          <button
                            type="button"
                            onClick={() => handleReplyQa(q.id)}
                            className="h-9 px-3 rounded-lg bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-black flex items-center gap-1"
                          >
                            <Send size={13} />
                            <span>رد</span>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 5: الطلاب ورادار الأداء (STUDENTS & ANNOUNCEMENTS)      */}
        {/* ============================================================== */}
        {activeTab === 'students' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Performance Radar */}
              <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-4">
                <h2 className="text-sm font-black text-white flex items-center gap-2">
                  <TrendingUp size={16} className="text-sky-300" />
                  <span>رادار أداء طلاب الدورة</span>
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-3.5">
                    <p className="text-[11px] text-slate-400">معدل درجات الاختبارات</p>
                    <p className="text-xl font-black text-emerald-400 font-mono tabular-nums mt-1">
                      {avgExamPercentage !== null ? `${avgExamPercentage}%` : '—'}
                    </p>
                  </div>
                  <div className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-3.5">
                    <p className="text-[11px] text-slate-400">إجمالي المحاولات</p>
                    <p className="text-xl font-black text-sky-300 font-mono tabular-nums mt-1">
                      {courseDoc.submissions.length}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  يُحدّث رادار الأداء تلقائياً من نتائج اختبارات وتحديات الـ 60 ثانية الحقيقية لطلابك.
                </p>
              </section>

              {/* Broadcast Announcement */}
              <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-black text-white">إرسال إشعار لطلاب الدورة</h2>
                <form onSubmit={handleSendAnnouncement} className="space-y-2.5">
                  <input
                    type="text"
                    required
                    value={annTitle}
                    onChange={e => setAnnTitle(e.target.value)}
                    placeholder="عنوان الإشعار..."
                    className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-teal-400"
                  />
                  <textarea
                    rows={2}
                    required
                    value={annMessage}
                    onChange={e => setAnnMessage(e.target.value)}
                    placeholder="اكتب رسالتك أو التنبيه للطلاب..."
                    className="w-full p-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-teal-400"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black flex items-center gap-1.5"
                  >
                    <Send size={14} />
                    <span>نشر الإشعار للطلاب</span>
                  </button>
                </form>

                {courseDoc.announcements.length > 0 && (
                  <div className="pt-2 border-t border-slate-700/60 space-y-2 max-h-36 overflow-y-auto">
                    {courseDoc.announcements.map(a => (
                      <div key={a.id} className="bg-[#0A1122] border border-slate-800 rounded-lg p-2.5 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-white">{a.title}</p>
                          <p className="text-[11px] text-slate-400">{a.message}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(a.id)}
                          className="text-slate-500 hover:text-rose-400 p-1"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Verified Students Roster (Live Audit Match) */}
            <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <ShieldCheck size={16} className="text-emerald-400" />
                    <span>كشف الطلاب المفعّلين (سجل الشفافية المباشر)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    المفعّلة لدورتك: <span className="font-mono tabular-nums text-emerald-300 font-bold">{verifiedRedeemedCount}</span> ·
                    المتاحة: <span className="font-mono tabular-nums text-sky-300 font-bold">{verifiedAvailableCount}</span>
                    {auditReport && auditReport.summary.onlineRedeemed > 0 ? (
                      <>
                        {' '}· أونلاين واتساب:{' '}
                        <span className="font-mono tabular-nums text-teal-300 font-bold">
                          {auditReport.summary.onlineRedeemed}
                        </span>
                      </>
                    ) : null}
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={e => setStudentSearch(e.target.value)}
                    placeholder="ابحث بالاسم، الكود، الدفعة أو المكتبة..."
                    className="w-full h-9 pr-9 pl-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-teal-400"
                  />
                </div>
              </div>

              {auditReport ? (
                filteredAuditStudents.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">لا توجد اشتراكات مفعّلة مطابقة حالياً.</p>
                ) : (
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-right text-xs">
                      <thead className="border-b border-slate-700/60 text-slate-400">
                        <tr>
                          <th className="py-2.5 px-3">الطالب</th>
                          <th className="py-2.5 px-3">النطاق المفتوح</th>
                          <th className="py-2.5 px-3">القناة / المصدر</th>
                          <th className="py-2.5 px-3">الكود / الدفعة</th>
                          <th className="py-2.5 px-3">تاريخ التفعيل</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {filteredAuditStudents.map((st, idx) => (
                          <tr key={`${st.code}_${idx}`} className="hover:bg-slate-800/40">
                            <td className="py-2.5 px-3">
                              <p className="text-white font-bold">{st.studentName}</p>
                              {st.studentGrade && (
                                <p className="text-[10px] text-slate-400">{st.studentGrade}</p>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-teal-300 font-bold">
                              {st.scopeTitle}
                            </td>
                            <td className="py-2.5 px-3">
                              <p className="text-slate-200 font-bold">{st.bookstore}</p>
                              <p
                                className={`text-[10px] font-bold ${
                                  st.channel === 'online_whatsapp'
                                    ? 'text-emerald-400'
                                    : st.channel === 'grant'
                                    ? 'text-purple-300'
                                    : 'text-amber-300'
                                }`}
                              >
                                {getChannelLabel(st.channel)}
                              </p>
                            </td>
                            <td className="py-2.5 px-3 font-mono" dir="ltr">
                              <p className="font-bold text-cyan-300">{st.maskedCode}</p>
                              <p className="text-[10px] text-slate-500">{st.batchId}</p>
                            </td>
                            <td className="py-2.5 px-3 text-slate-400 text-[11px] whitespace-nowrap">
                              {st.redeemedAt
                                ? new Date(st.redeemedAt).toLocaleString('ar-IQ', {
                                    year: 'numeric',
                                    month: '2-digit',
                                    day: '2-digit',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : filteredStudentCodes.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">لا توجد اشتراكات مفعّلة مطابقة حالياً.</p>
              ) : (
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-slate-700/60 text-slate-400">
                      <tr>
                        <th className="py-2.5 px-3">كود الاشتراك</th>
                        <th className="py-2.5 px-3">الطالب</th>
                        <th className="py-2.5 px-3">الحالة</th>
                        <th className="py-2.5 px-3">التاريخ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {filteredStudentCodes.map(sc => (
                        <tr key={sc.id} className="hover:bg-slate-800/40">
                          <td className="py-2.5 px-3 font-mono font-bold text-teal-300" dir="ltr">
                            {sc.code}
                          </td>
                          <td className="py-2.5 px-3 text-white font-bold">
                            {sc.studentName || sc.usedBy || 'طالب مشترك'}
                          </td>
                          <td className="py-2.5 px-3 text-emerald-400 font-bold">مفعّل</td>
                          <td className="py-2.5 px-3 text-slate-400">
                            {sc.createdAt ? new Date(sc.createdAt).toLocaleDateString('ar-IQ') : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 6: المحفظة وسجل الشفافية (WALLET & IMMUTABLE LEDGER)    */}
        {/* ============================================================== */}
        {activeTab === 'wallet' && academySettings.showWalletTab && (
          <div className="space-y-5">
            {/* Net Share Hero Card + Print A4 Settlement Button */}
            <div className="rounded-3xl bg-gradient-to-br from-[#0F2C2B] via-[#102234] to-[#0D1629] border border-emerald-400/25 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck size={14} />
                    <span>
                      {hasManualEstimatedShare
                        ? 'صافي حصتك التقديرية المعتمدة من الإدارة'
                        : `صافي حصتك التقديرية (${effectiveSharePercent}%)`}
                    </span>
                  </p>
                  <p className="text-3xl font-black text-white font-mono tabular-nums mt-1">
                    {teacherNetIqd.toLocaleString('en-US')}{' '}
                    <span className="text-sm font-sans font-bold text-emerald-300">د.ع</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrintMySettlement}
                    className="h-11 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black inline-flex items-center gap-2 shadow-lg transition-colors whitespace-nowrap"
                  >
                    <Printer size={15} />
                    <span>طباعة كشف التسوية A4</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10 text-center">
                <div className="bg-black/25 rounded-xl p-2.5">
                  <p className="text-base font-black text-white font-mono tabular-nums">
                    {auditReport ? auditReport.summary.totalGenerated : studentCodes.length}
                  </p>
                  <p className="text-[11px] text-slate-400">إجمالي الكروت المولّدة</p>
                </div>
                <div className="bg-black/25 rounded-xl p-2.5">
                  <p className="text-base font-black text-emerald-300 font-mono tabular-nums">
                    {verifiedRedeemedCount}
                  </p>
                  <p className="text-[11px] text-slate-400">مفعّلة فعلياً</p>
                </div>
                <div className="bg-black/25 rounded-xl p-2.5">
                  <p className="text-base font-black text-slate-200 font-mono tabular-nums">
                    {academySettings.defaultCardPriceIqd.toLocaleString('en-US')}
                  </p>
                  <p className="text-[11px] text-slate-400">سعر الكرت (د.ع)</p>
                </div>
                <div className="bg-black/25 rounded-xl p-2.5">
                  <p className="text-base font-black text-cyan-300 font-mono tabular-nums">
                    {grossRevenueIqd.toLocaleString('en-US')}
                  </p>
                  <p className="text-[11px] text-slate-400">إجمالي المبيعات المدفوعة</p>
                </div>
              </div>
            </div>

            {/* Channel Transparency Breakdown: Bookstores vs Online WhatsApp vs Grants vs Revoked */}
            {auditReport && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#111B30]/90 border border-amber-400/20 rounded-2xl p-4 space-y-1">
                  <p className="text-[11px] font-bold text-amber-300">مبيعات المكتبات المعتمدة</p>
                  <p className="text-xl font-black text-white font-mono tabular-nums">
                    {auditReport.summary.bookstoreRedeemed}
                    <span className="text-xs text-slate-400 font-normal">
                      {' '}
                      / {auditReport.summary.bookstoreGenerated} مولّد
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-400">الكروت المطبوعة والموزعة للمكاتب</p>
                </div>

                <div className="bg-[#111B30]/90 border border-emerald-400/25 rounded-2xl p-4 space-y-1">
                  <p className="text-[11px] font-bold text-emerald-300">مبيعات الأونلاين (واتساب)</p>
                  <p className="text-xl font-black text-white font-mono tabular-nums">
                    {auditReport.summary.onlineRedeemed}
                    <span className="text-xs text-slate-400 font-normal">
                      {' '}
                      / {auditReport.summary.onlineGenerated} مولّد
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-400">موثّقة بالكامل ومحتسبة ضمن حصتك</p>
                </div>

                <div className="bg-[#111B30]/90 border border-purple-400/20 rounded-2xl p-4 space-y-1">
                  <p className="text-[11px] font-bold text-purple-300">المنح والكروت المجانية</p>
                  <p className="text-xl font-black text-white font-mono tabular-nums">
                    {auditReport.summary.grantRedeemed}
                    <span className="text-xs text-slate-400 font-normal">
                      {' '}
                      / {auditReport.summary.grantGenerated} مولّد
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-400">منفصلة عن حساب المبيعات المدفوعة</p>
                </div>

                <div className="bg-[#111B30]/90 border border-slate-700/60 rounded-2xl p-4 space-y-1">
                  <p className="text-[11px] font-bold text-sky-300">المتاح حالياً والمُلغى بشفافية</p>
                  <p className="text-xl font-black text-white font-mono tabular-nums">
                    {auditReport.summary.totalAvailable}
                    <span className="text-xs text-rose-300 font-normal">
                      {' '}
                      · {auditReport.summary.totalRevoked} ملغى
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-400">لا يمكن حذف أي كود بصمت من السجل</p>
                </div>
              </div>
            )}

            {/* Live Immutable Batches Ledger */}
            <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <Layers size={16} className="text-teal-300" />
                    <span>سجل الدفعات المولّدة باسمك (مباشر وغير قابل للإخفاء)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    كل دفعة أكواد تُولَّد لدورتك — سواء لمكتبة أو للبيع أونلاين — تظهر هنا فوراً بأرقامها الدقيقة
                  </p>
                </div>
              </div>

              {!auditReport || auditReport.batches.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  لم يتم توليد دفعات أكواد خاصة بدورتك بعد.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-slate-700/60 text-slate-400">
                      <tr>
                        <th className="py-2.5 px-3">رقم الدفعة</th>
                        <th className="py-2.5 px-3">القناة والمصدر</th>
                        <th className="py-2.5 px-3">النطاق المفتوح</th>
                        <th className="py-2.5 px-3 text-center">المولّد</th>
                        <th className="py-2.5 px-3 text-center">المفعّل</th>
                        <th className="py-2.5 px-3 text-center">المتاح</th>
                        <th className="py-2.5 px-3 text-center">المُلغى</th>
                        <th className="py-2.5 px-3">التاريخ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {auditReport.batches.map(b => (
                        <tr key={b.batchId} className="hover:bg-slate-800/40">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-200" dir="ltr">
                            {b.batchId}
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-bold text-white">{b.bookstore}</p>
                            <p
                              className={`text-[10px] font-bold ${
                                b.channel === 'online_whatsapp'
                                  ? 'text-emerald-400'
                                  : b.channel === 'grant'
                                  ? 'text-purple-300'
                                  : 'text-amber-300'
                              }`}
                            >
                              {getChannelLabel(b.channel)}
                            </p>
                          </td>
                          <td className="py-2.5 px-3 text-cyan-300 font-bold">{b.scopeTitle}</td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-white tabular-nums">
                            {b.totalCount}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-400 tabular-nums">
                            {b.redeemedCount}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-sky-300 tabular-nums">
                            {b.availableCount}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-rose-400 tabular-nums">
                            {b.revokedCount}
                          </td>
                          <td className="py-2.5 px-3 text-slate-400 text-[11px] whitespace-nowrap">
                            {b.createdAt ? new Date(b.createdAt).toLocaleDateString('ar-IQ') : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Transparent Revoked Codes Log (Only shown if any unused code was cancelled) */}
            {auditReport && auditReport.revokedCodes.length > 0 && (
              <section className="bg-[#111B30]/90 border border-rose-500/25 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-black text-rose-300 flex items-center gap-2">
                  <AlertCircle size={15} />
                  <span>سجل الأكواد غير المستخدمة التي تم إلغاؤها بشفافية ({auditReport.revokedCodes.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {auditReport.revokedCodes.slice(0, 18).map((rc, i) => (
                    <div
                      key={`${rc.maskedCode}_${i}`}
                      className="bg-[#0A1122] border border-slate-800 rounded-xl p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-rose-300" dir="ltr">
                          {rc.maskedCode}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">{rc.batchId}</span>
                      </div>
                      <p className="text-[11px] text-slate-300">{rc.scopeTitle} · {rc.bookstore}</p>
                      <p className="text-[10px] text-slate-500">
                        أُلغي بتاريخ: {rc.revokedAt ? new Date(rc.revokedAt).toLocaleDateString('ar-IQ') : '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Technical Transparency & Settlement Policy */}
            <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-2">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <ShieldCheck size={15} className="text-emerald-400" />
                <span>ضمان الشفافية وآلية التسوية المالية</span>
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {hasManualEstimatedShare ? (
                  <>
                    تم ضبط حصتك التقديرية المعتمدة من قبل إدارة الأكاديمية بمبلغ{' '}
                    <span className="font-mono font-bold text-emerald-300 tabular-nums">
                      {teacherNetIqd.toLocaleString('en-US')} د.ع
                    </span>
                    .
                  </>
                ) : (
                  <>
                    تُحتسب الأرباح تلقائياً من الكروت المدفوعة المفعّلة فعلياً ({paidRedeemedCount} كرت) بسعر{' '}
                    <span className="font-mono font-bold text-white tabular-nums">
                      {academySettings.defaultCardPriceIqd.toLocaleString('en-US')} د.ع
                    </span>{' '}
                    ونسبة صافية للأستاذ{' '}
                    <span className="font-mono font-bold text-emerald-300 tabular-nums">
                      {effectiveSharePercent}%
                    </span>
                    .
                  </>
                )}{' '}
                تقنياً لا يمكن لأي طالب فتح محاضرة مقفلة إلا بكود موثّق يظهر اسمه ووقت تفعيله ومصدره (مكتبة أو أونلاين) فوراً في سجلك أعلاه، كما يُمنع حذف أي كود مفعّل.
              </p>
            </section>
          </div>
        )}
      </main>

      {/* ============================================================== */}
      {/* FIXED BOTTOM NAVIGATION BAR (التبويبات كأقسام سفلية أنيقة)      */}
      {/* ============================================================== */}
      <nav
        aria-label="أقسام استوديو المحاضر"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#0D162A]/95 backdrop-blur-2xl border-t border-slate-700/60 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:bottom-5 lg:inset-x-auto lg:left-1/2 lg:-translate-x-1/2 lg:rounded-2xl lg:border lg:border-slate-700/70 lg:px-3 lg:py-2 lg:shadow-[0_16px_48px_rgba(0,0,0,0.65)]"
      >
        <div className="max-w-xl mx-auto flex items-center justify-around lg:justify-center gap-1 sm:gap-2">
          {bottomNavItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const theme = activeTabColors[item.accent];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex-1 lg:flex-initial lg:min-w-[82px] flex flex-col items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl transition-all ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {/* Top Active Indicator Line */}
                <span
                  className={`w-5 h-0.5 rounded-full transition-all ${
                    isActive ? theme.bar : 'bg-transparent'
                  }`}
                />

                <span
                  className={`relative w-9 h-8 rounded-xl flex items-center justify-center transition-all ${
                    isActive ? theme.box : 'bg-transparent'
                  }`}
                >
                  <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
                  {item.badge !== undefined && (
                    <span className="absolute -top-1 -left-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono font-black flex items-center justify-center">
                      {item.badge}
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
      {/* ADD / EDIT YOUTUBE LECTURE MODAL                               */}
      {/* ============================================================== */}
      {lectureModalChapterId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" dir="rtl">
          <div className="w-full max-w-lg bg-[#111B30] border border-slate-700/70 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-slate-700/60 flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Youtube size={18} className="text-rose-400" />
                <span>{editingLectureId ? 'تعديل المحاضرة' : 'إضافة محاضرة عبر رابط يوتيوب'}</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setLectureModalChapterId(null);
                  setEditingLectureId(null);
                }}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveLecture} className="p-5 space-y-4 overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">عنوان المحاضرة *</label>
                <input
                  type="text"
                  required
                  value={lectureTitle}
                  onChange={e => setLectureTitle(e.target.value)}
                  placeholder="مثال: المحاضرة الأولى — المقدمة والأساسيات"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-teal-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">رابط فيديو يوتيوب (YouTube URL) *</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={lectureYoutubeUrl}
                  onChange={e => setLectureYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... أو https://youtu.be/..."
                  className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white font-mono outline-none focus:border-teal-400"
                />
                {lectureYoutubeUrl.trim() && (
                  parsedYouTubePreview ? (
                    <div className="mt-2 rounded-xl overflow-hidden border border-emerald-400/35 bg-[#0A1122] flex items-center gap-3 p-2">
                      <img
                        src={parsedYouTubePreview.thumbnailUrl}
                        alt="YouTube preview"
                        className="w-24 h-14 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 size={13} />
                          <span>رابط يوتيوب صحيح وجاهز للتشغيل</span>
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono truncate" dir="ltr">
                          ID: {parsedYouTubePreview.videoId}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-rose-400 font-bold">
                      الرابط غير مكتمل أو غير مدعوم — تأكد من لصق رابط يوتيوب صحيح.
                    </p>
                  )
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">مدة المحاضرة (اختياري)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={lectureDuration}
                    onChange={e => setLectureDuration(e.target.value)}
                    placeholder="35:20"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white font-mono outline-none focus:border-teal-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">رابط ملزمة PDF (اختياري)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={lecturePdfUrl}
                    onChange={e => setLecturePdfUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white font-mono outline-none focus:border-teal-400"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0A1122] border border-slate-700/60 cursor-pointer">
                <div>
                  <p className="text-xs font-black text-white">محاضرة مجانية مفتوحة للجميع (معاينة)</p>
                  <p className="text-[11px] text-slate-400">يمكن للطلاب مشاهدتها مباشرة بدون إدخال كود</p>
                </div>
                <input
                  type="checkbox"
                  checked={lectureIsFree}
                  onChange={e => setLectureIsFree(e.target.checked)}
                  className="w-5 h-5 accent-teal-400 rounded shrink-0"
                />
              </label>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">ملاحظات المحاضرة (اختياري)</label>
                <textarea
                  rows={2}
                  value={lectureNotes}
                  onChange={e => setLectureNotes(e.target.value)}
                  placeholder="أهم الملاحظات أو الواجبات بعد المشاهدة..."
                  className="w-full p-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-teal-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-700/60">
                <button
                  type="button"
                  onClick={() => {
                    setLectureModalChapterId(null);
                    setEditingLectureId(null);
                  }}
                  className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={!parsedYouTubePreview || !lectureTitle.trim() || isSaving}
                  className="h-10 px-5 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-black"
                >
                  {editingLectureId ? 'حفظ التعديلات' : 'نشر المحاضرة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* LIVE YOUTUBE VIDEO PREVIEW MODAL                               */}
      {/* ============================================================== */}
      {previewLecture && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm" dir="rtl">
          <div className="w-full max-w-3xl bg-[#111B30] border border-slate-700/70 rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="p-4 border-b border-slate-700/60 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-white truncate">{previewLecture.title}</h3>
                <p className="text-[11px] text-slate-400">
                  {previewLecture.isFreePreview ? 'معاينة مجانية مفتوحة' : 'محاضرة للمشتركين'}
                  {previewLecture.duration ? ` · ${previewLecture.duration}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLecture(null)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-4">
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-slate-700/60">
                <iframe
                  src={`https://www.youtube.com/embed/${previewLecture.videoId}?rel=0&modestbranding=1`}
                  title={previewLecture.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </div>

              {previewLecture.notesText && (
                <div className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-3.5 text-xs text-slate-200 leading-relaxed">
                  <span className="font-bold text-teal-300 block mb-1">ملاحظات الأستاذ:</span>
                  {previewLecture.notesText}
                </div>
              )}

              {previewLecture.pdfUrl && (
                <a
                  href={previewLecture.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-xs font-bold hover:bg-cyan-500/25"
                >
                  <FileText size={14} />
                  <span>فتح / تحميل ملزمة المحاضرة PDF</span>
                  <ExternalLink size={12} />
                </a>
              )}

              {previewLecture.summaryPoints && previewLecture.summaryPoints.length > 0 && (
                <div className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-4 space-y-2">
                  <h4 className="text-xs font-black text-teal-300">الملخص الذهبي للمحاضرة</h4>
                  <ul className="space-y-1.5">
                    {previewLecture.summaryPoints.map((pt, i) => (
                      <li key={i} className="text-xs text-slate-200 flex items-start gap-2">
                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {previewLecture.flashcards && previewLecture.flashcards.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-black text-indigo-300">بطاقات الحفظ (اضغط لقلب البطاقة)</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {previewLecture.flashcards.map(fc => {
                      const flipped = Boolean(flippedCards[fc.id]);
                      return (
                        <button
                          key={fc.id}
                          type="button"
                          onClick={() => setFlippedCards(prev => ({ ...prev, [fc.id]: !prev[fc.id] }))}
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
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* EDIT EXAM / CHALLENGE MODAL                                    */}
      {/* ============================================================== */}
      {editingExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm" dir="rtl">
          <div className="w-full max-w-3xl bg-[#111B30] border border-indigo-400/35 rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="p-4 border-b border-slate-700/60 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-black text-white">
                  تعديل {editingExam.type === 'challenge60' ? 'تحدي الـ 60 ثانية' : 'الاختبار'}
                </h3>
                <p className="text-[11px] text-slate-400">
                  عدّل العنوان، المدة، أو الأسئلة والخيارات ثم اضغط حفظ التعديلات
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={editingExam.title}
                  onChange={e => setEditingExam({ ...editingExam, title: e.target.value })}
                  placeholder="عنوان الاختبار"
                  className="sm:col-span-2 h-10 px-3.5 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-indigo-400"
                />
                <input
                  type="number"
                  min={1}
                  max={120}
                  dir="ltr"
                  disabled={editingExam.type === 'challenge60'}
                  value={editingExam.type === 'challenge60' ? 1 : editingExam.durationMinutes}
                  onChange={e =>
                    setEditingExam({ ...editingExam, durationMinutes: Number(e.target.value) || 10 })
                  }
                  placeholder="المدة (دقيقة)"
                  className="h-10 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white font-mono outline-none disabled:opacity-50"
                />
              </div>

              <div className="space-y-3">
                {editingExam.questions.map((q, qi) => (
                  <div key={q.id || qi} className="bg-[#0A1122] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-indigo-300">سؤال {qi + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingExam({
                            ...editingExam,
                            questions: editingExam.questions.filter((_, idx) => idx !== qi),
                          })
                        }
                        className="w-7 h-7 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center"
                        title="حذف السؤال"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={q.question}
                      onChange={e => {
                        const nextQs = [...editingExam.questions];
                        nextQs[qi] = { ...q, question: e.target.value };
                        setEditingExam({ ...editingExam, questions: nextQs });
                      }}
                      placeholder="نص السؤال"
                      className="w-full h-10 px-3 rounded-xl bg-[#111B30] border border-slate-700/60 text-xs text-white outline-none focus:border-teal-400"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`edit_correct_${qi}`}
                            checked={q.correctIndex === oi}
                            onChange={() => {
                              const nextQs = [...editingExam.questions];
                              nextQs[qi] = { ...q, correctIndex: oi };
                              setEditingExam({ ...editingExam, questions: nextQs });
                            }}
                            className="accent-emerald-400"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={e => {
                              const nextQs = [...editingExam.questions];
                              const nextOpts = [...q.options];
                              nextOpts[oi] = e.target.value;
                              nextQs[qi] = { ...q, options: nextOpts };
                              setEditingExam({ ...editingExam, questions: nextQs });
                            }}
                            placeholder={`الخيار ${oi + 1}`}
                            className="flex-1 h-9 px-3 rounded-lg bg-[#111B30] border border-slate-700/60 text-xs text-white outline-none focus:border-emerald-400"
                          />
                        </div>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={q.explanation || ''}
                      onChange={e => {
                        const nextQs = [...editingExam.questions];
                        nextQs[qi] = { ...q, explanation: e.target.value };
                        setEditingExam({ ...editingExam, questions: nextQs });
                      }}
                      placeholder="شرح الإجابة الصحيحة (اختياري)"
                      className="w-full h-9 px-3 rounded-lg bg-[#111B30] border border-slate-700/60 text-xs text-white outline-none"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setEditingExam({
                    ...editingExam,
                    questions: [
                      ...editingExam.questions,
                      {
                        id: `q_${Date.now()}`,
                        question: '',
                        options: ['', '', '', ''],
                        correctIndex: 0,
                        difficulty: 'medium',
                      },
                    ],
                  })
                }
                className="w-full h-10 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5"
              >
                <Plus size={14} />
                <span>إضافة سؤال جديد</span>
              </button>
            </div>

            <div className="p-4 border-t border-slate-700/60 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveEditedExam}
                className="h-10 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1.5"
              >
                <Save size={14} />
                <span>حفظ التعديلات</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* EDIT LECTURE SUMMARY & FLASHCARDS MODAL                        */}
      {/* ============================================================== */}
      {editingSummaryTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm" dir="rtl">
          <div className="w-full max-w-3xl bg-[#111B30] border border-teal-400/35 rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="p-4 border-b border-slate-700/60 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-white leading-snug break-words">
                  الملخص الذهبي وبطاقات الحفظ
                </h3>
                <p className="text-[11px] text-teal-300/85 mt-0.5 break-words">
                  {editingSummaryTarget.lectureTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSummaryTarget(null)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-5">
              {/* Summary Points */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-teal-300">نقاط الملخص الذهبي</h4>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingSummaryTarget({
                        ...editingSummaryTarget,
                        summaryPoints: [...editingSummaryTarget.summaryPoints, ''],
                      })
                    }
                    className="h-8 px-3 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/30 text-teal-200 text-[11px] font-bold flex items-center gap-1"
                  >
                    <Plus size={12} />
                    <span>إضافة نقطة</span>
                  </button>
                </div>
                {editingSummaryTarget.summaryPoints.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-[#0A1122] rounded-xl p-3 text-center">
                    لا توجد نقاط ملخص بعد. اضغط «إضافة نقطة» أو أرفق ملخصاً من قسم الذكاء.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {editingSummaryTarget.summaryPoints.map((pt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={pt}
                          onChange={e => {
                            const nextPts = [...editingSummaryTarget.summaryPoints];
                            nextPts[idx] = e.target.value;
                            setEditingSummaryTarget({ ...editingSummaryTarget, summaryPoints: nextPts });
                          }}
                          placeholder={`نقطة ملخص ${idx + 1}`}
                          className="flex-1 h-9 px-3 rounded-xl bg-[#0A1122] border border-slate-700/70 text-xs text-white outline-none focus:border-teal-400"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSummaryTarget({
                              ...editingSummaryTarget,
                              summaryPoints: editingSummaryTarget.summaryPoints.filter((_, i) => i !== idx),
                            })
                          }
                          className="w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Flashcards */}
              <div className="space-y-2.5 border-t border-slate-700/60 pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-indigo-300">بطاقات الحفظ (Flashcards)</h4>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingSummaryTarget({
                        ...editingSummaryTarget,
                        flashcards: [
                          ...editingSummaryTarget.flashcards,
                          { id: `fc_${Date.now()}`, front: '', back: '' },
                        ],
                      })
                    }
                    className="h-8 px-3 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/30 text-indigo-200 text-[11px] font-bold flex items-center gap-1"
                  >
                    <Plus size={12} />
                    <span>إضافة بطاقة</span>
                  </button>
                </div>
                {editingSummaryTarget.flashcards.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-[#0A1122] rounded-xl p-3 text-center">
                    لا توجد بطاقات حفظ بعد. اضغط «إضافة بطاقة» لإنشاء واحدة.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {editingSummaryTarget.flashcards.map((fc, idx) => (
                      <div key={fc.id || idx} className="bg-[#0A1122] border border-slate-700/60 rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-indigo-300">بطاقة {idx + 1}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingSummaryTarget({
                                ...editingSummaryTarget,
                                flashcards: editingSummaryTarget.flashcards.filter((_, i) => i !== idx),
                              })
                            }
                            className="w-7 h-7 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={fc.front}
                          onChange={e => {
                            const nextCards = [...editingSummaryTarget.flashcards];
                            nextCards[idx] = { ...fc, front: e.target.value };
                            setEditingSummaryTarget({ ...editingSummaryTarget, flashcards: nextCards });
                          }}
                          placeholder="الوجه (السؤال / المصطلح)"
                          className="w-full h-9 px-3 rounded-lg bg-[#111B30] border border-slate-700/60 text-xs text-white outline-none focus:border-indigo-400"
                        />
                        <input
                          type="text"
                          value={fc.back}
                          onChange={e => {
                            const nextCards = [...editingSummaryTarget.flashcards];
                            nextCards[idx] = { ...fc, back: e.target.value };
                            setEditingSummaryTarget({ ...editingSummaryTarget, flashcards: nextCards });
                          }}
                          placeholder="الظهر (الإجابة / التعريف)"
                          className="w-full h-9 px-3 rounded-lg bg-[#111B30] border border-slate-700/60 text-xs text-teal-200 outline-none focus:border-teal-400"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-700/60 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSummaryTarget(null)}
                className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveEditedSummary}
                className="h-10 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1.5"
              >
                <Save size={14} />
                <span>حفظ التعديلات</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* DELETE LECTURE CONFIRMATION MODAL                              */}
      {/* ============================================================== */}
      {lectureDeleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          dir="rtl"
        >
          <div className="w-full max-w-md bg-[#111B30] border border-rose-500/35 rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 size={20} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-sm sm:text-base font-black text-white">تأكيد حذف المحاضرة</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    هل أنت متأكد من رغبتك في حذف المحاضرة{' '}
                    <span className="font-bold text-rose-300">«{lectureDeleteTarget.lectureTitle}»</span>؟ لا يمكن التراجع عن هذا الإجراء بعد الحذف.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-700/60">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setLectureDeleteTarget(null)}
                  className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    handleDeleteLecture(lectureDeleteTarget.chapterId, lectureDeleteTarget.lectureId)
                  }
                  className="h-10 px-5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  <span>{isSaving ? 'جاري الحذف...' : 'نعم، تأكيد الحذف'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
