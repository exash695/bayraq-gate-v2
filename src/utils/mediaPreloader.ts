/**
 * Utility to asynchronously preload key Berq mascot media assets (videos & PNGs)
 * into browser memory/cache without blocking user interaction or bandwidth
 * on weak internet connections.
 */

import { preloadSchoolAssets, preloadVideoBlob } from './imageCacher';

const PRELOADED_ASSETS = new Set<string>();

export const CRITICAL_MASCOT_VIDEOS = [
  '/mascot/pose_sixty_seconds_challenger.mp4',
  '/mascot/sliced_bairaq_sheet5_greeting_hello.mp4',
  '/mascot/sliced_bairaq_sheet5_pose_academic_scholar.mp4',
  '/mascot/sliced_bairaq_sheet5_pose_broadcaster.mp4',
  '/mascot/sliced_bairaq_sheet5_pose_idea_genius.mp4',
];

export const CRITICAL_MASCOT_IMAGES = [
  '/mascot/welcome.png',
  '/mascot/welcome.jpg',
  '/mascot/study.jpg',
  '/mascot/connect.jpg',
  '/mascot/launch.jpg',
  '/mascot/transit.jpg',
  '/mascot/achieve.jpg',
];

const SECONDARY_VIDEOS: string[] = [];

/**
 * Checks if the user is on a slow/metered network or constrained mobile/tablet device
 * Works cross-platform: Chromium (Android/Desktop) + Apple iOS/iPadOS/macOS Safari + Firefox
 */
function isConstrainedDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as any;
  if (nav.connection) {
    if (nav.connection.saveData === true) return true;
    const type = nav.connection.effectiveType;
    if (type === 'slow-2g' || type === '2g' || type === '3g') return true;
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) {
    return true;
  }
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) {
    return true;
  }
  if (typeof window !== 'undefined') {
    try {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
        return true;
      }
    } catch {}
    // iPhone / iPad Safari lack NetworkInformation API and have tight WebKit jetSam memory caps
    const ua = nav.userAgent || '';
    const isAppleTouch = /iPad|iPhone|iPod/.test(ua) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    if (isAppleTouch) {
      return true;
    }
  }
  return false;
}

/**
 * Preloads a single media URL silently into browser cache
 */
export function preloadSingleAsset(url: string) {
  if (!url || PRELOADED_ASSETS.has(url) || typeof window === 'undefined') return;
  
  PRELOADED_ASSETS.add(url);

  if (url.endsWith('.mp4') || url.endsWith('.webm')) {
    if (!isConstrainedDevice()) {
      preloadVideoBlob(url);
    }
  } else {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}

/**
 * Preloads assets smartly without blocking startup or wasting bandwidth on mobile/tablet/slow devices.
 */
export function preloadAllMascotAssets() {
  if (typeof window === 'undefined') return;
  if (isConstrainedDevice()) return;

  const runBackgroundPreload = () => {
    if (isConstrainedDevice()) return;

    CRITICAL_MASCOT_IMAGES.forEach((imgUrl) => {
      if (!PRELOADED_ASSETS.has(imgUrl)) {
        PRELOADED_ASSETS.add(imgUrl);
        const img = new Image();
        img.decoding = 'async';
        img.src = imgUrl;
      }
    });

    preloadSchoolAssets();
  };

  if ('requestIdleCallback' in window) {
    setTimeout(() => {
      (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(runBackgroundPreload);
    }, 6000);
  } else {
    setTimeout(runBackgroundPreload, 7000);
  }
}
