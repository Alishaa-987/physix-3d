import { clearAnchor, partAnchor, pickPart } from './pickPart';
import { frameApparatus } from './framing';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  VENTURI_FLUIDS,
  type VenturiConfig,
  type VenturiResult,
  computeVenturi,
} from '../physics/venturiPhysics';
import { createBrushedMetalMaps } from './textures';

export type VenturiCameraPreset = 'textbook' | 'throat' | 'manometers' | 'angle';

export interface VenturiProjectedLabel {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  tone?: 'default' | 'force' | 'height' | 'packet' | 'energy';
}

export interface VenturiVisualOptions {
  playing: boolean;
  showLabels: boolean;
  showVectors: boolean;
}

const CAMERA_PRESETS: Record<VenturiCameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  textbook: {
    pos: new THREE.Vector3(0.0, 1.85, 8.85),
    target: new THREE.Vector3(0.0, 1.65, 0.0),
  },
  throat: {
    pos: new THREE.Vector3(0.0, 1.05, 3.65),
    target: new THREE.Vector3(0.0, 0.9, 0.0),
  },
  manometers: {
    pos: new THREE.Vector3(-0.75, 2.55, 5.15),
    target: new THREE.Vector3(-0.95, 2.25, 0.0),
  },
  angle: {
    pos: new THREE.Vector3(4.1, 2.85, 7.1),
    target: new THREE.Vector3(0.0, 1.6, 0.0),
  },
};

const PIPE_X_HALF = 3.25;
const PIPE_Y = 0.9;
const SEG_U = 88;
const SEG_V = 40;
const BASE_R = 0.06;
const R_PER_CM = 0.088;

interface VenturiSample {
  x: number;
  s: number;
  radius: number;
  area: number;
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Exact textbook horizontal Venturi tube profile: Wide -> Smooth Throat -> Wide */
function evalVenturiRadius(x: number, rWide: number, rThroat: number): number {
  const ax = Math.abs(x);
  if (ax <= 0.42) return rThroat;
  if (ax >= 1.92) return rWide;
  return rThroat + (rWide - rThroat) * smoothstep(0.42, 1.92, ax);
}

function buildVenturiTable(rWide: number, rThroat: number): VenturiSample[] {
  const samples: VenturiSample[] = [];
  const n = 220;
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const x = -PIPE_X_HALF + f * PIPE_X_HALF * 2;
    const radius = evalVenturiRadius(x, rWide, rThroat);
    samples.push({ x, s: f * PIPE_X_HALF * 2, radius, area: Math.PI * radius * radius });
  }
  return samples;
}

function sampleVenturi(table: VenturiSample[], s: number): VenturiSample {
  const maxS = PIPE_X_HALF * 2;
  const idx = Math.min(table.length - 1, Math.round((Math.max(0, Math.min(maxS, s)) / maxS) * (table.length - 1)));
  return table[idx];
}

function buildVenturiTubeGeo(rWide: number, rThroat: number, scale: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= SEG_U; i++) {
    const f = i / SEG_U;
    const x = -PIPE_X_HALF + f * PIPE_X_HALF * 2;
    const r = evalVenturiRadius(x, rWide, rThroat) * scale;
    for (let j = 0; j <= SEG_V; j++) {
      const ang = (j / SEG_V) * Math.PI * 2;
      positions.push(x, PIPE_Y + Math.cos(ang) * r, Math.sin(ang) * r);
      uvs.push(f * 3.0, j / SEG_V);
    }
  }
  const stride = SEG_V + 1;
  for (let i = 0; i < SEG_U; i++) {
    for (let j = 0; j < SEG_V; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createWaterStreakTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FFE6AA';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * 256;
    const x = (i * 97) % 512;
    const len = 70 + (i % 6) * 24;
    const grad = ctx.createLinearGradient(x, y, x + len, y);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, i % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(91,26,3,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, len, 2.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVerticalArrow(x: number, yBot: number, yTop: number, z: number, color: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color });
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, yBot, z), new THREE.Vector3(x, yTop, z)]), mat));
  if (yTop - yBot > 0.14) {
    const head = 0.085;
    g.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x - 0.055, yTop - head, z),
          new THREE.Vector3(x, yTop, z),
          new THREE.Vector3(x + 0.055, yTop - head, z),
        ]),
        mat,
      ),
    );
    g.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x - 0.055, yBot + head, z),
          new THREE.Vector3(x, yBot, z),
          new THREE.Vector3(x + 0.055, yBot + head, z),
        ]),
        mat,
      ),
    );
  }
  return g;
}

