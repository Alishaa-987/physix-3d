import { clearAnchor, partAnchor, pickPart } from './pickPart';
import { frameApparatus } from './framing';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  type BernoulliConfig,
  type BernoulliResult,
  FLUID_PRESETS,
  computeBernoulli,
} from '../physics/bernoulliPhysics';
import {
  createBrushedMetalMaps,
  createCastIronMaps,
} from './textures';

export type BernoulliCameraPreset = 'textbook' | 'inlet' | 'outlet' | 'angle';

export interface BernoulliProjectedLabel {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  visible: boolean;
  tone?: 'default' | 'force' | 'height' | 'packet';
}

export interface BernoulliVisualOptions {
  playing: boolean;
  showLabels: boolean;
  showVectors: boolean;
  showStandpipes: boolean;
  showPacket: boolean;
  continuousSlug: boolean;
}

const CAMERA_PRESETS: Record<BernoulliCameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  // Straight-on orthographic-feel perspective matching Fig. 5.17 on the textbook page
  textbook: {
    pos: new THREE.Vector3(0.0, 1.9, 9.6),
    target: new THREE.Vector3(0.0, 1.68, 0.0),
  },
  inlet: {
    pos: new THREE.Vector3(-2.65, 1.45, 4.1),
    target: new THREE.Vector3(-2.25, 1.05, 0.0),
  },
  outlet: {
    pos: new THREE.Vector3(2.8, 2.75, 4.0),
    target: new THREE.Vector3(2.25, 2.38, 0.0),
  },
  angle: {
    pos: new THREE.Vector3(4.6, 3.15, 7.6),
    target: new THREE.Vector3(0.0, 1.65, 0.0),
  },
};

const PIPE_X_HALF = 3.3;
const PIPE_SAMPLES = 240;
const PIPE_SEG_U = 88;
const PIPE_SEG_V = 40;
const HEIGHT_SCALE = 1.0; // 1.0 m = 1.0 scene unit above bench reference level (y = 0)
const BASE_RADIUS = 0.08;
const RADIUS_PER_CM = 0.036;

interface PipeSample {
  t: number;
  s: number; // true cumulative arc length
  vol: number; // true cumulative volume from inlet (∫ π r² ds)
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  normal: THREE.Vector3; // in XY plane perpendicular to tangent
  binormal: THREE.Vector3; // +Z axis
  radius: number;
  area: number;
}

interface PipeTable {
  samples: PipeSample[];
  totalLength: number;
  totalVolume: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Exact textbook pipe profile (Fig. 5.17):
 * - Flat horizontal wide inlet section (t in [0, 0.28])
 * - Smooth S-curve rise and taper (t in [0.28, 0.72])
 * - Flat horizontal narrow outlet section (t in [0.72, 1.0])
 */
function evalCenterAndRadius(
  t: number,
  y1: number,
  y2: number,
  r1: number,
  r2: number,
): { pos: THREE.Vector3; radius: number } {
  const x = -PIPE_X_HALF + t * PIPE_X_HALF * 2;
  const k = smoothstep(0.28, 0.72, t);
  const y = y1 + (y2 - y1) * k;
  const r = r1 + (r2 - r1) * k;
  return { pos: new THREE.Vector3(x, y, 0), radius: r };
}

/** Build an exact arc-length and cumulative-volume lookup table for accurate continuity flow */
function buildPipeTable(y1: number, y2: number, r1: number, r2: number): PipeTable {
  const raw: Array<{ t: number; pos: THREE.Vector3; radius: number }> = [];
  for (let i = 0; i <= PIPE_SAMPLES; i++) {
    const t = i / PIPE_SAMPLES;
    raw.push({ t, ...evalCenterAndRadius(t, y1, y2, r1, r2) });
  }

  const samples: PipeSample[] = [];
  let s = 0;
  let vol = 0;
  const binormal = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= PIPE_SAMPLES; i++) {
    if (i > 0) {
      const ds = raw[i].pos.distanceTo(raw[i - 1].pos);
      const aPrev = Math.PI * raw[i - 1].radius * raw[i - 1].radius;
      const aCurr = Math.PI * raw[i].radius * raw[i].radius;
      s += ds;
      vol += 0.5 * (aPrev + aCurr) * ds; // trapezoidal integral
    }
    const prev = raw[Math.max(0, i - 1)].pos;
    const next = raw[Math.min(PIPE_SAMPLES, i + 1)].pos;
    const tangent = next.clone().sub(prev).normalize();
    // Perpendicular vector in the XY plane pointing "up" relative to flow
    const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    const area = Math.PI * raw[i].radius * raw[i].radius;

    samples.push({
      t: raw[i].t,
      s,
      vol,
      pos: raw[i].pos,
      tangent,
      normal,
      binormal: binormal.clone(),
      radius: raw[i].radius,
      area,
    });
  }

