import { matchesTargetGrades, isSchoolMatch, matchesBroadcastAudience, normalizeCanonicalSchoolId, isRealSchoolId, isStrictSchoolMatch, extractSectionLetter } from './utils/gradeMatcher';
import { formatParentGreetingTitle, cleanParentStudentName } from './utils/studentUtils';
import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense } from "react";
import {
  customAuth,
  STRICT_DEV_EMAILS as SHARED_STRICT_DEV_EMAILS,
  isStrictDeveloperEmail,
  DEV_PREVIEW_SESSION_KEY,
  clearStalePortalCaches
} from "./services/customAuthService";
import { auth, db, purgeFirestore } from "./lib/firebase";
import { api } from "./lib/api";
import { safeStorage, safeSessionStorage } from "./lib/storage";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  addDoc,
  serverTimestamp,
  arrayUnion,
  increment,
  deleteDoc,
  getDocs,
  getDocsFromServer,
} from "@/src/lib/firebase";
import { useRemoteConfig } from "./services/remoteConfig";
import { useAppLogo } from "./components/BerqCharacterManager";
import { handleFirestoreError, OperationType } from "./lib/firestoreUtils";
import { getStudentLevelInfo, getProfessionalAvatar } from "./lib/avatarLevel";
import { updateDailyLogin, updatePoints } from "./lib/pointsEngine";
import ErrorBoundary from "./components/ErrorBoundary";
import { ModularErrorBoundary } from "./components/shared/ModularErrorBoundary";
import { AuthPage } from "./components/AuthPage";

// Instant Launch: Lazy loaded secondary modules (prevents 8.8MB download block)
const Gate6 = React.lazy(() => import('./components/Gate6.tsx').then(m => ({ default: m.Gate6 })));
const Gate6Demo = React.lazy(() => import('./components/Gate6/Gate6Demo').then(m => ({ default: m.Gate6Demo })));
const DevDashboard = React.lazy(() => import("./components/DevDashboard"));
const ResetPasswordModal = React.lazy(() => import("./components/ResetPasswordModal").then(m => ({ default: m.ResetPasswordModal })));
const ProfileDashboard = React.lazy(() => import("./components/ProfileDashboard").then(m => ({ default: m.ProfileDashboard })));
const UnitDetail = React.lazy(() => import("./components/UnitDetail").then(m => ({ default: m.UnitDetail })));
const AIBot = React.lazy(() => import("./components/AIBot").then(m => ({ default: m.AIBot })));
const IdeaBank = React.lazy(() => import("./components/IdeaBank").then(m => ({ default: m.IdeaBank })));
const HallOfFame = React.lazy(() => import("./components/HallOfFame").then(m => ({ default: m.HallOfFame })));
const ControlRoom = React.lazy(() => import("./components/ControlRoom").then(m => ({ default: m.ControlRoom })));
const Battalion = React.lazy(() => import("./components/Battalion").then(m => ({ default: m.Battalion })));
const SubscriptionPage = React.lazy(() => import("./components/SubscriptionPage").then(m => ({ default: m.SubscriptionPage })));
const MascotTestPage = React.lazy(() => import("./components/MascotTestPage").then(m => ({ default: m.MascotTestPage })));
const PrivacyPolicy = React.lazy(() => import("./components/PrivacyPolicy").then(m => ({ default: m.PrivacyPolicy })));
const AccountDeletionPage = React.lazy(() => import("./components/AccountDeletionPage").then(m => ({ default: m.AccountDeletionPage })));
const StoreSubmissionKit = React.lazy(() => import("./components/StoreSubmissionKit").then(m => ({ default: m.StoreSubmissionKit })));
const NotificationDrawer = React.lazy(() => import("./components/NotificationDrawer").then(m => ({ default: m.NotificationDrawer })));
import { ToastContainer } from "./components/ToastNotification";
import { BerqCharacter } from "./components/BerqCharacterManager";
import { SwipeDismissContainer } from "./components/SwipeDismissContainer";
import { ComingSoonPlaceholder } from "./components/ComingSoonPlaceholder";
import { sounds } from "./lib/sounds";
import { preloadAllMascotAssets } from "./utils/mediaPreloader";
import { pushNotificationManager } from "./services/pushNotificationManager";
import {
  AppSection,
  UnitId,
  AppSettings,
  UserProgress,
  AppNotification,
} from "./types";
import { translations } from "./lib/translations";
import { loadLocalAcademyStudentProfile } from "./types/academy";

const isAcademySchoolId = (id?: string | null): boolean => {
  const norm = normalizeCanonicalSchoolId(id);
  return norm === "general" || norm === "academy";
};

const INITIAL_SETTINGS: AppSettings = {
  fontSize: 18,
  voiceEnabled: true,
  themeColor: "blue",
  themeMode: "dark",
  fontFamily: "cairo",
  language: "ar",
  eyeCare: false,
  studyReminder: null,
  studyTone: "https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg",
  sovereigntyNotifications: true,
  classAlertsEnabled: true,
  studyReminderDays: [0, 1, 2, 3, 4, 5, 6],
};

const INITIAL_PROGRESS: UserProgress = {
  completedPages: [],
  favorites: [],
  ministerialFavorites: [],
  masteredPages: [],
  examResults: [],
  stickyNotes: {},
  unlockedUnits: [1, 2, 3, 4, 5, 6, 8, 9],
  badges: {},
  totalStudyTime: {},
  crossingStationProgress: {},
  flashChallengeRewards: [],
  rank: "squire",
  armor: [],
};

import { AnimatePresence, motion } from "motion/react";
import { BadgeNotification } from "./components/BadgeNotification";
import { broadcastService } from "./services/broadcastService";
import { Badge } from "./types";
import { checkNewBadges } from "./lib/badgeUtils";
const SovereigntyPlatform = React.lazy(() => import("./components/Sovereignty/SovereigntyPlatform").then(m => ({ default: m.SovereigntyPlatform })));

import { BroadcastTicker } from "./components/BroadcastTicker";
import { SeasonalThemeBanner } from "./components/SeasonalThemeBanner";
import { Sidebar } from "./components/Sidebar";
import {
  PhoneCall,
  Globe,
  Lock as LockIcon,
  ShieldAlert,
  ShieldOff,
  RefreshCw,
  Radio as RadioIcon,
  Smartphone,
  Presentation,
  ClipboardCheck,
  PlusCircle,
  FileUp,
  CalendarClock,
  Bus,
  BarChart3,
  Wallet,
  CreditCard,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Search,
  Users,
  Bell,
  X,
  Shield,
  ShieldAlert,
  Menu,
  Swords,
  UserPlus,
  Radar,
  Headphones,
  BookOpen,
  ChevronLeft,
  Trophy,
  Home,
  UserCircle,
  Edit2,
  Zap,
  Target,
  Flame,
  Crown,
  Play,
  Compass,
  Sparkles,
  Rocket,
  MessageCircle,
  Award,
  Megaphone,
  LayoutGrid,
  GraduationCap,
  Key
} from "lucide-react";
import { LoadingScreen } from "./components/LoadingScreen";
import { saveAccessCode } from "./lib/savedAccessCodes";
import { getPrimaryUserSession, savePrimaryUserSession, clearPrimaryUserSession } from "./lib/deviceSessionVault";
import { getDriverByAccessCode } from "./services/transportService";
import { SCHOOLS_DATA, getOfficialSchoolName } from "./lib/constants";
import { schoolService, SchoolRecord } from "./services/schoolService";
import { STUDENT_REGISTRY } from "./lib/studentRegistry";
import { NetworkStatusListener } from "./components/NetworkStatusListener";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { lazyWithRetry } from "./utils/lazyWithRetry";

// Fast resilient on-demand chunking for large dashboard modules
const WelcomeIntroScreen = lazyWithRetry(() => import("./components/WelcomeIntroScreen"), "WelcomeIntroScreen");
const ProfileSetup = lazyWithRetry(() => import("./components/ProfileSetup"), "ProfileSetup");
const DualArena = lazyWithRetry(() => import("./components/DualArena"), "DualArena");
const BayraqGateway = lazyWithRetry(() => import("./components/BayraqGateway"), "BayraqGateway");
const SixthAcademyPro = lazyWithRetry(() => import("./components/SixthAcademyPro"), "SixthAcademyPro");
const SchoolSelection = lazyWithRetry(() => import("./components/SchoolSelection"), "SchoolSelection");
const SchoolPlatform = lazyWithRetry(() => import("./components/SchoolPlatform"), "SchoolPlatform");
const AIEnhancedRadar = lazyWithRetry(() => import("./components/AIEnhancedRadar"), "AIEnhancedRadar");
const StudentLounge = lazyWithRetry(() => import("./components/StudentLounge"), "StudentLounge");
const SchoolContent = lazyWithRetry(() => import("./components/SchoolContent"), "SchoolContent");
const SchoolAccessGate = lazyWithRetry(() => import("./components/SchoolAccessGate"), "SchoolAccessGate");
const BayraqAcademyHub = lazyWithRetry(() => import("./components/BayraqAcademyHub"), "BayraqAcademyHub");
const AcademyInstructorDashboard = lazyWithRetry(() => import("./components/academy/AcademyInstructorDashboard"), "AcademyInstructorDashboard");
const ParentPortal = lazyWithRetry(() => import("./components/ParentPortal"), "ParentPortal");
const AdminDashboard = lazyWithRetry(() => import("./components/AdminDashboard"), "AdminDashboard");
const AdminHomeDashboard = lazyWithRetry(() => import("./components/AdminHomeDashboard"), "AdminHomeDashboard");
const DriverDashboard = lazyWithRetry(() => import("./components/Transport/DriverDashboard"), "DriverDashboard");
const DriverPortal = lazyWithRetry(() => import("./components/Transport/DriverPortal"), "DriverPortal");
const OnboardingCarousel = lazyWithRetry(() => import("./components/OnboardingCarousel"), "OnboardingCarousel");
const RoleSelectionModal = lazyWithRetry(() => import("./components/RoleSelectionModal"), "RoleSelectionModal");
const ReceiptVerification = lazyWithRetry(() => import("./components/ReceiptVerification"), "ReceiptVerification");
const GlobalAnnouncementsPopup = lazyWithRetry(() => import("./components/GlobalAnnouncementsPopup"), "GlobalAnnouncementsPopup");
const SystemDialogsModal = lazyWithRetry(() => import("./components/SystemDialogsModal"), "SystemDialogsModal");

const FastRouteFallback: React.FC = () => (
  <div className="flex-1 flex flex-col items-center justify-center p-12 min-h-[50vh] text-center" dir="rtl">
    <div className="w-10 h-10 rounded-full border-2 border-amber-500/20 border-t-amber-400 animate-spin mb-3"></div>
    <span className="text-xs font-bold text-amber-200/90">جاري فتح الصفحة بسرعة فائقة...</span>
  </div>
);

export const AVAILABLE_GRADES = [
  "أول ابتدائي",
  "ثاني ابتدائي",
  "ثالث ابتدائي",
  "رابع ابتدائي",
  "خامس ابتدائي",
  "سادس ابتدائي",
  "أول متوسط",
  "ثاني متوسط",
  "ثالث متوسط",
  "رابع علمي",
  "رابع أدبي",
  "خامس علمي",
  "خامس أدبي",
  "سادس علمي",
  "سادس أدبي",
];

const FONT_FAMILIES: Record<string, string> = {
  cairo: '"Cairo", sans-serif',
  tajawal: '"Tajawal", sans-serif',
  "noto-sans": '"Noto Sans Arabic", sans-serif',
  inter: '"Inter", "Noto Sans Arabic", sans-serif',
};

const isDeepEqual = (obj1: any, obj2: any): boolean => {
  if (obj1 === obj2) return true;
  if (
    typeof obj1 !== "object" ||
    typeof obj2 !== "object" ||
    obj1 == null ||
    obj2 == null
  ) {
    return false;
  }
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);
  if (keys1.length !== keys2.length) return false;
  for (const key of keys1) {
    if (!keys2.includes(key) || !isDeepEqual(obj1[key], obj2[key])) {
      return false;
    }
  }
  return true;
};

const getXpProgressDetails = (xp: number = 0) => {
  let currentLevelXp = 0;
  let nextLevelXp = 500;
  let label = "للترقية";

  if (xp >= 5000) {
    currentLevelXp = xp - 5000;
    nextLevelXp = 10000;
    label = "مستوى الأسطورة الأقصى";
  } else if (xp >= 3000) {
    currentLevelXp = xp - 3000;
    nextLevelXp = 2000;
  } else if (xp >= 1500) {
    currentLevelXp = xp - 1500;
    nextLevelXp = 1500;
  } else if (xp >= 500) {
    currentLevelXp = xp - 500;
    nextLevelXp = 1000;
  } else {
    currentLevelXp = xp;
    nextLevelXp = 500;
  }

  const percentage = Math.min(100, Math.max(0, (currentLevelXp / nextLevelXp) * 100));
  const remaining = nextLevelXp - currentLevelXp;

  return {
    percentage,
    remaining,
    label,
    isMax: xp >= 5000
  };
};

