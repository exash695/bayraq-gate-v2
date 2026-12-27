import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from 'lucide-react';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
    __bayraqYtApiCallbacks?: (() => void)[];
    __bayraqYtApiLoading?: boolean;
  }
}

function loadYouTubeIframeApi(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.YT && window.YT.Player) {
      resolve();
      return;
    }

    if (!window.__bayraqYtApiCallbacks) {
      window.__bayraqYtApiCallbacks = [];
    }
    window.__bayraqYtApiCallbacks.push(resolve);

    if (window.__bayraqYtApiLoading) {
      return;
    }
    window.__bayraqYtApiLoading = true;

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        prevReady?.();
      } catch {}
      const cbs = window.__bayraqYtApiCallbacks || [];
      window.__bayraqYtApiCallbacks = [];
      cbs.forEach(cb => {
        try {
          cb();
        } catch {}
      });
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.__bayraqYtApiLoading = false;
        reject(new Error('Failed to load YouTube API'));
      };
      document.head.appendChild(script);
    }
  });
}

function formatVideoTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00';
  const s = Math.floor(totalSeconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface ProtectedYouTubePlayerProps {
  videoId: string;
  title: string;
  studentName?: string;
  studentCode?: string;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 1.75, 2];
const CONTROLS_AUTO_HIDE_MS = 2800;

export const ProtectedYouTubePlayer: React.FC<ProtectedYouTubePlayerProps> = ({
  videoId,
  title,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const controlsTimerRef = useRef<number | null>(null);
  const playFallbackTimerRef = useRef<number | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPausedUi, setIsPausedUi] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [playerError, setPlayerError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showControls, setShowControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);

  const playbackRateRef = useRef(playbackRate);
  playbackRateRef.current = playbackRate;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const hasStartedRef = useRef(hasStarted);
  hasStartedRef.current = hasStarted;
  const isPausedUiRef = useRef(isPausedUi);
  isPausedUiRef.current = isPausedUi;

  const clearControlsTimer = useCallback(() => {
    if (controlsTimerRef.current !== null) {
      window.clearTimeout(controlsTimerRef.current);
      controlsTimerRef.current = null;
    }
  }, []);

  const clearPlayFallbackTimer = useCallback(() => {
    if (playFallbackTimerRef.current !== null) {
      window.clearTimeout(playFallbackTimerRef.current);
      playFallbackTimerRef.current = null;
    }
  }, []);

  const scheduleControlsHide = useCallback(
    (delayMs: number = CONTROLS_AUTO_HIDE_MS) => {
      clearControlsTimer();
      controlsTimerRef.current = window.setTimeout(() => {
        setShowControls(false);
        controlsTimerRef.current = null;
      }, delayMs);
    },
    [clearControlsTimer]
  );

  // Listen to native fullscreen exit
  useEffect(() => {
    const onFsChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        null;
      setIsFullscreen(Boolean(fsEl && wrapperRef.current && fsEl === wrapperRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  // Initialize standard YT.Player cleanly for each videoId
  useEffect(() => {
    let cancelled = false;
    setIsReady(false);
    setHasStarted(false);
    setIsPlaying(false);
    setIsPausedUi(false);
    setIsBuffering(false);
    setIsEnded(false);
    setPlayerError('');
    setCurrentTime(0);
    setDuration(0);
    setShowControls(false);
    hasStartedRef.current = false;

    if (!videoId) return;

    loadYouTubeIframeApi()
      .then(() => {
        if (cancelled || !playerMountRef.current || !window.YT?.Player) return;

        if (playerRef.current) {
          try {
            playerRef.current.destroy();
          } catch {}
          playerRef.current = null;
        }

        playerMountRef.current.innerHTML = '';
        const targetEl = document.createElement('div');
        targetEl.className = 'w-full h-full';
        playerMountRef.current.appendChild(targetEl);

        playerRef.current = new window.YT.Player(targetEl, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            playsinline: 1,
            enablejsapi: 1,
          },
          events: {
            onReady: (event: any) => {
              if (cancelled) return;
              setIsReady(true);
              try {
                const iframeEl = event.target?.getIframe?.();
                if (iframeEl) {
                  iframeEl.setAttribute('tabindex', '-1');
                  iframeEl.setAttribute(
                    'allow',
                    'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                  );
                  iframeEl.classList.add('w-full', 'h-full', 'select-none');
                }
                const dur = Number(event.target?.getDuration?.() || 0);
                if (dur > 0) setDuration(dur);
                event.target?.setPlaybackRate?.(playbackRateRef.current);
              } catch {}
            },
            onStateChange: (event: any) => {
              if (cancelled) return;
              const state = event.data;
              const YTState = window.YT?.PlayerState;
              if (!YTState) return;

              if (state === YTState.PLAYING) {
                clearPlayFallbackTimer();
                const isFirstStart = !hasStartedRef.current;
                hasStartedRef.current = true;
                setHasStarted(true);
                setIsPlaying(true);
                setIsPausedUi(false);
                setIsBuffering(false);
                setIsEnded(false);
                if (isFirstStart) {
                  setShowControls(false);
                  clearControlsTimer();
                } else {
                  scheduleControlsHide(2200);
                }
                try {
                  const dur = Number(event.target?.getDuration?.() || 0);
                  if (dur > 0) setDuration(dur);
                } catch {}
              } else if (state === YTState.PAUSED) {
                clearPlayFallbackTimer();
                setIsPlaying(false);
                setIsPausedUi(true);
                setIsBuffering(false);
                setShowControls(true);
                clearControlsTimer();
              } else if (state === YTState.BUFFERING) {
                clearPlayFallbackTimer();
                setIsBuffering(true);
                setIsPausedUi(false);
                hasStartedRef.current = true;
                setHasStarted(true);
              } else if (state === YTState.ENDED) {
                clearPlayFallbackTimer();
                setIsPlaying(false);
                setIsPausedUi(false);
                setIsBuffering(false);
                setIsEnded(true);
                setShowControls(true);
                clearControlsTimer();
              }
            },
            onError: (event: any) => {
              if (cancelled) return;
              clearPlayFallbackTimer();
              setIsBuffering(false);
              const code = Number(event?.data);
              if (code === 101 || code === 150) {
                setPlayerError('صاحب الفيديو عطّل التشغيل داخل المنصات الخارجية في إعدادات يوتيوب.');
              } else if (code === 100) {
                setPlayerError('تعذر العثور على الفيديو، قد يكون محذوفاً أو خاصاً (Private).');
              } else {
                setPlayerError('تعذر تشغيل الفيديو حالياً، يرجى التأكد من الاتصال بالإنترنت.');
              }
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setPlayerError('تعذر تحميل مشغّل الفيديو، يرجى التحقق من اتصال الإنترنت.');
        }
      });

    return () => {
      cancelled = true;
      clearControlsTimer();
      clearPlayFallbackTimer();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {}
        playerRef.current = null;
      }
    };
  }, [videoId, clearControlsTimer, clearPlayFallbackTimer, scheduleControlsHide]);

  // Poll video current time & duration while active
  useEffect(() => {
    if (!isReady || !isPlaying) return;
    const interval = window.setInterval(() => {
      try {
        const p = playerRef.current;
        if (!p) return;
        const cur = Number(p.getCurrentTime?.() || 0);
        const dur = Number(p.getDuration?.() || 0);
        setCurrentTime(cur);
        if (dur > 0) setDuration(dur);
      } catch {}
    }, 350);
    return () => window.clearInterval(interval);
  }, [isReady, isPlaying]);

  const startPlaybackWithMobileFallback = useCallback(() => {
    const p = playerRef.current;
    if (!p || !isReady) return;
    try {
      if (isEnded) {
        p.seekTo?.(0, true);
        setIsEnded(false);
      }
      setIsPausedUi(false);
      p.playVideo?.();
      clearPlayFallbackTimer();
      playFallbackTimerRef.current = window.setTimeout(() => {
        if (!isPlayingRef.current && playerRef.current) {
          try {
            playerRef.current.mute?.();
            setIsMuted(true);
            playerRef.current.playVideo?.();
          } catch {}
        }
      }, 650);
    } catch {}
  }, [isReady, isEnded, clearPlayFallbackTimer]);

  const handleTogglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p || !isReady) return;
    try {
      if (isPlaying && !isPausedUi) {
        // Cover the iframe synchronously BEFORE pausing so YouTube's Pause screen / Share / Clock never flashes
        clearPlayFallbackTimer();
        setIsPausedUi(true);
        setIsPlaying(false);
        setShowControls(true);
        clearControlsTimer();
        p.pauseVideo?.();
      } else {
        startPlaybackWithMobileFallback();
        setShowControls(false);
        clearControlsTimer();
      }
    } catch {}
  }, [isReady, isPlaying, isPausedUi, startPlaybackWithMobileFallback, clearControlsTimer, clearPlayFallbackTimer]);

  // Exact YouTube tap behavior: tapping the video surface toggles controls visibility only (never pauses or shrinks)
  const handleVideoSurfaceTap = useCallback(() => {
    if (!hasStartedRef.current || isEnded || isPausedUiRef.current) return;
    setShowControls(prev => {
      const next = !prev;
      if (next && isPlayingRef.current) {
        scheduleControlsHide();
      } else {
        clearControlsTimer();
      }
      return next;
    });
  }, [scheduleControlsHide, clearControlsTimer]);

  const handleSeek = (nextSec: number) => {
    const p = playerRef.current;
    if (!p || !isReady) return;
    const clamped = Math.max(0, Math.min(duration || nextSec, nextSec));
    try {
      p.seekTo?.(clamped, true);
      setCurrentTime(clamped);
      if (isPlaying && !isPausedUi) scheduleControlsHide();
    } catch {}
  };

  const handleSkip = (deltaSeconds: number) => {
    handleSeek(currentTime + deltaSeconds);
  };

  const handleToggleMute = () => {
    const p = playerRef.current;
    if (!p || !isReady) return;
    try {
      if (isMuted) {
        p.unMute?.();
        p.setVolume?.(100);
        setIsMuted(false);
      } else {
        p.mute?.();
        setIsMuted(true);
      }
      if (isPlaying && !isPausedUi) scheduleControlsHide();
    } catch {}
  };

  const handleCycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(playbackRate);
    const nextRate = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(nextRate);
    try {
      playerRef.current?.setPlaybackRate?.(nextRate);
    } catch {}
    if (isPlaying && !isPausedUi) scheduleControlsHide();
  };

  const handleToggleFullscreen = async () => {
    const el = wrapperRef.current as any;
    if (!el) return;

    if (isFullscreen || isPseudoFullscreen) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      } else if ((document as any).webkitFullscreenElement) {
        (document as any).webkitExitFullscreen?.();
      }
      setIsPseudoFullscreen(false);
      return;
    }

    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      } else {
        setIsPseudoFullscreen(true);
      }
    } catch {
      setIsPseudoFullscreen(true);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const showPausedOrEndedOverlay = hasStarted && (isPausedUi || isEnded || (!isPlaying && !isBuffering));
  const controlsVisible = !playerError && hasStarted && (showControls || showPausedOrEndedOverlay);
  const inFullscreen = isFullscreen || isPseudoFullscreen;

  return (
    <div
      ref={wrapperRef}
      onContextMenu={e => e.preventDefault()}
      onPointerMove={e => {
        // Desktop mouse hover reveals controls gently; touch devices use clean tap toggle only
        if (e.pointerType !== 'mouse') return;
        if (!hasStarted || showPausedOrEndedOverlay) return;
        setShowControls(true);
        if (isPlaying && !isPausedUi) scheduleControlsHide();
      }}
      className={
        inFullscreen
          ? 'fixed inset-0 z-[120] bg-black flex items-center justify-center select-none'
          : 'relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-slate-700/60 shadow-[0_12px_35px_rgba(2,6,23,0.6)] select-none'
      }
    >
      {/* Locked 16:9 Stage — never shrinks or shifts when controls appear/disappear */}
      <div
        className={
          inFullscreen
            ? 'relative w-full aspect-video max-h-full overflow-hidden bg-black'
            : 'relative w-full h-full overflow-hidden bg-black'
        }
      >
        {/*
          Vertically padded & clipped YouTube iframe:
          For a 16:9 video, extending top & bottom equally by 72px keeps the video 100% centered & uncropped
          while slicing YouTube's top title / Watch Later clock / Share arrow and bottom bar / logo off-screen
          with zero solid masks shrinking the visible video frame.
        */}
        <div
          ref={playerMountRef}
          className={`absolute left-0 right-0 -top-[72px] h-[calc(100%+144px)] w-full select-none ${
            hasStarted ? 'pointer-events-none' : ''
          }`}
          aria-hidden="true"
        />

        {/* Error State Overlay */}
        {playerError && (
          <div className="absolute inset-0 z-40 bg-[#090F1E] flex flex-col items-center justify-center p-5 text-center gap-3">
            <AlertCircle size={28} className="text-rose-400" />
            <p className="text-xs sm:text-sm font-bold text-rose-200 max-w-md">{playerError}</p>
          </div>
        )}

        {/* Idle Overlay (!hasStarted): 3x3 Shield Grid passes center tap straight to YouTube's native Play button */}
        {!playerError && !hasStarted && (
          <>
            <div className="absolute inset-0 z-20 grid grid-cols-[1fr_92px_1fr] grid-rows-[1fr_72px_1fr]">
              <div onClick={handleTogglePlay} className="pointer-events-auto" />
              <div onClick={handleTogglePlay} className="pointer-events-auto" />
              <div onClick={handleTogglePlay} className="pointer-events-auto" />
              <div onClick={handleTogglePlay} className="pointer-events-auto" />
              <div className="pointer-events-none" />
              <div onClick={handleTogglePlay} className="pointer-events-auto" />
              <div onClick={handleTogglePlay} className="pointer-events-auto" />
              <div onClick={handleTogglePlay} className="pointer-events-auto" />
              <div onClick={handleTogglePlay} className="pointer-events-auto" />
            </div>

            <div className="absolute inset-0 z-[25] pointer-events-none flex flex-col items-center justify-center p-4 text-center bg-[#090F1E]">
              {videoId && (
                <img
                  src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                  alt={title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-[#090F1E]/70" />

              <div className="relative z-10 flex flex-col items-center gap-2.5 max-w-md">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-l from-teal-400 to-cyan-400 text-slate-950 flex items-center justify-center shadow-[0_10px_30px_rgba(45,212,191,0.35)]">
                  {!isReady ? (
                    <Loader2 size={24} className="animate-spin" />
                  ) : (
                    <Play size={26} className="fill-slate-950 mr-[-2px]" />
                  )}
                </div>

                <div className="space-y-0.5">
                  <p className="text-xs sm:text-sm font-black text-white line-clamp-2">{title}</p>
                  <p className="text-[11px] font-bold text-teal-300/90">
                    {!isReady ? 'جاري تجهيز المحاضرة...' : 'اضغط لبدء مشاهدة المحاضرة'}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Solid Paused / Ended Overlay (prevents YouTube's Pause screen / Share / Watch Later / Related from appearing) */}
        {!playerError && showPausedOrEndedOverlay && (
          <div
            onClick={handleTogglePlay}
            className="absolute inset-0 z-20 cursor-pointer flex items-center justify-center bg-[#090F1E]"
          >
            {videoId && (
              <img
                src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                alt={title}
                referrerPolicy="no-referrer"
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/75 pointer-events-none" />

            <div className="relative z-10 flex flex-col items-center gap-2 px-4 text-center">
              <button
                type="button"
                disabled={!isReady}
                onClick={e => {
                  e.stopPropagation();
                  handleTogglePlay();
                }}
                aria-label={isEnded ? 'إعادة تشغيل المحاضرة' : 'متابعة المحاضرة'}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-teal-400/95 hover:bg-teal-300 active:scale-95 text-slate-950 flex items-center justify-center shadow-[0_10px_28px_rgba(0,0,0,0.5)] transition-transform disabled:opacity-60"
              >
                {isEnded ? (
                  <RotateCcw size={24} />
                ) : (
                  <Play size={26} className="fill-slate-950 mr-[-2px]" />
                )}
              </button>
              <p className="text-[11px] font-bold text-slate-200/90">
                {isEnded ? 'انتهت المحاضرة — اضغط للإعادة' : 'متوقف مؤقتاً'}
              </p>
            </div>
          </div>
        )}

        {/* Full-Frame Transparent Tap Layer while playing — toggles controls cleanly like YouTube */}
        {!playerError && hasStarted && !showPausedOrEndedOverlay && (
          <div
            onClick={handleVideoSurfaceTap}
            className="absolute inset-0 z-20 cursor-pointer"
          >
            {isBuffering && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/25 pointer-events-none">
                <Loader2 size={28} className="text-teal-300 animate-spin" />
              </div>
            )}
          </div>
        )}

        {/* Unmute Prompt if browser forced muted start */}
        {isPlaying && !isPausedUi && isMuted && (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              handleToggleMute();
            }}
            className="absolute top-3 left-1/2 -translate-x-1/2 z-40 h-8 px-3 rounded-full bg-teal-400 text-slate-950 text-[11px] font-black flex items-center gap-1.5 shadow-lg"
          >
            <Volume2 size={14} />
            <span>تشغيل الصوت</span>
          </button>
        )}

        {/* YouTube-Style Absolute Overlay Controls (Zero layout shift, pure fade transition) */}
        {!playerError && hasStarted && (
          <div
            className={`absolute inset-0 z-30 pointer-events-none transition-opacity duration-200 ${
              controlsVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {/* Subtle Top Gradient Bar */}
            {!showPausedOrEndedOverlay && (
              <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/75 via-black/30 to-transparent px-3 sm:px-4 pt-2 pb-6 flex items-center justify-between gap-2">
                <p className="text-[11px] sm:text-xs font-bold text-white/95 truncate max-w-[72%]">
                  {title}
                </p>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-300/95 shrink-0">
                  <ShieldCheck size={12} />
                  <span>مشغّل محمي</span>
                </span>
              </div>
            )}

            {/* Centered Play/Pause + ±10s Overlay (only while actively playing and controls revealed) */}
            {!showPausedOrEndedOverlay && (
              <div
                dir="ltr"
                className={`absolute inset-0 flex items-center justify-center gap-6 sm:gap-10 ${
                  controlsVisible ? 'pointer-events-none' : ''
                }`}
              >
                <button
                  type="button"
                  disabled={!isReady}
                  onClick={e => {
                    e.stopPropagation();
                    handleSkip(-10);
                  }}
                  title="ترجيع 10 ثوانٍ"
                  aria-label="ترجيع 10 ثوانٍ"
                  className={`w-11 h-11 rounded-full bg-black/50 hover:bg-black/70 active:scale-95 text-white flex flex-col items-center justify-center backdrop-blur-[2px] transition-all ${
                    controlsVisible ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <RotateCcw size={16} />
                  <span className="text-[9px] font-mono font-bold leading-none mt-0.5">10</span>
                </button>

                <button
                  type="button"
                  disabled={!isReady}
                  onClick={e => {
                    e.stopPropagation();
                    handleTogglePlay();
                  }}
                  aria-label="إيقاف مؤقت"
                  className={`w-14 h-14 rounded-full bg-black/55 hover:bg-black/75 active:scale-95 text-white flex items-center justify-center backdrop-blur-[2px] transition-all ${
                    controlsVisible ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <Pause size={26} className="fill-white" />
                </button>

                <button
                  type="button"
                  disabled={!isReady}
                  onClick={e => {
                    e.stopPropagation();
                    handleSkip(10);
                  }}
                  title="تقديم 10 ثوانٍ"
                  aria-label="تقديم 10 ثوانٍ"
                  className={`w-11 h-11 rounded-full bg-black/50 hover:bg-black/70 active:scale-95 text-white flex flex-col items-center justify-center backdrop-blur-[2px] transition-all ${
                    controlsVisible ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <RotateCw size={16} />
                  <span className="text-[9px] font-mono font-bold leading-none mt-0.5">10</span>
                </button>
              </div>
            )}

            {/* Slim Translucent Bottom Bar — YouTube Mobile Style */}
            <div
              onClick={e => e.stopPropagation()}
              onPointerDown={e => e.stopPropagation()}
              onTouchStart={e => e.stopPropagation()}
              className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 sm:px-4 pt-6 pb-2 ${
                controlsVisible ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              {/* Single Slim Control Row */}
              <div dir="ltr" className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-white/95">
                  <span>{formatVideoTime(currentTime)}</span>
                  <span className="text-white/50">/</span>
                  <span className="text-white/75">{formatVideoTime(duration)}</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    disabled={!isReady}
                    aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                    className="w-8 h-8 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors"
                  >
                    {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>

                  <button
                    type="button"
                    onClick={handleCycleSpeed}
                    aria-label="تغيير سرعة التشغيل"
                    className="h-7 px-2 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-mono font-bold text-white tabular-nums whitespace-nowrap transition-colors"
                  >
                    {playbackRate}x
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    aria-label={inFullscreen ? 'تصغير الشاشة' : 'ملء الشاشة'}
                    className="w-8 h-8 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors"
                  >
                    {inFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                  </button>
                </div>
              </div>

              {/* Slim Progress Scrub Bar right at bottom edge */}
              <div dir="ltr" className="relative w-full h-4 flex items-center">
                <div className="w-full h-[3px] rounded-full bg-white/30 overflow-hidden">
                  <div
                    className="h-full bg-teal-400 rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div
                  className="absolute w-3 h-3 rounded-full bg-teal-300 shadow-[0_0_8px_rgba(45,212,191,0.8)] -translate-x-1/2 pointer-events-none"
                  style={{ left: `${progressPct}%` }}
                />
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={1}
                  value={Math.min(currentTime, duration || 100)}
                  onChange={e => handleSeek(Number(e.target.value))}
                  aria-label="شريط تقدم المحاضرة"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
