export interface AcademyFlashcard {
  id: string;
  front: string;
  back: string;
}

export interface AcademyLecture {
  id: string;
  title: string;
  youtubeUrl: string;
  videoId: string;
  duration?: string;
  isFreePreview: boolean;
  pdfUrl?: string;
  notesText?: string;
  summaryPoints?: string[];
  flashcards?: AcademyFlashcard[];
  viewsCount?: number;
  createdAt: string;
}

export interface AcademyChapter {
  id: string;
  title: string;
  description?: string;
  lectures: AcademyLecture[];
}

export interface AcademyExamQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface AcademyExam {
  id: string;
  title: string;
  chapterId?: string;
  type: 'exam' | 'challenge60';
  durationMinutes: number;
  isPublished: boolean;
  questions: AcademyExamQuestion[];
  createdAt: string;
}

export interface AcademyExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  studentCode: string;
  studentName: string;
  score: number;
  total: number;
  percentage: number;
  submittedAt: string;
}

export interface AcademyLiveSession {
  id: string;
  title: string;
  chapterTag?: string;
  scheduledDate: string;
  scheduledTime: string;
  streamUrl: string;
  status: 'scheduled' | 'live' | 'ended';
  createdAt: string;
}

export interface AcademyQAItem {
  id: string;
  lectureId?: string;
  lectureTitle: string;
  studentName: string;
  studentCode: string;
  question: string;
  answer?: string;
  answeredAt?: string;
  createdAt: string;
}

export interface AcademyAnnouncement {
  id: string;
  title: string;
  message: string;
  createdAt: string;
}

export interface AcademyCourseDoc {
  id: string;
  instructorId: string;
  instructorName: string;
  instructorCode: string;
  subject: string;
  grade: string;
  courseTitle: string;
  description: string;
  coverImageUrl?: string;
  learningOutcomes: string[];
  priceLabel?: string;
  chapters: AcademyChapter[];
  exams: AcademyExam[];
  submissions: AcademyExamSubmission[];
  liveSessions: AcademyLiveSession[];
  qaItems: AcademyQAItem[];
  announcements: AcademyAnnouncement[];
  updatedAt: string;
}

export interface TeacherWalletOverride {
  sharePercent?: number;
  estimatedShareIqd?: number;
}

export interface AcademySettings {
  showWalletTab: boolean;
  defaultTeacherSharePercent: number;
  defaultCardPriceIqd: number;
  orderWhatsAppNumber?: string;
  teacherWalletOverrides?: Record<string, TeacherWalletOverride>;
  updatedAt?: string;
}

export const DEFAULT_ACADEMY_SETTINGS: AcademySettings = {
  showWalletTab: true,
  defaultTeacherSharePercent: 70,
  defaultCardPriceIqd: 15000,
  orderWhatsAppNumber: '',
  teacherWalletOverrides: {},
};

/**
 * Formats an Iraqi or international phone number into a valid wa.me URL.
 */
export function buildWhatsAppOrderUrl(rawPhone?: string, message?: string): string | null {
  if (!rawPhone || typeof rawPhone !== 'string') return null;
  let digits = rawPhone.replace(/[^\d]/g, '');
  if (!digits) return null;
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    // Standard Iraqi mobile format: 07XXXXXXXXX -> 9647XXXXXXXXX
    digits = `964${digits.slice(1)}`;
  }
  if (digits.length < 8) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export interface AcademyGradeGroup {
  label: string;
  grades: string[];
}

export const ACADEMY_GRADE_GROUPS: AcademyGradeGroup[] = [
  {
    label: 'المرحلة الابتدائية',
    grades: [
      'الأول الابتدائي',
      'الثاني الابتدائي',
      'الثالث الابتدائي',
      'الرابع الابتدائي',
      'الخامس الابتدائي',
      'السادس الابتدائي',
    ],
  },
  {
    label: 'المرحلة المتوسطة',
    grades: [
      'الأول المتوسط',
      'الثاني المتوسط',
      'الثالث المتوسط',
    ],
  },
  {
    label: 'المرحلة الإعدادية',
    grades: [
      'الرابع العلمي',
      'الرابع الأدبي',
      'الخامس العلمي',
      'الخامس الأدبي',
      'السادس العلمي',
      'السادس الأدبي',
    ],
  },
];