export class VenturiSceneController {
  private container: HTMLElement;
  private stopFraming!: () => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private rafId = 0;
  private disposed = false;

  private config: VenturiConfig;
  private result: VenturiResult;
  private options: VenturiVisualOptions;
  private table: VenturiSample[] = [];

  private dynamicGroup = new THREE.Group();
  private flowGroup = new THREE.Group();
  private dimGroup = new THREE.Group();
  private vectorGroup = new THREE.Group();

  private glassMat!: THREE.MeshPhysicalMaterial;
  private outlineMat!: THREE.MeshBasicMaterial;
  private waterTex!: THREE.CanvasTexture;
  private waterMat!: THREE.MeshPhysicalMaterial;
  private brassMat!: THREE.MeshStandardMaterial;
  private rimMat!: THREE.MeshStandardMaterial;

  private manometerLiq1!: THREE.Mesh;
  private manometerLiq2!: THREE.Mesh;
  private tracers: Array<{ mesh: THREE.Mesh; s: number; radialFrac: number; angle: number }> = [];

  private lastTime = performance.now();
  private highlightLight!: THREE.PointLight;
  private highlightRing!: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  private highlightUntil = 0;
  private cameraLerp = {
    active: false,
    pos: CAMERA_PRESETS.textbook.pos.clone(),
    target: CAMERA_PRESETS.textbook.target.clone(),
  };

  private onLabels?: (labels: VenturiProjectedLabel[]) => void;
  private readonly WIDE_TAP_X = -2.28;
  private readonly THROAT_TAP_X = 0.0;
  private readonly MANO_TUBE_H = 2.35;

