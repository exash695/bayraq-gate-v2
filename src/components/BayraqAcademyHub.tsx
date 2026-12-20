import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  BookOpen,
  Search,
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  LogOut,
  User,
  KeyRound,
  X,
  Compass,
  FolderCheck,
  Store,
  UserCircle2,
  Edit3,
  Copy,
  Check,
  Layers,
  Lock,
} from 'lucide-react';
import {
  ACADEMY_GRADE_GROUPS,
  AcademyCourseDoc,
  AcademySettings,
  AcademyStudentGrant,
  AcademyStudentProfile,
  DEFAULT_ACADEMY_SETTINGS,
  buildWhatsAppOrderUrl,
  fetchAcademySettings,
  hasAnyCourseAccess,
  hasFullCourseAccess,
  loadLocalAcademyStudentProfile,
  syncAcademyStudentProfile,
} from '../types/academy';
import { AcademyCourseClassroom } from './academy/AcademyCourseClassroom';

export interface AcademyCourse {
  id: string;
  instructorId: string;
  instructorName: string;
  instructorTitle: string;
  courseTitle: string;
  subject: string;
  grade: string;
  rating: number;
  lessonsCount: number;
  freeLessonsCount: number;
  examsCount: number;
  coverImageUrl?: string;
  description: string;
  features: string[];
  codePrefix: string;
  courseDoc: AcademyCourseDoc;
}

export interface Bookstore {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  workingHours: string;
  isMainPartner?: boolean;
}

interface BayraqAcademyHubProps {
  onVerify: (code: string, isParent: boolean) => void | Promise<void>;
  onBack: () => void;
  isVerifying?: boolean;
  savedCode?: string;
  isStudentAuthenticated?: boolean;
  studentInfo?: any;
  onLogout?: () => void;
}

type HubTab = 'discover' | 'my_courses' | 'bookstores' | 'profile';

