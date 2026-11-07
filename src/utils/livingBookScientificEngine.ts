/**
 * Bayraq Gate — World-Class Living Book 3D & Scientific Simulation Engine
 * ------------------------------------------------------------------------
 * Provides:
 * 1. Smart Scientific 3D & Interactive Lab Asset Library (Biology, Chemistry, Physics, Math, Languages, Humanities).
 * 2. Semantic Subject & Concept Matcher (Strict relevance: never injects unrelated generic spheres).
 * 3. Self-Contained Embedded Three.js WebGL 3D Engine + Interactive Scientific Simulation Lab
 *    for every Living Book HTML5 document (in-app preview, student reader, and offline HTML export).
 * 4. Multi-Stage Pedagogical Blueprint Analyzer & Client-Side Resilient Book Generator.
 */

export interface ScientificAssetSpec {
  id: string;
  subject: 'علم الأحياء' | 'الكيمياء' | 'الفيزياء' | 'الرياضيات' | 'اللغة الإنكليزية' | 'اللغة العربية' | 'التاريخ والجغرافيا';
  titleAr: string;
  titleEn: string;
  category: '3d_model' | 'interactive_lab' | 'dual_3d_comparison' | 'math_grapher';
  keywords: string[];
  representationNote: string;
  defaultSubModel?: string;
  subModels?: { id: string; label: string }[];
  parts: {
    id: string;
    nameAr: string;
    nameEn: string;
    layer: 'outer' | 'middle' | 'inner';
    color: string;
    structure: string;
    functionAr: string;
    quizPromptAr: string;
    pos: [number, number, number];
    explodeVec: [number, number, number];
  }[];
  comparisonData?: {
    leftTitle: string;
    rightTitle: string;
    rows: { criterion: string; leftVal: string; rightVal: string; isSimilarity?: boolean }[];
  };
  simulationConfig?: {
    title: string;
    formulaLatex: string;
    variables: {
      id: string;
      label: string;
      unit: string;
      min: number;
      max: number;
      step: number;
      defaultValue: number;
    }[];
    inquiryQuestion: {
      question: string;
      targetHint: string;
      options: { text: string; isCorrect: boolean; explanation: string }[];
    };
  };
}

export interface PedagogicalBlueprint {
  lessonTitle: string;
  subject: string;
  grade: string;
  unit: string;
  detectedDomain: 'biology' | 'chemistry' | 'physics' | 'math' | 'english' | 'arabic' | 'humanities';
  matchedAssetId: string;
  matchedAssetTitle: string;
  modalityJustification: string;
  sourceCompleteness: {
    isComplete: boolean;
    warnings: string[];
    extractedTerms: { termAr: string; termEn?: string; definition: string }[];
    learningObjectives: string[];
  };
  pagesPlan: {
    pageNumber: number;
    title: string;
    pedagogicalRole: 'intro_hook' | '3d_exploration' | 'multi_level_concept' | 'interactive_comparison' | 'virtual_lab' | 'spatial_assessment' | 'diagnostic_wrapup';
    modalityLabel: string;
  }[];
}

