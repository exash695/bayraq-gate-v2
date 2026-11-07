import { LivingBookLesson } from './livingBookTypes';

export const INITIAL_LIVING_BOOK_LESSONS: LivingBookLesson[] = [
  {
    id: 'lesson_english_have_has',
    title: 'English: have / has & Parts of the Body',
    subject: 'اللغة الإنكليزية',
    grade: 'الأول متوسط',
    unit: 'Unit 1: Lesson 8',
    lessonNumber: 'Lesson 8',
    status: 'published',
    publishedClasses: ['الصف الأول - أ', 'الصف الأول - ب'],
    coverColor: '#0e8c8c',
    coverGradient: 'from-teal-600 via-emerald-800 to-slate-950',
    coverIcon: '👾',
    totalXp: 220,
    userProgressPercent: 100,
    userEarnedXp: 220,
    lastReadPageIndex: 0,
    confidence: 1.0,
    standaloneHtmlUrl: '/assets/aistudio/living_book_have_has_774807be.html',
    book_issues: [],
    extraction: {
      terms: ['have', 'has', 'legs', 'arms', 'eyes', 'head', 'nose'],
      facts: [
        'He, She, It take has.',
        'I, You, We, They take have.',
        'Plural nouns add -s (1 leg -> 2 legs).'
      ],
      formulas: ['Subject + have/has + number + body part'],
      examples: ['He has 2 legs.', 'They have 2 eyes.'],
      unclear: []
    },
    pages: [
      {
        id: 'p1_intro',
        pageNumber: 1,
        source: 8,
        type: 'intro',
        title: 'What will we learn? (ماذا سنتعلّم؟)',
        subtitle: 'English for Iraq - Unit 1 Lesson 8',
        content: 'نقول ماذا يملك كل واحد منّا: كم رِجلاً وكم عيناً. He / She / It تأخذ has بينما I / You / We / They تأخذ have.',
        ltrSnippet: 'He has 2 legs. / They have 2 eyes.',
        visual_spec: 'مخطط كائن فضائي ومقارنة لونية بين أشكال have و has.'
      },
      {
        id: 'p2_model_count',
        pageNumber: 2,
        source: 8,
        type: 'model',
        subType: 'explore',
        title: "Let's count! (استمع، أشِر وقل)",
        subtitle: 'Listen, point and say',
        content: 'اختر مخلوقاً واضغط على أجزاء جسمه لعدّها وسماع نطق الجملة بالإنجليزية.',
        ltrSnippet: 'It has 4 arms. / It has 2 legs.',
        modelType: 'sentence_builder'
      },
      {
        id: 'p3_predict',
        pageNumber: 3,
        source: 8,
        type: 'predict',
        title: 'Predict: It has 1 leg. Who is it?',
        content: 'توقع أي من المخلوقات يملك رجلاً واحدة فقط ثم ارفع اللسان لتكتشف الإجابة.',
        prediction: {
          question: 'It has 1 leg. Who is it?',
          hint: 'انظر لأرجل المخلوقات الثلاثة',
          options: [
            { text: 'Number 1', isCorrect: false, why: 'المخلوق 1 له 2 legs وليس رجلاً واحدة.' },
            { text: 'Number 2', isCorrect: false, why: 'المخلوق 2 له 4 legs وليس رجلاً واحدة.' },
            { text: 'Number 3', isCorrect: true, why: 'المخلوق 3 له رجلاً واحدة فقط.' }
          ],
          correctExplanation: 'أحسنت! المخلوق رقم 3 يملك رجلاً واحدة.',
          flapSecretNote: 'It has 1 leg.'
        }
      },
      {
        id: 'p4_subject_machine',
        pageNumber: 4,
        source: 8,
        type: 'model',
        subType: 'control',
        title: 'The Subject Machine (has or have?)',
        content: 'من يتكلم؟ اختر الضمير وشاهد كيف تتحول الجملة والشخصية فورياً.',
        ltrSnippet: 'He/She/It -> has | I/You/We/They -> have',
        modelType: 'sentence_builder'
      },
      {
        id: 'p5_build_monster',
        pageNumber: 5,
        source: 8,
        type: 'model',
        subType: 'live_build',
        title: 'My Monster (ابنِ مخلوقك الخاص)',
        content: 'زد أو أنقص الأرجل والعيون والأذرع وشاهد الجملة تتغير بين المفرد والجمع.',
        ltrSnippet: '1 leg -> 2 legs',
        modelType: 'sentence_builder'
      },
      {
        id: 'p6_predict_verb',
        pageNumber: 6,
        source: 8,
        type: 'predict',
        title: 'Predict: He ___ 2 legs',
        content: 'ما الفعل الصحيح مع الضمير He؟',
        prediction: {
          question: 'He ___ 2 legs.',
          hint: 'تذكر الضمير المفرد المذكر',
          options: [
            { text: 'He have 2 legs.', isCorrect: false, why: 'خطأ شائع: مع he نستعمل has وليس have.' },
            { text: 'He has 2 legs.', isCorrect: true, why: 'صحيح! he/she/it تأخذ دائماً has.' },
            { text: 'He haves 2 legs.', isCorrect: false, why: 'لا توجد كلمة haves في اللغة الإنجليزية.' }
          ],
          correctExplanation: 'He has 2 legs.',
          flapSecretNote: 'He + has'
        }
      },
      {
        id: 'p7_practice',
        pageNumber: 7,
        source: 9,
        type: 'practice',
        title: 'Activity Book: Write have or has',
        content: 'حل تمرين كراس النشاط واختر الفعل المناسب لكل جملة من الجمل الست.',
        ltrSnippet: '1. He has 2 legs. 2. I have 1 nose...'
      },
      {
        id: 'p8_summary',
        pageNumber: 8,
        source: 9,
        type: 'summary',
        title: 'Spell it! & Lesson Summary',
        content: 'هجاء الكلمات الأساسية: is, have, has, what ومراجعة إحصاءات الإتقان.',
        ltrSnippet: 'is · have · has · what'
      }
    ],
    reports: {
      completionRate: 94,
      firstAttemptAccuracy: 88,
      totalStudentsCompleted: 42,
      totalAttempts: 48,
      mostCommonMisconception: {
        questionText: 'He ___ 2 legs.',
        misconceptionText: 'He have 2 legs.',
        why: 'الخلط بين have و has عند استخدام ضمائر المفرد الغائب.',
        frequencyPercent: 28
      },
      questionsBreakdown: [
        {
          pageNumber: 3,
          question: 'It has 1 leg. Who is it?',
          firstAttemptAccuracy: 92,
          optionsCounts: [
            { text: 'Number 3', count: 39, percent: 92 },
            { text: 'Number 1', count: 2, percent: 5, isMisconception: true },
            { text: 'Number 2', count: 1, percent: 3, isMisconception: true }
          ]
        },
        {
          pageNumber: 6,
          question: 'He ___ 2 legs.',
          firstAttemptAccuracy: 72,
          optionsCounts: [
            { text: 'He has 2 legs.', count: 30, percent: 72 },
            { text: 'He have 2 legs.', count: 12, percent: 28, isMisconception: true }
          ]
        }
      ],
      strugglingStudents: [
        {
          studentId: 'st_104',
          name: 'كرار حيدر جاسم',
          grade: 'الأول متوسط',
          section: 'أ',
          errorCount: 3,
          misconceptionsEncountered: ['He have', 'He haves'],
          lastActivity: 'منذ ساعتين'
        }
      ]
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'lesson_arabic_muthanna',
    title: 'إعراب المثنى وعلامات الفاعل في الجملة الفعلية',
    subject: 'اللغة العربية',
    grade: 'الثالث متوسط',
    unit: 'الوحدة الأولى: قواعد النحو وميزان الإعراب',
    lessonNumber: 'الدرس الثاني',
    status: 'published',
    publishedClasses: ['الصف الثالث - أ', 'الصف الثالث - ب'],
    coverColor: '#0284c7',
    coverGradient: 'from-sky-700 via-indigo-900 to-slate-950',
    coverIcon: '📖',
    totalXp: 180,
    userProgressPercent: 75,
    userEarnedXp: 135,
    lastReadPageIndex: 3,
    confidence: 0.98,
    book_issues: [],
    extraction: {
      terms: ['المثنى', 'علامة الرفع الألف', 'كسر نون المثنى', 'الفاعل'],
      facts: ['يرفع المثنى بالألف وينصب ويجر بالياء دائماً.', 'نون المثنى مكسورة دائماً لفظاً ولا علاقة لها بالإعراب.'],
      formulas: ['الفعل + الفاعل المثنى (اسم + انِ) + المفعول'],
      examples: ['تفوق الطالبانِ في الامتحانِ', 'كرّم المدير الفائزينِ'],
      unclear: []
    },
    pages: [
      {
        id: 'p1_intro',
        pageNumber: 1,
        source: 14,
        type: 'intro',
        title: 'المدخل النحوي: ما هو المثنى في لغة الضاد؟',
        subtitle: 'الصفحة 14 من كتاب قواعد اللغة العربية',
        content: 'المثنى هو كل اسم دلّ على اثنين أو اثنتين بزيادة ألف ونون مكسورة في حالة الرفع، أو ياء ونون مكسورة في حالتي النصب والجر. الفاعل دائماً حكمه الرفع، فإذا كان مثنى رُفع بالألف.',
        ltrSnippet: 'اسم + انِ = مرفوع بالألف',
        visual_spec: 'ميزان إعرابي نحوي تتدلى منه كلمتان تتوازنان مع علامة الألف الصاعدة.'
      },
      {
        id: 'p2_model_explore',
        pageNumber: 2,
        source: 14,
        type: 'model',
        subType: 'explore',
        title: 'المجسم الفراغي للميزان الإعرابي',
        subtitle: 'استكشاف تفاعلي لأركان الجملة',
        content: 'شاهد تفاعل الفعل مع الفاعل في الفضاء الثلاثي. عند رفع الفاعل يضيء محور الألف الأخضر.',
        modelType: 'parse',
        nodes: [
          {
            id: 'n_verb',
            label: 'الفعل (تَفَوَّقَ)',
            sublabel: 'ماضٍ مبني على الفتح',
            role: 'cause',
            shape: 'polyhedron',
            position: [-1.6, 1.2, 0],
            color: '#38bdf8',
            description: 'الحدث المؤسس للجملة',
            significance: 'يطلب فاعلاً مرفوعاً ينسب إليه الفعل'
          },
          {
            id: 'n_subject',
            label: 'الفاعل (الطالبانِ)',
            sublabel: 'فاعل مرفوع وعلامة رفعه الألف',
            role: 'core',
            shape: 'crystal',
            position: [0, 1.5, 0],
            color: '#10b981',
            description: 'الركن المرفوع دائماً',
            significance: 'الألف علامة إعراب فرعية نائبة عن الضمة'
          },
          {
            id: 'n_nun',
            label: 'النون المكسورة (نِ)',
            sublabel: 'عوض عن التنوين',
            role: 'effect',
            shape: 'sphere',
            position: [1.6, 1.0, 0],
            color: '#f59e0b',
            description: 'نون مكسورة عوضاً عن التنوين في الاسم المفرد',
            significance: 'الكسرة هنا ليست علامة جر إطلاقاً بل علامة بناء للنون'
          }
        ],
        links: [
          { fromNodeId: 'n_verb', toNodeId: 'n_subject', color: '#38bdf8', relationType: 'causal', label: 'يسند إلى' },
          { fromNodeId: 'n_subject', toNodeId: 'n_nun', color: '#10b981', relationType: 'structural', label: 'تتصل به' }
        ]
      },
      {
        id: 'p3_predict',
        pageNumber: 3,
        source: 15,
        type: 'predict',
        title: 'توقّع ثم اكتشف: مأزق نون المثنى',
        subtitle: 'كشف الخطأ الشائع الأكثر تكراراً بالامتحانات الوزارية',
        content: 'في جملة (شارك المتسابقانِ في السباقِ)، ما هي علامة رفع الفاعل (المتسابقانِ)؟',
        prediction: {
          question: 'ما هي علامة رفع الفاعل في جملة: (شارك المتسابقانِ)؟',
          hint: 'انتبه! لا تخلط بين حركة الحرف الأخير وحرف الإعراب الدال على التثنية.',
          options: [
            {
              text: 'الألف؛ لأنه مثنى.',
              isCorrect: true,
              why: 'المثنى يرفع بالألف نيابة عن الضمة باتفاق النحاة.'
            },
            {
              text: 'الكسرة؛ لأن النون مكسورة (المتسابقانِ).',
              isCorrect: false,
              isCommonMisconception: true,
              why: 'يظن أكثر من 40% من الطلاب أن الكسرة على النون هي علامة إعراب، بينما هي حركة ملازمة لبنية نون المثنى للتمييز بينها وبين نون الجمع المفتوحة.',
              misconception_basis: 'كتاب المنهج',
              misconceptionFeedback: 'خطأ شائع جداً! الكسرة على النون ليست علامة إعراب، بل علامة بناء لحرف النون، والألف هي علامة الرفع.'
            },
            {
              text: 'الضمة المقدرة على الألف.',
              isCorrect: false,
              why: 'المثنى معرب بالحروف لا بالحركات المقدرة.'
            }
          ],
          correctExplanation: 'علامة رفع المثنى هي الألف دائماً. أما الكسرة تحت النون فهي للتفريق بين نون المثنى ونون جمع المذكر السالم.',
          flapSecretNote: 'القاعدة الذهبية: نون المثنى مكسورة دائماً (الطالبانِ)، ونون الجمع مفتوحة دائماً (المسلمونَ) ولا شأن لحركتيهما بالإعراب!'
        }
      },
      {
        id: 'p4_model_control',
        pageNumber: 4,
        source: 16,
        type: 'model',
        subType: 'control',
        title: 'متحكم السبب والنتيجة: تغير العدد الإعرابي',
        subtitle: 'حرّك المؤشر لمشاهدة تحول حركة الفاعل وصورته الحية',
        content: 'غيّر عدد الفاعلين من 1 إلى 3 وشاهد تبدل العلامة الإعرابية وشكل المجسم فورياً.',
        modelType: 'parse',
        variableController: {
          label: 'عدد الفاعلين في الجملة',
          variableName: 'count',
          min: 1,
          max: 3,
          defaultValue: 2,
          step: 1,
          steps: [
            {
              value: 1,
              statement: 'حَضَرَ المُعَلِّمُ (مفرد: مرفوع بالضمة الظاهرة)',
              description: 'المفرد يرفع بالحركة الأصلية (الضمة).',
              sceneScale: 1.0,
              activeColor: '#00f0ff'
            },
            {
              value: 2,
              statement: 'حَضَرَ المُعَلِّمَانِ (مثنى: مرفوع بالألف)',
              description: 'المثنى ينتقل من الحركات إلى الحروف ويرفع بالألف.',
              sceneScale: 1.35,
              activeColor: '#10b981'
            },
            {
              value: 3,
              statement: 'حَضَرَ المُعَلِّمُونَ (جمع مذكر سالم: مرفوع بالواو)',
              description: 'جمع المذكر السالم يرفع بالواو وتفتح نونه.',
              sceneScale: 1.6,
              activeColor: '#f59e0b'
            }
          ]
        }
      },
      {
        id: 'p5_practice',
        pageNumber: 5,
        source: 17,
        type: 'practice',
        title: 'تمرين الكتاب الوزاري: تصحيح الخطأ',
        subtitle: 'التمرين الثالث ص 17 من كتاب المنهج المعتمد',
        content: 'وردت في إحدى الإجابات جملة: (ألقى الشاعرينِ قصيدتينِ رائعتينِ). حدد الخطأ وصححه.',
        prediction: {
          question: 'ما هو التصحيح النحوي الدقيق لجملة: (ألقى الشاعرينِ قصيدتينِ)؟',
          hint: 'الفاعل وقع عليه فعل الإلقاء، فما موقعه الإعرابي وما علامة رفعه إذا كان مثنى؟',
          options: [
            {
              text: 'ألقى الشاعرانِ قصيدتينِ؛ لأن الفاعل مثنى فيرفع بالألف.',
              isCorrect: true,
              why: 'الفاعل مرفوع وعلامة رفعه الألف، أما المفعول به فيبقى منصوباً بالياء (قصيدتينِ).'
            },
            {
              text: 'ألقى الشاعرينِ قصيدتانِ؛ بتبديل علامتي الفاعل والمفعول.',
              isCorrect: false,
              isCommonMisconception: true,
              why: 'يقع الطالب في الخطأ الشائع باعتبار ما بعد الفعل منصوباً تلقائياً بدون تمييز المعنى.',
              misconception_basis: 'كتاب المنهج',
              misconceptionFeedback: 'خطأ! لا يجوز نصب الفاعل وجعل المفعول به مرفوعاً.'
            },
            {
              text: 'ألقى الشاعرون قصيدتان.',
              isCorrect: false,
              why: 'الجملة الأصلية مثنى ولا مبرر لتحويلها إلى جمع غير منضبط.'
            }
          ],
          correctExplanation: 'الفاعل حقّه الرفع بالألف: (الشاعرانِ)، والمفعول حقّه النصب بالياء: (قصيدتينِ).',
          flapSecretNote: 'ملاحظة الفحص السريع: اسأل نفسك دائماً: من الذي ألقى؟ الشاعرانِ (فاعل مرفوع بالألف).'
        }
      },
      {
        id: 'p6_summary',
        pageNumber: 6,
        source: 18,
        type: 'summary',
        title: 'خلاصة الدرس وبوصلة الإتقان',
        subtitle: 'ملخص المفاهيم والنتائج',
        content: 'المثنى يرفع بالألف وينصب ويجر بالياء. نون المثنى مكسورة دائماً ولا علاقة لها بالإعراب. الفاعل لا يكون إلا مرفوعاً.',
        ltrSnippet: 'رفع: ا | نصب/جر: ي',
        visual_spec: 'درع الإتقان الذهبي يشتمل على خلاصة القواعد مع خاتم إكمال الدرس.'
      }
    ],
    reports: {
      completionRate: 88,
      firstAttemptAccuracy: 72,
      totalStudentsCompleted: 44,
      totalAttempts: 68,
      mostCommonMisconception: {
        questionText: 'ما هي علامة رفع الفاعل في جملة: (شارك المتسابقانِ)؟',
        misconceptionText: 'الكسرة؛ لأن النون مكسورة (المتسابقانِ)',
        why: 'الخلط بين حركة بناء النون العارضة وعلامة إعراب المثنى بالحروف.',
        frequencyPercent: 41
      },
      questionsBreakdown: [
        {
          pageNumber: 3,
          question: 'ما هي علامة رفع الفاعل في جملة: (شارك المتسابقانِ)؟',
          firstAttemptAccuracy: 59,
          optionsCounts: [
            { text: 'الألف؛ لأنه مثنى.', count: 35, percent: 59 },
            { text: 'الكسرة؛ لأن النون مكسورة.', count: 24, percent: 41, isMisconception: true },
            { text: 'الضمة المقدرة على الألف.', count: 0, percent: 0 }
          ]
        },
        {
          pageNumber: 5,
          question: 'التصحيح النحوي لجملة: (ألقى الشاعرينِ قصيدتينِ)؟',
          firstAttemptAccuracy: 84,
          optionsCounts: [
            { text: 'ألقى الشاعرانِ قصيدتينِ.', count: 57, percent: 84 },
            { text: 'ألقى الشاعرينِ قصيدتانِ.', count: 11, percent: 16, isMisconception: true }
          ]
        }
      ],
      strugglingStudents: [
        {
          studentId: 'std_101',
          name: 'كرار حيدر علي',
          grade: 'الثالث متوسط - أ',
          errorCount: 3,
          misconceptionsEncountered: ['الكسرة علامة إعراب نون المثنى'],
          lastActivity: 'قبل 25 دقيقة'
        },
        {
          studentId: 'std_102',
          name: 'زينب ميثم كاظم',
          grade: 'الثالث متوسط - ب',
          errorCount: 2,
          misconceptionsEncountered: ['خلط الفاعل والمفعول في التثنية'],
          lastActivity: 'اليوم 10:14 ص'
        }
      ]
    },
    createdAt: '2026-10-25T10:00:00Z',
    updatedAt: '2026-10-31T09:30:00Z'
  },
  {
    id: 'lesson_bio_plasma_membrane',
    title: 'تركيب الغشاء البلازمي والنموذج الفسيفسائي السائل',
    subject: 'علم الأحياء',
    grade: 'السادس الإعدادي',
    unit: 'الفصل الأول: الخلية',
    lessonNumber: 'الدرس الأول',
    status: 'published',
    publishedClasses: ['السادس العلمي - قاعة 1', 'السادس العلمي - قاعة 2'],
    coverColor: '#059669',
    coverGradient: 'from-emerald-700 via-teal-900 to-slate-950',
    coverIcon: '🧬',
    totalXp: 210,
    userProgressPercent: 100,
    userEarnedXp: 210,
    lastReadPageIndex: 6,
    confidence: 0.99,
    book_issues: [],
    extraction: {
      terms: ['الغشاء البلازمي', 'طبقتان من الدهون المفسفرة', 'طرف أليف للماء', 'طرف نافر للماء', 'الجزيئات البروتينية'],
      facts: ['الغشاء البلازمي غشاء خلوي نصف ناضح يحيط بالسيتوبلازم في الخلايا بدائية وحقيقية النواة.', 'يتألف كيميائياً من طبقتين رقيقتين من جزيئات الدهون المفسفرة تتخللهما جزيئات بروتينية تسمح بمرور المواد.'],
      formulas: [],
      examples: ['نفاذية الجزيئات عبر القنوات البروتينية الناقلة'],
      unclear: []
    },
    pages: [
      {
        id: 'bio_p1',
        pageNumber: 1,
        source: 11,
        type: 'intro',
        title: 'المدخل الخلوي: ماهية الغشاء البلازمي',
        subtitle: 'الصفحة 11 من كتاب الأحياء للسادس العلمي',
        content: 'الغشاء البلازمي هو غشاء حيوي رقيق نصف ناضح يحيط بالخلية ويحافظ على ثبات بيئتها الداخلية. يتركب كيميائياً من طبقتين من الدهون المفسفرة تتخللهما جزيئات بروتينية تنظم حركة المواد.',
        ltrSnippet: 'Phospholipid Bilayer + Proteins',
        visual_spec: 'مقطع هولوجرامي مجهري يوضح الطبقة المزدوجة لجزيئات الفوسفوليبيد مع بروتينات مغروسة.'
      },
      {
        id: 'bio_p2',
        pageNumber: 2,
        source: 11,
        type: 'model',
        subType: 'explore',
        title: 'المجسم الفراغي ثلاثي الأبعاد للغشاء',
        subtitle: 'استكشاف الأطراف الأليفة والنافرة للماء',
        content: 'انقر على الرؤوس الفسفورية الخارجية أو الذيول الهيدروكربونية الداخلية لمشاهدة دور كل منها في عزل الماء.',
        modelType: 'layers',
        nodes: [
          {
            id: 'n_hydrophilic',
            label: 'الرؤوس الأليفة للماء (Hydrophilic)',
            sublabel: 'تتجه نحو الخارج والداخل المائي',
            role: 'core',
            shape: 'sphere',
            position: [0, 1.6, 0],
            color: '#34d399',
            description: 'أقطاب مفسفرة محبة للماء تواجه السيتوبلازم والبيئة المحيطة',
            significance: 'تتفاعل بيسر مع المحاليل المائية المحيطة'
          },
          {
            id: 'n_hydrophobic',
            label: 'الذيول النافرة للماء (Hydrophobic)',
            sublabel: 'تتجه نحو الداخل المزدوج',
            role: 'pillar',
            shape: 'torus',
            position: [0, 0.9, 0],
            color: '#f59e0b',
            description: 'سلاسل الأحماض الدهنية غير القطبية التي تتلاقى داخلياً',
            significance: 'تشكل حاجزاً يمنع المرور العشوائي للأيونات والجزيئات الذائبة'
          },
          {
            id: 'n_protein',
            label: 'الجزيئات البروتينية الناقلة',
            sublabel: 'تخترق سمك الطبقتين',
            role: 'cause',
            shape: 'polyhedron',
            position: [1.7, 1.2, 0],
            color: '#06b6d4',
            description: 'قنوات ومضخات مسؤولة عن النفاذية الاختيارية',
            significance: 'تتحكم بعبور الأيونات والسكريات عبر الغشاء'
          }
        ],
        links: [
          { fromNodeId: 'n_hydrophilic', toNodeId: 'n_hydrophobic', color: '#10b981', relationType: 'structural', label: 'ترتبط بـ' },
          { fromNodeId: 'n_protein', toNodeId: 'n_hydrophilic', color: '#06b6d4', relationType: 'causal', label: 'تتخلل' }
        ]
      },
      {
        id: 'bio_p3',
        pageNumber: 3,
        source: 12,
        type: 'predict',
        title: 'توقّع ثم اكشف: وظيفة الجزيئات البروتينية',
        subtitle: 'الخطأ الشائع الأكثر تكراراً في أسئلة الدور الأول الوزارية',
        content: 'ما هو الدور المباشر للجزيئات البروتينية المغمورة في الغشاء البلازمي؟',
        prediction: {
          question: 'ما الوظيفة الأساسية للجزيئات البروتينية في الغشاء البلازمي؟',
          hint: 'تذكر اسم النموذج: الفسيفسائي السائل وكيف تعبر المواد ذات الحجم الأكبر من بين الفوسفوليبيد.',
          options: [
            {
              text: 'تسمح أو تتحكم بمرور المواد وجزيئات الغذاء إلى داخل وخارج الخلية.',
              isCorrect: true,
              why: 'البروتينات تعمل كقنوات ومستقبلات ناقلة تنظم حركة المواد بانتخابية.'
            },
            {
              text: 'تمنح الخلية صلابتها وقوتها الميكانيكية مثل جدار الخلية.',
              isCorrect: false,
              isCommonMisconception: true,
              why: 'يخلط 38% من طلبة السادس بين الجدار الخلوي السليولوزي السميك في النباتات وبين الغشاء البلازمي المرن نصف الناضح.',
              misconception_basis: 'كتاب المنهج',
              misconceptionFeedback: 'انتبه! الصلابة والقوة وظيفة الجدار الخلوي وليس الغشاء البلازمي، فالغشاء مرن ونصف ناضح.'
            },
            {
              text: 'تنتج الطاقة اللازمة لانقسام الخلية.',
              isCorrect: false,
              why: 'إنتاج الطاقة وظيفة المايتوكوندريا حصراً.'
            }
          ],
          correctExplanation: 'الجزيئات البروتينية هي بوابات نفاذية اختيارية تسمح بمرور المواد المنحلة التي تعجز الذيول الدهنية عن تمريرها.',
          flapSecretNote: 'الفارق الامتحاني الحاسم: الجدار الخلوي = تام النفاذية وصلب وميت (سليولوز). الغشاء البلازمي = نصف ناضح، حيوي، ومرن (دهون مفسفرة وبروتين).'
        }
      },
      {
        id: 'bio_p4',
        pageNumber: 4,
        source: 13,
        type: 'model',
        subType: 'control',
        title: 'متحكم النفاذية الخلوية',
        subtitle: 'تأثير تركيز المحلول على نفاذ الماء عبر الغشاء',
        content: 'غيّر تركيز المحلول الخارجي وشاهد تغير انكماش أو انتفاخ الخلية في مشهد ثلاثي الأبعاد حي.',
        modelType: 'layers',
        variableController: {
          label: 'تركيز المحلول الخارجي',
          variableName: 'tonicity',
          min: 1,
          max: 3,
          defaultValue: 2,
          step: 1,
          steps: [
            {
              value: 1,
              statement: 'محلول واطئ التركيز (Hypotonic): دخول الماء وانتفاخ الخلية',
              description: 'يدخل الماء بسرعة مما يسبب انتفاخ الخلية وكبرها.',
              sceneScale: 1.5,
              activeColor: '#38bdf8'
            },
            {
              value: 2,
              statement: 'محلول متعادل التركيز (Isotonic): توازن الضغط التناضحي',
              description: 'تتساوى كمية الماء الداخلة والخارجة دون تغير الحجم.',
              sceneScale: 1.0,
              activeColor: '#10b981'
            },
            {
              value: 3,
              statement: 'محلول عالي التركيز (Hypertonic): خروج الماء وانكماش الغشاء (البلزمة)',
              description: 'يخرج الماء نحو الخارج فتنكمش الخلية ويبتعد الغشاء عن الجدار.',
              sceneScale: 0.7,
              activeColor: '#f43f5e'
            }
          ]
        }
      },
      {
        id: 'bio_p5',
        pageNumber: 5,
        source: 13,
        type: 'summary',
        title: 'خلاصة الغشاء البلازمي',
        subtitle: 'المفاهيم المركزية للامتحان الوزاري',
        content: 'الغشاء البلازمي نصف ناضح يتألف من طبقتين من الدهون المفسفرة ذات نهايات أليفة ونافرة للماء، مع بروتينات مسؤولة عن التحكم بالعبور.',
        ltrSnippet: 'Selective Permeability',
        visual_spec: 'مخطط تلخيصي مجسم يربط طبقات الفوسفوليبيد بوظائف النقل والبلزمة.'
      }
    ],
    reports: {
      completionRate: 94,
      firstAttemptAccuracy: 81,
      totalStudentsCompleted: 58,
      totalAttempts: 74,
      mostCommonMisconception: {
        questionText: 'ما الوظيفة الأساسية للجزيئات البروتينية في الغشاء البلازمي؟',
        misconceptionText: 'تمنح الخلية صلابتها وقوتها الميكانيكية مثل جدار الخلية',
        why: 'الخلط المعتاد بين الغشاء البلازمي الحيوي الرقيق والجدار الخلوي السليولوزي الصلب.',
        frequencyPercent: 32
      },
      questionsBreakdown: [
        {
          pageNumber: 3,
          question: 'ما الوظيفة الأساسية للجزيئات البروتينية في الغشاء البلازمي؟',
          firstAttemptAccuracy: 81,
          optionsCounts: [
            { text: 'تسمح أو تتحكم بمرور المواد.', count: 47, percent: 81 },
            { text: 'تمنح الخلية صلابتها وقوتها.', count: 11, percent: 19, isMisconception: true }
          ]
        }
      ],
      strugglingStudents: [
        {
          studentId: 'std_201',
          name: 'مرتضى عمار خضير',
          grade: 'السادس العلمي - قاعة 1',
          errorCount: 2,
          misconceptionsEncountered: ['الخلط بين الجدار الخلوي والغشاء البلازمي'],
          lastActivity: 'أمس 04:30 م'
        }
      ]
    },
    createdAt: '2026-10-26T14:00:00Z',
    updatedAt: '2026-10-31T11:00:00Z'
  },
  {
    id: 'lesson_phys_faraday',
    title: 'قانون فراداي وتوليد القوة الدافعة الكهربائية الحركية',
    subject: 'الفيزياء',
    grade: 'السادس الإعدادي',
    unit: 'الفصل الثاني: الحث الكهرومغناطيسي',
    lessonNumber: 'الدرس الثالث',
    status: 'published',
    publishedClasses: ['السادس العلمي - قاعة 3'],
    coverColor: '#0ea5e9',
    coverGradient: 'from-cyan-700 via-blue-900 to-slate-950',
    coverIcon: '⚡',
    totalXp: 240,
    userProgressPercent: 40,
    userEarnedXp: 96,
    lastReadPageIndex: 2,
    confidence: 0.99,
    book_issues: [],
    extraction: {
      terms: ['الحث الكهرومغناطيسي', 'القوة الدافعة الكهربائية المحتثة', 'الفيض المغناطيسي', 'المعدل الزمني لتغير الفيض'],
      facts: ['تتولد قوة دافعة كهربائية محتثة في حلقة موصلة مقفلة فقط عند حصول تغير في الفيض المغناطيسي الذي يخترق الحلقة لوحدة الزمن.'],
      formulas: ['EMF = -N * (dPhi / dt)'],
      examples: ['تقريب قطب مغناطيسي شمالي من ملف سلكي'],
      unclear: []
    },
    pages: [
      {
        id: 'phys_p1',
        pageNumber: 1,
        source: 48,
        type: 'intro',
        title: 'المدخل الفيزيائي: سر اكتشاف فراداي',
        subtitle: 'الصفحة 48 من كتاب الفيزياء للسادس العلمي',
        content: 'فشلت محاولات العلماء لسنوات في توليد تيار من المجال المغناطيسي، حتى أدرك فراداي أن الشرط الجوهري ليس وجود المجال المغناطيسي، بل حصول تغير حركي أو زمني في الفيض المغناطيسي الذي يخترق الدائرة.',
        ltrSnippet: 'emf = - N (ΔΦB / Δt)',
        visual_spec: 'مغناطيس قضيب يدخل في جوف ملف لولبي مشع بخطوط فيض مغناطيسية زرقاء.'
      },
      {
        id: 'phys_p2',
        pageNumber: 2,
        source: 49,
        type: 'model',
        subType: 'explore',
        title: 'المجسم الفراغي للحث الكهرومغناطيسي',
        subtitle: 'تفاعل خطوط الفيض مع الحلقة الموصلة',
        content: 'راقب كثافة خطوط الفيض المغناطيسي واتجاه التيار المحتث حول الملف في الفضاء ثلاثي الأبعاد.',
        modelType: 'circuit',
        nodes: [
          {
            id: 'n_magnet',
            label: 'المغناطيس (القطب الشمالي N)',
            sublabel: 'مصدر خطوط الفيض المغناطيسي',
            role: 'cause',
            shape: 'monolith',
            position: [0, 1.8, 0],
            color: '#ef4444',
            description: 'ينبع منه الفيض المغناطيسي B باتجاه الخارج',
            significance: 'حركته النسبية تسبب التغير في الفيض'
          },
          {
            id: 'n_coil',
            label: 'الملف السلكي المقفل',
            sublabel: 'حلقة موصلة مغلقة',
            role: 'core',
            shape: 'torus',
            position: [0, 0.8, 0],
            color: '#38bdf8',
            description: 'وسط موصل تتحرك فيه الشحنات الحرة بتأثير المجال',
            significance: 'يحتوي على N من اللفات التي يتجمع فيها الجهد المحتث'
          },
          {
            id: 'n_galvano',
            label: 'الميكروأميتر (الكاشف الحساس)',
            sublabel: 'انحراف المؤشر دلالة التيار المحتث',
            role: 'effect',
            shape: 'sphere',
            position: [1.8, 0.8, 0],
            color: '#10b981',
            description: 'ينحرف مؤشره يميناً ويساراً مع اتجاه حركة الساق',
            significance: 'يثبت تولد تيار آني لحظة التغير فقط'
          }
        ],
        links: [
          { fromNodeId: 'n_magnet', toNodeId: 'n_coil', color: '#38bdf8', relationType: 'causal', label: 'يخترق بفيض' },
          { fromNodeId: 'n_coil', toNodeId: 'n_galvano', color: '#10b981', relationType: 'structural', label: 'يتصل بـ' }
        ]
      },
      {
        id: 'phys_p3',
        pageNumber: 3,
        source: 50,
        type: 'predict',
        title: 'توقّع ثم اكشف: المغناطيس الساكن داخل الملف',
        subtitle: 'المصيدة الوزارية الكبرى في الفصل الثاني',
        content: 'إذا وُضع مغناطيس قوي جداً داخل ملف سلكي وتُرك ساكناً تماماً، فما قراءة جهاز الأميتر؟',
        prediction: {
          question: 'إذا استقر مغناطيس قوي جداً في جوف ملف وهو في حالة سكون تام، فما قراءة الأميتر؟',
          hint: 'انظر إلى قانون فراداي: ما العامل الذي يحتوي على الرمز ديلتا Δ؟',
          options: [
            {
              text: 'صفر؛ لأنه لا يوجد تغير في الفيض المغناطيسي (ΔΦB = 0).',
              isCorrect: true,
              why: 'شرط الحث هو التغير الزمني، فالسكون يعني دلتا صفر مهما كانت قوة المغناطيس.'
            },
            {
              text: 'قراءة عظمى مستقرة؛ لأن المغناطيس قوي جداً وخطوطه كثيفة داخل الملف.',
              isCorrect: false,
              isCommonMisconception: true,
              why: 'يعتقد أكثر من 45% من الطلاب أن شدة المغناطيس تولد تياراً ولو كان ساكناً، غافلين عن اشتراط التغير الحركي.',
              misconception_basis: 'كتاب المنهج',
              misconceptionFeedback: 'خطأ شائع وقاتل في الوزاري! شدة المغناطيس وحدها لا تولد تياراً مطلقاً؛ التيار يلزمه تغير حركي أو زمني في الفيض.'
            },
            {
              text: 'قراءة متذبذبة متقطعة.',
              isCorrect: false,
              why: 'السكون لا يولد أي اهتزاز في الشحنات الحرة.'
            }
          ],
          correctExplanation: 'قانون فراداي صريح: تتولد القوة الدافعة عندما يتغير الفيض (ΔΦB / Δt ≠ 0). مع السكون التام دلتا فيض تساوي صفراً، فالتيار صفر.',
          flapSecretNote: 'سر فراداي: المغناطيس القوي الساكن = صفر تيار. المغناطيس الضعيف السريع المتحرك = تيار محتث مؤكد!'
        }
      },
      {
        id: 'phys_p4',
        pageNumber: 4,
        source: 51,
        type: 'summary',
        title: 'خلاصة قانون فراداي وقاعدة لنز',
        subtitle: 'خلاصة المفاهيم الوزارية',
        content: 'القوة الدافعة الكهربائية الحركية والمحتثة تتناسب طردياً مع المعدل الزمني لتغير الفيض المغناطيسي. الإشارة السالبة تشير لقطبية لنز المقاومة للمسبب.',
        ltrSnippet: 'Induced EMF = - N (ΔΦB / Δt)',
        visual_spec: 'معادلة فراداي محاطة برسم اتجاه التيار العكسي وفق قانون لنز.'
      }
    ],
    reports: {
      completionRate: 78,
      firstAttemptAccuracy: 64,
      totalStudentsCompleted: 39,
      totalAttempts: 58,
      mostCommonMisconception: {
        questionText: 'إذا استقر مغناطيس قوي جداً في جوف ملف وهو في حالة سكون تام، فما قراءة الأميتر؟',
        misconceptionText: 'قراءة عظمى مستقرة؛ لأن المغناطيس قوي جداً',
        why: 'الاعتقاد الخاطئ بأن شدة المجال تكفي وحدها لتوليد التيار دون حاجة للحركة أو التغير.',
        frequencyPercent: 43
      },
      questionsBreakdown: [
        {
          pageNumber: 3,
          question: 'إذا استقر مغناطيس قوي جداً في جوف ملف وهو ساكن، فما القراءة؟',
          firstAttemptAccuracy: 57,
          optionsCounts: [
            { text: 'صفر؛ لعدم وجود تغير.', count: 33, percent: 57 },
            { text: 'قراءة عظمى لشدة المغناطيس.', count: 25, percent: 43, isMisconception: true }
          ]
        }
      ],
      strugglingStudents: [
        {
          studentId: 'std_301',
          name: 'حسين علي الركابي',
          grade: 'السادس العلمي - قاعة 3',
          errorCount: 3,
          misconceptionsEncountered: ['توليد التيار من المجال الساكن'],
          lastActivity: 'اليوم 11:20 ص'
        }
      ]
    },
    createdAt: '2026-10-27T08:00:00Z',
    updatedAt: '2026-10-31T11:20:00Z'
  }
];
