import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { 
  buildHumanHeartModel, 
  buildPlasmaMembraneModel, 
  buildGeometryLabModel, 
  buildFaradayCircuitModel, 
  buildEnglishBodyModel,
  buildBiologyCellModel,
  buildChemistryMoleculeModel,
  Interactive3DPart,
  ModelBuildResult
} from './Educational3DModels';
import { ZoomIn, ZoomOut, Play, Pause, RotateCcw, Eye, EyeOff, Volume2, Layers, Move, Compass, Info } from 'lucide-react';

interface SubjectDynamic3DSceneProps {
  subject: string;
  topicTitle: string;
  variableValue?: number;
  isTeacherMode?: boolean;
  onPartSelected?: (part: Interactive3DPart) => void;
  selectedPartId?: string | null;
}

export const SubjectDynamic3DScene: React.FC<SubjectDynamic3DSceneProps> = ({
  subject,
  topicTitle,
  variableValue = 1,
  isTeacherMode = false,
  onPartSelected
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const modelBuildRef = useRef<ModelBuildResult | null>(null);

  // Interaction controls (Group 2 Viewport Tools)
  const [isPlaying, setIsPlaying] = useState(true);
  const [interactionMode, setInteractionMode] = useState<'rotate' | 'pan'>('rotate');
  const [isExploded, setIsExploded] = useState(false);
  const [activePart, setActivePart] = useState<Interactive3DPart | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showInfoCard, setShowInfoCard] = useState(true);
  const [availableParts, setAvailableParts] = useState<Interactive3DPart[]>([]);
  const [hasMultipleLayers, setHasMultipleLayers] = useState(false);
  const [hudIdle, setHudIdle] = useState(false);
  const idleTimerRef = useRef<number | null>(null);

  // Drag rotation & pan state
  const isDraggingRef = useRef(false);
  const prevPointerRef = useRef({ x: 0, y: 0 });
  const targetRotationRef = useRef({ x: 0.2, y: 0 });
  const currentRotationRef = useRef({ x: 0.2, y: 0 });
  const targetPanRef = useRef({ x: 0, y: 0 });
  const currentPanRef = useRef({ x: 0, y: 0 });
  const targetZoomRef = useRef(5.5);
  const currentZoomRef = useRef(5.5);
  const interactionModeRef = useRef<'rotate' | 'pan'>('rotate');

  useEffect(() => {
    interactionModeRef.current = interactionMode;
  }, [interactionMode]);

  const wakeHud = useCallback(() => {
    setHudIdle(false);
    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setHudIdle(true);
    }, 3600);
  }, []);

  useEffect(() => {
    wakeHud();
    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, [wakeHud]);

  // Determine model type from subject & topic text
  const determineModelBuilder = useCallback(() => {
    const text = `${subject} ${topicTitle}`.toLowerCase();
    
    if (text.includes('قلب') || text.includes('دوران') || text.includes('بطين') || text.includes('أذين') || text.includes('شريان') || text.includes('heart')) {
      return buildHumanHeartModel();
    }
    if (text.includes('غشاء بلازمي') || text.includes('نفوذية') || text.includes('دهون مفسفرة') || text.includes('membrane')) {
      return buildPlasmaMembraneModel();
    }
    if (text.includes('خلية') || text.includes('خلايا') || text.includes('نواة') || text.includes('مايتوكوندريا') || text.includes('بدائية') || text.includes('حقيقية') || text.includes('سايتوبلازم') || text.includes('cell')) {
      return buildBiologyCellModel();
    }
    if (text.includes('كيمياء') || text.includes('ذرة') || text.includes('جزيء') || text.includes('آصرة') || text.includes('تفاعل') || text.includes('أيون') || text.includes('مدار') || text.includes('إلكترون') || text.includes('chem') || text.includes('atom') || text.includes('molecule')) {
      return buildChemistryMoleculeModel();
    }
    if (text.includes('حث') || text.includes('فراداي') || text.includes('مغناطيس') || text.includes('فيض') || text.includes('كهرباء') || text.includes('فيزياء') || text.includes('قوة') || text.includes('حركة') || text.includes('faraday') || text.includes('magnet')) {
      return buildFaradayCircuitModel();
    }
    if (text.includes('english') || text.includes('body') || text.includes('have') || text.includes('has') || text.includes('legs') || text.includes('arms') || text.includes('انكليزي') || text.includes('إنكليز')) {
      return buildEnglishBodyModel();
    }
    if (text.includes('رياضيات') || text.includes('هندسة') || text.includes('مكعب') || text.includes('حجم') || text.includes('مساحة') || text.includes('math') || text.includes('geometry')) {
      return buildGeometryLabModel('cube');
    }

    // Default fallback based on high-level subject
    if (subject.includes('أحياء') || subject.includes('علوم')) {
      return buildBiologyCellModel();
    }
    if (subject.includes('كيمياء')) {
      return buildChemistryMoleculeModel();
    }
    if (subject.includes('فيزياء')) {
      return buildFaradayCircuitModel();
    }
    if (subject.includes('إنكليز') || subject.includes('لغة')) {
      return buildEnglishBodyModel();
    }
    return buildGeometryLabModel('cube');
  }, [subject, topicTitle]);

  // Audio Speech Pronunciation for Parts
  const playPartVoice = (part: Interactive3DPart) => {
    try {
      window.speechSynthesis.cancel();
      const isEnglish = Boolean(part.englishName && subject.includes('إنكليز'));
      const textToSpeak = isEnglish ? (part.englishName || part.name) : `${part.name}. ${part.functionText}`;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = isEnglish ? 'en-US' : 'ar-SA';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis unavailable:", e);
    }
  };

  const handleSelectPart = (part: Interactive3DPart) => {
    wakeHud();
    setActivePart(part);
    setShowInfoCard(true);
    if (onPartSelected) onPartSelected(part);
    playPartVoice(part);

    // Highlight part in 3D scene
    if (modelRootRef.current) {
      modelRootRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.userData.partId === part.id) {
            child.scale.set(1.15, 1.15, 1.15);
          } else {
            child.scale.set(1.0, 1.0, 1.0);
          }
        }
      });
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Scene, Camera, Renderer (Calm Studio Background)
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const bgColor = isTeacherMode ? 0x0b1120 : 0x0f172a;
    scene.background = new THREE.Color(bgColor);

    const aspect = container.clientWidth / container.clientHeight;
    const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: true
    });
    rendererRef.current = renderer;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 2. Calm Studio Lighting Rig (No harsh neon glow)
    const ambientLight = new THREE.AmbientLight(0xf8fafc, 0.95);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
    keyLight.position.set(4, 8, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.9);
    fillLight.position.set(-5, 4, -3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe2e8f0, 0.65);
    rimLight.position.set(0, 5, -6);
    scene.add(rimLight);

    // 3. Matte Studio Pedestal & Soft Shadow Disc
    const pedestalGeo = new THREE.CylinderGeometry(2.35, 2.5, 0.12, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.75,
      metalness: 0.15
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.08;
    scene.add(pedestal);

    const shadowDiscGeo = new THREE.CircleGeometry(2.2, 48);
    const shadowDiscMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.35
    });
    const shadowDisc = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = -0.015;
    scene.add(shadowDisc);

    // 4. Build Specific Model
    const modelResult = determineModelBuilder();
    modelBuildRef.current = modelResult;
    setAvailableParts(modelResult.parts);
    setHasMultipleLayers(modelResult.rootGroup.children.length > 1);
    if (modelResult.parts.length > 0) {
      setActivePart(modelResult.parts[0]);
    }

    const rootModel = modelResult.rootGroup;
    modelRootRef.current = rootModel;
    scene.add(rootModel);

    // Set camera position
    const camPos = modelResult.defaultCameraPos || [0, 2.2, 5.5];
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    const lookPos = modelResult.lookAtPos || [0, 1.5, 0];
    camera.lookAt(lookPos[0], lookPos[1], lookPos[2]);
    targetZoomRef.current = camPos[2];
    currentZoomRef.current = camPos[2];

    // Raycaster for touch/click selection of 3D parts
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (clientX: number, clientY: number) => {
      wakeHud();
      isDraggingRef.current = true;
      prevPointerRef.current = { x: clientX, y: clientY };
    };

    const handlePointerMove = (clientX: number, clientY: number) => {
      if (!isDraggingRef.current) return;
      wakeHud();
      const dx = clientX - prevPointerRef.current.x;
      const dy = clientY - prevPointerRef.current.y;
      prevPointerRef.current = { x: clientX, y: clientY };

      if (interactionModeRef.current === 'pan') {
        targetPanRef.current.x = Math.max(-2.2, Math.min(2.2, targetPanRef.current.x + dx * 0.008));
        targetPanRef.current.y = Math.max(-1.6, Math.min(1.6, targetPanRef.current.y - dy * 0.008));
      } else {
        targetRotationRef.current.y += dx * 0.008;
        targetRotationRef.current.x += dy * 0.008;
        targetRotationRef.current.x = Math.max(-0.6, Math.min(0.8, targetRotationRef.current.x));
      }
    };

    const handlePointerUp = () => {
      isDraggingRef.current = false;
    };

    const handleCanvasClick = (clientX: number, clientY: number) => {
      wakeHud();
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(rootModel.children, true);

      if (intersects.length > 0) {
        let hitObj: THREE.Object3D | null = intersects[0].object;
        while (hitObj && !hitObj.userData?.partId && hitObj.parent !== rootModel && hitObj.parent !== scene) {
          hitObj = hitObj.parent;
        }

        const partId = hitObj?.userData?.partId;
        if (partId) {
          const matchedPart = modelResult.parts.find(p => p.id === partId);
          if (matchedPart) {
            handleSelectPart(matchedPart);
          }
        }
      }
    };

    // DOM Mouse Events
    const onMouseDown = (e: MouseEvent) => handlePointerDown(e.clientX, e.clientY);
    const onMouseMove = (e: MouseEvent) => handlePointerMove(e.clientX, e.clientY);
    const onMouseUp = () => handlePointerUp();
    const onClick = (e: MouseEvent) => handleCanvasClick(e.clientX, e.clientY);

    // Touch Events for Mobile (Android & iOS)
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2) {
        wakeHud();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        targetZoomRef.current = Math.max(2.8, Math.min(8.5, 1200 / dist));
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.changedTouches.length === 1) {
        handlePointerUp();
        handleCanvasClick(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      wakeHud();
      targetZoomRef.current = Math.max(2.8, Math.min(8.5, targetZoomRef.current + e.deltaY * 0.005));
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    domEl.addEventListener('click', onClick);
    domEl.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    domEl.addEventListener('wheel', onWheel, { passive: false });

    // Resize Observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Render & Animation Loop
    let lastTime = performance.now();
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);

      const now = performance.now();
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      const elapsed = now / 1000;

      // Smooth camera orbit rotation & pan lerp
      currentRotationRef.current.x += (targetRotationRef.current.x - currentRotationRef.current.x) * 0.12;
      currentRotationRef.current.y += (targetRotationRef.current.y - currentRotationRef.current.y) * 0.12;
      currentPanRef.current.x += (targetPanRef.current.x - currentPanRef.current.x) * 0.14;
      currentPanRef.current.y += (targetPanRef.current.y - currentPanRef.current.y) * 0.14;
      currentZoomRef.current += (targetZoomRef.current - currentZoomRef.current) * 0.12;

      if (rootModel) {
        rootModel.rotation.y = currentRotationRef.current.y;
        rootModel.rotation.x = currentRotationRef.current.x;
        rootModel.position.x = currentPanRef.current.x;
        rootModel.position.y = currentPanRef.current.y;

        // Custom animation function
        if (isPlaying && modelResult.updateAnimation) {
          modelResult.updateAnimation(delta, elapsed, variableValue);
        }
      }

      camera.position.z = currentZoomRef.current;
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      resizeObserver.disconnect();
      domEl.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      domEl.removeEventListener('click', onClick);
      domEl.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      domEl.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
  }, [determineModelBuilder, isTeacherMode, variableValue, isPlaying, wakeHud]);

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center select-none"
      dir="rtl"
      onPointerMove={wakeHud}
      onTouchStart={wakeHud}
    >
      {/* 3D Canvas Container */}
      <div 
        ref={containerRef} 
        className="w-full h-full min-h-[420px] max-h-[640px] cursor-grab active:cursor-grabbing rounded-2xl overflow-hidden shadow-inner relative"
      />

      {/* Group 2: Viewport Tools (Auto-hiding on idle, capability-aware) */}
      <div
        className={`absolute top-3 right-3 left-3 z-10 flex flex-wrap items-center justify-between gap-1.5 transition-opacity duration-300 ${
          hudIdle ? 'opacity-20 hover:opacity-100' : 'opacity-100'
        }`}
      >
        <div className="flex items-center flex-wrap gap-1 bg-slate-900/80 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/60 shadow-lg">
          {/* Rotate Mode */}
          <button
            type="button"
            onClick={() => {
              wakeHud();
              setInteractionMode('rotate');
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
              interactionMode === 'rotate'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
            title="تدوير المجسم"
          >
            <Compass size={14} />
            <span>تدوير</span>
          </button>

          {/* Pan Mode */}
          <button
            type="button"
            onClick={() => {
              wakeHud();
              setInteractionMode('pan');
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
              interactionMode === 'pan'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
            title="تحريك زاوية المشهد"
          >
            <Move size={14} />
            <span>تحريك</span>
          </button>

          {/* Zoom In */}
          <button
            type="button"
            onClick={() => {
              wakeHud();
              targetZoomRef.current = Math.max(2.8, targetZoomRef.current - 0.65);
            }}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            title="تقريب"
          >
            <ZoomIn size={15} />
          </button>

          {/* Zoom Out */}
          <button
            type="button"
            onClick={() => {
              wakeHud();
              targetZoomRef.current = Math.min(8.5, targetZoomRef.current + 0.65);
            }}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            title="تبعيد"
          >
            <ZoomOut size={15} />
          </button>

          {/* Show/Hide Layers (Only shown when model has multiple layers) */}
          {hasMultipleLayers && (
            <button
              type="button"
              onClick={() => {
                wakeHud();
                const nextExplode = !isExploded;
                setIsExploded(nextExplode);
                if (modelRootRef.current) {
                  modelRootRef.current.children.forEach((child, idx) => {
                    const factor = nextExplode ? 1 : 0;
                    const angle = (idx / Math.max(1, modelRootRef.current!.children.length)) * Math.PI * 2;
                    child.position.x = Math.cos(angle) * 0.65 * factor;
                    child.position.z = Math.sin(angle) * 0.65 * factor;
                  });
                }
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                isExploded
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
              title="إظهار وإخفاء الطبقات"
            >
              <Layers size={14} />
              <span>الطبقات</span>
            </button>
          )}

          {/* Select Parts toggle (Only shown when parts exist) */}
          {availableParts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                wakeHud();
                setShowLabels(!showLabels);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                showLabels
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
              title="تحديد الأجزاء"
            >
              {showLabels ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>تحديد الأجزاء</span>
            </button>
          )}

          {/* Show Info toggle (Only shown when activePart exists) */}
          {activePart && (
            <button
              type="button"
              onClick={() => {
                wakeHud();
                setShowInfoCard(!showInfoCard);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                showInfoCard
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
              title="عرض المعلومات"
            >
              <Info size={14} />
              <span>المعلومات</span>
            </button>
          )}

          {/* Play/Pause Animation */}
          <button
            type="button"
            onClick={() => {
              wakeHud();
              setIsPlaying(!isPlaying);
            }}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isPlaying ? 'text-sky-300 bg-sky-500/15' : 'text-slate-400 hover:bg-slate-800'
            }`}
            title={isPlaying ? 'إيقاف الحركة مؤقتاً' : 'تشغيل الحركة'}
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          </button>

          {/* Reset View Angle */}
          <button
            type="button"
            onClick={() => {
              wakeHud();
              targetRotationRef.current = { x: 0.2, y: 0 };
              targetPanRef.current = { x: 0, y: 0 };
              targetZoomRef.current = 5.5;
              setIsExploded(false);
              if (modelRootRef.current) {
                modelRootRef.current.children.forEach((child) => {
                  child.position.x = 0;
                  child.position.z = 0;
                });
              }
            }}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            title="إعادة ضبط زاوية المشاهدة"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>

      {/* Part Selection Bar (Only shown when Select Parts is active) */}
      {showLabels && availableParts.length > 0 && (
        <div
          className={`absolute top-14 right-3 left-3 z-10 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 transition-opacity duration-300 ${
            hudIdle ? 'opacity-25 hover:opacity-100' : 'opacity-100'
          }`}
        >
          {availableParts.map((p) => {
            const isSelected = activePart?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPart(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-sky-500/25 text-white border-sky-400 shadow-sm'
                    : 'bg-slate-900/80 text-slate-300 border-slate-700/70 hover:border-slate-500'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                <span>{p.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Part Info Drawer (Bottom of Viewport, toggleable via Show Info) */}
      {activePart && showInfoCard && (
        <div className="absolute bottom-3 right-3 left-3 z-10 bg-slate-900/92 backdrop-blur-md border border-slate-700/80 rounded-xl p-3.5 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span 
                className="w-3 h-8 rounded-full shrink-0 mt-0.5"
                style={{ backgroundColor: activePart.color }}
              />
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-white">{activePart.name}</h4>
                  <button
                    type="button"
                    onClick={() => playPartVoice(activePart)}
                    className="p-1 rounded-md bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 transition-colors cursor-pointer"
                    title="الاستماع إلى النطق والشرح الصوتي"
                  >
                    <Volume2 size={14} />
                  </button>
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{activePart.description}</p>
                <p className="mt-1.5 text-[11px] font-semibold text-sky-300">
                  الوظيفة العلمية: {activePart.functionText}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInfoCard(false)}
              className="text-xs text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800/80 cursor-pointer"
              title="إخفاء المعلومات"
            >
              إخفاء
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