export const SCIENTIFIC_ASSET_CATALOG: Record<string, ScientificAssetSpec> = {
  bio_cell_structure: {
    id: 'bio_cell_structure',
    subject: 'علم الأحياء',
    titleAr: 'المجسم التشريحي ثلاثي الأبعاد للخلية (حقيقية النواة وبدائية النواة)',
    titleEn: '3D Eukaryotic & Prokaryotic Cell Ultrastructure',
    category: 'dual_3d_comparison',
    keywords: ['خلية', 'خلايا', 'نواة', 'سايتوبلازم', 'سيتوبلازم', 'ميتوكوندريا', 'رايبوسوم', 'ريبوسوم', 'غشاء', 'بدائية', 'حقيقية', 'عضيات', 'كولجي', 'بلاستيد', 'بكتيريا', 'cell', 'nucleus', 'mitochondria', 'organelle', 'eukaryotic', 'prokaryotic'],
    representationNote: 'مجسم علمي ثلاثي الأبعاد متعدد الطبقات مع إمكانية التبديل الفوري بين الخلية حقيقية النواة والخلية بدائية النواة وفتح مقطع عرضي داخلي.',
    defaultSubModel: 'eukaryotic',
    subModels: [
      { id: 'eukaryotic', label: '🧬 خلية حقيقية النواة (Eukaryotic)' },
      { id: 'prokaryotic', label: '🦠 خلية بدائية النواة (Prokaryotic)' },
      { id: 'plant', label: '🌿 خلية نباتية (Plant Cell)' }
    ],
    parts: [
      {
        id: 'nucleus',
        nameAr: 'النواة والغلاف النووي',
        nameEn: 'Nucleus & Nuclear Envelope',
        layer: 'inner',
        color: '#8b5cf6',
        structure: 'بنية كروية مركزية محاطة بغلاف نووي مزدوج مثقب وتضم النوية والمادة الوراثية (الكروماتين).',
        functionAr: 'مركز التحكم الوراثي في الخلية حقيقية النواة؛ تنظم نسخ الـ RNA والانقسام الخلوي.',
        quizPromptAr: 'انقر على العُضيّة التي تمثل مركز التحكم الوراثي وتحيط بالمادة الوراثية بغلاف مزدوج:',
        pos: [0, 0.25, 0],
        explodeVec: [0, 1.4, 0]
      },
      {
        id: 'mitochondria',
        nameAr: 'الميتوكوندريا (بيوت الطاقة)',
        nameEn: 'Mitochondria',
        layer: 'middle',
        color: '#f97316',
        structure: 'عضيات أسطوانية مزدوجة الغشاء يتميز غشاؤها الداخلي بانثناءات تُعرف بالأعراف (Cristae).',
        functionAr: 'إنتاج جزيئات الطاقة (ATP) عبر عملية التنفس الخلوي الهوائي.',
        quizPromptAr: 'انقر على العُضيّة المسؤولة عن إنتاج الطاقة (ATP) والتنفس الخلوي:',
        pos: [1.15, 0.15, 0.65],
        explodeVec: [1.8, 0.5, 1.1]
      },
      {
        id: 'endoplasmic_reticulum',
        nameAr: 'الشبكة الإندوبلازمية وجهاز كولجي',
        nameEn: 'Endoplasmic Reticulum & Golgi',
        layer: 'middle',
        color: '#06b6d4',
        structure: 'منظومة أغشية وقنوات وأكياس مفلطحة متصلة قرب النواة.',
        functionAr: 'تصنيع البروتينات والدهون وتعديلها وتغليفها للنقل داخل الخلية أو إفرازها خارجها.',
        quizPromptAr: 'انقر على منظومة الأغشية المسؤولة عن نقل وتغليف البروتينات داخل الخلية:',
        pos: [-1.05, 0.2, 0.55],
        explodeVec: [-1.8, 0.6, 0.9]
      },
      {
        id: 'ribosomes',
        nameAr: 'الرايبوسومات (مصانع البروتين)',
        nameEn: 'Ribosomes',
        layer: 'middle',
        color: '#eab308',
        structure: 'حبيبات دقيقة غير غشائية تتكون من rRNA وبروتينات، توجد في جميع الخلايا الحية.',
        functionAr: 'ترجمة الشفرة الوراثية (mRNA) وربط الأحماض الأمينية لبناء البروتينات.',
        quizPromptAr: 'انقر على التراكيب الدقيقة المشتركة بين الخلايا البدائية والحقيقية لبناء البروتين:',
        pos: [0.65, 0.55, -0.9],
        explodeVec: [1.2, 1.1, -1.5]
      },
      {
        id: 'plasma_membrane',
        nameAr: 'الغشاء البلازمي',
        nameEn: 'Plasma Membrane',
        layer: 'outer',
        color: '#10b981',
        structure: 'غشاء حيوي رقيق مرن يتألف من طبقتين من الدهون المفسفرة تندمج فيها جزيئات بروتينية.',
        functionAr: 'تنظيم تبادل المواد بين الخلية ومحيطها الخارجي بخاصية النفاذية الاختيارية.',
        quizPromptAr: 'انقر على الغشاء الخارجي الذي ينظم دخول وخروج المواد بخاصية النفاذية الاختيارية:',
        pos: [0, -0.35, 1.75],
        explodeVec: [0, -1.2, 2.0]
      },
      {
        id: 'nucleoid_flagellum',
        nameAr: 'المنطقة النووية والسوط البكتيري',
        nameEn: 'Nucleoid DNA & Flagellum',
        layer: 'inner',
        color: '#ec4899',
        structure: 'في الخلية بدائية النواة: كروموسوم حلقي حر في السايتوبلازم دون غلاف نووي، مع سوط للحركة.',
        functionAr: 'حمل المعلومات الوراثية في البكتيريا وتأمين الحركة الانتقالية في الوسط السائل.',
        quizPromptAr: 'انقر على المنطقة النووية الحرة أو السوط المميز للخلية بدائية النواة:',
        pos: [-0.85, -0.1, -0.95],
        explodeVec: [-1.5, -0.4, -1.6]
      }
    ],
    comparisonData: {
      leftTitle: 'الخلية بدائية النواة (Prokaryotic)',
      rightTitle: 'الخلية حقيقية النواة (Eukaryotic)',
      rows: [
        { criterion: 'الغلاف النووي', leftVal: 'غائب — المادة الوراثية حرة في المنطقة النووية (Nucleoid)', rightVal: 'موجود — نواة حقيقية محاطة بغلاف نووي مزدوج' },
        { criterion: 'العضيات الغشائية', leftVal: 'لا تحتوي على ميتوكوندريا أو كولجي أو بلاستيدات', rightVal: 'تحتوي على عضيات غشائية متخصصة (ميتوكوندريا، كولجي، شبكة إندوبلازمية)' },
        { criterion: 'الحجم المجهري', leftVal: 'صغيرة جداً (1 إلى 10 مايكرومتر)', rightVal: 'أكبر حجماً (10 إلى 100 مايكرومتر)' },
        { criterion: 'الرايبوسومات والغشاء البلازمي', leftVal: 'تمتلك غشاءً بلازمياً وسايتوبلازم ورايبوسومات (70S) ومادة وراثية DNA', rightVal: 'تمتلك غشاءً بلازمياً وسايتوبلازم ورايبوسومات (80S) ومادة وراثية DNA', isSimilarity: true },
        { criterion: 'أمثلة الكائنات', leftVal: 'البكتيريا والطحالب الخضراء المزرقة (السيانوبكتيريا)', rightVal: 'الطليعيات، الفطريات، النباتات، والحيوانات' }
      ]
    },
    simulationConfig: {
      title: 'مختبر الفحص المجهري والنفاذية الخلوية',
      formulaLatex: 'M_{\\text{total}} = M_{\\text{objective}} \\times M_{\\text{ocular}}',
      variables: [
        { id: 'mag', label: 'قوة تكبير العدسة الشيئية', unit: '×', min: 10, max: 100, step: 10, defaultValue: 40 },
        { id: 'osmosis', label: 'تركيز المحلول الخارجي (التناضح)', unit: 'mOsm', min: 100, max: 500, step: 25, defaultValue: 300 },
        { id: 'temp', label: 'درجة حرارة الوسط الحيوي', unit: '°C', min: 15, max: 45, step: 2, defaultValue: 37 }
      ],
      inquiryQuestion: {
        question: 'عند وضع الخلية في محلول عالي التركيز (Hypertonic > 350 mOsm)، ماذا تلاحظ على حجم الخلية وحركة الماء؟',
        targetHint: 'جرّب رفع مؤشر تركيز المحلول الخارجي فوق 400 mOsm وراقب اتجاه حركة جزيئات الماء.',
        options: [
          { text: 'يخرج الماء من الخلية بالتناضح فتنكمش (بلزمة)', isCorrect: true, explanation: 'صحيح! ينتقل الماء عبر الغشاء البلازمي من الوسط الأقل تركيزاً بالأملاح (داخل الخلية) إلى الوسط الأعلى تركيزاً.' },
          { text: 'يدخل الماء بكثرة وتنفجر الخلية', isCorrect: false, explanation: 'هذا يحدث في المحلول واطئ التركيز (Hypotonic) وليس عالي التركيز.' },
          { text: 'لا يتأثر حجم الخلية إطلاقاً', isCorrect: false, explanation: 'الغشاء البلازمي منفذ للماء، لذا يستجيب فوراً لفرق التركيز التناضحي.' }
        ]
      }
    }
  },

  bio_heart_circulation: {
    id: 'bio_heart_circulation',
    subject: 'علم الأحياء',
    titleAr: 'تشريح القلب البشري والدورة الدموية ثلاثي الأبعاد',
    titleEn: '3D Human Heart & Blood Circulation',
    category: '3d_model',
    keywords: ['قلب', 'دورة دموية', 'شريان', 'وريد', 'بطين', 'أذين', 'دم', 'أبهر', 'صمام', 'heart', 'blood', 'aorta', 'ventricle', 'atrium'],
    representationNote: 'مجسم تشريحي نابض ثلاثي الأبعاد يوضح حجرات القلب الأربع والشرايين والأوردة الكبرى مع محاكاة النبض والضغط.',
    parts: [
      {
        id: 'left_ventricle',
        nameAr: 'البطين الأيسر',
        nameEn: 'Left Ventricle',
        layer: 'inner',
        color: '#e11d48',
        structure: 'الحجرة العضلية ذات الجدار الأسمك في القلب.',
        functionAr: 'ضخ الدم المؤكسج بقوة عالية عبر الشريان الأبهر إلى كافة أنحاء الجسم.',
        quizPromptAr: 'انقر على الحجرة القلبية ذات الجدار العضلي الأسمك التي تضخ الدم المؤكسج للجسم:',
        pos: [-0.55, -0.35, 0.3],
        explodeVec: [-1.4, -0.8, 0.7]
      },
      {
        id: 'right_ventricle',
        nameAr: 'البطين الأيمن',
        nameEn: 'Right Ventricle',
        layer: 'inner',
        color: '#3b82f6',
        structure: 'الحجرة السفلية اليمنى من القلب.',
        functionAr: 'ضخ الدم غير المؤكسج عبر الشريان الرئوي إلى الرئتين لتنقيته وأكسجته.',
        quizPromptAr: 'انقر على البطين الذي يدفع الدم غير المؤكسج نحو الرئتين:',
        pos: [0.65, -0.35, 0.35],
        explodeVec: [1.4, -0.8, 0.7]
      },
      {
        id: 'left_atrium',
        nameAr: 'الأذين الأيسر',
        nameEn: 'Left Atrium',
        layer: 'middle',
        color: '#f43f5e',
        structure: 'الحجرة العلوية اليسرى التي تستقبل الأوردة الرئوية الأربعة.',
        functionAr: 'استقبال الدم المؤكسج القادم من الرئتين ودفعه للبطين الأيسر.',
        quizPromptAr: 'انقر على الأذين الذي يستقبل الدم المؤكسج النقي القادم من الرئتين:',
        pos: [-0.65, 0.65, 0],
        explodeVec: [-1.5, 1.1, 0]
      },
      {
        id: 'right_atrium',
        nameAr: 'الأذين الأيمن',
        nameEn: 'Right Atrium',
        layer: 'middle',
        color: '#2563eb',
        structure: 'الحجرة العلوية اليمنى المتصلة بالوريدين الأجوفين العلوي والسفلي.',
        functionAr: 'استقبال الدم غير المؤكسج العائد من الجسم وتمريره للبطين الأيمن.',
        quizPromptAr: 'انقر على الحجرة التي يصب فيها الوريد الأجوف العلوي والسفلي:',
        pos: [0.75, 0.65, 0],
        explodeVec: [1.5, 1.1, 0]
      },
      {
        id: 'aorta',
        nameAr: 'قوس الشريان الأبهر (الأورطي)',
        nameEn: 'Aortic Arch',
        layer: 'outer',
        color: '#ef4444',
        structure: 'أكبر شريان عضلي مرن يخرج من البطين الأيسر.',
        functionAr: 'توزيع الدم الغني بالأكسجين إلى الدماغ والأعضاء الحيوية.',
        quizPromptAr: 'انقر على أكبر شريان في الجسم يخرج من البطين الأيسر:',
        pos: [0, 1.45, 0],
        explodeVec: [0, 2.1, 0]
      }
    ],
    comparisonData: {
      leftTitle: 'الدورة الدموية الصغرى (الرئوية)',
      rightTitle: 'الدورة الدموية الكبرى (الجهازية)',
      rows: [
        { criterion: 'نقطة الانطلاق', leftVal: 'البطين الأيمن عبر الشريان الرئوي', rightVal: 'البطين الأيسر عبر الشريان الأبهر' },
        { criterion: 'الهدف الحيوي', leftVal: 'طرد CO2 وتحميل الدم بالأكسجين في الرئتين', rightVal: 'تزويد خلايا وأنسجة الجسم بالأكسجين والغذاء' },
        { criterion: 'نقطة العودة للقلب', leftVal: 'الأذين الأيسر عبر الأوردة الرئوية الأربعة', rightVal: 'الأذين الأيمن عبر الوريدين الأجوفين العلوي والسفلي' }
      ]
    },
    simulationConfig: {
      title: 'مختبر النتاج القلبي ومعدل النبض (Cardiac Output Lab)',
      formulaLatex: 'CO = HR \\times SV',
      variables: [
        { id: 'hr', label: 'معدل نبضات القلب (HR)', unit: 'نبضة/د', min: 50, max: 160, step: 5, defaultValue: 75 },
        { id: 'sv', label: 'حجم الضربة الواحدة (SV)', unit: 'مل', min: 50, max: 110, step: 5, defaultValue: 70 }
      ],
      inquiryQuestion: {
        question: 'إذا ارتفع معدل النبض أثناء التمرين الرياضي إلى 140 نبضة/دقيقة مع حجم ضربة 90 مل، فكم يبلغ النتاج القلبي؟',
        targetHint: 'اضبط المؤشر الأول على 140 والمؤشر الثاني على 90 ولاحظ القيمة المحسوبة.',
        options: [
          { text: '12.6 لتر / دقيقة (12600 مل)', isCorrect: true, explanation: 'أحسنت! حاصل ضرب 140 × 90 = 12600 مل أي 12.6 لتر في الدقيقة.' },
          { text: '5.25 لتر / دقيقة', isCorrect: false, explanation: 'هذه القيمة تمثل حالة الراحة التقريبية (75 × 70).' },
          { text: '230 مل / دقيقة', isCorrect: false, explanation: 'النتاج القلبي يُحسب بضرب معدل النبض في حجم الضربة وليس جمعهما.' }
        ]
      }
    }
  },

  chem_molecule_atom: {
    id: 'chem_molecule_atom',
    subject: 'الكيمياء',
    titleAr: 'مختبر البنية الذرية والجزيئات والروابط الكيميائية 3D',
    titleEn: '3D Molecular Geometry, Atomic Orbitals & Chemical Bonds',
    category: '3d_model',
    keywords: ['كيمياء', 'ذرة', 'جزيء', 'رابطة', 'أيون', 'تفاعل', 'إلكترون', 'بروتون', 'نيوترون', 'ماء', 'ميثان', 'جدول دوري', 'محلول', 'حامض', 'قاعدة', 'أكسدة', 'atom', 'molecule', 'bond', 'chemistry', 'electron', 'reaction'],
    representationNote: 'مجسم جزيئي وذري ثلاثي الأبعاد يتيح التبديل بين الذرة ومداراتها، وجزيء الماء H2O، والميثان CH4، وثاني أكسيد الكربون CO2، والشبكة البلورية NaCl.',
    defaultSubModel: 'h2o',
    subModels: [
      { id: 'h2o', label: '💧 جزيء الماء (H₂O - 104.5°)' },
      { id: 'ch4', label: '🔥 الميثان رباعي الأوجه (CH₄ - 109.5°)' },
      { id: 'atom', label: '⚛️ البنية الذرية ومدارات الإلكترونات' },
      { id: 'nacl', label: '💎 الشبكة الأيونية (NaCl)' }
    ],
    parts: [
      {
        id: 'central_nucleus_atom',
        nameAr: 'الذرة المركزية / النواة الذرية',
        nameEn: 'Central Atom / Atomic Nucleus',
        layer: 'inner',
        color: '#ef4444',
        structure: 'تتمركز في قلب الجزيء (مثل الأكسجين في H₂O أو الكربون في CH₄) أو تضم البروتونات الموجبة والنيوترونات المتعادلة.',
        functionAr: 'تحدد الكهروسالبية وعدد أزواج الإلكترونات المشتركة وغير المشتركة شكل الجزيء الفراغي.',
        quizPromptAr: 'انقر على الذرة المركزية التي تحدد زاوية الرابطة والشكل الهندسي الفراغي للجزيء:',
        pos: [0, 0.2, 0],
        explodeVec: [0, 1.2, 0]
      },
      {
        id: 'covalent_bonds',
        nameAr: 'الروابط التساهمية (أزواج الإلكترونات)',
        nameEn: 'Covalent Bonds',
        layer: 'middle',
        color: '#94a3b8',
        structure: 'محاور ربط إلكترونية تنشأ من تداخل الأوربيتالات الذرية ومشاركة الإلكترونات.',
        functionAr: 'ربط الذرات ببعضها للوصول إلى حالة الاستقرار الإلكتروني (قاعدة الثمانيات).',
        quizPromptAr: 'انقر على محور الرابطة الكيميائية التي تمثل الزوج الإلكتروني المشترك بين الذرتين:',
        pos: [0.65, -0.25, 0],
        explodeVec: [1.4, -0.5, 0.6]
      },
      {
        id: 'terminal_atoms',
        nameAr: 'ذرات الهيدروجين / الذرات الطرفية',
        nameEn: 'Terminal Bonded Atoms',
        layer: 'outer',
        color: '#38bdf8',
        structure: 'ذرات طرفية ترتبط بالذرة المركزية بزوايا فراغية محددة لتقليل التنافر الإلكتروني (VSEPR).',
        functionAr: 'تكوين القطبية الجزيئية والروابط الهيدروجينية بين الجزيئات.',
        quizPromptAr: 'انقر على إحدى الذرات الطرفية المرتبطة بالذرة المركزية:',
        pos: [-1.15, -0.65, 0],
        explodeVec: [-2.0, -1.2, 0]
      },
      {
        id: 'lone_pairs',
        nameAr: 'الأزواج الإلكترونية الحرة / الأغلفة الخارجية',
        nameEn: 'Valence Shell & Lone Pairs',
        layer: 'outer',
        color: '#eab308',
        structure: 'سحابة إلكترونية في غلاف التكافؤ الخارجي.',
        functionAr: 'تضغط على زوايا الروابط (فتجعل زاوية الماء 104.5° بدلاً من 109.5°) وتحدد الفعالية الكيميائية.',
        quizPromptAr: 'انقر على السحابة أو المدار الإلكتروني في غلاف التكافؤ الخارجي:',
        pos: [0, 1.15, 0.4],
        explodeVec: [0, 2.1, 0.9]
      }
    ],
    comparisonData: {
      leftTitle: 'الرابطة الأيونية (Ionic Bond)',
      rightTitle: 'الرابطة التساهمية (Covalent Bond)',
      rows: [
        { criterion: 'آلية التكون', leftVal: 'انتقال كامل للإلكترونات من فلز إلى لافلز', rightVal: 'مشاركة أزواج إلكترونية بين ذرات اللافلزات' },
        { criterion: 'الفرق في الكهروسالبية', leftVal: 'كبير (غالباً أكبر من 1.7)', rightVal: 'صغير أو معدوم (قطبية أو غير قطبية)' },
        { criterion: 'الحالة الفيزيائية والتوصيل', leftVal: 'شبكات بلورية صلبة بدرجة انصهار عالية، توصل الكهرباء في مصاهيرها ومحاليلها', rightVal: 'جزيئات مستقلة (غازية أو سائلة أو صلبة) وغالباً لا توصل التيار الكهربائي' }
      ]
    },
    simulationConfig: {
      title: 'مختبر حركية التفاعل الكيميائي والاتزان (Reaction Kinetics Lab)',
      formulaLatex: 'PV = nRT \\quad | \\quad r = k[A][B]',
      variables: [
        { id: 'tempK', label: 'درجة الحرارة المطلقة (T)', unit: 'K', min: 200, max: 600, step: 20, defaultValue: 300 },
        { id: 'conc', label: 'تركيز المواد المتفاعلة [A]', unit: 'mol/L', min: 0.5, max: 5.0, step: 0.5, defaultValue: 2.0 },
        { id: 'cat', label: 'طاقة التنشيط بوجود العامل المساعد', unit: 'kJ', min: 20, max: 100, step: 10, defaultValue: 60 }
      ],
      inquiryQuestion: {
        question: 'كيف يؤثر رفع درجة الحرارة وإضافة عامل مساعد (تقليل طاقة التنشيط) على سرعة التفاعل الكيميائي؟',
        targetHint: 'ارفع مؤشر درجة الحرارة (T) وقلل طاقة التنشيط وراقب منحنى التصادمات الفعالة.',
        options: [
          { text: 'تزداد الطاقة الحركية للجزيئات وتنخفض عتبة طاقة التنشيط فتتضاعف التصادمات الفعالة وسرعة التفاعل', isCorrect: true, explanation: 'صحيح! وفق نظرية التصادم ومعادلة أرهينيوس، زيادة الحرارة وخفض طاقة التنشيط يرفعان نسبة الجزيئات القادرة على التفاعل.' },
          { text: 'تقل سرعة التفاعل بسبب تباعد الجزيئات', isCorrect: false, explanation: 'زيادة الحرارة تزيد سرعة الجزيئات وتواتر تصادماتها ولا تقللها.' },
          { text: 'العامل المساعد يستهلك في التفاعل ويغير قيمة ΔH', isCorrect: false, explanation: 'العامل المساعد يسرع الوصول للاتزان بخفض طاقة التنشيط دون أن يتغيرΔH.' }
        ]
      }
    }
  },

  phys_motion_forces_lab: {
    id: 'phys_motion_forces_lab',
    subject: 'الفيزياء',
    titleAr: 'مختبر الفيزياء ثلاثي الأبعاد: القوى، الحركة، الطاقة، والكهرومغناطيسية',
    titleEn: '3D Physics Simulation Lab: Forces, Kinematics, Energy & Electromagnetism',
    category: 'interactive_lab',
    keywords: ['فيزياء', 'قوة', 'حركة', 'سرعة', 'تعجيل', 'تسارع', 'نيوتن', 'طاقة', 'شغل', 'مقذوف', 'زخم', 'كهرباء', 'مغناطيس', 'حث', 'فراداي', 'موجة', 'ضوء', 'عدسة', 'مقاومة', 'تيار', 'physics', 'force', 'motion', 'velocity', 'energy', 'circuit', 'faraday'],
    representationNote: 'منصة محاكاة فيزيائية ثلاثية الأبعاد مدمجة مع راسم منحنيات حية (السرعة، الإزاحة، الطاقة الحركية والكامنة، والفيض المغناطيسي).',
    defaultSubModel: 'projectile_forces',
    subModels: [
      { id: 'projectile_forces', label: '🚀 المقذوفات ومتجهات القوى والطاقة' },
      { id: 'faraday_induction', label: '🧲 الحث الكهرومغناطيسي وقانون فراداي' }
    ],
    parts: [
      {
        id: 'dynamic_body',
        nameAr: 'الجسم المتحرك ومركز الكتلة',
        nameEn: 'Center of Mass & Moving Body',
        layer: 'inner',
        color: '#f59e0b',
        structure: 'كتلة نقطية / مجسم يخضع لمحصلة القوى المؤثرة وفق قانون نيوتن الثاني (ΣF = m·a).',
        functionAr: 'يمثل حركة الجسم على مساره الفيزيائي وتحول طاقته بين حركية (KE) وكامنة (PE).',
        quizPromptAr: 'انقر على الجسم المتحرك (مركز الكتلة) الذي تؤثر فيه متجهات القوة والسرعة:',
        pos: [-1.2, 0.4, 0],
        explodeVec: [-1.5, 0.9, 0]
      },
      {
        id: 'velocity_vector',
        nameAr: 'متجه السرعة والتعجيل (v, a)',
        nameEn: 'Velocity & Acceleration Vectors',
        layer: 'middle',
        color: '#10b981',
        structure: 'متجه مماسي للمسار يوضح مقدار واتجاه السرعة اللحظية (vx, vy).',
        functionAr: 'تبقى المركبة الأفقية للسرعة (vx = v0 cosθ) ثابتة بإهمال مقاومة الهواء، بينما تتغير المركبة الشاقولية بتأثير الجاذبية.',
        quizPromptAr: 'انقر على متجه السرعة المماسي للمسار:',
        pos: [0, 1.35, 0],
        explodeVec: [0, 2.1, 0.5]
      },
      {
        id: 'gravity_normal_force',
        nameAr: 'متجه قوة الجاذبية والمجال (Fg / B)',
        nameEn: 'Gravitational & Field Force Vector',
        layer: 'middle',
        color: '#ef4444',
        structure: 'متجه قوة يتجه دوماً نحو مركز الأرض (Fg = m·g) أو يمثل خطوط الفيض المغناطيسي.',
        functionAr: 'يولد تعجيلاً شاقولياً ثابتاً نحو الأسفل (g = 9.8 m/s²) أو يولد قوة دافعة كهربائية محتثة عند تغير الفيض.',
        quizPromptAr: 'انقر على متجه القوة/المجال المسؤول عن تغيير المركبة الشاقولية للسرعة:',
        pos: [1.1, 0.6, 0],
        explodeVec: [1.8, 0.8, -0.5]
      },
      {
        id: 'trajectory_detector',
        nameAr: 'مسار الحركة / ملف الكشف والجلفانومتر',
        nameEn: 'Parabolic Trajectory & Sensor Coil',
        layer: 'outer',
        color: '#06b6d4',
        structure: 'منحنى القطع المكافئ للمقذوف أو دائرة الملف النحاسي والجلفانومتر الحساس.',
        functionAr: 'يوضح المدى الأفقي الأقصى (R) وأعلى ارتفاع (Hmax) وقراءة التيار المحتث اللحظي.',
        quizPromptAr: 'انقر على مسار الحركة أو جهاز القياس في التجربة:',
        pos: [1.8, 0.1, 0],
        explodeVec: [2.3, -0.5, 0]
      }
    ],
    comparisonData: {
      leftTitle: 'الطاقة الحركية (Kinetic Energy - KE)',
      rightTitle: 'الطاقة الكامنة الثقالية (Potential Energy - PE)',
      rows: [
        { criterion: 'القانون الرياضي', leftVal: 'KE = ½ m v²', rightVal: 'PE = m g h' },
        { criterion: 'العامل المؤثر الرئيسي', leftVal: 'تتناسب طردياً مع مربع سرعة الجسم (v²)', rightVal: 'تتناسب طردياً مع الارتفاع الشاقولي عن مستوى الإسناد (h)' },
        { criterion: 'عند أعلى نقطة في مسار المقذوف', leftVal: 'تصل إلى أدنى قيمة لها (تبقى فقط المركبة الأفقية vx)', rightVal: 'تصل إلى قيمتها العظمى (PEmax) لأن الارتفاع في أقصاه' },
        { criterion: 'قانون حفظ الطاقة الميكانيكية', leftVal: 'المجموع الكلي (E = KE + PE) يبقى ثابتاً في غياب قوى الاحتكاك', rightVal: 'تتحول الطاقة الكامنة إلى حركية أثناء الهبوط وبالعكس أثناء الصعود', isSimilarity: true }
      ]
    },
    simulationConfig: {
      title: 'مختبر محاكاة الحركة والقوى والطاقة (Live Physics Simulator)',
      formulaLatex: 'R = \\frac{v_0^2 \\sin(2\\theta)}{g} \\quad | \\quad E_{\\text{total}} = \\frac{1}{2}mv^2 + mgh',
      variables: [
        { id: 'v0', label: 'السرعة الابتدائية (v₀)', unit: 'm/s', min: 10, max: 50, step: 2, defaultValue: 28 },
        { id: 'angle', label: 'زاوية الإطلاق (θ)', unit: '°', min: 15, max: 80, step: 5, defaultValue: 45 },
        { id: 'mass', label: 'كتلة الجسم (m)', unit: 'kg', min: 1, max: 10, step: 1, defaultValue: 2 }
      ],
      inquiryQuestion: {
        question: 'ما هي زاوية الإطلاق (θ) التي تحقق أقصى مدى أفقي (Rmax) للمقذوف بثبات السرعة الابتدائية على أرض أفقية؟',
        targetHint: 'ثبّت السرعة الابتدائية وجرّب تغيير زاوية الإطلاق (θ) من 15° إلى 75° وراقب قيمة المدى الأفقي R على الرسم.',
        options: [
          { text: 'الزاوية 45° لأن sin(2×45°) = sin(90°) = 1 وهي القيمة العظمى', isCorrect: true, explanation: 'أحسنت! المدى الأفقي يتناسب مع sin(2θ)، وأكبر قيمة لدالة الجيب هي 1 وتتحقق عند 2θ = 90° أي θ = 45°.' },
          { text: 'الزاوية 90° الشاقولية', isCorrect: false, explanation: 'عند 90° يصعد الجسم شاقولياً ويعود لنفس نقطة الإطلاق فيكون المدى الأفقي R = 0.' },
          { text: 'المدى الأفقي يزداد كلما زادت كتلة الجسم (m)', isCorrect: false, explanation: 'بإهمال مقاومة الهواء، لا يعتمد المدى الأفقي للمقذوف على كتلته.' }
        ]
      }
    }
  },

  math_functions_geometry_lab: {
    id: 'math_functions_geometry_lab',
    subject: 'الرياضيات',
    titleAr: 'مختبر الرياضيات التفاعلي: الهندسة الفراغية 3D وراسم الدوال الإحداثي',
    titleEn: '3D Solid Geometry & Interactive Coordinate Function Plotter',
    category: 'math_grapher',
    keywords: ['رياضيات', 'معادلة', 'دالة', 'منحنى', 'مشتقة', 'تكامل', 'ميل', 'مثلث', 'مكعب', 'أسطوانة', 'مخروط', 'هرم', 'كرة', 'حجم', 'مساحة', 'إحداثيات', 'جبر', 'هندسة', 'متتابعة', 'احتمال', 'math', 'function', 'graph', 'geometry', 'equation', 'calculus'],
    representationNote: 'يجمع بين مجسمات الهندسة الفراغية ثلاثية الأبعاد (قابلة للتدوير والقطع العرضي) وبين راسم دوال إحداثي حي يربط المعادلة الجبرية بالمنحنى البياني.',
    defaultSubModel: 'parabola_solid',
    subModels: [
      { id: 'parabola_solid', label: '📐 المكعب والمجسمات الفراغية (Cube & Prism)' },
      { id: 'cylinder_cone', label: '🏛️ الأسطوانة والمخروط والكرة (Cylinder & Cone)' },
      { id: 'pyramid', label: '🔺 الهرم المنتظم والمقاطع العرضية (Pyramid)' }
    ],
    parts: [
      {
        id: 'solid_body',
        nameAr: 'الحجم الفراغي للمجسم (Volume V)',
        nameEn: '3D Solid Volume',
        layer: 'inner',
        color: '#3b82f6',
        structure: 'الحيز ثلاثي الأبعاد الذي يشغله المجسم الهندسي داخل محاور الإحداثيات (X, Y, Z).',
        functionAr: 'يحسب الحجم بدلالة الأبعاد الأساسية: للمكعب V = L³، وللأسطوانة V = πr²h، وللكرة V = (4/3)πr³.',
        quizPromptAr: 'انقر على المجسم الهندسي لحساب حجمه ومساحته الكلية:',
        pos: [0, 0.2, 0],
        explodeVec: [0, 1.2, 0]
      },
      {
        id: 'cross_section_plane',
        nameAr: 'مستوي المقطع العرضي والقاعدة',
        nameEn: 'Cross-Section & Base Plane',
        layer: 'middle',
        color: '#ec4899',
        structure: 'المستوي الهندسي الذي يقطع المجسم أفقياً أو مائلاً.',
        functionAr: 'يوضح مساحة القاعدة (A_base) وكيف يتولد الحجم من تكامل مساحات المقاطع العرضية على طول الارتفاع.',
        quizPromptAr: 'انقر على مستوي القاعدة أو المقطع الهندسي للمجسم:',
        pos: [0, -0.75, 0],
        explodeVec: [0, -1.6, 0]
      },
      {
        id: 'coordinate_axes',
        nameAr: 'محاور الإحداثيات الفراغية (X, Y, Z)',
        nameEn: '3D Coordinate Axes',
        layer: 'outer',
        color: '#10b981',
        structure: 'ثلاثة محاور متعامدة تحدد الطول والعرض والارتفاع ونقاط تقاطع المنحني.',
        functionAr: 'ربط التمثيل الجبري (المعادلة) بالتمثيل الهندسي الفراغي والبياني.',
        quizPromptAr: 'انقر على محاور الإحداثيات المتعامدة (الطول والعرض والارتفاع):',
        pos: [1.35, -0.5, 1.35],
        explodeVec: [2.0, -0.8, 2.0]
      }
    ],
    comparisonData: {
      leftTitle: 'الدالة الخطية (درجة أولى: f(x) = ax + b)',
      rightTitle: 'الدالة التربيعية (درجة ثانية: f(x) = ax² + bx + c)',
      rows: [
        { criterion: 'الشكل البياني في المستوي الإحداثي', leftVal: 'خط مستقيم ذو ميل ثابت (m = a)', rightVal: 'قطع مكافئ (Parabola) مفتوح للأعلى (a > 0) أو للأسفل (a < 0)' },
        { criterion: 'معدل التغير (المشتقة الأولى)', leftVal: 'ثابت عند جميع النقاط: f\'(x) = a', rightVal: 'متغير خطياً مع x: f\'(x) = 2ax + b وينعدم عند رأس القطع' },
        { criterion: 'نقاط التقاطع مع محور السينات (الجذور)', leftVal: 'جذر واحد على الأكثر: x = -b/a', rightVal: 'جذران حقيقيان، أو جذر مضاعف، أو جذران عقديان بحسب المميز Δ = b² - 4ac' }
      ]
    },
    simulationConfig: {
      title: 'مختبر الدوال والهندسة التفاعلي: f(x) = a·x² + b·x + c',
      formulaLatex: 'f(x) = ax^2 + bx + c \\quad | \\quad \\Delta = b^2 - 4ac',
      variables: [
        { id: 'coefA', label: 'المعامل التربيعي (a - تقعر المنحني)', unit: '', min: -3, max: 3, step: 0.5, defaultValue: 1 },
        { id: 'coefB', label: 'المعامل الخطي (b - إزاحة الرأس)', unit: '', min: -6, max: 6, step: 1, defaultValue: 0 },
        { id: 'coefC', label: 'الحد الثابت (c - التقاطع الصادي)', unit: '', min: -5, max: 5, step: 1, defaultValue: -2 }
      ],
      inquiryQuestion: {
        question: 'عندما نغيّر قيمة المعامل (a) من قيمة موجبة (a > 0) إلى قيمة سالبة (a < 0) في الدالة f(x) = ax² + bx + c، ماذا يحدث للمنحني؟',
        targetHint: 'حرّك مؤشر المعامل (a) من +1 إلى -1 في المختبر أعلاه وراقب اتجاه فتحة القطع المكافئ ونوع النهاية.',
        options: [
          { text: 'ينعكس اتجاه فتحة القطع المكافئ نحو الأسفل وتتحول نقطة الرأس من نهاية صغرى إلى نهاية عظمى', isCorrect: true, explanation: 'صحيح! إشارة المعامل a تتحكم في تقعر المنحني؛ فإذا كانت سالبة تكون المشتقة الثانية سالبة ويكون للقطع نهاية عظمى.' },
          { text: 'يتحول المنحني إلى خط مستقيم موازٍ لمحور الصادات', isCorrect: false, explanation: 'يتحول إلى خط مستقيم فقط عندما ينعدم المعامل التربيعي (a = 0).' },
          { text: 'لا يتغير شكل المنحني بل ينسحب أفقياً فقط', isCorrect: false, explanation: 'الانسحاب العمودي يتحكم به الثابت c، بينما المعامل a يغير اتجاه التقعر واتساع الفتحة.' }
        ]
      }
    }
  },
  eng_language_interactive_studio: {
    id: 'eng_language_interactive_studio',
    titleAr: 'مختبر تراكيب اللغة الإنجليزية والمفردات التفاعلي ثلاثي الأبعاد',
    titleEn: 'Interactive 3D English Grammar & Vocabulary Studio',
    domain: 'general',
    keywords: [
      'إنكليزية',
      'انجليزي',
      'english',
      'grammar',
      'vocabulary',
      'like',
      'likes',
      'have',
      'has',
      'food',
      'sentence',
      'pronoun',
      'verb',
      'pizza',
      'soup',
      'sandwich',
      'tea',
      'milk',
      'water'
    ],
    defaultSubModel: 'sentence_like_have',
    subModels: [
      { id: 'sentence_like_have', label: 'تراكيب التفضيل والملكية (Like / Likes & Have / Has)', labelAr: 'تراكيب التفضيل والملكية (Like / Likes & Have / Has)', labelEn: 'Like/Likes & Have/Has Architecture' },
      { id: 'vocab_food_studio', label: 'مجسمات مفردات الأطعمة والمشروبات الناطقة', labelAr: 'مجسمات مفردات الأطعمة والمشروبات الناطقة', labelEn: 'Interactive Food & Drinks 3D Models' }
    ],
    parts: [
      {
        id: 'pronoun_group_1',
        nameAr: 'ضمائر الجمع والمتكلم (I / You / We / They)',
        nameEn: 'Pronouns: I / You / We / They',
        layer: 'outer',
        color: '#4f46e5',
        emissive: '#312e81',
        structure: 'ضمائر الفاعل للمتكلم والمخاطب والجمع (I, You, We, They) التي تأتي في بداية الجملة الإنجليزية وتأخذ الفعل المضارع المجرد بدون (-s).',
        functionAr: 'يأتي بعدها الفعل (like) للتعبير عن التفضيل أو (have) للتعبير عن الملكية وتناول الطعام: I like pizza / They have soup.',
        quizPromptAr: 'حدد الكتلة التي تمثل ضمائر الفاعل (I / You / We / They) التي تأخذ الفعل المجرد (like / have) بدون (-s).',
        role: 'الفاعل (Subject Pronoun) الذي يأخذ الفعل المضارع المجرد بدون إضافة (-s)',
        mechanism: 'يأتي بعدها الفعل (like) للتعبير عن التفضيل أو (have) للتعبير عن الملكية وتناول الطعام: I like pizza / They have soup.',
        clinicalOrApplied: 'مثال تطبيقي: I like milk and sandwiches. We have water and tea.',
        pos: [-2.1, 0.9, 0.4],
        explodeVec: [-3.2, 1.4, 0.8]
      },
      {
        id: 'pronoun_group_2',
        nameAr: 'ضمائر المفرد الغائب (He / She / It)',
        nameEn: 'Singular Pronouns: He / She / It',
        layer: 'outer',
        color: '#7c3aed',
        emissive: '#4c1d95',
        structure: 'ضمائر الفاعل المفرد الغائب (He, She, It) أو الأسماء المفردة (مثل Kareem, Salma) التي تتطلب إضافة (-s) للفعل المضارع.',
        functionAr: 'يتحول الفعل (like) معها إلى (likes) ويتحول الفعل (have) إلى (has) حصراً: He likes fish / She has tea.',
        quizPromptAr: 'حدد الكتلة التي تمثل ضمائر المفرد الغائب (He / She / It) التي تتطلب الفعل بصيغة (likes / has).',
        role: 'الفاعل المفرد الغائب (Third-Person Singular) الذي يتطلب إضافة (-s) للفعل المضارع',
        mechanism: 'يتحول الفعل (like) إلى (likes) ويتحول الفعل (have) إلى (has) حصراً مع هذه الضمائر: He likes fish / She has tea.',
        clinicalOrApplied: 'خطأ شائع يجب تجنبه: لا نقول He like أو She have، بل دائماً He likes / She has.',
        pos: [-2.1, -0.9, 0.4],
        explodeVec: [-3.2, -1.4, 0.8]
      },
      {
        id: 'verb_like_likes',
        nameAr: 'فعل التفضيل والمحبة (like / likes)',
        nameEn: 'Preference Verb: like / likes',
        layer: 'middle',
        color: '#10b981',
        emissive: '#064e3b',
        structure: 'فعل مضارع رئيسي يعمل كجسر نحوي في مركز الجملة الإنجليزية: Subject + (like / likes) + Object.',
        functionAr: 'يربط الفاعل بالشيء أو الطعام المفضل لديه: I like bananas (بدون s) مقابل Salma likes bananas (بإضافة s).',
        quizPromptAr: 'حدد الجسر النحوي الأخضر الذي يمثل فعل التفضيل والمحبة (like / likes) في وسط الجملة.',
        role: 'فعل رئيسي يربط الفاعل بالشيء أو الطعام المفضل لديه في زمن المضارع البسيط',
        mechanism: 'يعمل كجسر نحوي في مركز الجملة الإنجليزية: Subject + (like / likes) + Object.',
        clinicalOrApplied: 'مثال مقارن: I like bananas (بدون s) مقابل Salma likes bananas (بإضافة s).',
        pos: [0.0, 0.85, 0.0],
        explodeVec: [0.0, 1.5, 1.2]
      },
      {
        id: 'verb_have_has',
        nameAr: 'فعل الملكية والتناول (have / has)',
        nameEn: 'Possession Verb: have / has',
        layer: 'middle',
        color: '#f59e0b',
        emissive: '#78350f',
        structure: 'فعل مضارع أساسي يتصرف إلى (have) مع (I, You, We, They) وإلى (has) مع (He, She, It).',
        functionAr: 'يُستخدم للتعبير عما يمتلكه الشخص أو يتناوله في وجبته: I have a cheese sandwich / Kareem has hot soup.',
        quizPromptAr: 'حدد الجسر البرتقالي الذي يمثل فعل الملكية والتناول (have / has).',
        role: 'فعل أساسي للتعبير عما يمتلكه الشخص أو يتناوله في وجبته',
        mechanism: 'يُستخدم (have) مع (I, You, We, They) بينما يتحول جذرياً إلى (has) مع (He, She, It).',
        clinicalOrApplied: 'مثال تطبيقي: I have a cheese sandwich / Kareem has hot soup.',
        pos: [0.0, -0.85, 0.0],
        explodeVec: [0.0, -1.5, 1.2]
      },
      {
        id: 'vocab_foods',
        nameAr: 'مفردات الأطعمة (Pizza, Soup, Sandwich, Fish)',
        nameEn: 'Food Items: Pizza, Soup, Sandwich, Fish',
        layer: 'inner',
        color: '#ef4444',
        emissive: '#7f1d1d',
        structure: 'أسماء الأطعمة الرئيسية التي تقع في موقع المفعول به (Object Nouns) بعد الفعل: pizza (بيتزا)، soup (حساء)، sandwich (شطيرة)، fish (سمك).',
        functionAr: 'تكمل معنى الجملة وتحدد نوع الطعام المفضل أو المتناول في الوجبة.',
        quizPromptAr: 'حدد مجسم طبق الأطعمة (Pizza, Soup, Sandwich) الذي يمثل المفعول به في الجملة.',
        role: 'المفعول به (Object Nouns) الذي يكمل معنى الجملة ويحدد نوع الطعام',
        mechanism: 'تأتي في نهاية الجملة بعد الفعل: pizza (بيتزا)، soup (حساء)، sandwich (شطيرة)، fish (سمك).',
        clinicalOrApplied: 'تدريب النطق الصوتي: اضغط على زر النطق للاستماع إلى اللفظ الصحيح لكل مفردة.',
        pos: [2.1, 0.85, 0.3],
        explodeVec: [3.2, 1.3, 0.7]
      },
      {
        id: 'vocab_drinks',
        nameAr: 'مفردات المشروبات والفواكه (Milk, Tea, Water, Bananas)',
        nameEn: 'Drinks & Fruits: Milk, Tea, Water, Bananas',
        layer: 'inner',
        color: '#06b6d4',
        emissive: '#164e63',
        structure: 'أسماء المشروبات والفواكه (Countable & Uncountable Nouns) مثل: milk (حليب)، tea (شاي)، water (ماء)، apples (تفاح)، bananas (موز).',
        functionAr: 'الأسماء غير المعدودة (milk, tea, water) تُعامل معاملة المفرد ولا تسبقها أداة التنكير a/an.',
        quizPromptAr: 'حدد مجسم المشروبات والفواكه (Milk, Tea, Water, Apple) في الجهة اليمنى السفلية.',
        role: 'أسماء غير معدودة ومعدودة (Countable & Uncountable Nouns) تستخدم مع أفعال الطعام',
        mechanism: 'الأسماء غير المعدودة مثل (milk, tea, water) تعامل معاملة المفرد ولا تأخذ أداة التنكير a/an.',
        clinicalOrApplied: 'مثال: She likes milk and water / They have apples and bananas.',
        pos: [2.1, -0.85, 0.3],
        explodeVec: [3.2, -1.3, 0.7]
      }
    ],
    comparisonData: {
      leftTitle: 'تراكيب الجمع والمتكلم (I / You / We / They)',
      rightTitle: 'تراكيب المفرد الغائب (He / She / It)',
      rows: [
        { criterion: 'تصريف فعل التفضيل (Like)', leftVal: 'يبقى مجرداً بدون إضافة: I like / They like', rightVal: 'تُضاف له (-s) الشخص الثالث: He likes / She likes' },
        { criterion: 'تصريف فعل الملكية (Have)', leftVal: 'يُستخدم بصيغة الأصل: I have / We have', rightVal: 'يتحول إلى صيغة المفرد الغائب: He has / She has' },
        { criterion: 'مثال تطبيقي مع مفردات الطعام', leftVal: 'I like pizza and I have milk.', rightVal: 'He likes soup and she has tea.' }
      ]
    },
    simulationConfig: {
      title: 'مختبر بناء الجمل الإنجليزية ومطابقة الفاعل مع الفعل',
      formulaLatex: '\\text{Subject} + \\begin{cases} \\text{like / have} & (I, You, We, They) \\\\ \\text{likes / has} & (He, She, It) \\end{cases} + \\text{Food Object}',
      variables: [
        { id: 'subjectType', label: 'نوع الفاعل (1 = I/We/They، 2 = He/She/It)', unit: 'فئة', min: 1, max: 2, step: 1, defaultValue: 2 },
        { id: 'verbComplexity', label: 'مستوى تنوع المفردات في الجملة', unit: 'كلمات', min: 1, max: 5, step: 1, defaultValue: 3 },
        { id: 'speechRate', label: 'سرعة النطق الصوتي التعليمي', unit: 'x', min: 0.6, max: 1.4, step: 0.2, defaultValue: 1.0 }
      ],
      inquiryQuestion: {
        question: 'أي من الجمل الإنجليزية التالية صحيحة قواعدياً عند التحدث عن المفرد الغائب (He / She)؟',
        targetHint: 'تذكر أن ضمائر المفرد الغائب (He, She, It) تتطلب إضافة (-s) للفعل المضارع فتصبح likes و has.',
        options: [
          { text: 'He likes pizza and she has milk.', isCorrect: true, explanation: 'أحسنت! مع الضمير He نستخدم likes ومع الضمير She نستخدم has.' },
          { text: 'He like pizza and she have milk.', isCorrect: false, explanation: 'خطأ قواعدي: الفاعل المفرد الغائب He/She لا يأخذ like أو have المجردة.' },
          { text: 'I likes soup and they has water.', isCorrect: false, explanation: 'خطأ قواعدي: الضمائر I و They تأخذ الفعل المجرد (like / have) بدون s.' }
        ]
      }
    }
  },
  ar_grammar_syntax_studio: {
    id: 'ar_grammar_syntax_studio',
    titleAr: 'مختبر تراكيب اللغة العربية والنحو التفاعلي ثلاثي الأبعاد',
    titleEn: 'Interactive 3D Arabic Grammar & Syntax Studio',
    domain: 'general',
    keywords: ['عربية', 'نحو', 'قواعد', 'إعراب', 'مبتدأ', 'خبر', 'فعل', 'فاعل', 'جملة', 'اسمية', 'فعلية', 'بلاغة'],
    defaultSubModel: 'arabic_sentence_core',
    subModels: [
      { id: 'arabic_sentence_core', label: 'أركان الجملة الاسمية والفعلية وعلامات الإعراب', labelAr: 'أركان الجملة الاسمية والفعلية وعلامات الإعراب', labelEn: 'Nominal & Verbal Sentence Structure' },
      { id: 'arabic_parsing_tree', label: 'شجرة التحليل النحوي والتوابع والمكملات', labelAr: 'شجرة التحليل النحوي والتوابع والمكملات', labelEn: 'Syntactic Parsing Tree' }
    ],
    parts: [
      {
        id: 'ar_pillar_1',
        nameAr: 'المسند إليه (المبتدأ / الفاعل المرفوع)',
        nameEn: 'Subject / Topic Pillar (Marfu\')',
        layer: 'inner',
        color: '#059669',
        emissive: '#064e3b',
        structure: 'الركن الأساسي الأول الذي تُسند إليه الأحكام في الجملة الاسمية (المبتدأ) أو الأفعال في الجملة الفعلية (الفاعل).',
        functionAr: 'يكون مرفوعاً دائماً (بالضمة في المفرد وجمع التكسير، وبالألف في المثنى، وبالواو في جمع المذكر السالم).',
        quizPromptAr: 'حدد العمود الأخضر الذي يمثل ركن المسند إليه المرفوع (المبتدأ أو الفاعل).',
        role: 'الركن الأساسي الأول الذي تُسند إليه الأحكام أو الأفعال في الجملة العربية',
        mechanism: 'يكون مرفوعاً دائماً (بالضمة في المفرد وجمع التكسير، وبالألف في المثنى، وبالواو في جمع المذكر السالم).',
        clinicalOrApplied: 'مثال: «العلمُ نورٌ» (مبتدأ مرفوع) / «كتبَ الطالبُ الدرسَ» (فاعل مرفوع).',
        pos: [-1.8, 0.5, 0.2],
        explodeVec: [-2.8, 0.9, 0.6]
      },
      {
        id: 'ar_pillar_2',
        nameAr: 'المسند (الخبر / الفعل التام)',
        nameEn: 'Predicate / Verb Pillar',
        layer: 'middle',
        color: '#d97706',
        emissive: '#78350f',
        structure: 'الركن الأساسي الثاني الذي يتمم المعنى مع المبتدأ (الخبر) أو يدل على الحدث المقترن بزمن (الفعل).',
        functionAr: 'يطابق الخبرُ المبتدأَ في التذكير والتأنيث والإفراد والتثنية والجمع، وقد يأتي مفرداً أو جملة أو شبه جملة.',
        quizPromptAr: 'حدد العمود الذهبي الذي يمثل ركن المسند (الخبر أو الفعل التام).',
        role: 'الركن الذي يتمم المعنى مع المبتدأ في الجملة الاسمية أو يدل على الحدث والزمن في الجملة الفعلية',
        mechanism: 'يطابق الخبرُ المبتدأَ في التذكير والتأنيث والإفراد والتثنية والجمع.',
        clinicalOrApplied: 'قد يأتي الخبر مفرداً، أو جملة (اسمية/فعلية)، أو شبه جملة (جار ومجرور أو ظرف).',
        pos: [0.0, 0.5, 0.2],
        explodeVec: [0.0, 1.4, 1.0]
      },
      {
        id: 'ar_complements',
        nameAr: 'المكملات المنصوبة والمجرورة (المفاعيل والحال والمضاف إليه)',
        nameEn: 'Accusative & Genitive Complements',
        layer: 'outer',
        color: '#2563eb',
        emissive: '#1e3a8a',
        structure: 'عناصر نحوية مكملة تزيد المعنى وضوحاً وتخصيصاً (مفعول به، مفعول لأجله، حال، تمييز، جار ومجرور، مضاف إليه).',
        functionAr: 'تأخذ علامة النصب (الفتحة أو الياء أو الكسرة) في المفاعيل والحال، وعلامة الجر في المضاف إليه والاسم المجرور.',
        quizPromptAr: 'حدد المجسم الأزرق الذي يمثل المكملات المنصوبة والمجرورة في الجملة العربية.',
        role: 'عناصر تزيد المعنى وضوحاً وتخصيصاً (مفعول به، مفعول لأجله، حال، جار ومجرور)',
        mechanism: 'تأخذ علامة النصب (الفتحة/الياء/الكسر بدل الفتح) في المفاعيل، وعلامة الجر في المضاف إليه والاسم المجرور.',
        clinicalOrApplied: 'مثال: «قرأَ الطالبُ الكتابَ قراءةً متأنيةً في المكتبةِ».',
        pos: [1.8, -0.3, 0.2],
        explodeVec: [2.8, -0.8, 0.6]
      }
    ],
    comparisonData: {
      leftTitle: 'الجملة الاسمية (تبدأ باسم صريح أو مؤول)',
      rightTitle: 'الجملة الفعلية (تبدأ بفعل ماضٍ أو مضارع أو أمر)',
      rows: [
        { criterion: 'الركنان الأساسيان', leftVal: 'المبتدأ (محكوم عليه) + الخبر (محكوم به)', rightVal: 'الفعل (الحدث والزمن) + الفاعل أو نائب الفاعل' },
        { criterion: 'الدلالة البلاغية والزمنية', leftVal: 'تدل في الأصل على الثبوت والاستقرار والدوام', rightVal: 'تدل على التجدد والحدوث المرتبط بزمن معين' },
        { criterion: 'أثر النواسخ والعوامل', leftVal: 'تدخل عليها كان وأخواتها أو إنّ وأخواتها فتغير حكم الركنين', rightVal: 'تدخل على المضارع أدوات النصب والجزم فتغير علامة آخره' }
      ]
    },
    simulationConfig: {
      title: 'مختبر الإعراب وبناء الجملة العربية التفاعلي',
      formulaLatex: '\\text{الجملة العربية} = \\text{مسند} + \\text{مسند إليه} + \\text{مكملات إعرابية}',
      variables: [
        { id: 'numberForm', label: 'العدد النحوي (1 = مفرد، 2 = مثنى، 3 = جمع)', unit: 'صيغة', min: 1, max: 3, step: 1, defaultValue: 1 },
        { id: 'governingFactor', label: 'دخول النواسخ (0 = جملة مجردة، 1 = كان، 2 = إنّ)', unit: 'عامل', min: 0, max: 2, step: 1, defaultValue: 0 }
      ],
      inquiryQuestion: {
        question: 'عند دخول حرف مشبه بالفعل (إنّ) على الجملة الاسمية «المعلمون مخلصون»، كيف يصبح تركيب الجملة؟',
        targetHint: 'إنّ تنصب المبتدأ ويسمى اسمها (وعلامة نصب جمع المذكر السالم الياء) وترفع الخبر ويسمى خبرها.',
        options: [
          { text: 'إنّ المعلمينَ مخلصونَ', isCorrect: true, explanation: 'إجابة صحيحة! المعلمينَ اسم إنّ منصوب بالياء، ومخلصونَ خبر إنّ مرفوع بالواو.' },
          { text: 'إنّ المعلمونَ مخلصينَ', isCorrect: false, explanation: 'هذا عمل (كان وأخواتها) التي ترفع الأول وتنصب الثاني، أما (إنّ) فتنصب الأول وترفع الثاني.' },
          { text: 'إنّ المعلمانِ مخلصانِ', isCorrect: false, explanation: 'جمع المذكر السالم يُنصب بالياء ويُرفع بالواو.' }
        ]
      }
    }
  }
};

