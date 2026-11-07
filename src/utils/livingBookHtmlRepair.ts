import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  SCIENTIFIC_ASSET_CATALOG,
  matchScientificAsset,
  selectSmartVisualAssetForLesson,
  resolveVisualIdentityForLesson,
  extractCleanEducationalText
} from './livingBookScientificEngine';

if (typeof window !== 'undefined') {
  (window as any).__BAYRAQ_THREE__ = THREE;
  (window as any).__BAYRAQ_GLTF_LOADER__ = GLTFLoader;
}

/**
 * Bayraq Gate — World-Class Living Book HTML5 Runtime & Adaptive Visual Studio (Phase 2, 5 & 6)
 * -----------------------------------------------------------------------------------------------
 * Implements:
 * - Phase 2 Adaptive 65%/35% Spatial Architecture & 3-Group Control Organization
 * - Phase 5 High-Fidelity Real Three.js WebGL PBR Multi-Part 3D Models, GLB/glTF Loader,
 *   Cross-Section Clipping Planes, Layer Filtering, Animation Play/Pause/Speed, Raycast Part Picking,
 *   and Interactive 2D SVG Vector Studio (Zoom, Pan, Layer/Label Toggles)
 * - Phase 6 Unified Visual Identity System for Assets (BairaqVisualIdentityProfile) governing
 *   Lighting, Palette, Materials, Realism, Stroke Widths, Label Style, Backgrounds, Shadows, and Proportions.
 */
// Phase 10: High-Performance LRU Cache for Enhanced Lesson HTML
const htmlRepairCache = new Map<string, string>();
const MAX_HTML_CACHE_ENTRIES = 24;

export function clearHtmlRepairCacheForLesson(lessonTitle?: string): void {
  if (!lessonTitle) {
    htmlRepairCache.clear();
    return;
  }
  const clean = lessonTitle.trim();
  for (const key of Array.from(htmlRepairCache.keys())) {
    if (key.startsWith(`${clean}::`)) {
      htmlRepairCache.delete(key);
    }
  }
}

