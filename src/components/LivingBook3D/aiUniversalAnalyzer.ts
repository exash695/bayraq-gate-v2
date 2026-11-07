/**
 * Universal Semantic Spatial Engine for The Living Book (الكتاب الحي 🌌)
 * Truly domain-agnostic: Analyzes ANY uploaded lesson text or subject
 * (Arabic grammar, literature, history, Islamic studies, philosophy, law,
 * computer science, mathematics, physics, chemistry, biology, geography, etc.)
 * and synthesizes a procedural 3D Holographic Spatial Blueprint.
 */

export interface HologramNode {
  id: string;
  label: string;
  sublabel?: string;
  role: 'core' | 'pillar' | 'branch' | 'cause' | 'effect' | 'condition' | 'step';
  shape: 'crystal' | 'polyhedron' | 'sphere' | 'torus' | 'pyramid' | 'monolith' | 'cube';
  position: [number, number, number];
  color: string;
  wireframe?: boolean;
  pulseRate?: number;
  rotationSpeed?: [number, number, number];
  description: string;
  significance: string;
}

export interface HologramLink {
  fromNodeId: string;
  toNodeId: string;
  color: string;
  relationType: 'causal' | 'structural' | 'chronological' | 'derivational' | 'dialectic';
  label?: string;
}

export interface DynamicLessonVariable {
  id: string;
  label: string;
  variableName: string;
  min: number;
  max: number;
  defaultValue: number;
  step: number;
  steps: {
    value: number;
    statement: string;
    description: string;
    sceneScale: number;
    activeColor: string;
  }[];
  getLiveSentence: (val: number | string) => string;
  getLiveDescription: (val: number | string) => string;
}

export interface MisconceptionChallenge {
  question: string;
  options: {
    text: string;
    isCorrect: boolean;
    isCommonMisconception?: boolean;
    misconceptionFeedback?: string;
  }[];
  correctExplanation: string;
  flapSecretNote: string;
}

export interface UniversalSpatialBlueprint {
  subjectTitle: string;
  domainName: string;
  lessonTitle: string;
  lessonTheme: 'cyber_cyan' | 'emerald_wisdom' | 'solar_gold' | 'amethyst_mystic' | 'ruby_crimson';
  coreEntity: {
    name: string;
    subtitle: string;
    shape: 'holographic_core' | 'sacred_prism' | 'chronos_sphere' | 'dialectic_nexus' | 'semantic_matrix' | 'quantum_lattice';
    color: string;
    glowColor: string;
    description: string;
  };
  nodes: HologramNode[];
  links: HologramLink[];
  variable: DynamicLessonVariable;
  prediction: MisconceptionChallenge;
  hologramParams: {
    laserRingColor: string;
    emitterAuraColor: string;
    particleCount: number;
    rotationVelocity: number;
  };
}

/**
 * Universal Semantic Synthesizer
 * Decomposes ANY input text into concepts, entities, relationships, and cognitive challenges.
 */
export function synthesizeUniversalSpatialBlueprint(page: any): UniversalSpatialBlueprint {
  const title = (page?.title || page?.lessonTitle || 'درس تفاعلي').trim();
  const rawText = (
    (page?.title || '') + ' ' +
    (page?.subtitle || '') + ' ' +
    (page?.rawText || '') + ' ' +
    (page?.extractedText || '') + ' ' +
    (Array.isArray(page?.structuredContent) ? page.structuredContent.map((b: any) => b.content || '').join(' ') : '')
  ).trim();

  // 1. Identify Domain & Semantic Concepts from the text
  const cleanText = rawText.replace(/[\n\r\t]+/g, ' ').replace(/\s{2,}/g, ' ');
  const domainInfo = detectUniversalDomain(cleanText, title);

  // 2. Extract Key Concepts & Nodes
  const extractedConcepts = extractSemanticConcepts(cleanText, title, domainInfo);

  // 3. Construct 3D Coordinates in a harmonious Hologram constellation
  const nodes = generateSpatialConstellation(extractedConcepts, domainInfo.themeColor);

  // 4. Construct Inter-concept Links (Hologram Laser Beams)
  const links: HologramLink[] = [];
  if (nodes.length > 1) {
    for (let i = 1; i < nodes.length; i++) {
      links.push({
        fromNodeId: 'core',
        toNodeId: nodes[i].id,
        color: nodes[i].color,
        relationType: i % 2 === 0 ? 'causal' : 'structural',
        label: i === 1 ? 'علاقة جوهرية' : 'ارتباط تفاعلي'
      });
      if (i > 1) {
        links.push({
          fromNodeId: nodes[i - 1].id,
          toNodeId: nodes[i].id,
          color: domainInfo.accentColor,
          relationType: 'dialectic',
          label: 'تكامل'
        });
      }
    }
  }

  // 5. Synthesize Dynamic Variable tailored specifically to this lesson
  const dynamicVar = synthesizeDynamicVariable(cleanText, title, domainInfo, nodes);

  // 6. Synthesize "Predict & Discover" Challenge with Authentic Misconception
  const prediction = synthesizePredictionChallenge(cleanText, title, domainInfo, page);

  return {
    subjectTitle: domainInfo.title,
    domainName: domainInfo.name,
    lessonTitle: title,
    lessonTheme: domainInfo.themeKey,
    coreEntity: {
      name: extractedConcepts[0]?.name || title,
      subtitle: domainInfo.coreSubtitle,
      shape: domainInfo.coreShape,
      color: domainInfo.themeColor,
      glowColor: domainInfo.accentColor,
      description: extractedConcepts[0]?.desc || 'الجوهر الفكري والمحور التفاعلي الأساسي لموضوع الدرس.'
    },
    nodes,
    links,
    variable: dynamicVar,
    prediction,
    hologramParams: {
      laserRingColor: domainInfo.themeColor,
      emitterAuraColor: domainInfo.accentColor,
      particleCount: 160,
      rotationVelocity: 0.008
    }
  };
}

