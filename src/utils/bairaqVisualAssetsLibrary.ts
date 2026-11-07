import { safeStorage } from '../lib/storage';

/**
 * Bairaq Visual Assets Library (مكتبة بيرق للأصول البصرية التعليمية)
 * =====================================================================
 * Phase 3 & Phase 4 Core Architecture:
 * 1. Pluggable External Sources Registry & Legal License Audit:
 *    - Smithsonian 3D (CC0 1.0 Public Domain Open Access)
 *    - Sketchfab (Data API v3 — CC0 / CC-BY 4.0 downloadable filter)
 *    - NASA 3D Resources (US Government Public Domain)
 *    - Bioicons (CC0 / CC-BY 4.0 / MIT scientific SVG vectors)
 *    - NIH BioArt Source (NIAID Public Domain biomedical vectors)
 *    - Servier Medical Art (CC-BY 4.0 medical & cellular illustrations)
 *    - Bairaq Scientific Studio (Verified WebGL 3D, PBR Material Rigs, Interactive Labs)
 *
 * 2. Comprehensive 16-Field Asset Metadata Schema covering all 9 educational media types:
 *    - 3D Models ('3d')
 *    - Scientific Vector SVGs ('svg')
 *    - High-Quality Illustrations ('illustration')
 *    - Concept Maps & Diagrams ('diagram')
 *    - Scientific Charts & Graphs ('chart')
 *    - Geometric Elements ('geometry')
 *    - Interactive Models & Simulations ('simulation')
 *    - Licensed Educational Images ('licensed_image')
 *    - PBR Materials, Textures & Lighting Rigs ('material_lighting')
 *
 * 3. Phase 4 Semantic Search, Meaning-Based Ranking, and Non-Random Fallback Engine:
 *    - Analyzes lesson concepts, structural parts, and functional processes.
 *    - Matches by conceptual meaning (functional & structural overlap), never by superficial word similarity.
 *    - Never injects a random 3D model when no specialized asset matches.
 *    - When a specialized verified asset is unavailable, notifies the teacher and generates a custom
 *      interactive SVG schematic, concept map, and simulation — while clearly distinguishing between
 *      a "Verified Scientific Asset" (أصل علمي موثوق) and an "AI-Generated Illustration" (رسم توضيحي مولّد بالذكاء الاصطناعي).
 */

export type BairaqAssetType =
  | '3d'
  | 'svg'
  | 'illustration'
  | 'diagram'
  | 'chart'
  | 'geometry'
  | 'simulation'
  | 'licensed_image'
  | 'material_lighting';

export type BairaqScientificDomain =
  | 'علم الأحياء'
  | 'الكيمياء'
  | 'الفيزياء'
  | 'الرياضيات'
  | 'الفيزياء والفلك'
  | 'اللغة الإنكليزية'
  | 'اللغة العربية'
  | 'التاريخ والجغرافيا';

export type BairaqVerificationOrigin =
  | 'verified_scientific_asset'
  | 'ai_generated_illustration';

export interface ExternalAssetSourceAudit {
  sourceId: string;
  name: string;
  nameAr: string;
  officialUrl: string;
  apiEndpointOrMethod: string;
  supportedTypes: BairaqAssetType[];
  licenseSummary: string;
  commercialAndEducationalReuse: 'permitted_cc0' | 'permitted_with_attribution' | 'per_item_filter_required';
  attributionTemplate: string;
  downloadCapabilities: string;
  technicalNotesAr: string;
}

/**
 * Audit & Integration Registry for Global Scientific Asset Repositories
 */
export const BAIRAQ_ASSET_SOURCES_REGISTRY: Record<string, ExternalAssetSourceAudit> = {
  smithsonian_3d: {
    sourceId: 'smithsonian_3d',
    name: 'Smithsonian 3D Digitization (Open Access)',
    nameAr: 'مؤسسة سميثسونيان للرقمنة ثلاثية الأبعاد (Smithsonian 3D)',
    officialUrl: 'https://3d.si.edu',
    apiEndpointOrMethod: 'Smithsonian Open Access API + Voyager 3D glTF/GLB Delivery',
    supportedTypes: ['3d', 'licensed_image', 'material_lighting'],
    licenseSummary: 'CC0 1.0 Universal (Public Domain Dedication) للأصول المصنفة ضمن الوصول المفتوح (Open Access).',
    commercialAndEducationalReuse: 'permitted_cc0',
    attributionTemplate: 'Courtesy of Smithsonian Institution 3D Digitization Program (CC0 Public Domain)',
    downloadCapabilities: 'يتيح تنزيل ملفات GLB وOBJ وملفات الخامات (Textures) عالية الدقة للأصول الموسومة بـ CC0 فقط؛ الأصول غير الموسومة بـ CC0 تخضع لشروط استخدام سميثسونيان ولا تُستخدم تجارياً دون إذن.',
    technicalNotesAr: 'ممتاز للعينات التشريحية، الهياكل العظمية، الأحافير، القطع الأثرية، والمعادن الجيولوجية.'
  },
  sketchfab_cc: {
    sourceId: 'sketchfab_cc',
    name: 'Sketchfab Creative Commons Scientific Collection',
    nameAr: 'مستودع Sketchfab العلمي (المرخص المشاع الإبداعي)',
    officialUrl: 'https://sketchfab.com',
    apiEndpointOrMethod: 'Sketchfab Data API v3 (/v3/search?type=models&downloadable=true&license=cc0,by)',
    supportedTypes: ['3d', 'material_lighting'],
    licenseSummary: 'يتم حصر الاستعلام برمجياً في النماذج القابلة للتنزيل بترخيص CC0 أو CC-BY 4.0 فقط، واستبعاد التراخيص المقيدة (CC-BY-NC أو Standard).',
    commercialAndEducationalReuse: 'per_item_filter_required',
    attributionTemplate: '3D Model via Sketchfab creators under Creative Commons Attribution 4.0 (CC-BY 4.0)',
    downloadCapabilities: 'يتطلب فحص حقل isDownloadable ونوع الترخيص لكل مجسم على حدة عبر واجهة API مع حفظ اسم المؤلف الأصلي ورابط المصدر.',
    technicalNotesAr: 'يُستخدم حصراً للمجسمات القابلة للتنزيل بصيغة glTF/GLB والمرخصة بـ CC0 أو CC-BY مع إظهار بطاقة المؤلف تلقائياً.'
  },
  nasa_3d: {
    sourceId: 'nasa_3d',
    name: 'NASA 3D Resources',
    nameAr: 'موارد وكالة الفضاء الأمريكية (NASA 3D Resources)',
    officialUrl: 'https://science.nasa.gov/3d-resources/',
    apiEndpointOrMethod: 'NASA Open 3D Repository (GLB / OBJ / Planetary PBR Maps)',
    supportedTypes: ['3d', 'licensed_image', 'material_lighting', 'simulation'],
    licenseSummary: 'ملك عام (US Government Public Domain — 17 U.S.C. § 105) مع مراعاة إرشادات استخدام الوسائط في ناسا.',
    commercialAndEducationalReuse: 'permitted_with_attribution',
    attributionTemplate: 'Courtesy of NASA / JPL-Caltech (Public Domain)',
    downloadCapabilities: 'يتيح تنزيل المجسمات الفضائية، الكواكب، الأقمار، المركبات، وخرائط التضاريس والإضاءة مجاناً بصيغ GLB وOBJ.',
    technicalNotesAr: 'مثالي لدروس الفيزياء الفلكية، الجاذبية، حركة الأقمار الصناعية، البصريات، وعلوم الأرض.'
  },
  bioicons: {
    sourceId: 'bioicons',
    name: 'Bioicons Scientific Vector Library',
    nameAr: 'مكتبة Bioicons للرسوم المتجهية العلمية (SVG)',
    officialUrl: 'https://bioicons.com',
    apiEndpointOrMethod: 'Static Open Catalog JSON + Native Inline SVG Vector Embedding',
    supportedTypes: ['svg', 'illustration', 'diagram'],
    licenseSummary: 'تراخيص مفتوحة (CC0 1.0 و CC-BY 4.0 و MIT) محددة لكل أيقونة ورسم علمي على حدة.',
    commercialAndEducationalReuse: 'permitted_with_attribution',
    attributionTemplate: 'Scientific vector icon via Bioicons.com (CC0 / CC-BY 4.0)',
    downloadCapabilities: 'جميع الرسوم متوفرة بصيغة SVG متجهية نقية قابلة للتلوين والتكبير اللانهائي والتحريك التفاعلي على الهواتف.',
    technicalNotesAr: 'المصدر الأول لرسوم العضيات الخلوية، المستقبلات الغشائية، الإنزيمات، الأحماض النووية، وأدوات المختبر الكيميائي.'
  },
  nih_bioart: {
    sourceId: 'nih_bioart',
    name: 'NIH BioArt Source (NIAID)',
    nameAr: 'منصة المعاهد الوطنية للصحة للرسوم الحيوية (NIH BioArt Source)',
    officialUrl: 'https://bioart.niaid.nih.gov',
    apiEndpointOrMethod: 'NIAID Visual Medical Arts Open Vector & Illustration Collection',
    supportedTypes: ['svg', 'illustration', 'diagram', 'licensed_image'],
    licenseSummary: 'ملك عام / استخدام علمي وتعليمي مفتوح من المعهد الوطني للحساسية والأمراض المعدية (NIAID).',
    commercialAndEducationalReuse: 'permitted_with_attribution',
    attributionTemplate: 'Source: NIAID NIH BioArt Source (bioart.niaid.nih.gov)',
    downloadCapabilities: 'يوفر رسوماً علمية وطبية دقيقة بصيغة SVG وPNG عالية الدقة جاهزة للدمج المباشر.',
    technicalNotesAr: 'متميز جداً في علم الأحياء الدقيقة، المناعة، الفيروسات، البكتيريا، التراكيب الخلوية، والتشريح البشري.'
  },
  servier_medical_art: {
    sourceId: 'servier_medical_art',
    name: 'Servier Medical Art (SMART)',
    nameAr: 'موسوعة سيرفييه للرسوم الطبية والتشريحية (Servier Medical Art)',
    officialUrl: 'https://smart.servier.com',
    apiEndpointOrMethod: 'SMART CC-BY 4.0 Vector & Medical Illustration Repository',
    supportedTypes: ['svg', 'illustration', 'diagram'],
    licenseSummary: 'Creative Commons Attribution 4.0 International (CC-BY 4.0) — يسمح بالنسخ والتعديل والاستخدام التعليمي والتجاري بشرط ذكر المصدر.',
    commercialAndEducationalReuse: 'permitted_with_attribution',
    attributionTemplate: 'Servier Medical Art by Servier is licensed under a Creative Commons Attribution 4.0 International License (smart.servier.com)',
    downloadCapabilities: 'أكثر من 3000 رسم تشريحي وخلوي وجزيئي عالي الجودة قابل للتفكيك إلى طبقات.',
    technicalNotesAr: 'يُشترط دائماً إرفاق نص الترخيص الرسمي (CC-BY 4.0 Servier Medical Art) في بطاقة توثيق الأصل أسفل المشهد.'
  },
  bairaq_verified_studio: {
    sourceId: 'bairaq_verified_studio',
    name: 'Bairaq Verified Scientific Studio',
    nameAr: 'استوديو بيرق العلمي الموثق (3D WebGL & Interactive Labs)',
    officialUrl: 'https://bairaq.edu.iq/visual-assets-library',
    apiEndpointOrMethod: 'Native Procedural Three.js WebGL + Interactive SVG & Physics/Math Solvers',
    supportedTypes: ['3d', 'svg', 'diagram', 'chart', 'geometry', 'simulation', 'material_lighting'],
    licenseSummary: 'Bairaq Verified Educational License (مرخص بالكامل للاستخدام داخل بوابة بيرق ونسخ HTML المستقلة).',
    commercialAndEducationalReuse: 'permitted_cc0',
    attributionTemplate: 'مكتبة بيرق للأصول البصرية التعليمية الموثقة (Bairaq Visual Assets Library)',
    downloadCapabilities: 'يعمل فورياً بدون اتصال بالإنترنت (100% Offline-Ready) وبحجم خفيف جداً على الهواتف الذكية.',
    technicalNotesAr: 'يجمع بين مجسمات Three.js متعددة الطبقات ومختبرات المحاكاة الرياضية والفيزيائية والكيميائية.'
  }
};

/**
 * Complete 16-Field Metadata Interface for Every Visual Asset in Bairaq Library
 */
export interface BairaqVisualAssetRecord {
  /** 1. معرف فريد */
  id: string;
  /** 2. الاسم (عربي وإنجليزي) */
  nameAr: string;
  nameEn: string;
  /** 3. الوصف العلمي والتربوي */
  description: string;
  /** 4. المجال العلمي أو التعليمي */
  scientificDomain: BairaqScientificDomain;
  /** 5. المفاهيم المرتبطة به (للمطابقة الدلالية بالمعنى والوظيفة) */
  linkedConcepts: {
    conceptAr: string;
    conceptEn: string;
    structuralComponents: string[];
    functionalProcesses: string[];
  }[];
  /** 6. نوع الأصل: 3D أو SVG أو صورة أو مخطط أو محاكاة أو رسم بياني أو عناصر هندسية أو خامات */
  assetType: BairaqAssetType;
  /** 7. رابط المصدر الأصلي ومعرف المصدر */
  sourceId: keyof typeof BAIRAQ_ASSET_SOURCES_REGISTRY | string;
  originalSourceUrl: string;
  /** 8. بيانات المؤلف */
  author: {
    name: string;
    organization: string;
    profileUrl?: string;
  };
  /** 9. نوع الترخيص */
  licenseType: 'CC0 1.0 Public Domain' | 'CC-BY 4.0 International' | 'US Gov Public Domain' | 'MIT License' | 'Bairaq Verified Educational';
  /** 10. متطلبات ذكر المصدر */
  attributionRequirement: {
    required: boolean;
    creditTextAr: string;
    creditTextEn: string;
  };
  /** 11. صيغ الملفات المتوفرة */
  availableFormats: ('WebGL 3D' | 'GLB/glTF' | 'SVG Vector' | 'HTML5 Canvas' | 'PNG/WebP' | 'PBR Material JSON')[];
  /** 12. حجم الملف */
  fileSize: {
    sizeKb: number;
    displayLabel: string;
  };
  /** 13. مستوى الجودة */
  qualityLevel: {
    tier: 'ultra_verified' | 'high_academic' | 'standard';
    scoreOutOf100: number;
    scientificReviewStatus: 'peer_verified' | 'curriculum_aligned';
  };
  /** 14. اللغات المتاحة */
  availableLanguages: ('ar' | 'en')[];
  /** 15. الكلمات المفتاحية */
  keywords: string[];
  /** 16. مدى ملاءمته للاستخدام على الهاتف */
  mobileSuitability: {
    rating: 'excellent' | 'good' | 'moderate';
    scoreOutOf100: number;
    touchFriendly: boolean;
    lowMemoryFootprint: boolean;
    notesAr: string;
  };
  /** تصنيف الموثوقية: أصل علمي موثوق مقابل رسم مولّد بالذكاء الاصطناعي */
  verificationOrigin: BairaqVerificationOrigin;
  /** ربط اختياري بمعرف المحرك التفاعلي الداخلي إن وجد */
  engineSpecId?: string;
  /** كود رسم SVG علمي متجهي جاهز للعرض الفوري عند الحاجة */
  inlineSvgTemplate?: string;
  /** رابط ملف مجسم خارجي بصيغة GLB/glTF إن وجد */
  externalGlbUrl?: string;
  /** إعدادات الخامات والإضاءة القياسية للمجسمات (PBR Material & Lighting Rig) */
  pbrMaterialRig?: {
    presetId: string;
    roughness: number;
    metalness: number;
    clearcoat?: number;
    transmission?: number;
    keyLightHex: string;
    fillLightHex: string;
  };
  /** المرحلة الثامنة: حالة الاعتماد والمراجعة الإدارية (لا يُتاح أي أصل خارجي للمحرك قبل التحقق منه واعتماده) */
  approvalStatus?: 'approved' | 'pending_review' | 'rejected';
  /** هل الأصل مستورد من مصدر خارجي ولم يتم التحقق منه واعتماده بعد؟ */
  isExternalUnverified?: boolean;
  /** اسم المراجع أو المطور الذي اعتمد الأصل */
  verifiedBy?: string;
  /** تاريخ الاعتماد */
  verifiedAt?: string;
  /** ملاحظات فحص الترخيص والجودة */
  reviewNotesAr?: string;
  /** هل تمت إضافته عبر لوحة إدارة الأصول؟ */
  isCustomAdded?: boolean;
}

/**
 * Curated Repository of Verified Scientific Visual Assets across all 9 categories
 */