export const ALL_ACADEMY_GRADES: string[] = [
  ...ACADEMY_GRADE_GROUPS.flatMap(g => g.grades),
  'كافة المراحل',
];

export type AcademyAccessScopeType = 'course' | 'chapter' | 'lecture';
export type AcademyDistributionChannel = 'bookstore' | 'online_whatsapp' | 'grant';

export interface AcademyStudentGrant {
  courseId: string; // instructorId or 'ALL'
  scopeType: AcademyAccessScopeType;
  scopeId?: string;
  scopeTitle?: string;
  code: string;
  redeemedAt: string;
}

export interface AcademyStudentProfile {
  id: string;
  name: string;
  grade: string;
  unlockedCourseIds: string[];
  unlockedCodes: Record<string, string>;
  unlockedGrants?: AcademyStudentGrant[];
  updatedAt: string;
}

export interface AcademyCodeBinding {
  code: string;
  batchId?: string;
  instructorId: string; // specific instructorId or 'ALL'
  instructorName: string;
  subject: string;
  grade: string;
  scopeType?: AcademyAccessScopeType;
  scopeId?: string;
  scopeTitle?: string;
  channel?: AcademyDistributionChannel;
  bookstore?: string;
  cardPriceIqd?: number;
  createdAt: string;
  redeemedAt?: string;
  redeemedByStudentId?: string;
  redeemedByStudentName?: string;
  redeemedByStudentGrade?: string;
  revoked?: boolean;
  revokedAt?: string;
}

export interface AcademyAuditBatch {
  batchId: string;
  instructorId: string;
  instructorName: string;
  scopeType: AcademyAccessScopeType;
  scopeId?: string;
  scopeTitle: string;
  channel: AcademyDistributionChannel;
  bookstore: string;
  cardPriceIqd?: number;
  totalCount: number;
  redeemedCount: number;
  availableCount: number;
  revokedCount: number;
  createdAt: string;
}

export interface AcademyAuditStudentEntry {
  code: string;
  maskedCode: string;
  batchId: string;
  studentId: string;
  studentName: string;
  studentGrade: string;
  scopeType: AcademyAccessScopeType;
  scopeTitle: string;
  channel: AcademyDistributionChannel;
  bookstore: string;
  cardPriceIqd?: number;
  redeemedAt: string;
  isAllPass?: boolean;
}

export interface AcademyAuditRevokedEntry {
  maskedCode: string;
  batchId: string;
  scopeTitle: string;
  channel: AcademyDistributionChannel;
  bookstore: string;
  revokedAt: string;
}

export interface AcademyInstructorAuditReport {
  instructorId: string;
  summary: {
    totalGenerated: number;
    totalRedeemed: number;
    totalAvailable: number;
    totalRevoked: number;
    bookstoreGenerated: number;
    bookstoreRedeemed: number;
    onlineGenerated: number;
    onlineRedeemed: number;
    grantGenerated: number;
    grantRedeemed: number;
    allPassRedeemed: number;
  };
  batches: AcademyAuditBatch[];
  students: AcademyAuditStudentEntry[];
  revokedCodes: AcademyAuditRevokedEntry[];
}

export function getChannelLabel(channel?: AcademyDistributionChannel): string {
  if (channel === 'online_whatsapp') return 'مبيعات أونلاين (واتساب)';
  if (channel === 'grant') return 'منحة / كود مجاني';
  return 'مكتبة معتمدة';
}

export function getScopeTypeLabel(scopeType?: AcademyAccessScopeType): string {
  if (scopeType === 'chapter') return 'فصل محدد';
  if (scopeType === 'lecture') return 'محاضرة محددة';
  return 'الدورة الكاملة';
}

export function hasFullCourseAccess(
  profile: AcademyStudentProfile | null | undefined,
  courseId: string
): boolean {
  if (!profile) return false;
  if (profile.unlockedCourseIds.includes('ALL') || profile.unlockedCourseIds.includes(courseId)) {
    return true;
  }
  const grants = Array.isArray(profile.unlockedGrants) ? profile.unlockedGrants : [];
  return grants.some(
    g => (g.courseId === 'ALL' || g.courseId === courseId) && g.scopeType === 'course'
  );
}

