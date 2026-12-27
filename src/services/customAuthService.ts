import { getApiBaseUrl } from '../lib/serverConfig';

export interface CustomUser {
  uid: string;
  id?: string;
  email: string | null;
  displayName: string | null;
  name?: string | null;
  role?: string;
  schoolId?: string;
  photoURL?: string | null;
  avatar?: string | null;
  grade?: string | null;
  stage?: string | null;
  studentCode?: string | null;
}

function resolveApiUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const base = getApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : '/' + path;
  return base ? `${base}${cleanPath}` : cleanPath;
}

export function getOrCreateDeviceId(): string {
  try {
    let deviceId = localStorage.getItem('bairaq_device_uuid');
    if (!deviceId) {
      deviceId = 'DEV-' + Math.random().toString(36).substring(2, 9).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
      localStorage.setItem('bairaq_device_uuid', deviceId);
    }
    return deviceId;
  } catch (e) {
    return 'DEV-FALLBACK-BROWSER';
  }
}

export const STRICT_DEV_EMAILS = [
  'mntzralghanm527@gmail.com',
  'mntzr.alghanm527@gmail.com',
  'mntzralghanm527@googlemail.com',
  'mntzr.alghanm527@googlemail.com'
];

export function isStrictDeveloperEmail(email?: string | null): boolean {
  if (!email) return false;
  return STRICT_DEV_EMAILS.includes(String(email).toLowerCase().trim());
}

export const DEV_PREVIEW_SESSION_KEY = 'bairaq_dev_preview_session';

export function clearStalePortalCaches(options?: { preserveAuthTokens?: boolean }): void {
  try {
    const keysToClear = [
      'bairaq_primary_user_session',
      'bayraq_user_role',
      's6_verified_student_info',
      'bayraq_cached_user_profile',
      's6_cached_teacher_data',
      's6_selectedSchoolId',
      's6_isSchoolVerified',
      's6_portalType',
      's6_selected_student_grade',
      's6_target_parent_tab',
      's6_target_tab',
      's6_target_control_tab',
      's6_target_ai_tool',
      's6_preferred_school'
    ];
    if (!options?.preserveAuthTokens) {
      // Only portal/role caches above are cleared here; auth tokens are replaced by caller
    }
    keysToClear.forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
    });
    try {
      sessionStorage.removeItem(DEV_PREVIEW_SESSION_KEY);
    } catch {}
  } catch {}
}

class CustomAuthService {
  private tokenKey = 'bairaq_jwt_token';
  private cachedUserKey = 'bairaq_cached_auth_user';
  private currentUser: CustomUser | null = null;
  private listeners: ((user: CustomUser | null) => void)[] = [];

  constructor() {
    // Synchronously restore session from local cache immediately on instantiation
    try {
      const token = localStorage.getItem(this.tokenKey);
      const cached = localStorage.getItem(this.cachedUserKey);
      if (token && cached) {
        const parsed = JSON.parse(cached);
        if (parsed && isStrictDeveloperEmail(parsed.email)) {
          parsed.role = 'developer';
          parsed.displayName = 'المهندس منتظر (المطور العام)';
          parsed.name = 'المهندس منتظر (المطور العام)';
        }
        this.currentUser = parsed;
      }
    } catch (e) {
      console.warn('[customAuth] Synchronous session restore notice:', e);
    }
    this.restoreSession();
  }

  private normalizeAuthenticatedUser(user: any): any {
    if (!user) return user;
    if (isStrictDeveloperEmail(user.email)) {
      return {
        ...user,
        email: String(user.email).toLowerCase().trim(),
        role: 'developer',
        displayName: 'المهندس منتظر (المطور العام)',
        name: 'المهندس منتظر (المطور العام)'
      };
    }
    return user;
  }

  private async restoreSession() {
    const token = localStorage.getItem(this.tokenKey);
    if (token) {
      try {
        const res = await fetch(resolveApiUrl('/api/auth/me'), {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'x-device-id': getOrCreateDeviceId()
          }
        });

        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            localStorage.removeItem(this.tokenKey);
            localStorage.removeItem(this.cachedUserKey);
            this.currentUser = null;
            this.notifyListeners();
          }
          return;
        }

        const text = await res.text();
        let data: any = null;
        try {
          data = JSON.parse(text);
        } catch {
          data = null;
        }

