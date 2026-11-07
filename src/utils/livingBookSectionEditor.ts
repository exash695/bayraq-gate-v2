import {
  BairaqVisualAssetRecord,
  buildPedagogicalBlueprint,
  generateWorldClassLivingBookHtml
} from './livingBookScientificEngine';
import { repairAndEnhanceBookHtml, clearHtmlRepairCacheForLesson } from './livingBookHtmlRepair';

export interface EditableSubElement {
  index: number;
  kind: 'term' | 'objective';
  label: string;
  detail: string;
}

export interface BookEditableSection {
  pageIndex: number;
  pageNumber: number;
  layoutType: string;
  roleLabelAr: string;
  kicker: string;
  title: string;
  subtitle: string;
  leadParagraph: string;
  subElements: EditableSubElement[];
  has3DStage: boolean;
  hasComparisonStage: boolean;
  hasLabStage: boolean;
  hasAssessmentStage: boolean;
}

function getRoleLabelAr(sec: Element, idx: number): string {
  if (sec.querySelector('#byq-3d-mount-point')) return 'استوديو المجسم التفاعلي 3D / SVG';
  if (sec.querySelector('#byq-comparison-mount-point')) return 'المقارنة العلمية التفاعلية';
  if (sec.querySelector('#byq-lab-mount-point')) return 'المختبر الافتراضي والمحاكاة';
  if (sec.querySelector('#byq-assessment-mount-point')) return 'التقييم التفاعلي وتحدي الفهم';
  if (sec.querySelector('#byq-diagnostic-mount-point')) return 'التشخيص الختامي وخريطة الإتقان';
  if (sec.querySelector('.byq-depth-bar')) return 'الشرح العلمي متعدد المستويات';
  return `القسم التعليمي ${idx + 1}`;
}

/**
 * Parses the interactive HTML document and extracts all editable pages/sections
 * for the Phase 9 Teacher Preview & Granular Editor.
 */
export function extractSectionsFromBookHtml(html: string): BookEditableSection[] {
  if (!html || typeof DOMParser === 'undefined') return [];
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const sections = Array.from(doc.querySelectorAll('section.page, .page'));

    return sections.map((sec, idx) => {
      const kickerEl = sec.querySelector('.byq-kicker');
      const titleEl = sec.querySelector('h2, .byq-page-title, h1');
      const subtitleEl = sec.querySelector('.subtitle, .byq-lead-text');
      const depth0P = sec.querySelector('.byq-depth-item[data-depth="0"] p');
      const genericP = Array.from(sec.querySelectorAll('p')).find(
        (p) => !p.classList.contains('subtitle') && !p.classList.contains('byq-lead-text')
      );

      const subElements: EditableSubElement[] = [];
      const termCards = Array.from(sec.querySelectorAll('.byq-term-card'));
      if (termCards.length > 0) {
        termCards.forEach((card, tIdx) => {
          const strongEl = card.querySelector('strong');
          const spanEl = card.querySelector('span');
          subElements.push({
            index: tIdx,
            kind: 'term',
            label: (strongEl?.textContent || '').trim(),
            detail: (spanEl?.textContent || '').trim()
          });
        });
      } else {
        const objItems = Array.from(sec.querySelectorAll('ul.byq-obj-list li'));
        objItems.forEach((li, lIdx) => {
          subElements.push({
            index: lIdx,
            kind: 'objective',
            label: `هدف تعلم ${lIdx + 1}`,
            detail: (li.textContent || '').trim()
          });
        });
      }

      return {
        pageIndex: idx,
        pageNumber: idx + 1,
        layoutType: sec.getAttribute('data-page-layout') || 'editorial-flow',
        roleLabelAr: getRoleLabelAr(sec, idx),
        kicker: (kickerEl?.textContent || '').trim(),
        title: (titleEl?.textContent || `الصفحة ${idx + 1}`).trim(),
        subtitle: (subtitleEl?.textContent || '').trim(),
        leadParagraph: ((depth0P || genericP)?.textContent || '').trim(),
        subElements,
        has3DStage: Boolean(sec.querySelector('#byq-3d-mount-point')),
        hasComparisonStage: Boolean(sec.querySelector('#byq-comparison-mount-point')),
        hasLabStage: Boolean(sec.querySelector('#byq-lab-mount-point')),
        hasAssessmentStage: Boolean(sec.querySelector('#byq-assessment-mount-point'))
      };
    });
  } catch (e) {
    console.warn('Failed to parse book HTML sections:', e);
    return [];
  }
}