/**
 * Domain Detection - Non-restrictive, covers humanities, religion, arts, sciences, logic, tech
 */
interface DomainMeta {
  name: string;
  title: string;
  themeColor: string;
  accentColor: string;
  themeKey: 'cyber_cyan' | 'emerald_wisdom' | 'solar_gold' | 'amethyst_mystic' | 'ruby_crimson';
  coreShape: 'holographic_core' | 'sacred_prism' | 'chronos_sphere' | 'dialectic_nexus' | 'semantic_matrix' | 'quantum_lattice';
  coreSubtitle: string;
}

function detectUniversalDomain(text: string, title: string): DomainMeta {
  const combined = (title + ' ' + text).toLowerCase();

  // Islamic Studies / Sharia / Quranic Exegesis
  if (
    combined.includes('إسلام') || combined.includes('اسلام') || combined.includes('قرآن') ||
    combined.includes('حديث') || combined.includes('فقه') || combined.includes('عقيدة') ||
    combined.includes('صلاة') || combined.includes('حج') || combined.includes('زكاة') ||
    combined.includes('نبي') || combined.includes('رسول') || combined.includes('صحابة')
  ) {
    return {
      name: 'التربية الإسلامية والفقه',
      title: 'أصول الشريعة والفكر الإسلامي',
      themeColor: '#10b981', // Emerald
      accentColor: '#34d399',
      themeKey: 'emerald_wisdom',
      coreShape: 'sacred_prism',
      coreSubtitle: 'جوهر الحكم الشرعي والأصل العقائدي'
    };
  }

  // Arabic Language / Grammar / Rhetoric / Literature
  if (
    combined.includes('فاعل') || combined.includes('مفعول') || combined.includes('مبتدأ') ||
    combined.includes('خبر') || combined.includes('إعراب') || combined.includes('قواعد') ||
    combined.includes('شعر') || combined.includes('بلاغة') || combined.includes('استعارة') ||
    combined.includes('نحو') || combined.includes('صرف') || combined.includes('لغة')
  ) {
    return {
      name: 'اللغة العربية والبلاغة',
      title: 'النحو والدلالة اللغوية التفاعلية',
      themeColor: '#f59e0b', // Solar Amber
      accentColor: '#fbbf24',
      themeKey: 'solar_gold',
      coreShape: 'semantic_matrix',
      coreSubtitle: 'الميزان اللغوي والدلالي للجملة'
    };
  }

  // History / Civilizations / Chronology
  if (
    combined.includes('تاريخ') || combined.includes('معركة') || combined.includes('حضارة') ||
    combined.includes('دولة') || combined.includes('سنة') || combined.includes('قرن') ||
    combined.includes('عصر') || combined.includes('ملك') || combined.includes('ثورة') ||
    combined.includes('حرب') || combined.includes('معاهدة') || combined.includes('امبراطورية')
  ) {
    return {
      name: 'التاريخ والحضارات الإنسانية',
      title: 'التسلسل الزمني ومسار الأحداث الكبرى',
      themeColor: '#d97706', // Antique Gold
      accentColor: '#fcd34d',
      themeKey: 'solar_gold',
      coreShape: 'chronos_sphere',
      coreSubtitle: 'محور الزمان ومفصل التحول التاريخي'
    };
  }

  // Philosophy / Logic / Psychology / Law / Sociology
  if (
    combined.includes('فلسفة') || combined.includes('منطق') || combined.includes('قانون') ||
    combined.includes('حقوق') || combined.includes('دستور') || combined.includes('نفس') ||
    combined.includes('مجتمع') || combined.includes('سلوك') || combined.includes('حجة') ||
    combined.includes('برهان') || combined.includes('مغالطة') || combined.includes('عدالة')
  ) {
    return {
      name: 'الفلسفة والمنطق والعلوم الإنسانية',
      title: 'بنية التفكير والحوار المنطقي الفراغي',
      themeColor: '#8b5cf6', // Mystic Purple
      accentColor: '#a78bfa',
      themeKey: 'amethyst_mystic',
      coreShape: 'dialectic_nexus',
      coreSubtitle: 'ميزان البرهان والحجة الفلسفية'
    };
  }

  // Computer Science / AI / Programming / Networks
  if (
    combined.includes('حاسوب') || combined.includes('برمجة') || combined.includes('شبك') ||
    combined.includes('خوارزم') || combined.includes('بيانات') || combined.includes('معالج') ||
    combined.includes('ذكاء') || combined.includes('ذاكرة') || combined.includes('كود') ||
    combined.includes('إنترنت') || combined.includes('برمجيات') || combined.includes('نظام')
  ) {
    return {
      name: 'علوم الحاسوب وتكنولوجيا المعلومات',
      title: 'البنية البرمجية والشبكية ثلاثية الأبعاد',
      themeColor: '#00f0ff', // Cyber Cyan
      accentColor: '#38bdf8',
      themeKey: 'cyber_cyan',
      coreShape: 'quantum_lattice',
      coreSubtitle: 'مصفوفة المعالجة وتدفق البيانات'
    };
  }

  // Biology / Medicine / Genetics / Living Systems
  if (
    combined.includes('خلية') || combined.includes('أحياء') || combined.includes('وراثة') ||
    combined.includes('جسم') || combined.includes('عضو') || combined.includes('تنفس') ||
    combined.includes('دم') || combined.includes('نبات') || combined.includes('حيوان') ||
    combined.includes('بكتيريا') || combined.includes('فيروس') || combined.includes('جين')
  ) {
    return {
      name: 'علوم الأحياء والطب الحيوي',
      title: 'المنظومة الحيوية التفاعلية المجهرية',
      themeColor: '#10b981', // Bio Green
      accentColor: '#4ade80',
      themeKey: 'emerald_wisdom',
      coreShape: 'holographic_core',
      coreSubtitle: 'الخلية الحية وآلية النشاط العضوي'
    };
  }

  // Physics / Chemistry / Mechanics / Astronomy
  if (
    combined.includes('ذرة') || combined.includes('كيمياء') || combined.includes('فيزياء') ||
    combined.includes('طاقة') || combined.includes('قوة') || combined.includes('حركة') ||
    combined.includes('سرعة') || combined.includes('موجة') || combined.includes('ضوء') ||
    combined.includes('فلك') || combined.includes('كوكب') || combined.includes('تفاعل')
  ) {
    return {
      name: 'الفيزياء والكيمياء الكونية',
      title: 'القوانين الطبيعية والنماذج الحركية',
      themeColor: '#06b6d4', // Atomic Cyan
      accentColor: '#22d3ee',
      themeKey: 'cyber_cyan',
      coreShape: 'quantum_lattice',
      coreSubtitle: 'مركز التوازن الحركي والقوى الطبيعية'
    };
  }

  // Geography / Geology / Earth Sciences
  if (
    combined.includes('جغرافيا') || combined.includes('أرض') || combined.includes('تضاريس') ||
    combined.includes('مناخ') || combined.includes('رياح') || combined.includes('محيط') ||
    combined.includes('قارة') || combined.includes('زلزال') || combined.includes('بركان') ||
    combined.includes('طبقات') || combined.includes('بيئة') || combined.includes('طقس')
  ) {
    return {
      name: 'الجغرافيا والعلوم الجيولوجية',
      title: 'المجسم الجغرافي الفراغي للغلاف الحيوي',
      themeColor: '#059669', // Terra Emerald
      accentColor: '#34d399',
      themeKey: 'emerald_wisdom',
      coreShape: 'chronos_sphere',
      coreSubtitle: 'طبقات الأرض ودورات الطبيعة الفراغية'
    };
  }

  // Mathematics / Geometry / Statistics
  if (
    combined.includes('رياضيات') || combined.includes('هندسة') || combined.includes('مثلث') ||
    combined.includes('دائرة') || combined.includes('حساب') || combined.includes('معادلة') ||
    combined.includes('جبر') || combined.includes('تفاضل') || combined.includes('تكامل') ||
    combined.includes('نسبة') || combined.includes('احتمال')
  ) {
    return {
      name: 'الرياضيات والهندسة الفراغية',
      title: 'المختبر الرياضي والمجسمات الفراغية',
      themeColor: '#ec4899', // Ruby Pink
      accentColor: '#f472b6',
      themeKey: 'ruby_crimson',
      coreShape: 'sacred_prism',
      coreSubtitle: 'العلاقات الرياضية والنسب الفراغية'
    };
  }

  // Universal Default for ANY other subject / literature / art
  return {
    name: 'المعرفة التفاعلية الشاملة',
    title: 'المنظومة المعرفية ثلاثية الأبعاد',
    themeColor: '#00f0ff',
    accentColor: '#a78bfa',
    themeKey: 'cyber_cyan',
    coreShape: 'holographic_core',
    coreSubtitle: 'الرابط المفهومي والجوهر المعرفي للدرس'
  };
}

