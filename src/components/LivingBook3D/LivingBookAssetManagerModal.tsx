import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Search,
  ShieldCheck,
  ShieldAlert,
  Plus,
  Trash2,
  Edit3,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Globe,
  BookOpen,
  Sparkles,
  RefreshCw,
  Check,
  Sliders,
  ExternalLink,
  Smartphone,
  Award,
  FileText,
  Filter
} from 'lucide-react';
import { LivingBookLesson } from './livingBookTypes';
import {
  BairaqVisualAssetRecord,
  BairaqAssetType,
  BairaqLicenseType,
  BairaqSourceId,
  BairaqAssetApprovalStatus,
  BairaqAiAssetSelectionLog,
  getAllManagedBairaqAssets,
  getAllBairaqVisualAssets,
  getAllBairaqAssetSources,
  registerBairaqVisualAsset,
  updateBairaqVisualAsset,
  deleteBairaqVisualAsset,
  approveAndVerifyBairaqAsset,
  setBairaqAssetApprovalStatus,
  resetBairaqAssetLibraryToDefaults,
  getBairaqAiSelectionLogs,
  reviewBairaqAiSelectionItem,
  buildPedagogicalBlueprint,
  generateWorldClassLivingBookHtml,
  SCIENTIFIC_ASSET_CATALOG
} from '../../utils/livingBookScientificEngine';
import { repairAndEnhanceBookHtml } from '../../utils/livingBookHtmlRepair';

interface LivingBookAssetManagerModalProps {
  onClose: () => void;
  lessons?: LivingBookLesson[];
  onOpenLesson?: (lesson: LivingBookLesson) => void;
  onUpdateLessonAsset?: (lessonId: string, newAsset: BairaqVisualAssetRecord) => void;
  reviewerName?: string;
}

const ASSET_TYPE_LABELS: Record<BairaqAssetType, string> = {
  '3d': 'مجسم ثلاثي الأبعاد (3D GLB/WebGL)',
  svg: 'رسم علمي متجهي (SVG)',
  illustration: 'لوحة توضيحية علمية عالية الجودة',
  diagram: 'مخطط وخريطة مفاهيم',
  chart: 'رسم بياني تفاعلي',
  geometry: 'عنصر هندسي وفضاء إحداثي',
  simulation: 'نموذج ومحاكاة تفاعلية',
  licensed_image: 'صورة تعليمية مرخصة',
  material_lighting: 'ملف خامات ومواد وإضاءة PBR'
};

const SCIENTIFIC_DOMAINS = [
  'all',
  'علم الأحياء',
  'الكيمياء',
  'الفيزياء',
  'الرياضيات',
  'العلوم العامة',
  'الجغرافيا وعلوم الأرض'
];