/**
 * Strictly matches a lesson's subject, title, and content to the most relevant Scientific Asset.
 * Uses the Phase 4 Semantic Concept Matcher (`selectSmartVisualAssetForLesson`).
 */
import {
  selectSmartVisualAssetForLesson,
  SmartAssetSelectionResult,
  BairaqVisualAssetRecord,
  BAIRAQ_VISUAL_ASSETS_LIBRARY,
  BAIRAQ_ASSET_SOURCES_REGISTRY,
  getAllBairaqVisualAssets,
  getAllManagedBairaqAssets,
  getAllBairaqAssetSources,
  registerBairaqVisualAsset,
  updateBairaqVisualAsset,
  deleteBairaqVisualAsset,
  approveAndVerifyBairaqAsset,
  setBairaqAssetApprovalStatus,
  resetBairaqAssetLibraryToDefaults,
  getBairaqAiSelectionLogs,
  recordBairaqAiAssetSelection,
  reviewBairaqAiSelectionItem,
  BairaqAiAssetSelectionLogItem,
  BairaqVisualIdentityProfile,
  BAIRAQ_VISUAL_IDENTITY_PROFILES,
  resolveVisualIdentityForLesson,
  extractCleanEducationalText
} from './bairaqVisualAssetsLibrary';

export {
  selectSmartVisualAssetForLesson,
  BAIRAQ_VISUAL_ASSETS_LIBRARY,
  BAIRAQ_ASSET_SOURCES_REGISTRY,
  getAllBairaqVisualAssets,
  getAllManagedBairaqAssets,
  getAllBairaqAssetSources,
  registerBairaqVisualAsset,
  updateBairaqVisualAsset,
  deleteBairaqVisualAsset,
  approveAndVerifyBairaqAsset,
  setBairaqAssetApprovalStatus,
  resetBairaqAssetLibraryToDefaults,
  getBairaqAiSelectionLogs,
  recordBairaqAiAssetSelection,
  reviewBairaqAiSelectionItem,
  BAIRAQ_VISUAL_IDENTITY_PROFILES,
  resolveVisualIdentityForLesson,
  extractCleanEducationalText
};
export type {
  SmartAssetSelectionResult,
  BairaqVisualAssetRecord,
  BairaqVisualIdentityProfile,
  BairaqAiAssetSelectionLogItem
};

