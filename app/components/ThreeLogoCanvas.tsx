'use client';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface ThreeLogoCanvasProps {
  className?: string;
  onAnimationComplete?: () => void;
}

interface StrokeDef {
  name: string;
  points: [number, number, number][];
  colorStart: string;
  colorEnd: string;
  baseWidth: number;
  startTime: number;
  duration: number;
}

// 3D Calligraphy Strokes for "Dear Sweetheart"
const CALLIGRAPHY_STROKES: StrokeDef[] = [
  // === WORD 1: DEAR ===
  // 1. D: Majestic crown flourish, stem, and grand belly loop
  {
    name: 'D',
    points: [
      [-1.4, 0.82, 0],
      [-1.15, 1.42, 0.04],
      [-0.65, 1.34, 0.03],
      [-0.38, 0.88, 0.01],
      [-0.68, 0.44, 0],
      [-1.28, 0.36, 0.02],
      [-1.42, 0.64, 0.03],
      [-1.12, 1.12, 0.05],
      [-0.65, 0.76, 0.02],
      [-0.86, 0.46, 0],
    ],
    colorStart: '#dc2626',
    colorEnd: '#f97316',
    baseWidth: 0.092,
    startTime: 0.15,
    duration: 0.75,
  },
  // 2. e: Cursive loop
  {
    name: 'e',
    points: [
      [-0.86, 0.46, 0],
      [-0.68, 0.66, 0.02],
      [-0.48, 0.72, 0.03],
      [-0.36, 0.56, 0.01],
      [-0.56, 0.42, 0],
      [-0.36, 0.46, 0],
    ],
    colorStart: '#f97316',
    colorEnd: '#f59e0b',
    baseWidth: 0.076,
    startTime: 0.9,
    duration: 0.35,
  },
  // 3. a: Oval body and downstroke
  {
    name: 'a',
    points: [
      [-0.36, 0.46, 0],
      [-0.26, 0.66, 0.02],
      [-0.08, 0.68, 0.02],
      [-0.03, 0.48, 0.01],
      [-0.22, 0.42, 0],
      [-0.03, 0.64, 0.02],
      [-0.02, 0.44, 0],
      [0.12, 0.46, 0],
    ],
    colorStart: '#f59e0b',
    colorEnd: '#eab308',
    baseWidth: 0.076,
    startTime: 1.25,
    duration: 0.35,
  },
  // 4. r: Shoulder arch and sweeping tail
  {
    name: 'r',
    points: [
      [0.12, 0.46, 0],
      [0.18, 0.68, 0.03],
      [0.36, 0.74, 0.03],
      [0.58, 0.62, 0.02],
      [0.86, 0.54, 0.01],
      [1.24, 0.6, 0.02],
    ],
    colorStart: '#eab308',
    colorEnd: '#06b6d4',
    baseWidth: 0.08,
    startTime: 1.6,
    duration: 0.45,
  },

  // === WORD 2: SWEETHEART ===
  // 5. S: Capital S upper flourish and grand lower belly
  {
    name: 'S',
    points: [
      [-1.9, -0.15, 0],
      [-1.52, 0.16, 0.04],
      [-1.12, 0.12, 0.03],
      [-1.26, -0.18, 0.01],
      [-1.62, -0.44, 0],
      [-1.82, -0.74, 0.02],
      [-1.52, -0.96, 0.04],
      [-1.12, -0.86, 0.02],
      [-0.86, -0.56, 0.01],
    ],
    colorStart: '#f43f5e',
    colorEnd: '#e11d48',
    baseWidth: 0.095,
    startTime: 2.15,
    duration: 0.7,
  },
  // 6. w: Cursive double wave valleys
  {
    name: 'w',
    points: [
      [-0.86, -0.56, 0],
      [-0.7, -0.82, -0.01],
      [-0.55, -0.58, 0.02],
      [-0.4, -0.82, -0.01],
      [-0.24, -0.55, 0.01],
    ],
    colorStart: '#e11d48',
    colorEnd: '#f97316',
    baseWidth: 0.078,
    startTime: 2.85,
    duration: 0.35,
  },
  // 7. e1: Loop of first e
  {
    name: 'e1',
    points: [
      [-0.24, -0.55, 0],
      [-0.14, -0.42, 0.02],
      [-0.04, -0.5, 0.01],
      [-0.18, -0.65, 0],
      [-0.02, -0.6, 0.01],
    ],
    colorStart: '#f97316',
    colorEnd: '#f59e0b',
    baseWidth: 0.074,
    startTime: 3.2,
    duration: 0.25,
  },
  // 8. e2: Loop of second e
  {
    name: 'e2',
    points: [
      [-0.02, -0.6, 0],
      [0.08, -0.42, 0.02],
      [0.18, -0.5, 0.01],
      [0.04, -0.65, 0],
      [0.22, -0.6, 0.01],
    ],
    colorStart: '#f59e0b',
    colorEnd: '#eab308',
    baseWidth: 0.074,
    startTime: 3.45,
    duration: 0.25,
  },
  // 9. t1: Upward ascender and base curve
  {
    name: 't1',
    points: [
      [0.22, -0.6, 0],
      [0.3, -0.24, 0.03],
      [0.32, -0.66, 0],
      [0.46, -0.6, 0.01],
    ],
    colorStart: '#eab308',
    colorEnd: '#84cc16',
    baseWidth: 0.078,
    startTime: 3.7,
    duration: 0.28,
  },
  // 10. h: High loop and shoulder arch
  {
    name: 'h',
    points: [
      [0.46, -0.6, 0],
      [0.55, -0.14, 0.04],
      [0.58, -0.7, 0],
      [0.72, -0.44, 0.02],
      [0.82, -0.62, 0],
    ],
    colorStart: '#84cc16',
    colorEnd: '#10b981',
    baseWidth: 0.078,
    startTime: 3.98,
    duration: 0.32,
  },
  // 11. e3: Loop of third e
  {
    name: 'e3',
    points: [
      [0.82, -0.62, 0],
      [0.92, -0.46, 0.02],
      [1.02, -0.52, 0.01],
      [0.88, -0.68, 0],
      [1.06, -0.62, 0.01],
    ],
    colorStart: '#10b981',
    colorEnd: '#06b6d4',
    baseWidth: 0.074,
    startTime: 4.3,
    duration: 0.25,
  },
  // 12. a2: Oval belly and downstroke
  {
    name: 'a2',
    points: [
      [1.06, -0.62, 0],
      [1.16, -0.48, 0.02],
      [1.28, -0.52, 0.02],
      [1.18, -0.72, 0],
      [1.3, -0.62, 0.01],
    ],
    colorStart: '#06b6d4',
    colorEnd: '#0ea5e9',
    baseWidth: 0.074,
    startTime: 4.55,
    duration: 0.25,
  },
  // 13. r2: Shoulder and tail of r
  {
    name: 'r2',
    points: [
      [1.3, -0.62, 0],
      [1.38, -0.44, 0.02],
      [1.5, -0.5, 0.02],
      [1.6, -0.62, 0.01],
    ],
    colorStart: '#0ea5e9',
    colorEnd: '#3b82f6',
    baseWidth: 0.076,
    startTime: 4.8,
    duration: 0.25,
  },
  // 14. t2 + Romantic Heart Flourish
  {
    name: 't2_heart',
    points: [
      [1.6, -0.62, 0],
      [1.7, -0.24, 0.03],
      [1.72, -0.68, 0],
      [1.82, -0.44, 0.02],
      [1.92, -0.22, 0.04],
      [1.88, -0.38, 0.02],
      [2.04, -0.22, 0.04],
      [2.16, -0.54, 0.01],
      [2.1, -0.86, 0],
    ],
    colorStart: '#3b82f6',
    colorEnd: '#ec4899',
    baseWidth: 0.082,
    startTime: 5.05,
    duration: 0.5,
  },
  // 15. Crossbars on t's
  {
    name: 'crossbar1',
    points: [
      [0.18, -0.42, 0.02],
      [0.46, -0.42, 0.02],
    ],
    colorStart: '#f59e0b',
    colorEnd: '#fbbf24',
    baseWidth: 0.055,
    startTime: 5.55,
    duration: 0.2,
  },
  {
    name: 'crossbar2',
    points: [
      [1.58, -0.42, 0.02],
      [1.82, -0.42, 0.02],
    ],
    colorStart: '#8b5cf6',
    colorEnd: '#ec4899',
    baseWidth: 0.055,
    startTime: 5.65,
    duration: 0.18,
  },
  // 16. The Grand Sweeping Underline Ribbon
  {
    name: 'underline_ribbon',
    points: [
      [-2.0, -0.85, 0],
      [-1.4, -1.25, 0.03],
      [-0.6, -1.18, 0.02],
      [0.2, -1.02, 0.01],
      [1.0, -0.92, 0.02],
      [1.8, -1.05, 0.03],
      [2.2, -1.15, 0],
    ],
    colorStart: '#f97316',
    colorEnd: '#8b5cf6',
    baseWidth: 0.095,
    startTime: 5.8,
    duration: 0.75,
  },
];