  return { samples, totalLength: s, totalVolume: vol };
}

function interpolateSample(table: PipeTable, key: 's' | 'vol', value: number): PipeSample {
  const arr = table.samples;
  const maxVal = key === 's' ? table.totalLength : table.totalVolume;
  const clamped = Math.max(0, Math.min(maxVal, value));

  let lo = 0;
  let hi = arr.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (arr[mid][key] <= clamped) lo = mid;
    else hi = mid;
  }

  const a = arr[lo];
  const b = arr[hi];
  const denom = Math.max(1e-9, b[key] - a[key]);
  const f = (clamped - a[key]) / denom;

  const pos = a.pos.clone().lerp(b.pos, f);
  const tangent = a.tangent.clone().lerp(b.tangent, f).normalize();
  const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
  const radius = a.radius + (b.radius - a.radius) * f;
  return {
    t: a.t + (b.t - a.t) * f,
    s: a.s + (b.s - a.s) * f,
    vol: a.vol + (b.vol - a.vol) * f,
    pos,
    tangent,
    normal,
    binormal: new THREE.Vector3(0, 0, 1),
    radius,
    area: Math.PI * radius * radius,
  };
}

/** Build a smooth open-ended or capped lofted tube strictly along true arc-length intervals [s0, s1] */
function buildPipeSegmentGeometry(
  table: PipeTable,
  s0: number,
  s1: number,
  radialScale: number,
  uSteps: number,
  capEnds = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSteps; i++) {
    const f = i / uSteps;
    const s = s0 + (s1 - s0) * f;
    const sm = interpolateSample(table, 's', s);
    const r = sm.radius * radialScale;
    const uCoord = s / Math.max(1e-4, table.totalLength);

    for (let j = 0; j <= PIPE_SEG_V; j++) {
      const ang = (j / PIPE_SEG_V) * Math.PI * 2;
      const c = Math.cos(ang);
      const sn = Math.sin(ang);
      positions.push(
        sm.pos.x + (sm.normal.x * c + sm.binormal.x * sn) * r,
        sm.pos.y + (sm.normal.y * c + sm.binormal.y * sn) * r,
        sm.pos.z + (sm.normal.z * c + sm.binormal.z * sn) * r,
      );
      uvs.push(uCoord * 3.2, j / PIPE_SEG_V);
    }
  }

  const stride = PIPE_SEG_V + 1;
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < PIPE_SEG_V; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capEnds) {
    // Start cap
    const smStart = interpolateSample(table, 's', s0);
    const startCenterIdx = positions.length / 3;
    positions.push(smStart.pos.x, smStart.pos.y, smStart.pos.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < PIPE_SEG_V; j++) {
      indices.push(startCenterIdx, j + 1, j);
    }

    // End cap
    const smEnd = interpolateSample(table, 's', s1);
    const endCenterIdx = positions.length / 3;
    const base = uSteps * stride;
    positions.push(smEnd.pos.x, smEnd.pos.y, smEnd.pos.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < PIPE_SEG_V; j++) {
      indices.push(endCenterIdx, base + j, base + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Smooth animated flowing-water streak texture (scrolling alpha/brightness) */
function createWaterFlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FFEABE';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle horizontal laminar streaks
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * c.height;
    const x = (i * 83) % c.width;
    const len = 60 + (i % 7) * 28;
    const grad = ctx.createLinearGradient(x, y, x + len, y);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, i % 3 === 0 ? 'rgba(255,255,255,0.62)' : 'rgba(91,26,3,0.22)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, len, 3);
    if (x + len > c.width) {
      ctx.fillRect(x - c.width, y, len, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPressureScaleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5ebd1';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#332818';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, c.width - 4, c.height - 4);
  ctx.fillStyle = '#1f180e';
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 20; i++) {
    const y = 480 - (i / 20) * 448;
    const isMaj = i % 5 === 0;
    ctx.lineWidth = isMaj ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.lineTo(isMaj ? 36 : 24, y);
    ctx.stroke();
    if (isMaj) ctx.fillText(`${i * 10}`, 84, y);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build a crisp textbook dimension bracket (|--- label ---|) */
function createHorizontalBracket(
  xStart: number,
  xEnd: number,
  y: number,
  z: number,
  color: number,
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color });
  const tick = 0.09;
  const pts = [
    new THREE.Vector3(xStart, y - tick, z),
    new THREE.Vector3(xStart, y + tick, z),
    new THREE.Vector3(xStart, y, z),
    new THREE.Vector3(xEnd, y, z),
    new THREE.Vector3(xEnd, y - tick, z),
    new THREE.Vector3(xEnd, y + tick, z),
  ];
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  return g;
}

/** Build a clean textbook vertical double-headed height arrow from datum y=0 to yTop */
function createVerticalHeightArrow(x: number, yTop: number, z: number, color: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color });
  const dashed = new THREE.LineDashedMaterial({ color, dashSize: 0.09, gapSize: 0.06 });
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, 0.015, z),
      new THREE.Vector3(x, yTop, z),
    ]),
    dashed,
  );
  line.computeLineDistances();
  g.add(line);

  // Clean arrowheads at top and bottom
  const head = 0.09;
  const topHead = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x - 0.055, yTop - head, z),
      new THREE.Vector3(x, yTop, z),
      new THREE.Vector3(x + 0.055, yTop - head, z),
    ]),
    mat,
  );
  const botHead = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x - 0.055, 0.015 + head, z),
      new THREE.Vector3(x, 0.015, z),
      new THREE.Vector3(x + 0.055, 0.015 + head, z),
    ]),
    mat,
  );
  g.add(topHead, botHead);
  return g;
}

