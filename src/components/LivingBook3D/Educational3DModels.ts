import * as THREE from 'three';

export type EducationalSubject = 'science' | 'biology' | 'english' | 'math' | 'physics' | 'chemistry' | 'history' | 'general';

export interface Interactive3DPart {
  id: string;
  name: string;
  englishName?: string;
  description: string;
  functionText: string;
  color: string;
  meshRef?: THREE.Object3D;
  position: [number, number, number];
}

export interface ModelBuildResult {
  rootGroup: THREE.Group;
  parts: Interactive3DPart[];
  updateAnimation?: (delta: number, elapsed: number, variableValue: number) => void;
  defaultCameraPos?: [number, number, number];
  lookAtPos?: [number, number, number];
}

/**
 * 1. BIOLOGY / SCIENCE: Realistic Anatomical Human Heart with Chambers, Valves & Blood Vessels
 */
export function buildHumanHeartModel(): ModelBuildResult {
  const root = new THREE.Group();
  root.name = 'HumanHeart';
  const parts: Interactive3DPart[] = [];

  // Heart base muscle mass (ventricles)
  const muscleMat = new THREE.MeshStandardMaterial({
    color: 0xa82323,
    roughness: 0.45,
    metalness: 0.15,
  });

  // Left Ventricle (البطين الأيسر)
  const leftVentricleGeo = new THREE.SphereGeometry(1.0, 32, 24);
  leftVentricleGeo.scale(0.85, 1.4, 0.85);
  const leftVentricle = new THREE.Mesh(leftVentricleGeo, muscleMat.clone());
  leftVentricle.position.set(-0.35, 1.2, 0);
  leftVentricle.rotation.z = -0.15;
  leftVentricle.userData = { partId: 'left_ventricle' };
  root.add(leftVentricle);
  parts.push({
    id: 'left_ventricle',
    name: 'البطين الأيسر (Left Ventricle)',
    englishName: 'Left Ventricle',
    description: 'الجزء العضلي الأسمك في القلب، يستقبل الدم المؤكسج من الأذين الأيسر.',
    functionText: 'يضخ الدم المؤكسج بقوة هائلة عبر الشريان الأبهر (Aorta) إلى جميع أنحاء الجسم.',
    color: '#e11d48',
    meshRef: leftVentricle,
    position: [-0.35, 1.2, 0]
  });

  // Right Ventricle (البطين الأيمن)
  const rightVentricleGeo = new THREE.SphereGeometry(0.88, 32, 24);
  rightVentricleGeo.scale(0.75, 1.25, 0.75);
  const rightVentMat = new THREE.MeshStandardMaterial({
    color: 0x932020,
    roughness: 0.5,
    metalness: 0.1
  });
  const rightVentricle = new THREE.Mesh(rightVentricleGeo, rightVentMat);
  rightVentricle.position.set(0.65, 1.1, 0.25);
  rightVentricle.rotation.z = 0.2;
  rightVentricle.userData = { partId: 'right_ventricle' };
  root.add(rightVentricle);
  parts.push({
    id: 'right_ventricle',
    name: 'البطين الأيمن (Right Ventricle)',
    englishName: 'Right Ventricle',
    description: 'الحجرة السفلية اليمنى من القلب ذات الجدار الأقل سماكة من الأيسر.',
    functionText: 'يضخ الدم غير المؤكسج عبر الشريان الرئوي إلى الرئتين لأكسجته وتخليصه من CO2.',
    color: '#dc2626',
    meshRef: rightVentricle,
    position: [0.65, 1.1, 0.25]
  });

  // Left Atrium (الأذين الأيسر)
  const leftAtriumGeo = new THREE.SphereGeometry(0.65, 24, 20);
  const leftAtriumMat = new THREE.MeshStandardMaterial({ color: 0xc43434, roughness: 0.4 });
  const leftAtrium = new THREE.Mesh(leftAtriumGeo, leftAtriumMat);
  leftAtrium.position.set(-0.6, 2.3, -0.2);
  leftAtrium.userData = { partId: 'left_atrium' };
  root.add(leftAtrium);
  parts.push({
    id: 'left_atrium',
    name: 'الأذين الأيسر (Left Atrium)',
    englishName: 'Left Atrium',
    description: 'الحجرة العلوية اليسرى التي تتلقى الدم الوريدي القادم من الرئتين.',
    functionText: 'يستقبل الدم النقي المؤكسج من الأوردة الرئوية الأربعة ويدفعه نحو البطين الأيسر.',
    color: '#f43f5e',
    meshRef: leftAtrium,
    position: [-0.6, 2.3, -0.2]
  });

  // Right Atrium (الأذين الأيمن)
  const rightAtriumGeo = new THREE.SphereGeometry(0.65, 24, 20);
  const rightAtriumMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 });
  const rightAtrium = new THREE.Mesh(rightAtriumGeo, rightAtriumMat);
  rightAtrium.position.set(0.85, 2.2, -0.1);
  rightAtrium.userData = { partId: 'right_atrium' };
  root.add(rightAtrium);
  parts.push({
    id: 'right_atrium',
    name: 'الأذين الأيمن (Right Atrium)',
    englishName: 'Right Atrium',
    description: 'الحجرة العلوية اليمنى، تستقبل الدم القاتم غير المؤكسج من أنسجة الجسم.',
    functionText: 'يصب فيه الوريدان الأجوفان (العلوي والسفلي) ويوجه الدم للبطين الأيمن عبر الصمام ثلاثي الشرفات.',
    color: '#3b82f6',
    meshRef: rightAtrium,
    position: [0.85, 2.2, -0.1]
  });

  // Aorta Arch (الشريان الأبهر)
  const aortaCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.1, 2.2, 0),
    new THREE.Vector3(-0.2, 3.4, 0.1),
    new THREE.Vector3(0.5, 3.5, -0.2),
    new THREE.Vector3(0.65, 2.2, -0.3)
  );
  const aortaGeo = new THREE.TubeGeometry(aortaCurve, 28, 0.35, 16, false);
  const redVesselMat = new THREE.MeshStandardMaterial({ color: 0xd92d20, roughness: 0.35, metalness: 0.2 });
  const aorta = new THREE.Mesh(aortaGeo, redVesselMat);
  aorta.userData = { partId: 'aorta' };
  root.add(aorta);
  parts.push({
    id: 'aorta',
    name: 'الشريان الأبهر / الأورطي (Aorta)',
    englishName: 'Aorta',
    description: 'أكبر وأضخم شريان في جسم الإنسان يحمل أعلى ضغط دموي.',
    functionText: 'يوزع الدم المحمل بالأكسجين والغذاء إلى الدماغ والأطراف وكافة الأعضاء الحيوية.',
    color: '#ef4444',
    meshRef: aorta,
    position: [0.2, 3.2, 0]
  });

  // Pulmonary Artery (الشريان الرئوي)
  const pulmCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.4, 2.0, 0.3),
    new THREE.Vector3(0.2, 2.8, 0.2),
    new THREE.Vector3(-0.5, 2.7, 0.1),
    new THREE.Vector3(-0.8, 2.4, -0.2)
  );
  const pulmGeo = new THREE.TubeGeometry(pulmCurve, 24, 0.3, 16, false);
  const blueVesselMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.2 });
  const pulmArtery = new THREE.Mesh(pulmGeo, blueVesselMat);
  pulmArtery.userData = { partId: 'pulmonary_artery' };
  root.add(pulmArtery);
  parts.push({
    id: 'pulmonary_artery',
    name: 'الشريان الرئوي (Pulmonary Artery)',
    englishName: 'Pulmonary Artery',
    description: 'الشريان الوحيد في الجسم البشري الذي يحمل دماً غير مؤكسج (أزرق).',
    functionText: 'ينقل الدم من البطين الأيمن للرئتين للتبادل الغازي والتخلص من ثاني أكسيد الكربون.',
    color: '#2563eb',
    meshRef: pulmArtery,
    position: [-0.2, 2.5, 0.1]
  });

  // Superior Vena Cava (الوريد الأجوف العلوي)
  const cavaGeo = new THREE.CylinderGeometry(0.26, 0.26, 1.2, 16);
  const cava = new THREE.Mesh(cavaGeo, blueVesselMat);
  cava.position.set(1.0, 3.1, -0.15);
  cava.userData = { partId: 'vena_cava' };
  root.add(cava);
  parts.push({
    id: 'vena_cava',
    name: 'الوريد الأجوف العلوي (Superior Vena Cava)',
    englishName: 'Superior Vena Cava',
    description: 'وريد ضخم يصب مباشرة في الأذين الأيمن.',
    functionText: 'يعيد الدم غير المؤكسج من الرأس والرقبة والذراعين إلى القلب.',
    color: '#3b82f6',
    meshRef: cava,
    position: [1.0, 3.1, -0.15]
  });

  // Animated Heart Beat
  const updateAnimation = (delta: number, elapsed: number, variableValue: number) => {
    // variableValue can be heart rate multiplier (1 = 60bpm, 2 = 90bpm, 3 = 120bpm)
    const bpmMultiplier = variableValue ? 0.7 + variableValue * 0.4 : 1.2;
    const beat = Math.sin(elapsed * 4.5 * bpmMultiplier);
    const pulse = 1.0 + Math.max(0, beat) * 0.08 + Math.max(0, Math.sin(elapsed * 9 * bpmMultiplier)) * 0.04;
    leftVentricle.scale.set(0.85 * pulse, 1.4 * pulse, 0.85 * pulse);
    rightVentricle.scale.set(0.75 * pulse, 1.25 * pulse, 0.75 * pulse);
    leftAtrium.scale.set(pulse, pulse, pulse);
    rightAtrium.scale.set(pulse, pulse, pulse);
  };

  return {
    rootGroup: root,
    parts,
    updateAnimation,
    defaultCameraPos: [0, 2.2, 6.2],
    lookAtPos: [0, 2.0, 0]
  };
}