export const LivingBookAssetManagerModal: React.FC<LivingBookAssetManagerModalProps> = ({
  onClose,
  lessons = [],
  onOpenLesson,
  onUpdateLessonAsset,
  reviewerName = 'مشرف المحتوى العلمي — بوابة بيرق'
}) => {
  // Refresh counter to trigger re-reads from the managed store
  const [refreshTick, setRefreshTick] = useState<number>(0);
  const triggerRefresh = () => setRefreshTick((t) => t + 1);

  const allManagedAssets = useMemo(() => getAllManagedBairaqAssets(), [refreshTick]);
  const activeEngineAssets = useMemo(() => getAllBairaqVisualAssets(), [refreshTick]);
  const allSources = useMemo(() => getAllBairaqAssetSources(), []);
  const aiSelectionLogs = useMemo(() => getBairaqAiSelectionLogs(), [refreshTick]);

  // Active Top-Level Tab
  const [activeTab, setActiveTab] = useState<'catalog' | 'ai_review' | 'add_asset' | 'sources'>('catalog');

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedApproval, setSelectedApproval] = useState<'all' | 'approved_verified' | 'pending_external' | 'rejected'>('all');
  const [selectedSource, setSelectedSource] = useState<string>('all');

  // Selected Asset for Inspector & Live 3D Preview
  const [selectedAssetId, setSelectedAssetId] = useState<string>(() => allManagedAssets[0]?.id || '');
  const selectedAsset = useMemo(
    () => allManagedAssets.find((a) => a.id === selectedAssetId) || allManagedAssets[0] || null,
    [allManagedAssets, selectedAssetId]
  );

  // Live 3D/SVG Preview Mode inside Inspector
  const [showLive3DPreview, setShowLive3DPreview] = useState<boolean>(true);
  const [previewViewportMode, setPreviewViewportMode] = useState<'desktop' | 'mobile'>('desktop');

  // Edit Asset State
  const [isEditingAsset, setIsEditingAsset] = useState<boolean>(false);
  const [editDraft, setEditDraft] = useState<Partial<BairaqVisualAssetRecord>>({});
  const [editKeywordsStr, setEditKeywordsStr] = useState<string>('');
  const [editComponentsStr, setEditComponentsStr] = useState<string>('');
  const [editProcessesStr, setEditProcessesStr] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusBannerMessage, setStatusBannerMessage] = useState<string | null>(null);

  // Add New Asset Form State
  const [newAssetNameAr, setNewAssetNameAr] = useState<string>('');
  const [newAssetNameEn, setNewAssetNameEn] = useState<string>('');
  const [newAssetDescAr, setNewAssetDescAr] = useState<string>('');
  const [newAssetDomain, setNewAssetDomain] = useState<string>('علم الأحياء');
  const [newAssetType, setNewAssetType] = useState<BairaqAssetType>('3d');
  const [newAssetSourceId, setNewAssetSourceId] = useState<BairaqSourceId>('sketchfab_cc');
  const [newAssetLicense, setNewAssetLicense] = useState<BairaqLicenseType>('CC-BY-4.0');
  const [newAssetUrl, setNewAssetUrl] = useState<string>('https://sketchfab.com');
  const [newAssetAuthor, setNewAssetAuthor] = useState<string>('');
  const [newAssetCredit, setNewAssetCredit] = useState<string>('');
  const [newAssetEngineSpecId, setNewAssetEngineSpecId] = useState<string>('cell_animal_mitochondria');
  const [newAssetExternalGlbUrl, setNewAssetExternalGlbUrl] = useState<string>('');
  const [newAssetKeywords, setNewAssetKeywords] = useState<string>('');
  const [newAssetComponents, setNewAssetComponents] = useState<string>('');
  const [newAssetProcesses, setNewAssetProcesses] = useState<string>('');
  const [newAssetIsExternalPending, setNewAssetIsExternalPending] = useState<boolean>(true);

  const showToast = (msg: string) => {
    setStatusBannerMessage(msg);
    setTimeout(() => {
      setStatusBannerMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Filtered assets list
  const filteredAssets = useMemo(() => {
    return allManagedAssets.filter((asset) => {
      const q = searchQuery.trim().toLowerCase();
      const descText = (asset.description || (asset as any).descriptionAr || '').toLowerCase();
      const componentsList: string[] =
        asset.linkedConcepts?.[0]?.structuralComponents ||
        (asset as any).structuralComponents ||
        [];
      const matchesSearch =
        !q ||
        (asset.nameAr || '').toLowerCase().includes(q) ||
        (asset.nameEn || '').toLowerCase().includes(q) ||
        descText.includes(q) ||
        (asset.keywords || []).some((k) => String(k || '').toLowerCase().includes(q)) ||
        componentsList.some((c) => String(c || '').toLowerCase().includes(q));

      const matchesDomain = selectedDomain === 'all' || asset.scientificDomain === selectedDomain;
      const matchesType = selectedType === 'all' || asset.assetType === selectedType;
      const matchesSource = selectedSource === 'all' || asset.sourceId === selectedSource;

      const isApprovedVerified = (asset.approvalStatus || 'approved') === 'approved' && !asset.isExternalUnverified;
      const isPending = asset.approvalStatus === 'pending_review' || Boolean(asset.isExternalUnverified);
      const isRejected = asset.approvalStatus === 'rejected';

      const matchesApproval =
        selectedApproval === 'all' ||
        (selectedApproval === 'approved_verified' && isApprovedVerified) ||
        (selectedApproval === 'pending_external' && isPending) ||
        (selectedApproval === 'rejected' && isRejected);

      return matchesSearch && matchesDomain && matchesType && matchesSource && matchesApproval;
    });
  }, [allManagedAssets, searchQuery, selectedDomain, selectedType, selectedSource, selectedApproval]);

  // Compute lessons that use a given asset
  const getLessonsUsingAsset = (asset: BairaqVisualAssetRecord): LivingBookLesson[] => {
    const keywords = [
      asset.nameAr,
      asset.nameEn,
      asset.id,
      asset.engineSpecId || '',
      ...asset.keywords.slice(0, 4)
    ]
      .filter((k) => k && k.length >= 3)
      .map((k) => k.toLowerCase());

    return lessons.filter((lesson) => {
      const haystack = `${lesson.title} ${lesson.unit || ''} ${lesson.customHtmlCode || ''}`.toLowerCase();
      return keywords.some((kw) => haystack.includes(kw));
    });
  };

  // Build Live 3D/SVG Preview HTML for the currently selected asset
  const previewSrcDoc = useMemo(() => {
    if (!selectedAsset) return '';
    try {
      const descText = selectedAsset.description || (selectedAsset as any).descriptionAr || '';
      const comps =
        selectedAsset.linkedConcepts?.[0]?.structuralComponents ||
        (selectedAsset as any).structuralComponents ||
        [];
      const rawHtml = generateWorldClassLivingBookHtml({
        lessonTitle: selectedAsset.nameAr,
        subject: selectedAsset.scientificDomain || 'علم الأحياء',
        grade: 'السادس الإعدادي',
        sourceText: `${descText}\nالمكونات: ${comps.join('، ')}`,
        preferredAssetId: selectedAsset.engineSpecId || selectedAsset.id
      });
      return repairAndEnhanceBookHtml(rawHtml, selectedAsset.nameAr, selectedAsset.scientificDomain);
    } catch (e) {
      console.warn('Preview generation warning:', e);
      return '';
    }
  }, [selectedAsset]);

  // Begin editing selected asset
  const handleStartEdit = (asset: BairaqVisualAssetRecord) => {
    setEditDraft({
      ...asset,
      ...( { descriptionAr: asset.description || (asset as any).descriptionAr || '' } as any )
    });
    setEditKeywordsStr((asset.keywords || []).join('، '));
    setEditComponentsStr(
      (asset.linkedConcepts?.[0]?.structuralComponents || (asset as any).structuralComponents || []).join('، ')
    );
    setEditProcessesStr(
      (asset.linkedConcepts?.[0]?.functionalProcesses || (asset as any).functionalProcesses || []).join('، ')
    );
    setIsEditingAsset(true);
  };

  const handleSaveEdit = () => {
    if (!selectedAsset) return;
    const updatedKeywords = editKeywordsStr
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const updatedComponents = editComponentsStr
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const updatedProcesses = editProcessesStr
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedDesc =
      (editDraft as any).descriptionAr ||
      editDraft.description ||
      selectedAsset.description ||
      '';

    updateBairaqVisualAsset(selectedAsset.id, {
      ...editDraft,
      description: updatedDesc,
      keywords: updatedKeywords.length > 0 ? updatedKeywords : selectedAsset.keywords,
      linkedConcepts: [
        {
          conceptAr: editDraft.nameAr || selectedAsset.nameAr,
          conceptEn: editDraft.nameEn || selectedAsset.nameEn,
          structuralComponents: updatedComponents,
          functionalProcesses: updatedProcesses
        }
      ],
      ...( {
        descriptionAr: updatedDesc,
        structuralComponents: updatedComponents,
        functionalProcesses: updatedProcesses
      } as any )
    });
    setIsEditingAsset(false);
    triggerRefresh();
    showToast(`تم تحديث بيانات وتصنيف الأصل «${editDraft.nameAr || selectedAsset.nameAr}» بنجاح.`);
  };

  const handleApproveAsset = (asset: BairaqVisualAssetRecord) => {
    approveAndVerifyBairaqAsset(
      asset.id,
      reviewerName,
      'تم فحص المجسم والترخيص والمصدر واعتماده للربط التلقائي بمحرك الكتاب الحي.'
    );
    triggerRefresh();
    showToast(`تم اعتماد وتوثيق «${asset.nameAr}» وإتاحته لمحرك اختيار الأصول الذكي ✓`);
  };

  const handleSuspendAsset = (asset: BairaqVisualAssetRecord) => {
    setBairaqAssetApprovalStatus(
      asset.id,
      'pending_review',
      'تم إيقاف الربط التلقائي مؤقتاً وإعادة الأصل لقائمة المراجعة.'
    );
    triggerRefresh();
    showToast(`تم تحويل «${asset.nameAr}» إلى حالة قيد المراجعة وإيقاف اختياره تلقائياً.`);
  };

  const handleRejectAsset = (asset: BairaqVisualAssetRecord) => {
    setBairaqAssetApprovalStatus(asset.id, 'rejected', 'الأصل غير مطابق لمعايير الدقة العلمية أو الترخيص.');
    triggerRefresh();
    showToast(`تم رفض الأصل «${asset.nameAr}» وحجبه عن المحرك.`);
  };

  const handleDeleteAsset = (assetId: string, assetName: string) => {
    deleteBairaqVisualAsset(assetId);
    setConfirmDeleteId(null);
    triggerRefresh();
    const remaining = getAllManagedBairaqAssets();
    if (remaining.length > 0) {
      setSelectedAssetId(remaining[0].id);
    }
    showToast(`تم حذف الأصل «${assetName}» نهائياً من مكتبة بيرق.`);
  };

  const handleCreateNewAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssetNameAr.trim()) return;

    const newId = `bairaq_custom_${Date.now()}`;
    const parsedKeywords = newAssetKeywords
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedComponents = newAssetComponents
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedProcesses = newAssetProcesses
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const resolvedDesc =
      newAssetDescAr.trim() ||
      `أصل بصري تعليمي مخصص لموضوع ${newAssetNameAr.trim()} في مادة ${newAssetDomain}.`;
    const resolvedAuthor = newAssetAuthor.trim() || 'فريق المحتوى العلمي — بوابة بيرق';
    const resolvedCredit =
      newAssetCredit.trim() ||
      `${newAssetNameAr.trim()} — مصدر مرخص (${newAssetLicense}) عبر ${resolvedAuthor}`;

    const createdRecord: BairaqVisualAssetRecord = {
      id: newId,
      engineSpecId: newAssetEngineSpecId || 'bio_cell_structure',
      nameAr: newAssetNameAr.trim(),
      nameEn: newAssetNameEn.trim() || newAssetNameAr.trim(),
      description: resolvedDesc,
      scientificDomain: newAssetDomain as any,
      linkedConcepts: [
        {
          conceptAr: newAssetNameAr.trim(),
          conceptEn: newAssetNameEn.trim() || newAssetNameAr.trim(),
          structuralComponents: parsedComponents,
          functionalProcesses: parsedProcesses
        }
      ],
      assetType: newAssetType,
      sourceId: newAssetSourceId,
      originalSourceUrl: newAssetUrl.trim() || 'https://sketchfab.com',
      author: {
        name: resolvedAuthor,
        organization: resolvedAuthor
      },
      licenseType: newAssetLicense as any,
      attributionRequirement: {
        required: (newAssetLicense as string) !== 'CC0-1.0' && (newAssetLicense as string) !== 'Public-Domain',
        creditTextAr: resolvedCredit,
        creditTextEn: resolvedCredit
      },
      availableFormats: ['WebGL 3D', 'GLB/glTF', 'SVG Vector'],
      fileSize: { sizeKb: 48, displayLabel: '48 KB' },
      qualityLevel: {
        tier: 'high_academic',
        scoreOutOf100: 94,
        scientificReviewStatus: 'curriculum_aligned'
      },
      availableLanguages: ['ar', 'en'],
      keywords: parsedKeywords.length > 0 ? parsedKeywords : [newAssetNameAr.trim(), newAssetDomain],
      mobileSuitability: {
        rating: 'excellent',
        scoreOutOf100: 95,
        touchFriendly: true,
        lowMemoryFootprint: true,
        notesAr: 'متوافق مع الهواتف الذكية ويدعم التدوير والتقريب باللمس.'
      },
      verificationOrigin: 'verified_scientific_asset',
      approvalStatus: newAssetIsExternalPending ? 'pending_review' : 'approved',
      isExternalUnverified: newAssetIsExternalPending,
      verifiedBy: newAssetIsExternalPending ? undefined : reviewerName,
      verifiedAt: newAssetIsExternalPending ? undefined : new Date().toISOString().split('T')[0],
      externalGlbUrl: newAssetExternalGlbUrl.trim() || undefined,
      isCustomAdded: true
    };

    registerBairaqVisualAsset(createdRecord);
    triggerRefresh();
    setSelectedAssetId(createdRecord.id);
    setActiveTab('catalog');
    setNewAssetNameAr('');
    setNewAssetNameEn('');
    setNewAssetDescAr('');
    setNewAssetKeywords('');
    setNewAssetComponents('');
    setNewAssetProcesses('');
    setNewAssetExternalGlbUrl('');

    showToast(
      newAssetIsExternalPending
        ? `تمت إضافة الأصل الخارجي «${createdRecord.nameAr}» في قائمة المراجعة (لن يُتاح للمحرك حتى فحصه واعتماده).`
        : `تمت إضافة واعتماد الأصل «${createdRecord.nameAr}» مباشرة في مكتبة بيرق.`
    );
  };

  const pendingCount = allManagedAssets.filter(
    (a) => a.approvalStatus === 'pending_review' || a.isExternalUnverified
  ).length;
  const rejectedCount = allManagedAssets.filter((a) => a.approvalStatus === 'rejected').length;

  const modalContent = (
    <div
      className="fixed inset-0 z-[99999] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-hidden"
      dir="rtl"
    >
      <div className="w-full max-w-[1440px] h-[94vh] bg-[#060b16] border border-cyan-500/30 rounded-3xl shadow-[0_25px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden text-white">
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-l from-[#0b152c] via-[#091224] to-[#060b16] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/25 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shadow-lg">
              <ShieldCheck size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-white">
                  لوحة إدارة مكتبة بيرق للأصول البصرية (Bairaq Visual Assets Admin)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  المرحلة الثامنة • حوكمة الأصول والتراخيص
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                قاعدة الحوكمة الصارمة: لا يُتاح أي مجسم أو أصل خارجي لمحرك الاختيار الذكي إلا بعد معاينته وفحص ترخيصه واعتماده بشرياً هنا.
              </p>
            </div>
          </div>

          {/* KPI Counters & Close */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 size={14} />
              <span>معتمد ومتاح للمحرك: {activeEngineAssets.length}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
              <ShieldAlert size={14} />
              <span>بانتظار الفحص والاعتماد: {pendingCount}</span>
            </div>
            {rejectedCount > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[11px] font-bold text-rose-300">
                مرفوض: {rejectedCount}
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 transition-colors cursor-pointer"
              title="إغلاق لوحة الإدارة"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Toast Notification Banner */}
        {statusBannerMessage && (
          <div className="px-6 py-2.5 bg-emerald-500/20 border-b border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              <span>{statusBannerMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusBannerMessage(null)}
              className="text-[11px] text-emerald-300 hover:text-white cursor-pointer"
            >
              إخفاء
            </button>
          </div>
        )}

        {/* Navigation Tabs Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#080f1e] border-b border-white/10 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/25'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Layers size={15} />
              <span>استعراض وفحص الأصول ({allManagedAssets.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('ai_review')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'ai_review'
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Sparkles size={15} />
              <span>مراجعة اختيارات الذكاء الاصطناعي ({aiSelectionLogs.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('add_asset')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'add_asset'
                  ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Plus size={15} />
              <span>إضافة أصل بصري جديد +</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('sources')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'sources'
                  ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/25'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Globe size={15} />
              <span>سجل المصادر العالمية والتراخيص ({allSources.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              resetBairaqAssetLibraryToDefaults();
              triggerRefresh();
              showToast('تمت استعادة الضبط الافتراضي لمكتبة بيرق للأصول البصرية.');
            }}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} />
            <span>استعادة الافتراضي</span>
          </button>
        </div>

        {/* TAB 1: ASSET CATALOG, INSPECTOR, LIVE 3D PREVIEW & LICENSE AUDIT */}
        {activeTab === 'catalog' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Search & Filter Controls Row */}
            <div className="px-4 sm:px-6 py-3 bg-[#091224] border-b border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 shrink-0">
              {/* Search Box */}
              <div className="lg:col-span-4 relative">
                <Search size={15} className="absolute right-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث بالاسم العربي/الإنجليزي، المفهوم، أو المكونات..."
                  className="w-full pr-9 pl-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              {/* Filter by Domain */}
              <div className="lg:col-span-2">
                <select
                  value={selectedDomain}
                  onChange={(e) => setSelectedDomain(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#050914] border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="all">جميع المواد العلمية</option>
                  {SCIITICAL_DOMAINS_LIST.map((dom) => (
                    <option key={dom} value={dom}>
                      {dom}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter by Asset Type */}
              <div className="lg:col-span-2">
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#050914] border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="all">كل أنواع الأصول (9 فئات)</option>
                  {Object.entries(ASSET_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter by Approval / Verification Status */}
              <div className="lg:col-span-2">
                <select
                  value={selectedApproval}
                  onChange={(e) => setSelectedApproval(e.target.value as any)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#050914] border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="all">كل حالات الاعتماد</option>
                  <option value="approved_verified">✓ معتمد وموثق (متاح للمحرك)</option>
                  <option value="pending_external">⏳ أصل خارجي بانتظار المراجعة</option>
                  <option value="rejected">✕ مرفوض / محجوب</option>
                </select>
              </div>

              {/* Filter by Source */}
              <div className="lg:col-span-2">
                <select
                  value={selectedSource}
                  onChange={(e) => setSelectedSource(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#050914] border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="all">كل المصادر العالمية</option>
                  {allSources.map((src) => (
                    <option key={src.sourceId} value={src.sourceId}>
                      {src.nameAr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Master-Detail Split View */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
              {/* RIGHT COLUMN: Asset List (4 cols) */}
              <div className="lg:col-span-4 border-l border-white/10 bg-[#070d1b] overflow-y-auto p-3 space-y-2">
                {filteredAssets.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs space-y-2">
                    <Filter className="w-8 h-8 mx-auto text-slate-600" />
                    <div className="font-bold text-white">لا توجد أصول تطابق شروط البحث الحالية</div>
                    <p>جرب تغيير الفلتر أو إضافة أصل جديد إلى المكتبة.</p>
                  </div>
                ) : (
                  filteredAssets.map((asset) => {
                    const isSelected = selectedAsset?.id === asset.id;
                    const isVerifiedAndActive =
                      (asset.approvalStatus || 'approved') === 'approved' && !asset.isExternalUnverified;
                    const isPending = asset.approvalStatus === 'pending_review' || Boolean(asset.isExternalUnverified);
                    const linkedLessonsCount = getLessonsUsingAsset(asset).length;

                    return (
                      <div
                        key={asset.id}
                        onClick={() => {
                          setSelectedAssetId(asset.id);
                          setIsEditingAsset(false);
                        }}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                          isSelected
                            ? 'bg-cyan-500/15 border-cyan-400 shadow-[0_0_25px_rgba(34,211,238,0.15)]'
                            : 'bg-[#0b1428]/80 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-black text-white leading-snug">{asset.nameAr}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{asset.nameEn}</div>
                          </div>
                          {isVerifiedAndActive ? (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">
                              ✓ معتمد وموثق
                            </span>
                          ) : isPending ? (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                              ⏳ بانتظار الاعتماد
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/40 shrink-0">
                              ✕ مرفوض
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                          <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-bold">
                            {asset.scientificDomain}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 font-bold">
                            {String(asset.assetType || '3d').toUpperCase()}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300">
                            {asset.licenseType}
                          </span>
                          {linkedLessonsCount > 0 && (
                            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold">
                              مستخدم في {linkedLessonsCount} دروس
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* LEFT COLUMN: Detailed Asset Inspector, Live 3D Sandbox, License Audit & Actions (8 cols) */}
              <div className="lg:col-span-8 bg-[#050913] overflow-y-auto p-4 sm:p-6 space-y-5">
                {!selectedAsset ? (
                  <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                    اختر أصلاً من القائمة الجانبية لمعاينته وفحص ترخيصه.
                  </div>
                ) : (
                  <>
                    {/* 1. Inspector Header & Gatekeeper Status Banner */}
                    <div className="p-4 rounded-2xl bg-[#0a1326] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base sm:text-lg font-black text-white">{selectedAsset.nameAr}</h3>
                          <span className="text-xs text-slate-400 font-mono">({selectedAsset.nameEn})</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {selectedAsset.description || (selectedAsset as any).descriptionAr}
                        </p>
                      </div>

                      {/* Approval / Verification Action Buttons */}
                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {(selectedAsset.approvalStatus !== 'approved' || selectedAsset.isExternalUnverified) && (
                          <button
                            type="button"
                            onClick={() => handleApproveAsset(selectedAsset)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 cursor-pointer"
                          >
                            <CheckCircle2 size={15} />
                            <span>اعتماد وتوثيق الأصل للمحرك ✓</span>
                          </button>
                        )}

                        {selectedAsset.approvalStatus === 'approved' && !selectedAsset.isExternalUnverified && (
                          <button
                            type="button"
                            onClick={() => handleSuspendAsset(selectedAsset)}
                            className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <AlertTriangle size={14} />
                            <span>تعليق للمراجعة</span>
                          </button>
                        )}

                        {selectedAsset.approvalStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleRejectAsset(selectedAsset)}
                            className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold text-xs cursor-pointer"
                          >
                            رفض الأصل
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleStartEdit(selectedAsset)}
                          className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Edit3 size={14} />
                          <span>تحديث وتصنيف</span>
                        </button>

                        {confirmDeleteId === selectedAsset.id ? (
                          <div className="flex items-center gap-1 bg-rose-950/80 border border-rose-500/50 rounded-xl px-2 py-1">
                            <span className="text-[10px] text-rose-200 font-bold">تأكيد الحذف؟</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteAsset(selectedAsset.id, selectedAsset.nameAr)}
                              className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-black cursor-pointer"
                            >
                              نعم احذف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded bg-white/10 text-slate-300 text-[10px] cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(selectedAsset.id)}
                            className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 cursor-pointer"
                            title="حذف أصل غير مناسب"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Gatekeeper Warning if Pending External Review */}
                    {(selectedAsset.approvalStatus !== 'approved' || selectedAsset.isExternalUnverified) && (
                      <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex items-start gap-3">
                        <ShieldAlert size={20} className="text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-xs space-y-1">
                          <div className="font-black text-amber-300">
                            هذا الأصل محجوب حالياً عن محرك اختيار الأصول الذكي (قاعدة الحوكمة الصارمة)
                          </div>
                          <p className="text-slate-300 leading-relaxed">
                            بما أن هذا الأصل مستورد من مصدر خارجي أو قيد المراجعة، فلن يقوم الذكاء الاصطناعي باختياره تلقائياً في دروس الطلاب إلا بعد أن تقوم بمعاينة المجسم أدناه والتحقق من ترخيصه والضغط على <strong>«اعتماد وتوثيق الأصل للمحرك ✓»</strong>.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* 2. Inline Metadata & Categorization Editor (when active) */}
                    {isEditingAsset && (
                      <div className="p-4 rounded-2xl bg-[#0c1730] border border-cyan-400/50 space-y-3">
                        <div className="flex items-center justify-between border-b border-white/10 pb-2">
                          <span className="text-xs font-black text-cyan-300">
                            تحديث بيانات الأصل وتصنيفه العلمي والكلمات المفتاحية
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsEditingAsset(false)}
                            className="text-xs text-slate-400 hover:text-white cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block text-slate-400 mb-1">الاسم العلمي بالعربية:</label>
                            <input
                              type="text"
                              value={editDraft.nameAr || ''}
                              onChange={(e) => setEditDraft({ ...editDraft, nameAr: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-400 mb-1">الاسم العلمي بالإنجليزية:</label>
                            <input
                              type="text"
                              value={editDraft.nameEn || ''}
                              onChange={(e) => setEditDraft({ ...editDraft, nameEn: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-400 mb-1">المادة / المجال العلمي:</label>
                            <select
                              value={editDraft.scientificDomain || 'علم الأحياء'}
                              onChange={(e) => setEditDraft({ ...editDraft, scientificDomain: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            >
                              {SCIITICAL_DOMAINS_LIST.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-slate-400 mb-1">نوع الأصل البصري:</label>
                            <select
                              value={editDraft.assetType || '3d'}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, assetType: e.target.value as BairaqAssetType })
                              }
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            >
                              {Object.entries(ASSET_TYPE_LABELS).map(([k, label]) => (
                                <option key={k} value={k}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-slate-400 mb-1">الوصف العلمي التربوي:</label>
                            <textarea
                              rows={2}
                              value={editDraft.descriptionAr || ''}
                              onChange={(e) => setEditDraft({ ...editDraft, descriptionAr: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-400 mb-1">الترخيص (License):</label>
                            <input
                              type="text"
                              value={editDraft.licenseType || ''}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, licenseType: e.target.value as BairaqLicenseType })
                              }
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-400 mb-1">رابط المصدر أو ملف GLB الخارجي:</label>
                            <input
                              type="text"
                              value={editDraft.externalGlbUrl || editDraft.originalSourceUrl || ''}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  originalSourceUrl: e.target.value,
                                  externalGlbUrl: e.target.value.endsWith('.glb') ? e.target.value : editDraft.externalGlbUrl
                                })
                              }
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-slate-400 mb-1">
                              الكلمات المفتاحية والمفاهيم (مفصولة بفاصلة):
                            </label>
                            <input
                              type="text"
                              value={editKeywordsStr}
                              onChange={(e) => setEditKeywordsStr(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-400 mb-1">المكونات التشريحية/البنيوية:</label>
                            <input
                              type="text"
                              value={editComponentsStr}
                              onChange={(e) => setEditComponentsStr(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-400 mb-1">العمليات الوظيفية/الديناميكية:</label>
                            <input
                              type="text"
                              value={editProcessesStr}
                              onChange={(e) => setEditProcessesStr(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={handleSaveEdit}
                            className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check size={15} />
                            <span>حفظ التعديلات والتصنيف</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 3. Interactive Live 3D / SVG Preview Sandbox before approval */}
                    <div className="rounded-2xl bg-[#091224] border border-cyan-500/30 overflow-hidden">
                      <div className="px-4 py-2.5 bg-[#0c1830] border-b border-white/10 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 text-xs font-black text-cyan-300">
                          <Eye size={15} />
                          <span>معاينة المجسم التفاعلي الحية قبل الاعتماد (تدوير باللمس + أزرار الهاتف + فحص الأجزاء):</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewViewportMode((m) => (m === 'desktop' ? 'mobile' : 'desktop'))
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer border ${
                              previewViewportMode === 'mobile'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : 'bg-white/5 text-slate-300 border-white/10'
                            }`}
                          >
                            <Smartphone size={13} />
                            <span>{previewViewportMode === 'mobile' ? 'معاينة شاشة الهاتف 📱' : 'معاينة سطح المكتب 🖥️'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowLive3DPreview((p) => !p)}
                            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-300 cursor-pointer"
                          >
                            {showLive3DPreview ? 'طي المعاينة ▲' : 'إظهار المعاينة ▼'}
                          </button>
                        </div>
                      </div>

                      {showLive3DPreview && (
                        <div className="p-3 bg-[#04070f] flex justify-center">
                          <div
                            className={`transition-all duration-300 rounded-2xl overflow-hidden border border-white/15 shadow-2xl ${
                              previewViewportMode === 'mobile'
                                ? 'w-[390px] h-[640px]'
                                : 'w-full h-[470px]'
                            }`}
                          >
                            <iframe
                              title={`preview-${selectedAsset.id}`}
                              srcDoc={previewSrcDoc}
                              className="w-full h-full border-0"
                              sandbox="allow-scripts allow-same-origin"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4. License & Provenance Audit Card + Categorization Metadata */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* License & Source Card */}
                      <div className="p-4 rounded-2xl bg-[#0a1326] border border-white/10 space-y-2.5 text-xs">
                        <div className="font-black text-emerald-300 flex items-center gap-1.5 border-b border-white/10 pb-2">
                          <Award size={15} />
                          <span>فحص الترخيص والمصدر العلمي (License & Provenance)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2 rounded-xl bg-white/5">
                            <div className="text-[10px] text-slate-400">المصدر المعتمد:</div>
                            <div className="font-bold text-white mt-0.5">{selectedAsset.sourceId}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-white/5">
                            <div className="text-[10px] text-slate-400">نوع الترخيص:</div>
                            <div className="font-bold text-emerald-300 mt-0.5">{selectedAsset.licenseType}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-white/5 col-span-2">
                            <div className="text-[10px] text-slate-400">المؤلف / المؤسسة العلمية:</div>
                            <div className="font-bold text-white mt-0.5">
                              {selectedAsset.author?.organization ||
                                selectedAsset.author?.name ||
                                (selectedAsset as any).authorOrOrganization ||
                                'استوديو بيرق العلمي'}
                            </div>
                          </div>
                          <div className="p-2 rounded-xl bg-white/5 col-span-2">
                            <div className="text-[10px] text-slate-400">نص النسبة والائتمان العلمي (Attribution):</div>
                            <div className="text-slate-200 mt-0.5">
                              {selectedAsset.attributionRequirement?.creditTextAr ||
                                (selectedAsset as any).creditTextAr ||
                                `${selectedAsset.nameAr} — مرخص للاستخدام التعليمي`}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-1 text-[11px]">
                          <span className="text-slate-400">
                            {selectedAsset.verifiedBy
                              ? `تم التدقيق بواسطة: ${selectedAsset.verifiedBy} (${selectedAsset.verifiedAt || ''})`
                              : 'لم يتم التدقيق البشري النهائي بعد'}
                          </span>
                          {selectedAsset.originalSourceUrl && (
                            <a
                              href={selectedAsset.originalSourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-cyan-400 hover:underline flex items-center gap-1 font-bold"
                            >
                              <span>رابط المصدر الأصلي</span>
                              <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Categorization, Structural Components & Lessons Using This Asset */}
                      <div className="p-4 rounded-2xl bg-[#0a1326] border border-white/10 space-y-3 text-xs">
                        <div className="font-black text-cyan-300 flex items-center gap-1.5 border-b border-white/10 pb-2">
                          <BookOpen size={15} />
                          <span>التصنيف العلمي والدروس المرتبطة بهذا الأصل</span>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-400 mb-1">المكونات التشريحية / البنيوية:</div>
                          <div className="flex flex-wrap gap-1">
                            {(
                              selectedAsset.linkedConcepts?.[0]?.structuralComponents ||
                              (selectedAsset as any).structuralComponents ||
                              []
                            ).map((comp: string, idx: number) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 text-[10px]"
                              >
                                {comp}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-400 mb-1">الكلمات المفتاحية للمحرك الذكي:</div>
                          <div className="flex flex-wrap gap-1">
                            {selectedAsset.keywords.map((kw, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-lg bg-white/5 text-slate-300 text-[10px]"
                              >
                                #{kw}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Lessons Using This Asset */}
                        <div className="pt-1 border-t border-white/10">
                          <div className="text-[10px] text-amber-300 font-bold mb-1.5">
                            الدروس التي تستخدم هذا الأصل في البوابة ({getLessonsUsingAsset(selectedAsset).length}):
                          </div>
                          {getLessonsUsingAsset(selectedAsset).length === 0 ? (
                            <div className="text-[11px] text-slate-400">
                              لا يوجد درس محفوظ حالياً يرتبط بهذا الأصل مباشرة.
                            </div>
                          ) : (
                            <div className="space-y-1.5 max-h-28 overflow-y-auto">
                              {getLessonsUsingAsset(selectedAsset).map((les) => (
                                <div
                                  key={les.id}
                                  className="p-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"
                                >
                                  <div>
                                    <div className="font-bold text-white text-[11px]">{les.title}</div>
                                    <div className="text-[10px] text-slate-400">
                                      {les.subject} • {les.grade}
                                    </div>
                                  </div>
                                  {onOpenLesson && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onClose();
                                        onOpenLesson(les);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-[10px] font-bold cursor-pointer"
                                    >
                                      فتح الدرس
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AI ASSET SELECTION REVIEW QUEUE (مراجعة الأصول التي اختارها الذكاء الاصطناعي) */}
        {activeTab === 'ai_review' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="p-4 rounded-2xl bg-[#0a1326] border border-amber-500/30 flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h3 className="text-sm sm:text-base font-black text-amber-300">
                  سجل مراجعة الأصول التي اختارها الذكاء الاصطناعي للدروس
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  افحص مدى دقة مطابقة المحرك الذكي للمفاهيم العلمية المستخرجة من كل درس، واعتمد الاختيار أو استبدله بأصل آخر معتمد.
                </p>
              </div>
            </div>

            {aiSelectionLogs.length === 0 ? (
              <div className="p-12 text-center bg-[#091224] rounded-3xl border border-white/10 space-y-2">
                <Sparkles className="w-10 h-10 text-amber-400 mx-auto" />
                <div className="text-sm font-bold text-white">لا توجد عمليات اختيار مسجلة بعد</div>
                <p className="text-xs text-slate-400">
                  عند توليد دروس جديدة بالذكاء الاصطناعي ستظهر قرارات اختيار الأصول هنا لمراجعتها واعتمادها.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {aiSelectionLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 rounded-2xl bg-[#0a1326] border border-white/10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-black text-white">{log.lessonTitle}</span>
                        <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[10px] font-bold">
                          {log.subject} • {log.grade}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                            log.reviewStatus === 'approved_by_reviewer'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : log.reviewStatus === 'overridden' || (log as any).reviewStatus === 'overridden_by_reviewer'
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {log.reviewStatus === 'approved_by_reviewer'
                            ? '✓ معتمد من المراجع'
                            : log.reviewStatus === 'overridden' || (log as any).reviewStatus === 'overridden_by_reviewer'
                            ? 'تم استبدال الأصل يدوياً'
                            : 'بانتظار مراجعة الاختيار'}
                        </span>
                      </div>

                      <div className="text-xs text-emerald-300 font-bold">
                        الأصل المختار: {log.selectedAssetNameAr} (
                        {String(
                          (log as any).selectedAssetType ||
                            allManagedAssets.find((a) => a.id === log.selectedAssetId)?.assetType ||
                            (log.matchStatus === 'verified_asset_matched' ? '3d' : 'svg')
                        ).toUpperCase()}
                        ) — درجة التطابق الدلالي: {log.semanticScore ?? (log as any).matchScore ?? 90}%
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {log.modalityReasonAr || (log as any).selectionReasonAr}
                      </div>
                      {(log.extractedConcepts || []).length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap pt-1">
                          <span className="text-[10px] text-slate-400">المفاهيم المستخرجة:</span>
                          {(log.extractedConcepts || []).map((c, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-white/5 text-[10px] text-slate-300">
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Reviewer Controls: Confirm AI Choice or Override with another Approved Asset */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full lg:w-auto">
                      <button
                        type="button"
                        onClick={() => {
                          reviewBairaqAiSelectionItem(log.id, 'approved_by_reviewer');
                          triggerRefresh();
                          showToast(`تم تأكيد واعتماد اختيار الذكاء الاصطناعي لدرس «${log.lessonTitle}».`);
                        }}
                        className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check size={14} />
                        <span>اعتماد اختيار AI</span>
                      </button>

                      <select
                        value={log.selectedAssetId || ''}
                        onChange={(e) => {
                          const replacement = activeEngineAssets.find((a) => a.id === e.target.value);
                          if (replacement) {
                            reviewBairaqAiSelectionItem(log.id, 'overridden_by_reviewer', replacement);
                            if (onUpdateLessonAsset) {
                              onUpdateLessonAsset((log as any).lessonId || log.lessonTitle, replacement);
                            }
                            triggerRefresh();
                            showToast(
                              `تم استبدال الأصل البصري لدرس «${log.lessonTitle}» بالأصل المعتمد «${replacement.nameAr}».`
                            );
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                      >
                        <option value="">تغيير الأصل المختار للدرس...</option>
                        {activeEngineAssets.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.nameAr} ({String(a.assetType || '3d').toUpperCase()})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ADD NEW ASSET FORM (إضافة أصل جديد) */}
        {activeTab === 'add_asset' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <form
              onSubmit={handleCreateNewAsset}
              className="max-w-4xl mx-auto p-5 sm:p-6 rounded-3xl bg-[#0a1326] border border-white/10 space-y-5"
            >
              <div className="border-b border-white/10 pb-3">
                <h3 className="text-base font-black text-emerald-300">
                  إضافة أصل بصري تعليمي جديد إلى مكتبة بيرق
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  يمكنك إضافة مجسم ثلاثي الأبعاد (GLB/glTF أو مشهد Three.js)، رسم علمي متجهي SVG، أو محاكاة تفاعلية مع تحديد حالة التدقيق والترخيص.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">اسم الأصل بالعربية *</label>
                  <input
                    type="text"
                    required
                    value={newAssetNameAr}
                    onChange={(e) => setNewAssetNameAr(e.target.value)}
                    placeholder="مثال: مجسم تركيب الكلية والنيفرون ثلاثي الأبعاد"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">اسم الأصل بالإنجليزية</label>
                  <input
                    type="text"
                    value={newAssetNameEn}
                    onChange={(e) => setNewAssetNameEn(e.target.value)}
                    placeholder="e.g. Human Kidney & Nephron 3D Model"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">المادة / المجال العلمي *</label>
                  <select
                    value={newAssetDomain}
                    onChange={(e) => setNewAssetDomain(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  >
                    {SCIITICAL_DOMAINS_LIST.map((dom) => (
                      <option key={dom} value={dom}>
                        {dom}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">نوع الأصل البصري (الفئات التسع) *</label>
                  <select
                    value={newAssetType}
                    onChange={(e) => setNewAssetType(e.target.value as BairaqAssetType)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  >
                    {Object.entries(ASSET_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">المصدر العلمي (Source):</label>
                  <select
                    value={newAssetSourceId}
                    onChange={(e) => setNewAssetSourceId(e.target.value as BairaqSourceId)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  >
                    {allSources.map((src) => (
                      <option key={src.sourceId} value={src.sourceId}>
                        {src.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">نوع الترخيص (License):</label>
                  <select
                    value={newAssetLicense}
                    onChange={(e) => setNewAssetLicense(e.target.value as BairaqLicenseType)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  >
                    <option value="CC0-1.0">CC0 1.0 (ملك عام بدون قيود)</option>
                    <option value="Public-Domain">Public Domain (ملك عام حكومي/علمي)</option>
                    <option value="CC-BY-4.0">CC BY 4.0 (مرخص مع ذكر المصدر)</option>
                    <option value="CC-BY-SA-4.0">CC BY-SA 4.0 (المشاركة بالمثل)</option>
                    <option value="Bairaq-Internal-Open">Bairaq Internal Open (إنتاج بوابة بيرق)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">المؤلف / المؤسسة العلمية:</label>
                  <input
                    type="text"
                    value={newAssetAuthor}
                    onChange={(e) => setNewAssetAuthor(e.target.value)}
                    placeholder="مثال: Smithsonian 3D Digitization / NIH BioArt"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">رابط المصدر الأصلي للتحقق:</label>
                  <input
                    type="url"
                    value={newAssetUrl}
                    onChange={(e) => setNewAssetUrl(e.target.value)}
                    placeholder="https://3d.si.edu/..."
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    قالب المحرك الثلاثي الأبعاد الأساسي (Engine Spec):
                  </label>
                  <select
                    value={newAssetEngineSpecId}
                    onChange={(e) => setNewAssetEngineSpecId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  >
                    {(Array.isArray(SCIENTIFIC_ASSET_CATALOG)
                      ? SCIENTIFIC_ASSET_CATALOG
                      : Object.values(SCIENTIFIC_ASSET_CATALOG)
                    ).map((spec: any) => (
                      <option key={spec.id} value={spec.id}>
                        {spec.titleAr} ({spec.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    رابط ملف GLB/glTF مباشر (اختياري):
                  </label>
                  <input
                    type="text"
                    value={newAssetExternalGlbUrl}
                    onChange={(e) => setNewAssetExternalGlbUrl(e.target.value)}
                    placeholder="https://.../model.glb"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#050914] border border-white/15 text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-bold mb-1">الوصف العلمي والتربوي:</label>
                  <textarea
                    rows={2}
                    value={newAssetDescAr}
                    onChange={(e) => setNewAssetDescAr(e.target.value)}
                    placeholder="اشرح ما يوضحه هذا المجسم أو الرسم وكيف يخدم فهم الطالب..."
                    className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-bold mb-1">
                    الكلمات المفتاحية للمطابقة الدلالية (افصل بفاصلة):
                  </label>
                  <input
                    type="text"
                    value={newAssetKeywords}
                    onChange={(e) => setNewAssetKeywords(e.target.value)}
                    placeholder="مثال: الكلية، النيفرون، تصفية الدم، الجهاز البولي، القشرة الكلوية"
                    className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    الأجزاء التشريحية / البنيوية القابلة للنقر (افصل بفاصلة):
                  </label>
                  <input
                    type="text"
                    value={newAssetComponents}
                    onChange={(e) => setNewAssetComponents(e.target.value)}
                    placeholder="مثال: القشرة الكلوية، اللب الكلوي، الحويضة، الحالب"
                    className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    العمليات الوظيفية المتحركة (افصل بفاصلة):
                  </label>
                  <input
                    type="text"
                    value={newAssetProcesses}
                    onChange={(e) => setNewAssetProcesses(e.target.value)}
                    placeholder="مثال: الترشيح الكبيبي، إعادة الامتصاص"
                    className="w-full px-3 py-2 rounded-xl bg-[#050914] border border-white/15 text-white"
                  />
                </div>

                <div className="sm:col-span-2 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-black text-amber-300">
                      حالة الحوكمة عند الإضافة (إلزامي للأصول الخارجية):
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      عند التفعيل، يُحفظ الأصل في قائمة «بانتظار الفحص والاعتماد» ولا يُتاح لمحرك الذكاء الاصطناعي تلقائياً إلا بعد معاينته واعتماده.
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={newAssetIsExternalPending}
                      onChange={(e) => setNewAssetIsExternalPending(e.target.checked)}
                      className="w-4 h-4 accent-amber-500"
                    />
                    <span className="font-bold text-amber-200">يتطلب معاينة واعتماد قبل التفعيل</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 cursor-pointer"
                >
                  حفظ الأصل في مكتبة بيرق +
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 4: GLOBAL SCIENTIFIC SOURCES & LICENSING RULES */}
        {activeTab === 'sources' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allSources.map((src) => (
                <div
                  key={src.sourceId}
                  className="p-4 rounded-2xl bg-[#0a1326] border border-white/10 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-black text-white">{src.nameAr}</div>
                      <div className="text-[11px] text-slate-400">{src.name || (src as any).nameEn}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {(src as any).defaultLicense ||
                        (src.commercialAndEducationalReuse === 'permitted_cc0'
                          ? 'CC0 1.0 / Public Domain'
                          : 'CC-BY 4.0 / Attribution')}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{src.licenseSummary}</p>
                  <div className="p-2.5 rounded-xl bg-white/5 text-[11px] text-slate-300">
                    <strong className="text-cyan-300">إمكانيات التنزيل والصيغ: </strong>
                    {src.downloadCapabilities}
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200">
                    <strong>ضوابط الاستخدام: </strong>
                    {src.technicalNotesAr || (src as any).integrationNotesAr}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

const SCIITICAL_DOMAINS_LIST = SCIENTIFIC_DOMAINS.filter((d) => d !== 'all');
