'use client';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface ThreeLogoCanvasProps {
  className?: string;
}

export default function ThreeLogoCanvas({ className = '' }: ThreeLogoCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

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
    const width = container.clientWidth || 380;
    const height = container.clientHeight || 280;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.2);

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
    const ambientLight = new THREE.AmbientLight(0xfff1f2, 1.1);
    scene.add(ambientLight);

    // Warm golden cinematic spotlight
    const goldSpotLight = new THREE.SpotLight(0xfef08a, 4.2);
    goldSpotLight.position.set(-2.8, 2.5, 4.0);
    goldSpotLight.angle = 0.68;
    goldSpotLight.penumbra = 0.85;
    goldSpotLight.decay = 1.5;
    goldSpotLight.distance = 18;
    scene.add(goldSpotLight);

    // Romantic rose spotlight
    const roseSpotLight = new THREE.SpotLight(0xf43f5e, 3.8);
    roseSpotLight.position.set(2.8, -1.8, 3.8);
    roseSpotLight.angle = 0.72;
    roseSpotLight.penumbra = 0.9;
    roseSpotLight.decay = 1.5;
    roseSpotLight.distance = 18;
    scene.add(roseSpotLight);

    // Interactive cursor/finger point light for dynamic specular glints
    const interactiveLight = new THREE.PointLight(0xffffff, 2.4, 6.5);
    interactiveLight.position.set(0, 0, 2.8);
    scene.add(interactiveLight);

    // 3D Floating Embers / Golden Sparkles
    const particleCount = 110;
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleScales = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 8.5;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 6.0;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 4.0 + 0.5;
      particleScales[i] = Math.random() * 0.09 + 0.03;
    }

    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    // Particle Canvas Texture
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

    // 3D Embossed Logo Mesh setup
    let logoMesh: THREE.Mesh | null = null;
    let logoMaterial: THREE.MeshStandardMaterial | null = null;
    let logoTexture: THREE.Texture | null = null;
    let bumpTexture: THREE.CanvasTexture | null = null;

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(
      '/Dear-sweetheart-logo.png?v=2',
      (loadedTexture) => {
        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        logoTexture = loadedTexture;

        // Generate Embossed Bump Map from image luminance
        if (loadedTexture.image) {
          try {
            const bCanvas = document.createElement('canvas');
            bCanvas.width = 512;
            bCanvas.height = 512;
            const bCtx = bCanvas.getContext('2d');
            if (bCtx) {
              bCtx.drawImage(loadedTexture.image, 0, 0, 512, 512);
              const imgData = bCtx.getImageData(0, 0, 512, 512);
              const d = imgData.data;
              for (let i = 0; i < d.length; i += 4) {
                const alpha = d[i + 3] / 255;
                const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * alpha;
                d[i] = lum;
                d[i + 1] = lum;
                d[i + 2] = lum;
              }
              bCtx.putImageData(imgData, 0, 0);
              bumpTexture = new THREE.CanvasTexture(bCanvas);
            }
          } catch {
            bumpTexture = null;
          }
        }

        const planeGeo = new THREE.PlaneGeometry(3.6, 3.6, 32, 32);
        logoMaterial = new THREE.MeshStandardMaterial({
          map: loadedTexture,
          bumpMap: bumpTexture || undefined,
          bumpScale: 0.05,
          transparent: true,
          roughness: 0.28,
          metalness: 0.15,
          side: THREE.DoubleSide,
        });

        logoMesh = new THREE.Mesh(planeGeo, logoMaterial);
        logoMesh.position.set(0, 0, 0);
        scene.add(logoMesh);
        setIsLoaded(true);
      },
      undefined,
      () => {
        setHasWebGL(false);
      }
    );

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
        // gamma: left-right (-90 to 90), beta: front-back (-180 to 180)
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
      const newWidth = container.clientWidth || 380;
      const newHeight = container.clientHeight || 280;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Smooth damped interpolation for tilt
      mouse.x += (mouse.targetX - mouse.x) * 0.08;
      mouse.y += (mouse.targetY - mouse.y) * 0.08;

      // Natural breathing & floating sway
      const idleSwayX = Math.sin(elapsedTime * 1.2) * 0.04;
      const idleSwayY = Math.cos(elapsedTime * 0.9) * 0.05;
      const idleFloatZ = Math.sin(elapsedTime * 1.5) * 0.08;

      if (logoMesh) {
        // 3D Parallax Tilt
        logoMesh.rotation.y = mouse.x * 0.45 + idleSwayX;
        logoMesh.rotation.x = -mouse.y * 0.35 + idleSwayY;
        logoMesh.position.z = idleFloatZ;

        // Interactive light tracking for specular glints
        interactiveLight.position.x = mouse.x * 2.5;
        interactiveLight.position.y = mouse.y * 2.0;
        interactiveLight.position.z = 2.4 + (isInteracting ? 0.3 : 0);
      }

      // Theatrical sweeping spotlights
      goldSpotLight.position.x = Math.sin(elapsedTime * 1.4) * 3.2 - 0.5;
      goldSpotLight.position.y = Math.cos(elapsedTime * 1.1) * 2.2 + 0.8;

      roseSpotLight.position.x = -Math.sin(elapsedTime * 1.2) * 3.0 + 0.5;
      roseSpotLight.position.y = -Math.cos(elapsedTime * 0.95) * 2.0 - 0.5;

      // Rotate floating particles gently in 3D
      particles.rotation.y = elapsedTime * 0.05;
      particles.rotation.x = Math.sin(elapsedTime * 0.03) * 0.1;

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
      if (logoMesh) {
        logoMesh.geometry.dispose();
      }
      if (logoMaterial) {
        logoMaterial.dispose();
      }
      if (logoTexture) {
        logoTexture.dispose();
      }
      if (bumpTexture) {
        bumpTexture.dispose();
      }
      renderer.dispose();
    };
  }, []);

  if (!hasWebGL) {
    // Graceful fallback if WebGL is unavailable
    return (
      <img
        src="/Dear-sweetheart-logo.png?v=2"
        alt="Dear Sweetheart"
        className="cinematic-logo-img"
        style={{ width: '100%', height: 'auto', maxHeight: '310px', objectFit: 'contain' }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={`three-logo-canvas-container ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        height: '300px',
        maxWidth: '420px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'grab',
        touchAction: 'none',
      }}
    >
      {!isLoaded && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div className="cinematic-spotlight-glow" style={{ width: '180px', height: '180px' }} />
        </div>
      )}
    </div>
  );
}