// Helper to construct a 3D calligraphic ribbon buffer geometry along a curve
function createCalligraphyStrokeGeometry(curve: THREE.CatmullRomCurve3, segments = 54, baseWidth = 0.08, colorStartHex: string, colorEndHex: string) {
  const points = curve.getSpacedPoints(segments);
  const vertexCount = (segments + 1) * 4;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const indices: number[] = [];

  const cStart = new THREE.Color(colorStartHex);
  const cEnd = new THREE.Color(colorEndHex);
  const zThickness = 0.02;

  for (let i = 0; i <= segments; i++) {
    const p = points[i];
    const t = i / segments;
    // Calligraphic swell and taper
    const taper = Math.sin(t * Math.PI) * 0.75 + 0.25;
    const w = baseWidth * taper;

    let tangent = new THREE.Vector3(1, 0, 0);
    if (i < segments) {
      tangent.subVectors(points[i + 1], p).normalize();
    } else {
      tangent.subVectors(p, points[i - 1]).normalize();
    }

    // Calligraphic perpendicular normal with gentle 3D tilt
    const brushDir = new THREE.Vector3(-tangent.y, tangent.x, 0.25).normalize();

    // 4 vertices per cross-section slice: front-left, front-right, back-left, back-right
    const fl = new THREE.Vector3().copy(p).addScaledVector(brushDir, w);
    fl.z += zThickness;
    const fr = new THREE.Vector3().copy(p).addScaledVector(brushDir, -w);
    fr.z += zThickness;
    const bl = new THREE.Vector3().copy(p).addScaledVector(brushDir, w * 0.88);
    bl.z -= zThickness;
    const br = new THREE.Vector3().copy(p).addScaledVector(brushDir, -w * 0.88);
    br.z -= zThickness;

    const baseIdx = i * 4;
    positions.set([fl.x, fl.y, fl.z, fr.x, fr.y, fr.z, bl.x, bl.y, bl.z, br.x, br.y, br.z], baseIdx * 3);

    // Smooth normals
    normals.set([0, 0, 1,  0, 0, 1,  0, 0, -1,  0, 0, -1], baseIdx * 3);

    // Color gradient along the stroke
    const c = cStart.clone().lerp(cEnd, t);
    for (let v = 0; v < 4; v++) {
      colors.set([c.r, c.g, c.b], (baseIdx + v) * 3);
    }

    if (i < segments) {
      const cur = i * 4;
      const next = (i + 1) * 4;
      // Front face
      indices.push(cur, cur + 1, next);
      indices.push(cur + 1, next + 1, next);
      // Back face
      indices.push(cur + 2, next + 2, cur + 3);
      indices.push(cur + 3, next + 2, next + 3);
      // Left side bevel
      indices.push(cur, next, cur + 2);
      indices.push(next, next + 2, cur + 2);
      // Right side bevel
      indices.push(cur + 1, cur + 3, next + 1);
      indices.push(next + 1, cur + 3, next + 3);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setIndex(indices);

  return { geom, totalIndices: indices.length, segments };
}

export default function ThreeLogoCanvas({ className = '', onAnimationComplete }: ThreeLogoCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasWebGL, setHasWebGL] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Check WebGL availability
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
      if (!gl) {
        setHasWebGL(false);
        return;
      }
    } catch {
      setHasWebGL(false);
      return;
    }

    // Scene & Camera setup
    const scene = new THREE.Scene();
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 300;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 4.8);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.35;
      container.appendChild(renderer.domElement);
    } catch {
      setHasWebGL(false);
      return;
    }

    // 3D Lighting setup
    const ambientLight = new THREE.AmbientLight(0xfff1f2, 1.3);
    scene.add(ambientLight);

    // Warm golden cinematic spotlight
    const goldSpotLight = new THREE.SpotLight(0xfef08a, 4.5);
    goldSpotLight.position.set(-2.8, 2.5, 4.0);
    goldSpotLight.angle = 0.7;
    goldSpotLight.penumbra = 0.85;
    goldSpotLight.decay = 1.4;
    goldSpotLight.distance = 18;
    scene.add(goldSpotLight);

    // Romantic rose spotlight
    const roseSpotLight = new THREE.SpotLight(0xf43f5e, 4.0);
    roseSpotLight.position.set(2.8, -1.8, 3.8);
    roseSpotLight.angle = 0.72;
    roseSpotLight.penumbra = 0.9;
    roseSpotLight.decay = 1.4;
    roseSpotLight.distance = 18;
    scene.add(roseSpotLight);

    // Interactive cursor/finger point light for dynamic specular glints
    const interactiveLight = new THREE.PointLight(0xffffff, 2.6, 6.5);
    interactiveLight.position.set(0, 0, 2.8);
    scene.add(interactiveLight);

    // 3D Floating Embers across the entire space
    const particleCount = 110;
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 8.5;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 6.0;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 4.0 + 0.5;
    }
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    // Particle Texture
    const particleCanvas = document.createElement('canvas');
    particleCanvas.width = 32;
    particleCanvas.height = 32;
    const pCtx = particleCanvas.getContext('2d');
    if (pCtx) {
      const grad = pCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.3, 'rgba(254, 240, 138, 0.9)');
      grad.addColorStop(0.7, 'rgba(245, 158, 11, 0.4)');
      grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      pCtx.fillStyle = grad;
      pCtx.beginPath();
      pCtx.arc(16, 16, 16, 0, Math.PI * 2);
      pCtx.fill();
    }
    const particleTexture = new THREE.CanvasTexture(particleCanvas);

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.14,
      map: particleTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.85,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // === BUILD PURE 3D CALLIGRAPHY STROKE MESHES ===
    const calligraphyGroup = new THREE.Group();
    scene.add(calligraphyGroup);

    // Stroke material: lush oil-paint sheen with vertex color gradients
    const strokeMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.24,
      metalness: 0.16,
      side: THREE.DoubleSide,
    });

    interface StrokeMeshEntry {
      def: StrokeDef;
      curve: THREE.CatmullRomCurve3;
      geom: THREE.BufferGeometry;
      mesh: THREE.Mesh;
      totalIndices: number;
      segments: number;
    }

    const strokeEntries: StrokeMeshEntry[] = [];

    CALLIGRAPHY_STROKES.forEach((def) => {
      const v3Points = def.points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      const curve = new THREE.CatmullRomCurve3(v3Points, false, 'catmullrom', 0.5);
      const segments = Math.max(36, Math.floor(def.duration * 75));
      const { geom, totalIndices } = createCalligraphyStrokeGeometry(curve, segments, def.baseWidth, def.colorStart, def.colorEnd);

      // Start with stroke hidden (drawRange: 0)
      geom.setDrawRange(0, 0);

      const mesh = new THREE.Mesh(geom, strokeMaterial);
      calligraphyGroup.add(mesh);

      strokeEntries.push({
        def,
        curve,
        geom,
        mesh,
        totalIndices,
        segments,
      });
    });

    // === 3D GOLDEN INK NIB SPARK PARTICLE ===
    const nibGroup = new THREE.Group();
    calligraphyGroup.add(nibGroup);

    const nibLight = new THREE.PointLight(0xfef08a, 4.0, 3.5);
    nibGroup.add(nibLight);

    const nibCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    nibGroup.add(nibCore);

    const nibGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending })
    );
    nibGroup.add(nibGlow);

    // Interactive Motion & Tilt State
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let isInteracting = false;

    const handlePointerMove = (e: MouseEvent | TouchEvent) => {
      const rect = container.getBoundingClientRect();
      let clientX = 0;
      let clientY = 0;
      if ('touches' in e && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else if ('clientX' in e) {
        clientX = e.clientX;
        clientY = e.clientY;
      }
      const x = ((clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((clientY - rect.top) / rect.height) * 2 - 1);
      mouse.targetX = Math.max(-1, Math.min(1, x));
      mouse.targetY = Math.max(-1, Math.min(1, y));
      isInteracting = true;
    };

    const handlePointerLeave = () => {
      mouse.targetX = 0;
      mouse.targetY = 0;
      isInteracting = false;
    };

    container.addEventListener('mousemove', handlePointerMove);
    container.addEventListener('mouseleave', handlePointerLeave);
    container.addEventListener('touchmove', handlePointerMove, { passive: true });
    container.addEventListener('touchend', handlePointerLeave);

    // Device orientation for mobile tilt
    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        mouse.targetX = Math.max(-1, Math.min(1, e.gamma / 35));
        mouse.targetY = Math.max(-1, Math.min(1, (e.beta - 45) / 35));
      }
    };
    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', handleDeviceOrientation);
    }

    // Resize handler
    const handleResize = () => {
      if (!container || !renderer) return;
      const newWidth = container.clientWidth || 400;
      const newHeight = container.clientHeight || 300;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let animationFrameId: number;
    const clock = new THREE.Clock();
    let hasTriggeredComplete = false;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // === PROGRESSIVE SEQUENTIAL STROKE REVEAL ===
      let activeTipPoint: THREE.Vector3 | null = null;
      let allStrokesFinished = true;

      for (let i = 0; i < strokeEntries.length; i++) {
        const { def, curve, geom, totalIndices, segments } = strokeEntries[i];
        const tStart = def.startTime;
        const tEnd = def.startTime + def.duration;

        if (elapsedTime < tStart) {
          // Stroke not yet started
          geom.setDrawRange(0, 0);
          allStrokesFinished = false;
        } else if (elapsedTime >= tEnd) {
          // Stroke fully revealed
          geom.setDrawRange(0, totalIndices);
        } else {
          // Stroke actively writing
          allStrokesFinished = false;
          const progress = Math.min(1, Math.max(0, (elapsedTime - tStart) / def.duration));
          const currentSegs = Math.max(1, Math.floor(progress * segments));
          geom.setDrawRange(0, currentSegs * 24);

          // Get active 3D tip position
          activeTipPoint = curve.getPoint(progress);
        }
      }

      // Update Golden Nib Spark position
      if (activeTipPoint) {
        nibGroup.visible = true;
        nibGroup.position.copy(activeTipPoint);
        nibLight.intensity = 3.5 + Math.sin(elapsedTime * 15) * 0.8;
      } else {
        nibGroup.visible = false;
      }

      // Trigger completion callback once
      if (allStrokesFinished && !hasTriggeredComplete) {
        hasTriggeredComplete = true;
        if (onAnimationComplete) {
          onAnimationComplete();
        }
      }

      // Smooth damped interpolation for tilt
      mouse.x += (mouse.targetX - mouse.x) * 0.08;
      mouse.y += (mouse.targetY - mouse.y) * 0.08;

      // Natural breathing & floating sway
      const idleSwayX = Math.sin(elapsedTime * 1.2) * 0.04;
      const idleSwayY = Math.cos(elapsedTime * 0.9) * 0.05;
      const idleFloatZ = Math.sin(elapsedTime * 1.5) * 0.06;

      // 3D Parallax Tilt of Calligraphy Group
      calligraphyGroup.rotation.y = mouse.x * 0.42 + idleSwayX;
      calligraphyGroup.rotation.x = -mouse.y * 0.32 + idleSwayY;
      calligraphyGroup.position.z = idleFloatZ;

      // Interactive light tracking for specular glints
      interactiveLight.position.x = mouse.x * 2.5;
      interactiveLight.position.y = mouse.y * 2.0;
      interactiveLight.position.z = 2.4 + (isInteracting ? 0.3 : 0);

      // Theatrical sweeping spotlights
      goldSpotLight.position.x = Math.sin(elapsedTime * 1.4) * 3.2 - 0.5;
      goldSpotLight.position.y = Math.cos(elapsedTime * 1.1) * 2.2 + 0.8;

      roseSpotLight.position.x = -Math.sin(elapsedTime * 1.2) * 3.0 + 0.5;
      roseSpotLight.position.y = -Math.cos(elapsedTime * 0.95) * 2.0 - 0.5;

      // Rotate floating particles gently in 3D
      particles.rotation.y = elapsedTime * 0.05;
      particles.rotation.x = Math.sin(elapsedTime * 0.03) * 0.08;

      renderer.render(scene, camera);
    };

    animate();

    // Cleanup on unmount
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      if (container) {
        container.removeEventListener('mousemove', handlePointerMove);
        container.removeEventListener('mouseleave', handlePointerLeave);
        container.removeEventListener('touchmove', handlePointerMove);
        container.removeEventListener('touchend', handlePointerLeave);
        if (renderer.domElement && container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }
      particleGeometry.dispose();
      particleMaterial.dispose();
      particleTexture.dispose();
      strokeMaterial.dispose();
      strokeEntries.forEach((entry) => entry.geom.dispose());
      nibCore.geometry.dispose();
      (nibCore.material as THREE.Material).dispose();
      nibGlow.geometry.dispose();
      (nibGlow.material as THREE.Material).dispose();
      renderer.dispose();
    };
  }, [onAnimationComplete]);

  if (!hasWebGL) {
    return (
      <div style={{ color: '#fef08a', textAlign: 'center', padding: '2rem' }}>
        Dear Sweetheart
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`three-logo-canvas-container ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        height: '310px',
        maxWidth: '440px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'grab',
        touchAction: 'none',
      }}
    />
  );
}