/**
 * 2. CELL BIOLOGY: Fluid Mosaic Plasma Membrane (الغشاء البلازمي)
 */
export function buildPlasmaMembraneModel(): ModelBuildResult {
  const root = new THREE.Group();
  root.name = 'PlasmaMembrane';
  const parts: Interactive3DPart[] = [];

  const headGeo = new THREE.SphereGeometry(0.18, 16, 16);
  const hydrophilicMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.3,
    metalness: 0.2
  });

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.6,
    metalness: 0.05
  });

  const topLayerGroup = new THREE.Group();
  const bottomLayerGroup = new THREE.Group();

  // Generate grid of Phospholipid molecules
  for (let x = -7; x <= 7; x++) {
    for (let z = -3; z <= 3; z++) {
      // Leave space in center for protein channels
      if (Math.abs(x) < 2 && Math.abs(z) < 2) continue;

      const px = x * 0.42;
      const pz = z * 0.42;

      // Top Phospholipid (Head pointing up, tails pointing down)
      const topHead = new THREE.Mesh(headGeo, hydrophilicMat);
      topHead.position.set(px, 1.85, pz);
      topLayerGroup.add(topHead);

      const topTail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), tailMat);
      topTail.position.set(px, 1.5, pz);
      topLayerGroup.add(topTail);

      // Bottom Phospholipid (Head pointing down, tails pointing up)
      const botHead = new THREE.Mesh(headGeo, hydrophilicMat);
      botHead.position.set(px, 0.65, pz);
      bottomLayerGroup.add(botHead);

      const botTail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), tailMat);
      botTail.position.set(px, 1.0, pz);
      bottomLayerGroup.add(botTail);
    }
  }

  root.add(topLayerGroup);
  root.add(bottomLayerGroup);

  parts.push({
    id: 'hydrophilic_heads',
    name: 'الرؤوس المحبة للماء (Hydrophilic Heads)',
    englishName: 'Hydrophilic Phosphate Heads',
    description: 'مجموعات الفوسفات القطبية المشحونة، تتجه للخارج والداخل المائيين.',
    functionText: 'تتفاعل بيسر مع المحاليل المائية السيتوبلازمية والخارج خلوية وتشكل الدرع الواقي.',
    color: '#10b981',
    position: [0, 1.85, 0]
  });

  parts.push({
    id: 'hydrophobic_tails',
    name: 'الذيول الكارهة للماء (Hydrophobic Tails)',
    englishName: 'Hydrophobic Fatty Acid Tails',
    description: 'سلاسل الأحماض الدهنية غير القطبية المزدوجة التي تلتقي في المنتصف الداخلي.',
    functionText: 'تمنع المرور العشوائي للماء والأيونات الذائبة لضمان الحفاظ على بيئة الخلية.',
    color: '#f59e0b',
    position: [0, 1.25, 0]
  });

  // Central Integral Protein Channel (القناة البروتينية الناقلة)
  const proteinMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    roughness: 0.35,
    metalness: 0.25
  });
  const channelOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.6, 24), proteinMat);
  channelOuter.position.set(0, 1.25, 0);
  channelOuter.userData = { partId: 'protein_channel' };
  root.add(channelOuter);

  // Inner Tunnel
  const tunnelMat = new THREE.MeshBasicMaterial({ color: 0x0369a1 });
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.65, 24), tunnelMat);
  tunnel.position.set(0, 1.25, 0);
  root.add(tunnel);

  parts.push({
    id: 'protein_channel',
    name: 'الجزيئات البروتينية الناقلة (Protein Channels)',
    englishName: 'Transport Protein Channel',
    description: 'بروتينات مدمجة تخترق سُمك الطبقتين من الغشاء البلازمي.',
    functionText: 'تتحكم بالنفاذية الاختيارية عبر فتحات تنظم عبور الأيونات والسكريات والجزيئات الكبيرة.',
    color: '#06b6d4',
    meshRef: channelOuter,
    position: [0, 1.25, 0]
  });

  // Sugar Chains / Glycoproteins (السلاسل السكرية المستقبلة)
  const glycoGroup = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), new THREE.MeshStandardMaterial({ color: 0xec4899 }));
    bead.position.set(0.15 * Math.sin(i * 1.2), 2.1 + i * 0.16, 0.15 * Math.cos(i * 1.2));
    glycoGroup.add(bead);
  }
  root.add(glycoGroup);

  parts.push({
    id: 'glycoprotein',
    name: 'المستقبلات السكرية (Glycoproteins)',
    englishName: 'Glycoprotein Receptors',
    description: 'سلاسل كربوهيدراتية متفرعة ترتبط بالبروتينات والدهون على السطح الخارجي.',
    functionText: 'تعمل كهوائيات كيميائية لتمييز الخلايا واستقبال الإشارات الهرمونية والمناعية.',
    color: '#ec4899',
    position: [0, 2.5, 0]
  });

  // Water & Ion Particles Moving Through
  const particleCount = 20;
  const particleGeo = new THREE.BufferGeometry();
  const particlePos = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    particlePos[i * 3] = (Math.random() - 0.5) * 0.4;
    particlePos[i * 3 + 1] = 0.5 + Math.random() * 1.5;
    particlePos[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
  const particleMat = new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.12 });
  const particles = new THREE.Points(particleGeo, particleMat);
  root.add(particles);

  const updateAnimation = (delta: number, elapsed: number, variableValue: number) => {
    // Flow of ions through channel
    const positions = particles.geometry.attributes.position.array as Float32Array;
    const speed = variableValue ? variableValue * 0.8 : 1.0;
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3 + 1] += delta * speed * 0.8;
      if (positions[i * 3 + 1] > 2.2) {
        positions[i * 3 + 1] = 0.4;
      }
    }
    particles.geometry.attributes.position.needsUpdate = true;
  };

  return {
    rootGroup: root,
    parts,
    updateAnimation,
    defaultCameraPos: [0, 2.8, 5.8],
    lookAtPos: [0, 1.2, 0]
  };
}