export function hasAnyCourseAccess(
  profile: AcademyStudentProfile | null | undefined,
  courseId: string
): boolean {
  if (!profile) return false;
  if (hasFullCourseAccess(profile, courseId)) return true;
  const grants = Array.isArray(profile.unlockedGrants) ? profile.unlockedGrants : [];
  return grants.some(g => g.courseId === courseId || g.courseId === 'ALL');
}

export function hasChapterAccess(
  profile: AcademyStudentProfile | null | undefined,
  courseId: string,
  chapterId: string
): boolean {
  if (!profile) return false;
  if (hasFullCourseAccess(profile, courseId)) return true;
  const grants = Array.isArray(profile.unlockedGrants) ? profile.unlockedGrants : [];
  return grants.some(
    g =>
      (g.courseId === 'ALL' || g.courseId === courseId) &&
      (g.scopeType === 'course' || (g.scopeType === 'chapter' && g.scopeId === chapterId))
  );
}

export function hasLectureAccess(
  profile: AcademyStudentProfile | null | undefined,
  courseId: string,
  chapterId: string,
  lectureId: string,
  isFreePreview?: boolean
): boolean {
  if (isFreePreview) return true;
  if (!profile) return false;
  if (hasChapterAccess(profile, courseId, chapterId)) return true;
  const grants = Array.isArray(profile.unlockedGrants) ? profile.unlockedGrants : [];
  return grants.some(
    g =>
      (g.courseId === 'ALL' || g.courseId === courseId) &&
      g.scopeType === 'lecture' &&
      g.scopeId === lectureId
  );
}

export function getCourseGrantsForStudent(
  profile: AcademyStudentProfile | null | undefined,
  courseId: string
): AcademyStudentGrant[] {
  if (!profile) return [];
  const grants = Array.isArray(profile.unlockedGrants) ? profile.unlockedGrants : [];
  return grants.filter(g => g.courseId === courseId || g.courseId === 'ALL');
}

const STUDENT_PROFILE_KEY = 'bairaq_academy_student_profile';