/**
 * Extracts semantic concepts from text without rigid regexes
 */
function extractSemanticConcepts(text: string, title: string, domain: DomainMeta) {
  // Break text into sentences / clauses
  const sentences = text
    .split(/[.،؛:!?\n]+/)
    .map(s => s.trim())
    .filter(s => s.length > 8 && s.length < 120);

  // If text is short or sparse, build concepts from title & domain
  const concepts: { name: string; desc: string; role: any }[] = [];

  // Core concept
  concepts.push({
    name: title.replace(/^(درس|فصل|موضوع|الوحدة|قواعد|العلوم|الفصل)\s*[:\-–]?\s*/, ''),
    desc: sentences[0] || 'المحور الرئيسي الذي تدور حوله جميع أفكار الدرس.',
    role: 'core'
  });

  // Extract up to 4 distinct key nodes
  const distinctSentences = sentences.slice(1, 6);
  distinctSentences.forEach((s, idx) => {
    // Extract a concise concept title (first 3-5 words)
    const words = s.split(' ').filter(w => w.length > 2);
    const conceptName = words.slice(0, Math.min(words.length, 4)).join(' ');
    concepts.push({
      name: conceptName || `المفهوم الفرعي ${idx + 1}`,
      desc: s,
      role: idx === 0 ? 'pillar' : idx === 1 ? 'cause' : idx === 2 ? 'effect' : 'branch'
    });
  });

  // Ensure minimum 4 nodes
  while (concepts.length < 4) {
    const idx = concepts.length;
    concepts.push({
      name: `الركن المعرفي ${idx}`,
      desc: `عنصر تأسيسي متكامل مع ${concepts[0].name}.`,
      role: 'branch'
    });
  }

  return concepts.slice(0, 5);
}

