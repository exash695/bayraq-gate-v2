import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Book3DScene } from './Book3DScene';
import { PredictAndDiscoverFlap } from './PredictAndDiscoverFlap';
import { CauseEffectController } from './CauseEffectController';
import { TeacherMisconceptionStats, StudentAttemptRecord } from './TeacherMisconceptionStats';
import { synthesizeUniversalSpatialBlueprint, UniversalSpatialBlueprint, HologramNode } from './aiUniversalAnalyzer';
import { exportLivingBookToOfflineHtml, downloadLivingBookHtml } from '../../utils/livingBookHtmlExporter';

// Tactile Sound Synthesizer via Web Audio API (Zero external MP3 dependencies)
function playHapticSound(type: 'page' | 'flap' | 'correct' | 'click' | 'explode') {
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
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.18);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === 'flap') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.12);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'correct') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'explode') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.22);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  } catch (e) {}
}

export interface LivingBook3DProps {
  pages?: any[];
  activePageIndex?: number;
  initialTeacherMode?: boolean;
  customLessonTitle?: string;
  customLessonText?: string;
  customBlueprint?: UniversalSpatialBlueprint;
  onClose?: () => void;
}

export const LivingBook3D: React.FC<LivingBook3DProps> = ({
  pages,
  activePageIndex: propPageIndex,
  initialTeacherMode = false,
  customLessonTitle,
  customLessonText,
  customBlueprint,
  onClose
}) => {
  // Rich universal fallback pages across various intellectual domains
  const fallbackPages = useMemo(
    () => [
      {
        id: 'p1',
        title: 'قواعد اللغة العربية: إعراب المثنى والفاعل',
        subtitle: 'الميزان النحوي للكلمة والجملة',
        rawText: 'الفاعل اسم مرفوع تقدمه فعل ودل على من فعل الفعل. يرفع المثنى بالألف مثل: تفوق الطالبان في الامتحان. الخطأ الشائع عند الطلاب هو نصب أو جر الفاعل بالياء (تفوق الطالبين). الفاعل دائماً مرفوع.',
        structuredContent: [
          { type: 'heading', title: 'علامة رفع المثنى' },
          { type: 'law', content: 'يرفع الفاعل بالألف إذا كان مثنى (الطالبانِ)، وتكون النون مكسورة دائماً.' }
        ]
      },
      {
        id: 'p2',
        title: 'تاريخ الحضارات: معركة القادسية والتحول التاريخي',
        subtitle: 'التسلسل الاستراتيجي للوقائع الكبرى',
        rawText: 'تعد معركة القادسية سنة 15 هـ مفصلاً استراتيجياً حاسماً أنهى الوجود الساساني وفتح بلاد الرافدين. الخطأ الشائع حصر النصر في بطولات فردية وتجاهل التخطيط العسكري المحكم وقيادة سعد بن أبي وقاص وتماسك الجند.',
        structuredContent: [
          { type: 'heading', title: 'أبعاد معركة القادسية' },
          { type: 'law', content: 'التحول التاريخي لا تصنعه الصدف، بل الرؤية الاستراتيجية والإيمان بالهدف.' }
        ]
      },
      {
        id: 'p3',
        title: 'التربية الإسلامية: فقه المعاملات وشروط البيع',
        subtitle: 'أركان العقد وميزان العدالة الشرعية',
        rawText: 'الأصل في المعاملات الإباحة والعدل والتراضي. يشترط لصحة البيع التراضي وأهلية المتعاقدين وكون المعقود عليه معلوماً ومقدوراً على تسليمه. الخطأ الشائع خلط الشرط بالركن أو بيع الغرر والجهالة.',
        structuredContent: [
          { type: 'heading', title: 'شروط صحة البيع' },
          { type: 'law', content: 'الشرط خارج عن ماهية العقد ولازم لصحته، أما الركن فجزء من بنيته التأسيسية.' }
        ]
      },
      {
        id: 'p4',
        title: 'المنطق والفلسفة: مغالطات الاستدلال وميزان البرهان',
        subtitle: 'قواعد التفكير النقدي السليم',
        rawText: 'القياس المنطقي الصحيح يتألف من مقدمة كبرى ومقدمة صغرى تلزمهما نتيجة يقينية حتمية. الخطأ الشائع الأكثر انتشاراً هو التعميم المتسرع أو مغالطة رجل القش بمهاجمة رأي محرف لم يقله الخصم.',
        structuredContent: [
          { type: 'heading', title: 'أركان القياس المنطقي' },
          { type: 'law', content: 'صحة النتيجة تابعة لصدق المقدمات وسلامة الرابط المنطقي بينها.' }
        ]
      },
      {
        id: 'p5',
        title: 'علوم الحاسوب: البوابات المنطقية وهندسة المعالجات',
        subtitle: 'مصفوفة الترانزستور وتدفق البيانات',
        rawText: 'تعتمد المعالجات الرقمية على بوابات المنطق الثنائي (AND, OR, NOT). البوابة المنطقية AND لا تنتج إشارة 1 إلا إذا كانت جميع المداخل 1. الخطأ الشائع الاعتقاد بأن الحاسوب يفهم الأرقام العشرية مباشرة بدلاً من النبضات الثنائية.',
        structuredContent: [
          { type: 'heading', title: 'البوابات الثنائية' },
          { type: 'law', content: 'كل عملية حاسوبية معقدة هي محصلة ملايين البوابات المنطقية الدقيقة.' }
        ]
      }
    ],
    []
  );

  const effectivePages = useMemo(() => {
    if (customLessonTitle && customLessonText) {
      return [{
        id: 'custom_lesson',
        title: customLessonTitle,
        subtitle: 'درس مخصص مولد ذاتياً',
        rawText: customLessonText,
        structuredContent: [{ type: 'law', content: customLessonText }]
      }];
    }
    return (pages && pages.length > 0) ? pages : fallbackPages;
  }, [pages, fallbackPages, customLessonTitle, customLessonText]);

  const [pageIndex, setPageIndex] = useState<number>(() => {
    if (propPageIndex !== undefined && propPageIndex >= 0 && propPageIndex < effectivePages.length) {
      return propPageIndex;
    }
    return 0;
  });

  const [isFlipping, setIsFlipping] = useState<boolean>(false);
  const [isTeacherMode, setIsTeacherMode] = useState<boolean>(initialTeacherMode);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isExploded, setIsExploded] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [selectedNode, setSelectedNode] = useState<HologramNode | null>(null);
  const [showStatsModal, setShowStatsModal] = useState<boolean>(false);
  const [studentAttempts, setStudentAttempts] = useState<StudentAttemptRecord[]>(() => {
    try {
      const saved = localStorage.getItem('living_book_attempts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Synthesize Universal Spatial Blueprint dynamically for the active page
  const activePage = effectivePages[pageIndex] || effectivePages[0];
  const blueprint: UniversalSpatialBlueprint = useMemo(() => {
    if (customBlueprint) {
      return customBlueprint;
    }
    return synthesizeUniversalSpatialBlueprint(activePage);
  }, [activePage, customBlueprint]);

  // Live Cause & Effect value
  const [variableValue, setVariableValue] = useState<number>(blueprint.variable.defaultValue);

  useEffect(() => {
    setVariableValue(blueprint.variable.defaultValue);
    setSelectedNode(null);
  }, [blueprint]);

  // Page flipping logic with sound
  const handlePageChange = (newIndex: number) => {
    if (newIndex < 0 || newIndex >= effectivePages.length || isFlipping) return;
    playHapticSound('page');
    setIsFlipping(true);
    setPageIndex(newIndex);
    setTimeout(() => {
      setIsFlipping(false);
    }, 450);
  };

  const handleAttempt = (optionText: string, isCorrect: boolean, isMisconception: boolean) => {
    if (isCorrect) {
      playHapticSound('correct');
    } else {
      playHapticSound('click');
    }

    const record: StudentAttemptRecord = {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleTimeString('ar-IQ'),
      pageNumber: pageIndex + 1,
      question: blueprint.prediction.question,
      selectedOption: optionText,
      isCorrect,
      isMisconception
    };

    setStudentAttempts((prev) => {
      const updated = [...prev, record];
      try {
        localStorage.setItem('living_book_attempts', JSON.stringify(updated.slice(-100)));
      } catch (e) {}
      return updated;
    });
  };

  const containerRef = useRef<HTMLDivElement>(null);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
    playHapticSound('click');
  };

  const handleExportOfflineHtml = async () => {
    playHapticSound('click');
    setIsExporting(true);
    try {
      const blob = await exportLivingBookToOfflineHtml(blueprint);
      const safeTitle = (blueprint.lessonTitle || 'درس_الكتاب_الحي').replace(/[^a-zA-Z0-9\u0621-\u064A_-]/g, '_');
      downloadLivingBookHtml(blob, `الكتاب_الحي_${safeTitle}.html`);
    } catch (err) {
      console.error('Error exporting offline HTML:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-2xl overflow-hidden bg-[#030611] border border-cyan-500/30 text-white font-sans transition-all duration-300 flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : 'min-h-[850px] shadow-[0_0_50px_rgba(0,240,255,0.1)]'
      }`}
      dir="rtl"
    >
      {/* Top Header / Control Bar */}
      <div className="bg-[#080d1f]/95 backdrop-blur-md px-4 py-3 border-b border-cyan-500/20 flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center text-xl shadow-lg shadow-cyan-500/25">
            🌌
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-200 to-white">
                الكتاب الحي (The Living Book)
              </h2>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold">
                هولوجرام 3D توليدي
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {blueprint.subjectTitle} • {blueprint.domainName}
            </p>
          </div>
        </div>

        {/* Center / Action Controls */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Explode 3D View Toggle */}
          <button
            type="button"
            onClick={() => {
              playHapticSound('explode');
              setIsExploded(!isExploded);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${
              isExploded
                ? 'bg-amber-500 border-amber-300 text-slate-950 font-black shadow-lg shadow-amber-500/30'
                : 'bg-slate-800/90 hover:bg-slate-800 border-slate-700 text-amber-300'
            }`}
            title="تفكيك جميع أجزاء المجسم في الفضاء لفحص العلاقات"
          >
            <span>💥</span>
            <span>{isExploded ? 'تجميع المجسم' : 'تفكيك المجسم (Explode)'}</span>
          </button>

          {/* Teacher Smart Board Mode */}
          <button
            type="button"
            onClick={() => {
              playHapticSound('click');
              setIsTeacherMode(!isTeacherMode);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${
              isTeacherMode
                ? 'bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-600/30 font-black'
                : 'bg-slate-800/90 hover:bg-slate-800 border-slate-700 text-purple-300'
            }`}
            title="وضع السبورة الذكية للمعلم (إخفاء الحلول)"
          >
            <span>📺</span>
            <span>{isTeacherMode ? 'وضع السبورة: مفعّل' : 'وضع السبورة'}</span>
          </button>

          {/* Teacher Misconception Radar */}
          <button
            type="button"
            onClick={() => {
              playHapticSound('click');
              setShowStatsModal(true);
            }}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 flex items-center gap-1.5 transition-all cursor-pointer"
            title="رادار تشخيص الأخطاء الشائعة"
          >
            <span>📊</span>
            <span>رادار الأخطاء ({studentAttempts.length})</span>
          </button>

          {/* Standalone Offline HTML Exporter */}
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportOfflineHtml}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border border-emerald-400/40 flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
            title="تصدير ملف HTML يعمل بدون إنترنت على أي جهاز"
          >
            <span>{isExporting ? '⏳' : '💾'}</span>
            <span>{isExporting ? 'جار التصدير...' : 'تحميل HTML (بدون إنترنت)'}</span>
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs transition-all cursor-pointer"
            title="ملء الشاشة"
          >
            {isFullscreen ? '⤢ تصغير' : '⤢ ملء الشاشة'}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-red-950 hover:text-red-300 text-slate-400 border border-slate-700 text-xs transition-all cursor-pointer"
              title="إغلاق"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Main Split View: 3D Holographic Viewport + Cognitive Panels */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative overflow-hidden">
        {/* 3D WebGL Canvas Viewport */}
        <div className="flex-1 relative bg-gradient-to-b from-[#030611] via-[#060c22] to-[#040817] min-h-[440px] lg:min-h-full flex flex-col">
          {/* Top Holographic Topic Banner */}
          <div className="absolute top-3.5 left-3.5 z-10 bg-slate-950/80 backdrop-blur-md px-3.5 py-2 rounded-xl border border-cyan-500/30 text-xs text-cyan-200 flex items-center gap-2 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span className="font-bold">{blueprint.coreEntity.name}</span>
            <span className="text-[10px] text-white/50">({blueprint.domainName})</span>
          </div>

          {/* Selected Node Details Popup Card */}
          {selectedNode && (
            <div className="absolute top-16 left-3.5 z-20 max-w-sm bg-slate-900/90 backdrop-blur-md p-3.5 rounded-xl border border-cyan-500/40 shadow-2xl animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-1.5 border-b border-white/10 mb-2">
                <span className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                  <span>💎</span>
                  <span>{selectedNode.label}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedNode(null)}
                  className="text-white/40 hover:text-white text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{selectedNode.description}</p>
            </div>
          )}

          {/* Actual Procedural 3D Scene */}
          <div className="flex-1 w-full h-full relative">
            <Book3DScene
              blueprint={blueprint}
              variableValue={variableValue}
              isFlipping={isFlipping}
              isTeacherMode={isTeacherMode}
              isExploded={isExploded}
              onNodeClick={(node) => {
                playHapticSound('click');
                setSelectedNode(node);
              }}
            />
          </div>

          {/* Bottom Page Navigation Controls */}
          {effectivePages.length > 1 && (
            <div className="p-3 bg-slate-950/90 backdrop-blur-md border-t border-cyan-500/20 flex items-center justify-between z-10 shrink-0">
              <button
                type="button"
                disabled={pageIndex <= 0 || isFlipping}
                onClick={() => handlePageChange(pageIndex - 1)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-cyan-600 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed text-xs font-black text-cyan-300 border border-cyan-500/30 flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <span>▶ الدرس السابق</span>
              </button>

              <div className="flex items-center gap-1.5">
                {effectivePages.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePageChange(idx)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                      idx === pageIndex
                        ? 'bg-cyan-500 text-slate-950 font-black shadow-lg shadow-cyan-500/40 scale-105'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={pageIndex >= effectivePages.length - 1 || isFlipping}
                onClick={() => handlePageChange(pageIndex + 1)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-cyan-600 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed text-xs font-black text-cyan-300 border border-cyan-500/30 flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <span>الدرس التالي ◀</span>
              </button>
            </div>
          )}
        </div>

        {/* Side Panel: Pedagogical Flap & Dynamic Cause-Effect Controller */}
        <div className="w-full lg:w-[460px] xl:w-[500px] bg-[#050816]/95 border-t lg:border-t-0 lg:border-r border-cyan-500/20 p-4 overflow-y-auto space-y-4 shrink-0 flex flex-col justify-start">
          {/* Lesson Overview Card */}
          <div className="bg-[#0b1228] border border-white/10 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                {blueprint.domainName}
              </span>
              <span className="text-[10px] text-white/40">توليد فراغي حي</span>
            </div>
            <h3 className="text-base font-black text-white mb-1.5">{blueprint.lessonTitle}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{blueprint.coreEntity.description}</p>
          </div>

          {/* 1. Predict and Discover Tactile Flap */}
          <PredictAndDiscoverFlap
            key={`predict_${pageIndex}_${blueprint.lessonTitle}`}
            question={blueprint.prediction.question}
            options={blueprint.prediction.options}
            correctExplanation={blueprint.prediction.correctExplanation}
            flapSecretNote={blueprint.prediction.flapSecretNote}
            isTeacherMode={isTeacherMode}
            onAttempt={handleAttempt}
          />

          {/* 2. Cause and Effect Lab Controller */}
          <CauseEffectController
            key={`cause_${pageIndex}_${blueprint.lessonTitle}`}
            label={blueprint.variable.label}
            variableName={blueprint.variable.variableName}
            value={variableValue}
            min={blueprint.variable.min}
            max={blueprint.variable.max}
            step={blueprint.variable.step}
            liveSentence={blueprint.variable.getLiveSentence(variableValue)}
            liveDescription={blueprint.variable.getLiveDescription(variableValue)}
            onChange={(val) => {
              playHapticSound('click');
              setVariableValue(val);
            }}
            isTeacherMode={isTeacherMode}
          />
        </div>
      </div>

      {/* Teacher Misconception Stats Modal */}
      {showStatsModal && (
        <TeacherMisconceptionStats
          attempts={studentAttempts}
          onClear={() => {
            setStudentAttempts([]);
            try {
              localStorage.removeItem('living_book_attempts');
            } catch (e) {}
          }}
          onClose={() => setShowStatsModal(false)}
        />
      )}
    </div>
  );
};