export function loadLocalAcademyStudentProfile(): AcademyStudentProfile | null {
  try {
    const raw = localStorage.getItem(STUDENT_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.name || !parsed.grade) return null;
    return {
      id: String(parsed.id || `acad_stu_${Date.now()}`),
      name: String(parsed.name).trim(),
      grade: String(parsed.grade).trim(),
      unlockedCourseIds: Array.isArray(parsed.unlockedCourseIds)
        ? parsed.unlockedCourseIds.map(String)
        : [],
      unlockedCodes:
        parsed.unlockedCodes && typeof parsed.unlockedCodes === 'object'
          ? parsed.unlockedCodes
          : {},
      unlockedGrants: Array.isArray(parsed.unlockedGrants) ? parsed.unlockedGrants : [],
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export function saveLocalAcademyStudentProfile(profile: AcademyStudentProfile): void {
  try {
    localStorage.setItem(STUDENT_PROFILE_KEY, JSON.stringify(profile));
  } catch {}
}

export async function syncAcademyStudentProfile(profile: AcademyStudentProfile): Promise<void> {
  saveLocalAcademyStudentProfile(profile);
  try {
    await fetch(`/api/firestore-docs/academy_students/${encodeURIComponent(profile.id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
  } catch {}
}

export interface ParsedYouTubeVideo {
  videoId: string;
  embedUrl: string;
  thumbnailUrl: string;
  watchUrl: string;
}

/**
 * Parses standard YouTube URLs (watch, youtu.be, embed, shorts, live) or raw 11-char video IDs.
 */
export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeVideo | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Direct 11-character YouTube ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return buildYouTubeInfo(trimmed);
  }

  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    let videoId: string | null = null;

    if (host === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0] || null;
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (url.pathname === '/watch') {
        videoId = url.searchParams.get('v');
      } else if (
        url.pathname.startsWith('/embed/') ||
        url.pathname.startsWith('/shorts/') ||
        url.pathname.startsWith('/live/') ||
        url.pathname.startsWith('/v/')
      ) {
        videoId = url.pathname.split('/').filter(Boolean)[1] || null;
      }
    }

    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return buildYouTubeInfo(videoId);
    }
  } catch {
    // Fallback regex for messy pasted URLs
    const match = trimmed.match(
      /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    if (match?.[1]) {
      return buildYouTubeInfo(match[1]);
    }
  }

  return null;
}

function buildYouTubeInfo(videoId: string): ParsedYouTubeVideo {
  return {
    videoId,
    embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

function sanitizeWalletOverrides(raw: any): Record<string, TeacherWalletOverride> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, TeacherWalletOverride> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!key || !val || typeof val !== 'object') continue;
    const v = val as any;
    const entry: TeacherWalletOverride = {};
    if (v.sharePercent !== undefined && v.sharePercent !== '' && !Number.isNaN(Number(v.sharePercent))) {
      entry.sharePercent = Math.min(100, Math.max(0, Number(v.sharePercent)));
    }
    if (v.estimatedShareIqd !== undefined && v.estimatedShareIqd !== '' && !Number.isNaN(Number(v.estimatedShareIqd))) {
      entry.estimatedShareIqd = Math.max(0, Number(v.estimatedShareIqd));
    }
    if (entry.sharePercent !== undefined || entry.estimatedShareIqd !== undefined) {
      result[key] = entry;
    }
  }
  return result;
}

export async function fetchAcademySettings(): Promise<AcademySettings> {
  let localFallback: AcademySettings = { ...DEFAULT_ACADEMY_SETTINGS };
  try {
    const cached = localStorage.getItem('bairaq_academy_settings');
    if (cached) {
      const parsed = JSON.parse(cached);
      localFallback = {
        showWalletTab: typeof parsed.showWalletTab === 'boolean' ? parsed.showWalletTab : DEFAULT_ACADEMY_SETTINGS.showWalletTab,
        defaultTeacherSharePercent: Number(parsed.defaultTeacherSharePercent) || DEFAULT_ACADEMY_SETTINGS.defaultTeacherSharePercent,
        defaultCardPriceIqd: Number(parsed.defaultCardPriceIqd) || DEFAULT_ACADEMY_SETTINGS.defaultCardPriceIqd,
        orderWhatsAppNumber: typeof parsed.orderWhatsAppNumber === 'string' ? parsed.orderWhatsAppNumber : '',
        teacherWalletOverrides: sanitizeWalletOverrides(parsed.teacherWalletOverrides),
        updatedAt: parsed.updatedAt,
      };
    }
  } catch {}

  try {
    const res = await fetch('/api/firestore-docs/academy_settings/config');
    if (res.ok) {
      const json = await res.json();
      const remote = json?.data;
      if (remote && typeof remote === 'object') {
        const merged: AcademySettings = {
          showWalletTab: typeof remote.showWalletTab === 'boolean' ? remote.showWalletTab : localFallback.showWalletTab,
          defaultTeacherSharePercent: Number(remote.defaultTeacherSharePercent) || localFallback.defaultTeacherSharePercent,
          defaultCardPriceIqd: Number(remote.defaultCardPriceIqd) || localFallback.defaultCardPriceIqd,
          orderWhatsAppNumber:
            typeof remote.orderWhatsAppNumber === 'string'
              ? remote.orderWhatsAppNumber
              : localFallback.orderWhatsAppNumber || '',
          teacherWalletOverrides:
            remote.teacherWalletOverrides !== undefined
              ? sanitizeWalletOverrides(remote.teacherWalletOverrides)
              : localFallback.teacherWalletOverrides || {},
          updatedAt: remote.updatedAt,
        };
        try {
          localStorage.setItem('bairaq_academy_settings', JSON.stringify(merged));
        } catch {}
        return merged;
      }
    }
  } catch {}

  return localFallback;
}

export async function saveAcademySettings(settings: AcademySettings): Promise<AcademySettings> {
  const payload: AcademySettings = {
    showWalletTab: Boolean(settings.showWalletTab),
    defaultTeacherSharePercent: Math.min(100, Math.max(0, Number(settings.defaultTeacherSharePercent) || 70)),
    defaultCardPriceIqd: Math.max(0, Number(settings.defaultCardPriceIqd) || 15000),
    orderWhatsAppNumber: String(settings.orderWhatsAppNumber || '').trim().slice(0, 32),
    teacherWalletOverrides: sanitizeWalletOverrides(settings.teacherWalletOverrides),
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem('bairaq_academy_settings', JSON.stringify(payload));
  } catch {}

  const res = await fetch('/api/firestore-docs/academy_settings/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error('تعذر حفظ إعدادات الأكاديمية في الخادم');
  }

  return payload;
}