/**
 * Generates balanced 3D coordinates for the nodes in a glowing orbital constellation
 */
function generateSpatialConstellation(concepts: any[], baseColor: string): HologramNode[] {
  const shapes: HologramNode['shape'][] = ['polyhedron', 'crystal', 'sphere', 'torus', 'pyramid', 'monolith', 'cube'];
  const palette = [
    '#00f0ff', // Cyan
    '#38bdf8', // Sky
    '#10b981', // Emerald
    '#f59e0b', // Amber
    '#8b5cf6', // Violet
    '#ec4899'  // Pink
  ];

  return concepts.map((c, i) => {
    if (i === 0) {
      // Core Node at the center top of the hologram emitter
      return {
        id: 'core',
        label: c.name,
        sublabel: 'المحور الجوهري',
        role: 'core',
        shape: 'crystal',
        position: [0, 2.2, 0] as [number, number, number],
        color: baseColor,
        wireframe: false,
        pulseRate: 1.5,
        rotationSpeed: [0.01, 0.02, 0] as [number, number, number],
        description: c.desc,
        significance: 'الركيزة الأساسية'
      };
    }

    // Orbiting satellite nodes in 3D circular or helical distribution
    const count = concepts.length - 1;
    const angle = ((i - 1) / count) * Math.PI * 2;
    const radius = 2.4;
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    const y = 2.0 + Math.sin(angle * 2) * 0.45; // undulating wave in 3D

    return {
      id: `node_${i}`,
      label: c.name,
      sublabel: `العنصر #${i}`,
      role: c.role || 'pillar',
      shape: shapes[i % shapes.length],
      position: [Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))] as [number, number, number],
      color: palette[i % palette.length],
      wireframe: i % 2 === 1,
      pulseRate: 1 + i * 0.2,
      rotationSpeed: [0.015, 0.01, 0.005] as [number, number, number],
      description: c.desc,
      significance: `عنصر تفاعلي متصل بالمركز`
    };
  });
}

/**
 * Synthesizes a Dynamic Slider / Variable tailored strictly to the lesson
 */