/**
 * 3. MATHEMATICS / GEOMETRY: Interactive 3D Solid Geometry Lab (المجسمات الفراغية)
 */
export function buildGeometryLabModel(shapeType: 'cube' | 'cylinder' | 'pyramid' | 'sphere' = 'cube'): ModelBuildResult {
  const root = new THREE.Group();
  root.name = 'GeometryLab';
  const parts: Interactive3DPart[] = [];

  const shapeGroup = new THREE.Group();
  root.add(shapeGroup);

  // Grid Plane Base with Coordinate Markers
  const grid = new THREE.GridHelper(6, 12, 0x06b6d4, 0x1e293b);
  grid.position.y = 0.02;
  root.add(grid);

  // Main Solid
  let solidGeo: THREE.BufferGeometry;
  if (shapeType === 'cylinder') {
    solidGeo = new THREE.CylinderGeometry(1.2, 1.2, 2.2, 32);
  } else if (shapeType === 'pyramid') {
    solidGeo = new THREE.ConeGeometry(1.5, 2.2, 4);
  } else if (shapeType === 'sphere') {
    solidGeo = new THREE.SphereGeometry(1.3, 32, 24);
  } else {
    // Cube
    solidGeo = new THREE.BoxGeometry(2.0, 2.0, 2.0);
  }

  const solidMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.3,
    metalness: 0.6,
    transparent: true,
    opacity: 0.82
  });
  const mainMesh = new THREE.Mesh(solidGeo, solidMat);
  mainMesh.position.set(0, 1.5, 0);
  mainMesh.userData = { partId: 'main_solid' };
  shapeGroup.add(mainMesh);

  // Wireframe Edges
  const edgeGeo = new THREE.EdgesGeometry(solidGeo);
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 });
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  mainMesh.add(edgeLines);

  parts.push({
    id: 'main_solid',
    name: shapeType === 'cube' ? 'المكعب ثلاثي الأبعاد (Cube)' : shapeType === 'cylinder' ? 'الأسطوانة الدائرية القائمة' : 'المجسم الهندسي الفراغي',
    englishName: shapeType.toUpperCase(),
    description: 'مجسم منتظم ثلاثي الأبعاد يمتلك أوجهاً ورؤوساً وأحرفاً متناسقة.',
    functionText: 'الحجم = الطول × العرض × الارتفاع (V = L³)، والمساحة الكلية = 6 × L².',
    color: '#3b82f6',
    meshRef: mainMesh,
    position: [0, 1.5, 0]
  });

  // Dimensional Arrows (طول، عرض، ارتفاع)
  const createDimensionAxis = (dir: THREE.Vector3, origin: THREE.Vector3, len: number, color: number, id: string, name: string) => {
    const arrow = new THREE.ArrowHelper(dir, origin, len, color, 0.25, 0.15);
    arrow.userData = { partId: id };
    root.add(arrow);
    parts.push({
      id,
      name,
      description: `البعد الفراغي للمجسم بطول ${len.toFixed(1)} وحدة.`,
      functionText: 'عند مضاعفة هذا البعد يتضاعف الحجم بالنسبة التكعيبية.',
      color: `#${color.toString(16).padStart(6, '0')}`,
      position: [origin.x + dir.x * len * 0.5, origin.y + dir.y * len * 0.5, origin.z + dir.z * len * 0.5]
    });
  };

  createDimensionAxis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1.0, 0.1, 1.1), 2.0, 0xef4444, 'axis_length', 'الطول (Length X)');
  createDimensionAxis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1.1, 0.5, 1.1), 2.0, 0x10b981, 'axis_height', 'الارتفاع (Height Y)');
  createDimensionAxis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1.1, 0.1, 1.0), 2.0, 0xf59e0b, 'axis_depth', 'العرض / العمق (Depth Z)');

  const updateAnimation = (delta: number, elapsed: number, variableValue: number) => {
    // Dynamic Scale morphing with cause/effect variable
    const targetScale = variableValue ? 0.7 + variableValue * 0.35 : 1.0;
    mainMesh.scale.set(targetScale, targetScale, targetScale);
  };

  return {
    rootGroup: root,
    parts,
    updateAnimation,
    defaultCameraPos: [2.5, 3.2, 5.0],
    lookAtPos: [0, 1.2, 0]
  };
}