export default function App() {
  const dynamicAppLogo = useAppLogo();
  const remoteConfig = useRemoteConfig();
  const [bypassMaintenance, setBypassMaintenance] = useState(false);
  const [dismissedOptionalUpdate, setDismissedOptionalUpdate] = useState(false);
  const [dismissedNewVersionNotice, setDismissedNewVersionNotice] = useState(false);
  const [academyStudentPreview, setAcademyStudentPreview] = useState(false);
  const [verifyReceiptId, setVerifyReceiptId] = useState<string | null>(null);
  const [showPrivacyPublic, setShowPrivacyPublic] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (
        params.get("privacy") !== null ||
        params.get("view") === "privacy" ||
        params.get("policy") !== null ||
        window.location.pathname.toLowerCase().includes("privacy")
      );
    } catch {
      return false;
    }
  });
  const [showDeleteAccountPublic, setShowDeleteAccountPublic] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const path = window.location.pathname.toLowerCase();
      return (
        params.get("delete-account") !== null ||
        params.get("delete_account") !== null ||
        params.get("view") === "delete-account" ||
        path.includes("delete-account") ||
        path.includes("delete_account")
      );
    } catch {
      return false;
    }
  });
  const [showStoreKitPublic, setShowStoreKitPublic] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const path = window.location.pathname.toLowerCase();
      return (
        params.get("store-kit") !== null ||
        params.get("store_kit") !== null ||
        params.get("view") === "store-kit" ||
        path.includes("store-kit") ||
        path.includes("store_kit")
      );
    } catch {
      return false;
    }
  });
  const [showGate6Demo, setShowGate6Demo] = useState(false);
  const [resetPasswordData, setResetPasswordData] = useState<{ token: string; email: string } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verifyId = params.get("verify");
    if (verifyId) {
      setVerifyReceiptId(verifyId);
    }
    const resetToken = params.get("reset_token");
    const resetEmail = params.get("email");
    if (resetToken && resetEmail) {
      setResetPasswordData({ token: resetToken, email: resetEmail });
    }
    const isPrivacyParam = params.get("privacy") !== null || params.get("view") === "privacy" || params.get("policy") !== null;
    const isPrivacyPath = window.location.pathname.toLowerCase().includes("privacy");
    if (isPrivacyParam || isPrivacyPath) {
      setShowPrivacyPublic(true);
    }

    const isDeleteParam = params.get("delete-account") !== null || params.get("delete_account") !== null || params.get("view") === "delete-account";
    const isDeletePath = window.location.pathname.toLowerCase().includes("delete-account") || window.location.pathname.toLowerCase().includes("delete_account");
    if (isDeleteParam || isDeletePath) {
      setShowDeleteAccountPublic(true);
    }

    const isStoreKitParam = params.get("store-kit") !== null || params.get("store_kit") !== null || params.get("view") === "store-kit";
    const isStoreKitPath = window.location.pathname.toLowerCase().includes("store-kit") || window.location.pathname.toLowerCase().includes("store_kit");
    if (isStoreKitParam || isStoreKitPath) {
      setShowStoreKitPublic(true);
    }

    if (window.location.pathname.toLowerCase().includes("gate6") || params.get("gate6") !== null) {
      setShowGate6Demo(true);
    }
  }, []);

  const [authReady, setAuthReady] = useState(true);

  // Intro video controller (skip on same-session reopen, reduced motion, or slow/data-saver connections)
  const [showIntroVideo, setShowIntroVideo] = useState(() => {
    try {
      if (safeSessionStorage.getItem("bayraq_intro_played") === "true") return false;
      if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
        return false;
      }
      const conn = (navigator as any)?.connection || (navigator as any)?.mozConnection || (navigator as any)?.webkitConnection;
      if (conn?.saveData || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g") {
        return false;
      }
    } catch {}
    return true;
  });

  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(() => {
    try {
      return safeStorage.getItem("app_has_seen_onboarding") === "true";
    } catch {
      return false;
    }
  });
  const [hasSeenWelcomeIntro, setHasSeenWelcomeIntro] = useState(() => {
    try {
      return safeStorage.getItem("app_has_seen_welcome_intro") === "true";
    } catch {
      return false;
    }
  });

  // Ensure loading readiness is managed by components, remove forced skip
  useEffect(() => {
    // If no welcome intro needed, we can set splash finished if auth is ready or when loading screen finishes
    if (hasSeenWelcomeIntro) {
      // Auth listener will handle setAuthReady
    }
  }, [hasSeenWelcomeIntro]);

  const handleWelcomeIntroComplete = React.useCallback(() => {
    safeStorage.setItem("app_has_seen_welcome_intro", "true");
    setHasSeenWelcomeIntro(true);
    setSplashFinished(true);
  }, []);

  const handleSplashFinished = React.useCallback(() => {
    try {
      safeSessionStorage.setItem("bayraq_intro_played", "true");
    } catch {}
    setShowIntroVideo(false);
  }, []);

  const loadDevPreviewSession = useCallback(() => {
    try {
      const currentEmail = customAuth.getCurrentUser()?.email || auth.currentUser?.email;
      if (!isStrictDeveloperEmail(currentEmail)) {
        safeSessionStorage.removeItem(DEV_PREVIEW_SESSION_KEY);
        return null;
      }
      const raw = safeSessionStorage.getItem(DEV_PREVIEW_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const [devPreviewSession, setDevPreviewSession] = useState<any>(() => loadDevPreviewSession());
  const devPreviewActiveRef = useRef(Boolean(devPreviewSession));

  const [user, setUser] = useState<any>(() => customAuth.getCurrentUser());
  const [userProfile, setUserProfile] = useState<any>(() => {
    try {
      const currentAuthUser = customAuth.getCurrentUser();
      if (currentAuthUser && isStrictDeveloperEmail(currentAuthUser.email)) {
        return {
          uid: currentAuthUser.uid || 'dev_mntzr_main',
          email: String(currentAuthUser.email).toLowerCase().trim(),
          fullName: 'المهندس منتظر (المطور العام)',
          name: 'المهندس منتظر (المطور العام)',
          role: 'developer',
          isDeveloper: true,
          isAdmin: true
        };
      }
      const cached = safeStorage.getItem("bayraq_cached_user_profile");
      if (cached) {
        return JSON.parse(cached);
      }
    } catch {}
    return null;
  });

  // Persistent caching effects for userProfile (never overwrite with non-dev profile when dev is active)
  useEffect(() => {
    try {
      if (userProfile) {
        safeStorage.setItem("bayraq_cached_user_profile", JSON.stringify(userProfile));
      } else {
        safeStorage.removeItem("bayraq_cached_user_profile");
      }
    } catch {}
  }, [userProfile]);

  const STRICT_DEV_EMAILS = useMemo(() => SHARED_STRICT_DEV_EMAILS, []);

  // Profile Sanitizer: Ensures developer email ALWAYS keeps developer profile & non-developer emails NEVER retain developer flags
  useEffect(() => {
    const activeEmail = (
      customAuth.getCurrentUser()?.email ||
      auth.currentUser?.email ||
      user?.email ||
      userProfile?.email ||
      ""
    ).toLowerCase().trim();

    const isDevEmail = isStrictDeveloperEmail(activeEmail);

    if (isDevEmail) {
      if (
        userProfile?.role !== 'developer' ||
        userProfile?.fullName !== 'المهندس منتظر (المطور العام)' ||
        !isStrictDeveloperEmail(userProfile?.email) ||
        userProfile?.isDeveloper !== true ||
        userProfile?.studentName ||
        userProfile?.parentCode
      ) {
        setUserProfile((prev: any) => {
          const cleaned = { ...(prev || {}) };
          delete cleaned.studentName;
          delete cleaned.parentCode;
          delete cleaned.studentCode;
          delete cleaned.code;
          return {
            ...cleaned,
            uid: user?.uid || cleaned.uid || 'dev_mntzr_main',
            email: activeEmail || 'mntzralghanm527@gmail.com',
            fullName: 'المهندس منتظر (المطور العام)',
            name: 'المهندس منتظر (المطور العام)',
            role: 'developer',
            isDeveloper: true,
            isAdmin: true
          };
        });
      }
    } else if (userProfile && (userProfile.role === 'developer' || userProfile.role === 'dev' || userProfile.isDeveloper === true)) {
      setUserProfile((prev: any) => {
        if (!prev) return prev;
        const cleaned = { ...prev };
        delete cleaned.isDeveloper;
        if (cleaned.role === 'developer' || cleaned.role === 'dev') {
          cleaned.role = cleaned.originalRole || 'student';
        }
        try {
          safeStorage.setItem('bayraq_cached_user_profile', JSON.stringify(cleaned));
        } catch {}
        return cleaned;
      });
    }
  }, [user, userProfile?.email, userProfile?.role, userProfile?.fullName, userProfile?.isDeveloper, userProfile?.studentName, userProfile?.parentCode, STRICT_DEV_EMAILS]);

  const isDevUserActive = useMemo(() => {
    const activeEmail = (
      customAuth.getCurrentUser()?.email ||
      auth.currentUser?.email ||
      user?.email ||
      userProfile?.email ||
      ""
    ).toLowerCase().trim();

    return isStrictDeveloperEmail(activeEmail);
  }, [user, userProfile?.email]);

  useEffect(() => {
    devPreviewActiveRef.current = Boolean(devPreviewSession && isDevUserActive);
    try {
      if (devPreviewSession && isDevUserActive) {
        safeSessionStorage.setItem(DEV_PREVIEW_SESSION_KEY, JSON.stringify(devPreviewSession));
      } else {
        safeSessionStorage.removeItem(DEV_PREVIEW_SESSION_KEY);
      }
    } catch {}
  }, [devPreviewSession, isDevUserActive]);

  const [portalType, setPortalType] = useState<
    "student" | "parent" | "admin-boys" | "admin-girls" | "teacher" | "admin-observer" | "driver" | "developer" | "superadmin"
  >(() => {
    try {
      const currentAuthUser = customAuth.getCurrentUser();
      if (currentAuthUser && isStrictDeveloperEmail(currentAuthUser.email)) {
        const preview = loadDevPreviewSession();
        if (preview?.role) return preview.role;
        return "developer";
      }
      const primary = getPrimaryUserSession();
      if (primary && primary.role && ["student", "parent", "admin-boys", "admin-girls", "teacher", "admin-observer", "driver", "developer", "superadmin"].includes(primary.role)) {
        return primary.role as any;
      }
      const savedRole = safeStorage.getItem("bayraq_user_role");
      if (savedRole && ["student", "parent", "admin-boys", "admin-girls", "teacher", "admin-observer", "driver", "developer", "superadmin"].includes(savedRole)) {
        return savedRole as any;
      }
    } catch {}
    return "student";
  });

  // Sync portalType when userProfile loads
  useEffect(() => {
    if (userProfile) {
      const activeDevEmail = (
        customAuth.getCurrentUser()?.email ||
        auth.currentUser?.email ||
        userProfile.email ||
        ""
      ).toLowerCase().trim();
      const isDevUser = isStrictDeveloperEmail(activeDevEmail);
      const savedRole = safeStorage.getItem("bayraq_user_role");
      const validRoles = ["student", "parent", "admin-boys", "admin-girls", "teacher", "admin-observer", "driver", "developer", "superadmin"];

      if (isDevUser) {
        if (devPreviewSession?.role && validRoles.includes(devPreviewSession.role)) {
          setPortalType(devPreviewSession.role as any);
        } else {
          setPortalType("developer");
          safeStorage.setItem("bayraq_user_role", "developer");
        }
        return;
      }

       let adminBranchVal = userProfile.adminBranch;
       const codeVal = (userProfile.studentCode || "").trim().toUpperCase();
       if (codeVal.startsWith("ADM-B") || codeVal.startsWith("ADMB")) {
         adminBranchVal = "boys";
       } else if (codeVal.startsWith("ADM-G") || codeVal.startsWith("ADMG")) {
         adminBranchVal = "girls";
       }

       let role = userProfile.role === "admin" 
         ? (adminBranchVal === "boys" ? "admin-boys" : "admin-girls")
         : userProfile.role;
       
       // If we have a saved role, validate it against the profile role
       if (savedRole && validRoles.includes(savedRole)) {
         const isAdminProfile = userProfile.role === 'admin' || userProfile.role === 'developer' || userProfile.role === 'superadmin';
         const isTeacherProfile = userProfile.role === 'teacher';
         const isParentProfile = userProfile.role === 'parent';
         const isDriverProfile = userProfile.role === 'driver';
         const isStudentProfile = userProfile.role === 'student';

         if (isStudentProfile) {
            setPortalType('student');
            safeStorage.setItem("bayraq_user_role", "student");
         } else if (isParentProfile) {
            setPortalType('parent');
            safeStorage.setItem("bayraq_user_role", "parent");
         } else if (isTeacherProfile) {
            setPortalType('teacher');
            safeStorage.setItem("bayraq_user_role", "teacher");
         } else if (isDriverProfile) {
            setPortalType('driver');
            safeStorage.setItem("bayraq_user_role", "driver");
         } else if (isAdminProfile) {
            const finalBranch = adminBranchVal === "boys" ? "admin-boys" : "admin-girls";
            setPortalType(finalBranch as any);
            safeStorage.setItem("bayraq_user_role", finalBranch);
         } else {
            setPortalType(savedRole as any);
         }
      } else if (validRoles.includes(role)) {
        setPortalType(role as any);
        safeStorage.setItem("bayraq_user_role", role);
      }
    }
  }, [userProfile, devPreviewSession]);
  const [showRoleSelectionModal, setShowRoleSelectionModal] = useState(() => {
    try {
      return safeStorage.getItem("app_has_seen_onboarding") === "true" && !safeStorage.getItem("bayraq_user_role");
    } catch {
      return false;
    }
  });
  const [loggedInDriver, setLoggedInDriver] = useState<any>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] =
    useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = safeStorage.getItem("app_notifications");
      const parsed = saved ? JSON.parse(saved) : [];
      // Remove duplicates by ID
      const unique = Array.from(
        new Map(
          parsed.map((item: AppNotification) => [item.id, item]),
        ).values(),
      );
      return unique as AppNotification[];
    } catch (e) {
      console.error("Error parsing app_notifications:", e);
      return [] as AppNotification[];
    }
  });

  const memoizedNotifications = React.useMemo(() => {
    const list = Array.from(
      new Map(notifications.map((n) => [n.id, n])).values(),
    );
    const isAdmin = portalType?.startsWith('admin');
    const activeNotifEmail = (userProfile?.email || auth.currentUser?.email || '').toLowerCase().trim();
    const isDev = Boolean(activeNotifEmail && STRICT_DEV_EMAILS.includes(activeNotifEmail));

    return list.filter((n: any) => {
      // Role & portal isolation: block admin/developer audit & internal actions from students/parents/teachers/drivers
      const isDevOrAdminNotification =
        n.recipientRole === 'developer' ||
        n.recipientRole === 'admin' ||
        n.type === 'developer' ||
        n.type === 'admin_audit' ||
        (typeof n.message === 'string' && (
          n.message.includes('كود الإدارة') ||
          n.message.includes('كود إدارة') ||
          n.message.includes('لوحة المطور') ||
          n.message.includes('سيرفر') ||
          n.message.includes('تفريغ الكاش')
        ));

      if (isDev) return true;

      if (isAdmin) {
        if (n.recipientRole && n.recipientRole !== 'admin' && n.recipientRole !== 'developer') return false;
        return true;
      }

      if (portalType === 'student') {
        if (isDevOrAdminNotification) return false;
        if (n.recipientRole && n.recipientRole !== 'student') return false;
        return true;
      }

      if (portalType === 'parent') {
        if (isDevOrAdminNotification) return false;
        if (n.recipientRole && n.recipientRole !== 'parent') return false;
        return true;
      }

      if (portalType === 'teacher') {
        if (isDevOrAdminNotification) return false;
        if (n.recipientRole && n.recipientRole !== 'teacher' && n.recipientRole !== 'cadre' && n.recipientRole !== 'staff') return false;
        return true;
      }

      if (portalType === 'driver') {
        if (isDevOrAdminNotification) return false;
        if (n.recipientRole && n.recipientRole !== 'driver') return false;
        return true;
      }

      return true;
    });
  }, [notifications, portalType, userProfile?.isDeveloper, userProfile?.role]);
  const [activeToasts, setActiveToasts] = useState<AppNotification[]>([]);
  const [showLogoutToast, setShowLogoutToast] = useState(false);
  const [notification, setNotification] = useState<any>(null);
  const [hasFired, setHasFired] = useState(false);
  const processedFirestoreNotifs = useRef<Set<string>>(new Set());
  const prevPossibleIds = useRef<string>("");
  const lastProfileSwitchTime = useRef<number>(Date.now());

  useEffect(() => {
    preloadAllMascotAssets();
  }, []);

  const [activeSectionState, setActiveSectionState] = useState<AppSection>(
    () => {
      try {
        const hasLoggedOut = safeStorage.getItem("s6_user_logged_out") === "true";
        if (hasLoggedOut) return "mayadeen";

        const currentAuthUser = customAuth.getCurrentUser();
        if (currentAuthUser && isStrictDeveloperEmail(currentAuthUser.email)) {
          const preview = loadDevPreviewSession();
          if (preview?.activeSection) return preview.activeSection as AppSection;
          const saved = safeStorage.getItem("s6_activeSection");
          if (saved === "dev-dashboard" || saved === "mayadeen" || saved === "hub" || saved === "control") {
            return saved as AppSection;
          }
          return "hub";
        }

        const primary = getPrimaryUserSession();
        const savedSchool = safeStorage.getItem("s6_selectedSchoolId");
        const isVerifiedSaved = safeStorage.getItem("s6_isSchoolVerified") === "true";
        const hasAcademyProfile = Boolean(loadLocalAcademyStudentProfile());
        const hasValidAcademySession = Boolean(
          isVerifiedSaved &&
          (isAcademySchoolId(primary?.schoolId) || isAcademySchoolId(savedSchool)) &&
          (primary?.code || primary?.role === "teacher" || hasAcademyProfile)
        );
        const hasValidSchool = Boolean(
          (primary?.schoolId && primary.schoolId !== "general" && primary.schoolId !== "null") ||
          (savedSchool && savedSchool !== "general" && savedSchool !== "null") ||
          hasValidAcademySession
        );
        const hasCodeOrRole = Boolean(
          primary?.code ||
          primary?.role === "teacher" ||
          primary?.role === "admin-boys" ||
          primary?.role === "admin-girls" ||
          primary?.role === "admin" ||
          primary?.role === "developer" ||
          hasValidAcademySession
        );

        // Upon entering the app, unverified users must be directed directly to mayadeen
        if (!isVerifiedSaved || !hasValidSchool || !hasCodeOrRole) {
          return "mayadeen";
        }

        const role = primary?.role || safeStorage.getItem("bayraq_user_role");
        const saved = safeStorage.getItem("s6_activeSection");

        // Role-based smart auto-landing for returning verified users:
        if (role === "parent" || role === "teacher") {
          return "hub";
        }
        if (role === "driver") {
          return "school-content";
        }
        if (role === "admin-boys" || role === "admin-girls") {
          return (saved === "admin-hub" || saved === "hub") ? (saved as AppSection) : "admin-hub";
        }

        if (saved === "gate-6") {
          safeStorage.setItem("s6_activeSection", "hub");
          return "hub";
        }
        const validSections: AppSection[] = [
          "hub",
          "mayadeen",
          "unit-detail",
          "radar",
          "bank",
          "control",
          "ai-bot",
          "profile-setup",
          "profile",
          "sovereignty",
          "battalion",
          "knowledge-den",
          "sixth-academy",
          "hall-of-fame",
          "idea-bank",
          "vault",
          "admin-hub",
          "school-content",
          "dev-dashboard",
          "gate-6",
          "mascot-test",
        ];
        return validSections.includes(saved as AppSection)
          ? (saved as AppSection)
          : "mayadeen";
      } catch {
        return "mayadeen";
      }
    },
  );

  const setActiveSection = (
    newSection: AppSection,
    callerName: string = "unknown",
  ) => {
    console.log(
      `[Section Switch Log] prev: ${activeSectionState}, new: ${newSection}, caller: ${callerName}`,
    );
    try {
      safeStorage.setItem("s6_activeSection", newSection);
    } catch (e) {
      console.error(e);
    }
    if (newSection === "mayadeen") {
      setIsChoosingSchool(true);
    } else {
      setIsChoosingSchool(false);
    }
    setActiveSectionState(newSection);
  };

  const activeSection = activeSectionState;

  React.useEffect(() => {
    // Force scroll to top on any section change after DOM paints
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      const mainContent = document.getElementById("main-content-area");
      if (mainContent) mainContent.scrollTop = 0;
      document.body.scrollTop = 0;
      document.documentElement.scrollTop = 0;
    });
  }, [activeSectionState]);




  const [selectedUnitId, setSelectedUnitId] = useState<UnitId | null>(() => {
    try {
      const saved = safeStorage.getItem("s6_selectedUnitId");
      return saved ? (parseInt(saved) as UnitId) : null;
    } catch {
      return null;
    }
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = safeStorage.getItem("s6_settings");
      if (!saved) return INITIAL_SETTINGS;
      return { ...INITIAL_SETTINGS, ...JSON.parse(saved) };
    } catch {
      return INITIAL_SETTINGS;
    }
  });

  const [progress, setProgress] = useState<UserProgress>(() => {
    try {
      const saved = safeStorage.getItem("s6_progress");
      if (!saved) return INITIAL_PROGRESS;
      return { ...INITIAL_PROGRESS, ...JSON.parse(saved) };
    } catch {
      return INITIAL_PROGRESS;
    }
  });

  const [dualConfig, setDualConfig] = useState<{
    opponent: any;
    type: "1vs1" | "provincial";
  } | null>(null);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(
    () => {
      try {
        const hasLoggedOut = safeStorage.getItem("s6_user_logged_out") === "true";
        if (hasLoggedOut) return null;

        const currentAuthUser = customAuth.getCurrentUser();
        if (currentAuthUser && isStrictDeveloperEmail(currentAuthUser.email)) {
          const preview = loadDevPreviewSession();
          return preview?.schoolId || null;
        }

        const primary = getPrimaryUserSession();
        if (primary?.schoolId && primary.schoolId !== "null") {
          if (primary.schoolId !== "general" || primary.code || primary.role === "teacher") {
            return normalizeCanonicalSchoolId(primary.schoolId) || primary.schoolId;
          }
        }

        const saved = safeStorage.getItem("s6_selectedSchoolId");
        if (saved && saved !== "null" && saved !== "undefined") {
          if (saved !== "general" && saved !== "academy") return saved;
          if (safeStorage.getItem("s6_isSchoolVerified") === "true" && (primary?.code || primary?.role === "teacher" || loadLocalAcademyStudentProfile())) {
            return "general";
          }
        }

        const cachedProfile = safeStorage.getItem("bayraq_cached_user_profile") || safeStorage.getItem("bairaq_cached_auth_user");
        if (cachedProfile) {
          const parsed = typeof cachedProfile === 'string' ? JSON.parse(cachedProfile) : cachedProfile;
          if (parsed?.schoolId && parsed.schoolId !== "general" && parsed.schoolId !== "null") return parsed.schoolId;
        }
        if (safeStorage.getItem("s6_isSchoolVerified") === "true" && loadLocalAcademyStudentProfile()) {
          return "general";
        }
        return null;
      } catch {
        return null;
      }
    },
  );
  const [isSchoolVerified, setIsSchoolVerified] = useState<boolean>(() => {
    try {
      const hasLoggedOut = safeStorage.getItem("s6_user_logged_out") === "true";
      if (hasLoggedOut) return false;

      const currentAuthUser = customAuth.getCurrentUser();
      if (currentAuthUser && isStrictDeveloperEmail(currentAuthUser.email)) {
        const preview = loadDevPreviewSession();
        return Boolean(preview?.schoolId);
      }

      const primary = getPrimaryUserSession();
      if (primary && (primary.code || primary.role === "teacher") && (isRealSchoolId(primary.schoolId) || isAcademySchoolId(primary.schoolId))) {
        return true;
      }

      const saved = safeStorage.getItem("s6_isSchoolVerified");
      const savedSchool = safeStorage.getItem("s6_selectedSchoolId");
      if (saved === "true" && savedSchool && savedSchool !== "null") {
        if (isAcademySchoolId(savedSchool) && loadLocalAcademyStudentProfile()) {
          return true;
        }
        if (savedSchool !== "general") {
          const cachedProfileStr = safeStorage.getItem("bayraq_cached_user_profile") || safeStorage.getItem("bairaq_cached_auth_user");
          if (cachedProfileStr) {
            const cached = typeof cachedProfileStr === 'string' ? JSON.parse(cachedProfileStr) : cachedProfileStr;
            if (cached && (cached.studentCode || cached.code || cached.teacherId || cached.role === "admin" || cached.role === "developer")) {
              return true;
            }
          }
        }
      }
    } catch {}
    return false;
  });

  useEffect(() => {
    try {
      if (isSchoolVerified) {
        safeStorage.setItem("s6_isSchoolVerified", "true");
      } else {
        const cachedProfile = safeStorage.getItem("bayraq_cached_user_profile") || safeStorage.getItem("bairaq_cached_auth_user");
        if (!cachedProfile) {
          safeStorage.setItem("s6_isSchoolVerified", "false");
        }
      }
    } catch {}
  }, [isSchoolVerified]);
  const [selectedStudentGrade, setSelectedStudentGrade] = useState<
    string | null
  >(() => {
    try {
      const currentAuthUser = customAuth.getCurrentUser();
      if (currentAuthUser && isStrictDeveloperEmail(currentAuthUser.email)) {
        const preview = loadDevPreviewSession();
        return preview?.grade || null;
      }
      return safeStorage.getItem("s6_selected_student_grade") || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (selectedStudentGrade) {
        safeStorage.setItem("s6_selected_student_grade", selectedStudentGrade);
      } else {
        safeStorage.removeItem("s6_selected_student_grade");
      }
    } catch {}
  }, [selectedStudentGrade]);

  const [verifiedStudentInfo, setVerifiedStudentInfo] = useState<any>(() => {
    try {
      const currentAuthUser = customAuth.getCurrentUser();
      if (currentAuthUser && isStrictDeveloperEmail(currentAuthUser.email)) {
        const preview = loadDevPreviewSession();
        return preview?.verifiedStudentInfo || null;
      }
      const primary = getPrimaryUserSession();
      if (primary && primary.code) {
        return {
          id: primary.code,
          code: primary.code,
          studentCode: primary.studentCode || primary.code,
          parentCode: primary.parentCode || primary.code,
          name: primary.studentName || primary.code,
          studentName: primary.studentName || primary.code,
          role: primary.role,
          schoolId: primary.schoolId,
          grade: primary.grade,
          section: primary.section,
          gender: primary.gender
        };
      }
      const cached = safeStorage.getItem("s6_verified_student_info");
      if (cached) return JSON.parse(cached);
    } catch {}
    return null;
  });

  useEffect(() => {
    try {
      if (verifiedStudentInfo) {
        safeStorage.setItem("s6_verified_student_info", JSON.stringify(verifiedStudentInfo));
      } else {
        safeStorage.removeItem("s6_verified_student_info");
      }
    } catch {}
  }, [verifiedStudentInfo]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [bannedCode, setBannedCode] = useState<string | null>(null);
  const [suspendedSchoolName, setSuspendedSchoolName] = useState<string | null>(null);
  const [activeKnightsCount, setActiveKnightsCount] = useState<number>(0);
  const [activeKnights, setActiveKnights] = useState<any[]>([]);
  const [showActiveKnights, setShowActiveKnights] = useState(false);
  const [chatSelectedUser, setChatSelectedUser] = useState<any>(null);
  const [isLoungeChatOpen, setIsLoungeChatOpen] = useState(false);
  const [isLoungeOpen, setIsLoungeOpen] = useState(false);
  const [todayTasksCount, setTodayTasksCount] = useState<number | null>(null);
  const [highlightTasksSection, setHighlightTasksSection] = useState<boolean>(false);
  const [apiSchools, setApiSchools] = useState<SchoolRecord[]>([]);



  // Real-time sync for active schools from internal PostgreSQL API
  useEffect(() => {
    let isMounted = true;
    const loadSchools = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const list = await schoolService.fetchSchools();
        if (isMounted) {
          setApiSchools(list);
        }
      } catch (err) {
        console.warn("Error fetching PostgreSQL schools:", err);
      }
    };
    loadSchools();
    const interval = setInterval(loadSchools, 120000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Monitor school suspension status in real-time
  useEffect(() => {
    if (!selectedSchoolId || portalType === 'developer') {
      setSuspendedSchoolName(null);
      return;
    }

    // Skip check for global developers/super admins
    if (userProfile?.role === 'developer' || userProfile?.role === 'superadmin') {
      setSuspendedSchoolName(null);
      return;
    }

    const schoolRef = doc(db, "schools", selectedSchoolId);
    const unsubscribe = onSnapshot(schoolRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const status = (data.status || '').toLowerCase();
        const isSusp = status === 'suspended' || status === 'disabled' || status === 'inactive' || status === 'معطلة' || status === 'موقوفة';
        
        if (isSusp) {
          setSuspendedSchoolName(data.name || selectedSchoolId);
        } else {
          setSuspendedSchoolName(null);
        }
      }
    }, (err) => {
      console.warn("Error listening to school status:", err);
    });

    return () => unsubscribe();
  }, [selectedSchoolId, userProfile?.role, portalType]);

  const performSuspensionLogout = () => {
    clearPrimaryUserSession();
    setSuspendedSchoolName(null);
    setSelectedSchoolId(null);
    setIsSchoolVerified(false);
    setPortalType("student");
    setLoggedInTeacher(null);
    setLoggedInDriver(null);
    setActiveSection("mayadeen");
    safeStorage.removeItem("s6_selectedSchoolId");
    safeStorage.removeItem("s6_preferred_school");
    safeStorage.removeItem("s6_userProfile");
    safeStorage.removeItem("bayraq_cached_user_profile");
    safeStorage.removeItem("bairaq_cached_auth_user");
    safeStorage.removeItem("bayraq_custom_auth_user");
    safeStorage.removeItem("s6_cached_teacher_data");
    safeStorage.removeItem("s6_isSchoolVerified");
    safeStorage.removeItem("s6_verified_student_info");
    safeStorage.removeItem("s6_selected_student_grade");
    safeStorage.removeItem("s6_auth_token");
    safeStorage.removeItem("s6_portalType");
    safeStorage.removeItem("s6_target_tab");
    safeStorage.removeItem("s6_target_parent_tab");
    safeStorage.removeItem("bayraq_user_role");
    customAuth.logout();
    setUser(null);
    setUserProfile(null);
    setVerifiedStudentInfo(null);
    setSelectedStudentGrade(null);
  };

  const allSchoolsList = useMemo(() => {
    const normalize = (name?: string) => 
      (name || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\s\-_]/g, '').trim();

    const seenIds = new Set<string>();
    const seenNames = new Set<string>();

    // 1. Start with SCHOOLS_DATA, but overwrite images and names if they exist in PostgreSQL
    const merged = SCHOOLS_DATA.map(sysSchool => {
      const sysNorm = normalize(sysSchool.name);
      const fs = apiSchools.find(f => f.id === sysSchool.id || normalize(f.name) === sysNorm);
      const item = {
        ...sysSchool,
        name: fs?.name || sysSchool.name,
        schoolBairaqImageUrl: fs?.coverUrl || fs?.schoolBairaqImageUrl || sysSchool.schoolBairaqImageUrl,
        schoolLogoUrl: fs?.logoUrl || fs?.schoolLogoUrl || sysSchool.schoolLogoUrl,
      };
      seenIds.add(item.id);
      seenNames.add(normalize(item.name));
      return item;
    });

    // 2. Add any schools that are purely in PostgreSQL
    apiSchools.forEach((fs) => {
      const fsNorm = normalize(fs.name);
      if (!seenIds.has(fs.id) && !seenNames.has(fsNorm)) {
        seenIds.add(fs.id);
        seenNames.add(fsNorm);
        merged.push({
          id: fs.id,
          name: fs.name || fs.id,
          governorate: fs.governorate || "العراق",
          studentsCount: fs.studentsCount || 0,
          teachersCount: 0,
          schoolBairaqImageUrl: fs.coverUrl || fs.schoolBairaqImageUrl || '/schools/cover1.jpg',
          schoolLogoUrl: fs.logoUrl || fs.schoolLogoUrl || '/school-logos/logo1.jpg',
        } as any);
      }
    });
    return merged;
  }, [apiSchools]);

  // Fetch active homework and competitions count for "Today's Tasks" card
  useEffect(() => {
    const targetSchoolId = selectedSchoolId || userProfile?.schoolId;
    if (!targetSchoolId) {
      setTodayTasksCount(0);
      return;
    }
    try {
      const q = query(collection(db, "schools", targetSchoolId, "ai_materials"));
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const tasks = snapshot.docs.filter((d) => {
            const data = d.data();
            return data.tool === "صناعة واجبات" || data.tool === "مسابقات صفية";
          });
          setTodayTasksCount(tasks.length);
        },
        (error) => {
          console.error("Error fetching tasks count:", error);
          setTodayTasksCount(0);
        }
      );
      return () => unsubscribe();
    } catch (e) {
      console.error(e);
      setTodayTasksCount(0);
    }
  }, [selectedSchoolId, userProfile?.schoolId]);

  // Fetch active knights count for student's exact school & section
  useEffect(() => {
    if (userProfile?.role === "student" && userProfile?.grade) {
      const targetSchool = selectedSchoolId || userProfile?.schoolId;
      const viewerSection =
        (userProfile as any)?.section ||
        (userProfile as any)?.studentSection ||
        (userProfile as any)?.className ||
        (userProfile as any)?.class ||
        userProfile?.grade ||
        "";
      const viewerLetter = extractSectionLetter(viewerSection);
      const usersRef = collection(db, "users");
      const queryConstraints: any[] = [
        where("role", "==", "student"),
        where("grade", "==", userProfile?.grade),
      ];
      if (isRealSchoolId(targetSchool)) {
        queryConstraints.unshift(where("schoolId", "==", targetSchool));
      }
      const q = query(usersRef, ...queryConstraints);

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const knights: any[] = [];
          snapshot.forEach(docSnap => {
            const d: any = docSnap.data();
            if (isRealSchoolId(targetSchool) && d.schoolId && !isStrictSchoolMatch(d.schoolId, targetSchool)) {
              return;
            }
            if (viewerLetter) {
              const kSection = d.section || d.studentSection || d.className || d.class || d.grade || "";
              const kLetter = extractSectionLetter(kSection);
              if (kLetter && kLetter !== viewerLetter) {
                return;
              }
            }
            knights.push({ id: docSnap.id, ...d });
          });
          setActiveKnights(knights);
          setActiveKnightsCount(knights.length > 0 ? knights.length : 1);
        },
        (error) => {
          console.error("Error fetching active knights:", error);
        },
      );

      return () => unsubscribe();
    }
  }, [userProfile?.role, userProfile?.grade, (userProfile as any)?.section, userProfile?.schoolId, selectedSchoolId]);

  const [gradeBroadcasts, setGradeBroadcasts] = useState<any[]>([]);

  // Fetch broadcasts published by admin/teachers/radio for the student's grade & school
  useEffect(() => {
    const currentGrade =
      userProfile?.grade ||
      verifiedStudentInfo?.grade ||
      selectedStudentGrade ||
      "";
    const currentSchool =
      selectedSchoolId ||
      userProfile?.schoolId ||
      verifiedStudentInfo?.schoolId ||
      safeStorage.getItem("s6_selectedSchoolId") ||
      safeStorage.getItem("s6_preferred_school") ||
      "";

    if (!currentSchool) {
      setGradeBroadcasts([]);
      return;
    }

    // Query broadcasts without strict orderBy so missing fields don't cause Firestore to exclude docs
    const q = query(collection(db, "broadcasts"));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const now = Date.now();
        const list = snapshot.docs
          .map((doc) => {
            const data = doc.data() as any;
            const timestampMs =
              data.timestampMs ||
              data.timestamp_ms ||
              (data.timestamp?.toMillis
                ? data.timestamp.toMillis()
                : typeof data.timestamp === "number"
                ? data.timestamp
                : Date.now());

            let expMs = 0;
            const expField = data.expiryDate || data.expiry_date;
            if (typeof expField === "number") {
              expMs = expField;
            } else if (expField?.toMillis) {
              expMs = expField.toMillis();
            } else if (expField instanceof Date) {
              expMs = expField.getTime();
            } else if (typeof expField === "string") {
              const parsed = new Date(expField).getTime();
              expMs = isNaN(parsed) ? (Number(expField) || 0) : parsed;
            }

            const schoolId = data.schoolId || data.school_id || "";
            const targetGrades = data.targetGrades || data.target_grades || [];

            return {
              id: doc.id,
              ...data,
              schoolId,
              targetGrades,
              timestampMs,
              expMs,
            };
          })
          .filter((b: any) => {
            // Expiry check
            if (b.expMs > 0 && b.expMs < now) return false;

            // School check
            if (!isSchoolMatch(currentSchool, b.schoolId)) {
              return false;
            }

            const currentSection = userProfile?.section || userProfile?.class || (userProfile as any)?.studentSection || (verifiedStudentInfo as any)?.section || "";

            // Strict Audience & Section Matching
            return matchesBroadcastAudience(b, {
              grade: currentGrade,
              section: currentSection,
              className: currentSection || currentGrade,
              isTeacher: false
            });
          })
          .sort((a, b) => b.timestampMs - a.timestampMs);

        setGradeBroadcasts(list);
      },
      (error) => {
        console.error("Error fetching grade broadcasts:", error);
      }
    );

    return () => unsubscribe();
  }, [
    userProfile?.grade,
    userProfile?.section,
    userProfile?.class,
    verifiedStudentInfo?.grade,
    (verifiedStudentInfo as any)?.section,
    selectedStudentGrade,
    selectedSchoolId,
    userProfile?.schoolId,
    verifiedStudentInfo?.schoolId,
  ]);

  /* Visibility change logic removed as it could cause black screen issues */
  /*
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        document.body.style.display = "none";
      } else {
        document.body.style.display = "block";
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);
  */

  useEffect(() => {
    safeStorage.setItem("app_notifications", JSON.stringify(notifications));
  }, [notifications]);

  // Request Browser Notification Permission & Register Push Tokens
  useEffect(() => {
    // تسجيل Service Worker وتهيئة إشعارات الويب فور تحميل التطبيق
    pushNotificationManager.initWebNotifications(userProfile?.id || userProfile?.studentId || 'guest_web').catch(() => {});
  }, [userProfile?.id, userProfile?.studentId]);

  // Register Device Push Token for current user / student / parent / teacher
  useEffect(() => {
    const activeId = userProfile?.studentId || userProfile?.id || user?.uid;
    if (activeId) {
      pushNotificationManager.initNativePush(
        String(activeId),
        userProfile?.role || portalType || 'student',
        selectedSchoolId || userProfile?.schoolId || ''
      ).catch(() => {});
    }
  }, [userProfile?.id, userProfile?.studentId, user?.uid, selectedSchoolId, portalType]);

  const [loggedInTeacher, setLoggedInTeacher] = useState<any>(() => {
    try {
      const hasLoggedOut = safeStorage.getItem("s6_user_logged_out") === "true";
      if (hasLoggedOut) return null;

      const currentAuthUser = customAuth.getCurrentUser();
      if (currentAuthUser && isStrictDeveloperEmail(currentAuthUser.email)) {
        const preview = loadDevPreviewSession();
        return preview?.loggedInTeacher || null;
      }

      const primary = getPrimaryUserSession();
      const savedRole = safeStorage.getItem("bayraq_user_role");
      const activeRole = String(primary?.role || savedRole || "").toLowerCase();
      // Never hydrate teacher session if the active device session belongs to another role (e.g. parent/student/admin/driver)
      if (activeRole && activeRole !== "teacher") {
        return null;
      }

      if (primary && primary.role === "teacher") {
        return {
          id: primary.teacherId || primary.code,
          code: primary.code,
          name: primary.teacherName || primary.studentName || "الأستاذ",
          schoolId: normalizeCanonicalSchoolId(primary.schoolId) || primary.schoolId,
          schoolName: primary.schoolName,
          subject: primary.subject || primary.specialization || "",
          specialization: primary.specialization || primary.subject || "",
          classes: primary.classes || [],
          role: "teacher"
        };
      }

      const stored = safeStorage.getItem("s6_cached_teacher_data");
      if (stored && activeRole === "teacher") {
        const parsed = JSON.parse(stored);
        if (parsed && (parsed.name || parsed.id || parsed.code) && (isRealSchoolId(parsed.schoolId) || isAcademySchoolId(parsed.schoolId))) {
          return parsed;
        }
      }
      const authUserRaw = safeStorage.getItem("bayraq_custom_auth_user") || localStorage.getItem("bairaq_cached_auth_user");
      if (authUserRaw) {
        const authUser = JSON.parse(authUserRaw);
        if (authUser && (authUser.role === "teacher" || authUser.role === "TEACHER") && (isRealSchoolId(authUser.schoolId) || isAcademySchoolId(authUser.schoolId))) {
          return authUser;
        }
      }
      const cachedProfile = safeStorage.getItem("bayraq_cached_user_profile");
      if (cachedProfile) {
        const prof = JSON.parse(cachedProfile);
        if (prof && (prof.role === "teacher" || prof.role === "TEACHER") && (isRealSchoolId(prof.schoolId) || isAcademySchoolId(prof.schoolId))) {
          return prof;
        }
      }
    } catch {}
    return null;
  });

  useEffect(() => {
    try {
      if (isDevUserActive) {
        safeStorage.removeItem("s6_cached_teacher_data");
        return;
      }
      const explicitRole = String(userProfile?.role || portalType || "").toLowerCase();
      if (loggedInTeacher && explicitRole === "teacher") {
        safeStorage.setItem("s6_cached_teacher_data", JSON.stringify(loggedInTeacher));
      } else if (!loggedInTeacher || (explicitRole && explicitRole !== "teacher")) {
        safeStorage.removeItem("s6_cached_teacher_data");
      }
    } catch {}
  }, [loggedInTeacher, portalType, userProfile?.role, isDevUserActive]);

  // Determine if the current session has an identified, verified school (or Bayraq Academy) and role
  const isRoleRecognized = useMemo(() => {
    const localAcademyStudent = loadLocalAcademyStudentProfile();
    const isAcademySession =
      isAcademySchoolId(selectedSchoolId) ||
      isAcademySchoolId(loggedInTeacher?.schoolId) ||
      isAcademySchoolId(verifiedStudentInfo?.schoolId) ||
      String(loggedInTeacher?.code || "").toUpperCase().startsWith("PROF-") ||
      String(loggedInTeacher?.id || "").startsWith("tch_acad_") ||
      String(verifiedStudentInfo?.code || "").toUpperCase().startsWith("ACAD-") ||
      (Boolean(localAcademyStudent) && (isAcademySchoolId(selectedSchoolId) || isSchoolVerified));

    if (!isSchoolVerified && !(Boolean(localAcademyStudent) && isAcademySchoolId(selectedSchoolId))) {
      return false;
    }
    if ((!selectedSchoolId && !isAcademySession) || selectedSchoolId === "null") return false;
    if (selectedSchoolId === "general" && !isAcademySession) return false;
    
    const role = portalType || userProfile?.role;
    if (!role || role === "guest") return false;

    const hasIdent = Boolean(
      userProfile?.studentCode ||
      userProfile?.code ||
      userProfile?.teacherId ||
      loggedInTeacher ||
      verifiedStudentInfo?.code ||
      verifiedStudentInfo?.id ||
      (isAcademySession && localAcademyStudent) ||
      role === "admin" ||
      role === "admin-boys" ||
      role === "admin-girls" ||
      role === "developer" ||
      userProfile?.isDeveloper
    );
    return Boolean(hasIdent);
  }, [isSchoolVerified, selectedSchoolId, userProfile, portalType, loggedInTeacher, verifiedStudentInfo]);

  useEffect(() => {
    if (safeStorage.getItem("s6_force_purge") === "true") {
      safeStorage.removeItem("s6_force_purge");
      purgeFirestore();
    }
  }, []);

  // Load cached school verified session automatically when school is selected
  useEffect(() => {
    // Session auto-resume disabled per request
  }, [selectedSchoolId, isSchoolVerified]);

  // Save cached school verified session automatically when verified state is active
  useEffect(() => {
    if (isSchoolVerified && selectedSchoolId) {
      try {
        const cacheObj = {
          portalType,
          verifiedStudentInfo,
          loggedInTeacher,
          loggedInDriver,
          selectedStudentGrade
        };
      } catch (e) {
        console.error("Error caching school verification:", e);
      }
    }
  }, [isSchoolVerified, selectedSchoolId, portalType, verifiedStudentInfo, loggedInTeacher, loggedInDriver, selectedStudentGrade]);

  const handleBroadcastMessage = async (
    message: string,
    targetGrades: string[],
    duration: number,
    targetSection?: string,
    targetSections?: string[],
    audioUrl?: string,
    targetRoles?: string[],
    imageUrl?: string,
    broadcastId?: string,
  ) => {
    if (!user) return;

    try {
      await broadcastService.sendBroadcast({
        id: broadcastId || undefined,
        schoolId: userProfile?.schoolId || selectedSchoolId || "",
        message,
        targetGrades,
        targetSection: targetSection || (targetGrades.length === 1 && targetGrades[0] !== 'الجميع' ? targetGrades[0] : 'ALL'),
        targetSections: targetSections || (targetSection ? [targetSection] : []),
        durationHours: duration,
        author: userProfile?.name || "الإدارة المدرسية",
        subject: 'الإذاعة المدرسية',
        targetLocation: 'ticker',
        type: 'school_broadcast',
        isSchoolBroadcast: true,
        audioUrl: audioUrl || undefined,
        imageUrl: imageUrl || undefined,
        targetRoles: targetRoles || ['all']
      });
    } catch (e) {
      console.error("Failed to send broadcast:", e);
    }
  };

  const handleBroadcastUpdate = async (
    broadcastId: string,
    newMessage: string,
  ) => {
    if (!user) return;
    try {
      await broadcastService.updateBroadcast(broadcastId, newMessage);
    } catch (e) {
      console.error("Failed to update broadcast:", e);
    }
  };

  function addNotification(
    title: string,
    message: string,
    type: AppNotification["type"],
    optionalId?: string,
    recipientRole?: "student" | "parent" | "teacher",
    showToast = true,
    broadcastId?: string
  ) {
    // Prevent broadcast and general announcements from popping up as toasts or playing sounds
    const finalShowToast = (type === "broadcast" || type === "general") ? false : showToast;

    const newNotif: AppNotification = {
      id: optionalId || Math.random().toString(36).substr(2, 9),
      title,
      message,
      timestamp: new Date().toISOString(),
      read: false,
      type,
      broadcastId,
      recipientRole:
        recipientRole ||
        (portalType?.startsWith("admin")
          ? "admin"
          : (portalType === "parent" || portalType === "teacher" || portalType === "driver"
            ? (portalType as any)
            : "student")),
    };

    setNotifications((prev) => {
      // Full list deduplication
      const combined = [newNotif, ...prev];
      const unique = Array.from(
        new Map(combined.map((n) => [n.id, n])).values(),
      );
      return unique;
    });

    if (finalShowToast) {
      setActiveToasts((prev) => {
        if (prev.some((t) => t.id === newNotif.id)) return prev;
        return [newNotif, ...prev];
      });
      sounds.playNotification();
    }
  }

  const removeToast = (id: string) => {
    setActiveToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const markNotificationAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    } catch (e) {
      // Ignore
    }
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const deleteNotification = (id: string, index: number) => {
    setNotifications((prev) =>
      prev.filter((n, idx) => !(n.id === id && idx === index)),
    );
  };

  const handleChallengeResponse = async (
    notif: any,
    status: "accepted" | "rejected",
  ) => {
    if (!user) return;

    try {
      // If it's a battalion challenge, we need to check if it's already been claimed
      if (notif.subType === "battalion" && status === "accepted") {
        const notifRef = doc(db, "notifications", notif.id);
        const freshNotif = await getDoc(notifRef);
        if (freshNotif.exists() && freshNotif.data().claimedBy) {
          alert(
            settings.language === "ar"
              ? "لقد سبقك فارس آخر في قبول هذا التحدي!"
              : "Another knight has already accepted this challenge!",
          );
          setNotification(null);
          return;
        }

        // Mark as claimed in the original notification (this is tricky because there are multiple notifications for battalion)
        // Better approach: Use a shared challenge document. But for now, we'll just proceed with the notification logic.
        // Actually, let's update the specific notification to read: true and mark as claimed.
        await updateDoc(notifRef, {
          status: "accepted",
          read: true,
          claimedBy: user.uid,
        });
      } else {
        await updateDoc(doc(db, "notifications", notif.id), {
          status,
          read: true,
        });
      }

      if (status === "accepted") {
        // Notify the challenger that the target has accepted and ask for confirmation
        await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: notif.challengerId,
          type: "challenge_accepted_by_target",
          targetId: user.uid,
          targetName: userProfile?.fullName || user.displayName || "فارس",
          challengeType: notif.subType,
          originalNotifId: notif.id,
          
          read: false,
        })
      });
      } else {
        // Notify the challenger of rejection
        await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: notif.challengerId,
          type: "challenge_response",
          status: "rejected",
          targetName: userProfile?.fullName || user.displayName || "فارس",
          challengeType: notif.subType,
          
          read: false,
        })
      });
      }

      setNotification(null);
    } catch (error) {
      console.error("Error responding to challenge:", error);
    }
  };

  const handleBattalionResponse = async (
    notif: any,
    status: "accepted" | "rejected",
  ) => {
    if (!user) return;
    try {
      await fetch(`/api/notifications/${notif.id}/read`, { method: 'PATCH' });

      if (status === "accepted") {
        if (notif.type === "battalion_invite") {
          await updateDoc(doc(db, "battalions", notif.battalionId), {
            members: arrayUnion(user.uid),
          });
          await setDoc(
            doc(db, "users", user.uid),
            {
              battalionId: notif.battalionId,
              battalionName: notif.battalionName,
            },
            { merge: true },
          );
        } else if (notif.type === "battalion_join_request") {
          await updateDoc(doc(db, "battalions", notif.battalionId), {
            members: arrayUnion(notif.requesterId),
          });
          await setDoc(
            doc(db, "users", notif.requesterId),
            {
              battalionId: notif.battalionId,
              battalionName: notif.battalionName,
            },
            { merge: true },
          );
          await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            userId: notif.requesterId,
            type: "battalion_join_accepted",
            battalionName: notif.battalionName,
            
            read: false,
          })
      });
        }
      }
      setNotification(null);
    } catch (error) {
      console.error("Error responding to battalion request:", error);
    }
  };

  const handleChallengerConfirmation = async (
    notif: any,
    confirmed: boolean,
  ) => {
    if (!user) return;

    try {
      await fetch(`/api/notifications/${notif.id}/read`, { method: 'PATCH' });

      if (confirmed) {
        // Final invite to the target
        await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: notif.targetId,
          type: "challenge_final_invite",
          challengerId: user.uid,
          challengerName: userProfile?.fullName || user.displayName || "فارس",
          
          read: false,
        })
      });

        // Trigger the arena for the challenger
        setDualConfig({
          opponent: { id: notif.targetId, name: notif.targetName },
          type: "1vs1",
        });
      } else {
        // Notify target of cancellation
        await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: notif.targetId,
          type: "challenge_cancelled",
          challengerName: userProfile?.fullName || user.displayName || "فارس",
          
          read: false,
        })
      });
      }
      setNotification(null);
    } catch (error) {
      console.error("Error confirming challenge:", error);
    }
  };

  const initializedProfile = useRef(false);

  // Session initialization
  useEffect(() => {
    safeSessionStorage.setItem("s6_session_active", "true");
  }, []);

  // 1. Auth Listener: Solely responsible for user state and instant local hydration
  useEffect(() => {
    const unsubscribeAuth = customAuth.onAuthStateChanged((currentUser: any) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        const isDevAccount = isStrictDeveloperEmail(currentUser.email) || currentUser.role === "developer" || currentUser.role === "dev" || currentUser.role === "superadmin";

        setUserProfile((prev: any) => {
          if (isStrictDeveloperEmail(currentUser.email)) {
            const devProfile = {
              uid: currentUser.uid || prev?.uid || 'dev_mntzr_main',
              email: String(currentUser.email).toLowerCase().trim(),
              fullName: 'المهندس منتظر (المطور العام)',
              name: 'المهندس منتظر (المطور العام)',
              role: 'developer',
              isDeveloper: true,
              isAdmin: true
            };
            try {
              safeStorage.setItem("bayraq_cached_user_profile", JSON.stringify(devProfile));
            } catch {}
            return devProfile;
          }
          const isSameIdentity =
            prev &&
            (!prev.uid || !currentUser.uid || prev.uid === currentUser.uid) &&
            (!prev.role || !currentUser.role || prev.role === currentUser.role);
          const nextProfile = isSameIdentity ? { ...prev, ...currentUser } : { ...currentUser };
          try {
            safeStorage.setItem("bayraq_cached_user_profile", JSON.stringify(nextProfile));
          } catch {}
          return nextProfile;
        });

        const currentRoleLower = String(currentUser.role || "").toLowerCase();
        if (currentRoleLower && currentRoleLower !== "teacher" && !devPreviewActiveRef.current) {
          setLoggedInTeacher(null);
          safeStorage.removeItem("s6_cached_teacher_data");
        }

        if (isDevAccount) {
          if (!devPreviewActiveRef.current) {
            clearStalePortalCaches({ preserveAuthTokens: true });
            setVerifiedStudentInfo(null);
            setLoggedInTeacher(null);
            setLoggedInDriver(null);
            setSelectedStudentGrade(null);
            setPortalType("developer");
            safeStorage.setItem("bayraq_user_role", "developer");
            safeStorage.setItem("s6_portalType", "developer");
            setIsSchoolVerified(true);
            safeStorage.setItem("s6_isSchoolVerified", "true");
          }
        } else if (currentUser.role) {
          let role = currentUser.role === "admin"
            ? (currentUser.adminBranch === "girls" ? "admin-girls" : "admin-boys")
            : currentUser.role;

          if (currentUser.role === "parent") {
            role = "parent";
          } else if (currentUser.role === "student") {
            role = "student";
          }

          setPortalType(role as any);
          safeStorage.setItem("bayraq_user_role", role);
        }

        const canonicalSchool = normalizeCanonicalSchoolId(currentUser.schoolId);
        if (!isDevAccount && (isRealSchoolId(canonicalSchool) || (isAcademySchoolId(canonicalSchool) && (currentUser.code || currentUser.role === "teacher")))) {
          const targetId = isAcademySchoolId(canonicalSchool) ? "general" : canonicalSchool;
          setSelectedSchoolId(targetId);
          safeStorage.setItem("s6_selectedSchoolId", targetId);
          setIsSchoolVerified(true);
          safeStorage.setItem("s6_isSchoolVerified", "true");
        } else if (isDevAccount) {
          setIsSchoolVerified(true);
          safeStorage.setItem("s6_isSchoolVerified", "true");
        }
      } else {
        const token = safeStorage.getItem("bairaq_jwt_token");
        if (!token) {
          safeStorage.setItem("s6_user_logged_out", "true");
          setIsSchoolVerified(false);
          safeStorage.setItem("s6_isSchoolVerified", "false");
          setLoggedInTeacher(null);
          setDevPreviewSession(null);
          safeStorage.removeItem("s6_cached_teacher_data");
        }
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // 2. Profile Listener: Depends on 'user', manages profile and init logic
  useEffect(() => {
    if (!user) {
      if (authReady) {
        const hasLoggedOut = safeStorage.getItem("s6_user_logged_out") === "true";
        if (hasLoggedOut) {
          setUserProfile(null);
        }
      }
      return;
    }

    let unsubscribeProfile: any = null;
    let interval: any = null;

    const docRef = doc(db, "users", user.uid);

    unsubscribeProfile = onSnapshot(
      docRef,
      (docSnap) => {
        if (!docSnap.exists()) {
          // Auto create profile silently
          setDoc(
            docRef,
            {
              fullName: user.displayName || (user.email ? user.email.split("@")[0] : "فارس جديد"),
              governorate: "غير محدد",
              profileCompleted: true,
              status: "online",
              role: user.role || "student",
              lastActive: new Date().toISOString(),
            },
            { merge: true }
          ).catch(console.error);
          return;
        }

        const profileData = docSnap.data();
        
        const devEmails = [
          'mntzralghanm527@gmail.com',
          'mntzr.alghanm527@gmail.com',
          'mntzralghanm527@googlemail.com',
          'mntzr.alghanm527@googlemail.com',
          'abdulradhaalmayali@gmail.com'
        ];
        const isDevUserEmail = Boolean(
          (user.email && devEmails.includes(user.email.toLowerCase().trim())) ||
          (profileData.email && devEmails.includes(profileData.email.toLowerCase().trim()))
        );

        if (isDevUserEmail) {
          profileData.role = "developer";
          profileData.fullName = "المهندس منتظر (المطور العام)";
          profileData.name = "المهندس منتظر (المطور العام)";
          profileData.email = "mntzralghanm527@gmail.com";
          profileData.isDeveloper = true;
          profileData.isAdmin = true;
        }

        // Fix for users who were accidentally named 'الحساب الحالي' during the previous broken login state
        if (profileData.fullName === 'الحساب الحالي' || profileData.name === 'الحساب الحالي') {
          const betterName = isDevUserEmail ? "المهندس منتظر (المطور العام)" : (user.displayName || user.email?.split('@')[0] || 'فارس بيرق');
          updateDoc(docRef, { 
            fullName: betterName,
            name: betterName 
          }).catch(console.error);
        }

        let finalBranch = profileData.adminBranch;
        const studentCode = (profileData.studentCode || (user as any).studentCode || "").trim().toUpperCase();
        if (profileData.role === "admin" || profileData.isAdmin) {
          if (studentCode.startsWith("ADM-B") || studentCode.startsWith("ADMB")) {
            finalBranch = "boys";
          } else if (studentCode.startsWith("ADM-G") || studentCode.startsWith("ADMG")) {
            finalBranch = "girls";
          }
          
          let finalSchoolId = profileData.schoolId || user.schoolId;
          if (finalSchoolId) {
            finalSchoolId = finalSchoolId.replace(/-(boys|girls)$/i, '');
          }

          if ((finalBranch && finalBranch !== profileData.adminBranch) || (finalSchoolId && finalSchoolId !== profileData.schoolId)) {
            profileData.adminBranch = finalBranch;
            profileData.schoolId = finalSchoolId;
            updateDoc(docRef, { adminBranch: finalBranch, schoolId: finalSchoolId }).catch(console.error);
          }
        }

        setUserProfile((prev: any) => {
          const sameIdentity =
            prev &&
            (!prev.uid || prev.uid === user.uid) &&
            (!prev.role || !profileData.role || prev.role === profileData.role);
          const base = sameIdentity ? prev : {};
          return {
            ...base,
            uid: user.uid,
            studentCode: (user as any).studentCode || (sameIdentity ? prev?.studentCode : undefined) || profileData.studentCode,
            ...profileData
          };
        });

        if (profileData.isBanned) {
          customAuth.logout();
          return;
        }

        if (profileData.progress) {
          setProgress((prev) => {
            const newProgress = { ...prev, ...profileData.progress };
            if (isDeepEqual(prev, newProgress)) return prev;
            return newProgress;
          });
        }

        // NAV LOGIC: Only apply on first init
        if (!initializedProfile.current) {
          const canonicalProfileSchool = normalizeCanonicalSchoolId(profileData.schoolId || user.schoolId);
          const hasRealProfileSchool = isRealSchoolId(canonicalProfileSchool);

          if (profileData.role === "teacher") {
            setPortalType("teacher");
            safeStorage.setItem("bayraq_user_role", "teacher");
            if (hasRealProfileSchool) {
              setSelectedSchoolId(canonicalProfileSchool);
              safeStorage.setItem("s6_selectedSchoolId", canonicalProfileSchool);
              setIsSchoolVerified(true);
            }
          } else if (profileData.role === "parent") {
            setPortalType("parent");
            setLoggedInTeacher(null);
            safeStorage.removeItem("s6_cached_teacher_data");
            safeStorage.setItem("bayraq_user_role", "parent");
            const actualStudentName = profileData.studentName || profileData.fullName || profileData.name || profileData.userName;
            setVerifiedStudentInfo((prev: any) => ({
              ...prev,
              studentCode: profileData.studentCode || prev?.studentCode,
              parentCode: profileData.parentCode || prev?.parentCode,
              schoolId: hasRealProfileSchool ? canonicalProfileSchool : prev?.schoolId,
              gender: profileData.gender || prev?.gender,
              grade: profileData.grade || prev?.grade,
              name: actualStudentName || prev?.name || "الطالب",
              studentName: actualStudentName || prev?.studentName || "الطالب",
              fullName: actualStudentName || prev?.fullName || "الطالب",
            }));
            if (profileData.grade) {
              setSelectedStudentGrade(profileData.grade);
            }
            if (hasRealProfileSchool) {
              setSelectedSchoolId(canonicalProfileSchool);
              safeStorage.setItem("s6_selectedSchoolId", canonicalProfileSchool);
              setIsSchoolVerified(true);
            }
          } else if (profileData.role === "driver") {
            setPortalType("driver");
            setLoggedInTeacher(null);
            safeStorage.removeItem("s6_cached_teacher_data");
            safeStorage.setItem("bayraq_user_role", "driver");
            if (hasRealProfileSchool) {
              setSelectedSchoolId(canonicalProfileSchool);
              safeStorage.setItem("s6_selectedSchoolId", canonicalProfileSchool);
              setIsSchoolVerified(true);
            }
          } else if (profileData.role === "admin" || profileData.isAdmin) {
            const branch = profileData.adminBranch || "boys";
            setPortalType(branch === "boys" ? "admin-boys" : "admin-girls");
            setLoggedInTeacher(null);
            safeStorage.removeItem("s6_cached_teacher_data");
            safeStorage.setItem("bayraq_user_role", branch === "boys" ? "admin-boys" : "admin-girls");
            if (hasRealProfileSchool) {
              setSelectedSchoolId(canonicalProfileSchool);
              safeStorage.setItem("s6_selectedSchoolId", canonicalProfileSchool);
              setIsSchoolVerified(true);
            }
          } else if (profileData.role === "student" || (!profileData.role && profileData.studentCode)) {
            const activeSessionRole = getPrimaryUserSession()?.role || safeStorage.getItem("bayraq_user_role");
            const keepTeacherSession = activeSessionRole === "teacher" && Boolean(loggedInTeacher);
            if (!keepTeacherSession) {
              setPortalType("student");
              setLoggedInTeacher(null);
              safeStorage.removeItem("s6_cached_teacher_data");
              safeStorage.setItem("bayraq_user_role", "student");
              if (profileData.grade) {
                setSelectedStudentGrade(profileData.grade);
              }
              if (hasRealProfileSchool || (isAcademySchoolId(canonicalProfileSchool) && (profileData.studentCode || loadLocalAcademyStudentProfile()))) {
                const targetSch = isAcademySchoolId(canonicalProfileSchool) ? "general" : canonicalProfileSchool;
                setSelectedSchoolId(targetSch);
                safeStorage.setItem("s6_selectedSchoolId", targetSch);
                setIsSchoolVerified(true);
              }
            }
          } else if (profileData.role === "developer" || profileData.role === "dev" || profileData.role === "superadmin") {
            if (!devPreviewActiveRef.current) {
              setPortalType("developer");
              safeStorage.setItem("bayraq_user_role", "developer");
            }
            if (hasRealProfileSchool) {
              setSelectedSchoolId(canonicalProfileSchool);
              safeStorage.setItem("s6_selectedSchoolId", canonicalProfileSchool);
            }
            setIsSchoolVerified(true);
          }

          // Profile check removed by user request
          initializedProfile.current = true;
        }
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.GET,
          `users/${user.uid}`,
          false,
        );
      },
    );

    // Heartbeat removed
    // interval = setInterval(() => { ...

    return () => {
      if (unsubscribeProfile) unsubscribeProfile();
      if (interval) clearInterval(interval);
    };
  }, [user]); // Only re-run when user changes

  useEffect(() => {
    const studentCode =
      userProfile?.studentCode ||
      verifiedStudentInfo?.code ||
      verifiedStudentInfo?.studentCode;
    const parentCode =
      userProfile?.parentCode || verifiedStudentInfo?.parentCode;
    const teacherCode =
      loggedInTeacher?.code ||
      (portalType === "teacher"
        ? userProfile?.code || userProfile?.studentCode
        : undefined);
    const activeUserId = user?.uid || "";

    if (!activeUserId && !studentCode && !parentCode && !teacherCode) return;
    if (!settings.sovereigntyNotifications) return;

    const possibleIdsSet = new Set<string>();
    const hasSpecificCode = Boolean(studentCode || parentCode || teacherCode);

    if (activeUserId) {
      possibleIdsSet.add(activeUserId);
      possibleIdsSet.add(activeUserId.trim());
      possibleIdsSet.add(activeUserId.trim().toUpperCase());
      possibleIdsSet.add(activeUserId.trim().toLowerCase());
    }

    const processCode = (rawCode?: string, isParent = false) => {
      if (!rawCode) return;
      const clean = rawCode.trim();
      const upper = clean.toUpperCase();
      const lower = clean.toLowerCase();

      possibleIdsSet.add(clean);
      possibleIdsSet.add(upper);
      possibleIdsSet.add(lower);

      const prefix = isParent ? "pcode_" : "scode_";
      possibleIdsSet.add(`${prefix}${clean}`);
      possibleIdsSet.add(`${prefix}${upper}`);
      possibleIdsSet.add(`${prefix}${lower}`);

      if (String(upper || "").startsWith("S-") || String(upper || "").startsWith("P-")) {
        const pure = upper.slice(2);
        possibleIdsSet.add(pure);
        possibleIdsSet.add(pure.toLowerCase());
        possibleIdsSet.add(`${prefix}${pure}`);
        possibleIdsSet.add(`${prefix}${pure.toLowerCase()}`);
      } else {
        const signPrefix = isParent ? "P-" : "S-";
        possibleIdsSet.add(`${signPrefix}${upper}`);
        possibleIdsSet.add(`${signPrefix}${lower}`);
        possibleIdsSet.add(`${prefix}${signPrefix}${upper}`);
        possibleIdsSet.add(`${prefix}${signPrefix}${lower}`);
      }
    };

    if (portalType === "student") {
      processCode(studentCode, false);
      if (selectedStudentGrade) {
        // Add original grade identifier to paths
        possibleIdsSet.add(`class_${selectedStudentGrade}`);
        if (selectedSchoolId) {
          possibleIdsSet.add(
            `class_${selectedSchoolId}_${selectedStudentGrade}`,
          );
          possibleIdsSet.add(`school_${selectedSchoolId}`);
        }

        // Form a robust normalized grade string
        let normalized = selectedStudentGrade.trim();
        // Remove everything inside parentheses, e.g., (بنين), (بنات)
        normalized = normalized.replace(/\s*\([^)]*\)/g, "");
        // Remove separate words like "بنين" or "بنات" or "مختلط" or "صباحي" or "مسائي"
        normalized = normalized.replace(
          /\b(بنين|بنات|مختلط|صباحي|مسائي)\b/g,
          "",
        );

        normalized = normalized.replace(/^ال/, "");
        normalized = normalized.replace(/\s+ال/g, " ");
        normalized = normalized
          .replace("الابتدائي", "ابتدائي")
          .replace("المتوسط", "متوسط")
          .replace("العلمي", "علمي")
          .replace("الأدبي", "أدبي")
          .replace("علمي", "علمي")
          .replace("أدبي", "أدبي");
        const mappedGrade = normalized.replace(/\s+/g, " ").trim();

        possibleIdsSet.add(`class_${mappedGrade}`);
        if (selectedSchoolId) {
          possibleIdsSet.add(`class_${selectedSchoolId}_${mappedGrade}`);
        }
      }
    } else if (portalType === "parent") {
      processCode(parentCode, true);
      const extraParentIds = [verifiedStudentInfo?.parentCode, userProfile?.parentCode, activeUserId].filter(Boolean);
      for (const pId of extraParentIds) {
        processCode(pId as string, true);
      }
    } else if (portalType === "teacher") {
      const teacherIds = [teacherCode, loggedInTeacher?.id, loggedInTeacher?.code, userProfile?.code, userProfile?.studentCode, activeUserId].filter(Boolean);
      for (const tId of teacherIds) {
        const clean = (tId as string).trim();
        const upper = clean.toUpperCase();
        const lower = clean.toLowerCase();
        possibleIdsSet.add(clean);
        possibleIdsSet.add(upper);
        possibleIdsSet.add(lower);
        possibleIdsSet.add(`tcode_${clean}`);
        possibleIdsSet.add(`tcode_${upper}`);
        possibleIdsSet.add(`tcode_${lower}`);
        possibleIdsSet.add(`tch_${clean}`);
        possibleIdsSet.add(`tch_${upper}`);
        possibleIdsSet.add(`tch_${lower}`);
        if (String(upper || "").startsWith("TCH-") || String(upper || "").startsWith("T-")) {
          const pure = String(upper || "").startsWith("TCH-") ? upper.slice(4) : upper.slice(2);
          possibleIdsSet.add(pure);
          possibleIdsSet.add(pure.toLowerCase());
          possibleIdsSet.add(`tcode_${pure}`);
          possibleIdsSet.add(`tcode_${pure.toLowerCase()}`);
          possibleIdsSet.add(`tch_${pure}`);
          possibleIdsSet.add(`tch_${pure.toLowerCase()}`);
          possibleIdsSet.add(`tcode_TCH-${pure}`);
          possibleIdsSet.add(`tcode_T-${pure}`);
          possibleIdsSet.add(`tch_TCH-${pure}`);
        } else {
          possibleIdsSet.add(`TCH-${upper}`);
          possibleIdsSet.add(`T-${upper}`);
          possibleIdsSet.add(`tcode_TCH-${upper}`);
          possibleIdsSet.add(`tch_TCH-${upper}`);
        }
      }
    }

    const possibleIds = Array.from(possibleIdsSet).filter(Boolean);
    const currentIdsStr = possibleIds.join(",");

    // Only clear cache and previous notifications if the user/codes actually changed
    if (prevPossibleIds.current !== currentIdsStr) {
      setNotifications((prev) =>
        prev.filter(
          (n) =>
            n.type === "alarm" || n.recipientRole === "admin" || !n.recipientRole,
        ),
      );
      processedFirestoreNotifs.current.clear();
      prevPossibleIds.current = currentIdsStr;
      lastProfileSwitchTime.current = Date.now();
    }

    if (possibleIds.length === 0) return;

    let isInitialLoad = processedFirestoreNotifs.current.size === 0;

    let isMounted = true;
    
    const fetchAppNotifs = async (signal?: AbortSignal) => {
       try {
         const res = await fetch(`/api/notifications?recipientIds=${encodeURIComponent(possibleIds.filter(id => id && id !== 'undefined').join(','))}`, { signal });
         if (!res.ok) {
           console.warn(`[App] Notification fetch failed: ${res.status}`);
           return;
         }
         
         const contentType = res.headers.get('content-type');
         if (!contentType || !contentType.includes('application/json')) {
            if (contentType?.includes('text/html')) {
                // Vite or SPA fallback might intercept during fast reloads/HMR
                // We'll safely ignore it to prevent cluttering the console
                return;
            }
            console.error('[App] Expected JSON notifications but got', contentType);
            return;
         }
         
         const data = await res.json();
         if (!isMounted || !data.success) return;
         
         const notifs = data.notifications
          .filter((d: any) => d.read === false || d.isRead === false)
          .filter((d: any) => !(portalType === "teacher" && d.type === "alarm"))
          .filter((d: any) => d.type !== "reminder")
          .filter((d: any) => {
            // If it's a direct notification to a specific ID, and that ID is one of ours, show it regardless of role
            if (d.recipientId && d.recipientId !== 'all' && possibleIds.includes(d.recipientId)) return true;

            if (d.recipientRole) {
              const r = d.recipientRole.toLowerCase();
              if (portalType === "teacher") return r === "teacher" || r === "cadre" || r === "staff" || r === "general";
              if (portalType === "parent") return r === "parent" || r === "general";
              return r === "student" || r === "general";
            }
            return true;
          });
          
         if (notifs.length > 0) {
           const specialDoc = notifs.find((d: any) => d.type === 'challenge' || d.type === 'reward' || d.type === 'sovereignty' || d.type === 'level_up');
           if (specialDoc) {
             setNotification(specialDoc);
           } else {
             setNotification(null);
           }
           
           notifs.forEach((doc: any) => {
             if (!processedFirestoreNotifs.current.has(doc.id)) {
               let title = doc.title || (settings.language === "ar" ? "إشعار جديد" : "New Notification");
               let message = doc.body || doc.message || "";
               let type = doc.type || "general";
               
               if (doc.type === "challenge") {
                 title = settings.language === "ar" ? "تحدي الـ 60 ثانية!" : "60 Second Challenge!";
               } else if (doc.type === "level_up") {
                 title = settings.language === "ar" ? "ترقية المستوى! 🏆" : "Level Up! 🏆";
               } else if (doc.type === "siege") {
                 title = settings.language === "ar" ? "تحدي الحصار! 🏰" : "Siege Challenge! 🏰";
               }
               
               let showToast = !isInitialLoad && Date.now() - lastProfileSwitchTime.current > 3000;
               let isNew = false;
               if (doc.createdAt) {
                 const notifTime = new Date(doc.createdAt).getTime();
                 if (Date.now() - notifTime > 60000) {
                   showToast = false;
                 } else {
                   isNew = true;
                 }
               } else {
                 isNew = !isInitialLoad;
               }
               if (portalType === "parent" && doc.type !== "classroom_lens") showToast = false;
               
               // Show native/system push notification (Messenger / Facebook style)
               if (isNew) {
                 pushNotificationManager.showLocalNotification(title, {
                   body: message,
                   icon: '/logo.png',
                   tag: `app_notif_${doc.id}`,
                   data: { url: doc.data?.url || '/' }
                 });
               }
               
               addNotification(title, message, type as any, doc.id, doc.recipientRole || doc.type, showToast, doc.metadata?.broadcastId);
               processedFirestoreNotifs.current.add(doc.id);
             }
           });
         } else {
           setNotification(null);
         }
         isInitialLoad = false;
       } catch (err: any) {
         if (err.name === 'AbortError') return;
         if (err.message?.includes('Failed to fetch')) {
             console.warn("Network drop while fetching app notifs");
             return;
         }
         console.error("Error fetching app notifs:", err);
       }
    };
    
    const abortController = new AbortController();
    fetchAppNotifs(abortController.signal);
    
    // Fast sync when coming back from background
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchAppNotifs();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    import('./lib/realtimeManager').then(({ realtimeManager }) => {
       realtimeManager.on('notifications_updated', () => fetchAppNotifs());
    });

    return () => {
       isMounted = false;
       abortController.abort();
       document.removeEventListener("visibilitychange", handleVisibilityChange);
       import('./lib/realtimeManager').then(({ realtimeManager }) => {
          realtimeManager.off('notifications_updated', () => fetchAppNotifs());
       });
    };
  }, [
    user?.uid,
    userProfile?.studentCode,
    verifiedStudentInfo?.code,
    verifiedStudentInfo?.studentCode,
    userProfile?.parentCode,
    verifiedStudentInfo?.parentCode,
    loggedInTeacher?.code,
    portalType,
    selectedStudentGrade,
    selectedSchoolId,
    settings.sovereigntyNotifications,
  ]);

  useEffect(() => {
    // Apply settings globally
    document.documentElement.style.setProperty(
      "--theme-primary",
      settings.themeColor === "blue"
        ? "#38bdf8"
        : settings.themeColor === "purple"
          ? "#bc13fe"
          : settings.themeColor === "gold"
            ? "#ffd700"
            : settings.themeColor === "emerald"
              ? "#00ff88"
              : "#ff0077",
    );
    document.documentElement.style.setProperty(
      "--theme-glow",
      settings.themeColor === "blue"
        ? "rgba(56, 189, 248, 0.5)"
        : settings.themeColor === "purple"
          ? "rgba(188, 19, 254, 0.5)"
          : settings.themeColor === "gold"
            ? "rgba(255, 215, 0, 0.5)"
            : settings.themeColor === "emerald"
              ? "rgba(0, 255, 136, 0.5)"
              : "rgba(255, 0, 119, 0.5)",
    );

    // Apply font family globally using data attributes
    document.documentElement.setAttribute("data-font", settings.fontFamily);

    // Remove old dynamic style if it exists
    const oldStyleEl = document.getElementById("dynamic-font-style");
    if (oldStyleEl) {
      oldStyleEl.remove();
    }

    safeStorage.setItem("s6_settings", JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    // Update rank based on mastered pages
    const masteredCount = progress.masteredPages?.length || 0;
    let newRank: "squire" | "knight" | "commander" | "guardian" = "squire";

    if (masteredCount >= 60) newRank = "guardian";
    else if (masteredCount >= 30) newRank = "commander";
    else if (masteredCount >= 10) newRank = "knight";

    if (progress.rank !== newRank) {
      setProgress((prev) => ({ ...prev, rank: newRank }));
    }
  }, [progress.masteredPages?.length, progress.rank]);

  useEffect(() => {
    if (user && notifications.length === 0) {
      addNotification(
        settings.language === "ar"
          ? "مرحباً بك في بوابة بيرق GATE 6! 👋"
          : "Welcome to BAYRAQ Gate GATE 6! 👋",
        settings.language === "ar"
          ? "نحن هنا لمساعدتك في رحلتك الدراسية. استكشف المحطات وابدأ التحدي!"
          : "We are here to help you in your study journey. Explore the stations and start the challenge!",
        "general",
      );
    }
  }, [user]);

  const [earnedBadge, setEarnedBadge] = useState<Badge | null>(null);

  const t = translations[settings.language];

  // Global Study Time Tracker
  useEffect(() => {
    if (activeSection === "unit-detail" && selectedUnitId) {
      const interval = setInterval(() => {
        updateProgress((prev) => ({
          ...prev,
          totalStudyTime: {
            ...prev.totalStudyTime,
            [selectedUnitId]: (prev.totalStudyTime[selectedUnitId] || 0) + 60,
          },
        }));
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [activeSection, selectedUnitId]);

  // Study Reminder Logic
  const alarmAudioRef = useRef<HTMLAudioElement | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const alarmInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!settings.studyReminder) return;

    const checkReminder = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      const now = new Date();
      const alarmTime = settings.studyReminder?.split(":").map(Number) || [
        0, 0,
      ];
      const [alarmHours, alarmMinutes] = alarmTime;
      const currentHours = now.getHours();
      const currentMinutes = now.getMinutes();
      const currentDay = now.getDay();

      // Reset hasFired if minute changed
      if (currentMinutes !== alarmMinutes) {
        setHasFired(false);
      }

      // Trigger if time matches, day is allowed, and not fired
      if (
        currentHours === alarmHours &&
        currentMinutes === alarmMinutes &&
        !hasFired &&
        (settings.studyReminderDays || []).includes(currentDay)
      ) {
        // 1. Play sound
        if (!alarmAudioRef.current) {
          alarmAudioRef.current = new Audio(settings.studyTone);
          alarmAudioRef.current.loop = true;
        } else if (alarmAudioRef.current.src !== settings.studyTone) {
          alarmAudioRef.current.src = settings.studyTone;
        }
        alarmAudioRef.current.play().catch(() => {});

        // 2. Request Wake Lock
        if ("wakeLock" in navigator) {
          try {
            wakeLockRef.current = await navigator.wakeLock.request("screen");
          } catch (err: any) {
            if (err.name !== "NotAllowedError") {
              console.error("Wake Lock request failed", err);
            }
          }
        }

        // 3. Set full-screen notification
        const msg =
          settings.language === "ar"
            ? "حان وقت الدراسة! هل أنت مستعد؟"
            : "It's study time! Are you ready?";
        setNotification({
          id: "study-reminder",
          type: "reminder",
          message: msg,
          timestamp: new Date(),
          read: false,
          isPersistent: true,
        });
        addNotification(
          settings.language === "ar" ? "تذكير دراسي" : "Study Reminder",
          msg,
          "alarm",
        );
        setHasFired(true);
      }
    };

    alarmInterval.current = setInterval(checkReminder, 15000);
    return () => {
      if (alarmInterval.current) clearInterval(alarmInterval.current);
    };
  }, [settings.studyReminder, settings.language, hasFired]);

  // Function to stop alarm
  const stopAlarm = async () => {
    if (alarmAudioRef.current) {
      alarmAudioRef.current.pause();
      alarmAudioRef.current.currentTime = 0;
    }
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(console.error);
      wakeLockRef.current = null;
    }
    if (
      notification &&
      notification.id &&
      notification.id !== "study-reminder"
    ) {
      try {
        await updateDoc(doc(db, "notifications", notification.id), {
          read: true,
          isRead: true,
        });
      } catch (err) {
        console.error("Failed to mark remote reminder as read", err);
      }
    }
    setNotification(null);
    setHasFired(false);
  };

  // Wrap setProgress to check for badges and award points
  const updateProgress = (updater: (prev: UserProgress) => UserProgress) => {
    setProgress((prev) => {
      const next = updater(prev);

      // Award points and resources if a new page is mastered
      if (next.masteredPages.length > prev.masteredPages.length && user) {
        updatePoints(user.uid, 50, "Mastered a page").catch(console.error);
        const userRef = doc(db, "users", user.uid);
        setDoc(
          userRef,
          {
            resources: increment(10),
          },
          { merge: true },
        ).catch(console.error);
      }

      const newBadges = checkNewBadges(prev, next);

      if (newBadges.length > 0) {
        // Add badges to progress
        const updatedBadges = { ...next.badges };
        const now = new Date().toISOString();
        newBadges.forEach((b) => {
          updatedBadges[b.id] = now;
        });

        // Trigger notification for the first one
        setEarnedBadge(newBadges[0]);

        newBadges.forEach((b) => {
          addNotification(
            settings.language === "ar"
              ? "وسام جديد! 🏆"
              : "New Badge Earned! 🏆",
            settings.language === "ar"
              ? `لقد حصلت على وسام "${b.title}". استمر في التقدم!`
              : `You've earned the "${b.title}" badge. Keep it up!`,
            "general",
          );
        });

        return { ...next, badges: updatedBadges };
      }

      return next;
    });
  };

  // Save settings and local progress whenever they change
  useEffect(() => {
    safeStorage.setItem("s6_activeSection", activeSection);
    if (selectedUnitId)
      safeStorage.setItem("s6_selectedUnitId", selectedUnitId.toString());
    safeStorage.setItem("s6_settings", JSON.stringify(settings));
    safeStorage.setItem("s6_progress", JSON.stringify(progress));
  }, [activeSection, selectedUnitId, settings, progress]);

  // Sync progress to Firestore
  useEffect(() => {
    if (!user) return;

    // We remove the auto-debounce write completely to stop quota exhaustion.
    // Progress will be persisted to safeStorage and restored on refresh.
    // The issue was progress mutating and triggering infinite loop.
  }, [progress, user]); // Only run when progress or user changes

  const resetProgress = () => {
    setProgress(INITIAL_PROGRESS);
    safeStorage.removeItem("s6_progress");
    // Also reset progress in Firestore
    if (user) {
      setDoc(
        doc(db, "users", user.uid),
        { progress: INITIAL_PROGRESS },
        { merge: true },
      ).catch(console.error);
    }
  };

  const clearNotes = () => {
    // Implement or leave as is if not needed
  };

  const resetSettings = () => {
    setSettings(INITIAL_SETTINGS);
    safeStorage.removeItem("s6_settings");
  };

  const handleSelectUnit = (unitId: UnitId) => {
    setSelectedUnitId(unitId);
    setActiveSection("unit-detail");
  };

  const [hubResetKey, setHubResetKey] = useState(0);

  const handleHomeNavigation = useCallback(() => {
    setIsChoosingSchool(false);
    setActiveSection("hub");
    setHubResetKey(prev => prev + 1);
  }, []);

  const handleDashboardNavigation = useCallback(() => {
    const isAdmin =
      portalType === "admin-boys" ||
      portalType === "admin-girls" ||
      (userProfile?.role === "admin" && portalType !== "parent");
    if (isAdmin) {
      if (!isRoleRecognized) {
        setActiveSection("mayadeen");
        setIsChoosingSchool(true);
        return;
      }
      setIsChoosingSchool(false);
      setActiveSection("admin-hub");
      return;
    }

    if (portalType === "parent" || userProfile?.role === "parent") {
      if (!isRoleRecognized) {
        setActiveSection("mayadeen");
        setIsChoosingSchool(true);
        return;
      }
      if (activeSection === "school-content" && portalType === "parent") {
        handleHomeNavigation();
      } else {
        setIsChoosingSchool(false);
        setActiveSection("school-content");
        setPortalType("parent");
      }
      return;
    }

    if (portalType === "teacher" || userProfile?.role === "teacher") {
      const isAcadTeacher =
        isAcademySchoolId(loggedInTeacher?.schoolId) ||
        String(loggedInTeacher?.id || "").startsWith("tch_acad_") ||
        String(loggedInTeacher?.code || "").toUpperCase().startsWith("PROF-");
      const targetTeacherSchool =
        (isAcadTeacher ? "general" : selectedSchoolId) ||
        loggedInTeacher?.schoolId ||
        "";
      if (!isRoleRecognized || !targetTeacherSchool) {
        setActiveSection("mayadeen");
        setIsChoosingSchool(true);
        return;
      }
      setSelectedSchoolId(targetTeacherSchool);
      safeStorage.setItem("s6_selectedSchoolId", targetTeacherSchool);
      setIsSchoolVerified(true);
      safeStorage.setItem("s6_isSchoolVerified", "true");
      setPortalType("teacher");
      setIsChoosingSchool(false);
      setActiveSection("school-content");
      return;
    }

    const localAcad = loadLocalAcademyStudentProfile();
    const hasVerifiedStudent = Boolean(
      verifiedStudentInfo?.code ||
      verifiedStudentInfo?.id ||
      (isRealSchoolId(userProfile?.schoolId) && userProfile?.studentCode)
    );
    if (!hasVerifiedStudent && localAcad) {
      setSelectedSchoolId("general");
      safeStorage.setItem("s6_selectedSchoolId", "general");
      setIsSchoolVerified(false);
      safeStorage.setItem("s6_isSchoolVerified", "false");
      setPortalType("student");
      setIsChoosingSchool(false);
      setActiveSection("school-content");
      return;
    }

    const targetSchool =
      selectedSchoolId ||
      verifiedStudentInfo?.schoolId ||
      userProfile?.schoolId ||
      "";
    if (!isRoleRecognized || !targetSchool || (!isRealSchoolId(targetSchool) && !isAcademySchoolId(targetSchool))) {
      setActiveSection("mayadeen");
      setIsChoosingSchool(true);
      return;
    }
    setSelectedSchoolId(targetSchool);
    safeStorage.setItem("s6_selectedSchoolId", targetSchool);
    setIsSchoolVerified(true);
    safeStorage.setItem("s6_isSchoolVerified", "true");
    setPortalType("student");
    setIsChoosingSchool(false);
    setActiveSection("school-content");
  }, [
    portalType,
    userProfile,
    isRoleRecognized,
    activeSection,
    handleHomeNavigation,
    loggedInTeacher,
    selectedSchoolId,
    verifiedStudentInfo,
  ]);

  const [isChoosingSchool, setIsChoosingSchool] = useState<boolean>(() => {
    try {
      const hasLoggedOut = safeStorage.getItem("s6_user_logged_out") === "true";
      if (hasLoggedOut) return true;

      const currentAuthUser = customAuth.getCurrentUser();
      if (currentAuthUser && isStrictDeveloperEmail(currentAuthUser.email)) {
        const preview = loadDevPreviewSession();
        if (preview) return false;
        const savedSection = safeStorage.getItem("s6_activeSection");
        return savedSection === "mayadeen";
      }

      const primary = getPrimaryUserSession();
      const savedSchool = safeStorage.getItem("s6_selectedSchoolId");
      const isVerifiedSaved = safeStorage.getItem("s6_isSchoolVerified") === "true";
      const hasValidAcademySession = Boolean(
        isVerifiedSaved &&
        (isAcademySchoolId(primary?.schoolId) || isAcademySchoolId(savedSchool)) &&
        (primary?.code || primary?.role === "teacher" || loadLocalAcademyStudentProfile())
      );
      const hasValidSchool = Boolean(
        (primary?.schoolId && primary.schoolId !== "general" && primary.schoolId !== "null") ||
        (savedSchool && savedSchool !== "general" && savedSchool !== "null") ||
        hasValidAcademySession
      );
      const hasCodeOrRole = Boolean(
        primary?.code ||
        primary?.role === "teacher" ||
        primary?.role === "admin-boys" ||
        primary?.role === "admin-girls" ||
        primary?.role === "admin" ||
        primary?.role === "developer" ||
        hasValidAcademySession
      );

      // Direct unverified users immediately to choosing a school in mayadeen
      if (!isVerifiedSaved || !hasValidSchool || !hasCodeOrRole) {
        return true;
      }

      const savedSection = safeStorage.getItem("s6_activeSection");
      if (savedSection === "mayadeen") return true;
      return false;
    } catch {
      return true;
    }
  });

  const exitDevPreview = useCallback((targetSection: AppSection = "dev-dashboard") => {
    devPreviewActiveRef.current = false;
    setDevPreviewSession(null);
    try {
      safeSessionStorage.removeItem(DEV_PREVIEW_SESSION_KEY);
    } catch {}
    setVerifiedStudentInfo(null);
    setLoggedInTeacher(null);
    setLoggedInDriver(null);
    setSelectedStudentGrade(null);
    setSelectedSchoolId(null);
    setIsSchoolVerified(false);
    setAcademyStudentPreview(false);
    safeStorage.removeItem("s6_verified_student_info");
    safeStorage.removeItem("s6_cached_teacher_data");
    safeStorage.removeItem("s6_selectedSchoolId");
    safeStorage.removeItem("s6_isSchoolVerified");
    safeStorage.removeItem("s6_portalType");
    safeStorage.removeItem("s6_selected_student_grade");
    safeStorage.removeItem("s6_target_parent_tab");
    safeStorage.removeItem("s6_target_tab");
    safeStorage.removeItem("s6_target_control_tab");
    safeStorage.removeItem("s6_target_ai_tool");
    safeStorage.setItem("bayraq_user_role", "developer");
    setPortalType("developer");
    setActiveSection(targetSection, "exitDevPreview");
  }, []);



  // School suspension status is synchronized by the primary school status listener above

  const renderContent = () => {
    const isAuthDevEmail = auth.currentUser?.email?.toLowerCase() === 'mntzralghanm527@gmail.com';
    const isProfileDevEmail = userProfile?.email?.toLowerCase() === 'mntzralghanm527@gmail.com';
    const isDeveloperEmail = isAuthDevEmail || isProfileDevEmail;
    const isDevOrSuper = portalType === 'developer' || portalType === 'superadmin' || isDeveloperEmail;

    if (suspendedSchoolName && !isDevOrSuper) {
      return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 backdrop-blur-xl p-6 text-center animate-in fade-in duration-500" dir="rtl">
          <div className="max-w-md w-full space-y-8">
            <div className="relative mx-auto w-24 h-24 flex items-center justify-center bg-rose-500/10 rounded-3xl border border-rose-500/20 shadow-[0_0_50px_rgba(244,63,94,0.2)]">
              <ShieldOff size={48} className="text-rose-500 animate-pulse" />
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-rose-600 rounded-full flex items-center justify-center border-2 border-black">
                <LockIcon size={12} className="text-white" />
              </div>
            </div>
            
            <div className="space-y-4">
              <h2 className="text-3xl font-black text-white leading-tight">
                تنبيه: تم تجميد <br />
                <span className="text-rose-400">حساب المدرسة</span>
              </h2>
              <p className="text-white/60 text-sm leading-relaxed font-medium">
                نعتذر منك، تم تعطيل وتجميد كافة خدمات مدرسة <br />
                <span className="text-white font-bold">({suspendedSchoolName})</span> <br />
                من قبل إدارة المنظومة (المطور) لأسباب فنية أو إدارية.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-start gap-3 text-right">
              <ShieldAlert size={20} className="text-amber-400 shrink-0 mt-1" />
              <p className="text-[11px] text-white/50 leading-relaxed">
                هذا الإجراء يمنع الدخول للمنصة التعليمية، لوحة الإدارة، وتطبيق أولياء الأمور والطلبة بشكل كامل حتى يتم معالجة الموقف من قبل الإدارة العامة للمدرسة.
              </p>
            </div>

            <button
              onClick={performSuspensionLogout}
              className="w-full py-4 bg-white text-black font-black rounded-2xl hover:bg-neutral-200 transition-all flex items-center justify-center gap-2 group"
            >
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              العودة للرئيسية
            </button>

            <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest">
              نظام بيرق التعليمي - الفئة الذهبية
            </p>
          </div>
        </div>
      );
    }

    if (!user) return <AuthPage onOpenPrivacy={() => setShowPrivacyPublic(true)} />;

    if (activeSection === "gate-6") {
      return <Gate6 onBack={() => setActiveSection('hub')} />;
    }

    if (activeSection === "privacy-policy") {
      return <PrivacyPolicy onBack={() => setActiveSection('control')} />;
    }

    // 1. If choosing school or in mayadeen section, show SchoolSelection
    if (isChoosingSchool || activeSection === "mayadeen") {
      return (
        <SchoolSelection
          language={settings.language}
          user={user}
          userProfile={userProfile}
          isSchoolVerified={isSchoolVerified}
          isRoleRecognized={isRoleRecognized}
          portalRole={portalType || userProfile?.role}
          notifications={memoizedNotifications}
          onBack={() => {
            setIsChoosingSchool(false);
            setShowRoleSelectionModal(true);
            safeStorage.removeItem("bayraq_user_role");
            setPortalType("student");
          }}
          onNavigateHome={handleHomeNavigation}
          onNavigateDashboard={handleDashboardNavigation}
          onNavigateHallOfFame={() => {
            setIsChoosingSchool(false);
            setActiveSection("hall-of-fame");
          }}
          onOpenNotifications={() => {
            setIsNotificationDrawerOpen(true);
          }}
          onSelectSchool={(id) => {
            const canonicalTarget = normalizeCanonicalSchoolId(id) || id;
            setSelectedSchoolId(canonicalTarget);
            setIsSchoolVerified(false);
            safeStorage.setItem("s6_isSchoolVerified", "false");
            safeStorage.setItem("s6_selectedSchoolId", canonicalTarget);
            setIsChoosingSchool(false);
            setActiveSection("school-content");
          }}
        />
      );
    }

    const effectiveSection = activeSection;

    // 2. Main structure
    console.log("[DEBUG] rendering section:", effectiveSection, "portalType:", portalType);
    switch (effectiveSection as string) {
      case "school-content": {
        console.log("[DEBUG] portalType inside school-content:", portalType);
        const rawTargetSchool =
          selectedSchoolId ||
          verifiedStudentInfo?.schoolId ||
          loggedInTeacher?.schoolId ||
          (isRealSchoolId(userProfile?.schoolId) ? userProfile?.schoolId : "") ||
          "";
        const activeTargetSchoolId = normalizeCanonicalSchoolId(rawTargetSchool) || rawTargetSchool;
        const cleanActiveSchoolId = (activeTargetSchoolId || "").replace(/-(boys|girls)$/i, "");
        const currentSchool = isRealSchoolId(activeTargetSchoolId)
          ? allSchoolsList.find((s) => s.id === activeTargetSchoolId || s.id === cleanActiveSchoolId)
          : undefined;
        const institutionName = isDevUserActive
          ? (currentSchool?.name || (isRealSchoolId(selectedSchoolId) ? getOfficialSchoolName(selectedSchoolId!) : "منظومة بيرق التعليمية (الإدارة العامة)"))
          : (currentSchool?.name ||
             (isAcademySchoolId(activeTargetSchoolId) ? "أكاديمية بيرق الرقمية" : "") ||
             (verifiedStudentInfo?.schoolName && verifiedStudentInfo.schoolName !== "أكاديمية بيرق الرقمية" ? verifiedStudentInfo.schoolName : "") ||
             (loggedInTeacher?.schoolName && loggedInTeacher.schoolName !== "أكاديمية بيرق الرقمية" ? loggedInTeacher.schoolName : "") ||
             (userProfile?.schoolName && userProfile?.schoolName !== "أكاديمية بيرق الرقمية" ? userProfile.schoolName : "") ||
             (isRealSchoolId(activeTargetSchoolId) ? getOfficialSchoolName(activeTargetSchoolId) : ""));

        const isAcademy =
          selectedSchoolId === "general" || selectedSchoolId === "academy";

        const handleAccessVerify = async (code: string, isParent: boolean) => {
          setIsVerifying(true);
          try {
              const isDevPreviewMode = Boolean(
                isDevUserActive ||
                isStrictDeveloperEmail(customAuth.getCurrentUser()?.email) ||
                isStrictDeveloperEmail(auth.currentUser?.email)
              );

              const user = await customAuth.loginWithCode(
                code,
                selectedSchoolId || undefined,
                { previewOnly: isDevPreviewMode }
              );

              if (selectedSchoolId && selectedSchoolId !== "all" && !isStrictSchoolMatch(user.schoolId, selectedSchoolId)) {
                throw new Error("هذا الكود غير مسجل في هذه المدرسة، حيث تم توليده حصراً لمدرسة أخرى. يرجى اختيار مدرستك الصحيحة من قسم الميادين.");
              }

              setIsSchoolVerified(true);
              initializedProfile.current = true;
              if (!isDevPreviewMode) {
                safeStorage.setItem("s6_isSchoolVerified", "true");
                safeStorage.setItem("s6_user_logged_out", "false");
              }

              const rawSchool = user.schoolId || selectedSchoolId || "";
              const resolvedSchool = normalizeCanonicalSchoolId(rawSchool) || rawSchool.replace(/-(boys|girls)$/i, '');
              setSelectedSchoolId(resolvedSchool);
              if (!isDevPreviewMode) {
                safeStorage.setItem("s6_selectedSchoolId", resolvedSchool);
              }

              const cleanSchoolId = resolvedSchool.replace(/-(boys|girls)$/i, '');
              const matchedSchool = allSchoolsList.find(
                s => s.id === resolvedSchool || s.id === cleanSchoolId || s.name === resolvedSchool || s.name === cleanSchoolId
              );
              const rawInstName = matchedSchool?.name || (user as any).schoolName || getOfficialSchoolName(resolvedSchool);
              const resolvedInstitutionName = rawInstName === "أكاديمية بيرق الرقمية" && isRealSchoolId(resolvedSchool)
                ? getOfficialSchoolName(resolvedSchool)
                : rawInstName;
              
              // Save to device Keychain/Local Storage ONLY for real user logins (skip during Developer Preview)
              if (!isDevPreviewMode) {
                try {
                  saveAccessCode({
                    code: code.trim().toUpperCase(),
                    role: user.role,
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    studentName: user.displayName || (user as any).name || (user as any).studentName
                  });
                } catch (saveErr) {}
              }

              const cleanUserCode = code.trim().toUpperCase();

              if (
                user.role === "teacher" ||
                (user as any).role === "TEACHER"
              ) {
                setPortalType("teacher");
                setVerifiedStudentInfo(null);
                setSelectedStudentGrade(null);
                setLoggedInDriver(null);
                setActiveSection("school-content");

                const detectedSpecialization = (user as any).specialization || (user as any).subject || (user as any).material || "";
                const teacherObj = {
                  id: user.uid || (user as any).id,
                  code: cleanUserCode,
                  name:
                    user.displayName ||
                    (user as any).name ||
                    (user as any).teacherName ||
                    "الأستاذ المحاضر",
                  schoolId: resolvedSchool,
                  schoolName: resolvedInstitutionName,
                  subject: detectedSpecialization || "المنهج الوزاري",
                  specialization: detectedSpecialization || "المنهج الوزاري",
                  grade: (user as any).grade || "السادس العلمي",
                  classes: (user as any).classes || [],
                  bio: (user as any).bio || "",
                  role: "teacher",
                };
                setLoggedInTeacher(teacherObj);

                if (isDevPreviewMode) {
                  devPreviewActiveRef.current = true;
                  setDevPreviewSession({
                    role: "teacher",
                    roleLabel: "الأستاذ",
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    targetName: teacherObj.name,
                    activeSection: "school-content",
                    loggedInTeacher: teacherObj
                  });
                } else {
                  safeStorage.setItem("bayraq_user_role", "teacher");
                  safeStorage.setItem("s6_portalType", "teacher");
                  safeStorage.removeItem("s6_verified_student_info");
                  safeStorage.removeItem("s6_selected_student_grade");
                  safeStorage.removeItem("s6_target_parent_tab");
                  safeStorage.setItem("s6_activeSection", "school-content");
                  try {
                    safeStorage.setItem("s6_cached_teacher_data", JSON.stringify(teacherObj));
                  } catch {}
                  const cleanTeacherProfile = {
                    ...user,
                    uid: user.uid || teacherObj.id,
                    id: teacherObj.id,
                    teacherId: teacherObj.id,
                    role: "teacher",
                    name: teacherObj.name,
                    fullName: teacherObj.name,
                    displayName: teacherObj.name,
                    code: cleanUserCode,
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    subject: teacherObj.subject,
                    specialization: teacherObj.specialization,
                    classes: teacherObj.classes,
                  };
                  setUserProfile(cleanTeacherProfile);
                  try {
                    safeStorage.setItem("bayraq_cached_user_profile", JSON.stringify(cleanTeacherProfile));
                  } catch {}

                  savePrimaryUserSession({
                    role: "teacher",
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    studentName: teacherObj.name,
                    teacherName: teacherObj.name,
                    teacherId: teacherObj.id,
                    subject: teacherObj.subject,
                    specialization: teacherObj.specialization,
                    classes: teacherObj.classes
                  });
                }
              } else if (
                user.role === "admin" ||
                (user as any).role === "ADMIN"
              ) {
                let branch: "admin-boys" | "admin-girls" = "admin-girls";
                if (cleanUserCode.startsWith("ADM-B") || cleanUserCode.startsWith("ADMB")) {
                  branch = "admin-boys";
                } else if (cleanUserCode.startsWith("ADM-G") || cleanUserCode.startsWith("ADMG")) {
                  branch = "admin-girls";
                } else if ((user as any).adminBranch === "boys") {
                  branch = "admin-boys";
                } else if ((user as any).adminBranch === "girls") {
                  branch = "admin-girls";
                } else {
                  branch = resolvedSchool.includes("boys") ? "admin-boys" : "admin-girls";
                }
                
                setLoggedInTeacher(null);
                setLoggedInDriver(null);
                setPortalType(branch);
                setActiveSection("admin-hub");

                const adminInfo = {
                  id: user.uid,
                  code: cleanUserCode,
                  name: user.displayName || "",
                  role: "admin",
                  schoolId: resolvedSchool,
                  schoolName: resolvedInstitutionName,
                };
                setVerifiedStudentInfo(adminInfo);

                if (isDevPreviewMode) {
                  devPreviewActiveRef.current = true;
                  setDevPreviewSession({
                    role: branch,
                    roleLabel: branch === "admin-boys" ? "إدارة البنين" : "إدارة البنات",
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    targetName: adminInfo.name || "إدارة المدرسة",
                    activeSection: "admin-hub",
                    verifiedStudentInfo: adminInfo
                  });
                } else {
                  safeStorage.removeItem("s6_cached_teacher_data");
                  safeStorage.removeItem("s6_target_tab");
                  safeStorage.removeItem("s6_target_parent_tab");
                  safeStorage.setItem("bayraq_user_role", branch);
                  safeStorage.setItem("s6_portalType", branch);
                  safeStorage.setItem("s6_activeSection", "admin-hub");
                  
                  try {
                    const docRef = doc(db, "users", user.uid || (user as any).id);
                    setDoc(docRef, { 
                      role: "admin", 
                      studentCode: cleanUserCode, 
                      adminBranch: branch === "admin-boys" ? "boys" : "girls",
                      schoolId: resolvedSchool,
                      schoolName: resolvedInstitutionName
                    }, { merge: true });
                  } catch(e) {}

                  const cleanAdminProfile = {
                    ...user,
                    ...adminInfo,
                    role: "admin",
                    isAdmin: true,
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    adminBranch: branch === "admin-boys" ? "boys" : "girls",
                  };
                  setUserProfile(cleanAdminProfile);
                  try {
                    safeStorage.setItem("bayraq_cached_user_profile", JSON.stringify(cleanAdminProfile));
                  } catch {}

                  savePrimaryUserSession({
                    role: branch,
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    studentName: user.displayName || "مدير المدرسة"
                  });
                }
              } else if (user.role === "parent" || (isParent && user.role !== "student") || cleanUserCode.startsWith('PAR-') || cleanUserCode.startsWith('PCODE-')) {
                setLoggedInTeacher(null);
                setLoggedInDriver(null);
                setPortalType("parent");
                setActiveSection("hub");

                const studentGrade =
                  (user as any).grade ||
                  (user as any).academicLevel ||
                  "";
                if (studentGrade) {
                  setSelectedStudentGrade(studentGrade);
                }
                const parentInfo = {
                  id: user.uid,
                  parentCode: cleanUserCode,
                  code: cleanUserCode,
                  studentCode: (user as any).studentCode || cleanUserCode,
                  name:
                    (user as any).studentName ||
                    user.displayName ||
                    "",
                  studentName:
                    (user as any).studentName ||
                    user.displayName ||
                    "",
                  role: "parent",
                  grade: studentGrade,
                  section: (user as any).section || (user as any).studentSection || (user as any).class || "",
                  schoolId: resolvedSchool,
                  schoolName: resolvedInstitutionName,
                  gender: (user as any).gender,
                };
                setVerifiedStudentInfo(parentInfo);

                if (isDevPreviewMode) {
                  devPreviewActiveRef.current = true;
                  setDevPreviewSession({
                    role: "parent",
                    roleLabel: "ولي أمر",
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    targetName: parentInfo.studentName ? `ولي أمر ${parentInfo.studentName}` : "ولي الأمر",
                    grade: studentGrade,
                    activeSection: "hub",
                    verifiedStudentInfo: parentInfo
                  });
                } else {
                  safeStorage.removeItem("s6_cached_teacher_data");
                  safeStorage.removeItem("s6_target_tab");
                  safeStorage.removeItem("s6_target_control_tab");
                  safeStorage.removeItem("s6_target_ai_tool");
                  safeStorage.setItem("bayraq_user_role", "parent");
                  safeStorage.setItem("s6_portalType", "parent");
                  safeStorage.setItem("s6_activeSection", "hub");

                  const cleanParentProfile = {
                    ...user,
                    ...parentInfo,
                    fullName: user.displayName || (parentInfo.studentName ? `ولي أمر ${parentInfo.studentName}` : "ولي الأمر"),
                    role: "parent",
                    isAdmin: false,
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                  };
                  setUserProfile(cleanParentProfile);
                  try {
                    safeStorage.setItem("bayraq_cached_user_profile", JSON.stringify(cleanParentProfile));
                  } catch {}

                  savePrimaryUserSession({
                    role: "parent",
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    studentName: parentInfo.studentName,
                    parentCode: cleanUserCode,
                    studentCode: parentInfo.studentCode,
                    grade: studentGrade,
                    section: parentInfo.section,
                    gender: parentInfo.gender
                  });
                }
              } else if (user.role === "driver") {
                setLoggedInTeacher(null);
                setPortalType("driver");
                setActiveSection("school-content");

                const driverInfo = {
                  id: user.uid,
                  code: cleanUserCode,
                  name: user.displayName || "",
                  role: "driver",
                  schoolId: resolvedSchool,
                  schoolName: resolvedInstitutionName,
                };
                setVerifiedStudentInfo(driverInfo);

                if (isDevPreviewMode) {
                  devPreviewActiveRef.current = true;
                  setDevPreviewSession({
                    role: "driver",
                    roleLabel: "سائق حافلة",
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    targetName: driverInfo.name || "كابتن الباص",
                    activeSection: "school-content",
                    verifiedStudentInfo: driverInfo
                  });
                } else {
                  safeStorage.removeItem("s6_cached_teacher_data");
                  safeStorage.removeItem("s6_target_tab");
                  safeStorage.removeItem("s6_target_parent_tab");
                  safeStorage.setItem("bayraq_user_role", "driver");
                  safeStorage.setItem("s6_portalType", "driver");
                  safeStorage.setItem("s6_activeSection", "school-content");

                  const cleanDriverProfile = {
                    ...user,
                    ...driverInfo,
                    role: "driver",
                    isAdmin: false,
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                  };
                  setUserProfile(cleanDriverProfile);
                  try {
                    safeStorage.setItem("bayraq_cached_user_profile", JSON.stringify(cleanDriverProfile));
                  } catch {}

                  savePrimaryUserSession({
                    role: "driver",
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    studentName: user.displayName || "كابتن الباص"
                  });
                }
              } else {
                // Student
                setLoggedInTeacher(null);
                setLoggedInDriver(null);
                setPortalType("student");
                setActiveSection("school-content");

                const studentGrade =
                  (user as any).grade ||
                  (user as any).academicLevel ||
                  "";
                if (studentGrade) {
                  setSelectedStudentGrade(studentGrade);
                }
                const stuInfo = {
                  id: user.uid,
                  code: cleanUserCode,
                  studentCode: (user as any).studentCode || cleanUserCode,
                  name:
                    user.displayName ||
                    (user as any).name ||
                    "طالب الأكاديمية",
                  role: "student",
                  grade: studentGrade || "",
                  section: (user as any).section || (user as any).studentSection || (user as any).class || "",
                  class: (user as any).class || (user as any).className || (user as any).section || "",
                  schoolId: resolvedSchool,
                  schoolName: resolvedInstitutionName,
                  gender: (user as any).gender,
                };
                setVerifiedStudentInfo(stuInfo);

                if (isDevPreviewMode) {
                  devPreviewActiveRef.current = true;
                  setDevPreviewSession({
                    role: "student",
                    roleLabel: "طالب",
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    targetName: stuInfo.name,
                    grade: studentGrade,
                    activeSection: "school-content",
                    verifiedStudentInfo: stuInfo
                  });
                } else {
                  safeStorage.removeItem("s6_cached_teacher_data");
                  safeStorage.removeItem("s6_target_parent_tab");
                  safeStorage.removeItem("s6_target_control_tab");
                  safeStorage.removeItem("s6_target_ai_tool");
                  safeStorage.setItem("bayraq_user_role", "student");
                  safeStorage.setItem("s6_portalType", "student");
                  safeStorage.setItem("s6_activeSection", "school-content");

                  const cleanStudentProfile = {
                    ...user,
                    ...stuInfo,
                    fullName: stuInfo.name,
                    role: "student",
                    isAdmin: false,
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                  };
                  setUserProfile(cleanStudentProfile);
                  try {
                    safeStorage.setItem("bayraq_cached_user_profile", JSON.stringify(cleanStudentProfile));
                  } catch {}

                  savePrimaryUserSession({
                    role: "student",
                    schoolId: resolvedSchool,
                    schoolName: resolvedInstitutionName,
                    code: cleanUserCode,
                    studentName: stuInfo.name,
                    studentCode: stuInfo.studentCode,
                    grade: studentGrade,
                    section: stuInfo.section,
                    gender: stuInfo.gender
                  });
                }
              }
            } catch (e: any) {
              if (e.message === 'SCHOOL_SUSPENDED' || e.isSchoolSuspended) {
                setSuspendedSchoolName(e.schoolName || institutionName || "المدرسة");
              } else if (e.message === 'ACCOUNT_BANNED') {
                setBannedCode(code);
              } else {
                const errMsg = e.message || "هذا الكود غير موجود في مركز أكواد المدرسة";
                addNotification(
                  "خطأ في التحقق",
                  errMsg,
                  "alarm",
                );
                throw new Error(errMsg);
              }
            } finally {
              setIsVerifying(false);
            }
          };

        if (!isSchoolVerified) {
          if (bannedCode) {
            return (
              <div className="fixed inset-0 bg-[#050A18] flex flex-col items-center justify-center p-6 text-center z-[110]" dir="rtl">
                <button 
                  onClick={() => setBannedCode(null)}
                  style={{ top: 'calc(0.75rem + env(safe-area-inset-top, 0px))' }}
                  className="fixed right-6 w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 transition-all"
                >
                  <ArrowRight size={20} />
                </button>
                <div className="max-w-sm w-full bg-rose-500/10 border border-rose-500/20 rounded-3xl p-8 flex flex-col items-center gap-4">
                  <div className="w-20 h-20 bg-rose-500/20 rounded-full flex items-center justify-center text-rose-400 mb-2 shadow-[0_0_30px_rgba(244,63,94,0.3)]">
                    <LockIcon size={36} />
                  </div>
                  <h2 className="text-3xl font-black text-rose-400 drop-shadow-[0_0_10px_rgba(244,63,94,0.5)]">حساب مجمد</h2>
                  <p className="text-rose-400/80 text-base leading-relaxed mt-2 text-center">
                    عذراً، لقد تم تجميد هذا الحساب من قبل الإدارة. يرجى مراجعة إدارة المدرسة لمعرفة السبب وطلب رفع التجميد.
                  </p>
                  <button 
                    onClick={() => setBannedCode(null)}
                    className="mt-6 w-full py-4 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 rounded-xl font-bold transition-all active:scale-95"
                  >
                    العودة للرئيسية
                  </button>
                </div>
              </div>
            );
          }

          if (isAcademy) {
            return (
              <BayraqAcademyHub
                onVerify={handleAccessVerify}
                onBack={() => {
                  const primary = getPrimaryUserSession();
                  if (loggedInTeacher && (isAcademySchoolId(loggedInTeacher.schoolId) || String(loggedInTeacher.code || "").toUpperCase().startsWith("PROF-") || String(loggedInTeacher.id || "").startsWith("tch_acad_"))) {
                    setSelectedSchoolId("general");
                    setIsSchoolVerified(true);
                    safeStorage.setItem("s6_selectedSchoolId", "general");
                    safeStorage.setItem("s6_isSchoolVerified", "true");
                  } else if (primary && (isRealSchoolId(primary.schoolId) || (isAcademySchoolId(primary.schoolId) && primary.code))) {
                    setSelectedSchoolId(primary.schoolId);
                    setIsSchoolVerified(true);
                    safeStorage.setItem("s6_selectedSchoolId", primary.schoolId);
                    safeStorage.setItem("s6_isSchoolVerified", "true");
                  } else if (!loadLocalAcademyStudentProfile() && !verifiedStudentInfo) {
                    setSelectedSchoolId(null);
                    safeStorage.removeItem("s6_selectedSchoolId");
                    safeStorage.removeItem("s6_preferred_school");
                  }
                  setActiveSection("mayadeen");
                }}
                isVerifying={isVerifying}
                isStudentAuthenticated={Boolean(verifiedStudentInfo)}
                studentInfo={verifiedStudentInfo}
                onLogout={() => {
                  if (isDevUserActive) {
                    exitDevPreview("mayadeen");
                    return;
                  }
                  clearPrimaryUserSession();
                  setVerifiedStudentInfo(null);
                  setLoggedInTeacher(null);
                  setIsSchoolVerified(false);
                  setSelectedSchoolId(null);
                  safeStorage.setItem("s6_isSchoolVerified", "false");
                  safeStorage.removeItem("s6_cached_teacher_data");
                  safeStorage.removeItem("s6_verified_student_info");
                  safeStorage.removeItem("bayraq_cached_user_profile");
                  safeStorage.removeItem("s6_portalType");
                  safeStorage.removeItem("bayraq_user_role");
                  setActiveSection("mayadeen");
                }}
              />
            );
          }

          return (
            <SchoolAccessGate
              key={selectedSchoolId}
              schoolName={institutionName}
              isVerifying={isVerifying}
              onBack={() => {
                const primary = getPrimaryUserSession();
                if (primary && isRealSchoolId(primary.schoolId)) {
                  setSelectedSchoolId(primary.schoolId);
                  setIsSchoolVerified(true);
                  safeStorage.setItem("s6_selectedSchoolId", primary.schoolId);
                  safeStorage.setItem("s6_isSchoolVerified", "true");
                } else {
                  setSelectedSchoolId(null);
                  setIsSchoolVerified(false);
                  safeStorage.removeItem("s6_selectedSchoolId");
                  safeStorage.setItem("s6_isSchoolVerified", "false");
                }
                setActiveSection("mayadeen");
              }}
              onVerify={handleAccessVerify}
            />
          );
        }

        if (portalType === "driver") {
          return (
            <DriverPortal
              loggedInDriver={loggedInDriver}
              selectedSchoolId={selectedSchoolId}
              userProfile={userProfile}
              institutionName={institutionName}
              onOpenNotifications={() => setIsNotificationDrawerOpen(true)}
              onBack={() => {
                setActiveSection("hub");
              }}
            />
          );
        }

        if (portalType === "parent") {
          return (
            <ParentPortal
              key={`parent-portal-${hubResetKey}`}
              studentName={
                verifiedStudentInfo?.studentName ||
                verifiedStudentInfo?.fullName ||
                verifiedStudentInfo?.name ||
                verifiedStudentInfo?.userName ||
                "طالب مجهول"
              }
              studentCode={
                verifiedStudentInfo?.studentCode || verifiedStudentInfo?.code || verifiedStudentInfo?.parentCode
              }
              schoolId={verifiedStudentInfo?.schoolId || selectedSchoolId}
              schoolName={institutionName}
              gender={verifiedStudentInfo?.gender}
              grade={verifiedStudentInfo?.grade || selectedStudentGrade || ""}
              parentNotifications={notifications}
              onBack={() => {
                setActiveSection("mayadeen");
              }}
            />
          );
        }

        if (
          (portalType === "admin-boys" || portalType === "admin-girls")
        ) {
          const targetSchoolId = selectedSchoolId || userProfile?.schoolId || verifiedStudentInfo?.schoolId;
          const cleanTargetId = (targetSchoolId || "").replace(/-(boys|girls)$/i, '');
          const currentSchool = allSchoolsList.find(
            (s) => s.id === targetSchoolId || s.id === cleanTargetId,
          );
          const currentSchoolName = currentSchool?.name || (userProfile?.schoolName && userProfile?.schoolName !== "أكاديمية بيرق الرقمية" ? userProfile.schoolName : null) || (targetSchoolId ? getOfficialSchoolName(targetSchoolId) : "مدرسة اليمامة الابتدائية");

          return (
            <AdminDashboard
              schoolName={currentSchoolName}
              selectedSchoolId={targetSchoolId}
              adminBranch={portalType === "admin-boys" ? "boys" : "girls"}
              onBack={() => {
                handleHomeNavigation();
                safeStorage.setItem("s6_activeSection", "hub");
              }}
              onSendMessage={handleBroadcastMessage}
              onUpdateMessage={handleBroadcastUpdate}
            />
          );
        }

        if (portalType === "admin-observer" && !selectedStudentGrade) {
          return (
            <div
              className="min-h-screen bg-[#050A18] flex items-center justify-center p-6"
              dir="rtl"
            >
              <div className="max-w-md w-full bg-[#101935] rounded-3xl p-6 border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.5)]">
                <h2 className="text-2xl font-black text-[#FFD600] mb-6 text-center">
                  اختر الصف للمراقبة
                </h2>
                <div className="space-y-3">
                  {AVAILABLE_GRADES.map((grade) => (
                    <button
                      key={grade}
                      onClick={() => setSelectedStudentGrade(grade)}
                      className="w-full text-right bg-white/5 hover:bg-[#FFD600]/20 hover:text-[#FFD600] text-white p-4 rounded-2xl transition-colors font-bold"
                    >
                      {grade}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setActiveSection("hub");
                  }}
                  className="mt-6 w-full py-3 bg-white/5 hover:bg-white/10 rounded-xl text-center text-white/50 text-sm transition-colors"
                >
                  رجوع
                </button>
              </div>
            </div>
          );
        }

        const isAcademyInstructor =
          portalType === "teacher" &&
          (selectedSchoolId === "general" ||
            selectedSchoolId === "academy" ||
            loggedInTeacher?.schoolId === "general" ||
            loggedInTeacher?.schoolId === "academy" ||
            String(loggedInTeacher?.id || "").startsWith("tch_acad_") ||
            String(loggedInTeacher?.code || "").toUpperCase().startsWith("PROF-"));

        const isAcademyStudent =
          portalType === "student" &&
          (selectedSchoolId === "general" ||
            selectedSchoolId === "academy" ||
            verifiedStudentInfo?.schoolId === "general" ||
            verifiedStudentInfo?.schoolId === "academy" ||
            String(verifiedStudentInfo?.code || "").toUpperCase().startsWith("ACAD-"));

        if (isAcademyInstructor) {
          if (academyStudentPreview) {
            return (
              <ModularErrorBoundary
                componentName="معاينة واجهة الأكاديمية"
                fallbackTitle="تعذر تحميل المعاينة مؤقتاً"
                fallbackSubtitle="تمت حماية بياناتك. يمكنك العودة لاستوديو الأستاذ مباشرة."
                onReset={() => setAcademyStudentPreview(false)}
              >
                <BayraqAcademyHub
                  onVerify={handleAccessVerify}
                  onBack={() => setAcademyStudentPreview(false)}
                  isVerifying={isVerifying}
                  isStudentAuthenticated={false}
                  studentInfo={null}
                  onLogout={() => setAcademyStudentPreview(false)}
                />
              </ModularErrorBoundary>
            );
          }
          return (
            <ModularErrorBoundary
              componentName="استوديو أستاذ الأكاديمية"
              fallbackTitle="تعذر تحميل استوديو الأستاذ مؤقتاً"
              fallbackSubtitle="تمت حماية بياناتك وعزل الخطأ. يمكنك إعادة المحاولة أو العودة للميادين."
              onReset={() => setActiveSection("mayadeen")}
            >
              <AcademyInstructorDashboard
                teacher={loggedInTeacher}
                onBack={() => {
                  setActiveSection("mayadeen");
                }}
                onPreviewAsStudent={() => setAcademyStudentPreview(true)}
                onLogout={() => {
                  setAcademyStudentPreview(false);
                  if (isDevUserActive) {
                    exitDevPreview("mayadeen");
                    return;
                  }
                  clearPrimaryUserSession();
                  setVerifiedStudentInfo(null);
                  setLoggedInTeacher(null);
                  setIsSchoolVerified(false);
                  setPortalType("student");
                  setSelectedSchoolId("general");
                  safeStorage.setItem("s6_isSchoolVerified", "false");
                  safeStorage.setItem("s6_selectedSchoolId", "general");
                  safeStorage.removeItem("s6_cached_teacher_data");
                  safeStorage.removeItem("s6_verified_student_info");
                  safeStorage.removeItem("bayraq_cached_user_profile");
                  safeStorage.removeItem("s6_portalType");
                  safeStorage.removeItem("bayraq_user_role");
                }}
              />
            </ModularErrorBoundary>
          );
        }

        if (isAcademyStudent) {
          return (
            <BayraqAcademyHub
              onVerify={handleAccessVerify}
              onBack={() => {
                setActiveSection("mayadeen");
              }}
              isVerifying={isVerifying}
              isStudentAuthenticated={Boolean(verifiedStudentInfo)}
              studentInfo={verifiedStudentInfo}
              onLogout={() => {
                if (isDevUserActive) {
                  exitDevPreview("mayadeen");
                  return;
                }
                clearPrimaryUserSession();
                setVerifiedStudentInfo(null);
                setLoggedInTeacher(null);
                setIsSchoolVerified(false);
                setSelectedSchoolId(null);
                safeStorage.setItem("s6_isSchoolVerified", "false");
                safeStorage.removeItem("s6_cached_teacher_data");
                safeStorage.removeItem("s6_verified_student_info");
                safeStorage.removeItem("bayraq_cached_user_profile");
                safeStorage.removeItem("s6_portalType");
                safeStorage.removeItem("bayraq_user_role");
                setActiveSection("mayadeen");
              }}
            />
          );
        }

        return (
          <ModularErrorBoundary
            componentName="منصة المدرسة"
            fallbackTitle="تعذر تحميل المنصة التعليمية مؤقتاً"
            fallbackSubtitle="تمت حماية بيانات حسابك وعزل التعذر بنجاح. يمكنك إعادة المحاولة أو العودة للميادين مباشرة."
            onReset={() => {
              try {
                safeStorage.removeItem("s6_activeTab");
                safeStorage.removeItem("s6_target_tab");
                safeStorage.removeItem("s6_target_library_tab");
                safeStorage.removeItem("s6_target_control_tab");
              } catch (e) {}
              setActiveSection("hub");
            }}
          >
            <SchoolPlatform
              highlightTasksSection={highlightTasksSection}
              onClearHighlightTasks={() => setHighlightTasksSection(false)}
              progress={progress}
              setProgress={updateProgress}
              schoolName={institutionName}
              schoolId={selectedSchoolId || verifiedStudentInfo?.schoolId || userProfile?.schoolId || ""}
              grade={selectedStudentGrade || verifiedStudentInfo?.grade || userProfile?.grade || ""}
              gradeName={selectedStudentGrade || verifiedStudentInfo?.grade || userProfile?.grade || ""}
              onBack={() => {
                setActiveSection("mayadeen");
              }}
              language={settings.language}
              portalType={portalType}
              isTeacher={portalType === "teacher"}
              teacherData={loggedInTeacher}
              userProfile={(() => {
                if (portalType === "student" && verifiedStudentInfo) {
                  return {
                    ...userProfile,
                    ...verifiedStudentInfo,
                    photoURL: verifiedStudentInfo.photoURL || null,
                    id: verifiedStudentInfo.id,
                    studentCode:
                      verifiedStudentInfo.code ||
                      verifiedStudentInfo.studentCode ||
                      verifiedStudentInfo.id,
                    role: "student",
                    isAdmin: false,
                    adminType: null,
                  };
                }
                if (portalType === "admin-observer" && verifiedStudentInfo) {
                  return {
                    ...userProfile,
                    ...verifiedStudentInfo,
                    role: "admin",
                    isAdmin: true,
                    adminType: "observer",
                  };
                }
                return (
                  userProfile ||
                  (verifiedStudentInfo
                    ? {
                        id: verifiedStudentInfo.id,
                        studentCode:
                          verifiedStudentInfo.code ||
                          verifiedStudentInfo.studentCode ||
                          verifiedStudentInfo.id,
                        ...verifiedStudentInfo,
                      }
                    : null)
                );
              })()}
              onOpenNotifications={() => setIsNotificationDrawerOpen(true)}
              onUpdateProfile={(data) => {
                setUserProfile((prev: any) => ({ ...prev, ...data }));
                setVerifiedStudentInfo((prev: any) =>
                  prev ? { ...prev, ...data } : prev,
                );
              }}
              onMarkNotificationAsRead={markNotificationAsRead}
              onDeleteNotification={(id) =>
                setNotifications((prev) => prev.filter((n) => n.id !== id))
              }
              onClearAllNotifications={() => setNotifications([])}
              notifications={memoizedNotifications}
            />
          </ModularErrorBoundary>
        );
      }
      case "profile-setup":
        return (
          <ProfileSetup
            userId={user.uid}
            language={settings.language}
            onComplete={(updatedData) => {
              setUserProfile((prev: any) => ({ ...prev, ...updatedData }));
              setActiveSection("hub");
            }}
          />
        );
      case "hub": {
        const activeHubRole = String(userProfile?.role || portalType || "").toLowerCase();
        const isParentUser =
          portalType === "parent" ||
          activeHubRole === "parent";

        const isAdminUser =
          !isParentUser &&
          (portalType === "admin-boys" ||
           portalType === "admin-girls" ||
           activeHubRole === "admin");

        const isDriverUser =
          !isParentUser &&
          (portalType === "driver" || activeHubRole === "driver");

        const isTeacherUser =
          !isParentUser &&
          !isAdminUser &&
          !isDriverUser &&
          (portalType === "teacher" || activeHubRole === "teacher");

        const navigateToParentPlatform = (targetTab: string) => {
          if (!isSchoolVerified || !selectedSchoolId) {
            setRoleGuidanceModal({ role: 'parent', roleTitle: 'لوحة ولي الأمر' });
            return;
          }
          setPortalType("parent");
          safeStorage.setItem("bayraq_user_role", "parent");
          safeStorage.setItem("s6_target_parent_tab", targetTab);
          setIsChoosingSchool(false);
          setActiveSection("school-content");
        };

        const navigateToTeacherPlatform = (
          targetTab: string,
          subControlTab?: string,
          aiTool?: string
        ) => {
          if (!isSchoolVerified || !selectedSchoolId) {
            setRoleGuidanceModal({ role: 'teacher', roleTitle: 'لوحة الأستاذ' });
            return;
          }
          setPortalType("teacher");
          safeStorage.setItem("bayraq_user_role", "teacher");
          safeStorage.setItem("s6_target_tab", targetTab);
          if (subControlTab) {
            safeStorage.setItem("s6_target_control_tab", subControlTab);
          }
          if (aiTool) {
            safeStorage.setItem("s6_target_ai_tool", aiTool);
          }
          setIsChoosingSchool(false);
          setActiveSection("school-content");
        };

        const targetAdminSchoolId = (selectedSchoolId && selectedSchoolId !== "general") 
          ? selectedSchoolId 
          : (userProfile?.schoolId && userProfile?.schoolId !== "general" ? userProfile.schoolId : "school6");
        const cleanAdminId = targetAdminSchoolId.replace(/-(boys|girls)$/i, '');
        const resolvedSchoolData = allSchoolsList.find(
          (s) => (s.id === targetAdminSchoolId || s.id === cleanAdminId) && s.id !== "general",
        );
        const resolvedSchoolName = 
          resolvedSchoolData?.name || 
          (userProfile?.schoolName && userProfile?.schoolName !== "أكاديمية بيرق الرقمية" ? userProfile.schoolName : null) ||
          (targetAdminSchoolId && targetAdminSchoolId !== "general" ? getOfficialSchoolName(targetAdminSchoolId) : null) ||
          getOfficialSchoolName(cleanAdminId);

        if (isTeacherUser && isChoosingSchool) {
          return (
            <SchoolSelection
              language={settings.language}
              user={user}
              userProfile={userProfile}
              isSchoolVerified={isSchoolVerified}
              isRoleRecognized={isRoleRecognized}
              portalRole={portalType || userProfile?.role}
              notifications={memoizedNotifications}
              onBack={() => {
                setIsChoosingSchool(false);
                setShowRoleSelectionModal(true);
                safeStorage.removeItem("bayraq_user_role");
              }}
              onNavigateHome={handleHomeNavigation}
              onNavigateDashboard={handleDashboardNavigation}
              onNavigateHallOfFame={() => {
                setIsChoosingSchool(false);
                setActiveSection("hall-of-fame");
              }}
              onSelectSchool={(id) => {
                const canonicalTarget = normalizeCanonicalSchoolId(id) || id;
                safeStorage.setItem("s6_selectedSchoolId", canonicalTarget);
                setSelectedSchoolId(canonicalTarget);
                setIsSchoolVerified(false);
                safeStorage.setItem("s6_isSchoolVerified", "false");
                setIsChoosingSchool(false);
                setActiveSection("school-content");
              }}
            />
          );
        }

        if (isAdminUser) {
          return (
            <div className="max-w-6xl mx-auto p-4 sm:p-6 pb-32">
              <AdminHomeDashboard
                schoolName={resolvedSchoolName}
                selectedSchoolId={targetAdminSchoolId}
                setActiveTab={(tab) => {
                  safeStorage.setItem("s6_admin_target_tab", tab);
                  safeStorage.setItem("s6_admin_target_tab_glow", tab);
                  setActiveSection("admin-hub");
                }}
                onOpenNotifications={() => setIsNotificationDrawerOpen(true)}
              />
            </div>
          );
        }

        if (isDriverUser) {
          return <DriverDashboard driverId={loggedInDriver?.id || "unknown"} routeId={loggedInDriver?.routeId || "unknown"} onBack={() => setActiveSection("hub")} />;
        }

        const verifiedSessionSchool = isParentUser
          ? (verifiedStudentInfo?.schoolId || (isSchoolVerified ? selectedSchoolId : "") || userProfile?.schoolId)
          : isTeacherUser
          ? (loggedInTeacher?.schoolId || (isSchoolVerified ? selectedSchoolId : "") || userProfile?.schoolId)
          : ((isSchoolVerified ? selectedSchoolId : "") || verifiedStudentInfo?.schoolId || userProfile?.schoolId);

        const activeHubSchoolId = normalizeCanonicalSchoolId(verifiedSessionSchool) || "";
        const cleanHubSchoolId = activeHubSchoolId.replace(/-(boys|girls)$/i, "");
        const currentSchool = isRealSchoolId(activeHubSchoolId)
          ? allSchoolsList.find((s) => s.id === activeHubSchoolId || s.id === cleanHubSchoolId)
          : undefined;
        const institutionName = isDevUserActive
          ? (currentSchool?.name || (isRealSchoolId(selectedSchoolId) ? getOfficialSchoolName(selectedSchoolId!) : "منظومة بيرق التعليمية (الإدارة العامة)"))
          : (currentSchool?.name ||
             (isAcademySchoolId(activeHubSchoolId) ? "أكاديمية بيرق الرقمية" : "") ||
             (verifiedStudentInfo?.schoolName && verifiedStudentInfo.schoolName !== "أكاديمية بيرق الرقمية" ? verifiedStudentInfo.schoolName : "") ||
             (loggedInTeacher?.schoolName && loggedInTeacher.schoolName !== "أكاديمية بيرق الرقمية" ? loggedInTeacher.schoolName : "") ||
             (userProfile?.schoolName && userProfile?.schoolName !== "أكاديمية بيرق الرقمية" ? userProfile.schoolName : "") ||
             (isRealSchoolId(activeHubSchoolId) ? getOfficialSchoolName(activeHubSchoolId) : "مدرسة غير محددة"));
        return (
          <motion.div
            key={`student-hub-${hubResetKey}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-md mx-auto min-h-screen pb-32 pt-6 font-sans px-4 space-y-7"
          >
            {/* Header / الترويسة الفاخرة */}
            <div className="flex flex-row items-center justify-between">
              {/* Logo top right - Minimal */}
              <div className="w-14 h-14 shrink-0 overflow-hidden rounded-[1rem] relative border border-white/5 flex items-center justify-center bg-[#0A0F1D] p-1 group hover:scale-105 transition-transform shadow-sm">
                <img
                  src={dynamicAppLogo}
                  alt="شعار البوابة"
                  className="w-full h-full object-contain scale-110 drop-shadow-sm rounded-lg"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logo.png';
                  }}
                />
              </div>

              {/* Center aligned Verse */}
              <div className="flex-1 text-center">
                <span className="text-[#D4AF37] font-black font-amiri text-lg drop-shadow-sm tracking-wide">
                  وَقُل رَّبِّ زِدْنِي عِلْمًا
                </span>
              </div>

              {/* Notification left */}
              <div className="w-14 h-14 flex items-center justify-center shrink-0">
                <button
                  onClick={() => setIsNotificationDrawerOpen(true)}
                  className="w-12 h-12 rounded-[1rem] bg-[#0A0F1D] border border-white/5 flex items-center justify-center relative hover:bg-white/5 transition-all shadow-sm active:scale-95 group"
                >
                  <Bell size={20} className="text-white/60 group-hover:text-white transition-colors" />
                  {memoizedNotifications.filter((n) => !n.read).length > 0 && (
                    <span className="absolute top-3 right-3 w-2.5 h-2.5 bg-amber-400 rounded-full border-[1.5px] border-[#0A0F1D] animate-pulse" />
                  )}
                </button>
              </div>
            </div>

            {/* Welcome Card - Horizontal Layout */}
            {isTeacherUser ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1, duration: 0.3 }}
                className="relative overflow-hidden rounded-[1.75rem] bg-[#0A0F1D] border border-amber-500/20 p-5 sm:p-6 shadow-[0_4px_40px_rgba(245,158,11,0.08)] w-full flex flex-col gap-3"
              >
                <div
                  className="absolute inset-0 opacity-20 pointer-events-none mix-blend-screen"
                  style={{
                    background: `radial-gradient(circle at right 50%, #F59E0B, transparent 70%)`
                  }}
                />

                <div className="relative z-10 flex items-center gap-3.5 flex-row-reverse">
                  {/* Teacher Avatar */}
                  <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-[1.25rem] border-2 border-amber-400/40 p-0.5 flex items-center justify-center relative bg-gradient-to-br from-amber-500/20 via-indigo-500/10 to-amber-500/30 shadow-md overflow-hidden">
                    <img
                      src={getProfessionalAvatar(userProfile)}
                      alt="Avatar"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>

                  {/* Teacher Info */}
                  <div className="flex-1 min-w-0 flex flex-col items-end justify-center">
                    <h2 className="text-[11px] sm:text-xs font-medium text-amber-300/80 mb-0.5">
                      أهلاً وسهلاً بك،
                    </h2>
                    <h1 className="text-xl sm:text-2xl font-black text-white truncate w-full text-right drop-shadow-sm">
                      {isDevUserActive && !devPreviewSession ? "المهندس منتظر (المطور العام)" : (loggedInTeacher?.name || userProfile?.fullName || userProfile?.name || auth.currentUser?.displayName || "الأستاذ الفاضل")}
                    </h1>
                    <div className="mt-1 flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full backdrop-blur-sm">
                      <span className="text-[10px] font-bold text-amber-300 truncate">
                        {institutionName && institutionName !== "مدرسة غير محددة"
                          ? institutionName
                          : "المعلم المقتدر"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 w-full bg-white/5 rounded-xl p-2.5 border border-white/5 text-right flex items-center justify-between gap-2 px-3">
                  <span className="text-[11px] font-bold text-white/70">
                    منصة المعلم الذكية • إدارة الصف والبث المباشر والاختبارات
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                </div>
              </motion.div>
            ) : isParentUser ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1, duration: 0.3 }}
                className="relative overflow-hidden rounded-[1.75rem] bg-[#0A0F1D] border border-amber-500/20 p-5 sm:p-6 shadow-[0_4px_40px_rgba(245,158,11,0.08)] w-full flex flex-col gap-3"
              >
                <div
                  className="absolute inset-0 opacity-20 pointer-events-none mix-blend-screen"
                  style={{
                    background: `radial-gradient(circle at right 50%, #D4AF37, transparent 70%)`
                  }}
                />

                <div className="relative z-10 flex items-center gap-3.5 flex-row-reverse">
                  {/* Parent Avatar */}
                  <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-[1.25rem] border-2 border-amber-400/40 p-0.5 flex items-center justify-center relative bg-gradient-to-br from-amber-500/20 via-indigo-500/10 to-amber-500/30 shadow-md overflow-hidden">
                    <img
                      src={getProfessionalAvatar(userProfile)}
                      alt="Avatar"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>

                  {/* Parent Info */}
                  <div className="flex-1 min-w-0 flex flex-col items-end justify-center">
                    <h2 className="text-[11px] sm:text-xs font-medium text-amber-300/80 mb-0.5">
                      أهلاً وسهلاً بك،
                    </h2>
                    <h1 className="text-xl sm:text-2xl font-black text-white truncate w-full text-right drop-shadow-sm">
                      {isDevUserActive && !devPreviewSession ? "المهندس منتظر (المطور العام)" : formatParentGreetingTitle(verifiedStudentInfo?.fullName || verifiedStudentInfo?.name || userProfile?.studentName || userProfile?.fullName || userProfile?.name || auth.currentUser?.displayName)}
                    </h1>
                    <div className="mt-1 flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full backdrop-blur-sm">
                      <span className="text-[10px] font-bold text-amber-300 truncate">
                        {institutionName && institutionName !== "مدرسة غير محددة"
                          ? institutionName
                          : "مدرسة غير محددة"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 w-full bg-white/5 rounded-xl p-2.5 border border-white/5 text-right flex items-center justify-between gap-2 px-3">
                  <span className="text-[11px] font-bold text-white/70">
                    بوابة ولي الأمر الرقمية • متابعة مباشرة للحضور والدرجات والرسوم
                  </span>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1, duration: 0.3 }}
                className="relative overflow-hidden rounded-[1.75rem] bg-[#0A0F1D] border border-indigo-500/10 p-5 sm:p-6 shadow-[0_4px_40px_rgba(99,102,241,0.06)] w-full flex flex-col gap-4"
              >
                {/* Subtle Ambient Background Glow */}
                <div
                  className="absolute inset-0 opacity-20 pointer-events-none mix-blend-screen"
                  style={{
                    background: `radial-gradient(circle at right 50%, #4F46E5, transparent 70%)`
                  }}
                />

                <div className="relative z-10 flex items-center gap-3.5 flex-row-reverse">
                  {/* Circular Avatar */}
                  <div className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-[1.25rem] border-[2px] ${getStudentLevelInfo(userProfile?.xp || userProfile?.totalScore || 0).borderColor} p-0.5 flex items-center justify-center relative bg-gradient-to-br ${getStudentLevelInfo(userProfile?.xp || userProfile?.totalScore || 0).bgGradient} shadow-md overflow-hidden`}>
                    <img
                      src={getProfessionalAvatar(userProfile)}
                      alt="Avatar"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>
                  
                  {/* User Info */}
                  <div className="flex-1 min-w-0 flex flex-col items-end justify-center">
                    <h2 className="text-[11px] sm:text-xs font-medium text-white/50 mb-0.5">
                      عودة ميمونة،
                    </h2>
                    <h1 className="text-xl sm:text-2xl font-black text-white truncate w-full text-right drop-shadow-sm">
                      {(userProfile?.fullName || userProfile?.name || auth.currentUser?.displayName || "يا بطل").split(" ")[0]}
                    </h1>
                    <div className="mt-1 flex items-center gap-1.5 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full backdrop-blur-sm">
                      <span className="text-[9px] sm:text-[10px] font-bold text-white/70 truncate">
                        {userProfile?.schoolName && userProfile?.schoolName !== "school_baghdad" && userProfile?.schoolName !== "مدرسة غير محددة"
                          ? `${userProfile?.schoolName} - ${userProfile?.grade || ""}`
                          : "بطل بيرق"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress / XP Bar */}
                <div className="relative z-10 w-full mt-1 bg-black/30 rounded-2xl p-3 border border-white/5 backdrop-blur-sm shadow-inner">
                  <div className="flex justify-between items-center mb-2 flex-row-reverse">
                    <div className="flex items-center gap-1.5 flex-row-reverse">
                      <Zap size={14} className="text-[#D4AF37]" />
                      <span className="text-[11px] sm:text-xs font-bold text-[#D4AF37]">
                        {(userProfile?.xp || 0).toLocaleString("ar-IQ")} نقطة
                      </span>
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-medium text-white/50">
                      {userProfile?.xp >= 5000 ? "مستوى الأسطورة الأقصى 🏆" : `بقي ${getXpProgressDetails(userProfile?.xp || 0).remaining.toLocaleString("ar-IQ")} نقطة للترقية للمستوى التالي`}
                    </span>
                  </div>
                  <div className="h-1.5 sm:h-2 w-full bg-[#050812] rounded-full overflow-hidden border border-white/5 relative shadow-inner">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${getXpProgressDetails(userProfile?.xp || 0).percentage}%` }}
                      transition={{ duration: 1.2, ease: "easeOut" }}
                      className="absolute top-0 right-0 bottom-0 bg-gradient-to-l from-[#D4AF37] via-[#FCD34D] to-[#D4AF37] rounded-full"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Smart Search Bar */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="w-full relative group"
            >
              <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none z-10">
                <Search
                  size={20}
                  strokeWidth={1.5}
                  className="text-white/40 group-focus-within:text-indigo-400 transition-colors"
                />
              </div>
              <input
                type="text"
                placeholder={isTeacherUser ? "ابحث عن ملف، طالب، أو درس..." : "ابحث عن درس، أو ملف..."}
                dir="rtl"
                className="w-full bg-[#0A0F1D] border border-white/5 rounded-[1.5rem] py-3.5 pr-12 pl-4 text-[13px] font-bold text-white placeholder-white/30 focus:outline-none focus:border-indigo-500/30 focus:ring-1 focus:ring-indigo-500/20 transition-all shadow-sm text-right hover:border-white/10"
              />
            </motion.div>

            {/* Quick Stats Grid or Teacher Direct Dashboard */}
            {isTeacherUser ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="space-y-4 w-full"
              >
                {/* Core Navigation Cards */}
                <div className="grid grid-cols-2 gap-3.5 w-full">
                  {/* 1. البث المباشر */}
                  <div
                    onClick={() => navigateToTeacherPlatform("control", "live")}
                    className="bg-[#0A0F1D] border border-amber-500/20 hover:border-amber-500/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(245,158,11,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-amber-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                      <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <RadioIcon size={20} className="text-amber-400 animate-pulse" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-amber-300 transition-colors">
                        البث المباشر 📡
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        بدء وإدارة القاعة التفاعلية
                      </span>
                    </div>
                  </div>

                  {/* 2. محول العرض التفاعلي */}
                  <div
                    onClick={() => navigateToTeacherPlatform("control", "content")}
                    className="bg-[#0A0F1D] border border-indigo-500/20 hover:border-indigo-500/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(99,102,241,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-indigo-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <Sparkles size={14} className="text-indigo-400 animate-pulse" />
                      <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <Presentation size={20} className="text-indigo-400" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-indigo-300 transition-colors">
                        محول العرض التفاعلي 🪄
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        تحويل الكتب والملازم ذكياً
                      </span>
                    </div>
                  </div>

                  {/* 3. الإشعارات */}
                  <div
                    onClick={() => navigateToTeacherPlatform("control", "announcements")}
                    className="bg-[#0A0F1D] border border-cyan-500/20 hover:border-cyan-500/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(6,182,212,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-cyan-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                        التبليغات
                      </span>
                      <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <Bell size={20} className="text-cyan-400" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-cyan-300 transition-colors">
                        الإشعارات والتعاميم 🔔
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        عرض وإدارة التنبيهات الرسمية
                      </span>
                    </div>
                  </div>

                  {/* 4. الواجبات المطلوب تصحيحها */}
                  <div
                    onClick={() => navigateToTeacherPlatform("ai_assistant", undefined, "activities")}
                    className="bg-[#0A0F1D] border border-emerald-500/20 hover:border-emerald-500/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(16,185,129,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-emerald-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        تصحيح
                      </span>
                      <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <ClipboardCheck size={20} className="text-emerald-400" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-emerald-300 transition-colors">
                        الواجبات والتصحيح 📝
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        متابعة وتصحيح إجابات الطلاب
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Action Buttons Section */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-3 px-1" dir="rtl">
                    <span className="text-xs font-black text-amber-400 flex items-center gap-1">
                      ⚡ إجراءات سريعة للأستاذ
                    </span>
                    <span className="text-[10px] font-bold text-white/40">أدوات إعداد المحتوى والدروس</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* 5. زر سريع لإنشاء واجب */}
                    <button
                      onClick={() => navigateToTeacherPlatform("ai_assistant", undefined, "homework")}
                      className="w-full bg-gradient-to-r from-amber-500/10 via-[#0A0F1D] to-[#0A0F1D] border border-amber-500/30 hover:border-amber-400 p-3.5 rounded-2xl flex items-center justify-between gap-3 group transition-all shadow-sm hover:shadow-[0_4px_20px_rgba(245,158,11,0.2)] active:scale-95 text-right"
                      dir="rtl"
                    >
                      <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-300 shrink-0 group-hover:scale-110 transition-transform">
                        <PlusCircle size={18} />
                      </div>
                      <div className="text-right flex-1 min-w-0">
                        <span className="block text-xs font-black text-white group-hover:text-amber-300 transition-colors">
                          إنشاء واجب جديد 📝
                        </span>
                        <span className="block text-[10px] font-medium text-white/50">
                          توليد واجب ذكي للطلاب
                        </span>
                      </div>
                    </button>

                    {/* 6. زر لإنشاء مسابقة */}
                    <button
                      onClick={() => navigateToTeacherPlatform("ai_assistant", undefined, "competitions")}
                      className="w-full bg-gradient-to-r from-indigo-500/10 via-[#0A0F1D] to-[#0A0F1D] border border-indigo-500/30 hover:border-indigo-400 p-3.5 rounded-2xl flex items-center justify-between gap-3 group transition-all shadow-sm hover:shadow-[0_4px_20px_rgba(99,102,241,0.2)] active:scale-95 text-right"
                      dir="rtl"
                    >
                      <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 shrink-0 group-hover:scale-110 transition-transform">
                        <Trophy size={18} />
                      </div>
                      <div className="text-right flex-1 min-w-0">
                        <span className="block text-xs font-black text-white group-hover:text-indigo-300 transition-colors">
                          إنشاء مسابقة صفية 🏆
                        </span>
                        <span className="block text-[10px] font-medium text-white/50">
                          تحديات واختبارات حماسية
                        </span>
                      </div>
                    </button>

                    {/* 7. زر رفع ملف */}
                    <button
                      onClick={() => navigateToTeacherPlatform("control", "files_center")}
                      className="w-full bg-gradient-to-r from-emerald-500/10 via-[#0A0F1D] to-[#0A0F1D] border border-emerald-500/30 hover:border-emerald-400 p-3.5 rounded-2xl flex items-center justify-between gap-3 group transition-all shadow-sm hover:shadow-[0_4px_20px_rgba(16,185,129,0.2)] active:scale-95 text-right"
                      dir="rtl"
                    >
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300 shrink-0 group-hover:scale-110 transition-transform">
                        <FileUp size={18} />
                      </div>
                      <div className="text-right flex-1 min-w-0">
                        <span className="block text-xs font-black text-white group-hover:text-emerald-300 transition-colors">
                          رفع ملف / ملزمة 📂
                        </span>
                        <span className="block text-[10px] font-medium text-white/50">
                          إضافة للمكتبة المدرسية
                        </span>
                      </div>
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : isParentUser ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="space-y-4 w-full"
              >
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3.5 w-full">
                  {/* 1. الحضور والغياب */}
                  <div
                    onClick={() => navigateToParentPlatform("attendance")}
                    className="bg-[#0A0F1D] border border-emerald-500/20 hover:border-emerald-500/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(16,185,129,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-emerald-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        يومي
                      </span>
                      <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <CalendarClock size={20} className="text-emerald-400" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-emerald-300 transition-colors">
                        الحضور والغياب ⏱️
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        متابعة أوقات الحضور والانضباط
                      </span>
                    </div>
                  </div>

                  {/* 2. سجل الدرجات */}
                  <div
                    onClick={() => navigateToParentPlatform("grades")}
                    className="bg-[#0A0F1D] border border-cyan-500/20 hover:border-cyan-500/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(6,182,212,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-cyan-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                        التقارير
                      </span>
                      <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <BarChart3 size={20} className="text-cyan-400" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-cyan-300 transition-colors">
                        سجل الدرجات 📚
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        نتائج الامتحانات والتقييمات
                      </span>
                    </div>
                  </div>

                  {/* 3. الواجبات المدرسية */}
                  <div
                    onClick={() => navigateToParentPlatform("homework")}
                    className="bg-[#0A0F1D] border border-amber-500/20 hover:border-amber-500/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(245,158,11,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-amber-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                        المهام
                      </span>
                      <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <Edit2 size={20} className="text-amber-400" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-amber-300 transition-colors">
                        الواجبات المدرسية 📝
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        متابعة الواجبات والأنشطة اليومية
                      </span>
                    </div>
                  </div>

                  {/* 4. تقارير الانضباط والسلوك */}
                  <div
                    onClick={() => navigateToParentPlatform("conduct")}
                    className="bg-[#0A0F1D] border border-rose-500/20 hover:border-rose-500/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(244,63,94,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-rose-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                        الانضباط
                      </span>
                      <div className="w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <ShieldAlert size={20} className="text-rose-400" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-rose-300 transition-colors">
                        تقارير الانضباط والسلوك 🛡️
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        متابعة السلوك والملاحظات الانضباطية
                      </span>
                    </div>
                  </div>

                  {/* 5. آخر رسالة من المدرسة */}
                  <div
                    onClick={() => navigateToParentPlatform("messages")}
                    className="bg-[#0A0F1D] border border-pink-500/20 hover:border-pink-500/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(236,72,153,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-pink-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-bold text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded-full border border-pink-500/20">
                        تواصل
                      </span>
                      <div className="w-10 h-10 rounded-2xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <MessageCircle size={20} className="text-pink-400" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-pink-300 transition-colors">
                        آخر رسالة من المدرسة 💬
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        المراسلات المباشرة مع الكادر
                      </span>
                    </div>
                  </div>

                  {/* 6. النقل المدرسي */}
                  <div
                    onClick={() => navigateToParentPlatform("transport")}
                    className="bg-[#0A0F1D] border border-[#FFD600]/20 hover:border-[#FFD600]/50 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_25px_rgba(255,214,0,0.2)] active:scale-95 min-h-[110px]"
                  >
                    <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-[#FFD600]/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-bold text-[#FFD600] bg-[#FFD600]/10 px-2 py-0.5 rounded-full border border-[#FFD600]/20">
                        الحافلة
                      </span>
                      <div className="w-10 h-10 rounded-2xl bg-[#FFD600]/10 border border-[#FFD600]/20 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <Bus size={20} className="text-[#FFD600]" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-sm font-black text-white group-hover:text-[#FFD600] transition-colors">
                        النقل المدرسي 🚌
                      </span>
                      <span className="block text-[10px] font-medium text-white/50 mt-0.5">
                        تتبع حافلة وموقع الابن
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3.5 w-full"
              >
              {/* 1. Daily Homework / الواجبات اليومية */}
              <div
                onClick={() => {
                  if (!isSchoolVerified || !selectedSchoolId) {
                    setRoleGuidanceModal({ role: 'student', roleTitle: 'لوحة الطالب' });
                    return;
                  }
                  safeStorage.setItem("s6_target_tab", "files");
                  safeStorage.setItem("s6_target_library_tab", "homework");
                  setHighlightTasksSection(true);
                  setIsChoosingSchool(false);
                  setActiveSection("school-content");
                }}
                className="bg-[#0A0F1D] border border-amber-500/10 hover:border-amber-500/30 rounded-[1.5rem] p-3 flex flex-row items-center justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_20px_rgba(245,158,11,0.15)] active:scale-95"
              >
                <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-amber-500/5 to-transparent pointer-events-none" />
                <div className="text-right flex-1 min-w-0 pr-1">
                  <span className="block text-[9px] font-bold text-white/50 mb-0.5 truncate">
                    الواجبات اليومية
                  </span>
                  <span className="block text-sm sm:text-base font-black text-white">
                    {(!userProfile?.schoolId || !userProfile?.grade) ? (
                      <span className="text-white/20 text-[10px] font-bold italic">سجل مدرستك</span>
                    ) : todayTasksCount === null ? (
                      <span className="text-[10px] font-bold text-white/40 animate-pulse">جاري التحميل...</span>
                    ) : todayTasksCount > 0 ? (
                      <span className="text-amber-400 drop-shadow-sm">{todayTasksCount}</span>
                    ) : (
                      <span className="text-white/30 text-[10px] font-bold">مكتملة</span>
                    )}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 group-active:scale-95 transition-transform ml-2">
                  <Trophy size={20} strokeWidth={1.5} className="text-amber-400" />
                </div>
              </div>

              {/* 2. Connected Knights / الفرسان المتصلين */}
              <div 
                onClick={() => setShowActiveKnights(true)}
                className="bg-[#0A0F1D] border border-orange-500/10 hover:border-orange-500/30 rounded-[1.5rem] p-3 flex flex-row items-center justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_20px_rgba(249,115,22,0.15)] active:scale-95"
              >
                <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-orange-500/5 to-transparent pointer-events-none" />
                <div className="text-right flex-1 min-w-0 pr-1">
                  <span className="block text-[9px] font-bold text-white/50 mb-0.5 truncate">
                    الفرسان المتصلين
                  </span>
                  <span className="block text-sm sm:text-base font-black text-white">
                    {(!userProfile?.grade) ? "٠" : (activeKnightsCount || 1)}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-orange-500/5 border border-orange-500/10 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 group-active:scale-95 transition-transform ml-2">
                  <Users size={20} strokeWidth={1.5} className="text-orange-400" />
                </div>
              </div>

              {/* 3. Sovereignty Platform / تتويجات الصف */}
              <div
                onClick={() => setActiveSection("sovereignty")}
                className="bg-[#0A0F1D] border border-indigo-500/10 hover:border-indigo-500/30 rounded-[1.5rem] p-3 flex flex-row items-center justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_20px_rgba(99,102,241,0.15)] active:scale-95"
              >
                <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-indigo-500/5 to-transparent pointer-events-none" />
                <div className="text-right flex-1 min-w-0 pr-1">
                  <span className="block text-[9px] font-bold text-white/50 mb-0.5 truncate">
                    تتويجات الصف
                  </span>
                  <span className="block text-sm sm:text-base font-black text-indigo-400">
                    {(!userProfile?.grade) ? "قريباً" : "السيادة"}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 group-active:scale-95 transition-transform ml-2">
                  <Shield size={20} strokeWidth={1.5} className="text-indigo-400" />
                </div>
              </div>

              {/* 4. Current Rank / الرتبة الحالية */}
              <div className="bg-[#0A0F1D] border border-[#D4AF37]/10 hover:border-[#D4AF37]/30 rounded-[1.5rem] p-3 flex flex-row items-center justify-between relative overflow-hidden group transition-all cursor-default shadow-sm hover:shadow-[0_4px_20px_rgba(212,175,55,0.15)]">
                <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-[#D4AF37]/5 to-transparent pointer-events-none" />
                <div className="text-right flex-1 min-w-0 pr-1">
                  <span className="block text-[9px] font-bold text-white/50 mb-0.5 truncate">
                    الرتبة الحالية
                  </span>
                  <span className="block text-sm sm:text-base font-black text-[#D4AF37] truncate">
                    {(!userProfile?.grade) ? "فارس جديد" : "بطل بيرق"}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/5 border border-[#D4AF37]/10 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform ml-2">
                  <Crown size={20} strokeWidth={1.5} className="text-[#D4AF37]" />
                </div>
              </div>

              {/* 5. Peer Standing / ترتيبك بين زملائك */}
              <div 
                onClick={() => setShowActiveKnights(true)}
                className="bg-[#0A0F1D] border border-amber-500/10 hover:border-amber-500/30 rounded-[1.5rem] p-3 flex flex-row items-center justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_20px_rgba(245,158,11,0.15)] active:scale-95"
              >
                <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-amber-500/5 to-transparent pointer-events-none" />
                <div className="text-right flex-1 min-w-0 pr-1">
                  <span className="block text-[9px] font-bold text-white/50 mb-0.5 truncate">
                    ترتيبك بين زملائك
                  </span>
                  <span className="block text-sm sm:text-base font-black text-amber-300 truncate">
                    {(!userProfile?.grade) ? "غير محدد" : "المركز #2 🥈"}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 group-active:scale-95 transition-transform ml-2">
                  <Award size={20} strokeWidth={1.5} className="text-amber-400" />
                </div>
              </div>

              {/* 6. Last Read Lesson / آخر درس قرأته */}
              <div 
                onClick={() => {
                  if (!isSchoolVerified || !selectedSchoolId) {
                    setRoleGuidanceModal({ role: 'student', roleTitle: 'لوحة الطالب' });
                    return;
                  }
                  safeStorage.setItem("s6_target_tab", "files");
                  safeStorage.setItem("s6_target_library_tab", "document");
                  setHighlightTasksSection(false);
                  setIsChoosingSchool(false);
                  setActiveSection("school-content");
                }}
                className="bg-[#0A0F1D] border border-cyan-500/10 hover:border-cyan-500/30 rounded-[1.5rem] p-3 flex flex-row items-center justify-between relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_20px_rgba(6,182,212,0.15)] active:scale-95"
              >
                <div className="absolute left-0 top-0 w-24 h-full bg-gradient-to-r from-cyan-500/5 to-transparent pointer-events-none" />
                <div className="text-right flex-1 min-w-0 pr-1">
                  <span className="block text-[9px] font-bold text-white/50 mb-0.5 truncate">
                    آخر درس قرأته
                  </span>
                  <span className="block text-xs sm:text-sm font-black text-cyan-300 truncate">
                    {(!userProfile?.grade) ? "لم تبدأ بعد" : (safeStorage.getItem("s6_last_read_file_name") || "الوحدة الأولى: المفاهيم الرقمية")}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-cyan-500/5 border border-cyan-500/10 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 group-active:scale-95 transition-transform ml-2">
                  <BookOpen size={20} strokeWidth={1.5} className="text-cyan-400" />
                </div>
              </div>

              {/* Sleek Horizontal Class Announcements Ticker Box */}
              <div
                onClick={() => {
                  if (!isSchoolVerified || !selectedSchoolId) {
                    setRoleGuidanceModal({ role: 'student', roleTitle: 'لوحة الطالب' });
                    return;
                  }
                  safeStorage.setItem("s6_target_tab", "feed");
                  setIsChoosingSchool(false);
                  setActiveSection("school-content");
                }}
                className="col-span-2 sm:col-span-2 md:col-span-3 w-full bg-[#0A0F1D] border border-amber-500/20 hover:border-amber-500/40 rounded-[1.5rem] p-3 px-4 flex items-center justify-between gap-3 relative overflow-hidden group transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_20px_rgba(245,158,11,0.15)] active:scale-[0.99] mt-1"
              >
                <style>{`
                  @keyframes ticker-scroll-home {
                    0% {
                      transform: translate3d(0, 0, 0);
                    }
                    100% {
                      transform: translate3d(-50%, 0, 0);
                    }
                  }
                  .home-ticker-scroller {
                    display: flex;
                    align-items: center;
                    white-space: nowrap;
                    animation: ticker-scroll-home var(--home-ticker-speed, 22s) linear infinite;
                    width: max-content;
                  }
                  .home-ticker-scroller:hover {
                    animation-play-state: paused;
                  }
                `}</style>

                <div className="absolute left-0 top-0 w-16 h-full bg-gradient-to-r from-amber-500/10 to-transparent pointer-events-none z-20" />
                <div className="absolute right-0 top-0 w-12 h-full bg-gradient-to-l from-[#0A0F1D] to-transparent pointer-events-none z-20" />

                {/* Megaphone Icon Only */}
                <div className="flex items-center shrink-0 z-20">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                    <Megaphone size={18} className="animate-pulse" />
                  </div>
                </div>

                {/* Left-to-Right Moving Ticker Text Area */}
                <div className="flex-1 min-w-0 overflow-hidden relative z-10 h-8 flex items-center px-1" dir="ltr">
                  <div
                    style={
                      {
                        "--home-ticker-speed": `${Math.max(
                          (gradeBroadcasts.length > 0
                            ? gradeBroadcasts.reduce(
                                (acc, item) => acc + (item.message || item.title || "").length,
                                0
                              )
                            : 45) * 0.25 + 12,
                          18
                        )}s`,
                      } as React.CSSProperties
                    }
                    className="home-ticker-scroller"
                  >
                    {/* First Copy */}
                    <div className="flex items-center shrink-0">
                      {gradeBroadcasts.length > 0 ? (
                        gradeBroadcasts.map((item, idx) => {
                          const bodyText = item.rawText || item.message || item.title || "";
                          const alreadyHasPrefix = String(bodyText || "").startsWith("📢") || String(bodyText || "").startsWith("[");
                          const authorLabel = item.author
                            ? `[الأستاذ ${item.author}]`
                            : item.senderName
                            ? `[${item.senderName}]`
                            : "[الإدارة المدرسية]";
                          return (
                            <div key={`copy1-${item.id || idx}`} className="flex items-center gap-2 shrink-0 px-5" dir="rtl">
                              {!alreadyHasPrefix && (
                                <span className="text-amber-300 font-extrabold text-xs shrink-0">
                                  {authorLabel}:
                                </span>
                              )}
                              <span className="text-xs font-bold text-white/90 shrink-0">
                                {bodyText}
                              </span>
                              {(item.imageUrl || item.image_url) && (
                                <span className="text-[9px] text-cyan-300 font-bold bg-cyan-500/15 px-1.5 py-0.5 rounded border border-cyan-400/25 shrink-0">
                                  🖼️ صورة مرفقة
                                </span>
                              )}
                              {item.subject && !alreadyHasPrefix && (
                                <span className="text-[9px] text-amber-400/80 font-medium bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 shrink-0">
                                  {item.subject}
                                </span>
                              )}
                              <span className="text-amber-400/50 text-xs mx-3 shrink-0">✦</span>
                            </div>
                          );
                        })
                      ) : (
                        <div className="flex items-center gap-2 shrink-0 px-6" dir="rtl">
                          <span className="text-xs font-bold text-white/80">
                            لا توجد إعلانات مدرسية جارية لصفك الدراسي حالياً
                          </span>
                          <span className="text-amber-400/50 text-xs mx-3 shrink-0">✦</span>
                        </div>
                      )}
                    </div>

                    {/* Second Copy for Seamless Infinite Transition */}
                    <div className="flex items-center shrink-0">
                      {gradeBroadcasts.length > 0 ? (
                        gradeBroadcasts.map((item, idx) => {
                          const bodyText = item.rawText || item.message || item.title || "";
                          const alreadyHasPrefix = String(bodyText || "").startsWith("📢") || String(bodyText || "").startsWith("[");
                          const authorLabel = item.author
                            ? `[الأستاذ ${item.author}]`
                            : item.senderName
                            ? `[${item.senderName}]`
                            : "[الإدارة المدرسية]";
                          return (
                            <div key={`copy2-${item.id || idx}`} className="flex items-center gap-2 shrink-0 px-5" dir="rtl">
                              {!alreadyHasPrefix && (
                                <span className="text-amber-300 font-extrabold text-xs shrink-0">
                                  {authorLabel}:
                                </span>
                              )}
                              <span className="text-xs font-bold text-white/90 shrink-0">
                                {bodyText}
                              </span>
                              {(item.imageUrl || item.image_url) && (
                                <span className="text-[9px] text-cyan-300 font-bold bg-cyan-500/15 px-1.5 py-0.5 rounded border border-cyan-400/25 shrink-0">
                                  🖼️ صورة مرفقة
                                </span>
                              )}
                              {item.subject && !alreadyHasPrefix && (
                                <span className="text-[9px] text-amber-400/80 font-medium bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 shrink-0">
                                  {item.subject}
                                </span>
                              )}
                              <span className="text-amber-400/50 text-xs mx-3 shrink-0">✦</span>
                            </div>
                          );
                        })
                      ) : (
                        <div className="flex items-center gap-2 shrink-0 px-6" dir="rtl">
                          <span className="text-xs font-bold text-white/80">
                            لا توجد إعلانات مدرسية جارية لصفك الدراسي حالياً
                          </span>
                          <span className="text-amber-400/50 text-xs mx-3 shrink-0">✦</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="w-7 h-7 rounded-lg bg-white/5 group-hover:bg-amber-500/20 flex items-center justify-center text-white/40 group-hover:text-amber-300 transition-all shrink-0 z-20">
                  <ChevronLeft size={16} />
                </div>
              </div>
            </motion.div>
            )}

            {/* Resume Card / أكمل من حيث توقفت - Minimal Premium */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
              onClick={() => {
                if (isSchoolVerified && selectedSchoolId) {
                  setActiveSection("school-content");
                } else {
                  setActiveSection("mayadeen");
                }
              }}
              className="relative overflow-hidden rounded-[1.5rem] bg-[#0A0F1D] border border-white/5 p-5 group cursor-pointer w-full text-right shadow-sm hover:border-white/10 hover:shadow-[0_4px_20px_rgba(0,0,0,0.2)] active:scale-[0.98] transition-all duration-300"
            >
              {/* Light Sweep on active */}
              <div className="absolute inset-0 bg-white/5 opacity-0 group-active:opacity-100 transition-opacity duration-100" />
              
              <div className="relative z-10 flex flex-col">
                <div className="absolute -top-10 -left-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-[40px] pointer-events-none group-hover:bg-indigo-500/20 transition-colors" />

                <div className="flex items-center justify-between mb-4 flex-row-reverse">
                  <div className="flex items-center gap-3 flex-row-reverse">
                    <div className="w-12 h-12 bg-[#050812] border border-indigo-500/20 rounded-[1rem] flex items-center justify-center shrink-0 shadow-inner group-hover:scale-105 transition-transform rotate-2 group-hover:rotate-0 relative overflow-hidden">
                      <Rocket
                        size={20}
                        className="text-indigo-400 drop-shadow-sm relative z-10"
                      />
                      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1.5 flex-row-reverse px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-[9px] font-bold text-emerald-400 mb-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        {isSchoolVerified && selectedSchoolId ? "المنصة النشطة" : "انضمام سريع"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mb-5 z-10 relative pr-1">
                  <h3 className="text-xl sm:text-2xl font-black text-white mb-1.5 tracking-tight group-hover:text-indigo-300 transition-colors">
                    {isSchoolVerified && selectedSchoolId ? "ادخل إلى مدرستك" : "اختر مدرستك الآن"}
                  </h3>
                  <p className="text-xs text-white/50 font-bold max-w-[85%] ml-auto line-clamp-1">
                    {isSchoolVerified && selectedSchoolId 
                      ? `بوابة الحصص والملخصات لـ ${institutionName}`
                      : "انضم إلى زملائك من الميادين لفتح المحاضرات والملفات"}
                  </p>
                </div>

                <div className="w-full relative overflow-hidden bg-indigo-600 border border-indigo-500 group-hover:bg-indigo-500 group-hover:border-indigo-400 rounded-[1.25rem] py-3.5 flex items-center justify-center gap-2 transition-all flex-row-reverse shadow-[0_4px_15px_rgba(79,70,229,0.3)]">
                  <ChevronLeft
                    size={18}
                    className="text-white/80 group-hover:text-white transition-colors"
                  />
                  <span className="font-bold text-sm text-white transition-colors">
                    {isSchoolVerified && selectedSchoolId ? "دخول المنصة التعليمية" : "تصفح الميادين 📡"}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Active Knights Independent Modal */}
            <AnimatePresence>
              {showActiveKnights && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md" dir="rtl">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="w-full max-w-md bg-[#0D142A]/95 border border-orange-500/30 rounded-[2.5rem] p-6 shadow-[0_15px_50px_rgba(249,115,22,0.25)] relative overflow-hidden text-right"
                  >
                    {/* Decorative glow lines */}
                    <div className="absolute -top-24 -left-24 w-48 h-48 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4 flex-row-reverse z-10 relative">
                      <div className="flex items-center gap-2 flex-row-reverse">
                        <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
                        <h3 className="text-white font-black text-lg">الفرسان النشطين الآن ({activeKnights.length || 1})</h3>
                      </div>
                      <button 
                        onClick={() => setShowActiveKnights(false)}
                        className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <p className="text-white/50 text-xs font-bold text-right mb-4 leading-relaxed z-10 relative">
                      الأبطال المتصلين الآن من نفس صفك الدراسي والمستعدين لخوض التحديات والمناقشات التعليمية.
                    </p>

                    {/* Students List */}
                    <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1 custom-scrollbar z-10 relative">
                      {activeKnights.length > 0 ? (
                        activeKnights.map((knight) => {
                          const levelInfo = getStudentLevelInfo(knight.xp || knight.totalScore || 0);
                          const isSelf = knight.id === user?.uid;
                          return (
                            <div 
                              key={knight.id} 
                              className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:border-orange-500/30 transition-all flex-row"
                            >
                              {/* Start Chat Button (Left) */}
                              {!isSelf ? (
                                <button
                                  onClick={() => {
                                    setChatSelectedUser(knight);
                                    setIsLoungeChatOpen(true);
                                    setShowActiveKnights(false);
                                  }}
                                  className="px-3.5 py-2 rounded-xl bg-orange-500/10 hover:bg-orange-500 border border-orange-500/30 hover:border-transparent text-orange-400 hover:text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-[0_4px_12px_rgba(249,115,22,0.1)] active:scale-95 cursor-pointer"
                                >
                                  <MessageCircle size={14} />
                                  <span>محادثة</span>
                                </button>
                              ) : (
                                <div className="text-[10px] text-white/30 font-bold bg-white/5 px-2.5 py-1 rounded-lg">المجلس</div>
                              )}

                              {/* Right Info (Right) */}
                              <div className="flex items-center gap-3 flex-row-reverse">
                                {/* Avatar */}
                                <div className={`w-11 h-11 rounded-full border-2 ${levelInfo.borderColor} p-0.5 relative bg-gradient-to-br ${levelInfo.bgGradient} ${levelInfo.glowColor} shrink-0`}>
                                  <img
                                    src={getProfessionalAvatar(knight)}
                                    alt="Avatar"
                                    className="w-full h-full object-contain rounded-full"
                                  />
                                  <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-[#0f172a]" />
                                </div>
                                
                                {/* Name and level title */}
                                <div className="text-right">
                                  <span className="block text-xs font-black text-white leading-tight">
                                    {knight.name || knight.fullName || 'بطل بيرق'}
                                    {isSelf && <span className="text-[10px] text-orange-400 font-bold mr-1.5">(أنت)</span>}
                                  </span>
                                  <span className="block text-[9px] font-bold text-white/50 mt-0.5">
                                    {levelInfo.title} • {knight.xp || knight.totalScore || 0} نقطة
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        // Fallback user if no other active users found
                        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 flex-row-reverse">
                          <div className="flex items-center gap-3 flex-row-reverse">
                            <div className={`w-11 h-11 rounded-full border-2 ${getStudentLevelInfo(userProfile?.xp || 0).borderColor} p-0.5 relative bg-gradient-to-br ${getStudentLevelInfo(userProfile?.xp || 0).bgGradient}`}>
                              <img
                                src={getProfessionalAvatar(userProfile)}
                                alt="Avatar"
                                className="w-full h-full object-contain rounded-full"
                              />
                              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-[#0f172a]" />
                            </div>
                            <div className="text-right">
                              <span className="block text-xs font-black text-white leading-tight">
                                {userProfile?.name || userProfile?.fullName || 'بطل'}
                                <span className="text-[10px] text-orange-400 font-bold mr-1.5">(أنت)</span>
                              </span>
                              <span className="block text-[9px] font-bold text-white/50 mt-0.5">
                                {getStudentLevelInfo(userProfile?.xp || 0).title} • {userProfile?.xp || 0} نقطة
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Active Knights 1-on-1 Chat Integration */}
            <AnimatePresence>
              {isLoungeChatOpen && chatSelectedUser && (
                <StudentLounge
                  onClose={() => {
                    setIsLoungeChatOpen(false);
                    setChatSelectedUser(null);
                  }}
                  userProfile={userProfile}
                  schoolId={selectedSchoolId || userProfile?.schoolId || "school1"}
                  grade={userProfile?.grade || "sixth"}
                  isTeacher={false}
                  initialSelectedUser={chatSelectedUser}
                />
              )}
            </AnimatePresence>
          </motion.div>
        );
      }
      case "profile":
        return (
          <div
            id="section-profile"
            className="max-w-4xl mx-auto p-0 md:p-6 space-y-8 border border-transparent"
          >
            <header className="flex items-center gap-4 p-4 md:p-0">
              <button
                onClick={() => setActiveSection("hub")}
                className="neon-button px-4 py-2"
              >
                {t.back}
              </button>
              <h1 className="text-3xl font-bold neon-text">
                {settings.language === "ar" ? "الملف الشخصي" : "Profile"}
              </h1>
            </header>
            <ProfileDashboard
              userProfile={userProfile}
              progress={progress}
              language={settings.language}
            />
          </div>
        );
      case "sovereignty":
        return (
          <div className="w-full h-full min-h-[calc(100vh-6rem)] flex flex-col gap-4">
             <button
                onClick={() => setActiveSection("hub")}
                className="flex items-center gap-1.5 text-white/50 hover:text-white transition-colors w-fit px-3 py-1.5 rounded-lg border border-white/5 bg-[#0a0f1d]"
              >
                <ArrowLeft size={16} className={settings.language === "ar" ? "" : "rotate-180"} />
                <span className="text-xs font-bold">{settings.language === "ar" ? "العودة" : "Back"}</span>
              </button>
              <div className="flex-1 w-full pt-4">
                <ComingSoonPlaceholder title={settings.language === "ar" ? "منصة السيادة (البطولات)" : "Sovereignty Platform"} />
              </div>
          </div>
        );
      case "unit-detail":
        return (
          <UnitDetail
            unitId={selectedUnitId || 1}
            onBack={() => setActiveSection("hub")}
            themeColor={`theme-${settings.themeColor}`}
            progress={progress}
            setProgress={updateProgress}
            settings={settings}
            setSettings={setSettings}
            onResetProgress={resetProgress}
            onClearNotes={clearNotes}
            onResetSettings={() => {}}
          />
        );
      case "radar":
        return (
          <AIEnhancedRadar
            userProfile={verifiedStudentInfo || { name: "فارس السادس", studentCode: "S6-GEN-7351", uid: user?.uid }}
            progress={progress}
            setProgress={setProgress}
            onBack={() => setActiveSection("hub")}
            files={[]}
          />
        );
      case "battalion":
        return (
          <div
            id="section-battalion"
            className="max-w-4xl mx-auto p-0 md:p-6 border border-transparent"
          >
            <header className="flex items-center gap-4 mb-8 p-4 md:p-0">
              <button
                onClick={() => setActiveSection("hub")}
                className="neon-button px-4 py-2"
              >
                {t.back}
              </button>
              <h1 className="text-3xl font-bold neon-text">
                {settings.language === "ar" ? "الكتائب" : "Battalions"}
              </h1>
            </header>
            <Battalion userProfile={userProfile} language={settings.language} />
          </div>
        );
      case "bank":
        return (
          <div
            id="section-bank"
            className="max-w-4xl mx-auto p-6 border border-transparent"
          >
            <header className="flex items-center gap-4 mb-8">
              <button
                onClick={() => setActiveSection("hub")}
                className="neon-button px-4 py-2"
              >
                {t.back}
              </button>
              <h1 className="text-3xl font-bold neon-text">{t.bank}</h1>
            </header>
            <IdeaBank />
          </div>
        );
      case "admin-hub": {
        const targetAdminHubSchoolId = selectedSchoolId || userProfile?.schoolId || user?.schoolId;
        const cleanHubId = (targetAdminHubSchoolId || "").replace(/-(boys|girls)$/i, '');
        const resolvedSchoolData = allSchoolsList.find(
          (s) => (s.id === targetAdminHubSchoolId || s.id === cleanHubId) && s.id !== "general",
        );
        const resolvedSchoolName = 
          resolvedSchoolData?.name || 
          (userProfile?.schoolName && userProfile?.schoolName !== "أكاديمية بيرق الرقمية" ? userProfile.schoolName : null) ||
          (targetAdminHubSchoolId && targetAdminHubSchoolId !== "general" ? getOfficialSchoolName(targetAdminHubSchoolId) : null) ||
          getOfficialSchoolName(cleanHubId);

        return (
          <div className="max-w-6xl mx-auto p-2 sm:p-6 space-y-8">
            <header className="flex items-center gap-4 mb-2">
              <button
                onClick={() => setActiveSection("hub")}
                className="neon-button px-4 py-2"
              >
                {t.back}
              </button>
              <h1 className="text-3xl font-bold neon-text">
                {settings.language === "ar"
                  ? "غرفة إدارة المدرسة"
                  : "School Admin Room"}
              </h1>
            </header>
            <AdminDashboard
              schoolName={resolvedSchoolName}
              selectedSchoolId={selectedSchoolId || userProfile?.schoolId}
              adminBranch={userProfile?.adminBranch || "boys"}
              onBack={() => {
                handleHomeNavigation();
                safeStorage.setItem("s6_activeSection", "hub");
              }}
              onSendMessage={handleBroadcastMessage}
              onUpdateMessage={handleBroadcastUpdate}
            />
          </div>
        );
      }
      case "control":
        return (
          <div
            id="section-control"
            className="max-w-4xl mx-auto p-0 md:p-6 border border-transparent"
          >
            <header className="flex items-center gap-4 mb-8 p-4 md:p-0">
              <button
                onClick={() => setActiveSection("hub")}
                className="neon-button px-4 py-2"
              >
                {t.back}
              </button>
              <h1 className="text-3xl font-bold neon-text">{t.control}</h1>
            </header>
            <ControlRoom
              settings={settings}
              setSettings={setSettings}
              progress={progress}
              userProfile={userProfile}
              onResetProgress={resetProgress}
              onClearNotes={clearNotes}
              onResetSettings={resetSettings}
              onResetOnboarding={() => {
                safeStorage.removeItem("app_has_seen_onboarding");
                safeStorage.removeItem("app_has_seen_welcome_intro");
                setHasSeenOnboarding(false);
                setHasSeenWelcomeIntro(false);
                setSplashFinished(false);
              }}
              onOpenPrivacy={() => setActiveSection("privacy-policy")}
            />
          </div>
        );
      case "ai-bot":
        return (
          <div className="max-w-4xl mx-auto p-6">
            <header className="flex items-center gap-4 mb-8">
              <button
                onClick={() => setActiveSection("hub")}
                className="neon-button px-4 py-2"
              >
                {t.back}
              </button>
              <h1 className="text-3xl font-bold neon-text">{t.aiBot}</h1>
            </header>
            <AIBot />
          </div>
        );
      case "hall-of-fame":
        return (
          <div className="max-w-6xl mx-auto p-0 md:p-6">
            <header className="flex items-center gap-4 mb-8 p-4 md:p-0">
              <button
                onClick={() => setActiveSection("hub")}
                className="neon-button px-4 py-2"
              >
                {t.back}
              </button>
              <h1 className="text-3xl font-bold neon-text">
                {settings.language === "ar"
                  ? "قاعة الأبطال"
                  : "Hall of Champions"}
              </h1>
            </header>
            <HallOfFame language={settings.language} progress={progress} />
          </div>
        );
      case "idea-bank":
        return (
          <div className="max-w-4xl mx-auto p-6">
            <header className="flex items-center gap-4 mb-8">
              <button
                onClick={() => setActiveSection("hub")}
                className="neon-button px-4 py-2"
              >
                {t.back}
              </button>
              <h1 className="text-3xl font-bold neon-text">
                {settings.language === "ar" ? "بنك الأفكار" : "Idea Bank"}
              </h1>
            </header>
            <IdeaBank />
          </div>
        );
      case "sixth-academy":
        return (
          <SixthAcademyPro
            onBack={() => setActiveSection("hub", "SixthAcademy onBack")}
          />
        );
      case "vault":
        return (
          <div
            id="section-vault"
            className="max-w-4xl mx-auto p-6 border border-transparent"
          >
            <header className="flex items-center gap-4 mb-8">
              <button
                onClick={() => setActiveSection("hub")}
                className="neon-button px-4 py-2"
              >
                {t.back}
              </button>
              <h1 className="text-3xl font-bold neon-text">
                {settings.language === "ar" ? "الخزنة" : "Vault"}
              </h1>
            </header>
            <SubscriptionPage />
          </div>
        );
      case "mascot-test":
        return <MascotTestPage onBack={() => setActiveSection("control")} />;

      case "mayadeen":
        return (
          <SchoolSelection
            language={settings.language}
            user={user}
            userProfile={userProfile}
            isSchoolVerified={isSchoolVerified}
            isRoleRecognized={isRoleRecognized}
            portalRole={portalType || userProfile?.role}
            notifications={memoizedNotifications}
            onBack={() => {
              setIsChoosingSchool(false);
              setShowRoleSelectionModal(true);
              safeStorage.removeItem("bayraq_user_role");
              setPortalType("student");
            }}
            onNavigateHome={handleHomeNavigation}
            onNavigateDashboard={handleDashboardNavigation}
            onNavigateHallOfFame={() => {
              setIsChoosingSchool(false);
              setActiveSection("hall-of-fame");
            }}
            onOpenNotifications={() => {
              setIsNotificationDrawerOpen(true);
            }}
            onSelectSchool={(id) => {
              const canonicalTarget = normalizeCanonicalSchoolId(id) || id;
              setSelectedSchoolId(canonicalTarget);
              setIsSchoolVerified(false);
              safeStorage.setItem("s6_isSchoolVerified", "false");
              safeStorage.setItem("s6_selectedSchoolId", canonicalTarget);
              setIsChoosingSchool(false);
              setActiveSection("school-content");
            }}
          />
        );

      case "dev-dashboard": {
        const activeDevEmail = (
          auth.currentUser?.email || 
          user?.email || 
          customAuth.getCurrentUser()?.email || 
          ""
        ).toLowerCase().trim();

        const isAuthorizedDev = Boolean(activeDevEmail && STRICT_DEV_EMAILS.includes(activeDevEmail));

        if (!isAuthorizedDev) {
          // Stealth Mode: silently reset to main hub without rendering any dev error
          setTimeout(() => setActiveSection("hub"), 0);
          return null;
        }

        return (
          <DevDashboard 
            schoolId={selectedSchoolId || "global"} 
            userProfile={userProfile} 
            onBack={() => {
              setIsSidebarOpen(false);
              setActiveSection("hub");
            }}
            showToast={(msg, type) => {
              const toastNotif: AppNotification = {
                id: Math.random().toString(36).substr(2, 9),
                title: type === "success" ? "نجاح" : type === "error" ? "خطأ" : "تنبيه",
                message: msg,
                timestamp: new Date().toISOString(),
                read: true,
                type: "general"
              };
              setActiveToasts((prev) => [toastNotif, ...prev]);
              setTimeout(() => {
                setActiveToasts((prev) => prev.filter((t) => t.id !== toastNotif.id));
              }, 4000);
            }} 
          />
        );
      }

      default:
        return (
          <div className="text-center py-20">Section under construction</div>
        );
    }
  };

  const fontSizeMap: { [key: string]: string } = {
    small: "14px",
    medium: "16px",
    large: "18px",
  };

  if (showGate6Demo) {
    return (
      <Suspense fallback={<FastRouteFallback />}>
        <Gate6Demo />
      </Suspense>
    );
  }

  if (showStoreKitPublic) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<FastRouteFallback />}>
          <StoreSubmissionKit onBack={() => {
            setShowStoreKitPublic(false);
            if (window.history.replaceState) {
              window.history.replaceState({}, document.title, "/");
            }
          }} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (showDeleteAccountPublic) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<FastRouteFallback />}>
          <AccountDeletionPage onBack={() => {
            setShowDeleteAccountPublic(false);
            if (window.history.replaceState) {
              window.history.replaceState({}, document.title, "/");
            }
          }} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (showPrivacyPublic) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<FastRouteFallback />}>
          <PrivacyPolicy onBack={() => {
            setShowPrivacyPublic(false);
            if (window.history.replaceState) {
              const url = new URL(window.location.href);
              url.searchParams.delete("privacy");
              url.searchParams.delete("view");
              url.searchParams.delete("policy");
              window.history.replaceState({}, document.title, url.pathname + (url.search ? url.search : ''));
            }
          }} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  const activeEmailForBypass = (auth.currentUser?.email || userProfile?.email || "").toLowerCase().trim();
  const isDevBypassSection = Boolean(
    activeEmailForBypass && STRICT_DEV_EMAILS.includes(activeEmailForBypass)
  );

  return (
    <ErrorBoundary>
      {/* 🚨 REMOTE CONTROL & SYSTEM DIALOGS MODALS */}
      {/* 1. Maintenance Mode Dialog */}
      <SystemDialogsModal
        type="maintenance"
        remoteConfig={remoteConfig}
        isOpen={Boolean(remoteConfig.maintenanceMode && !bypassMaintenance && !isDevBypassSection)}
        onDeveloperBypass={() => {
          setBypassMaintenance(true);
          setActiveSection("admin-hub");
        }}
      />

      {/* 2. System Temporary Pause Dialog */}
      <SystemDialogsModal
        type="system_pause"
        remoteConfig={remoteConfig}
        isOpen={Boolean(remoteConfig.systemPaused && !remoteConfig.maintenanceMode && !bypassMaintenance && !isDevBypassSection)}
        onDeveloperBypass={() => {
          setBypassMaintenance(true);
          setActiveSection("admin-hub");
        }}
      />

      {/* 3. Mandatory Force Update Dialog */}
      <SystemDialogsModal
        type="mandatory_update"
        remoteConfig={remoteConfig}
        isOpen={Boolean(remoteConfig.forceUpdateActive && !remoteConfig.maintenanceMode && !remoteConfig.systemPaused && !bypassMaintenance && !isDevBypassSection)}
        onDeveloperBypass={() => {
          setBypassMaintenance(true);
          setActiveSection("admin-hub");
        }}
      />

      {/* 4. Optional Update Dialog */}
      <SystemDialogsModal
        type="optional_update"
        remoteConfig={remoteConfig}
        isOpen={Boolean(remoteConfig.optionalUpdateActive && !remoteConfig.forceUpdateActive && !remoteConfig.maintenanceMode && !remoteConfig.systemPaused && !dismissedOptionalUpdate && !isDevBypassSection)}
        onClose={() => setDismissedOptionalUpdate(true)}
      />

      {/* 5. New Version Notice Dialog */}
      <SystemDialogsModal
        type="new_version"
        remoteConfig={remoteConfig}
        isOpen={Boolean(remoteConfig.newVersionNoticeActive && !remoteConfig.optionalUpdateActive && !remoteConfig.forceUpdateActive && !remoteConfig.maintenanceMode && !remoteConfig.systemPaused && !dismissedNewVersionNotice && !isDevBypassSection)}
        onClose={() => setDismissedNewVersionNotice(true)}
      />

      <Suspense fallback={<FastRouteFallback />}>
      {verifyReceiptId ? (
        <ReceiptVerification receiptId={verifyReceiptId} />
      ) : (
        <>
          {/* Universal 4-second short-intro video (on initial open and when returning from other apps) */}
          <AnimatePresence>
            {showIntroVideo && (
              <motion.div
                key="intro-video-overlay"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 z-[99999]"
              >
                <LoadingScreen
                  videoSrc="/short-intro.mp4"
                  onFinish={() => setShowIntroVideo(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {!hasSeenOnboarding ? (
              <OnboardingCarousel
                key="onboarding"
                onComplete={() => {
                  safeStorage.setItem("app_has_seen_onboarding", "true");
                  setHasSeenOnboarding(true);
                  setShowRoleSelectionModal(true);
                }}
              />
            ) : showRoleSelectionModal ? (
              <RoleSelectionModal
                key="role-selection"
                onSelectRole={async (role) => {
                  setShowRoleSelectionModal(false);
                  setActiveSection("mayadeen");

                  if (isDevUserActive) {
                    setPortalType(role as any);
                    return;
                  }

                  safeStorage.setItem("bayraq_user_role", role);
                  setPortalType(role as any);
                  
                  const isRoleAdmin = role === "admin-boys" || role === "admin-girls" || role.includes("admin");
                  setIsSchoolVerified(isRoleAdmin);

                  const branch = role === "admin-boys" ? "boys" : "girls";
                  setUserProfile((prev: any) => {
                    if (!prev) {
                      return { role: isRoleAdmin ? "admin" : role, adminBranch: branch, isAdmin: isRoleAdmin };
                    }
                    return { ...prev, role: isRoleAdmin ? "admin" : role, adminBranch: branch, isAdmin: isRoleAdmin };
                  });

                  // Update Firestore safely - only for non-admin roles unless already admin
                  if (user && user.uid) {
                    const isDevEmail = isStrictDeveloperEmail(userProfile?.email);
                    const isAdminProfile = userProfile?.role === 'admin' || userProfile?.role === 'developer' || userProfile?.role === 'superadmin' || isDevEmail;
                    
                    if (isRoleAdmin && !isAdminProfile) {
                      // Don't escalate to admin in Firestore if they aren't one.
                      // Just let them view the UI path, the gateway will stop them anyway.
                    } else {
                      const updateData: any = { role: isRoleAdmin ? "admin" : role };
                      if (isRoleAdmin) {
                        updateData.adminBranch = branch;
                        updateData.isAdmin = true;
                      }
                      try {
                        await setDoc(doc(db, "users", user.uid), updateData, { merge: true });
                      } catch (err) {
                        console.warn("Could not sync role to user doc:", err);
                      }
                    }
                  }
                }}
              />
            ) : (
              <motion.div
                key="app"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
                className={`min-h-screen selection:bg-indigo-500/30 ${settings.eyeCare ? "eye-care-mode" : ""} ${settings.themeMode === "light" ? "light-mode" : ""} theme-${settings.themeColor} flex w-full`}
                dir={settings.language === "ar" ? "rtl" : "ltr"}
                style={{
                  backgroundColor: "#02050F",
                  fontSize: `${settings.fontSize}px`,
                  fontFamily:
                    FONT_FAMILIES[settings.fontFamily] || '"Cairo", sans-serif',
                }}
              >
                {/* Lightweight hardware-accelerated ambient backdrop (avoids fixed attachment & SVG filter overdraw on Android) */}
                <div
                  className="fixed inset-0 z-0 pointer-events-none"
                  style={{
                    background:
                      "radial-gradient(circle at 20% 15%, rgba(99, 102, 241, 0.08), transparent 45%), radial-gradient(circle at 85% 80%, rgba(59, 130, 246, 0.06), transparent 45%), #02050F",
                  }}
                />

                {user && portalType !== "driver" && activeSection !== "gate-6" && activeSection !== "dev-dashboard" && !isChoosingSchool && (
                  <Sidebar
                    activeSection={activeSection}
                    onSelectSection={(section) => {
                      setIsSidebarOpen(false);
                      if (section === "hub") {
                        handleHomeNavigation();
                      } else {
                        setActiveSection(section);
                      }
                    }}
                    onSelectUnit={handleSelectUnit}
                    unlockedUnits={progress.unlockedUnits}
                    language={settings.language}
                    isOpen={isSidebarOpen}
                    setIsOpen={setIsSidebarOpen}
                    progress={progress}
                    notifications={memoizedNotifications}
                    onOpenNotifications={() =>
                      setIsNotificationDrawerOpen(true)
                    }
                    userProfile={userProfile}
                    portalType={portalType}
                    onNavigateHome={handleHomeNavigation}
                  />
                )}

                <div
                  className={`relative z-10 flex-1 flex flex-col min-h-screen transition-all duration-300 w-full overflow-x-hidden safe-area-pt ${user && portalType !== "driver" && activeSection !== "school-content" && activeSection !== "dev-dashboard" && !isChoosingSchool && isSidebarOpen ? (settings.language === "ar" ? "lg:pr-72" : "lg:pl-72") : ""}`}
                >
                  {/* Developer Preview Mode Banner (only shown when developer is actively previewing a code) */}
                  {user && isDevUserActive && devPreviewSession && (
                    <div
                      dir="rtl"
                      className="sticky top-0 z-[75] mx-auto w-full bg-[#091229]/95 border-b border-cyan-500/30 px-3 py-2 backdrop-blur-xl shadow-lg flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="shrink-0 px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-black text-[10px]">
                          معاينة المطور ({devPreviewSession.roleLabel || devPreviewSession.role})
                        </span>
                        <span className="text-white/90 font-bold truncate">
                          {devPreviewSession.targetName || devPreviewSession.code}
                          {devPreviewSession.schoolName ? ` • ${devPreviewSession.schoolName}` : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => exitDevPreview("dev-dashboard")}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-black text-[10px] transition-colors cursor-pointer"
                        >
                          لوحة المطور
                        </button>
                        <button
                          onClick={() => exitDevPreview("hub")}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-black text-[10px] transition-colors cursor-pointer"
                        >
                          إنهاء المعاينة
                        </button>
                      </div>
                    </div>
                  )}
                  {/* Seasonal Cloud Theme Banner & Ambiance */}
                  {user && portalType !== "driver" && activeSection !== "school-content" && <SeasonalThemeBanner />}
                  <main id="main-content-area"
                    style={{
                      paddingBottom: user && (activeSection === "hub" || activeSection === "hall-of-fame" || activeSection === "mayadeen" || isChoosingSchool)
                        ? "calc(6rem + max(env(safe-area-inset-bottom, 0px), 18px))"
                        : "calc(2rem + max(env(safe-area-inset-bottom, 0px), 18px))"
                    }}
                    className={
                      !user ||
                      activeSection === "hub" ||
                      activeSection === "unit-detail" ||
                      activeSection === "sovereignty" ||
                      activeSection === "school-content" ||
                      activeSection === "radar" ||
                      activeSection === "battalion" ||
                      activeSection === "hall-of-fame" ||
                      activeSection === "profile" ||
                      activeSection === "control" ||
                      activeSection === "ai-bot" ||
                      activeSection === "bank" ||
                      activeSection === "vault" ||
                      isChoosingSchool
                        ? ""
                        : "p-5"
                    }
                  >
                    <div className="w-full animate-fade-in">
                        {renderContent()}
                      </div>
                  </main>
                </div>

                <AnimatePresence>
                  {dualConfig && (
                    <DualArena
                      opponent={dualConfig.opponent}
                      type={dualConfig.type}
                      language={settings.language}
                      unlockedUnits={progress.unlockedUnits}
                      onClose={() => setDualConfig(null)}
                    />
                  )}
                </AnimatePresence>

                <BadgeNotification
                  badge={earnedBadge}
                  onClose={() => setEarnedBadge(null)}
                />

                <NotificationDrawer
                  isOpen={isNotificationDrawerOpen}
                  onClose={() => setIsNotificationDrawerOpen(false)}
                  notifications={memoizedNotifications}
                  onClearAll={clearNotifications}
                  onMarkAsRead={markNotificationAsRead}
                  onDelete={deleteNotification}
                  language={settings.language}
                />

                <ToastContainer
                  toasts={activeToasts}
                  onClose={removeToast}
                  language={settings.language}
                />
                <GlobalAnnouncementsPopup 
                  dashboardType={userProfile?.role === 'admin' ? 'admin' : userProfile?.role === 'teacher' ? 'teacher' : userProfile?.role === 'parent' ? 'parent' : userProfile?.role === 'driver' ? 'driver' : 'student'} 
                  schoolId={userProfile?.schoolId} 
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Notification Toast */}
          <AnimatePresence>
            {notification && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                style={{ top: 'calc(0.75rem + env(safe-area-inset-top, 0px))' }}
                className="fixed left-4 right-4 z-[10000] max-w-xs mx-auto animate-in fade-in"
                dir={settings.language === "ar" ? "rtl" : "ltr"}
              >
                <SwipeDismissContainer
                  onDismiss={() => {
                    if (notification.id === "study-reminder") {
                      stopAlarm();
                    } else if (
                      notification.type !== "challenge" &&
                      notification.type !== "challenge_accepted_by_target" &&
                      notification.type !== "challenge_final_invite"
                    ) {
                      updateDoc(doc(db, "notifications", notification.id), {
                        read: true,
                      });
                      setNotification(null);
                    } else {
                      setNotification(null);
                    }
                  }}
                >
                  <div className="bg-[#0c1427]/95 backdrop-blur-2xl border border-white/10 border-r-3 border-r-theme-primary py-2.5 px-3.5 rounded-xl shadow-[0_10px_35px_rgba(0,0,0,0.6)]">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-theme-primary/10 flex items-center justify-center text-theme-primary shrink-0">
                          {notification.type === "challenge" ? (
                            <Swords size={15} />
                          ) : (
                            <Bell size={15} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-white font-black text-xs leading-snug">
                            {notification.title ||
                              (notification.type === "reminder"
                                ? settings.language === "ar"
                                  ? "تذكير دراسي"
                                  : "Study Reminder"
                                : notification.type === "challenge"
                                  ? settings.language === "ar"
                                    ? "تحدي جديد!"
                                    : "New Challenge!"
                                  : settings.language === "ar"
                                    ? "إشعار جديد"
                                    : "New Notification")}
                          </h4>
                          <p className="text-white/70 text-[10.5px] mt-0.5 leading-relaxed whitespace-pre-line max-h-24 overflow-y-auto">
                            {notification.type === "reminder"
                              ? notification.message
                              : notification.type === "challenge"
                                ? settings.language === "ar"
                                  ? `الفارس ${notification.challengerName} يتحداكم لانتزاع اللقب!`
                                  : `Knight ${notification.challengerName} is challenging you for the title!`
                                : notification.type ===
                                    "challenge_accepted_by_target"
                                  ? settings.language === "ar"
                                    ? `${notification.challengeType === "battalion" ? "الكتيبة وافقت" : "حارس البوابة وافق"} على التحدي. هل أنت واثق من الدخول للتحدي؟`
                                    : `${notification.challengeType === "battalion" ? "The Battalion" : "The Gate Guardian"} accepted the challenge. Are you sure you want to enter?`
                                  : notification.type ===
                                      "challenge_final_invite"
                                    ? settings.language === "ar"
                                      ? `الفارس ${notification.challengerName} يدعوك لدخول التحدي الآن!`
                                      : `Knight ${notification.challengerName} is inviting you to enter the challenge now!`
                                    : notification.type === "challenge_response"
                                      ? settings.language === "ar"
                                        ? `الفارس ${notification.targetName} قد ${notification.status === "accepted" ? "قبل" : "رفض"} تحديك.`
                                        : `Knight ${notification.targetName} has ${notification.status === "accepted" ? "accepted" : "rejected"} your challenge.`
                                      : notification.message ||
                                        (settings.language === "ar"
                                          ? `حصار جديد على ${notification.cityName || "المدينة"} من قبل ${notification.challengerName || "فارس"}!`
                                          : `New siege on ${notification.cityName || "city"} by ${notification.challengerName || "knight"}!`)}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            if (notification.id === "study-reminder") {
                              stopAlarm();
                            } else if (
                              notification.type !== "challenge" &&
                              notification.type !==
                                "challenge_accepted_by_target" &&
                              notification.type !== "challenge_final_invite"
                            ) {
                              updateDoc(
                                doc(db, "notifications", notification.id),
                                { read: true },
                              );
                              setNotification(null);
                            } else {
                              setNotification(null);
                            }
                          }}
                          className="text-white/40 hover:text-white/80 transition-colors p-1"
                        >
                          <X size={16} />
                        </button>
                      </div>
                      {notification.type === "reminder" && (
                        <button
                          onClick={stopAlarm}
                          className="w-full py-6 bg-theme-primary text-black font-black rounded-2xl shadow-[0_0_30px_var(--theme-glow)] text-xl hover:scale-105 transition-transform"
                        >
                          {settings.language === "ar"
                            ? "إيقاف المنبه"
                            : "Stop Alarm"}
                        </button>
                      )}

                      {/* Challenge Accepted by Target - Confirmation for Challenger */}
                      {notification.type === "challenge_accepted_by_target" && (
                        <div className="space-y-4">
                          <p className="text-white/80 font-bold text-center">
                            {settings.language === "ar"
                              ? `هل أنت مستعد لدخول الميدان ومواجهة ${notification.targetName}؟`
                              : `Are you ready to enter the arena and face ${notification.targetName}?`}
                          </p>
                          <div className="flex gap-2">
                            <button
                              onClick={() =>
                                handleChallengerConfirmation(notification, true)
                              }
                              className="flex-1 py-3 bg-theme-primary text-black font-black rounded-xl hover:scale-105 transition-all"
                            >
                              {settings.language === "ar"
                                ? "نعم، دخول الميدان"
                                : "Yes, Enter Arena"}
                            </button>
                            <button
                              onClick={() =>
                                handleChallengerConfirmation(
                                  notification,
                                  false,
                                )
                              }
                              className="flex-1 py-3 bg-white/5 text-white font-black rounded-xl hover:bg-white/10 transition-all"
                            >
                              {settings.language === "ar" ? "تراجع" : "Cancel"}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Final Invite for Target */}
                      {notification.type === "challenge_final_invite" && (
                        <div className="space-y-4">
                          <p className="text-white/80 font-bold text-center">
                            {settings.language === "ar"
                              ? `الفارس ${notification.challengerName} بانتظارك في الميدان!`
                              : `Knight ${notification.challengerName} is waiting for you in the arena!`}
                          </p>
                          <button
                            onClick={() => {
                              updateDoc(
                                doc(db, "notifications", notification.id),
                                { read: true },
                              );
                              setDualConfig({
                                opponent: {
                                  id: notification.challengerId,
                                  name: notification.challengerName,
                                },
                                type: "1vs1",
                              });
                              setNotification(null);
                            }}
                            className="w-full py-3 bg-rose-500 text-white font-black rounded-xl hover:scale-105 transition-all shadow-[0_0_20px_rgba(244,63,94,0.4)]"
                          >
                            {settings.language === "ar"
                              ? "دخول الميدان الآن"
                              : "Enter Arena Now"}
                          </button>
                        </div>
                      )}
                      {notification.type === "battalion_invite" && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-theme-primary/20 flex items-center justify-center text-theme-primary">
                              <Shield size={24} />
                            </div>
                            <div>
                              <p className="font-black text-white text-lg">
                                {settings.language === "ar"
                                  ? "دعوة انضمام للكتيبة"
                                  : "Battalion Invite"}
                              </p>
                              <p className="text-white/60 text-sm">
                                {settings.language === "ar"
                                  ? `دعاك الفارس ${notification.inviterName} للانضمام إلى كتيبة ${notification.battalionName}`
                                  : `${notification.inviterName} invited you to join ${notification.battalionName}`}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() =>
                                handleBattalionResponse(
                                  notification,
                                  "accepted",
                                )
                              }
                              className="flex-1 py-3 bg-theme-primary text-black font-black rounded-xl hover:scale-105 transition-all"
                            >
                              {settings.language === "ar"
                                ? "قبول الدعوة"
                                : "Accept Invite"}
                            </button>
                            <button
                              onClick={() =>
                                handleBattalionResponse(
                                  notification,
                                  "rejected",
                                )
                              }
                              className="flex-1 py-3 bg-white/5 text-white font-black rounded-xl hover:bg-white/10 transition-all"
                            >
                              {settings.language === "ar" ? "رفض" : "Reject"}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Battalion Join Request */}
                      {notification.type === "battalion_join_request" && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-theme-primary/20 flex items-center justify-center text-theme-primary">
                              <UserPlus size={24} />
                            </div>
                            <div>
                              <p className="font-black text-white text-lg">
                                {settings.language === "ar"
                                  ? "طلب انضمام للكتيبة"
                                  : "Join Request"}
                              </p>
                              <p className="text-white/60 text-sm">
                                {settings.language === "ar"
                                  ? `يريد الفارس ${notification.requesterName} (مستوى ${notification.requesterLevel}) الانضمام لكتيبتك`
                                  : `${notification.requesterName} (Lvl ${notification.requesterLevel}) wants to join your battalion`}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() =>
                                handleBattalionResponse(
                                  notification,
                                  "accepted",
                                )
                              }
                              className="flex-1 py-3 bg-theme-primary text-black font-black rounded-xl hover:scale-105 transition-all"
                            >
                              {settings.language === "ar"
                                ? "قبول الفارس"
                                : "Accept Knight"}
                            </button>
                            <button
                              onClick={() =>
                                handleBattalionResponse(
                                  notification,
                                  "rejected",
                                )
                              }
                              className="flex-1 py-3 bg-white/5 text-white font-black rounded-xl hover:bg-white/10 transition-all"
                            >
                              {settings.language === "ar" ? "رفض" : "Reject"}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Battalion Join Accepted */}
                      {notification.type === "battalion_join_accepted" && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                              <Shield size={24} />
                            </div>
                            <div>
                              <p className="font-black text-white text-lg">
                                {settings.language === "ar"
                                  ? "تم قبول انضمامك!"
                                  : "Join Accepted!"}
                              </p>
                              <p className="text-white/60 text-sm">
                                {settings.language === "ar"
                                  ? `وافق القائد على انضمامك لكتيبة ${notification.battalionName}`
                                  : `The leader accepted your request to join ${notification.battalionName}`}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              updateDoc(
                                doc(db, "notifications", notification.id),
                                { read: true },
                              );
                              setNotification(null);
                            }}
                            className="w-full py-3 bg-white/5 text-white font-black rounded-xl hover:bg-white/10 transition-all"
                          >
                            {settings.language === "ar" ? "حسناً" : "OK"}
                          </button>
                        </div>
                      )}

                      {notification.type === "challenge" && (
                        <div className="flex gap-3">
                          <button
                            onClick={() =>
                              handleChallengeResponse(notification, "accepted")
                            }
                            className="flex-1 py-3 bg-theme-primary text-black font-black rounded-xl hover:scale-[1.02] transition-all shadow-[0_0_15px_var(--theme-glow)]"
                          >
                            {settings.language === "ar"
                              ? "قبول التحدي"
                              : "Accept Challenge"}
                          </button>
                          <button
                            onClick={() =>
                              handleChallengeResponse(notification, "rejected")
                            }
                            className="flex-1 py-3 bg-white/5 text-white/60 font-black rounded-xl hover:bg-white/10 transition-all border border-white/10"
                          >
                            {settings.language === "ar" ? "رفض" : "Reject"}
                          </button>
                        </div>
                      )}

                      {notification.type === "challenge_accepted_by_target" && (
                        <div className="flex gap-3">
                          <button
                            onClick={() =>
                              handleChallengerConfirmation(notification, true)
                            }
                            className="flex-1 py-3 bg-theme-primary text-black font-black rounded-xl hover:scale-[1.02] transition-all shadow-[0_0_15px_var(--theme-glow)]"
                          >
                            {settings.language === "ar"
                              ? "نعم، دخول"
                              : "Yes, Enter"}
                          </button>
                          <button
                            onClick={() =>
                              handleChallengerConfirmation(notification, false)
                            }
                            className="flex-1 py-3 bg-white/5 text-white/60 font-black rounded-xl hover:bg-white/10 transition-all border border-white/10"
                          >
                            {settings.language === "ar" ? "لا" : "No"}
                          </button>
                        </div>
                      )}

                      {notification.type === "challenge_final_invite" && (
                        <button
                          onClick={() => {
                            updateDoc(
                              doc(db, "notifications", notification.id),
                              { read: true },
                            );
                            setDualConfig({
                              opponent: {
                                id: notification.challengerId,
                                name: notification.challengerName,
                              },
                              type: "1vs1",
                            });
                            setNotification(null);
                          }}
                          className="w-full py-3 bg-theme-primary text-black font-black rounded-xl shadow-[0_0_15px_var(--theme-glow)]"
                        >
                          {settings.language === "ar"
                            ? "دخول التحدي الآن"
                            : "Enter Challenge Now"}
                        </button>
                      )}

                      {notification.type === "challenge_response" && (
                        <button
                          onClick={() => {
                            updateDoc(
                              doc(db, "notifications", notification.id),
                              { read: true },
                            );
                            setNotification(null);
                          }}
                          className="w-full py-3 bg-theme-primary/20 text-theme-primary font-black rounded-xl border border-theme-primary/30"
                        >
                          {settings.language === "ar" ? "حسناً" : "OK"}
                        </button>
                      )}
                    </div>
                  </div>
                </SwipeDismissContainer>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Universal Mobile Bottom Tab Bar - Floating Minimal (SchoolSelection has its own bar on mayadeen) */}
          {user &&
            activeSection !== "admin-hub" &&
            !isChoosingSchool &&
            (activeSection === "hub" || activeSection === "hall-of-fame") && (
              <div 
                style={{ paddingBottom: "calc(max(env(safe-area-inset-bottom, 0px), 18px) + 0.75rem)" }}
                className="fixed bottom-0 left-0 right-0 z-[60] px-6 pt-2 bg-gradient-to-t from-[#02050F] via-[#02050F]/80 to-transparent pointer-events-none flex justify-center"
              >
                <div className="w-full max-w-[320px] pointer-events-auto bg-[#0A0F1D]/80 backdrop-blur-xl border border-white/5 rounded-[2rem] px-2 py-1.5 flex items-center justify-between shadow-[0_8px_32px_rgba(0,0,0,0.3)] min-h-[64px]">
                  {/* Nav: Home (Right) */}
                  <button
                    onClick={() => {
                      handleHomeNavigation();
                      if (userProfile?.role === 'parent' || portalType === 'parent') {
                        setPortalType('parent');
                      }
                    }}
                    className={`flex-1 flex flex-col justify-center items-center h-full transition-all duration-300 ${activeSection === "hub" && !isChoosingSchool ? "text-indigo-400" : "text-white/30 hover:text-white/60"}`}
                  >
                    <Home
                      size={activeSection === "hub" && !isChoosingSchool ? 22 : 20}
                      className={`mb-0.5 transition-all duration-300 ${activeSection === "hub" && !isChoosingSchool ? "drop-shadow-[0_0_8px_rgba(99,102,241,0.5)] scale-110" : ""}`}
                    />
                    <span
                      className={`text-[9px] font-bold transition-all duration-300 ${activeSection === "hub" && !isChoosingSchool ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1 h-0 overflow-hidden"}`}
                    >
                      الرئيسية
                    </span>
                  </button>

                  {/* Nav: Setup/Schools (Center Elevated slightly - الميادين) */}
                  <div className="flex-none px-2 relative -top-3">
                    <button
                      onClick={() => {
                        setActiveSection("mayadeen");
                      }}
                      title="الميادين"
                      className={`w-[52px] h-[52px] rounded-full flex flex-col items-center justify-center transition-all duration-300 outline outline-[4px] outline-[#02050F] ${isChoosingSchool || activeSection === "mayadeen" ? "bg-gradient-to-br from-[#00E5FF]/20 to-[#007b8a]/20 border-[#00E5FF] text-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.4)] scale-105" : "bg-[#111827] border-white/10 text-white/50 shadow-md hover:scale-105 active:scale-95"} border`}
                    >
                      <BookOpen size={20} className={isChoosingSchool || activeSection === "mayadeen" ? "drop-shadow-[0_0_8px_rgba(0,229,255,0.5)] text-[#00E5FF]" : ""} />
                    </button>
                  </div>

                  {/* Nav: Knights Club / Hall of Fame / Admin Panel / Parent Portal (Left) */}
                  {(portalType === "admin-boys" || portalType === "admin-girls" || (userProfile?.role === "admin" && portalType !== "parent")) ? (
                    <button
                      onClick={() => {
                        if (!isRoleRecognized) {
                          setActiveSection("mayadeen");
                          setIsChoosingSchool(true);
                          return;
                        }
                        setActiveSection("admin-hub");
                      }}
                      className={`flex-1 flex flex-col justify-center items-center h-full transition-all duration-300 ${activeSection === "admin-hub" && !isChoosingSchool ? "text-rose-400" : "text-white/30 hover:text-white/60"}`}
                    >
                      <Shield
                        size={activeSection === "admin-hub" && !isChoosingSchool ? 22 : 20}
                        className={`mb-0.5 transition-all duration-300 ${activeSection === "admin-hub" && !isChoosingSchool ? "drop-shadow-[0_0_8px_rgba(244,63,94,0.5)] scale-110" : ""}`}
                      />
                      <span
                        className={`text-[9px] font-bold transition-all duration-300 ${activeSection === "admin-hub" && !isChoosingSchool ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1 h-0 overflow-hidden"}`}
                      >
                        لوحة الإدارة
                      </span>
                    </button>
                  ) : (portalType === "parent" || userProfile?.role === "parent") ? (
                    <button
                      onClick={() => {
                        if (!isRoleRecognized) {
                          setActiveSection("mayadeen");
                          setIsChoosingSchool(true);
                          return;
                        }
                        if (activeSection === "school-content" && portalType === "parent") {
                          handleHomeNavigation();
                        } else {
                          setActiveSection("school-content");
                          setPortalType("parent");
                        }
                      }}
                      className={`flex-1 flex flex-col justify-center items-center h-full transition-all duration-300 ${activeSection === "school-content" && portalType === "parent" && !isChoosingSchool ? "text-amber-400" : "text-white/30 hover:text-white/60"}`}
                    >
                      <UserCircle
                        size={activeSection === "school-content" && portalType === "parent" && !isChoosingSchool ? 22 : 20}
                        className={`mb-0.5 transition-all duration-300 ${activeSection === "school-content" && portalType === "parent" && !isChoosingSchool ? "drop-shadow-[0_0_8px_rgba(251,191,36,0.5)] scale-110" : ""}`}
                      />
                      <span
                        className={`text-[9px] font-bold transition-all duration-300 ${activeSection === "school-content" && portalType === "parent" && !isChoosingSchool ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1 h-0 overflow-hidden"}`}
                      >
                        لوحة ولي الأمر
                      </span>
                    </button>
                  ) : (portalType === "teacher" || userProfile?.role === "teacher") ? (
                    <button
                      onClick={handleDashboardNavigation}
                      className={`flex-1 flex flex-col justify-center items-center h-full transition-all duration-300 ${activeSection === "school-content" && portalType === "teacher" && !isChoosingSchool ? "text-[#fbbf24]" : "text-white/30 hover:text-white/60"}`}
                      title="لوحة الأستاذ"
                    >
                      <LayoutGrid
                        size={activeSection === "school-content" && portalType === "teacher" && !isChoosingSchool ? 22 : 20}
                        className={`mb-0.5 transition-all duration-300 ${activeSection === "school-content" && portalType === "teacher" && !isChoosingSchool ? "drop-shadow-[0_0_8px_rgba(251,191,36,0.5)] scale-110 text-[#fbbf24]" : ""}`}
                      />
                      <span
                        className={`text-[9px] font-bold transition-all duration-300 ${activeSection === "school-content" && portalType === "teacher" && !isChoosingSchool ? "opacity-100 translate-y-0 text-amber-300" : "opacity-0 translate-y-1 h-0 overflow-hidden"}`}
                      >
                        لوحة الأستاذ
                      </span>
                    </button>
                  ) : (
                    <button
                      onClick={handleDashboardNavigation}
                      className={`flex-1 flex flex-col justify-center items-center h-full transition-all duration-300 ${activeSection === "school-content" && portalType !== "parent" && portalType !== "teacher" ? "text-cyan-400" : "text-white/30 hover:text-white/60"}`}
                      title="لوحة الطالب"
                    >
                      <GraduationCap
                        size={activeSection === "school-content" && portalType !== "parent" && portalType !== "teacher" ? 22 : 20}
                        className={`mb-0.5 transition-all duration-300 ${activeSection === "school-content" && portalType !== "parent" && portalType !== "teacher" ? "drop-shadow-[0_0_8px_rgba(6,182,212,0.5)] scale-110 text-cyan-400" : ""}`}
                      />
                      <span
                        className={`text-[9px] font-bold transition-all duration-300 ${activeSection === "school-content" && portalType !== "parent" && portalType !== "teacher" ? "opacity-100 translate-y-0 text-cyan-300" : "opacity-0 translate-y-1 h-0 overflow-hidden"}`}
                      >
                        لوحة الطالب
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}

          {/* Logout Success Toast */}
          <AnimatePresence>
            {showLogoutToast && (
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[10000] w-full max-w-xs px-4"
              >
                <SwipeDismissContainer
                  onDismiss={() => setShowLogoutToast(false)}
                >
                  <div className="px-6 py-4 bg-emerald-500 text-white rounded-2xl shadow-[0_10px_30px_rgba(16,185,129,0.4)] flex items-center gap-3 border border-emerald-400/50">
                    <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                      <Shield size={20} />
                    </div>
                    <p className="font-bold">
                      {translations[settings.language].loggedOutSuccess}
                    </p>
                  </div>
                </SwipeDismissContainer>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isLoungeOpen && (
              <StudentLounge
                key="global-student-lounge-modal"
                onClose={() => setIsLoungeOpen(false)}
                userProfile={userProfile}
                schoolId={selectedSchoolId || verifiedStudentInfo?.schoolId || userProfile?.schoolId || ""}
                grade={selectedStudentGrade || verifiedStudentInfo?.grade || userProfile?.grade || "عام"}
                isTeacher={portalType === "teacher" || userProfile?.role === "teacher"}
                teacherData={loggedInTeacher}
              />
            )}
          </AnimatePresence>




          {/* Global Network Connectivity Status Listener */}
          <NetworkStatusListener />

          {/* Reset Password Modal from recovery email link */}
          {resetPasswordData && (
            <ResetPasswordModal
              token={resetPasswordData.token}
              email={resetPasswordData.email}
              onClose={() => {
                setResetPasswordData(null);
                window.history.replaceState({}, document.title, window.location.pathname);
              }}
              onSuccess={() => {
                setResetPasswordData(null);
                window.history.replaceState({}, document.title, window.location.pathname);
              }}
            />
          )}

        </>
      )}
      </Suspense>
    </ErrorBoundary>
  );
}