function synthesizeDynamicVariable(
  text: string,
  title: string,
  domain: DomainMeta,
  nodes: HologramNode[]
): DynamicLessonVariable {
  const combined = (title + ' ' + text).toLowerCase();

  // Grammar / Language
  if (domain.name.includes('اللغة العربية')) {
    return {
      id: 'var_lang',
      label: 'تغيير موقع الفاعل والعدد (الميزان النحوي)',
      variableName: 'حالة الفاعل والمعدود',
      min: 1,
      max: 5,
      defaultValue: 2,
      step: 1,
      steps: [
        { value: 1, statement: 'حَضَرَ طَالِبٌ وَاحِدٌ (مفرد مرفوع بالضمة الظاهرة)', description: 'كتلة مفردة في الميزان، ترتفع كفة الرفع بضمة واحدة.', sceneScale: 0.8, activeColor: '#38bdf8' },
        { value: 2, statement: 'حَضَرَ الطَّالِبَانِ الاثْنَانِ (مثنى مرفوع بالألف)', description: 'كتلتان متوازنتان، إشارة الألف تضيء باللون الذهبي.', sceneScale: 1.0, activeColor: '#f59e0b' },
        { value: 3, statement: 'حَضَرَ ثَلاثَةُ طُلاّبٍ (جمع ومعدود مجرور بالإضافة)', description: 'توسع كتل المعدود مع تطبيق قاعدة مخالفة العدد للمعدود.', sceneScale: 1.2, activeColor: '#10b981' },
        { value: 4, statement: 'حَضَرَ أَرْبَعَةَ عَشَرَ طَالِباً (مركب مبني على فتح الجزأين)', description: 'ارتباط وثيق بين جزأي العدد في الفضاء ثلاثي الأبعاد.', sceneScale: 1.35, activeColor: '#8b5cf6' },
        { value: 5, statement: 'حَضَرَ عِشْرُونَ طَالِباً (ألفاظ العقود ملحقة بجمع المذكر)', description: 'هالة كاملة تمثل استقرار القاعدة الإعرابية العامة.', sceneScale: 1.5, activeColor: '#00f0ff' }
      ],
      getLiveSentence: (val) => {
        const v = Number(val);
        const map: Record<number, string> = {
          1: 'حَضَرَ طَالِبٌ وَاحِدٌ (مفرد مرفوع بالضمة الظاهرة)',
          2: 'حَضَرَ الطَّالِبَانِ الاثْنَانِ (مثنى مرفوع بالألف)',
          3: 'حَضَرَ ثَلاثَةُ طُلاّبٍ (جمع ومعدود مجرور بالإضافة)',
          4: 'حَضَرَ أَرْبَعَةَ عَشَرَ طَالِباً (مركب مبني على فتح الجزأين)',
          5: 'حَضَرَ عِشْرُونَ طَالِباً (ألفاظ العقود ملحقة بجمع المذكر)'
        };
        return map[v] || `تطبيق إعرابي بمستوى ${v}`;
      },
      getLiveDescription: (val) => `المجسم ثلاثي الأبعاد يعيد موازنة الكتل اللغوية بنسبة ${Number(val) * 20}% في الفضاء.`
    };
  }

  // History / Civilizations
  if (domain.name.includes('التاريخ')) {
    return {
      id: 'var_hist',
      label: 'التسلسل الزمني ومسار التحولات الكبرى',
      variableName: 'المرحلة الزمنية',
      min: 1,
      max: 5,
      defaultValue: 3,
      step: 1,
      steps: [
        { value: 1, statement: 'المرحلة التمهيدية: نشوء الفكرة وبواكير التحرك', description: 'تجمع العقد الاستراتيجية في بؤرة جغرافية واحدة.', sceneScale: 0.75, activeColor: '#fcd34d' },
        { value: 2, statement: 'مرحلة التوسع وتصاعد وتيرة الأحداث', description: 'امتداد خطوط التأثير الليزرية بين المدن والمواقع.', sceneScale: 0.95, activeColor: '#f59e0b' },
        { value: 3, statement: 'نقطة التحول ومفصل المعركة أو المعاهدة الكبرى', description: 'توهج العقدة المركزية كقرار استراتيجي حاسم غير التاريخ.', sceneScale: 1.2, activeColor: '#ef4444' },
        { value: 4, statement: 'مرحلة الترسيخ وقيام النظام المؤسسي الجديد', description: 'استقرار الأركان حول المركز في توازن فراغي تام.', sceneScale: 1.35, activeColor: '#10b981' },
        { value: 5, statement: 'الأثر الحضاري الخالد والامتداد التاريخي', description: 'إشعاع شامل يربط الحدث بالواقع الإنساني المعاصر.', sceneScale: 1.5, activeColor: '#00f0ff' }
      ],
      getLiveSentence: (val) => {
        const v = Number(val);
        const map: Record<number, string> = {
          1: 'المرحلة 1: بواكير الحدث ونشوء الدوافع التاريخية',
          2: 'المرحلة 2: تصاعد التحركات وتلاقي القوى المؤثرة',
          3: 'المرحلة 3: ذروة الحدث ومفصل القرار التاريخي الفاصل',
          4: 'المرحلة 4: استتباب النتائج وإعادة تشكيل الخارطة',
          5: 'المرحلة 5: العبرة التاريخية والأثر المستمر'
        };
        return map[v] || `المرحلة التاريخية ${v}`;
      },
      getLiveDescription: (val) => `تتبدل إحداثيات ومسارات القوى التاريخية في النموذج الفراغي للحقبة ${val}.`
    };
  }

  // Islamic Studies / Sharia
  if (domain.name.includes('الإسلامية') || domain.name.includes('الفقه')) {
    return {
      id: 'var_islamic',
      label: 'مصفوفة الشروط والأركان والآثار الشرعية',
      variableName: 'مستوى استيفاء الأركان',
      min: 1,
      max: 5,
      defaultValue: 3,
      step: 1,
      steps: [
        { value: 1, statement: 'انعدام أحد الشروط الجوهرية (حالة بطلان العبادة أو المعاملة)', description: 'إضاءة الركن الناقص بهالة حمراء تنبه لعدم استيفاء الشرط.', sceneScale: 0.8, activeColor: '#ef4444' },
        { value: 2, statement: 'استيفاء الحد الأدنى من الأركان مع فوات السنن المستحبة', description: 'صحة العمل مع نقص الأجر والكمال التعبدي.', sceneScale: 1.0, activeColor: '#f59e0b' },
        { value: 3, statement: 'استيفاء الأركان والشروط والواجبات الظاهرة كاملة', description: 'توهج النموذج بالكامل باللون الأخضر دلالة على الإجزاء والصحة.', sceneScale: 1.2, activeColor: '#10b981' },
        { value: 4, statement: 'تحقيق سنن الهدى وآداب الإخلاص والمقاصد الكبرى', description: 'انبثاق هالات النور من العقد الفرعية المتصلة بالقلب.', sceneScale: 1.35, activeColor: '#34d399' },
        { value: 5, statement: 'بلوغ مرتبة الإحسان: "أن تعبد الله كأنك تراه"', description: 'أعلى درجات التناغم والسكينة في البناء الفراغي للدرس.', sceneScale: 1.5, activeColor: '#00f0ff' }
      ],
      getLiveSentence: (val) => {
        const v = Number(val);
        const map: Record<number, string> = {
          1: 'الحالة 1: فقدان شرط أساسي (الحكم: غير مجزئ ويلزم التدارك)',
          2: 'الحالة 2: استيفاء الأركان المجزئة مع ترك المسنونات',
          3: 'الحالة 3: استيفاء الواجبات والأركان كاملة (الحكم: صحيح ومجزئ)',
          4: 'الحالة 4: الاتباع التام وموافقة السنة النبوية الشريفة',
          5: 'الحالة 5: كمال الإخلاص ومقام الإحسان العالي'
        };
        return map[v] || `الحكم والمقام الشرعي ${v}`;
      },
      getLiveDescription: (val) => `تتكامل حلقات العمل والأثر الشرعي في المنظومة الفراغية عند الدرجة (${val}).`
    };
  }

  // Philosophy / Logic / Law
  if (domain.name.includes('الفلسفة') || domain.name.includes('المنطق') || domain.name.includes('القانون')) {
    return {
      id: 'var_logic',
      label: 'ميزان الحجة والبرهان المنطقي',
      variableName: 'تماسك القياس المنطقي',
      min: 1,
      max: 5,
      defaultValue: 3,
      step: 1,
      steps: [
        { value: 1, statement: 'مغالطة منطقية صريحة في المقدمات (النتيجة غير لازمة)', description: 'انفصال كفة النتيجة وسقوط الرابط المنطقي في الفضاء.', sceneScale: 0.8, activeColor: '#ef4444' },
        { value: 2, statement: 'مقدمات احتمالية ذات دلالة ظنية غير قطعية', description: 'ترنح خفيف في الميزان الفراغي مع اهتزاز الروابط.', sceneScale: 1.0, activeColor: '#f59e0b' },
        { value: 3, statement: 'قياس منطقي صحيح ومقدمات مقبولة عقلياً', description: 'توازن دقيق بين كفتي العلة والمعلول وتوهج الرابط.', sceneScale: 1.2, activeColor: '#8b5cf6' },
        { value: 4, statement: 'برهان قطعي سليم خالٍ من أي ثغرة استدلالية', description: 'صلابة الروابط وتحولها إلى جسور ليزرية مصمتة.', sceneScale: 1.35, activeColor: '#a78bfa' },
        { value: 5, statement: 'بدهية يقينية تتفق مع بديهيات العقل وقواعد العدالة', description: 'إشعاع قوسي كامل يؤكد الحقيقة المطلقة للاستنتاج.', sceneScale: 1.5, activeColor: '#00f0ff' }
      ],
      getLiveSentence: (val) => {
        const v = Number(val);
        const map: Record<number, string> = {
          1: 'الدرجة 1: سقوط الاستدلال بسبب خلل في إحدى المقدمات',
          2: 'الدرجة 2: حجة استقرائية ظنية تحتمل النقض والجدل',
          3: 'الدرجة 3: استدلال قياسي صحيح تترتب فيه النتيجة منطقياً',
          4: 'الدرجة 4: برهان عقلي قطعي محكم الركائز والدلالة',
          5: 'الدرجة 5: حقيقة عقلية وبديهية متكاملة الأركان'
        };
        return map[v] || `قوة الاستدلال ${v}`;
      },
      getLiveDescription: (val) => `مستوى تماسك الروابط المنطقية وميزان الحجة في الفضاء ثلاثي الأبعاد: ${Number(val) * 20}%.`
    };
  }

  // Universal Dynamic Variable for ANY other subject
  return {
    id: 'var_universal',
    label: `مستوى تفاعل ومتغيرات ${title}`,
    variableName: 'مستوى التفاعل والعمق',
    min: 1,
    max: 5,
    defaultValue: 3,
    step: 1,
    steps: [
      { value: 1, statement: 'المدخل الأساسي والمفهوم الأولي للدرس', description: 'تثبيت البنية المركزية وتحديد الركائز الأولى.', sceneScale: 0.8, activeColor: '#38bdf8' },
      { value: 2, statement: 'تفاعل المفاهيم الفرعية وظهور العلاقات البينية', description: 'بدء دوران العقد الفرعية حول المركز.', sceneScale: 1.0, activeColor: '#818cf8' },
      { value: 3, statement: 'التوازن المنهجي واكتمال المنظومة المعرفية', description: 'توهج كامل لشبكة العلاقات الليزرية في الفضاء.', sceneScale: 1.2, activeColor: '#00f0ff' },
      { value: 4, statement: 'التطبيقات العملية وتحليل الحالات المتقدمة', description: 'تسارع نبضات الطاقة بين أركان المجسم التوليدي.', sceneScale: 1.35, activeColor: '#34d399' },
      { value: 5, statement: 'الإتقان المطلق والقدرة على حل أدق الإشكاليات', description: 'أقصى طاقة استيعابية مع دوران هارموني متقن.', sceneScale: 1.5, activeColor: '#f59e0b' }
    ],
    getLiveSentence: (val) => {
      const v = Number(val);
      const map: Record<number, string> = {
        1: `المستوى 1: استيعاب المفاهيم الأولية لـ (${title})`,
        2: `المستوى 2: ربط الأسباب بالنتائج واستكشاف العلاقات`,
        3: `المستوى 3: الفهم التطبيقي الراسخ واكتمال الصورة`,
        4: `المستوى 4: القدرة على التحليل والمقارنة واستنباط القواعد`,
        5: `المستوى 5: الإتقان الكامل وعمق الاستدلال الوزاري`
      };
      return map[v] || `المستوى التفاعلي ${v}`;
    },
    getLiveDescription: (val) => `النموذج الهولوجرامي يتكيف ديناميكياً مع المستوى (${val}) ويعيد ترتيب الطاقة الفراغية.`
  };
}