/**
 * 4. PHYSICS: Faraday's Law & Electromagnetic Induction (الحث الكهرومغناطيسي)
 */
export function buildFaradayCircuitModel(): ModelBuildResult {
  const root = new THREE.Group();
  root.name = 'FaradayCircuit';
  const parts: Interactive3DPart[] = [];

  // Bar Magnet (North red, South blue)
  const magnetGroup = new THREE.Group();
  magnetGroup.position.set(0, 2.4, 0);
  root.add(magnetGroup);

  const northGeo = new THREE.BoxGeometry(0.7, 0.8, 0.7);
  const northMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
  const northMesh = new THREE.Mesh(northGeo, northMat);
  northMesh.position.y = -0.4;
  northMesh.userData = { partId: 'north_pole' };
  magnetGroup.add(northMesh);

  const southGeo = new THREE.BoxGeometry(0.7, 0.8, 0.7);
  const southMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });
  const southMesh = new THREE.Mesh(southGeo, southMat);
  southMesh.position.y = 0.4;
  southMesh.userData = { partId: 'south_pole' };
  magnetGroup.add(southMesh);

  parts.push({
    id: 'north_pole',
    name: 'القطب الشمالي (North Pole - N)',
    englishName: 'Magnetic North Pole',
    description: 'مصدر خطوط الفيض المغناطيسي الخارجة باتجاه الملف.',
    functionText: 'عند تقريبه يتزايد الفيض ويولد تياراً محتثاً يعاكس الاقتراب وفق قانون لنز.',
    color: '#ef4444',
    meshRef: northMesh,
    position: [0, 2.0, 0]
  });

  parts.push({
    id: 'south_pole',
    name: 'القطب الجنوبي (South Pole - S)',
    englishName: 'Magnetic South Pole',
    description: 'القطب المستقر للمغناطيس الدائم.',
    functionText: 'خطوط المجال تعود وتدخل في القطب الجنوبي لتشكل مسارات مغلقة.',
    color: '#2563eb',
    meshRef: southMesh,
    position: [0, 2.8, 0]
  });

  // Copper Induction Coil (الملف السلكي النحاسي)
  const coilGroup = new THREE.Group();
  coilGroup.position.set(0, 1.0, 0);
  root.add(coilGroup);

  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.9 });
  for (let i = 0; i < 7; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 16, 36), copperMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = (i - 3) * 0.18;
    coilGroup.add(ring);
  }

  parts.push({
    id: 'copper_coil',
    name: 'الملف السلكي النحاسي (Induction Coil)',
    englishName: 'Solenoid Copper Coil',
    description: 'لفات متتالية من سلك نحاسي موصل معزول تتصل بجهاز الجلفانومتر.',
    functionText: 'يحتوي على N لفة؛ تتولد فيه قوة دافعة محتثة (emf = -N ΔΦ/Δt) لحظة حركة المغناطيس فقط.',
    color: '#d97706',
    meshRef: coilGroup,
    position: [0, 1.0, 0]
  });

  // Sensitive Galvanometer / Micro-ammeter (الكاشف الحساس)
  const galvanoGroup = new THREE.Group();
  galvanoGroup.position.set(2.2, 0.8, 0);
  root.add(galvanoGroup);

  const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.6), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  galvanoGroup.add(boxMesh);

  // Meter face
  const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  dialFace.position.z = 0.31;
  galvanoGroup.add(dialFace);

  // Needle indicator
  const needleMat = new THREE.MeshBasicMaterial({ color: 0xd92d20 });
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8), needleMat);
  needle.position.set(0, 0.18, 0.33);
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0, 0.32);
  needlePivot.add(needle);
  galvanoGroup.add(needlePivot);

  parts.push({
    id: 'galvanometer',
    name: 'مقياس التيار الصغير / الجلفانومتر (Galvanometer)',
    englishName: 'Center-Zero Galvanometer',
    description: 'جهاز حساس جداً مؤشره يستقر في المنتصف عند الصفر في حالة السكون.',
    functionText: 'ينحرف يمنة ويسرة مع اتجاه التيار المحتث ويثبت أن السكون = صفر تيار!',
    color: '#10b981',
    meshRef: galvanoGroup,
    position: [2.2, 0.8, 0]
  });

  // Connective Wires
  const wireCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(1.0, 1.0, 0),
    new THREE.Vector3(1.6, 1.1, 0),
    new THREE.Vector3(1.8, 0.8, 0),
    new THREE.Vector3(2.2, 0.8, 0)
  );
  const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 20, 0.04, 8, false), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
  root.add(wireMesh);

  const updateAnimation = (delta: number, elapsed: number, variableValue: number) => {
    // Relative motion of magnet moving up and down through coil
    const speed = variableValue ? variableValue * 1.5 : 2.5;
    const offset = Math.sin(elapsed * speed) * 0.9;
    magnetGroup.position.y = 1.6 + offset;

    // Needle velocity deflection: d(offset)/dt proportional to velocity
    const velocity = Math.cos(elapsed * speed) * speed;
    needlePivot.rotation.z = -velocity * 0.35;
  };

  return {
    rootGroup: root,
    parts,
    updateAnimation,
    defaultCameraPos: [0.8, 2.5, 5.5],
    lookAtPos: [0.8, 1.3, 0]
  };
}

