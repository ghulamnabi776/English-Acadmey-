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

// Zoomed-out choreographed camera sweeps for panoramic DNA + cosmic neuron starfield framing
const CAMERA_PRESETS: CameraPreset[] = [
  {
    camPos: [0.45, 0.3, 13.0],
    lookAt: [0.35, -0.05, 0],
    helixRot: [0.16, 0.08, 0.08],
    twistBias: 0.15,
    fov: 41,
  },
  {
    camPos: [-3.2, 1.65, 8.2],
    lookAt: [-0.7, 0.08, 0],
    helixRot: [0.38, -0.22, -0.28],
    twistBias: 0.95,
    fov: 39,
  },
  {
    camPos: [3.3, -1.95, 8.5],
    lookAt: [0.55, 0.06, 0],
    helixRot: [-0.32, 0.28, 0.4],
    twistBias: 1.75,
    fov: 40,
  },
  {
    camPos: [-1.9, 0.55, 7.0],
    lookAt: [-0.15, 0.04, 0],
    helixRot: [0.52, 0.14, -0.44],
    twistBias: 2.55,
    fov: 38,
  },
  {
    camPos: [2.2, -1.1, 10.2],
    lookAt: [-0.3, 0.16, 0],
    helixRot: [-0.24, -0.3, 0.56],
    twistBias: 3.35,
    fov: 42,
  },
  {
    camPos: [-3.8, 0.85, 10.8],
    lookAt: [-0.2, -0.08, 0],
    helixRot: [0.22, 0.24, -0.18],
    twistBias: 4.15,
    fov: 41,
  },
  {
    camPos: [2.7, 1.85, 7.8],
    lookAt: [0.35, 0.0, 0],
    helixRot: [0.46, -0.34, 0.26],
    twistBias: 4.95,
    fov: 39,
  },
  {
    camPos: [-1.35, -1.55, 12.4],
    lookAt: [0.2, 0.1, 0],
    helixRot: [-0.14, 0.22, -0.24],
    twistBias: 5.75,
    fov: 42,
  },
  {
    camPos: [1.85, 0.45, 7.2],
    lookAt: [0.08, -0.04, 0],
    helixRot: [0.5, -0.14, 0.42],
    twistBias: 6.55,
    fov: 38,
  },
  {
    camPos: [0.0, 2.7, 11.4],
    lookAt: [0.0, -0.06, 0],
    helixRot: [0.28, 0.0, -0.12],
    twistBias: 7.35,
    fov: 41,
  },
  {
    camPos: [-2.6, -0.95, 9.2],
    lookAt: [0.25, 0.04, 0],
    helixRot: [-0.2, 0.32, 0.66],
    twistBias: 8.15,
    fov: 40,
  },
];

interface DnaHelixCanvasProps {
  activeIndex: number;
  theme: 'light' | 'dark';
  dragOffsetRef: React.MutableRefObject<number>;
  swipeDeltaRef: React.MutableRefObject<number>;
}

interface RungRig {
  armOuterA: THREE.Mesh;
  armOuterB: THREE.Mesh;
  armGlowA: THREE.Mesh;
  armGlowB: THREE.Mesh;
  discA: THREE.Mesh;
  discB: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  collarA: THREE.Mesh;
  collarB: THREE.Mesh;
  crystalCore: THREE.Mesh;
  gyroRing: THREE.Mesh | null;
  centerGlow: THREE.Sprite;
  halfDist: number;
  baseScale: number;
  phase: number;
  normIndex: number;
  hasBlueStem: boolean;
}

interface NeuronNode {
  basePos: THREE.Vector3;
  pos: THREE.Vector3;
  amp: THREE.Vector3;
  freq: THREE.Vector3;
  phase: number;
  baseScale: number;
  colorMix: number;
}

interface SynapseEdge {
  a: number;
  b: number;
  speed: number;
  offset: number;
}