export class BernoulliSceneController {
  private container: HTMLElement;
  private stopFraming!: () => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private rafId = 0;
  private disposed = false;

  private config: BernoulliConfig;
  private result: BernoulliResult;
  private options: BernoulliVisualOptions;
  private pipeTable!: PipeTable;

  // Groups
  private pipeDynamicGroup = new THREE.Group();
  private flowGroup = new THREE.Group();
  private staticSlicesGroup = new THREE.Group();
  private movingSlugGroup = new THREE.Group();
  private standpipeGroup = new THREE.Group();
  private vectorGroup = new THREE.Group();
  private heightGuideGroup = new THREE.Group();

  // Materials
  private glassMat!: THREE.MeshPhysicalMaterial;
  private waterFlowTex!: THREE.CanvasTexture;
  private waterMat!: THREE.MeshPhysicalMaterial;
  private packetMat!: THREE.MeshPhysicalMaterial;
  private brassMat!: THREE.MeshStandardMaterial;
  private brassDarkMat!: THREE.MeshStandardMaterial;
  private ironMat!: THREE.MeshStandardMaterial;
  private chromeMat!: THREE.MeshStandardMaterial;
  private scaleMat!: THREE.MeshStandardMaterial;

  // Particles strictly parameterized by true arc-length `s`
  private tracers: Array<{
    mesh: THREE.Mesh;
    s: number;
    radialFrac: number;
    angle: number;
  }> = [];

  private standpipeLiquid1!: THREE.Mesh;
  private standpipeLiquid2!: THREE.Mesh;
  private movingSlugMesh: THREE.Mesh | null = null;
  private movingSlugVolStart = 0;
  private slugSampleVolume = 0;

  // Camera smooth lerp
  private cameraLerp = {
    active: false,
    pos: CAMERA_PRESETS.textbook.pos.clone(),
    target: CAMERA_PRESETS.textbook.target.clone(),
  };

  private lastTime = performance.now();
  private onLabels?: (labels: BernoulliProjectedLabel[]) => void;
  private labelAnchors: Array<{
    id: string;
    label: string;
    pos: THREE.Vector3;
    tone?: 'default' | 'force' | 'height' | 'packet';
  }> = [];

  constructor(
    container: HTMLElement,
    initialConfig: BernoulliConfig,
    initialOptions: BernoulliVisualOptions,
    onLabels?: (labels: BernoulliProjectedLabel[]) => void,
  ) {
    this.container = container;
    this.config = { ...initialConfig };
    this.options = { ...initialOptions };
    this.result = computeBernoulli(initialConfig);
    this.onLabels = onLabels;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#FFF4D2');

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = this.pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();

    this.camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.08,
      80,
    );
    this.camera.position.copy(CAMERA_PRESETS.textbook.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.target.copy(CAMERA_PRESETS.textbook.target);
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 15.5;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.addEventListener('start', () => {
      this.cameraLerp.active = false;
    });

    this.initMaterials();
    this.setupLighting();
    this.buildLabEnvironment();

    this.pipeDynamicGroup.userData.part = 'bernoulliPipe';
    this.scene.add(this.pipeDynamicGroup);
    this.flowGroup.userData.part = 'pipe';
    this.scene.add(this.flowGroup);
    this.staticSlicesGroup.userData.part = 'packet';
    this.scene.add(this.staticSlicesGroup);
    this.movingSlugGroup.userData.part = 'packet';
    this.scene.add(this.movingSlugGroup);
    this.standpipeGroup.userData.part = 'stand';
    this.scene.add(this.standpipeGroup);
    this.vectorGroup.userData.part = 'bernoulliPipe';
    this.scene.add(this.vectorGroup);
    this.heightGuideGroup.userData.part = 'height';
    this.scene.add(this.heightGuideGroup);

    this.rebuildApparatus();
    this.initTracers();

    this.stopFraming = frameApparatus(this.container, this.camera, this.renderer, 50);
    this.animate();
  }

