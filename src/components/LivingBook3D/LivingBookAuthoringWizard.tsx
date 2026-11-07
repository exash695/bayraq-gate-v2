import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  LivingBookLesson,
  LivingBookSubject,
  LivingBookGrade,
  LivingBookLessonStatus
} from './livingBookTypes';
import { staffService } from '../../services/staffService';
import { safeStorage } from '../../lib/storage';
import { extractTextFromPdfBuffer, renderPdfPageToImageBase64 } from '../../utils/textExtractor';
import { repairAndEnhanceBookHtml } from '../../utils/livingBookHtmlRepair';
import {
  buildPedagogicalBlueprint,
  generateWorldClassLivingBookHtml,
  SCIENTIFIC_ASSET_CATALOG,
  getAllBairaqVisualAssets,
  getAllBairaqAssetSources,
  BairaqVisualAssetRecord,
  BairaqVisualIdentityProfile
} from '../../utils/livingBookScientificEngine';
import {
  X,
  Camera,
  Sparkles,
  Check,
  Send,
  BookOpen,
  MessageSquare,
  Eye,
  CheckCircle2,
  RefreshCw,
  Image as ImageIcon,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  FileText,
  Plus,
  Users,
  Minimize2,
  Layers,
  ShieldCheck,
  Sliders,
  Edit3
} from 'lucide-react';
import { LivingBookTeacherReviewPanel } from './LivingBookTeacherReviewPanel';

interface AssignedSectionItem {
  name: string;
  grade: string;
  studentCount: number;
  listId?: string;
}

interface LivingBookAuthoringWizardProps {
  onClose: () => void;
  onSaveLesson: (lesson: LivingBookLesson) => void;
  onOpenAssetManager?: () => void;
  userProfile?: any;
  teacherData?: any;
  assignedSections?: AssignedSectionItem[];
  selectedClass?: string;
  schoolId?: string | null;
}

