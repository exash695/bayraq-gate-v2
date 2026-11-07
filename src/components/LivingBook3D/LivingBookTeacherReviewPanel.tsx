import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Edit3,
  RefreshCw,
  Layers,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Check,
  FileText,
  AlertTriangle,
  Eye
} from 'lucide-react';
import {
  extractSectionsFromBookHtml,
  reorderBookSection,
  deleteBookSection,
  updateBookSectionContent,
  replaceVisualAssetInBookHtml,
  regenerateSingleBookSection,
  BookEditableSection,
  EditableSubElement
} from '../../utils/livingBookSectionEditor';
import {
  getAllBairaqVisualAssets,
  BairaqVisualAssetRecord
} from '../../utils/livingBookScientificEngine';

interface LivingBookTeacherReviewPanelProps {
  htmlContent: string;
  lessonTitle: string;
  subject: string;
  grade: string;
  teacherName: string;
  isApprovedAndPublished?: boolean;
  onUpdateHtml: (newHtml: string, updatedAsset?: BairaqVisualAssetRecord) => void;
  onSaveAsDraft?: () => void;
  onApproveAndPublish: () => void;
  onClosePanel?: () => void;
}

export const LivingBookTeacherReviewPanel: React.FC<LivingBookTeacherReviewPanelProps> = ({
  htmlContent,
  lessonTitle,
  subject,
  grade,
  teacherName,
  isApprovedAndPublished = false,
  onUpdateHtml,
  onSaveAsDraft,
  onApproveAndPublish,
  onClosePanel
}) => {
  const sections = useMemo(() => extractSectionsFromBookHtml(htmlContent), [htmlContent]);
  const approvedAssets = useMemo(() => getAllBairaqVisualAssets(), []);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const activeSection: BookEditableSection | null =
    sections[selectedIdx] || sections[0] || null;

  // Text & Label Editing States for Active Section
  const [editKicker, setEditKicker] = useState<string>('');
  const [editTitle, setEditTitle] = useState<string>('');
  const [editSubtitle, setEditSubtitle] = useState<string>('');
  const [editLead, setEditLead] = useState<string>('');
  const [editSubElements, setEditSubElements] = useState<EditableSubElement[]>([]);

  // Partial Regeneration State
  const [regenInstruction, setRegenInstruction] = useState<string>('');
  const [isRegeneratingSection, setIsRegeneratingSection] = useState<boolean>(false);

  // Asset Swap State
  const [selectedSwapAssetId, setSelectedSwapAssetId] = useState<string>('');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [teacherCheckedPreview, setTeacherCheckedPreview] = useState<boolean>(isApprovedAndPublished);

  useEffect(() => {
    if (activeSection) {
      setEditKicker(activeSection.kicker);
      setEditTitle(activeSection.title);
      setEditSubtitle(activeSection.subtitle);
      setEditLead(activeSection.leadParagraph);
      setEditSubElements(activeSection.subElements.map((item) => ({ ...item })));
    }
  }, [activeSection?.pageIndex, activeSection?.title, htmlContent]);

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    const updatedHtml = reorderBookSection(htmlContent, index, targetIdx, lessonTitle, subject);
    onUpdateHtml(updatedHtml);
    setSelectedIdx(targetIdx);
    showToast(`تم تعديل ترتيب القسم إلى الصفحة رقم (${targetIdx + 1}).`);
  };

  const handleDeleteSection = (index: number) => {
    if (sections.length <= 1) {
      showToast('لا يمكن حذف الصفحة الوحيدة المتبقية في الدرس.');
      return;
    }
    const deletedTitle = sections[index]?.title || `القسم ${index + 1}`;
    const updatedHtml = deleteBookSection(htmlContent, index, lessonTitle, subject);
    onUpdateHtml(updatedHtml);
    setSelectedIdx(Math.max(0, index - 1));
    showToast(`تم حذف القسم «${deletedTitle}» وإعادة ترقيم صفحات الدرس.`);
  };

  const handleSaveTextEdits = () => {
    if (!activeSection) return;
    const updatedHtml = updateBookSectionContent(
      htmlContent,
      activeSection.pageIndex,
      {
        kicker: editKicker,
        title: editTitle,
        subtitle: editSubtitle,
        leadParagraph: editLead,
        updatedSubElements: editSubElements
      },
      lessonTitle,
      subject
    );
    onUpdateHtml(updatedHtml);
    showToast(`تم حفظ تعديلات النصوص والتسميات في «${editTitle}» بنجاح.`);
  };

  const handleDeleteSubElement = (subIdx: number) => {
    if (!activeSection) return;
    const updatedHtml = updateBookSectionContent(
      htmlContent,
      activeSection.pageIndex,
      {
        deleteSubElementIndex: subIdx
      },
      lessonTitle,
      subject
    );
    onUpdateHtml(updatedHtml);
    showToast('تم حذف العنصر الفرعي غير المناسب من الصفحة.');
  };

  const handleSwapVisualAsset = (assetId: string) => {
    setSelectedSwapAssetId(assetId);
    const chosen = approvedAssets.find((a) => a.id === assetId);
    if (!chosen) return;
    const updatedHtml = replaceVisualAssetInBookHtml(
      htmlContent,
      chosen,
      lessonTitle,
      subject,
      grade,
      teacherName
    );
    onUpdateHtml(updatedHtml, chosen);
    showToast(`تم استبدال الأصل البصري بـ «${chosen.nameAr}» (${chosen.licenseType}) مع الحفاظ على تعديلاتك النصية.`);
  };

  const handleRegenerateSingleSection = async () => {
    if (!activeSection || isRegeneratingSection) return;
    setIsRegeneratingSection(true);
    try {
      const updatedHtml = await regenerateSingleBookSection({
        currentHtml: htmlContent,
        sectionIndex: activeSection.pageIndex,
        teacherInstruction: regenInstruction,
        lessonTitle,
        subject,
        grade,
        teacherName,
        preferredAssetId: selectedSwapAssetId || undefined
      });
      onUpdateHtml(updatedHtml);
      setRegenInstruction('');
      showToast(`تمت إعادة توليد القسم «${activeSection.roleLabelAr}» فقط دون المساس ببقية صفحات الدرس!`);
    } finally {
      setIsRegeneratingSection(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#080e1e] text-white border-l border-cyan-500/25 overflow-hidden" dir="rtl">
      {/* Header */}
      <div className="px-4 py-3 bg-gradient-to-l from-[#0d1936] to-[#080e1e] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
            <Edit3 size={16} />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-white">
              استوديو معاينة وتدقيق المعلم (المرحلة التاسعة)
            </h3>
            <p className="text-[10px] text-slate-400">
              عدّل الترتيب والنصوص، استبدل المجسم، أو أعد توليد قسم محدد قبل اعتماد النشر للطلاب
            </p>
          </div>
        </div>
        {onClosePanel && (
          <button
            type="button"
            onClick={onClosePanel}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-300 cursor-pointer"
          >
            طي اللوحة
          </button>
        )}
      </div>

      {/* Toast Feedback */}
      {feedbackBanner && (
        <div className="px-4 py-2 bg-emerald-500/20 border-b border-emerald-400/40 text-emerald-200 text-[11px] font-bold flex items-center gap-2 shrink-0">
          <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
          <span>{feedbackBanner}</span>
        </div>
      )}

      {/* Scrollable Editor Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* 1. Replace Visual Asset Card (استبدال أصل بصري بأصل آخر) */}
        <div className="p-3.5 rounded-2xl bg-[#0c162d] border border-cyan-500/30 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
              <Layers size={14} />
              <span>1. استبدال الأصل البصري / المجسم ثلاثي الأبعاد:</span>
            </span>
            <span className="text-[10px] text-emerald-300 font-bold">
              الأصول المعتمدة ({approvedAssets.length})
            </span>
          </div>
          <select
            value={selectedSwapAssetId}
            onChange={(e) => handleSwapVisualAsset(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
          >
            <option value="">اختر مجسماً أو رسماً علمياً معتمداً لاستبداله فوراً...</option>
            {approvedAssets.map((asset) => (
              <option key={asset.id} value={asset.id}>
                {asset.nameAr} — [{asset.scientificDomain} • {asset.assetType.toUpperCase()} • {asset.licenseType}]
              </option>
            ))}
          </select>
        </div>

        {/* 2. Reorder & Delete Sections List (تعديل ترتيب العناصر وحذف عنصر غير مناسب) */}
        <div className="p-3.5 rounded-2xl bg-[#0c162d] border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-amber-300">
              2. صفحات وأقسام الدرس ({sections.length}) — الترتيب والحذف:
            </span>
            <span className="text-[10px] text-slate-400">اضغط على أي قسم لتحرير نصوصه</span>
          </div>

          <div className="space-y-1.5">
            {sections.map((sec, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <div
                  key={`${sec.pageIndex}-${sec.title}`}
                  onClick={() => setSelectedIdx(idx)}
                  className={`p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400 text-white'
                      : 'bg-[#060b18] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-black">
                        ص {idx + 1}
                      </span>
                      <span className="text-xs font-bold truncate">{sec.title}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">{sec.roleLabelAr}</div>
                  </div>

                  {/* Reorder Up/Down & Delete Section Controls */}
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveSection(idx, -1)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 cursor-pointer"
                      title="نقل للأعلى"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => handleMoveSection(idx, 1)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 cursor-pointer"
                      title="نقل للأسفل"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={sections.length <= 1}
                      onClick={() => handleDeleteSection(idx)}
                      className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 disabled:opacity-30 text-rose-300 cursor-pointer"
                      title="حذف هذا القسم غير المناسب"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Edit Texts & Labels of Active Section (تعديل النصوص والتسميات) */}
        {activeSection && (
          <div className="p-3.5 rounded-2xl bg-[#0c162d] border border-white/10 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-black text-emerald-300">
                3. تعديل نصوص وتسميات (ص {activeSection.pageNumber}: {activeSection.roleLabelAr})
              </span>
              <button
                type="button"
                onClick={handleSaveTextEdits}
                className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Check size={13} />
                <span>تطبيق التعديلات</span>
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">الشارة العلوية (Kicker):</label>
                <input
                  type="text"
                  value={editKicker}
                  onChange={(e) => setEditKicker(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[#050914] border border-white/15 text-white text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">عنوان الصفحة الرئيسي:</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[#050914] border border-white/15 text-white text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">الوصف التمهيدي (Subtitle):</label>
                <textarea
                  rows={2}
                  value={editSubtitle}
                  onChange={(e) => setEditSubtitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[#050914] border border-white/15 text-white text-xs"
                />
              </div>

              {editLead && (
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">نص الشرح العلمي الأساسي:</label>
                  <textarea
                    rows={3}
                    value={editLead}
                    onChange={(e) => setEditLead(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-[#050914] border border-white/15 text-white text-xs"
                  />
                </div>
              )}

              {/* Sub-elements / Terms / Objectives editor & delete */}
              {editSubElements.length > 0 && (
                <div className="pt-2 border-t border-white/10 space-y-2">
                  <div className="text-[10px] text-cyan-300 font-bold">
                    المصطلحات / التسميات الفرعية في هذه الصفحة (يمكنك تعديلها أو حذف غير المناسب):
                  </div>
                  {editSubElements.map((sub, sIdx) => (
                    <div
                      key={sIdx}
                      className="p-2 rounded-xl bg-[#060b18] border border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={sub.label}
                          onChange={(e) => {
                            const next = [...editSubElements];
                            next[sIdx] = { ...next[sIdx], label: e.target.value };
                            setEditSubElements(next);
                          }}
                          className="flex-1 px-2 py-1 rounded bg-[#050914] border border-white/10 text-[11px] font-bold text-amber-300"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteSubElement(sIdx)}
                          className="p-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                          title="حذف هذا العنصر الفرعي"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={sub.detail}
                        onChange={(e) => {
                          const next = [...editSubElements];
                          next[sIdx] = { ...next[sIdx], detail: e.target.value };
                          setEditSubElements(next);
                        }}
                        className="w-full px-2 py-1 rounded bg-[#050914] border border-white/10 text-[11px] text-slate-200"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Regenerate Single Section without regenerating the whole lesson (إعادة توليد جزء معين دون إعادة إنشاء الدرس كاملًا) */}
        {activeSection && (
          <div className="p-3.5 rounded-2xl bg-[#0c162d] border border-purple-500/30 space-y-2.5 text-xs">
            <div className="font-black text-purple-300 flex items-center gap-1.5">
              <RefreshCw size={14} />
              <span>4. إعادة توليد هذا الجزء فقط (ص {activeSection.pageNumber}) دون إعادة إنشاء الدرس كاملاً:</span>
            </div>
            <input
              type="text"
              value={regenInstruction}
              onChange={(e) => setRegenInstruction(e.target.value)}
              placeholder="توجيه اختياري لإعادة التوليد (مثال: ركز على وظيفة الصمامات وأضف مثالاً مبسطاً)..."
              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white text-xs"
            />
            <button
              type="button"
              disabled={isRegeneratingSection}
              onClick={handleRegenerateSingleSection}
              className="w-full py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={14} className={isRegeneratingSection ? 'animate-spin' : ''} />
              <span>
                {isRegeneratingSection
                  ? 'جاري إعادة توليد هذا القسم...'
                  : `إعادة توليد «${activeSection.roleLabelAr}» فقط ↻`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* 5. Mandatory Teacher Approval & Publish Gatekeeper Footer (لا تنشر درسًا لم يعتمدْه المعلم) */}
      <div className="p-3.5 bg-[#060a15] border-t border-white/10 space-y-2.5 shrink-0">
        <label className="flex items-start gap-2 cursor-pointer select-none text-[11px] text-slate-200 bg-amber-500/10 border border-amber-500/30 p-2.5 rounded-xl">
          <input
            type="checkbox"
            checked={teacherCheckedPreview}
            onChange={(e) => setTeacherCheckedPreview(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-emerald-500 shrink-0"
          />
          <span>
            أؤكد أنني قمت بمعاينة صفحات الدرس وتجربة تدوير المجسمات والتفاعل معها ومراجعة النصوص، وأعتمد نشر هذا الدرس للطلاب.
          </span>
        </label>

        <div className="flex items-center gap-2">
          {onSaveAsDraft && (
            <button
              type="button"
              onClick={onSaveAsDraft}
              className="flex-1 py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileText size={14} className="text-amber-400" />
              <span>حفظ كمسودة (بدون نشر)</span>
            </button>
          )}

          <button
            type="button"
            disabled={!teacherCheckedPreview}
            onClick={onApproveAndPublish}
            className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            <ShieldCheck size={16} />
            <span>اعتماد الدرس ونشره للطلاب ✓</span>
          </button>
        </div>
      </div>
    </div>
  );
};
