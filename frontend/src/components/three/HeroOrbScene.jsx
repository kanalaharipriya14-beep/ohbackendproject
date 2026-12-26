import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const FallbackOrb3D = () => (
  <div className="relative mx-auto flex h-[320px] w-[320px] items-center justify-center sm:h-[420px] sm:w-[420px]">
    <div className="absolute h-64 w-64 rounded-full bg-[#8B5CF6]/30 blur-3xl animate-pulse-slow" />
    <div className="css-orb-ring-1 absolute h-64 w-64 rounded-full border-2 border-[#22D3EE]/55 sm:h-80 sm:w-80" />
    <div className="css-orb-ring-2 absolute h-52 w-52 rounded-full border border-[#3B82F6]/65 sm:h-64 sm:w-64" />
    <div className="css-orb-ring-3 absolute h-40 w-40 rounded-full border border-[#8B5CF6]/70 sm:h-52 sm:w-52" />
    <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] shadow-glow sm:h-36 sm:w-36">
      <div className="h-14 w-14 rounded-full bg-[#070812]/70 blur-sm" />
    </div>
  </div>
);

/**
 * Immersive Three.js Futuristic 3D Orbital Core for OpportunityHub:
 * - Metallic Electric Purple icosahedral core with Cyan geodesic neon wireframe
 * - Pulsing inner Cyan/Blue plasma energy sphere
 * - 3 gyroscopic Neon Blue, Cyan, and Purple orbital rings
 * - 7 orbiting luminous gemstone satellites (the 7 opportunity categories)
 * - Floating geometric crystals around the core + 380 glowing starlight particles
 * - Smooth damped mouse-reactive rotation & camera parallax
 */