/**
 * 5. ENGLISH & VOCABULARY: 3D Body Avatar & Pronunciation Parts
 */
export function buildEnglishBodyModel(): ModelBuildResult {
  const root = new THREE.Group();
  root.name = 'EnglishBodyParts';
  const parts: Interactive3DPart[] = [];

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });

  // Head (الرأس)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 20), skinMat);
  head.position.set(0, 2.7, 0);
  head.userData = { partId: 'head' };
  root.add(head);
  parts.push({
    id: 'head',
    name: 'الرأس (Head)',
    englishName: 'Head',
    description: 'One head. Pronounced: /hed/',
    functionText: 'He has 1 head. / I have 1 head.',
    color: '#fbbf24',
    meshRef: head,
    position: [0, 2.7, 0]
  });

  // Eyes (العيون)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), eyeMat);
  leftEye.position.set(-0.2, 2.75, 0.48);
  head.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), eyeMat);
  rightEye.position.set(0.2, 2.75, 0.48);
  head.add(rightEye);

  parts.push({
    id: 'eyes',
    name: 'العيون (Eyes)',
    englishName: 'Eyes',
    description: 'Two eyes. 1 eye -> 2 eyes.',
    functionText: 'She has 2 eyes. / They have 2 eyes.',
    color: '#0284c7',
    position: [0, 2.75, 0.5]
  });

  // Torso / Shirt (الجذع)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 1.1, 16), shirtMat);
  torso.position.set(0, 1.7, 0);
  root.add(torso);

  // Arms (الأذرع)
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 1.0, 12), skinMat);
  leftArm.position.set(-0.75, 1.6, 0);
  leftArm.rotation.z = 0.25;
  leftArm.userData = { partId: 'arms' };
  root.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 1.0, 12), skinMat);
  rightArm.position.set(0.75, 1.6, 0);
  rightArm.rotation.z = -0.25;
  rightArm.userData = { partId: 'arms' };
  root.add(rightArm);

  parts.push({
    id: 'arms',
    name: 'الأذرع (Arms)',
    englishName: 'Arms',
    description: 'Two arms. 1 arm -> 2 arms.',
    functionText: 'He has 2 arms. / We have 2 arms.',
    color: '#38bdf8',
    meshRef: leftArm,
    position: [-0.75, 1.6, 0]
  });

  // Legs (الأرجل)
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 1.2, 12), pantsMat);
  leftLeg.position.set(-0.3, 0.6, 0);
  leftLeg.userData = { partId: 'legs' };
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 1.2, 12), pantsMat);
  rightLeg.position.set(0.3, 0.6, 0);
  rightLeg.userData = { partId: 'legs' };
  root.add(rightLeg);

  parts.push({
    id: 'legs',
    name: 'الأرجل (Legs)',
    englishName: 'Legs',
    description: 'Two legs. 1 leg -> 2 legs.',
    functionText: 'It has 2 legs. / You have 2 legs.',
    color: '#10b981',
    meshRef: leftLeg,
    position: [-0.3, 0.6, 0]
  });

  const updateAnimation = (delta: number, elapsed: number) => {
    // Subtle breathing motion
    head.rotation.y = Math.sin(elapsed * 1.5) * 0.15;
    leftArm.rotation.x = Math.sin(elapsed * 2.0) * 0.2;
    rightArm.rotation.x = -Math.sin(elapsed * 2.0) * 0.2;
  };

  return {
    rootGroup: root,
    parts,
    updateAnimation,
    defaultCameraPos: [0, 1.8, 4.8],
    lookAtPos: [0, 1.6, 0]
  };
}

