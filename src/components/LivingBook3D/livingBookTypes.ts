/**
 * Core Type Definitions for The Living Book (الكتاب الحي 🌌)
 * Aligned with the Iraqi Ministry of Education Curricula Framework
 */

export type LivingBookSubject = 
  | 'اللغة العربية'
  | 'الرياضيات'
  | 'الفيزياء'
  | 'الكيمياء'
  | 'علم الأحياء'
  | 'التاريخ والجغرافيا'
  | 'التربية الإسلامية'
  | 'الفلسفة والمنطق'
  | 'اللغة الإنكليزية'
  | 'علوم الحاسوب';

export type LivingBookGrade = 
  | 'الأول متوسط'
  | 'الثاني متوسط'
  | 'الثالث متوسط'
  | 'الرابع الإعدادي'
  | 'الخامس الإعدادي'
  | 'السادس الإعدادي';

export type LivingBookLessonStatus = 'draft' | 'published' | 'archived';

export type ModelType = 
  | 'layers'           // الأحياء: الطبقات والأغشية
  | 'timeline_map'     // الاجتماعيات والتاريخ: خط زمني وجغرافي
  | 'parse'            // اللغة العربية: الميزان والإعراب
  | 'graph'            // الرياضيات: المنحنيات والرسوم
  | 'particles'        // الكيمياء: الذرات والجزيئات والتفاعل
  | 'process'          // العمليات المتسلسلة
  | 'sentence_builder' // اللغات: بناء الجمل
  | 'circuit'          // الفيزياء: الدوائر والمجالات والحث
  | 'geometry';        // الهندسة الفضائية والمجسمات

export interface OptionItem {
  text: string;
  isCorrect: boolean;
  isCommonMisconception?: boolean;
  why?: string;
  misconception_basis?: 'كتاب المنهج' | 'خبرة عامة شائعة';
  misconceptionFeedback?: string;
}

export interface FormulaSpec {
  formula: string;
  variables: Record<string, number | string>;
  description: string;
  ltr?: string;
}

export interface HologramNodeData {
  id: string;
  label: string;
  sublabel?: string;
  role: 'core' | 'pillar' | 'branch' | 'cause' | 'effect' | 'condition' | 'step';
  shape: 'crystal' | 'polyhedron' | 'sphere' | 'torus' | 'pyramid' | 'monolith' | 'cube';
  position: [number, number, number];
  color: string;
  wireframe?: boolean;
  description: string;
  significance: string;
  ltr?: string;
}

export interface HologramLinkData {
  fromNodeId: string;
  toNodeId: string;
  color: string;
  relationType: 'causal' | 'structural' | 'chronological' | 'derivational' | 'dialectic';
  label?: string;
}

export interface LivingBookPage {
  id: string;
  pageNumber: number;
  source: number; // رقم الصفحة في الكتاب المدرسي
  type: 'intro' | 'model' | 'predict' | 'practice' | 'summary';
  subType?: 'explore' | 'control' | 'live_build';
  title: string;
  subtitle?: string;
  content: string; // نص قصير من 1 إلى 3 جمل
  ltrSnippet?: string; // معادلات أو أرقام أو إنجليزي
  visual_spec?: string; // وصف للرسم التوضيحي بالكلمات
  
  // خاص بصفحات النماذج (model)
  modelType?: ModelType;
  nodes?: HologramNodeData[];
  links?: HologramLinkData[];
  variableController?: {
    label: string;
    variableName: string;
    min: number;
    max: number;
    defaultValue: number;
    step: number;
    options?: string[];
    steps?: {
      value: number;
      statement: string;
      description: string;
      sceneScale: number;
      activeColor: string;
      ltr?: string;
    }[];
  };

  // خاص بصفحات التوقع (predict) وتمرين الكتاب (practice)
  prediction?: {
    question: string;
    hint?: string;
    options: OptionItem[];
    correctExplanation: string;
    flapSecretNote: string;
    formula?: FormulaSpec;
  };
}

export interface StudentMisconceptionRecord {
  id: string;
  studentId: string;
  studentName: string;
  grade: string;
  pageNumber: number;
  questionText: string;
  selectedOption: string;
  isCorrect: boolean;
  isMisconception: boolean;
  timestamp: string;
}

export interface StrugglingStudent {
  studentId: string;
  name: string;
  grade: string;
  section?: string;
  avatar?: string;
  errorCount: number;
  misconceptionsEncountered: string[];
  lastActivity: string;
}

export interface LessonReportData {
  completionRate: number; // 0-100%
  firstAttemptAccuracy: number; // 0-100%
  totalStudentsCompleted: number;
  totalAttempts: number;
  mostCommonMisconception: {
    questionText: string;
    misconceptionText: string;
    why: string;
    frequencyPercent: number;
  } | null;
  questionsBreakdown: {
    pageNumber: number;
    question: string;
    firstAttemptAccuracy: number;
    optionsCounts: { text: string; count: number; percent: number; isMisconception?: boolean }[];
  }[];
  strugglingStudents: StrugglingStudent[];
}

export interface LivingBookLesson {
  id: string;
  title: string;
  subject: LivingBookSubject;
  grade: LivingBookGrade;
  unit: string;
  lessonNumber?: string;
  exclusions?: string;
  status: LivingBookLessonStatus;
  publishedClasses: string[];
  coverColor: string;
  coverGradient: string;
  coverIcon: string;
  totalXp: number;
  userProgressPercent: number;
  userEarnedXp: number;
  lastReadPageIndex: number;
  confidence: number;
  book_issues?: string[];
  extraction?: {
    terms: string[];
    facts: string[];
    formulas: string[];
    examples: string[];
    unclear: string[];
  };
  standaloneHtmlUrl?: string; // رابط ملف HTML التفاعلي المستقل (المولد عبر كلود)
  customHtmlCode?: string; // كود HTML التفاعلي الكامل المولد مباشرة بواسطة كلود
  // المرحلة التاسعة: اعتماد المعلم الإلزامي قبل النشر للطلاب
  teacherApproved?: boolean;
  teacherApprovedAt?: string;
  teacherApprovedBy?: string;
  // المرحلة العاشرة: حفظ بيانات المصدر والترخيص مع كل أصل داخل الدرس
  assetProvenance?: {
    assetId: string;
    assetNameAr: string;
    sourceId: string;
    licenseType: string;
    authorCredit: string;
    originalSourceUrl?: string;
    verifiedOrigin: string;
  };
  pages: LivingBookPage[];
  reports: LessonReportData;
  createdAt: string;
  updatedAt: string;
}