export function matchScientificAsset(
  subject = '',
  title = '',
  contentText = '',
  preferredAssetId?: string
): ScientificAssetSpec {
  const safeSubject = extractCleanEducationalText(String(subject || ''));
  const safeTitle = extractCleanEducationalText(String(title || ''));
  const safeContent = extractCleanEducationalText(String(contentText || '')).slice(0, 3500);

  // 1. Check if preferredAssetId directly matches a catalog spec or Bairaq library record
  if (preferredAssetId) {
    if (SCIENTIFIC_ASSET_CATALOG[preferredAssetId]) {
      return SCIENTIFIC_ASSET_CATALOG[preferredAssetId];
    }
    const libRecord = getAllBairaqVisualAssets().find((a) => a.id === preferredAssetId);
    if (libRecord?.engineSpecId && SCIENTIFIC_ASSET_CATALOG[libRecord.engineSpecId]) {
      return SCIENTIFIC_ASSET_CATALOG[libRecord.engineSpecId];
    }
  }

  // 2. Semantic match via Phase 4 engine
  const smartSelection = selectSmartVisualAssetForLesson(safeSubject, safeTitle, safeContent, preferredAssetId);
  if (
    smartSelection.matchStatus === 'verified_asset_matched' &&
    smartSelection.selectedAsset?.engineSpecId &&
    SCIENTIFIC_ASSET_CATALOG[smartSelection.selectedAsset.engineSpecId]
  ) {
    return SCIENTIFIC_ASSET_CATALOG[smartSelection.selectedAsset.engineSpecId];
  }

  // 3. Secondary check for explicit keywords
  const combined = `${safeSubject} ${safeTitle} ${safeContent}`.toLowerCase();

  if (
    combined.includes('إنكليز') ||
    combined.includes('انجليز') ||
    combined.includes('إنجليز') ||
    combined.includes('english') ||
    combined.includes('i like') ||
    combined.includes('he likes') ||
    combined.includes('she likes') ||
    combined.includes('food') ||
    combined.includes('pizza') ||
    combined.includes('sandwich') ||
    combined.includes('grammar') ||
    combined.includes('vocabulary') ||
    combined.includes('lesson ')
  ) {
    return SCIENTIFIC_ASSET_CATALOG.eng_language_interactive_studio;
  }

  if (
    combined.includes('لغة عربية') ||
    combined.includes('اللغة العربية') ||
    combined.includes('قواعد اللغة') ||
    combined.includes('مبتدأ') ||
    combined.includes('إعراب') ||
    combined.includes('نحو') ||
    combined.includes('جملة اسمية') ||
    combined.includes('جملة فعلية')
  ) {
    return SCIENTIFIC_ASSET_CATALOG.ar_grammar_syntax_studio;
  }

  if (
    combined.includes('قلب') ||
    combined.includes('دورة دموية') ||
    combined.includes('شريان') ||
    combined.includes('بطين') ||
    combined.includes('أذين') ||
    combined.includes('heart')
  ) {
    return SCIENTIFIC_ASSET_CATALOG.bio_heart_circulation;
  }

  if (
    combined.includes('خلية') ||
    combined.includes('خلايا') ||
    combined.includes('نواة') ||
    combined.includes('سايتوبلازم') ||
    combined.includes('سيتوبلازم') ||
    combined.includes('ميتوكوندريا') ||
    combined.includes('بدائية') ||
    combined.includes('حقيقية') ||
    combined.includes('غشاء') ||
    combined.includes('بكتيريا') ||
    combined.includes('cell')
  ) {
    return SCIENTIFIC_ASSET_CATALOG.bio_cell_structure;
  }

  if (
    combined.includes('ذرة') ||
    combined.includes('جزيء') ||
    combined.includes('رابطة') ||
    combined.includes('تفاعل') ||
    combined.includes('إلكترون') ||
    combined.includes('أيون') ||
    combined.includes('محلول') ||
    combined.includes('اتزان') ||
    combined.includes('molecule') ||
    combined.includes('atom')
  ) {
    return SCIENTIFIC_ASSET_CATALOG.chem_molecule_atom;
  }

  if (
    combined.includes('قوة') ||
    combined.includes('حركة') ||
    combined.includes('سرعة') ||
    combined.includes('نيوتن') ||
    combined.includes('طاقة') ||
    combined.includes('مقذوف') ||
    combined.includes('مغناطيس') ||
    combined.includes('حث') ||
    combined.includes('فراداي')
  ) {
    return SCIENTIFIC_ASSET_CATALOG.phys_motion_forces_lab;
  }

  if (
    combined.includes('معادلة') ||
    combined.includes('دالة') ||
    combined.includes('هندسة') ||
    combined.includes('مشتقة') ||
    combined.includes('تكامل') ||
    combined.includes('مثلث') ||
    combined.includes('مكعب') ||
    combined.includes('حجم') ||
    combined.includes('مساحة')
  ) {
    return SCIENTIFIC_ASSET_CATALOG.math_functions_geometry_lab;
  }

  // Domain-aligned base template for simulation & comparison structure
  if (safeSubject.includes('إنكليز') || safeSubject.includes('انجليز') || safeSubject.toLowerCase().includes('english')) {
    return SCIENTIFIC_ASSET_CATALOG.eng_language_interactive_studio;
  }
  if (safeSubject.includes('عربي') || safeSubject.includes('نحو')) {
    return SCIENTIFIC_ASSET_CATALOG.ar_grammar_syntax_studio;
  }
  if (safeSubject.includes('أحياء') || safeSubject.includes('علوم')) return SCIENTIFIC_ASSET_CATALOG.bio_cell_structure;
  if (safeSubject.includes('كيمياء')) return SCIENTIFIC_ASSET_CATALOG.chem_molecule_atom;
  if (safeSubject.includes('فيزياء')) return SCIENTIFIC_ASSET_CATALOG.phys_motion_forces_lab;
  return SCIENTIFIC_ASSET_CATALOG.math_functions_geometry_lab;
}