const HeroOrbScene = ({ className = '' }) => {
  const containerRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setFallback(true);
      return undefined;
    }

    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return undefined;
    }

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 460;
    const isSmall = window.innerWidth < 768;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 6.9);

    // Futuristic neon lighting rig
    scene.add(new THREE.AmbientLight(0x1e293b, 0.85));

    const purpleKey = new THREE.PointLight(0x8b5cf6, 5.2, 20);
    purpleKey.position.set(4.5, 4.5, 5);
    scene.add(purpleKey);

    const cyanRim = new THREE.PointLight(0x22d3ee, 4.8, 20);
    cyanRim.position.set(-4.8, 2.2, 4);
    scene.add(cyanRim);

    const blueFill = new THREE.PointLight(0x3b82f6, 3.8, 18);
    blueFill.position.set(3.2, -4.2, 3);
    scene.add(blueFill);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const geometries = [];
    const materials = [];
    const trackGeo = (g) => {
      geometries.push(g);
      return g;
    };
    const trackMat = (m) => {
      materials.push(m);
      return m;
    };

    // 1. Inner pulsing Cyan energy core
    const innerGeo = trackGeo(new THREE.SphereGeometry(0.68, 32, 32));
    const innerMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.4,
        roughness: 0.15,
        metalness: 0.3,
      })
    );
    const innerCore = new THREE.Mesh(innerGeo, innerMat);
    rootGroup.add(innerCore);

    // 2. Sculpted Electric Purple metallic core
    const coreGeo = trackGeo(new THREE.IcosahedronGeometry(1.18, 1));
    const coreMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e1b4b,
        emissive: 0x5b21b6,
        emissiveIntensity: 0.65,
        metalness: 0.85,
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.14,
        flatShading: true,
        transparent: true,
        opacity: 0.88,
      })
    );
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    // 3. Geodesic glowing Cyan wireframe cage
    const wireGeo = trackGeo(new THREE.IcosahedronGeometry(1.42, 1));
    const wireMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        wireframe: true,
        transparent: true,
        opacity: 0.52,
      })
    );
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    rootGroup.add(wireMesh);

    // 4. Three gyroscopic neon orbital rings
    const ringConfigs = [
      { radius: 1.98, tube: 0.022, color: 0x8b5cf6, rot: [Math.PI / 2.4, 0.25, 0], speed: [0.0022, 0.0055, 0] },
      { radius: 2.34, tube: 0.018, color: 0x3b82f6, rot: [Math.PI / 3.2, -0.55, 0.3], speed: [-0.003, 0.0042, 0.0022] },
      { radius: 2.68, tube: 0.015, color: 0x22d3ee, rot: [Math.PI / 1.75, 0.42, -0.4], speed: [0.0018, -0.0038, 0.0024] },
    ];

    const rings = ringConfigs.map((cfg) => {
      const rGeo = trackGeo(new THREE.TorusGeometry(cfg.radius, cfg.tube, 18, 120));
      const rMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.color,
          emissiveIntensity: 0.85,
          metalness: 0.8,
          roughness: 0.2,
        })
      );
      const mesh = new THREE.Mesh(rGeo, rMat);
      mesh.rotation.set(...cfg.rot);
      rootGroup.add(mesh);
      return { mesh, speed: cfg.speed };
    });

    // 5. Seven orbiting luminous category satellites
    const satColors = [0x8b5cf6, 0x22d3ee, 0x3b82f6, 0xa78bfa, 0x38bdf8, 0x6366f1, 0x67e8f9];
    const satNodes = satColors.map((col, idx) => {
      const pivot = new THREE.Group();
      const ringRadius = 1.98 + (idx % 3) * 0.34;
      const satSize = idx % 2 === 0 ? 0.115 : 0.09;
      const sGeo = trackGeo(
        idx % 2 === 0 ? new THREE.OctahedronGeometry(satSize, 0) : new THREE.SphereGeometry(satSize, 16, 16)
      );
      const sMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.25,
          metalness: 0.6,
          roughness: 0.15,
        })
      );
      const sat = new THREE.Mesh(sGeo, sMat);
      const angle = (idx / satColors.length) * Math.PI * 2;
      sat.position.set(Math.cos(angle) * ringRadius, Math.sin(angle * 2) * 0.36, Math.sin(angle) * ringRadius);
      pivot.rotation.set((idx * 0.45) % Math.PI, idx * 0.3, (idx * 0.25) % 0.8);
      pivot.add(sat);
      rootGroup.add(pivot);
      return { pivot, sat, speed: 0.003 + (idx % 3) * 0.0019 };
    });

    // 6. Floating translucent geometric crystals around the sculpture
    const crystalNodes = [];
    const crystalConfigs = [
      { pos: [-2.8, 1.5, -1.2], size: 0.22, color: 0x8b5cf6 },
      { pos: [2.9, -1.2, -0.8], size: 0.2, color: 0x22d3ee },
      { pos: [2.4, 2.0, -1.6], size: 0.16, color: 0x3b82f6 },
      { pos: [-2.4, -1.9, -1.0], size: 0.18, color: 0x67e8f9 },
    ];
    crystalConfigs.forEach((cfg, idx) => {
      const cGeo = trackGeo(new THREE.OctahedronGeometry(cfg.size, 0));
      const cMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          wireframe: true,
          transparent: true,
          opacity: 0.6,
        })
      );
      const mesh = new THREE.Mesh(cGeo, cMat);
      mesh.position.set(...cfg.pos);
      rootGroup.add(mesh);
      crystalNodes.push({ mesh, baseY: cfg.pos[1], phase: idx * 1.4 });
    });

    // 7. Glowing 3D starlight particle constellation
    const particleCount = isSmall ? 180 : 380;
    const positions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0x8b5cf6),
      new THREE.Color(0x3b82f6),
      new THREE.Color(0x22d3ee),
      new THREE.Color(0xf8fafc),
    ];

    for (let i = 0; i < particleCount; i += 1) {
      const r = 2.8 + Math.random() * 3.1;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.85;
      positions[i * 3 + 2] = r * Math.cos(phi);

      const c = palette[i % palette.length];
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
    }

    const particleGeo = trackGeo(new THREE.BufferGeometry());
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));

    const particleMat = trackMat(
      new THREE.PointsMaterial({
        size: isSmall ? 0.048 : 0.058,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let rafId = null;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      coreMesh.rotation.y += 0.0044;
      coreMesh.rotation.x += 0.0019;
      wireMesh.rotation.y -= 0.0028;
      wireMesh.rotation.z += 0.0012;

      const pulse = 1 + Math.sin(t * 2.2) * 0.07;
      innerCore.scale.set(pulse, pulse, pulse);

      rings.forEach(({ mesh, speed }) => {
        mesh.rotation.x += speed[0];
        mesh.rotation.y += speed[1];
        mesh.rotation.z += speed[2];
      });

      satNodes.forEach(({ pivot, sat, speed }, idx) => {
        pivot.rotation.y += speed;
        sat.rotation.x += 0.015;
        sat.rotation.y += 0.018;
        sat.position.y += Math.sin(t * 1.8 + idx) * 0.0008;
      });

      crystalNodes.forEach(({ mesh, baseY, phase }) => {
        mesh.rotation.x += 0.008;
        mesh.rotation.y += 0.01;
        mesh.position.y = baseY + Math.sin(t * 1.3 + phase) * 0.18;
      });

      particles.rotation.y += 0.00085;
      particles.rotation.x = Math.sin(t * 0.28) * 0.08;

      rootGroup.position.y = Math.sin(t * 1.1) * 0.14;
      rootGroup.rotation.y += (pointer.x * 0.45 - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (-pointer.y * 0.3 - rootGroup.rotation.x) * 0.05;

      camera.position.x += (pointer.x * 0.4 - camera.position.x) * 0.04;
      camera.position.y += (0.15 + pointer.y * 0.28 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return <FallbackOrb3D />;
  }

  return (
    <div
      ref={containerRef}
      aria-label="Interactive futuristic 3D orbital visualization representing OpportunityHub"
      className={`relative h-[320px] w-full select-none sm:h-[430px] lg:h-[490px] ${className}`}
    />
  );
};

export default HeroOrbScene;
