import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { UniversalSpatialBlueprint, HologramNode } from './aiUniversalAnalyzer';

interface Book3DSceneProps {
  blueprint: UniversalSpatialBlueprint;
  variableValue: number;
  isFlipping?: boolean;
  isTeacherMode?: boolean;
  isExploded?: boolean;
  onNodeClick?: (node: HologramNode) => void;
}

export const Book3DScene: React.FC<Book3DSceneProps> = ({
  blueprint,
  variableValue,
  isFlipping = false,
  isTeacherMode = false,
  isExploded = false,
  onNodeClick
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Groups and animatable references
  const hologramGroupRef = useRef<THREE.Group | null>(null);
  const coreMeshRef = useRef<THREE.Mesh | null>(null);
  const coreWireRef = useRef<THREE.Mesh | null>(null);
  const laserRingsRef = useRef<THREE.Group | null>(null);
  const nodesGroupRef = useRef<THREE.Group | null>(null);
  const nodeMeshesRef = useRef<Map<string, { mesh: THREE.Object3D; basePos: THREE.Vector3; billboard: THREE.Sprite }>>(new Map());
  const linksGroupRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const bookGroupRef = useRef<THREE.Group | null>(null);

  // Interaction State
  const isDraggingRef = useRef(false);
  const prevPointerRef = useRef({ x: 0, y: 0 });
  const targetRotationRef = useRef({ x: 0.35, y: 0 });
  const currentRotationRef = useRef({ x: 0.35, y: 0 });
  const targetZoomRef = useRef(7.8);
  const currentZoomRef = useRef(7.8);
  const raycasterRef = useRef(new THREE.Raycaster());
  const pointerRef = useRef(new THREE.Vector2());

  // Track dynamic variable state safely with fallbacks
  const steps = blueprint?.variable?.steps || [];
  const curStep = steps.find(s => s.value === variableValue) || steps[0] || { sceneScale: 1.0 };
  const targetScale = curStep ? (curStep as any).sceneScale ?? 1.0 : 1.0;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Defensive fallbacks for blueprint data
    const coreEntity = blueprint?.coreEntity || {
      name: blueprint?.lessonTitle || 'العنصر المركزي',
      subtitle: (blueprint as any)?.categoryTitle || blueprint?.domainName || 'المفهوم الأساسي',
      shape: 'holographic_core' as const,
      color: '#00f0ff',
      glowColor: '#38bdf8',
      description: (blueprint as any)?.summary || ''
    };

    const hologramParams = blueprint?.hologramParams || {
      laserRingColor: coreEntity.color || '#00f0ff',
      emitterAuraColor: coreEntity.glowColor || '#38bdf8',
      particleCount: 120,
      rotationVelocity: 0.005
    };

    const nodesList: any[] = (blueprint?.nodes && blueprint.nodes.length > 0)
      ? blueprint.nodes
      : (((blueprint as any)?.hologramNodes && (blueprint as any).hologramNodes.length > 0)
        ? (blueprint as any).hologramNodes
        : []);

    // Detect Software WebGL
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const bgColor = isTeacherMode ? 0x050814 : 0x070c1e;
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.FogExp2(bgColor, 0.038);

    const aspect = container.clientWidth / container.clientHeight;
    const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
    camera.position.set(0, 5.2, 7.8);
    camera.lookAt(0, 1.8, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: true
    });
    rendererRef.current = renderer;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 2. Lighting Setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    const keySpot = new THREE.SpotLight(0xfff5e6, 2.2);
    keySpot.position.set(2, 9, 5);
    keySpot.angle = Math.PI / 4;
    keySpot.penumbra = 0.6;
    scene.add(keySpot);

    const hologramLight = new THREE.PointLight(new THREE.Color(coreEntity.color || '#00f0ff'), 2.5, 12);
    hologramLight.position.set(0, 2.5, 0);
    scene.add(hologramLight);

    const rimLight = new THREE.DirectionalLight(new THREE.Color(coreEntity.glowColor || '#38bdf8'), 1.4);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    // 3. Wooden Desk Surface (Procedural Canvas Texture)
    const deskCanvas = document.createElement('canvas');
    deskCanvas.width = 512;
    deskCanvas.height = 512;
    const dCtx = deskCanvas.getContext('2d');
    if (dCtx) {
      dCtx.fillStyle = '#18100a';
      dCtx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 512; i += 3) {
        dCtx.fillStyle = i % 6 === 0 ? 'rgba(38, 24, 15, 0.5)' : 'rgba(20, 12, 7, 0.4)';
        dCtx.fillRect(0, i, 512, 2);
      }
      dCtx.fillStyle = 'rgba(10, 6, 4, 0.6)';
      dCtx.beginPath();
      dCtx.ellipse(256, 160, 48, 24, 0.2, 0, Math.PI * 2);
      dCtx.fill();
    }
    const deskTex = new THREE.CanvasTexture(deskCanvas);
    deskTex.wrapS = THREE.RepeatWrapping;
    deskTex.wrapT = THREE.RepeatWrapping;
    deskTex.repeat.set(4, 4);

    const deskGeo = new THREE.PlaneGeometry(28, 28);
    const deskMat = new THREE.MeshStandardMaterial({
      map: deskTex,
      roughness: 0.82,
      metalness: 0.08
    });
    const deskMesh = new THREE.Mesh(deskGeo, deskMat);
    deskMesh.rotation.x = -Math.PI / 2;
    deskMesh.position.y = -0.05;
    scene.add(deskMesh);

    // 4. Realistic 3D Open Textbook
    const bookGroup = new THREE.Group();
    bookGroupRef.current = bookGroup;
    scene.add(bookGroup);

    // Leather cover
    const coverGeo = new THREE.BoxGeometry(6.4, 0.14, 4.4);
    const coverMat = new THREE.MeshStandardMaterial({
      color: 0x1a233a,
      roughness: 0.6,
      metalness: 0.2
    });
    const coverMesh = new THREE.Mesh(coverGeo, coverMat);
    coverMesh.position.y = 0.07;
    bookGroup.add(coverMesh);

    // Left Page
    const pageMat = new THREE.MeshStandardMaterial({
      color: 0xfbf8f1,
      roughness: 0.88,
      metalness: 0.02
    });
    const leftPageGeo = new THREE.BoxGeometry(2.9, 0.16, 4.1);
    const leftPage = new THREE.Mesh(leftPageGeo, pageMat);
    leftPage.position.set(-1.52, 0.2, 0);
    leftPage.rotation.z = 0.035;
    bookGroup.add(leftPage);

    // Right Page
    const rightPageGeo = new THREE.BoxGeometry(2.9, 0.16, 4.1);
    const rightPage = new THREE.Mesh(rightPageGeo, pageMat);
    rightPage.position.set(1.52, 0.2, 0);
    rightPage.rotation.z = -0.035;
    bookGroup.add(rightPage);

    // Gold book spine & title plate
    const plateGeo = new THREE.CylinderGeometry(0.08, 0.08, 4.3, 16);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.3,
      metalness: 0.85
    });
    const spine = new THREE.Mesh(plateGeo, goldMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, 0.22, 0);
    bookGroup.add(spine);

    // 5. Holographic Light Projector Base
    const emitterGeo = new THREE.CylinderGeometry(1.6, 1.8, 0.08, 32);
    const emitterMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: new THREE.Color(coreEntity.color || '#00f0ff').multiplyScalar(0.4),
      roughness: 0.3,
      metalness: 0.9
    });
    const emitter = new THREE.Mesh(emitterGeo, emitterMat);
    emitter.position.set(0, 0.32, 0);
    bookGroup.add(emitter);

    // 6. Hologram Group (Elevated above the book)
    const hologramGroup = new THREE.Group();
    hologramGroupRef.current = hologramGroup;
    scene.add(hologramGroup);

    // Hologram Laser Rings
    const laserRings = new THREE.Group();
    laserRingsRef.current = laserRings;
    hologramGroup.add(laserRings);

    const ringMat1 = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hologramParams.laserRingColor || '#00f0ff'),
      wireframe: true,
      transparent: true,
      opacity: 0.65
    });
    const ringGeo1 = new THREE.RingGeometry(1.4, 1.48, 48);
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 0.45;
    laserRings.add(ring1);

    const ringMat2 = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hologramParams.emitterAuraColor || '#38bdf8'),
      wireframe: true,
      transparent: true,
      opacity: 0.45
    });
    const ringGeo2 = new THREE.RingGeometry(2.1, 2.16, 48);
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.55;
    laserRings.add(ring2);

    // 7. Core Procedural Holographic Entity
    const coreColor = new THREE.Color(coreEntity.color || '#00f0ff');
    let coreGeo: THREE.BufferGeometry;
    switch (coreEntity.shape) {
      case 'sacred_prism':
        coreGeo = new THREE.ConeGeometry(0.9, 1.6, 6);
        break;
      case 'chronos_sphere':
        coreGeo = new THREE.TorusGeometry(0.85, 0.25, 24, 48);
        break;
      case 'dialectic_nexus':
        coreGeo = new THREE.OctahedronGeometry(0.9, 0);
        break;
      case 'quantum_lattice':
        coreGeo = new THREE.DodecahedronGeometry(0.9, 0);
        break;
      case 'semantic_matrix':
        coreGeo = new THREE.IcosahedronGeometry(0.9, 0);
        break;
      case 'holographic_core':
      default:
        coreGeo = new THREE.IcosahedronGeometry(0.85, 1);
        break;
    }

    const coreSolidMat = new THREE.MeshStandardMaterial({
      color: coreColor,
      emissive: coreColor.clone().multiplyScalar(0.7),
      roughness: 0.25,
      metalness: 0.8,
      transparent: true,
      opacity: 0.85
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreSolidMat);
    coreMesh.position.set(0, 2.2, 0);
    hologramGroup.add(coreMesh);
    coreMeshRef.current = coreMesh;

    // Outer Wireframe Hologram Aura around Core
    const coreWireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(coreEntity.glowColor || '#38bdf8'),
      wireframe: true,
      transparent: true,
      opacity: 0.5
    });
    const coreWireMesh = new THREE.Mesh(coreGeo.clone(), coreWireMat);
    coreWireMesh.scale.set(1.25, 1.25, 1.25);
    coreWireMesh.position.copy(coreMesh.position);
    hologramGroup.add(coreWireMesh);
    coreWireRef.current = coreWireMesh;

    // Floating Billboard Label for Core Entity
    const coreSprite = createArabicBillboardSprite(
      coreEntity.name || 'العنصر المركزي',
      coreEntity.subtitle || 'المفهوم الأساسي',
      coreEntity.color || '#00f0ff'
    );
    coreSprite.position.set(0, 3.2, 0);
    hologramGroup.add(coreSprite);

    // 8. Satellite Nodes and Connections
    const nodesGroup = new THREE.Group();
    nodesGroupRef.current = nodesGroup;
    hologramGroup.add(nodesGroup);

    const linksGroup = new THREE.Group();
    linksGroupRef.current = linksGroup;
    hologramGroup.add(linksGroup);

    nodeMeshesRef.current.clear();

    nodesList.forEach((node) => {
      if (!node || node.id === 'core') return;

      const nodeGroup = new THREE.Group();
      let nodeGeo: THREE.BufferGeometry;
      switch (node.shape) {
        case 'pyramid':
          nodeGeo = new THREE.ConeGeometry(0.35, 0.7, 4);
          break;
        case 'sphere':
          nodeGeo = new THREE.SphereGeometry(0.35, 24, 24);
          break;
        case 'torus':
          nodeGeo = new THREE.TorusGeometry(0.32, 0.1, 16, 32);
          break;
        case 'crystal':
          nodeGeo = new THREE.OctahedronGeometry(0.38, 0);
          break;
        case 'monolith':
        case 'cube':
          nodeGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
          break;
        case 'polyhedron':
        default:
          nodeGeo = new THREE.DodecahedronGeometry(0.36, 0);
          break;
      }

      const nodeColorHex = node.color || '#38bdf8';
      const nodeMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(nodeColorHex),
        emissive: new THREE.Color(nodeColorHex).multiplyScalar(0.5),
        roughness: 0.3,
        metalness: 0.7,
        wireframe: node.wireframe || false
      });
      const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
      nodeGroup.add(nodeMesh);

      // Pulse Ring
      const pulseGeo = new THREE.RingGeometry(0.45, 0.49, 24);
      const pulseMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(nodeColorHex),
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide
      });
      const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
      pulseRing.rotation.x = Math.PI / 2;
      nodeGroup.add(pulseRing);

      // Floating Arabic Billboard Label
      const billboard = createArabicBillboardSprite(node.label || '', node.sublabel || '', nodeColorHex);
      billboard.position.set(0, 0.75, 0);
      nodeGroup.add(billboard);

      const rawPos = Array.isArray(node.position) && node.position.length >= 3 ? node.position : [0, 1.5, 0];
      const basePos = new THREE.Vector3(rawPos[0], rawPos[1], rawPos[2]);
      nodeGroup.position.copy(basePos);
      nodeGroup.userData = { nodeData: node };

      nodesGroup.add(nodeGroup);
      nodeMeshesRef.current.set(node.id, { mesh: nodeGroup, basePos, billboard });

      // Hologram Laser Connector line to Core
      const points = [new THREE.Vector3(0, 2.2, 0), basePos];
      const linkGeo = new THREE.BufferGeometry().setFromPoints(points);
      const linkMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(nodeColorHex),
        transparent: true,
        opacity: 0.5
      });
      const line = new THREE.Line(linkGeo, linkMat);
      linksGroup.add(line);
    });

    // 9. Ambient Holographic Particle Cloud
    const particleCount = isSoftwareGl ? 60 : 180;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      pPositions[i] = (Math.random() - 0.5) * 5.5;
      pPositions[i + 1] = 0.5 + Math.random() * 3.8;
      pPositions[i + 2] = (Math.random() - 0.5) * 5.5;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: new THREE.Color(coreEntity.color || '#00f0ff'),
      size: 0.05,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending
    });
    const particles = new THREE.Points(pGeo, pMat);
    hologramGroup.add(particles);
    particlesRef.current = particles;

    // 10. Pointer Drag & Touch Rotation Handlers
    const onPointerDown = (e: PointerEvent) => {
      isDraggingRef.current = true;
      prevPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!isDraggingRef.current) return;
      const dx = e.clientX - prevPointerRef.current.x;
      const dy = e.clientY - prevPointerRef.current.y;
      prevPointerRef.current = { x: e.clientX, y: e.clientY };

      targetRotationRef.current.y += dx * 0.007;
      targetRotationRef.current.x = Math.max(0.1, Math.min(1.1, targetRotationRef.current.x + dy * 0.007));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDraggingRef.current) {
        // Check for click/tap on node
        raycasterRef.current.setFromCamera(pointerRef.current, camera);
        const intersects = raycasterRef.current.intersectObjects(nodesGroup.children, true);
        if (intersects.length > 0 && onNodeClick) {
          let topObj: THREE.Object3D | null = intersects[0].object;
          while (topObj && topObj.parent !== nodesGroup) {
            topObj = topObj.parent;
          }
          if (topObj && topObj.userData?.nodeData) {
            onNodeClick(topObj.userData.nodeData);
          }
        }
      }
      isDraggingRef.current = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoomRef.current = Math.max(4.5, Math.min(12, targetZoomRef.current + e.deltaY * 0.005));
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    container.addEventListener('wheel', onWheel, { passive: false });

    // 11. Animation Loop
    let clock = new THREE.Clock();
    const animate = () => {
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Smooth camera interpolation
      currentRotationRef.current.x += (targetRotationRef.current.x - currentRotationRef.current.x) * 0.08;
      currentRotationRef.current.y += (targetRotationRef.current.y - currentRotationRef.current.y) * 0.08;
      currentZoomRef.current += (targetZoomRef.current - currentZoomRef.current) * 0.08;

      const camRadius = currentZoomRef.current;
      const camY = Math.sin(currentRotationRef.current.x) * camRadius + 1.2;
      const horizontalDist = Math.cos(currentRotationRef.current.x) * camRadius;
      camera.position.x = Math.sin(currentRotationRef.current.y) * horizontalDist;
      camera.position.z = Math.cos(currentRotationRef.current.y) * horizontalDist;
      camera.position.y = camY;
      camera.lookAt(0, 1.8, 0);

      // Rotate Hologram Laser Rings
      if (laserRingsRef.current) {
        laserRingsRef.current.children[0].rotation.z += 0.012;
        laserRingsRef.current.children[1].rotation.z -= 0.008;
      }

      // Rotate Core Entity
      if (coreMeshRef.current) {
        coreMeshRef.current.rotation.y += 0.015;
        coreMeshRef.current.rotation.x = Math.sin(elapsed * 1.2) * 0.15;
      }
      if (coreWireRef.current) {
        coreWireRef.current.rotation.y -= 0.01;
        coreWireRef.current.rotation.z = Math.cos(elapsed * 1.5) * 0.15;
      }

      // Floating Particle Drift
      if (particlesRef.current) {
        particlesRef.current.rotation.y += 0.003;
      }

      // Node subtle animation and billboard camera orientation
      nodeMeshesRef.current.forEach(({ mesh, basePos, billboard }, id) => {
        // Orbit pulsation
        const explodeMultiplier = isExploded ? 1.75 : 1.0;
        const currentTargetPos = basePos.clone().multiplyScalar(explodeMultiplier * targetScale);
        mesh.position.lerp(currentTargetPos, 0.06);

        mesh.rotation.y += 0.012;
        billboard.lookAt(camera.position);
      });

      renderer.render(scene, camera);
      animFrameRef.current = requestAnimationFrame(animate);
    };
    animate();

    // 12. Resize Observer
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

    // Cleanup & Resource Disposal
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('wheel', onWheel);

      // Deep disposal of Three.js resources
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        if ((obj as THREE.Mesh).material) {
          const mat = (obj as THREE.Mesh).material;
          if (Array.isArray(mat)) {
            mat.forEach(m => m.dispose());
          } else {
            mat.dispose();
          }
        }
      });
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [blueprint, isTeacherMode, isExploded]);

  return (
    <div className="relative w-full h-full min-h-[460px] sm:min-h-[560px] select-none overflow-hidden rounded-2xl bg-gradient-to-b from-[#070b18] via-[#091024] to-[#04060c]">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      
      {/* 3D Viewport HUD Floating Badges */}
      <div className="absolute top-3.5 right-3.5 pointer-events-none flex items-center gap-2">
        <span className="px-3 py-1 bg-black/60 backdrop-blur-md border border-cyan-500/30 text-cyan-300 font-mono text-[11px] font-bold rounded-full shadow-[0_0_15px_rgba(6,182,212,0.25)] flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span>Hologram Live 3D</span>
        </span>
        {isExploded && (
          <span className="px-2.5 py-1 bg-amber-500/20 backdrop-blur-md border border-amber-500/40 text-amber-300 font-bold text-[10px] rounded-full animate-bounce">
            وضع التفكيك نشط 💥
          </span>
        )}
      </div>

      <div className="absolute bottom-3 right-3 pointer-events-none text-[11px] text-white/40 font-mono">
        اسحب للتدوير ↺ | عجلة الفأرة للتكبير ±
      </div>
    </div>
  );
};

/**
 * Creates high-contrast, crisp 2D canvas texture for 3D billboard labels in Arabic
 */
function createArabicBillboardSprite(title: string, subtitle?: string, colorHex: string = '#00f0ff'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Semi-transparent glass pill
    ctx.fillStyle = 'rgba(10, 16, 32, 0.85)';
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(10, 10, 492, 120, 24);
    ctx.fill();
    ctx.stroke();

    // Glow highlight bar
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.roundRect(20, 18, 12, 104, 6);
    ctx.fill();

    // Arabic Title text
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px "Tajawal", "Noto Sans Arabic", sans-serif';
    ctx.fillText(title, 460, 64);

    // Arabic Subtitle text
    if (subtitle) {
      ctx.fillStyle = colorHex;
      ctx.font = 'bold 22px "Tajawal", "Noto Sans Arabic", sans-serif';
      ctx.fillText(subtitle, 460, 104);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.4, 0.65, 1);
  return sprite;
}
