import { realtimeManager } from '../lib/realtimeManager';

const inflightBroadcasts = new Map<string, Promise<any[]>>();
const cachedBroadcasts = new Map<string, { data: any[]; ts: number }>();
const BROADCAST_CACHE_TTL_MS = 3500;

let inflightGlobalDocs: Promise<any[]> | null = null;
let cachedGlobalDocs: { data: any[]; ts: number } | null = null;
const GLOBAL_DOCS_TTL_MS = 6000;

function invalidateBroadcastCaches() {
  cachedBroadcasts.clear();
  cachedGlobalDocs = null;
}

function getListSignature(list: any[]): string {
  if (!Array.isArray(list) || list.length === 0) return '0';
  return list.length + ':' + list.map((b: any) => `${b?.id || ''}|${b?.message?.length || 0}|${b?.imageUrl ? 1 : 0}|${b?.updatedAt || b?.timestampMs || ''}`).join(',');
}

export const broadcastService = {
  getRawFirestoreBroadcasts: async (force: boolean = false): Promise<any[]> => {
    const now = Date.now();
    if (!force && cachedGlobalDocs && now - cachedGlobalDocs.ts < GLOBAL_DOCS_TTL_MS) {
      return cachedGlobalDocs.data;
    }
    if (inflightGlobalDocs) return inflightGlobalDocs;

    inflightGlobalDocs = (async () => {
      try {
        const res = await fetch('/api/firestore-docs/broadcasts');
        if (!res.ok) return cachedGlobalDocs?.data || [];
        const json = await res.json();
        const items = Array.isArray(json.items) ? json.items : (Array.isArray(json.data) ? json.data : []);
        cachedGlobalDocs = { data: items, ts: Date.now() };
        return items;
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.warn('Global broadcasts sync notice:', err?.message || err);
        }
        return cachedGlobalDocs?.data || [];
      } finally {
        inflightGlobalDocs = null;
      }
    })();

    return inflightGlobalDocs;
  },

  getBroadcasts: async (schoolId?: string, limit: number = 40, force: boolean = false) => {
    const key = `${schoolId || 'all'}_${limit}`;
    const now = Date.now();
    if (!force) {
      const cached = cachedBroadcasts.get(key);
      if (cached && now - cached.ts < BROADCAST_CACHE_TTL_MS) {
        return cached.data;
      }
    }

    const existing = inflightBroadcasts.get(key);
    if (existing) return existing;

    const req = (async () => {
      try {
        const url = `/api/broadcasts?schoolId=${schoolId || 'all'}&limit=${limit}`;
        const response = await fetch(url);
        if (!response.ok) return cachedBroadcasts.get(key)?.data || [];
        const data = await response.json();
        const list = data.success && Array.isArray(data.broadcasts) ? data.broadcasts : [];
        cachedBroadcasts.set(key, { data: list, ts: Date.now() });
        return list;
      } catch (e) {
        console.warn("getBroadcasts error:", e);
        return cachedBroadcasts.get(key)?.data || [];
      } finally {
        inflightBroadcasts.delete(key);
      }
    })();

    inflightBroadcasts.set(key, req);
    return req;
  },

  subscribeToBroadcasts: (schoolId: string | undefined, callback: (broadcasts: any[]) => void, limit: number = 40) => {
    let isCancelled = false;
    let lastSig = '';
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;

    const fetchBroadcasts = async (force: boolean = false) => {
      if (isCancelled) return;
      const list = await broadcastService.getBroadcasts(schoolId, limit, force);
      if (isCancelled) return;
      const sig = getListSignature(list);
      if (sig !== lastSig) {
        lastSig = sig;
        callback(list);
      }
    };

    const scheduleRealtimeFetch = () => {
      if (isCancelled || debounceTimer) return;
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        invalidateBroadcastCaches();
        fetchBroadcasts(true);
      }, 150);
    };

    fetchBroadcasts(false);

    const unsub1 = realtimeManager.subscribe('broadcasts', scheduleRealtimeFetch);
    const unsub2 = realtimeManager.subscribe('school_announcements', scheduleRealtimeFetch);

    const handleLocalEvent = () => {
      invalidateBroadcastCaches();
      fetchBroadcasts(true);
    };
    window.addEventListener('app_broadcast_event', handleLocalEvent);

    const scheduleNextPoll = () => {
      if (isCancelled) return;
      const delay = realtimeManager.isRealtimeActive() ? 30000 : 15000;
      pollTimer = setTimeout(async () => {
        if (isCancelled) return;
        if (typeof document === 'undefined' || !document.hidden) {
          await fetchBroadcasts(false);
        }
        scheduleNextPoll();
      }, delay);
    };
    scheduleNextPoll();

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden && !isCancelled) {
        fetchBroadcasts(false);
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      isCancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
      if (debounceTimer) clearTimeout(debounceTimer);
      window.removeEventListener('app_broadcast_event', handleLocalEvent);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      unsub1();
      unsub2();
    };
  },

  sendBroadcast: async (broadcastData: {
    id?: string;
    schoolId: string;
    message: string;
    targetGrades: string[];
    durationHours: number;
    expiryDate?: number | string;
    targetSection?: string;
    targetSections?: string[];
    author?: string;
    subject?: string;
    targetLocation?: string;
    type?: string;
    isSchoolBroadcast?: boolean;
    audioUrl?: string;
    imageUrl?: string;
    targetRoles?: string[];
  }) => {
    const payload = {
      ...broadcastData,
      type: broadcastData.type || 'school_broadcast',
      isSchoolBroadcast: true,
      targetLocation: broadcastData.targetLocation || 'ticker'
    };

    const response = await fetch('/api/broadcasts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to send broadcast');
    }

    const result = await response.json();
    try {
      realtimeManager?.trigger?.('broadcasts', result);
      realtimeManager?.trigger?.('school_announcements', result);
      window.dispatchEvent(new CustomEvent('app_broadcast_event', { detail: { action: 'INSERT', data: result } }));
    } catch (err) {
      console.warn('[BroadcastService] realtime trigger warning:', err);
    }
    return result;
  },

  updateBroadcast: async (id: string, message: string, imageUrl?: string | null) => {
    const body: any = { message };
    if (imageUrl !== undefined) {
      body.imageUrl = imageUrl;
    }
    const response = await fetch(`/api/broadcasts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!response.ok) throw new Error('Failed to update broadcast');
    const result = await response.json();
    try {
      realtimeManager?.trigger?.('broadcasts', { id, message, imageUrl, action: 'UPDATE' });
      realtimeManager?.trigger?.('school_announcements', { id, message, imageUrl, action: 'UPDATE' });
      window.dispatchEvent(new CustomEvent('app_broadcast_event', { detail: { action: 'UPDATE', id, message, imageUrl } }));
    } catch (err) {
      console.warn('[BroadcastService] realtime trigger warning:', err);
    }
    return result;
  },

  deleteBroadcast: async (id: string, message?: string) => {
    const url = message 
      ? `/api/broadcasts/${encodeURIComponent(id)}?message=${encodeURIComponent(message)}`
      : `/api/broadcasts/${encodeURIComponent(id)}`;
    const response = await fetch(url, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete broadcast');
    const result = await response.json();
    try {
      realtimeManager?.trigger?.('broadcasts', { id, message, action: 'DELETE' });
      realtimeManager?.trigger?.('school_announcements', { id, message, action: 'DELETE' });
      window.dispatchEvent(new CustomEvent('app_broadcast_event', { detail: { action: 'DELETE', id, message } }));
    } catch (err) {
      console.warn('[BroadcastService] realtime trigger warning:', err);
    }
    return result;
  }
};