export function repairAndEnhanceBookHtml(
  rawHtml: string,
  fallbackTitle = 'الكتاب الحي التفاعلي',
  fallbackSubject = ''
): string {
  if (!rawHtml || typeof rawHtml !== 'string' || rawHtml.trim().length < 50) {
    return rawHtml;
  }

  const cacheKey = `${fallbackTitle.trim()}::${fallbackSubject.trim()}::${rawHtml.length}::${rawHtml.slice(0, 120)}::${rawHtml.slice(-120)}`;
  const cached = htmlRepairCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let html = rawHtml.trim();

  // Phase 10 Security Sanitization: Neutralize dangerous URIs, inline error handlers, or parent DOM/cookie access
  html = html
    .replace(/javascript\s*:/gi, 'blocked-uri:')
    .replace(/vbscript\s*:/gi, 'blocked-uri:')
    .replace(/\bon(error|load|mouseover|focus)\s*=\s*["'][^"']*["']/gi, '')
    .replace(/window\.parent\.document/g, 'null')
    .replace(/top\.location/g, 'null')
    .replace(/document\.cookie/g, '""');

  // 1. Repair any truncated <script> block at the end
  const lastScriptOpen = html.lastIndexOf('<script');
  const lastScriptClose = html.lastIndexOf('</script>');

  if (lastScriptOpen !== -1 && (lastScriptClose === -1 || lastScriptClose < lastScriptOpen)) {
    html = html.slice(0, lastScriptOpen).trim();
  }

  const lastOpenBracket = html.lastIndexOf('<');
  const lastCloseBracket = html.lastIndexOf('>');
  if (lastOpenBracket > lastCloseBracket) {
    html = html.slice(0, lastOpenBracket).trim();
  }

  if (!/<\s*\/\s*body\s*>/i.test(html)) {
    html += '\n</body>';
  }
  if (!/<\s*\/\s*html\s*>/i.test(html)) {
    html += '\n</html>';
  }

  // Strip any previous version of our injected style/runtime patch
  html = html.replace(/<!-- Bayraq Living Book Single-Line Layout[\s\S]*?<\/script>\s*/gi, '');
  html = html.replace(/<style id="bayraq-book-style-patch">[\s\S]*?<\/style>\s*/gi, '');
  html = html.replace(/<script id="bayraq-book-runtime-patch">[\s\S]*?<\/script>\s*/gi, '');

  const safeTitle = (fallbackTitle || 'الكتاب_الحي').replace(/["<>]/g, '').trim();
  const explicitAssetMatch = html.match(/data-asset-id="([^"]+)"/);
  const explicitAssetId =
    explicitAssetMatch && explicitAssetMatch[1] !== 'custom_svg_synthesized'
      ? explicitAssetMatch[1]
      : undefined;
  const cleanHtmlText = extractCleanEducationalText(html).slice(0, 4000);
  const smartSelection = selectSmartVisualAssetForLesson(
    fallbackSubject,
    safeTitle,
    cleanHtmlText,
    explicitAssetId
  );
  const matchedAsset = matchScientificAsset(
    fallbackSubject,
    safeTitle,
    cleanHtmlText,
    explicitAssetId
  );
  const rawVisualIdentity =
    smartSelection.visualIdentityProfile ||
    resolveVisualIdentityForLesson(fallbackSubject, safeTitle, cleanHtmlText);

  const visualIdentity = {
    ...rawVisualIdentity,
    id: rawVisualIdentity?.profileId || 'phys_engineering_lab',
    nameAr: rawVisualIdentity?.profileNameAr || 'الهوية البصرية العلمية الموحدة',
    palette: {
      primaryAccent: rawVisualIdentity?.colors?.primaryHex || '#0284c7',
      secondaryAccent: rawVisualIdentity?.colors?.secondaryHex || '#10b981',
      highlightColor: rawVisualIdentity?.colors?.highlightHex || '#38bdf8',
      emissiveSelectHex: rawVisualIdentity?.colors?.primaryHex || '#0284c7'
    },
    lighting: {
      ...rawVisualIdentity?.lighting,
      presetNameAr: rawVisualIdentity?.lighting?.styleNameAr || 'إضاءة استوديو علمية ثلاثية النقاط',
      keyLightColor: rawVisualIdentity?.lighting?.keyLightHex || '#ffffff',
      keyLightIntensity: rawVisualIdentity?.lighting?.keyLightIntensity ?? 2.3,
      keyLightPos: rawVisualIdentity?.lighting?.keyLightPosition || [5, 8, 6],
      fillLightSkyColor: rawVisualIdentity?.lighting?.fillLightHex || '#bae6fd',
      fillLightGroundColor: rawVisualIdentity?.lighting?.hemiGroundHex || '#0f172a',
      fillLightIntensity: rawVisualIdentity?.lighting?.fillLightIntensity ?? 0.9,
      rimLightColor: rawVisualIdentity?.lighting?.rimLightHex || '#38bdf8',
      rimLightIntensity: rawVisualIdentity?.lighting?.rimLightIntensity ?? 1.3,
      rimLightPos: rawVisualIdentity?.lighting?.rimLightPosition || [-6, 4, -5],
      exposure: rawVisualIdentity?.lighting?.toneMappingExposure ?? 1.12
    },
    materials: {
      ...rawVisualIdentity?.materials,
      familyAr: rawVisualIdentity?.materials?.materialStyleAr || 'خامات فيزيائية واقعية متعدّدة الطبقات (PBR)',
      outerShellRoughness: rawVisualIdentity?.materials?.roughness ?? 0.24,
      outerShellMetalness: rawVisualIdentity?.materials?.metalness ?? 0.08,
      outerShellTransmission: rawVisualIdentity?.materials?.transmission ?? 0.58,
      innerCoreRoughness: rawVisualIdentity?.materials?.roughness ?? 0.35,
      innerCoreMetalness: rawVisualIdentity?.materials?.metalness ?? 0.22,
      clearcoat: rawVisualIdentity?.materials?.clearcoat ?? 0.45,
      clearcoatRoughness: rawVisualIdentity?.materials?.clearcoatRoughness ?? 0.2
    },
    strokes: {
      ...rawVisualIdentity?.strokes,
      svgPrimaryWidth: rawVisualIdentity?.strokes?.primaryStrokePx ?? 2.0,
      cornerRadiusPx: rawVisualIdentity?.strokes?.cornerRadiusPx ?? 12
    },
    labels: {
      ...rawVisualIdentity?.labels,
      badgeBgCss: rawVisualIdentity?.labels?.badgeBgRgba || 'rgba(15, 23, 42, 0.92)',
      badgeBorderCss: rawVisualIdentity?.labels?.badgeBorderRgba || 'rgba(56, 189, 248, 0.45)',
      badgeTextHex: rawVisualIdentity?.labels?.badgeTextHex || '#f8fafc'
    },
    backgrounds: {
      ...rawVisualIdentity?.backgrounds,
      stageGradientCss:
        rawVisualIdentity?.backgrounds?.stageGradientCss ||
        'radial-gradient(circle at 50% 35%, #1e293b 0%, #0f172a 85%)',
      floorColorHex: rawVisualIdentity?.backgrounds?.stageBottomHex || '#0f172a'
    },
    shadows: {
      ...rawVisualIdentity?.shadows,
      contactShadowOpacity: rawVisualIdentity?.shadows?.contactShadowOpacity ?? 0.45
    },
    proportions: {
      ...rawVisualIdentity?.proportions,
      modelBaseScale: rawVisualIdentity?.proportions?.heroModelScale ?? 1.0,
      explodeMaxDistance: 1.35,
      cameraFov: 44
    }
  };

  const serializedCatalog = JSON.stringify(SCIENTIFIC_ASSET_CATALOG).replace(/</g, '\\u003c');
  const serializedSmartSelection = JSON.stringify({
    matchStatus: smartSelection.matchStatus,
    verificationOrigin: smartSelection.verificationOrigin,
    verificationBadgeLabelAr: smartSelection.verificationBadgeLabelAr,
    verificationBadgeDetailAr: smartSelection.verificationBadgeDetailAr,
    synthesizedCustomVisual: smartSelection.synthesizedCustomVisual
  }).replace(/</g, '\\u003c');
  const serializedVisualIdentity = JSON.stringify(visualIdentity).replace(/</g, '\\u003c');
  const serializedProvenance = JSON.stringify({
    assetId: smartSelection.selectedAsset?.id || matchedAsset.id,
    nameAr: smartSelection.selectedAsset?.nameAr || matchedAsset.titleAr,
    nameEn: smartSelection.selectedAsset?.nameEn || matchedAsset.titleEn,
    sourceId: smartSelection.selectedAsset?.sourceId || 'bairaq_internal_studio',
    originalSourceUrl: smartSelection.selectedAsset?.originalSourceUrl || '',
    licenseType: smartSelection.selectedAsset?.licenseType || 'Bairaq-Internal-Open',
    authorOrOrganization:
      smartSelection.selectedAsset?.author?.organization ||
      smartSelection.selectedAsset?.author?.name ||
      'فريق المحتوى العلمي — بوابة بيرق',
    creditTextAr:
      smartSelection.selectedAsset?.attributionRequirement?.creditTextAr ||
      `${matchedAsset.titleAr} — إنتاج استوديو بيرق العلمي`,
    verifiedOrigin: smartSelection.verificationOrigin
  }).replace(/</g, '\\u003c');

  const injectedPatch = `
<!-- Bayraq Living Book Single-Line Layout & World-Class 3D Scientific Engine -->
<script id="byq-asset-provenance-meta" type="application/json">${serializedProvenance}</script>
<style id="bayraq-book-style-patch">

  :root {
    --byq-bg: #f8fafc;
    --byq-bg-subtle: #f1f5f9;
    --byq-surface: #ffffff;
    --byq-surface-elevated: #ffffff;
    --byq-stage-bg: ${visualIdentity.backgrounds.stageGradientCss};
    --byq-ink: #0f172a;
    --byq-ink-secondary: #334155;
    --byq-muted: #64748b;
    --byq-border: rgba(15, 23, 42, 0.08);
    --byq-border-strong: rgba(15, 23, 42, 0.14);
    --byq-accent: ${visualIdentity.palette.primaryAccent};
    --byq-accent-soft: rgba(2, 132, 199, 0.08);
    --byq-emerald: #059669;
    --byq-emerald-soft: rgba(5, 150, 105, 0.08);
    --byq-amber: #d97706;
    --byq-rose: #e11d48;
    --byq-header-bg: rgba(255, 255, 255, 0.94);
    --byq-font-scale: 1;
    --byq-stroke-primary: ${visualIdentity.strokes.svgPrimaryWidth}px;
    --byq-corner-radius: ${visualIdentity.strokes.cornerRadiusPx}px;
    /* Override legacy book variables for calm harmony */
    --paper: #ffffff;
    --paper2: #f8fafc;
    --ink: #0f172a;
    --muted: #475569;
    --line: rgba(15, 23, 42, 0.1);
    --table1: #f8fafc;
    --table2: #f1f5f9;
    --leather: #e2e8f0;
    --leather2: #cbd5e1;
  }

  html[data-theme="sepia"], body[data-theme="sepia"] {
    --byq-bg: #f9f5eb;
    --byq-bg-subtle: #f2ead8;
    --byq-surface: #fdfbf7;
    --byq-surface-elevated: #ffffff;
    --byq-ink: #292018;
    --byq-ink-secondary: #4a3b2c;
    --byq-muted: #786552;
    --byq-border: rgba(67, 48, 28, 0.1);
    --byq-border-strong: rgba(67, 48, 28, 0.18);
    --byq-header-bg: rgba(253, 251, 247, 0.94);
    --paper: #fdfbf7;
    --paper2: #f4eee1;
    --ink: #292018;
    --muted: #6e5a44;
    --line: rgba(67, 48, 28, 0.12);
  }

  html[data-theme="dark"], body[data-theme="dark"] {
    --byq-bg: #0b1120;
    --byq-bg-subtle: #111827;
    --byq-surface: #131c2e;
    --byq-surface-elevated: #1e293b;
    --byq-stage-bg: radial-gradient(circle at 50% 35%, #172542 0%, #090f1d 88%);
    --byq-ink: #f8fafc;
    --byq-ink-secondary: #cbd5e1;
    --byq-muted: #94a3b8;
    --byq-border: rgba(255, 255, 255, 0.08);
    --byq-border-strong: rgba(255, 255, 255, 0.15);
    --byq-accent: #38bdf8;
    --byq-accent-soft: rgba(56, 189, 248, 0.12);
    --byq-emerald: #34d399;
    --byq-emerald-soft: rgba(52, 211, 153, 0.12);
    --byq-header-bg: rgba(11, 17, 32, 0.92);
    --paper: #131c2e;
    --paper2: #1e293b;
    --ink: #f8fafc;
    --muted: #94a3b8;
    --line: rgba(255, 255, 255, 0.1);
    --table1: #0b1120;
    --table2: #090d16;
  }

  html[data-font-size="sm"] { --byq-font-scale: 0.92; }
  html[data-font-size="md"] { --byq-font-scale: 1; }
  html[data-font-size="lg"] { --byq-font-scale: 1.12; }

  * {
    box-sizing: border-box;
    -webkit-tap-highlight-color: transparent;
  }

  html, body {
    margin: 0 !important;
    padding: 0 !important;
    width: 100% !important;
    height: 100% !important;
    background: var(--byq-bg) !important;
    color: var(--byq-ink) !important;
    font-family: 'IBM Plex Sans Arabic', 'Tajawal', system-ui, -apple-system, sans-serif !important;
    font-size: calc(16px * var(--byq-font-scale)) !important;
    line-height: 1.65 !important;
    overflow: hidden !important;
    transition: background-color 0.25s ease, color 0.25s ease;
  }

  /* Hide legacy floating score badge, redundant inline voice bars & duplicate LLM modals */
  .score-badge, #scoreBadge, .byq-voice-bar, .toc-panel, .settings-panel, .modal-overlay, #tocPanel, #settingsPanel, #overlayBg, #btn3dRotate, #btn3dReset, #btn3dSpin, #btn3dZoomIn, #btn3dZoomOut {
    display: none !important;
  }

  /* ============================================================================
   * GROUP 1: TOP BAR (.top)
   * Contains ONLY: Back, Lesson Name, Page Index (TOC), Audio, Settings, Fullscreen
   * ============================================================================ */
  .top {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    height: 54px !important;
    min-height: 54px !important;
    max-height: 54px !important;
    padding: 0 16px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 12px !important;
    background: var(--byq-header-bg) !important;
    backdrop-filter: blur(12px) !important;
    border-bottom: 1px solid var(--byq-border) !important;
    color: var(--byq-ink) !important;
    z-index: 120 !important;
  }

  .byq-top-right, .byq-top-left {
    display: flex !important;
    align-items: center !important;
    gap: 6px !important;
    flex-shrink: 0 !important;
  }

  .top-title {
    flex: 1 1 auto !important;
    min-width: 0 !important;
    margin: 0 !important;
    padding: 0 8px !important;
    font-size: 0.96rem !important;
    font-weight: 700 !important;
    color: var(--byq-ink) !important;
    text-align: center !important;
    white-space: nowrap !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    letter-spacing: -0.01em !important;
  }

  .byq-icon-btn {
    height: 36px !important;
    min-width: 36px !important;
    padding: 0 10px !important;
    border-radius: 10px !important;
    border: 1px solid var(--byq-border) !important;
    background: var(--byq-surface) !important;
    color: var(--byq-ink-secondary) !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 6px !important;
    font-size: 0.78rem !important;
    font-weight: 600 !important;
    cursor: pointer !important;
    transition: all 0.18s ease !important;
    user-select: none !important;
  }

  .byq-icon-btn:hover {
    border-color: var(--byq-border-strong) !important;
    background: var(--byq-bg-subtle) !important;
    color: var(--byq-ink) !important;
  }

  .byq-icon-btn.active {
    background: var(--byq-accent-soft) !important;
    color: var(--byq-accent) !important;
    border-color: var(--byq-accent) !important;
  }

  .byq-icon-btn svg {
    width: 17px !important;
    height: 17px !important;
    stroke-width: 2 !important;
    flex-shrink: 0 !important;
  }

  /* Settings & TOC Popovers */
  .byq-popover {
    position: fixed;
    top: 62px;
    left: 16px;
    width: 290px;
    max-width: calc(100vw - 32px);
    background: var(--byq-surface-elevated);
    border: 1px solid var(--byq-border-strong);
    border-radius: 16px;
    box-shadow: 0 20px 45px rgba(15, 23, 42, 0.18);
    padding: 14px;
    z-index: 150;
    display: none;
    color: var(--byq-ink);
  }
  .byq-popover.open {
    display: block;
    animation: byqFadeSlide 0.18s ease-out;
  }
  .byq-toc-drawer {
    position: fixed;
    top: 62px;
    right: 16px;
    left: auto;
    width: 330px;
    max-height: calc(100vh - 130px);
    overflow-y: auto;
    background: var(--byq-surface-elevated);
    border: 1px solid var(--byq-border-strong);
    border-radius: 16px;
    box-shadow: 0 20px 45px rgba(15, 23, 42, 0.18);
    padding: 14px;
    z-index: 150;
    display: none;
    color: var(--byq-ink);
  }
  .byq-toc-drawer.open {
    display: block;
    animation: byqFadeSlide 0.18s ease-out;
  }
  .byq-toc-item {
    width: 100%;
    text-align: right;
    padding: 9px 12px;
    border-radius: 10px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--byq-ink-secondary);
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
    margin-bottom: 4px;
  }
  .byq-toc-item:hover {
    background: var(--byq-bg-subtle);
    color: var(--byq-ink);
  }
  .byq-toc-item.active {
    background: var(--byq-accent-soft);
    color: var(--byq-accent);
    border-color: var(--byq-border);
    font-weight: 700;
  }
  .byq-toc-num {
    width: 24px;
    height: 24px;
    border-radius: 7px;
    background: var(--byq-bg-subtle);
    color: var(--byq-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.75rem;
    font-weight: 700;
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
  }
  .byq-toc-item.active .byq-toc-num {
    background: var(--byq-accent);
    color: #ffffff;
  }

  .byq-setting-group {
    padding: 8px 0;
    border-bottom: 1px solid var(--byq-border);
  }
  .byq-setting-group:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  .byq-setting-label {
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--byq-muted);
    margin-bottom: 6px;
    display: block;
  }
  .byq-segmented {
    display: flex;
    gap: 4px;
    background: var(--byq-bg-subtle);
    padding: 3px;
    border-radius: 10px;
  }
  .byq-seg-btn {
    flex: 1;
    padding: 6px 8px;
    border-radius: 7px;
    border: none;
    background: transparent;
    color: var(--byq-ink-secondary);
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
  }
  .byq-seg-btn.active {
    background: var(--byq-surface);
    color: var(--byq-ink);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    font-weight: 700;
  }

  /* ============================================================================
   * MAIN LEARNING WORKSPACE & ADAPTIVE PAGE LAYOUTS
   * ============================================================================ */
  .book-wrap, .stage, .pages-wrap, main.main {
    position: fixed !important;
    top: 54px !important;
    bottom: 58px !important;
    left: 0 !important;
    right: 0 !important;
    width: 100% !important;
    height: calc(100vh - 112px) !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    background: var(--byq-bg) !important;
    padding: 0 !important;
    display: block !important;
  }

  .book-frame {
    max-width: 100% !important;
    background: transparent !important;
    padding: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }

  .page, .page-sheet {
    display: none !important;
    position: relative !important;
    inset: auto !important;
    width: 100% !important;
    max-width: 1380px !important;
    margin: 0 auto !important;
    padding: 20px 24px 36px !important;
    background: transparent !important;
    box-shadow: none !important;
    border: none !important;
    opacity: 1 !important;
    pointer-events: auto !important;
    transform: none !important;
    overflow: visible !important;
  }

  .page.active, .page-sheet.active {
    display: block !important;
    opacity: 1 !important;
    pointer-events: auto !important;
    transform: none !important;
    animation: byqFadeSlide 0.25s ease-out;
  }

  /* Guarantee mount points are never constrained or darkened by LLM CSS */
  #byq-3d-mount-point,
  #byq-comparison-mount-point,
  #byq-lab-mount-point,
  #byq-assessment-mount-point,
  #byq-diagnostic-mount-point {
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    aspect-ratio: auto !important;
    background: transparent !important;
    border: none !important;
    border-radius: 0 !important;
    overflow: visible !important;
    padding: 0 !important;
    margin: 0 0 16px 0 !important;
    display: block !important;
  }

  @keyframes byqFadeSlide {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }

  /* Adaptive 65% Visual Stage / 35% Contextual Explanation Split on Desktop */
  .byq-adaptive-split {
    display: grid;
    grid-template-columns: 1fr;
    gap: 20px;
    align-items: start;
    width: 100%;
  }

  @media (min-width: 960px) {
    .byq-adaptive-split {
      grid-template-columns: minmax(0, 65%) minmax(0, 35%);
      gap: 28px;
    }
    .byq-adaptive-split.byq-lab-ratio {
      grid-template-columns: minmax(0, 62%) minmax(0, 38%);
    }
  }

  .byq-visual-column {
    width: 100%;
    min-width: 0;
  }

  .byq-context-column {
    width: 100%;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  /* Editorial Hierarchy — Unboxed & Calm */
  .byq-kicker {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--byq-accent);
    margin-bottom: 4px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .byq-page-title, .byq-section-head h2, .page h1, .page h2 {
    font-size: clamp(1.25rem, 2.2vw, 1.65rem) !important;
    font-weight: 800 !important;
    color: var(--byq-ink) !important;
    margin: 0 0 8px 0 !important;
    line-height: 1.35 !important;
    letter-spacing: -0.01em !important;
  }

  .byq-lead-text, .byq-section-head p, .explain {
    font-size: 0.95rem !important;
    color: var(--byq-ink-secondary) !important;
    line-height: 1.7 !important;
    margin: 0 0 14px 0 !important;
    font-weight: 400 !important;
  }

  /* Remove heavy boxes from legacy cards */
  .byq-hero-card, .card {
    background: var(--byq-surface) !important;
    border: 1px solid var(--byq-border) !important;
    border-radius: 18px !important;
    padding: 24px !important;
    box-shadow: 0 4px 20px rgba(15, 23, 42, 0.03) !important;
    margin-bottom: 16px !important;
  }

  .byq-badge-row {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.78rem;
    color: var(--byq-muted);
    margin-bottom: 8px;
  }
  .byq-badge-primary, .byq-badge-secondary, .chip {
    background: transparent !important;
    border: none !important;
    padding: 0 !important;
    color: var(--byq-muted) !important;
    font-weight: 600 !important;
    font-size: 0.78rem !important;
  }
  .byq-badge-primary {
    color: var(--byq-accent) !important;
    font-weight: 700 !important;
  }

  /* ============================================================================
   * GROUP 2: VIEWPORT STAGE & AUTO-HIDING INTERACTION TOOLS
   * ============================================================================ */
  .byq-3d-studio-card {
    background: transparent;
    border: none;
    padding: 0;
    margin: 0;
    box-shadow: none;
  }

  .byq-canvas-stage {
    position: relative;
    width: 100%;
    height: clamp(360px, 62vh, 560px);
    border-radius: 20px;
    background: var(--byq-stage-bg);
    overflow: hidden;
    border: 1px solid var(--byq-border-strong);
    box-shadow: 0 16px 36px rgba(15, 23, 42, 0.12);
    touch-action: none;
    overscroll-behavior: contain;
    -webkit-user-select: none;
    user-select: none;
  }

  .byq-canvas-stage.scroll-unlocked,
  .byq-canvas-stage.scroll-unlocked .byq-webgl-canvas {
    touch-action: pan-y !important;
  }

  /* Phase 7: Dedicated 3D Stage Fullscreen (Android Native + iOS Safari/WebView Fixed Viewport Fallback) */
  .byq-canvas-stage.byq-stage-pseudo-fullscreen,
  .byq-canvas-stage:fullscreen,
  .byq-canvas-stage:-webkit-full-screen {
    position: fixed !important;
    inset: 0 !important;
    width: 100vw !important;
    height: 100dvh !important;
    max-height: 100dvh !important;
    border-radius: 0 !important;
    z-index: 99999 !important;
    border: none !important;
  }

  /* Phase 7: Clear Loading Indicator Overlay */
  .byq-3d-loading-overlay {
    position: absolute;
    inset: 0;
    z-index: 18;
    background: rgba(9, 15, 29, 0.86);
    backdrop-filter: blur(8px);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 20px;
    color: #f8fafc;
    text-align: center;
    transition: opacity 0.28s ease;
  }
  .byq-3d-loading-overlay.hidden {
    opacity: 0;
    pointer-events: none;
  }
  .byq-3d-spinner {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 3px solid rgba(56, 189, 248, 0.22);
    border-top-color: #38bdf8;
    animation: byqSpin3d 0.8s linear infinite;
  }
  @keyframes byqSpin3d {
    to { transform: rotate(360deg); }
  }
  .byq-3d-load-bar {
    width: 180px;
    height: 5px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    overflow: hidden;
  }
  .byq-3d-load-fill {
    height: 100%;
    width: 25%;
    background: linear-gradient(90deg, #0284c7, #38bdf8, #10b981);
    border-radius: 999px;
    transition: width 0.25s ease;
  }

  /* Phase 7: Alternative On-Screen Control Pad (D-Pad + Zoom for Mobile & Accessibility) */
  .byq-mobile-dpad {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    background: rgba(15, 23, 42, 0.92);
    padding: 4px 6px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    pointer-events: auto;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
    direction: ltr;
  }
  .byq-dpad-btn {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.06);
    color: #f8fafc;
    font-size: 0.78rem;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    user-select: none;
    touch-action: manipulation;
    transition: background-color 0.15s, transform 0.1s;
  }
  .byq-dpad-btn:active {
    background: var(--byq-accent);
    transform: scale(0.92);
  }

  /* Phase 7: Interactive 2D Fallback Container when WebGL / GLB Fails */
  .byq-3d-fallback-view {
    position: absolute;
    inset: 0;
    z-index: 6;
    display: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 56px 16px 52px;
    background: var(--byq-stage-bg);
    color: #f8fafc;
  }
  .byq-3d-fallback-view.active {
    display: flex;
  }

  .byq-3d-studio-card.focus-fullscreen {
    position: fixed !important;
    inset: 54px 0 58px 0 !important;
    z-index: 110 !important;
    background: var(--byq-bg) !important;
    padding: 16px !important;
    display: flex !important;
    flex-direction: column !important;
  }
  .byq-3d-studio-card.focus-fullscreen .byq-canvas-stage {
    flex: 1 1 auto;
    height: auto;
  }

  /* Sub-model Selector (Clean Segmented Bar above Canvas when applicable) */
  .byq-submodel-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    padding: 0 0 10px 0;
  }
  .byq-submodel-btn {
    padding: 6px 12px;
    border-radius: 9px;
    font-size: 0.78rem;
    font-weight: 600;
    background: var(--byq-surface);
    color: var(--byq-ink-secondary);
    border: 1px solid var(--byq-border);
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.18s;
  }
  .byq-submodel-btn.active {
    background: var(--byq-accent);
    color: #ffffff;
    border-color: var(--byq-accent);
    font-weight: 700;
  }

  /* Auto-Hiding Viewport Controls Dock */
  .byq-viewport-hud {
    position: absolute;
    inset: 12px;
    pointer-events: none;
    z-index: 8;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    transition: opacity 0.35s ease, transform 0.35s ease;
  }
  .byq-canvas-stage.hud-idle .byq-viewport-hud {
    opacity: 0.12;
  }
  .byq-canvas-stage:hover .byq-viewport-hud,
  .byq-canvas-stage.hud-active .byq-viewport-hud {
    opacity: 1;
  }

  .byq-hud-top-row, .byq-hud-bottom-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .byq-tool-dock {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
    background: rgba(15, 23, 42, 0.92);
    padding: 5px 7px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    pointer-events: auto;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
  }

  .byq-tool-btn {
    height: 32px;
    padding: 0 9px;
    border-radius: 8px;
    font-size: 0.73rem;
    font-weight: 600;
    background: transparent;
    color: #e2e8f0;
    border: 1px solid transparent;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    white-space: nowrap;
  }
  .byq-tool-btn:hover {
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff;
  }
  .byq-tool-btn.active {
    background: var(--byq-accent);
    color: #ffffff;
    border-color: rgba(255, 255, 255, 0.45);
    font-weight: 700;
  }

  /* Layer Popover inside Viewport */
  .byq-layers-Strip {
    display: none;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    background: rgba(15, 23, 42, 0.94);
    padding: 6px 10px;
    border-radius: 11px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    pointer-events: auto;
    color: #e2e8f0;
    font-size: 0.74rem;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
  }
  .byq-layers-Strip.open {
    display: inline-flex;
  }

  .byq-ar-video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: none;
    z-index: 1;
  }
  .byq-ar-video.active {
    display: block;
  }

  .byq-webgl-canvas {
    position: relative;
    width: 100%;
    height: 100%;
    display: block;
    z-index: 2;
    cursor: grab;
  }
  .byq-webgl-canvas:active {
    cursor: grabbing;
  }

  .byq-floating-labels {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 4;
    overflow: hidden;
  }
  .byq-pin-label {
    position: absolute;
    transform: translate(-50%, -50%);
    pointer-events: auto;
    background: ${visualIdentity.labels.badgeBgCss};
    color: ${visualIdentity.labels.badgeTextHex};
    border: 1px solid ${visualIdentity.labels.badgeBorderCss};
    padding: 4px 10px;
    border-radius: ${visualIdentity.strokes.cornerRadiusPx}px;
    font-size: 0.72rem;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
    transition: background-color 0.15s ease, transform 0.15s ease;
  }
  .byq-pin-label.selected {
    background: var(--byq-accent);
    color: #ffffff;
    border-color: #ffffff;
    font-weight: 700;
    z-index: 10;
    transform: translate(-50%, -50%) scale(1.06);
  }
  .byq-pin-label.undiscovered {
    background: rgba(217, 119, 6, 0.92);
    color: #ffffff;
    border-color: #fde68a;
  }

  /* Contextual Information Panel (Right/Bottom 35% Column) */
  .byq-part-inspector {
    background: var(--byq-surface);
    border: 1px solid var(--byq-border);
    border-radius: 16px;
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    box-shadow: 0 4px 18px rgba(15, 23, 42, 0.04);
  }
  .byq-part-inspector.hidden-info {
    display: none;
  }
  .byq-part-inspector-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--byq-border);
  }
  .byq-part-title {
    font-size: 1rem;
    font-weight: 800;
    color: var(--byq-ink);
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .byq-part-en {
    font-size: 0.76rem;
    color: var(--byq-muted);
    font-weight: 500;
  }
  .byq-part-desc {
    font-size: 0.88rem;
    color: var(--byq-ink-secondary);
    line-height: 1.65;
    margin: 0;
  }
  .byq-part-func {
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--byq-emerald);
    background: var(--byq-emerald-soft);
    padding: 10px 12px;
    border-radius: 10px;
    line-height: 1.55;
  }

  /* Quick Parts List inside Context Column */
  .byq-parts-index {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .byq-part-row-btn {
    width: 100%;
    text-align: right;
    padding: 9px 12px;
    border-radius: 10px;
    background: var(--byq-surface);
    border: 1px solid var(--byq-border);
    color: var(--byq-ink-secondary);
    font-size: 0.82rem;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .byq-part-row-btn:hover {
    background: var(--byq-bg-subtle);
    color: var(--byq-ink);
  }
  .byq-part-row-btn.active {
    border-color: var(--byq-accent);
    background: var(--byq-accent-soft);
    color: var(--byq-accent);
    font-weight: 700;
  }

  /* Multi-Level Depth Switcher */
  .byq-depth-bar {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px;
    margin: 14px 0;
    padding: 4px;
    background: var(--byq-bg-subtle);
    border-radius: 12px;
    border: 1px solid var(--byq-border);
  }
  .byq-depth-btn {
    padding: 7px 14px;
    border-radius: 9px;
    font-size: 0.82rem;
    font-weight: 600;
    background: transparent;
    color: var(--byq-ink-secondary);
    border: none;
    cursor: pointer;
    transition: all 0.18s;
  }
  .byq-depth-btn.active {
    background: var(--byq-surface);
    color: var(--byq-accent);
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
    font-weight: 700;
  }
  .byq-depth-item {
    display: none;
    padding: 18px 0 4px;
    line-height: 1.75;
    color: var(--byq-ink-secondary);
  }
  .byq-depth-item.active {
    display: block;
  }
  .byq-terms-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 12px;
    margin-top: 14px;
  }
  .byq-term-card {
    padding: 14px;
    border-radius: 12px;
    background: var(--byq-bg-subtle);
    border: 1px solid var(--byq-border);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  /* Interactive Comparison Table */
  .byq-comp-card {
    background: var(--byq-surface);
    color: var(--byq-ink);
    border-radius: 18px;
    padding: 20px;
    border: 1px solid var(--byq-border);
    box-shadow: 0 4px 20px rgba(15, 23, 42, 0.03);
    margin: 12px 0;
  }
  .byq-comp-filter {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .byq-comp-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.88rem;
    margin-top: 12px;
  }
  .byq-comp-table th, .byq-comp-table td {
    padding: 12px 14px;
    border-bottom: 1px solid var(--byq-border);
    text-align: right;
    line-height: 1.6;
  }
  .byq-comp-table th {
    background: var(--byq-bg-subtle);
    color: var(--byq-ink);
    font-weight: 700;
  }
  .byq-comp-row-sim {
    background: var(--byq-emerald-soft);
  }

  /* Virtual Simulation Lab & Live Graph */
  .byq-lab-card {
    background: transparent;
    padding: 0;
    margin: 0;
    border: none;
  }
  .byq-lab-canvas-wrap {
    background: var(--byq-stage-bg);
    border-radius: 20px;
    border: 1px solid var(--byq-border-strong);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    box-shadow: 0 12px 30px rgba(15, 23, 42, 0.1);
  }
  .byq-lab-Readouts {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .byq-readout-pill {
    flex: 1 1 130px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 12px;
    padding: 10px 12px;
    font-size: 0.76rem;
    color: #cbd5e1;
  }
  .byq-readout-pill strong {
    display: block;
    font-size: 1rem;
    color: #38bdf8;
    direction: ltr;
    text-align: right;
    margin-top: 2px;
    font-variant-numeric: tabular-nums;
  }

  /* ============================================================================
   * GROUP 3: BOTTOM NAVIGATION BAR (.nav)
   * Contains ONLY: Previous Page, Page Number + Progress Indicator + TOC Jump, Next Page
   * ============================================================================ */
  .nav {
    position: fixed !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    height: 58px !important;
    min-height: 58px !important;
    max-height: 58px !important;
    padding: 0 20px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 16px !important;
    background: var(--byq-header-bg) !important;
    backdrop-filter: blur(12px) !important;
    border-top: 1px solid var(--byq-border) !important;
    z-index: 120 !important;
  }

  .nav button {
    height: 38px !important;
    padding: 0 16px !important;
    font-size: 0.84rem !important;
    font-weight: 700 !important;
    border-radius: 10px !important;
    white-space: nowrap !important;
    cursor: pointer !important;
    display: inline-flex !important;
    align-items: center !important;
    gap: 6px !important;
    transition: all 0.18s ease !important;
  }

  .nav #btnPrev {
    background: var(--byq-surface) !important;
    color: var(--byq-ink-secondary) !important;
    border: 1px solid var(--byq-border-strong) !important;
  }
  .nav #btnPrev:hover:not(:disabled) {
    background: var(--byq-bg-subtle) !important;
    color: var(--byq-ink) !important;
  }

  .nav #btnNext {
    background: var(--byq-accent) !important;
    color: #ffffff !important;
    border: 1px solid transparent !important;
    box-shadow: 0 2px 8px rgba(2, 132, 199, 0.25) !important;
  }
  .nav #btnNext:hover:not(:disabled) {
    filter: brightness(1.08) !important;
  }

  .nav #btnPrev:disabled, .nav #btnNext:disabled {
    opacity: 0.35 !important;
    cursor: not-allowed !important;
    box-shadow: none !important;
  }

  .nav .nav-center {
    flex: 1 1 auto !important;
    max-width: 420px !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 6px !important;
  }

  .byq-page-counter-btn {
    background: transparent !important;
    border: none !important;
    padding: 2px 8px !important;
    height: auto !important;
    font-size: 0.78rem !important;
    font-weight: 700 !important;
    color: var(--byq-ink-secondary) !important;
    cursor: pointer !important;
    font-variant-numeric: tabular-nums !important;
  }
  .byq-page-counter-btn:hover {
    color: var(--byq-accent) !important;
  }

  .byq-progress-track {
    width: 100%;
    height: 4px;
    background: var(--byq-border-strong);
    border-radius: 999px;
    overflow: hidden;
  }
  .byq-progress-fill {
    height: 100%;
    background: var(--byq-accent);
    border-radius: 999px;
    transition: width 0.3s ease;
  }

  .nav .dots {
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 5px !important;
  }
  .nav .dot {
    width: 7px !important;
    height: 7px !important;
    border-radius: 999px !important;
    background: var(--byq-border-strong) !important;
    cursor: pointer !important;
    transition: all 0.2s !important;
  }
  .nav .dot.active {
    width: 20px !important;
    background: var(--byq-accent) !important;
  }

  /* Teacher Classroom Mode */
  html[data-teacher="true"] .byq-adaptive-split {
    grid-template-columns: 1fr !important;
  }
  html[data-teacher="true"] .byq-context-column,
  html[data-teacher="true"] .subtitle {
    display: none !important;
  }
  html[data-teacher="true"] .byq-canvas-stage {
    height: calc(100vh - 180px) !important;
  }
</style>

<script id="bayraq-book-runtime-patch">
(function() {
  var CATALOG = ${serializedCatalog};
  var SMART_SELECTION = ${serializedSmartSelection};
  var VISUAL_IDENTITY = ${serializedVisualIdentity};
  var DEFAULT_ASSET_ID = '${matchedAsset.id}';
  var FALLBACK_TITLE = '${safeTitle}';

  // Global State
  window.soundOn = true;
  window.speechRate = 1.0;
  window.themeMode = 'light'; // 'light' | 'sepia' | 'dark'
  window.fontSizeMode = 'md';
  window.teacherMode = false;
  window.currentPage = 0;
  window.score = 0;
  window.correctCount = 0;
  window.wrongCount = 0;
  window.discoveredParts = {};
  window.conceptMastery = {
    exploration3d: false,
    comparison: false,
    simulationLab: false,
    spatialQuiz: false
  };

  // Unified SVG Icons Library
  var ICONS = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>',
    toc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h10"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
    fullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>'
  };

  // 1. Web Audio Tactile SFX
  var audioCtx = null;
  function playTone(freq, dur, type, vol) {
    if (!window.soundOn) return;
    try {
      var AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.connect(g);
      g.connect(audioCtx.destination);
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(vol || 0.1, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.start();
      o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }

  window.SFX = {
    flip: function() { playTone(320, 0.06, 'triangle', 0.08); },
    tap: function() { playTone(520, 0.04, 'sine', 0.08); },
    good: function() { playTone(523, 0.09, 'sine', 0.12); setTimeout(function(){ playTone(659, 0.14, 'sine', 0.12); }, 90); },
    bad: function() { playTone(250, 0.14, 'triangle', 0.1); },
    lift: function() { playTone(420, 0.07, 'sine', 0.09); }
  };

  // 2. Smart Voice Narration
  window.stopSpeech = function() {
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) {}
  };

  window.speak = function(text, lang) {
    if (!window.soundOn) return;
    window.stopSpeech();
    try {
      if (!window.speechSynthesis) return;
      var clean = String(text || '').replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim();
      if (!clean) return;
      var u = new SpeechSynthesisUtterance(clean);
      var hasArabic = /[\\u0600-\\u06FF]/.test(clean);
      u.lang = lang === 'en' ? 'en-US' : (lang === 'ar' || hasArabic ? 'ar-SA' : 'en-US');
      u.rate = Number(window.speechRate) || 1.0;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  };

  window.narrateCurrentPage = function() {
    var pages = getPages();
    var activePage = pages[window.currentPage || 0];
    if (!activePage) return;
    var clone = activePage.cloneNode(true);
    clone.querySelectorAll('.byq-viewport-hud, script, style').forEach(function(el) { el.remove(); });
    var text = (clone.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 650);
    window.speak(text, 'ar');
  };

  window.setDepthLevel = function(idx, btnEl) {
    window.SFX.tap();
    var container = btnEl ? btnEl.closest('.page') || document : document;
    container.querySelectorAll('.byq-depth-btn').forEach(function(b, i) {
      b.classList.toggle('active', i === idx);
    });
    container.querySelectorAll('.byq-depth-item').forEach(function(item, i) {
      item.classList.toggle('active', i === idx);
    });
  };

  function updateScoreUI() {
    renderDiagnosticWrapUp();
  }

  function getPages() {
    return Array.prototype.slice.call(document.querySelectorAll('.book-wrap .page, .page'));
  }

  window.goToPage = function(targetIndex) {
    window.stopSpeech();
    var pages = getPages();
    if (!pages.length) return;
    var total = pages.length;
    var nextIdx = Math.max(0, Math.min(total - 1, Number(targetIndex) || 0));
    window.currentPage = nextIdx;

    pages.forEach(function(p, idx) {
      if (idx === nextIdx) {
        p.classList.add('active');
        p.scrollTop = 0;
      } else {
        p.classList.remove('active');
      }
    });

    var prevBtn = document.getElementById('btnPrev');
    var nextBtn = document.getElementById('btnNext');
    if (prevBtn) prevBtn.disabled = (nextIdx <= 0);
    if (nextBtn) nextBtn.disabled = (nextIdx >= total - 1);

    var pageNumEl = document.getElementById('pageNum');
    if (pageNumEl) {
      pageNumEl.setAttribute('dir', 'ltr');
      pageNumEl.textContent = (nextIdx + 1) + ' / ' + total;
    }

    var progFill = document.getElementById('byqProgressFill');
    if (progFill) {
      progFill.style.width = (((nextIdx + 1) / total) * 100) + '%';
    }

    var dotsContainer = document.getElementById('dotsContainer');
    if (dotsContainer) {
      if (dotsContainer.children.length !== total) {
        dotsContainer.innerHTML = '';
        for (var i = 0; i < total; i++) {
          (function(pageIdx) {
            var d = document.createElement('div');
            d.className = 'dot' + (pageIdx === nextIdx ? ' active' : '');
            d.onclick = function() { window.goToPage(pageIdx); };
            dotsContainer.appendChild(d);
          })(i);
        }
      } else {
        Array.prototype.forEach.call(dotsContainer.children, function(d, idx) {
          d.classList.toggle('active', idx === nextIdx);
        });
      }
    }

    // Highlight active item in TOC Drawer
    document.querySelectorAll('.byq-toc-item').forEach(function(item, idx) {
      item.classList.toggle('active', idx === nextIdx);
    });

    // Close popovers on page change
    var tocDrawer = document.getElementById('byqTocDrawer');
    if (tocDrawer) tocDrawer.classList.remove('open');

    updateScoreUI();
    window.SFX.flip();
    window.dispatchEvent(new Event('resize'));
  };

  window.changePage = function(delta) {
    var pages = getPages();
    if (!pages.length) return;
    var target = (window.currentPage || 0) + Number(delta || 0);
    if (target < 0 || target >= pages.length) return;
    window.goToPage(target);
  };

  // ============================================================================
  // PHASE 5 & 6: REAL THREE.JS WEBGL PBR 3D SCIENTIFIC STUDIO + GLB/glTF LOADER
  // + INTERACTIVE 2D SVG VECTOR STUDIO WITH UNIFIED VISUAL IDENTITY SYSTEM
  // ============================================================================
  function mount3DScientificStudio(hostEl, asset) {
    if (!hostEl || hostEl.getAttribute('data-mounted') === 'true') return;
    hostEl.setAttribute('data-mounted', 'true');

    var identity = VISUAL_IDENTITY || {
      id: 'phys_engineering_lab',
      nameAr: 'الهوية البصرية العلمية الموحدة',
      lighting: {
        presetNameAr: 'إضاءة استوديو علمية ثلاثية النقاط',
        keyLightColor: '#ffffff',
        keyLightIntensity: 2.3,
        keyLightPos: [5, 8, 6],
        fillLightSkyColor: '#bae6fd',
        fillLightGroundColor: '#0f172a',
        fillLightIntensity: 0.9,
        rimLightColor: '#38bdf8',
        rimLightIntensity: 1.3,
        rimLightPos: [-6, 4, -5],
        exposure: 1.12
      },
      palette: {
        primaryAccent: '#0284c7',
        secondaryAccent: '#10b981',
        highlightColor: '#38bdf8',
        emissiveSelectHex: '#0284c7'
      },
      materials: {
        familyAr: 'خامات فيزيائية واقعية متعدّدة الطبقات (PBR)',
        outerShellRoughness: 0.24,
        outerShellMetalness: 0.08,
        outerShellTransmission: 0.58,
        innerCoreRoughness: 0.35,
        innerCoreMetalness: 0.22,
        clearcoat: 0.45,
        clearcoatRoughness: 0.2
      },
      strokes: {
        svgPrimaryWidth: 2.2,
        cornerRadiusPx: 12
      },
      backgrounds: {
        stageGradientCss: 'radial-gradient(circle at 50% 35%, #1e293b 0%, #0f172a 85%)',
        floorColorHex: '#0f172a'
      },
      shadows: {
        contactShadowOpacity: 0.45
      },
      proportions: {
        modelBaseScale: 1.0,
        explodeMaxDistance: 1.35,
        cameraFov: 44
      }
    };

    var hasParts = Array.isArray(asset.parts) && asset.parts.length > 0;
    var uniqueLayers = {};
    if (hasParts) {
      asset.parts.forEach(function(p) { if (p.layer) uniqueLayers[p.layer] = true; });
    }
    var hasMultipleLayers = Object.keys(uniqueLayers).length > 1;
    var speedSteps = [0.25, 0.5, 1.0, 2.0];

    // Phase 7: Detect optimal initial device quality level (Android / iOS / Low-RAM phones)
    function detectInitialQualityTier() {
      try {
        var cores = navigator.hardwareConcurrency || 4;
        var mem = navigator.deviceMemory || 4;
        var isSmallMobile = window.innerWidth < 768 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
        if (cores <= 2 || mem <= 2) return 'low';
        if (isSmallMobile && (cores <= 4 || mem <= 3)) return 'medium';
        return 'high';
      } catch (e) {
        return 'high';
      }
    }

    var state = {
      subModel: asset.defaultSubModel || (asset.subModels && asset.subModels[0] ? asset.subModels[0].id : 'default'),
      interactionTool: 'rotate', // 'rotate' | 'pan'
      rotX: 0.24,
      rotY: 0.46,
      targetRotX: 0.24,
      targetRotY: 0.46,
      zoom: 1.0,
      targetZoom: 1.0,
      panX: 0,
      panY: 0,
      targetPanX: 0,
      targetPanY: 0,
      explode: 0,
      crossSection: false,
      clipOffset: 0.15,
      playing: true,
      speed: 1.0,
      showLabels: true,
      showInfo: true,
      layerFilter: 'all',
      mode: 'explore',
      selectedPart: hasParts ? asset.parts[0] : null,
      hoveredPartId: null,
      quizTargetIdx: 0,
      quizFeedback: '',
      customGlbName: '',
      // Phase 7 Mobile & Performance State
      qualityMode: 'auto', // 'auto' | 'high' | 'medium' | 'low'
      effectiveQuality: detectInitialQualityTier(),
      touchScrollLocked: true, // Prevents touch rotation from scrolling the page
      isStageFullscreen: false,
      fallbackActive: false,
      fallbackReasonAr: '',
      isVisibleInViewport: true,
      engineInitialized: false
    };

    var wrapper = document.createElement('div');
    wrapper.className = 'byq-3d-studio-card';

    var subModelsHtml = '';
    if (asset.subModels && asset.subModels.length > 1) {
      subModelsHtml = '<div class="byq-submodel-bar">' +
        asset.subModels.map(function(sm) {
          var smLabel = sm.label || sm.labelAr || sm.nameAr || sm.labelEn || sm.id;
          return '<button type="button" class="byq-submodel-btn' + (sm.id === state.subModel ? ' active' : '') + '" data-submodel="' + sm.id + '">' + smLabel + '</button>';
        }).join('') +
        '</div>';
    }

    // Complete Phase 5 + Phase 7 Mobile-Optimized 3D Viewport Dock
    var viewportToolsHtml =
      '<button type="button" class="byq-tool-btn active" data-tool="rotate" title="تدوير المجسم باللمس أو الماوس">تدوير</button>' +
      '<button type="button" class="byq-tool-btn" data-tool="pan" title="تحريك المجسم أفقياً وعمودياً">تحريك</button>' +
      '<button type="button" class="byq-tool-btn" data-cam="zoom-in" title="تقريب الكاميرا">تقريب ＋</button>' +
      '<button type="button" class="byq-tool-btn" data-cam="zoom-out" title="تبعيد الكاميرا">تبعيد －</button>' +
      '<button type="button" class="byq-tool-btn" data-toggle="cross-section" title="عرض المقطع الداخلي التشريحي أو الهندسي">مقطع داخلي</button>' +
      (hasMultipleLayers ? '<button type="button" class="byq-tool-btn" data-tool="layers" title="إخفاء وإظهار الطبقات وتفكيك الأجزاء">الطبقات</button>' : '') +
      '<button type="button" class="byq-tool-btn active" data-anim="toggle" id="byqAnimPlayBtn" title="تشغيل أو إيقاف الحركة التفاعلية">إيقاف الحركة</button>' +
      '<button type="button" class="byq-tool-btn" data-anim="speed" id="byqAnimSpeedBtn" title="التحكم بسرعة الحركة" dir="ltr">1x</button>' +
      (hasParts ? '<button type="button" class="byq-tool-btn active" data-toggle="labels" title="إظهار أو إخفاء تسميات الأجزاء">التسميات</button>' : '') +
      (hasParts ? '<button type="button" class="byq-tool-btn active" data-toggle="info" title="إظهار أو إخفاء بطاقة معلومات الجزء">المعلومات</button>' : '') +
      '<button type="button" class="byq-tool-btn active" data-toggle="scroll-lock" id="byqScrollLockBtn" title="منع تعارض تدوير المجسم باللمس مع تمرير الصفحة">قفل التمرير ✋</button>' +
      '<button type="button" class="byq-tool-btn" data-quality-cycle="true" id="byqQualityBtn" title="تغيير مستوى جودة المجسم حسب قدرة الجهاز (تلقائي / عالية / متوسطة / اقتصادية)">الجودة: تلقائي ⚡</button>' +
      '<button type="button" class="byq-tool-btn" data-toggle="fallback-2d" id="byqFallbackToggleBtn" title="التبديل إلى الرسم التفاعلي البديل 2D (في حال ضعف الجهاز أو فشل التحميل)">البديل 2D</button>' +
      '<button type="button" class="byq-tool-btn" data-tool="load-glb" title="استيراد مجسم خارجي بصيغة GLB أو glTF">ملف GLB</button>' +
      '<button type="button" class="byq-tool-btn" data-stage-fullscreen="true" id="byqStageFullBtn" title="تكبير المجسم لملء الشاشة بالكامل (يدعم Android و iOS)">ملء الشاشة ⛶</button>' +
      '<button type="button" class="byq-tool-btn" data-cam="reset" title="إعادة ضبط العرض والزاوية">إعادة ضبط</button>' +
      '<input type="file" accept=".glb,.gltf" class="byq-glb-file-input" style="display:none" />';

    var layersPopoverHtml =
      '<div class="byq-layers-Strip" id="byqLayersStrip">' +
        '<span>الطبقات:</span>' +
        '<button type="button" class="byq-tool-btn active" data-layer="all">الكل</button>' +
        '<button type="button" class="byq-tool-btn" data-layer="outer">خارجية</button>' +
        '<button type="button" class="byq-tool-btn" data-layer="middle">وسطى</button>' +
        '<button type="button" class="byq-tool-btn" data-layer="inner">داخلية</button>' +
        '<span style="margin-right:6px">تفكيك:</span>' +
        '<input type="range" min="0" max="100" value="0" class="explode-slider" style="width:72px;accent-color:#38bdf8;cursor:pointer" />' +
        '<span style="margin-right:6px">عمق المقطع:</span>' +
        '<input type="range" min="-100" max="100" value="15" class="clip-slider" style="width:72px;accent-color:#f43f5e;cursor:pointer" />' +
      '</div>';

    // Phase 7: Alternative On-Screen Control Buttons (D-Pad + Zoom) for easy single-hand phone control
    var mobileDpadHtml =
      '<div class="byq-mobile-dpad" aria-label="أزرار بديلة للتحكم بتدوير وتقريب المجسم">' +
        '<button type="button" class="byq-dpad-btn" data-dpad="left" title="تدوير لليسار">◀</button>' +
        '<button type="button" class="byq-dpad-btn" data-dpad="up" title="تدوير للأعلى">▲</button>' +
        '<button type="button" class="byq-dpad-btn" data-dpad="down" title="تدوير للأسفل">▼</button>' +
        '<button type="button" class="byq-dpad-btn" data-dpad="right" title="تدوير لليمين">▶</button>' +
        '<button type="button" class="byq-dpad-btn" data-dpad="zoom-in" title="تقريب">＋</button>' +
        '<button type="button" class="byq-dpad-btn" data-dpad="zoom-out" title="تبعيد">－</button>' +
        '<button type="button" class="byq-dpad-btn" data-dpad="reset" title="إعادة ضبط الزاوية">⟲</button>' +
      '</div>';

    var visualIdentitySummaryHtml =
      '<div style="padding:10px 12px;border-radius:12px;background:var(--byq-bg-subtle);border:1px solid var(--byq-border);font-size:0.74rem;color:var(--byq-ink-secondary);display:flex;flex-direction:column;gap:4px">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">' +
          '<strong style="color:var(--byq-ink)">✦ ' + (identity.nameAr || 'نظام الهوية البصرية الموحد') + '</strong>' +
          '<span id="byqQualityStatusBadge" style="padding:2px 7px;border-radius:6px;background:var(--byq-accent-soft);color:var(--byq-accent);font-weight:700">WebGL PBR · متكيف للهواتف</span>' +
        '</div>' +
        '<span>الإضاءة والخامات: ' + (identity.lighting ? identity.lighting.presetNameAr : '') + ' · يدعم اللمس والتكبير بإصبعين</span>' +
      '</div>';

    var partsIndexHtml = hasParts
      ? '<div class="byq-parts-index">' +
          '<span class="byq-setting-label">أجزاء المجسم الثلاثي الأبعاد (انقر أو المس للتحديد):</span>' +
          asset.parts.map(function(p, idx) {
            return '<button type="button" class="byq-part-row-btn' + (idx === 0 ? ' active' : '') + '" data-part-idx="' + idx + '">' +
              '<span style="display:flex;align-items:center;gap:8px">' +
                '<span style="width:9px;height:9px;border-radius:50%;background:' + p.color + '"></span>' +
                '<span>' + p.nameAr + '</span>' +
              '</span>' +
              '<span style="font-size:0.72rem;color:var(--byq-muted)" dir="ltr">' + p.nameEn + '</span>' +
            '</button>';
          }).join('') +
        '</div>'
      : '';

    wrapper.innerHTML =
      subModelsHtml +
      '<div class="byq-adaptive-split">' +
        '<!-- 65% Dominant Visual Stage -->' +
        '<div class="byq-visual-column">' +
          '<div class="byq-canvas-stage hud-active" style="background:' + (identity.backgrounds ? identity.backgrounds.stageGradientCss : 'var(--byq-stage-bg)') + '">' +
            '<!-- Phase 7: Clear Loading Indicator Overlay -->' +
            '<div class="byq-3d-loading-overlay" id="byq3dLoadingOverlay">' +
              '<div class="byq-3d-spinner"></div>' +
              '<div style="font-size:0.84rem;font-weight:700" id="byq3dLoadingText">جاري تجهيز المجسم ثلاثي الأبعاد...</div>' +
              '<div class="byq-3d-load-bar"><div class="byq-3d-load-fill" id="byq3dLoadFill"></div></div>' +
              '<div style="font-size:0.72rem;color:#94a3b8" id="byq3dLoadSub">ضبط الخامات ومستوى الجودة وفق قدرة الجهاز</div>' +
            '</div>' +
            '<!-- Phase 7: Interactive 2D Scientific Fallback Diagram (when WebGL/GLB fails or toggled) -->' +
            '<div class="byq-3d-fallback-view" id="byq3dFallbackView"></div>' +
            '<canvas class="byq-webgl-canvas"></canvas>' +
            '<div class="byq-floating-labels"></div>' +
            '<div class="byq-viewport-hud">' +
              '<div class="byq-hud-top-row">' +
                '<div class="byq-tool-dock">' +
                  viewportToolsHtml +
                '</div>' +
                '<div class="byq-tool-dock">' +
                  '<button type="button" class="byq-tool-btn active" data-mode="explore">استكشاف</button>' +
                  '<button type="button" class="byq-tool-btn" data-mode="discover">اكتشف بنفسك</button>' +
                  '<button type="button" class="byq-tool-btn" data-mode="quiz">اختبر نفسك</button>' +
                '</div>' +
              '</div>' +
              '<div class="byq-hud-bottom-row">' +
                layersPopoverHtml +
                mobileDpadHtml +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<!-- 35% Contextual Information & Explanation Column -->' +
        '<div class="byq-context-column">' +
          '<div class="byq-part-inspector"></div>' +
          partsIndexHtml +
          visualIdentitySummaryHtml +
        '</div>' +
      '</div>';

    hostEl.appendChild(wrapper);

    var stageEl = wrapper.querySelector('.byq-canvas-stage');
    var canvas = wrapper.querySelector('.byq-webgl-canvas');
    var labelsHost = wrapper.querySelector('.byq-floating-labels');
    var inspector = wrapper.querySelector('.byq-part-inspector');
    var layersStrip = wrapper.querySelector('#byqLayersStrip');
    var glbFileInput = wrapper.querySelector('.byq-glb-file-input');
    var loadingOverlay = wrapper.querySelector('#byq3dLoadingOverlay');
    var loadingTextEl = wrapper.querySelector('#byq3dLoadingText');
    var loadingFillEl = wrapper.querySelector('#byq3dLoadFill');
    var fallbackViewEl = wrapper.querySelector('#byq3dFallbackView');
    var qualityBadgeEl = wrapper.querySelector('#byqQualityStatusBadge');

    // Auto-hide viewport controls when student is not interacting
    var hudIdleTimer = null;
    function wakeHud() {
      if (!stageEl) return;
      stageEl.classList.add('hud-active');
      stageEl.classList.remove('hud-idle');
      if (hudIdleTimer) clearTimeout(hudIdleTimer);
      hudIdleTimer = setTimeout(function() {
        stageEl.classList.remove('hud-active');
        stageEl.classList.add('hud-idle');
      }, 4200);
    }
    stageEl.addEventListener('pointermove', wakeHud);
    stageEl.addEventListener('pointerdown', wakeHud);
    stageEl.addEventListener('touchstart', wakeHud, { passive: true });
    wakeHud();

    function getLayerLabelAr(layer) {
      if (layer === 'outer') return 'الطبقة الخارجية';
      if (layer === 'middle') return 'الطبقة الوسطى';
      if (layer === 'inner') return 'الطبقة الداخلية / النواة';
      return 'عنصر بنيوي';
    }

    function updateInspector() {
      if (!inspector) return;
      inspector.classList.toggle('hidden-info', !state.showInfo);

      if (state.mode === 'quiz' && hasParts) {
        var targetPart = asset.parts[state.quizTargetIdx % asset.parts.length];
        var quizPrompt = targetPart.quizPromptAr || ('حدد موقع «' + targetPart.nameAr + '» فوق المجسم ثلاثي الأبعاد.');
        inspector.innerHTML =
          '<div class="byq-part-inspector-head">' +
            '<div class="byq-part-title">اختبار تحديد الأجزاء باللمس (' + (state.quizTargetIdx + 1) + ' / ' + asset.parts.length + ')</div>' +
          '</div>' +
          '<p class="byq-part-desc" style="font-weight:700;color:var(--byq-ink)">' + quizPrompt + '</p>' +
          (state.quizFeedback
            ? '<div class="byq-part-func">' + state.quizFeedback + '</div>'
            : '<div style="font-size:0.8rem;color:var(--byq-muted)">المس أو انقر على الجزء المطلوب مباشرة فوق المجسم ثلاثي الأبعاد.</div>');
        return;
      }

      if (state.mode === 'discover' && hasParts) {
        var discoveredCount = Object.keys(window.discoveredParts).length;
        var p = state.selectedPart;
        var isDiscovered = p && window.discoveredParts[p.id];
        var pStruct = p ? (p.structure || p.role || p.mechanism || '') : '';
        var pFunc = p ? (p.functionAr || p.mechanism || p.clinicalOrApplied || p.role || '') : '';
        inspector.innerHTML =
          '<div class="byq-part-inspector-head">' +
            '<div class="byq-part-title">استكشاف الأجزاء (' + discoveredCount + ' / ' + asset.parts.length + ')</div>' +
          '</div>' +
          (isDiscovered
            ? '<p class="byq-part-desc"><strong>' + p.nameAr + ' (' + p.nameEn + '):</strong> ' + pStruct + '</p><div class="byq-part-func">الوظيفة العلمية: ' + pFunc + '</div>'
            : '<p class="byq-part-desc">المس أي جزء من أجزاء المجسم الثلاثي الأبعاد لاكتشاف بنيته التشريحية أو الهندسية ووظيفته العلمية.</p>');
        return;
      }

      var part = state.selectedPart || (hasParts ? asset.parts[0] : null);
      if (!part) return;
      var partStructure = part.structure || part.role || part.mechanism || '';
      var partFunction = part.functionAr || part.mechanism || part.clinicalOrApplied || part.role || '';
      inspector.innerHTML =
        '<div class="byq-part-inspector-head">' +
          '<div class="byq-part-title">' +
            '<span style="width:10px;height:10px;border-radius:50%;background:' + part.color + ';display:inline-block"></span>' +
            '<span>' + part.nameAr + '</span>' +
            '<span class="byq-part-en" dir="ltr">' + part.nameEn + '</span>' +
          '</div>' +
          '<button type="button" class="byq-icon-btn" id="speakPartBtn" title="استمع للشرح">' + ICONS.soundOn + '</button>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.73rem">' +
          '<span style="padding:2px 8px;border-radius:6px;background:var(--byq-bg-subtle);color:var(--byq-muted);font-weight:600">' + getLayerLabelAr(part.layer) + '</span>' +
          (state.crossSection ? '<span style="padding:2px 8px;border-radius:6px;background:rgba(244,63,94,0.12);color:#e11d48;font-weight:700">وضع المقطع الداخلي مفعّل</span>' : '') +
          (state.customGlbName ? '<span style="padding:2px 8px;border-radius:6px;background:rgba(16,185,129,0.12);color:#059669;font-weight:700" dir="ltr">GLB: ' + state.customGlbName + '</span>' : '') +
        '</div>' +
        '<p class="byq-part-desc">' + partStructure + '</p>' +
        '<div class="byq-part-func">الوظيفة العلمية: ' + partFunction + '</div>';

      var spkBtn = inspector.querySelector('#speakPartBtn');
      if (spkBtn) {
        spkBtn.onclick = function() {
          window.speak(part.nameAr + '. ' + partStructure + '. الوظيفة العلمية: ' + partFunction, 'ar');
        };
      }
    }

    function selectPart(part) {
      if (!part) return;
      state.selectedPart = part;
      window.conceptMastery.exploration3d = true;
      var spokenFunc = part.functionAr || part.mechanism || part.role || '';

      wrapper.querySelectorAll('[data-part-idx]').forEach(function(btn) {
        var idx = Number(btn.getAttribute('data-part-idx'));
        btn.classList.toggle('active', asset.parts[idx] && asset.parts[idx].id === part.id);
      });

      if (state.mode === 'discover') {
        if (!window.discoveredParts[part.id]) {
          window.discoveredParts[part.id] = true;
          window.score += 10;
          window.correctCount += 1;
          window.SFX.good();
          updateScoreUI();
        } else {
          window.SFX.tap();
        }
        window.speak(part.nameAr + '. ' + spokenFunc, 'ar');
        updateInspector();
        return;
      }

      if (state.mode === 'quiz') {
        var targetPart = asset.parts[state.quizTargetIdx % asset.parts.length];
        if (part.id === targetPart.id) {
          window.score += 15;
          window.correctCount += 1;
          window.conceptMastery.spatialQuiz = true;
          window.SFX.good();
          state.quizFeedback = 'إجابة صحيحة: هذا هو «' + part.nameAr + '».';
          updateScoreUI();
          updateInspector();
          setTimeout(function() {
            state.quizTargetIdx = (state.quizTargetIdx + 1) % asset.parts.length;
            state.quizFeedback = '';
            updateInspector();
          }, 1500);
        } else {
          window.wrongCount += 1;
          window.SFX.bad();
          state.quizFeedback = 'هذا الجزء هو «' + part.nameAr + '». حاول مرة أخرى.';
          updateScoreUI();
          updateInspector();
        }
        return;
      }

      window.SFX.tap();
      window.speak(part.nameAr + '. ' + spokenFunc, 'ar');
      updateInspector();
    }

    var labelEls = {};
    if (hasParts) {
      asset.parts.forEach(function(p) {
        var lbl = document.createElement('button');
        lbl.type = 'button';
        lbl.className = 'byq-pin-label';
        lbl.onclick = function(e) {
          e.stopPropagation();
          selectPart(p);
        };
        labelsHost.appendChild(lbl);
        labelEls[p.id] = lbl;
      });
    }

    wrapper.querySelectorAll('[data-part-idx]').forEach(function(btn) {
      btn.onclick = function() {
        var idx = Number(btn.getAttribute('data-part-idx'));
        if (asset.parts[idx]) selectPart(asset.parts[idx]);
      };
    });

    // ========================================================================
    // INITIALIZE REAL THREE.JS WEBGL PBR ENGINE + GLB/glTF SUPPORT
    // ========================================================================
    var THREE = (window.parent && window.parent.__BAYRAQ_THREE__) || window.THREE;
    var GLTFLoaderClass = (window.parent && window.parent.__BAYRAQ_GLTF_LOADER__) || (THREE && THREE.GLTFLoader);

    var renderer = null;
    var scene = null;
    var camera = null;
    var rootGroup = null;
    var modelContentGroup = null;
    var customGlbGroup = null;
    var clipPlane = null;
    var clipCapHelper = null;
    var partAnchors = {};
    var clickableMeshes = [];
    var dynamicAnimCallbacks = [];
    var gltfMixer = null;

    function createStudioEnvironmentTexture(THREE_LIB) {
      var envCanvas = document.createElement('canvas');
      envCanvas.width = 256;
      envCanvas.height = 128;
      var ectx = envCanvas.getContext('2d');
      if (ectx) {
        var grad = ectx.createLinearGradient(0, 0, 0, 128);
        grad.addColorStop(0, identity.lighting.keyLightColor || '#ffffff');
        grad.addColorStop(0.45, identity.lighting.fillLightSkyColor || '#bae6fd');
        grad.addColorStop(0.75, '#1e293b');
        grad.addColorStop(1, identity.lighting.fillLightGroundColor || '#0f172a');
        ectx.fillStyle = grad;
        ectx.fillRect(0, 0, 256, 128);
        // Studio softbox highlights
        ectx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ectx.beginPath();
        ectx.ellipse(70, 28, 36, 14, 0, 0, Math.PI * 2);
        ectx.fill();
        ectx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ectx.beginPath();
        ectx.ellipse(195, 42, 28, 12, 0, 0, Math.PI * 2);
        ectx.fill();
      }
      var tex = new THREE_LIB.CanvasTexture(envCanvas);
      tex.mapping = THREE_LIB.EquirectangularReflectionMapping;
      return tex;
    }

    function createMicroBumpTexture(THREE_LIB) {
      var bCanvas = document.createElement('canvas');
      bCanvas.width = 128;
      bCanvas.height = 128;
      var bctx = bCanvas.getContext('2d');
      if (bctx) {
        bctx.fillStyle = '#808080';
        bctx.fillRect(0, 0, 128, 128);
        for (var i = 0; i < 420; i++) {
          var x = (i * 37) % 128;
          var y = (i * 73) % 128;
          var r = 1 + (i % 3);
          bctx.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)';
          bctx.beginPath();
          bctx.arc(x, y, r, 0, Math.PI * 2);
          bctx.fill();
        }
      }
      var tex = new THREE_LIB.CanvasTexture(bCanvas);
      tex.wrapS = THREE_LIB.RepeatWrapping;
      tex.wrapT = THREE_LIB.RepeatWrapping;
      tex.repeat.set(4, 4);
      return tex;
    }

    var bumpTex = THREE ? createMicroBumpTexture(THREE) : null;

    function makePbrMaterial(colorHex, opts) {
      opts = opts || {};
      var isOuter = opts.layer === 'outer';
      var isLowQuality = state.effectiveQuality === 'low';
      var isMedQuality = state.effectiveQuality === 'medium';

      var matProps = {
        color: new THREE.Color(colorHex || '#38bdf8'),
        roughness: opts.roughness !== undefined ? opts.roughness : (isOuter ? identity.materials.outerShellRoughness : identity.materials.innerCoreRoughness),
        metalness: opts.metalness !== undefined ? opts.metalness : (isOuter ? identity.materials.outerShellMetalness : identity.materials.innerCoreMetalness),
        transparent: Boolean(opts.transparent || opts.opacity !== undefined && opts.opacity < 1),
        opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
        side: THREE.DoubleSide,
        clippingPlanes: state.crossSection && clipPlane && !opts.noClip ? [clipPlane] : [],
        clipShadows: !isLowQuality
      };
      if (bumpTex && !opts.flatSurface && !isLowQuality && !isMedQuality) {
        matProps.bumpMap = bumpTex;
        matProps.bumpScale = opts.bumpScale !== undefined ? opts.bumpScale : 0.015;
      }
      if (!isLowQuality && !isMedQuality && THREE.MeshPhysicalMaterial && (opts.physical || isOuter || identity.materials.clearcoat > 0)) {
        matProps.clearcoat = opts.clearcoat !== undefined ? opts.clearcoat : identity.materials.clearcoat;
        matProps.clearcoatRoughness = identity.materials.clearcoatRoughness || 0.2;
        return new THREE.MeshPhysicalMaterial(matProps);
      }
      return new THREE.MeshStandardMaterial(matProps);
    }

    function registerPartSubtree(group, part) {
      if (!part) return;
      group.userData.partId = part.id;
      group.userData.layer = part.layer || 'inner';
      group.userData.basePos = new THREE.Vector3(part.pos[0], part.pos[1], part.pos[2]);
      group.userData.explodeVec = new THREE.Vector3(part.explodeVec[0], part.explodeVec[1], part.explodeVec[2]);
      group.position.copy(group.userData.basePos);
      group.traverse(function(child) {
        if (child.isMesh) {
          child.userData.partId = part.id;
          child.userData.layer = part.layer || 'inner';
          if (child.material && child.material.emissive) {
            child.userData.baseEmissiveHex = child.material.emissive.getHex();
          }
          clickableMeshes.push(child);
        }
      });
      partAnchors[part.id] = group;
    }

    function findPartById(id, fallbackIdx) {
      if (!hasParts) return null;
      for (var i = 0; i < asset.parts.length; i++) {
        if (asset.parts[i].id === id) return asset.parts[i];
      }
      return asset.parts[fallbackIdx || 0] || asset.parts[0];
    }

    // Build authentic multi-part 3D geometry for each scientific domain
    function rebuildProceduralModel() {
      if (!THREE || !modelContentGroup) return;
      while (modelContentGroup.children.length > 0) {
        modelContentGroup.remove(modelContentGroup.children[0]);
      }
      partAnchors = {};
      clickableMeshes = [];
      dynamicAnimCallbacks = [];

      // If custom GLB is loaded, keep it visible and skip procedural replacement
      if (customGlbGroup) {
        modelContentGroup.add(customGlbGroup);
        return;
      }

      var baseScale = (identity.proportions && identity.proportions.modelBaseScale) ? identity.proportions.modelBaseScale : 1.0;
      modelContentGroup.scale.setScalar(baseScale);

      // ----------------------------------------------------------------------
      // 1. BIOLOGY: EUKARYOTIC / PROKARYOTIC / PLANT CELL 3D ARCHITECTURE
      // ----------------------------------------------------------------------
      if (asset.id === 'bio_cell_structure') {
        var isProk = state.subModel === 'prokaryotic';
        var isPlant = state.subModel === 'plant';

        // Part 1: Plasma Membrane & Outer Cell Envelope (Cutaway 3D Bilayer Dome + Protein Channels)
        var pMembrane = findPartById('membrane', 0);
        var memGroup = new THREE.Group();
        var outerShellGeo = new THREE.SphereGeometry(1.75, 48, 36, 0, Math.PI * 1.48, 0, Math.PI);
        var outerShellMat = makePbrMaterial(isPlant ? '#16a34a' : (isProk ? '#db2777' : pMembrane.color), {
          layer: 'outer',
          transparent: true,
          opacity: 0.44,
          roughness: 0.22,
          clearcoat: 0.65
        });
        memGroup.add(new THREE.Mesh(outerShellGeo, outerShellMat));

        var innerLeafletGeo = new THREE.SphereGeometry(1.66, 44, 32, 0, Math.PI * 1.48, 0, Math.PI);
        var innerLeafletMat = makePbrMaterial('#34d399', {
          layer: 'outer',
          transparent: true,
          opacity: 0.32,
          roughness: 0.3
        });
        memGroup.add(new THREE.Mesh(innerLeafletGeo, innerLeafletMat));

        // Transmembrane protein channel cylinders embedded along the rim
        for (var ch = 0; ch < 10; ch++) {
          var ang = (ch / 10) * Math.PI * 1.4;
          var chGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.22, 16);
          var chMesh = new THREE.Mesh(chGeo, makePbrMaterial('#38bdf8', { layer: 'outer', roughness: 0.25 }));
          chMesh.position.set(Math.cos(ang) * 1.7, Math.sin(ch * 1.7) * 0.45, Math.sin(ang) * 1.7);
          chMesh.lookAt(0, 0, 0);
          chMesh.rotateX(Math.PI / 2);
          memGroup.add(chMesh);
        }

        // Plant cell hexagonal rigid cellulose wall & chloroplasts
        if (isPlant) {
          var wallGeo = new THREE.CylinderGeometry(2.02, 2.02, 1.85, 6, 1, true);
          var wallMat = makePbrMaterial('#15803d', { layer: 'outer', transparent: true, opacity: 0.35, roughness: 0.55 });
          memGroup.add(new THREE.Mesh(wallGeo, wallMat));
        }
        // Prokaryotic bacterial flagellum whip
        if (isProk) {
          var flagPts = [];
          for (var fi = 0; fi <= 24; fi++) {
            var ft = fi / 24;
            flagPts.push(new THREE.Vector3(-1.65 - ft * 1.6, Math.sin(ft * Math.PI * 4) * 0.22, Math.cos(ft * Math.PI * 4) * 0.16));
          }
          var flagCurve = new THREE.CatmullRomCurve3(flagPts);
          var flagGeo = new THREE.TubeGeometry(flagCurve, 48, 0.045, 12, false);
          var flagMesh = new THREE.Mesh(flagGeo, makePbrMaterial('#f472b6', { layer: 'outer', roughness: 0.3 }));
          memGroup.add(flagMesh);
          dynamicAnimCallbacks.push(function(t) {
            flagMesh.rotation.x = Math.sin(t * 4) * 0.18;
          });
        }
        registerPartSubtree(memGroup, pMembrane);
        modelContentGroup.add(memGroup);

        // Part 2: Cytoplasm translucent gel matrix bed
        var pCyto = findPartById('cytoplasm', 1);
        var cytoGroup = new THREE.Group();
        var cytoDiskGeo = new THREE.CylinderGeometry(1.58, 1.42, 0.26, 40);
        var cytoMat = makePbrMaterial(pCyto ? pCyto.color : '#38bdf8', {
          layer: 'middle',
          transparent: true,
          opacity: 0.38,
          roughness: 0.18
        });
        var cytoMesh = new THREE.Mesh(cytoDiskGeo, cytoMat);
        cytoMesh.position.y = -0.25;
        cytoGroup.add(cytoMesh);
        if (pCyto) {
          registerPartSubtree(cytoGroup, pCyto);
          modelContentGroup.add(cytoGroup);
        }

        // Part 3: Nucleus (Eukaryote/Plant) or Nucleoid DNA Ring (Prokaryote)
        var pNuc = findPartById('nucleus', 2);
        if (pNuc) {
          var nucGroup = new THREE.Group();
          if (!isProk) {
            var nucShellGeo = new THREE.SphereGeometry(0.62, 36, 28, 0, Math.PI * 1.55, 0, Math.PI);
            var nucShellMat = makePbrMaterial(pNuc.color || '#a855f7', { layer: 'inner', roughness: 0.3, clearcoat: 0.5 });
            nucGroup.add(new THREE.Mesh(nucShellGeo, nucShellMat));

            // Nucleolus dense core + chromatin 3D torus knot
            var nucleolusGeo = new THREE.IcosahedronGeometry(0.24, 3);
            var nucleolusMat = makePbrMaterial('#ec4899', { layer: 'inner', roughness: 0.25 });
            nucGroup.add(new THREE.Mesh(nucleolusGeo, nucleolusMat));

            var chromatinGeo = new THREE.TorusKnotGeometry(0.34, 0.032, 64, 12, 2, 3);
            var chromatinMat = makePbrMaterial('#e879f9', { layer: 'inner', roughness: 0.35 });
            var chromMesh = new THREE.Mesh(chromatinGeo, chromatinMat);
            nucGroup.add(chromMesh);

            // Nuclear pore complexes on envelope surface
            for (var np = 0; np < 8; np++) {
              var npPhi = Math.acos(1 - 2 * (np + 0.5) / 8);
              var npTheta = Math.PI * (1 + Math.sqrt(5)) * np;
              var poreRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.06, 0.018, 10, 20),
                makePbrMaterial('#f0abfc', { layer: 'inner' })
              );
              poreRing.position.setFromSphericalCoords(0.62, npPhi, npTheta);
              poreRing.lookAt(0, 0, 0);
              nucGroup.add(poreRing);
            }
          } else {
            // Bacterial Nucleoid supercoiled circular DNA
            var dnaKnot = new THREE.Mesh(
              new THREE.TorusKnotGeometry(0.42, 0.055, 80, 14, 3, 5),
              makePbrMaterial('#c084fc', { layer: 'inner', roughness: 0.28 })
            );
            nucGroup.add(dnaKnot);
          }
          registerPartSubtree(nucGroup, pNuc);
          modelContentGroup.add(nucGroup);
        }

        // Part 4: Mitochondria with Outer Capsule Cutaway & Folded Inner Cristae Ribbon
        var pMito = findPartById('mitochondria', 3);
        if (pMito) {
          var mitoGroup = new THREE.Group();
          var buildSingleMito = function(offsetVec, rotZ) {
            var mWrap = new THREE.Group();
            mWrap.position.copy(offsetVec);
            mWrap.rotation.z = rotZ;
            var outerCap = new THREE.Mesh(
              new THREE.CapsuleGeometry(0.21, 0.42, 16, 28),
              makePbrMaterial(pMito.color || '#f97316', { layer: 'middle', transparent: true, opacity: 0.72, roughness: 0.28 })
            );
            outerCap.rotation.z = Math.PI / 2;
            mWrap.add(outerCap);

            // Inner folded cristae serpentine tube
            var cristaePts = [];
            for (var ci = 0; ci <= 28; ci++) {
              var ct = (ci / 28) - 0.5;
              cristaePts.push(new THREE.Vector3(ct * 0.56, Math.sin(ci * 1.45) * 0.11, Math.cos(ci * 1.45) * 0.06));
            }
            var cristaeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cristaePts), 48, 0.032, 10, false);
            var cristaeMesh = new THREE.Mesh(cristaeGeo, makePbrMaterial('#fde047', { layer: 'middle', roughness: 0.32 }));
            mWrap.add(cristaeMesh);
            return mWrap;
          };
          mitoGroup.add(buildSingleMito(new THREE.Vector3(0, 0, 0), 0.25));
          mitoGroup.add(buildSingleMito(new THREE.Vector3(-1.35, -0.18, 0.42), -0.35));
          registerPartSubtree(mitoGroup, pMito);
          modelContentGroup.add(mitoGroup);
        }

        // Part 5: Endoplasmic Reticulum & Golgi Cisternae Arcs
        var pEr = findPartById('er_golgi', 4);
        if (pEr) {
          var erGroup = new THREE.Group();
          for (var gi = 0; gi < 4; gi++) {
            var arcRadius = 0.36 + gi * 0.09;
            var arcGeo = new THREE.TorusGeometry(arcRadius, 0.042, 14, 36, Math.PI * 1.15);
            var arcMesh = new THREE.Mesh(arcGeo, makePbrMaterial(pEr.color || '#eab308', { layer: 'middle', roughness: 0.34 }));
            arcMesh.rotation.x = Math.PI / 2;
            arcMesh.position.y = (gi - 1.5) * 0.08;
            erGroup.add(arcMesh);
          }
          registerPartSubtree(erGroup, pEr);
          modelContentGroup.add(erGroup);
        }

        // Part 6: Ribosome Two-Subunit Complexes (60S + 40S)
        var pRibo = findPartById('ribosomes', 5);
        if (pRibo) {
          var riboGroup = new THREE.Group();
          var riboOffsets = [
            [0, 0, 0], [0.28, -0.12, -0.18], [-0.32, 0.14, 0.22],
            [0.45, 0.22, -0.35], [-0.55, -0.18, -0.25]
          ];
          riboOffsets.forEach(function(ro) {
            var subUnitPair = new THREE.Group();
            subUnitPair.position.set(ro[0], ro[1], ro[2]);
            var largeSub = new THREE.Mesh(
              new THREE.DodecahedronGeometry(0.095, 1),
              makePbrMaterial(pRibo.color || '#f43f5e', { layer: 'middle', roughness: 0.3 })
            );
            var smallSub = new THREE.Mesh(
              new THREE.DodecahedronGeometry(0.068, 1),
              makePbrMaterial('#fda4af', { layer: 'middle', roughness: 0.3 })
            );
            smallSub.position.set(0.06, 0.09, 0.03);
            subUnitPair.add(largeSub);
            subUnitPair.add(smallSub);
            riboGroup.add(subUnitPair);
          });
          registerPartSubtree(riboGroup, pRibo);
          modelContentGroup.add(riboGroup);
        }
      }

      // ----------------------------------------------------------------------
      // 2. BIOLOGY: HUMAN HEART & CARDIOVASCULAR CIRCULATION
      // ----------------------------------------------------------------------
      else if (asset.id === 'bio_heart_circulation') {
        // Left Ventricle (Thick muscular sculpted chamber via LatheGeometry)
        var pLV = findPartById('left_ventricle', 0);
        if (pLV) {
          var lvGroup = new THREE.Group();
          var lvPts = [
            new THREE.Vector2(0.01, -0.95),
            new THREE.Vector2(0.32, -0.65),
            new THREE.Vector2(0.56, -0.15),
            new THREE.Vector2(0.52, 0.35),
            new THREE.Vector2(0.28, 0.55),
            new THREE.Vector2(0.02, 0.58)
          ];
          var lvGeo = new THREE.LatheGeometry(lvPts, 36);
          var lvMesh = new THREE.Mesh(lvGeo, makePbrMaterial(pLV.color || '#ef4444', { layer: 'inner', roughness: 0.32, clearcoat: 0.55 }));
          lvMesh.scale.set(1.0, 1.05, 0.88);
          lvMesh.rotation.z = -0.22;
          lvGroup.add(lvMesh);
          registerPartSubtree(lvGroup, pLV);
          modelContentGroup.add(lvGroup);
        }

        // Right Ventricle (Crescentic chamber alongside LV)
        var pRV = findPartById('right_ventricle', 1);
        if (pRV) {
          var rvGroup = new THREE.Group();
          var rvPts = [
            new THREE.Vector2(0.01, -0.82),
            new THREE.Vector2(0.28, -0.52),
            new THREE.Vector2(0.48, -0.05),
            new THREE.Vector2(0.44, 0.38),
            new THREE.Vector2(0.18, 0.52),
            new THREE.Vector2(0.01, 0.54)
          ];
          var rvMesh = new THREE.Mesh(
            new THREE.LatheGeometry(rvPts, 32),
            makePbrMaterial(pRV.color || '#3b82f6', { layer: 'inner', roughness: 0.34, clearcoat: 0.5 })
          );
          rvMesh.scale.set(0.95, 1.0, 0.85);
          rvMesh.rotation.z = 0.18;
          rvGroup.add(rvMesh);
          registerPartSubtree(rvGroup, pRV);
          modelContentGroup.add(rvGroup);
        }

        // Left Atrium + Pulmonary Vein Inlets
        var pLA = findPartById('left_atrium', 2);
        if (pLA) {
          var laGroup = new THREE.Group();
          var laChamber = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.34, 0.24, 16, 28),
            makePbrMaterial(pLA.color || '#f43f5e', { layer: 'middle', roughness: 0.32, clearcoat: 0.45 })
          );
          laGroup.add(laChamber);
          for (var pvi = -1; pvi <= 1; pvi += 2) {
            var pvTube = new THREE.Mesh(
              new THREE.CylinderGeometry(0.085, 0.085, 0.42, 16),
              makePbrMaterial('#fb7185', { layer: 'middle' })
            );
            pvTube.position.set(0.28, pvi * 0.14, -0.15);
            pvTube.rotation.z = Math.PI / 2.4;
            laGroup.add(pvTube);
          }
          registerPartSubtree(laGroup, pLA);
          modelContentGroup.add(laGroup);
        }

        // Right Atrium + Superior & Inferior Vena Cava Trunks
        var pRA = findPartById('right_atrium', 3);
        if (pRA) {
          var raGroup = new THREE.Group();
          var raChamber = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.34, 0.26, 16, 28),
            makePbrMaterial(pRA.color || '#60a5fa', { layer: 'middle', roughness: 0.34, clearcoat: 0.45 })
          );
          raGroup.add(raChamber);
          var svc = new THREE.Mesh(
            new THREE.CylinderGeometry(0.13, 0.14, 0.65, 20),
            makePbrMaterial('#2563eb', { layer: 'outer' })
          );
          svc.position.set(-0.08, 0.52, -0.05);
          raGroup.add(svc);
          var ivc = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.14, 0.52, 20),
            makePbrMaterial('#1d4ed8', { layer: 'outer' })
          );
          ivc.position.set(-0.1, -0.55, -0.08);
          raGroup.add(ivc);
          registerPartSubtree(raGroup, pRA);
          modelContentGroup.add(raGroup);
        }

        // Aortic Arch (3D CatmullRomCurve3 Tube + 3 Carotid/Subclavian Branches)
        var pAorta = findPartById('aorta', 4);
        if (pAorta) {
          var aortaGroup = new THREE.Group();
          var aortaCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.12, -0.35, 0.05),
            new THREE.Vector3(0.18, 0.18, 0.08),
            new THREE.Vector3(0.0, 0.48, 0.02),
            new THREE.Vector3(-0.32, 0.35, -0.18),
            new THREE.Vector3(-0.38, -0.45, -0.28)
          ]);
          var aortaTube = new THREE.Mesh(
            new THREE.TubeGeometry(aortaCurve, 48, 0.16, 24, false),
            makePbrMaterial(pAorta.color || '#dc2626', { layer: 'outer', roughness: 0.26, clearcoat: 0.6 })
          );
          aortaGroup.add(aortaTube);

          // 3 Superior Arch Arterial Branches
          for (var bi = -1; bi <= 1; bi++) {
            var branch = new THREE.Mesh(
              new THREE.CylinderGeometry(0.055, 0.065, 0.38, 16),
              makePbrMaterial('#ef4444', { layer: 'outer', roughness: 0.28 })
            );
            branch.position.set(bi * 0.13, 0.62, -bi * 0.05);
            branch.rotation.z = -bi * 0.12;
            aortaGroup.add(branch);
          }
          registerPartSubtree(aortaGroup, pAorta);
          modelContentGroup.add(aortaGroup);
        }

        // Cardiac Pulsation & Blood Corpuscle Stream Animation
        dynamicAnimCallbacks.push(function(t) {
          var beat = 1 + Math.pow(Math.max(0, Math.sin(t * 3.4)), 4) * 0.065;
          modelContentGroup.scale.setScalar(baseScale * beat);
        });
      }

      // ----------------------------------------------------------------------
      // 3. CHEMISTRY: MOLECULAR GEOMETRY, QUANTUM ORBITALS & CRYSTAL LATTICE
      // ----------------------------------------------------------------------
      else if (asset.id === 'chem_molecule_atom') {
        var sub = state.subModel || 'h2o';
        var pCentral = findPartById('central_atom', 0);
        var pLigands = findPartById('outer_atoms', 1);
        var pBonds = findPartById('bonds', 2);
        var pCloud = findPartById('electron_cloud', 3);

        var centralGroup = new THREE.Group();
        var ligandsGroup = new THREE.Group();
        var bondsGroup = new THREE.Group();
        var cloudGroup = new THREE.Group();

        function addBondCylinder(vStart, vEnd, radius, colorHex) {
          var dir = new THREE.Vector3().subVectors(vEnd, vStart);
          var len = dir.length();
          var cylGeo = new THREE.CylinderGeometry(radius, radius, len, 20);
          var cylMesh = new THREE.Mesh(cylGeo, makePbrMaterial(colorHex || '#94a3b8', { layer: 'middle', metalness: 0.35, roughness: 0.22 }));
          cylMesh.position.copy(vStart).add(vEnd).multiplyScalar(0.5);
          cylMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          bondsGroup.add(cylMesh);
        }

        if (sub === 'nacl') {
          // 3x3x3 NaCl Face-Centered Cubic Crystal Lattice
          for (var ix = -1; ix <= 1; ix++) {
            for (var iy = -1; iy <= 1; iy++) {
              for (var iz = -1; iz <= 1; iz++) {
                var isCl = (Math.abs(ix + iy + iz) % 2 === 0);
                var pos = new THREE.Vector3(ix * 0.72, iy * 0.72, iz * 0.72);
                var ionMesh = new THREE.Mesh(
                  new THREE.IcosahedronGeometry(isCl ? 0.22 : 0.15, 3),
                  makePbrMaterial(isCl ? '#22c55e' : '#a855f7', { layer: isCl ? 'inner' : 'middle', roughness: 0.16, clearcoat: 0.85 })
                );
                ionMesh.position.copy(pos);
                if (isCl) centralGroup.add(ionMesh);
                else ligandsGroup.add(ionMesh);

                if (ix < 1) addBondCylinder(pos, new THREE.Vector3((ix + 1) * 0.72, iy * 0.72, iz * 0.72), 0.028, '#cbd5e1');
                if (iy < 1) addBondCylinder(pos, new THREE.Vector3(ix * 0.72, (iy + 1) * 0.72, iz * 0.72), 0.028, '#cbd5e1');
                if (iz < 1) addBondCylinder(pos, new THREE.Vector3(ix * 0.72, iy * 0.72, (iz + 1) * 0.72), 0.028, '#cbd5e1');
              }
            }
          }
        } else if (sub === 'atom') {
          // Quantum Atomic Model: Proton/Neutron Nucleus Cluster + 2p Dumbbell Orbitals + Electron Shells
          var nucleonOffsets = [
            [0,0,0], [0.14,0.08,0], [-0.14,0.08,0], [0,-0.15,0.08],
            [0,0.08,-0.14], [0.1,-0.1,-0.1], [-0.1,-0.08,0.12], [0.06,0.15,0.09]
          ];
          nucleonOffsets.forEach(function(no, nIdx) {
            var nucMesh = new THREE.Mesh(
              new THREE.IcosahedronGeometry(0.13, 2),
              makePbrMaterial(nIdx % 2 === 0 ? '#ef4444' : '#3b82f6', { layer: 'inner', roughness: 0.22, clearcoat: 0.7 })
            );
            nucMesh.position.set(no[0], no[1], no[2]);
            centralGroup.add(nucMesh);
          });

          // Electron shells & animated electrons
          for (var si = 0; si < 3; si++) {
            var ring = new THREE.Mesh(
              new THREE.TorusGeometry(1.35 + si * 0.22, 0.018, 12, 64),
              makePbrMaterial('#94a3b8', { layer: 'middle', metalness: 0.4, roughness: 0.2 })
            );
            ring.rotation.set(si * 0.95, si * 0.65, 0.4);
            bondsGroup.add(ring);

            var elec = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.09, 2),
              makePbrMaterial('#38bdf8', { layer: 'outer', roughness: 0.1 })
            );
            ligandsGroup.add(elec);
            (function(eMesh, radius, idx) {
              dynamicAnimCallbacks.push(function(t) {
                var a = t * (2.2 + idx * 0.5) + idx * 2.1;
                eMesh.position.set(Math.cos(a) * radius, Math.sin(a) * radius * 0.55, Math.sin(a) * radius * 0.75);
              });
            })(elec, 1.35 + si * 0.22, si);
          }
        } else {
          // H2O Bent (104.5°) or CH4 Tetrahedral (109.5°) CPK Ball-and-Stick + sp3 Lone Pair Lobes
          var centerOrigin = new THREE.Vector3(0, 0.15, 0);
          var cMesh = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.46, 4),
            makePbrMaterial(sub === 'ch4' ? '#334155' : (pCentral ? pCentral.color : '#ef4444'), { layer: 'inner', roughness: 0.15, clearcoat: 0.9 })
          );
          centralGroup.add(cMesh);

          var ligandCoords = sub === 'ch4'
            ? [
                new THREE.Vector3(0, 1.25, 0),
                new THREE.Vector3(1.04, -0.22, 0),
                new THREE.Vector3(-0.52, -0.22, 0.9),
                new THREE.Vector3(-0.52, -0.22, -0.9)
              ]
            : [
                new THREE.Vector3(-0.96, -0.48, 0.25),
                new THREE.Vector3(0.96, -0.48, -0.25)
              ];

          ligandCoords.forEach(function(lPos) {
            var hMesh = new THREE.Mesh(
              new THREE.IcosahedronGeometry(0.28, 3),
              makePbrMaterial('#f8fafc', { layer: 'middle', roughness: 0.18, clearcoat: 0.85 })
            );
            hMesh.position.copy(lPos).sub(new THREE.Vector3(-0.95, -0.5, 0.25));
            ligandsGroup.add(hMesh);
            addBondCylinder(centerOrigin, lPos, 0.065, '#cbd5e1');
          });
        }

        // Translucent Quantum Electron Cloud / Lone Pair Lobes
        var lobePts = [
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(0.18, 0.28),
          new THREE.Vector2(0.32, 0.62),
          new THREE.Vector2(0.22, 0.88),
          new THREE.Vector2(0.01, 0.96)
        ];
        for (var li = -1; li <= 1; li += 2) {
          var lobeMesh = new THREE.Mesh(
            new THREE.LatheGeometry(lobePts, 28),
            makePbrMaterial(pCloud ? pCloud.color : '#38bdf8', { layer: 'outer', transparent: true, opacity: 0.28, roughness: 0.15 })
          );
          lobeMesh.rotation.z = li * 0.55;
          lobeMesh.rotation.x = li * 0.35;
          cloudGroup.add(lobeMesh);
        }

        if (pCentral) { registerPartSubtree(centralGroup, pCentral); modelContentGroup.add(centralGroup); }
        if (pLigands) { registerPartSubtree(ligandsGroup, pLigands); modelContentGroup.add(ligandsGroup); }
        if (pBonds) { registerPartSubtree(bondsGroup, pBonds); modelContentGroup.add(bondsGroup); }
        if (pCloud) { registerPartSubtree(cloudGroup, pCloud); modelContentGroup.add(cloudGroup); }
      }

      // ----------------------------------------------------------------------
      // 4. PHYSICS: PROJECTILE FORCE VECTORS & FARADAY ELECTROMAGNETIC INDUCTION
      // ----------------------------------------------------------------------
      else if (asset.id === 'phys_motion_forces_lab') {
        var isFaraday = state.subModel === 'faraday_induction';
        var pBody = findPartById('body', 0);
        var pVx = findPartById('vx_vec', 1);
        var pVy = findPartById('vy_vec', 2);
        var pFg = findPartById('fg_vec', 3);

        function build3DArrow(length, radius, hexColor) {
          var arrGroup = new THREE.Group();
          var shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(radius, radius, length, 18),
            makePbrMaterial(hexColor, { layer: 'middle', metalness: 0.35, roughness: 0.25 })
          );
          shaft.position.y = length * 0.5;
          var head = new THREE.Mesh(
            new THREE.ConeGeometry(radius * 2.5, radius * 5.5, 20),
            makePbrMaterial(hexColor, { layer: 'middle', metalness: 0.35, roughness: 0.22 })
          );
          head.position.y = length + radius * 2.2;
          arrGroup.add(shaft);
          arrGroup.add(head);
          return arrGroup;
        }

        if (isFaraday) {
          // Faraday Electromagnetic Induction: Helical Copper Solenoid + Reciprocating N/S Magnet + Galvanometer
          var coilGroup = new THREE.Group();
          var helixPts = [];
          for (var hi = 0; hi <= 120; hi++) {
            var ht = hi / 120;
            var hAng = ht * Math.PI * 2 * 10;
            helixPts.push(new THREE.Vector3((ht - 0.5) * 1.9, Math.cos(hAng) * 0.58, Math.sin(hAng) * 0.58));
          }
          var coilTube = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 180, 0.042, 14, false),
            makePbrMaterial('#d97706', { layer: 'middle', metalness: 0.78, roughness: 0.22 })
          );
          coilGroup.add(coilTube);

          // Reciprocating Bar Magnet (North Red + South Blue)
          var magnetGroup = new THREE.Group();
          var nPole = new THREE.Mesh(
            new THREE.BoxGeometry(0.62, 0.34, 0.34),
            makePbrMaterial('#ef4444', { layer: 'inner', metalness: 0.45, roughness: 0.28 })
          );
          nPole.position.x = 0.31;
          var sPole = new THREE.Mesh(
            new THREE.BoxGeometry(0.62, 0.34, 0.34),
            makePbrMaterial('#2563eb', { layer: 'inner', metalness: 0.45, roughness: 0.28 })
          );
          sPole.position.x = -0.31;
          magnetGroup.add(nPole);
          magnetGroup.add(sPole);

          // Magnetic Flux Field Torus Loops
          var fluxGroup = new THREE.Group();
          for (var fl = 0; fl < 3; fl++) {
            var fluxLoop = new THREE.Mesh(
              new THREE.TorusGeometry(0.75 + fl * 0.22, 0.016, 12, 48),
              makePbrMaterial('#22c55e', { layer: 'outer', transparent: true, opacity: 0.55 })
            );
            fluxLoop.rotation.x = fl * (Math.PI / 3);
            fluxGroup.add(fluxLoop);
          }

          // Galvanometer Dial
          var galvGroup = new THREE.Group();
          var dialCyl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.36, 0.38, 0.14, 28),
            makePbrMaterial('#1e293b', { layer: 'outer', metalness: 0.6, roughness: 0.3 })
          );
          dialCyl.rotation.x = Math.PI / 2;
          var needle = build3DArrow(0.26, 0.018, '#f43f5e');
          needle.position.z = 0.08;
          galvGroup.add(dialCyl);
          galvGroup.add(needle);

          dynamicAnimCallbacks.push(function(t) {
            magnetGroup.position.x = Math.sin(t * 2.4) * 0.95;
            needle.rotation.z = Math.cos(t * 2.4) * 0.85;
          });

          if (pBody) { registerPartSubtree(magnetGroup, pBody); modelContentGroup.add(magnetGroup); }
          if (pVx) { registerPartSubtree(coilGroup, pVx); modelContentGroup.add(coilGroup); }
          if (pVy) { registerPartSubtree(fluxGroup, pVy); modelContentGroup.add(fluxGroup); }
          if (pFg) { registerPartSubtree(galvGroup, pFg); modelContentGroup.add(galvGroup); }
        } else {
          // Projectile Motion & Force Vectors 3D Apparatus
          var bodyGroup = new THREE.Group();
          // Metallic launcher cannon at (-1.45, -0.75, 0) + Parabolic trajectory arc
          var cannonBarrel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.18, 0.65, 24),
            makePbrMaterial('#475569', { layer: 'inner', metalness: 0.72, roughness: 0.25 })
          );
          cannonBarrel.position.set(-1.35, -0.55, 0);
          cannonBarrel.rotation.z = -Math.PI / 4;
          bodyGroup.add(cannonBarrel);

          var trajPts = [];
          for (var ti = 0; ti <= 32; ti++) {
            var tx = -1.25 + (ti / 32) * 2.6;
            var ty = -0.55 + (1 - Math.pow((tx - 0.05) / 1.3, 2)) * 1.15;
            trajPts.push(new THREE.Vector3(tx, ty, 0));
          }
          var trajTube = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trajPts), 64, 0.025, 12, false),
            makePbrMaterial('#38bdf8', { layer: 'outer', transparent: true, opacity: 0.65 })
          );
          bodyGroup.add(trajTube);

          var projCarriage = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.24, 2),
            makePbrMaterial(pBody ? pBody.color : '#f59e0b', { layer: 'inner', metalness: 0.45, roughness: 0.2, clearcoat: 0.7 })
          );
          bodyGroup.add(projCarriage);

          var vxGroup = new THREE.Group();
          var vxArrow = build3DArrow(0.85, 0.04, pVx ? pVx.color : '#22c55e');
          vxArrow.rotation.z = -Math.PI / 2;
          vxGroup.add(vxArrow);

          var vyGroup = new THREE.Group();
          var vyArrow = build3DArrow(0.75, 0.04, pVy ? pVy.color : '#38bdf8');
          vyGroup.add(vyArrow);

          var fgGroup = new THREE.Group();
          var fgArrow = build3DArrow(0.82, 0.042, pFg ? pFg.color : '#ef4444');
          fgArrow.rotation.z = Math.PI;
          fgGroup.add(fgArrow);

          if (pBody) { registerPartSubtree(bodyGroup, pBody); modelContentGroup.add(bodyGroup); }
          if (pVx) { registerPartSubtree(vxGroup, pVx); modelContentGroup.add(vxGroup); }
          if (pVy) { registerPartSubtree(vyGroup, pVy); modelContentGroup.add(vyGroup); }
          if (pFg) { registerPartSubtree(fgGroup, pFg); modelContentGroup.add(fgGroup); }
        }
      }

      // ----------------------------------------------------------------------
      // 5. ENGLISH LANGUAGE & VOCABULARY STUDIO (3D Grammar & Food Models)
      // ----------------------------------------------------------------------
      else if (asset.id === 'eng_language_interactive_studio') {
        var pPron1 = findPartById('pronoun_group_1', 0);
        var pPron2 = findPartById('pronoun_group_2', 1);
        var pLike = findPartById('verb_like_likes', 2);
        var pHave = findPartById('verb_have_has', 3);
        var pFoods = findPartById('vocab_foods', 4);
        var pDrinks = findPartById('vocab_drinks', 5);

        // Left: Subject Pronoun Pillars (I/You/We/They vs He/She/It)
        var pron1Group = new THREE.Group();
        var pron1Block = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.65, 0.55),
          makePbrMaterial(pPron1 ? pPron1.color : '#4f46e5', { layer: 'outer', roughness: 0.22, clearcoat: 0.7 })
        );
        pron1Group.add(pron1Block);
        var pron1Ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.42, 0.045, 16, 36),
          makePbrMaterial('#818cf8', { layer: 'outer', emissive: '#312e81' })
        );
        pron1Ring.position.z = 0.3;
        pron1Group.add(pron1Ring);

        var pron2Group = new THREE.Group();
        var pron2Block = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.65, 0.55),
          makePbrMaterial(pPron2 ? pPron2.color : '#7c3aed', { layer: 'outer', roughness: 0.22, clearcoat: 0.7 })
        );
        pron2Group.add(pron2Block);
        var pron2Badge = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 1),
          makePbrMaterial('#f43f5e', { layer: 'outer', emissive: '#881337' })
        );
        pron2Badge.position.set(0.35, 0.25, 0.32);
        pron2Group.add(pron2Badge);

        // Center: Verb Bridges (like / likes & have / has)
        var likeGroup = new THREE.Group();
        var likeHub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.48, 0.48, 0.32, 32),
          makePbrMaterial(pLike ? pLike.color : '#10b981', { layer: 'core', roughness: 0.18, clearcoat: 0.85 })
        );
        likeHub.rotation.x = Math.PI / 2;
        likeGroup.add(likeHub);
        var likeBridge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 1.8, 16),
          makePbrMaterial('#34d399', { layer: 'core' })
        );
        likeBridge.rotation.z = Math.PI / 2;
        likeGroup.add(likeBridge);

        var haveGroup = new THREE.Group();
        var haveHub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.48, 0.48, 0.32, 32),
          makePbrMaterial(pHave ? pHave.color : '#f59e0b', { layer: 'core', roughness: 0.18, clearcoat: 0.85 })
        );
        haveHub.rotation.x = Math.PI / 2;
        haveGroup.add(haveHub);
        var haveBridge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 1.8, 16),
          makePbrMaterial('#fbbf24', { layer: 'core' })
        );
        haveBridge.rotation.z = Math.PI / 2;
        haveGroup.add(haveBridge);

        // Right Top: 3D Food Platter (3D Pizza, Soup Bowl, Sandwich)
        var foodsGroup = new THREE.Group();
        var pizzaCrust = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.58, 0.1, 32),
          makePbrMaterial('#f59e0b', { layer: 'inner', roughness: 0.4 })
        );
        var pizzaCheese = new THREE.Mesh(
          new THREE.CylinderGeometry(0.48, 0.48, 0.11, 32),
          makePbrMaterial('#fef08a', { layer: 'inner', roughness: 0.3 })
        );
        pizzaCheese.position.y = 0.02;
        foodsGroup.add(pizzaCrust);
        foodsGroup.add(pizzaCheese);
        for (var pep = 0; pep < 6; pep++) {
          var pepAng = (pep / 6) * Math.PI * 2;
          var pepMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16),
            makePbrMaterial('#ef4444', { layer: 'inner', roughness: 0.25 })
          );
          pepMesh.position.set(Math.cos(pepAng) * 0.26, 0.07, Math.sin(pepAng) * 0.26);
          foodsGroup.add(pepMesh);
        }
        var soupBowl = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 24, 16, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
          makePbrMaterial('#f8fafc', { layer: 'inner', roughness: 0.15, clearcoat: 0.9 })
        );
        soupBowl.position.set(0.55, 0.32, -0.35);
        foodsGroup.add(soupBowl);

        // Right Bottom: 3D Drinks & Fruits (Milk/Tea Cup, Apple, Banana)
        var drinksGroup = new THREE.Group();
        var cupBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.26, 0.68, 28),
          makePbrMaterial(pDrinks ? pDrinks.color : '#06b6d4', { layer: 'inner', roughness: 0.12, clearcoat: 0.9 })
        );
        drinksGroup.add(cupBody);
        var cupHandle = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.045, 14, 28, Math.PI),
          makePbrMaterial('#06b6d4', { layer: 'inner' })
        );
        cupHandle.rotation.z = -Math.PI / 2;
        cupHandle.position.set(0.3, 0, 0);
        drinksGroup.add(cupHandle);
        var appleFruit = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 24, 24),
          makePbrMaterial('#ef4444', { layer: 'inner', roughness: 0.2, clearcoat: 0.85 })
        );
        appleFruit.position.set(-0.52, -0.1, 0.25);
        drinksGroup.add(appleFruit);

        if (pPron1) { registerPartSubtree(pron1Group, pPron1); modelContentGroup.add(pron1Group); }
        if (pPron2) { registerPartSubtree(pron2Group, pPron2); modelContentGroup.add(pron2Group); }
        if (pLike) { registerPartSubtree(likeGroup, pLike); modelContentGroup.add(likeGroup); }
        if (pHave) { registerPartSubtree(haveGroup, pHave); modelContentGroup.add(haveGroup); }
        if (pFoods) { registerPartSubtree(foodsGroup, pFoods); modelContentGroup.add(foodsGroup); }
        if (pDrinks) { registerPartSubtree(drinksGroup, pDrinks); modelContentGroup.add(drinksGroup); }
      }

      // ----------------------------------------------------------------------
      // 6. ARABIC GRAMMAR & SYNTAX STUDIO
      // ----------------------------------------------------------------------
      else if (asset.id === 'ar_grammar_syntax_studio') {
        var pAr1 = findPartById('ar_pillar_1', 0);
        var pAr2 = findPartById('ar_pillar_2', 1);
        var pAr3 = findPartById('ar_complements', 2);

        var ar1Group = new THREE.Group();
        var ar1Col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.48, 1.55, 24),
          makePbrMaterial(pAr1 ? pAr1.color : '#059669', { layer: 'core', roughness: 0.22, clearcoat: 0.7 })
        );
        ar1Group.add(ar1Col);

        var ar2Group = new THREE.Group();
        var ar2Col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.48, 1.55, 24),
          makePbrMaterial(pAr2 ? pAr2.color : '#d97706', { layer: 'core', roughness: 0.22, clearcoat: 0.7 })
        );
        ar2Group.add(ar2Col);
        var arArch = new THREE.Mesh(
          new THREE.TorusGeometry(0.9, 0.08, 16, 36, Math.PI),
          makePbrMaterial('#10b981', { layer: 'core' })
        );
        arArch.position.set(-0.9, 0.78, 0);
        ar2Group.add(arArch);

        var ar3Group = new THREE.Group();
        var ar3Oct = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55, 1),
          makePbrMaterial(pAr3 ? pAr3.color : '#2563eb', { layer: 'outer', roughness: 0.2, clearcoat: 0.75 })
        );
        ar3Group.add(ar3Oct);

        if (pAr1) { registerPartSubtree(ar1Group, pAr1); modelContentGroup.add(ar1Group); }
        if (pAr2) { registerPartSubtree(ar2Group, pAr2); modelContentGroup.add(ar2Group); }
        if (pAr3) { registerPartSubtree(ar3Group, pAr3); modelContentGroup.add(ar3Group); }
      }

      // ----------------------------------------------------------------------
      // 7. MATHEMATICS: 3D EUCLIDEAN SOLIDS, CONIC SECTIONS & COORDINATE AXES
      // ----------------------------------------------------------------------
      else {
        var mathSub = state.subModel || 'parabola_solid';
        var pVertex = findPartById('vertex_apex', 0);
        var pBase = findPartById('base_plane', 1);
        var pLateral = findPartById('lateral_surface', 2);
        var pAxis = findPartById('axis_symmetry', 3);

        var vertexGroup = new THREE.Group();
        var baseGroup = new THREE.Group();
        var lateralGroup = new THREE.Group();
        var axisGroup = new THREE.Group();

        // Apex Beacon Marker
        var apexBeacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.18, 1),
          makePbrMaterial(pVertex ? pVertex.color : '#f43f5e', { layer: 'inner', roughness: 0.15, clearcoat: 0.8 })
        );
        vertexGroup.add(apexBeacon);

        // Base Disk + Intersecting Cross-Section Plane
        var baseDisk = new THREE.Mesh(
          new THREE.CylinderGeometry(1.12, 1.12, 0.08, mathSub === 'pyramid' ? 4 : 48),
          makePbrMaterial(pBase ? pBase.color : '#38bdf8', { layer: 'outer', roughness: 0.25 })
        );
        if (mathSub === 'pyramid') baseDisk.rotation.y = Math.PI / 4;
        baseGroup.add(baseDisk);

        var secPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(2.3, 1.6),
          makePbrMaterial('#38bdf8', { layer: 'outer', transparent: true, opacity: 0.26, noClip: true })
        );
        secPlane.rotation.set(Math.PI / 3.2, 0.25, 0);
        secPlane.position.y = 0.85;
        baseGroup.add(secPlane);

        // Lateral 3D Solid Surface (Paraboloid / Cylinder-Cone / Square Pyramid)
        var solidGeo;
        if (mathSub === 'pyramid') {
          solidGeo = new THREE.ConeGeometry(1.12, 1.9, 4, 1, true);
        } else if (mathSub === 'cylinder_cone') {
          solidGeo = new THREE.CylinderGeometry(0.65, 1.12, 1.9, 44, 1, true);
        } else {
          var paraPts = [];
          for (var pi = 0; pi <= 24; pi++) {
            var pt = pi / 24;
            paraPts.push(new THREE.Vector2(Math.sqrt(pt) * 1.12, (1 - pt) * 1.9 - 0.95));
          }
          solidGeo = new THREE.LatheGeometry(paraPts, 44);
        }
        var solidMesh = new THREE.Mesh(
          solidGeo,
          makePbrMaterial(pLateral ? pLateral.color : '#a855f7', { layer: 'middle', transparent: true, opacity: 0.68, roughness: 0.2, clearcoat: 0.7 })
        );
        if (mathSub === 'pyramid') solidMesh.rotation.y = Math.PI / 4;
        lateralGroup.add(solidMesh);

        // Wireframe Edge Overlay for Geometric Precision
        var wireMesh = new THREE.LineSegments(
          new THREE.WireframeGeometry(solidGeo),
          new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.22 })
        );
        if (mathSub === 'pyramid') wireMesh.rotation.y = Math.PI / 4;
        lateralGroup.add(wireMesh);

        // 3D X, Y, Z Orthogonal Coordinate Axes
        var yAxisCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 2.5, 14),
          makePbrMaterial(pAxis ? pAxis.color : '#22c55e', { layer: 'inner' })
        );
        var xAxisCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.02, 2.4, 14),
          makePbrMaterial('#38bdf8', { layer: 'inner' })
        );
        xAxisCyl.rotation.z = Math.PI / 2;
        var zAxisCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.02, 2.4, 14),
          makePbrMaterial('#f59e0b', { layer: 'inner' })
        );
        zAxisCyl.rotation.x = Math.PI / 2;
        axisGroup.add(yAxisCyl);
        axisGroup.add(xAxisCyl);
        axisGroup.add(zAxisCyl);

        if (pVertex) { registerPartSubtree(vertexGroup, pVertex); modelContentGroup.add(vertexGroup); }
        if (pBase) { registerPartSubtree(baseGroup, pBase); modelContentGroup.add(baseGroup); }
        if (pLateral) { registerPartSubtree(lateralGroup, pLateral); modelContentGroup.add(lateralGroup); }
        if (pAxis) { registerPartSubtree(axisGroup, pAxis); modelContentGroup.add(axisGroup); }
      }

      syncModelStateAndClipping();
    }

    // Load external or user-provided GLB/glTF 3D model with full error resilience
    function loadGlbModelFromUrl(url, displayLabel) {
      if (!THREE || !GLTFLoaderClass || !modelContentGroup) {
        renderInteractive2DFallback('تعذر تحميل ملف المجسم الخارجي (' + (displayLabel || 'GLB') + ') — تم تفعيل المخطط العلمي التفاعلي البديل.');
        return;
      }
      try {
        setLoadingProgress(45, 'جاري تحميل الأصل ثلاثي الأبعاد: ' + (displayLabel || 'Model.glb') + '...');
        var loader = new GLTFLoaderClass();
        loader.load(
          url,
          function(gltf) {
            customGlbGroup = gltf.scene;
            // Auto-center and normalize scale to fit studio stage
            var box = new THREE.Box3().setFromObject(customGlbGroup);
            var size = box.getSize(new THREE.Vector3());
            var center = box.getCenter(new THREE.Vector3());
            var maxDim = Math.max(size.x, size.y, size.z, 0.001);
            var normScale = 2.4 / maxDim;
            customGlbGroup.scale.setScalar(normScale);
            customGlbGroup.position.sub(center.multiplyScalar(normScale));

            clickableMeshes = [];
            var meshIdx = 0;
            customGlbGroup.traverse(function(child) {
              if (child.isMesh) {
                if (hasParts) {
                  var mappedPart = asset.parts[meshIdx % asset.parts.length];
                  child.userData.partId = mappedPart.id;
                  child.userData.layer = mappedPart.layer || 'inner';
                  meshIdx++;
                }
                if (child.material) {
                  child.material.clippingPlanes = state.crossSection && clipPlane ? [clipPlane] : [];
                }
                clickableMeshes.push(child);
              }
            });

            if (gltf.animations && gltf.animations.length > 0) {
              gltfMixer = new THREE.AnimationMixer(customGlbGroup);
              gltf.animations.forEach(function(clip) {
                gltfMixer.clipAction(clip).play();
              });
            }

            state.customGlbName = displayLabel || 'Model.glb';
            setLoadingProgress(100, 'اكتمل تحميل المجسم بنجاح');
            rebuildProceduralModel();
            updateInspector();
          },
          function(xhr) {
            if (xhr && xhr.total > 0) {
              var pct = Math.min(95, Math.round((xhr.loaded / xhr.total) * 100));
              setLoadingProgress(pct, 'جاري تنزيل بيانات المجسم (' + pct + '%)...');
            }
          },
          function() {
            // Phase 11 Edge Case 1: Asset Load Failure -> Graceful Interactive Fallback
            customGlbGroup = null;
            setLoadingProgress(100, '');
            renderInteractive2DFallback('تعذر تحميل ملف الأصل ثلاثي الأبعاد (' + (displayLabel || url) + ') بسبب خطأ في المصدر أو الشبكة — تم تفعيل المخطط التفاعلي البديل 2D مع كامل التسميات.');
          }
        );
      } catch (e) {
        renderInteractive2DFallback('حدث خطأ أثناء قراءة ملف المجسم — تم تفعيل المخطط التفاعلي البديل 2D لضمان استمرار الدرس.');
      }
    }

    function syncModelStateAndClipping() {
      if (!THREE || !modelContentGroup) return;
      var maxExplode = (identity.proportions && identity.proportions.explodeMaxDistance) ? identity.proportions.explodeMaxDistance : 1.35;

      Object.keys(partAnchors).forEach(function(partId) {
        var grp = partAnchors[partId];
        if (!grp) return;
        var layer = grp.userData.layer || 'inner';
        var isLayerVisible = (state.layerFilter === 'all' || state.layerFilter === layer);
        grp.visible = isLayerVisible;

        if (grp.userData.basePos && grp.userData.explodeVec) {
          grp.position.copy(grp.userData.basePos).addScaledVector(grp.userData.explodeVec, state.explode * maxExplode);
        }
      });

      if (clipPlane) {
        clipPlane.constant = state.clipOffset;
      }
      if (clipCapHelper) {
        clipCapHelper.visible = Boolean(state.crossSection);
        clipCapHelper.position.z = state.clipOffset;
      }

      modelContentGroup.traverse(function(child) {
        if (child.isMesh && child.material) {
          var isNoClip = child.userData && child.userData.noClip;
          child.material.clippingPlanes = (state.crossSection && clipPlane && !isNoClip) ? [clipPlane] : [];
          var partId = child.userData.partId;
          var isSelected = state.selectedPart && state.selectedPart.id === partId;
          var isHovered = state.hoveredPartId === partId;
          if (child.material.emissive) {
            if (isSelected) {
              child.material.emissive.set(identity.palette.emissiveSelectHex || '#0284c7');
              child.material.emissiveIntensity = 0.42;
            } else if (isHovered) {
              child.material.emissive.set(identity.palette.highlightColor || '#38bdf8');
              child.material.emissiveIntensity = 0.24;
            } else {
              child.material.emissive.setHex(0x000000);
              child.material.emissiveIntensity = 0;
            }
          }
        }
      });
    }

    // Phase 7: Clear Loading Indicator & Interactive 2D Scientific Fallback
    function setLoadingProgress(percent, messageAr) {
      if (loadingFillEl) loadingFillEl.style.width = Math.max(10, Math.min(100, percent)) + '%';
      if (loadingTextEl && messageAr) loadingTextEl.textContent = messageAr;
      if (loadingOverlay) {
        if (percent >= 100) {
          setTimeout(function() {
            loadingOverlay.classList.add('hidden');
          }, 180);
        } else {
          loadingOverlay.classList.remove('hidden');
        }
      }
    }

    function renderInteractive2DFallback(reasonAr) {
      if (!fallbackViewEl) return;
      state.fallbackActive = true;
      state.fallbackReasonAr = reasonAr || 'وضع العرض التفاعلي البديل ثنائي الأبعاد (2D SVG) لضمان استمرار التعلم بسلاسة.';
      fallbackViewEl.classList.add('active');
      if (canvas) canvas.style.display = 'none';
      if (labelsHost) labelsHost.style.display = 'none';
      if (loadingOverlay) loadingOverlay.classList.add('hidden');

      var fbToggleBtn = wrapper.querySelector('#byqFallbackToggleBtn');
      if (fbToggleBtn) {
        fbToggleBtn.classList.add('active');
        fbToggleBtn.textContent = 'العودة لـ 3D';
      }

      var partsSvgNodes = (asset.parts || []).map(function(p, idx) {
        var angle = (idx / Math.max(1, asset.parts.length)) * Math.PI * 2 - Math.PI / 2;
        var cx = Math.round(320 + Math.cos(angle) * 175);
        var cy = Math.round(165 + Math.sin(angle) * 98);
        var isSel = state.selectedPart && state.selectedPart.id === p.id;
        return '<g class="byq-fb-part-node" data-fb-part-idx="' + idx + '" style="cursor:pointer">' +
          '<line x1="320" y1="165" x2="' + cx + '" y2="' + cy + '" stroke="' + p.color + '" stroke-width="2" stroke-dasharray="4 3" opacity="0.75" />' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + (isSel ? 22 : 17) + '" fill="' + p.color + '" fill-opacity="' + (isSel ? '0.35' : '0.18') + '" stroke="' + p.color + '" stroke-width="' + (isSel ? '3' : '2') + '" />' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="' + p.color + '" />' +
          '<rect x="' + (cx - 72) + '" y="' + (cy + 22) + '" width="144" height="24" rx="7" fill="rgba(15,23,42,0.92)" stroke="' + p.color + '" stroke-width="1.2" />' +
          '<text x="' + cx + '" y="' + (cy + 38) + '" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="700" font-family="Tajawal, sans-serif">' + p.nameAr.slice(0, 22) + '</text>' +
        '</g>';
      }).join('');

      fallbackViewEl.innerHTML =
        '<div style="width:100%;max-width:660px;display:flex;flex-direction:column;align-items:center;gap:8px">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px;flex-wrap:wrap;padding:6px 12px;border-radius:10px;background:rgba(15,23,42,0.85);border:1px solid rgba(56,189,248,0.3);font-size:0.74rem">' +
            '<span style="color:#bae6fd;font-weight:700">✦ ' + state.fallbackReasonAr + '</span>' +
            '<button type="button" class="byq-tool-btn active" id="byqRetry3dBtn" style="height:26px;font-size:0.7rem">إعادة تشغيل المجسم 3D ⟲</button>' +
          '</div>' +
          '<svg viewBox="0 0 640 330" width="100%" height="260" style="max-height:46vh;overflow:visible">' +
            '<defs>' +
              '<radialGradient id="fbCenterGlow" cx="50%" cy="50%" r="50%">' +
                '<stop offset="0%" stop-color="#0284c7" stop-opacity="0.35"/>' +
                '<stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>' +
              '</radialGradient>' +
            '</defs>' +
            '<circle cx="320" cy="165" r="135" fill="url(#fbCenterGlow)" stroke="rgba(148,163,184,0.2)" stroke-dasharray="5 5" />' +
            '<circle cx="320" cy="165" r="46" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5" />' +
            '<text x="320" y="162" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700" font-family="Tajawal, sans-serif">النموذج العلمي</text>' +
            '<text x="320" y="179" text-anchor="middle" fill="#f8fafc" font-size="11" font-weight="800" font-family="Tajawal, sans-serif">' + (asset.titleAr || '').slice(0, 18) + '</text>' +
            partsSvgNodes +
          '</svg>' +
        '</div>';

      fallbackViewEl.querySelectorAll('[data-fb-part-idx]').forEach(function(nodeEl) {
        nodeEl.onclick = function(e) {
          e.stopPropagation();
          var idx = Number(nodeEl.getAttribute('data-fb-part-idx') || 0);
          if (asset.parts && asset.parts[idx]) {
            selectPart(asset.parts[idx]);
            renderInteractive2DFallback(state.fallbackReasonAr);
          }
        };
      });

      var retryBtn = fallbackViewEl.querySelector('#byqRetry3dBtn');
      if (retryBtn) {
        retryBtn.onclick = function() {
          disableFallbackAndRestore3D();
        };
      }
    }

    function disableFallbackAndRestore3D() {
      state.fallbackActive = false;
      if (fallbackViewEl) fallbackViewEl.classList.remove('active');
      if (canvas) canvas.style.display = 'block';
      if (labelsHost && state.showLabels) labelsHost.style.display = 'block';
      var fbToggleBtn = wrapper.querySelector('#byqFallbackToggleBtn');
      if (fbToggleBtn) {
        fbToggleBtn.classList.remove('active');
        fbToggleBtn.textContent = 'البديل 2D';
      }
      if (!renderer) {
        initThreeWebGLEngine();
      } else {
        rebuildProceduralModel();
      }
    }

    function applyQualitySettings(newQualityMode) {
      state.qualityMode = newQualityMode;
      if (newQualityMode === 'auto') {
        state.effectiveQuality = detectInitialQualityTier();
      } else {
        state.effectiveQuality = newQualityMode;
      }

      var dpr = window.devicePixelRatio || 1;
      var targetPixelRatio = 1.0;
      if (state.effectiveQuality === 'high') {
        targetPixelRatio = Math.min(dpr, 2.0);
      } else if (state.effectiveQuality === 'medium') {
        targetPixelRatio = Math.min(dpr, 1.35);
      } else {
        targetPixelRatio = Math.min(dpr, 0.9);
      }

      if (renderer) {
        renderer.setPixelRatio(targetPixelRatio);
        if (scene) {
          scene.environment = state.effectiveQuality === 'low' ? null : createStudioEnvironmentTexture(THREE);
        }
      }

      var qBtn = wrapper.querySelector('#byqQualityBtn');
      var qLabels = {
        auto: 'الجودة: تلقائي ⚡',
        high: 'الجودة: عالية ✨',
        medium: 'الجودة: متوسطة ⚖️',
        low: 'الجودة: اقتصادية 📱'
      };
      if (qBtn) qBtn.textContent = qLabels[state.qualityMode] || qLabels.auto;
      if (qualityBadgeEl) {
        var effLabels = { high: 'عالية PBR', medium: 'متوازنة للهواتف', low: 'اقتصادية سريعة' };
        qualityBadgeEl.textContent = 'WebGL · جودة ' + (effLabels[state.effectiveQuality] || 'متوازنة');
      }
    }

    function initThreeWebGLEngine() {
      if (state.engineInitialized && renderer) return;
      state.engineInitialized = true;
      setLoadingProgress(35, 'جاري تهيئة محرك WebGL الثلاثي الأبعاد...');

      if (!THREE) {
        renderInteractive2DFallback('تعذر تحميل مكتبة الرسوميات 3D — تم تفعيل المخطط العلمي التفاعلي البديل 2D.');
        return;
      }

      // Yield a frame so mobile UI remains 100% responsive
      requestAnimationFrame(function() {
        try {
          renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: state.effectiveQuality !== 'low',
            alpha: true,
            powerPreference: state.effectiveQuality === 'low' ? 'low-power' : 'high-performance'
          });

          canvas.addEventListener('webglcontextlost', function(ev) {
            ev.preventDefault();
            renderInteractive2DFallback('تم إيقاف سياق WebGL مؤقتاً لتوفير ذاكرة الهاتف — يعمل الآن البديل التفاعلي 2D.');
          }, false);

          applyQualitySettings(state.qualityMode);

          if (THREE.ACESFilmicToneMapping !== undefined) {
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = identity.lighting.exposure || 1.12;
          }
          renderer.localClippingEnabled = true;

          scene = new THREE.Scene();
          if (state.effectiveQuality !== 'low') {
            scene.environment = createStudioEnvironmentTexture(THREE);
          }

          var fov = (identity.proportions && identity.proportions.cameraFov) ? identity.proportions.cameraFov : 44;
          camera = new THREE.PerspectiveCamera(fov, 1.5, 0.1, 100);
          camera.position.set(0, 0.25, 5.2);

          clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), state.clipOffset);

          // 3-Point Domain-Tuned Studio Lighting Rig
          var keyLight = new THREE.DirectionalLight(
            identity.lighting.keyLightColor || '#ffffff',
            identity.lighting.keyLightIntensity || 2.3
          );
          var kp = identity.lighting.keyLightPos || [5, 8, 6];
          keyLight.position.set(kp[0], kp[1], kp[2]);
          scene.add(keyLight);

          var fillLight = new THREE.HemisphereLight(
            identity.lighting.fillLightSkyColor || '#bae6fd',
            identity.lighting.fillLightGroundColor || '#0f172a',
            identity.lighting.fillLightIntensity || 0.9
          );
          scene.add(fillLight);

          var rimLight = new THREE.DirectionalLight(
            identity.lighting.rimLightColor || '#38bdf8',
            identity.lighting.rimLightIntensity || 1.3
          );
          var rp = identity.lighting.rimLightPos || [-6, 4, -5];
          rimLight.position.set(rp[0], rp[1], rp[2]);
          scene.add(rimLight);

          // Soft Contact Shadow Pedestal under the 3D Model
          var shadowCanvas = document.createElement('canvas');
          shadowCanvas.width = 128;
          shadowCanvas.height = 128;
          var sctx = shadowCanvas.getContext('2d');
          if (sctx) {
            var sgrad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
            sgrad.addColorStop(0, 'rgba(0,0,0,' + (identity.shadows.contactShadowOpacity || 0.45) + ')');
            sgrad.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = sgrad;
            sctx.fillRect(0, 0, 128, 128);
          }
          var shadowTex = new THREE.CanvasTexture(shadowCanvas);
          var shadowPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(4.4, 4.4),
            new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
          );
          shadowPlane.rotation.x = -Math.PI / 2;
          shadowPlane.position.y = -1.65;
          scene.add(shadowPlane);

          rootGroup = new THREE.Group();
          modelContentGroup = new THREE.Group();
          rootGroup.add(modelContentGroup);

          // Visual Cross-Section Slice Plane Indicator Ring
          clipCapHelper = new THREE.Mesh(
            new THREE.RingGeometry(1.72, 1.78, 64),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
          );
          clipCapHelper.visible = false;
          rootGroup.add(clipCapHelper);

          scene.add(rootGroup);
          setLoadingProgress(75, 'جاري بناء الطبقات التشريحية والعلمية للمجسم...');

          requestAnimationFrame(function() {
            try {
              rebuildProceduralModel();
              setLoadingProgress(100, 'اكتمل تجهيز المجسم ثلاثي الأبعاد');
              if (asset.glbUrl) {
                loadGlbModelFromUrl(asset.glbUrl, asset.titleAr + '.glb');
              }
            } catch (buildErr) {
              setLoadingProgress(100, '');
              renderInteractive2DFallback('تم تفعيل المخطط التفاعلي البديل 2D لضمان استقرار العرض.');
            }
          });
        } catch (err) {
          renderer = null;
          renderInteractive2DFallback('الجهاز الحالي لا يدعم WebGL ثلاثي الأبعاد — تم تشغيل المخطط التفاعلي البديل 2D تلقائياً.');
        }
      });
    }

    // Phase 7: On-Demand / Lazy Loading via IntersectionObserver so 3D assets load only when needed
    if ('IntersectionObserver' in window && stageEl) {
      var stageObserver = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          state.isVisibleInViewport = entry.isIntersecting;
          if (entry.isIntersecting && !state.engineInitialized && !state.fallbackActive) {
            initThreeWebGLEngine();
          }
        });
      }, { rootMargin: '120px', threshold: 0.05 });
      stageObserver.observe(stageEl);
    } else {
      initThreeWebGLEngine();
    }

    // Wire Submodel Switcher
    wrapper.querySelectorAll('[data-submodel]').forEach(function(btn) {
      btn.onclick = function() {
        state.subModel = btn.getAttribute('data-submodel');
        customGlbGroup = null;
        state.customGlbName = '';
        wrapper.querySelectorAll('[data-submodel]').forEach(function(b) {
          b.classList.toggle('active', b === btn);
        });
        window.SFX.tap();
        rebuildProceduralModel();
        updateInspector();
      };
    });

    wrapper.querySelectorAll('[data-mode]').forEach(function(btn) {
      btn.onclick = function() {
        state.mode = btn.getAttribute('data-mode');
        state.quizFeedback = '';
        wrapper.querySelectorAll('[data-mode]').forEach(function(b) {
          b.classList.toggle('active', b === btn);
        });
        window.SFX.tap();
        updateInspector();
      };
    });

    wrapper.querySelectorAll('[data-tool]').forEach(function(btn) {
      btn.onclick = function() {
        var tool = btn.getAttribute('data-tool');
        window.SFX.tap();
        if (tool === 'rotate' || tool === 'pan') {
          state.interactionTool = tool;
          wrapper.querySelectorAll('[data-tool="rotate"], [data-tool="pan"]').forEach(function(b) {
            b.classList.toggle('active', b === btn);
          });
        } else if (tool === 'layers' && layersStrip) {
          var isOpen = layersStrip.classList.toggle('open');
          btn.classList.toggle('active', isOpen);
        } else if (tool === 'load-glb' && glbFileInput) {
          glbFileInput.click();
        }
      };
    });

    // Phase 7: Quality Level Cycle Button (Auto -> High -> Medium -> Low)
    var qualityCycleBtn = wrapper.querySelector('[data-quality-cycle]');
    if (qualityCycleBtn) {
      qualityCycleBtn.onclick = function() {
        window.SFX.tap();
        var order = ['auto', 'high', 'medium', 'low'];
        var nextQ = order[(order.indexOf(state.qualityMode) + 1) % order.length];
        applyQualitySettings(nextQ);
        rebuildProceduralModel();
      };
    }

    // Phase 7: Dedicated 3D Stage Fullscreen (Android Native + iOS Fixed Viewport Fallback)
    var stageFullBtn = wrapper.querySelector('[data-stage-fullscreen]');
    if (stageFullBtn && stageEl) {
      stageFullBtn.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        window.SFX.tap();
        var isFullNow = document.fullscreenElement === stageEl || stageEl.classList.contains('byq-stage-pseudo-fullscreen');
        if (isFullNow) {
          stageEl.classList.remove('byq-stage-pseudo-fullscreen');
          state.isStageFullscreen = false;
          stageFullBtn.classList.remove('active');
          stageFullBtn.textContent = 'ملء الشاشة ⛶';
          if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(function() {});
          }
        } else {
          stageEl.classList.add('byq-stage-pseudo-fullscreen');
          state.isStageFullscreen = true;
          stageFullBtn.classList.add('active');
          stageFullBtn.textContent = 'إنهاء ملء الشاشة ✕';
          if (stageEl.requestFullscreen) {
            stageEl.requestFullscreen().catch(function() {
              // iOS Safari/WebView fallback remains active via .byq-stage-pseudo-fullscreen
            });
          } else if (stageEl.webkitRequestFullscreen) {
            try { stageEl.webkitRequestFullscreen(); } catch (err) {}
          }
        }
        setTimeout(function() { window.dispatchEvent(new Event('resize')); }, 80);
      };
    }

    // Phase 7: Alternative On-Screen Control Pad (D-Pad + Zoom) with Tap & Hold-to-Repeat
    var dpadInterval = null;
    function stopDpadRepeat() {
      if (dpadInterval) {
        clearInterval(dpadInterval);
        dpadInterval = null;
      }
    }
    function stepDpadAction(action) {
      wakeHud();
      if (action === 'left') state.targetRotY -= 0.16;
      else if (action === 'right') state.targetRotY += 0.16;
      else if (action === 'up') state.targetRotX = Math.max(-1.35, state.targetRotX - 0.14);
      else if (action === 'down') state.targetRotX = Math.min(1.35, state.targetRotX + 0.14);
      else if (action === 'zoom-in') state.targetZoom = Math.min(2.2, state.targetZoom + 0.16);
      else if (action === 'zoom-out') state.targetZoom = Math.max(0.55, state.targetZoom - 0.16);
      else if (action === 'reset') {
        state.targetRotX = 0.24;
        state.targetRotY = 0.46;
        state.targetZoom = 1.0;
        state.targetPanX = 0;
        state.targetPanY = 0;
      }
    }
    wrapper.querySelectorAll('[data-dpad]').forEach(function(btn) {
      var act = btn.getAttribute('data-dpad');
      btn.addEventListener('pointerdown', function(e) {
        e.preventDefault();
        e.stopPropagation();
        window.SFX.tap();
        stepDpadAction(act);
        stopDpadRepeat();
        if (act !== 'reset') {
          dpadInterval = setInterval(function() {
            stepDpadAction(act);
          }, 95);
        }
      });
      btn.addEventListener('pointerup', stopDpadRepeat);
      btn.addEventListener('pointerleave', stopDpadRepeat);
      btn.addEventListener('pointercancel', stopDpadRepeat);
    });

    if (glbFileInput) {
      glbFileInput.onchange = function(e) {
        var file = e.target && e.target.files && e.target.files[0];
        if (!file) return;
        setLoadingProgress(40, 'جاري تحميل ملف المجسم ' + file.name + '...');
        var objUrl = URL.createObjectURL(file);
        loadGlbModelFromUrl(objUrl, file.name);
        setTimeout(function() { setLoadingProgress(100, 'تم تحميل المجسم بنجاح'); }, 450);
      };
    }

    wrapper.querySelectorAll('[data-anim]').forEach(function(btn) {
      btn.onclick = function() {
        var act = btn.getAttribute('data-anim');
        window.SFX.tap();
        if (act === 'toggle') {
          state.playing = !state.playing;
          btn.classList.toggle('active', state.playing);
          btn.textContent = state.playing ? 'إيقاف الحركة' : 'تشغيل الحركة';
        } else if (act === 'speed') {
          var curIdx = speedSteps.indexOf(state.speed);
          state.speed = speedSteps[(curIdx + 1) % speedSteps.length];
          btn.textContent = state.speed + 'x';
        }
      };
    });

    wrapper.querySelectorAll('[data-cam]').forEach(function(btn) {
      btn.onclick = function() {
        var act = btn.getAttribute('data-cam');
        window.SFX.tap();
        if (act === 'reset') {
          state.targetRotX = 0.24;
          state.targetRotY = 0.46;
          state.targetZoom = 1.0;
          state.targetPanX = 0;
          state.targetPanY = 0;
          state.explode = 0;
          state.crossSection = false;
          var expSl = wrapper.querySelector('.explode-slider');
          if (expSl) expSl.value = 0;
          var csBtn = wrapper.querySelector('[data-toggle="cross-section"]');
          if (csBtn) csBtn.classList.remove('active');
          syncModelStateAndClipping();
          updateInspector();
        } else if (act === 'zoom-in') {
          state.targetZoom = Math.min(2.2, state.targetZoom + 0.22);
        } else if (act === 'zoom-out') {
          state.targetZoom = Math.max(0.55, state.targetZoom - 0.22);
        }
      };
    });

    wrapper.querySelectorAll('[data-toggle]').forEach(function(btn) {
      btn.onclick = function() {
        var t = btn.getAttribute('data-toggle');
        window.SFX.tap();
        if (t === 'labels') {
          state.showLabels = !state.showLabels;
          btn.classList.toggle('active', state.showLabels);
          labelsHost.style.display = (state.showLabels && !state.fallbackActive) ? 'block' : 'none';
        } else if (t === 'info') {
          state.showInfo = !state.showInfo;
          btn.classList.toggle('active', state.showInfo);
          updateInspector();
        } else if (t === 'cross-section') {
          state.crossSection = !state.crossSection;
          btn.classList.toggle('active', state.crossSection);
          if (state.crossSection && layersStrip && !layersStrip.classList.contains('open')) {
            layersStrip.classList.add('open');
          }
          syncModelStateAndClipping();
          updateInspector();
        } else if (t === 'scroll-lock') {
          state.touchScrollLocked = !state.touchScrollLocked;
          btn.classList.toggle('active', state.touchScrollLocked);
          btn.textContent = state.touchScrollLocked ? 'قفل التمرير ✋' : 'تمرير الصفحة ↕️';
          if (stageEl) {
            stageEl.classList.toggle('scroll-unlocked', !state.touchScrollLocked);
          }
        } else if (t === 'fallback-2d') {
          if (state.fallbackActive) {
            disableFallbackAndRestore3D();
          } else {
            renderInteractive2DFallback('تم التبديل إلى المخطط التفاعلي البديل 2D (متوافق مع جميع الأجهزة والهواتف).');
          }
        }
      };
    });

    wrapper.querySelectorAll('[data-layer]').forEach(function(btn) {
      btn.onclick = function() {
        state.layerFilter = btn.getAttribute('data-layer');
        wrapper.querySelectorAll('[data-layer]').forEach(function(b) {
          b.classList.toggle('active', b === btn);
        });
        window.SFX.tap();
        syncModelStateAndClipping();
      };
    });

    var explodeSlider = wrapper.querySelector('.explode-slider');
    if (explodeSlider) {
      explodeSlider.oninput = function() {
        state.explode = Number(explodeSlider.value) / 100;
        syncModelStateAndClipping();
      };
    }

    var clipSlider = wrapper.querySelector('.clip-slider');
    if (clipSlider) {
      clipSlider.oninput = function() {
        state.clipOffset = (Number(clipSlider.value) / 100) * 1.4;
        if (!state.crossSection) {
          state.crossSection = true;
          var csBtn = wrapper.querySelector('[data-toggle="cross-section"]');
          if (csBtn) csBtn.classList.add('active');
        }
        syncModelStateAndClipping();
        updateInspector();
      };
    }

    // Phase 7: Pointer & Multi-Touch Orbit, Two-Finger Pinch Zoom, Two-Finger Pan & Scroll Conflict Prevention
    var dragging = false;
    var pointerDownPos = { x: 0, y: 0 };
    var lastPointer = { x: 0, y: 0 };
    var pinchDist = 0;
    var twoFingerMid = { x: 0, y: 0 };
    var activeTouchCount = 0;
    var projectedScreenCoords = {};
    var raycaster = THREE ? new THREE.Raycaster() : null;
    var pointerNdc = THREE ? new THREE.Vector2() : null;

    function pickPartViaRaycaster(clientX, clientY) {
      if (!raycaster || !camera || !clickableMeshes.length) return null;
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      var hits = raycaster.intersectObjects(clickableMeshes, true);
      for (var i = 0; i < hits.length; i++) {
        var hitObj = hits[i].object;
        if (!hitObj.visible) continue;
        if (state.crossSection && clipPlane && hits[i].point.distanceToPlane(clipPlane) < 0) {
          continue;
        }
        var partId = hitObj.userData && hitObj.userData.partId;
        if (partId) {
          return findPartById(partId, 0);
        }
      }
      return null;
    }

    canvas.addEventListener('pointerdown', function(e) {
      if (e.pointerType === 'touch' && !state.touchScrollLocked) return;
      dragging = true;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastPointer = { x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });

    canvas.addEventListener('pointermove', function(e) {
      if (activeTouchCount >= 2) return; // Handled by 2-finger pinch/pan touch handler
      if (!dragging) {
        if (e.pointerType === 'mouse') {
          var hovPart = pickPartViaRaycaster(e.clientX, e.clientY);
          var nextHovId = hovPart ? hovPart.id : null;
          if (nextHovId !== state.hoveredPartId) {
            state.hoveredPartId = nextHovId;
            canvas.style.cursor = nextHovId ? 'pointer' : 'grab';
            syncModelStateAndClipping();
          }
        }
        return;
      }
      var dx = e.clientX - lastPointer.x;
      var dy = e.clientY - lastPointer.y;
      lastPointer = { x: e.clientX, y: e.clientY };
      if (state.interactionTool === 'pan') {
        state.targetPanX += dx * 0.008;
        state.targetPanY -= dy * 0.008;
      } else {
        state.targetRotY += dx * 0.011;
        state.targetRotX = Math.max(-1.35, Math.min(1.35, state.targetRotX + dy * 0.011));
      }
    });

    function releaseDragAndPick(e) {
      if (!dragging) return;
      dragging = false;
      var moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved < 10 && hasParts && activeTouchCount <= 1) {
        var picked = pickPartViaRaycaster(e.clientX, e.clientY);
        if (picked) {
          selectPart(picked);
          syncModelStateAndClipping();
          return;
        }
        var rect = canvas.getBoundingClientRect();
        var cx = e.clientX - rect.left;
        var cy = e.clientY - rect.top;
        var bestPart = null;
        var bestDist = 52;
        asset.parts.forEach(function(p) {
          var sc = projectedScreenCoords[p.id];
          if (!sc || !sc.visible) return;
          var d = Math.hypot(cx - sc.x, cy - sc.y);
          if (d < bestDist) {
            bestDist = d;
            bestPart = p;
          }
        });
        if (bestPart) {
          selectPart(bestPart);
          syncModelStateAndClipping();
        }
      }
    }

    canvas.addEventListener('pointerup', releaseDragAndPick);
    canvas.addEventListener('pointercancel', function() { dragging = false; });

    canvas.addEventListener('wheel', function(e) {
      e.preventDefault();
      state.targetZoom = Math.max(0.55, Math.min(2.2, state.targetZoom - e.deltaY * 0.001));
    }, { passive: false });

    // Dedicated Android & iOS Touch Handlers (1-finger orbit + 2-finger pinch zoom & pan + scroll lock)
    canvas.addEventListener('touchstart', function(e) {
      activeTouchCount = e.touches.length;
      if (e.touches.length === 2) {
        e.preventDefault();
        dragging = false;
        pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        twoFingerMid = {
          x: (e.touches[0].clientX + e.touches[1].clientX) * 0.5,
          y: (e.touches[0].clientY + e.touches[1].clientY) * 0.5
        };
      } else if (e.touches.length === 1 && state.touchScrollLocked) {
        // Prevent outer page pull-to-refresh or scroll hijack while rotating 3D model
        e.preventDefault();
      }
    }, { passive: false });

    canvas.addEventListener('touchmove', function(e) {
      activeTouchCount = e.touches.length;
      if (e.touches.length === 2 && pinchDist > 0) {
        e.preventDefault();
        var newDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        var ratio = newDist / Math.max(10, pinchDist);
        state.targetZoom = Math.max(0.55, Math.min(2.3, state.targetZoom * ratio));
        pinchDist = newDist;

        var newMidX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        var newMidY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
        state.targetPanX += (newMidX - twoFingerMid.x) * 0.006;
        state.targetPanY -= (newMidY - twoFingerMid.y) * 0.006;
        twoFingerMid = { x: newMidX, y: newMidY };
      } else if (e.touches.length === 1 && state.touchScrollLocked) {
        e.preventDefault();
      }
    }, { passive: false });

    canvas.addEventListener('touchend', function(e) {
      activeTouchCount = e.touches ? e.touches.length : 0;
      if (activeTouchCount < 2) pinchDist = 0;
    }, { passive: true });

    var lastFrameTime = performance.now();
    var animTime = 0;
    var lowFpsFrameCounter = 0;

    function render3DLoop() {
      requestAnimationFrame(render3DLoop);

      // Phase 7 & 10: Keep UI responsive and save GPU/CPU by pausing 3D render when offscreen, hidden, on another page, or in fallback mode
      var parentPageSection = hostEl ? hostEl.closest('.page, .page-sheet') : null;
      var isParentPageActive = !parentPageSection || parentPageSection.classList.contains('active');
      if (document.hidden || !state.isVisibleInViewport || !isParentPageActive || state.fallbackActive || !renderer) {
        lastFrameTime = performance.now();
        return;
      }

      var now = performance.now();
      var rawElapsedMs = now - lastFrameTime;

      // In low-power quality mode, cap framerate to ~30fps to prevent mobile heating/freezing
      if (state.effectiveQuality === 'low' && rawElapsedMs < 30) {
        return;
      }

      var dt = Math.min(rawElapsedMs / 1000, 0.1);
      lastFrameTime = now;

      // Auto FPS Governor: automatically step down quality if device struggles (<24 FPS sustained)
      if (state.qualityMode === 'auto' && rawElapsedMs > 44 && rawElapsedMs < 250) {
        lowFpsFrameCounter++;
        if (lowFpsFrameCounter > 38) {
          lowFpsFrameCounter = 0;
          if (state.effectiveQuality === 'high') {
            state.effectiveQuality = 'medium';
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
          } else if (state.effectiveQuality === 'medium') {
            state.effectiveQuality = 'low';
            renderer.setPixelRatio(0.9);
            if (scene) scene.environment = null;
          }
        }
      } else if (rawElapsedMs < 24 && lowFpsFrameCounter > 0) {
        lowFpsFrameCounter--;
      }

      var rect = canvas.parentElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      var w = rect.width;
      var h = rect.height;

      var damping = 1 - Math.exp(-8 * dt);
      if (state.playing && !dragging && activeTouchCount === 0) {
        state.targetRotY += 0.32 * dt * state.speed;
      }
      if (state.playing) {
        animTime += dt * state.speed;
        if (gltfMixer) gltfMixer.update(dt * state.speed);
        for (var cb = 0; cb < dynamicAnimCallbacks.length; cb++) {
          dynamicAnimCallbacks[cb](animTime);
        }
      }

      state.rotX += (state.targetRotX - state.rotX) * damping;
      state.rotY += (state.targetRotY - state.rotY) * damping;
      state.zoom += (state.targetZoom - state.zoom) * damping;
      state.panX += (state.targetPanX - state.panX) * damping;
      state.panY += (state.targetPanY - state.panY) * damping;

      if (renderer && scene && camera && rootGroup) {
        if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }

        camera.position.set(0, 0.25, 5.2 / Math.max(0.45, state.zoom));
        camera.lookAt(0, 0, 0);

        rootGroup.rotation.x = state.rotX;
        rootGroup.rotation.y = state.rotY;
        rootGroup.position.set(state.panX, state.panY, 0);

        renderer.render(scene, camera);

        // Project 3D Part Anchors to 2D Screen Coordinates for Floating Labels
        if (hasParts) {
          var worldVec = new THREE.Vector3();
          asset.parts.forEach(function(part) {
            var anchor = partAnchors[part.id];
            var isLayerMatch = (state.layerFilter === 'all' || part.layer === state.layerFilter);
            if (!isLayerMatch) {
              projectedScreenCoords[part.id] = { visible: false };
              return;
            }
            if (anchor) {
              anchor.getWorldPosition(worldVec);
            } else {
              worldVec.set(part.pos[0], part.pos[1], part.pos[2]);
              worldVec.applyMatrix4(rootGroup.matrixWorld);
            }
            worldVec.project(camera);
            var sx = (worldVec.x * 0.5 + 0.5) * w;
            var sy = (-(worldVec.y * 0.5) + 0.5) * h;
            projectedScreenCoords[part.id] = {
              x: sx,
              y: sy,
              visible: worldVec.z < 1.0 && sx >= 16 && sx <= w - 16 && sy >= 16 && sy <= h - 16
            };
          });
        }
      }

      if (hasParts) {
        asset.parts.forEach(function(part) {
          var lbl = labelEls[part.id];
          if (!lbl) return;
          var sc = projectedScreenCoords[part.id];
          if (!sc || !sc.visible || !state.showLabels || state.fallbackActive) {
            lbl.style.display = 'none';
            return;
          }
          lbl.style.display = 'flex';
          lbl.style.left = sc.x + 'px';
          lbl.style.top = (sc.y - 24) + 'px';

          var isSelected = state.selectedPart && state.selectedPart.id === part.id;
          lbl.classList.toggle('selected', Boolean(isSelected));

          if (state.mode === 'discover' && !window.discoveredParts[part.id]) {
            lbl.classList.add('undiscovered');
            lbl.innerHTML = '<span>؟</span><span>اكتشف الجزء</span>';
          } else if (state.mode === 'quiz') {
            lbl.classList.remove('undiscovered');
            lbl.innerHTML = '<span>اختر</span>';
          } else {
            lbl.classList.remove('undiscovered');
            lbl.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;background:' + part.color + '"></span><span>' + part.nameAr + '</span>';
          }
        });
      }
    }

    window.byqStudioController = {
      triggerAssetLoadFailure: function() {
        renderInteractive2DFallback('تعذر تحميل ملف الأصل ثلاثي الأبعاد (Model.glb) — تم تفعيل المخطط العلمي التفاعلي البديل 2D مع إمكانية النقر على جميع الأجزاء.');
      },
      triggerDeviceUnsupportedWebGL: function() {
        applyQualitySettings('low');
        renderInteractive2DFallback('الجهاز الحالي لا يدعم WebGL أو يعاني من ضعف المعالج الرسومي للهاتف — تم التحويل تلقائياً للوضع التفاعلي الخفيف لمنع تجمد الجهاز.');
      },
      triggerLowEndMobileGovernor: function() {
        applyQualitySettings('low');
        disableFallbackAndRestore3D();
      },
      restoreNormal3D: function() {
        applyQualitySettings('auto');
        disableFallbackAndRestore3D();
      }
    };

    updateInspector();
    render3DLoop();
  }

  // ============================================================================
  // PHASE 5 & 6: INTERACTIVE 2D SVG VECTOR STUDIO (ZOOM, PAN, LAYER/LABEL TOGGLES)
  // ============================================================================
  function mountInteractiveSvgStudio(hostEl, cv) {
    if (!hostEl || !cv || hostEl.getAttribute('data-svg-mounted') === 'true') return;
    hostEl.setAttribute('data-svg-mounted', 'true');

    var svgState = {
      zoom: 1.0,
      panX: 0,
      panY: 0,
      showLabels: true,
      showGrid: true,
      activeIdx: 0
    };

    var identity = VISUAL_IDENTITY || {
      nameAr: 'الهوية البصرية العلمية الموحدة',
      backgrounds: { stageGradientCss: 'radial-gradient(circle at 50% 35%, #1e293b 0%, #0f172a 85%)' }
    };

    hostEl.innerHTML =
      '<div class="byq-adaptive-split">' +
        '<div class="byq-visual-column">' +
          '<div class="byq-canvas-stage hud-active" style="height:440px;background:' + (identity.backgrounds ? identity.backgrounds.stageGradientCss : '#0f172a') + ';display:flex;align-items:center;justify-content:center;overflow:hidden">' +
            '<div class="byq-svg-transform-layer" style="width:94%;height:88%;display:flex;align-items:center;justify-content:center;transition:transform 0.12s ease-out;cursor:grab">' +
              cv.svgMarkup +
            '</div>' +
            '<div class="byq-viewport-hud">' +
              '<div class="byq-hud-top-row">' +
                '<div class="byq-tool-dock">' +
                  '<button type="button" class="byq-tool-btn" data-svg-act="zoom-in">تقريب ＋</button>' +
                  '<button type="button" class="byq-tool-btn" data-svg-act="zoom-out">تبعيد －</button>' +
                  '<button type="button" class="byq-tool-btn active" data-svg-act="toggle-labels">إظهار التسميات</button>' +
                  '<button type="button" class="byq-tool-btn active" data-svg-act="toggle-grid">الشبكة المرجعية</button>' +
                  '<button type="button" class="byq-tool-btn" data-svg-act="reset">إعادة ضبط 100%</button>' +
                '</div>' +
                '<div class="byq-tool-dock">' +
                  '<span style="font-size:0.72rem;padding:3px 8px;color:#fbbf24;font-weight:700">✦ رسم متجهي SVG تفاعلي (' + identity.nameAr + ')</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="byq-context-column">' +
          '<div class="byq-part-inspector" id="byqSvgNodeInspector"></div>' +
          '<div class="byq-parts-index">' +
            '<span class="byq-setting-label">عناصر وطبقات الرسم المتجهي (SVG):</span>' +
            cv.interactiveNodes.map(function(node, idx) {
              return '<button type="button" class="byq-part-row-btn' + (idx === 0 ? ' active' : '') + '" data-svg-node-btn="' + idx + '">' +
                '<span>' + (idx + 1) + '. ' + node.labelAr + '</span>' +
                '<span style="font-size:0.72rem;color:var(--byq-accent)">' + node.roleAr + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';

    var transformLayer = hostEl.querySelector('.byq-svg-transform-layer');
    var svgInspector = hostEl.querySelector('#byqSvgNodeInspector');

    function applySvgTransform() {
      if (!transformLayer) return;
      transformLayer.style.transform = 'translate(' + svgState.panX + 'px, ' + svgState.panY + 'px) scale(' + svgState.zoom + ')';
    }

    function selectSvgNode(idx) {
      svgState.activeIdx = idx;
      var node = cv.interactiveNodes[idx] || cv.interactiveNodes[0];
      if (!node || !svgInspector) return;

      svgInspector.innerHTML =
        '<div class="byq-part-inspector-head">' +
          '<div class="byq-part-title">' +
            '<span>' + node.labelAr + '</span>' +
            '<span class="byq-part-en">' + node.roleAr + '</span>' +
          '</div>' +
          '<button type="button" class="byq-icon-btn" id="speakSvgNodeBtn" title="استمع للشرح">' + ICONS.soundOn + '</button>' +
        '</div>' +
        '<p class="byq-part-desc">' + node.detailAr + '</p>' +
        '<div class="byq-part-func">' + SMART_SELECTION.verificationBadgeDetailAr + '</div>';

      var spkBtn = svgInspector.querySelector('#speakSvgNodeBtn');
      if (spkBtn) {
        spkBtn.onclick = function() {
          window.speak(node.labelAr + '. ' + node.roleAr + '. ' + node.detailAr, 'ar');
        };
      }

      hostEl.querySelectorAll('[data-svg-node-btn]').forEach(function(b, bIdx) {
        b.classList.toggle('active', bIdx === idx);
      });
    }

    hostEl.querySelectorAll('[data-svg-act]').forEach(function(btn) {
      btn.onclick = function() {
        var act = btn.getAttribute('data-svg-act');
        window.SFX.tap();
        if (act === 'zoom-in') {
          svgState.zoom = Math.min(2.4, svgState.zoom + 0.25);
          applySvgTransform();
        } else if (act === 'zoom-out') {
          svgState.zoom = Math.max(0.65, svgState.zoom - 0.25);
          applySvgTransform();
        } else if (act === 'reset') {
          svgState.zoom = 1.0;
          svgState.panX = 0;
          svgState.panY = 0;
          applySvgTransform();
        } else if (act === 'toggle-labels') {
          svgState.showLabels = !svgState.showLabels;
          btn.classList.toggle('active', svgState.showLabels);
          hostEl.querySelectorAll('svg text').forEach(function(tEl) {
            tEl.style.display = svgState.showLabels ? '' : 'none';
          });
        } else if (act === 'toggle-grid') {
          svgState.showGrid = !svgState.showGrid;
          btn.classList.toggle('active', svgState.showGrid);
          var gLayer = hostEl.querySelector('[data-svg-layer="reference-grid"]');
          if (gLayer) gLayer.style.display = svgState.showGrid ? '' : 'none';
        }
      };
    });

    hostEl.querySelectorAll('[data-svg-node-btn], .byq-svg-node').forEach(function(el) {
      el.addEventListener('click', function(e) {
        e.stopPropagation();
        var idx = Number(el.getAttribute('data-svg-node-btn') || el.getAttribute('data-node-idx') || 0);
        window.SFX.tap();
        window.conceptMastery.exploration3d = true;
        selectSvgNode(idx);
      });
    });

    var svgDragging = false;
    var svgLast = { x: 0, y: 0 };
    if (transformLayer) {
      transformLayer.addEventListener('pointerdown', function(e) {
        svgDragging = true;
        svgLast = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener('pointermove', function(e) {
        if (!svgDragging) return;
        svgState.panX += (e.clientX - svgLast.x);
        svgState.panY += (e.clientY - svgLast.y);
        svgLast = { x: e.clientX, y: e.clientY };
        applySvgTransform();
      });
      window.addEventListener('pointerup', function() {
        svgDragging = false;
      });
    }

    selectSvgNode(0);
  }

  // Interactive Comparison Studio
  function mountComparisonStudio(hostEl, asset) {
    if (!hostEl || !asset.comparisonData || hostEl.getAttribute('data-mounted') === 'true') return;
    hostEl.setAttribute('data-mounted', 'true');

    var comp = asset.comparisonData;
    var filterMode = 'all';

    var card = document.createElement('div');
    card.className = 'byq-comp-card';

    function renderTable() {
      var rows = comp.rows.filter(function(r) {
        if (filterMode === 'sim') return Boolean(r.isSimilarity);
        if (filterMode === 'diff') return !r.isSimilarity;
        return true;
      });

      card.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">' +
          '<strong style="font-size:1rem;color:var(--byq-ink)">' + comp.leftTitle + ' مقابل ' + comp.rightTitle + '</strong>' +
          '<div class="byq-segmented">' +
            '<button type="button" class="byq-seg-btn' + (filterMode === 'all' ? ' active' : '') + '" data-cfilter="all">الكل (' + comp.rows.length + ')</button>' +
            '<button type="button" class="byq-seg-btn' + (filterMode === 'diff' ? ' active' : '') + '" data-cfilter="diff">أوجه الاختلاف</button>' +
            '<button type="button" class="byq-seg-btn' + (filterMode === 'sim' ? ' active' : '') + '" data-cfilter="sim">أوجه الشبه</button>' +
          '</div>' +
        '</div>' +
        '<div style="overflow-x:auto">' +
          '<table class="byq-comp-table">' +
            '<thead>' +
              '<tr>' +
                '<th>المعيار العلمي</th>' +
                '<th>' + comp.leftTitle + '</th>' +
                '<th>' + comp.rightTitle + '</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              rows.map(function(r) {
                return '<tr class="' + (r.isSimilarity ? 'byq-comp-row-sim' : '') + '">' +
                  '<td><strong>' + r.criterion + '</strong></td>' +
                  '<td>' + r.leftVal + '</td>' +
                  '<td>' + r.rightVal + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>';

      card.querySelectorAll('[data-cfilter]').forEach(function(btn) {
        btn.onclick = function() {
          filterMode = btn.getAttribute('data-cfilter');
          window.conceptMastery.comparison = true;
          window.SFX.tap();
          updateScoreUI();
          renderTable();
        };
      });
    }

    renderTable();
    hostEl.appendChild(card);
  }

  // Adaptive 62% / 38% Virtual Simulation Lab
  function mountSimulationLab(hostEl, asset) {
    if (!hostEl || !asset.simulationConfig || hostEl.getAttribute('data-mounted') === 'true') return;
    hostEl.setAttribute('data-mounted', 'true');

    var sim = asset.simulationConfig;
    var values = {};
    sim.variables.forEach(function(v) { values[v.id] = v.defaultValue; });

    var card = document.createElement('div');
    card.className = 'byq-lab-card';

    var slidersHtml = sim.variables.map(function(v) {
      return '<div style="margin-bottom:14px">' +
        '<div style="display:flex;justify-content:space-between;font-size:0.84rem;font-weight:700;margin-bottom:6px;color:var(--byq-ink)">' +
          '<span>' + v.label + '</span>' +
          '<span dir="ltr" style="color:var(--byq-accent);font-variant-numeric:tabular-nums" id="val_' + v.id + '">' + v.defaultValue + ' ' + v.unit + '</span>' +
        '</div>' +
        '<input type="range" min="' + v.min + '" max="' + v.max + '" step="' + v.step + '" value="' + v.defaultValue + '" data-var-id="' + v.id + '" data-unit="' + v.unit + '" style="width:100%;accent-color:var(--byq-accent);cursor:pointer" />' +
      '</div>';
    }).join('');

    var inquiryHtml =
      '<div style="margin-top:16px;padding:16px;border-radius:14px;background:var(--byq-bg-subtle);border:1px solid var(--byq-border)">' +
        '<div style="font-size:0.86rem;font-weight:700;color:var(--byq-ink);margin-bottom:6px">سؤال الاستقصاء المخبري</div>' +
        '<p style="font-size:0.86rem;margin:0 0 8px;line-height:1.6;color:var(--byq-ink-secondary)">' + sim.inquiryQuestion.question + '</p>' +
        '<div style="font-size:0.76rem;color:var(--byq-muted);margin-bottom:10px">' + sim.inquiryQuestion.targetHint + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px">' +
          sim.inquiryQuestion.options.map(function(opt, idx) {
            return '<button type="button" class="byq-lab-opt" data-idx="' + idx + '" style="text-align:right;padding:10px 12px;border-radius:10px;background:var(--byq-surface);border:1px solid var(--byq-border-strong);color:var(--byq-ink);font-size:0.82rem;font-weight:600;cursor:pointer">' + opt.text + '</button>';
          }).join('') +
        '</div>' +
        '<div class="byq-lab-feedback" style="margin-top:10px;font-size:0.82rem;font-weight:700"></div>' +
      '</div>';

    card.innerHTML =
      '<div class="byq-adaptive-split byq-lab-ratio">' +
        '<div class="byq-visual-column">' +
          '<div class="byq-lab-canvas-wrap">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;color:#e2e8f0;font-size:0.84rem;font-weight:700">' +
              '<span>' + sim.title + '</span>' +
              '<button type="button" class="byq-tool-btn" id="resetSimBtn">إعادة ضبط</button>' +
            '</div>' +
            '<canvas class="byq-sim-canvas" width="600" height="280" style="width:100%;height:280px;border-radius:12px;background:#070d19"></canvas>' +
            '<div class="byq-lab-Readouts"></div>' +
          '</div>' +
        '</div>' +
        '<div class="byq-context-column">' +
          '<div class="byq-part-inspector">' +
            slidersHtml +
            inquiryHtml +
          '</div>' +
        '</div>' +
      '</div>';

    hostEl.appendChild(card);

    var simCanvas = card.querySelector('.byq-sim-canvas');
    var readoutsEl = card.querySelector('.byq-lab-Readouts');

    function drawSimulationGraph() {
      var ctx = simCanvas.getContext('2d');
      if (!ctx) return;
      var w = simCanvas.width;
      var h = simCanvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      for (var x = 45; x < w; x += 45) {
        ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, h - 28); ctx.stroke();
      }
      for (var y = 20; y < h - 25; y += 38) {
        ctx.beginPath(); ctx.moveTo(45, y); ctx.lineTo(w - 18, y); ctx.stroke();
      }

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(45, 15); ctx.lineTo(45, h - 28); ctx.lineTo(w - 18, h - 28);
      ctx.stroke();

      if (asset.id === 'phys_motion_forces_lab') {
        var v0 = Number(values.v0 || 28);
        var angleDeg = Number(values.angle || 45);
        var mass = Number(values.mass || 2);
        var g = 9.8;
        var rad = (angleDeg * Math.PI) / 180;
        var range = (v0 * v0 * Math.sin(2 * rad)) / g;
        var hMax = (v0 * v0 * Math.pow(Math.sin(rad), 2)) / (2 * g);
        var ke0 = 0.5 * mass * v0 * v0;

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (var i = 0; i <= 80; i++) {
          var tRatio = i / 80;
          var px = tRatio * range;
          var py = px * Math.tan(rad) - (g * px * px) / (2 * v0 * v0 * Math.cos(rad) * Math.cos(rad));
          var sx = 48 + (px / 260) * (w - 75);
          var sy = (h - 30) - (Math.max(0, py) / 130) * (h - 55);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        readoutsEl.innerHTML =
          '<div class="byq-readout-pill">المدى الأفقي (R)<strong>' + range.toFixed(1) + ' m</strong></div>' +
          '<div class="byq-readout-pill">أقصى ارتفاع (Hmax)<strong>' + hMax.toFixed(1) + ' m</strong></div>' +
          '<div class="byq-readout-pill">الطاقة الحركية (E)<strong>' + Math.round(ke0) + ' J</strong></div>';
      } else if (asset.id === 'math_functions_geometry_lab') {
        var a = Number(values.coefA !== undefined ? values.coefA : 1);
        var b = Number(values.coefB !== undefined ? values.coefB : 0);
        var c = Number(values.coefC !== undefined ? values.coefC : -2);
        var disc = b * b - 4 * a * c;

        var ox = w * 0.5;
        var oy = h * 0.55;
        ctx.strokeStyle = '#64748b';
        ctx.beginPath();
        ctx.moveTo(20, oy); ctx.lineTo(w - 20, oy);
        ctx.moveTo(ox, 15); ctx.lineTo(ox, h - 15);
        ctx.stroke();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (var mx = -6; mx <= 6; mx += 0.15) {
          var my = a * mx * mx + b * mx + c;
          var sx2 = ox + mx * 30;
          var sy2 = oy - my * 16;
          if (mx === -6) ctx.moveTo(sx2, sy2);
          else ctx.lineTo(sx2, sy2);
        }
        ctx.stroke();

        readoutsEl.innerHTML =
          '<div class="byq-readout-pill">الدالة<strong>f(x) = ' + a + 'x² + (' + b + ')x + (' + c + ')</strong></div>' +
          '<div class="byq-readout-pill">المميز (Δ)<strong>' + disc.toFixed(1) + '</strong></div>';
      } else if (asset.id === 'chem_molecule_atom') {
        var tempK = Number(values.tempK || 300);
        var conc = Number(values.conc || 2);
        var cat = Number(values.cat || 60);
        var rate = ((tempK / 300) * conc * (100 / cat)).toFixed(2);

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (var cx = 0; cx <= 100; cx++) {
          var t = cx / 100;
          var barrier = (cat / 100) * Math.exp(-Math.pow((t - 0.45) / 0.18, 2));
          var sy3 = (h - 45) - barrier * 140;
          var sx3 = 48 + t * (w - 75);
          if (cx === 0) ctx.moveTo(sx3, sy3);
          else ctx.lineTo(sx3, sy3);
        }
        ctx.stroke();

        readoutsEl.innerHTML =
          '<div class="byq-readout-pill">سرعة التفاعل<strong>' + rate + ' mol/L·s</strong></div>' +
          '<div class="byq-readout-pill">طاقة التنشيط (Ea)<strong>' + cat + ' kJ/mol</strong></div>';
      } else {
        var p1 = Number(values[sim.variables[0].id] || 40);
        var p2 = Number(values[sim.variables[1] ? sim.variables[1].id : sim.variables[0].id] || 300);

        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (var bx = 0; bx <= 90; bx++) {
          var bt = bx / 90;
          var by = Math.sin(bt * Math.PI * (p1 / 15)) * (40 * (300 / Math.max(100, p2)));
          var sbx = 48 + bt * (w - 75);
          var sby = h * 0.5 - by;
          if (bx === 0) ctx.moveTo(sbx, sby);
          else ctx.lineTo(sbx, sby);
        }
        ctx.stroke();

        var cellState = p2 > 340 ? 'انكماش تناضحي (Hypertonic)' : p2 < 260 ? 'انتفاخ الخلية (Hypotonic)' : 'توازن مثالي (Isotonic)';
        readoutsEl.innerHTML =
          '<div class="byq-readout-pill">قوة التكبير<strong>' + (p1 * 10) + '×</strong></div>' +
          '<div class="byq-readout-pill">حالة الخلية<strong>' + cellState + '</strong></div>';
      }
    }

    card.querySelectorAll('input[type="range"][data-var-id]').forEach(function(inp) {
      inp.oninput = function() {
        var vid = inp.getAttribute('data-var-id');
        var unit = inp.getAttribute('data-unit') || '';
        values[vid] = Number(inp.value);
        var lbl = card.querySelector('#val_' + vid);
        if (lbl) lbl.textContent = inp.value + ' ' + unit;
        window.conceptMastery.simulationLab = true;
        drawSimulationGraph();
      };
    });

    var resetBtn = card.querySelector('#resetSimBtn');
    if (resetBtn) {
      resetBtn.onclick = function() {
        sim.variables.forEach(function(v) {
          values[v.id] = v.defaultValue;
          var inp = card.querySelector('input[data-var-id="' + v.id + '"]');
          if (inp) inp.value = String(v.defaultValue);
          var lbl = card.querySelector('#val_' + v.id);
          if (lbl) lbl.textContent = v.defaultValue + ' ' + v.unit;
        });
        window.SFX.tap();
        drawSimulationGraph();
      };
    }

    var feedbackEl = card.querySelector('.byq-lab-feedback');
    card.querySelectorAll('.byq-lab-opt').forEach(function(btn) {
      btn.onclick = function() {
        var idx = Number(btn.getAttribute('data-idx'));
        var opt = sim.inquiryQuestion.options[idx];
        if (!opt) return;
        card.querySelectorAll('.byq-lab-opt').forEach(function(b) {
          b.style.borderColor = 'var(--byq-border-strong)';
          b.style.background = 'var(--byq-surface)';
        });
        if (opt.isCorrect) {
          btn.style.borderColor = 'var(--byq-emerald)';
          btn.style.background = 'var(--byq-emerald-soft)';
          if (feedbackEl) {
            feedbackEl.style.color = 'var(--byq-emerald)';
            feedbackEl.textContent = opt.explanation;
          }
          window.score += 15;
          window.correctCount += 1;
          window.conceptMastery.simulationLab = true;
          window.SFX.good();
        } else {
          btn.style.borderColor = 'var(--byq-rose)';
          if (feedbackEl) {
            feedbackEl.style.color = 'var(--byq-rose)';
            feedbackEl.textContent = opt.explanation;
          }
          window.wrongCount += 1;
          window.SFX.bad();
        }
        updateScoreUI();
      };
    });

    drawSimulationGraph();
  }

  function renderDiagnosticWrapUp() {
    var host = document.getElementById('byq-diagnostic-mount-point');
    if (!host) return;
    var total = window.correctCount + window.wrongCount;
    var accuracy = total > 0 ? Math.round((window.correctCount / total) * 100) : 100;

    var items = [
      { key: 'exploration3d', title: 'استكشاف النموذج البصري ووظائف الأجزاء', pageIdx: 1 },
      { key: 'comparison', title: 'المقارنة العلمية والتمييز بين المفاهيم', pageIdx: 2 },
      { key: 'simulationLab', title: 'التجريب في المختبر الافتراضي وتحليل المتغيرات', pageIdx: 3 },
      { key: 'spatialQuiz', title: 'التقييم التفاعلي وتفادي الأخطاء الشائعة', pageIdx: 4 }
    ];

    host.innerHTML =
      '<div class="byq-comp-card">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding-bottom:14px;border-bottom:1px solid var(--byq-border)">' +
          '<div>' +
            '<h3 style="margin:0;font-size:1.05rem;color:var(--byq-ink)">ملخص إتقان مفاهيم الدرس</h3>' +
            '<p style="margin:4px 0 0;font-size:0.84rem;color:var(--byq-muted)">يعكس هذا الملخص تفاعلك مع النماذج البصرية والمختبر والأسئلة الاستقصائية.</p>' +
          '</div>' +
          '<div style="display:flex;gap:16px;align-items:center;font-variant-numeric:tabular-nums">' +
            '<div><span style="font-size:0.75rem;color:var(--byq-muted);display:block">نسبة الدقة</span><strong style="font-size:1.1rem;color:var(--byq-emerald)" dir="ltr">' + accuracy + '%</strong></div>' +
            '<div><span style="font-size:0.75rem;color:var(--byq-muted);display:block">النقاط</span><strong style="font-size:1.1rem;color:var(--byq-accent)" dir="ltr">' + window.score + ' XP</strong></div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px;margin-top:14px">' +
          items.map(function(it) {
            var done = Boolean(window.conceptMastery[it.key]);
            return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:var(--byq-bg-subtle);border:1px solid var(--byq-border)">' +
              '<span style="font-size:0.86rem;font-weight:600;color:var(--byq-ink)">' + it.title + '</span>' +
              (done
                ? '<span style="font-size:0.78rem;color:var(--byq-emerald);font-weight:700">مكتمل</span>'
                : '<button type="button" class="byq-icon-btn" onclick="window.goToPage(' + it.pageIdx + ')">انتقال للقسم</button>') +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
  }

  window.openFlap = function(flapIdOrEl) {
    var el = typeof flapIdOrEl === 'string' ? document.getElementById(flapIdOrEl) : flapIdOrEl;
    if (!el) return;
    el.classList.toggle('open');
    window.SFX.lift();
  };

  function handleQuizCheck(btn, state, msgId) {
    if (!btn) return;
    var parent = btn.parentElement;
    if (parent) {
      Array.prototype.forEach.call(parent.querySelectorAll('.qopt'), function(b) {
        b.classList.remove('correct', 'wrong');
        b.style.borderColor = 'var(--byq-border-strong)';
        b.style.background = 'var(--byq-surface)';
      });
    }
    var isRight = (state === 'correct' || state === true);
    btn.classList.add(isRight ? 'correct' : 'wrong');
    btn.style.borderColor = isRight ? 'var(--byq-emerald)' : 'var(--byq-rose)';
    btn.style.background = isRight ? 'var(--byq-emerald-soft)' : 'rgba(225, 29, 72, 0.08)';
    var msgEl = msgId ? document.getElementById(msgId) : null;
    if (isRight) {
      window.score += 10;
      window.correctCount += 1;
      window.conceptMastery.spatialQuiz = true;
      if (msgEl) {
        msgEl.textContent = 'إجابة علمية صحيحة.';
        msgEl.style.color = 'var(--byq-emerald)';
      }
      window.SFX.good();
    } else {
      window.wrongCount += 1;
      if (msgEl) {
        msgEl.textContent = 'إجابة غير دقيقة؛ راجع العلاقة العلمية وحاول مجدداً.';
        msgEl.style.color = 'var(--byq-rose)';
      }
      window.SFX.bad();
    }
    updateScoreUI();
  }

  window.checkQ1 = function(btn, s) { handleQuizCheck(btn, s, 'q1msg'); };
  window.checkQ2 = function(btn, s) { handleQuizCheck(btn, s, 'q2msg'); };
  window.checkQ3 = function(btn, s) { handleQuizCheck(btn, s, 'q3msg'); };
  window.checkQ4 = function(btn, s) { handleQuizCheck(btn, s, 'q4msg'); };

  window.downloadSelfHtml = function() {
    try {
      window.SFX.tap();
      var fullHtml = '<!doctype html>\\n' + document.documentElement.outerHTML;
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          source: 'bayraq-living-book',
          type: 'DOWNLOAD_HTML',
          html: fullHtml,
          title: FALLBACK_TITLE
        }, '*');
        return;
      }
      var blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = FALLBACK_TITLE.replace(/\\s+/g, '_') + '.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 2000);
    } catch (e) {}
  };

  function initBookRuntime() {
    var asset = CATALOG[DEFAULT_ASSET_ID] || CATALOG.bio_cell_structure;
    var pages = getPages();

    // Clean any pre-baked checkmarks on quiz options
    document.querySelectorAll('.qopt, .opt, .ans-btn').forEach(function(btn) {
      btn.classList.remove('correct', 'wrong', 'right', 'picked');
      if (btn.innerHTML && /[✓✔✅]/.test(btn.innerHTML)) {
        btn.innerHTML = btn.innerHTML.replace(/[✓✔✅]/g, '').trim();
      }
    });

    // Clean up any LLM-generated empty placeholder containers or broken outer wrappers around #byq-3d-mount-point
    var mount3D = document.getElementById('byq-3d-mount-point');
    if (mount3D) {
      // Remove any dummy canvas (e.g. #food3dCanvas) or broken placeholder markup placed inside #byq-3d-mount-point
      mount3D.innerHTML = '';
      mount3D.removeAttribute('style');

      // If the LLM wrapped #byq-3d-mount-point inside its own .byq-adaptive-split,
      // unwrap #byq-3d-mount-point so our 65%/35% studio mounts cleanly without duplicate stacked side cards
      var outerSplit = mount3D.closest('.byq-adaptive-split');
      if (outerSplit && outerSplit.parentNode && outerSplit !== mount3D) {
        outerSplit.parentNode.insertBefore(mount3D, outerSplit);
        outerSplit.parentNode.removeChild(outerSplit);
      }

      var mountAttrId = mount3D.getAttribute('data-asset-id');
      var isVerifiedOrigin =
        mount3D.getAttribute('data-verified-origin') === 'verified_scientific_asset' ||
        SMART_SELECTION.matchStatus === 'verified_asset_matched' ||
        (mountAttrId && mountAttrId !== 'custom_svg_synthesized' && CATALOG[mountAttrId]);

      if (isVerifiedOrigin) {
        var resolvedSpec = (mountAttrId && CATALOG[mountAttrId]) ? CATALOG[mountAttrId] : asset;
        mount3DScientificStudio(mount3D, resolvedSpec);
      } else if (SMART_SELECTION && SMART_SELECTION.synthesizedCustomVisual) {
        mountInteractiveSvgStudio(mount3D, SMART_SELECTION.synthesizedCustomVisual);
      } else {
        mount3DScientificStudio(mount3D, asset);
      }
    }

    // Wire any LLM depth tabs (.depth-btn) and interactive exercise fallbacks if the LLM script was truncated
    document.querySelectorAll('.depth-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var depth = btn.getAttribute('data-depth');
        var container = btn.closest('.page, .page-sheet') || document;
        container.querySelectorAll('.depth-btn').forEach(function(b) {
          b.classList.toggle('active', b === btn);
        });
        container.querySelectorAll('.depth-content').forEach(function(panel) {
          var isMatch = panel.id === ('depth-' + depth);
          panel.classList.toggle('active', isMatch);
          panel.style.display = isMatch ? 'block' : 'none';
        });
        window.SFX.tap();
      });
    });

    if (typeof window.checkQuick !== 'function') {
      window.checkQuick = function(btn, chosen, correct, fbId) {
        var fb = document.getElementById(fbId);
        var isOk = String(chosen).trim().toLowerCase() === String(correct).trim().toLowerCase();
        if (isOk) {
          btn.style.background = '#dcfce7';
          btn.style.borderColor = '#16a34a';
          btn.style.color = '#15803d';
          if (fb) { fb.textContent = 'إجابة صحيحة! أحسنت.'; fb.style.color = '#15803d'; }
          window.SFX.ok();
        } else {
          btn.style.background = '#fee2e2';
          btn.style.borderColor = '#dc2626';
          btn.style.color = '#b91c1c';
          if (fb) { fb.textContent = 'حاول مرة أخرى — الإجابة الصحيحة هي: ' + correct; fb.style.color = '#b91c1c'; }
          window.SFX.bad();
        }
      };
    }

    if (typeof window.checkWrite !== 'function') {
      window.checkWrite = function(inputId, expected) {
        var inp = document.getElementById(inputId);
        var fb = document.getElementById(inputId + '-fb');
        if (!inp) return;
        var val = String(inp.value || '').trim().toLowerCase();
        var exp = String(expected || '').trim().toLowerCase();
        if (val === exp) {
          inp.style.borderColor = '#16a34a';
          inp.style.background = '#f0fdf4';
          if (fb) { fb.textContent = '✓ إجابة صحيحة (' + expected + ')'; fb.style.color = '#15803d'; }
          window.SFX.ok();
        } else {
          inp.style.borderColor = '#dc2626';
          inp.style.background = '#fef2f2';
          if (fb) { fb.textContent = 'الصواب: ' + expected; fb.style.color = '#b91c1c'; }
          window.SFX.bad();
        }
      };
      window.checkAllWrite = function() {
        document.querySelectorAll('input[id^="w"]').forEach(function(inp) {
          var nextBtn = inp.parentNode ? inp.parentNode.querySelector('button[onclick*="checkWrite"]') : null;
          if (nextBtn) nextBtn.click();
        });
      };
      window.resetWrite = function() {
        document.querySelectorAll('input[id^="w"]').forEach(function(inp) {
          inp.value = '';
          inp.style.borderColor = '';
          inp.style.background = '';
          var fb = document.getElementById(inp.id + '-fb');
          if (fb) fb.textContent = '';
        });
      };
    }

    // Populate any empty #circleActivity or #assessmentQuestions containers left behind by truncated LLM output
    var emptyCircle = document.getElementById('circleActivity');
    if (emptyCircle && emptyCircle.children.length === 0) {
      var circleWrapper = emptyCircle.closest('.card') || emptyCircle;
      mountSimulationLab(circleWrapper, asset);
    }

    var emptyAssess = document.getElementById('assessmentQuestions');
    if (emptyAssess && emptyAssess.children.length === 0) {
      emptyAssess.innerHTML =
        '<div class="byq-comp-card">' +
          '<h3 style="margin:0 0 8px;font-size:1rem;color:var(--byq-ink)">تحدي الفهم والتطبيق</h3>' +
          '<p style="font-size:0.92rem;margin:0 0 14px;color:var(--byq-ink-secondary)">' + asset.simulationConfig.inquiryQuestion.question + '</p>' +
          '<div style="display:flex;flex-direction:column;gap:8px">' +
            asset.simulationConfig.inquiryQuestion.options.map(function(o) {
              return '<button type="button" class="qopt" onclick="window.checkQ1(this, ' + (o.isCorrect ? 'true' : 'false') + ')" style="text-align:right;padding:12px 14px;border-radius:10px;background:var(--byq-surface);border:1px solid var(--byq-border-strong);color:var(--byq-ink);font-weight:600;cursor:pointer">' + o.text + '</button>';
            }).join('') +
          '</div>' +
          '<div id="q1msg" style="margin-top:12px;font-weight:700;font-size:0.86rem"></div>' +
        '</div>';
    }

    var mountComp = document.getElementById('byq-comparison-mount-point');
    if (mountComp) {
      mountComparisonStudio(mountComp, asset);
    }

    var mountLab = document.getElementById('byq-lab-mount-point');
    if (mountLab) {
      mountSimulationLab(mountLab, asset);
    }

    var mountAssess = document.getElementById('byq-assessment-mount-point');
    if (mountAssess && mountAssess.children.length === 0) {
      mountAssess.innerHTML =
        '<div class="byq-comp-card">' +
          '<h3 style="margin:0 0 8px;font-size:1rem;color:var(--byq-ink)">تحدي الفهم العلمي</h3>' +
          '<p style="font-size:0.92rem;margin:0 0 14px;color:var(--byq-ink-secondary)">' + asset.simulationConfig.inquiryQuestion.question + '</p>' +
          '<div style="display:flex;flex-direction:column;gap:8px">' +
            asset.simulationConfig.inquiryQuestion.options.map(function(o) {
              return '<button type="button" class="qopt" onclick="window.checkQ1(this, ' + (o.isCorrect ? 'true' : 'false') + ')" style="text-align:right;padding:12px 14px;border-radius:10px;background:var(--byq-surface);border:1px solid var(--byq-border-strong);color:var(--byq-ink);font-weight:600;cursor:pointer">' + o.text + '</button>';
            }).join('') +
          '</div>' +
          '<div id="q1msg" style="margin-top:12px;font-weight:700;font-size:0.86rem"></div>' +
        '</div>';
    }

    renderDiagnosticWrapUp();

    // ========================================================================
    // REBUILD GROUP 1: TOP BAR (.top)
    // Strictly: Back, Lesson Name, Page Index (TOC), Audio, Settings, Fullscreen
    // ========================================================================
    var topBar = document.querySelector('.top');
    if (!topBar) {
      topBar = document.createElement('header');
      topBar.className = 'top';
      document.body.insertBefore(topBar, document.body.firstChild);
    }

    var existingTitleEl = topBar.querySelector('.top-title, .brand, h1');
    var resolvedLessonTitle = (existingTitleEl ? existingTitleEl.textContent : '') || FALLBACK_TITLE;
    resolvedLessonTitle = resolvedLessonTitle.replace(/الكتاب الحي\\s*[—·:-]?\\s*/g, '').trim() || FALLBACK_TITLE;

    topBar.innerHTML =
      '<div class="byq-top-right">' +
        '<button type="button" class="byq-icon-btn" id="bBack" title="العودة">' +
          ICONS.back +
          '<span>العودة</span>' +
        '</button>' +
        '<button type="button" class="byq-icon-btn" id="bToc" title="فهرس الصفحات">' +
          ICONS.toc +
          '<span>فهرس الصفحات</span>' +
        '</button>' +
      '</div>' +
      '<h1 class="top-title">' + resolvedLessonTitle + '</h1>' +
      '<div class="byq-top-left">' +
        '<button type="button" class="byq-icon-btn" id="bSound" title="قراءة صوتية / كتم الصوت">' +
          ICONS.soundOn +
        '</button>' +
        '<button type="button" class="byq-icon-btn" id="bSettings" title="الإعدادات">' +
          ICONS.settings +
        '</button>' +
        '<button type="button" class="byq-icon-btn" id="bFull" title="ملء الشاشة">' +
          ICONS.fullscreen +
        '</button>' +
      '</div>';

    // Create TOC Drawer & Settings Popover
    var tocDrawer = document.getElementById('byqTocDrawer');
    if (!tocDrawer) {
      tocDrawer = document.createElement('div');
      tocDrawer.id = 'byqTocDrawer';
      tocDrawer.className = 'byq-toc-drawer';
      document.body.appendChild(tocDrawer);
    }

    var tocHtml = '<div style="font-size:0.8rem;font-weight:700;color:var(--byq-muted);margin-bottom:8px;padding:0 4px">فهرس صفحات الدرس</div>';
    pages.forEach(function(p, idx) {
      var h = p.querySelector('h1, h2, h3');
      var titleText = h ? h.textContent.trim() : ('الصفحة ' + (idx + 1));
      tocHtml +=
        '<button type="button" class="byq-toc-item' + (idx === 0 ? ' active' : '') + '" data-toc-idx="' + idx + '">' +
          '<span class="byq-toc-num">' + (idx + 1) + '</span>' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + titleText + '</span>' +
        '</button>';
    });
    tocDrawer.innerHTML = tocHtml;
    tocDrawer.querySelectorAll('[data-toc-idx]').forEach(function(btn) {
      btn.onclick = function() {
        var targetIdx = Number(btn.getAttribute('data-toc-idx'));
        window.goToPage(targetIdx);
      };
    });

    var settingsPopover = document.getElementById('byqSettingsPopover');
    if (!settingsPopover) {
      settingsPopover = document.createElement('div');
      settingsPopover.id = 'byqSettingsPopover';
      settingsPopover.className = 'byq-popover';
      settingsPopover.innerHTML =
        '<div class="byq-setting-group">' +
          '<span class="byq-setting-label">مظهر الصفحة</span>' +
          '<div class="byq-segmented">' +
            '<button type="button" class="byq-seg-btn active" data-theme-opt="light">نهاري</button>' +
            '<button type="button" class="byq-seg-btn" data-theme-opt="sepia">ورقي</button>' +
            '<button type="button" class="byq-seg-btn" data-theme-opt="dark">ليلي</button>' +
          '</div>' +
        '</div>' +
        '<div class="byq-setting-group">' +
          '<span class="byq-setting-label">حجم الخط</span>' +
          '<div class="byq-segmented">' +
            '<button type="button" class="byq-seg-btn" data-font-opt="sm">صغير</button>' +
            '<button type="button" class="byq-seg-btn active" data-font-opt="md">متوسط</button>' +
            '<button type="button" class="byq-seg-btn" data-font-opt="lg">كبير</button>' +
          '</div>' +
        '</div>' +
        '<div class="byq-setting-group">' +
          '<span class="byq-setting-label">سرعة القراءة الصوتية</span>' +
          '<div class="byq-segmented">' +
            '<button type="button" class="byq-seg-btn" data-rate-opt="0.75">0.75x</button>' +
            '<button type="button" class="byq-seg-btn active" data-rate-opt="1">1x</button>' +
            '<button type="button" class="byq-seg-btn" data-rate-opt="1.25">1.25x</button>' +
          '</div>' +
        '</div>' +
        '<div class="byq-setting-group">' +
          '<button type="button" class="byq-icon-btn" id="bSpeakPageNow" style="width:100%;justify-content:center">' +
            '<span>قراءة نص الصفحة الحالية صوتياً</span>' +
          '</button>' +
        '</div>';
      document.body.appendChild(settingsPopover);
    }

    // Wire Top Bar Controls
    var bBack = document.getElementById('bBack');
    if (bBack) {
      bBack.onclick = function(e) {
        e.preventDefault();
        window.stopSpeech();
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ source: 'bayraq-living-book', type: 'BACK_TO_LIBRARY' }, '*');
        } else if (window.currentPage > 0) {
          window.goToPage(0);
        }
      };
    }

    var bToc = document.getElementById('bToc');
    if (bToc) {
      bToc.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        settingsPopover.classList.remove('open');
        var isOpen = tocDrawer.classList.toggle('open');
        bToc.classList.toggle('active', isOpen);
        window.SFX.tap();
      };
    }

    var bSound = document.getElementById('bSound');
    if (bSound) {
      bSound.onclick = function(e) {
        e.preventDefault();
        if (window.speechSynthesis && window.speechSynthesis.speaking) {
          window.stopSpeech();
          bSound.classList.remove('active');
        } else {
          window.soundOn = true;
          bSound.classList.add('active');
          window.narrateCurrentPage();
        }
      };
    }

    var bSettings = document.getElementById('bSettings');
    if (bSettings) {
      bSettings.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        tocDrawer.classList.remove('open');
        if (bToc) bToc.classList.remove('active');
        var isOpen = settingsPopover.classList.toggle('open');
        bSettings.classList.toggle('active', isOpen);
        window.SFX.tap();
      };
    }

    settingsPopover.querySelectorAll('[data-theme-opt]').forEach(function(btn) {
      btn.onclick = function() {
        var t = btn.getAttribute('data-theme-opt');
        window.themeMode = t;
        if (t === 'light') {
          document.documentElement.removeAttribute('data-theme');
          document.body.removeAttribute('data-theme');
        } else {
          document.documentElement.setAttribute('data-theme', t);
          document.body.setAttribute('data-theme', t);
        }
        settingsPopover.querySelectorAll('[data-theme-opt]').forEach(function(b) {
          b.classList.toggle('active', b === btn);
        });
        window.SFX.tap();
      };
    });

    settingsPopover.querySelectorAll('[data-font-opt]').forEach(function(btn) {
      btn.onclick = function() {
        var f = btn.getAttribute('data-font-opt');
        document.documentElement.setAttribute('data-font-size', f);
        settingsPopover.querySelectorAll('[data-font-opt]').forEach(function(b) {
          b.classList.toggle('active', b === btn);
        });
        window.SFX.tap();
      };
    });

    settingsPopover.querySelectorAll('[data-rate-opt]').forEach(function(btn) {
      btn.onclick = function() {
        window.speechRate = Number(btn.getAttribute('data-rate-opt')) || 1.0;
        settingsPopover.querySelectorAll('[data-rate-opt]').forEach(function(b) {
          b.classList.toggle('active', b === btn);
        });
        window.SFX.tap();
      };
    });

    var bSpeakPageNow = document.getElementById('bSpeakPageNow');
    if (bSpeakPageNow) {
      bSpeakPageNow.onclick = function() {
        settingsPopover.classList.remove('open');
        if (bSettings) bSettings.classList.remove('active');
        window.soundOn = true;
        window.narrateCurrentPage();
      };
    }

    var bFull = document.getElementById('bFull');
    if (bFull) {
      bFull.onclick = function(e) {
        e.preventDefault();
        window.SFX.tap();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(function(){});
          bFull.classList.remove('active');
        } else if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().then(function() {
            bFull.classList.add('active');
          }).catch(function() {
            if (window.parent && window.parent !== window) {
              window.parent.postMessage({ source: 'bayraq-living-book', type: 'TOGGLE_FULLSCREEN' }, '*');
            }
          });
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage({ source: 'bayraq-living-book', type: 'TOGGLE_FULLSCREEN' }, '*');
        }
      };
    }

    document.addEventListener('click', function(e) {
      if (tocDrawer && !tocDrawer.contains(e.target) && e.target !== bToc && (!bToc || !bToc.contains(e.target))) {
        tocDrawer.classList.remove('open');
        if (bToc) bToc.classList.remove('active');
      }
      if (settingsPopover && !settingsPopover.contains(e.target) && e.target !== bSettings && (!bSettings || !bSettings.contains(e.target))) {
        settingsPopover.classList.remove('open');
        if (bSettings) bSettings.classList.remove('active');
      }
    });

    // Phase 11: Edge-Case & Resilience Simulation Controller (Offline, Asset Fail, No Match, No WebGL)
    window.byqSimulateEdgeCase = function(scenario) {
      window.goToPage(0);
      var existingBanner = document.getElementById('byqEdgeCaseBanner');
      if (existingBanner && existingBanner.parentNode) {
        existingBanner.parentNode.removeChild(existingBanner);
      }

      var mount3D = document.getElementById('byq-3d-mount-point');
      function showDiagnosticBanner(bg, border, color, titleAr, detailAr) {
        var b = document.createElement('div');
        b.id = 'byqEdgeCaseBanner';
        b.style.cssText = 'margin:0 0 12px 0;padding:10px 14px;border-radius:12px;background:' + bg + ';border:1px solid ' + border + ';color:' + color + ';font-size:0.8rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;';
        b.innerHTML = '<div><strong style="display:block;margin-bottom:2px">' + titleAr + '</strong><span style="opacity:0.9">' + detailAr + '</span></div>' +
          '<button type="button" onclick="window.byqSimulateEdgeCase(&quot;restore_normal&quot;)" style="padding:5px 10px;border-radius:8px;border:1px solid currentColor;background:transparent;color:inherit;font-weight:700;font-size:0.74rem;cursor:pointer">استعادة الوضع الطبيعي ⟲</button>';
        if (mount3D && mount3D.parentNode) {
          mount3D.parentNode.insertBefore(b, mount3D);
        }
      }

      if (scenario === 'asset_load_failure') {
        if (mount3D && mount3D.getAttribute('data-svg-mounted') === 'true') {
          mount3D.removeAttribute('data-svg-mounted');
          mount3D.innerHTML = '';
          mount3DScientificStudio(mount3D, asset);
        }
        if (window.byqStudioController) {
          window.byqStudioController.triggerAssetLoadFailure();
        }
        showDiagnosticBanner(
          'rgba(245, 158, 11, 0.12)',
          'rgba(245, 158, 11, 0.4)',
          '#b45309',
          'اختبار الحالة (1): فشل تحميل الأصل ثلاثي الأبعاد (Asset Load Failure)',
          'تم اعتراض خطأ التحميل وتفعيل المخطط التفاعلي البديل 2D تلقائياً مع الحفاظ على استكشاف الأجزاء والتسميات وزر إعادة المحاولة.'
        );
      } else if (scenario === 'no_matching_asset') {
        if (mount3D && SMART_SELECTION && SMART_SELECTION.synthesizedCustomVisual) {
          mount3D.removeAttribute('data-svg-mounted');
          mount3D.innerHTML = '';
          mountInteractiveSvgStudio(mount3D, SMART_SELECTION.synthesizedCustomVisual);
        }
        showDiagnosticBanner(
          'rgba(2, 132, 199, 0.1)',
          'rgba(2, 132, 199, 0.35)',
          '#0369a1',
          'اختبار الحالة (2): عدم وجود أصل ثلاثي الأبعاد متخصص (No Specialized 3D Asset)',
          'امتنع المحرك عن إقحام مجسم عام أو عشوائي، وقام ببناء مخطط علمي متجهي (SVG) عالي الدقة خاص بمصطلحات الدرس مع دعم التكبير والفحص.'
        );
      } else if (scenario === 'offline_weak_network') {
        if (window.byqStudioController) {
          window.byqStudioController.triggerLowEndMobileGovernor();
        }
        showDiagnosticBanner(
          'rgba(16, 185, 129, 0.12)',
          'rgba(16, 185, 129, 0.38)',
          '#047857',
          'اختبار الحالة (3): انقطاع الإنترنت أو ضعف الشبكة (Offline / Weak Network Mode)',
          'يعمل الكتاب الحي محلياً 100% عبر الحزمة المدمجة (Inline Three.js + خطوط النظام الاحتياطية + مولد الصوت المحلي) دون أي اعتماد على خوادم خارجية.'
        );
      } else if (scenario === 'device_unsupported_webgl') {
        if (mount3D && mount3D.getAttribute('data-svg-mounted') === 'true') {
          mount3D.removeAttribute('data-svg-mounted');
          mount3D.innerHTML = '';
          mount3DScientificStudio(mount3D, asset);
        }
        if (window.byqStudioController) {
          window.byqStudioController.triggerDeviceUnsupportedWebGL();
        }
        showDiagnosticBanner(
          'rgba(139, 92, 246, 0.12)',
          'rgba(139, 92, 246, 0.38)',
          '#6d28d9',
          'اختبار الحالة (4): عدم دعم الجهاز لـ WebGL أو ضعف معالج الهاتف',
          'تم رصد غياب/توقف WebGL وتفعيل منظومة حماية الهاتف من التجمد عبر التحول الفوري إلى المسرح التفاعلي الخفيف (2D SVG).'
        );
      } else if (scenario === 'restore_normal') {
        if (mount3D) {
          mount3D.removeAttribute('data-svg-mounted');
          mount3D.innerHTML = '';
          mount3DScientificStudio(mount3D, asset);
        }
        if (window.byqStudioController) {
          window.byqStudioController.restoreNormal3D();
        }
      }
    };

    // Listen to parent Teacher/Reader commands (e.g. Teacher Classroom Mode, HTML Export, or Phase 11 Edge-Case Simulator)
    window.addEventListener('message', function(e) {
      if (!e.data || e.data.source !== 'bayraq-parent-host') return;
      if (e.data.type === 'REQUEST_DOWNLOAD_HTML') {
        window.downloadSelfHtml();
      } else if (e.data.type === 'SIMULATE_EDGE_CASE' && e.data.scenario) {
        window.byqSimulateEdgeCase(e.data.scenario);
      } else if (e.data.type === 'SET_TEACHER_MODE') {
        window.teacherMode = Boolean(e.data.enabled);
        if (window.teacherMode) {
          document.documentElement.setAttribute('data-teacher', 'true');
          document.body.setAttribute('data-teacher', 'true');
        } else {
          document.documentElement.removeAttribute('data-teacher');
          document.body.removeAttribute('data-teacher');
        }
      }
    });

    // ========================================================================
    // REBUILD GROUP 3: BOTTOM NAVIGATION BAR (.nav)
    // Strictly: Previous Page, Page Number + Progress Indicator + TOC Jump, Next Page
    // (Zero admin/developer HTML download buttons mixed into student nav)
    // ========================================================================
    var navBar = document.querySelector('.nav');
    if (!navBar) {
      navBar = document.createElement('nav');
      navBar.className = 'nav';
      document.body.appendChild(navBar);
    }

    var totalPagesCount = pages.length || 1;
    navBar.innerHTML = '';

    var btnPrev = document.createElement('button');
    btnPrev.id = 'btnPrev';
    btnPrev.type = 'button';
    btnPrev.innerHTML = '<span>الصفحة السابقة</span>';
    btnPrev.onclick = function(e) {
      e.preventDefault();
      window.changePage(-1);
    };

    var navCenter = document.createElement('div');
    navCenter.className = 'nav-center';

    var pageCounterBtn = document.createElement('button');
    pageCounterBtn.type = 'button';
    pageCounterBtn.className = 'byq-page-counter-btn';
    pageCounterBtn.id = 'pageNum';
    pageCounterBtn.title = 'انقر للانتقال السريع إلى صفحة محددة من الفهرس';
    pageCounterBtn.setAttribute('dir', 'ltr');
    pageCounterBtn.textContent = '1 / ' + totalPagesCount;
    pageCounterBtn.onclick = function(e) {
      e.preventDefault();
      e.stopPropagation();
      tocDrawer.classList.toggle('open');
    };

    var progTrack = document.createElement('div');
    progTrack.className = 'byq-progress-track';
    var progFill = document.createElement('div');
    progFill.className = 'byq-progress-fill';
    progFill.id = 'byqProgressFill';
    progFill.style.width = ((1 / totalPagesCount) * 100) + '%';
    progTrack.appendChild(progFill);

    var dotsDiv = document.createElement('div');
    dotsDiv.className = 'dots';
    dotsDiv.id = 'dotsContainer';

    navCenter.appendChild(pageCounterBtn);
    navCenter.appendChild(progTrack);
    navCenter.appendChild(dotsDiv);

    var btnNext = document.createElement('button');
    btnNext.id = 'btnNext';
    btnNext.type = 'button';
    btnNext.innerHTML = '<span>الصفحة التالية</span>';
    btnNext.onclick = function(e) {
      e.preventDefault();
      window.changePage(1);
    };

    navBar.appendChild(btnPrev);
    navBar.appendChild(navCenter);
    navBar.appendChild(btnNext);

    document.querySelectorAll('.flap').forEach(function(flapEl) {
      flapEl.onclick = function() {
        flapEl.classList.toggle('open');
        window.SFX.lift();
      };
    });

    window.addEventListener('keydown', function(e) {
      if (e.key === 'ArrowLeft') window.changePage(1);
      else if (e.key === 'ArrowRight') window.changePage(-1);
    });

    window.goToPage(window.currentPage || 0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBookRuntime);
  } else {
    initBookRuntime();
  }
})();
</script>
`;

  const bodyCloseIdx = html.toLowerCase().lastIndexOf('</body>');
  const finalHtml =
    bodyCloseIdx !== -1
      ? html.slice(0, bodyCloseIdx) + injectedPatch + '\n' + html.slice(bodyCloseIdx)
      : html + injectedPatch;

  if (htmlRepairCache.size >= MAX_HTML_CACHE_ENTRIES) {
    const oldestKey = htmlRepairCache.keys().next().value;
    if (oldestKey) htmlRepairCache.delete(oldestKey);
  }
  htmlRepairCache.set(cacheKey, finalHtml);
  return finalHtml;
}