// ============================================================================
// 6. BIOLOGY: EUKARYOTIC & PROKARYOTIC 3D CELL MODEL (مجسم الخلية ثلاثي الأبعاد)
// ============================================================================
export function buildBiologyCellModel(): ModelBuildResult {
  const root = new THREE.Group();
  const parts: Interactive3DPart[] = [];

  // Outer Plasma Membrane (Cross-sectioned hemisphere)
  const membraneGeo = new THREE.SphereGeometry(1.75, 36, 36, 0, Math.PI * 1.65);
  const membraneMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    roughness: 0.25,
    metalness: 0.1,
    transmission: 0.65,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide
  });
  const membraneMesh = new THREE.Mesh(membraneGeo, membraneMat);
  membraneMesh.position.set(0, 1.65, 0);
  membraneMesh.rotation.y = -0.5;
  membraneMesh.userData = { partId: 'plasma_membrane', basePos: [0, 1.65, 0] };
  root.add(membraneMesh);

  parts.push({
    id: 'plasma_membrane',
    name: 'الغشاء البلازمي (Plasma Membrane)',
    englishName: 'Plasma Membrane',
    description: 'غشاء حيوي رقيق اختياري النفوذية يحيط بالخلية ويتكون من طبقتين من الدهون المفسفرة.',
    functionText: 'ينظم تبادل المواد والماء والأيونات بين الخلية ومحيطها الخارجي.',
    color: '#06b6d4',
    meshRef: membraneMesh,
    position: [-1.4, 2.2, 0.5]
  });

  // Nucleus + Nucleolus (النواة الحقيقية والنوية)
  const nucleusGroup = new THREE.Group();
  const nucleusGeo = new THREE.SphereGeometry(0.62, 32, 32);
  const nucleusMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    roughness: 0.3,
    metalness: 0.15,
    transparent: true,
    opacity: 0.85
  });
  const nucleusMesh = new THREE.Mesh(nucleusGeo, nucleusMat);
  nucleusMesh.userData = { partId: 'nucleus' };
  nucleusGroup.add(nucleusMesh);

  const nucleolusGeo = new THREE.SphereGeometry(0.26, 24, 24);
  const nucleolusMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0x881337,
    emissiveIntensity: 0.4
  });
  const nucleolusMesh = new THREE.Mesh(nucleolusGeo, nucleolusMat);
  nucleolusMesh.userData = { partId: 'nucleus' };
  nucleusGroup.add(nucleolusMesh);

  nucleusGroup.position.set(0, 1.75, 0);
  nucleusGroup.userData = { partId: 'nucleus', basePos: [0, 1.75, 0] };
  root.add(nucleusGroup);

  parts.push({
    id: 'nucleus',
    name: 'النواة الحقيقية والنوية (True Nucleus)',
    englishName: 'Nucleus & Nucleolus',
    description: 'مركز التحكم الوراثي في الخلية الحقيقية، محاطة بغلاف نووي مزدوج وتحوي المادة الوراثية DNA.',
    functionText: 'تسيطر على جميع أنشطة الخلية وتنقل الصفات الوراثية (تغيب في الخلية البدائية).',
    color: '#a855f7',
    meshRef: nucleusGroup,
    position: [0, 2.35, 0]
  });

  // Mitochondria (بيوت الطاقة - المايتوكوندريا)
  const mitoGroup = new THREE.Group();
  const mitoMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.35,
    metalness: 0.2
  });
  const mitoPositions: [number, number, number][] = [
    [0.95, 1.45, 0.55],
    [-0.95, 1.55, 0.45],
    [0.65, 2.2, -0.55]
  ];
  mitoPositions.forEach((pos, i) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.32, 12, 16), mitoMat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(0.4 * i, 0.6 * i, 0.3);
    m.userData = { partId: 'mitochondria' };
    mitoGroup.add(m);
  });
  mitoGroup.userData = { partId: 'mitochondria', basePos: [0, 0, 0] };
  root.add(mitoGroup);

  parts.push({
    id: 'mitochondria',
    name: 'المايتوكوندريا — بيوت الطاقة (Mitochondria)',
    englishName: 'Mitochondria',
    description: 'عضيات غشائية مزدوجة الغشاء تحتوي على طيات داخلية (الأعراف) تزيد المساحة السطحية.',
    functionText: 'مسؤولة عن التنفس الخلوي وإنتاج جزيئات الطاقة (ATP) للخلية الحقيقية.',
    color: '#f97316',
    meshRef: mitoGroup,
    position: [0.95, 1.45, 0.55]
  });

  // Endoplasmic Reticulum & Golgi (الشبكة البلازمية وجهاز كولجي)
  const erGroup = new THREE.Group();
  const erMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3 });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.78 + i * 0.12, 0.055, 12, 32, Math.PI * 1.15),
      erMat
    );
    ring.position.set(0, 1.65 + (i - 1) * 0.14, -0.1);
    ring.rotation.x = Math.PI / 2.3;
    ring.userData = { partId: 'er_golgi' };
    erGroup.add(ring);
  }
  erGroup.userData = { partId: 'er_golgi', basePos: [0, 0, 0] };
  root.add(erGroup);

  parts.push({
    id: 'er_golgi',
    name: 'الشبكة البلازمية وجهاز كولجي (ER & Golgi)',
    englishName: 'Endoplasmic Reticulum & Golgi',
    description: 'نظام من الأغشية والأنابيب والحويصلات المترابطة حول النواة وفي السايتوبلازم.',
    functionText: 'نقل البروتينات والدهون وتعديلها وإفرازها داخل وخارج الخلية.',
    color: '#ec4899',
    meshRef: erGroup,
    position: [-0.85, 1.85, -0.4]
  });

  // Ribosomes (الرايبوسومات)
  const riboGroup = new THREE.Group();
  const riboMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35
  });
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const r = 1.1 + (i % 3) * 0.18;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), riboMat);
    dot.position.set(Math.cos(angle) * r, 1.3 + (i % 4) * 0.22, Math.sin(angle) * r);
    dot.userData = { partId: 'ribosomes' };
    riboGroup.add(dot);
  }
  riboGroup.userData = { partId: 'ribosomes', basePos: [0, 0, 0] };
  root.add(riboGroup);

  parts.push({
    id: 'ribosomes',
    name: 'الرايبوسومات (Ribosomes)',
    englishName: 'Ribosomes',
    description: 'حبيبات دقيقة جداً منتشرة في السايتوبلازم أو على الشبكة الخشنة (توجد في البدائية والحقيقية).',
    functionText: 'مصانع بناء البروتينات في جميع الكائنات الحية.',
    color: '#eab308',
    meshRef: riboGroup,
    position: [1.1, 1.3, 0.8]
  });

  const updateAnimation = (_delta: number, elapsed: number) => {
    nucleusGroup.position.y = 1.75 + Math.sin(elapsed * 2) * 0.04;
    mitoGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.12;
    riboGroup.rotation.y = elapsed * 0.25;
  };

  return {
    rootGroup: root,
    parts,
    updateAnimation,
    defaultCameraPos: [0, 2.4, 5.2],
    lookAtPos: [0, 1.65, 0]
  };
}