/**
 * Builds the Multi-Stage Pedagogical Blueprint for Teacher Inspection & AI Generation
 * Incorporates Phase 3, Phase 4, Phase 5 & Phase 6 Bairaq Visual Assets Library semantic matching,
 * provenance metadata, and Unified Visual Identity Profile.
 */
export function buildPedagogicalBlueprint(
  paramsOrTitle:
    | {
        subject?: string;
        grade?: string;
        unit?: string;
        lessonTitle?: string;
        sourceText?: string;
        attachmentCount?: number;
        preferredAssetId?: string;
      }
    | string,
  argSubject = 'علم الأحياء',
  argGrade = 'السادس الإعدادي',
  argSourceText = ''
): PedagogicalBlueprint & {
  domain: string;
  domainLabel: string;
  matchedAsset: ScientificAssetSpec;
  smartAssetSelection: SmartAssetSelectionResult;
  visualIdentityProfile: BairaqVisualIdentityProfile;
  extractedConcepts: string[];
  scientificTerms: { termAr: string; termEn: string; definition: string }[];
  sourceWarnings: string[];
} {
  const params =
    typeof paramsOrTitle === 'string'
      ? {
          lessonTitle: paramsOrTitle,
          subject: argSubject,
          grade: argGrade,
          unit: 'الوحدة الأولى',
          sourceText: argSourceText,
          attachmentCount: argSourceText ? 1 : 0,
          preferredAssetId: undefined
        }
      : paramsOrTitle || {};

  const subject = String(params.subject || 'علم الأحياء');
  const grade = String(params.grade || 'السادس الإعدادي');
  const unit = String(params.unit || 'الوحدة الأولى');
  const lessonTitle = String(params.lessonTitle || '');
  const sourceText = String(params.sourceText || '');
  const attachmentCount = Number(params.attachmentCount || 0);
  const preferredAssetId = params.preferredAssetId;

  const combined = `${subject} ${lessonTitle} ${sourceText}`.toLowerCase();

  let detectedDomain: PedagogicalBlueprint['detectedDomain'] = 'biology';
  if (combined.includes('كيمياء') || combined.includes('ذرة') || combined.includes('جزيء') || combined.includes('رابطة')) {
    detectedDomain = 'chemistry';
  } else if (combined.includes('فيزياء') || combined.includes('قوة') || combined.includes('حركة') || combined.includes('كهرباء') || combined.includes('مغناطيس') || combined.includes('عدسة') || combined.includes('ضوء')) {
    detectedDomain = 'physics';
  } else if (combined.includes('رياضيات') || combined.includes('معادلة') || combined.includes('دالة') || combined.includes('هندسة')) {
    detectedDomain = 'math';
  } else if (combined.includes('إنكليز') || combined.includes('انجليز') || combined.includes('english') || combined.includes('have') || combined.includes('has')) {
    detectedDomain = 'english';
  } else if (combined.includes('عربي') || combined.includes('إعراب') || combined.includes('نحو') || combined.includes('فاعل')) {
    detectedDomain = 'arabic';
  } else if (combined.includes('تاريخ') || combined.includes('جغرافيا') || combined.includes('إسلام') || combined.includes('اجتماعيات')) {
    detectedDomain = 'humanities';
  }

  const domainLabels: Record<PedagogicalBlueprint['detectedDomain'], string> = {
    biology: 'علم الأحياء والتشريح الخلوي',
    chemistry: 'الكيمياء والبنية الجزيئية والذرية',
    physics: 'الفيزياء والميكانيك والمختبر الحركي',
    math: 'الرياضيات والهندسة الفراغية والدوال',
    english: 'اللغة الإنكليزية والتراكيب التفاعلية',
    arabic: 'اللغة العربية وقواعد النحو والبلاغة',
    humanities: 'العلوم الإنسانية والتاريخ والجغرافيا'
  };

  // Phase 4 & Phase 6: Semantic Asset Search + Unified Visual Identity Resolution
  const smartAssetSelection = selectSmartVisualAssetForLesson(
    subject,
    lessonTitle,
    sourceText,
    preferredAssetId
  );

  const asset = matchScientificAsset(subject, lessonTitle, sourceText, preferredAssetId);
  const isVerifiedMatch = smartAssetSelection.matchStatus === 'verified_asset_matched';
  const visualIdentityProfile = smartAssetSelection.visualIdentityProfile;

  const warnings: string[] = [];
  if (smartAssetSelection.teacherNoticeAr) {
    warnings.push(smartAssetSelection.teacherNoticeAr);
  }
  if (attachmentCount === 0 && (!sourceText || sourceText.trim().length < 40)) {
    warnings.push('لم يتم إرفاق صورة أو نص تفصيلي من صفحة الكتاب؛ تم بناء المخطط التربوي اعتماداً على عنوان الدرس والمنهج المعتمد، ويُنصح بمراجعة الأمثلة قبل النشر.');
  }

  const cleanTitle = (lessonTitle || `درس تفاعلي في ${subject}`).trim();

  const extractedTerms = isVerifiedMatch
    ? asset.parts.slice(0, 5).map((p) => ({
        termAr: p.nameAr,
        termEn: p.nameEn,
        definition: `${p.structure} — الوظيفة: ${p.functionAr}`
      }))
    : smartAssetSelection.synthesizedCustomVisual.interactiveNodes.map((n) => ({
        termAr: n.labelAr,
        termEn: n.roleAr,
        definition: n.detailAr
      }));

  const modalityJustification = isVerifiedMatch
    ? `${smartAssetSelection.extractedVisualConcepts[0]?.modalityReasonAr || ''} (تمت مطابقة الأصل الموثق «${smartAssetSelection.selectedAsset?.nameAr}» من مكتبة بيرق وتطبيق نظام الهوية البصرية «${visualIdentityProfile.profileNameAr}»).`
    : `نظراً لعدم توفر مجسم ثلاثي الأبعاد متخصص لموضوع «${cleanTitle}» في المستودع الموثوق، تجنّب المحرك إقحام مجسم عام أو عشوائي، وقام بإنشاء رسم علمي متجهي (SVG) عالي الدقة قابل للتكبير والفحص وفق الهوية البصرية «${visualIdentityProfile.profileNameAr}».`;

  const resolvedAssetTitle = isVerifiedMatch
    ? smartAssetSelection.selectedAsset?.nameAr || asset.titleAr
    : smartAssetSelection.synthesizedCustomVisual.titleAr;

  // Phase 8: Record AI Asset Selection Decision in Review Queue
  if (cleanTitle) {
    recordBairaqAiAssetSelection({
      lessonTitle: cleanTitle,
      subject,
      grade,
      selectedAssetId: isVerifiedMatch ? (smartAssetSelection.selectedAsset?.id || asset.id) : null,
      selectedAssetNameAr: resolvedAssetTitle,
      matchStatus: smartAssetSelection.matchStatus,
      semanticScore: isVerifiedMatch
        ? (smartAssetSelection.alternativeAssets[0]?.semanticRelevanceScore || 92)
        : 25,
      extractedConcepts: isVerifiedMatch
        ? (asset.parts || []).slice(0, 4).map((p) => p.nameAr)
        : smartAssetSelection.synthesizedCustomVisual.interactiveNodes.map((n) => n.labelAr),
      modalityReasonAr: modalityJustification
    });
  }

  return {
    lessonTitle: cleanTitle,
    subject,
    grade,
    unit,
    detectedDomain,
    domain: detectedDomain,
    domainLabel: domainLabels[detectedDomain] || subject,
    matchedAssetId: isVerifiedMatch ? asset.id : 'custom_svg_synthesized',
    matchedAssetTitle: resolvedAssetTitle,
    matchedAsset: {
      ...asset,
      titleAr: resolvedAssetTitle,
      parts: asset.parts || [],
      labParameters: asset.simulationConfig?.variables || []
    } as ScientificAssetSpec & { labParameters: NonNullable<ScientificAssetSpec['simulationConfig']>['variables'] },
    smartAssetSelection,
    visualIdentityProfile,
    modalityJustification,
    extractedConcepts: isVerifiedMatch
      ? (asset.parts || []).map((p) => p.nameAr)
      : smartAssetSelection.synthesizedCustomVisual.interactiveNodes.map((n) => n.labelAr),
    scientificTerms: extractedTerms,
    sourceWarnings: warnings,
    sourceCompleteness: {
      isComplete: warnings.length === 0,
      warnings,
      extractedTerms,
      learningObjectives: [
        `استيعاب المفاهيم الأساسية لدرس «${cleanTitle}» وتمييز عناصره البنيوية والوظيفية بدقة.`,
        `التفاعل العملي مع النموذج البصري والمختبر الافتراضي واستنتاج أثر تغيير المتغيرات.`,
        `المقارنة العلمية الدقيقة وتجاوز الأخطاء المفاهيمية الشائعة واجتياز التقييم التشخيصي.`
      ]
    },
    pagesPlan: [
      { pageNumber: 1, title: resolvedAssetTitle, pedagogicalRole: '3d_exploration', modalityLabel: isVerifiedMatch ? 'استوديو Three.js 3D / GLB موثق من مكتبة بيرق' : 'استوديو رسوم متجهية SVG تفاعلي (تكبير + فحص الأجزاء)' },
      { pageNumber: 2, title: 'الشرح العلمي متعدد المستويات (4 مستويات عمق)', pedagogicalRole: 'multi_level_concept', modalityLabel: 'تبديل فوري: نظرة عامة / شرح مبسط / تفاصيل أعمق / تطبيق' },
      { pageNumber: 3, title: `المقارنة العلمية التفاعلية: ${asset.comparisonData?.leftTitle || 'المفهوم الأول'} vs ${asset.comparisonData?.rightTitle || 'المفهوم الثاني'}`, pedagogicalRole: 'interactive_comparison', modalityLabel: 'مصفوفة مقارنة تفاعلية + تمييز أوجه الشبه والاختلاف' },
      { pageNumber: 4, title: asset.simulationConfig?.title || 'المختبر الافتراضي ومتحكم المتغيرات', pedagogicalRole: 'virtual_lab', modalityLabel: 'مختبر تفاعلي بالمؤشرات + رسم بياني حي + سؤال استقصائي' },
      { pageNumber: 5, title: 'التقييم التفاعلي وتحدي الفهم', pedagogicalRole: 'spatial_assessment', modalityLabel: 'أسئلة استنتاجية وتحديد الأجزاء مع تغذية راجعة فورية' },
      { pageNumber: 6, title: 'التشخيص الختامي الذكي وخريطة إتقان المفاهيم', pedagogicalRole: 'diagnostic_wrapup', modalityLabel: 'تقرير إتقان مفصل لكل مفهوم + توصيات المراجعة' }
    ]
  };
}

