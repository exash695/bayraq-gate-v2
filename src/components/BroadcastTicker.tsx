import React, { useState, useEffect } from 'react';
import { broadcastService } from '../services/broadcastService';
import { Megaphone } from 'lucide-react';
import { useRemoteConfig } from '../services/remoteConfig';
import { matchesTargetGrades, isSchoolMatch, matchesBroadcastAudience } from '../utils/gradeMatcher';

interface BroadcastTickerProps {
  schoolId: string;
  grade: string;
  section?: string;
  isVisible: boolean;
  isTeacher?: boolean;
}

export const BroadcastTicker: React.FC<BroadcastTickerProps> = ({ schoolId, grade, section, isVisible, isTeacher }) => {
  const remoteConfig = useRemoteConfig();
  const [broadcasts, setBroadcasts] = useState<{ message: string; id: string; imageUrl?: string | null; image_url?: string | null }[]>([]);

  useEffect(() => {
    if (!isVisible) return;
    const currentSchoolId = schoolId || 'school1';

    const unsub = broadcastService.subscribeToBroadcasts(currentSchoolId, (allData) => {
      try {
        const filtered = (allData || [])
          .filter((b: any) => {
            // Exclude global celebration items that are solely for the celebrations popup modal
            if (b.type === 'global_celebration' && b.targetLocation === 'popup') return false;
            // Include ticker, both, all, or unspecified locations
            return b.targetLocation === 'ticker' || b.targetLocation === 'both' || b.targetLocation === 'all' || !b.targetLocation;
          })
          .filter((b: any) => {
            // School check
            const bSchool = b.schoolId || b.school_id;
            if (!isSchoolMatch(currentSchoolId, bSchool)) {
              return false;
            }

            // Expiry check
            const now = Date.now();
            let expMs = 0;
            const expField = b.expiryDate || b.expiry_date;
            if (typeof expField === 'number') expMs = expField;
            else if (expField?.toMillis) expMs = expField.toMillis();
            else if (expField instanceof Date) expMs = expField.getTime();
            else if (typeof expField === 'string') {
              const parsed = new Date(expField).getTime();
              expMs = isNaN(parsed) ? (Number(expField) || 0) : parsed;
            }
            if (expMs > 0 && expMs < now) return false;

            // Strict Audience & Section Matching
            return matchesBroadcastAudience(b, {
              grade,
              section,
              className: section || grade,
              isTeacher
            });
          })
          .sort((a: any, b: any) => {
            const timeA = a.timestampMs || a.timestamp_ms || (a.createdAt ? new Date(a.createdAt).getTime() : 0);
            const timeB = b.timestampMs || b.timestamp_ms || (b.createdAt ? new Date(b.createdAt).getTime() : 0);
            return timeB - timeA;
          })
          .slice(0, 10);
        setBroadcasts(filtered);
      } catch (err) {
        console.warn("Ticker filter error:", err);
      }
    });

    return () => unsub();
  }, [schoolId, grade, section, isVisible, isTeacher]);

  if (!remoteConfig.tickerEnabled) {
    return null;
  }

  const getBroadcastMessage = (b: any): string => {
    if (!b) return '';
    const msg = b.message ?? b.rawText ?? b.text ?? b.title ?? '';
    if (typeof msg === 'string') return msg;
    try { return String(msg); } catch { return ''; }
  };

  const broadcastsList = [
    ...(remoteConfig.tickerText ? [{ id: 'cloud_remote_ticker', message: `📢 [إعلان سحابي عاجل]: ${remoteConfig.tickerText}` }] : []),
    ...(Array.isArray(broadcasts) ? broadcasts : [])
  ].filter(Boolean);

  // Calculate length based on content to adapt the animation speed
  const tickerTextLength = broadcastsList.reduce((acc, b) => acc + getBroadcastMessage(b).length, 0);
  const baseSpeedSeconds = remoteConfig.tickerSpeed === 'fast' ? 10 : remoteConfig.tickerSpeed === 'slow' ? 35 : 20;
  const dynamicDuration = Math.max(tickerTextLength * 0.15 + 4, baseSpeedSeconds);

  return (
    <div className="bg-[#fbbf24] text-black h-full flex items-center overflow-hidden relative" dir="rtl">
      {/* Inline styles for perfect keyframe support in fake framer workspace */}
      <style>{`
        @keyframes ticker-scroll-seamless {
          0% {
            transform: translate3d(-50%, 0, 0);
          }
          100% {
            transform: translate3d(0, 0, 0);
          }
        }
        .ticker-scroller-active {
          display: flex;
          align-items: center;
          white-space: nowrap;
          animation: ticker-scroll-seamless var(--ticker-speed, 20s) linear infinite;
          width: max-content;
          pointer-events: none;
          will-change: transform;
        }
      `}</style>

      {/* Ticker Content container */}
      <div className="flex-1 overflow-hidden h-full flex items-center relative" dir="ltr">
        {broadcastsList.length === 0 ? (
          <div
            style={{ '--ticker-speed': '15s' } as React.CSSProperties}
            className="ticker-scroller-active font-black text-[11px] opacity-75 tracking-wide"
          >
            {/* First copy */}
            <div className="flex items-center justify-around px-6 shrink-0 min-w-full gap-12">
              <span className="whitespace-nowrap shrink-0" dir="rtl">لا توجد تبليغات نشطة حالياً في منصة الصف</span>
              <span className="text-red-700/0 font-extrabold text-sm mx-4 shrink-0">✦</span>
            </div>
            {/* Second copy */}
            <div className="flex items-center justify-around px-6 shrink-0 min-w-full gap-12">
              <span className="whitespace-nowrap shrink-0" dir="rtl">لا توجد تبليغات نشطة حالياً في منصة الصف</span>
              <span className="text-red-700/0 font-extrabold text-sm mx-4 shrink-0">✦</span>
            </div>
          </div>
        ) : (
          <div
            style={{ '--ticker-speed': `${dynamicDuration}s` } as React.CSSProperties}
            className="ticker-scroller-active font-black text-xs md:text-xs tracking-wide"
          >
            {/* First copy */}
            <div className="flex items-center gap-12 px-6 shrink-0 min-w-full justify-around">
              <div className="flex items-center gap-12 shrink-0">
                {broadcastsList.map((b, idx) => {
                  const safeMsg = getBroadcastMessage(b);
                  return (
                    <div key={`${b?.id || idx}-1`} className="flex items-center gap-3 shrink-0" dir="rtl">
                      {idx > 0 && (
                        <span className="text-red-700 font-extrabold text-sm mx-2 shrink-0">
                          ✦
                        </span>
                      )}
                      <Megaphone className="w-3.5 h-3.5 inline-block shrink-0 text-red-700" />
                      <span className="whitespace-nowrap shrink-0">{safeMsg || 'إعلان مدرسي'}</span>
                      {((b as any).imageUrl || (b as any).image_url) && (
                        <span className="text-[10px] font-black bg-black/15 text-black px-1.5 py-0.5 rounded-md shrink-0">
                          🖼️ صورة مرفقة
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* Separator between copy 1 and copy 2 */}
              <span className="text-red-700 font-extrabold text-sm mx-4 shrink-0">
                ✦
              </span>
            </div>

            {/* Second copy for seamless transition */}
            <div className="flex items-center gap-12 px-6 shrink-0 min-w-full justify-around">
              <div className="flex items-center gap-12 shrink-0">
                {broadcastsList.map((b, idx) => {
                  const safeMsg = getBroadcastMessage(b);
                  return (
                    <div key={`${b?.id || idx}-2`} className="flex items-center gap-3 shrink-0" dir="rtl">
                      {idx > 0 && (
                        <span className="text-red-700 font-extrabold text-sm mx-2 shrink-0">
                          ✦
                        </span>
                      )}
                      <Megaphone className="w-3.5 h-3.5 inline-block shrink-0 text-red-700" />
                      <span className="whitespace-nowrap shrink-0">{safeMsg || 'إعلان مدرسي'}</span>
                      {((b as any).imageUrl || (b as any).image_url) && (
                        <span className="text-[10px] font-black bg-black/15 text-black px-1.5 py-0.5 rounded-md shrink-0">
                          🖼️ صورة مرفقة
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* Separator to balance the loop */}
              <span className="text-red-700 font-extrabold text-sm mx-4 shrink-0">
                ✦
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Left Label Section (Static badge on left side in RTL layout) */}
      <div className="h-full px-2 flex flex-col justify-center items-center bg-[#fbbf24] border-r border-black/10 shrink-0 shadow-[5px_0_15px_rgba(0,0,0,0.05)] z-20 select-none min-w-[50px]" dir="rtl">
        {isTeacher ? (
          <span className="text-[11px] font-black text-black flex items-center justify-center gap-1">
            الإذاعة <span className="text-[10px]">📡</span>
          </span>
        ) : (
          <span className="text-[9px] sm:text-[10px] font-black text-black flex flex-col items-center justify-center leading-none text-center h-full w-full">
            <span>تبليغ</span>
            <span>عاجل</span>
          </span>
        )}
      </div>
    </div>
  );
};
