import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface CameraPreset {
  camPos: [number, number, number];
  lookAt: [number, number, number];
  helixRot: [number, number, number];
  twistBias: number;
  fov: number;
}

// Choreographed camera sweeps matching the reference video (wide wave -> macro split couplers -> diagonal spiral)
const CAMERA_PRESETS: CameraPreset[] = [
  // 0: Wide sweeping horizontal wave (copy sits lower-left like 00:00 / 00:07)
  {
    camPos: [0.35, 0.25, 9.4],
    lookAt: [0.45, -0.05, 0],
    helixRot: [0.16, 0.08, 0.08],
    twistBias: 0.15,
    fov: 39,
  },
  // 1: Macro diagonal close-up with cool blue curve + amber couplers (copy sits right like 00:01)
  {
    camPos: [-2.4, 1.25, 4.9],
    lookAt: [-0.9, 0.1, 0],
    helixRot: [0.42, -0.24, -0.32],
    twistBias: 0.95,
    fov: 37,
  },
  // 2: Deep dramatic upward sweep through glowing amber & blue joints (copy sits right like 00:02)
  {
    camPos: [2.5, -1.55, 5.1],
    lookAt: [0.65, 0.08, 0],
    helixRot: [-0.34, 0.3, 0.44],
    twistBias: 1.75,
    fov: 38,
  },
  // 3: Ultra-macro interlocking split coupler focus (copy sits right like 00:03-00:04)
  {
    camPos: [-1.35, 0.4, 3.9],
    lookAt: [-0.15, 0.04, 0],
    helixRot: [0.58, 0.16, -0.48],
    twistBias: 2.55,
    fov: 35,
  },
  // 4: Ascending spiral sweep curving left-to-right (copy sits lower-left like 00:07)
  {
    camPos: [1.65, -0.85, 6.6],
    lookAt: [-0.35, 0.18, 0],
    helixRot: [-0.26, -0.32, 0.62],
    twistBias: 3.35,
    fov: 40,
  },
  // 5: Mid-wide architectural profile
  {
    camPos: [-3.0, 0.65, 7.2],
    lookAt: [-0.2, -0.1, 0],
    helixRot: [0.22, 0.26, -0.18],
    twistBias: 4.15,
    fov: 39,
  },
  // 6: Macro cross-bridge angle showing metallic sleeves + glowing cores
  {
    camPos: [2.05, 1.4, 4.55],
    lookAt: [0.45, 0.0, 0],
    helixRot: [0.5, -0.36, 0.28],
    twistBias: 4.95,
    fov: 36,
  },
  // 7: Reverse panoramic diagonal wave
  {
    camPos: [-1.0, -1.25, 8.6],
    lookAt: [0.25, 0.12, 0],
    helixRot: [-0.14, 0.22, -0.25],
    twistBias: 5.75,
    fov: 41,
  },
  // 8: Twin interlocking coupler detail close-up
  {
    camPos: [1.25, 0.3, 4.05],
    lookAt: [0.1, -0.04, 0],
    helixRot: [0.56, -0.15, 0.46],
    twistBias: 6.55,
    fov: 35,
  },
  // 9: Elevated helical sweep
  {
    camPos: [0.0, 2.15, 7.9],
    lookAt: [0.0, -0.08, 0],
    helixRot: [0.3, 0.0, -0.12],
    twistBias: 7.35,
    fov: 40,
  },
  // 10: Dramatic vertical-lean spiral
  {
    camPos: [-2.0, -0.7, 5.7],
    lookAt: [0.3, 0.04, 0],
    helixRot: [-0.22, 0.34, 0.72],
    twistBias: 8.15,
    fov: 38,
  },
];

interface DnaHelixCanvasProps {
  activeIndex: number;
  theme: 'light' | 'dark';
  dragOffsetRef: React.MutableRefObject<number>;
  swipeDeltaRef: React.MutableRefObject<number>;
}

function detectSoftwareRenderer(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');
    if (!gl) return true;
    const webgl = gl as WebGLRenderingContext;
    const dbg = webgl.getExtension('WEBGL_debug_renderer_info');
    let isSoft = false;
    if (dbg) {
      const rendererName = String(webgl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
    }
    const lose = webgl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return isSoft;
  } catch {
    return false;
  }
}

