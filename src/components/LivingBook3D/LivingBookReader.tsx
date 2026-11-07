import React, { useState, useRef, useMemo } from 'react';
import { LivingBookLesson, LivingBookPage } from './livingBookTypes';
import { SubjectDynamic3DScene } from './SubjectDynamic3DScene';
import { TeacherVoiceDeck } from './TeacherVoiceDeck';
import { PredictAndDiscoverFlap } from './PredictAndDiscoverFlap';
import { CauseEffectController } from './CauseEffectController';
import { UniversalSpatialBlueprint, synthesizeUniversalSpatialBlueprint } from './aiUniversalAnalyzer';
import { exportLivingBookToOfflineHtml, downloadLivingBookHtml, generateClientSideStandaloneHtml } from '../../utils/livingBookHtmlExporter';
import { repairAndEnhanceBookHtml } from '../../utils/livingBookHtmlRepair';
import { 
  ArrowRight, 
  ArrowLeft, 
  Volume2, 
  VolumeX, 
  Moon, 
  Sun, 
  Maximize, 
  Minimize, 
  Tv, 
  List, 
  RotateCcw, 
  AlertTriangle, 
  Download, 
  Sparkles, 
  Check, 
  X,
  Send,
  HelpCircle,
  BookOpen,
  Edit3,
  ShieldCheck
} from 'lucide-react';
import { LivingBookTeacherReviewPanel } from './LivingBookTeacherReviewPanel';

interface LivingBookReaderProps {
  lesson: LivingBookLesson;
  onBackToLibrary: () => void;
  isTeacher?: boolean;
  onUpdateLesson?: (updatedLesson: LivingBookLesson) => void;
}

// Haptic Web Audio API Sound Generator
function playHapticAudio(type: 'page' | 'click' | 'correct' | 'flap' | 'teacher') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (type === 'page') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.16);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === 'correct') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.08);
      osc.frequency.setValueAtTime(784, now + 0.16);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  } catch (e) {}
}