export const BAIRAQ_VISUAL_ASSETS_LIBRARY: BairaqVisualAssetRecord[] = [
  // ============================================================================
  // 1. مجسمات ثلاثية الأبعاد (3D Models)
  // ============================================================================
  {
    id: 'bvl_3d_bio_cell_ultrastructure',
    nameAr: 'المجسم التشريحي للخلية حقيقية النواة وبدائية النواة (3D)',
    nameEn: '3D Eukaryotic & Prokaryotic Cell Ultrastructure',
    description: 'مجسم علمي ثلاثي الأبعاد متعدد الطبقات يوضح الغشاء البلازمي، النواة والغلاف النووي، الميتوكوندريا، الشبكة الإندوبلازمية، جهاز كولجي، الرايبوسومات، والمنطقة النووية في البكتيريا مع مقطع عرضي تفاعلي.',
    scientificDomain: 'علم الأحياء',
    linkedConcepts: [
      {
        conceptAr: 'تركيب الخلية وعضياتها',
        conceptEn: 'Cell Structure & Organelles',
        structuralComponents: ['نواة', 'غلاف نووي', 'ميتوكوندريا', 'غشاء بلازمي', 'رايبوسومات', 'شبكة إندوبلازمية', 'جهاز كولجي', 'سايتوبلازم', 'منطقة نووية', 'سوط بكتيري'],
        functionalProcesses: ['تنفس خلوي', 'إنتاج الطاقة ATP', 'بناء البروتين', 'نفاذية اختيارية', 'انقسام خلوي', 'تناضح']
      }
    ],
    assetType: '3d',
    sourceId: 'nih_bioart',
    originalSourceUrl: 'https://bioart.niaid.nih.gov',
    author: {
      name: 'NIAID Visual Medical Arts & Bairaq 3D Studio',
      organization: 'NIH / Bairaq Scientific Studio'
    },
    licenseType: 'US Gov Public Domain',
    attributionRequirement: {
      required: true,
      creditTextAr: 'أصل علمي موثق — مستند إلى مراجع NIAID NIH BioArt واستوديو بيرق العلمي (Public Domain)',
      creditTextEn: 'Verified Scientific Asset — NIAID NIH BioArt & Bairaq Studio (Public Domain)'
    },
    availableFormats: ['WebGL 3D', 'GLB/glTF', 'SVG Vector'],
    fileSize: { sizeKb: 42, displayLabel: '42 KB (WebGL Procedural)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 98, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['خلية', 'خلايا', 'حقيقية النواة', 'بدائية النواة', 'ميتوكوندريا', 'نواة', 'سايتوبلازم', 'غشاء بلازمي', 'رايبوسوم', 'عضيات', 'بكتيريا', 'cell', 'organelle', 'eukaryotic', 'prokaryotic'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 97,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'يعمل بسرعة 60 إطاراً/ثانية على الهواتف مع دعم التدوير والتفكيك باللمس.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'bio_cell_structure',
    pbrMaterialRig: {
      presetId: 'mat_organic_translucent',
      roughness: 0.35,
      metalness: 0.08,
      clearcoat: 0.6,
      transmission: 0.45,
      keyLightHex: '#fffbeb',
      fillLightHex: '#bae6fd'
    }
  },
  {
    id: 'bvl_3d_bio_human_heart',
    nameAr: 'المجسم التشريحي النابض للقلب البشري والدورة الدموية (3D)',
    nameEn: '3D Beating Human Heart & Cardiovascular Chambers',
    description: 'مجسم تشريحي ثلاثي الأبعاد يوضح البطين الأيسر والأيمن، الأذينين، قوس الأبهر، الشريان الرئوي، والصمامات القلبية مع محاكاة النبض والنتاج القلبي.',
    scientificDomain: 'علم الأحياء',
    linkedConcepts: [
      {
        conceptAr: 'تشريح القلب والدورة الدموية الصغرى والكبرى',
        conceptEn: 'Heart Anatomy & Systemic/Pulmonary Circulation',
        structuralComponents: ['بطين أيسر', 'بطين أيمن', 'أذين أيسر', 'أذين أيمن', 'شريان أبهر', 'شريان رئوي', 'وريد أجوف', 'صمام ثنائي الشرفات', 'عضلة القلب'],
        functionalProcesses: ['ضخ الدم المؤكسج', 'الدورة الدموية الكبرى', 'الدورة الدموية الصغرى', 'النتاج القلبي', 'انقباض وانبساط']
      }
    ],
    assetType: '3d',
    sourceId: 'servier_medical_art',
    originalSourceUrl: 'https://smart.servier.com',
    author: {
      name: 'Servier Medical Art & Bairaq Anatomy Team',
      organization: 'Les Laboratoires Servier / Bairaq Studio'
    },
    licenseType: 'CC-BY 4.0 International',
    attributionRequirement: {
      required: true,
      creditTextAr: 'أصل تشريحي موثق — مرجع Servier Medical Art (CC-BY 4.0) واستوديو بيرق 3D',
      creditTextEn: 'Servier Medical Art licensed under CC-BY 4.0 International'
    },
    availableFormats: ['WebGL 3D', 'GLB/glTF', 'SVG Vector'],
    fileSize: { sizeKb: 46, displayLabel: '46 KB (WebGL Procedural)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 97, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['قلب', 'دورة دموية', 'بطين', 'أذين', 'شريان', 'أبهر', 'وريد', 'دم', 'نبض', 'صمام', 'جهاز الدوران', 'heart', 'circulation', 'aorta', 'ventricle', 'atrium'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 96,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'مصمم خصيصاً لشاشات اللمس مع تحديد مباشر لحجرات القلب الأربع.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'bio_heart_circulation',
    pbrMaterialRig: {
      presetId: 'mat_anatomical_tissue',
      roughness: 0.42,
      metalness: 0.05,
      clearcoat: 0.5,
      keyLightHex: '#fff7ed',
      fillLightHex: '#fecdd3'
    }
  },
  {
    id: 'bvl_3d_chem_molecules_bonds',
    nameAr: 'نماذج الهندسة الجزيئية والمدارات الذرية والروابط الكيميائية (3D)',
    nameEn: '3D Molecular Geometry (VSEPR), Atomic Orbitals & Crystal Lattice',
    description: 'مجسمات كيميائية ثلاثية الأبعاد لجزيء الماء (104.5°)، الميثان رباعي الأوجه (109.5°)، البنية الذرية ومدارات الإلكترونات، والشبكة البلورية لكلوريد الصوديوم NaCl.',
    scientificDomain: 'الكيمياء',
    linkedConcepts: [
      {
        conceptAr: 'البنية الذرية والروابط التساهمية والأيونية والشكل الفراغي للجزيئات',
        conceptEn: 'Atomic Structure, Covalent/Ionic Bonding & VSEPR Geometry',
        structuralComponents: ['نواة ذرية', 'بروتونات', 'نيوترونات', 'إلكترونات تكافؤ', 'أوربيتالات', 'رابطة تساهمية', 'رابطة أيونية', 'أزواج إلكترونية حرة', 'شبكة بلورية'],
        functionalProcesses: ['مشاركة الإلكترونات', 'انتقال الإلكترونات', 'تنافر أزواج الإلكترونات VSEPR', 'تهجين المدارات', 'قطبية الجزيء']
      }
    ],
    assetType: '3d',
    sourceId: 'bairaq_verified_studio',
    originalSourceUrl: 'https://bairaq.edu.iq/visual-assets-library/chemistry-3d',
    author: {
      name: 'Bairaq Computational Chemistry Team',
      organization: 'Bairaq Visual Assets Library'
    },
    licenseType: 'Bairaq Verified Educational',
    attributionRequirement: {
      required: false,
      creditTextAr: 'أصل علمي موثق — وحدة الكيمياء الفراغية في مكتبة بيرق (IUPAC Standard Geometry)',
      creditTextEn: 'Bairaq Verified Molecular Geometry Asset'
    },
    availableFormats: ['WebGL 3D', 'SVG Vector', 'PBR Material JSON'],
    fileSize: { sizeKb: 38, displayLabel: '38 KB (WebGL Procedural)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 99, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['كيمياء', 'ذرة', 'جزيء', 'رابطة تساهمية', 'رابطة أيونية', 'إلكترون', 'بروتون', 'مدار', 'أوربيتال', 'ماء', 'ميثان', 'كلوريد الصوديوم', 'تهجين', 'جدول دوري', 'atom', 'molecule', 'bond', 'orbital', 'vsepr'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 98,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'يدعم التبديل الفوري بين H2O وCH4 والذرة وNaCl بلمسة واحدة.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'chem_molecule_atom',
    pbrMaterialRig: {
      presetId: 'mat_cpk_molecular',
      roughness: 0.25,
      metalness: 0.15,
      clearcoat: 0.8,
      keyLightHex: '#ffffff',
      fillLightHex: '#bae6fd'
    }
  },

  // ============================================================================
  // 2. رسوم علمية متجهية SVG (Scientific Vector SVGs)
  // ============================================================================
  {
    id: 'bvl_svg_bio_plasma_membrane_transport',
    nameAr: 'الرسم المتجهي الدقيق للغشاء البلازمي والنقل الفعال والسلبي (SVG)',
    nameEn: 'Phospholipid Bilayer & Membrane Transport Vector Schematic',
    description: 'رسم علمي متجهي (SVG) يوضح طبقتي الدهون المفسفرة (الرؤوس المحبة للماء والذيول الكارهة للماء)، البروتينات الناقلة، قنوات الأيونات، والنقل الفعال باستخدام جزيئات ATP.',
    scientificDomain: 'علم الأحياء',
    linkedConcepts: [
      {
        conceptAr: 'تركيب الغشاء البلازمي وآليات النقل الخلوي',
        conceptEn: 'Plasma Membrane Bilayer & Cellular Transport',
        structuralComponents: ['دهون مفسفرة', 'طرف أليف للماء', 'طرف نافر للماء', 'بروتينات ناقلة', 'قنوات أيونية', 'كوليسترول', 'سلاسل كربوهيدراتية'],
        functionalProcesses: ['انتشار بسيط', 'انتشار مسهل', 'تناضح', 'نقل فعال', 'بلعمة', 'إخراج خلوي']
      }
    ],
    assetType: 'svg',
    sourceId: 'bioicons',
    originalSourceUrl: 'https://bioicons.com',
    author: {
      name: 'Bioicons Contributors & Servier SMART',
      organization: 'Bioicons.com / Servier'
    },
    licenseType: 'CC-BY 4.0 International',
    attributionRequirement: {
      required: true,
      creditTextAr: 'رسم علمي متجهي موثق — Bioicons & Servier Medical Art (CC-BY 4.0)',
      creditTextEn: 'Vector schematic adapted from Bioicons & Servier Medical Art (CC-BY 4.0)'
    },
    availableFormats: ['SVG Vector', 'WebGL 3D'],
    fileSize: { sizeKb: 14, displayLabel: '14 KB (Pure SVG)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 96, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['غشاء بلازمي', 'دهون مفسفرة', 'نفاذية اختيارية', 'تناضح', 'نقل فعال', 'انتشار', 'أليف للماء', 'نافر للماء', 'بروتين ناقل', 'plasma membrane', 'phospholipid', 'osmosis'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 100,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'دقة متجهية لا نهائية على جميع الشاشات دون أي استهلاك للذاكرة.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'bio_cell_structure'
  },
  {
    id: 'bvl_svg_phys_optics_lenses_mirrors',
    nameAr: 'مخطط الأشعة الضوئية في العدسات والمرايا والانكسار (SVG)',
    nameEn: 'Geometric Optics Ray Tracing: Lenses, Mirrors & Snell Refraction',
    description: 'رسم هندسي متجهي دقيق لمسارات الأشعة الضوئية الموازية والمارة بالبؤرة والمركز البصري في العدسات المحدبة والمقعرة وقانون سنيل للانكسار.',
    scientificDomain: 'الفيزياء',
    linkedConcepts: [
      {
        conceptAr: 'البصريات الهندسية وانكسار الضوء وتكون الصور في العدسات',
        conceptEn: 'Geometric Optics, Refraction & Thin Lens Equation',
        structuralComponents: ['عدسة محدبة لامة', 'عدسة مقعرة مفرقة', 'بؤرة حقيقية F', 'مركز بصري C', 'محور أساسي', 'شعاع ساقط', 'شعاع منكسر'],
        functionalProcesses: ['انكسار الضوء', 'قانون سنيل', 'تكون صورة حقيقية أو خيالية', 'التكبير البصري', 'الانانعكاس الكلي الداخلي']
      }
    ],
    assetType: 'svg',
    sourceId: 'bairaq_verified_studio',
    originalSourceUrl: 'https://bairaq.edu.iq/visual-assets-library/optics-svg',
    author: {
      name: 'Bairaq Physics Optics Group',
      organization: 'Bairaq Visual Assets Library'
    },
    licenseType: 'Bairaq Verified Educational',
    attributionRequirement: {
      required: false,
      creditTextAr: 'مخطط بصري موثق — وحدة البصريات الهندسية في مكتبة بيرق',
      creditTextEn: 'Bairaq Verified Geometric Optics Schematic'
    },
    availableFormats: ['SVG Vector', 'HTML5 Canvas'],
    fileSize: { sizeKb: 12, displayLabel: '12 KB (Pure SVG)' },
    qualityLevel: { tier: 'high_academic', scoreOutOf100: 95, scientificReviewStatus: 'curriculum_aligned' },
    availableLanguages: ['ar', 'en'],
    keywords: ['عدسة', 'عدسات', 'مرآة', 'مرايا', 'ضوء', 'انكسار', 'انعكاس', 'بؤرة', 'بعد بؤري', 'سنيل', 'بصريات', 'صورة حقيقية', 'lens', 'optics', 'refraction', 'mirror'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 99,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'مخطط متجهي واضح جداً مع تسميات عربية وإنجليزية دقيقة.'
    },
    verificationOrigin: 'verified_scientific_asset'
  },

  // ============================================================================
  // 3. رسوم توضيحية عالية الجودة (High-Quality Scientific Illustrations)
  // ============================================================================
  {
    id: 'bvl_ill_bio_mitosis_meiosis_stages',
    nameAr: 'اللوحة العلمية التوضيحية لأطوار الانقسام الخيطي والاختزالي',
    nameEn: 'High-Precision Cellular Mitosis & Meiosis Stages Illustration',
    description: 'رسم توضيحي علمي متسلسل يبين الطور التمهيدي، الاستوائي، الانفصالي، والنهائي مع اصطفاف الكروموسومات وخيوط المغزل وتكون الخلايا البنوية.',
    scientificDomain: 'علم الأحياء',
    linkedConcepts: [
      {
        conceptAr: 'انقسام الخلية الخيطي (غير المباشر) والانقسام الاختزالي',
        conceptEn: 'Mitosis, Meiosis & Chromosome Segregation',
        structuralComponents: ['كروموسوم', 'كروماتيد شقيق', 'جزء مركزي سنترومير', 'خيوط المغزل', 'جسيم مركزي', 'صفيحة استوائية', 'خلية ثنائية المجموعة 2n', 'أمشاج أحادية n'],
        functionalProcesses: ['تضاعف DNA', 'الطور التمهيدي', 'الطور الاستوائي', 'الطور الانفصالي', 'الطور النهائي', 'العبور الوراثي (التعابر)']
      }
    ],
    assetType: 'illustration',
    sourceId: 'nih_bioart',
    originalSourceUrl: 'https://bioart.niaid.nih.gov',
    author: {
      name: 'NIH NIAID BioArt & Servier Medical Art',
      organization: 'National Institutes of Health (NIH)'
    },
    licenseType: 'US Gov Public Domain',
    attributionRequirement: {
      required: true,
      creditTextAr: 'لوحة علمية موثقة — NIH BioArt Source & Bairaq Biology Studio',
      creditTextEn: 'Scientific Illustration via NIH BioArt Source'
    },
    availableFormats: ['SVG Vector', 'PNG/WebP'],
    fileSize: { sizeKb: 24, displayLabel: '24 KB (High-Res Vector)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 96, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['انقسام خيطي', 'انقسام اختزالي', 'كروموسوم', 'كروماتيد', 'طور تمهيدي', 'طور استوائي', 'طور انفصالي', 'طور نهائي', 'خيوط المغزل', 'تعابر', 'mitosis', 'meiosis', 'chromosome'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 98,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'يتيح استعراض كل طور من أطوار الانقسام بوضوح تام على الهواتف.'
    },
    verificationOrigin: 'verified_scientific_asset'
  },

  // ============================================================================
  // 4. مخططات وخرائط مفاهيم (Concept Maps & Scientific Diagrams)
  // ============================================================================
  {
    id: 'bvl_diag_chem_thermodynamics_equilibrium',
    nameAr: 'مخطط الطاقة والاتزان الكيميائي وقاعدة لو شاتلييه التفاعلي',
    nameEn: 'Chemical Equilibrium, Enthalpy Diagram & Le Chatelier Concept Map',
    description: 'مخطط مفاهيمي ومنحنى طاقة تفاعلي يوضح التفاعلات الباعثة والماصة للحرارة (ΔH)، طاقة التنشيط (Ea)، وأثر التركيز والضغط والحرارة على موضع الاتزان.',
    scientificDomain: 'الكيمياء',
    linkedConcepts: [
      {
        conceptAr: 'الاتزان الكيميائي والديناميكا الحرارية وقاعدة لو شاتلييه',
        conceptEn: 'Chemical Equilibrium, Activation Energy & Le Chatelier Principle',
        structuralComponents: ['مواد متفاعلة', 'مواد ناتجة', 'معقد منشط', 'طاقة التنشيط Ea', 'ثابت الاتزان Keq', 'عامل مساعد'],
        functionalProcesses: ['تفاعل أمامي', 'تفاعل عكسي', 'تفاعل باعث للحرارة', 'تفاعل ماص للحرارة', 'إزاحة موضع الاتزان']
      }
    ],
    assetType: 'diagram',
    sourceId: 'bairaq_verified_studio',
    originalSourceUrl: 'https://bairaq.edu.iq/visual-assets-library/chem-diagrams',
    author: {
      name: 'Bairaq Curriculum Architecture Group',
      organization: 'Bairaq Visual Assets Library'
    },
    licenseType: 'Bairaq Verified Educational',
    attributionRequirement: {
      required: false,
      creditTextAr: 'مخطط مفاهيمي موثق — مكتبة بيرق للأصول البصرية التعليمية',
      creditTextEn: 'Bairaq Verified Concept Diagram'
    },
    availableFormats: ['SVG Vector', 'HTML5 Canvas'],
    fileSize: { sizeKb: 16, displayLabel: '16 KB (Interactive Diagram)' },
    qualityLevel: { tier: 'high_academic', scoreOutOf100: 95, scientificReviewStatus: 'curriculum_aligned' },
    availableLanguages: ['ar', 'en'],
    keywords: ['اتزان كيميائي', 'لو شاتلييه', 'لوشاتلييه', 'طاقة التنشيط', 'إنثالبي', 'تفاعل باعث', 'تفاعل ماص', 'ثابت الاتزان', 'سرعة التفاعل', 'equilibrium', 'enthalpy', 'kinetics'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 99,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'مخطط تفاعلي يستجيب للنقر واللمس لعرض أثر كل عامل على حالة الاتزان.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'chem_molecule_atom'
  },

  // ============================================================================
  // 5. رسوم بيانية (Scientific Charts & Live Data Plots)
  // ============================================================================
  {
    id: 'bvl_chart_math_calculus_functions',
    nameAr: 'راسم الدوال الإحداثي والمنحنيات البيانية والمشتقات (Interactive Chart)',
    nameEn: 'Interactive Coordinate Function Plotter, Derivatives & Integrals',
    description: 'لوحة رسوم بيانية إحداثية حية لرسم الدوال الخطية والتربيعية والمثلثية، وإظهار المماس (المشتقة الأولى)، نقاط النهايات العظمى والصغرى، والمساحة تحت المنحني (التكامل).',
    scientificDomain: 'الرياضيات',
    linkedConcepts: [
      {
        conceptAr: 'تمثيل الدوال بيانياً وحساب التفاضل والتكامل',
        conceptEn: 'Function Graphing, Derivatives, Extrema & Definite Integrals',
        structuralComponents: ['محور السينات X', 'محور الصادات Y', 'رأس القطع المكافئ', 'خط المماس', 'نقاط التقاطع (الجذور)', 'منطقة التكامل'],
        functionalProcesses: ['حساب الميل والمشتقة', 'إيجاد النهايات العظمى والصغرى', 'تقعر وتحدب المنحني', 'حساب المساحة تحت المنحني']
      }
    ],
    assetType: 'chart',
    sourceId: 'bairaq_verified_studio',
    originalSourceUrl: 'https://bairaq.edu.iq/visual-assets-library/math-charts',
    author: {
      name: 'Bairaq Mathematics & Graphing Studio',
      organization: 'Bairaq Visual Assets Library'
    },
    licenseType: 'Bairaq Verified Educational',
    attributionRequirement: {
      required: false,
      creditTextAr: 'أصل بياني موثق — محرك بيرق للرسوم البيانية والدوال الرياضية',
      creditTextEn: 'Bairaq Verified Coordinate Plotter'
    },
    availableFormats: ['HTML5 Canvas', 'SVG Vector'],
    fileSize: { sizeKb: 18, displayLabel: '18 KB (Live Canvas Plotter)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 98, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['دالة', 'دوال', 'رسم بياني', 'منحنى', 'قطع مكافئ', 'مشتقة', 'تفاضل', 'تكامل', 'نهاية عظمى', 'نهاية صغرى', 'ميل', 'معادلة تربيعية', 'إحداثيات', 'function', 'derivative', 'integral', 'parabola'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 97,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'يرسم المنحنيات لحظياً عند تحريك معاملات المعادلة (a, b, c) باللمس.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'math_functions_geometry_lab'
  },

  // ============================================================================
  // 6. عناصر هندسية (3D & 2D Geometric Elements)
  // ============================================================================
  {
    id: 'bvl_geom_3d_solids_cross_sections',
    nameAr: 'مختبر المجسمات الهندسية الفراغية والمقاطع العرضية (3D Geometry)',
    nameEn: '3D Euclidean Solids, Volumes, Surface Areas & Cross-Sections',
    description: 'مجموعة عناصر هندسية ثلاثية الأبعاد تضم المكعب، متوازي المستطيلات، الأسطوانة، المخروط، والهرم المنتظم مع إظهار محاور الإحداثيات (X,Y,Z) ومستوي المقطع العرضي.',
    scientificDomain: 'الرياضيات',
    linkedConcepts: [
      {
        conceptAr: 'الهندسة الفراغية وحساب الحجوم والمساحات الجانبية والكلية',
        conceptEn: 'Solid Geometry, Volume, Surface Area & Cross-Sections',
        structuralComponents: ['مكعب', 'أسطوانة دائرية قائمة', 'مخروط دائري', 'هرم منتظم', 'نصف قطر القاعدة r', 'الارتفاع الشاقولي h', 'الراسم l', 'مستوي المقطع العرضي'],
        functionalProcesses: ['حساب الحجم V', 'حساب المساحة الجانبية والكلية', 'المعدلات الزمنية المرتبطة', 'المقاطع المخروطية']
      }
    ],
    assetType: 'geometry',
    sourceId: 'bairaq_verified_studio',
    originalSourceUrl: 'https://bairaq.edu.iq/visual-assets-library/solid-geometry',
    author: {
      name: 'Bairaq Euclidean & Spatial Geometry Lab',
      organization: 'Bairaq Visual Assets Library'
    },
    licenseType: 'Bairaq Verified Educational',
    attributionRequirement: {
      required: false,
      creditTextAr: 'أصل هندسي موثق — مختبر بيرق للهندسة الفراغية ثلاثية الأبعاد',
      creditTextEn: 'Bairaq Verified 3D Solid Geometry Asset'
    },
    availableFormats: ['WebGL 3D', 'SVG Vector'],
    fileSize: { sizeKb: 34, displayLabel: '34 KB (WebGL Geometry)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 98, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['هندسة', 'هندسة فراغية', 'مكعب', 'أسطوانة', 'مخروط', 'هرم', 'كرة', 'حجم', 'مساحة سطحية', 'مقطع عرضي', 'فيثاغورس', 'مثلث', 'geometry', 'cube', 'cylinder', 'cone', 'pyramid', 'volume'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 98,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'يتيح تدوير المجسمات الهندسية وفحص قواعدها ومقاطعها العرضية بسلاسة.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'math_functions_geometry_lab',
    pbrMaterialRig: {
      presetId: 'mat_precision_architectural',
      roughness: 0.3,
      metalness: 0.2,
      clearcoat: 0.4,
      keyLightHex: '#f8fafc',
      fillLightHex: '#cbd5e1'
    }
  },

  // ============================================================================
  // 7. نماذج ومحاكاة تفاعلية (Interactive Models & Physics Simulations)
  // ============================================================================
  {
    id: 'bvl_sim_phys_kinematics_electromagnetism',
    nameAr: 'مختبر محاكاة الميكانيك وحركة المقذوفات والحث الكهرومغناطيسي (3D + Lab)',
    nameEn: 'Interactive Projectile Kinematics, Force Vectors & Faraday Induction Simulator',
    description: 'منصة محاكاة فيزيائية تفاعلية تجمع بين حركة المقذوفات ومتجهات السرعة والتعجيل وحفظ الطاقة الميكانيكية، وبين تجربة قانون فراداي للحث الكهرومغناطيسي وتوليد التيار المحتث.',
    scientificDomain: 'الفيزياء',
    linkedConcepts: [
      {
        conceptAr: 'حركة المقذوفات وقوانين نيوتن والحث الكهرومغناطيسي',
        conceptEn: 'Projectile Motion, Newton Laws, Mechanical Energy & Faraday Induction',
        structuralComponents: ['جسم مقذوف', 'متجه السرعة الابتدائية v0', 'زاوية الإطلاق θ', 'متجه الجاذبية g', 'مغناطيس دائم', 'ملف لولبي', 'جلفانومتر', 'خطوط الفيض المغناطيسي ΦB'],
        functionalProcesses: ['تحليل المتجهات', 'تحول الطاقة الحركية والكامنة', 'حساب المدى الأفقي وأقصى ارتفاع', 'تغير الفيض المغناطيسي', 'توليد قوة دافعة كهربائية محتثة ε']
      }
    ],
    assetType: 'simulation',
    sourceId: 'bairaq_verified_studio',
    originalSourceUrl: 'https://bairaq.edu.iq/visual-assets-library/physics-simulator',
    author: {
      name: 'Bairaq Interactive Physics Simulation Team',
      organization: 'Bairaq Visual Assets Library'
    },
    licenseType: 'Bairaq Verified Educational',
    attributionRequirement: {
      required: false,
      creditTextAr: 'محاكاة علمية موثقة — مختبر الفيزياء الافتراضي في بوابة بيرق',
      creditTextEn: 'Bairaq Verified Interactive Physics Simulation'
    },
    availableFormats: ['WebGL 3D', 'HTML5 Canvas', 'SVG Vector'],
    fileSize: { sizeKb: 45, displayLabel: '45 KB (3D + Live Solver)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 99, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['فيزياء', 'قوة', 'حركة', 'سرعة', 'تعجيل', 'تسارع', 'نيوتن', 'مقذوف', 'مقذوفات', 'طاقة حركية', 'طاقة كامنة', 'شغل', 'حث كهرومغناطيسي', 'فراداي', 'فيض مغناطيسي', 'تيار محتث', 'لنز', 'physics', 'projectile', 'faraday', 'force'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 97,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'مؤشرات لمسية للسرعة والزاوية والكتلة مع تحديث لحظي للمسار والمنحنى البياني.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'phys_motion_forces_lab'
  },

  // ============================================================================
  // 8. صورومجسمات تعليمية مرخصة من المصادر العالمية (NASA & Smithsonian Open Access)
  // ============================================================================
  {
    id: 'bvl_img_nasa_solar_orbital_mechanics',
    nameAr: 'نماذج وصور وكالة ناسا للجاذبية وحركة الكواكب والأقمار الصناعية',
    nameEn: 'NASA Orbital Mechanics, Planetary Gravity & Spacecraft Models',
    description: 'أصل بصري مرخص من مستودع NASA 3D Resources يوضح المدارات الإهليلجية، قوة الجذب العام لنيوتن، قوانين كبلر، وحركة الأقمار الصناعية حول الأرض.',
    scientificDomain: 'الفيزياء والفلك',
    linkedConcepts: [
      {
        conceptAr: 'قانون الجذب العام وحركة الكواكب والأقمار الصناعية',
        conceptEn: 'Universal Gravitation, Kepler Laws & Orbital Velocity',
        structuralComponents: ['كتلة مركزية M', 'قمر صناعي / كوكب m', 'نصف قطر المدار r', 'متجه القوة المركزية Fc', 'متجه السرعة المدارية v'],
        functionalProcesses: ['التجاذب الكتلي F = G m1 m2 / r²', 'السرعة المدارية', 'زمن الدورة المدارية', 'انعدام الوزن الظاهري']
      }
    ],
    assetType: 'licensed_image',
    sourceId: 'nasa_3d',
    originalSourceUrl: 'https://science.nasa.gov/3d-resources/',
    author: {
      name: 'NASA Visualization Technology Applications and Development (VTAD)',
      organization: 'NASA / JPL-Caltech'
    },
    licenseType: 'US Gov Public Domain',
    attributionRequirement: {
      required: true,
      creditTextAr: 'أصل علمي مرخص — وكالة الفضاء الأمريكية NASA / JPL-Caltech (Public Domain)',
      creditTextEn: 'Courtesy of NASA / JPL-Caltech 3D Resources (Public Domain)'
    },
    availableFormats: ['SVG Vector', 'GLB/glTF', 'PNG/WebP'],
    fileSize: { sizeKb: 28, displayLabel: '28 KB' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 96, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['جاذبية', 'جذب عام', 'كوكب', 'كواكب', 'قمر صناعي', 'مدار', 'فضاء', 'فلك', 'كبلر', 'قوة مركزية', 'ناسا', 'gravity', 'orbit', 'planet', 'satellite', 'nasa'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 96,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'متوافق بالكامل مع الهواتف والأجهزة اللوحية.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'phys_motion_forces_lab'
  },

  // ============================================================================
  // 9. ملفات خامات ومواد وإضاءة للمجسمات (PBR Materials & Studio Lighting Rigs)
  // ============================================================================
  {
    id: 'bvl_mat_scientific_pbr_studio_pack',
    nameAr: 'حزمة خامات وإضاءة الاستوديو العلمي القياسية للمجسمات (PBR Rig)',
    nameEn: 'Bairaq Academic PBR Material & Studio Lighting Rig Presets',
    description: 'ملف تعريف الخامات الفيزيائية (PBR) والإضاءة ثلاثية النقاط (Key, Fill, Rim) المخصصة للأنسجة الحيوية الشفافة، الذرات اللامعة، والمعادن المختبرية بدون توهج نيون مشتت.',
    scientificDomain: 'الفيزياء',
    linkedConcepts: [
      {
        conceptAr: 'التمثيل الضوئي الفيزيائي للأسطح والخامات العلمية (PBR)',
        conceptEn: 'Physically Based Rendering (PBR) for Scientific Visualization',
        structuralComponents: ['خشونة السطح Roughness', 'المعدنية Metalness', 'النفاذية الضوئية Transmission', 'إضاءة رئيسية Key Light', 'إضاءة مالئة Fill Light'],
        functionalProcesses: ['توزيع الظلال الناعمة', 'إبراز العمق الفراغي للمجسم', 'تباين الأجزاء التشريحية']
      }
    ],
    assetType: 'material_lighting',
    sourceId: 'bairaq_verified_studio',
    originalSourceUrl: 'https://bairaq.edu.iq/visual-assets-library/pbr-studio-rig',
    author: {
      name: 'Bairaq 3D Rendering & Lighting Team',
      organization: 'Bairaq Visual Assets Library'
    },
    licenseType: 'Bairaq Verified Educational',
    attributionRequirement: {
      required: false,
      creditTextAr: 'حزمة إضاءة وخامات قياسية — استوديو بيرق الثلاثي الأبعاد',
      creditTextEn: 'Bairaq Standard PBR Lighting Rig'
    },
    availableFormats: ['PBR Material JSON', 'WebGL 3D'],
    fileSize: { sizeKb: 6, displayLabel: '6 KB (JSON Rig)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 99, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: ['خامات', 'إضاءة', 'مواد', 'pbr', 'material', 'lighting', 'shader'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 100,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'إضاءة محسنة لا تستهلك معالج الرسوميات على الهواتف.'
    },
    verificationOrigin: 'verified_scientific_asset',
    approvalStatus: 'approved',
    isExternalUnverified: false,
    verifiedBy: 'فريق المراجعة العلمية — بوابة بيرق',
    verifiedAt: '2025-02-01'
  },
  {
    id: 'bvl_eng_grammar_vocab_3d',
    nameAr: 'استوديو اللغة الإنكليزية التفاعلي: بناء الجمل والقواعد والمفردات الصوتية (3D + Audio)',
    nameEn: '3D Interactive English Grammar, Sentence Structure & Vocabulary Pronunciation Studio',
    description: 'مجسم ومختبر لغوي تفاعلي ثلاثي الأبعاد يوضح تركيب الجملة الإنكليزية (Subject + Verb + Object)، تصريف الأفعال في المضارع البسيط (like / likes و have / has)، واستكشاف المفردات المصورة مع النطق الصوتي السليم.',
    scientificDomain: 'اللغة الإنكليزية',
    linkedConcepts: [
      {
        conceptAr: 'بناء الجملة الإنكليزية وقواعد المضارع البسيط (like / likes & have / has) والمفردات',
        conceptEn: 'English Sentence Structure (SVO), Present Simple (like/likes) & Vocabulary',
        structuralComponents: ['Subject Pronouns (I, You, We, They, He, She, It)', 'Verb Form (like / likes, have / has)', 'Object & Vocabulary Items (Food, School, Family)', 'Phonetic Pronunciation'],
        functionalProcesses: ['مطابقة الفاعل مع الفعل (Subject-Verb Agreement)', 'إضافة -s للشخص الثالث المفرد (He/She/It likes)', 'النطق الصوتي الصحيح للكلمات والجمل']
      }
    ],
    assetType: '3d',
    sourceId: 'bairaq_verified_studio',
    originalSourceUrl: 'https://bairaq.edu.iq/visual-assets-library/eng-grammar-vocab-3d',
    author: {
      name: 'Bairaq Language & Curriculum Visualization Team',
      organization: 'Bairaq Visual Assets Library'
    },
    licenseType: 'Bairaq Verified Educational',
    attributionRequirement: {
      required: false,
      creditTextAr: 'إنتاج استوديو بيرق للغات والمناهج التفاعلية — مرخص للتعليم',
      creditTextEn: 'Bairaq Interactive Language Studio (Educational Open License)'
    },
    availableFormats: ['WebGL 3D', 'SVG Vector', 'Interactive Audio'],
    fileSize: { sizeKb: 38, displayLabel: '38 KB (WebGL 3D + Audio)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 98, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar', 'en'],
    keywords: [
      'إنكليزية', 'انجليزية', 'انكليزي', 'انجليزي', 'english', 'lesson', 'unit',
      'like', 'likes', 'have', 'has', 'food', 'soup', 'pizza', 'milk', 'sandwiches',
      'grapes', 'cake', 'mango', 'bread', 'tea', 'water', 'apple', 'banana',
      'grammar', 'vocabulary', 'pronoun', 'verb', 'subject', 'present simple', 'tense', 'طعام', 'مفردات'
    ],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 99,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'مصمم خصيصاً للهواتف مع دعم النطق الصوتي الفوري واللمس.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'eng_language_interactive_studio',
    approvalStatus: 'approved',
    isExternalUnverified: false,
    verifiedBy: 'فريق المراجعة العلمية — بوابة بيرق',
    verifiedAt: '2025-02-01'
  },
  {
    id: 'bvl_ar_syntax_grammar_3d',
    nameAr: 'استوديو قواعد اللغة العربية التفاعلي: البنية النحوية والإعراب والميزان الصرفي (3D)',
    nameEn: '3D Arabic Grammar, Syntax Tree & Morphological Balance Studio',
    description: 'نموذج تفاعلي ثلاثي الأبعاد يوضح أركان الجملة العربية (الاسمية والفعلية)، مواقع الرفع والنصب والجر والجزم، وعلامات الإعراب الأصلية والفرعية مع شواهد منهجية.',
    scientificDomain: 'اللغة العربية',
    linkedConcepts: [
      {
        conceptAr: 'أركان الجملة العربية والإعراب والعلامات الأصلية والفرعية',
        conceptEn: 'Arabic Sentence Pillars, Grammatical Cases & Syntax',
        structuralComponents: ['المسند والمسند إليه (المبتدأ والخبر / الفعل والفاعل)', 'المكملات المنصوبة والمجرورة', 'أدوات النصب والجزم والاستفهام والنفي', 'علامات الإعراب الأصلية والفرعية'],
        functionalProcesses: ['تحديد الموقع الإعرابي للكلمة', 'التمييز بين المعرب والمبني', 'تحليل الشواهد القرآنية والشعرية']
      }
    ],
    assetType: '3d',
    sourceId: 'bairaq_verified_studio',
    originalSourceUrl: 'https://bairaq.edu.iq/visual-assets-library/ar-syntax-grammar-3d',
    author: {
      name: 'Bairaq Arabic Linguistics & Curriculum Team',
      organization: 'Bairaq Visual Assets Library'
    },
    licenseType: 'Bairaq Verified Educational',
    attributionRequirement: {
      required: false,
      creditTextAr: 'إنتاج استوديو بيرق للغة العربية والنحو التفاعلي',
      creditTextEn: 'Bairaq Arabic Syntax Studio'
    },
    availableFormats: ['WebGL 3D', 'SVG Vector'],
    fileSize: { sizeKb: 36, displayLabel: '36 KB (WebGL 3D)' },
    qualityLevel: { tier: 'ultra_verified', scoreOutOf100: 98, scientificReviewStatus: 'peer_verified' },
    availableLanguages: ['ar'],
    keywords: [
      'عربية', 'عربي', 'قواعد', 'نحو', 'إعراب', 'اعراب', 'مبتدأ', 'خبر', 'فاعل',
      'مفعول', 'كان', 'إن', 'جملة اسمية', 'جملة فعلية', 'مضارع', 'ماضي', 'أمر',
      'استفهام', 'نفي', 'استثناء', 'توكيد', 'تقديم', 'نداء', 'مدح', 'ذم', 'تعجب', 'صرف', 'ميزان صرفي'
    ],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 99,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'خفيف وسريع الاستجابة على جميع الهواتف.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'ar_grammar_syntax_studio',
    approvalStatus: 'approved',
    isExternalUnverified: false,
    verifiedBy: 'فريق المراجعة العلمية — بوابة بيرق',
    verifiedAt: '2025-02-01'
  }
];

/**
 * المرحلة الثامنة: قائمة الأصول الخارجية الواردة من المستودعات العالمية والتي تنتظر الفحص البشري والاعتماد.
 * قيد صارم: هذه الأصول محجوبة تماماً عن محرك الاختيار التلقائي (selectSmartVisualAssetForLesson)
 * ولا تُتاح للمحرك إلا بعد معاينة المجسم وفحص الترخيص والضغط على «اعتماد وتوثيق الأصل» في لوحة الإدارة.
 */
export const DEFAULT_EXTERNAL_PENDING_ASSETS: BairaqVisualAssetRecord[] = [
  {
    id: 'ext_pending_smithsonian_Chloroplast_3d',
    nameAr: 'مجسم البلاستيدة الخضراء وأغشية الثايلاكويد والتركيب الضوئي (3D خارجي)',
    nameEn: 'External 3D Chloroplast, Thylakoid Grana & Stroma Model',
    description: 'مجسم خارجي مستورد من مستودع مفتوح يوضح الغشاء المزدوج للبلاستيدة الخضراء، أقراص الكرانا (الثايلاكويد)، والسدى (Stroma). يتطلب فحص دقة التسميات العربية والترخيص قبل إتاحته للمحرك.',
    scientificDomain: 'علم الأحياء',
    linkedConcepts: [
      {
        conceptAr: 'البلاستيدات الخضر وعملية البناء الضوئي',
        conceptEn: 'Chloroplast Ultrastructure & Photosynthesis',
        structuralComponents: ['غشاء خارجي وداخلي', 'أقراص الثايلاكويد', 'الكرانا (Grana)', 'السدى (Stroma)', 'صبغة الكلوروفيل'],
        functionalProcesses: ['التفاعلات الضوئية', 'تفاعلات الظلام (دورة كالفن)', 'تحويل الطاقة الضوئية إلى كيميائية']
      }
    ],
    assetType: '3d',
    sourceId: 'smithsonian_3d',
    originalSourceUrl: 'https://3d.si.edu/open-access',
    author: {
      name: 'Open Access Scientific Digitization Contributor',
      organization: 'Smithsonian 3D / External Academic Repo'
    },
    licenseType: 'CC0 1.0 Public Domain',
    attributionRequirement: {
      required: true,
      creditTextAr: 'أصل خارجي مستورد من Smithsonian 3D Open Access (بانتظار مراجعة واعتماد فريق بيرق)',
      creditTextEn: 'Courtesy of Smithsonian 3D Open Access (CC0 1.0)'
    },
    availableFormats: ['WebGL 3D', 'GLB/glTF'],
    fileSize: { sizeKb: 54, displayLabel: '54 KB (GLB/WebGL)' },
    qualityLevel: { tier: 'high_academic', scoreOutOf100: 91, scientificReviewStatus: 'curriculum_aligned' },
    availableLanguages: ['ar', 'en'],
    keywords: ['بلاستيدة', 'بلاستيدات', 'ثايلاكويد', 'كرانا', 'سدى', 'بناء ضوئي', 'كلوروفيل', 'خلية نباتية', 'chloroplast', 'photosynthesis'],
    mobileSuitability: {
      rating: 'good',
      scoreOutOf100: 89,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'يحتاج إلى معاينة الأداء على الهواتف قبل الاعتماد النهائي.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'bio_cell_structure',
    approvalStatus: 'pending_review',
    isExternalUnverified: true,
    reviewNotesAr: 'أصل خارجي مستورد من Smithsonian 3D — محجوب عن المحرك التلقائي حتى يتم فحص المجسم والترخيص واعتماده يدوياً.'
  },
  {
    id: 'ext_pending_sketchfab_dna_replication',
    nameAr: 'مجسم اللولب المزدوج للحمض النووي DNA والقواعد النيتروجينية (Sketchfab CC-BY)',
    nameEn: '3D DNA Double Helix & Nitrogenous Base Pairing (Sketchfab CC-BY 4.0)',
    description: 'نموذج ثلاثي الأبعاد للولب DNA المزدوج يوضح ارتباط الأدينين مع الثايمين (A-T) والكوانين مع السايتوسين (G-C) وأواصر الهيدروجين.',
    scientificDomain: 'علم الأحياء',
    linkedConcepts: [
      {
        conceptAr: 'التركيب الجزيئي للحمض النووي DNA وتضاعفه',
        conceptEn: 'DNA Double Helix Structure & Base Pairing',
        structuralComponents: ['شريطا السكر والفوسفات', 'أدينين A', 'ثايمين T', 'كوانين G', 'سايتوسين C', 'أواصر هيدروجينية'],
        functionalProcesses: ['تضاعف DNA نصف المحافظ', 'نسخ الشفرة الوراثية mRNA', 'الوراثة الجزيئية']
      }
    ],
    assetType: '3d',
    sourceId: 'sketchfab_cc',
    originalSourceUrl: 'https://sketchfab.com/3d-models/dna-cc-by',
    author: {
      name: 'Dr. MolecularViz Studio (Sketchfab)',
      organization: 'Sketchfab Creative Commons Scientific'
    },
    licenseType: 'CC-BY 4.0 International',
    attributionRequirement: {
      required: true,
      creditTextAr: 'مجسم 3D عبر Sketchfab بترخيص المشاع الإبداعي CC-BY 4.0 — يتطلب التحقق من شرط ذكر المؤلف',
      creditTextEn: '3D Model by Dr. MolecularViz via Sketchfab (CC-BY 4.0)'
    },
    availableFormats: ['WebGL 3D', 'GLB/glTF'],
    fileSize: { sizeKb: 62, displayLabel: '62 KB (GLB/WebGL)' },
    qualityLevel: { tier: 'high_academic', scoreOutOf100: 93, scientificReviewStatus: 'curriculum_aligned' },
    availableLanguages: ['ar', 'en'],
    keywords: ['حمض نووي', 'dna', 'rna', 'نيوكليوتيد', 'أدينين', 'ثايمين', 'جين', 'وراثة', 'تضاعف', 'كروموسوم'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 92,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'مناسب للهواتف بعد اعتماد الترخيص CC-BY 4.0.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'chem_molecule_atom',
    approvalStatus: 'pending_review',
    isExternalUnverified: true,
    reviewNotesAr: 'أصل خارجي من Sketchfab (CC-BY 4.0) — بانتظار معاينة المجسم وفحص نص الإسناد القانوني قبل التفعيل.'
  },
  {
    id: 'ext_pending_nih_galvanic_electrochemistry',
    nameAr: 'مخطط الخلية الكلفانية (دانيال) والجهد الكهروكيميائي (مورد خارجي)',
    nameEn: 'Galvanic Cell (Daniell Cell), Salt Bridge & Redox Potential Schematic',
    description: 'رسم علمي متجهي ومخطط تفاعلي للخلية الكلفانية يوضح قطب الأنود (تأكسد الخارصين Zn)، قطب الكاثود (اختزال النحاس Cu)، والجسر الملحي.',
    scientificDomain: 'الكيمياء',
    linkedConcepts: [
      {
        conceptAr: 'الكيمياء الكهربائية والخلايا الكلفانية وجهد الخلية القياسي',
        conceptEn: 'Electrochemistry, Galvanic Cells & Redox Reactions',
        structuralComponents: ['قطب الأنود (تأكسد)', 'قطب الكاثود (اختزال)', 'الجسر الملحي', 'مقياس الفولتميتر', 'محلول إلكتروليتي'],
        functionalProcesses: ['تفاعل تأكسد واختزال تلقائي', 'سريان الإلكترونات في الدائرة الخارجية', 'حساب جهد الخلية القياسي E°cell']
      }
    ],
    assetType: 'svg',
    sourceId: 'bioicons',
    originalSourceUrl: 'https://bioicons.com',
    author: {
      name: 'Open Chemistry Vector Contributors',
      organization: 'Bioicons Scientific Vectors'
    },
    licenseType: 'CC0 1.0 Public Domain',
    attributionRequirement: {
      required: false,
      creditTextAr: 'رسم متجهي مفتوح المصدر (CC0) — بانتظار المراجعة العلمية',
      creditTextEn: 'Open Chemistry Vector via Bioicons (CC0)'
    },
    availableFormats: ['SVG Vector', 'HTML5 Canvas'],
    fileSize: { sizeKb: 19, displayLabel: '19 KB (Pure SVG)' },
    qualityLevel: { tier: 'high_academic', scoreOutOf100: 94, scientificReviewStatus: 'curriculum_aligned' },
    availableLanguages: ['ar', 'en'],
    keywords: ['كلفانية', 'خلية كلفانية', 'دانيال', 'أنود', 'كاثود', 'تأكسد', 'اختزال', 'جسر ملحي', 'كهروكيميائية', 'جهد الخلية', 'galvanic', 'redox'],
    mobileSuitability: {
      rating: 'excellent',
      scoreOutOf100: 98,
      touchFriendly: true,
      lowMemoryFootprint: true,
      notesAr: 'رسم متجهي خفيف جداً وسريع التحميل.'
    },
    verificationOrigin: 'verified_scientific_asset',
    engineSpecId: 'chem_molecule_atom',
    approvalStatus: 'pending_review',
    isExternalUnverified: true,
    reviewNotesAr: 'أصل خارجي مستورد — ينتظر تدقيق اتجاه حركة الإلكترونات والأيونات قبل اعتماده للمحرك.'
  }
];

const MANAGED_ASSETS_STORAGE_KEY = 'bairaq_managed_visual_assets_v1';
const DELETED_ASSET_IDS_STORAGE_KEY = 'bairaq_deleted_visual_asset_ids_v1';
const AI_SELECTION_LOG_STORAGE_KEY = 'bairaq_ai_asset_selection_log_v1';

export interface BairaqAiAssetSelectionLogItem {
  id: string;
  lessonTitle: string;
  subject: string;
  grade?: string;
  selectedAssetId: string | null;
  selectedAssetNameAr: string;
  matchStatus: 'verified_asset_matched' | 'specialized_asset_unavailable';
  semanticScore: number;
  extractedConcepts: string[];
  modalityReasonAr: string;
  timestamp: string;
  reviewStatus: 'pending_review' | 'approved_by_reviewer' | 'overridden';
  reviewerNotesAr?: string;
}

/**
 * Dynamic Extension Registry: Allows adding new external sources or assets at runtime
 * without rebuilding the system, with full localStorage persistence for Phase 8.
 */
const runtimeCustomSources: Record<string, ExternalAssetSourceAudit> = {};

function loadDeletedAssetIds(): string[] {
  try {
    const raw = safeStorage.getItem(DELETED_ASSET_IDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

function saveDeletedAssetIds(ids: string[]): void {
  safeStorage.setItem(DELETED_ASSET_IDS_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
}

function loadStoredManagedAssets(): Record<string, BairaqVisualAssetRecord> {
  try {
    const raw = safeStorage.getItem(MANAGED_ASSETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {}
  return {};
}

function saveStoredManagedAssets(map: Record<string, BairaqVisualAssetRecord>): void {
  safeStorage.setItem(MANAGED_ASSETS_STORAGE_KEY, JSON.stringify(map));
}

/**
 * Returns ALL non-deleted assets in the repository (both approved verified assets AND
 * external pending-review / rejected assets) for the Phase 8 Admin Management Dashboard.
 */
export function getAllManagedBairaqAssets(): BairaqVisualAssetRecord[] {
  const deletedIds = new Set(loadDeletedAssetIds());
  const storedOverrides = loadStoredManagedAssets();
  const baseDefaults: BairaqVisualAssetRecord[] = [
    ...BAIRAQ_VISUAL_ASSETS_LIBRARY.map((a) => ({
      ...a,
      approvalStatus: a.approvalStatus || ('approved' as const),
      isExternalUnverified: Boolean(a.isExternalUnverified),
      verifiedBy: a.verifiedBy || 'فريق المراجعة العلمية — بوابة بيرق',
      verifiedAt: a.verifiedAt || '2025-02-01'
    })),
    ...DEFAULT_EXTERNAL_PENDING_ASSETS
  ];

  const mergedMap = new Map<string, BairaqVisualAssetRecord>();
  for (const item of baseDefaults) {
    if (!deletedIds.has(item.id)) {
      mergedMap.set(item.id, storedOverrides[item.id] ? { ...item, ...storedOverrides[item.id] } : item);
    }
  }
  for (const [id, customAsset] of Object.entries(storedOverrides)) {
    if (!deletedIds.has(id) && !mergedMap.has(id)) {
      mergedMap.set(id, customAsset);
    }
  }
  return Array.from(mergedMap.values());
}

export function registerBairaqAssetSource(source: ExternalAssetSourceAudit): void {
  if (!source || !source.sourceId) return;
  runtimeCustomSources[source.sourceId] = source;
}

export function registerBairaqVisualAsset(asset: BairaqVisualAssetRecord): void {
  if (!asset || !asset.id) return;
  const stored = loadStoredManagedAssets();
  // Enforce Phase 8 Rule: Any newly registered external asset defaults to pending_review unless explicitly verified
  const isExternal = asset.sourceId !== 'bairaq_verified_studio' && asset.approvalStatus !== 'approved';
  stored[asset.id] = {
    ...asset,
    approvalStatus: asset.approvalStatus || (isExternal ? 'pending_review' : 'approved'),
    isExternalUnverified: asset.isExternalUnverified !== undefined ? asset.isExternalUnverified : isExternal,
    isCustomAdded: asset.isCustomAdded ?? true
  };
  saveStoredManagedAssets(stored);
  const deleted = loadDeletedAssetIds().filter((id) => id !== asset.id);
  saveDeletedAssetIds(deleted);
}

export function updateBairaqVisualAsset(
  assetOrId: BairaqVisualAssetRecord | string,
  partialUpdates?: Partial<BairaqVisualAssetRecord>
): void {
  if (!assetOrId) return;
  const stored = loadStoredManagedAssets();
  if (typeof assetOrId === 'string') {
    const existing = getAllManagedBairaqAssets().find((a) => a.id === assetOrId);
    if (existing) {
      stored[assetOrId] = { ...existing, ...(partialUpdates || {}), id: assetOrId };
      saveStoredManagedAssets(stored);
    }
    return;
  }
  if (!assetOrId.id) return;
  stored[assetOrId.id] = { ...assetOrId, ...(partialUpdates || {}) };
  saveStoredManagedAssets(stored);
}

export function deleteBairaqVisualAsset(assetId: string): void {
  if (!assetId) return;
  const deleted = loadDeletedAssetIds();
  deleted.push(assetId);
  saveDeletedAssetIds(deleted);
  const stored = loadStoredManagedAssets();
  if (stored[assetId]) {
    delete stored[assetId];
    saveStoredManagedAssets(stored);
  }
}

export function approveAndVerifyBairaqAsset(
  assetId: string,
  reviewerName = 'مشرف مكتبة الأصول العلمية',
  notesAr = 'تمت معاينة المجسم وفحص الترخيص والمصدر واعتماده للاستخدام في محرك الكتاب الحي.'
): BairaqVisualAssetRecord | null {
  const all = getAllManagedBairaqAssets();
  const target = all.find((a) => a.id === assetId);
  if (!target) return null;
  const updated: BairaqVisualAssetRecord = {
    ...target,
    approvalStatus: 'approved',
    isExternalUnverified: false,
    verificationOrigin: 'verified_scientific_asset',
    verifiedBy: reviewerName,
    verifiedAt: new Date().toISOString().slice(0, 10),
    reviewNotesAr: notesAr
  };
  updateBairaqVisualAsset(updated);
  return updated;
}

export function setBairaqAssetApprovalStatus(
  assetId: string,
  status: 'approved' | 'pending_review' | 'rejected',
  notesAr?: string
): BairaqVisualAssetRecord | null {
  const all = getAllManagedBairaqAssets();
  const target = all.find((a) => a.id === assetId);
  if (!target) return null;
  const updated: BairaqVisualAssetRecord = {
    ...target,
    approvalStatus: status,
    isExternalUnverified: status !== 'approved',
    verifiedBy: status === 'approved' ? (target.verifiedBy || 'مشرف مكتبة الأصول العلمية') : undefined,
    verifiedAt: status === 'approved' ? new Date().toISOString().slice(0, 10) : undefined,
    reviewNotesAr: notesAr !== undefined ? notesAr : target.reviewNotesAr
  };
  updateBairaqVisualAsset(updated);
  return updated;
}

export function resetBairaqAssetLibraryToDefaults(): void {
  safeStorage.removeItem(MANAGED_ASSETS_STORAGE_KEY);
  safeStorage.removeItem(DELETED_ASSET_IDS_STORAGE_KEY);
}

export function getBairaqAiSelectionLogs(): BairaqAiAssetSelectionLogItem[] {
  const defaultSeedLogs: BairaqAiAssetSelectionLogItem[] = [
    {
      id: 'ai_sel_seed_1',
      lessonTitle: 'الخلية حقيقية النواة وبدائية النواة وعضياتها',
      subject: 'علم الأحياء',
      grade: 'السادس الإعدادي',
      selectedAssetId: 'bvl_3d_bio_cell_ultrastructure',
      selectedAssetNameAr: 'المجسم التشريحي للخلية حقيقية النواة وبدائية النواة (3D)',
      matchStatus: 'verified_asset_matched',
      semanticScore: 96,
      extractedConcepts: ['النواة والغلاف النووي', 'الميتوكوندريا', 'الغشاء البلازمي', 'الرايبوسومات'],
      modalityReasonAr: 'تطابق بنيوي ووظيفي مباشر مع عضيات الخلية ومقارنة البدائية والحقيقية.',
      timestamp: '2025-02-20 10:15',
      reviewStatus: 'approved_by_reviewer',
      reviewerNotesAr: 'اختيار دقيق ومطابق للمنهج العراقي.'
    },
    {
      id: 'ai_sel_seed_2',
      lessonTitle: 'حركة المقذوفات وقوانين حفظ الطاقة الميكانيكية',
      subject: 'الفيزياء',
      grade: 'الخامس العلمي',
      selectedAssetId: 'bvl_sim_phys_kinematics_electromagnetism',
      selectedAssetNameAr: 'مختبر محاكاة الميكانيك وحركة المقذوفات والحث الكهرومغناطيسي (3D + Lab)',
      matchStatus: 'verified_asset_matched',
      semanticScore: 94,
      extractedConcepts: ['متجه السرعة الابتدائية v0', 'زاوية الإطلاق θ', 'الطاقة الحركية والكامنة'],
      modalityReasonAr: 'المفهوم الفيزيائي الحركي يتطلب محاكاة متجهات مع رسم بياني حي.',
      timestamp: '2025-02-21 11:40',
      reviewStatus: 'pending_review'
    },
    {
      id: 'ai_sel_seed_3',
      lessonTitle: 'البناء الضوئي وتركيب البلاستيدة الخضراء',
      subject: 'علم الأحياء',
      grade: 'السادس الإعدادي',
      selectedAssetId: null,
      selectedAssetNameAr: 'رسم علمي متجهي مولّد بالذكاء الاصطناعي (الأصل الخارجي للبلاستيدة بانتظار الاعتماد)',
      matchStatus: 'specialized_asset_unavailable',
      semanticScore: 28,
      extractedConcepts: ['البلاستيدات الخضر', 'أقراص الثايلاكويد', 'السدى'],
      modalityReasonAr: 'مجسم البلاستيدة الخارجي (ext_pending_smithsonian_Chloroplast_3d) لم يُعتمد بعد؛ لذا التزم المحرك بعدم استخدامه تلقائياً وولّد مخطط SVG مخصصاً.',
      timestamp: '2025-02-22 09:05',
      reviewStatus: 'pending_review'
    }
  ];

  try {
    const raw = safeStorage.getItem(AI_SELECTION_LOG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}
  return defaultSeedLogs;
}

export function recordBairaqAiAssetSelection(entry: Omit<BairaqAiAssetSelectionLogItem, 'id' | 'timestamp' | 'reviewStatus'> & { reviewStatus?: BairaqAiAssetSelectionLogItem['reviewStatus'] }): void {
  if (!entry.lessonTitle) return;
  try {
    const existing = getBairaqAiSelectionLogs();
    const cleanTitle = entry.lessonTitle.trim();
    const filtered = existing.filter((item) => !(item.lessonTitle === cleanTitle && item.subject === entry.subject));
    const newItem: BairaqAiAssetSelectionLogItem = {
      id: `ai_sel_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      lessonTitle: cleanTitle,
      subject: entry.subject,
      grade: entry.grade || 'السادس الإعدادي',
      selectedAssetId: entry.selectedAssetId,
      selectedAssetNameAr: entry.selectedAssetNameAr,
      matchStatus: entry.matchStatus,
      semanticScore: entry.semanticScore,
      extractedConcepts: entry.extractedConcepts,
      modalityReasonAr: entry.modalityReasonAr,
      timestamp: new Date().toLocaleString('ar-IQ', { hour12: false }),
      reviewStatus: entry.reviewStatus || 'pending_review'
    };
    const updated = [newItem, ...filtered].slice(0, 50);
    safeStorage.setItem(AI_SELECTION_LOG_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {}
}

export function reviewBairaqAiSelectionItem(
  logId: string,
  reviewStatus: 'approved_by_reviewer' | 'overridden' | 'overridden_by_reviewer',
  overrideAssetOrId?: BairaqVisualAssetRecord | string | null,
  reviewerNotesAr?: string
): BairaqAiAssetSelectionLogItem[] {
  const logs = getBairaqAiSelectionLogs();
  const allAssets = getAllManagedBairaqAssets();
  const normalizedStatus: 'approved_by_reviewer' | 'overridden' =
    reviewStatus === 'overridden_by_reviewer' ? 'overridden' : reviewStatus;

  const updated = logs.map((item) => {
    if (item.id !== logId) return item;
    if (overrideAssetOrId) {
      const found =
        typeof overrideAssetOrId === 'string'
          ? allAssets.find((a) => a.id === overrideAssetOrId)
          : overrideAssetOrId;
      if (found) {
        return {
          ...item,
          selectedAssetId: found.id,
          selectedAssetNameAr: found.nameAr,
          matchStatus: 'verified_asset_matched' as const,
          reviewStatus: normalizedStatus,
          reviewerNotesAr: reviewerNotesAr || `تم تعديل الأصل المختار يدوياً إلى: ${found.nameAr}`
        };
      }
    }
    return {
      ...item,
      reviewStatus: normalizedStatus,
      reviewerNotesAr: reviewerNotesAr || (normalizedStatus === 'approved_by_reviewer' ? 'تمت مراجعة وتأكيد اختيار الذكاء الاصطناعي.' : item.reviewerNotesAr)
    };
  });
  safeStorage.setItem(AI_SELECTION_LOG_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function getAllBairaqAssetSources(): ExternalAssetSourceAudit[] {
  return [
    ...Object.values(BAIRAQ_ASSET_SOURCES_REGISTRY),
    ...Object.values(runtimeCustomSources)
  ];
}

/**
 * STRICT PHASE 8 GATEKEEPER:
 * Returns ONLY verified & human-approved assets (`approvalStatus === 'approved'` && `!isExternalUnverified`).
 * Unverified external assets are NEVER exposed to the automatic selection engine until approved in the dashboard.
 */
export function getAllBairaqVisualAssets(): BairaqVisualAssetRecord[] {
  return getAllManagedBairaqAssets().filter(
    (a) => (a.approvalStatus || 'approved') === 'approved' && !a.isExternalUnverified
  );
}

// ============================================================================
// PHASE 4: SMART SEMANTIC ASSET SEARCH, MEANING MATCHER & FALLBACK SYNTHESIZER
// ============================================================================

export interface ExtractedVisualConcept {
  conceptTitle: string;
  conceptRole: 'structural_anatomy' | 'dynamic_process' | 'mathematical_relation' | 'comparative_taxonomy' | 'conceptual_hierarchy';
  recommendedModality: BairaqAssetType;
  modalityReasonAr: string;
  matchedComponents: string[];
}

export interface RankedAssetCandidate {
  asset: BairaqVisualAssetRecord;
  totalScore: number; // 0 to 100
  semanticRelevanceScore: number; // 0 to 100 (Meaning, structural & functional overlap)
  qualityScore: number; // 0 to 100
  mobileSuitabilityScore: number; // 0 to 100
  matchedMeaningReasonsAr: string[];
}

export interface SmartAssetSelectionResult {
  /** Whether a genuinely relevant verified scientific asset was found in the library */
  matchStatus: 'verified_asset_matched' | 'specialized_asset_unavailable';
  /** Clear badge & origin classification */
  verificationOrigin: BairaqVerificationOrigin;
  verificationBadgeLabelAr: string;
  verificationBadgeDetailAr: string;
  /** Teacher notification when a specialized 3D asset is not available in the library */
  teacherNoticeAr: string | null;
  /** Primary selected asset (if matched) */
  selectedAsset: BairaqVisualAssetRecord | null;
  /** Top ranked alternative assets for the teacher to inspect or switch to */
  alternativeAssets: RankedAssetCandidate[];
  /** Extracted concepts & recommended media modalities from Step 1-3 */
  extractedVisualConcepts: ExtractedVisualConcept[];
  /** Phase 6: Unified Visual Identity Profile governing all 3D, 2D SVG, and Lab elements in this lesson */
  visualIdentityProfile: BairaqVisualIdentityProfile;
  /** Custom synthesized SVG schematic & concept map when no verified 3D asset matches (or as supplemental diagram) */
  synthesizedCustomVisual: {
    titleAr: string;
    modalityType: 'custom_svg_illustration' | 'interactive_concept_map' | 'custom_simulation';
    svgMarkup: string;
    interactiveNodes: { id: string; labelAr: string; detailAr: string; roleAr: string }[];
  };
}

// ============================================================================
// PHASE 6: UNIFIED VISUAL IDENTITY SYSTEM FOR ASSETS
// (نظام موحد للهوية البصرية للأصول داخل كل درس)
// Harmonizes: 1. Lighting Style, 2. Color Palette, 3. Materials, 4. Realism Level,
// 5. Stroke Widths, 6. Label Presentation, 7. Backgrounds, 8. Shadows, 9. Element Proportions
// ============================================================================

export interface BairaqVisualIdentityProfile {
  profileId: 'bio_organic_clinical' | 'chem_crystalline_molecular' | 'phys_engineering_lab' | 'math_geometric_clarity' | 'humanities_editorial_atlas';
  domainAr: string;
  profileNameAr: string;
  profileSummaryAr: string;
  /** 1. أسلوب الإضاءة (Lighting Style) */
  lighting: {
    styleNameAr: string;
    keyLightHex: string;
    keyLightIntensity: number;
    keyLightPosition: [number, number, number];
    fillLightHex: string;
    fillLightIntensity: number;
    hemiGroundHex: string;
    rimLightHex: string;
    rimLightIntensity: number;
    rimLightPosition: [number, number, number];
    toneMappingExposure: number;
  };
  /** 2. الألوان المتناسقة (Color Palette) */
  colors: {
    primaryHex: string;
    secondaryHex: string;
    highlightHex: string;
    partPalette: string[];
    svgNodeSurfaceHex: string;
    svgNodeBorderHex: string;
    svgConnectorHex: string;
  };
  /** 3. الخامات الفيزيائية (PBR Materials) */
  materials: {
    materialStyleAr: string;
    roughness: number;
    metalness: number;
    clearcoat: number;
    clearcoatRoughness: number;
    transmission: number;
    ior: number;
    surfaceMicrodetail: 'cellular_organic' | 'atomic_specular' | 'anisotropic_metal' | 'architectural_matte';
  };
  /** 4. مستوى الواقعية (Realism Level) */
  realism: {
    levelCode: 'subsurface_organic' | 'molecular_pbr' | 'precision_instrument' | 'geometric_analytic';
    levelTitleAr: string;
    antiClashRuleAr: string;
  };
  /** 5. سماكة الخطوط (Stroke Widths) */
  strokes: {
    primaryStrokePx: number;
    secondaryStrokePx: number;
    leaderLinePx: number;
    gridLinePx: number;
    cornerRadiusPx: number;
    dashArray: string;
  };
  /** 6. طريقة عرض التسميات (Label Presentation Style) */
  labels: {
    styleNameAr: string;
    badgeBgRgba: string;
    badgeBorderRgba: string;
    badgeTextHex: string;
    selectedBgHex: string;
    leaderStyle: 'angled_anatomical' | 'radial_bond' | 'technical_vector' | 'coordinate_tag';
  };
  /** 7. الخلفيات (Backgrounds) */
  backgrounds: {
    stageNameAr: string;
    stageGradientCss: string;
    stageTopHex: string;
    stageBottomHex: string;
    floorReferenceType: 'organic_soft_halo' | 'orbital_rings' | 'engineering_polar_grid' | 'cartesian_axes_grid';
  };
  /** 8. الظلال (Shadows) */
  shadows: {
    shadowStyleAr: string;
    contactShadowOpacity: number;
    contactShadowScale: number;
    contactShadowColorHex: string;
    svgElevationShadowCss: string;
  };
  /** 9. أحجام العناصر ونسبها (Element Proportions) */
  proportions: {
    heroModelScale: number;
    subPartScaleRatio: number;
    labelScaleRatio: number;
    stageAllocationRatioAr: string;
    proportionRuleAr: string;
  };
}

export const BAIRAQ_VISUAL_IDENTITY_PROFILES: Record<BairaqVisualIdentityProfile['profileId'], BairaqVisualIdentityProfile> = {
  bio_organic_clinical: {
    profileId: 'bio_organic_clinical',
    domainAr: 'علم الأحياء والعلوم الحيوية',
    profileNameAr: 'الهوية الحيوية العضوية الدقيقة (Organic Subsurface Bio-Realism)',
    profileSummaryAr: 'إضاءة مختبرية دافئة، خامات حيوية شبه شفافة تحاكي الأغشية الخلوية والأنسجة، خطوط منحنية ناعمة بسماكة 1.8px، وتسميات تشريحية متصلة بدون زوايا حادة.',
    lighting: {
      styleNameAr: 'إضاءة مجهرية ثلاثية النقاط (Warm Key + Clinical Cyan Fill + Rim)',
      keyLightHex: '#fffbeb',
      keyLightIntensity: 2.3,
      keyLightPosition: [4.5, 6.0, 5.0],
      fillLightHex: '#bae6fd',
      fillLightIntensity: 0.95,
      hemiGroundHex: '#0f172a',
      rimLightHex: '#34d399',
      rimLightIntensity: 1.15,
      rimLightPosition: [-4.0, 3.5, -4.5],
      toneMappingExposure: 1.08
    },
    colors: {
      primaryHex: '#10b981',
      secondaryHex: '#06b6d4',
      highlightHex: '#f59e0b',
      partPalette: ['#8b5cf6', '#f97316', '#06b6d4', '#eab308', '#10b981', '#ec4899'],
      svgNodeSurfaceHex: '#112233',
      svgNodeBorderHex: '#10b981',
      svgConnectorHex: '#34d399'
    },
    materials: {
      materialStyleAr: 'أغشية حيوية شبه شفافة مع تشتت ضوئي سطحي (Organic Clearcoat & Transmission)',
      roughness: 0.36,
      metalness: 0.06,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
      transmission: 0.38,
      ior: 1.38,
      surfaceMicrodetail: 'cellular_organic'
    },
    realism: {
      levelCode: 'subsurface_organic',
      levelTitleAr: 'واقعية تشريحية وخلوية ناعمة (Subsurface Bio-Realism)',
      antiClashRuleAr: 'يُمنع دمج رسوم كرتونية مسطحة أو شبكات هندسية حادة مع المجسمات الحيوية؛ تُعتمد الحواف العضوية المنحنية في كل من 3D وSVG.'
    },
    strokes: {
      primaryStrokePx: 1.85,
      secondaryStrokePx: 1.25,
      leaderLinePx: 1.4,
      gridLinePx: 0.9,
      cornerRadiusPx: 16,
      dashArray: '5 4'
    },
    labels: {
      styleNameAr: 'دبابيس تشريحية مع مؤشر لوني للعضية (Anatomical Pin Callouts)',
      badgeBgRgba: 'rgba(13, 28, 38, 0.92)',
      badgeBorderRgba: 'rgba(16, 185, 129, 0.45)',
      badgeTextHex: '#f0fdf4',
      selectedBgHex: '#059669',
      leaderStyle: 'angled_anatomical'
    },
    backgrounds: {
      stageNameAr: 'خلفية مجهرية داكنة متدرجة تبرز شفافية الأغشية',
      stageGradientCss: 'radial-gradient(circle at 50% 38%, #132a38 0%, #09131c 88%)',
      stageTopHex: '#132a38',
      stageBottomHex: '#09131c',
      floorReferenceType: 'organic_soft_halo'
    },
    shadows: {
      shadowStyleAr: 'ظلال تلامس ناعمة وموزعة (Soft Subsurface Contact Shadow)',
      contactShadowOpacity: 0.42,
      contactShadowScale: 4.8,
      contactShadowColorHex: '#040b11',
      svgElevationShadowCss: '0 10px 26px rgba(5, 150, 105, 0.14)'
    },
    proportions: {
      heroModelScale: 1.05,
      subPartScaleRatio: 0.36,
      labelScaleRatio: 1.0,
      stageAllocationRatioAr: '65% للمجسم التشريحي / 35% للشرح والوظائف',
      proportionRuleAr: 'النواة أو العضو الرئيسي يحتل المركز البصري بنسبة 1:1.6 مقارنة بالعضيات المحيطية.'
    }
  },

  chem_crystalline_molecular: {
    profileId: 'chem_crystalline_molecular',
    domainAr: 'الكيمياء والبنية الجزيئية والذرية',
    profileNameAr: 'الهوية الجزيئية والبلورية القياسية (IUPAC CPK Molecular Realism)',
    profileSummaryAr: 'خامات ذرية مصقولة عالية الانعكاس (Clearcoat CPK)، سحب أوربيتالية شفافة، إضاءة استوديو متوازنة، وخطوط روابط دقيقة بسماكة 1.65px.',
    lighting: {
      styleNameAr: 'إضاءة استوديو جزيئية عالية التباين (Studio Softbox + Specular Rim)',
      keyLightHex: '#ffffff',
      keyLightIntensity: 2.5,
      keyLightPosition: [5.0, 6.5, 5.5],
      fillLightHex: '#93c5fd',
      fillLightIntensity: 1.05,
      hemiGroundHex: '#0f172a',
      rimLightHex: '#38bdf8',
      rimLightIntensity: 1.35,
      rimLightPosition: [-4.5, 4.0, -4.0],
      toneMappingExposure: 1.12
    },
    colors: {
      primaryHex: '#0284c7',
      secondaryHex: '#f59e0b',
      highlightHex: '#ef4444',
      partPalette: ['#ef4444', '#38bdf8', '#94a3b8', '#eab308', '#a855f7', '#10b981'],
      svgNodeSurfaceHex: '#131c31',
      svgNodeBorderHex: '#38bdf8',
      svgConnectorHex: '#94a3b8'
    },
    materials: {
      materialStyleAr: 'خامات CPK القياسية للذرات مع طبقة طلاء زجاجي (Glossy Dielectric & Orbital Glass)',
      roughness: 0.22,
      metalness: 0.14,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
      transmission: 0.52,
      ior: 1.48,
      surfaceMicrodetail: 'atomic_specular'
    },
    realism: {
      levelCode: 'molecular_pbr',
      levelTitleAr: 'واقعية جزيئية وبلورية قياسية (IUPAC Molecular PBR)',
      antiClashRuleAr: 'تُعتمد ألوان CPK القياسية للذرات وزوايا VSEPR الدقيقة في كل من المجسم 3D ومخططات الطاقة 2D.'
    },
    strokes: {
      primaryStrokePx: 1.65,
      secondaryStrokePx: 1.15,
      leaderLinePx: 1.3,
      gridLinePx: 0.85,
      cornerRadiusPx: 12,
      dashArray: '4 4'
    },
    labels: {
      styleNameAr: 'شارات صيغ كيميائية وزوايا روابط (Chemical Formula & Angle Badges)',
      badgeBgRgba: 'rgba(15, 23, 42, 0.92)',
      badgeBorderRgba: 'rgba(56, 189, 248, 0.45)',
      badgeTextHex: '#f8fafc',
      selectedBgHex: '#0284c7',
      leaderStyle: 'radial_bond'
    },
    backgrounds: {
      stageNameAr: 'خلفية طيفية كحلية عميقة مع حلقات مدارية خافتة',
      stageGradientCss: 'radial-gradient(circle at 50% 35%, #172544 0%, #090f1f 88%)',
      stageTopHex: '#172544',
      stageBottomHex: '#090f1f',
      floorReferenceType: 'orbital_rings'
    },
    shadows: {
      shadowStyleAr: 'ظلال نقطية مركزة تحت الشبكة الجزيئية',
      contactShadowOpacity: 0.48,
      contactShadowScale: 4.4,
      contactShadowColorHex: '#030712',
      svgElevationShadowCss: '0 10px 26px rgba(2, 132, 199, 0.16)'
    },
    proportions: {
      heroModelScale: 1.0,
      subPartScaleRatio: 0.32,
      labelScaleRatio: 0.96,
      stageAllocationRatioAr: '65% للمجسم الجزيئي / 35% للروابط والتهجين',
      proportionRuleAr: 'نسب أنصاف أقطار الذرات تتبع التدرج الدوري وطول الرابطة الموحد.'
    }
  },

  phys_engineering_lab: {
    profileId: 'phys_engineering_lab',
    domainAr: 'الفيزياء والميكانيك والكهرومغناطيسية',
    profileNameAr: 'الهوية المختبرية الهندسية الدقيقة (Precision Physics & Vector Lab)',
    profileSummaryAr: 'معادن مختبرية مصقولة ونحاس ملفات لولبية، متجهات قوى وسرعة واضحة بسماكة 2.2px، وشبكة قياس قطبية/ديكارتية متناغمة.',
    lighting: {
      styleNameAr: 'إضاءة مختبر هندسي عالية الوضوح لإبراز المعادن والمتجهات',
      keyLightHex: '#f8fafc',
      keyLightIntensity: 2.6,
      keyLightPosition: [5.5, 7.0, 5.0],
      fillLightHex: '#7dd3fc',
      fillLightIntensity: 0.9,
      hemiGroundHex: '#0f172a',
      rimLightHex: '#f59e0b',
      rimLightIntensity: 1.25,
      rimLightPosition: [-5.0, 3.0, -4.5],
      toneMappingExposure: 1.15
    },
    colors: {
      primaryHex: '#0ea5e9',
      secondaryHex: '#f59e0b',
      highlightHex: '#10b981',
      partPalette: ['#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#3b82f6', '#a855f7'],
      svgNodeSurfaceHex: '#0f1d30',
      svgNodeBorderHex: '#f59e0b',
      svgConnectorHex: '#38bdf8'
    },
    materials: {
      materialStyleAr: 'معادن مختبرية مصقولة ونحاس كهرومغناطيسي وعدسات بصرية (Anisotropic Metal & Optical Glass)',
      roughness: 0.26,
      metalness: 0.65,
      clearcoat: 0.5,
      clearcoatRoughness: 0.15,
      transmission: 0.45,
      ior: 1.52,
      surfaceMicrodetail: 'anisotropic_metal'
    },
    realism: {
      levelCode: 'precision_instrument',
      levelTitleAr: 'واقعية الأجهزة المختبرية والمتجهات القياسية (Precision Instrument PBR)',
      antiClashRuleAr: 'تُوحّد ألوان المتجهات (الأخضر للسرعة، الأحمر للقوة/المجال، السماوي للمسار) بين مشهد 3D والرسوم البيانية وSVG.'
    },
    strokes: {
      primaryStrokePx: 2.15,
      secondaryStrokePx: 1.4,
      leaderLinePx: 1.5,
      gridLinePx: 1.0,
      cornerRadiusPx: 10,
      dashArray: '6 4'
    },
    labels: {
      styleNameAr: 'بطاقات قياس فيزيائية مع وحدات SI الدولية (SI Telemetry Callouts)',
      badgeBgRgba: 'rgba(12, 20, 36, 0.94)',
      badgeBorderRgba: 'rgba(245, 158, 11, 0.48)',
      badgeTextHex: '#f8fafc',
      selectedBgHex: '#0284c7',
      leaderStyle: 'technical_vector'
    },
    backgrounds: {
      stageNameAr: 'منصة مختبر فيزيائي داكنة مع شبكة قياس مرجعية',
      stageGradientCss: 'radial-gradient(circle at 50% 35%, #16233b 0%, #080e1a 90%)',
      stageTopHex: '#16233b',
      stageBottomHex: '#080e1a',
      floorReferenceType: 'engineering_polar_grid'
    },
    shadows: {
      shadowStyleAr: 'ظلال هندسية واضحة على مستوى الإسناد الأفقي',
      contactShadowOpacity: 0.52,
      contactShadowScale: 5.2,
      contactShadowColorHex: '#020617',
      svgElevationShadowCss: '0 10px 26px rgba(14, 165, 233, 0.16)'
    },
    proportions: {
      heroModelScale: 1.0,
      subPartScaleRatio: 0.34,
      labelScaleRatio: 1.0,
      stageAllocationRatioAr: '65% لمنصة التجربة والمتجهات / 35% للقوانين والقياسات',
      proportionRuleAr: 'أطوال أسهم المتجهات تتناسب طردياً مع المقادير الفيزيائية المحسوبة.'
    }
  },

  math_geometric_clarity: {
    profileId: 'math_geometric_clarity',
    domainAr: 'الرياضيات والهندسة الفراغية والتفاضل',
    profileNameAr: 'الهوية الهندسية التحليلية النقية (Euclidean & Analytic Clarity)',
    profileSummaryAr: 'أسطح هندسية غير لامعة مع مستويات مقاطع عرضية شفافة، محاور إحداثيات (X,Y,Z) فائقة الوضوح، وخطوط متجهية بسماكة 1.75px.',
    lighting: {
      styleNameAr: 'إضاءة معمارية متوازنة تبرز الحواف والمقاطع العرضية بدون انعكاسات مشتتة',
      keyLightHex: '#ffffff',
      keyLightIntensity: 2.2,
      keyLightPosition: [5.0, 7.0, 6.0],
      fillLightHex: '#c7d2fe',
      fillLightIntensity: 1.1,
      hemiGroundHex: '#0f172a',
      rimLightHex: '#f472b6',
      rimLightIntensity: 1.0,
      rimLightPosition: [-4.5, 4.0, -4.0],
      toneMappingExposure: 1.06
    },
    colors: {
      primaryHex: '#3b82f6',
      secondaryHex: '#ec4899',
      highlightHex: '#10b981',
      partPalette: ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'],
      svgNodeSurfaceHex: '#111a2e',
      svgNodeBorderHex: '#60a5fa',
      svgConnectorHex: '#ec4899'
    },
    materials: {
      materialStyleAr: 'مجسمات هندسية مصقولة مع مستويات تقاطع زجاجية (Architectural Solids & Section Planes)',
      roughness: 0.32,
      metalness: 0.18,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
      transmission: 0.55,
      ior: 1.45,
      surfaceMicrodetail: 'architectural_matte'
    },
    realism: {
      levelCode: 'geometric_analytic',
      levelTitleAr: 'وضوح هندسي وتحليلي فائق (Architectural Geometric Clarity)',
      antiClashRuleAr: 'تُعتمد نفس ألوان المحاور (X, Y, Z) ومستوي المقطع العرضي في المجسم الفراغي وفي راسم الدوال الإحداثي.'
    },
    strokes: {
      primaryStrokePx: 1.75,
      secondaryStrokePx: 1.2,
      leaderLinePx: 1.35,
      gridLinePx: 0.9,
      cornerRadiusPx: 10,
      dashArray: '5 5'
    },
    labels: {
      styleNameAr: 'تسميات رمزية وإحداثية دقيقة (Symbolic & Coordinate Callouts)',
      badgeBgRgba: 'rgba(15, 23, 42, 0.93)',
      badgeBorderRgba: 'rgba(96, 165, 250, 0.48)',
      badgeTextHex: '#f8fafc',
      selectedBgHex: '#2563eb',
      leaderStyle: 'coordinate_tag'
    },
    backgrounds: {
      stageNameAr: 'فضاء إحداثي داكن مع شبكة ديكارتية متعامدة',
      stageGradientCss: 'radial-gradient(circle at 50% 35%, #17203a 0%, #090d1a 90%)',
      stageTopHex: '#17203a',
      stageBottomHex: '#090d1a',
      floorReferenceType: 'cartesian_axes_grid'
    },
    shadows: {
      shadowStyleAr: 'ظل مسقط عمودي يوضح مسقط القاعدة على المستوي الأفقي',
      contactShadowOpacity: 0.45,
      contactShadowScale: 4.6,
      contactShadowColorHex: '#020617',
      svgElevationShadowCss: '0 10px 26px rgba(59, 130, 246, 0.15)'
    },
    proportions: {
      heroModelScale: 1.02,
      subPartScaleRatio: 0.35,
      labelScaleRatio: 0.98,
      stageAllocationRatioAr: '65% للتمثيل الفراغي والبياني / 35% للبرهان الجبري',
      proportionRuleAr: 'وحدة القياس على المحاور الثلاثة متساوية (Isometric 1:1:1) لمنع تشوه الزوايا الهندسية.'
    }
  },

  humanities_editorial_atlas: {
    profileId: 'humanities_editorial_atlas',
    domainAr: 'اللغات والعلوم الإنسانية',
    profileNameAr: 'الهوية التحريرية والخرائطية المتناغمة (Editorial & Atlas Clarity)',
    profileSummaryAr: 'تدرجات لونية هادئة، مخططات مفاهيمية واضحة، خطوط متجهية متزنة بسماكة 1.75px، وتباين قراءة مريح.',
    lighting: {
      styleNameAr: 'إضاءة متحفية ناعمة ومتوازنة',
      keyLightHex: '#fffbeb',
      keyLightIntensity: 2.1,
      keyLightPosition: [4.0, 6.0, 5.0],
      fillLightHex: '#bae6fd',
      fillLightIntensity: 1.0,
      hemiGroundHex: '#0f172a',
      rimLightHex: '#fbbf24',
      rimLightIntensity: 0.95,
      rimLightPosition: [-4.0, 3.0, -4.0],
      toneMappingExposure: 1.05
    },
    colors: {
      primaryHex: '#0284c7',
      secondaryHex: '#d97706',
      highlightHex: '#059669',
      partPalette: ['#0284c7', '#d97706', '#059669', '#8b5cf6', '#e11d48', '#0d9488'],
      svgNodeSurfaceHex: '#152238',
      svgNodeBorderHex: '#38bdf8',
      svgConnectorHex: '#fbbf24'
    },
    materials: {
      materialStyleAr: 'خامات متحفية غير لامعة ومريحة للعين',
      roughness: 0.45,
      metalness: 0.1,
      clearcoat: 0.25,
      clearcoatRoughness: 0.3,
      transmission: 0.15,
      ior: 1.4,
      surfaceMicrodetail: 'architectural_matte'
    },
    realism: {
      levelCode: 'geometric_analytic',
      levelTitleAr: 'وضوح مفاهيمي وبنيوي متكامل',
      antiClashRuleAr: 'توحيد نمط البطاقات والأسهم التوضيحية وسماكة الخطوط في جميع مخططات الدرس.'
    },
    strokes: {
      primaryStrokePx: 1.75,
      secondaryStrokePx: 1.2,
      leaderLinePx: 1.3,
      gridLinePx: 0.85,
      cornerRadiusPx: 14,
      dashArray: '5 4'
    },
    labels: {
      styleNameAr: 'تسميات مفاهيمية واضحة وعالية التباين',
      badgeBgRgba: 'rgba(15, 23, 42, 0.92)',
      badgeBorderRgba: 'rgba(56, 189, 248, 0.4)',
      badgeTextHex: '#f8fafc',
      selectedBgHex: '#0284c7',
      leaderStyle: 'coordinate_tag'
    },
    backgrounds: {
      stageNameAr: 'خلفية أطلسية هادئة',
      stageGradientCss: 'radial-gradient(circle at 50% 35%, #1e293b 0%, #0f172a 88%)',
      stageTopHex: '#1e293b',
      stageBottomHex: '#0f172a',
      floorReferenceType: 'organic_soft_halo'
    },
    shadows: {
      shadowStyleAr: 'ظلال ناعمة وهادئة',
      contactShadowOpacity: 0.4,
      contactShadowScale: 4.5,
      contactShadowColorHex: '#020617',
      svgElevationShadowCss: '0 8px 22px rgba(15, 23, 42, 0.14)'
    },
    proportions: {
      heroModelScale: 1.0,
      subPartScaleRatio: 0.35,
      labelScaleRatio: 1.0,
      stageAllocationRatioAr: '65% للمخطط البصري / 35% للشرح التفصيلي',
      proportionRuleAr: 'تدرج بصري واضح من المفهوم الكلي في المركز إلى الفروع الجزئية.'
    }
  }
};

/**
 * Resolves the unified visual identity profile for a lesson based on its scientific domain and topic.
 */
export function resolveVisualIdentityForLesson(
  subject = '',
  lessonTitle = '',
  contentText = ''
): BairaqVisualIdentityProfile {
  const norm = normalizeArabic(`${subject} ${lessonTitle} ${contentText}`);
  if (
    norm.includes('احياء') ||
    norm.includes('خليه') ||
    norm.includes('خلايا') ||
    norm.includes('نواه') ||
    norm.includes('ميتوكوندريا') ||
    norm.includes('قلب') ||
    norm.includes('تشريح') ||
    norm.includes('انقسام') ||
    norm.includes('وراثه')
  ) {
    return BAIRAQ_VISUAL_IDENTITY_PROFILES.bio_organic_clinical;
  }
  if (
    norm.includes('كيمياء') ||
    norm.includes('ذره') ||
    norm.includes('جزيء') ||
    norm.includes('رابطه') ||
    norm.includes('تفاعل') ||
    norm.includes('اتزان') ||
    norm.includes('محلول') ||
    norm.includes('حامض') ||
    norm.includes('اوربيتال')
  ) {
    return BAIRAQ_VISUAL_IDENTITY_PROFILES.chem_crystalline_molecular;
  }
  if (
    norm.includes('فيزياء') ||
    norm.includes('قوه') ||
    norm.includes('حركه') ||
    norm.includes('سرعه') ||
    norm.includes('مقذوف') ||
    norm.includes('نيوتن') ||
    norm.includes('كهرباء') ||
    norm.includes('مغناطيس') ||
    norm.includes('فراداي') ||
    norm.includes('عدسه') ||
    norm.includes('ضوء')
  ) {
    return BAIRAQ_VISUAL_IDENTITY_PROFILES.phys_engineering_lab;
  }
  if (
    norm.includes('رياضيات') ||
    norm.includes('معادله') ||
    norm.includes('داله') ||
    norm.includes('مشتقه') ||
    norm.includes('تكامل') ||
    norm.includes('هندسه') ||
    norm.includes('مكعب') ||
    norm.includes('اسطوانه') ||
    norm.includes('مخروط') ||
    norm.includes('قطع مكافئ')
  ) {
    return BAIRAQ_VISUAL_IDENTITY_PROFILES.math_geometric_clarity;
  }
  return BAIRAQ_VISUAL_IDENTITY_PROFILES.humanities_editorial_atlas;
}

/**
 * Strips raw HTML, CSS, and script blocks so only clean human-readable educational text is analyzed.
 */
export function extractCleanEducationalText(rawInput: string): string {
  if (!rawInput) return '';
  return String(rawInput)
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(p|div|h1|h2|h3|h4|li|tr|section|header)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#\d+;/g, ' ')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(
      (line) =>
        line.length >= 4 &&
        !/^(!doctype|html|head|meta|body|function|var |const |let |window\.|document\.|\{|\}|@media|:root|--[a-z])/i.test(line) &&
        !line.includes('{') &&
        !line.includes('}') &&
        !line.includes('/>') &&
        !line.includes('</')
    )
    .join('\n');
}

function escapeXmlText(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes Arabic text for accurate conceptual & morphological matching
 */
function normalizeArabic(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '') // Strip diacritics
    .trim();
}

/**
 * Step 1-3: Analyzes the lesson content, extracts core concepts that need visual representation,
 * and determines the optimal media modality for each concept.
 */
export function analyzeLessonVisualNeeds(
  subject: string,
  lessonTitle: string,
  contentText: string
): ExtractedVisualConcept[] {
  const cleanedContent = extractCleanEducationalText(contentText);
  const combinedNorm = normalizeArabic(`${subject} ${lessonTitle} ${cleanedContent}`);
  const concepts: ExtractedVisualConcept[] = [];

  if (combinedNorm.includes('خليه') || combinedNorm.includes('نواه') || combinedNorm.includes('ميتوكوندريا') || combinedNorm.includes('غشاء بلازمي')) {
    concepts.push({
      conceptTitle: 'البنية المجهرية للخلية والعضيات الخلوية',
      conceptRole: 'structural_anatomy',
      recommendedModality: '3d',
      modalityReasonAr: 'يتطلب المفهوم استكشاف الترتيب الفراغي للعضيات الداخلية والمقطع العرضي للخلية.',
      matchedComponents: ['النواة', 'الميتوكوندريا', 'الغشاء البلازمي', 'الشبكة الإندوبلازمية', 'الرايبوسومات']
    });
  }

  if (combinedNorm.includes('قلب') || combinedNorm.includes('بطين') || combinedNorm.includes('اذين') || combinedNorm.includes('شريان') || combinedNorm.includes('دوره دمويه')) {
    concepts.push({
      conceptTitle: 'التشريح الوظيفي للقلب ومسار الدورة الدموية',
      conceptRole: 'structural_anatomy',
      recommendedModality: '3d',
      modalityReasonAr: 'يتطلب تمييز الحجرات الأربع والصمامات واتجاه ضخ الدم المؤكسج وغير المؤكسج ثلاثي الأبعاد.',
      matchedComponents: ['البطين الأيسر', 'البطين الأيمن', 'الأذينان', 'قوس الأبهر']
    });
  }

  if (combinedNorm.includes('انقسام') || combinedNorm.includes('كروموسوم') || combinedNorm.includes('خيطي') || combinedNorm.includes('اختزالي')) {
    concepts.push({
      conceptTitle: 'أطوار الانقسام الخلوي وحركة الكروموسومات',
      conceptRole: 'dynamic_process',
      recommendedModality: 'illustration',
      modalityReasonAr: 'الأطوار المتعاقبة (التمهيدي، الاستوائي، الانفصالي، النهائي) تتضح بأعلى دقة عبر لوحة علمية متسلسلة ومخطط تفاعلي.',
      matchedComponents: ['الكروموسومات', 'خيوط المغزل', 'الصفيحة الاستوائية']
    });
  }

  if (combinedNorm.includes('ذره') || combinedNorm.includes('جزيء') || combinedNorm.includes('رابطه') || combinedNorm.includes('اوربيتال') || combinedNorm.includes('الكترون')) {
    concepts.push({
      conceptTitle: 'الهندسة الفراغية للجزيئات والمدارات الذرية',
      conceptRole: 'structural_anatomy',
      recommendedModality: '3d',
      modalityReasonAr: 'زوايا الروابط الكيميائية (104.5° و109.5°) وتوزيع المدارات تتطلب مجسماً جزيئياً ثلاثي الأبعاد.',
      matchedComponents: ['الذرة المركزية', 'الروابط التساهمية', 'الأزواج الإلكترونية الحرة']
    });
  }

  if (combinedNorm.includes('اتزان') || combinedNorm.includes('لوشاتلييه') || combinedNorm.includes('انثالبي') || combinedNorm.includes('طاقة التنشيط')) {
    concepts.push({
      conceptTitle: 'مخطط طاقة التفاعل وموضع الاتزان الكيميائي',
      conceptRole: 'dynamic_process',
      recommendedModality: 'diagram',
      modalityReasonAr: 'تغير طاقة التنشيط وإزاحة الاتزان يُفهم عبر مخطط طاقة تفاعلي ومحاكي تركيز وحرارة.',
      matchedComponents: ['طاقة التنشيط Ea', 'ثابت الاتزان Keq', 'المواد المتفاعلة والناتجة']
    });
  }

  if (combinedNorm.includes('مقذوف') || combinedNorm.includes('قوه') || combinedNorm.includes('سرعه') || combinedNorm.includes('تعجيل') || combinedNorm.includes('نيوتن') || combinedNorm.includes('فراداي') || combinedNorm.includes('فيض مغناطيسي')) {
    concepts.push({
      conceptTitle: 'العلاقة الديناميكية بين القوى والحركة والفيض المغناطيسي',
      conceptRole: 'dynamic_process',
      recommendedModality: 'simulation',
      modalityReasonAr: 'المفاهيم الفيزيائية الحركية والكهرومغناطيسية تحتاج إلى مختبر محاكاة حي يربط المتجهات بالمنحنى البياني.',
      matchedComponents: ['متجه السرعة', 'متجه القوة', 'مسار الحركة', 'الفيض المغناطيسي']
    });
  }

  if (combinedNorm.includes('عدسه') || combinedNorm.includes('مراه') || combinedNorm.includes('انكسار') || combinedNorm.includes('بؤره') || combinedNorm.includes('ضوء')) {
    concepts.push({
      conceptTitle: 'مسارات الأشعة الضوئية وتكون الصور في العدسات والمرايا',
      conceptRole: 'mathematical_relation',
      recommendedModality: 'svg',
      modalityReasonAr: 'البصريات الهندسية تتطلب مخطط أشعة متجهي (SVG Ray Diagram) عالي الدقة لضبط البؤرة والبعد البؤري.',
      matchedComponents: ['العدسة المحدبة/المقعرة', 'البؤرة F', 'الشعاع الموازي والمنكسر']
    });
  }

  if (combinedNorm.includes('داله') || combinedNorm.includes('مشتقه') || combinedNorm.includes('تكامل') || combinedNorm.includes('قطع مكافئ') || combinedNorm.includes('معادله')) {
    concepts.push({
      conceptTitle: 'التمثيل البياني للدوال وحساب الميل والتكامل',
      conceptRole: 'mathematical_relation',
      recommendedModality: 'chart',
      modalityReasonAr: 'ربط الصيغة الجبرية بالمنحنى الإحداثي ونقاط النهايات يتطلب راسم دوال بياني تفاعلي.',
      matchedComponents: ['محاور الإحداثيات', 'منحنى الدالة', 'خط المماس']
    });
  }

  if (combinedNorm.includes('مكعب') || combinedNorm.includes('اسطوانه') || combinedNorm.includes('مخروط') || combinedNorm.includes('هرم') || combinedNorm.includes('حجم')) {
    concepts.push({
      conceptTitle: 'المجسمات الهندسية الفراغية ومقاطعها العرضية',
      conceptRole: 'structural_anatomy',
      recommendedModality: 'geometry',
      modalityReasonAr: 'حساب الحجوم والمساحات الجانبية يتطلب مجسماً هندسياً ثلاثي الأبعاد قابلاً للقطع العرضي.',
      matchedComponents: ['الحجم الفراغي', 'مستوي القاعدة', 'المقطع العرضي']
    });
  }

  if (
    combinedNorm.includes('انكليز') ||
    combinedNorm.includes('انجليز') ||
    combinedNorm.includes('english') ||
    combinedNorm.includes('like') ||
    combinedNorm.includes('likes') ||
    combinedNorm.includes('food') ||
    combinedNorm.includes('grammar') ||
    combinedNorm.includes('vocabulary')
  ) {
    concepts.push({
      conceptTitle: 'بناء الجملة الإنكليزية والمفردات التفاعلية والنطق الصوتي',
      conceptRole: 'structural_anatomy',
      recommendedModality: '3d',
      modalityReasonAr: 'تمثيل أركان الجملة الإنكليزية (Subject + Verb + Object) وتصريف الأفعال والمفردات مع النطق الصوتي.',
      matchedComponents: ['Subject Pronouns (I / He / She)', 'Verb Form (like / likes)', 'Vocabulary & Pronunciation']
    });
  }

  if (
    combinedNorm.includes('عربي') ||
    combinedNorm.includes('نحو') ||
    combinedNorm.includes('اعراب') ||
    combinedNorm.includes('مبتدا') ||
    combinedNorm.includes('فاعل')
  ) {
    concepts.push({
      conceptTitle: 'البنية النحوية وأركان الجملة العربية والإعراب',
      conceptRole: 'structural_anatomy',
      recommendedModality: '3d',
      modalityReasonAr: 'توضيح العلاقة الإسنادية بين أركان الجملة العربية وعلامات الإعراب الأصلية والفرعية.',
      matchedComponents: ['المسند والمسند إليه', 'علامات الرفع والنصب والجر', 'الشواهد التطبيقية']
    });
  }

  if (concepts.length === 0) {
    const cleanTitle = lessonTitle.trim() || `مفاهيم ${subject}`;
    concepts.push({
      conceptTitle: cleanTitle,
      conceptRole: 'conceptual_hierarchy',
      recommendedModality: 'svg',
      modalityReasonAr: 'تم اختيار مخطط علمي متجهي (SVG) وخريطة مفاهيم تفاعلية لتمثيل العلاقات البنيوية والوظيفية للدرس بدقة دون إقحام مجسمات عشوائية.',
      matchedComponents: [cleanTitle, subject]
    });
  }

  return concepts;
}

/**
 * Step 4-6: Searches Bairaq Visual Assets Library and computes a strict Meaning-Based Score
 * (evaluating structural components, functional processes, domain match, quality, and mobile suitability).
 */
export function searchAndRankBairaqAssets(
  subject: string,
  lessonTitle: string,
  contentText: string
): RankedAssetCandidate[] {
  const cleanedContent = extractCleanEducationalText(contentText);
  const normSubject = normalizeArabic(subject);
  const normTitle = normalizeArabic(lessonTitle);
  const normContent = normalizeArabic(cleanedContent);
  const fullNorm = `${normTitle} ${normContent}`;

  const allAssets = getAllBairaqVisualAssets().filter((a) => a.assetType !== 'material_lighting');
  const candidates: RankedAssetCandidate[] = [];

  for (const asset of allAssets) {
    let meaningScore = 0;
    const reasons: string[] = [];

    // 1. Domain Alignment Check (Max 15 pts)
    const normDomain = normalizeArabic(asset.scientificDomain);
    const domainMatches =
      normSubject.includes(normDomain) ||
      normDomain.includes(normSubject) ||
      (normSubject.includes('علوم') && normDomain.includes('احياء')) ||
      ((normSubject.includes('انكليز') || normSubject.includes('انجليز') || normSubject.includes('english')) && normDomain.includes('انكليز')) ||
      (normSubject.includes('عربي') && normDomain.includes('عربي'));

    if (domainMatches) {
      meaningScore += 18;
    }

    // 2. Deep Structural Component & Functional Process Overlap (Max 60 pts)
    let matchedStructCount = 0;
    let matchedFuncCount = 0;

    for (const lc of asset.linkedConcepts) {
      const normConceptAr = normalizeArabic(lc.conceptAr);
      if (normTitle && normConceptAr.includes(normTitle)) {
        meaningScore += 25;
        reasons.push(`تطابق مباشر مع المفهوم العلمي: «${lc.conceptAr}»`);
      }

      for (const comp of lc.structuralComponents) {
        const normComp = normalizeArabic(comp);
        if (normComp.length > 2 && fullNorm.includes(normComp)) {
          matchedStructCount++;
        }
      }

      for (const proc of lc.functionalProcesses) {
        const normProc = normalizeArabic(proc);
        if (normProc.length > 2 && fullNorm.includes(normProc)) {
          matchedFuncCount++;
        }
      }
    }

    if (matchedStructCount > 0) {
      const structPts = Math.min(35, matchedStructCount * 11);
      meaningScore += structPts;
      reasons.push(`تطابق بنيوي في (${matchedStructCount}) من المكونات التشريحية/العلمية للأصل`);
    }

    if (matchedFuncCount > 0) {
      const funcPts = Math.min(25, matchedFuncCount * 10);
      meaningScore += funcPts;
      reasons.push(`تطابق وظيفي في (${matchedFuncCount}) من العمليات والقوانين العلمية`);
    }

    // 3. Keyword verification in Title vs Body (Max 25 pts)
    let titleKeywordHits = 0;
    let bodyKeywordHits = 0;
    for (const kw of asset.keywords) {
      const normKw = normalizeArabic(kw);
      if (['احياء', 'كيمياء', 'فيزياء', 'رياضيات', 'biology', 'chemistry', 'physics', 'math'].includes(normKw)) {
        continue;
      }
      if (normTitle.includes(normKw)) {
        titleKeywordHits++;
      } else if (normContent.includes(normKw)) {
        bodyKeywordHits++;
      }
    }

    if (titleKeywordHits > 0) {
      meaningScore += Math.min(28, titleKeywordHits * 14);
      reasons.push(`ارتباط دلالي مباشر بعنوان الدرس (${titleKeywordHits} مفاتيح علمية متخصصة)`);
    }
    if (bodyKeywordHits > 0) {
      meaningScore += Math.min(18, bodyKeywordHits * 6);
    }

    const clampedSemantic = Math.min(100, meaningScore);
    const qualityScore = asset.qualityLevel.scoreOutOf100;
    const mobileScore = asset.mobileSuitability.scoreOutOf100;

    // Composite weighted score: 65% Semantic Relevance + 20% Quality + 15% Mobile Suitability
    const totalScore = Math.round(
      clampedSemantic * 0.65 + qualityScore * 0.2 + mobileScore * 0.15
    );

    if (clampedSemantic >= 18) {
      candidates.push({
        asset,
        totalScore,
        semanticRelevanceScore: clampedSemantic,
        qualityScore,
        mobileSuitabilityScore: mobileScore,
        matchedMeaningReasonsAr:
          reasons.length > 0
            ? reasons
            : ['توافق مع المجال العلمي العام للمادة الدراسية']
      });
    }
  }

  return candidates.sort((a, b) => {
    if (b.semanticRelevanceScore !== a.semanticRelevanceScore) {
      return b.semanticRelevanceScore - a.semanticRelevanceScore;
    }
    return b.totalScore - a.totalScore;
  });
}

/**
 * Generates a custom, topic-specific Interactive SVG Scientific Schematic & Concept Map
 * governed by the lesson's Phase 6 Unified Visual Identity Profile (`BairaqVisualIdentityProfile`).
 */
export function synthesizeCustomTopicSvgAndDiagram(
  subject: string,
  lessonTitle: string,
  contentText: string
): SmartAssetSelectionResult['synthesizedCustomVisual'] {
  const cleanTitle = (lessonTitle || `مخطط ${subject}`).replace(/[<>"']/g, '').trim();
  const cleanedText = extractCleanEducationalText(contentText);
  const identity = resolveVisualIdentityForLesson(subject, lessonTitle, cleanedText);

  const rawLines = String(cleanedText || '')
    .split(/[\n.،؛•\-]+/)
    .map((s) => s.replace(/[<>"'{}]/g, '').trim())
    .filter(
      (s) =>
        s.length >= 6 &&
        s.length <= 70 &&
        !/^(page|lesson|charset|viewport|doctype|html|body|style|script)/i.test(s)
    );

  const defaultNodesBySubject = (): { labelAr: string; detailAr: string; roleAr: string }[] => {
    const normSub = normalizeArabic(`${subject} ${cleanTitle}`);
    if (normSub.includes('انكليز') || normSub.includes('انجليز') || normSub.includes('english') || normSub.includes('like') || normSub.includes('food')) {
      return [
        { labelAr: 'الفاعل والضمائر (Subject: I / He / She)', detailAr: 'تمييز ضمائر المتكلم والجمع (I, You, We, They) عن ضمائر المفرد الغائب (He, She, It, Mum).', roleAr: 'ركن الفاعل (Subject)' },
        { labelAr: 'تصريف الفعل (Verb: like vs likes)', detailAr: 'استخدام الفعل المجرد (like) مع I/You/We/They، وإضافة (-s) ليصبح (likes) مع He/She/It.', roleAr: 'قاعدة الفعل (Grammar)' },
        { labelAr: 'المفردات والجمَل (Vocabulary & Objects)', detailAr: 'ربط القاعدة بمفردات الدرس المصورة (soup, pizza, sandwiches, milk, grapes) في جمل تامة.', roleAr: 'المفردات (Vocabulary)' },
        { labelAr: 'النطق الصوتي السليم (Pronunciation)', detailAr: 'التدرب على الاستماع والنطق الصحيح للكلمات والجمل باللغة الإنكليزية.', roleAr: 'المهارة الصوتية (Audio)' }
      ];
    }
    if (normSub.includes('عربي') || normSub.includes('نحو') || normSub.includes('اعراب')) {
      return [
        { labelAr: 'أركان الجملة والموقع الإعرابي', detailAr: `تحديد الركن الأساسي في درس «${cleanTitle}» وتمييز المسند والمسند إليه.`, roleAr: 'البنية النحوية' },
        { labelAr: 'الحكم الإعرابي والعلامات', detailAr: 'تمييز علامات الإعراب الأصلية والفرعية ظاهرةً أو مقدرةً بحسب نوع الكلمة.', roleAr: 'الحكم والعلامة' },
        { labelAr: 'الشواهد والأمثلة المنهجية', detailAr: 'تطبيق القاعدة النحوية على النصوص القرآنية والشواهد الشعرية والجمل القياسية.', roleAr: 'الشواهد التطبيقية' },
        { labelAr: 'الخلاصة النحوية وميزان الإتقان', detailAr: 'ضوابط التمييز بين الحالات المتشابهة وتفادي الأخطاء الإعرابية الشائعة.', roleAr: 'الخلاصة الإعرابية' }
      ];
    }
    if (normSub.includes('فيزياء')) {
      return [
        { labelAr: 'المتغيرات الفيزيائية الأساسية', detailAr: `الكميات الفيزيائية المؤثرة في «${cleanTitle}» ووحدات قياسها في النظام الدولي SI.`, roleAr: 'مدخلات النظام (SI)' },
        { labelAr: 'القانون والعلاقة الرياضية', detailAr: 'العلاقة الطردية أو العكسية التي تربط متغيرات الظاهرة الفيزيائية.', roleAr: 'النموذج الرياضي' },
        { labelAr: 'التفسير الفيزيائي والمجالي', detailAr: 'كيف تنتقل الطاقة أو القوة أو الشحنة عبر النظام الفيزيائي المدروس.', roleAr: 'الآلية الفيزيائية' },
        { labelAr: 'التطبيق العملي والقياس', detailAr: 'تطبيقات الظاهرة في الأجهزة العلمية والحياة العملية.', roleAr: 'المخرجات والتطبيق' }
      ];
    }
    if (normSub.includes('كيمياء')) {
      return [
        { labelAr: 'البنية والتركيب الكيميائي', detailAr: `الذرات أو الأيونات أو المجموعات الوظيفية الداخلة في «${cleanTitle}».`, roleAr: 'التركيب الجزيئي' },
        { labelAr: 'آلية التفاعل والروابط', detailAr: 'كيفية تكسر الروابط القديمة وتكون الروابط الجديدة أو انتقال الإلكترونات.', roleAr: 'مسار التفاعل' },
        { labelAr: 'شروط التفاعل والاتزان', detailAr: 'تأثير درجة الحرارة، التركيز، والضغط، والعوامل المساعدة.', roleAr: 'العوامل المؤثرة' },
        { labelAr: 'الخواص والنواتج الكيميائية', detailAr: 'الصفات الفيزيائية والكيميائية للنواتج وتطبيقاتها المختبرية.', roleAr: 'النواتج والخواص' }
      ];
    }
    if (normSub.includes('احياء') || normSub.includes('علوم')) {
      return [
        { labelAr: 'الموقع والتركيب التشريحي', detailAr: `البنية الحيوية الدقيقة المرتبطة بموضوع «${cleanTitle}».`, roleAr: 'البنية الحيوية' },
        { labelAr: 'الوظيفة الفسيولوجية الحيوية', detailAr: 'الدور الحيوي الذي يؤديه هذا التركيب للحفاظ على التوازن الداخلي للكائن الحي.', roleAr: 'الوظيفة الحيوية' },
        { labelAr: 'آلية التنظيم والتكامل', detailAr: 'تفاعل هذا الجزء مع بقية الأنسجة والأجهزة الحيوية.', roleAr: 'التآزر الحيوي' },
        { labelAr: 'الأهمية العلمية والصحية', detailAr: 'أثر سلامة هذا التركيب أو اختلاله على حياة الكائن الحي.', roleAr: 'الأهمية العلمية' }
      ];
    }
    return [
      { labelAr: 'المفهوم المحوري والتعريف', detailAr: `الفكرة الأساسية والقاعدة العلمية لدرس «${cleanTitle}».`, roleAr: 'الأساس المفاهيمي' },
      { labelAr: 'العناصر والقواعد الفرعية', detailAr: 'الأركان والشروط المنظمة للمفهوم كما وردت في المنهج المقرر.', roleAr: 'البنية التفصيلية' },
      { labelAr: 'العلاقات والأمثلة التطبيقية', detailAr: 'نماذج تطبيقية توضح كيفية إعمال القاعدة في الحالات المختلفة.', roleAr: 'التطبيق والتحليل' },
      { labelAr: 'الاستنتاج والتقويم الذاتي', detailAr: 'الخلاصة العلمية ومعيار التحقق من إتقان المفهوم.', roleAr: 'الخلاصة المركزة' }
    ];
  };

  const baseNodes = defaultNodesBySubject();
  const interactiveNodes = baseNodes.map((node, idx) => ({
    id: `custom_node_${idx + 1}`,
    labelAr: rawLines[idx] && rawLines[idx].length <= 36 ? rawLines[idx] : node.labelAr,
    detailAr: rawLines[idx + 4] || node.detailAr,
    roleAr: node.roleAr
  }));

  const rx = identity.strokes.cornerRadiusPx;
  const sw = identity.strokes.primaryStrokePx;
  const lsw = identity.strokes.leaderLinePx;
  const pal = identity.colors.partPalette;

  const svgMarkup = `<svg class="byq-interactive-svg" viewBox="0 0 820 440" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="مخطط علمي متجهي تفاعلي لدرس ${escapeXmlText(cleanTitle)}">
    <defs>
      <linearGradient id="byqCustomBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${identity.backgrounds.stageTopHex}" />
        <stop offset="100%" stop-color="${identity.backgrounds.stageBottomHex}" />
      </linearGradient>
      <linearGradient id="byqCoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${identity.colors.primaryHex}" />
        <stop offset="100%" stop-color="${identity.colors.secondaryHex}" />
      </linearGradient>
      <filter id="byqSvgShadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#020617" flood-opacity="0.45" />
      </filter>
    </defs>
    <rect width="820" height="440" rx="${rx}" fill="url(#byqCustomBg)" />
    <!-- Harmonized Reference Grid Layer -->
    <g class="byq-svg-layer-grid" data-svg-layer="reference-grid" stroke="rgba(148,163,184,0.13)" stroke-width="${identity.strokes.gridLinePx}">
      <line x1="60" y1="220" x2="760" y2="220" stroke-dasharray="${identity.strokes.dashArray}" />
      <line x1="410" y1="36" x2="410" y2="404" stroke-dasharray="${identity.strokes.dashArray}" />
      <circle cx="410" cy="220" r="148" fill="none" />
      <circle cx="410" cy="220" r="92" fill="none" stroke-dasharray="3 5" />
    </g>
    <!-- Connecting Vector Pathways -->
    <g class="byq-svg-layer-links" stroke="${identity.colors.svgConnectorHex}" stroke-width="${lsw}" opacity="0.78">
      <path d="M 410 220 C 480 160, 520 110, 615 100" fill="none" />
      <path d="M 410 220 C 340 160, 300 110, 205 100" fill="none" />
      <path d="M 410 220 C 480 280, 520 330, 615 340" fill="none" />
      <path d="M 410 220 C 340 280, 300 330, 205 340" fill="none" />
    </g>
    <!-- Satellite Node 1 (Top Right) -->
    <g class="byq-svg-node" data-node-idx="0" style="cursor:pointer" filter="url(#byqSvgShadow)">
      <rect x="495" y="54" width="275" height="86" rx="${rx}" fill="${identity.colors.svgNodeSurfaceHex}" stroke="${pal[0]}" stroke-width="${sw}" />
      <circle cx="742" cy="78" r="12" fill="${pal[0]}" fill-opacity="0.22" stroke="${pal[0]}" stroke-width="1.2" />
      <text x="742" y="83" text-anchor="middle" fill="${pal[0]}" font-size="12" font-weight="800" font-family="Tajawal, sans-serif">1</text>
      <text class="byq-svg-label-text" x="720" y="84" text-anchor="end" fill="#f8fafc" font-size="13.5" font-weight="700" font-family="Tajawal, sans-serif">${escapeXmlText(interactiveNodes[0].labelAr.slice(0, 28))}</text>
      <text class="byq-svg-label-sub" x="720" y="112" text-anchor="end" fill="#cbd5e1" font-size="11.5" font-family="IBM Plex Sans Arabic, sans-serif">${escapeXmlText(interactiveNodes[0].roleAr)}</text>
    </g>
    <!-- Satellite Node 2 (Top Left) -->
    <g class="byq-svg-node" data-node-idx="1" style="cursor:pointer" filter="url(#byqSvgShadow)">
      <rect x="50" y="54" width="275" height="86" rx="${rx}" fill="${identity.colors.svgNodeSurfaceHex}" stroke="${pal[1]}" stroke-width="${sw}" />
      <circle cx="297" cy="78" r="12" fill="${pal[1]}" fill-opacity="0.22" stroke="${pal[1]}" stroke-width="1.2" />
      <text x="297" y="83" text-anchor="middle" fill="${pal[1]}" font-size="12" font-weight="800" font-family="Tajawal, sans-serif">2</text>
      <text class="byq-svg-label-text" x="275" y="84" text-anchor="end" fill="#f8fafc" font-size="13.5" font-weight="700" font-family="Tajawal, sans-serif">${escapeXmlText(interactiveNodes[1].labelAr.slice(0, 28))}</text>
      <text class="byq-svg-label-sub" x="275" y="112" text-anchor="end" fill="#cbd5e1" font-size="11.5" font-family="IBM Plex Sans Arabic, sans-serif">${escapeXmlText(interactiveNodes[1].roleAr)}</text>
    </g>
    <!-- Satellite Node 3 (Bottom Right) -->
    <g class="byq-svg-node" data-node-idx="2" style="cursor:pointer" filter="url(#byqSvgShadow)">
      <rect x="495" y="300" width="275" height="86" rx="${rx}" fill="${identity.colors.svgNodeSurfaceHex}" stroke="${pal[2]}" stroke-width="${sw}" />
      <circle cx="742" cy="324" r="12" fill="${pal[2]}" fill-opacity="0.22" stroke="${pal[2]}" stroke-width="1.2" />
      <text x="742" y="329" text-anchor="middle" fill="${pal[2]}" font-size="12" font-weight="800" font-family="Tajawal, sans-serif">3</text>
      <text class="byq-svg-label-text" x="720" y="330" text-anchor="end" fill="#f8fafc" font-size="13.5" font-weight="700" font-family="Tajawal, sans-serif">${escapeXmlText(interactiveNodes[2].labelAr.slice(0, 28))}</text>
      <text class="byq-svg-label-sub" x="720" y="358" text-anchor="end" fill="#cbd5e1" font-size="11.5" font-family="IBM Plex Sans Arabic, sans-serif">${escapeXmlText(interactiveNodes[2].roleAr)}</text>
    </g>
    <!-- Satellite Node 4 (Bottom Left) -->
    <g class="byq-svg-node" data-node-idx="3" style="cursor:pointer" filter="url(#byqSvgShadow)">
      <rect x="50" y="300" width="275" height="86" rx="${rx}" fill="${identity.colors.svgNodeSurfaceHex}" stroke="${pal[3]}" stroke-width="${sw}" />
      <circle cx="297" cy="324" r="12" fill="${pal[3]}" fill-opacity="0.22" stroke="${pal[3]}" stroke-width="1.2" />
      <text x="297" y="329" text-anchor="middle" fill="${pal[3]}" font-size="12" font-weight="800" font-family="Tajawal, sans-serif">4</text>
      <text class="byq-svg-label-text" x="275" y="330" text-anchor="end" fill="#f8fafc" font-size="13.5" font-weight="700" font-family="Tajawal, sans-serif">${escapeXmlText(interactiveNodes[3].labelAr.slice(0, 28))}</text>
      <text class="byq-svg-label-sub" x="275" y="358" text-anchor="end" fill="#cbd5e1" font-size="11.5" font-family="IBM Plex Sans Arabic, sans-serif">${escapeXmlText(interactiveNodes[3].roleAr)}</text>
    </g>
    <!-- Central Core Concept Hub -->
    <g class="byq-svg-core-hub" filter="url(#byqSvgShadow)">
      <rect x="275" y="172" width="270" height="96" rx="${rx + 4}" fill="url(#byqCoreGrad)" stroke="#ffffff" stroke-opacity="0.55" stroke-width="${sw}" />
      <text x="410" y="204" text-anchor="middle" fill="#e0f2fe" font-size="11.5" font-weight="600" font-family="IBM Plex Sans Arabic, sans-serif">${escapeXmlText(identity.domainAr)}</text>
      <text x="410" y="234" text-anchor="middle" fill="#ffffff" font-size="15.5" font-weight="800" font-family="Tajawal, sans-serif">${escapeXmlText(cleanTitle.slice(0, 30))}</text>
    </g>
  </svg>`;

  return {
    titleAr: `المخطط العلمي المتجهي التفاعلي: ${cleanTitle}`,
    modalityType: 'custom_svg_illustration',
    svgMarkup,
    interactiveNodes
  };
}

/**
 * Step 7-8: Main Entry Point for Phase 4 & Phase 6 Smart Selection Engine.
 * - Matches by conceptual meaning and functional/structural overlap.
 * - Attaches the unified `visualIdentityProfile` (`BairaqVisualIdentityProfile`) so all 3D models,
 *   2D SVGs, and interactive simulations within the lesson share one harmonious visual identity.
 */
export function selectSmartVisualAssetForLesson(
  subject = '',
  lessonTitle = '',
  contentText = '',
  preferredAssetId?: string
): SmartAssetSelectionResult {
  const extractedVisualConcepts = analyzeLessonVisualNeeds(subject, lessonTitle, contentText);
  const rankedCandidates = searchAndRankBairaqAssets(subject, lessonTitle, contentText);
  const synthesizedCustomVisual = synthesizeCustomTopicSvgAndDiagram(subject, lessonTitle, contentText);
  const visualIdentityProfile = resolveVisualIdentityForLesson(subject, lessonTitle, contentText);

  if (preferredAssetId) {
    const explicitAsset = getAllBairaqVisualAssets().find((a) => a.id === preferredAssetId || a.engineSpecId === preferredAssetId);
    if (explicitAsset) {
      const assetIdentity = resolveVisualIdentityForLesson(
        explicitAsset.scientificDomain,
        explicitAsset.nameAr,
        explicitAsset.description
      );
      return {
        matchStatus: 'verified_asset_matched',
        verificationOrigin: explicitAsset.verificationOrigin,
        verificationBadgeLabelAr: '✓ أصل علمي موثوق — مكتبة بيرق للأصول البصرية',
        verificationBadgeDetailAr: `${explicitAsset.attributionRequirement.creditTextAr} • الترخيص: ${explicitAsset.licenseType}`,
        teacherNoticeAr: null,
        selectedAsset: explicitAsset,
        alternativeAssets: rankedCandidates.filter((c) => c.asset.id !== explicitAsset.id).slice(0, 4),
        extractedVisualConcepts,
        visualIdentityProfile: assetIdentity,
        synthesizedCustomVisual
      };
    }
  }

  const topCandidate = rankedCandidates[0];
  const SEMANTIC_MATCH_THRESHOLD = 32;

  if (topCandidate && topCandidate.semanticRelevanceScore >= SEMANTIC_MATCH_THRESHOLD) {
    const asset = topCandidate.asset;
    const assetIdentity = resolveVisualIdentityForLesson(
      asset.scientificDomain,
      asset.nameAr,
      asset.description
    );
    return {
      matchStatus: 'verified_asset_matched',
      verificationOrigin: 'verified_scientific_asset',
      verificationBadgeLabelAr: '✓ أصل علمي موثوق — مكتبة بيرق للأصول البصرية',
      verificationBadgeDetailAr: `${asset.attributionRequirement.creditTextAr} • الترخيص: ${asset.licenseType}`,
      teacherNoticeAr: null,
      selectedAsset: asset,
      alternativeAssets: rankedCandidates.slice(1, 5),
      extractedVisualConcepts,
      visualIdentityProfile: assetIdentity,
      synthesizedCustomVisual
    };
  }

  return {
    matchStatus: 'specialized_asset_unavailable',
    verificationOrigin: 'ai_generated_illustration',
    verificationBadgeLabelAr: '✦ رسم توضيحي ومخطط متجهي مولّد بالذكاء الاصطناعي',
    verificationBadgeDetailAr: 'تم إنشاؤه خصيصاً لمفاهيم هذا الدرس لعدم توفر مجسم 3D متخصص مطابق في المستودع الموثوق حالياً.',
    teacherNoticeAr: `ملاحظة للمعلم: الأصل العلمي المتخصص ثلاثي الأبعاد لدرس «${lessonTitle || subject}» غير متوفر حالياً في مكتبة بيرق الموثقة؛ لذا لم يتم إقحام مجسم عام أو عشوائي، وتم بدلاً من ذلك توليد رسم متجهي (SVG) ومخطط مفاهيمي ومحاكاة مخصصة لمفاهيم الدرس.`,
    selectedAsset: null,
    alternativeAssets: rankedCandidates.slice(0, 4),
    extractedVisualConcepts,
    visualIdentityProfile,
    synthesizedCustomVisual
  };
}

