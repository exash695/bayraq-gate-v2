import { safeStorage } from '../lib/storage';
import { realtimeManager } from '../lib/realtimeManager';
import { normalizeCanonicalSchoolId, isStrictSchoolMatch } from '../utils/gradeMatcher';

const staffCache = new Map<string, { data: any[]; raw: string }>();

const resolveTeacherQueryKey = (schoolId?: string): string => {
  if (!schoolId) return '';
  const trimmed = String(schoolId).trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase() === 'all' || trimmed.toLowerCase() === 'global') return 'all';
  return normalizeCanonicalSchoolId(trimmed) || trimmed;
};

const filterBySchoolStrict = (list: any[], key: string): any[] => {
  if (!Array.isArray(list)) return [];
  if (!key || key === 'all') return list;
  return list.filter((t: any) => t && t.schoolId && isStrictSchoolMatch(t.schoolId, key));
};

export const staffService = {
  // Teachers & Staff
  subscribeToTeachers: (schoolId: string | undefined, callback: (teachers: any[]) => void): (() => void) => {
    const key = resolveTeacherQueryKey(schoolId);
    if (!key) {
      callback([]);
      return () => {};
    }
    // 1. Immediately call with cache if available
    const cached = staffService.getCachedTeachers(key);
    if (cached && cached.length > 0) {
      callback(cached);
    }
    // 2. Fetch in background
    staffService.getTeachers(key).then((fresh) => {
      callback(fresh);
    });
    // 3. Listen to realtime updates
    const unsub = realtimeManager.on('teachers_updated', async () => {
      const updated = await staffService.getTeachers(key);
      callback(updated);
    });
    return unsub;
  },

  getTeachers: async (schoolId?: string) => {
    const key = resolveTeacherQueryKey(schoolId);
    if (!key) return [];

    // Instant Synchronous Cache Check
    if (!staffCache.has(key)) {
      try {
        const stored = safeStorage.getItem(`s6_cache_teachers_${key}`);
        if (stored) {
          const parsed = filterBySchoolStrict(JSON.parse(stored), key);
          staffCache.set(key, { data: parsed, raw: JSON.stringify(parsed) });
        }
      } catch {}
    }

    try {
      const response = await fetch(`/api/teachers?schoolId=${encodeURIComponent(key)}`);
      if (!response.ok) {
        return staffCache.get(key)?.data || [];
      }
      const data = await response.json();
      if (data.success && Array.isArray(data.teachers)) {
        const strictList = filterBySchoolStrict(data.teachers, key);
        const rawStr = JSON.stringify(strictList);
        staffCache.set(key, { data: strictList, raw: rawStr });
        safeStorage.setItem(`s6_cache_teachers_${key}`, rawStr);
        return strictList;
      }
    } catch (e) {
      console.warn('Error fetching teachers, using cached fallback:', e);
    }
    return staffCache.get(key)?.data || [];
  },

  getCachedTeachers: (schoolId?: string): any[] => {
    const key = resolveTeacherQueryKey(schoolId);
    if (!key) return [];
    if (staffCache.has(key)) {
      return staffCache.get(key)!.data;
    }
    try {
      const stored = safeStorage.getItem(`s6_cache_teachers_${key}`);
      if (stored) {
        const parsed = filterBySchoolStrict(JSON.parse(stored), key);
        staffCache.set(key, { data: parsed, raw: JSON.stringify(parsed) });
        return parsed;
      }
    } catch {}
    return [];
  },

  addTeacher: async (teacherData: any) => {
    staffCache.clear();
    try {
      const keys = ['all', teacherData.schoolId].filter(Boolean);
      keys.forEach(k => safeStorage.removeItem(`s6_cache_teachers_${k}`));
    } catch {}
    const response = await fetch('/api/teachers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(teacherData)
    });
    if (!response.ok) throw new Error('Failed to add teacher');
    const result = await response.json();
    realtimeManager.emit('teachers_updated', { action: 'INSERT', data: teacherData, schoolId: teacherData?.schoolId });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('teachers_updated', { detail: { action: 'INSERT', data: teacherData } }));
    }
    return result;
  },

  updateTeacher: async (id: string, updateData: any) => {
    staffCache.clear();
    try {
      const keys = ['all', updateData.schoolId].filter(Boolean);
      keys.forEach(k => safeStorage.removeItem(`s6_cache_teachers_${k}`));
    } catch {}
    const response = await fetch(`/api/teachers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData)
    });
    if (!response.ok) throw new Error('Failed to update teacher');
    const result = await response.json();
    realtimeManager.emit('teachers_updated', { action: 'UPDATE', id, data: updateData, schoolId: updateData?.schoolId });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('teachers_updated', { detail: { action: 'UPDATE', id, data: updateData } }));
    }
    return result;
  },

  deleteTeacher: async (id: string) => {
    staffCache.clear();
    try {
      safeStorage.removeItem('s6_cache_teachers_all');
    } catch {}
    const response = await fetch(`/api/teachers/${id}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete teacher');
    const result = await response.json();
    realtimeManager.emit('teachers_updated', { action: 'DELETE', id });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('teachers_updated', { detail: { action: 'DELETE', id } }));
    }
    return result;
  },

  // Schedules
  getSchedules: async (schoolId?: string) => {
    const response = await fetch(`/api/schedules?schoolId=${schoolId || 'all'}`);
    if (!response.ok) return [];
    const data = await response.json();
    return data.success ? data.schedules : [];
  },

  addSchedule: async (scheduleData: any) => {
    const response = await fetch('/api/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scheduleData)
    });
    if (!response.ok) throw new Error('Failed to add schedule');
    return await response.json();
  },

  updateSchedule: async (id: string, scheduleData: any) => {
    const response = await fetch(`/api/schedules/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scheduleData)
    });
    if (!response.ok) throw new Error('Failed to update schedule');
    return await response.json();
  },

  deleteSchedule: async (id: string) => {
    const response = await fetch(`/api/schedules/${id}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete schedule');
    return await response.json();
  },

  // School Settings (Times)
  getSchoolTimes: async (schoolId: string) => {
    const response = await fetch(`/api/school-settings/${schoolId}/times`);
    if (!response.ok) return [];
    const data = await response.json();
    return data.success ? data.times : [];
  },

  updateSchoolTimes: async (schoolId: string, times: string[]) => {
    const response = await fetch(`/api/school-settings/${schoolId}/times`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ times })
    });
    if (!response.ok) throw new Error('Failed to update school times');
    return await response.json();
  },

  // ربط كود شعبة إضافية بحساب المعلم
  linkTeacherCode: async (teacherId: string, code: string) => {
    const response = await fetch(`/api/teachers/${teacherId}/link-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'فشل ربط كود الشعبة');
    }
    return await response.json();
  }
};
