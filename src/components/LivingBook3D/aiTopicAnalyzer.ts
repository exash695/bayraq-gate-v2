/**
 * Smart Topic & 3D Scene Analyzer for The Living Book (الكتاب الحي)
 * Analyzes uploaded lesson text, titles, and blocks to configure:
 * 1. 3D Pop-up Model category & components
 * 2. Predict & Discover questions with the Common Misconception (الخطأ الشائع)
 * 3. Cause & Effect variables (Sliders / Selectors that morph the 3D model & sentence in real time)
 */

export interface LivingBookTopicConfig {
  subject: 'arabic' | 'science' | 'math' | 'physics' | 'chemistry' | 'general';
  subjectTitle: string;
  modelType: 'grammar_scale' | 'cell_biology' | 'water_cycle' | 'geometry_shape' | 'atom_orbit' | 'physics_lever' | 'solar_system';
  modelTitle: string;
  modelSubtitle: string;
  // Predict & Discover challenge
  prediction: {
    question: string;
    options: {
      text: string;
      isCorrect: boolean;
      isCommonMisconception?: boolean;
      misconceptionFeedback?: string;
    }[];
    correctExplanation: string;
    flapSecretNote: string;
  };
  // Cause & Effect interactive controls
  causeEffect: {
    label: string;
    variableName: string;
    min: number;
    max: number;
    defaultValue: number;
    step: number;
    options?: string[];
    getLiveSentence: (val: number | string) => string;
    getLiveDescription: (val: number | string) => string;
  };
}

