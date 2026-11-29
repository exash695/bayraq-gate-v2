import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { printHTML } from '../../lib/exportUtils';
import { printAcademySettlementReport } from '../../lib/academySettlementPrint';
import {
  AcademyAccessScopeType,
  AcademyCodeBinding,
  AcademyCourseDoc,
  AcademyDistributionChannel,
  AcademyInstructorAuditReport,
  AcademySettings,
  DEFAULT_ACADEMY_SETTINGS,
  fetchAcademySettings,
  getChannelLabel,
  saveAcademySettings,
} from '../../types/academy';
import { 
  GraduationCap, 
  UserCheck, 
  Sparkles, 
  Plus, 
  Copy, 
  Check, 
  Printer, 
  Trash2, 
  RefreshCw, 
  Search, 
  MapPin, 
  Phone, 
  FileText, 
  Layers, 
  QrCode, 
  ShieldCheck,
  AlertCircle,
  Download,
  Wallet,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react';

interface Instructor {
  id: string;
  name: string;
  subject: string;
  grade: string;
  code?: string;
  phone?: string;
  bio?: string;
  schoolId?: string;
  createdAt?: string;
}

interface StudentCode {
  id: string;
  code: string;
  role: string;
  schoolId: string;
  used: boolean;
  usedBy?: string;
  createdAt?: string;
}

const SUBJECT_CODE_MAP: Record<string, string> = {
  'الرياضيات': 'MATH',
  'الفيزياء': 'PHYS',
  'الكيمياء': 'CHEM',
  'الأحياء': 'BIO',
  'اللغة العربية': 'ARAB',
  'اللغة الإنكليزية': 'ENG',
  'اللغة الإنجليزية': 'ENG',
  'التربية الإسلامية': 'ISL',
  'العلوم': 'SCI',
  'القراءة': 'READ',
  'الاجتماعيات': 'SOC',
  'التاريخ': 'HIST',
  'الجغرافية': 'GEO',
  'الاقتصاد': 'ECON',
  'الحاسوب': 'COMP',
  'اللغة الفرنسية': 'FREN',
  'الإرشاد التربوي': 'GUID',
};

const toEnglishSubjectCode = (subject?: string): string => {
  if (!subject) return 'GEN';
  const exact = SUBJECT_CODE_MAP[subject.trim()];
  if (exact) return exact;
  const ascii = subject.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  return ascii || 'GEN';
};

const sanitizeLatinCode = (raw: string): string =>
  raw
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-+/g, '-');