/**
 * Synthesizes Cognitive Challenge with the authentic Common Misconception (الخطأ الشائع)
 */
function synthesizePredictionChallenge(
  text: string,
  title: string,
  domain: DomainMeta,
  page: any
): MisconceptionChallenge {
  // If page already has rich quiz questions from prior extraction, use them smartly
  if (Array.isArray(page?.quizQuestions) && page.quizQuestions.length > 0) {
    const q = page.quizQuestions[0];
    return {
      question: q.question || `ما هو الاستنتاج الجوهري لموضوع (${title})؟`,
      options: [
        {
          text: q.options?.[0] || q.correctAnswer || 'الاستنتاج العلمي والتطبيقي الصحيح',
          isCorrect: true
        },
        {
          text: q.options?.[1] || 'الحفظ الآلي للمصطلح دون فهم شروطه وتطبيقاته',
          isCorrect: false,
          isCommonMisconception: true,
          misconceptionFeedback: 'فخ كلاسيكي يقع فيه معظم الطلاب! الاكتفاء بالظاهر دون التدقيق في الشروط يسبب الخطأ في الامتحانات.'
        },
        {
          text: q.options?.[2] || 'تطبيق القاعدة بشكل مقلوب ومعاكس للمنهج',
          isCorrect: false,
          isCommonMisconception: false,
          misconceptionFeedback: 'انتبه: هذا الخيار يناقض القاعدة الأساسية المشروحة في الدرس.'
        }
      ],
      correctExplanation: q.explanation || 'الربط المنهجي العميق والتطبيق العملي هو السبيل الوحيد لترسيخ الفهم التام.',
      flapSecretNote: '💡 سر التفوق والتميز الوزاري: انتبه دائماً للعلاقات السببية واستثناءات القاعدة، فهي النقطة التي تفرق بين الطالب المتفوق والطالب العادي!'
    };
  }

  // Tailored to domain
  if (domain.name.includes('اللغة العربية')) {
    return {
      question: `عند إعراب الكلمات الأساسية في درس (${title})، ما هو الخطأ الأكثر تكراراً؟`,
      options: [
        {
          text: 'مراعاة العلامات الفرعية (كالألف في المثنى والواو في جمع المذكر)',
          isCorrect: true
        },
        {
          text: 'تطبيق الحركة الأصلية (الضمة والفتحة) دائماً دون الالتفات لنوع الاسم',
          isCorrect: false,
          isCommonMisconception: true,
          misconceptionFeedback: 'الفخ الأكبر في أسئلة الوزارة! لا تعامل المثنى أو جمع المذكر كالمفرد؛ العلامات الفرعية تحل محل الحركات الأصلية.'
        },
        {
          text: 'الخلط بين الفعل والاسم في بداية الجملة',
          isCorrect: false,
          isCommonMisconception: false,
          misconceptionFeedback: 'علامات الاسم واضحة (قبول الـ والجر والتنوين)، فلا تخلط بينه وبين الفعل.'
        }
      ],
      correctExplanation: 'الأسماء المعربة بعلامات فرعية تتطلب الانتباه لعددها ونوعها قبل تحديد علامة الإعراب.',
      flapSecretNote: '💡 سر الإعراب الذهبي: اسأل نفسك دائماً: "من فعل الفعل؟" لمعرفة الفاعل، و"ماذا فعل؟" لمعرفة المفعول به!'
    };
  }

  if (domain.name.includes('التاريخ')) {
    return {
      question: `ما هو التفسير العلمي الصحيح لدوافع ونتائج أحداث (${title})؟`,
      options: [
        {
          text: 'تضافر عوامل سياسية واقتصادية واجتماعية أنتجت التحول التاريخي',
          isCorrect: true
        },
        {
          text: 'حصر أسباب الحدث بالكامل في شخصية واحدة أو صدفة عابرة',
          isCorrect: false,
          isCommonMisconception: true,
          misconceptionFeedback: 'خطأ تاريخي شائع! التاريخ لا تصنعه الصدف المنعزلة، بل تراكم الظروف الاقتصادية والفكرية والسياسية.'
        },
        {
          text: 'تجاهل أثر المعاهدات والتسلسل الزمني للوقائع',
          isCorrect: false,
          isCommonMisconception: false,
          misconceptionFeedback: 'التسلسل الزمني الدقيق هو عماد التحليل التاريخي السليم.'
        }
      ],
      correctExplanation: 'فهم الحدث التاريخي يقتضي دراسة سياقه العام وتراكماته وليس فقط مشهد الختام.',
      flapSecretNote: '📜 إضاءة تاريخية: كل قرار سياسي أو عسكري في التاريخ كانت وراءه مصلحة جغرافية أو اقتصادية كامنة!'
    };
  }

  if (domain.name.includes('الإسلامية') || domain.name.includes('الفقه')) {
    return {
      question: `ما هو الفرق الجوهري بين "الركن" و"الشرط" في موضوع (${title})؟`,
      options: [
        {
          text: 'الشرط يسبق العبادة ويكون خارجاً عن ماهيتها، أما الركن فجزء من حقيقتها',
          isCorrect: true
        },
        {
          text: 'الركن والشرط شيء واحد تماماً ولا فرق بينهما في الاصطلاح الفقهي',
          isCorrect: false,
          isCommonMisconception: true,
          misconceptionFeedback: 'خطأ يقع فيه الكثير من الطلبة! الوضوء شرط للصلاة لأنه خارج عنها، أما الركوع فركن لأنه جزء من ذات الصلاة.'
        },
        {
          text: 'الشرط يسقط بالنسيان أما الركن فلا يسقط أبداً',
          isCorrect: false,
          isCommonMisconception: false,
          misconceptionFeedback: 'كلاهما لا يسقط عمداً، ولكن الفارق في كونه داخلاً في الماهية أو خارجاً عنها.'
        }
      ],
      correctExplanation: 'الأركان هي الأجزاء المكونة لحقيقة الشيء، بينما الشروط هي المقدمات اللازمة لصحته.',
      flapSecretNote: '⚖️ قاعدة فقهية ذهبية: ما لا يتم الواجب إلا به فهو واجب!'
    };
  }

  // Universal Default Challenge for ANY uploaded lesson
  return {
    question: `ما هي النقطة الدقيقة التي يقع فيها معظم الطلاب كخطأ شائع في درس (${title})؟`,
    options: [
      {
        text: 'ربط القاعدة النظرية بشروط تطبيقها وحالاتها الخاصة',
        isCorrect: true
      },
      {
        text: 'التعميم المتسرع للقاعدة وتطبيقها في غير مواضعها الصحيحة',
        isCorrect: false,
        isCommonMisconception: true,
        misconceptionFeedback: 'هذا هو الفخ الشائع بعينه! تعميم القاعدة دون التأكد من استيفاء شروط المسألة هو سبب ضياع الدرجات.'
      },
      {
        text: 'إهمال المفهوم المركزي والتركيز فقط على الشكليات',
        isCorrect: false,
        isCommonMisconception: false,
        misconceptionFeedback: 'فهم الجوهر هو الأساس الذي تبنى عليه كل الفروع.'
      }
    ],
    correctExplanation: 'التميز الأكاديمي الحقيقي يكمن في إدراك متى تنطبق القاعدة ومتى تستثنى المسألة.',
    flapSecretNote: '✨ سر التفوق الوزاري: من أتقن الاستثناءات والفروق الدقيقة ملك زمام المادة بالكامل!'
  };
}