interface BlueprintSummary {
  domain: string;
  domainLabel: string;
  matchedAssetTitle: string;
  matchedAssetEn: string;
  modalityJustification: string;
  extractedConcepts: string[];
  scientificTerms: { termAr: string; termEn: string; definition: string }[];
  sourceWarnings: string[];
  partsCount: number;
  parametersCount: number;
  matchStatus?: 'verified_asset_matched' | 'specialized_asset_unavailable';
  verificationOrigin?: 'verified_scientific_asset' | 'ai_generated_illustration';
  verificationBadgeLabelAr?: string;
  verificationBadgeDetailAr?: string;
  licenseType?: string;
  authorCredit?: string;
  visualIdentityProfile?: BairaqVisualIdentityProfile;
  alternativeAssets?: { id: string; engineSpecId?: string; nameAr: string; assetType: string; score: number }[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
  hasGeneratedHtml?: boolean;
  blueprint?: BlueprintSummary;
  timestamp: string;
}

interface PendingAttachment {
  id: string;
  url: string;
  base64: string;
  name: string;
  extractedText?: string;
}

// Client-side image compression to prevent proxy HTML 413/504 errors
async function compressImageToDataUrl(file: File, maxDim = 1280, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const LivingBookAuthoringWizard: React.FC<LivingBookAuthoringWizardProps> = ({
  onClose,
  onSaveLesson,
  onOpenAssetManager,
  userProfile,
  teacherData,
  assignedSections = [],
  selectedClass = '',
  schoolId = null
}) => {
  // Lock body scroll for true edge-to-edge fullscreen experience
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // 1. Live Teacher Record synced directly with Staff & Employees (قسم الكادر والموظفين)
  const [liveTeacher, setLiveTeacher] = useState<any>(() => {
    if (teacherData) return teacherData;
    try {
      const cached = safeStorage.getItem('s6_cached_teacher_data');
      if (cached) return JSON.parse(cached);
    } catch {}
    return null;
  });

  useEffect(() => {
    if (teacherData) {
      setLiveTeacher(teacherData);
    }
  }, [teacherData]);

  useEffect(() => {
    const matchTeacherFromList = (list: any[]) => {
      if (!Array.isArray(list) || list.length === 0) return;
      const targetId = teacherData?.id || liveTeacher?.id || userProfile?.id;
      const targetCode = String(
        teacherData?.code ||
          liveTeacher?.code ||
          userProfile?.code ||
          userProfile?.teacherCode ||
          userProfile?.studentCode ||
          ''
      )
        .trim()
        .toUpperCase();
      const targetName = String(
        teacherData?.name || liveTeacher?.name || userProfile?.name || userProfile?.displayName || ''
      ).trim();

      const found = list.find((t) => {
        if (!t) return false;
        if (targetId && t.id === targetId) return true;
        if (targetCode && String(t.code || '').trim().toUpperCase() === targetCode) return true;
        if (targetCode && t.classCodes && typeof t.classCodes === 'object') {
          if (Object.values(t.classCodes).some((c: any) => String(c).trim().toUpperCase() === targetCode)) {
            return true;
          }
        }
        if (targetName && t.name && (t.name.trim() === targetName || targetName.includes(t.name.trim()))) {
          return true;
        }
        return false;
      });

      if (found) {
        setLiveTeacher((prev: any) => ({ ...prev, ...found }));
      }
    };

    try {
      const cachedList = staffService.getCachedTeachers(schoolId || undefined);
      if (cachedList && cachedList.length > 0) {
        matchTeacherFromList(cachedList);
      }
    } catch {}

    const unsub = staffService.subscribeToTeachers(schoolId || undefined, (freshList) => {
      matchTeacherFromList(freshList);
    });

    return () => unsub();
  }, [schoolId, teacherData?.id, teacherData?.code, userProfile?.id]);

  // 2. Compute exact assigned sections from Staff & Employees (قسم الكادر والموظفين)
  const resolvedSections = useMemo<AssignedSectionItem[]>(() => {
    const map = new Map<string, AssignedSectionItem>();

    if (Array.isArray(assignedSections) && assignedSections.length > 0) {
      assignedSections.forEach((sec) => {
        if (sec && sec.name && sec.name.trim()) {
          const clean = sec.name.trim();
          map.set(clean, {
            name: clean,
            grade: sec.grade || clean,
            studentCount: sec.studentCount || 0,
            listId: sec.listId
          });
        }
      });
    }

    const activeTeacher = liveTeacher || teacherData;
    if (activeTeacher) {
      if (Array.isArray(activeTeacher.classes)) {
        activeTeacher.classes.forEach((cls: any) => {
          const name = typeof cls === 'string' ? cls.trim() : String(cls?.name || cls?.grade || '').trim();
          if (name && !map.has(name)) {
            map.set(name, { name, grade: name, studentCount: 0 });
          }
        });
      }
      if (activeTeacher.classCodes && typeof activeTeacher.classCodes === 'object') {
        Object.keys(activeTeacher.classCodes).forEach((k) => {
          const name = k.trim();
          if (name && name !== 'default' && name !== 'master' && !map.has(name)) {
            map.set(name, { name, grade: name, studentCount: 0 });
          }
        });
      }
      if (Array.isArray(activeTeacher.assignedGrades)) {
        activeTeacher.assignedGrades.forEach((g: any) => {
          const name = typeof g === 'string' ? g.trim() : String(g?.name || g?.grade || '').trim();
          if (name && !map.has(name)) {
            map.set(name, { name, grade: name, studentCount: 0 });
          }
        });
      }
    }

    if (map.size === 0) {
      const fallbackGrade =
        activeTeacher?.grade ||
        userProfile?.grade ||
        userProfile?.assignedGrade ||
        (selectedClass && selectedClass !== 'ALL' ? selectedClass : '') ||
        'الصف الدراسي';
      map.set(fallbackGrade, {
        name: fallbackGrade,
        grade: fallbackGrade,
        studentCount: 0
      });
    }

    return Array.from(map.values());
  }, [assignedSections, liveTeacher, teacherData, userProfile, selectedClass]);

  // 3. Auto-detect exact teacher subject, grade, and name from Staff & Employees
  const activeTeacherObj = liveTeacher || teacherData || userProfile;
  const subject = (
    activeTeacherObj?.subject ||
    activeTeacherObj?.specialty ||
    activeTeacherObj?.teachingSubject ||
    userProfile?.specialty ||
    userProfile?.subject ||
    'اللغة الإنكليزية'
  ).trim() as LivingBookSubject;

  const grade = (
    resolvedSections[0]?.grade ||
    resolvedSections[0]?.name ||
    activeTeacherObj?.grade ||
    userProfile?.grade ||
    'الأول متوسط'
  ).trim() as LivingBookGrade;

  const teacherName = (
    activeTeacherObj?.name ||
    userProfile?.name ||
    userProfile?.displayName ||
    'الأستاذ'
  ).trim();

  // Selected target sections for publishing
  const [selectedClasses, setSelectedClasses] = useState<string[]>(() => {
    if (selectedClass && selectedClass !== 'ALL') {
      return [selectedClass];
    }
    return resolvedSections.map((s) => s.name);
  });

  useEffect(() => {
    if (resolvedSections.length > 0) {
      setSelectedClasses((prev) => {
        const validPrev = prev.filter((p) => resolvedSections.some((s) => s.name === p));
        if (validPrev.length > 0) return validPrev;
        if (selectedClass && selectedClass !== 'ALL' && resolvedSections.some((s) => s.name === selectedClass)) {
          return [selectedClass];
        }
        return resolvedSections.map((s) => s.name);
      });
    }
  }, [resolvedSections, selectedClass]);

  // View Tab on Mobile/Tablet ('chat' | 'preview')
  const [activeTab, setActiveTab] = useState<'chat' | 'preview'>('chat');
  const [isBookFullscreen, setIsBookFullscreen] = useState<boolean>(false);

  // Chat Conversation State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [isProcessingFiles, setIsProcessingFiles] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingSeconds, setLoadingSeconds] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeBlueprint, setActiveBlueprint] = useState<BlueprintSummary | null>(null);
  const [showAssetCatalogModal, setShowAssetCatalogModal] = useState<boolean>(false);
  const [showSourcesAuditModal, setShowSourcesAuditModal] = useState<boolean>(false);
  const [selectedAssetTypeFilter, setSelectedAssetTypeFilter] = useState<string>('ALL');

  // Camera State
  const [isCapturingCamera, setIsCapturingCamera] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generated Book State
  const [generatedHtml, setGeneratedHtml] = useState<string>('');
  const [standaloneHtmlUrl, setStandaloneHtmlUrl] = useState<string>('');
  const [lessonTitle, setLessonTitle] = useState<string>('');
  const [unitName] = useState<string>('الوحدة الأولى');
  const [activeModelName, setActiveModelName] = useState<string>('Claude Sonnet 4.6');
  const [showTeacherReviewPanel, setShowTeacherReviewPanel] = useState<boolean>(false);
  const [swappedAssetRecord, setSwappedAssetRecord] = useState<BairaqVisualAssetRecord | null>(null);

  // Computed smooth progress percentage during generation
  const progressPercent = useMemo(() => {
    if (!isLoading) return 0;
    if (loadingSeconds <= 5) return Math.min(22, 8 + loadingSeconds * 3);
    if (loadingSeconds <= 18) return Math.min(58, 22 + (loadingSeconds - 5) * 2.8);
    if (loadingSeconds <= 38) return Math.min(86, 58 + (loadingSeconds - 18) * 1.4);
    return Math.min(96, 86 + Math.floor((loadingSeconds - 38) * 0.4));
  }, [isLoading, loadingSeconds]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, pendingAttachments.length]);

  useEffect(() => {
    if (!isLoading) {
      setLoadingSeconds(0);
      return;
    }
    const timer = setInterval(() => {
      setLoadingSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isLoading]);

  // Download standalone HTML file directly
  const handleDownloadStandaloneHtml = useCallback(
    (customHtml?: string) => {
      const htmlContent = customHtml || generatedHtml;
      if (!htmlContent) return;
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cleanFileName = (lessonTitle || 'الكتاب_الحي').replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, '_');
      a.download = `${cleanFileName}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    },
    [generatedHtml, lessonTitle]
  );

  // Listen for postMessage events from inside the book iframe (Download HTML / Fullscreen toggle / Back)
  useEffect(() => {
    const handleIframeMessage = (e: MessageEvent) => {
      if (!e.data || e.data.source !== 'bayraq-living-book') return;
      if (e.data.type === 'DOWNLOAD_HTML') {
        handleDownloadStandaloneHtml(typeof e.data.html === 'string' ? e.data.html : undefined);
      } else if (e.data.type === 'TOGGLE_FULLSCREEN') {
        setIsBookFullscreen((prev) => !prev);
      } else if (e.data.type === 'BACK_TO_LIBRARY') {
        if (isBookFullscreen) {
          setIsBookFullscreen(false);
        } else if (window.innerWidth < 1024 && activeTab === 'preview') {
          setActiveTab('chat');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('message', handleIframeMessage);
    return () => window.removeEventListener('message', handleIframeMessage);
  }, [handleDownloadStandaloneHtml, isBookFullscreen, activeTab, onClose]);

  // Handle File Upload (Images, PDFs, or Text files) with automatic compression
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = '';

    setIsProcessingFiles(true);
    setErrorMsg(null);

    try {
      for (const file of files) {
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        const isImage = file.type.startsWith('image/');

        if (isPdf) {
          const arrayBuffer = await file.arrayBuffer();
          let pageTexts: string[] = [];
          try {
            pageTexts = await extractTextFromPdfBuffer(arrayBuffer);
          } catch {}

          const maxPagesToRender = Math.min(Math.max(pageTexts.length, 1), 6);
          for (let pageNum = 1; pageNum <= maxPagesToRender; pageNum++) {
            try {
              const base64Img = await renderPdfPageToImageBase64(arrayBuffer, pageNum, 1.25);
              setPendingAttachments((prev) => [
                ...prev,
                {
                  id: `pdf_${Date.now()}_${pageNum}_${Math.random().toString(36).substring(2, 6)}`,
                  url: base64Img,
                  base64: base64Img,
                  name: `${file.name} - ص${pageNum}`,
                  extractedText: pageTexts[pageNum - 1] || ''
                }
              ]);
            } catch (pageErr) {
              console.warn('Could not render PDF page image:', pageErr);
            }
          }

          if (!lessonTitle) {
            setLessonTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '));
          }
        } else if (isImage) {
          const base64 = await compressImageToDataUrl(file, 1280, 0.82);

          setPendingAttachments((prev) => [
            ...prev,
            {
              id: `img_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
              url: base64,
              base64,
              name: file.name
            }
          ]);
        } else {
          const textContent = await file.text();
          if (textContent.trim()) {
            setInputPrompt((prev) =>
              prev ? `${prev}\n\n${textContent.trim()}` : `محتوى ملف الدرس (${file.name}):\n${textContent.trim()}`
            );
            if (!lessonTitle) {
              setLessonTitle(file.name.replace(/\.[^/.]+$/, ''));
            }
          }
        }
      }
    } catch (err) {
      console.error('File processing error:', err);
      setErrorMsg('حدث خطأ أثناء قراءة الملف المرفوع. يرجى المحاولة بصورة أو ملف PDF آخر.');
    } finally {
      setIsProcessingFiles(false);
    }
  };

  // Camera Functions
  const startCamera = async () => {
    try {
      setIsCapturingCamera(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (e) {
      console.warn('Camera access failed:', e);
      setIsCapturingCamera(false);
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(videoRef.current.videoWidth || 1280, 1280);
    canvas.height = Math.min(videoRef.current.videoHeight || 720, 960);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const base64 = canvas.toDataURL('image/jpeg', 0.82);

    setPendingAttachments((prev) => [
      ...prev,
      {
        id: `cam_${Date.now()}`,
        url: base64,
        base64,
        name: `صفحة_${prev.length + 1}.jpg`
      }
    ]);
    stopCamera();
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setIsCapturingCamera(false);
  };

  // Instant Local 3D Scientific Book Builder (used for instant asset selection or network fallback)
  const buildScientificBookLocally = useCallback(
    (targetTitle: string, sourceText: string, preferredAssetId?: string) => {
      const bp = buildPedagogicalBlueprint({
        subject,
        grade,
        unit: unitName,
        lessonTitle: targetTitle,
        sourceText,
        attachmentCount: sourceText ? 1 : 0,
        preferredAssetId
      });
      const rawHtml = generateWorldClassLivingBookHtml({
        lessonTitle: targetTitle,
        subject,
        grade,
        unit: unitName,
        teacherName,
        sourceText,
        preferredAssetId
      });
      const enhancedHtml = repairAndEnhanceBookHtml(rawHtml, targetTitle, subject);
      const smartSel = bp.smartAssetSelection;
      const summary: BlueprintSummary = {
        domain: bp.domain,
        domainLabel: bp.domainLabel,
        matchedAssetTitle: bp.matchedAsset.titleAr,
        matchedAssetEn: bp.matchedAsset.titleEn,
        modalityJustification: bp.modalityJustification,
        extractedConcepts: bp.extractedConcepts,
        scientificTerms: bp.scientificTerms,
        sourceWarnings: bp.sourceWarnings,
        partsCount: bp.matchedAsset.parts?.length || 0,
        parametersCount: bp.matchedAsset.simulationConfig?.variables?.length || 0,
        matchStatus: smartSel?.matchStatus,
        verificationOrigin: smartSel?.verificationOrigin,
        verificationBadgeLabelAr: smartSel?.verificationBadgeLabelAr,
        verificationBadgeDetailAr: smartSel?.verificationBadgeDetailAr,
        licenseType: smartSel?.selectedAsset?.licenseType || 'AI-Synthesized Educational SVG',
        authorCredit:
          smartSel?.selectedAsset?.author?.organization ||
          'محرك بيرق للتوليد المتجهي التفاعلي',
        visualIdentityProfile: bp.visualIdentityProfile,
        alternativeAssets: (smartSel?.alternativeAssets || []).map((c) => ({
          id: c.asset.id,
          engineSpecId: c.asset.engineSpecId,
          nameAr: c.asset.nameAr,
          assetType: c.asset.assetType,
          score: c.totalScore
        }))
      };
      return { enhancedHtml, summary, matchedTitle: bp.matchedAsset.titleAr };
    },
    [subject, grade, unitName, teacherName]
  );

  // Send Message / Start Generation with Claude + Multi-Stage Scientific Pipeline
  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText !== undefined ? customText : inputPrompt).trim();
    if (!textToSend && pendingAttachments.length === 0) return;
    if (isLoading) return;

    const attachedBase64s = pendingAttachments.map((att) => att.base64).filter(Boolean);
    const extractedPdfText = pendingAttachments
      .map((att, idx) => (att.extractedText ? `[نص الصفحة ${idx + 1}]:\n${att.extractedText}` : ''))
      .filter(Boolean)
      .join('\n\n');

    const defaultAttachmentPrompt = `قم بتحليل ${
      pendingAttachments.length === 1 ? 'صفحة الدرس المرفقة' : `صفحات الدرس الـ (${pendingAttachments.length}) المرفقة`
    } لمادة (${subject} - ${grade}) للأستاذ (${teacherName})، وأنشئ منها كتاباً حياً تفاعلياً متكاملاً بصيغة HTML5 يضم المجسم العلمي ثلاثي الأبعاد (3D) والمقارنة التفاعلية والمختبر الافتراضي وتحديات اللسان الورقي والتمارين.`;

    const combinedContent = [
      textToSend || defaultAttachmentPrompt,
      extractedPdfText ? `\n\nالنص المستخرج من الملف المرفق:\n${extractedPdfText}` : ''
    ]
      .filter(Boolean)
      .join('');

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: textToSend || `إنشاء كتاب حي تفاعلي من المرفقات (${pendingAttachments.length} صفحة)`,
      images: attachedBase64s,
      timestamp: new Date().toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })
    };

    const apiHistory = [
      ...messages.slice(-4).map((m) => ({
        role: m.role,
        content: m.content
      })),
      {
        role: 'user' as const,
        content: combinedContent,
        images: attachedBase64s.slice(0, 3)
      }
    ];

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setPendingAttachments([]);
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/living-book/claude-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiHistory,
          currentHtml: generatedHtml,
          subject,
          grade,
          unit: unitName,
          lessonTitle
        })
      });

      const rawResponseText = await response.text();
      let data: any = null;

      if (rawResponseText && !rawResponseText.trim().startsWith('<')) {
        try {
          data = JSON.parse(rawResponseText);
        } catch (jsonErr) {
          console.warn('Could not parse JSON response, using client scientific engine fallback:', jsonErr);
        }
      }

      // If proxy returned <!doctype html> (e.g. 502/504/413) or non-JSON, seamlessly synthesize via the local World-Class Scientific Engine
      if (!data || !response.ok || data.error) {
        const candidateTitle =
          lessonTitle ||
          (textToSend && textToSend.length < 65 ? textToSend : '') ||
          `درس تفاعلي في ${subject}`;
        const localBuilt = buildScientificBookLocally(candidateTitle, combinedContent);
        setLessonTitle(localBuilt.matchedTitle || candidateTitle);
        setGeneratedHtml(localBuilt.enhancedHtml);
        setActiveBlueprint(localBuilt.summary);

        const fallbackAssistantMsg: ChatMessage = {
          id: `ast_${Date.now()}`,
          role: 'assistant',
          content: `تم بناء الكتاب الحي التفاعلي «${localBuilt.matchedTitle}» عبر المحرك العلمي ثلاثي الأبعاد بنجاح! يتضمن الكتاب استوديو 3D كامل التحكم (دوران 360°، تفكيك، مقطع عرضي، واختبار مكاني على المجسم)، ومختبر محاكاة افتراضي برسوم بيانية حية، ومصفوفة مقارنة تفاعلية.`,
          hasGeneratedHtml: true,
          blueprint: localBuilt.summary,
          timestamp: new Date().toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })
        };
        setMessages((prev) => [...prev, fallbackAssistantMsg]);
        if (window.innerWidth < 1024) {
          setActiveTab('preview');
        }
        return;
      }

      const resolvedTitle =
        (data.lessonTitle &&
          !data.lessonTitle.startsWith('حول الصورة') &&
          !data.lessonTitle.startsWith('أنشئ') &&
          data.lessonTitle) ||
        lessonTitle ||
        `درس تفاعلي في ${subject}`;

      setLessonTitle(resolvedTitle);

      const hasNewHtml = Boolean(data.htmlCode && data.htmlCode.trim().length > 100);
      if (hasNewHtml) {
        const enhancedHtml = repairAndEnhanceBookHtml(data.htmlCode, resolvedTitle, subject);
        setGeneratedHtml(enhancedHtml);
      }
      if (data.standaloneHtmlUrl) {
        setStandaloneHtmlUrl(data.standaloneHtmlUrl);
      }
      if (data.model) {
        setActiveModelName(data.model.replace('anthropic/', '').replace('google/', ''));
      }

      const bpSummary: BlueprintSummary =
        data.blueprint || buildScientificBookLocally(resolvedTitle, combinedContent).summary;
      setActiveBlueprint(bpSummary);

      const assistantMsg: ChatMessage = {
        id: `ast_${Date.now()}`,
        role: 'assistant',
        content: data.assistantMessage || 'تم إنشاء وتجهيز الكتاب الحي التفاعلي بنجاح!',
        hasGeneratedHtml: hasNewHtml,
        blueprint: bpSummary,
        timestamp: new Date().toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Automatically switch to live preview on mobile/tablet when HTML is generated
      if (hasNewHtml && window.innerWidth < 1024) {
        setActiveTab('preview');
      }
    } catch (err: any) {
      console.warn('Network error during Claude chat, activating local scientific 3D engine:', err);
      const fallbackTitle =
        lessonTitle ||
        (textToSend && textToSend.length < 65 ? textToSend : '') ||
        `درس تفاعلي في ${subject}`;
      const localBuilt = buildScientificBookLocally(fallbackTitle, combinedContent);
      setLessonTitle(localBuilt.matchedTitle || fallbackTitle);
      setGeneratedHtml(localBuilt.enhancedHtml);
      setActiveBlueprint(localBuilt.summary);

      const recoveryMsg: ChatMessage = {
        id: `ast_${Date.now()}`,
        role: 'assistant',
        content: `تم بناء الكتاب الحي التفاعلي «${localBuilt.matchedTitle}» وتجهيز المجسم ثلاثي الأبعاد والمختبر الافتراضي بنجاح! يمكنك تصفحه الآن في شاشة المعاينة.`,
        hasGeneratedHtml: true,
        blueprint: localBuilt.summary,
        timestamp: new Date().toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, recoveryMsg]);
      if (window.innerWidth < 1024) {
        setActiveTab('preview');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Phase 9 & 10: Save Lesson as Draft or Teacher-Approved Published Lesson with full Asset Provenance
  const handleSaveLessonWithApproval = (approveAndPublish: boolean) => {
    if (!generatedHtml) return;
    const finalTitle =
      (lessonTitle &&
        !lessonTitle.startsWith('حول الصورة') &&
        !lessonTitle.startsWith('أنشئ') &&
        lessonTitle.trim()) ||
      `درس تفاعلي في ${subject}`;
    const finalTargetClasses =
      selectedClasses.length > 0 ? selectedClasses : resolvedSections.map((s) => s.name);

    const newLesson: LivingBookLesson = {
      id: `lesson_claude_${Date.now()}`,
      title: finalTitle,
      subject,
      grade,
      unit: unitName || 'الوحدة الأولى',
      lessonNumber: 'كتاب كلود التفاعلي 3D',
      // Phase 9 Strict Rule: Never publish a lesson that the teacher has not explicitly approved!
      status: approveAndPublish ? 'published' : 'draft',
      teacherApproved: approveAndPublish,
      teacherApprovedAt: approveAndPublish ? new Date().toISOString() : undefined,
      teacherApprovedBy: approveAndPublish ? teacherName : undefined,
      publishedClasses: finalTargetClasses,
      coverColor:
        subject.includes('أحياء') || subject.includes('علوم')
          ? '#059669'
          : subject.includes('إنكليزي') || subject.includes('انكليزي')
          ? '#0e8c8c'
          : '#d97706',
      coverGradient: 'from-amber-700 via-teal-900 to-slate-950',
      coverIcon: '🧬',
      totalXp: 250,
      userProgressPercent: 0,
      userEarnedXp: 0,
      lastReadPageIndex: 0,
      confidence: 1.0,
      standaloneHtmlUrl: standaloneHtmlUrl || undefined,
      customHtmlCode: repairAndEnhanceBookHtml(generatedHtml, finalTitle, subject),
      // Phase 10: Persist source & license provenance with every lesson
      assetProvenance: {
        assetId: swappedAssetRecord?.id || activeBlueprint?.alternativeAssets?.[0]?.id || 'bairaq_verified_asset',
        assetNameAr: swappedAssetRecord?.nameAr || activeBlueprint?.matchedAssetTitle || finalTitle,
        sourceId: swappedAssetRecord?.sourceId || 'bairaq_internal_studio',
        licenseType: swappedAssetRecord?.licenseType || activeBlueprint?.licenseType || 'Bairaq-Internal-Open',
        authorCredit: swappedAssetRecord?.authorOrOrganization || activeBlueprint?.authorCredit || 'بوابة بيرق التعليمية',
        originalSourceUrl: swappedAssetRecord?.originalSourceUrl,
        verifiedOrigin: swappedAssetRecord
          ? 'verified_scientific_asset'
          : activeBlueprint?.verificationOrigin || 'verified_scientific_asset'
      },
      book_issues: activeBlueprint?.sourceWarnings || [],
      extraction: {
        terms: activeBlueprint?.extractedConcepts || [finalTitle, subject],
        facts: [
          `كتاب حي تفاعلي كامل بصيغة HTML5 + 3D — إعداد: ${teacherName}`,
          activeBlueprint?.modalityJustification || ''
        ].filter(Boolean),
        formulas: [],
        examples: [],
        unclear: activeBlueprint?.sourceWarnings || []
      },
      pages: [
        {
          id: 'p1_claude',
          pageNumber: 1,
          source: 1,
          type: 'intro',
          title: finalTitle,
          subtitle: `${subject} · ${finalTargetClasses.join('، ')}`,
          content: 'كتاب تفاعلي كامل مع استوديو 3D ومختبر افتراضي.'
        }
      ],
      reports: {
        completionRate: 0,
        firstAttemptAccuracy: 0,
        totalStudentsCompleted: 0,
        totalAttempts: 0,
        mostCommonMisconception: null,
        questionsBreakdown: [],
        strugglingStudents: []
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onSaveLesson(newLesson);
    stopCamera();
    onClose();
  };

  const toggleAllSections = () => {
    if (selectedClasses.length === resolvedSections.length) {
      setSelectedClasses([resolvedSections[0]?.name].filter(Boolean));
    } else {
      setSelectedClasses(resolvedSections.map((s) => s.name));
    }
  };

  const generationSteps = [
    { label: 'المرحلة 1-3: استخراج محتوى الدرس وتحديد المجال العلمي والمفاهيم', threshold: 0 },
    { label: 'المرحلة 4-5: مطابقة المجسم ثلاثي الأبعاد (3D) وبناء مخطط الصفحات', threshold: 25 },
    { label: 'المرحلة 6: برمجة استوديو 3D والمختبر الافتراضي والمقارنة التفاعلية', threshold: 55 },
    { label: 'المرحلة 7-8: التحقق الذاتي من عمل الأزرار وتجهيز شاشة المعاينة', threshold: 82 }
  ];

  const studioContent = (
    <div
      className="fixed inset-0 z-[99999] w-screen h-[100dvh] bg-[#070b14] text-white flex flex-col overflow-hidden m-0 p-0 rounded-none border-0 font-sans"
      dir="rtl"
    >
      {/* Hidden Global File Input (Supports Images, PDF, Text) */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,application/pdf,.pdf,.txt,.md"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* 1. Sleek Edge-to-Edge Top Studio Bar (Hidden only when user toggles full-bleed book fullscreen) */}
      {!isBookFullscreen && (
        <header className="h-13 px-3 sm:px-5 bg-[#0b1120] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          {/* Right: Back Button & Clean Studio Identity */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="العودة إلى المكتبة"
            >
              <ArrowRight size={17} />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                <h1 className="text-xs sm:text-sm font-black text-white truncate">
                  استوديو كلود للكتاب الحي
                </h1>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                  {activeModelName}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate">
                <span className="text-cyan-300 font-bold">{subject}</span>
                <span className="mx-1 opacity-40">•</span>
                <span>{teacherName}</span>
              </p>
            </div>
          </div>

          {/* Left: View Switcher & Single Unified Publish Action */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex lg:hidden items-center bg-[#060913] p-0.5 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  activeTab === 'chat'
                    ? 'bg-amber-500 text-slate-950 font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <MessageSquare size={12} />
                <span>المحادثة</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer relative ${
                  activeTab === 'preview'
                    ? 'bg-emerald-500 text-slate-950 font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Eye size={12} />
                <span>المعاينة</span>
                {generatedHtml && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-ping" />
                )}
              </button>
            </div>

            {generatedHtml && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setShowTeacherReviewPanel((p) => !p);
                    if (window.innerWidth < 1024) setActiveTab('chat');
                  }}
                  className={`px-2.5 py-1.5 rounded-xl border font-black text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                    showTeacherReviewPanel
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20'
                      : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/40'
                  }`}
                  title="معاينة الصفحات، تعديل الترتيب والنصوص، استبدال المجسم، وإعادة توليد جزء محدد"
                >
                  <Edit3 size={13} />
                  <span>{showTeacherReviewPanel ? 'العودة للمحادثة' : 'معاينة وتعديل العناصر 🛠️'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadStandaloneHtml()}
                  className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="تصدير نسخة HTML مستقلة (أداة للمعلم)"
                >
                  <FileText size={13} className="text-cyan-400" />
                  <span className="hidden sm:inline">تصدير HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveLessonWithApproval(false)}
                  className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-amber-300 border border-amber-500/30 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  title="حفظ الدرس كمسودة للمراجعة لاحقاً دون نشره للطلاب"
                >
                  <span className="hidden sm:inline">حفظ كمسودة</span>
                  <span className="sm:hidden">مسودة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!showTeacherReviewPanel) {
                      setShowTeacherReviewPanel(true);
                      if (window.innerWidth < 1024) setActiveTab('chat');
                    } else {
                      handleSaveLessonWithApproval(true);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs flex items-center gap-1 shadow-lg shadow-emerald-500/20 cursor-pointer"
                  title="لا يُنشر الدرس للطلاب إلا بعد معاينة واعتماد المعلم"
                >
                  <ShieldCheck size={14} />
                  <span>اعتماد ونشر للطلاب ✓</span>
                </button>
              </>
            )}
          </div>
        </header>
      )}

      {/* 2. Exact Teacher Assigned Sections Bar (Hidden on mobile when in Preview tab to maximize book area) */}
      {!isBookFullscreen && (
        <div
          className={`px-3 sm:px-5 py-1.5 bg-[#090e1c] border-b border-white/10 items-center gap-2 overflow-x-auto no-scrollbar shrink-0 ${
            activeTab === 'preview' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 shrink-0">
            <Users size={13} className="text-cyan-400" />
            <span>الشُعب الموكلة للأستاذ:</span>
          </div>

          {resolvedSections.length > 1 && (
            <button
              type="button"
              onClick={toggleAllSections}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all shrink-0 cursor-pointer ${
                selectedClasses.length === resolvedSections.length
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                  : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
              }`}
            >
              الكل ({resolvedSections.length})
            </button>
          )}

          {resolvedSections.map((sec) => {
            const isSelected = selectedClasses.includes(sec.name);
            return (
              <button
                key={sec.name}
                type="button"
                onClick={() =>
                  setSelectedClasses((prev) =>
                    prev.includes(sec.name)
                      ? prev.length > 1
                        ? prev.filter((c) => c !== sec.name)
                        : prev
                      : [...prev, sec.name]
                  )
                }
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                    : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
                }`}
              >
                {isSelected ? (
                  <CheckCircle2 size={12} className="text-cyan-400 shrink-0" />
                ) : (
                  <Plus size={12} className="opacity-50 shrink-0" />
                )}
                <span>{sec.name}</span>
                {sec.studentCount > 0 && (
                  <span className="text-[10px] opacity-75">({sec.studentCount})</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* 3. Main Full-Bleed Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden relative">
        {/* RIGHT PANE: Direct Claude Conversation OR Phase 9 Teacher Preview & Granular Section Editor */}
        {!isBookFullscreen && (
          <div
            className={`lg:col-span-5 flex flex-col border-l border-white/10 bg-[#070b14] min-h-0 h-full ${
              activeTab === 'chat' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {showTeacherReviewPanel && generatedHtml ? (
              <LivingBookTeacherReviewPanel
                htmlContent={generatedHtml}
                lessonTitle={lessonTitle || `درس تفاعلي في ${subject}`}
                subject={subject}
                grade={grade}
                teacherName={teacherName}
                onUpdateHtml={(newHtml, updatedAsset) => {
                  setGeneratedHtml(newHtml);
                  if (updatedAsset) {
                    setSwappedAssetRecord(updatedAsset);
                  }
                }}
                onSaveAsDraft={() => handleSaveLessonWithApproval(false)}
                onApproveAndPublish={() => handleSaveLessonWithApproval(true)}
                onClosePanel={() => setShowTeacherReviewPanel(false)}
              />
            ) : (
              <>
                {/* Scrollable Conversation Area */}
                <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-4 no-scrollbar">
              {/* Minimal Studio Empty State when no messages & no pending files */}
              {messages.length === 0 && pendingAttachments.length === 0 && !isLoading && (
                <div className="py-6 flex flex-col items-center text-center space-y-5">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <Sparkles size={26} />
                  </div>

                  <div className="max-w-md space-y-1.5">
                    <h2 className="text-sm sm:text-base font-black text-white">
                      أنشئ كتاباً حياً تفاعلياً مع كلود (Claude Sonnet)
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      ارفع صور صفحات الكتاب المدرسي أو ملف PDF، أو اكتب عنوان الدرس ليقوم كلود ببرمجة كتاب ورقي تفاعلي متكامل لمادة ({subject}).
                    </p>
                  </div>

                  {/* Primary Direct Upload & Camera Actions */}
                  <div className="w-full max-w-md grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="py-3.5 px-4 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 font-black text-xs flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <ImageIcon size={20} className="text-cyan-400" />
                      <span>رفع صور أو ملف PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={isCapturingCamera ? stopCamera : startCamera}
                      className="py-3.5 px-4 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-200 font-black text-xs flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Camera size={20} className="text-purple-400" />
                      <span>تصوير صفحة بالكاميرا</span>
                    </button>
                  </div>

                  {/* Bairaq Visual Assets Library (Phase 3 & 4 Repository & Sources Audit) */}
                  <div className="w-full max-w-md bg-[#0b1325] border border-emerald-500/30 rounded-2xl p-3.5 text-right space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-xs font-black text-emerald-300">
                        <Layers size={15} className="text-emerald-400" />
                        <span>مكتبة بيرق للأصول البصرية (Bairaq Visual Assets Library):</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {onOpenAssetManager && (
                          <button
                            type="button"
                            onClick={onOpenAssetManager}
                            className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 cursor-pointer flex items-center gap-1"
                          >
                            <ShieldCheck size={11} />
                            <span>إدارة وحوكمة المكتبة 🛡️</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowSourcesAuditModal((prev) => !prev)}
                          className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 cursor-pointer"
                        >
                          {showSourcesAuditModal ? 'إخفاء المصادر ▲' : 'المصادر والتراخيص 🌐'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAssetCatalogModal((prev) => !prev)}
                          className="text-[11px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
                        >
                          {showAssetCatalogModal ? 'طي المكتبة ▲' : `عرض الكل (${getAllBairaqVisualAssets().length}) ▼`}
                        </button>
                      </div>
                    </div>

                    {/* Global Scientific Sources & Licensing Audit Panel */}
                    {showSourcesAuditModal && (
                      <div className="p-2.5 rounded-xl bg-[#060a14] border border-cyan-500/30 space-y-2 text-[10px]">
                        <div className="font-black text-cyan-300 border-b border-white/10 pb-1">
                          سجل المصادر العالمية المعتمدة وشروط الترخيص والتنزيل:
                        </div>
                        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                          {getAllBairaqAssetSources().map((src) => (
                            <div key={src.sourceId} className="p-2 rounded-lg bg-white/5 border border-white/10 space-y-0.5">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-black text-white">{src.nameAr}</span>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold text-[9px]">
                                  {src.commercialAndEducationalReuse === 'permitted_cc0'
                                    ? 'CC0 ملك عام'
                                    : src.commercialAndEducationalReuse === 'permitted_with_attribution'
                                    ? 'مرخص مع ذكر المصدر'
                                    : 'فلترة حسب الترخيص'}
                                </span>
                              </div>
                              <div className="text-slate-300">{src.licenseSummary}</div>
                              <div className="text-slate-400">{src.downloadCapabilities}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Asset Type Filter Chips */}
                    {showAssetCatalogModal && (
                      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
                        {[
                          { id: 'ALL', label: 'الكل' },
                          { id: '3d', label: 'مجسمات 3D' },
                          { id: 'svg', label: 'رسوم SVG' },
                          { id: 'illustration', label: 'لوحات علمية' },
                          { id: 'diagram', label: 'خرائط مفاهيم' },
                          { id: 'chart', label: 'رسوم بيانية' },
                          { id: 'geometry', label: 'عناصر هندسية' },
                          { id: 'simulation', label: 'محاكاة' },
                          { id: 'licensed_image', label: 'صور مرخصة' },
                          { id: 'material_lighting', label: 'خامات وإضاءة' }
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setSelectedAssetTypeFilter(tab.id)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer ${
                              selectedAssetTypeFilter === tab.id
                                ? 'bg-emerald-500 text-slate-950 font-black'
                                : 'bg-white/5 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    )}

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      اختر أصلاً علمياً موثقاً من مكتبة بيرق لبناء كتاب تفاعلي فوري مع بيانات التوثيق والترخيص:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
                      {(showAssetCatalogModal
                        ? getAllBairaqVisualAssets().filter(
                            (a) => selectedAssetTypeFilter === 'ALL' || a.assetType === selectedAssetTypeFilter
                          )
                        : getAllBairaqVisualAssets().slice(0, 4)
                      ).map((bvlAsset: BairaqVisualAssetRecord) => (
                        <button
                          key={bvlAsset.id}
                          type="button"
                          onClick={() => {
                            const built = buildScientificBookLocally(
                              bvlAsset.nameAr,
                              bvlAsset.description,
                              bvlAsset.id
                            );
                            setLessonTitle(bvlAsset.nameAr);
                            setGeneratedHtml(built.enhancedHtml);
                            setActiveBlueprint(built.summary);
                            setMessages((prev) => [
                              ...prev,
                              {
                                id: `usr_asset_${Date.now()}`,
                                role: 'user',
                                content: `استخدام الأصل العلمي الموثق من مكتبة بيرق: ${bvlAsset.nameAr}`,
                                timestamp: new Date().toLocaleTimeString('ar-IQ', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              },
                              {
                                id: `ast_asset_${Date.now() + 1}`,
                                role: 'assistant',
                                content: `تم بناء الكتاب الحي التفاعلي باستخدام الأصل العلمي الموثق «${bvlAsset.nameAr}» (${bvlAsset.licenseType} — ${bvlAsset.author.organization})!`,
                                hasGeneratedHtml: true,
                                blueprint: built.summary,
                                timestamp: new Date().toLocaleTimeString('ar-IQ', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              }
                            ]);
                            if (window.innerWidth < 1024) {
                              setActiveTab('preview');
                            }
                          }}
                          className="p-2.5 rounded-xl bg-[#070b14] hover:bg-[#111c35] border border-white/10 hover:border-emerald-400/50 text-right transition-all cursor-pointer group"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold">
                              {bvlAsset.assetType.toUpperCase()} • {bvlAsset.scientificDomain}
                            </span>
                            <span className="text-[9px] text-slate-400" dir="ltr">
                              {bvlAsset.fileSize.sizeKb} KB
                            </span>
                          </div>
                          <div className="text-xs font-black text-white group-hover:text-emerald-300 truncate mt-1">
                            {bvlAsset.nameAr}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">
                            {bvlAsset.licenseType} • جودة {bvlAsset.qualityLevel.scoreOutOf100}%
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Clean Quick Starter Suggestions */}
                  <div className="w-full max-w-md pt-1 space-y-1.5 text-right">
                    <span className="text-[11px] font-bold text-slate-500 block px-1">
                      أو ابدأ مباشرة باختيار أمر سريع:
                    </span>
                    {[
                      `صمم كتاباً تفاعلياً ثلاثي الأبعاد لدرس الخلية الحقيقية والبدائية (الأحياء)`,
                      `صمم درساً تفاعلياً مع مختبر افتراضي للروابط الكيميائية والذرة (الكيمياء)`,
                      `صمم درس حركة المقذوفات والقوى مع محاكاة بيانية حية (الفيزياء)`,
                      `صمم درس المجسمات الهندسية والدوال التربيعية ثلاثي الأبعاد (الرياضيات)`
                    ].map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSendMessage(item)}
                        className="w-full text-right px-3.5 py-2.5 rounded-xl bg-[#0d1426] hover:bg-[#131d36] border border-white/5 hover:border-amber-500/40 text-xs text-slate-200 flex items-center justify-between gap-2 transition-all cursor-pointer"
                      >
                        <span className="truncate">{item}</span>
                        <ArrowLeft size={14} className="text-amber-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Conversation Messages Stream */}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-start' : 'items-end'
                  }`}
                >
                  <div
                    className={`max-w-[95%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed space-y-2.5 ${
                      msg.role === 'user'
                        ? 'bg-[#0f243c] border border-cyan-500/30 text-white rounded-tr-none'
                        : 'bg-[#11182b] border border-amber-500/30 text-slate-100 rounded-tl-none'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[10px] font-bold opacity-70 pb-1 border-b border-white/10">
                      <span>{msg.role === 'user' ? `👨‍🏫 ${teacherName}` : '✨ كلود (Claude Scientific Studio)'}</span>
                      <span>{msg.timestamp}</span>
                    </div>

                    <div className="whitespace-pre-wrap">{msg.content}</div>

                    {msg.images && msg.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {msg.images.map((imgSrc, i) => (
                          <img
                            key={i}
                            src={imgSrc}
                            alt={`صفحة ${i + 1}`}
                            className="w-14 h-18 object-cover rounded-lg border border-white/20"
                          />
                        ))}
                      </div>
                    )}

                    {/* Multi-Stage Pedagogical Blueprint & Phase 3/4 Provenance Audit Card */}
                    {msg.blueprint && (
                      <div className="mt-2 p-3 rounded-xl bg-[#080d1a] border border-emerald-500/30 space-y-2 text-[11px]">
                        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 flex-wrap">
                          <span className="font-black text-emerald-300 flex items-center gap-1">
                            <ShieldCheck size={14} className="text-emerald-400" />
                            <span>تحليل مكتبة بيرق للأصول البصرية والمطابقة الدلالية</span>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              msg.blueprint.verificationOrigin === 'ai_generated_illustration'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {msg.blueprint.verificationBadgeLabelAr || '✓ أصل علمي موثوق — مكتبة بيرق'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                          <div className="bg-white/5 p-2 rounded-lg">
                            <span className="text-slate-400 block text-[10px]">المجال العلمي المحدد:</span>
                            <span className="font-black text-cyan-300">{msg.blueprint.domainLabel}</span>
                          </div>
                          <div className="bg-white/5 p-2 rounded-lg">
                            <span className="text-slate-400 block text-[10px]">الأصل البصري المختار:</span>
                            <span className="font-black text-amber-300">{msg.blueprint.matchedAssetTitle}</span>
                          </div>
                        </div>

                        <div className="text-slate-300 leading-relaxed bg-white/5 p-2 rounded-lg">
                          <strong className="text-amber-300">سبب الاختيار الدلالي والتربوي: </strong>
                          {msg.blueprint.modalityJustification}
                        </div>

                        {msg.blueprint.verificationBadgeDetailAr && (
                          <div className="text-[10px] text-slate-400 bg-white/5 px-2.5 py-1.5 rounded-lg">
                            📜 التوثيق والترخيص: {msg.blueprint.verificationBadgeDetailAr}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-bold text-[10px]">
                            🧊 {msg.blueprint.partsCount} عناصر قابلة للفحص باللمس (Raycaster)
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 font-bold text-[10px]">
                            <Sliders size={10} className="inline ml-1" />
                            {msg.blueprint.parametersCount} متغيرات مختبر افتراضي
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold text-[10px]">
                            ✦ Three.js WebGL PBR + GLB/glTF + مقطع داخلي
                          </span>
                        </div>

                        {msg.blueprint.visualIdentityProfile && (
                          <div className="p-2.5 rounded-lg bg-white/5 border border-cyan-500/20 space-y-1 text-[10px]">
                            <div className="flex items-center justify-between gap-2 font-black text-cyan-300">
                              <span>🎨 {msg.blueprint.visualIdentityProfile.nameAr}</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200" dir="ltr">
                                Stroke {msg.blueprint.visualIdentityProfile.strokes.svgPrimaryWidth}px · FOV {msg.blueprint.visualIdentityProfile.proportions.cameraFov}°
                              </span>
                            </div>
                            <div className="text-slate-300 leading-relaxed">
                              <strong>الإضاءة والخامات:</strong> {msg.blueprint.visualIdentityProfile.lighting.presetNameAr} — {msg.blueprint.visualIdentityProfile.materials.familyAr}
                            </div>
                            <div className="text-slate-400">
                              <strong>مستوى الواقعية والتسميات:</strong> {msg.blueprint.visualIdentityProfile.realism.descriptionAr}
                            </div>
                          </div>
                        )}

                        {/* Alternative Ranked Assets from Bairaq Library for Teacher Override */}
                        {msg.blueprint.alternativeAssets && msg.blueprint.alternativeAssets.length > 0 && (
                          <div className="pt-1.5 border-t border-white/10 space-y-1.5">
                            <span className="text-[10px] font-bold text-slate-400 block">
                              بدائل مقترحة من مكتبة بيرق (اضغط للتبديل الفوري):
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.blueprint.alternativeAssets.map((alt) => (
                                <button
                                  key={alt.id}
                                  type="button"
                                  onClick={() => {
                                    const rebuilt = buildScientificBookLocally(
                                      lessonTitle || alt.nameAr,
                                      alt.nameAr,
                                      alt.id
                                    );
                                    setGeneratedHtml(rebuilt.enhancedHtml);
                                    setActiveBlueprint(rebuilt.summary);
                                    if (window.innerWidth < 1024) {
                                      setActiveTab('preview');
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 text-[10px] text-slate-200 hover:text-emerald-200 transition-colors cursor-pointer"
                                >
                                  <span>{alt.nameAr}</span>
                                  <span className="mr-1 opacity-60">({alt.score}%)</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.blueprint.sourceWarnings && msg.blueprint.sourceWarnings.length > 0 && (
                          <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[10px] space-y-1">
                            {msg.blueprint.sourceWarnings.map((warn, wIdx) => (
                              <div key={wIdx} className="flex items-start gap-1.5">
                                <span>⚠️</span>
                                <span>{warn}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {msg.hasGeneratedHtml && (
                      <div className="pt-2 flex flex-col sm:flex-row gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveTab('preview')}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <BookOpen size={15} />
                          <span>فتح معاينة الكتاب الحي واستوديو 3D 📖</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Quick Refinement Chips after HTML is generated */}
              {generatedHtml && !isLoading && pendingAttachments.length === 0 && (
                <div className="pt-1 space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-400 block">
                    💬 اطلب من كلود تعديل أي تفصيل أو تبديل المجسم العلمي:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'أضف تفاصيل أعمق في جدول المقارنة التفاعلية',
                      'أضف صفحة تمرين جديدة مع تعليل علمي',
                      'أضف سؤال "توقّع ثم اكشف" باللسان الورقي',
                      'اجعل الشرح أبسط وأوضح للطلاب مع أمثلة إضافية'
                    ].map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSendMessage(suggestion)}
                        className="text-right px-3 py-1.5 rounded-xl bg-[#0e1526] hover:bg-[#162038] border border-white/10 hover:border-amber-500/40 text-[11px] text-amber-200 transition-all cursor-pointer"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* File Reading Indicator */}
              {isProcessingFiles && (
                <div className="p-4 rounded-xl bg-[#11182b] border border-cyan-500/30 flex items-center gap-3 text-xs text-cyan-200">
                  <RefreshCw size={16} className="animate-spin text-cyan-400 shrink-0" />
                  <span>جاري قراءة وتجهيز صفحات الملف المرفوع...</span>
                </div>
              )}

              {/* Prominent Ready-to-Build Action Panel whenever Images/Files are attached */}
              {pendingAttachments.length > 0 && !isLoading && (
                <div className="p-4 rounded-2xl bg-[#0e1629] border-2 border-amber-500/60 space-y-3.5 shadow-[0_10px_40px_rgba(245,158,11,0.15)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-xs sm:text-sm font-black text-white">
                        تم إرفاق ({pendingAttachments.length}) {pendingAttachments.length === 1 ? 'صفحة' : 'صفحات'} للدرس
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-cyan-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={12} />
                        <span>إضافة صفحة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingAttachments([])}
                        className="px-2 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 text-[11px] font-bold cursor-pointer"
                      >
                        مسح
                      </button>
                    </div>
                  </div>

                  {/* Page Thumbnails Strip */}
                  <div className="flex items-center gap-2.5 overflow-x-auto py-1 no-scrollbar">
                    {pendingAttachments.map((att, idx) => (
                      <div
                        key={att.id}
                        className="relative w-20 h-24 rounded-xl overflow-hidden border border-white/20 bg-black shrink-0 group"
                      >
                        <img src={att.url} alt={att.name} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAttachments((prev) => prev.filter((item) => item.id !== att.id))
                          }
                          className="absolute top-1 left-1 w-6 h-6 rounded-full bg-black/80 text-red-400 flex items-center justify-center hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                          title="حذف الصفحة"
                        >
                          <X size={12} />
                        </button>
                        <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[10px] text-amber-300 text-center py-0.5 font-bold">
                          صفحة {idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Optional Lesson Title Input */}
                  <input
                    type="text"
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    placeholder="عنوان الدرس (اختياري — سيستخرجه كلود تلقائياً من الصفحة)..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b14] border border-white/15 text-white text-xs focus:outline-none focus:border-amber-400"
                  />

                  {/* PROMINENT "START / NEXT" CTA BUTTON */}
                  <button
                    type="button"
                    onClick={() => handleSendMessage()}
                    className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-[0_6px_25px_rgba(245,158,11,0.35)] cursor-pointer active:scale-[0.99] transition-all"
                  >
                    <Sparkles size={18} />
                    <span>ابدأ إنشاء الكتاب الحي التفاعلي الآن</span>
                    <ArrowLeft size={18} />
                  </button>
                </div>
              )}

              {/* Rich Visual Generation Progress Bar & Step Tracker */}
              {isLoading && (
                <div className="bg-[#101729] border border-amber-500/40 rounded-2xl p-4 space-y-3.5 shadow-[0_8px_30px_rgba(245,158,11,0.12)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-amber-300">
                      <RefreshCw size={16} className="animate-spin shrink-0 text-amber-400" />
                      <span>جاري إنشاء الكتاب الحي التفاعلي...</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-black text-emerald-400">{Math.round(progressPercent)}%</span>
                      <span className="text-[11px] font-bold text-slate-400">({loadingSeconds} ث)</span>
                    </div>
                  </div>

                  {/* Animated Progress Bar */}
                  <div className="w-full h-3 rounded-full bg-[#060a14] border border-white/10 overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-emerald-400 via-amber-400 to-orange-500 transition-all duration-700 ease-out"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  {/* Live Stage Checklist */}
                  <div className="space-y-1.5 pt-1">
                    {generationSteps.map((step, idx) => {
                      const nextThreshold = generationSteps[idx + 1]?.threshold ?? 100;
                      const isDone = progressPercent >= nextThreshold;
                      const isCurrent = progressPercent >= step.threshold && progressPercent < nextThreshold;
                      return (
                        <div
                          key={idx}
                          className={`flex items-center gap-2 text-[11px] transition-colors ${
                            isDone
                              ? 'text-emerald-300 font-bold'
                              : isCurrent
                              ? 'text-amber-300 font-black'
                              : 'text-slate-500'
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                          ) : isCurrent ? (
                            <RefreshCw size={13} className="animate-spin text-amber-400 shrink-0" />
                          ) : (
                            <span className="w-3 h-3 rounded-full border border-slate-600 shrink-0 inline-block" />
                          )}
                          <span>{step.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {errorMsg && (
                <div className="bg-red-950/60 border border-red-500/40 rounded-xl p-3 text-xs text-red-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={16} className="shrink-0 text-red-400" />
                    <span>{errorMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMsg(null)}
                    className="text-red-300 hover:text-white text-xs font-bold"
                  >
                    ✕
                  </button>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Camera Live Capture Overlay */}
            {isCapturingCamera && (
              <div className="p-3 bg-[#050811] border-t border-purple-500/40 space-y-2 shrink-0">
                <div className="flex items-center justify-between text-xs font-bold text-purple-300">
                  <span>وجّه الكاميرا نحو صفحة الكتاب المدرسي:</span>
                  <button type="button" onClick={stopCamera} className="text-slate-400 hover:text-white">
                    إغلاق ✕
                  </button>
                </div>
                <div className="relative rounded-xl overflow-hidden aspect-video bg-black max-h-56 mx-auto">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                </div>
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera size={15} />
                  <span>التقاط الصفحة وإرفاقها 📸</span>
                </button>
              </div>
            )}

            {/* Pinned Bottom Composer Bar */}
            <div className="px-3 sm:px-4 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] bg-[#0b1120] border-t border-white/10 flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-cyan-300 border border-white/10 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                title="إرفاق صور أو ملف PDF"
              >
                <FileText size={18} />
              </button>

              <button
                type="button"
                onClick={isCapturingCamera ? stopCamera : startCamera}
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-purple-300 border border-white/10 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                title="تصوير صفحة بالكاميرا"
              >
                <Camera size={18} />
              </button>

              <input
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={
                  pendingAttachments.length > 0
                    ? 'أضف ملاحظة لكلود (اختياري) أو اضغط ابدأ...'
                    : 'اكتب موضوع الدرس أو تعديلاً لكلود...'
                }
                className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-[#060a14] border border-white/15 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
              />

              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={isLoading || (!inputPrompt.trim() && pendingAttachments.length === 0)}
                className="h-10 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-35 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-all"
              >
                {pendingAttachments.length > 0 && !inputPrompt.trim() ? (
                  <>
                    <Sparkles size={15} />
                    <span>ابدأ ({pendingAttachments.length})</span>
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    <span>إرسال</span>
                  </>
                )}
              </button>
            </div>
              </>
            )}
          </div>
        )}

        {/* LEFT PANE: Expanded Full-Bleed Live Interactive HTML Book Preview (Isolated Sandbox) */}
        <div
          className={`${
            isBookFullscreen ? 'col-span-12 flex' : `lg:col-span-7 ${activeTab === 'preview' ? 'flex' : 'hidden lg:flex'}`
          } flex-col bg-[#16110b] min-h-0 h-full relative`}
        >
          {isBookFullscreen && (
            <button
              type="button"
              onClick={() => setIsBookFullscreen(false)}
              className="absolute top-2 left-2 z-50 px-3 py-1.5 rounded-xl bg-black/80 hover:bg-black text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Minimize2 size={13} />
              <span>تصغير الشاشة</span>
            </button>
          )}

          {/* Full-Bleed Interactive HTML Artifact Iframe */}
          <div className="flex-1 relative w-full h-full overflow-hidden flex flex-col">
            {generatedHtml ? (
              <iframe
                srcDoc={repairAndEnhanceBookHtml(generatedHtml, lessonTitle || 'الكتاب الحي التفاعلي', subject)}
                className="w-full flex-1 border-0"
                title={lessonTitle || 'معاينة الكتاب الحي التفاعلي'}
                sandbox="allow-scripts allow-same-origin allow-downloads"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-3xl">
                  📖
                </div>
                <h3 className="text-sm sm:text-base font-black text-white">
                  شاشة المعاينة الحية للكتاب التفاعلي
                </h3>
                <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                  بمجرد رفع صفحة الدرس والضغط على «ابدأ إنشاء الكتاب الحي التفاعلي الآن»، سيظهر الكتاب الورقي التفاعلي هنا بكامل الشاشة لتجربته واعتماده.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(studioContent, document.body) : studioContent;
};
