import React, { useState, useEffect } from 'react';
import { LivingBookLesson } from './livingBookTypes';
import { INITIAL_LIVING_BOOK_LESSONS } from './sampleLivingBookLessons';
import { LivingBookLibrary } from './LivingBookLibrary';
import { LivingBookReader } from './LivingBookReader';
import { LivingBookAuthoringWizard } from './LivingBookAuthoringWizard';
import { LivingBookReportsModal } from './LivingBookReportsModal';
import { LivingBookAssetManagerModal } from './LivingBookAssetManagerModal';
import { LivingBookAcceptanceSuiteModal } from './LivingBookAcceptanceSuiteModal';
import { repairAndEnhanceBookHtml } from '../../utils/livingBookHtmlRepair';
import { safeStorage } from '../../lib/storage';
import {
  buildPedagogicalBlueprint,
  generateWorldClassLivingBookHtml,
  BairaqVisualAssetRecord
} from '../../utils/livingBookScientificEngine';

interface LivingBookStudioProps {
  academyPages?: any[];
  userProfile?: any;
  isTeacher?: boolean;
  teacherData?: any;
  assignedSections?: { name: string; grade: string; studentCount: number; listId?: string }[];
  selectedClass?: string;
  schoolId?: string | null;
}

export const LivingBookStudio: React.FC<LivingBookStudioProps> = ({
  academyPages = [],
  userProfile,
  isTeacher = false,
  teacherData,
  assignedSections = [],
  selectedClass = '',
  schoolId = null
}) => {
  // Phase 10: Load lessons via safeStorage without eagerly compiling all 3D HTML documents on library mount
  const [lessons, setLessons] = useState<LivingBookLesson[]>(() => {
    try {
      const saved = safeStorage.getItem('living_book_lessons_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Could not parse saved living book lessons:", e);
    }
    return INITIAL_LIVING_BOOK_LESSONS;
  });

  // Save to safeStorage when lessons change
  useEffect(() => {
    safeStorage.setItem('living_book_lessons_v2', JSON.stringify(lessons));
  }, [lessons]);

  // Current view: 'library' | 'reader'
  const [currentView, setCurrentView] = useState<'library' | 'reader'>('library');
  const [activeLesson, setActiveLesson] = useState<LivingBookLesson | null>(null);

  // Modals state
  const [showAuthoringWizard, setShowAuthoringWizard] = useState<boolean>(false);
  const [showAssetManager, setShowAssetManager] = useState<boolean>(false);
  const [showAcceptanceSuite, setShowAcceptanceSuite] = useState<boolean>(false);
  const [reportingLesson, setReportingLesson] = useState<LivingBookLesson | null>(null);

  // Open a lesson in Reader Mode
  const handleOpenLesson = (lesson: LivingBookLesson) => {
    setActiveLesson(lesson);
    setCurrentView('reader');
  };

  // Back to Library View
  const handleBackToLibrary = () => {
    setCurrentView('library');
    setActiveLesson(null);
  };

  // Save newly created or updated lesson from Authoring Wizard or Teacher Review Panel
  const handleSaveLesson = (newLesson: LivingBookLesson) => {
    setLessons((prev) => {
      const existingIdx = prev.findIndex((l) => l.id === newLesson.id);
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx] = newLesson;
        return updated;
      }
      return [newLesson, ...prev];
    });
    setActiveLesson((prevActive) => (prevActive && prevActive.id === newLesson.id ? newLesson : prevActive));
  };

  // Teacher approves a draft lesson to publish it to students
  const handleApproveLesson = (lessonId: string) => {
    const reviewer = teacherData?.name || userProfile?.name || 'أستاذ المادة';
    setLessons((prev) =>
      prev.map((l) =>
        l.id === lessonId
          ? {
              ...l,
              status: 'published',
              teacherApproved: true,
              teacherApprovedAt: new Date().toISOString(),
              teacherApprovedBy: reviewer,
              updatedAt: new Date().toISOString()
            }
          : l
      )
    );
  };

  // Duplicate a lesson (starts as unapproved draft per Phase 9 rule)
  const handleDuplicateLesson = (lessonToDup: LivingBookLesson) => {
    const duplicated: LivingBookLesson = {
      ...lessonToDup,
      id: `lesson_${Date.now()}`,
      title: `${lessonToDup.title} (نسخة مكررة)`,
      status: 'draft',
      teacherApproved: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setLessons((prev) => [duplicated, ...prev]);
  };

  // Toggle Archive
  const handleToggleArchiveLesson = (lessonId: string) => {
    setLessons((prev) =>
      prev.map((l) =>
        l.id === lessonId
          ? { ...l, status: l.status === 'archived' ? 'published' : 'archived', updatedAt: new Date().toISOString() }
          : l
      )
    );
  };

  // Delete Lesson
  const handleDeleteLesson = (lessonId: string) => {
    setLessons((prev) => prev.filter((l) => l.id !== lessonId));
  };

  // Update a lesson's 3D/visual asset when overridden from the AI Selection Review Queue
  const handleUpdateLessonAsset = (lessonId: string, newAsset: BairaqVisualAssetRecord) => {
    setLessons((prev) =>
      prev.map((l) => {
        if (l.id !== lessonId && !l.title.includes(lessonId)) return l;
        const newHtml = repairAndEnhanceBookHtml(
          generateWorldClassLivingBookHtml({
            lessonTitle: l.title,
            subject: l.subject,
            grade: l.grade,
            unit: l.unit,
            preferredAssetId: newAsset.engineSpecId || newAsset.id
          }),
          l.title,
          l.subject
        );
        return {
          ...l,
          customHtmlCode: newHtml,
          selfContainedHtml: newHtml,
          assetProvenance: {
            assetId: newAsset.id,
            assetNameAr: newAsset.nameAr,
            sourceId: newAsset.sourceId,
            licenseType: newAsset.licenseType,
            authorCredit:
              newAsset.author?.organization ||
              newAsset.author?.name ||
              'فريق المحتوى العلمي — بوابة بيرق',
            originalSourceUrl: newAsset.originalSourceUrl,
            verifiedOrigin: 'verified_scientific_asset'
          },
          updatedAt: new Date().toISOString()
        };
      })
    );
  };

  return (
    <div className="w-full flex flex-col gap-4 p-1 sm:p-2">
      {/* 1. Main View: Library or Reader */}
      {currentView === 'library' && (
        <LivingBookLibrary
          lessons={lessons}
          isTeacher={isTeacher}
          onOpenLesson={handleOpenLesson}
          onOpenNewLessonWizard={() => setShowAuthoringWizard(true)}
          onOpenAssetManager={() => setShowAssetManager(true)}
          onOpenAcceptanceSuite={() => setShowAcceptanceSuite(true)}
          onApproveLesson={handleApproveLesson}
          onOpenReports={(lesson) => setReportingLesson(lesson)}
          onDuplicateLesson={handleDuplicateLesson}
          onToggleArchiveLesson={handleToggleArchiveLesson}
          onDeleteLesson={handleDeleteLesson}
        />
      )}

      {currentView === 'reader' && activeLesson && (
        <LivingBookReader
          lesson={activeLesson}
          isTeacher={isTeacher}
          onBackToLibrary={handleBackToLibrary}
          onUpdateLesson={handleSaveLesson}
        />
      )}

      {/* 2. Full-Screen Direct Claude Studio for Teacher */}
      {showAuthoringWizard && (
        <LivingBookAuthoringWizard
          onClose={() => setShowAuthoringWizard(false)}
          onSaveLesson={handleSaveLesson}
          onOpenAssetManager={() => setShowAssetManager(true)}
          userProfile={userProfile}
          teacherData={teacherData}
          assignedSections={assignedSections}
          selectedClass={selectedClass}
          schoolId={schoolId}
        />
      )}

      {/* 3. Modal: Teacher Analytics & Reports */}
      {reportingLesson && (
        <LivingBookReportsModal
          lesson={reportingLesson}
          onClose={() => setReportingLesson(null)}
        />
      )}

      {/* 4. Phase 8 Modal: Bairaq Visual Assets Library Admin & Governance Dashboard */}
      {showAssetManager && (
        <LivingBookAssetManagerModal
          onClose={() => setShowAssetManager(false)}
          lessons={lessons}
          onOpenLesson={handleOpenLesson}
          onUpdateLessonAsset={handleUpdateLessonAsset}
          reviewerName={teacherData?.name || userProfile?.name || 'مشرف المحتوى العلمي — بوابة بيرق'}
        />
      )}

      {/* 5. Phase 11 Modal: 12 Acceptance Criteria & Live 4 Edge-Case Simulator */}
      <LivingBookAcceptanceSuiteModal
        isOpen={showAcceptanceSuite}
        onClose={() => setShowAcceptanceSuite(false)}
        lessons={lessons}
      />
    </div>
  );
};