export const BayraqAcademyHub: React.FC<BayraqAcademyHubProps> = ({
  onVerify,
  onBack,
  isVerifying = false,
  isStudentAuthenticated = false,
  studentInfo,
  onLogout,
}) => {
  // Student Profile (Name + Grade + Unlocked Course IDs) — NO code required to enter!
  const [studentProfile, setStudentProfile] = useState<AcademyStudentProfile | null>(() => {
    const existing = loadLocalAcademyStudentProfile();
    if (existing) {
      if (isStudentAuthenticated && !existing.unlockedCourseIds.includes('ALL')) {
        const legacyCode = String(studentInfo?.code || '').trim().toUpperCase();
        if (legacyCode) {
          return {
            ...existing,
            unlockedCourseIds: Array.from(new Set([...existing.unlockedCourseIds, 'ALL'])),
            unlockedCodes: { ...existing.unlockedCodes, ALL: legacyCode },
          };
        }
      }
      return existing;
    }

    if (isStudentAuthenticated && studentInfo) {
      const legacyCode = String(studentInfo?.code || '').trim().toUpperCase();
      return {
        id: String(studentInfo?.id || `acad_stu_${Date.now()}`),
        name: String(studentInfo?.studentName || studentInfo?.name || 'طالب الأكاديمية'),
        grade: String(studentInfo?.grade || 'السادس العلمي'),
        unlockedCourseIds: legacyCode ? ['ALL'] : [],
        unlockedCodes: legacyCode ? { ALL: legacyCode } : {},
        updatedAt: new Date().toISOString(),
      };
    }

    return null;
  });

  // Onboarding form state (when student enters Academy for the first time)
  const [setupName, setSetupName] = useState(studentProfile?.name || '');
  const [setupGrade, setSetupGrade] = useState(studentProfile?.grade || 'السادس العلمي');
  const [setupError, setSetupError] = useState('');

  // Profile editor state (inside Profile tab)
  const [editName, setEditName] = useState(studentProfile?.name || '');
  const [editGrade, setEditGrade] = useState(studentProfile?.grade || 'السادس العلمي');
  const [profileSavedToast, setProfileSavedToast] = useState('');

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<HubTab>('discover');
  const [gradeScope, setGradeScope] = useState<'my_grade' | 'all_grades'>('my_grade');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Active Classroom state
  const [activeClassroom, setActiveClassroom] = useState<{
    courseDoc: AcademyCourseDoc;
    openActivateModal: boolean;
  } | null>(null);

  // Instructor Login Modal (PROF-... code)
  const [showInstructorModal, setShowInstructorModal] = useState(false);
  const [instructorCodeInput, setInstructorCodeInput] = useState('');
  const [instructorError, setInstructorError] = useState('');

  // Online Order Modal
  const [showOnlineOrderModal, setShowOnlineOrderModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Dynamic Courses, Bookstores & Academy Settings from PostgreSQL
  const [courses, setCourses] = useState<AcademyCourse[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [academySettings, setAcademySettings] = useState<AcademySettings>(DEFAULT_ACADEMY_SETTINGS);
  const [bookstores, setBookstores] = useState<Bookstore[]>(() => {
    try {
      const saved = localStorage.getItem('bairaq_academy_bookstores');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (studentProfile) {
      setEditName(studentProfile.name);
      setEditGrade(studentProfile.grade);
    }
  }, [studentProfile]);

  // Sync student profile from server if they already have an ID
  useEffect(() => {
    if (!studentProfile?.id) return;
    let cancelled = false;
    fetch(`/api/firestore-docs/academy_students/${encodeURIComponent(studentProfile.id)}`)
      .then(res => (res.ok ? res.json() : null))
      .then(json => {
        if (cancelled || !json?.data) return;
        const remote = json.data;
        const remoteUnlocked: string[] = Array.isArray(remote.unlockedCourseIds)
          ? remote.unlockedCourseIds.map(String)
          : [];
        const mergedUnlocked = Array.from(
          new Set([...(studentProfile.unlockedCourseIds || []), ...remoteUnlocked])
        );
        const mergedCodes = {
          ...(remote.unlockedCodes && typeof remote.unlockedCodes === 'object' ? remote.unlockedCodes : {}),
          ...(studentProfile.unlockedCodes || {}),
        };
        const remoteGrants: AcademyStudentGrant[] = Array.isArray(remote.unlockedGrants)
          ? remote.unlockedGrants
          : [];
        const localGrants: AcademyStudentGrant[] = Array.isArray(studentProfile.unlockedGrants)
          ? studentProfile.unlockedGrants
          : [];
        const grantMap = new Map<string, AcademyStudentGrant>();
        for (const g of [...remoteGrants, ...localGrants]) {
          if (g && g.courseId) {
            grantMap.set(`${g.courseId}:${g.scopeType || 'course'}:${g.scopeId || ''}`, g);
          }
        }
        const mergedGrants = Array.from(grantMap.values());
        if (
          mergedUnlocked.length !== (studentProfile.unlockedCourseIds || []).length ||
          Object.keys(mergedCodes).length !== Object.keys(studentProfile.unlockedCodes || {}).length ||
          mergedGrants.length !== localGrants.length
        ) {
          const updated: AcademyStudentProfile = {
            ...studentProfile,
            unlockedCourseIds: mergedUnlocked,
            unlockedCodes: mergedCodes,
            unlockedGrants: mergedGrants,
            updatedAt: new Date().toISOString(),
          };
          setStudentProfile(updated);
          syncAcademyStudentProfile(updated);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [studentProfile?.id]);

  // Load courses & bookstores from database
  useEffect(() => {
    const fetchAcademyData = async () => {
      setIsLoadingCourses(true);
      try {
        const [resGen, resLegacy, resCourseDocs] = await Promise.all([
          fetch('/api/teachers?schoolId=general'),
          fetch('/api/teachers?schoolId=school8'),
          fetch('/api/firestore-docs/academy_courses'),
        ]);

        const courseDocsMap = new Map<string, AcademyCourseDoc>();
        if (resCourseDocs.ok) {
          const docsJson = await resCourseDocs.json();
          const items: any[] = docsJson?.items || docsJson?.data || [];
          for (const item of items) {
            if (item && (item.id || item.instructorId)) {
              const key = String(item.instructorId || item.id);
              courseDocsMap.set(key, item as AcademyCourseDoc);
              if (item.instructorCode) {
                courseDocsMap.set(String(item.instructorCode).toUpperCase(), item as AcademyCourseDoc);
              }
            }
          }
        }

        const allTeachers: any[] = [];
        const seenIds = new Set<string>();

        if (resGen.ok) {
          const dataGen = await resGen.json();
          (dataGen.teachers || []).forEach((t: any) => {
            if (!seenIds.has(t.id)) {
              seenIds.add(t.id);
              allTeachers.push(t);
            }
          });
        }

        if (resLegacy.ok) {
          const dataLegacy = await resLegacy.json();
          (dataLegacy.teachers || []).forEach((t: any) => {
            if (
              !seenIds.has(t.id) &&
              (String(t.id).startsWith('tch_acad_') || (t.bio && t.bio.includes('أكاديمية بيرق')))
            ) {
              seenIds.add(t.id);
              allTeachers.push(t);
            }
          });
        }

        const dbCourses: AcademyCourse[] = allTeachers.map((t: any) => {
          const matchedDoc =
            courseDocsMap.get(String(t.id)) ||
            (t.code ? courseDocsMap.get(String(t.code).toUpperCase()) : undefined);

          const chapters = Array.isArray(matchedDoc?.chapters) ? matchedDoc!.chapters : [];
          let totalLessons = 0;
          let freeLessons = 0;
          let firstVideoId = '';
          for (const ch of chapters) {
            for (const lec of ch.lectures || []) {
              totalLessons += 1;
              if (!firstVideoId && lec.videoId) firstVideoId = lec.videoId;
              if (lec.isFreePreview) freeLessons += 1;
            }
          }

          const computedCover =
            matchedDoc?.coverImageUrl ||
            (firstVideoId ? `https://img.youtube.com/vi/${firstVideoId}/hqdefault.jpg` : undefined);

          const resolvedDoc: AcademyCourseDoc = matchedDoc || {
            id: t.id,
            instructorId: t.id,
            instructorName: t.name,
            instructorCode: t.code || '',
            subject: t.subject || 'عام',
            grade: t.grade || 'السادس العلمي',
            courseTitle: `دورة ${t.subject || 'المنهج'} — ${t.grade || ''}`,
            description:
              t.adminNotes ||
              t.bio ||
              `الدورة الإلكترونية التفاعلية لمادة ${t.subject || 'المنهج'} (${t.grade || ''}) بإشراف الأستاذ ${t.name}.`,
            learningOutcomes: [
              'محاضرات مصورة مرتبة حسب فصول المنهج',
              'ملخصات ذهبية وبطاقات مراجعة سريعة',
              'اختبارات مؤقتة وتحدي الـ 60 ثانية',
              'تواصل مباشر وإجابة على أسئلة الطلبة',
            ],
            chapters: [],
            exams: [],
            submissions: [],
            liveSessions: [],
            qaItems: [],
            announcements: [],
            updatedAt: new Date().toISOString(),
          };

          const publishedExamsCount = (resolvedDoc.exams || []).filter(e => e.isPublished).length;

          return {
            id: t.id,
            instructorId: t.id,
            instructorName: t.name,
            instructorTitle: t.bio || `أستاذ مادة ${t.subject || 'المنهج'}`,
            courseTitle: resolvedDoc.courseTitle || `دورة ${t.subject || 'المنهج'}`,
            subject: t.subject || 'عام',
            grade: t.grade || 'السادس العلمي',
            rating: 5.0,
            lessonsCount: totalLessons,
            freeLessonsCount: freeLessons,
            examsCount: publishedExamsCount,
            coverImageUrl: computedCover,
            description: resolvedDoc.description,
            features:
              resolvedDoc.learningOutcomes && resolvedDoc.learningOutcomes.length > 0
                ? resolvedDoc.learningOutcomes
                : ['محاضرات مسجلة عالية الجودة', 'اختبارات وتحدي الـ 60 ثانية'],
            codePrefix: t.code ? t.code.split('-')[0] || 'ACAD' : 'ACAD',
            courseDoc: resolvedDoc,
          };
        });

        setCourses(dbCourses);
      } catch (err) {
        console.error('Error fetching academy courses:', err);
      } finally {
        setIsLoadingCourses(false);
      }

      try {
        const bkRes = await fetch('/api/firestore-docs/academy_settings/bookstores');
        if (bkRes.ok) {
          const bkData = await bkRes.json();
          const remoteBookstores = bkData?.data?.bookstores || bkData?.bookstores;
          if (Array.isArray(remoteBookstores)) {
            setBookstores(remoteBookstores);
            try {
              localStorage.setItem('bairaq_academy_bookstores', JSON.stringify(remoteBookstores));
            } catch {}
          }
        }
      } catch {}
      fetchAcademySettings().then(setAcademySettings).catch(() => {});
    };

    fetchAcademyData();
  }, []);

  const isCourseUnlocked = (courseId: string): boolean => {
    return hasAnyCourseAccess(studentProfile, courseId);
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = setupName.trim();
    if (cleanName.length < 2) {
      setSetupError('يرجى كتابة اسمك الكامل للمتابعة');
      return;
    }
    if (!setupGrade) {
      setSetupError('يرجى اختيار الصف الدراسي');
      return;
    }
    setSetupError('');
    const newProfile: AcademyStudentProfile = {
      id: `acad_stu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      grade: setupGrade,
      unlockedCourseIds: [],
      unlockedCodes: {},
      unlockedGrants: [],
      updatedAt: new Date().toISOString(),
    };
    setStudentProfile(newProfile);
    await syncAcademyStudentProfile(newProfile);
  };

  const handleSaveProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentProfile) return;
    const cleanName = editName.trim();
    if (cleanName.length < 2) return;
    const updated: AcademyStudentProfile = {
      ...studentProfile,
      name: cleanName,
      grade: editGrade,
      updatedAt: new Date().toISOString(),
    };
    setStudentProfile(updated);
    await syncAcademyStudentProfile(updated);
    setProfileSavedToast('تم تحديث بياناتك والصف الدراسي بنجاح');
    window.setTimeout(() => setProfileSavedToast(''), 2500);
  };

  const handleCourseUnlocked = async (
    unlockedCourseId: string,
    usedCode: string,
    grant?: AcademyStudentGrant
  ) => {
    if (!studentProfile) return;
    const effectiveGrant: AcademyStudentGrant = grant || {
      courseId: unlockedCourseId,
      scopeType: 'course',
      scopeTitle: unlockedCourseId === 'ALL' ? 'الباقة الشاملة' : 'الدورة الكاملة',
      code: usedCode,
      redeemedAt: new Date().toISOString(),
    };
    const isFull = effectiveGrant.scopeType === 'course' || unlockedCourseId === 'ALL';
    const nextUnlockedIds = isFull
      ? Array.from(new Set([...studentProfile.unlockedCourseIds, unlockedCourseId]))
      : studentProfile.unlockedCourseIds;

    const existingGrants = Array.isArray(studentProfile.unlockedGrants)
      ? studentProfile.unlockedGrants
      : [];
    const gKey = `${effectiveGrant.courseId}:${effectiveGrant.scopeType}:${effectiveGrant.scopeId || ''}`;
    const nextGrants = [
      ...existingGrants.filter(
        g => `${g.courseId}:${g.scopeType || 'course'}:${g.scopeId || ''}` !== gKey
      ),
      effectiveGrant,
    ];

    const codeKey = isFull
      ? unlockedCourseId
      : `${unlockedCourseId}:${effectiveGrant.scopeType}:${effectiveGrant.scopeId || usedCode}`;

    const updated: AcademyStudentProfile = {
      ...studentProfile,
      unlockedCourseIds: nextUnlockedIds,
      unlockedCodes: {
        ...studentProfile.unlockedCodes,
        [codeKey]: usedCode,
      },
      unlockedGrants: nextGrants,
      updatedAt: new Date().toISOString(),
    };
    setStudentProfile(updated);
    await syncAcademyStudentProfile(updated);
  };

  const handleInstructorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = instructorCodeInput.trim().toUpperCase();
    if (!clean) {
      setInstructorError('يرجى إدخال كود الأستاذ المحاضر');
      return;
    }
    if (clean.startsWith('ACAD-')) {
      setInstructorError('هذا الكود مخصص للطلاب، لتفعيل دورة الطالب افتح الدورة المطلوبة واضغط «تفعيل بالكود».');
      return;
    }
    setInstructorError('');
    try {
      await onVerify(clean, false);
    } catch (err: any) {
      setInstructorError(err?.message || 'تعذر التحقق من كود الأستاذ، يرجى التأكد والمحاولة مرة أخرى.');
    }
  };

  const handleCopyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const subjectsList = useMemo(() => {
    const fromCourses = courses.map(c => c.subject).filter(Boolean);
    return Array.from(new Set(['all', ...fromCourses]));
  }, [courses]);

  const gradeMatchedCourses = useMemo(() => {
    if (!studentProfile || gradeScope === 'all_grades' || studentProfile.grade === 'كافة المراحل') {
      return courses;
    }
    return courses.filter(
      c => c.grade === studentProfile.grade || c.grade === 'كافة المراحل'
    );
  }, [courses, studentProfile, gradeScope]);

  const filteredDiscoverCourses = useMemo(() => {
    const cleanSearch = searchQuery.trim().toLowerCase();
    return gradeMatchedCourses.filter(c => {
      const matchesSubject = selectedSubjectFilter === 'all' || c.subject === selectedSubjectFilter;
      const matchesSearch =
        !cleanSearch ||
        c.instructorName.toLowerCase().includes(cleanSearch) ||
        c.courseTitle.toLowerCase().includes(cleanSearch) ||
        c.subject.toLowerCase().includes(cleanSearch) ||
        c.grade.toLowerCase().includes(cleanSearch);
      return matchesSubject && matchesSearch;
    });
  }, [gradeMatchedCourses, selectedSubjectFilter, searchQuery]);

  const myUnlockedCourses = useMemo(() => {
    if (!studentProfile) return [];
    if (studentProfile.unlockedCourseIds.includes('ALL')) return courses;
    return courses.filter(c => hasAnyCourseAccess(studentProfile, c.instructorId));
  }, [courses, studentProfile]);

  const [seenTabCounts, setSeenTabCounts] = useState<Partial<Record<HubTab, number>>>(() => {
    try {
      const raw = localStorage.getItem('bayraq_academy_hub_seen_tabs');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const currentCount =
      activeTab === 'discover'
        ? gradeMatchedCourses.length
        : activeTab === 'my_courses'
        ? myUnlockedCourses.length
        : activeTab === 'bookstores'
        ? bookstores.length
        : 0;
    setSeenTabCounts(prev => {
      if (prev[activeTab] === currentCount) return prev;
      const next = { ...prev, [activeTab]: currentCount };
      try {
        localStorage.setItem('bayraq_academy_hub_seen_tabs', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, [activeTab, gradeMatchedCourses.length, myUnlockedCourses.length, bookstores.length]);

  const getUnreadBadge = (tab: HubTab, total: number): number | undefined => {
    if (activeTab === tab || total <= 0) return undefined;
    const seen = seenTabCounts[tab] ?? 0;
    return total > seen ? total - seen : undefined;
  };

  const bottomNavItems: {
    id: HubTab;
    label: string;
    icon: React.ComponentType<any>;
    accent: 'teal' | 'emerald' | 'indigo' | 'cyan';
    count?: number;
  }[] = [
    { id: 'discover', label: 'الدورات', icon: Compass, accent: 'teal', count: getUnreadBadge('discover', gradeMatchedCourses.length) },
    { id: 'my_courses', label: 'دوراتي', icon: FolderCheck, accent: 'emerald', count: getUnreadBadge('my_courses', myUnlockedCourses.length) },
    { id: 'bookstores', label: 'المكاتب', icon: Store, accent: 'cyan', count: getUnreadBadge('bookstores', bookstores.length) },
    { id: 'profile', label: 'حسابي', icon: UserCircle2, accent: 'indigo' },
  ];

  const accentThemes = {
    teal: { bar: 'bg-teal-400', box: 'bg-teal-400/15 text-teal-300', text: 'text-teal-300' },
    emerald: { bar: 'bg-emerald-400', box: 'bg-emerald-400/15 text-emerald-300', text: 'text-emerald-300' },
    cyan: { bar: 'bg-cyan-400', box: 'bg-cyan-400/15 text-cyan-300', text: 'text-cyan-300' },
    indigo: { bar: 'bg-indigo-400', box: 'bg-indigo-400/15 text-indigo-300', text: 'text-indigo-300' },
  };

  // Helper to render a single course card cleanly (shared between Discover & My Courses)
  const renderCourseCard = (course: AcademyCourse) => {
    const unlocked = isCourseUnlocked(course.instructorId);
    return (
      <article
        key={course.id}
        className="bg-[#111B30]/90 border border-slate-700/50 hover:border-teal-400/45 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
      >
        {/* Motivating 16:9 Course Cover Thumbnail (Always visible even when locked) */}
        <button
          type="button"
          onClick={() =>
            setActiveClassroom({
              courseDoc: course.courseDoc,
              openActivateModal: false,
            })
          }
          className="relative w-full aspect-video bg-[#0A1122] overflow-hidden text-right block group"
        >
          {course.coverImageUrl ? (
            <img
              src={course.coverImageUrl}
              alt={course.courseTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#162646] via-[#111B30] to-[#0A1122] flex items-center justify-center">
              <GraduationCap size={42} className="text-teal-400/40" />
            </div>
          )}

          {/* Measured dark scrim for high-contrast legible overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#111B30] via-[#090F1E]/35 to-transparent" />

          {/* Subtle status indicator on cover corner */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            {unlocked ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/90 text-slate-950 text-[11px] font-black shadow-md">
                <ShieldCheck size={13} />
                <span>مفعّلة</span>
              </span>
            ) : course.freeLessonsCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#090F1E]/85 backdrop-blur-md border border-teal-400/40 text-teal-300 text-[11px] font-black">
                <Play size={12} />
                <span>معاينة مجانية</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#090F1E]/80 backdrop-blur-md border border-slate-600/60 text-slate-200 text-[11px] font-bold">
                <Lock size={12} className="text-teal-300" />
                <span>بالكود</span>
              </span>
            )}
          </div>

          {/* Instructor & Subject bottom line over scrim */}
          <div className="absolute bottom-2.5 inset-x-3.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-black text-teal-300 truncate">
              {course.subject} · {course.grade}
            </span>
            {course.courseDoc.priceLabel && (
              <span className="font-mono font-bold text-white/90 tabular-nums shrink-0">
                {course.courseDoc.priceLabel}
              </span>
            )}
          </div>
        </button>

        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-2.5 text-right">
            {/* Instructor & Course Title */}
            <div className="space-y-0.5">
              <h4 className="text-sm sm:text-base font-black text-white leading-snug line-clamp-1">
                {course.courseTitle}
              </h4>
              <p className="text-xs text-slate-400 font-bold truncate">
                {course.instructorName}
              </p>
            </div>

            {/* Course Description */}
            <p className="text-xs text-slate-300/85 leading-relaxed line-clamp-2">
              {course.description}
            </p>

            {/* Quantitative Stats Line (unboxed tabular numerals) */}
            <div className="pt-2 border-t border-slate-800/90 flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-slate-400 font-medium">
              <span className="tabular-nums text-slate-200 font-bold">
                {course.lessonsCount > 0 ? `${course.lessonsCount} محاضرة` : 'المنهج قيد التجهيز'}
              </span>
              {course.freeLessonsCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="tabular-nums text-emerald-400 font-bold">
                    {course.freeLessonsCount} مجانية
                  </span>
                </>
              )}
              {course.examsCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="tabular-nums text-indigo-300 font-bold">
                    {course.examsCount} اختبار
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Action Buttons (>=44px touch targets) */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                setActiveClassroom({
                  courseDoc: course.courseDoc,
                  openActivateModal: false,
                })
              }
              className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                unlocked
                  ? 'bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 hover:brightness-105'
                  : 'bg-slate-800/90 hover:bg-slate-700/90 text-white border border-slate-700/70'
              }`}
            >
              <Play size={14} className={unlocked ? 'text-slate-950' : 'text-teal-300'} />
              <span>
                {unlocked
                  ? 'دخول المحاضرات'
                  : course.freeLessonsCount > 0
                  ? 'مشاهدة المجاني'
                  : 'تصفح المنهج'}
              </span>
            </button>

            {!unlocked && (
              <button
                type="button"
                onClick={() =>
                  setActiveClassroom({
                    courseDoc: course.courseDoc,
                    openActivateModal: true,
                  })
                }
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 hover:brightness-105 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
              >
                <KeyRound size={14} />
                <span>تفعيل بالكود</span>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div
      className="min-h-screen w-full bg-[#090F1E] text-slate-100 flex flex-col relative font-sans overflow-x-hidden"
      dir="rtl"
      id="academy-portal-root"
    >
      {/* Calm Atmospheric Aurora Background */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-28 right-1/4 w-[460px] h-[300px] rounded-full bg-teal-500/10 blur-[135px]" />
        <div className="absolute top-1/3 -left-24 w-[420px] h-[320px] rounded-full bg-indigo-500/10 blur-[135px]" />
      </div>

      {/* Refined Top App Bar */}
      <header className="sticky top-0 z-40 w-full bg-[#0B1224]/94 backdrop-blur-xl border-b border-slate-700/60 shadow-[0_6px_28px_rgba(2,6,23,0.45)] px-3.5 sm:px-6 py-2.5">
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-2.5">
          {/* Right Zone: Brand Title */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400/25 via-cyan-500/15 to-indigo-500/25 border border-teal-400/35 text-teal-300 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(45,212,191,0.12)]">
              <GraduationCap size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black text-white leading-snug break-words">
                أكاديمية بيرق الرقمية
              </h1>
              <p className="text-[10px] sm:text-[11px] font-bold text-teal-300/80 leading-tight mt-0.5">
                منصة الدورات التفاعلية الذكية
              </p>
            </div>
          </div>

          {/* Left Zone: Instructor Login Trigger + Back Arrow */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setInstructorError('');
                setShowInstructorModal(true);
              }}
              className="h-9 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-indigo-200 text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <GraduationCap size={15} className="text-indigo-300" />
              <span>دخول الأستاذ</span>
            </button>

            <button
              type="button"
              onClick={onBack}
              title="الرجوع"
              aria-label="الرجوع"
              className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 text-slate-200 flex items-center justify-center transition-colors shrink-0"
            >
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* VIEW A: FIRST-TIME CODE-FREE STUDENT ONBOARDING (Name + Grade)    */}
      {/* ================================================================= */}
      {!studentProfile ? (
        <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-lg bg-[#111B30]/95 border border-slate-700/60 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-right"
          >
            <div className="space-y-2">
              <p className="text-xs font-bold text-teal-300">
                دخول فوري بدون كود مسبق
              </p>
              <h2 className="text-xl sm:text-2xl font-black text-white leading-snug">
                أهلاً بك في أكاديمية بيرق الرقمية
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                أدخل اسمك واختر صفك الدراسي لتظهر لك جميع دورات صفك والمحاضرات المجانية مباشرة. يُطلب كود الاشتراك فقط عند رغبتك بفتح المحاضرات المغلقة داخل الدورة.
              </p>
            </div>

            <form onSubmit={handleCompleteOnboarding} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-200 block">
                  اسم الطالب الكامل *
                </label>
                <div className="relative">
                  <User size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={setupName}
                    onChange={e => {
                      setSetupName(e.target.value);
                      setSetupError('');
                    }}
                    placeholder="اكتب اسمك الكامل هنا"
                    className="w-full h-12 pr-10 pl-4 rounded-xl bg-[#090F1E] border border-slate-700/80 focus:border-teal-400 text-sm text-white placeholder:text-slate-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-200 block">
                  الصف الدراسي *
                </label>
                <select
                  value={setupGrade}
                  onChange={e => setSetupGrade(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-[#090F1E] border border-slate-700/80 focus:border-teal-400 text-sm text-white outline-none"
                >
                  {ACADEMY_GRADE_GROUPS.map(group => (
                    <optgroup key={group.label} label={group.label} className="bg-[#0B1224] text-teal-300">
                      {group.grades.map(g => (
                        <option key={g} value={g} className="text-white">
                          {g}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <optgroup label="عام" className="bg-[#0B1224] text-indigo-300">
                    <option value="كافة المراحل" className="text-white">
                      عرض كافة المراحل
                    </option>
                  </optgroup>
                </select>
              </div>

              {setupError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs font-bold flex items-center gap-2">
                  <AlertCircle size={15} className="text-rose-400 shrink-0" />
                  <span>{setupError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 hover:brightness-105 text-slate-950 text-sm font-black flex items-center justify-center gap-2 transition-all"
              >
                <BookOpen size={17} />
                <span>دخول الأكاديمية واستعراض دورات صفي</span>
              </button>
            </form>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">هل أنت أستاذ محاضر في الأكاديمية؟</span>
              <button
                type="button"
                onClick={() => {
                  setInstructorError('');
                  setShowInstructorModal(true);
                }}
                className="text-indigo-300 hover:text-indigo-200 font-black flex items-center gap-1 whitespace-nowrap"
              >
                <KeyRound size={14} />
                <span>دخول بكود الأستاذ</span>
              </button>
            </div>
          </motion.div>
        </main>
      ) : (
        /* ================================================================= */
        /* VIEW B: MAIN ACADEMY STUDENT HUB (With Bottom Navigation Tabs)    */
        /* ================================================================= */
        <>
          <main className="relative z-10 max-w-5xl mx-auto w-full px-4 sm:px-6 pt-5 pb-28 lg:pb-32 space-y-6 flex-1">
            {/* ============================================================ */}
            {/* TAB 1: DISCOVER COURSES (دورات صف الطالب + البحث + المواد)   */}
            {/* ============================================================ */}
            {activeTab === 'discover' && (
              <div className="space-y-5">
                {/* Compact Student Welcome & Grade Scope Switcher */}
                <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-right">
                    <p className="text-xs font-bold text-teal-300">
                      مرحباً {studentProfile.name}
                    </p>
                    <h2 className="text-base sm:text-lg font-black text-white">
                      {gradeScope === 'my_grade' && studentProfile.grade !== 'كافة المراحل'
                        ? `الدورات المتاحة لصف ${studentProfile.grade}`
                        : 'جميع الدورات الإلكترونية في الأكاديمية'}
                    </h2>
                    <p className="text-xs text-slate-400">
                      تصفح الدورات وشاهد المحاضرات المجانية، وعند اختيار محاضرة مغلقة يمكنك تفعيلها بالكود مباشرة.
                    </p>
                  </div>

                  {/* Interactive Grade Scope Segmented Control */}
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090F1E] border border-slate-800 shrink-0 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => setGradeScope('my_grade')}
                      className={`h-9 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        gradeScope === 'my_grade'
                          ? 'bg-teal-400 text-slate-950 font-black'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      دورات صفي
                    </button>
                    <button
                      type="button"
                      onClick={() => setGradeScope('all_grades')}
                      className={`h-9 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        gradeScope === 'all_grades'
                          ? 'bg-teal-400 text-slate-950 font-black'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      كل المراحل
                    </button>
                  </div>
                </section>

                {/* Search & Subject Filter Bar */}
                <div className="space-y-3">
                  <div className="relative">
                    <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="ابحث باسم الأستاذ أو المادة أو عنوان الدورة..."
                      className="w-full h-11 pr-10 pl-4 rounded-xl bg-[#111B30]/90 border border-slate-700/60 focus:border-teal-400 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none"
                    />
                  </div>

                  {subjectsList.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                      {subjectsList.map(subj => {
                        const isActive = selectedSubjectFilter === subj;
                        return (
                          <button
                            key={subj}
                            type="button"
                            onClick={() => setSelectedSubjectFilter(subj)}
                            className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                              isActive
                                ? 'bg-teal-400/20 border border-teal-400/50 text-teal-200 font-black'
                                : 'bg-[#111B30]/70 border border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {subj === 'all' ? 'جميع المواد' : subj}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Courses Grid */}
                {isLoadingCourses ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map(i => (
                      <div
                        key={i}
                        className="h-56 rounded-2xl bg-[#111B30]/60 border border-slate-800/70 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredDiscoverCourses.length === 0 ? (
                  <div className="bg-[#111B30]/90 border border-slate-700/50 rounded-3xl p-8 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-teal-400/15 border border-teal-400/30 text-teal-300 flex items-center justify-center mx-auto">
                      <Layers size={24} />
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-white">
                      {gradeScope === 'my_grade' && courses.length > 0
                        ? `لا توجد دورات مسجلة حالياً لصف ${studentProfile.grade}`
                        : 'لا توجد دورات مطابقة لبحثك حالياً'}
                    </h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      {gradeScope === 'my_grade' && courses.length > 0
                        ? 'يمكنك استعراض جميع الدورات المتاحة لبقية المراحل الدراسية أو تغيير صفك من تبويب حسابي.'
                        : 'سيتم عرض الدورات هنا فور إضافتها من قبل أساتذة أكاديمية بيرق.'}
                    </p>
                    {gradeScope === 'my_grade' && courses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setGradeScope('all_grades');
                          setSelectedSubjectFilter('all');
                          setSearchQuery('');
                        }}
                        className="h-10 px-5 rounded-xl bg-teal-400/15 hover:bg-teal-400/25 border border-teal-400/40 text-teal-200 text-xs font-black"
                      >
                        عرض دورات جميع المراحل ({courses.length})
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredDiscoverCourses.map(renderCourseCard)}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 2: MY UNLOCKED COURSES (دوراتي المفعّلة)                 */}
            {/* ============================================================ */}
            {activeTab === 'my_courses' && (
              <div className="space-y-5">
                <div className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 flex items-center justify-between gap-3">
                  <div className="space-y-1 text-right">
                    <h2 className="text-base sm:text-lg font-black text-white">دوراتي المفعّلة</h2>
                    <p className="text-xs text-slate-400">
                      جميع الدورات التي قمت بتفعيلها بكود الاشتراك متاحة لك هنا في أي وقت.
                    </p>
                  </div>
                  <span className="text-sm font-mono font-black text-emerald-400 tabular-nums shrink-0">
                    {myUnlockedCourses.length} دورة
                  </span>
                </div>

                {myUnlockedCourses.length === 0 ? (
                  <div className="bg-[#111B30]/90 border border-slate-700/50 rounded-3xl p-8 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mx-auto">
                      <Lock size={22} />
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-white">
                      لم تقم بتفعيل أي دورة بعد
                    </h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      انتقل إلى قسم الدورات، اختر أستاذ المادة المناسب لصفك، وفعّل دورتك باستخدام كود الكرت لتظهر هنا فوراً.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('discover')}
                      className="h-10 px-5 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black"
                    >
                      استعراض الدورات المتاحة
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {myUnlockedCourses.map(renderCourseCard)}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 3: ACCREDITED BOOKSTORES & ONLINE ORDER (المكاتب)        */}
            {/* ============================================================ */}
            {activeTab === 'bookstores' && (
              <div className="space-y-5">
                <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-right">
                    <h2 className="text-base sm:text-lg font-black text-white">
                      مكاتب ونقاط بيع كروت الأكاديمية
                    </h2>
                    <p className="text-xs text-slate-400">
                      اطلب كرت أستاذ المادة من أقرب مكتبة معتمدة، ثم افتح دورته وأدخل الكود للتفعيل المباشر.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {(() => {
                      const waUrl = buildWhatsAppOrderUrl(
                        academySettings.orderWhatsAppNumber,
                        `مرحباً، أرغب بطلب كود اشتراك في أكاديمية بيرق الرقمية (الصف: ${studentProfile?.grade || ''}).`
                      );
                      if (waUrl) {
                        return (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-11 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                          >
                            <Phone size={15} />
                            <span>طلب عبر واتساب</span>
                          </a>
                        );
                      }
                      return (
                        <button
                          type="button"
                          onClick={() => setShowOnlineOrderModal(true)}
                          className="h-11 px-4 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <Phone size={15} />
                          <span>طلب كود أونلاين</span>
                        </button>
                      );
                    })()}
                  </div>
                </section>

                {bookstores.length === 0 ? (
                  <div className="bg-[#111B30]/90 border border-slate-700/50 rounded-3xl p-8 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center mx-auto">
                      <MapPin size={22} />
                    </div>
                    <h3 className="text-sm font-black text-white">لا توجد مكاتب مسجلة حالياً</h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      يمكنك طلب كود الاشتراك إلكترونياً عبر زر «طلب كود أونلاين» أعلاه.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {bookstores.map(bk => (
                      <div
                        key={bk.id}
                        className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 text-right space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-black text-white">{bk.name}</h3>
                          {bk.city && (
                            <span className="text-[11px] font-bold text-teal-300 shrink-0">
                              {bk.city}
                            </span>
                          )}
                        </div>
                        {bk.address && (
                          <p className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                            <MapPin size={14} className="text-teal-400 shrink-0 mt-0.5" />
                            <span>{bk.address}</span>
                          </p>
                        )}
                        {bk.phone && (
                          <p className="text-xs text-slate-300 flex items-center gap-1.5">
                            <Phone size={14} className="text-cyan-400 shrink-0" />
                            <span dir="ltr" className="font-mono">{bk.phone}</span>
                          </p>
                        )}
                        {bk.workingHours && (
                          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                            <Clock size={13} className="shrink-0" />
                            <span>{bk.workingHours}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 4: STUDENT PROFILE & INSTRUCTOR ENTRY (حسابي)            */}
            {/* ============================================================ */}
            {activeTab === 'profile' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Edit Student Info (Name & Grade) */}
                <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 sm:p-6 space-y-4 text-right">
                  <div className="flex items-center gap-2.5 border-b border-slate-700/50 pb-3">
                    <Edit3 size={17} className="text-teal-300" />
                    <h2 className="text-sm sm:text-base font-black text-white">بيانات الطالب والصف الدراسي</h2>
                  </div>

                  <form onSubmit={handleSaveProfileUpdate} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 block">اسم الطالب</label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl bg-[#090F1E] border border-slate-700/80 focus:border-teal-400 text-sm text-white outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 block">الصف الدراسي</label>
                      <select
                        value={editGrade}
                        onChange={e => setEditGrade(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl bg-[#090F1E] border border-slate-700/80 focus:border-teal-400 text-sm text-white outline-none"
                      >
                        {ACADEMY_GRADE_GROUPS.map(group => (
                          <optgroup key={group.label} label={group.label} className="bg-[#0B1224] text-teal-300">
                            {group.grades.map(g => (
                              <option key={g} value={g} className="text-white">
                                {g}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                        <optgroup label="عام" className="bg-[#0B1224] text-indigo-300">
                          <option value="كافة المراحل" className="text-white">
                            كافة المراحل
                          </option>
                        </optgroup>
                      </select>
                    </div>

                    {profileSavedToast && (
                      <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 size={15} />
                        <span>{profileSavedToast}</span>
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full h-11 rounded-xl bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 text-xs font-black"
                    >
                      حفظ التعديلات
                    </button>
                  </form>
                </section>

                {/* Right Column: Redeemed Codes + Instructor Portal Access */}
                <div className="space-y-5">
                  {/* Redeemed Codes List */}
                  <section className="bg-[#111B30]/90 border border-slate-700/50 rounded-2xl p-5 space-y-3 text-right">
                    <div className="flex items-center justify-between border-b border-slate-700/50 pb-3">
                      <h3 className="text-sm font-black text-white">أكواد اشتراكاتي المفعّلة</h3>
                      <span className="text-xs font-mono text-teal-300 tabular-nums">
                        {Object.keys(studentProfile.unlockedCodes || {}).length}
                      </span>
                    </div>

                    {Object.keys(studentProfile.unlockedCodes || {}).length === 0 ? (
                      <p className="text-xs text-slate-400 py-2">
                        لم يتم تفعيل أي كود بعد. يمكنك تفعيل أي دورة مباشرة من داخل صفحة المحاضرات.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {Object.entries(studentProfile.unlockedCodes).map(([cid, codeStr]) => {
                          const matched = courses.find(c => c.instructorId === cid);
                          return (
                            <div
                              key={cid}
                              className="p-3 rounded-xl bg-[#090F1E] border border-slate-800 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">
                                  {cid === 'ALL'
                                    ? 'الباقة الشاملة لجميع الدورات'
                                    : matched?.courseTitle || 'دورة مفعّلة'}
                                </p>
                                <p className="text-[11px] text-emerald-400 font-mono mt-0.5" dir="ltr">
                                  {codeStr}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyText(codeStr, cid)}
                                className="w-9 h-9 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 flex items-center justify-center shrink-0"
                                title="نسخ الكود"
                              >
                                {copiedKey === cid ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Instructor Portal Access Card */}
                  <section className="bg-[#111B30]/90 border border-indigo-400/30 rounded-2xl p-5 space-y-3 text-right">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 flex items-center justify-center shrink-0">
                        <GraduationCap size={20} />
                      </div>
                      <div className="space-y-0.5">
                        <h3 className="text-sm font-black text-white">بوابة الأستاذ المحاضر</h3>
                        <p className="text-xs text-slate-400">
                          ادخل بكود الأستاذ لرفع المحاضرات، إنشاء الاختبارات بالذكاء الاصطناعي، وإدارة طلابك.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setInstructorError('');
                        setShowInstructorModal(true);
                      }}
                      className="w-full h-11 rounded-xl bg-gradient-to-l from-indigo-500 to-violet-500 hover:brightness-110 text-white text-xs font-black flex items-center justify-center gap-2"
                    >
                      <KeyRound size={15} />
                      <span>تسجيل دخول الأستاذ المحاضر</span>
                    </button>
                  </section>

                  {onLogout && (
                    <button
                      type="button"
                      onClick={onLogout}
                      className="w-full h-11 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-black flex items-center justify-center gap-2"
                    >
                      <LogOut size={15} />
                      <span>تسجيل الخروج من الجلسة</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </main>

          {/* ============================================================== */}
          {/* FIXED BOTTOM NAVIGATION BAR (أقسام أكاديمية بيرق السفلية)      */}
          {/* ============================================================== */}
          <nav
            aria-label="أقسام أكاديمية بيرق الرقمية"
            className="fixed bottom-0 inset-x-0 z-40 bg-[#0D162A]/95 backdrop-blur-2xl border-t border-slate-700/60 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:bottom-5 lg:inset-x-auto lg:left-1/2 lg:-translate-x-1/2 lg:rounded-2xl lg:border lg:border-slate-700/70 lg:px-3 lg:py-2 lg:shadow-[0_16px_48px_rgba(0,0,0,0.65)]"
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
                    onClick={() => setActiveTab(item.id)}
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
                        <span className="absolute -top-1 -left-1.5 min-w-[16px] h-4 px-1 rounded-full bg-slate-800 border border-slate-600/80 text-slate-200 text-[10px] font-mono font-black tabular-nums flex items-center justify-center">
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
        </>
      )}

      {/* ================================================================= */}
      {/* INSTRUCTOR LOGIN MODAL (دخول الأستاذ المحاضر بكود الأستاذ)         */}
      {/* ================================================================= */}
      <AnimatePresence>
        {showInstructorModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
            dir="rtl"
            onClick={() => !isVerifying && setShowInstructorModal(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md bg-[#111B30] border border-indigo-400/35 rounded-3xl p-6 shadow-2xl space-y-5 text-right"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-700/50 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 flex items-center justify-center shrink-0">
                    <GraduationCap size={22} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-white">دخول الأستاذ المحاضر</h3>
                    <p className="text-xs text-slate-400 mt-0.5">استوديو إدارة الدورات والمحاضرات</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !isVerifying && setShowInstructorModal(false)}
                  className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 flex items-center justify-center"
                  aria-label="إغلاق"
                >
                  <X size={17} />
                </button>
              </div>

              <form onSubmit={handleInstructorSubmit} className="space-y-3.5">
                <input
                  type="text"
                  autoFocus
                  value={instructorCodeInput}
                  onChange={e => {
                    setInstructorCodeInput(e.target.value.toUpperCase());
                    setInstructorError('');
                  }}
                  placeholder="أدخل كود الأستاذ المحاضر هنا"
                  dir={instructorCodeInput ? 'ltr' : 'rtl'}
                  className={`w-full h-12 px-4 rounded-xl bg-[#090F1E] border border-indigo-400/40 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400/30 text-center text-white placeholder:text-slate-400/70 text-sm font-bold tracking-wider outline-none ${
                    instructorCodeInput ? 'font-mono' : 'font-sans'
                  }`}
                />

                {instructorError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs font-bold flex items-start gap-2">
                    <AlertCircle size={15} className="text-rose-400 shrink-0 mt-0.5" />
                    <span>{instructorError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isVerifying}
                  className="w-full h-12 rounded-xl bg-gradient-to-l from-indigo-500 to-violet-500 hover:brightness-110 text-white text-sm font-black flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <ShieldCheck size={17} />
                  <span>{isVerifying ? 'جاري التحقق والدخول...' : 'دخول استوديو الأستاذ'}</span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================================================================= */}
      {/* ONLINE ORDER MODAL                                                */}
      {/* ================================================================= */}
      <AnimatePresence>
        {showOnlineOrderModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
            dir="rtl"
            onClick={() => setShowOnlineOrderModal(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md bg-[#111B30] border border-slate-700/70 rounded-3xl p-6 shadow-2xl space-y-4 text-right"
            >
              <div className="flex items-center justify-between border-b border-slate-700/50 pb-3">
                <div className="flex items-center gap-2 text-cyan-300">
                  <Phone size={18} />
                  <h3 className="text-base font-black text-white">طلب كود اشتراك إلكترونياً</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOnlineOrderModal(false)}
                  className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 flex items-center justify-center"
                >
                  <X size={17} />
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                يمكنك الحصول على كود اشتراك أي دورة مباشرة عبر المكاتب المعتمدة أو عبر التحويل الإلكتروني (زين كاش / ماستر كارد) ليصلك الكود فوراً وتقوم بتفعيله داخل الدورة.
              </p>

              <div className="p-4 rounded-2xl bg-[#090F1E] border border-slate-800 space-y-2 text-xs text-slate-300">
                <p className="font-black text-teal-300">خطوات التفعيل السريع:</p>
                <p>1. اختر الدورة والأستاذ المطلوب لصفك الدراسي.</p>
                <p>2. اطلب كود الدورة من المكتبة المعتمدة أو عبر واتساب الدعم.</p>
                <p>3. افتح الدورة واضغط «تفعيل بالكود» لفتح جميع المحاضرات فوراً.</p>
              </div>

              {(() => {
                const waUrl = buildWhatsAppOrderUrl(
                  academySettings.orderWhatsAppNumber,
                  `مرحباً، أرغب بطلب كود اشتراك في أكاديمية بيرق الرقمية (الصف: ${studentProfile?.grade || ''}).`
                );
                if (!waUrl) return null;
                return (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-colors"
                  >
                    <Phone size={16} />
                    <span>تواصل عبر واتساب ({academySettings.orderWhatsAppNumber})</span>
                  </a>
                );
              })()}

              <button
                type="button"
                onClick={() => setShowOnlineOrderModal(false)}
                className="w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black"
              >
                إغلاق
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================================================================= */}
      {/* FULL-SCREEN STUDENT COURSE CLASSROOM (With In-Course Activation)  */}
      {/* ================================================================= */}
      {activeClassroom && (
        <AcademyCourseClassroom
          course={activeClassroom.courseDoc}
          isUnlocked={hasFullCourseAccess(
            studentProfile,
            activeClassroom.courseDoc.instructorId || activeClassroom.courseDoc.id
          )}
          studentProfile={studentProfile}
          studentId={studentProfile?.id}
          studentName={studentProfile?.name}
          studentGrade={studentProfile?.grade}
          studentCode={
            studentProfile?.unlockedCodes?.[
              activeClassroom.courseDoc.instructorId || activeClassroom.courseDoc.id
            ] || studentProfile?.unlockedCodes?.ALL
          }
          orderWhatsAppNumber={academySettings.orderWhatsAppNumber}
          initialShowActivateModal={activeClassroom.openActivateModal}
          onClose={() => setActiveClassroom(null)}
          onCourseUnlocked={handleCourseUnlocked}
          onOpenBookstores={() => setActiveTab('bookstores')}
          onOpenOnlineOrder={() => setShowOnlineOrderModal(true)}
          onCourseUpdated={updatedDoc => {
            setActiveClassroom(prev => (prev ? { ...prev, courseDoc: updatedDoc } : null));
            setCourses(prev =>
              prev.map(c =>
                c.instructorId === updatedDoc.instructorId
                  ? { ...c, courseDoc: updatedDoc }
                  : c
              )
            );
          }}
        />
      )}
    </div>
  );
};