        if (data && data.success) {
          const normalizedUser = this.normalizeAuthenticatedUser(data.user);
          this.currentUser = normalizedUser;
          try {
            localStorage.setItem(this.cachedUserKey, JSON.stringify(normalizedUser));
            localStorage.setItem('bayraq_custom_auth_user', JSON.stringify(normalizedUser));
          } catch (e) {}
          this.notifyListeners();
          return;
        }
      } catch (err) {
        console.warn("[customAuth] Session restore offline/skipped gracefully:", err);
        // Do NOT nullify currentUser on network errors if we already restored cached user
        if (this.currentUser) return;
      }
    } else {
      localStorage.removeItem(this.cachedUserKey);
      this.currentUser = null;
      this.notifyListeners();
    }
  }

  public onAuthStateChanged(callback: (user: CustomUser | null) => void) {
    this.listeners.push(callback);
    // Immediately call with current state
    callback(this.currentUser);
    
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(cb => cb(this.currentUser));
  }

  public async loginWithEmail(email: string, password: string): Promise<CustomUser> {
    const deviceId = getOrCreateDeviceId();
    let res: Response;
    try {
      res = await fetch(resolveApiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-device-id': deviceId
        },
        body: JSON.stringify({ email, password, deviceId })
      });
    } catch (networkErr: any) {
      console.error('[customAuth] loginWithEmail network error:', networkErr);
      const detail = networkErr?.message || String(networkErr || '');
      throw new Error(`تعذر الاتصال بالخادم الرئيسي (${detail || 'Network Request Blocked'}). يرجى التحقق من اتصال الإنترنت.`);
    }

    let data: any;
    try {
      data = await res.json();
    } catch (jsonErr) {
      throw new Error(`استجابة غير صالحة من السيرفر (${res.status}). يرجى التأكد من تشغيل الخادم.`);
    }

    if (!data.success) {
      if (data.message === 'SCHOOL_SUSPENDED' || data.isSchoolSuspended) {
        const err = new Error(data.error || data.message || 'تم تعطيل وتجميد حساب وخدمات هذه المدرسة من قبل إدارة المنظومة (المطور)');
        (err as any).isSchoolSuspended = true;
        (err as any).schoolName = data.schoolName;
        throw err;
      }
      if (data.message === 'ACCOUNT_BANNED' || data.isBanned) {
        const err = new Error(data.error || 'تم حظر هذا الحساب أو الجهاز من قبل إدارة الأمان');
        (err as any).isBanned = true;
        throw err;
      }
      throw new Error(data.error || data.message || 'بيانات الدخول غير صحيحة');
    }

    // Clear any leftover student/parent/teacher/admin test sessions before persisting the email account
    clearStalePortalCaches();
    const normalizedUser = this.normalizeAuthenticatedUser(data.user);
    
    localStorage.setItem(this.tokenKey, data.token);
    localStorage.setItem('s6_user_logged_out', 'false');
    try {
      localStorage.setItem(this.cachedUserKey, JSON.stringify(normalizedUser));
      localStorage.setItem('bayraq_custom_auth_user', JSON.stringify(normalizedUser));
      if (isStrictDeveloperEmail(normalizedUser?.email)) {
        localStorage.setItem('bayraq_user_role', 'developer');
        localStorage.setItem('s6_portalType', 'developer');
        localStorage.setItem('s6_activeSection', 'hub');
      } else if (normalizedUser?.role) {
        localStorage.setItem('bayraq_user_role', normalizedUser.role);
      }
    } catch (e) {}
    this.currentUser = normalizedUser;
    this.notifyListeners();
    return normalizedUser;
  }

  public async loginWithCode(
    code: string,
    expectedSchoolId?: string,
    options?: { previewOnly?: boolean }
  ): Promise<CustomUser & { __isDeveloperPreview?: boolean }> {
    const deviceId = getOrCreateDeviceId();
    const cleanCode = code.trim().toUpperCase();
    const existingToken = localStorage.getItem(this.tokenKey);
    const isDevSession = Boolean(
      options?.previewOnly ||
      isStrictDeveloperEmail(this.currentUser?.email)
    );

    const res = await fetch(resolveApiUrl('/api/auth/login-code'), {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-device-id': deviceId,
        ...(isDevSession && existingToken ? { 'Authorization': `Bearer ${existingToken}` } : {})
      },
      body: JSON.stringify({ 
        code: cleanCode, 
        schoolId: expectedSchoolId?.trim(), 
        deviceId,
        previewMode: isDevSession
      })
    });
    const data = await res.json();
    if (!data.success) {
      if (data.message === 'SCHOOL_SUSPENDED' || data.isSchoolSuspended) {
        const err = new Error(data.error || data.message || 'تم تعطيل وتجميد حساب وخدمات هذه المدرسة من قبل إدارة المنظومة (المطور)');
        (err as any).isSchoolSuspended = true;
        (err as any).schoolName = data.schoolName;
        throw err;
      }
      if (data.message === 'ACCOUNT_BANNED' || data.isBanned) {
        const err = new Error(data.error || 'تم حظر هذا الحساب أو الجهاز من قبل إدارة المنظومة');
        (err as any).isBanned = true;
        throw err;
      }
      throw new Error(data.error || data.message || 'كود الدخول غير صحيح');
    }

    // If the developer is testing a code inside the app, NEVER overwrite their developer JWT/session!
    if (isDevSession) {
      return {
        ...data.user,
        __isDeveloperPreview: true
      };
    }
    
    localStorage.setItem(this.tokenKey, data.token);
    localStorage.setItem('s6_user_logged_out', 'false');
    try {
      localStorage.setItem(this.cachedUserKey, JSON.stringify(data.user));
      localStorage.setItem('bayraq_custom_auth_user', JSON.stringify(data.user));
      if (data.user?.role !== 'teacher') {
        localStorage.removeItem('s6_cached_teacher_data');
      }
    } catch (e) {}
    this.currentUser = data.user;
    this.notifyListeners();
    return data.user;
  }

  public async registerWithEmail(email: string, password: string, name: string, role: string, schoolId: string) {
    let res: Response;
    try {
      res = await fetch(resolveApiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, role, schoolId })
      });
    } catch (networkErr: any) {
      console.error('[customAuth] registerWithEmail network error:', networkErr);
      throw new Error('تعذر الاتصال بالخادم لإنشاء الحساب. يرجى التحقق من اتصال الإنترنت أو حالة السيرفر.');
    }

    let data: any;
    try {
      data = await res.json();
    } catch (jsonErr) {
      throw new Error(`استجابة غير صالحة من السيرفر (${res.status}). يرجى التحقق من تشغيل الخادم.`);
    }

    if (!data.success) {
      throw new Error(data.message || data.error || 'فشل إنشاء الحساب الجديد');
    }
    // Auto login after register
    return this.loginWithEmail(email, password);
  }

  public async registerPhoneRequest(phone: string, name: string, password: string, schoolId: string): Promise<{
    success: boolean;
    message: string;
    tempId?: string;
    whatsappLink?: string;
    gatewaySent?: boolean;
  }> {
    const res = await fetch(resolveApiUrl('/api/auth/register-phone/request'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, fullName: name, password, schoolId })
    });
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.message || 'فشل طلب التسجيل برقم الهاتف');
    }
    return data;
  }

  public async registerPhoneVerify(tempId: string, otp: string): Promise<CustomUser> {
    const res = await fetch(resolveApiUrl('/api/auth/register-phone/verify'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tempId, otp })
    });
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.message || 'فشل تفعيل الحساب');
    }
    clearStalePortalCaches();
    localStorage.setItem(this.tokenKey, data.token);
    localStorage.setItem('s6_user_logged_out', 'false');
    try {
      localStorage.setItem(this.cachedUserKey, JSON.stringify(data.user));
      localStorage.setItem('bayraq_custom_auth_user', JSON.stringify(data.user));
    } catch (e) {}
    this.currentUser = data.user;
    this.notifyListeners();
    return data.user;
  }

  public async loginWithGoogle(email?: string, name?: string, photoURL?: string): Promise<CustomUser> {
    let res: Response;
    try {
      res = await fetch(resolveApiUrl('/api/auth/google-login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, photoURL })
      });
    } catch (networkErr: any) {
      throw new Error('تعذر الاتصال بالسيرفر لتسجيل الدخول عبر Google.');
    }

    let data: any;
    try {
      data = await res.json();
    } catch (e) {
      throw new Error(`استجابة غير صالحة (${res.status})`);
    }

    if (!data.success) {
      throw new Error(data.message || 'فشل تسجيل الدخول عبر Google');
    }

    clearStalePortalCaches();
    const normalizedUser = this.normalizeAuthenticatedUser(data.user);

    localStorage.setItem(this.tokenKey, data.token);
    localStorage.setItem('s6_user_logged_out', 'false');
    try {
      localStorage.setItem(this.cachedUserKey, JSON.stringify(normalizedUser));
      localStorage.setItem('bayraq_custom_auth_user', JSON.stringify(normalizedUser));
      if (isStrictDeveloperEmail(normalizedUser?.email)) {
        localStorage.setItem('bayraq_user_role', 'developer');
        localStorage.setItem('s6_portalType', 'developer');
        localStorage.setItem('s6_activeSection', 'hub');
      }
    } catch (e) {}
    this.currentUser = normalizedUser;
    this.notifyListeners();
    return normalizedUser;
  }

  public async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    let res: Response;
    try {
      res = await fetch(resolveApiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() })
      });
    } catch (networkErr: any) {
      console.error('[customAuth] forgotPassword network error:', networkErr);
      throw new Error('تعذر الاتصال بالخادم لإرسال رابط الاستعادة. يرجى التحقق من الاتصال بالإنترنت.');
    }

    let data: any;
    try {
      data = await res.json();
    } catch (e) {
      throw new Error(`استجابة غير صالحة من الخادم (${res.status})`);
    }

    if (!data.success) {
      throw new Error(data.message || 'حدث خطأ أثناء إرسال رابط استعادة كلمة المرور');
    }
    return data;
  }

  public async requestWhatsappOtp(identifier: string): Promise<{
    success: boolean;
    message: string;
    phoneMasked?: string;
    identifier?: string;
    whatsappLink?: string;
    supportWhatsapp?: string;
    gatewaySent?: boolean;
    expiresInSeconds?: number;
  }> {
    const res = await fetch(resolveApiUrl('/api/auth/whatsapp/request-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: identifier.trim() })
    });
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.message || 'حدث خطأ أثناء طلب رمز التحقق عبر واتساب');
    }
    return data;
  }

  public async verifyWhatsappOtp(identifier: string, otp: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(resolveApiUrl('/api/auth/whatsapp/verify-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: identifier.trim(), otp: otp.trim(), newPassword })
    });
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.message || 'حدث خطأ أثناء حفظ كلمة المرور الجديدة');
    }
    return data;
  }

  public async resetPassword(email: string, token: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(resolveApiUrl('/api/auth/reset-password'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), token, newPassword })
    });
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.message || 'حدث خطأ أثناء إعادة تعيين كلمة المرور');
    }
    return data;
  }

  public async logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.cachedUserKey);
    localStorage.removeItem('bayraq_custom_auth_user');
    localStorage.removeItem('bayraq_cached_user_profile');
    localStorage.removeItem('bairaq_primary_user_session');
    localStorage.removeItem('s6_cached_teacher_data');
    localStorage.removeItem('s6_verified_student_info');
    localStorage.removeItem('s6_isSchoolVerified');
    localStorage.removeItem('s6_selectedSchoolId');
    localStorage.removeItem('s6_preferred_school');
    localStorage.removeItem('s6_portalType');
    localStorage.removeItem('s6_target_tab');
    localStorage.removeItem('s6_target_parent_tab');
    localStorage.removeItem('s6_target_control_tab');
    localStorage.removeItem('s6_target_ai_tool');
    localStorage.removeItem('bayraq_user_role');
    localStorage.removeItem('s6_selected_student_grade');
    localStorage.setItem('s6_user_logged_out', 'true');
    localStorage.setItem('s6_activeSection', 'mayadeen');
    try {
      sessionStorage.removeItem(DEV_PREVIEW_SESSION_KEY);
    } catch {}
    this.currentUser = null;
    this.notifyListeners();
  }

  public async deleteAccount(userId?: string): Promise<{ success: boolean; message: string }> {
    const user = this.currentUser;
    const targetId = userId || user?.uid || user?.id;
    const token = this.getToken();
    
    let res: Response | null = null;
    try {
      res = await fetch(resolveApiUrl('/api/auth/delete-account'), {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ 
          userId: targetId,
          email: user?.email,
          code: user?.studentCode,
          schoolId: user?.schoolId
        })
      });
    } catch (networkErr: any) {
      console.warn('Network error on /api/auth/delete-account:', networkErr);
    }

    if (!res || !res.ok) {
      if (targetId) {
        try {
          await fetch(resolveApiUrl(`/api/users/${targetId}`), { method: 'DELETE' });
        } catch (e) {}
      }
    }

    await this.logout();
    return { success: true, message: 'تم حذف الحساب بنجاح' };
  }

  public getToken() {
    return localStorage.getItem(this.tokenKey);
  }

  public getCurrentUser() {
    return this.currentUser;
  }
}

export const customAuth = new CustomAuthService();