export function analyzePageForLivingBook(page: any): LivingBookTopicConfig {
  const combinedText = (
    (page?.title || '') + ' ' +
    (page?.subtitle || '') + ' ' +
    (page?.rawText || '') + ' ' +
    (page?.extractedText || '') + ' ' +
    (Array.isArray(page?.structuredContent) ? page.structuredContent.map((b: any) => b.content || '').join(' ') : '')
  ).toLowerCase();

  // 1. Arabic Grammar / Language Detection
  if (
    combinedText.includes('فاعل') || combinedText.includes('مفعول') || combinedText.includes('مبتدأ') ||
    combinedText.includes('خبر') || combinedText.includes('قواعد') || combinedText.includes('اعراب') ||
    combinedText.includes('إعراب') || combinedText.includes('فعل') || combinedText.includes('اسم') ||
    combinedText.includes('جملة') || combinedText.includes('نحو') || combinedText.includes('العدد والمعدود')
  ) {
    return {
      subject: 'arabic',
      subjectTitle: 'قواعد اللغة العربية التفاعلية',
      modelType: 'grammar_scale',
      modelTitle: 'الميزان النحوي ومجسم الفاعل والمفعول',
      modelSubtitle: 'حرّك الفاعل والمعدود وشاهد الجملة والمجسم يتغيران فورياً',
      prediction: {
        question: 'إذا كان الفاعل مثنى مذكراً، فما هي علامة رفعه الصحيحة؟',
        options: [
          {
            text: 'الألف (مثال: حَضَرَ الطالبَانِ)',
            isCorrect: true
          },
          {
            text: 'الضمة (مثال: حَضَرَ الطالبُون)',
            isCorrect: false,
            isCommonMisconception: true,
            misconceptionFeedback: 'فخ شائع جداً! الضمة هي علامة رفع المفرد وجمع التكسير فقط، أما المثنى فيرفع بالألف دائماً.'
          },
          {
            text: 'الياء (مثال: حَضَرَ الطالبَيْن)',
            isCorrect: false,
            isCommonMisconception: false,
            misconceptionFeedback: 'الياء هي علامة النصب والجر في المثنى، وليست علامة الرفع.'
          }
        ],
        correctExplanation: 'المثنى يرفع بالألف وينصب ويجر بالياء. لذلك نقول: "تألّق الفارسَانِ" بالألف دائماً.',
        flapSecretNote: '💡 سر التفوق الوزاري: انتبه دائماً للنوتة الصوتية! إذا كان الفاعل هو من قام بالفعل فله الرفعة، وعلامته هنا الألف.'
      },
      causeEffect: {
        label: 'تغيير عدد الفاعلين (المعدود)',
        variableName: 'عدد الأشخاص',
        min: 1,
        max: 5,
        defaultValue: 2,
        step: 1,
        getLiveSentence: (count) => {
          const num = Number(count);
          if (num === 1) return 'حَضَرَ طَالِبٌ وَاحِدٌ نَشِيطٌ (فاعل مفرد مرفوع بالضمة)';
          if (num === 2) return 'حَضَرَ الطَّالِبَانِ النَّشِيطَانِ (فاعل مثنى مرفوع بالألف)';
          if (num >= 3 && num <= 10) return `حَضَرَ ${num} طُلاّبٍ نُشَطَاء (معدود جمع مجرور بالإضافة)`;
          return `حَضَرَ ${num} طَالِباً (تمييز مفرد منصوب)`;
        },
        getLiveDescription: (count) => `عدد النماذج في الكتاب ثلاثي الأبعاد: ${count} طلاب يتفاعلون مع الميزان النحوي.`
      }
    };
  }

  // 2. Science / Biology Detection
  if (
    combinedText.includes('خلية') || combinedText.includes('نبات') || combinedText.includes('حيوان') ||
    combinedText.includes('أحياء') || combinedText.includes('بكتيريا') || combinedText.includes('وراثة') ||
    combinedText.includes('جهاز') || combinedText.includes('تنفس') || combinedText.includes('دم') ||
    combinedText.includes('عضيات') || combinedText.includes('ميتوكوندريا')
  ) {
    return {
      subject: 'science',
      subjectTitle: 'علم الأحياء والاستكشاف المجهري',
      modelType: 'cell_biology',
      modelTitle: 'المجسم الحي للخلية الحية وعضياتها',
      modelSubtitle: 'انقر على النواة والغشاء وتدرّج في مستوى الطاقة',
      prediction: {
        question: 'ما هي العضية المسؤولة عن تحرير وتوليد الطاقة داخل الخلية الحية؟',
        options: [
          {
            text: 'الميتوكوندريا (بيوت الطاقة)',
            isCorrect: true
          },
          {
            text: 'النواة',
            isCorrect: false,
            isCommonMisconception: true,
            misconceptionFeedback: 'خطأ شائع جداً! النواة هي مركز التحكم الوراثي وليست مصنع الطاقة المباشر.'
          },
          {
            text: 'جهاز كولجي',
            isCorrect: false,
            isCommonMisconception: false,
            misconceptionFeedback: 'جهاز كولجي مسؤول عن الإفراز وتعديل البروتينات وليس توليد الطاقة.'
          }
        ],
        correctExplanation: 'الميتوكوندريا تسمى مصانع الطاقة الحيوية لأنها تقوم بعملية التنفس الخلوي وبناء جزيئات ATP.',
        flapSecretNote: '🔬 حقيقة مجهرية: كلما زاد نشاط الكائن الحي وعضلاته، زاد عدد الميتوكوندريا داخل خلاياه!'
      },
      causeEffect: {
        label: 'مستوى الطاقة والنشاط الخلوي',
        variableName: 'مستوى ATP',
        min: 1,
        max: 5,
        defaultValue: 3,
        step: 1,
        getLiveSentence: (val) => {
          const num = Number(val);
          if (num <= 2) return 'خلية في وضع سكون وخمول طاقي (نبض هادئ، إفراز محدود).';
          if (num === 3) return 'خلية في نشاط أيضي طبيعي متوازن (دوران متناسق للجزيئات).';
          return 'خلية في قمة النشاط الحيوي وانقسام البروتين (إشعاع طاقي كثيف وفعالية قصوى!).';
        },
        getLiveDescription: (val) => `معدل دوران جزيئات الطاقة: ${Number(val) * 20}% سرعة إضافية.`
      }
    };
  }

  // 3. Chemistry / Physics / Molecules Detection
  if (
    combinedText.includes('ذرة') || combinedText.includes('إلكترون') || combinedText.includes('كيمياء') ||
    combinedText.includes('تفاعل') || combinedText.includes('مدار') || combinedText.includes('عنصر') ||
    combinedText.includes('طاقة') || combinedText.includes('مغناطيس') || combinedText.includes('كهرباء') ||
    combinedText.includes('شحنة') || combinedText.includes('قوة')
  ) {
    return {
      subject: 'chemistry',
      subjectTitle: 'الكيمياء والفيزياء الذرية',
      modelType: 'atom_orbit',
      modelTitle: 'النموذج الذري الحركي ثلاثي الأبعاد',
      modelSubtitle: 'تحكم في عدد المدارات والإلكترونات وتأثير الشحنة',
      prediction: {
        question: 'ما هي الشحنة الكهربائية للجسيمات التي تدور في المدارات الخارجية للذرة؟',
        options: [
          {
            text: 'سالبة (الإلكترونات)',
            isCorrect: true
          },
          {
            text: 'موجبة',
            isCorrect: false,
            isCommonMisconception: true,
            misconceptionFeedback: 'خطأ يقع فيه الكثيرون! الشحنة الموجبة للبروتونات المستقرة داخل النواة، أما الإلكترونات الدوارة فشحنتها سالبة.'
          },
          {
            text: 'متعادلة (بلا شحنة)',
            isCorrect: false,
            isCommonMisconception: false,
            misconceptionFeedback: 'الجسيمات المتعادلة هي النيوترونات داخل النواة.'
          }
        ],
        correctExplanation: 'الإلكترونات سالبة الشحنة وتدور بسرعة هائلة حول النواة الموجبة، مما يحافظ على استقرار الذرة.',
        flapSecretNote: '⚡ سر تجاذب الذرة: التوازن الدقيق بين قوة جذب النواة الموجبة وقوة الطرد المركزي للإلكترون السريع.'
      },
      causeEffect: {
        label: 'العدد الذري وعدد الإلكترونات',
        variableName: 'العدد الذري (Z)',
        min: 1,
        max: 8,
        defaultValue: 3,
        step: 1,
        getLiveSentence: (val) => {
          const num = Number(val);
          const elements: Record<number, string> = {
            1: 'عنصر الهيدروجين (H) - إلكترون واحد في المدار الأول',
            2: 'عنصر الهيليوم (He) - مدار مكتمل ومستقر تماماً (غاز نبيل)',
            3: 'عنصر الليثيوم (Li) - بداية المدار الثاني وإلكترون تكافؤ نشط',
            4: 'عنصر البريليوم (Be) - إلكترونان في الغلاف الخارجي',
            5: 'عنصر البورون (B) - ثلاثة إلكترونات تكافؤ',
            6: 'عنصر الكربون (C) - عماد الكيمياء العضوية بأربعة روابط',
            7: 'عنصر النيتروجين (N) - خمسة إلكترونات في الغلاف الخارجي',
            8: 'عنصر الأكسجين (O) - ثمانية إلكترونات وسالبية كهربية عالية'
          };
          return elements[num] || `عنصر ذري برقم ${num}`;
        },
        getLiveDescription: (val) => `المدارات النشطة: ${Number(val) > 2 ? 'مداران (K و L)' : 'مدار واحد (K)'} | تدور الجسيمات في الفضاء ثلاثي الأبعاد.`
      }
    };
  }

  // 4. Mathematics / Geometry Detection
  if (
    combinedText.includes('مثلث') || combinedText.includes('مربع') || combinedText.includes('زاوية') ||
    combinedText.includes('مساحة') || combinedText.includes('محيط') || combinedText.includes('حجم') ||
    combinedText.includes('دائرة') || combinedText.includes('هندسة') || combinedText.includes('رياضيات') ||
    combinedText.includes('كسور') || combinedText.includes('نسبة')
  ) {
    return {
      subject: 'math',
      subjectTitle: 'الرياضيات والمجسمات الفراغية',
      modelType: 'geometry_shape',
      modelTitle: 'مختبر المجسمات الهندسية الفراغي',
      modelSubtitle: 'غيّر الأبعاد واحسب الأوجه والزوايا والأحجام حياً',
      prediction: {
        question: 'إذا ضاعفنا طول ضلع المكعب، فكم مرة يتضاعف حجمه الكلي؟',
        options: [
          {
            text: '8 مرات (2 × 2 × 2)',
            isCorrect: true
          },
          {
            text: 'مرتين فقط',
            isCorrect: false,
            isCommonMisconception: true,
            misconceptionFeedback: 'الفخ الأكثر انتشاراً! التضاعف مرتين ينطبق على الطول فقط، بينما الحجم ثلاثي الأبعاد يتضاعف بالتكعيب (2³ = 8).'
          },
          {
            text: '4 مرات',
            isCorrect: false,
            isCommonMisconception: false,
            misconceptionFeedback: '4 مرات تنطبق على المساحة السطحية (2² = 4)، وليس على الحجم ثلاثي الأبعاد.'
          }
        ],
        correctExplanation: 'الحجم = الطول × العرض × الارتفاع. عند مضاعفة كل بُعد، نضرب 2 × 2 × 2 = 8 مرات.',
        flapSecretNote: '📐 قاعدة بصرية: المكعب الجديد يمكنه احتواء ثمانية مكعبات بالحجم الأصلي تماماً!'
      },
      causeEffect: {
        label: 'طول ضلع المجسم الفراغي',
        variableName: 'طول الضلع (L)',
        min: 1,
        max: 4,
        defaultValue: 2,
        step: 1,
        getLiveSentence: (val) => {
          const l = Number(val);
          const area = 6 * l * l;
          const vol = l * l * l;
          return `مكعب بطول ضلع (${l} سم): المساحة السطحية = ${area} سم² | الحجم الفراغي = ${vol} سم³`;
        },
        getLiveDescription: (val) => `المكعب ثلاثي الأبعاد ينمو فراغياً بمعدل (${Number(val)}³) أمامك.`
      }
    };
  }

  // 5. Default Universal Config (General Knowledge / Literature / Philosophy)
  return {
    subject: 'general',
    subjectTitle: 'المعرفة التفاعلية والحوار الفكري',
    modelType: 'water_cycle',
    modelTitle: 'الكتاب الحي التفاعلي ثلاثي الأبعاد',
    modelSubtitle: 'تفاعل مع أفكار الدرس واستكشف العلاقات السببية والمفاهيم المحورية',
    prediction: {
      question: page?.quiz?.[0]?.question || 'ما هي الركيزة الأساسية والنتيجة المحورية المستفادة من هذا الدرس؟',
      options: [
        {
          text: page?.quiz?.[0]?.options?.[0] || 'الاستنتاج التطبيقي المباشر والمطابقة المنهجية',
          isCorrect: true
        },
        {
          text: page?.quiz?.[0]?.options?.[1] || 'الحفظ الآلي دون فهم العلاقات السببية',
          isCorrect: false,
          isCommonMisconception: true,
          misconceptionFeedback: 'الفخ المنتشر: الحفظ السطحي يتبدد سريعاً، بينما ربط السبب بالنتيجة يرسخ في الذاكرة للأبد.'
        },
        {
          text: page?.quiz?.[0]?.options?.[2] || 'تجاوز المفاهيم الجوهرية والتركيز على الهامش',
          isCorrect: false,
          isCommonMisconception: false,
          misconceptionFeedback: 'التركيز على الفكرة الأساسية هو مفتاح استيعاب الدرس بالكامل.'
        }
      ],
      correctExplanation: page?.quiz?.[0]?.explanation || 'الفهم التفاعلي باللمس والتجربة يضمن بقاء أثر التعلم ويصنع الفارق في الاستيعاب.',
      flapSecretNote: '✨ إضاءة بيرق: لا شيء يثبت في ذهن الطالب مثل تجربة يبنيها بيديه ويرى نتيجتها بأم عينيه.'
    },
    causeEffect: {
      label: 'مستوى التركيز وعمق التفاعل',
      variableName: 'درجة الاستيعاب',
      min: 1,
      max: 5,
      defaultValue: 3,
      step: 1,
      getLiveSentence: (val) => {
        const num = Number(val);
        if (num <= 2) return 'قراءة أولية تمهيدية: تثبيت المفردات الأساسية وبناء التصور الذهني.';
        if (num === 3 || num === 4) return 'استيعاب تطبيقي نشط: ربط الأفكار واستنتاج القواعد من النماذج الحية.';
        return 'إتقان استثنائي وعمق معرفي: القدرة على حل أصعب التحديات وتفسير الحالات المعقدة!';
      },
      getLiveDescription: (val) => `مستوى النشاط التفاعلي للنموذج: ${Number(val) * 20}% عمق إدراكي.`
    }
  };
}