  private initMaterials(): void {
    const brass = createBrushedMetalMaps([212, 174, 92], 51, false);
    this.brassMat = new THREE.MeshStandardMaterial({
      map: brass.map,
      roughnessMap: brass.roughnessMap,
      bumpMap: brass.bumpMap,
      bumpScale: 0.008,
      metalness: 0.92,
      roughness: 0.25,
    });
    this.brassDarkMat = new THREE.MeshStandardMaterial({
      map: brass.map,
      color: '#b89444',
      metalness: 0.9,
      roughness: 0.34,
    });
    const chrome = createBrushedMetalMaps([228, 232, 238], 88, false);
    this.chromeMat = new THREE.MeshStandardMaterial({
      map: chrome.map,
      roughnessMap: chrome.roughnessMap,
      metalness: 0.96,
      roughness: 0.18,
    });
    const iron = createCastIronMaps();
    this.ironMat = new THREE.MeshStandardMaterial({
      map: iron.map,
      bumpMap: iron.bumpMap,
      roughnessMap: iron.roughnessMap,
      bumpScale: 0.02,
      metalness: 0.72,
      roughness: 0.56,
    });
    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: '#FFF4D2',
      roughness: 0.05,
      metalness: 0.0,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.48,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    this.waterFlowTex = createWaterFlowTexture();
    const fluid = FLUID_PRESETS[this.config.fluidId];
    this.waterMat = new THREE.MeshPhysicalMaterial({
      color: fluid.colorHex,
      map: this.waterFlowTex,
      roughness: 0.14,
      metalness: 0.02,
      transparent: true,
      opacity: 0.44,
      ior: 1.33,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    this.packetMat = new THREE.MeshPhysicalMaterial({
      color: '#5B1A03',
      emissive: '#5B1A03',
      emissiveIntensity: 0.18,
      roughness: 0.18,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    });
    this.scaleMat = new THREE.MeshStandardMaterial({
      map: createPressureScaleTex(),
      roughness: 0.55,
      metalness: 0.06,
    });
  }

  private setupLighting(): void {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2c5', 1.15));
    const key = new THREE.DirectionalLight('#ffffff', 1.42);
    key.position.set(4.5, 8.5, 8.0);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#FFF4D2', 0.65);
    rim.position.set(-5.0, 4.0, 3.0);
    this.scene.add(rim);
  }

  private buildLabEnvironment(): void {
    // Exact textbook dashed horizontal reference datum line at y = 0 (clean cream paper backdrop!)
    const datumLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-4.6, 0.0, 0),
        new THREE.Vector3(4.6, 0.0, 0),
      ]),
      new THREE.LineDashedMaterial({ color: '#5B1A03', dashSize: 0.18, gapSize: 0.1 }),
    );
    datumLine.computeLineDistances();
    this.scene.add(datumLine);
  }

  private clearGroup(grp: THREE.Group): void {
    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry?.dispose();
      }
    }
  }

  private getPipeParams() {
    const y1 = Math.max(0.55, this.config.h1M * HEIGHT_SCALE);
    const y2 = Math.max(0.55, this.config.h2M * HEIGHT_SCALE);
    const r1 = BASE_RADIUS + this.config.d1Cm * RADIUS_PER_CM;
    const r2 = BASE_RADIUS + this.config.d2Cm * RADIUS_PER_CM;
    return { y1, y2, r1, r2 };
  }

  private rebuildApparatus(): void {
    this.clearGroup(this.pipeDynamicGroup);
    this.clearGroup(this.staticSlicesGroup);
    this.clearGroup(this.movingSlugGroup);
    this.clearGroup(this.standpipeGroup);
    this.clearGroup(this.vectorGroup);
    this.clearGroup(this.heightGuideGroup);
    this.movingSlugMesh = null;

    const { y1, y2, r1, r2 } = this.getPipeParams();
    this.pipeTable = buildPipeTable(y1, y2, r1, r2);
    const totalS = this.pipeTable.totalLength;

    const fluid = FLUID_PRESETS[this.config.fluidId];
    this.waterMat.color.set(fluid.colorHex);
    this.packetMat.color.set(
      this.config.fluidId === 'oil'
        ? '#9c6e0a'
        : this.config.fluidId === 'glycerine'
          ? '#994317'
          : '#5B1A03',
    );

    // 1. Inner continuous flowing ideal fluid column
    const innerGeo = buildPipeSegmentGeometry(this.pipeTable, 0, totalS, 0.92, PIPE_SEG_U, false);
    const innerMesh = new THREE.Mesh(innerGeo, this.waterMat);
    innerMesh.renderOrder = 1;
    this.pipeDynamicGroup.add(innerMesh);

    // 2. Outer borosilicate glass tube
    const outerGeo = buildPipeSegmentGeometry(this.pipeTable, 0, totalS, 1.0, PIPE_SEG_U, false);
    const outerMesh = new THREE.Mesh(outerGeo, this.glassMat);
    outerMesh.castShadow = true;
    outerMesh.renderOrder = 4;
    this.pipeDynamicGroup.add(outerMesh);

    // Subtle glass rim outline rings at inlet & outlet so cross-section areas A₁ and A₂ pop crisply
    const addRim = (x: number, y: number, r: number) => {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(r + 0.038, 0.038, 16, 40), this.brassMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(x, y, 0);
      collar.castShadow = true;
      this.pipeDynamicGroup.add(collar);
    };
    addRim(-PIPE_X_HALF, y1, r1);
    addRim(PIPE_X_HALF, y2, r2);

    // Minimal machined lab supports anchored solidly to bench datum (y = 0)
    const addSupport = (x: number, y: number, r: number) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.075, 28), this.ironMat);
      base.position.set(x, 0.0375, 0);
      base.castShadow = true;
      base.receiveShadow = true;
      this.pipeDynamicGroup.add(base);

      const rodH = Math.max(0.18, y - r - 0.06);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, rodH, 16), this.chromeMat);
      rod.position.set(x, 0.06 + rodH / 2, 0);
      rod.castShadow = true;
      this.pipeDynamicGroup.add(rod);

      const cradle = new THREE.Mesh(new THREE.TorusGeometry(r + 0.015, 0.025, 10, 24, Math.PI), this.brassDarkMat);
      cradle.rotation.y = Math.PI / 2;
      cradle.rotation.z = Math.PI;
      cradle.position.set(x, y, 0);
      this.pipeDynamicGroup.add(cradle);
    };
    addSupport(-PIPE_X_HALF + 0.95, y1, r1);
    addSupport(PIPE_X_HALF - 0.95, y2, r2);

    // 3. Exact 3-streamline laminar curves strictly aligned with pipe Frenet normals!
    [-0.55, 0.0, 0.55].forEach((offsetFrac) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 72; i++) {
        const sm = interpolateSample(this.pipeTable, 's', (i / 72) * totalS);
        pts.push(sm.pos.clone().addScaledVector(sm.normal, offsetFrac * sm.radius * 0.85));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: '#FFF4D2', transparent: true, opacity: 0.55 }),
      );
      this.pipeDynamicGroup.add(line);
    });

    // 4. EXACT Textbook Equal-Volume Fluid Slices (Δx₁ & Δx₂: A₁Δx₁ = A₂Δx₂ = ΔV)
    const inletArea = Math.PI * r1 * r1;
    const outletArea = Math.PI * r2 * r2;
    // The one-second reference packet fits both illustrated straight sections.
    // A shorter sample shows the same fraction of that volume at either end.
    const referenceVolume = Math.min(inletArea * this.result.v1Ms, inletArea * 0.9, outletArea * 1.45);
    this.slugSampleVolume = referenceVolume * this.config.dtSec;
    const dx1Len = this.slugSampleVolume / inletArea;
    const dx2Len = this.slugSampleVolume / outletArea;

    const addSlice = (sStart: number, sEnd: number, yCenter: number, rSlice: number) => {
      const geo = buildPipeSegmentGeometry(this.pipeTable, sStart, sEnd, 0.915, 16, true);
      const mesh = new THREE.Mesh(geo, this.packetMat);
      mesh.renderOrder = 2;
      this.staticSlicesGroup.add(mesh);

      // Crisp cross-section area discs (A₁ and A₂) framing the fluid packet
      const ringGeo = new THREE.TorusGeometry(rSlice * 0.92, 0.015, 10, 36);
      ringGeo.rotateY(Math.PI / 2);
      const sm0 = interpolateSample(this.pipeTable, 's', sStart);
      const sm1 = interpolateSample(this.pipeTable, 's', sEnd);
      const rg0 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      rg0.position.copy(sm0.pos);
      const rg1 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      rg1.position.copy(sm1.pos);
      this.staticSlicesGroup.add(rg0, rg1);

      // Crisp horizontal Δx dimension bracket directly above the slice
      const bracketY = yCenter + rSlice + 0.19;
      this.staticSlicesGroup.add(createHorizontalBracket(sm0.pos.x, sm1.pos.x, bracketY, 0.12, 0x5B1A03));
      return { xMid: 0.5 * (sm0.pos.x + sm1.pos.x), bracketY };
    };

    const s1Start = 0.08;
    const s1End = s1Start + dx1Len;
    const s2End = totalS - 0.08;
    const s2Start = s2End - dx2Len;
    const b1 = addSlice(s1Start, s1End, y1, r1);
    const b2 = addSlice(s2Start, s2End, y2, r2);

    // 5. Optional Piezometer Static Pressure Standpipes (toggled OFF by default to stay true to book Fig. 5.17)
    const addStandpipe = (x: number, yBase: number, rPipe: number, isFirst: boolean) => {
      const tapH = 0.2;
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, tapH, 20), this.brassMat);
      tap.position.set(x, yBase + rPipe + tapH * 0.35, 0);
      this.standpipeGroup.add(tap);

      const tubeH = 1.65;
      const tubeY = yBase + rPipe + tapH * 0.7 + tubeH / 2;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, tubeH, 24, 1, true), this.glassMat);
      tube.position.set(x, tubeY, 0);
      tube.renderOrder = 4;
      this.standpipeGroup.add(tube);

      const card = new THREE.Mesh(new THREE.BoxGeometry(0.24, tubeH, 0.025), this.scaleMat);
      card.position.set(x + (isFirst ? -0.22 : 0.22), tubeY, -0.02);
      this.standpipeGroup.add(card);

      const liq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.056, 1.0, 20),
        new THREE.MeshPhysicalMaterial({
          color: fluid.colorHex,
          transparent: true,
          opacity: 0.86,
          roughness: 0.12,
        }),
      );
      liq.position.set(x, yBase + rPipe + tapH * 0.7, 0);
      this.standpipeGroup.add(liq);
      return liq;
    };

    this.standpipeLiquid1 = addStandpipe(-PIPE_X_HALF + 1.15, y1, r1, true);
    this.standpipeLiquid2 = addStandpipe(PIPE_X_HALF - 1.15, y2, r2, false);
    this.updateStandpipeLevels();

    // 6. Exact Textbook Pressure-Force Arrows (F₁ = P₁A₁ right at End 1, F₂ = P₂A₂ opposing left at End 2)
    const f1Len = 0.78;
    const f1Arrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(-PIPE_X_HALF - f1Len - 0.06, y1, 0.08),
      f1Len,
      0x9e1c1c,
      0.19,
      0.11,
    );
    const f2Len = Math.max(0.36, Math.min(0.78, (this.result.f2N / Math.max(1, this.result.f1N)) * 0.78 + 0.18));
    const f2Arrow = new THREE.ArrowHelper(
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(PIPE_X_HALF + f2Len + 0.06, y2, 0.08),
      f2Len,
      0x9e1c1c,
      0.19,
      0.11,
    );
    f1Arrow.userData.part = 'force';
    f2Arrow.userData.part = 'force';
    this.vectorGroup.add(f1Arrow, f2Arrow);

    // Subtle velocity vectors inside inlet & outlet when toggled on
    const v1Arrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(-PIPE_X_HALF + 0.12, y1 - r1 * 0.15, r1 + 0.08),
      Math.min(0.78, 0.32 + this.result.v1Ms * 0.12),
      0x5B1A03,
      0.15,
      0.08,
    );
    const v2Arrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(PIPE_X_HALF - 0.85, y2 - r2 * 0.15, r2 + 0.08),
      Math.min(1.15, 0.35 + this.result.v2Ms * 0.08),
      0x5B1A03,
      0.15,
      0.08,
    );
    this.vectorGroup.add(v1Arrow, v2Arrow);

    // 7. Exact Double-Headed Textbook Height Lines (h₁ & h₂ to dashed ground line y = 0)
    this.heightGuideGroup.add(createVerticalHeightArrow(-PIPE_X_HALF, y1, 0.05, 0x7c3512));
    this.heightGuideGroup.add(createVerticalHeightArrow(PIPE_X_HALF, y2, 0.05, 0x7c3512));

    this.updateOverlayVisibility();

    // 8. CLEAN, MINIMAL Textbook Symbol Labels ONLY (matches Fig. 5.17 cleanly with zero clutter!)
    this.labelAnchors = [
      {
        id: 'f1',
        label: 'F₁ = P₁A₁',
        pos: new THREE.Vector3(-PIPE_X_HALF - f1Len * 0.65, y1 + 0.24, 0.12),
        tone: 'force',
      },
      {
        id: 'dx1',
        label: 'Δx₁',
        pos: new THREE.Vector3(b1.xMid, b1.bracketY + 0.18, 0.14),
        tone: 'packet',
      },
      {
        id: 'a1',
        label: 'A₁, v₁',
        pos: new THREE.Vector3(b1.xMid, y1 - r1 - 0.24, 0.14),
        tone: 'default',
      },
      {
        id: 'h1',
        label: 'h₁',
        pos: new THREE.Vector3(-PIPE_X_HALF - 0.22, y1 * 0.5, 0.1),
        tone: 'height',
      },
      {
        id: 'f2',
        label: 'F₂ = P₂A₂',
        pos: new THREE.Vector3(PIPE_X_HALF + f2Len * 0.65, y2 + 0.24, 0.12),
        tone: 'force',
      },
      {
        id: 'dx2',
        label: 'Δx₂',
        pos: new THREE.Vector3(b2.xMid, b2.bracketY + 0.18, 0.14),
        tone: 'packet',
      },
      {
        id: 'a2',
        label: 'A₂, v₂',
        pos: new THREE.Vector3(b2.xMid, y2 - r2 - 0.24, 0.14),
        tone: 'default',
      },
      {
        id: 'h2',
        label: 'h₂',
        pos: new THREE.Vector3(PIPE_X_HALF + 0.22, y2 * 0.5, 0.1),
        tone: 'height',
      },
    ];
  }

  private updateOverlayVisibility(): void {
    this.standpipeGroup.visible = this.options.showStandpipes;
    this.vectorGroup.visible = this.options.showVectors;
    this.staticSlicesGroup.visible = this.options.showPacket && !this.options.continuousSlug;
    this.movingSlugGroup.visible = this.options.showPacket && this.options.continuousSlug;
  }

  private updateStandpipeLevels(): void {
    if (!this.standpipeLiquid1 || !this.standpipeLiquid2) return;
    const { y1, y2, r1, r2 } = this.getPipeParams();
    const maxScaleKPa = 200;
    const hMax = 1.54;
    const h1 = Math.max(0.06, Math.min(hMax, (Math.max(0, this.result.p1KPa) / maxScaleKPa) * hMax));
    const h2 = Math.max(0.06, Math.min(hMax, (Math.max(0, this.result.p2KPa) / maxScaleKPa) * hMax));

    this.standpipeLiquid1.scale.set(1, h1, 1);
    this.standpipeLiquid1.position.y = y1 + r1 + 0.14 + h1 / 2;

    this.standpipeLiquid2.scale.set(1, h2, 1);
    this.standpipeLiquid2.position.y = y2 + r2 + 0.14 + h2 / 2;
  }

  private initTracers(): void {
    // Sleek laminar flow streak capsules oriented strictly along the true tangent vector!
    const geo = new THREE.CapsuleGeometry(0.018, 0.18, 4, 10);
    geo.rotateZ(Math.PI / 2); // local +X axis aligns with pipe tangent
    const mat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.88,
    });
    const totalS = this.pipeTable.totalLength;
    const rings = 14;
    const perRing = 3;
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < perRing; j++) {
        const mesh = new THREE.Mesh(geo, mat);
        const s = ((i + j * 0.28) / rings) * totalS;
        const radialFrac = j === 0 ? 0.0 : 0.56;
        const angle = j === 1 ? 0 : Math.PI;
        this.flowGroup.add(mesh);
        this.tracers.push({ mesh, s, radialFrac, angle });
      }
    }
  }

  public setCameraPreset(preset: BernoulliCameraPreset): void {
    const p = CAMERA_PRESETS[preset];
    this.cameraLerp.pos.copy(p.pos);
    this.cameraLerp.target.copy(p.target);
    this.cameraLerp.active = true;
  }

  public update(config: BernoulliConfig, options: BernoulliVisualOptions): void {
    const geomDirty =
      config.d1Cm !== this.config.d1Cm ||
      config.d2Cm !== this.config.d2Cm ||
      config.h1M !== this.config.h1M ||
      config.h2M !== this.config.h2M ||
      config.fluidId !== this.config.fluidId ||
      config.dtSec !== this.config.dtSec ||
      config.v1Ms !== this.config.v1Ms ||
      config.p1KPa !== this.config.p1KPa;

    this.config = { ...config };
    this.options = { ...options };
    this.result = computeBernoulli(config);

    if (geomDirty) {
      this.rebuildApparatus();
      // Keep tracers valid within new total length
      const maxS = this.pipeTable.totalLength;
      this.tracers.forEach((tr) => {
        tr.s = tr.s % maxS;
      });
    } else {
      this.updateOverlayVisibility();
      this.updateStandpipeLevels();
    }
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.cameraLerp.active) {
      const k = 1 - Math.exp(-5.8 * dt);
      this.camera.position.lerp(this.cameraLerp.pos, k);
      this.controls.target.lerp(this.cameraLerp.target, k);
      if (this.camera.position.distanceTo(this.cameraLerp.pos) < 0.01) {
        this.cameraLerp.active = false;
      }
    }
    this.controls.update();

    const totalS = this.pipeTable.totalLength;
    const totalV = this.pipeTable.totalVolume;
    const r1 = this.pipeTable.samples[0].radius;
    const a1Scene = Math.PI * r1 * r1;
    // True volumetric flow rate scaled comfortably for smooth visual observation
    const qVisual = a1Scene * (0.45 + this.result.v1Ms * 0.52);

    if (this.options.playing) {
      // Scroll inner liquid texture subtly forward
      this.waterFlowTex.offset.x -= (0.14 + this.result.v1Ms * 0.14) * dt;

      // TRUE Continuity advection: advance every tracer by exact arc-length ds = (Q / A(s)) * dt
      for (const tr of this.tracers) {
        const sm = interpolateSample(this.pipeTable, 's', tr.s);
        const speedScene = qVisual / sm.area;
        tr.s += speedScene * dt;
        if (tr.s > totalS) tr.s -= totalS;
      }

      // Advance continuous volume-conserving fluid slug by exact volume ΔV = Q * dt
      if (this.options.continuousSlug && this.options.showPacket) {
        this.movingSlugVolStart += qVisual * dt;
        if (this.movingSlugVolStart > totalV) {
          this.movingSlugVolStart -= totalV + this.slugSampleVolume;
        }
      }
    }

    // Orient & position every streamline streak strictly along its local Frenet frame
    const xAxis = new THREE.Vector3(1, 0, 0);
    for (const tr of this.tracers) {
      const sm = interpolateSample(this.pipeTable, 's', tr.s);
      const rr = sm.radius * tr.radialFrac * 0.85;
      tr.mesh.position
        .copy(sm.pos)
        .addScaledVector(sm.normal, Math.cos(tr.angle) * rr)
        .addScaledVector(sm.binormal, Math.sin(tr.angle) * rr);
      tr.mesh.quaternion.setFromUnitVectors(xAxis, sm.tangent);
      // Streak length stretches proportionally to true local velocity (v ∝ 1/A)
      const velFactor = Math.min(2.6, Math.max(0.55, a1Scene / sm.area));
      tr.mesh.scale.set(0.65 + velFactor * 0.55, 1, 1);
    }

    // Rebuild live volume-conserving slug mesh when Continuous Slug mode is enabled
    if (this.options.continuousSlug && this.options.showPacket) {
      const v0 = Math.max(0, this.movingSlugVolStart);
      const v1 = Math.min(totalV, this.movingSlugVolStart + this.slugSampleVolume);
      if (v1 - v0 > 0.01) {
        const s0 = interpolateSample(this.pipeTable, 'vol', v0).s;
        const s1 = interpolateSample(this.pipeTable, 'vol', v1).s;
        const geo = buildPipeSegmentGeometry(this.pipeTable, s0, s1, 0.915, 22, true);
        if (!this.movingSlugMesh) {
          this.movingSlugMesh = new THREE.Mesh(geo, this.packetMat);
          this.movingSlugMesh.renderOrder = 2;
          this.movingSlugGroup.add(this.movingSlugMesh);
        } else {
          this.movingSlugMesh.geometry.dispose();
          this.movingSlugMesh.geometry = geo;
        }
        this.movingSlugMesh.visible = true;
      } else if (this.movingSlugMesh) {
        this.movingSlugMesh.visible = false;
      }
    }

    if (!this.container.hasAttribute('data-video')) this.renderer.render(this.scene, this.camera);

    // Project minimal Fig. 5.17 textbook symbol labels
    if (this.onLabels) {
      if (this.options.showLabels) {
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        this.onLabels(
          this.labelAnchors.map((a) => {
            const v = a.pos.clone().project(this.camera);
            return {
              id: a.id,
              label: a.label,
              x: (v.x * 0.5 + 0.5) * w,
              y: (-v.y * 0.5 + 0.5) * h,
              visible:
                v.z > -1 && v.z < 1 && v.x > -1.02 && v.x < 1.02 && v.y > -1.02 && v.y < 1.02,
              tone: a.tone,
            };
          }),
        );
      } else {
        this.onLabels([]);
      }
    }
  };

  public clearAnchor() {
    clearAnchor(this.scene);
  }

  public partAnchor(key: string) {
    const { y1, y2, r1 } = this.getPipeParams();
    const locations: Record<string, [number, number, number]> = {
      a1: [-PIPE_X_HALF + .25, y1, 0], a2: [PIPE_X_HALF - .25, y2, 0],
      height: [-PIPE_X_HALF, y1 / 2, .05], pipe: [0, (y1 + y2) / 2, 0],
      force: [-PIPE_X_HALF, y1, .05], packet: [-PIPE_X_HALF + .48, y1, 0],
      stand: [-PIPE_X_HALF + .85, y1 + r1, 0],
    };
    return partAnchor(this.scene, this.camera, key, locations[key]);
  }

  public pickPart(x: number, y: number) {
    return pickPart(this.scene, this.camera, x, y);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.stopFraming();
    this.controls.dispose();
    this.pmrem.dispose();
    this.waterFlowTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