// Create a soft procedural radial glow texture for warm amber & cool cyan optical bloom at DNA couplers
function createGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.32, midHex);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const DnaHelixCanvas: React.FC<DnaHelixCanvasProps> = ({
  activeIndex,
  theme,
  dragOffsetRef,
  swipeDeltaRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(activeIndex);
  const themeRef = useRef(theme);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  activeIndexRef.current = activeIndex;
  themeRef.current = theme;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareRenderer();
    const width = Math.max(container.clientWidth || window.innerWidth, 320);
    const height = Math.max(container.clientHeight || window.innerHeight, 320);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    // Exact abyssal slate-navy backdrop color from the reference video
    const darkBgColor = new THREE.Color(0x040c18);
    const lightBgColor = new THREE.Color(0xf1f6fd);
    const currentBg = (themeRef.current === 'dark' ? darkBgColor : lightBgColor).clone();
    scene.background = currentBg;
    scene.fog = new THREE.FogExp2(currentBg.getHex(), 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(39, width / height, 0.1, 100);
    camera.position.set(0.35, 0.25, 9.4);

    // Three-point studio lighting sculpted to match video: cool electric blue rim & warm molten amber joint glow
    const hemiLight = new THREE.HemisphereLight(0x3b82f6, 0x050b14, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.45);
    keyLight.position.set(5, 7, 7);
    scene.add(keyLight);

    const coolBlueRimLight = new THREE.DirectionalLight(0x0ea5e9, 2.45);
    coolBlueRimLight.position.set(-7, 4.5, -5);
    scene.add(coolBlueRimLight);

    const lowerFillLight = new THREE.DirectionalLight(0x1d4ed8, 1.2);
    lowerFillLight.position.set(-4, -6, 5);
    scene.add(lowerFillLight);

    const warmCoreLightA = new THREE.PointLight(0xff8c1a, 4.2, 16, 1.35);
    warmCoreLightA.position.set(-1.6, 0.3, 2.1);
    scene.add(warmCoreLightA);

    const warmCoreLightB = new THREE.PointLight(0xff9e2c, 3.6, 15, 1.35);
    warmCoreLightB.position.set(2.2, -0.3, 1.9);
    scene.add(warmCoreLightB);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // Obsidian glossy backbone tubes matching the dark reflective strands in the video
    const darkStrandColor = new THREE.Color(0x070d17);
    const lightStrandColor = new THREE.Color(0x0f294d);
    const strandMat = new THREE.MeshPhysicalMaterial({
      color: themeRef.current === 'dark' ? darkStrandColor : lightStrandColor,
      metalness: 0.68,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 1.0,
    });
    materials.push(strandMat);

    // Metallic junction sleeves & translucent blue glass-like specular cuffs
    const darkCollarColor = new THREE.Color(0x142238);
    const lightCollarColor = new THREE.Color(0x3b659e);
    const collarMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === 'dark' ? darkCollarColor : lightCollarColor,
      metalness: 0.9,
      roughness: 0.2,
    });
    materials.push(collarMat);

    // Molten Amber-Gold glowing coupler cores (exact signature highlight in 00:00 - 00:07)
    const amberCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff7b00,
      emissiveIntensity: 3.1,
      roughness: 0.16,
      metalness: 0.1,
    });
    const amberSleeveMat = new THREE.MeshPhysicalMaterial({
      color: 0xffb347,
      emissive: 0xd96000,
      emissiveIntensity: 1.35,
      roughness: 0.1,
      metalness: 0.18,
      clearcoat: 1.0,
    });

    // Electric Ice-Blue glass accents visible on curved arms in 00:01 - 00:02
    const electricBlueMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.85,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
    });
    materials.push(amberCoreMat, amberSleeveMat, electricBlueMat);

    const amberGlowTex = createGlowTexture(
      'rgba(255, 224, 150, 0.92)',
      'rgba(255, 132, 0, 0.42)'
    );
    const blueGlowTex = createGlowTexture(
      'rgba(186, 230, 253, 0.85)',
      'rgba(14, 165, 233, 0.35)'
    );
    textures.push(amberGlowTex, blueGlowTex);

    const amberSpriteMat = new THREE.SpriteMaterial({
      map: amberGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: themeRef.current === 'dark' ? 0.72 : 0.25,
    });
    const blueSpriteMat = new THREE.SpriteMaterial({
      map: blueGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: themeRef.current === 'dark' ? 0.55 : 0.2,
    });
    materials.push(amberSpriteMat, blueSpriteMat);

    const dnaAssembly = new THREE.Group();
    const dnaSpinner = new THREE.Group();
    dnaAssembly.add(dnaSpinner);
    scene.add(dnaAssembly);

    const spanLength = 25;
    const strandRadius = 1.55;
    const twistRate = 0.62;
    const sampleCount = 96;

    const getHelixPoint = (x: number, phaseOffset: number, target: THREE.Vector3) => {
      const waveY = Math.sin(x * 0.24) * 0.42;
      const angle = x * twistRate + phaseOffset;
      const y = waveY + Math.cos(angle) * strandRadius;
      const z = Math.sin(angle) * strandRadius;
      return target.set(x, y, z);
    };

    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      const x = (t - 0.5) * spanLength;
      ptsA.push(getHelixPoint(x, 0, new THREE.Vector3()));
      ptsB.push(getHelixPoint(x, Math.PI, new THREE.Vector3()));
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);

    const tubeGeoA = new THREE.TubeGeometry(curveA, 160, 0.21, 16, false);
    const tubeGeoB = new THREE.TubeGeometry(curveB, 160, 0.21, 16, false);
    geometries.push(tubeGeoA, tubeGeoB);

    dnaSpinner.add(new THREE.Mesh(tubeGeoA, strandMat));
    dnaSpinner.add(new THREE.Mesh(tubeGeoB, strandMat));

    const backboneSleeveGeo = new THREE.CylinderGeometry(0.265, 0.265, 0.34, 18);
    const armOuterGeo = new THREE.CylinderGeometry(0.115, 0.145, 0.64, 16);
    const armInnerGlowGeo = new THREE.CylinderGeometry(0.135, 0.105, 0.44, 16);
    const ringCollarGeo = new THREE.TorusGeometry(0.165, 0.044, 12, 24);
    const coreDiscGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.075, 20);
    geometries.push(
      backboneSleeveGeo,
      armOuterGeo,
      armInnerGlowGeo,
      ringCollarGeo,
      coreDiscGeo
    );

    const rungRings: THREE.Mesh[] = [];
    const rungCount = 19;
    const upAxis = new THREE.Vector3(0, 1, 0);
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const tmpMid = new THREE.Vector3();
    const tangentVec = new THREE.Vector3();

    for (let i = 0; i < rungCount; i++) {
      const x = ((i + 0.5) / rungCount - 0.5) * (spanLength - 1.6);
      const tNorm = (x + spanLength * 0.5) / spanLength;
      getHelixPoint(x, 0, tmpA);
      getHelixPoint(x, Math.PI, tmpB);

      tmpMid.addVectors(tmpA, tmpB).multiplyScalar(0.5);
      tmpDir.subVectors(tmpB, tmpA);
      const dist = tmpDir.length();
      tmpDir.normalize();

      const hasBlueStem = i % 4 === 1;

      const tanA = curveA
        .getTangentAt(THREE.MathUtils.clamp(tNorm, 0.01, 0.99), tangentVec)
        .normalize();
      const sleeveA = new THREE.Mesh(backboneSleeveGeo, collarMat);
      sleeveA.position.copy(tmpA);
      sleeveA.quaternion.setFromUnitVectors(upAxis, tanA);
      dnaSpinner.add(sleeveA);

      const tanB = curveB
        .getTangentAt(THREE.MathUtils.clamp(tNorm, 0.01, 0.99), tangentVec)
        .normalize();
      const sleeveB = new THREE.Mesh(backboneSleeveGeo, collarMat);
      sleeveB.position.copy(tmpB);
      sleeveB.quaternion.setFromUnitVectors(upAxis, tanB);
      dnaSpinner.add(sleeveB);

      const rungGroup = new THREE.Group();
      rungGroup.position.copy(tmpMid);
      rungGroup.quaternion.setFromUnitVectors(upAxis, tmpDir);

      const halfDist = dist * 0.5;

      // Side A strut + molten amber coupler ring
      const armOuterA = new THREE.Mesh(armOuterGeo, strandMat);
      armOuterA.position.y = -halfDist + 0.42;
      rungGroup.add(armOuterA);

      const armGlowA = new THREE.Mesh(
        armInnerGlowGeo,
        hasBlueStem ? electricBlueMat : amberSleeveMat
      );
      armGlowA.position.y = -halfDist + 0.92;
      rungGroup.add(armGlowA);

      const discA = new THREE.Mesh(coreDiscGeo, amberCoreMat);
      discA.position.y = -0.14;
      rungGroup.add(discA);

      const ringA = new THREE.Mesh(ringCollarGeo, amberCoreMat);
      ringA.rotation.x = Math.PI / 2;
      ringA.position.y = -0.14;
      rungGroup.add(ringA);
      rungRings.push(ringA);

      // Side B mirror strut + molten amber coupler ring
      const armOuterB = new THREE.Mesh(armOuterGeo, strandMat);
      armOuterB.position.y = halfDist - 0.42;
      armOuterB.rotation.z = Math.PI;
      rungGroup.add(armOuterB);

      const armGlowB = new THREE.Mesh(
        armInnerGlowGeo,
        hasBlueStem ? electricBlueMat : amberSleeveMat
      );
      armGlowB.position.y = halfDist - 0.92;
      armGlowB.rotation.z = Math.PI;
      rungGroup.add(armGlowB);

      const discB = new THREE.Mesh(coreDiscGeo, amberCoreMat);
      discB.position.y = 0.14;
      rungGroup.add(discB);

      const ringB = new THREE.Mesh(ringCollarGeo, amberCoreMat);
      ringB.rotation.x = Math.PI / 2;
      ringB.position.y = 0.14;
      rungGroup.add(ringB);
      rungRings.push(ringB);

      // Soft optical halo sprite right inside the split gap matching video bloom
      const centerGlow = new THREE.Sprite(hasBlueStem ? blueSpriteMat : amberSpriteMat);
      centerGlow.scale.set(1.05, 1.05, 1.05);
      rungGroup.add(centerGlow);

      dnaSpinner.add(rungGroup);
    }

    // Subtle deep-space floating bokeh motes
    const particleCount = 95;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 24;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 9 - 1.5;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    geometries.push(particleGeo);

    const particleMat = new THREE.PointsMaterial({
      color: themeRef.current === 'dark' ? 0x38bdf8 : 0x1e3a8a,
      size: 0.048,
      transparent: true,
      opacity: themeRef.current === 'dark' ? 0.36 : 0.22,
      depthWrite: false,
    });
    materials.push(particleMat);

    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const camPosCurrent = camera.position.clone();
    const camPosTarget = new THREE.Vector3();
    const lookCurrent = new THREE.Vector3(0.45, -0.05, 0);
    const lookTarget = new THREE.Vector3();

    let helixRotX = 0.16;
    let helixRotY = 0.08;
    let helixRotZ = 0.08;
    let spinAccum = 0;
    let lastSwipeImpulse = 0;
    let spinVelocity = 0;

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const gl = isSoftwareGl ? renderer.getContext() : null;
    const afterDraw = (cb: () => void) => {
      if (!isSoftwareGl || !gl) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      if ('fenceSync' in gl) {
        const g2 = gl as WebGL2RenderingContext;
        const sync = g2.fenceSync(g2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          g2.flush();
          g2.deleteSync(sync);
        }
      }
      timeoutId = window.setTimeout(() => {
        rafId = requestAnimationFrame(cb);
      }, 75);
    };

    const clock = new THREE.Clock();
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const isDark = themeRef.current === 'dark';
      const targetBg = isDark ? darkBgColor : lightBgColor;
      currentBg.lerp(targetBg, 1 - Math.exp(-6 * delta));
      scene.background = currentBg;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(currentBg);
        scene.fog.density = isDark ? 0.042 : 0.024;
      }

      strandMat.color.lerp(isDark ? darkStrandColor : lightStrandColor, 1 - Math.exp(-6 * delta));
      collarMat.color.lerp(isDark ? darkCollarColor : lightCollarColor, 1 - Math.exp(-6 * delta));
      particleMat.color.setHex(isDark ? 0x38bdf8 : 0x1e3a8a);
      particleMat.opacity = THREE.MathUtils.damp(particleMat.opacity, isDark ? 0.36 : 0.22, 6, delta);
      amberSpriteMat.opacity = THREE.MathUtils.damp(amberSpriteMat.opacity, isDark ? 0.72 : 0.24, 6, delta);
      blueSpriteMat.opacity = THREE.MathUtils.damp(blueSpriteMat.opacity, isDark ? 0.55 : 0.18, 6, delta);

      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isDark ? 0.68 : 1.5, 6, delta);
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, isDark ? 1.45 : 2.2, 6, delta);
      amberCoreMat.emissiveIntensity =
        (isDark ? 3.1 : 1.9) + Math.sin(elapsed * 2.2) * 0.25;
      electricBlueMat.emissiveIntensity =
        (isDark ? 1.9 : 1.45) + Math.cos(elapsed * 1.9) * 0.2;

      if (Math.abs(swipeDeltaRef.current) > 0.001) {
        spinVelocity += swipeDeltaRef.current * 2.7;
        lastSwipeImpulse = swipeDeltaRef.current;
        swipeDeltaRef.current = 0;
      }
      spinVelocity = THREE.MathUtils.damp(spinVelocity, 0, 5.2, delta);
      lastSwipeImpulse = THREE.MathUtils.damp(lastSwipeImpulse, 0, 5.5, delta);

      const dragOffset = dragOffsetRef.current;
      const preset = CAMERA_PRESETS[activeIndexRef.current % CAMERA_PRESETS.length];

      camPosTarget.set(
        preset.camPos[0] - dragOffset * 1.85,
        preset.camPos[1] + dragOffset * 0.45 + Math.sin(elapsed * 0.45) * 0.07,
        preset.camPos[2] - Math.abs(dragOffset) * 0.4
      );
      lookTarget.set(
        preset.lookAt[0] - dragOffset * 0.58,
        preset.lookAt[1],
        preset.lookAt[2]
      );

      camPosCurrent.x = THREE.MathUtils.damp(camPosCurrent.x, camPosTarget.x, 4.4, delta);
      camPosCurrent.y = THREE.MathUtils.damp(camPosCurrent.y, camPosTarget.y, 4.4, delta);
      camPosCurrent.z = THREE.MathUtils.damp(camPosCurrent.z, camPosTarget.z, 4.4, delta);
      camera.position.copy(camPosCurrent);

      lookCurrent.x = THREE.MathUtils.damp(lookCurrent.x, lookTarget.x, 4.6, delta);
      lookCurrent.y = THREE.MathUtils.damp(lookCurrent.y, lookTarget.y, 4.6, delta);
      lookCurrent.z = THREE.MathUtils.damp(lookCurrent.z, lookTarget.z, 4.6, delta);
      camera.lookAt(lookCurrent);

      const nextFov = THREE.MathUtils.damp(camera.fov, preset.fov, 4.2, delta);
      if (Math.abs(nextFov - camera.fov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      helixRotX = THREE.MathUtils.damp(
        helixRotX,
        preset.helixRot[0] + dragOffset * 0.35 + lastSwipeImpulse * 0.15,
        4.2,
        delta
      );
      helixRotY = THREE.MathUtils.damp(
        helixRotY,
        preset.helixRot[1] - dragOffset * 0.55,
        4.2,
        delta
      );
      helixRotZ = THREE.MathUtils.damp(
        helixRotZ,
        preset.helixRot[2] + dragOffset * 0.25,
        4.2,
        delta
      );

      dnaAssembly.rotation.set(helixRotX, helixRotY, helixRotZ);

      spinAccum += delta * 0.22 + spinVelocity * delta * 1.45;
      dnaSpinner.rotation.x = THREE.MathUtils.damp(
        dnaSpinner.rotation.x,
        preset.twistBias + spinAccum + dragOffset * 1.15,
        5.5,
        delta
      );

      particles.rotation.y = elapsed * 0.02 + dragOffset * 0.15;
      const ringScale = 1 + Math.sin(elapsed * 2.2) * 0.035;
      for (let i = 0; i < rungRings.length; i++) {
        rungRings[i].scale.set(ringScale, ringScale, 1);
      }

      warmCoreLightA.position.x = Math.sin(elapsed * 0.45) * 2.4;
      warmCoreLightB.position.x = -Math.sin(elapsed * 0.45) * 2.4;

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center ${
          theme === 'dark'
            ? 'bg-gradient-to-br from-[#040C18] via-[#071628] to-[#030912]'
            : 'bg-gradient-to-br from-[#F8FBFF] via-[#EBF2FC] to-[#DCE8FA]'
        }`}
      >
        <svg viewBox="0 0 900 360" className="w-[92%] max-w-4xl opacity-85" aria-hidden="true">
          <path
            d="M20,180 C160,40 280,320 440,180 C600,40 740,320 880,180"
            fill="none"
            stroke={theme === 'dark' ? '#38BDF8' : '#0F294D'}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M20,180 C160,320 280,40 440,180 C600,320 740,40 880,180"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="12"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full select-none" />;
};