export const AcademyManagementSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'generate_teacher' | 'generate_students' | 'instructors_list' | 'students_codes'>('generate_teacher');
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [studentCodes, setStudentCodes] = useState<StudentCode[]>([]);
  const [codeBindings, setCodeBindings] = useState<Record<string, AcademyCodeBinding>>({});
  const [courseDocsByInstructor, setCourseDocsByInstructor] = useState<Record<string, AcademyCourseDoc>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [printingInstructorId, setPrintingInstructorId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form for New Instructor Master Key
  const [teacherName, setTeacherName] = useState('');
  const [teacherSubject, setTeacherSubject] = useState('الرياضيات');
  const [teacherGrade, setTeacherGrade] = useState('السادس العلمي');
  const [teacherPhone, setTeacherPhone] = useState('');
  const [teacherCode, setTeacherCode] = useState('');
  const [teacherBio, setTeacherBio] = useState('');

  // Form for Student Scratch Cards Batch (with Hierarchical Scope & Distribution Channel)
  const [selectedInstructorId, setSelectedInstructorId] = useState('');
  const [batchScopeType, setBatchScopeType] = useState<AcademyAccessScopeType>('course');
  const [batchScopeId, setBatchScopeId] = useState('');
  const [batchChannel, setBatchChannel] = useState<AcademyDistributionChannel>('bookstore');
  const [batchBookstore, setBatchBookstore] = useState('');
  const [batchCount, setBatchCount] = useState<number>(25);
  const [batchPrefix, setBatchPrefix] = useState('ACAD-MATH');

  // Printable Cards Modal
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [generatedBatchForPrint, setGeneratedBatchForPrint] = useState<{
    batchId?: string;
    instructorName: string;
    subject: string;
    grade: string;
    scopeTitle: string;
    channel: AcademyDistributionChannel;
    bookstore: string;
    codes: string[];
  } | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');

  // Academy Instructor Studio Global Settings (WhatsApp, Wallet visibility toggle & revenue config)
  const [academySettings, setAcademySettings] = useState<AcademySettings>(DEFAULT_ACADEMY_SETTINGS);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [walletOverrideTeacherId, setWalletOverrideTeacherId] = useState<string>('');

  const loadData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch teachers for general (أكاديمية بيرق الرقمية) and legacy school8 academy records
      const [tchGenRes, tchLegacyRes] = await Promise.all([
        fetch('/api/teachers?schoolId=general'),
        fetch('/api/teachers?schoolId=school8')
      ]);
      const combinedTeachers: Instructor[] = [];
      const seenTeacherIds = new Set<string>();

      if (tchGenRes.ok) {
        const tchData = await tchGenRes.json();
        (tchData.teachers || []).forEach((t: Instructor) => {
          if (!seenTeacherIds.has(t.id)) {
            seenTeacherIds.add(t.id);
            combinedTeachers.push(t);
          }
        });
      }
      if (tchLegacyRes.ok) {
        const tchLegacyData = await tchLegacyRes.json();
        (tchLegacyData.teachers || []).forEach((t: Instructor) => {
          if (!seenTeacherIds.has(t.id) && (String(t.id).startsWith('tch_acad_') || (t.bio && t.bio.includes('أكاديمية بيرق')))) {
            seenTeacherIds.add(t.id);
            combinedTeachers.push(t);
          }
        });
      }
      setInstructors(combinedTeachers);

      // 2. Fetch activation codes for general and legacy school8 academy prefixes + course bindings + academy courses
      const [codeGenRes, codeLegacyRes, bindingsRes, coursesRes] = await Promise.all([
        fetch('/api/activation-codes?schoolId=general'),
        fetch('/api/activation-codes?schoolId=school8'),
        fetch('/api/academy/code-bindings'),
        fetch('/api/firestore-docs/academy_courses'),
      ]);
      const combinedCodes: StudentCode[] = [];
      const seenCodes = new Set<string>();

      if (codeGenRes.ok) {
        const codeData = await codeGenRes.json();
        (codeData.codes || []).forEach((c: StudentCode) => {
          if (!seenCodes.has(c.code)) {
            seenCodes.add(c.code);
            combinedCodes.push(c);
          }
        });
      }
      if (codeLegacyRes.ok) {
        const codeLegacyData = await codeLegacyRes.json();
        (codeLegacyData.codes || []).forEach((c: StudentCode) => {
          if (!seenCodes.has(c.code) && (String(c.code).startsWith('ACAD') || String(c.code).startsWith('PROF'))) {
            seenCodes.add(c.code);
            combinedCodes.push(c);
          }
        });
      }
      setStudentCodes(combinedCodes);

      if (bindingsRes.ok) {
        const bindJson = await bindingsRes.json();
        if (bindJson?.bindings && typeof bindJson.bindings === 'object') {
          setCodeBindings(bindJson.bindings);
        }
      }

      if (coursesRes.ok) {
        const coursesJson = await coursesRes.json();
        const items: any[] = coursesJson?.items || coursesJson?.data || [];
        const courseMap: Record<string, AcademyCourseDoc> = {};
        for (const item of items) {
          if (item && (item.instructorId || item.id)) {
            courseMap[String(item.instructorId || item.id)] = item as AcademyCourseDoc;
          }
        }
        setCourseDocsByInstructor(courseMap);
      }
    } catch (err: any) {
      console.error('Error loading academy data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    fetchAcademySettings().then(setAcademySettings).catch(() => {});
  }, []);

  const handleToggleWalletVisibility = async () => {
    const nextSettings: AcademySettings = {
      ...academySettings,
      showWalletTab: !academySettings.showWalletTab,
    };
    setAcademySettings(nextSettings);
    setIsSavingSettings(true);
    setErrorMessage('');
    try {
      await saveAcademySettings(nextSettings);
      setSuccessMessage(
        nextSettings.showWalletTab
          ? 'تم تفعيل وإظهار تبويب المحفظة والأرباح في لوحة الأساتذة'
          : 'تم إخفاء تبويب المحفظة والأرباح من لوحة الأساتذة'
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'تعذر حفظ إعداد المحفظة');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSaveFinancialSettings = async () => {
    setIsSavingSettings(true);
    setErrorMessage('');
    try {
      const saved = await saveAcademySettings(academySettings);
      setAcademySettings(saved);
      setSuccessMessage('تم حفظ إعدادات الأسعار ونسبة المحاضر بنجاح');
    } catch (err: any) {
      setErrorMessage(err?.message || 'تعذر حفظ الإعدادات المالية');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Generate Instructor Master Key
  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName.trim()) {
      setErrorMessage('يرجى كتابة اسم الأستاذ');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const customCleanCode = sanitizeLatinCode(teacherCode).replace(/^-|-$/g, '');
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const randBytes = new Uint8Array(6);
      crypto.getRandomValues(randBytes);
      const secureRand = Array.from(randBytes, b => alphabet[b % alphabet.length]).join('');
      const generatedCode = customCleanCode || `PROF-${toEnglishSubjectCode(teacherSubject)}-${secureRand}`;
      const teacherId = `tch_acad_${Date.now()}`;

      // 1. Insert teacher record under general (أكاديمية بيرق الرقمية)
      const resTeacher = await fetch('/api/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: teacherId,
          schoolId: 'general',
          name: teacherName.trim(),
          subject: teacherSubject,
          grade: teacherGrade,
          phone: teacherPhone.trim(),
          code: generatedCode,
          bio: teacherBio.trim() || `أستاذ مادة ${teacherSubject} (${teacherGrade}) في أكاديمية بيرق الرقمية`,
          role: 'TEACHER',
          canPublish: true,
          isActive: true
        })
      });

      if (!resTeacher.ok) throw new Error('فشل حفظ بيانات الأستاذ');

      // 2. Insert activation code for teacher
      await fetch('/api/activation-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: generatedCode,
          schoolId: 'general',
          role: 'teacher'
        })
      });

      setSuccessMessage(`تم توليد كود الأستاذ بنجاح! الكود: ${generatedCode}`);
      setTeacherName('');
      setTeacherCode('');
      setTeacherPhone('');
      setTeacherBio('');
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'حدث خطأ أثناء إنشاء كود الأستاذ');
    } finally {
      setIsLoading(false);
    }
  };

  // Selected instructor's real chapters & lectures for hierarchical scope targeting
  const selectedInstructorCourse =
    selectedInstructorId && selectedInstructorId !== 'ALL'
      ? courseDocsByInstructor[selectedInstructorId] || null
      : null;

  const selectedInstructorChapters = selectedInstructorCourse?.chapters || [];
  const selectedInstructorLectures = selectedInstructorChapters.flatMap((ch, chIdx) =>
    (ch.lectures || []).map((lec, lIdx) => ({
      chapterId: ch.id,
      chapterTitle: ch.title,
      lectureId: lec.id,
      lectureTitle: lec.title,
      label: `${chIdx + 1}. ${ch.title} — ${lIdx + 1}. ${lec.title}`,
    }))
  );

  // Generate Batch Student Scratch Cards (with Scope + Channel Transparency)
  const handleGenerateStudentBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInstructorId) {
      setErrorMessage('يرجى اختيار الأستاذ أو الباقة الشاملة أولاً');
      return;
    }

    const isAllPass = selectedInstructorId === 'ALL';
    const effectiveScopeType: AcademyAccessScopeType = isAllPass ? 'course' : batchScopeType;

    let resolvedScopeTitle = isAllPass ? 'الباقة الشاملة — جميع الدورات' : 'الدورة الكاملة';
    let resolvedScopeId = '';

    if (!isAllPass && effectiveScopeType === 'chapter') {
      const ch = selectedInstructorChapters.find(c => c.id === batchScopeId);
      if (!ch) {
        setErrorMessage('يرجى اختيار الفصل المحدد من قائمة فصول الأستاذ');
        return;
      }
      resolvedScopeId = ch.id;
      resolvedScopeTitle = `فصل: ${ch.title}`;
    } else if (!isAllPass && effectiveScopeType === 'lecture') {
      const lec = selectedInstructorLectures.find(l => l.lectureId === batchScopeId);
      if (!lec) {
        setErrorMessage('يرجى اختيار المحاضرة المحددة من قائمة محاضرات الأستاذ');
        return;
      }
      resolvedScopeId = lec.lectureId;
      resolvedScopeTitle = `محاضرة: ${lec.lectureTitle}`;
    }

    const cleanBookstore =
      batchChannel === 'online_whatsapp'
        ? batchBookstore.trim() || 'مبيعات أونلاين (واتساب)'
        : batchChannel === 'grant'
        ? batchBookstore.trim() || 'منحة / كود مجاني'
        : batchBookstore.trim();

    if (batchChannel === 'bookstore' && !cleanBookstore) {
      setErrorMessage('يرجى كتابة اسم المكتبة المعتمدة أو نقطة البيع');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const count = Number(batchCount) || 10;
      const instructor = isAllPass ? undefined : instructors.find(i => i.id === selectedInstructorId);
      const fallbackPrefix = isAllPass
        ? 'ACAD-ALL'
        : instructor
        ? `ACAD-${toEnglishSubjectCode(instructor.subject)}`
        : 'ACAD';
      const prefix = sanitizeLatinCode(batchPrefix).replace(/^-|-$/g, '') || fallbackPrefix;

      const res = await fetch('/api/activation-codes/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId: 'general',
          role: 'student',
          count,
          prefix,
          instructorId: isAllPass ? 'ALL' : instructor?.id || '',
          instructorName: isAllPass ? 'الباقة الشاملة' : instructor?.name || 'أكاديمية بيرق الرقمية',
          subject: isAllPass ? 'جميع المواد' : instructor?.subject || 'المنهج المقرر',
          grade: isAllPass ? 'كافة المراحل' : instructor?.grade || '',
          scopeType: effectiveScopeType,
          scopeId: resolvedScopeId || undefined,
          scopeTitle: resolvedScopeTitle,
          channel: batchChannel,
          bookstore: cleanBookstore,
          cardPriceIqd: batchChannel === 'grant' ? 0 : academySettings.defaultCardPriceIqd,
        })
      });

      if (!res.ok) throw new Error('فشل توليد كروت الطلاب');

      const data = await res.json();
      const generatedCodesList = (data.codes || []).map((c: any) => c.code);

      // Persist physical bookstore name only when channel is bookstore
      if (batchChannel === 'bookstore' && cleanBookstore) {
        try {
          const storedStr = localStorage.getItem('bairaq_academy_bookstores') || '[]';
          const storedList: any[] = JSON.parse(storedStr);
          if (!storedList.some(b => b.name === cleanBookstore)) {
            const updatedList = [
              ...storedList,
              {
                id: `bk_${Date.now()}`,
                name: cleanBookstore,
                city: '',
                address: 'مكتبة معتمدة لتوزيع كروت أكاديمية بيرق الرقمية',
                phone: '',
                workingHours: ''
              }
            ];
            localStorage.setItem('bairaq_academy_bookstores', JSON.stringify(updatedList));
            fetch('/api/firestore-docs/academy_settings/bookstores', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ bookstores: updatedList, updatedAt: new Date().toISOString() })
            }).catch(() => {});
          }
        } catch {}
      }

      setGeneratedBatchForPrint({
        batchId: data.batchId,
        instructorName: isAllPass ? 'الباقة الشاملة — جميع الدورات' : instructor?.name || 'أكاديمية بيرق الرقمية',
        subject: isAllPass ? 'كافة المواد' : instructor?.subject || 'المنهج المقرر',
        grade: isAllPass ? 'كافة المراحل' : instructor?.grade || '',
        scopeTitle: resolvedScopeTitle,
        channel: batchChannel,
        bookstore: cleanBookstore,
        codes: generatedCodesList
      });

      setShowPrintModal(true);
      setSuccessMessage(
        `تم توليد ${generatedCodesList.length} كرت بنجاح (${resolvedScopeTitle} · ${cleanBookstore}) وتسجيل الدفعة بشفافية في سجل الأستاذ`
      );
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'حدث خطأ أثناء توليد الكروت');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrintInstructorSettlement = async (inst: Instructor) => {
    setPrintingInstructorId(inst.id);
    setErrorMessage('');
    try {
      const res = await fetch(
        `/api/academy/instructor-audit/${encodeURIComponent(inst.id)}?instructorCode=${encodeURIComponent(inst.code || '')}`,
        { headers: { 'x-user-role': 'developer' } }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'تعذر جلب سجل الشفافية للأستاذ');
      }
      const override = academySettings.teacherWalletOverrides?.[inst.id];
      const sharePercent =
        override?.sharePercent !== undefined
          ? override.sharePercent
          : academySettings.defaultTeacherSharePercent;
      printAcademySettlementReport({
        instructorName: inst.name,
        subject: inst.subject,
        grade: inst.grade,
        instructorCode: inst.code,
        audit: data as AcademyInstructorAuditReport,
        cardPriceIqd: academySettings.defaultCardPriceIqd,
        sharePercent,
        manualEstimatedShareIqd: override?.estimatedShareIqd,
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'تعذر طباعة كشف التسوية');
    } finally {
      setPrintingInstructorId(null);
    }
  };

  const handleDeleteTeacher = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الأستاذ؟')) return;
    try {
      await fetch(`/api/teachers/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCode = async (id: string, isUsed?: boolean) => {
    if (isUsed) {
      setErrorMessage('لا يمكن إلغاء أو حذف كود تم تفعيله مسبقاً حفاظاً على شفافية السجل المالي للأستاذ.');
      return;
    }
    if (!confirm('هل أنت متأكد من إلغاء هذا الكود غير المستخدم؟ (سيبقى ظاهراً كـ «ملغى» بشفافية في سجل الأستاذ)')) return;
    setErrorMessage('');
    try {
      const res = await fetch(`/api/activation-codes/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data?.message || 'تعذر إلغاء الكود');
        return;
      }
      setSuccessMessage('تم إلغاء الكود وتسجيل الإلغاء بشفافية في سجل الأستاذ');
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 text-right" dir="rtl">
      
      {/* Header & Stats Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-500/20 via-indigo-500/15 to-[#0A0F22] border border-amber-500/30 p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-black border border-amber-400/30">
              <GraduationCap size={14} />
              <span>محرك أكاديمية بيرق الرقمية</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              إدارة دورات الأساتذة وتوليد كروت المكاتب
            </h2>
            <p className="text-xs text-white/60">
              توليد أكواد الأساتذة المحاضرين، وإنشاء بطاقات الاشتراك للطلاب لتوزيعها على المكاتب المعتمدة
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={isLoading}
            className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 border border-white/10 text-white text-xs font-bold flex items-center gap-2 transition-all"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            <span>تحديث البيانات</span>
          </button>

        </div>

        {/* Quick KPI Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
          <div className="bg-black/40 border border-white/5 rounded-2xl p-3 text-center">
            <span className="text-[11px] text-white/60">الأساتذة المسجلين</span>
            <p className="text-xl font-black text-amber-400 mt-0.5 tabular-nums">{instructors.length}</p>
          </div>
          <div className="bg-black/40 border border-white/5 rounded-2xl p-3 text-center">
            <span className="text-[11px] text-white/60">كروت الطلاب المولدة</span>
            <p className="text-xl font-black text-cyan-400 mt-0.5 tabular-nums">{studentCodes.length}</p>
          </div>
          <div className="bg-black/40 border border-white/5 rounded-2xl p-3 text-center">
            <span className="text-[11px] text-white/60">الكروت المفعلة</span>
            <p className="text-xl font-black text-emerald-400 mt-0.5 tabular-nums">
              {studentCodes.filter(c => c.used).length}
            </p>
          </div>
          <div className="bg-black/40 border border-white/5 rounded-2xl p-3 text-center">
            <span className="text-[11px] text-white/60">الكروت المتاحة بالمكاتب</span>
            <p className="text-xl font-black text-purple-400 mt-0.5 tabular-nums">
              {studentCodes.filter(c => !c.used).length}
            </p>
          </div>
        </div>
      </div>

      {/* Instructor Studio & Academy Global Controls: WhatsApp Order + Wallet & Teacher Share */}
      <div className="rounded-2xl bg-[#0A0F22] border border-white/10 p-4 sm:p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <Wallet size={18} />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-black text-white">
                إعدادات الأكاديمية (الواتساب والمحفظة وحصة الأساتذة)
              </h3>
              <p className="text-xs text-white/60">
                تحكم برقم واتساب طلب الكروت أونلاين، وإظهار/إخفاء المحفظة، وضبط الحصة التقديرية لكل أستاذ
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSavingSettings}
            onClick={handleToggleWalletVisibility}
            className={`h-10 px-4 rounded-xl font-black text-xs whitespace-nowrap flex items-center justify-center gap-2 border transition-all shrink-0 ${
              academySettings.showWalletTab
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-white/5 border-white/15 text-white/70 hover:bg-white/10'
            }`}
          >
            {academySettings.showWalletTab ? <Eye size={15} /> : <EyeOff size={15} />}
            <span>{academySettings.showWalletTab ? 'المحفظة ظاهرة للأساتذة' : 'المحفظة مخفية عن الأساتذة'}</span>
          </button>
        </div>

        {/* Global WhatsApp + Card Price + Default Share % */}
        <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
              <Phone size={12} />
              <span>رقم واتساب طلب الكود أونلاين</span>
            </label>
            <input
              type="text"
              value={academySettings.orderWhatsAppNumber || ''}
              onChange={e =>
                setAcademySettings(prev => ({
                  ...prev,
                  orderWhatsAppNumber: e.target.value,
                }))
              }
              placeholder="مثال: 07801234567"
              dir="ltr"
              className="w-full h-10 px-3 rounded-xl bg-black/40 border border-emerald-500/30 text-xs text-white font-mono focus:border-emerald-400 outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-white/70">سعر الكرت الافتراضي (د.ع)</label>
            <input
              type="number"
              min={0}
              step={500}
              value={academySettings.defaultCardPriceIqd}
              onChange={e =>
                setAcademySettings(prev => ({
                  ...prev,
                  defaultCardPriceIqd: Number(e.target.value) || 0,
                }))
              }
              dir="ltr"
              className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white font-mono tabular-nums focus:border-amber-400 outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-white/70">نسبة الأستاذ الافتراضية (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={academySettings.defaultTeacherSharePercent}
              onChange={e =>
                setAcademySettings(prev => ({
                  ...prev,
                  defaultTeacherSharePercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                }))
              }
              dir="ltr"
              className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white font-mono tabular-nums focus:border-amber-400 outline-none"
            />
          </div>
        </div>

        {/* Per-Instructor Estimated Share Override (حصة الأستاذ التقديرية المخصصة للمحفظة) */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="space-y-0.5">
            <h4 className="text-xs font-black text-amber-300">
              ضبط حصة الأستاذ التقديرية المخصصة (تظهر في محفظة الأستاذ)
            </h4>
            <p className="text-[11px] text-white/55">
              اختر أستاذاً لضبط مبلغ حصته التقديرية المباشرة (د.ع) أو نسبة مخصصة له، واترك المبلغ فارغاً للاعتماد على الحساب التلقائي من الكروت المفعّلة.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-white/70">اختر الأستاذ</label>
              <select
                value={walletOverrideTeacherId}
                onChange={e => setWalletOverrideTeacherId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:border-amber-400 outline-none"
              >
                <option value="">-- اختر أستاذاً لتخصيص حصته --</option>
                {instructors.map(inst => {
                  const ov = academySettings.teacherWalletOverrides?.[inst.id];
                  const tag =
                    ov?.estimatedShareIqd !== undefined
                      ? ` — ${ov.estimatedShareIqd.toLocaleString('en-US')} د.ع`
                      : ov?.sharePercent !== undefined
                      ? ` — ${ov.sharePercent}%`
                      : '';
                  return (
                    <option key={inst.id} value={inst.id}>
                      {inst.name} ({inst.subject}){tag}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-white/70">
                الحصة التقديرية للأستاذ (د.ع)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                disabled={!walletOverrideTeacherId}
                value={
                  walletOverrideTeacherId &&
                  academySettings.teacherWalletOverrides?.[walletOverrideTeacherId]?.estimatedShareIqd !== undefined
                    ? academySettings.teacherWalletOverrides[walletOverrideTeacherId].estimatedShareIqd
                    : ''
                }
                onChange={e => {
                  if (!walletOverrideTeacherId) return;
                  const raw = e.target.value;
                  setAcademySettings(prev => {
                    const currentMap = { ...(prev.teacherWalletOverrides || {}) };
                    const cur = { ...(currentMap[walletOverrideTeacherId] || {}) };
                    if (raw === '') {
                      delete cur.estimatedShareIqd;
                    } else {
                      cur.estimatedShareIqd = Math.max(0, Number(raw) || 0);
                    }
                    currentMap[walletOverrideTeacherId] = cur;
                    return { ...prev, teacherWalletOverrides: currentMap };
                  });
                }}
                placeholder="مثال: 250000 (اختياري)"
                dir="ltr"
                className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white font-mono tabular-nums focus:border-amber-400 outline-none disabled:opacity-40"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-white/70">
                نسبة مخصصة للأستاذ (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!walletOverrideTeacherId}
                value={
                  walletOverrideTeacherId &&
                  academySettings.teacherWalletOverrides?.[walletOverrideTeacherId]?.sharePercent !== undefined
                    ? academySettings.teacherWalletOverrides[walletOverrideTeacherId].sharePercent
                    : ''
                }
                onChange={e => {
                  if (!walletOverrideTeacherId) return;
                  const raw = e.target.value;
                  setAcademySettings(prev => {
                    const currentMap = { ...(prev.teacherWalletOverrides || {}) };
                    const cur = { ...(currentMap[walletOverrideTeacherId] || {}) };
                    if (raw === '') {
                      delete cur.sharePercent;
                    } else {
                      cur.sharePercent = Math.min(100, Math.max(0, Number(raw) || 0));
                    }
                    currentMap[walletOverrideTeacherId] = cur;
                    return { ...prev, teacherWalletOverrides: currentMap };
                  });
                }}
                placeholder={`الافتراضي: ${academySettings.defaultTeacherSharePercent}%`}
                dir="ltr"
                className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white font-mono tabular-nums focus:border-amber-400 outline-none disabled:opacity-40"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            disabled={isSavingSettings}
            onClick={handleSaveFinancialSettings}
            className="h-10 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-black flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <Settings size={14} />
            <span>{isSavingSettings ? 'جاري الحفظ...' : 'حفظ إعدادات الواتساب والمحفظة والحصص'}</span>
          </button>
        </div>
      </div>

      {/* Action Messages */}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <ShieldCheck size={16} />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 bg-black/40 p-1.5 rounded-2xl border border-white/10 overflow-x-auto no-scrollbar">
        {[
          { id: 'generate_teacher', label: '✨ توليد كود الأستاذ المحاضر', icon: GraduationCap },
          { id: 'generate_students', label: '🎟️ توليد كروت الطلاب للمكاتب', icon: QrCode },
          { id: 'instructors_list', label: '👨‍🏫 قائمة الأساتذة والدورات', icon: UserCheck },
          { id: 'students_codes', label: '📋 أرشيف كروت الاشتراك', icon: FileText },
        ].map(tab => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setSuccessMessage('');
                setErrorMessage('');
              }}
              className={`px-4 py-2.5 rounded-xl font-black text-xs whitespace-nowrap flex items-center gap-2 transition-all ${
                isActive
                  ? 'bg-amber-400 text-black shadow-lg scale-[1.02]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content for Tabs */}

      {/* Tab 1: Generate Teacher Master Key */}
      {activeTab === 'generate_teacher' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#0A0F22] border border-amber-500/20 rounded-3xl p-6 space-y-5"
        >
          <div className="space-y-1">
            <h3 className="text-base font-black text-white">تسجيل أستاذ محاضر وتوليد الكود الرئيسي</h3>
            <p className="text-xs text-white/60">
              هذا الكود يفتح للأستاذ لوحة التحكم لرفع الملازم وإطلاق تحديات الـ 60 ثانية والتواصل مع الطلاب
            </p>
          </div>

          <form onSubmit={handleCreateTeacher} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">اسم الأستاذ الكامل *</label>
              <input
                type="text"
                required
                value={teacherName}
                onChange={e => setTeacherName(e.target.value)}
                placeholder="اكتب اسم الأستاذ الكامل..."
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-white/30 focus:border-amber-400 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">المادة الدراسية *</label>
              <select
                value={teacherSubject}
                onChange={e => setTeacherSubject(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:border-amber-400 outline-none"
              >
                <option value="الرياضيات">الرياضيات</option>
                <option value="الفيزياء">الفيزياء</option>
                <option value="الكيمياء">الكيمياء</option>
                <option value="الأحياء">الأحياء</option>
                <option value="اللغة العربية">اللغة العربية</option>
                <option value="اللغة الإنكليزية">اللغة الإنكليزية</option>
                <option value="التربية الإسلامية">التربية الإسلامية</option>
                <option value="العلوم">العلوم</option>
                <option value="القراءة">القراءة</option>
                <option value="الاجتماعيات">الاجتماعيات</option>
                <option value="التاريخ">التاريخ</option>
                <option value="الجغرافية">الجغرافية</option>
                <option value="الاقتصاد">الاقتصاد</option>
                <option value="الحاسوب">الحاسوب</option>
                <option value="اللغة الفرنسية">اللغة الفرنسية</option>
                <option value="الإرشاد التربوي">الإرشاد التربوي</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">المرحلة الدراسية *</label>
              <select
                value={teacherGrade}
                onChange={e => setTeacherGrade(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:border-amber-400 outline-none"
              >
                <optgroup label="المرحلة الابتدائية" className="bg-[#0A0F22] text-amber-300">
                  <option value="الأول الابتدائي" className="text-white">الأول الابتدائي</option>
                  <option value="الثاني الابتدائي" className="text-white">الثاني الابتدائي</option>
                  <option value="الثالث الابتدائي" className="text-white">الثالث الابتدائي</option>
                  <option value="الرابع الابتدائي" className="text-white">الرابع الابتدائي</option>
                  <option value="الخامس الابتدائي" className="text-white">الخامس الابتدائي</option>
                  <option value="السادس الابتدائي" className="text-white">السادس الابتدائي</option>
                </optgroup>
                <optgroup label="المرحلة المتوسطة" className="bg-[#0A0F22] text-cyan-300">
                  <option value="الأول المتوسط" className="text-white">الأول المتوسط</option>
                  <option value="الثاني المتوسط" className="text-white">الثاني المتوسط</option>
                  <option value="الثالث المتوسط" className="text-white">الثالث المتوسط</option>
                </optgroup>
                <optgroup label="المرحلة الإعدادية" className="bg-[#0A0F22] text-emerald-300">
                  <option value="الرابع العلمي" className="text-white">الرابع العلمي</option>
                  <option value="الرابع الأدبي" className="text-white">الرابع الأدبي</option>
                  <option value="الخامس العلمي" className="text-white">الخامس العلمي</option>
                  <option value="الخامس الأدبي" className="text-white">الخامس الأدبي</option>
                  <option value="السادس العلمي" className="text-white">السادس العلمي</option>
                  <option value="السادس الأدبي" className="text-white">السادس الأدبي</option>
                </optgroup>
                <optgroup label="عام" className="bg-[#0A0F22] text-purple-300">
                  <option value="كافة المراحل" className="text-white">كافة المراحل</option>
                </optgroup>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">كود الأستاذ المخصص (اختياري)</label>
              <input
                type="text"
                value={teacherCode}
                onChange={e => setTeacherCode(sanitizeLatinCode(e.target.value))}
                placeholder="مثال: PROF-BIO-01 (اتركه فارغاً للتوليد التلقائي)"
                dir="ltr"
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-white/30 focus:border-amber-400 outline-none font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">رقم هاتف الأستاذ (للتواصل)</label>
              <input
                type="text"
                value={teacherPhone}
                onChange={e => setTeacherPhone(e.target.value)}
                placeholder="0780xxxxxxx"
                dir="ltr"
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-white/30 focus:border-amber-400 outline-none"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-white/80">نبذة عن الدورة / المنهج</label>
              <input
                type="text"
                value={teacherBio}
                onChange={e => setTeacherBio(e.target.value)}
                placeholder="شرح كامل للمنهج الوزاري مع حلول الوزاريات وتحديات الـ 60 ثانية"
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-white/30 focus:border-amber-400 outline-none"
              />
            </div>

            <div className="md:col-span-2 pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black text-sm shadow-lg flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition-all"
              >
                <Sparkles size={16} />
                <span>توليد وتفعيل كود الأستاذ فوراً</span>
              </button>
            </div>

          </form>
        </motion.div>
      )}

      {/* Tab 2: Batch Generate Student Scratch Cards for Bookstores */}
      {activeTab === 'generate_students' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#0A0F22] border border-cyan-500/20 rounded-3xl p-6 space-y-5"
        >
          <div className="space-y-1">
            <h3 className="text-base font-black text-white">توليد كروت اشتراك الطلاب للمكاتب بالمدينة</h3>
            <p className="text-xs text-white/60">
              توليد دفعة من الأكواد وتصديرها كبطاقات جاهزة للطباعة والتوزيع على مكاتب واستنساخ المحافظة
            </p>
          </div>

          <form onSubmit={handleGenerateStudentBatch} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">اختر الأستاذ / الدورة المربوطة بالكود *</label>
              <select
                required
                value={selectedInstructorId}
                onChange={e => {
                  const val = e.target.value;
                  setSelectedInstructorId(val);
                  setBatchScopeType('course');
                  setBatchScopeId('');
                  if (val === 'ALL') {
                    setBatchPrefix('ACAD-ALL');
                  } else {
                    const inst = instructors.find(i => i.id === val);
                    if (inst) {
                      setBatchPrefix(`ACAD-${toEnglishSubjectCode(inst.subject)}`);
                    }
                  }
                }}
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:border-cyan-400 outline-none"
              >
                <option value="">-- اختر الأستاذ أو الباقة --</option>
                <option value="ALL">الباقة الشاملة — تفتح جميع دورات الأكاديمية</option>
                {instructors.map(inst => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name} ({inst.subject} - {inst.grade})
                  </option>
                ))}
              </select>
            </div>

            {/* Hierarchical Scope Selector: Full Course vs Specific Chapter vs Specific Lecture */}
            {selectedInstructorId && selectedInstructorId !== 'ALL' && (
              <div className="md:col-span-2 p-4 rounded-2xl bg-black/35 border border-cyan-500/25 space-y-3">
                <div className="space-y-0.5">
                  <label className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                    <Layers size={14} />
                    <span>نطاق الكود (ماذا يفتح هذا الكود للطالب؟)</span>
                  </label>
                  <p className="text-[11px] text-white/55">
                    يمكنك توليد الكروت لفتح الدورة الكاملة، أو فصل محدد فقط، أو محاضرة محددة من محاضرات هذا الأستاذ.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'course' as const, label: 'الدورة الكاملة', desc: 'كل الفصول والمحاضرات' },
                    {
                      id: 'chapter' as const,
                      label: `فصل محدد (${selectedInstructorChapters.length})`,
                      desc: 'يفتح محاضرات فصل واحد فقط',
                    },
                    {
                      id: 'lecture' as const,
                      label: `محاضرة محددة (${selectedInstructorLectures.length})`,
                      desc: 'يفتح درساً واحداً بعينه',
                    },
                  ].map(opt => {
                    const active = batchScopeType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setBatchScopeType(opt.id);
                          setBatchScopeId('');
                        }}
                        className={`p-3 rounded-xl border text-right transition-all ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400 text-white'
                            : 'bg-black/30 border-white/10 text-white/65 hover:border-white/25'
                        }`}
                      >
                        <p className="text-xs font-black">{opt.label}</p>
                        <p className="text-[10px] opacity-70 mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>

                {batchScopeType === 'chapter' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-white/80">اختر الفصل المستهدف *</label>
                    {selectedInstructorChapters.length === 0 ? (
                      <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl p-2.5">
                        لم يضف الأستاذ فصولاً بعد في دورته؛ يمكنك التوليد بنطاق «الدورة الكاملة» الآن.
                      </p>
                    ) : (
                      <select
                        required
                        value={batchScopeId}
                        onChange={e => setBatchScopeId(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl bg-black/50 border border-cyan-400/40 text-xs text-white focus:border-cyan-400 outline-none"
                      >
                        <option value="">-- اختر الفصل --</option>
                        {selectedInstructorChapters.map((ch, idx) => (
                          <option key={ch.id} value={ch.id}>
                            {idx + 1}. {ch.title} ({(ch.lectures || []).length} محاضرات)
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {batchScopeType === 'lecture' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-white/80">اختر المحاضرة المستهدفة *</label>
                    {selectedInstructorLectures.length === 0 ? (
                      <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl p-2.5">
                        لم يرفع الأستاذ محاضرات بعد؛ يمكنك التوليد بنطاق «الدورة الكاملة» الآن.
                      </p>
                    ) : (
                      <select
                        required
                        value={batchScopeId}
                        onChange={e => setBatchScopeId(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl bg-black/50 border border-cyan-400/40 text-xs text-white focus:border-cyan-400 outline-none"
                      >
                        <option value="">-- اختر المحاضرة --</option>
                        {selectedInstructorLectures.map(item => (
                          <option key={item.lectureId} value={item.lectureId}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Distribution Channel for Absolute Transparency with Instructor */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">قناة التوزيع (تظهر بشفافية في سجل الأستاذ) *</label>
              <select
                value={batchChannel}
                onChange={e => {
                  const next = e.target.value as AcademyDistributionChannel;
                  setBatchChannel(next);
                  if (next === 'online_whatsapp') {
                    setBatchBookstore('مبيعات أونلاين (واتساب)');
                  } else if (next === 'grant') {
                    setBatchBookstore('منحة / كود مجاني');
                  } else if (
                    batchBookstore === 'مبيعات أونلاين (واتساب)' ||
                    batchBookstore === 'منحة / كود مجاني'
                  ) {
                    setBatchBookstore('');
                  }
                }}
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:border-cyan-400 outline-none"
              >
                <option value="bookstore">مكتبة معتمدة / نقطة بيع محلية</option>
                <option value="online_whatsapp">مبيعات أونلاين (واتساب / تحويل إلكتروني)</option>
                <option value="grant">منحة / كود مجاني (لا يُحتسب كمبيع)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">
                {batchChannel === 'bookstore'
                  ? 'اسم المكتبة المعتمدة / نقطة البيع *'
                  : 'وصف المصدر / الملاحظة (يظهر للأستاذ)'}
              </label>
              <input
                type="text"
                required={batchChannel === 'bookstore'}
                value={batchBookstore}
                onChange={e => setBatchBookstore(e.target.value)}
                placeholder={
                  batchChannel === 'online_whatsapp'
                    ? 'مبيعات أونلاين (واتساب)'
                    : batchChannel === 'grant'
                    ? 'منحة طلابية / كود تجريبي'
                    : 'اكتب اسم المكتبة أو نقطة البيع...'
                }
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-white/30 focus:border-cyan-400 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">عدد الكروت المطلوبة للطباعة *</label>
              <select
                value={batchCount}
                onChange={e => setBatchCount(Number(e.target.value))}
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:border-cyan-400 outline-none"
              >
                <option value={1}>1 كرت (طلب أونلاين فردي)</option>
                <option value={5}>5 كروت</option>
                <option value={10}>10 كروت</option>
                <option value={25}>25 كرت (شيت 1)</option>
                <option value={50}>50 كرت (شيت 2)</option>
                <option value={100}>100 كرت (دفعة مكتبة كاملة)</option>
                <option value={200}>200 كرت</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/80">بادئة كود الكرت (أحرف إنجليزية فقط)</label>
              <input
                type="text"
                value={batchPrefix}
                onChange={e => setBatchPrefix(sanitizeLatinCode(e.target.value))}
                placeholder="مثال: ACAD-BIO أو ACAD-MATH"
                dir="ltr"
                className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-white/30 focus:border-cyan-400 outline-none font-mono"
              />
            </div>

            <div className="md:col-span-2 pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-black text-sm shadow-lg flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition-all"
              >
                <QrCode size={16} />
                <span>توليد الكروت وتوثيق الدفعة في سجل الأستاذ</span>
              </button>
            </div>

          </form>
        </motion.div>
      )}

      {/* Tab 3: Instructors List Table */}
      {activeTab === 'instructors_list' && (
        <div className="bg-[#0A0F22] border border-white/10 rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white">قائمة الأساتذة المحاضرين وكود كل أستاذ</h3>
            <span className="text-xs text-white/60">العدد: {instructors.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-black/50 text-white/60 border-b border-white/10">
                <tr>
                  <th className="p-3">اسم الأستاذ</th>
                  <th className="p-3">المادة</th>
                  <th className="p-3">المرحلة</th>
                  <th className="p-3">كود الأستاذ (Master Key)</th>
                  <th className="p-3">رقم الهاتف</th>
                  <th className="p-3 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {instructors.map((t) => (
                  <tr key={t.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-3 font-bold text-white flex items-center gap-2">
                      <GraduationCap size={15} className="text-amber-400" />
                      <span>{t.name}</span>
                    </td>
                    <td className="p-3 text-amber-300 font-bold">{t.subject}</td>
                    <td className="p-3 text-white/70">{t.grade}</td>
                    <td className="p-3">
                      <button
                        onClick={() => handleCopy(t.code || t.id, t.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-amber-400 font-mono font-bold border border-white/10"
                      >
                        {copiedId === t.id ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        <span>{t.code || t.id}</span>
                      </button>
                    </td>
                    <td className="p-3 text-white/60 font-mono" dir="ltr">{t.phone || '-'}</td>
                    <td className="p-3 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={printingInstructorId === t.id}
                          onClick={() => handlePrintInstructorSettlement(t)}
                          className="h-8 px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                          title="طباعة كشف الشفافية والتسوية المالية للأستاذ"
                        >
                          <Printer size={13} />
                          <span>{printingInstructorId === t.id ? 'جاري...' : 'كشف التسوية'}</span>
                        </button>
                        <button
                          onClick={() => handleDeleteTeacher(t.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors"
                          title="حذف الأستاذ"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Student Scratch Cards Directory */}
      {activeTab === 'students_codes' && (
        <div className="bg-[#0A0F22] border border-white/10 rounded-3xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-white">أرشيف كروت واشتراكات الطلاب المولدة</h3>
              <p className="text-[11px] text-white/55">
                الأكواد المفعّلة محمية ضد الحذف الصامت لضمان الشفافية المطلقة مع الأساتذة
              </p>
            </div>
            
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="ابحث بالكود أو الأستاذ أو الدفعة..."
                className="w-full h-9 pr-9 pl-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-white/30 focus:border-amber-400 outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-right text-xs">
              <thead className="bg-black/50 text-white/60 border-b border-white/10 sticky top-0">
                <tr>
                  <th className="p-3">كود الكرت</th>
                  <th className="p-3">الأستاذ والنطاق</th>
                  <th className="p-3">القناة / المصدر</th>
                  <th className="p-3">الحالة / الطالب</th>
                  <th className="p-3">تاريخ التوليد</th>
                  <th className="p-3 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {studentCodes
                  .filter(c => {
                    if (!searchQuery) return true;
                    const q = searchQuery.toLowerCase();
                    const b = codeBindings[c.code];
                    return (
                      c.code.toLowerCase().includes(q) ||
                      (b?.instructorName || '').toLowerCase().includes(q) ||
                      (b?.batchId || '').toLowerCase().includes(q) ||
                      (b?.bookstore || '').toLowerCase().includes(q) ||
                      (b?.scopeTitle || '').toLowerCase().includes(q) ||
                      (b?.redeemedByStudentName || '').toLowerCase().includes(q)
                    );
                  })
                  .slice(0, 120)
                  .map((sc) => {
                    const bind = codeBindings[sc.code];
                    return (
                    <tr key={sc.id} className="hover:bg-white/5 transition-colors">
                      <td className="p-3 font-mono font-bold text-white" dir="ltr">
                        <div className="flex items-center gap-2">
                          <span>{sc.code}</span>
                          <button
                            onClick={() => handleCopy(sc.code, sc.id)}
                            className="text-white/40 hover:text-white"
                          >
                            {copiedId === sc.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                          </button>
                        </div>
                        {bind?.batchId && (
                          <span className="block text-[10px] text-white/40 font-normal">{bind.batchId}</span>
                        )}
                      </td>
                      <td className="p-3 text-white/80">
                        {bind ? (
                          bind.instructorId === 'ALL' ? (
                            <span className="text-cyan-300 font-bold">الباقة الشاملة</span>
                          ) : (
                            <div className="space-y-0.5">
                              <span className="font-bold text-white block">
                                {bind.instructorName || 'دورة محددة'}
                                {bind.subject ? <span className="text-white/50 font-normal"> · {bind.subject}</span> : null}
                              </span>
                              <span className="text-[10px] text-cyan-300 font-bold">
                                {bind.scopeTitle || 'الدورة الكاملة'}
                              </span>
                            </div>
                          )
                        ) : (
                          <span className="text-white/40">عام</span>
                        )}
                      </td>
                      <td className="p-3 text-white/70">
                        <div className="space-y-0.5">
                          <span className="block font-bold text-white/85">{bind?.bookstore || '-'}</span>
                          {bind?.channel && (
                            <span
                              className={`text-[10px] font-bold ${
                                bind.channel === 'online_whatsapp'
                                  ? 'text-emerald-300'
                                  : bind.channel === 'grant'
                                  ? 'text-purple-300'
                                  : 'text-amber-300'
                              }`}
                            >
                              {getChannelLabel(bind.channel)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        {sc.used ? (
                          <div className="space-y-0.5">
                            <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 px-2 py-0.5 rounded-full text-[10px] font-bold inline-block">
                              مفعّل
                            </span>
                            {bind?.redeemedByStudentName && (
                              <span className="block text-[10px] text-white/75 font-bold">
                                {bind.redeemedByStudentName}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="bg-amber-500/20 text-amber-400 border border-amber-400/30 px-2 py-0.5 rounded-full text-[10px] font-bold">
                            متاح
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-white/40">
                        {sc.createdAt ? new Date(sc.createdAt).toLocaleDateString('ar-IQ') : '-'}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleDeleteCode(sc.id, sc.used)}
                          disabled={sc.used}
                          title={sc.used ? 'لا يمكن حذف كود مفعّل حفاظاً على الشفافية' : 'إلغاء الكود غير المستخدم (يُسجّل كملغى للأستاذ)'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            sc.used
                              ? 'bg-white/5 text-white/20 cursor-not-allowed'
                              : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Scratch Cards Sheet Modal */}
      <AnimatePresence>
        {showPrintModal && generatedBatchForPrint && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md select-none" dir="rtl">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#050914] border border-amber-500/30 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            >
              {/* Modal Header (Responsive for mobile & desktop) */}
              <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-black/40">
                <div className="flex items-start justify-between gap-2 w-full sm:w-auto">
                  <div className="space-y-0.5 text-right">
                    <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                      <Printer size={17} className="text-amber-400 shrink-0" />
                      <span>شيت طباعة كروت الاشتراك ({generatedBatchForPrint.bookstore})</span>
                    </h3>
                    <p className="text-xs text-white/60">
                      {generatedBatchForPrint.instructorName} · {generatedBatchForPrint.subject}
                      {generatedBatchForPrint.grade ? ` (${generatedBatchForPrint.grade})` : ''} ·{' '}
                      <span className="text-cyan-300 font-bold">{generatedBatchForPrint.scopeTitle}</span>
                      {generatedBatchForPrint.batchId ? (
                        <span className="font-mono text-white/45"> · {generatedBatchForPrint.batchId}</span>
                      ) : null}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowPrintModal(false)}
                    className="sm:hidden w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 shrink-0"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      const allCodesText = generatedBatchForPrint.codes.join('\n');
                      navigator.clipboard.writeText(allCodesText);
                      setSuccessMessage('تم نسخ جميع الأكواد إلى الحافظة بنجاح');
                    }}
                    className="flex-1 sm:flex-initial h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Copy size={13} />
                    <span>نسخ الأكواد</span>
                  </button>

                  <button
                    onClick={() => {
                      const printArea = document.getElementById('print-area-academy');
                      if (printArea) {
                        const html = `
                          <html dir="rtl">
                            <head>
                              <title>كروت اشتراك أكاديمية بيرق</title>
                              <style>
                                @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap');
                                body { font-family: 'Cairo', sans-serif; background: #080d1e; padding: 20px; color: white; }
                                .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; }
                                .card { border: 2px dashed #fbbf24; border-radius: 15px; padding: 15px; background: #0F172A; margin-bottom: 10px; break-inside: avoid; }
                                .code-box { background: #000; border: 1px solid #fbbf24; border-radius: 10px; padding: 10px; text-align: center; margin: 10px 0; direction: ltr; unicode-bidi: isolate; }
                                .code { color: #fbbf24; font-family: monospace; font-weight: bold; font-size: 15px; letter-spacing: 0.06em; }
                                @media print {
                                  body { padding: 0; }
                                  .grid { grid-template-columns: repeat(3, 1fr); }
                                }
                              </style>
                            </head>
                            <body>
                              <div class="grid">
                                ${Array.from(printArea.children).map(child => `
                                  <div class="card">
                                    ${child.innerHTML}
                                  </div>
                                `).join('')}
                              </div>
                            </body>
                          </html>
                        `;
                        printHTML(html);
                      }
                    }}
                    className="flex-1 sm:flex-initial h-9 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-black flex items-center justify-center gap-1.5 shadow-lg whitespace-nowrap"
                  >
                    <Printer size={14} />
                    <span>طباعة الشيت A4</span>
                  </button>

                  <button
                    onClick={() => setShowPrintModal(false)}
                    className="hidden sm:flex w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 items-center justify-center text-white/80 shrink-0"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Cards Grid Sheet (Printable Layout) */}
              <div id="print-area-academy" className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-[#080d1e]">
                {generatedBatchForPrint.codes.map((code, idx) => (
                  <div
                    key={idx}
                    className="relative bg-gradient-to-b from-[#0F172A] to-[#0B0F1E] border-2 border-dashed border-amber-400/40 rounded-2xl p-4 space-y-3 shadow-md"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <div className="flex items-center gap-1.5">
                        <GraduationCap size={16} className="text-amber-400" />
                        <span className="text-[11px] font-black text-white">أكاديمية بيرق الرقمية</span>
                      </div>
                      <span className="text-[9px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-bold font-mono">
                        {generatedBatchForPrint.batchId || '2026'}
                      </span>
                    </div>

                    {/* Course, Professor & Exact Scope */}
                    <div className="space-y-0.5 text-right">
                      <p className="text-xs font-black text-white">{generatedBatchForPrint.instructorName}</p>
                      <p className="text-[10px] text-amber-300 font-bold">
                        مادة {generatedBatchForPrint.subject}
                        {generatedBatchForPrint.grade ? ` · ${generatedBatchForPrint.grade}` : ''}
                      </p>
                      <p className="text-[10px] text-cyan-300 font-bold">
                        النطاق: {generatedBatchForPrint.scopeTitle}
                      </p>
                    </div>

                    {/* Scratch Card Secret Mask */}
                    <div className="code-box bg-black/60 border border-amber-400/30 rounded-xl p-2.5 text-center space-y-1">
                      <span className="text-[9px] text-white/40 block font-bold">كود الاشتراك السري (اكشط هنا)</span>
                      <span
                        dir="ltr"
                        className="code block text-sm font-black text-amber-400 font-mono tracking-wider select-all"
                      >
                        {code}
                      </span>
                    </div>

                    {/* Instructions */}
                    <div className="text-[8px] text-white/45 text-center leading-tight">
                      {generatedBatchForPrint.bookstore} · أدخل الكود داخل الدورة في بوابة بيرق
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