  constructor(
    container: HTMLElement,
    initialConfig: VenturiConfig,
    initialOptions: VenturiVisualOptions,
    onLabels?: (labels: VenturiProjectedLabel[]) => void,
  ) {
    this.container = container;
    this.config = { ...initialConfig };
    this.options = { ...initialOptions };
    this.result = computeVenturi(initialConfig);
    this.onLabels = onLabels;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // Clean bright textbook paper backdrop
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f4f1ec');
    this.highlightLight = new THREE.PointLight('#90a4ae', 0, 3.4, 2);
    this.highlightLight.position.set(this.WIDE_TAP_X, PIPE_Y, 0.65);
    this.scene.add(this.highlightLight);
    this.highlightRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.022, 12, 48),
      new THREE.MeshBasicMaterial({ color: '#90a4ae', transparent: true, opacity: 0, depthWrite: false }),
    );
    this.highlightRing.rotation.y = Math.PI / 2;
    this.scene.add(this.highlightRing);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = this.pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();

    this.camera = new THREE.PerspectiveCamera(
      33,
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
    this.controls.maxDistance = 15.0;
    this.controls.addEventListener('start', () => {
      this.cameraLerp.active = false;
    });

    this.initMaterials();
    this.setupLighting();

    this.dynamicGroup.userData.part = 'venturiTube';
    this.scene.add(this.dynamicGroup);
    this.flowGroup.userData.part = 'venturiTube';
    this.scene.add(this.flowGroup);
    this.dimGroup.userData.part = 'dh';
    this.scene.add(this.dimGroup);
    this.vectorGroup.userData.part = 'venturiTube';
    this.scene.add(this.vectorGroup);

    this.rebuildVenturi();
    this.initTracers();

    this.stopFraming = frameApparatus(this.container, this.camera, this.renderer, 48);
    this.animate();
  }

  private initMaterials(): void {
    const brass = createBrushedMetalMaps([202, 168, 92], 55, false);
    this.brassMat = new THREE.MeshStandardMaterial({
      map: brass.map,
      roughnessMap: brass.roughnessMap,
      metalness: 0.85,
      roughness: 0.3,
    });
    this.rimMat = new THREE.MeshStandardMaterial({
      color: '#815838',
      metalness: 0.78,
      roughness: 0.32,
    });
    this.outlineMat = new THREE.MeshBasicMaterial({ color: '#37474f', transparent: true, opacity: 0.45 });
    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: '#f4f1ec',
      roughness: 0.06,
      metalness: 0.0,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1.0,
      ior: 1.48,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    this.waterTex = createWaterStreakTex();
    const fl = VENTURI_FLUIDS[this.config.fluidId];
    this.waterMat = new THREE.MeshPhysicalMaterial({
      color: fl.colorHex,
      map: this.waterTex,
      roughness: 0.14,
      metalness: 0.0,
      transparent: true,
      opacity: 0.48,
      ior: 1.33,
      depthWrite: false,
      side: THREE.FrontSide,
    });
  }

  private setupLighting(): void {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2c5', 1.15));
    const key = new THREE.DirectionalLight('#ffffff', 1.4);
    key.position.set(4.0, 8.0, 8.5);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#f4f1ec', 0.65);
    rim.position.set(-5.0, 3.0, 4.0);
    this.scene.add(rim);
  }

  private clearGroup(grp: THREE.Group): void {
    while (grp.children.length > 0) {
      const ch = grp.children[0];
      grp.remove(ch);
      if (ch instanceof THREE.Mesh || ch instanceof THREE.Line) {
        ch.geometry?.dispose();
      }
    }
  }

  private getRadii(): { rWide: number; rThroat: number } {
    return {
      rWide: BASE_R + this.config.r1Cm * R_PER_CM,
      rThroat: BASE_R + Math.min(this.config.r1Cm - 0.3, this.config.r2Cm) * R_PER_CM,
    };
  }

  private rebuildVenturi(): void {
    this.clearGroup(this.dynamicGroup);
    this.clearGroup(this.dimGroup);
    this.clearGroup(this.vectorGroup);

    const { rWide, rThroat } = this.getRadii();
    this.table = buildVenturiTable(rWide, rThroat);
    const fl = VENTURI_FLUIDS[this.config.fluidId];
    this.waterMat.color.set(fl.colorHex);

    // 1. Continuous ideal fluid inside Venturi tube
    const inner = new THREE.Mesh(buildVenturiTubeGeo(rWide, rThroat, 0.92), this.waterMat);
    inner.renderOrder = 1;
    this.dynamicGroup.add(inner);

    // 2. Clean transparent glass Venturi tube (matches textbook silhouette exactly)
    const outer = new THREE.Mesh(buildVenturiTubeGeo(rWide, rThroat, 1.0), this.glassMat);
    outer.renderOrder = 4;
    this.dynamicGroup.add(outer);

    // Crisp subtle top/bottom glass wall outline curves so tube reads clearly like a textbook figure
    [1, -1].forEach((sgn) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 72; i++) {
        const x = -PIPE_X_HALF + (i / 72) * PIPE_X_HALF * 2;
        const r = evalVenturiRadius(x, rWide, rThroat);
        pts.push(new THREE.Vector3(x, PIPE_Y + sgn * r, 0));
      }
      this.dynamicGroup.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: '#37474f' }),
        ),
      );
    });

    // Subtle centerline dashed axis
    const axis = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-PIPE_X_HALF - 0.15, PIPE_Y, 0),
        new THREE.Vector3(PIPE_X_HALF + 0.15, PIPE_Y, 0),
      ]),
      new THREE.LineDashedMaterial({ color: '#D19C5A', dashSize: 0.14, gapSize: 0.1 }),
    );
    axis.computeLineDistances();
    this.dynamicGroup.add(axis);

    // Clean inlet/outlet pipe rims (no distracting heavy industrial hardware)
    [-PIPE_X_HALF, PIPE_X_HALF].forEach((x) => {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(rWide + 0.025, 0.028, 12, 40), this.rimMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(x, PIPE_Y, 0);
      this.dynamicGroup.add(collar);
    });

    // Clean A? & A? cross-section indicator rings inside glass tube
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(rWide * 0.96, 0.012, 10, 36),
      new THREE.MeshBasicMaterial({ color: '#37474f', transparent: true, opacity: 0.7 }),
    );
    ring1.rotation.y = Math.PI / 2;
    ring1.position.set(this.WIDE_TAP_X, PIPE_Y, 0);
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(rThroat * 0.96, 0.012, 10, 36),
      new THREE.MeshBasicMaterial({ color: '#9e1c1c', transparent: true, opacity: 0.7 }),
    );
    ring2.rotation.y = Math.PI / 2;
    ring2.position.set(this.THROAT_TAP_X, PIPE_Y, 0);
    this.dynamicGroup.add(ring1, ring2);

    // 3. Clean vertical glass manometer tubes with etched glass graduation ticks (no blocky yellow cards!)
    const addManometer = (x: number, rPipe: number) => {
      const tapY = PIPE_Y + rPipe;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.09, 20), this.brassMat);
      collar.position.set(x, tapY + 0.03, 0);
      this.dynamicGroup.add(collar);

      const tubeBaseY = tapY + 0.06;
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, this.MANO_TUBE_H, 24, 1, true),
        this.glassMat,
      );
      tube.position.set(x, tubeBaseY + this.MANO_TUBE_H / 2, 0);
      tube.renderOrder = 4;
      tube.userData.part = x === this.WIDE_TAP_X ? 'p1' : 'p2';
      this.dynamicGroup.add(tube);

      // Subtle vertical glass edge lines matching printed diagram
      [-0.09, 0.09].forEach((ox) => {
        this.dynamicGroup.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(x + ox, tubeBaseY, 0),
              new THREE.Vector3(x + ox, tubeBaseY + this.MANO_TUBE_H, 0),
            ]),
            new THREE.LineBasicMaterial({ color: '#795232' }),
          ),
        );
      });

      // Clean etched horizontal graduation ticks directly on the glass tube
      for (let i = 1; i <= 12; i++) {
        const ty = tubeBaseY + (i / 13) * this.MANO_TUBE_H;
        const w = i % 3 === 0 ? 0.055 : 0.032;
        this.dynamicGroup.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(x - 0.09, ty, 0.092),
              new THREE.Vector3(x - 0.09 + w, ty, 0.092),
            ]),
            new THREE.LineBasicMaterial({ color: '#37474f', transparent: true, opacity: 0.55 }),
          ),
        );
      }

      const liq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.0, 20),
        new THREE.MeshPhysicalMaterial({
          color: fl.colorHex,
          transparent: true,
          opacity: 0.72,
          roughness: 0.1,
        }),
      );
      liq.position.set(x, tubeBaseY, 0);
      liq.renderOrder = 2;
      liq.userData.part = x === this.WIDE_TAP_X ? 'p1' : 'p2';
      this.dynamicGroup.add(liq);
      return liq;
    };

    this.manometerLiq1 = addManometer(this.WIDE_TAP_X, rWide);
    this.manometerLiq2 = addManometer(this.THROAT_TAP_X, rThroat);

    // 4. Clean subtle laminar streamlines (3 curves matching textbook flow diagram)
    [-0.5, 0.0, 0.5].forEach((frac) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 72; i++) {
        const x = -PIPE_X_HALF + (i / 72) * PIPE_X_HALF * 2;
        const r = evalVenturiRadius(x, rWide, rThroat);
        pts.push(new THREE.Vector3(x, PIPE_Y + frac * r * 0.85, 0));
      }
      this.dynamicGroup.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }),
        ),
      );
    });

    // 5. Crisp velocity arrows v? (wide) and v? (throat)
    if (this.options.showVectors) {
      const v1Arrow = new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(-2.72, PIPE_Y - rWide - 0.16, 0.12),
        Math.min(0.95, 0.34 + this.result.v1Ms * 0.14),
        0x5B1A03,
        0.15,
        0.085,
      );
      const v2Arrow = new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(-0.55, PIPE_Y - rThroat - 0.16, 0.12),
        Math.min(1.38, 0.4 + this.result.v2Ms * 0.09),
        0x9e1c1c,
        0.17,
        0.095,
      );
      this.vectorGroup.add(v1Arrow, v2Arrow);
    }

    this.updateManometerHeights();
  }

  private getManometerTops(): { y1Top: number; y2Top: number } {
    const { rWide, rThroat } = this.getRadii();
    const maxScaleKPa = 180;
    const usable = this.MANO_TUBE_H - 0.14;
    const h1 = Math.max(0.12, Math.min(usable, (Math.max(0, this.result.p1KPa) / maxScaleKPa) * usable));
    const h2 = Math.max(0.05, Math.min(usable, (Math.max(0, this.result.p2KPa) / maxScaleKPa) * usable));
    return {
      y1Top: PIPE_Y + rWide + 0.06 + h1,
      y2Top: PIPE_Y + rThroat + 0.06 + h2,
    };
  }

  private updateManometerHeights(): void {
    if (!this.manometerLiq1 || !this.manometerLiq2) return;
    const { rWide, rThroat } = this.getRadii();
    const { y1Top, y2Top } = this.getManometerTops();
    const base1 = PIPE_Y + rWide + 0.06;
    const base2 = PIPE_Y + rThroat + 0.06;
    const h1 = Math.max(0.04, y1Top - base1);
    const h2 = Math.max(0.04, y2Top - base2);

    this.manometerLiq1.scale.set(1, h1, 1);
    this.manometerLiq1.position.y = base1 + h1 / 2;
    this.manometerLiq2.scale.set(1, h2, 1);
    this.manometerLiq2.position.y = base2 + h2 / 2;

    // Exact textbook ?h dashed horizontal guides & double-headed vertical arrow
    this.clearGroup(this.dimGroup);
    const midX = (this.WIDE_TAP_X + this.THROAT_TAP_X) * 0.5;
    const dashed = new THREE.LineDashedMaterial({ color: 0x5B1A03, dashSize: 0.09, gapSize: 0.06 });
    const l1 = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(this.WIDE_TAP_X + 0.09, y1Top, 0.06),
        new THREE.Vector3(midX + 0.14, y1Top, 0.06),
      ]),
      dashed,
    );
    l1.computeLineDistances();
    const l2 = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(midX - 0.14, y2Top, 0.06),
        new THREE.Vector3(this.THROAT_TAP_X - 0.09, y2Top, 0.06),
      ]),
      dashed,
    );
    l2.computeLineDistances();
    this.dimGroup.add(l1, l2);
    this.dimGroup.add(createVerticalArrow(midX, Math.min(y1Top, y2Top), Math.max(y1Top, y2Top), 0.06, 0xA44612));
  }

  private initTracers(): void {
    const geo = new THREE.CapsuleGeometry(0.017, 0.17, 4, 10);
    geo.rotateZ(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92 });
    const totalS = PIPE_X_HALF * 2;
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 3; j++) {
        const mesh = new THREE.Mesh(geo, mat);
        this.flowGroup.add(mesh);
        this.tracers.push({
          mesh,
          s: ((i + j * 0.25) / 16) * totalS,
          radialFrac: j === 0 ? 0 : 0.52,
          angle: j === 1 ? 0 : Math.PI,
        });
      }
    }
  }

  public setCameraPreset(preset: VenturiCameraPreset): void {
    const p = CAMERA_PRESETS[preset];
    this.cameraLerp.pos.copy(p.pos);
    this.cameraLerp.target.copy(p.target);
    this.cameraLerp.active = true;
  }

  /** Optional derivation hook: pulse the inlet or throat without touching React state. */
  public highlightPart(partId: string, durationMs: number): void {
    const positions: Record<string, [number, number, number]> = {
      inlet: [this.WIDE_TAP_X, PIPE_Y + 0.18, 0.65],
      throat: [this.THROAT_TAP_X, PIPE_Y + 0.12, 0.65],
      'pressure-inlet': [this.WIDE_TAP_X, PIPE_Y + 1.25, 0.65],
      'pressure-throat': [this.THROAT_TAP_X, PIPE_Y + 1.25, 0.65],
    };
    const position = positions[partId];
    if (!position) return;
    this.highlightLight.position.set(...position);
    this.highlightRing.position.set(position[0], PIPE_Y, 0.1);
    this.highlightRing.scale.setScalar(partId === 'inlet' ? 1.18 : 0.82);
    this.highlightUntil = performance.now() + Math.max(120, durationMs);
  }

  /** Move the camera to the apparatus zone that supplies the current term. */
  public focusPart(partId: string, _durationMs: number): void {
    if (partId === 'throat' || partId === 'pressure-throat') this.setCameraPreset('throat');
    else if (partId === 'inlet' || partId === 'pressure-inlet') this.setCameraPreset('textbook');
    else this.setCameraPreset('textbook');
  }

  public update(config: VenturiConfig, options: VenturiVisualOptions): void {
    const geomDirty =
      config.r2Cm !== this.config.r2Cm ||
      config.r1Cm !== this.config.r1Cm ||
      config.fluidId !== this.config.fluidId ||
      Math.abs(config.v1Ms - this.config.v1Ms) > 0.01;
    this.config = { ...config };
    this.options = { ...options };
    this.result = computeVenturi(config);
    if (geomDirty) {
      this.rebuildVenturi();
    } else {
      this.updateManometerHeights();
      this.vectorGroup.visible = options.showVectors;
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
      if (this.camera.position.distanceTo(this.cameraLerp.pos) < 0.01) this.cameraLerp.active = false;
    }
    this.controls.update();

    const highlightRemaining = this.highlightUntil - now;
    const pulse = highlightRemaining > 0 ? 0.62 + Math.sin(now * 0.018) * 0.38 : 0;
    this.highlightLight.intensity = 1.45 * pulse;
    this.highlightRing.material.opacity = highlightRemaining > 0 ? 0.2 + pulse * 0.62 : 0;
    if (highlightRemaining > 0) this.highlightRing.scale.multiplyScalar(0.999 + pulse * 0.001);

    const totalS = PIPE_X_HALF * 2;
    const { rWide } = this.getRadii();
    const aWide = Math.PI * rWide * rWide;
    const qVisual = aWide * (0.42 + this.result.v1Ms * 0.56);

    if (this.options.playing) {
      this.waterTex.offset.x -= (0.14 + this.result.v1Ms * 0.14) * dt;
      for (const tr of this.tracers) {
        const sm = sampleVenturi(this.table, tr.s);
        tr.s += (qVisual / sm.area) * dt;
        if (tr.s > totalS) tr.s -= totalS;
      }
    }

    for (const tr of this.tracers) {
      const sm = sampleVenturi(this.table, tr.s);
      const rr = sm.radius * tr.radialFrac * 0.85;
      tr.mesh.position.set(sm.x, PIPE_Y + Math.cos(tr.angle) * rr, Math.sin(tr.angle) * rr);
      const velFactor = Math.min(2.6, Math.max(0.6, aWide / sm.area));
      tr.mesh.scale.set(0.62 + velFactor * 0.55, 1, 1);
    }

    if (!this.container.hasAttribute('data-video')) this.renderer.render(this.scene, this.camera);

    if (this.onLabels) {
      if (this.options.showLabels) {
        const { y1Top, y2Top } = this.getManometerTops();
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        const anchors: Array<{
          id: string;
          label: string;
          pos: THREE.Vector3;
          tone: 'default' | 'force' | 'height' | 'packet' | 'energy';
        }> = [
          {
            id: 'a1',
            label: 'A?, v?',
            pos: new THREE.Vector3(this.WIDE_TAP_X, PIPE_Y - rWide - 0.34, 0.14),
            tone: 'packet',
          },
          {
            id: 'a2',
            label: 'A?, v?',
            pos: new THREE.Vector3(this.THROAT_TAP_X, PIPE_Y - 0.5, 0.14),
            tone: 'force',
          },
          {
            id: 'p1',
            label: 'P?',
            pos: new THREE.Vector3(this.WIDE_TAP_X, y1Top + 0.2, 0.12),
            tone: 'packet',
          },
          {
            id: 'p2',
            label: 'P?',
            pos: new THREE.Vector3(this.THROAT_TAP_X, y2Top + 0.2, 0.12),
            tone: 'force',
          },
          {
            id: 'dh',
            label: `?h = ${this.result.deltaHCm.toFixed(1)} cm`,
            pos: new THREE.Vector3((this.WIDE_TAP_X + this.THROAT_TAP_X) / 2, (y1Top + y2Top) / 2, 0.15),
            tone: 'energy',
          },
        ];
        this.onLabels(
          anchors.map((a) => {
            const v = a.pos.clone().project(this.camera);
            return {
              id: a.id,
              label: a.label,
              x: (v.x * 0.5 + 0.5) * w,
              y: (-v.y * 0.5 + 0.5) * h,
              visible: v.z > -1 && v.z < 1,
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
    const locations: Record<string, [number, number, number]> = {
      a1: [this.WIDE_TAP_X, PIPE_Y, 0], a2: [this.THROAT_TAP_X, PIPE_Y, 0],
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
    this.waterTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
