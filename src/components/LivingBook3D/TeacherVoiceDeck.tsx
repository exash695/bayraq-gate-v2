import React, { useState } from 'react';
import { Volume2, VolumeX, Play, Pause, RotateCcw, Edit3, Check, Sparkles } from 'lucide-react';

interface TeacherVoiceDeckProps {
  teacherName?: string;
  teacherAvatar?: string;
  teacherSpecialty?: string;
  pageTitle: string;
  voiceScript?: string;
  isTeacher?: boolean;
  onUpdateScript?: (newScript: string) => void;
}

export const TeacherVoiceDeck: React.FC<TeacherVoiceDeckProps> = ({
  teacherName = 'الأستاذ المعتمد',
  teacherAvatar,
  teacherSpecialty,
  pageTitle,
  voiceScript,
  isTeacher = false,
  onUpdateScript
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentScript, setCurrentScript] = useState(
    voiceScript || `أهلاً بكم يا أبطال، في هذه الصفحة سنتناول مفهوم «${pageTitle}». ركزوا جيداً في المجسم التفاعلي ولاحظوا الأجزاء الدقيقة ووظيفة كل منها!`
  );

  const toggleSpeech = () => {
    try {
      if (isPlaying) {
        window.speechSynthesis.cancel();
        setIsPlaying(false);
      } else {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(currentScript);
        utterance.lang = 'ar-SA';
        utterance.rate = 0.95;
        utterance.pitch = 1.0;

        utterance.onend = () => setIsPlaying(false);
        utterance.onerror = () => setIsPlaying(false);

        window.speechSynthesis.speak(utterance);
        setIsPlaying(true);
      }
    } catch (e) {
      console.warn("Speech synthesis error:", e);
      setIsPlaying(false);
    }
  };

  const handleSaveScript = () => {
    setIsEditing(false);
    if (onUpdateScript) {
      onUpdateScript(currentScript);
    }
  };

  return (
    <div className="bg-gradient-to-r from-[#070e24] via-[#0b1638] to-[#070e24] border border-cyan-500/30 rounded-2xl p-4 shadow-xl text-white" dir="rtl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        
        {/* Teacher Avatar and Info */}
        <div className="flex items-center gap-3">
          <div className="relative">
            {teacherAvatar ? (
              <img
                src={teacherAvatar}
                alt={teacherName}
                className="w-12 h-12 rounded-2xl object-cover border-2 border-cyan-400 shadow-md"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center text-xl font-black text-white border border-cyan-300/40 shadow-md">
                👨‍🏫
              </div>
            )}
            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#070e24]" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-white">{teacherName}</h4>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                مدرس المادة المعتمد
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {teacherSpecialty ? `اختصاص: ${teacherSpecialty}` : 'الشرح الصوتي الموثق للمنهج المدرسي'}
            </p>
          </div>
        </div>

        {/* Audio Controls */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {isTeacher && (
            <button
              type="button"
              onClick={() => {
                if (isEditing) handleSaveScript();
                else setIsEditing(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 flex items-center gap-1.5 border border-white/10 transition-colors"
            >
              {isEditing ? <Check size={14} className="text-emerald-400" /> : <Edit3 size={14} />}
              <span>{isEditing ? 'حفظ الشرح' : 'تعديل الشرح'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleSpeech}
            className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
              isPlaying
                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/30 animate-pulse'
                : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-cyan-500/25'
            }`}
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
            <span>{isPlaying ? 'إيقاف الشرح' : 'استمع إلى الأستاذ 🎙️'}</span>
          </button>
        </div>
      </div>

      {/* Script Text Box / Editor */}
      <div className="mt-3 pt-3 border-t border-white/10">
        {isEditing ? (
          <textarea
            rows={2}
            value={currentScript}
            onChange={(e) => setCurrentScript(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-900 border border-cyan-500/40 text-xs text-white leading-relaxed focus:outline-none focus:border-cyan-400"
            placeholder="اكتب نص الشرح الصوتي الخاص بهذه الصفحة..."
          />
        ) : (
          <div className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed bg-[#050b1d]/60 p-2.5 rounded-xl border border-white/5">
            <Volume2 size={15} className="text-cyan-400 shrink-0 mt-0.5" />
            <p className="line-clamp-2">{currentScript}</p>
          </div>
        )}
      </div>
    </div>
  );
};