interface ShootingStar {
  mesh: THREE.Mesh;
  startPos: THREE.Vector3;
  dir: THREE.Vector3;
  speed: number;
  cooldown: number;
  progress: number;
  active: boolean;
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

// Pre-allocated math scratch objects for zero-GC animation loop
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _vecD = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _dummy = new THREE.Object3D();
const _colorScratch = new THREE.Color();

// Fast pre-baked curve sample lookup table for zero-overhead spark animation
const CURVE_LUT_SAMPLES = 256;
interface CurveSample {
  pos: THREE.Vector3;
  normal: THREE.Vector3;
  binormal: THREE.Vector3;
}

function buildCurveLut(curve: THREE.CatmullRomCurve3): CurveSample[] {
  const lut: CurveSample[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= CURVE_LUT_SAMPLES; i++) {
    const u = i / CURVE_LUT_SAMPLES;
    const pos = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    const normal = new THREE.Vector3().crossVectors(tangent, up);
    if (normal.lengthSq() < 0.0001) normal.set(0, 0, 1);
    normal.normalize();
    const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
    lut.push({ pos, normal, binormal });
  }
  return lut;
}

export const DnaHelixCanvas: React.FC<DnaHelixCanvasProps> = React.memo(({
  activeIndex,
  theme,
  dragOffsetRef,
  swipeDeltaRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(activeIndex);
  const themeRef = useRef(theme);
  const slideTriggerRef = useRef(0);
  const swipeDirectionRef = useRef<1 | -1>(1);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  if (activeIndexRef.current !== activeIndex) {
    const prev = activeIndexRef.current;
    const diff = activeIndex - prev;
    swipeDirectionRef.current = diff === 0 ? 1 : diff > 0 ? 1 : -1;
    slideTriggerRef.current = 1.0;
  }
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

    const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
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
    const darkBgColor = new THREE.Color(0x040c18);
    const lightBgColor = new THREE.Color(0xf1f6fd);
    const currentBg = (themeRef.current === 'dark' ? darkBgColor : lightBgColor).clone();
    scene.background = currentBg;
    scene.fog = new THREE.FogExp2(currentBg.getHex(), 0.022);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(41, width / height, 0.1, 140);
    camera.position.set(0.45, 0.3, 13.0);

    const hemiLight = new THREE.HemisphereLight(0x3b82f6, 0x050b14, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.55);
    keyLight.position.set(5, 7, 7);
    scene.add(keyLight);

    const coolBlueRimLight = new THREE.DirectionalLight(0x38bdf8, 2.85);
    coolBlueRimLight.position.set(-7, 4.5, -5);
    scene.add(coolBlueRimLight);

    const lowerFillLight = new THREE.DirectionalLight(0x1d4ed8, 1.35);
    lowerFillLight.position.set(-4, -6, 5);
    scene.add(lowerFillLight);

    const warmCoreLightA = new THREE.PointLight(0xff8c1a, 4.6, 19, 1.35);
    warmCoreLightA.position.set(-2.0, 0.3, 2.5);
    scene.add(warmCoreLightA);

    const warmCoreLightB = new THREE.PointLight(0xff9e2c, 4.0, 18, 1.35);
    warmCoreLightB.position.set(2.4, -0.3, 2.3);
    scene.add(warmCoreLightB);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // =========================================================================
    // 1. COSMIC NEBULA DEPTH CLOUDS
    // =========================================================================
    const nebulaCyanTex = createGlowTexture(
      'rgba(56, 189, 248, 0.26)',
      'rgba(14, 116, 144, 0.08)'
    );
    const nebulaAmberTex = createGlowTexture(
      'rgba(255, 176, 46, 0.2)',
      'rgba(217, 119, 6, 0.06)'
    );
    const nebulaVioletTex = createGlowTexture(
      'rgba(139, 92, 246, 0.2)',
      'rgba(79, 70, 229, 0.06)'
    );
    textures.push(nebulaCyanTex, nebulaAmberTex, nebulaVioletTex);

    const nebulaSprites: Array<{
      sprite: THREE.Sprite;
      mat: THREE.SpriteMaterial;
      basePos: THREE.Vector3;
      phase: number;
      darkOpacity: number;
      lightOpacity: number;
    }> = [];

    const nebulaSpecs = [
      { tex: nebulaCyanTex, pos: [-9.5, 4.2, -16], scale: 18, phase: 0.4, darkOp: 0.46, lightOp: 0.12 },
      { tex: nebulaAmberTex, pos: [8.8, -3.5, -18], scale: 17, phase: 2.1, darkOp: 0.4, lightOp: 0.1 },
      { tex: nebulaVioletTex, pos: [0.5, 5.5, -20], scale: 21, phase: 4.0, darkOp: 0.35, lightOp: 0.08 },
      { tex: nebulaCyanTex, pos: [-6.0, -5.2, -15], scale: 15, phase: 5.2, darkOp: 0.34, lightOp: 0.1 },
    ];

    for (const spec of nebulaSpecs) {
      const mat = new THREE.SpriteMaterial({
        map: spec.tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: themeRef.current === 'dark' ? spec.darkOp : spec.lightOp,
      });
      materials.push(mat);
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      sprite.scale.set(spec.scale, spec.scale, 1);
      scene.add(sprite);
      nebulaSprites.push({
        sprite,
        mat,
        basePos: sprite.position.clone(),
        phase: spec.phase,
        darkOpacity: spec.darkOp,
        lightOpacity: spec.lightOp,
      });
    }

    // =========================================================================
    // 2. ANIMATED TWINKLING NEURON STARFIELD (Custom GLSL Shader Points)
    // =========================================================================
    const starCount = 360;
    const starPositions = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    const starPhases = new Float32Array(starCount);
    const starSpeeds = new Float32Array(starCount);
    const starColorMix = new Float32Array(starCount);
    const starIsHero = new Float32Array(starCount);

    for (let i = 0; i < starCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radiusX = 4.0 + Math.random() * 25.0;
      const radiusY = 2.0 + Math.random() * 14.0;
      starPositions[i * 3] = Math.cos(angle) * radiusX * (Math.random() > 0.35 ? 1 : 0.45);
      starPositions[i * 3 + 1] = Math.sin(angle) * radiusY * (Math.random() > 0.35 ? 1 : 0.55);
      starPositions[i * 3 + 2] = -3.0 - Math.random() * 22.0;

      const isHero = i % 8 === 0 ? 1.0 : 0.0;
      starIsHero[i] = isHero;
      starSizes[i] = isHero ? 17.0 + Math.random() * 15.0 : 4.5 + Math.random() * 8.5;
      starPhases[i] = Math.random() * Math.PI * 2;
      starSpeeds[i] = 0.5 + Math.random() * 2.0;
      starColorMix[i] = Math.random();
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute('aSpeed', new THREE.BufferAttribute(starSpeeds, 1));
    starGeo.setAttribute('aColorMix', new THREE.BufferAttribute(starColorMix, 1));
    starGeo.setAttribute('aIsHero', new THREE.BufferAttribute(starIsHero, 1));
    geometries.push(starGeo);

    const starShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uIsDark: { value: themeRef.current === 'dark' ? 1.0 : 0.0 },
        uSurge: { value: 0.0 },
        uSwipeWarp: { value: 0.0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        attribute float aSpeed;
        attribute float aColorMix;
        attribute float aIsHero;

        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uSurge;
        uniform float uSwipeWarp;
        uniform vec2 uPointer;

        varying float vTwinkle;
        varying float vColorMix;
        varying float vIsHero;

        void main() {
          vec3 pos = position;

          float driftT = uTime * 0.24 * aSpeed + aPhase;
          pos.x += sin(driftT) * 0.42 + cos(uTime * 0.12 + aPhase) * 0.2;
          pos.y += cos(driftT * 0.85) * 0.34 + sin(uTime * 0.14 + aPhase) * 0.16;
          pos.z += sin(driftT * 0.5) * 0.28;

          float depthFactor = clamp((-pos.z) / 24.0, 0.15, 1.0);
          pos.x -= (uPointer.x * 1.45 + uSwipeWarp * 2.4) * depthFactor;
          pos.y -= uPointer.y * depthFactor * 0.95;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          float twinkle = 0.55 + 0.45 * sin(uTime * (1.8 + aSpeed * 1.4) + aPhase * 3.1);
          float surgeBoost = 1.0 + uSurge * (0.52 + 0.42 * aIsHero);

          vTwinkle = twinkle * surgeBoost;
          vColorMix = aColorMix;
          vIsHero = aIsHero;

          float perspectiveSize = aSize * uPixelRatio * (18.0 / max(2.0, -mvPosition.z));
          gl_PointSize = clamp(perspectiveSize * (0.8 + 0.44 * twinkle) * surgeBoost, 1.5, 68.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uIsDark;

        varying float vTwinkle;
        varying float vColorMix;
        varying float vIsHero;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float dist = length(uv);
          if (dist > 0.5) discard;

          float core = exp(-dist * 10.5);
          float halo = exp(-dist * 4.2) * 0.58;

          float crossFlare = 0.0;
          if (vIsHero > 0.5) {
            float spikeH = exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 5.0);
            float spikeV = exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 5.0);
            vec2 ruv = vec2(uv.x * 0.7071 - uv.y * 0.7071, uv.x * 0.7071 + uv.y * 0.7071);
            float diag = (exp(-abs(ruv.y) * 34.0) * exp(-abs(ruv.x) * 8.5) +
                          exp(-abs(ruv.x) * 34.0) * exp(-abs(ruv.y) * 8.5)) * 0.48;
            crossFlare = (spikeH + spikeV + diag) * 0.9;
          }

          float alpha = clamp((core + halo + crossFlare) * vTwinkle, 0.0, 1.0);

          vec3 darkCyan = vec3(0.22, 0.76, 0.99);
          vec3 darkGold = vec3(1.0, 0.69, 0.18);
          vec3 darkViolet = vec3(0.65, 0.55, 0.98);
          vec3 darkCol = vColorMix < 0.48
            ? mix(darkCyan, darkViolet, vColorMix / 0.48)
            : mix(darkViolet, darkGold, (vColorMix - 0.48) / 0.52);
          darkCol = mix(darkCol, vec3(1.0, 0.98, 0.94), core * 0.78);

          vec3 lightNavy = vec3(0.08, 0.24, 0.58);
          vec3 lightCyan = vec3(0.01, 0.52, 0.78);
          vec3 lightGold = vec3(0.85, 0.47, 0.03);
          vec3 lightCol = vColorMix < 0.55
            ? mix(lightNavy, lightCyan, vColorMix / 0.55)
            : mix(lightCyan, lightGold, (vColorMix - 0.55) / 0.45);

          vec3 finalCol = mix(lightCol, darkCol, uIsDark);
          float finalAlpha = alpha * mix(0.65, 0.98, uIsDark);

          gl_FragColor = vec4(finalCol, finalAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    materials.push(starShaderMat);

    const starPoints = new THREE.Points(starGeo, starShaderMat);
    starPoints.frustumCulled = false;
    scene.add(starPoints);

    // =========================================================================
    // 3. LIVING 3D NEURAL CONSTELLATION WEB
    // =========================================================================
    const neuronGroup = new THREE.Group();
    scene.add(neuronGroup);

    const neuronCount = 56;
    const neuronNodes: NeuronNode[] = [];
    for (let i = 0; i < neuronCount; i++) {
      const band = i % 3;
      const x = (Math.random() - 0.5) * 33;
      const y = (Math.random() - 0.5) * 16.5;
      const z = band === 0 ? -4.5 - Math.random() * 5.0 : -8.5 - Math.random() * 10.5;
      const basePos = new THREE.Vector3(x, y, z);

      neuronNodes.push({
        basePos,
        pos: basePos.clone(),
        amp: new THREE.Vector3(
          0.25 + Math.random() * 0.55,
          0.22 + Math.random() * 0.48,
          0.18 + Math.random() * 0.45
        ),
        freq: new THREE.Vector3(
          0.25 + Math.random() * 0.35,
          0.22 + Math.random() * 0.35,
          0.2 + Math.random() * 0.3
        ),
        phase: Math.random() * Math.PI * 2,
        baseScale: 0.055 + Math.random() * 0.075,
        colorMix: Math.random(),
      });
    }

    const edges: SynapseEdge[] = [];
    const degrees = new Array(neuronCount).fill(0);
    for (let i = 0; i < neuronCount; i++) {
      for (let j = i + 1; j < neuronCount; j++) {
        if (degrees[i] >= 4 || degrees[j] >= 4) continue;
        const d = neuronNodes[i].basePos.distanceTo(neuronNodes[j].basePos);
        if (d < 7.4 && d > 1.8) {
          edges.push({
            a: i,
            b: j,
            speed: 0.35 + Math.random() * 0.65,
            offset: Math.random(),
          });
          degrees[i]++;
          degrees[j]++;
        }
      }
    }

    const neuronOrbGeo = new THREE.IcosahedronGeometry(1, 1);
    geometries.push(neuronOrbGeo);
    const neuronOrbMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(neuronOrbMat);

    const neuronOrbInstanced = new THREE.InstancedMesh(neuronOrbGeo, neuronOrbMat, neuronCount);
    neuronOrbInstanced.frustumCulled = false;
    neuronGroup.add(neuronOrbInstanced);

    const neuronHaloPositions = new Float32Array(neuronCount * 3);
    const neuronHaloPhase = new Float32Array(neuronCount);
    const neuronHaloColorMix = new Float32Array(neuronCount);
    for (let i = 0; i < neuronCount; i++) {
      neuronHaloPhase[i] = neuronNodes[i].phase;
      neuronHaloColorMix[i] = neuronNodes[i].colorMix;
    }
    const neuronHaloGeo = new THREE.BufferGeometry();
    const neuronHaloPosAttr = new THREE.BufferAttribute(neuronHaloPositions, 3);
    neuronHaloGeo.setAttribute('position', neuronHaloPosAttr);
    neuronHaloGeo.setAttribute('aPhase', new THREE.BufferAttribute(neuronHaloPhase, 1));
    neuronHaloGeo.setAttribute('aColorMix', new THREE.BufferAttribute(neuronHaloColorMix, 1));
    geometries.push(neuronHaloGeo);

    const neuronHaloMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uIsDark: { value: themeRef.current === 'dark' ? 1.0 : 0.0 },
        uSurge: { value: 0.0 },
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aColorMix;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uSurge;
        varying float vPulse;
        varying float vColorMix;

        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float pulse = 0.72 + 0.28 * sin(uTime * 2.4 + aPhase);
          vPulse = pulse + uSurge * 0.65;
          vColorMix = aColorMix;
          gl_PointSize = clamp(34.0 * uPixelRatio * (14.0 / max(2.5, -mvPosition.z)) * (0.85 + 0.25 * pulse + uSurge * 0.48), 8.0, 96.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uIsDark;
        varying float vPulse;
        varying float vColorMix;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;

          float glow = exp(-d * 5.8) * 0.74;
          float flare = (exp(-abs(uv.x) * 20.0) * exp(-abs(uv.y) * 5.0) +
                         exp(-abs(uv.y) * 20.0) * exp(-abs(uv.x) * 5.0)) * 0.58;

          vec3 darkCyan = vec3(0.22, 0.78, 1.0);
          vec3 darkAmber = vec3(1.0, 0.70, 0.20);
          vec3 darkViolet = vec3(0.62, 0.54, 0.99);
          vec3 dCol = vColorMix < 0.5 ? mix(darkCyan, darkViolet, vColorMix * 2.0) : mix(darkViolet, darkAmber, (vColorMix - 0.5) * 2.0);

          vec3 lCol = vColorMix < 0.6 ? vec3(0.08, 0.30, 0.72) : vec3(0.85, 0.46, 0.05);
          vec3 col = mix(lCol, dCol, uIsDark);

          float alpha = clamp((glow + flare) * vPulse, 0.0, 1.0) * mix(0.45, 0.88, uIsDark);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    materials.push(neuronHaloMat);

    const neuronHaloPoints = new THREE.Points(neuronHaloGeo, neuronHaloMat);
    neuronHaloPoints.frustumCulled = false;
    neuronGroup.add(neuronHaloPoints);

    const edgeVertexCount = edges.length * 2;
    const edgePositions = new Float32Array(edgeVertexCount * 3);
    const edgeProgress = new Float32Array(edgeVertexCount);
    const edgeSeeds = new Float32Array(edgeVertexCount);
    for (let i = 0; i < edges.length; i++) {
      edgeProgress[i * 2] = 0.0;
      edgeProgress[i * 2 + 1] = 1.0;
      edgeSeeds[i * 2] = edges[i].offset * 10.0 + edges[i].speed;
      edgeSeeds[i * 2 + 1] = edges[i].offset * 10.0 + edges[i].speed;
    }

    const synapseGeo = new THREE.BufferGeometry();
    const synapsePosAttr = new THREE.BufferAttribute(edgePositions, 3);
    synapseGeo.setAttribute('position', synapsePosAttr);
    synapseGeo.setAttribute('aProgress', new THREE.BufferAttribute(edgeProgress, 1));
    synapseGeo.setAttribute('aSeed', new THREE.BufferAttribute(edgeSeeds, 1));
    geometries.push(synapseGeo);

    const synapseLineMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIsDark: { value: themeRef.current === 'dark' ? 1.0 : 0.0 },
        uSurge: { value: 0.0 },
      },
      vertexShader: `
        attribute float aProgress;
        attribute float aSeed;
        varying float vProgress;
        varying float vSeed;
        varying float vDepth;

        void main() {
          vProgress = aProgress;
          vSeed = aSeed;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vDepth = clamp((-mvPosition.z) / 28.0, 0.1, 1.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIsDark;
        uniform float uSurge;

        varying float vProgress;
        varying float vSeed;
        varying float vDepth;

        void main() {
          float speed = 0.42 + fract(vSeed) * 0.45 + uSurge * 0.85;
          float wavePos = fract(uTime * speed + vSeed * 0.37);
          float distToWave = abs(vProgress - wavePos);
          float pulse = exp(-distToWave * 14.0);

          float echoPos = fract(1.0 - uTime * (speed * 0.65) + vSeed * 0.71);
          float echo = exp(-abs(vProgress - echoPos) * 18.0) * 0.45;

          vec3 baseDark = vec3(0.11, 0.46, 0.76);
          vec3 pulseDark = mix(vec3(0.22, 0.85, 1.0), vec3(1.0, 0.72, 0.22), step(0.55, fract(vSeed * 1.7)));
          vec3 baseLight = vec3(0.12, 0.28, 0.62);
          vec3 pulseLight = vec3(0.88, 0.49, 0.05);

          vec3 baseCol = mix(baseLight, baseDark, uIsDark);
          vec3 pulseCol = mix(pulseLight, pulseDark, uIsDark);

          float energy = clamp(pulse + echo + uSurge * 0.45, 0.0, 1.5);
          vec3 col = mix(baseCol, pulseCol, clamp(energy, 0.0, 1.0));

          float baseAlpha = mix(0.12, 0.16, uIsDark);
          float alpha = (baseAlpha + energy * mix(0.35, 0.64, uIsDark)) * (1.1 - vDepth * 0.45);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    materials.push(synapseLineMat);

    const synapseLines = new THREE.LineSegments(synapseGeo, synapseLineMat);
    synapseLines.frustumCulled = false;
    neuronGroup.add(synapseLines);

    const packetCount = Math.min(edges.length, 46);
    const packetGeo = new THREE.SphereGeometry(0.05, 10, 10);
    geometries.push(packetGeo);
    const packetMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(packetMat);

    const packetInstanced = new THREE.InstancedMesh(packetGeo, packetMat, Math.max(1, packetCount));
    packetInstanced.frustumCulled = false;
    neuronGroup.add(packetInstanced);

    // =========================================================================
    // 4. SHOOTING NEURAL STARS / COMET STREAKS
    // =========================================================================
    const streakGeo = new THREE.PlaneGeometry(2.8, 0.048);
    geometries.push(streakGeo);
    const streakMat = new THREE.ShaderMaterial({
      uniforms: {
        uIsDark: { value: themeRef.current === 'dark' ? 1.0 : 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uIsDark;
        varying vec2 vUv;
        void main() {
          float along = smoothstep(0.0, 0.85, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
          float across = exp(-abs(vUv.y - 0.5) * 9.5);
          float head = smoothstep(0.75, 0.96, vUv.x);
          vec3 col = mix(
            mix(vec3(0.22, 0.78, 1.0), vec3(1.0, 0.82, 0.4), head),
            mix(vec3(0.12, 0.35, 0.78), vec3(0.9, 0.52, 0.08), head),
            1.0 - uIsDark
          );
          float alpha = along * across * mix(0.55, 0.95, uIsDark);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    materials.push(streakMat);

    // Expanding Dual Holographic Shockwave Halo Rings (erupt from DNA center on slide/swipe)
    const shockRingGeo = new THREE.RingGeometry(0.74, 1.0, 72, 1);
    geometries.push(shockRingGeo);
    const shockRingMat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 1.0 },
        uIsDark: { value: themeRef.current === 'dark' ? 1.0 : 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform float uIsDark;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - vec2(0.5);
          float r = length(p) * 2.0;
          float band = smoothstep(0.72, 0.89, r) * (1.0 - smoothstep(0.91, 1.0, r));
          float fade = pow(1.0 - clamp(uProgress, 0.0, 1.0), 1.75);
          vec3 dCol = mix(vec3(0.22, 0.84, 1.0), vec3(1.0, 0.74, 0.24), smoothstep(0.74, 0.96, r));
          vec3 lCol = mix(vec3(0.10, 0.34, 0.78), vec3(0.85, 0.48, 0.05), smoothstep(0.74, 0.96, r));
          vec3 col = mix(lCol, dCol, uIsDark);
          gl_FragColor = vec4(col, band * fade * mix(0.55, 0.90, uIsDark));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const shockRingInnerMat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 1.0 },
        uIsDark: { value: themeRef.current === 'dark' ? 1.0 : 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform float uIsDark;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - vec2(0.5);
          float r = length(p) * 2.0;
          float band = smoothstep(0.76, 0.91, r) * (1.0 - smoothstep(0.93, 1.0, r));
          float fade = pow(1.0 - clamp(uProgress, 0.0, 1.0), 2.1);
          vec3 dCol = mix(vec3(1.0, 0.74, 0.22), vec3(0.64, 0.56, 1.0), smoothstep(0.76, 0.96, r));
          vec3 lCol = mix(vec3(0.86, 0.48, 0.05), vec3(0.14, 0.36, 0.78), smoothstep(0.76, 0.96, r));
          vec3 col = mix(lCol, dCol, uIsDark);
          gl_FragColor = vec4(col, band * fade * mix(0.45, 0.78, uIsDark));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    materials.push(shockRingMat, shockRingInnerMat);
    const shockRingMesh = new THREE.Mesh(shockRingGeo, shockRingMat);
    shockRingMesh.visible = false;
    scene.add(shockRingMesh);
    const shockRingInnerMesh = new THREE.Mesh(shockRingGeo, shockRingInnerMat);
    shockRingInnerMesh.visible = false;
    scene.add(shockRingInnerMesh);

    const shootingStars: ShootingStar[] = [];
    for (let i = 0; i < 3; i++) {
      const mesh = new THREE.Mesh(streakGeo, streakMat);
      mesh.visible = false;
      scene.add(mesh);
      shootingStars.push({
        mesh,
        startPos: new THREE.Vector3(-12, 5, -11),
        dir: new THREE.Vector3(1, -0.35, 0).normalize(),
        speed: 14 + i * 3,
        cooldown: 1.5 + i * 3.2,
        progress: 0,
        active: false,
      });
    }

    // =========================================================================
    // 5. SCULPTED LUXURY DNA DOUBLE HELIX + FILIGREE RAILS + CRYSTALLINE CORES
    // =========================================================================
    const darkStrandColor = new THREE.Color(0x070e1c);
    const lightStrandColor = new THREE.Color(0x0f294d);
    const strandMat = new THREE.MeshPhysicalMaterial({
      color: themeRef.current === 'dark' ? darkStrandColor : lightStrandColor,
      metalness: 0.74,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 1.0,
      envMapIntensity: 1.45,
    });
    materials.push(strandMat);

    const darkCollarColor = new THREE.Color(0x162640);
    const lightCollarColor = new THREE.Color(0x3b659e);
    const collarMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === 'dark' ? darkCollarColor : lightCollarColor,
      metalness: 0.92,
      roughness: 0.16,
      envMapIntensity: 1.4,
    });
    materials.push(collarMat);

    const amberCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffd670,
      emissive: 0xff7b00,
      emissiveIntensity: 3.3,
      roughness: 0.14,
      metalness: 0.12,
    });
    const amberSleeveMat = new THREE.MeshPhysicalMaterial({
      color: 0xffb347,
      emissive: 0xd96000,
      emissiveIntensity: 1.4,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
    });
    const electricBlueMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 2.0,
      roughness: 0.1,
      metalness: 0.18,
      clearcoat: 1.0,
    });
    const crystalCoreMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff3d1,
      emissive: 0xffa62b,
      emissiveIntensity: 2.6,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
    });
    const railAmberMat = new THREE.MeshStandardMaterial({
      color: 0xffc864,
      emissive: 0xff8800,
      emissiveIntensity: 2.0,
      roughness: 0.15,
      metalness: 0.4,
    });
    const railBlueMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.9,
      roughness: 0.15,
      metalness: 0.4,
    });
    materials.push(
      amberCoreMat,
      amberSleeveMat,
      electricBlueMat,
      crystalCoreMat,
      railAmberMat,
      railBlueMat
    );

    const amberGlowTex = createGlowTexture(
      'rgba(255, 224, 150, 0.94)',
      'rgba(255, 132, 0, 0.44)'
    );
    const blueGlowTex = createGlowTexture(
      'rgba(186, 230, 253, 0.88)',
      'rgba(14, 165, 233, 0.36)'
    );
    textures.push(amberGlowTex, blueGlowTex);

    const dnaAssembly = new THREE.Group();
    const dnaSpinner = new THREE.Group();
    dnaAssembly.add(dnaSpinner);
    scene.add(dnaAssembly);

    const spanLength = 28;
    const strandRadius = 1.55;
    const twistRate = 0.62;
    const sampleCount = 104;

    const getHelixPoint = (
      x: number,
      phaseOffset: number,
      target: THREE.Vector3,
      radiusOverride = strandRadius
    ) => {
      const waveY = Math.sin(x * 0.24) * 0.42;
      const angle = x * twistRate + phaseOffset;
      const y = waveY + Math.cos(angle) * radiusOverride;
      const z = Math.sin(angle) * radiusOverride;
      return target.set(x, y, z);
    };

    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    const railPtsA: THREE.Vector3[] = [];
    const railPtsB: THREE.Vector3[] = [];
    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      const x = (t - 0.5) * spanLength;
      ptsA.push(getHelixPoint(x, 0, new THREE.Vector3()));
      ptsB.push(getHelixPoint(x, Math.PI, new THREE.Vector3()));
      // Outer luminescent filigree rails hugging each obsidian tube crest
      railPtsA.push(getHelixPoint(x, 0.11, new THREE.Vector3(), strandRadius + 0.215));
      railPtsB.push(getHelixPoint(x, Math.PI + 0.11, new THREE.Vector3(), strandRadius + 0.215));
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);
    const railCurveA = new THREE.CatmullRomCurve3(railPtsA);
    const railCurveB = new THREE.CatmullRomCurve3(railPtsB);

    const tubeGeoA = new THREE.TubeGeometry(curveA, 176, 0.21, 18, false);
    const tubeGeoB = new THREE.TubeGeometry(curveB, 176, 0.21, 18, false);
    const railTubeGeoA = new THREE.TubeGeometry(railCurveA, 176, 0.028, 8, false);
    const railTubeGeoB = new THREE.TubeGeometry(railCurveB, 176, 0.028, 8, false);
    geometries.push(tubeGeoA, tubeGeoB, railTubeGeoA, railTubeGeoB);

    dnaSpinner.add(new THREE.Mesh(tubeGeoA, strandMat));
    dnaSpinner.add(new THREE.Mesh(tubeGeoB, strandMat));
    dnaSpinner.add(new THREE.Mesh(railTubeGeoA, railAmberMat));
    dnaSpinner.add(new THREE.Mesh(railTubeGeoB, railBlueMat));

    const backboneSleeveGeo = new THREE.CylinderGeometry(0.275, 0.275, 0.36, 20);
    const sleeveRimGeo = new THREE.TorusGeometry(0.275, 0.025, 10, 24);
    const armOuterGeo = new THREE.CylinderGeometry(0.115, 0.145, 0.64, 16);
    const armInnerGlowGeo = new THREE.CylinderGeometry(0.138, 0.105, 0.44, 16);
    const ringCollarGeo = new THREE.TorusGeometry(0.175, 0.044, 12, 24);
    const outerAccentCollarGeo = new THREE.TorusGeometry(0.215, 0.022, 10, 24);
    const coreDiscGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.075, 20);
    const crystalCoreGeo = new THREE.OctahedronGeometry(0.11, 1);
    const gyroRingGeo = new THREE.TorusGeometry(0.32, 0.016, 10, 28);
    geometries.push(
      backboneSleeveGeo,
      sleeveRimGeo,
      armOuterGeo,
      armInnerGlowGeo,
      ringCollarGeo,
      outerAccentCollarGeo,
      coreDiscGeo,
      crystalCoreGeo,
      gyroRingGeo
    );

    const rungRigs: RungRig[] = [];
    const rungSpriteMats: THREE.SpriteMaterial[] = [];
    const rungCount = 21;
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

      const sleeveRimA = new THREE.Mesh(sleeveRimGeo, hasBlueStem ? electricBlueMat : amberSleeveMat);
      sleeveRimA.rotation.x = Math.PI / 2;
      sleeveA.add(sleeveRimA);

      const tanB = curveB
        .getTangentAt(THREE.MathUtils.clamp(tNorm, 0.01, 0.99), tangentVec)
        .normalize();
      const sleeveB = new THREE.Mesh(backboneSleeveGeo, collarMat);
      sleeveB.position.copy(tmpB);
      sleeveB.quaternion.setFromUnitVectors(upAxis, tanB);
      dnaSpinner.add(sleeveB);

      const sleeveRimB = new THREE.Mesh(sleeveRimGeo, hasBlueStem ? electricBlueMat : amberSleeveMat);
      sleeveRimB.rotation.x = Math.PI / 2;
      sleeveB.add(sleeveRimB);

      const rungGroup = new THREE.Group();
      rungGroup.position.copy(tmpMid);
      rungGroup.quaternion.setFromUnitVectors(upAxis, tmpDir);

      const halfDist = dist * 0.5;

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
      discA.position.y = -0.15;
      rungGroup.add(discA);

      const ringA = new THREE.Mesh(ringCollarGeo, amberCoreMat);
      ringA.rotation.x = Math.PI / 2;
      ringA.position.y = -0.15;
      rungGroup.add(ringA);

      const collarA = new THREE.Mesh(
        outerAccentCollarGeo,
        hasBlueStem ? electricBlueMat : collarMat
      );
      collarA.rotation.x = Math.PI / 2;
      collarA.position.y = -0.25;
      rungGroup.add(collarA);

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
      discB.position.y = 0.15;
      rungGroup.add(discB);

      const ringB = new THREE.Mesh(ringCollarGeo, amberCoreMat);
      ringB.rotation.x = Math.PI / 2;
      ringB.position.y = 0.15;
      rungGroup.add(ringB);

      const collarB = new THREE.Mesh(
        outerAccentCollarGeo,
        hasBlueStem ? electricBlueMat : collarMat
      );
      collarB.rotation.x = Math.PI / 2;
      collarB.position.y = 0.25;
      rungGroup.add(collarB);

      // Glowing crystalline core suspended inside the split gap
      const crystalCore = new THREE.Mesh(
        crystalCoreGeo,
        hasBlueStem ? electricBlueMat : crystalCoreMat
      );
      rungGroup.add(crystalCore);

      // Precision orbital gyro-ring on every 3rd coupler for jewelry-grade luxury detail
      let gyroRing: THREE.Mesh | null = null;
      if (i % 3 === 0) {
        gyroRing = new THREE.Mesh(
          gyroRingGeo,
          hasBlueStem ? electricBlueMat : amberSleeveMat
        );
        gyroRing.rotation.x = Math.PI / 3;
        rungGroup.add(gyroRing);
      }

      const rungSpriteMat = new THREE.SpriteMaterial({
        map: hasBlueStem ? blueGlowTex : amberGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: themeRef.current === 'dark' ? (hasBlueStem ? 0.55 : 0.72) : 0.22,
      });
      materials.push(rungSpriteMat);
      rungSpriteMats.push(rungSpriteMat);

      const centerGlow = new THREE.Sprite(rungSpriteMat);
      centerGlow.scale.set(1.18, 1.18, 1.18);
      rungGroup.add(centerGlow);

      dnaSpinner.add(rungGroup);
      rungRigs.push({
        armOuterA,
        armOuterB,
        armGlowA,
        armGlowB,
        discA,
        discB,
        ringA,
        ringB,
        collarA,
        collarB,
        crystalCore,
        gyroRing,
        centerGlow,
        halfDist,
        baseScale: 1.18,
        phase: i * 0.48,
        normIndex: i / (rungCount - 1),
        hasBlueStem,
      });
    }

    // Pre-bake fast curve lookup tables for buttery zero-search spark animation
    const curveLutA = buildCurveLut(curveA);
    const curveLutB = buildCurveLut(curveB);

    // Flowing Strand Data Sparks spiraling around Curve A & Curve B
    const strandSparkCount = 56;
    const strandSparkGeo = new THREE.SphereGeometry(0.052, 10, 10);
    geometries.push(strandSparkGeo);
    const strandSparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(strandSparkMat);

    const strandSparkInstanced = new THREE.InstancedMesh(
      strandSparkGeo,
      strandSparkMat,
      strandSparkCount
    );
    strandSparkInstanced.frustumCulled = false;
    dnaSpinner.add(strandSparkInstanced);

    // =========================================================================
    // 6. POINTER PARALLAX & CHOREOGRAPHED SPRING SWIPE ANIMATION STATE
    // =========================================================================
    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerCurrent = new THREE.Vector2(0, 0);

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
      pointerTarget.set(
        THREE.MathUtils.clamp(nx, -1, 1),
        THREE.MathUtils.clamp(ny, -1, 1)
      );
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const camPosCurrent = camera.position.clone();
    const camPosTarget = new THREE.Vector3();
    const lookCurrent = new THREE.Vector3(0.35, -0.05, 0);
    const lookTarget = new THREE.Vector3();

    let helixRotX = 0.16;
    let helixRotY = 0.08;
    let helixRotZ = 0.08;
    let spinAccum = 0;
    let twistPos = 0.15;
    let twistVel = 0;
    let lastSwipeImpulse = 0;
    let spinVelocity = 0;
    let surgeEnergy = 0;
    let shockwaveProgress = 2.0; // >1 means idle
    let shockwaveDir: 1 | -1 = 1;
    let shockRingProgress = 1.1; // >=1 means idle
    let shockRingInnerProgress = 1.1;
    let explodeBeat = 0;
    let camKickZ = 0;
    let fovKick = 0;
    let swipeWarp = 0;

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

    // Pre-warm all GPU shaders once after scene setup to avoid first-frame stutter
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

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
    let lastBlendIsDark: boolean | null = null;
    let lastColorIsDark: boolean | null = null;

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        clock.getDelta(); // reset large elapsed gap when returning to tab
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const blendManagedMaterials: THREE.Material[] = [
      starShaderMat,
      neuronOrbMat,
      neuronHaloMat,
      synapseLineMat,
      packetMat,
      streakMat,
      shockRingMat,
      shockRingInnerMat,
      strandSparkMat,
      ...rungSpriteMats,
      ...nebulaSprites.map((n) => n.mat),
    ];

    const triggerSwipeCascade = (dir: 1 | -1, strength: number) => {
      surgeEnergy = Math.min(1.0, surgeEnergy + 0.95 * strength);
      shockwaveDir = dir;
      shockwaveProgress = dir > 0 ? 0.0 : 1.0;
      shockRingProgress = 0.0;
      shockRingInnerProgress = -0.14; // slightly staggered golden harmonic ring
      explodeBeat = Math.min(1.0, 0.88 * strength);
      camKickZ = 1.15 * strength;
      fovKick = 3.4 * strength;
      swipeWarp = dir * 1.45 * strength;
      twistVel += dir * 2.2 * strength;

      // Wake up to 2 shooting stars immediately on slide/swipe
      let woken = 0;
      for (let i = 0; i < shootingStars.length && woken < 2; i++) {
        if (!shootingStars[i].active) {
          shootingStars[i].cooldown = woken * 0.08;
          woken++;
        }
      }
    };

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.04);
      const elapsed = clock.getElapsedTime();
      const isDark = themeRef.current === 'dark';
      const themeColorsDirty = lastColorIsDark !== isDark;

      if (lastBlendIsDark !== isDark) {
        const nextBlending = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
        for (let i = 0; i < blendManagedMaterials.length; i++) {
          blendManagedMaterials[i].blending = nextBlending;
          blendManagedMaterials[i].needsUpdate = true;
        }
        lastBlendIsDark = isDark;
      }

      if (slideTriggerRef.current > 0.01) {
        triggerSwipeCascade(swipeDirectionRef.current, 1.0);
        slideTriggerRef.current = 0;
      }
      if (Math.abs(swipeDeltaRef.current) > 0.001) {
        const dir: 1 | -1 = swipeDeltaRef.current >= 0 ? 1 : -1;
        spinVelocity += swipeDeltaRef.current * 3.1;
        lastSwipeImpulse = swipeDeltaRef.current;
        triggerSwipeCascade(dir, Math.min(1.0, Math.abs(swipeDeltaRef.current) * 0.85));
        swipeDeltaRef.current = 0;
      }

      surgeEnergy = THREE.MathUtils.damp(surgeEnergy, 0, 2.5, delta);
      spinVelocity = THREE.MathUtils.damp(spinVelocity, 0, 4.8, delta);
      lastSwipeImpulse = THREE.MathUtils.damp(lastSwipeImpulse, 0, 5.2, delta);
      camKickZ = THREE.MathUtils.damp(camKickZ, 0, 4.2, delta);
      fovKick = THREE.MathUtils.damp(fovKick, 0, 4.2, delta);
      swipeWarp = THREE.MathUtils.damp(swipeWarp, 0, 4.4, delta);
      explodeBeat = THREE.MathUtils.damp(explodeBeat, 0, 4.8, delta);

      // Advance dual expanding holographic shockwave halo rings
      if (shockRingProgress < 1.0) {
        shockRingProgress = Math.min(1.0, shockRingProgress + delta * 1.15);
        shockRingMesh.visible = true;
        const ringRadiusScale = 0.65 + shockRingProgress * 14.0;
        shockRingMesh.scale.setScalar(ringRadiusScale);
        shockRingMesh.lookAt(camera.position);
        shockRingMat.uniforms.uProgress.value = shockRingProgress;
        shockRingMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
      } else {
        shockRingMesh.visible = false;
      }

      if (shockRingInnerProgress < 1.0) {
        shockRingInnerProgress = Math.min(1.0, shockRingInnerProgress + delta * 1.25);
        if (shockRingInnerProgress > 0) {
          shockRingInnerMesh.visible = true;
          const innerScale = 0.5 + shockRingInnerProgress * 10.5;
          shockRingInnerMesh.scale.setScalar(innerScale);
          shockRingInnerMesh.lookAt(camera.position);
          shockRingInnerMat.uniforms.uProgress.value = shockRingInnerProgress;
          shockRingInnerMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
        }
      } else {
        shockRingInnerMesh.visible = false;
      }

      // Advance directional DNA shockwave
      if (shockwaveProgress >= -0.25 && shockwaveProgress <= 1.25) {
        shockwaveProgress += shockwaveDir * delta * 1.55;
      }

      pointerCurrent.x = THREE.MathUtils.damp(pointerCurrent.x, pointerTarget.x, 4.2, delta);
      pointerCurrent.y = THREE.MathUtils.damp(pointerCurrent.y, pointerTarget.y, 4.2, delta);

      // Theme & atmosphere smooth interpolation
      const targetBg = isDark ? darkBgColor : lightBgColor;
      currentBg.lerp(targetBg, 1 - Math.exp(-6 * delta));
      scene.background = currentBg;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(currentBg);
        scene.fog.density = isDark ? 0.022 : 0.015;
      }

      strandMat.color.lerp(isDark ? darkStrandColor : lightStrandColor, 1 - Math.exp(-6 * delta));
      collarMat.color.lerp(isDark ? darkCollarColor : lightCollarColor, 1 - Math.exp(-6 * delta));
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isDark ? 0.72 : 1.55, 6, delta);
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, isDark ? 1.55 : 2.25, 6, delta);

      amberCoreMat.emissiveIntensity =
        (isDark ? 3.3 : 1.95) + Math.sin(elapsed * 2.4) * 0.25 + surgeEnergy * 1.8;
      electricBlueMat.emissiveIntensity =
        (isDark ? 2.0 : 1.45) + Math.cos(elapsed * 2.1) * 0.22 + surgeEnergy * 1.1;
      crystalCoreMat.emissiveIntensity =
        (isDark ? 2.6 : 1.5) + Math.sin(elapsed * 3.1) * 0.35 + surgeEnergy * 1.9;
      railAmberMat.emissiveIntensity = (isDark ? 2.0 : 1.1) + surgeEnergy * 1.2;
      railBlueMat.emissiveIntensity = (isDark ? 1.9 : 1.1) + surgeEnergy * 1.2;

      const dragOffset = dragOffsetRef.current;
      const dragAbs = Math.min(1.0, Math.abs(dragOffset));

      // Update Nebula clouds
      for (let i = 0; i < nebulaSprites.length; i++) {
        const n = nebulaSprites[i];
        n.sprite.position.x =
          n.basePos.x +
          Math.sin(elapsed * 0.14 + n.phase) * 1.15 -
          pointerCurrent.x * 0.85 -
          dragOffset * 1.2;
        n.sprite.position.y =
          n.basePos.y + Math.cos(elapsed * 0.12 + n.phase) * 0.85 - pointerCurrent.y * 0.55;
        const targetOp =
          (isDark ? n.darkOpacity : n.lightOpacity) * (1 + surgeEnergy * 0.45 + dragAbs * 0.2);
        n.mat.opacity = THREE.MathUtils.damp(n.mat.opacity, targetOp, 5, delta);
      }

      // Update GLSL Starfield uniforms
      starShaderMat.uniforms.uTime.value = elapsed;
      starShaderMat.uniforms.uIsDark.value = THREE.MathUtils.damp(
        starShaderMat.uniforms.uIsDark.value,
        isDark ? 1.0 : 0.0,
        6,
        delta
      );
      starShaderMat.uniforms.uSurge.value = Math.min(1.2, surgeEnergy + dragAbs * 0.25);
      starShaderMat.uniforms.uSwipeWarp.value = swipeWarp + dragOffset * 0.55;
      starShaderMat.uniforms.uPointer.value.copy(pointerCurrent);
      starPoints.rotation.y = elapsed * 0.008 + dragOffset * 0.09;

      // Update Living 3D Neuron Constellation Nodes & Synaptic Lines
      for (let i = 0; i < neuronCount; i++) {
        const node = neuronNodes[i];
        node.pos.set(
          node.basePos.x +
            Math.sin(elapsed * node.freq.x + node.phase) * node.amp.x -
            pointerCurrent.x * 0.75 -
            dragOffset * 0.9,
          node.basePos.y +
            Math.cos(elapsed * node.freq.y + node.phase) * node.amp.y -
            pointerCurrent.y * 0.48,
          node.basePos.z + Math.sin(elapsed * node.freq.z + node.phase * 1.3) * node.amp.z
        );

        neuronHaloPositions[i * 3] = node.pos.x;
        neuronHaloPositions[i * 3 + 1] = node.pos.y;
        neuronHaloPositions[i * 3 + 2] = node.pos.z;

        const pulseScale =
          node.baseScale *
          (0.85 + 0.3 * Math.sin(elapsed * 2.5 + node.phase) + surgeEnergy * 0.65);
        _dummy.position.copy(node.pos);
        _dummy.scale.setScalar(pulseScale);
        _dummy.rotation.set(elapsed * 0.4 + node.phase, elapsed * 0.3, 0);
        _dummy.updateMatrix();
        neuronOrbInstanced.setMatrixAt(i, _dummy.matrix);

        if (themeColorsDirty) {
          if (isDark) {
            if (node.colorMix < 0.45) _colorScratch.setHex(0x38bdf8);
            else if (node.colorMix < 0.75) _colorScratch.setHex(0xa78bfa);
            else _colorScratch.setHex(0xffb02e);
          } else {
            _colorScratch.setHex(node.colorMix < 0.65 ? 0x1d4ed8 : 0xd97706);
          }
          neuronOrbInstanced.setColorAt(i, _colorScratch);
        }
      }
      neuronOrbInstanced.instanceMatrix.needsUpdate = true;
      if (themeColorsDirty && neuronOrbInstanced.instanceColor) {
        neuronOrbInstanced.instanceColor.needsUpdate = true;
      }
      neuronHaloPosAttr.needsUpdate = true;

      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const pa = neuronNodes[e.a].pos;
        const pb = neuronNodes[e.b].pos;
        const baseIdx = i * 6;
        edgePositions[baseIdx] = pa.x;
        edgePositions[baseIdx + 1] = pa.y;
        edgePositions[baseIdx + 2] = pa.z;
        edgePositions[baseIdx + 3] = pb.x;
        edgePositions[baseIdx + 4] = pb.y;
        edgePositions[baseIdx + 5] = pb.z;
      }
      synapsePosAttr.needsUpdate = true;

      neuronHaloMat.uniforms.uTime.value = elapsed;
      neuronHaloMat.uniforms.uIsDark.value = starShaderMat.uniforms.uIsDark.value;
      neuronHaloMat.uniforms.uSurge.value = Math.min(1.2, surgeEnergy + dragAbs * 0.3);

      synapseLineMat.uniforms.uTime.value = elapsed;
      synapseLineMat.uniforms.uIsDark.value = starShaderMat.uniforms.uIsDark.value;
      synapseLineMat.uniforms.uSurge.value = Math.min(1.2, surgeEnergy + dragAbs * 0.35);

      for (let i = 0; i < packetCount; i++) {
        const edge = edges[i];
        const pa = neuronNodes[edge.a].pos;
        const pb = neuronNodes[edge.b].pos;
        const t = (elapsed * (edge.speed + surgeEnergy * 1.1) + edge.offset) % 1;
        _vecA.lerpVectors(pa, pb, t);
        _dummy.position.copy(_vecA);
        const s = (0.75 + Math.sin(t * Math.PI) * 0.65) * (1 + surgeEnergy * 0.65);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        packetInstanced.setMatrixAt(i, _dummy.matrix);
        if (themeColorsDirty) {
          if (isDark) {
            _colorScratch.setHex(i % 3 === 0 ? 0xffb02e : 0x7dd3fc);
          } else {
            _colorScratch.setHex(i % 3 === 0 ? 0xd97706 : 0x1e40af);
          }
          packetInstanced.setColorAt(i, _colorScratch);
        }
      }
      packetInstanced.instanceMatrix.needsUpdate = true;
      if (themeColorsDirty && packetInstanced.instanceColor) {
        packetInstanced.instanceColor.needsUpdate = true;
      }
      packetMat.opacity = isDark ? 0.92 : 0.65;

      // Shooting stars
      streakMat.uniforms.uIsDark.value = starShaderMat.uniforms.uIsDark.value;
      for (let i = 0; i < shootingStars.length; i++) {
        const st = shootingStars[i];
        if (!st.active) {
          st.cooldown -= delta * (1 + surgeEnergy * 3.0);
          if (st.cooldown <= 0) {
            st.active = true;
            st.progress = 0;
            const fromLeft = i % 2 === 0;
            st.startPos.set(
              fromLeft ? -16 - Math.random() * 4 : 16 + Math.random() * 4,
              2.5 + Math.random() * 6.5,
              -8 - Math.random() * 9
            );
            st.dir
              .set(fromLeft ? 1 : -1, -0.22 - Math.random() * 0.32, 0)
              .normalize();
            st.speed = 16 + Math.random() * 8;
            st.mesh.rotation.z = Math.atan2(st.dir.y, st.dir.x);
            st.mesh.visible = true;
          }
        } else {
          st.progress += delta * st.speed;
          _vecA.copy(st.startPos).addScaledVector(st.dir, st.progress);
          st.mesh.position.copy(_vecA);
          const fade = Math.sin(Math.min(1, st.progress / 34) * Math.PI);
          st.mesh.scale.set(0.6 + fade * 0.9, 1, 1);
          if (st.progress > 34) {
            st.active = false;
            st.mesh.visible = false;
            st.cooldown = 2.4 + Math.random() * 4.8;
          }
        }
      }

      // Camera & DNA choreography (panoramic + whip-zoom & 2nd-order spring twist on swipe)
      const preset = CAMERA_PRESETS[activeIndexRef.current % CAMERA_PRESETS.length];

      camPosTarget.set(
        preset.camPos[0] - dragOffset * 2.45 + pointerCurrent.x * 0.45,
        preset.camPos[1] + dragOffset * 0.58 + pointerCurrent.y * 0.3 + Math.sin(elapsed * 0.48) * 0.09,
        preset.camPos[2] - dragAbs * 0.65 + camKickZ + Math.cos(elapsed * 0.35) * 0.14
      );
      lookTarget.set(
        preset.lookAt[0] - dragOffset * 0.72 + pointerCurrent.x * 0.12,
        preset.lookAt[1] + pointerCurrent.y * 0.08,
        preset.lookAt[2]
      );

      camPosCurrent.x = THREE.MathUtils.damp(camPosCurrent.x, camPosTarget.x, 5.2, delta);
      camPosCurrent.y = THREE.MathUtils.damp(camPosCurrent.y, camPosTarget.y, 5.2, delta);
      camPosCurrent.z = THREE.MathUtils.damp(camPosCurrent.z, camPosTarget.z, 4.8, delta);
      camera.position.copy(camPosCurrent);

      lookCurrent.x = THREE.MathUtils.damp(lookCurrent.x, lookTarget.x, 5.4, delta);
      lookCurrent.y = THREE.MathUtils.damp(lookCurrent.y, lookTarget.y, 5.4, delta);
      lookCurrent.z = THREE.MathUtils.damp(lookCurrent.z, lookTarget.z, 5.4, delta);
      camera.lookAt(lookCurrent);

      const nextFov = THREE.MathUtils.damp(
        camera.fov,
        preset.fov + fovKick + dragAbs * 1.8,
        5.0,
        delta
      );
      if (Math.abs(nextFov - camera.fov) > 0.025) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      helixRotX = THREE.MathUtils.damp(
        helixRotX,
        preset.helixRot[0] + dragOffset * 0.42 + lastSwipeImpulse * 0.2 + Math.sin(elapsed * 0.35) * 0.025,
        5.2,
        delta
      );
      helixRotY = THREE.MathUtils.damp(
        helixRotY,
        preset.helixRot[1] - dragOffset * 0.65 + pointerCurrent.x * 0.055,
        5.2,
        delta
      );
      helixRotZ = THREE.MathUtils.damp(
        helixRotZ,
        preset.helixRot[2] + dragOffset * 0.3 + pointerCurrent.y * 0.045,
        5.2,
        delta
      );

      dnaAssembly.rotation.set(helixRotX, helixRotY, helixRotZ);
      dnaAssembly.position.y = Math.sin(elapsed * 0.65) * 0.085;
      const elasticScale = 1 + surgeEnergy * 0.025 - dragAbs * 0.018;
      dnaAssembly.scale.set(elasticScale, elasticScale, elasticScale);

      // Second-order critically damped spring for buttery helix twist
      spinAccum += delta * (0.25 + surgeEnergy * 0.68) + spinVelocity * delta * 1.5;
      const twistTarget = preset.twistBias + spinAccum + dragOffset * 1.45;
      const twistForce = (twistTarget - twistPos) * 42.0 - twistVel * 11.8;
      twistVel += twistForce * delta;
      twistPos += twistVel * delta;
      dnaSpinner.rotation.x = twistPos;

      // Bioluminescent wave + directional swipe shockwave across all DNA rungs
      for (let i = 0; i < rungRigs.length; i++) {
        const rig = rungRigs[i];
        const ambientWave = 0.5 + 0.5 * Math.sin(elapsed * 2.7 - rig.phase);

        const distToShock = Math.abs(rig.normIndex - shockwaveProgress);
        const shockBurst =
          shockwaveProgress >= -0.25 && shockwaveProgress <= 1.25
            ? Math.exp(-distToShock * distToShock * 42.0) * 1.35
            : 0.0;

        const combinedEnergy = ambientWave + shockBurst + dragAbs * 0.35;

        const ringScale = 1.0 + combinedEnergy * 0.11;
        rig.ringA.scale.set(ringScale, ringScale, 1);
        rig.ringB.scale.set(ringScale, ringScale, 1);

        const collarScale = 1.0 + shockBurst * 0.14;
        rig.collarA.scale.set(collarScale, collarScale, 1);
        rig.collarB.scale.set(collarScale, collarScale, 1);

        const splitOffset = 0.145 + combinedEnergy * 0.044 + explodeBeat * 0.12;
        rig.discA.position.y = -splitOffset;
        rig.ringA.position.y = -splitOffset;
        rig.collarA.position.y = -(splitOffset + 0.1);
        rig.armOuterA.position.y = -rig.halfDist + 0.42 - explodeBeat * 0.09;
        rig.armGlowA.position.y = -rig.halfDist + 0.92 - explodeBeat * 0.12;

        rig.discB.position.y = splitOffset;
        rig.ringB.position.y = splitOffset;
        rig.collarB.position.y = splitOffset + 0.1;
        rig.armOuterB.position.y = rig.halfDist - 0.42 + explodeBeat * 0.09;
        rig.armGlowB.position.y = rig.halfDist - 0.92 + explodeBeat * 0.12;

        rig.crystalCore.rotation.y = elapsed * 1.8 + rig.phase + shockBurst * 2.5;
        rig.crystalCore.rotation.x = elapsed * 1.1;
        const crystalScale = 0.92 + combinedEnergy * 0.34 + explodeBeat * 0.35;
        rig.crystalCore.scale.setScalar(crystalScale);

        if (rig.gyroRing) {
          rig.gyroRing.rotation.y = elapsed * 1.4 + rig.phase + explodeBeat * 2.4;
          rig.gyroRing.rotation.z = elapsed * 0.85 + shockBurst * 1.8;
          rig.gyroRing.scale.setScalar(1.0 + shockBurst * 0.28 + explodeBeat * 0.22);
        }

        const glowScale = rig.baseScale * (0.85 + combinedEnergy * 0.55);
        rig.centerGlow.scale.set(glowScale, glowScale, 1);

        const baseOp = isDark ? (rig.hasBlueStem ? 0.54 : 0.68) : 0.2;
        rungSpriteMats[i].opacity = Math.min(1, baseOp * (0.72 + combinedEnergy * 0.62));
      }

      // Flowing Strand Energy Sparks using O(1) LUT interpolation (zero binary search per frame)
      for (let i = 0; i < strandSparkCount; i++) {
        const onCurveA = i % 2 === 0;
        const lut = onCurveA ? curveLutA : curveLutB;
        const speed = 0.048 + (i % 5) * 0.008 + surgeEnergy * 0.075 + dragAbs * 0.025;
        const uRaw = (elapsed * speed + i / strandSparkCount) % 1;
        const u = onCurveA ? uRaw : 1 - uRaw;

        const fIdx = u * CURVE_LUT_SAMPLES;
        const idx0 = Math.min(CURVE_LUT_SAMPLES - 1, Math.floor(fIdx));
        const frac = fIdx - idx0;
        const s0 = lut[idx0];
        const s1 = lut[idx0 + 1];

        _vecB.lerpVectors(s0.pos, s1.pos, frac);
        _vecA.lerpVectors(s0.normal, s1.normal, frac);
        _vecD.lerpVectors(s0.binormal, s1.binormal, frac);

        const orbitAngle = elapsed * 4.0 + i * 1.1;
        const orbitRadius = 0.285;
        _vecB.addScaledVector(_vecA, Math.cos(orbitAngle) * orbitRadius);
        _vecB.addScaledVector(_vecD, Math.sin(orbitAngle) * orbitRadius);

        _dummy.position.copy(_vecB);
        const pulse = 0.72 + 0.48 * Math.sin(elapsed * 5.0 + i);
        _dummy.scale.setScalar(pulse * (1 + surgeEnergy * 0.55));
        _dummy.updateMatrix();
        strandSparkInstanced.setMatrixAt(i, _dummy.matrix);

        if (themeColorsDirty) {
          if (isDark) {
            _colorScratch.setHex(onCurveA ? 0xffb02e : 0x38bdf8);
          } else {
            _colorScratch.setHex(onCurveA ? 0xd97706 : 0x1d4ed8);
          }
          strandSparkInstanced.setColorAt(i, _colorScratch);
        }
      }
      strandSparkInstanced.instanceMatrix.needsUpdate = true;
      if (themeColorsDirty && strandSparkInstanced.instanceColor) {
        strandSparkInstanced.instanceColor.needsUpdate = true;
      }

      if (themeColorsDirty) {
        lastColorIsDark = isDark;
      }

      warmCoreLightA.position.x = Math.sin(elapsed * 0.45) * 3.2;
      warmCoreLightB.position.x = -Math.sin(elapsed * 0.45) * 3.2;

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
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
        <svg viewBox="0 0 900 360" className="w-[82%] max-w-4xl opacity-85" aria-hidden="true">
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
});
