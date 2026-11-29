// Shared grade normalization and lock-matching helper
// Matches short grade IDs ('1p'..'6l', '1i'..'3i') against Arabic grade labels ('السادس العلمي', 'أول متوسط', etc.)

export const normalizeArabicGradeText = (value?: string | null): string => {
  if (!value) return '';
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');
};

export const extractCanonicalGradeId = (value?: string | null): string | null => {
  const norm = normalizeArabicGradeText(value);
  if (!norm) return null;

  // Direct short code match: 1p..6p, 1m..3m, 1i..3i, 4s, 4l, 5s, 5l, 6s, 6l
  const codeMatch = norm.match(/\b([1-6])(p|m|i|s|l)\b/);
  if (codeMatch) {
    const num = codeMatch[1];
    const suffix = codeMatch[2] === 'i' ? 'm' : codeMatch[2];
    return `${num}${suffix}`;
  }

  let num: string | null = null;
  if (norm.includes('اول') || /\b1\b/.test(norm)) num = '1';
  else if (norm.includes('ثاني') || /\b2\b/.test(norm)) num = '2';
  else if (norm.includes('ثالث') || /\b3\b/.test(norm)) num = '3';
  else if (norm.includes('رابع') || /\b4\b/.test(norm)) num = '4';
  else if (norm.includes('خامس') || /\b5\b/.test(norm)) num = '5';
  else if (norm.includes('سادس') || /\b6\b/.test(norm)) num = '6';

  if (!num) return null;

  if (norm.includes('ابتدا')) return `${num}p`;
  if (norm.includes('متوسط')) return `${num}m`;
  if (norm.includes('ادب')) return `${num}l`;
  if (norm.includes('علم') || norm.includes('احيا') || norm.includes('تطبيق') || norm.includes('اعدادي')) {
    return `${num}s`;
  }

  return null;
};

export const isGradeLocked = (
  studentGrades: Array<string | null | undefined>,
  lockedGrades?: string[] | null,
): boolean => {
  if (!Array.isArray(lockedGrades) || lockedGrades.length === 0) return false;

  const lockedNormalized = new Set<string>();
  const lockedCanonical = new Set<string>();

  for (const item of lockedGrades) {
    const n = normalizeArabicGradeText(item);
    if (n) lockedNormalized.add(n);
    const c = extractCanonicalGradeId(item);
    if (c) lockedCanonical.add(c);
  }

  for (const candidate of studentGrades) {
    if (!candidate) continue;
    const n = normalizeArabicGradeText(candidate);
    if (n && lockedNormalized.has(n)) return true;
    const c = extractCanonicalGradeId(candidate);
    if (c && lockedCanonical.has(c)) return true;
  }

  return false;
};

export const isPrivilegedCommunityRole = (
  isTeacher?: boolean,
  role?: string | null,
): boolean => {
  if (isTeacher) return true;
  const r = String(role || '').trim().toLowerCase();
  return ['admin', 'manager', 'super_admin', 'developer', 'teacher', 'staff'].includes(r);
};