function serializeAndReindexDoc(doc: Document, lessonTitle: string, subject: string): string {
  const sections = Array.from(doc.querySelectorAll('section.page, .page'));
  sections.forEach((sec, i) => {
    sec.setAttribute('data-page', String(i + 1));
    if (i === 0) {
      sec.classList.add('active');
    } else {
      sec.classList.remove('active');
    }
  });
  // Clear old runtime nav buttons so repairAndEnhanceBookHtml rebuilds them in the new order
  const nav = doc.querySelector('nav.nav');
  if (nav) nav.innerHTML = '';

  // Remove old runtime script so repairAndEnhanceBookHtml injects a fresh synchronized runtime
  const oldRuntime = doc.getElementById('byq-runtime-v5');
  if (oldRuntime) oldRuntime.remove();

  clearHtmlRepairCacheForLesson(lessonTitle);
  const rawHtml = '<!doctype html>\n' + doc.documentElement.outerHTML;
  return repairAndEnhanceBookHtml(rawHtml, lessonTitle, subject);
}

/**
 * Reorders a page/section up or down in the lesson HTML.
 */
export function reorderBookSection(
  html: string,
  fromIndex: number,
  toIndex: number,
  lessonTitle: string,
  subject: string
): string {
  if (!html || typeof DOMParser === 'undefined') return html;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const sections = Array.from(doc.querySelectorAll('section.page, .page'));
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= sections.length ||
    toIndex >= sections.length ||
    fromIndex === toIndex
  ) {
    return html;
  }

  const parent = sections[0].parentElement;
  if (!parent) return html;

  const reordered = [...sections];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);

  reordered.forEach((sec) => parent.appendChild(sec));
  return serializeAndReindexDoc(doc, lessonTitle, subject);
}

/**
 * Deletes an inappropriate page/section from the lesson HTML (keeps at least 1 section).
 */
export function deleteBookSection(
  html: string,
  sectionIndex: number,
  lessonTitle: string,
  subject: string
): string {
  if (!html || typeof DOMParser === 'undefined') return html;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const sections = Array.from(doc.querySelectorAll('section.page, .page'));
  if (sections.length <= 1 || sectionIndex < 0 || sectionIndex >= sections.length) {
    return html;
  }

  sections[sectionIndex].remove();
  return serializeAndReindexDoc(doc, lessonTitle, subject);
}

/**
 * Updates text, headings, labels, or deletes specific sub-elements inside a section.
 */
export function updateBookSectionContent(
  html: string,
  sectionIndex: number,
  updates: {
    kicker?: string;
    title?: string;
    subtitle?: string;
    leadParagraph?: string;
    updatedSubElements?: EditableSubElement[];
    deleteSubElementIndex?: number;
  },
  lessonTitle: string,
  subject: string
): string {
  if (!html || typeof DOMParser === 'undefined') return html;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const sections = Array.from(doc.querySelectorAll('section.page, .page'));
  const sec = sections[sectionIndex];
  if (!sec) return html;

  if (updates.kicker !== undefined) {
    const kickerEl = sec.querySelector('.byq-kicker');
    if (kickerEl) kickerEl.textContent = updates.kicker;
  }

  if (updates.title !== undefined) {
    const titleEl = sec.querySelector('h2, .byq-page-title, h1');
    if (titleEl) titleEl.textContent = updates.title;
  }

  if (updates.subtitle !== undefined) {
    const subtitleEl = sec.querySelector('.subtitle, .byq-lead-text');
    if (subtitleEl) subtitleEl.textContent = updates.subtitle;
  }

  if (updates.leadParagraph !== undefined) {
    const depth0P = sec.querySelector('.byq-depth-item[data-depth="0"] p');
    const genericP = Array.from(sec.querySelectorAll('p')).find(
      (p) => !p.classList.contains('subtitle') && !p.classList.contains('byq-lead-text')
    );
    const targetP = depth0P || genericP;
    if (targetP) targetP.textContent = updates.leadParagraph;
  }

  if (updates.deleteSubElementIndex !== undefined) {
    const termCards = Array.from(sec.querySelectorAll('.byq-term-card'));
    if (termCards[updates.deleteSubElementIndex]) {
      termCards[updates.deleteSubElementIndex].remove();
    } else {
      const objItems = Array.from(sec.querySelectorAll('ul.byq-obj-list li'));
      if (objItems[updates.deleteSubElementIndex]) {
        objItems[updates.deleteSubElementIndex].remove();
      }
    }
  }

  if (updates.updatedSubElements) {
    const termCards = Array.from(sec.querySelectorAll('.byq-term-card'));
    const objItems = Array.from(sec.querySelectorAll('ul.byq-obj-list li'));
    updates.updatedSubElements.forEach((item, idx) => {
      if (item.kind === 'term' && termCards[idx]) {
        const strongEl = termCards[idx].querySelector('strong');
        const spanEl = termCards[idx].querySelector('span');
        if (strongEl) strongEl.textContent = item.label;
        if (spanEl) spanEl.textContent = item.detail;
      } else if (item.kind === 'objective' && objItems[idx]) {
        objItems[idx].textContent = item.detail;
      }
    });
  }

  return serializeAndReindexDoc(doc, lessonTitle, subject);
}