export const LivingBookReader: React.FC<LivingBookReaderProps> = ({
  lesson,
  onBackToLibrary,
  isTeacher = false,
  onUpdateLesson
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showTeacherReviewDrawer, setShowTeacherReviewDrawer] = useState<boolean>(false);
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(lesson.lastReadPageIndex || 0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [themeMode, setThemeMode] = useState<'dark' | 'light' | 'sepia'>('dark');
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  
  // Teacher Smartboard Mode (كبّر النموذج ويخفي الشرح)
  const [isSmartboardMode, setIsSmartboardMode] = useState<boolean>(false);

  // Reader Mode: Standalone Claude 3.7 vs Subject Dynamic 3D Scene
  const [readerMode, setReaderMode] = useState<'standalone' | 'procedural'>('standalone');

  // Table of Contents Drawer
  const [showTocDrawer, setShowTocDrawer] = useState<boolean>(false);

  // Report Issue Modal
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [reportNote, setReportNote] = useState<string>('');
  const [reportSubmitted, setReportSubmitted] = useState<boolean>(false);

  // Active Page
  const pages = lesson.pages && lesson.pages.length > 0 ? lesson.pages : [
    {
      id: 'p1',
      pageNumber: 1,
      source: 1,
      type: 'intro' as const,
      title: lesson.title,
      content: 'مرحباً بك في الكتاب الحي ثلاثي الأبعاد.'
    }
  ];

  const activePage: LivingBookPage = pages[currentPageIndex] || pages[0];

  const repairedCustomHtml = useMemo(() => {
    if (!lesson.customHtmlCode) return null;
    return repairAndEnhanceBookHtml(lesson.customHtmlCode, lesson.title, lesson.subject);
  }, [lesson.customHtmlCode, lesson.title, lesson.subject]);

  // Synthesize self-contained Claude interactive HTML page for lessons without static URL file
  const dynamicHtmlContent = useMemo(() => {
    if (repairedCustomHtml || lesson.standaloneHtmlUrl) return null;
    try {
      const blueprintPayload = {
        title: activePage.title || lesson.title,
        lessonTitle: lesson.title,
        subjectTitle: lesson.subject,
        rawText: activePage.content || lesson.title,
        quizQuestions: activePage.prediction ? [{
          question: activePage.prediction.question,
          options: activePage.prediction.options.map(o => o.text),
          correctAnswer: activePage.prediction.options.find(o => o.isCorrect)?.text,
          explanation: activePage.prediction.correctExplanation
        }] : []
      };
      const blueprint = synthesizeUniversalSpatialBlueprint(blueprintPayload);
      return repairAndEnhanceBookHtml(generateClientSideStandaloneHtml(blueprint), lesson.title, lesson.subject);
    } catch (e) {
      console.warn("Could not synthesize dynamic HTML for living book page:", e);
      return null;
    }
  }, [lesson, activePage, repairedCustomHtml]);

  const [variableValue, setVariableValue] = useState<number>(1);

  const handlePageChange = (newIdx: number) => {
    if (newIdx < 0 || newIdx >= pages.length) return;
    if (!isMuted) playHapticAudio('page');
    setCurrentPageIndex(newIdx);
    setVariableValue(1);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
    if (!isMuted) playHapticAudio('click');
  };

  React.useEffect(() => {
    const handleIframeMessage = (e: MessageEvent) => {
      if (!e.data || e.data.source !== 'bayraq-living-book') return;
      if (e.data.type === 'DOWNLOAD_HTML') {
        const htmlToDownload =
          (typeof e.data.html === 'string' && e.data.html) ||
          repairedCustomHtml ||
          dynamicHtmlContent;
        if (htmlToDownload) {
          const blob = new Blob([htmlToDownload], { type: 'text/html;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          const cleanName = (lesson.title || 'الكتاب_الحي').replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, '_');
          a.download = `${cleanName}.html`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        }
      } else if (e.data.type === 'TOGGLE_FULLSCREEN') {
        toggleFullscreen();
      } else if (e.data.type === 'BACK_TO_LIBRARY') {
        onBackToLibrary();
      }
    };
    window.addEventListener('message', handleIframeMessage);
    return () => window.removeEventListener('message', handleIframeMessage);
  }, [repairedCustomHtml, dynamicHtmlContent, lesson.title, onBackToLibrary]);

  const handleDownloadTeacherHtml = () => {
    const htmlToDownload = repairedCustomHtml || dynamicHtmlContent;
    if (!htmlToDownload) return;
    const blob = new Blob([htmlToDownload], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const cleanName = (lesson.title || 'الكتاب_الحي').replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, '_');
    a.download = `${cleanName}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const handleSendReport = () => {
    if (!reportNote.trim()) return;
    setReportSubmitted(true);
    setTimeout(() => {
      setShowReportModal(false);
      setReportSubmitted(false);
      setReportNote('');
    }, 1800);
  };

  const fontClass = fontSize === 'sm' ? 'text-xs' : fontSize === 'lg' ? 'text-base' : 'text-sm';

  return (
    <div
      ref={containerRef}
      className={`w-full min-h-[680px] rounded-2xl overflow-hidden flex flex-col border shadow-xl transition-all duration-300 relative select-none ${
        themeMode === 'light'
          ? 'bg-slate-50 border-slate-200 text-slate-900'
          : themeMode === 'sepia'
          ? 'bg-[#f9f5eb] border-[#e4d5b7] text-[#292018]'
          : 'bg-[#0b1120] border-slate-800 text-slate-100'
      }`}
      dir="rtl"
    >
      {/* When in procedural mode, render Group 1 Top Bar directly; when in standalone mode, the iframe provides the unified Group 1 Top Bar */}
      {readerMode === 'procedural' && (
        <div className={`h-14 px-4 border-b flex items-center justify-between gap-3 z-20 ${
          themeMode === 'light'
            ? 'bg-white/95 border-slate-200'
            : themeMode === 'sepia'
            ? 'bg-[#fdfbf7]/95 border-[#e4d5b7]'
            : 'bg-[#0b1120]/95 border-white/10'
        }`}>
          <div className="flex items-center gap-2">
            <button
              onClick={onBackToLibrary}
              className="h-9 px-3 rounded-xl font-semibold text-xs flex items-center gap-1.5 border border-slate-300/20 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ArrowRight size={15} />
              <span>العودة</span>
            </button>

            <button
              onClick={() => setShowTocDrawer(!showTocDrawer)}
              className="h-9 px-3 rounded-xl font-semibold text-xs flex items-center gap-1.5 border border-slate-300/20 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <List size={15} />
              <span>فهرس الصفحات</span>
            </button>
          </div>

          <h2 className="text-sm sm:text-base font-bold truncate flex-1 text-center">
            {lesson.title}
          </h2>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsMuted(!isMuted)}
              title={isMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center border border-slate-300/20 cursor-pointer"
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <button
              onClick={() => {
                setThemeMode(prev => prev === 'dark' ? 'light' : prev === 'light' ? 'sepia' : 'dark');
              }}
              title="الإعدادات والمظهر"
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center border border-slate-300/20 text-xs font-bold cursor-pointer"
            >
              {themeMode === 'dark' ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            <button
              onClick={toggleFullscreen}
              title="ملء الشاشة"
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center border border-slate-300/20 cursor-pointer"
            >
              {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
            </button>
          </div>
        </div>
      )}

      {/* Separated Teacher / Technical Utility Bar (Never mixed with Student Navigation Controls) */}
      <div className="px-4 py-1.5 bg-slate-900 text-slate-300 border-b border-white/10 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-slate-400">نمط العرض:</span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-950 rounded-lg border border-white/10">
            <button
              onClick={() => setReaderMode('standalone')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                readerMode === 'standalone'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              صفحات الكتاب التفاعلي
            </button>
            <button
              onClick={() => setReaderMode('procedural')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                readerMode === 'procedural'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              المجسم الفراغي المباشر
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isTeacher && (
            <>
              {(lesson.status === 'draft' || lesson.teacherApproved === false) && onUpdateLesson && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLesson({
                      ...lesson,
                      status: 'published',
                      teacherApproved: true,
                      teacherApprovedAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString()
                    });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] flex items-center gap-1 shadow-md cursor-pointer"
                >
                  <ShieldCheck size={13} />
                  <span>اعتماد الدرس ونشره للطلاب ✓</span>
                </button>
              )}

              {(repairedCustomHtml || dynamicHtmlContent) && onUpdateLesson && (
                <button
                  type="button"
                  onClick={() => {
                    setReaderMode('standalone');
                    setShowTeacherReviewDrawer((p) => !p);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 border transition-colors cursor-pointer ${
                    showTeacherReviewDrawer
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                  }`}
                >
                  <Edit3 size={13} />
                  <span>{showTeacherReviewDrawer ? 'إغلاق محرر المعلم' : 'معاينة وتعديل العناصر والمجسم 🛠️'}</span>
                </button>
              )}

              <button
                onClick={() => {
                  if (!isMuted) playHapticAudio('teacher');
                  setIsSmartboardMode(!isSmartboardMode);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition-colors cursor-pointer ${
                  isSmartboardMode
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:text-white'
                }`}
              >
                <Tv size={13} />
                <span>وضع العرض الصفي</span>
              </button>

              {(repairedCustomHtml || dynamicHtmlContent) && (
                <button
                  onClick={handleDownloadTeacherHtml}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  title="تصدير ملف HTML المستقل (خاص بالمعلم)"
                >
                  <Download size={12} />
                  <span>تصدير HTML</span>
                </button>
              )}
            </>
          )}

          <button
            onClick={() => setShowReportModal(true)}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-slate-200 border border-white/10 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
          >
            <AlertTriangle size={12} />
            <span>ملاحظة على الدرس</span>
          </button>
        </div>
      </div>

      {/* Main Reader Stage */}
      {readerMode === 'standalone' ? (
        <div className="flex-1 w-full h-full relative bg-[#f8fafc] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[620px]">
          {isTeacher && showTeacherReviewDrawer && (repairedCustomHtml || dynamicHtmlContent) && onUpdateLesson && (
            <div className="lg:col-span-5 h-full min-h-[580px] overflow-hidden border-l border-cyan-500/30">
              <LivingBookTeacherReviewPanel
                htmlContent={repairedCustomHtml || dynamicHtmlContent || ''}
                lessonTitle={lesson.title}
                subject={lesson.subject}
                grade={lesson.grade}
                teacherName={lesson.teacherApprovedBy || 'أستاذ المادة'}
                isApprovedAndPublished={lesson.status === 'published' && lesson.teacherApproved !== false}
                onUpdateHtml={(newHtml, updatedAsset) => {
                  onUpdateLesson({
                    ...lesson,
                    customHtmlCode: newHtml,
                    assetProvenance: updatedAsset
                      ? {
                          assetId: updatedAsset.id,
                          assetNameAr: updatedAsset.nameAr,
                          sourceId: updatedAsset.sourceId,
                          licenseType: updatedAsset.licenseType,
                          authorCredit: updatedAsset.authorOrOrganization,
                          originalSourceUrl: updatedAsset.originalSourceUrl,
                          verifiedOrigin: 'verified_scientific_asset'
                        }
                      : lesson.assetProvenance,
                    updatedAt: new Date().toISOString()
                  });
                }}
                onSaveAsDraft={() => {
                  onUpdateLesson({
                    ...lesson,
                    status: 'draft',
                    teacherApproved: false,
                    updatedAt: new Date().toISOString()
                  });
                  setShowTeacherReviewDrawer(false);
                }}
                onApproveAndPublish={() => {
                  onUpdateLesson({
                    ...lesson,
                    status: 'published',
                    teacherApproved: true,
                    teacherApprovedAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                  });
                  setShowTeacherReviewDrawer(false);
                }}
                onClosePanel={() => setShowTeacherReviewDrawer(false)}
              />
            </div>
          )}
          <div className={`${isTeacher && showTeacherReviewDrawer ? 'lg:col-span-7' : 'lg:col-span-12'} flex flex-col h-full min-h-[620px]`}>
            <iframe
              src={!repairedCustomHtml && lesson.standaloneHtmlUrl ? lesson.standaloneHtmlUrl : undefined}
              srcDoc={repairedCustomHtml ? repairedCustomHtml : (!lesson.standaloneHtmlUrl ? (dynamicHtmlContent || undefined) : undefined)}
              className="w-full flex-1 border-0 min-h-[620px]"
              title={lesson.title}
              sandbox="allow-scripts allow-same-origin allow-downloads"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      ) : (
        /* Adaptive 65% Visual Stage / 35% Contextual Information Layout */
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden">
          <div className={`relative transition-all duration-300 flex flex-col ${
            isSmartboardMode ? 'lg:col-span-12 min-h-[580px]' : 'lg:col-span-8 min-h-[420px] lg:min-h-[580px]'
          }`}>
            {isSmartboardMode && (
              <div className="absolute top-3 right-3 z-30 bg-slate-900/90 border border-sky-500/40 text-sky-200 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-lg flex items-center gap-2">
                <Tv size={14} />
                <span>وضع العرض الصفي نشط</span>
                <button
                  onClick={() => setIsSmartboardMode(false)}
                  className="underline hover:text-white mr-2 text-[11px]"
                >
                  خروج
                </button>
              </div>
            )}

            <div className="flex-1 w-full h-full p-3">
              <SubjectDynamic3DScene
                subject={lesson.subject}
                topicTitle={activePage.title || lesson.title}
                variableValue={variableValue}
                isTeacherMode={isSmartboardMode}
              />
            </div>
          </div>

          {!isSmartboardMode && (
            <div className={`lg:col-span-4 border-t lg:border-t-0 lg:border-r flex flex-col justify-between p-5 overflow-y-auto ${
              themeMode === 'light'
                ? 'bg-white border-slate-200'
                : themeMode === 'sepia'
                ? 'bg-[#fdfbf7] border-[#e4d5b7]'
                : 'bg-[#111827] border-white/10'
            }`}>
              <div className="space-y-5">
                <TeacherVoiceDeck
                  teacherName={lesson.publishedClasses[0] ? `أستاذ شعبة ${lesson.publishedClasses[0]}` : 'الأستاذ المعتمد'}
                  teacherSpecialty={lesson.subject}
                  pageTitle={activePage.title}
                  voiceScript={activePage.content}
                  isTeacher={isTeacher}
                />

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-sky-500">
                    {activePage.type === 'intro' ? 'تمهيد ومدخل' :
                     activePage.type === 'model' ? 'استكشاف النموذج ثلاثي الأبعاد' :
                     activePage.type === 'predict' ? 'توقّع ثم اكشف' :
                     activePage.type === 'practice' ? 'تطبيق عملي' : 'خلاصة المفهوم'}
                    {' · '}
                    صفحة {currentPageIndex + 1} من {pages.length}
                  </div>
                  <h3 className="text-lg font-bold tracking-tight">
                    {activePage.title}
                  </h3>
                </div>

                <div className={`leading-relaxed space-y-3 ${fontClass} ${
                  themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  <p>{activePage.content}</p>

                  {activePage.ltrSnippet && (
                    <div className="p-3 rounded-xl bg-slate-900 border border-white/10 text-sky-300 font-mono text-xs text-left" dir="ltr">
                      {activePage.ltrSnippet}
                    </div>
                  )}
                </div>

                {activePage.type === 'predict' || activePage.type === 'practice' ? (
                  <div className="pt-2">
                    <PredictAndDiscoverFlap
                      question={activePage.prediction?.question || 'سؤال التوقع'}
                      options={activePage.prediction?.options || []}
                      correctExplanation={activePage.prediction?.correctExplanation || ''}
                      flapSecretNote={activePage.prediction?.flapSecretNote || ''}
                      onAttempt={(_text, isCorr) => {
                        if (!isMuted) playHapticAudio(isCorr ? 'correct' : 'click');
                      }}
                    />
                  </div>
                ) : null}

                {activePage.variableController && (
                  <div className="pt-2">
                    <CauseEffectController
                      label={activePage.variableController.label}
                      min={activePage.variableController.min}
                      max={activePage.variableController.max}
                      step={activePage.variableController.step}
                      value={variableValue}
                      onChange={(val) => {
                        setVariableValue(val);
                        if (!isMuted) playHapticAudio('click');
                      }}
                      liveSentence={activePage.variableController.steps?.find(s => s.value === variableValue)?.statement || activePage.content}
                      liveDescription={activePage.variableController.steps?.find(s => s.value === variableValue)?.description || ''}
                    />
                  </div>
                )}
              </div>

              {/* Group 3: Student Page Navigation Bar */}
              <div className="pt-4 mt-6 border-t border-slate-500/15 flex items-center justify-between gap-3">
                <button
                  onClick={() => handlePageChange(currentPageIndex - 1)}
                  disabled={currentPageIndex === 0}
                  className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <ArrowRight size={15} />
                  <span>الصفحة السابقة</span>
                </button>

                <button
                  onClick={() => setShowTocDrawer(true)}
                  className="flex-1 max-w-[140px] flex flex-col items-center gap-1.5 cursor-pointer"
                  title="انتقال إلى صفحة محددة من الفهرس"
                >
                  <span className="text-xs font-bold tabular-nums" dir="ltr">
                    {currentPageIndex + 1} / {pages.length}
                  </span>
                  <div className="w-full h-1 bg-slate-700/40 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-500 rounded-full transition-all duration-300"
                      style={{ width: `${((currentPageIndex + 1) / pages.length) * 100}%` }}
                    />
                  </div>
                </button>

                <button
                  onClick={() => handlePageChange(currentPageIndex + 1)}
                  disabled={currentPageIndex === pages.length - 1}
                  className="h-10 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <span>الصفحة التالية</span>
                  <ArrowLeft size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Table of Contents Drawer */}
      {showTocDrawer && (
        <div className="absolute inset-0 z-40 bg-black/80 backdrop-blur-sm flex justify-end animate-fadeIn">
          <div className="w-80 h-full bg-[#070e24] border-r border-cyan-500/30 p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-cyan-400" />
                  <h4 className="text-sm font-black text-white">فهرس صفحات الدرس</h4>
                </div>
                <button
                  onClick={() => setShowTocDrawer(false)}
                  className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-2">
                {pages.map((p, idx) => {
                  const isCurrent = idx === currentPageIndex;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        handlePageChange(idx);
                        setShowTocDrawer(false);
                      }}
                      className={`w-full p-3 rounded-2xl text-right transition-all flex items-start gap-3 border ${
                        isCurrent
                          ? 'bg-cyan-500/20 border-cyan-500 text-white font-bold shadow-lg'
                          : 'bg-slate-900/60 border-white/5 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                        isCurrent ? 'bg-cyan-500 text-black' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="text-xs block font-bold truncate">{p.title}</span>
                        <span className="text-[10px] text-slate-400 block truncate mt-0.5">
                          صفحة {p.source} • {p.type}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 text-center">
              <span className="text-[11px] text-slate-400 font-bold">بوابة بيرق — الكتاب الحي 🌌</span>
            </div>
          </div>
        </div>
      )}

      {/* Report Issue Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#070e24] border border-cyan-500/40 rounded-3xl p-5 max-w-md w-full text-white space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                <h4 className="text-sm font-black text-white">الإبلاغ عن ملاحظة في الدرس</h4>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="p-1 rounded-lg bg-slate-800 text-slate-300"
              >
                <X size={16} />
              </button>
            </div>

            {reportSubmitted ? (
              <div className="p-6 bg-emerald-950/40 border border-emerald-500/40 rounded-2xl text-center space-y-2">
                <Check className="w-8 h-8 text-emerald-400 mx-auto" />
                <h5 className="text-xs font-bold text-white">تم إرسال الملاحظة بنجاح إلى الأستاذ!</h5>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-300">
                  سيصل تنبيه بملاحظتك فوراً لأستاذ المادة لمراجعة الصفحة وتصحيح أي خطأ مطبعي أو علمي.
                </p>

                <textarea
                  rows={4}
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder="اكتب ملاحظتك هنا (مثال: هناك خطأ مطبعي في الخيار الثاني ص 14)..."
                  className="w-full p-3 rounded-xl bg-slate-900 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
                />

                <button
                  type="button"
                  onClick={handleSendReport}
                  disabled={!reportNote.trim()}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-40 text-xs font-bold text-white shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send size={15} />
                  <span>إرسال الملاحظة للأستاذ 🚀</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