// ============================================================================
// 7. CHEMISTRY: 3D MOLECULES & ATOMIC ORBITALS (الروابط الكيميائية والذرة 3D)
// ============================================================================
export function buildChemistryMoleculeModel(): ModelBuildResult {
  const root = new THREE.Group();
  const parts: Interactive3DPart[] = [];

  // Central Oxygen / Carbon Nucleus
  const centerMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.25,
    metalness: 0.3
  });
  const centerAtom = new THREE.Mesh(new THREE.SphereGeometry(0.58, 32, 32), centerMat);
  centerAtom.position.set(0, 1.75, 0);
  centerAtom.userData = { partId: 'central_atom', basePos: [0, 1.75, 0] };
  root.add(centerAtom);

  parts.push({
    id: 'central_atom',
    name: 'الذرة المركزية / النواة (Central Atom)',
    englishName: 'Central Atom (Oxygen / Nucleus)',
    description: 'الذرة المركزية ذات الكهروسالبية العالية وتحتوي في نواتها على البروتونات والنيوترونات.',
    functionText: 'تشارك بالإلكترونات لتكوين أواصر تساهمية مستقرة (مثل جزيء الماء H2O بزاوية 104.5°).',
    color: '#ef4444',
    meshRef: centerAtom,
    position: [0, 2.35, 0]
  });

  // Hydrogen Atoms + Covalent Bond Cylinders
  const hGroup = new THREE.Group();
  const hMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 });
  const bondMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 });

  const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), hMat);
  h1.position.set(-1.15, 1.05, 0.35);
  h1.userData = { partId: 'covalent_bonds' };
  hGroup.add(h1);

  const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), hMat);
  h2.position.set(1.15, 1.05, -0.35);
  h2.userData = { partId: 'covalent_bonds' };
  hGroup.add(h2);

  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 16), bondMat);
  b1.position.set(-0.58, 1.4, 0.18);
  b1.rotation.z = -0.95;
  b1.userData = { partId: 'covalent_bonds' };
  hGroup.add(b1);

  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 16), bondMat);
  b2.position.set(0.58, 1.4, -0.18);
  b2.rotation.z = 0.95;
  b2.userData = { partId: 'covalent_bonds' };
  hGroup.add(b2);

  hGroup.userData = { partId: 'covalent_bonds', basePos: [0, 0, 0] };
  root.add(hGroup);

  parts.push({
    id: 'covalent_bonds',
    name: 'الأواصر التساهمية وذرات الهيدروجين (Covalent Bonds)',
    englishName: 'Covalent Bonds & Hydrogen Atoms',
    description: 'أزواج إلكترونية مشتركة تربط ذرتي الهيدروجين بالذرة المركزية في الفراغ الثلاثي الأبعاد.',
    functionText: 'تمنح الجزيء استقراراً كيميائياً وهندسة جزيئية منحنية (104.5°).',
    color: '#38bdf8',
    meshRef: hGroup,
    position: [-1.15, 1.05, 0.35]
  });

  // Electron Orbital Rings & Valance Electrons
  const orbitalGroup = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.55 });
  const eMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.7
  });

  for (let i = 0; i < 2; i++) {
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.025, 12, 64), ringMat);
    orbit.position.set(0, 1.75, 0);
    orbit.rotation.x = i === 0 ? 1.05 : -1.05;
    orbit.rotation.y = i === 0 ? 0.45 : -0.45;
    orbit.userData = { partId: 'valence_orbitals' };
    orbitalGroup.add(orbit);

    const electron = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), eMat);
    electron.position.set(1.75, 0, 0);
    electron.userData = { partId: 'valence_orbitals' };
    orbit.add(electron);
  }
  orbitalGroup.userData = { partId: 'valence_orbitals', basePos: [0, 0, 0] };
  root.add(orbitalGroup);

  parts.push({
    id: 'valence_orbitals',
    name: 'مدارات وإلكترونات التكافؤ (Valence Orbitals)',
    englishName: 'Valence Electron Orbitals',
    description: 'أغلفة الطاقة الخارجية التي تدور فيها إلكترونات التكافؤ المسؤولة عن التفاعل الكيميائي.',
    functionText: 'تحدد التكافؤ الكيميائي ونوع الرابطة (أغلفة التكافؤ المشتركة أو المنتقلة).',
    color: '#facc15',
    meshRef: orbitalGroup,
    position: [1.5, 2.3, 0]
  });

  const updateAnimation = (_delta: number, elapsed: number) => {
    orbitalGroup.children.forEach((child, idx) => {
      child.rotation.z = elapsed * (idx === 0 ? 1.8 : -1.5);
    });
    centerAtom.position.y = 1.75 + Math.sin(elapsed * 2.2) * 0.04;
  };

  return {
    rootGroup: root,
    parts,
    updateAnimation,
    defaultCameraPos: [0, 2.1, 5.2],
    lookAtPos: [0, 1.65, 0]
  };
}