/**
 * Replaces the visual asset across the book HTML while preserving custom section order and text edits.
 */
export function replaceVisualAssetInBookHtml(
  currentHtml: string,
  newAsset: BairaqVisualAssetRecord,
  lessonTitle: string,
  subject: string,
  grade: string,
  teacherName = 'الأستاذ'
): string {
  const resolvedSpecId = newAsset.engineSpecId || newAsset.id;
  if (!currentHtml || typeof DOMParser === 'undefined') {
    const fresh = generateWorldClassLivingBookHtml({
      lessonTitle,
      subject,
      grade,
      teacherName,
      preferredAssetId: newAsset.id
    });
    return repairAndEnhanceBookHtml(fresh, lessonTitle, subject);
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(currentHtml, 'text/html');

  // Update body attributes
  doc.body.setAttribute('data-asset-id', resolvedSpecId);
  doc.body.setAttribute('data-bairaq-record-id', newAsset.id);
  doc.body.setAttribute('data-verification-origin', 'verified_scientific_asset');

  // Update all mount points with the new asset spec ID and clear old injected DOM so runtime mounts the new 3D/SVG/Lab asset
  const mountIds = [
    'byq-3d-mount-point',
    'byq-comparison-mount-point',
    'byq-lab-mount-point',
    'byq-assessment-mount-point',
    'byq-diagnostic-mount-point'
  ];
  mountIds.forEach((id) => {
    const el = doc.getElementById(id);
    if (el) {
      el.setAttribute('data-asset-id', resolvedSpecId);
      el.setAttribute('data-bairaq-record-id', newAsset.id);
      if (newAsset.externalGlbUrl) {
        el.setAttribute('data-external-glb-url', newAsset.externalGlbUrl);
      } else {
        el.removeAttribute('data-external-glb-url');
      }
      el.innerHTML = '';
    }
  });

  // Update provenance banner
  const banner = doc.querySelector('.byq-provenance-banner');
  if (banner) {
    banner.className = 'byq-provenance-banner verified';
    banner.innerHTML = `
      <span style="font-weight:700;color:var(--byq-emerald);">✓ أصل علمي موثق ومعتمد: ${newAsset.nameAr}</span>
      <span style="color:var(--byq-muted);">المصدر: ${newAsset.authorOrOrganization} (${newAsset.licenseType})</span>
    `;
  }

  // Update embedded provenance JSON metadata (Phase 10 requirement)
  let provScript = doc.getElementById('byq-asset-provenance-meta');
  if (!provScript) {
    provScript = doc.createElement('script');
    provScript.id = 'byq-asset-provenance-meta';
    provScript.setAttribute('type', 'application/json');
    doc.head.appendChild(provScript);
  }
  provScript.textContent = JSON.stringify({
    assetId: newAsset.id,
    engineSpecId: resolvedSpecId,
    nameAr: newAsset.nameAr,
    nameEn: newAsset.nameEn,
    sourceId: newAsset.sourceId,
    originalSourceUrl: newAsset.originalSourceUrl,
    licenseType: newAsset.licenseType,
    authorOrOrganization: newAsset.authorOrOrganization,
    creditTextAr: newAsset.creditTextAr,
    verifiedOrigin: 'verified_scientific_asset',
    updatedAt: new Date().toISOString()
  });

  // Update the 3D section heading if it exists
  const stageSec = doc.querySelector('#byq-3d-mount-point')?.closest('section.page, .page');
  if (stageSec) {
    const h2 = stageSec.querySelector('h2');
    if (h2) h2.textContent = newAsset.nameAr;
    const sub = stageSec.querySelector('.subtitle');
    if (sub) sub.textContent = newAsset.descriptionAr;
  }

  return serializeAndReindexDoc(doc, lessonTitle, subject);
}

/**
 * Regenerates a single specific page/section of the lesson without recreating the entire lesson.
 * Supports optional teacher prompt/instructions for the target section.
 */
export async function regenerateSingleBookSection(params: {
  currentHtml: string;
  sectionIndex: number;
  teacherInstruction?: string;
  lessonTitle: string;
  subject: string;
  grade: string;
  teacherName?: string;
  preferredAssetId?: string;
}): Promise<string> {
  const {
    currentHtml,
    sectionIndex,
    teacherInstruction = '',
    lessonTitle,
    subject,
    grade,
    teacherName = 'الأستاذ',
    preferredAssetId
  } = params;

  if (!currentHtml || typeof DOMParser === 'undefined') return currentHtml;

  const parser = new DOMParser();
  const currentDoc = parser.parseFromString(currentHtml, 'text/html');
  const currentSections = Array.from(currentDoc.querySelectorAll('section.page, .page'));
  const targetSec = currentSections[sectionIndex];
  if (!targetSec) return currentHtml;

  // Build fresh reference document from the scientific engine incorporating the teacher's instruction
  const enrichedSource = teacherInstruction.trim()
    ? `${lessonTitle} — توجيه المعلم لتطوير هذا القسم: ${teacherInstruction.trim()}`
    : lessonTitle;

  const referenceHtml = generateWorldClassLivingBookHtml({
    lessonTitle,
    subject,
    grade,
    teacherName,
    sourceText: enrichedSource,
    preferredAssetId:
      preferredAssetId || currentDoc.body.getAttribute('data-asset-id') || undefined
  });

  const refDoc = parser.parseFromString(referenceHtml, 'text/html');
  const refSections = Array.from(refDoc.querySelectorAll('section.page, .page'));

  // Match the corresponding pedagogical section by mount point or layout or index
  let replacementSec: Element | undefined;
  if (targetSec.querySelector('#byq-3d-mount-point')) {
    replacementSec = refSections.find((s) => s.querySelector('#byq-3d-mount-point'));
  } else if (targetSec.querySelector('#byq-comparison-mount-point')) {
    replacementSec = refSections.find((s) => s.querySelector('#byq-comparison-mount-point'));
  } else if (targetSec.querySelector('#byq-lab-mount-point')) {
    replacementSec = refSections.find((s) => s.querySelector('#byq-lab-mount-point'));
  } else if (targetSec.querySelector('#byq-assessment-mount-point')) {
    replacementSec = refSections.find((s) => s.querySelector('#byq-assessment-mount-point'));
  } else if (targetSec.querySelector('#byq-diagnostic-mount-point')) {
    replacementSec = refSections.find((s) => s.querySelector('#byq-diagnostic-mount-point'));
  } else if (targetSec.querySelector('.byq-depth-bar')) {
    replacementSec = refSections.find((s) => s.querySelector('.byq-depth-bar'));
  }
  if (!replacementSec) {
    replacementSec = refSections[Math.min(sectionIndex, refSections.length - 1)];
  }

  if (replacementSec) {
    const cloned = currentDoc.importNode(replacementSec, true) as HTMLElement;
    if (teacherInstruction.trim()) {
      const subEl = cloned.querySelector('.subtitle, .byq-lead-text');
      if (subEl) {
        subEl.textContent = `${subEl.textContent || ''} (${teacherInstruction.trim()})`.trim();
      }
      const depth0P = cloned.querySelector('.byq-depth-item[data-depth="0"] p');
      if (depth0P) {
        depth0P.textContent = `${depth0P.textContent || ''} — ملاحظة علمية مضافة: ${teacherInstruction.trim()}`;
      }
    }
    targetSec.replaceWith(cloned);
  }

  return serializeAndReindexDoc(currentDoc, lessonTitle, subject);
}
