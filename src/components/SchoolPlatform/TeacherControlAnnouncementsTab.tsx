import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  deleteDoc,
  setDoc,
  getDocs,
  query,
  where,
  db,
} from "../../lib/firebase";
import {
  Bell,
  Clock,
  Megaphone,
  Send,
  Trash2,
  Users,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Mic,
  Square,
  RotateCcw,
  Volume2,
  Image as ImageIcon,
  X,
  ZoomIn,
} from "lucide-react";
import { VerticalScrollPicker } from "./VerticalScrollPicker";
import { useSchoolPlatform } from "./SchoolPlatformContext";
import { broadcastService } from "../../services/broadcastService";
import { extractGradeBase, matchesBroadcastAudience } from "../../utils/gradeMatcher";

import { uploadFileToR2 } from "../../services/uploadService";

export const TeacherControlAnnouncementsTab: React.FC = () => {
  const { 
    announcementDays, 
    announcementHours, 
    announcementText, 
    resolvedSchoolId, 
    schoolId, 
    selectedTeacherClass,
    setSelectedTeacherClass,
    setAnnouncementDays, 
    setAnnouncementHours, 
    setAnnouncementText, 
    showToast, 
    targetBroadcastGrade, 
    teacherAssignedSections,
    teacherBroadcasts, 
    setTeacherBroadcasts,
    teacherData 
  } = useSchoolPlatform();

  // Voice Note Recording State for Teacher
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [announcementImageFile, setAnnouncementImageFile] = useState<File | null>(null);
  const [announcementImagePreview, setAnnouncementImagePreview] = useState<string | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  const handleSelectAnnouncementImage = (file: File | null) => {
    if (announcementImagePreview) {
      URL.revokeObjectURL(announcementImagePreview);
    }
    if (!file) {
      setAnnouncementImageFile(null);
      setAnnouncementImagePreview(null);
      return;
    }
    setAnnouncementImageFile(file);
    setAnnouncementImagePreview(URL.createObjectURL(file));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioPreviewUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      showToast("تعذر فتح الميكروفون لتسجيل البصمة الصوتية", "error");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const resetRecording = () => {
    if (isRecording) stopRecording();
    setAudioBlob(null);
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioPreviewUrl(null);
    setRecordingTime(0);
  };

  const isAllSections = !selectedTeacherClass || selectedTeacherClass === 'ALL' || selectedTeacherClass === 'كافة الشُعب';
  const targetLabel = isAllSections ? "كافة الشُعب الموكلة" : selectedTeacherClass;

  const displayedBroadcasts = useMemo(() => {
    const seen = new Set<string>();
    const safeSections = Array.isArray(teacherAssignedSections) ? teacherAssignedSections : [];
    const filtered = (teacherBroadcasts || []).filter((item: any) => {
      if (!item) return false;
      const msgKey = `${item.schoolId || ''}:::${String(item.message || item.body || '').trim()}`;
      if (seen.has(msgKey)) return false;
      seen.add(msgKey);

      if (isAllSections) {
        if (!item.targetSection || item.targetSection === 'ALL' || item.targetSection === 'الكل') return true;
        const assignedNames = safeSections.map((s: any) => typeof s === 'string' ? s : (s?.name || ''));
        return assignedNames.includes(item.targetSection) || 
               (Array.isArray(item.targetSections) && item.targetSections.some((s: string) => assignedNames.includes(s)));
      }
      return matchesBroadcastAudience(item, {
        grade: extractGradeBase(selectedTeacherClass) || selectedTeacherClass,
        section: selectedTeacherClass,
        className: selectedTeacherClass,
        isTeacher: false
      });
    });
    return filtered;
  }, [teacherBroadcasts, isAllSections, selectedTeacherClass, teacherAssignedSections]);

  return (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {lightboxImageUrl && (
                    <div
                      onClick={() => setLightboxImageUrl(null)}
                      className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxImageUrl(null)}
                        className="absolute top-5 left-5 w-11 h-11 rounded-full bg-white/10 hover:bg-rose-500 text-white flex items-center justify-center transition-all cursor-pointer"
                      >
                        <X size={22} />
                      </button>
                      <img
                        src={lightboxImageUrl}
                        alt="صورة الإعلان"
                        onClick={(e) => e.stopPropagation()}
                        className="max-w-full max-h-[88vh] rounded-2xl object-contain border border-white/15 shadow-2xl"
                      />
                    </div>
                  )}
                  {/* Left Col: Broadcast Message */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="bg-[#0E152D]/60 border border-white/5 p-6 rounded-2xl space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-white/50 uppercase tracking-widest">
                          بث إعلان عاجل في شريط التنبيهات للطلاب
                        </h3>
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-[10px] font-black">
                          <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
                          <span>الوجهة: {targetLabel}</span>
                        </div>
                      </div>

                      {/* Active target banner with direct section switcher chips */}
                      <div className="bg-purple-950/30 border border-purple-500/20 rounded-xl p-3 space-y-2.5 text-right" dir="rtl">
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <span className="text-[11px] font-black text-purple-300 block">
                              📡 نطاق الإرسال المتزامن: {targetLabel}
                            </span>
                            <span className="text-[9px] text-white/50 font-bold block">
                              {isAllSections 
                                ? `سيظهر هذا الإعلان في أشرطة شاشات جميع الطلاب في كل شُعبك الموكلة (${teacherAssignedSections?.length || 0} شُعب)` 
                                : `سيظهر هذا الإعلان فقط وحصرياً لطلاب (${selectedTeacherClass}) في شريطهم اللحظي`}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-purple-300 border border-white/5">
                            {isAllSections ? 'بث جماعي' : 'بث شعبة محددة'}
                          </span>
                        </div>

                        {/* Interactive section selector pills right on the broadcasting box */}
                        {teacherAssignedSections && teacherAssignedSections.length > 0 && (
                          <div className="pt-2 border-t border-purple-500/10 flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-white/40 ml-1">توجيه الإعلان إلى:</span>
                            {teacherAssignedSections.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setSelectedTeacherClass && setSelectedTeacherClass("ALL")}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer flex items-center gap-1 ${
                                  isAllSections
                                    ? "bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.4)] border border-purple-400"
                                    : "bg-white/5 text-white/60 hover:bg-white/10 border border-white/5"
                                }`}
                              >
                                <span>🌟 كافة الشُعب الموكلة</span>
                              </button>
                            )}
                            {teacherAssignedSections.map((sec: any) => {
                              const isCurrent = selectedTeacherClass === sec.name;
                              return (
                                <button
                                  key={sec.name}
                                  type="button"
                                  onClick={() => setSelectedTeacherClass && setSelectedTeacherClass(sec.name)}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer flex items-center gap-1 ${
                                    isCurrent
                                      ? "bg-cyan-500 text-black shadow-[0_0_10px_rgba(6,182,212,0.4)] border border-cyan-300"
                                      : "bg-white/5 text-white/60 hover:bg-white/10 border border-white/5"
                                  }`}
                                >
                                  <span>📌 {sec.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] text-white/40 font-bold block">
                          نص الإعلان أو التوجيه الهام للفرسان
                        </label>
                        <textarea
                          rows={3}
                          value={announcementText}
                          onChange={(e) => setAnnouncementText(e.target.value)}
                          placeholder="مثال: تنبيه عاجل لفرسان السادس الإعدادي: سيتم بدء البث مراجعة قواعد الوحدة الأولى بعد حوالي 15 دقيقة من الآن المرجو التحضير!"
                          className="w-full bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-xs text-white placeholder-white/20 outline-none focus:border-purple-500/40 transition-all font-sans resize-none leading-relaxed font-semibold"
                        />
                      </div>

                      {/* Voice Note Recorder for Teachers */}
                      <div className="bg-purple-950/20 border border-purple-500/20 rounded-xl p-3 space-y-2 text-right" dir="rtl">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black text-purple-300 flex items-center gap-1.5">
                            <Mic size={14} className="text-purple-400" />
                            <span>إضافة بصمة صوتية أو تسجيل صوتی 🎙️ (اختياري)</span>
                          </span>
                          {audioBlob && (
                            <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                              تم التسجيل 🎧
                            </span>
                          )}
                        </div>

                        {!isRecording && !audioBlob && (
                          <button
                            type="button"
                            onClick={startRecording}
                            className="w-full py-2 px-3 bg-purple-600/20 hover:bg-purple-600/30 text-purple-200 border border-purple-500/30 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Mic size={14} className="text-purple-400" />
                            <span>انقر لتسجيل بصمة صوتية للأستاذ</span>
                          </button>
                        )}

                        {isRecording && (
                          <div className="flex items-center justify-between bg-red-950/40 border border-red-500/30 p-2.5 rounded-lg">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                              <span className="text-xs font-mono font-bold text-red-300">
                                جاري التسجيل: {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={stopRecording}
                              className="px-3 py-1 bg-red-600 text-white rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer hover:bg-red-500"
                            >
                              <Square size={12} />
                              <span>إيقاف التسجيل</span>
                            </button>
                          </div>
                        )}

                        {audioBlob && audioPreviewUrl && (
                          <div className="space-y-1.5 bg-black/40 p-2.5 rounded-lg border border-purple-500/20">
                            <audio src={audioPreviewUrl} controls className="w-full h-8 rounded-md" />
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={resetRecording}
                                className="text-[10px] text-red-400 hover:text-red-300 font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw size={11} />
                                <span>حذف وإعادة التسجيل</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Image Attachment for Teacher Announcements */}
                      <div className="bg-purple-950/20 border border-purple-500/20 rounded-xl p-3 space-y-2 text-right" dir="rtl">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black text-purple-300 flex items-center gap-1.5">
                            <ImageIcon size={14} className="text-purple-400" />
                            <span>إرفاق صورة كإعلان 🖼️ (اختياري)</span>
                          </span>
                          {announcementImageFile && (
                            <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                              تم إرفاق صورة ✓
                            </span>
                          )}
                        </div>

                        {announcementImagePreview ? (
                          <div className="relative rounded-xl overflow-hidden bg-black/40 border border-purple-500/25 p-2">
                            <button
                              type="button"
                              onClick={() => handleSelectAnnouncementImage(null)}
                              className="absolute top-3 left-3 w-7 h-7 rounded-full bg-rose-600/90 hover:bg-rose-500 text-white flex items-center justify-center shadow-md cursor-pointer z-10"
                              title="إزالة الصورة"
                            >
                              <X size={14} />
                            </button>
                            <img
                              src={announcementImagePreview}
                              alt="معاينة صورة الإعلان"
                              className="w-full max-h-48 object-contain rounded-lg"
                            />
                            <p className="text-[10px] text-purple-200 font-bold mt-1.5 truncate">{announcementImageFile?.name}</p>
                          </div>
                        ) : (
                          <label className="w-full py-2 px-3 bg-purple-600/20 hover:bg-purple-600/30 text-purple-200 border border-purple-500/30 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer">
                            <ImageIcon size={14} className="text-purple-400" />
                            <span>انقر لاختيار صورة وإرفاقها كإعلان</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0] || null;
                                if (f) handleSelectAnnouncementImage(f);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}
                      </div>

                      <div className="space-y-1.5 p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
                        <label className="text-[10px] text-purple-300 font-extrabold block text-center">
                          تحديد مـدة بقاء الإعـلان وتوقيت الاختفاء الـتلقائي ⏱️
                        </label>
                        <div className="flex justify-center items-center gap-12 py-2">
                          <VerticalScrollPicker 
                            value={announcementHours} 
                            onChange={setAnnouncementHours} 
                            min={0} 
                            max={23} 
                            label="ساعات" 
                          />
                          <VerticalScrollPicker 
                            value={announcementDays} 
                            onChange={setAnnouncementDays} 
                            min={0} 
                            max={30} 
                            label="أيام" 
                          />
                        </div>
                        <p className="text-[9px] text-white/40 text-center font-bold">
                          💡 متبقي الإعلان: 
                          <span className="text-purple-400 mx-1">
                            {announcementDays > 0 ? `${announcementDays} يوم ` : ""}
                            {announcementHours > 0 ? `${announcementHours} ساعة` : ""}
                            {announcementDays === 0 && announcementHours === 0 ? "ساعة واحدة (حد أدنى تلقائي)" : ""}
                          </span>
                          ثم يختفي تماماً من شريط الطلاب.
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex gap-1.5">
                          {["📢 عاجل:", "⭐ تنبيه:", "🎯 هام جداً:"].map(
                            (prefix) => (
                              <button
                                key={prefix}
                                onClick={() =>
                                  setAnnouncementText(
                                    prefix + " " + announcementText,
                                  )
                                }
                                className="px-2 py-1 bg-white/5 hover:bg-white/10 text-[9px] text-white/75 font-semibold rounded-lg border border-white/5 transition-all cursor-pointer"
                              >
                                {prefix}
                              </button>
                            ),
                          )}
                        </div>

                        <button
                          disabled={isUploadingAudio || (!announcementText.trim() && !audioBlob && !announcementImageFile)}
                          onClick={async () => {
                            if (!announcementText.trim() && !audioBlob && !announcementImageFile) {
                              showToast(
                                "يرجى كتابة نص الإعلان أو تسجيل بصمة صوتية أو إرفاق صورة أولاً",
                                "error",
                              );
                              return;
                            }
                            const tName = teacherData?.name || "أستاذ المادة";
                            const tSubject = teacherData?.subject || "مادة عامة";
                            const baseText =
                              announcementText.trim() ||
                              (announcementImageFile && audioBlob
                                ? "إعلان صوتي ومصوّر من أستاذ المادة 🎙️🖼️"
                                : announcementImageFile
                                  ? "إعلان مصوّر من أستاذ المادة 🖼️"
                                  : "بصمة صوتية مسجلة من أستاذ المادة 🎙️");
                            const formattedMessage = `📢 [الأستاذ ${tName} - مادة ${tSubject}]: ${baseText}`;

                            const durationHours = (announcementDays * 24) + announcementHours || 1;
                            const expiryDateMs = Date.now() + durationHours * 3600 * 1000;

                            const targetSectionsList = isAllSections
                              ? (teacherAssignedSections || []).map((s: any) => s.name).filter(Boolean)
                              : [selectedTeacherClass];

                            const targetGradesList = isAllSections
                              ? Array.from(new Set((teacherAssignedSections || []).map((s: any) => s.name).filter(Boolean)))
                              : [selectedTeacherClass];

                            try {
                              let finalAudioUrl: string | undefined = undefined;
                              let finalImageUrl: string | undefined = undefined;
                              if (audioBlob || announcementImageFile) {
                                setIsUploadingAudio(true);
                              }

                              if (audioBlob) {
                                try {
                                  const audioFile = new File([audioBlob], `teacher_voice_${Date.now()}.webm`, { type: audioBlob.type || 'audio/webm' });
                                  finalAudioUrl = await uploadFileToR2(audioFile);
                                } catch (uploadErr) {
                                  console.warn("Upload file notice, converting to base64 fallback:", uploadErr);
                                }

                                if (!finalAudioUrl || (!finalAudioUrl.startsWith('http') && !finalAudioUrl.startsWith('/'))) {
                                  finalAudioUrl = await new Promise<string>((res) => {
                                    const reader = new FileReader();
                                    reader.onloadend = () => res((reader.result as string) || '');
                                    reader.onerror = () => res('');
                                    reader.readAsDataURL(audioBlob);
                                  });
                                }
                              }

                              if (announcementImageFile) {
                                try {
                                  finalImageUrl = await uploadFileToR2(announcementImageFile);
                                } catch (uploadImgErr) {
                                  console.warn("Upload image notice:", uploadImgErr);
                                }

                                if (!finalImageUrl || (!finalImageUrl.startsWith('http') && !finalImageUrl.startsWith('/'))) {
                                  finalImageUrl = await new Promise<string>((res) => {
                                    const reader = new FileReader();
                                    reader.onloadend = () => res((reader.result as string) || '');
                                    reader.onerror = () => res('');
                                    reader.readAsDataURL(announcementImageFile);
                                  });
                                }
                              }

                              setIsUploadingAudio(false);

                              const broadcastId = `br_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
                              const broadcastPayload = {
                                id: broadcastId,
                                message: formattedMessage,
                                rawText: announcementText,
                                author: tName,
                                subject: tSubject,
                                targetSection: isAllSections ? "ALL" : selectedTeacherClass,
                                targetSections: targetSectionsList,
                                targetSectionLabel: targetLabel,
                                targetGrades: targetGradesList.length > 0 ? targetGradesList : [targetBroadcastGrade || "الجميع"],
                                schoolId: resolvedSchoolId,
                                type: 'school_broadcast',
                                isSchoolBroadcast: true,
                                targetLocation: 'ticker',
                                isCentralPlatform: false,
                                audioUrl: finalAudioUrl || null,
                                imageUrl: finalImageUrl || null,
                                expiryDate: expiryDateMs,
                                timestamp: serverTimestamp(),
                                timestampMs: Date.now()
                              };

                              // 1. Save to Firestore
                              await setDoc(doc(db, "broadcasts", broadcastId), broadcastPayload);

                              // 2. REST API & PostgreSQL
                              try {
                                await broadcastService.sendBroadcast({
                                  id: broadcastId,
                                  schoolId: resolvedSchoolId,
                                  message: formattedMessage,
                                  targetGrades: targetGradesList,
                                  targetSection: isAllSections ? "ALL" : selectedTeacherClass,
                                  targetSections: targetSectionsList,
                                  author: tName,
                                  subject: tSubject,
                                  durationHours: durationHours,
                                  expiryDate: expiryDateMs,
                                  audioUrl: finalAudioUrl,
                                  imageUrl: finalImageUrl,
                                  targetLocation: 'ticker'
                                } as any);
                              } catch (apiErr) {
                                console.warn("broadcastService send fallback notice:", apiErr);
                              }

                              // 3. Optimistic local update
                              if (setTeacherBroadcasts) {
                                setTeacherBroadcasts(prev => [
                                  broadcastPayload,
                                  ...(prev || []).filter(b => b.id !== broadcastId && b.message !== formattedMessage)
                                ]);
                              }

                              showToast(
                                `تم بث ونشر الإعلان ${finalImageUrl ? "مع الصورة" : finalAudioUrl ? "مع البصمة الصوتية" : ""} فوراً إلى (${targetLabel})! 📡`,
                                "success",
                              );
                              setAnnouncementText("");
                              resetRecording();
                              handleSelectAnnouncementImage(null);
                            } catch (e) {
                              setIsUploadingAudio(false);
                              console.error("Error creating broadcast:", e);
                              showToast("حدث خطأ أثناء بث الإعلان", "error");
                            }
                          }}
                          className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs rounded-xl transition-all shadow-[0_0_15px_rgba(147,51,234,0.1)] cursor-pointer disabled:opacity-40"
                        >
                          {isUploadingAudio ? "جاري معالجة المرفق والرفع..." : "إرسال وبث الآن 📡"}
                        </button>
                      </div>
                    </div>

                    {/* Previews */}
                    <div className="bg-[#0E152D]/30 border border-white/5 rounded-2xl p-4">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/5">
                        <h4 className="text-[11px] text-white/50 font-black">
                          أشرطة عواجل البوابة النشطة حالياً لبوابتك
                        </h4>
                        <span className="text-[10px] text-purple-300 font-bold">
                          المعروض: {targetLabel} ({displayedBroadcasts.length})
                        </span>
                      </div>
                      <div className="space-y-2">
                        {displayedBroadcasts.length === 0 ? (
                          <div className="text-center p-6 text-white/30 text-xs">
                            لا توجد إعلانات عاجلة نشطة حالياً لـ ({targetLabel}).
                          </div>
                        ) : (
                          displayedBroadcasts.map((item) => {
                            const expiryMs = typeof item.expiryDate === 'number'
                              ? item.expiryDate
                              : (item.expiryDate ? new Date(item.expiryDate).getTime() : (item.timestampMs ? item.timestampMs + 24 * 3600 * 1000 : 0));
                            const diffMs = (expiryMs || 0) - Date.now();
                            let remainingText = "منتهي";
                            if (diffMs > 0) {
                              const diffMins = Math.round(diffMs / 60000);
                              if (diffMins < 60) {
                                remainingText = `متبقي ${diffMins} دقيقة ⏱️`;
                              } else {
                                const diffHours = Math.floor(diffMins / 60);
                                const remainingMins = diffMins % 60;
                                if (diffHours < 24) {
                                  remainingText = `متبقي ${diffHours} س ${remainingMins > 0 ? `${remainingMins} د` : ""} ⏱️`;
                                } else {
                                  const diffDays = Math.floor(diffHours / 24);
                                  const remainingHours = diffHours % 24;
                                  remainingText = `متبقي ${diffDays} ي ${remainingHours > 0 ? `${remainingHours} س` : ""} ⏱️`;
                                }
                              }
                            }

                            const itemAudioUrl = item.audioUrl || item.audio_url || item.audio;
                            const itemImageUrl = item.imageUrl || item.image_url || item.image || item.mediaUrl || item.media_url;

                            return (
                              <div
                                key={item.id}
                                className="p-3 bg-[#0B0F21]/80 border border-white/5 rounded-xl flex items-center justify-between gap-4"
                              >
                                <div className="flex-1 text-right" dir="rtl">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30">
                                      🎯 {item.targetSectionLabel || (item.targetSection === 'ALL' ? 'كافة الشُعب' : item.targetSection) || 'عام'}
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-black text-rose-300 block leading-relaxed">
                                    {item.message}
                                  </span>

                                  {/* Attached Image in Teacher Broadcast Log */}
                                  {itemImageUrl && (
                                    <div className="mt-2 relative rounded-xl overflow-hidden bg-black/50 border border-purple-500/25 max-w-md group">
                                      <img
                                        src={itemImageUrl}
                                        alt="صورة الإعلان"
                                        onClick={() => setLightboxImageUrl(itemImageUrl)}
                                        className="w-full max-h-52 object-contain cursor-zoom-in"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => setLightboxImageUrl(itemImageUrl)}
                                        className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-black/75 text-white text-[10px] font-bold flex items-center gap-1 border border-white/15 cursor-pointer"
                                      >
                                        <ZoomIn size={11} />
                                        <span>تكبير</span>
                                      </button>
                                    </div>
                                  )}

                                  {/* Audio Player in Teacher Broadcast Log */}
                                  {itemAudioUrl && (
                                    <div className="mt-2 p-2 rounded-xl bg-black/60 border border-purple-500/30 space-y-1" dir="rtl">
                                      <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black text-purple-300 flex items-center gap-1.5">
                                          <Volume2 size={12} className="text-purple-400 animate-pulse" />
                                          <span>بصمة صوتية مرفقة 🎙️ (استماع)</span>
                                        </span>
                                      </div>
                                      <audio src={itemAudioUrl} controls controlsList="nodownload" className="w-full h-8 rounded-lg" />
                                    </div>
                                  )}

                                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[9px] font-bold">
                                    <span className="text-white/30">
                                      الكاتب: {item.author || "أستاذ"} • مادة {item.subject || "عامة"}
                                    </span>
                                    <span className="text-white/10">•</span>
                                    <span className={`px-1.5 py-0.5 rounded ${diffMs > 0 ? 'text-purple-400 bg-purple-500/10' : 'text-red-400 bg-red-500/10 font-black'}`}>
                                      {remainingText}
                                    </span>
                                  </div>
                                </div>

                                <button
                                  onClick={async () => {
                                    try {
                                      // 1. Instant optimistic removal from teacher broadcasts list
                                      if (setTeacherBroadcasts) {
                                        setTeacherBroadcasts(prev => (prev || []).filter(b => b.id !== item.id && b.message !== item.message));
                                      }

                                      // 2. Delete from Firestore
                                      await deleteDoc(doc(db, "broadcasts", item.id)).catch(() => {});
                                      try {
                                        const qSnap = await getDocs(query(collection(db, "broadcasts"), where("schoolId", "==", resolvedSchoolId)));
                                        qSnap.forEach(async (d) => {
                                          if (d.data().message === item.message || d.id === item.id) {
                                            await deleteDoc(doc(db, "broadcasts", d.id)).catch(() => {});
                                          }
                                        });
                                      } catch (err) {}

                                      // 3. Delete from PostgreSQL and trigger realtime event
                                      try {
                                        await broadcastService.deleteBroadcast(item.id, item.message);
                                      } catch (apiErr) {
                                        console.warn("broadcastService delete broadcast error:", apiErr);
                                      }

                                      showToast(
                                        "تم حذف الإعلان فوراً وإزالته بنجاح من شريط الطلاب ولوحة الإعلانات",
                                        "success",
                                      );
                                    } catch (e) {
                                      console.error("Error deleting broadcast:", e);
                                      showToast("حدث خطأ أثناء الحذف", "error");
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[9px] font-bold rounded-lg border border-red-500/20 cursor-pointer shrink-0 transition-all"
                                >
                                  حذف مبكر 🗑️
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right */}
                  <div className="space-y-4 font-sans text-right">
                    <div className="bg-[#0E152D]/60 border border-white/5 rounded-2xl p-4">
                      <h4 className="text-[11px] text-white/50 font-black mb-2.5 pb-2 border-b border-white/5">
                        حول عواجل البوابة
                      </h4>
                      <p className="text-[10px] text-white/40 leading-relaxed font-bold">
                        تظهر عواجل البوابة مباشرة في الشاشات الرئيسية شريط البث
                        اللحظي (Ticker) لجميع طلاب صفوفك النشطة بشكل فوري وسلسل
                        لضمان التنسيق الفوري.
                      </p>
                    </div>
                  </div>
                </div>
  );
};