/**
 * Generates a complete, self-contained, world-class interactive HTML5 Living Book
 * when used as a resilient generator or to upgrade a lesson with full 3D, SVG schematics & simulation labs.
 */
export function generateWorldClassLivingBookHtml(params: {
  lessonTitle?: string;
  title?: string;
  subject: string;
  grade: string;
  unit?: string;
  teacherName?: string;
  sourceText?: string;
  extractedText?: string;
  preferredAssetId?: string;
}): string {
  const {
    lessonTitle,
    title,
    subject = 'علم الأحياء',
    grade = 'السادس الإعدادي',
    unit = 'الوحدة الأولى',
    teacherName = 'الأستاذ',
    sourceText,
    extractedText,
    preferredAssetId
  } = params || ({} as any);
  const resolvedTitle = lessonTitle || title || `درس تفاعلي في ${subject}`;
  const resolvedSource = sourceText || extractedText || '';

  const blueprint = buildPedagogicalBlueprint({
    subject,
    grade,
    unit,
    lessonTitle: resolvedTitle,
    sourceText: resolvedSource,
    attachmentCount: resolvedSource ? 1 : 0,
    preferredAssetId
  });

  const asset = blueprint.matchedAsset;
  const smartSel = blueprint.smartAssetSelection;
  const identity = blueprint.visualIdentityProfile;
  const isVerifiedMatch = smartSel.matchStatus === 'verified_asset_matched';
  const cleanTitle = blueprint.lessonTitle;

  const provenanceBadgeHtml = isVerifiedMatch
    ? `<div class="byq-provenance-banner verified" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 14px;border-radius:10px;background:rgba(5,150,105,0.08);border:1px solid rgba(5,150,105,0.25);margin-bottom:12px;font-size:0.78rem;">
         <span style="font-weight:700;color:var(--byq-emerald);">${smartSel.verificationBadgeLabelAr}</span>
         <span style="color:var(--byq-muted);">${smartSel.verificationBadgeDetailAr} • الهوية البصرية: ${identity.profileNameAr}</span>
       </div>`
    : `<div class="byq-provenance-banner ai-generated" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 14px;border-radius:10px;background:rgba(217,119,6,0.08);border:1px solid rgba(217,119,6,0.28);margin-bottom:12px;font-size:0.78rem;">
         <span style="font-weight:700;color:var(--byq-amber);">${smartSel.verificationBadgeLabelAr}</span>
         <span style="color:var(--byq-muted);">${smartSel.verificationBadgeDetailAr} • الهوية البصرية: ${identity.profileNameAr}</span>
       </div>`;

  const page1VisualStageHtml = `<div id="byq-3d-mount-point" data-asset-id="${isVerifiedMatch ? asset.id : 'custom_svg_synthesized'}" data-verified-origin="${smartSel.verificationOrigin}" data-identity-profile="${identity.profileId}"></div>`;

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>الكتاب الحي — ${cleanTitle}</title>
</head>
<body data-asset-id="${isVerifiedMatch ? asset.id : 'custom_svg_synthesized'}" data-subject="${subject}" data-lesson-title="${cleanTitle}" data-verification-origin="${smartSel.verificationOrigin}" data-identity-profile="${identity.profileId}">
  <header class="top">
    <h1 class="top-title">${cleanTitle}</h1>
  </header>

  <main class="book-wrap">
    <!-- Page 1: Interactive Visual Model Studio (65% Visual Stage / 35% Contextual Explanation) -->
    <section class="page active" data-page="1" data-page-layout="visual-split">
      <div class="byq-section-head">
        <div class="byq-kicker">${subject} · ${grade}</div>
        <h2>${blueprint.matchedAssetTitle}</h2>
        <p class="subtitle">استكشف النموذج التفاعلي وحدد الأجزاء للتعرف على تركيبها ووظيفتها العلمية.</p>
      </div>
      ${provenanceBadgeHtml}
      ${page1VisualStageHtml}
    </section>

    <!-- Page 2: Multi-Level Editorial Explanation -->
    <section class="page" data-page="2" data-page-layout="editorial-flow">
      <div class="byq-hero-card">
        <div class="byq-kicker">${subject} · ${grade} · إشراف: ${teacherName}</div>
        <h2 class="byq-page-title">الشرح العلمي المتدرج: ${cleanTitle}</h2>
        <p class="byq-lead-text subtitle">
          اختر مستوى العمق المناسب لدراسة المفهوم، من الفكرة العامة إلى القوانين والتفاصيل الدقيقة.
        </p>

        <div class="byq-depth-bar" role="tablist" aria-label="مستوى عمق الشرح">
          <button type="button" class="byq-depth-btn active" onclick="window.setDepthLevel(0, this)">نظرة عامة</button>
          <button type="button" class="byq-depth-btn" onclick="window.setDepthLevel(1, this)">شرح مبسط</button>
          <button type="button" class="byq-depth-btn" onclick="window.setDepthLevel(2, this)">تفاصيل أعمق</button>
          <button type="button" class="byq-depth-btn" onclick="window.setDepthLevel(3, this)">تطبيق عملي</button>
        </div>

        <div class="byq-depth-panel" id="byqDepthContent">
          <div class="byq-depth-item active" data-depth="0">
            <h3 style="margin:0 0 8px;font-size:1.05rem;color:var(--byq-ink)">الفكرة الجوهرية للدرس</h3>
            <p>${blueprint.modalityJustification}</p>
            <ul class="byq-obj-list">
              ${blueprint.sourceCompleteness.learningObjectives.map((o) => `<li>${o}</li>`).join('')}
            </ul>
          </div>
          <div class="byq-depth-item" data-depth="1">
            <h3 style="margin:0 0 8px;font-size:1.05rem;color:var(--byq-ink)">الشرح المبسط</h3>
            <p>يتكون موضوع «${cleanTitle}» من تراكيب وعلاقات متكاملة، حيث يؤدي كل عنصر وظيفة محددة تحافظ على توازن المنظومة العلمية كما يتضح في النموذج البصري.</p>
          </div>
          <div class="byq-depth-item" data-depth="2">
            <h3 style="margin:0 0 8px;font-size:1.05rem;color:var(--byq-ink)">التفاصيل العلمية والقوانين</h3>
            <p>العلاقة العلمية الحاكمة: <strong dir="ltr">${asset.simulationConfig?.formulaLatex || ''}</strong></p>
            <div class="byq-terms-grid">
              ${blueprint.scientificTerms
                .slice(0, 4)
                .map(
                  (t) => `
                <div class="byq-term-card">
                  <strong style="color:var(--byq-ink)">${t.termAr} <small dir="ltr" style="color:var(--byq-muted)">(${t.termEn})</small></strong>
                  <span style="font-size:0.85rem;color:var(--byq-ink-secondary)">${t.definition}</span>
                </div>`
                )
                .join('')}
            </div>
          </div>
          <div class="byq-depth-item" data-depth="3">
            <h3 style="margin:0 0 8px;font-size:1.05rem;color:var(--byq-ink)">التطبيق العملي والاستقصاء</h3>
            <p>${asset.simulationConfig?.inquiryQuestion.question || 'انتقل إلى صفحة المختبر التفاعلي لتجربة المتغيرات بنفسك وملاحظة النتيجة الفورية.'}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Page 3: Interactive Scientific Comparison -->
    <section class="page" data-page="3" data-page-layout="comparison-stage">
      <div class="byq-section-head">
        <div class="byq-kicker">تحليل ومقارنة</div>
        <h2>المقارنة العلمية التفاعلية</h2>
        <p class="subtitle">قارن بين «${asset.comparisonData?.leftTitle}» و«${asset.comparisonData?.rightTitle}» وميّز أوجه الشبه والاختلاف.</p>
      </div>
      <div id="byq-comparison-mount-point" data-asset-id="${asset.id}"></div>
    </section>

    <!-- Page 4: Virtual Lab & Live Graph Simulation (62% Lab Stage / 38% Controls & Inquiry) -->
    <section class="page" data-page="4" data-page-layout="lab-split">
      <div class="byq-section-head">
        <div class="byq-kicker">تجريب ومحاكاة</div>
        <h2>${asset.simulationConfig?.title || 'المختبر الافتراضي التفاعلي'}</h2>
        <p class="subtitle">غيّر المتغيرات بالمؤشرات التفاعلية وراقب أثرها اللحظي على القياسات والمنحنى البياني.</p>
      </div>
      <div id="byq-lab-mount-point" data-asset-id="${asset.id}"></div>
    </section>

    <!-- Page 5: Interactive Assessment -->
    <section class="page" data-page="5" data-page-layout="assessment-stage">
      <div class="byq-section-head">
        <div class="byq-kicker">تحقق من الفهم</div>
        <h2>التقييم التفاعلي</h2>
        <p class="subtitle">اختبر فهمك للمفاهيم العلمية الأساسية في الدرس.</p>
      </div>
      <div id="byq-assessment-mount-point" data-asset-id="${asset.id}"></div>
    </section>

    <!-- Page 6: Smart Diagnostic Mastery Wrap-Up -->
    <section class="page" data-page="6" data-page-layout="editorial-flow">
      <div class="byq-section-head">
        <div class="byq-kicker">خلاصة الإتقان</div>
        <h2>ملخص الإتقان والمراجعة</h2>
        <p class="subtitle">تقييم شامل لمستوى تفاعلك وإتقانك لأقسام الدرس.</p>
      </div>
      <div id="byq-diagnostic-mount-point" data-asset-id="${asset.id}"></div>
    </section>
  </main>

  <nav class="nav"></nav>
</body>
</html>`;
}

