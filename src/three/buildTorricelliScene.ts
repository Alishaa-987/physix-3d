import { clearAnchor, partAnchor, pickPart } from './pickPart';
import { frameApparatus } from './framing';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  type TorricelliConfig,
  type TorricelliResult,
  computeTorricelli,
} from '../physics/torricelliPhysics';

export type TorricelliCameraPreset = 'textbook' | 'orifice' | 'range' | 'angle';

export interface TorricelliProjectedLabel {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  tone?: 'default' | 'force' | 'height' | 'packet' | 'energy';
}

export interface TorricelliVisualOptions {
  playing: boolean;
  showLabels: boolean;
  showVectors: boolean;
  showSymmetricArc: boolean;
}

const CAMERA_PRESETS: Record<TorricelliCameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  textbook: {
    pos: new THREE.Vector3(0.75, 1.85, 8.85),
    target: new THREE.Vector3(0.65, 1.45, 0.0),
  },
  orifice: {
    pos: new THREE.Vector3(-0.35, 1.45, 3.85),
    target: new THREE.Vector3(-0.6, 1.25, 0.0),
  },
  range: {
    pos: new THREE.Vector3(1.1, 0.85, 5.2),
    target: new THREE.Vector3(0.95, 0.45, 0.0),
  },
  angle: {
    pos: new THREE.Vector3(4.2, 3.0, 7.6),
    target: new THREE.Vector3(0.65, 1.4, 0.0),
  },
};

function createVerticalBracket(x: number, yBot: number, yTop: number, z: number, color: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color });
  const dashed = new THREE.LineDashedMaterial({ color, dashSize: 0.09, gapSize: 0.06 });
  const l = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, yBot, z),
      new THREE.Vector3(x, yTop, z),
    ]),
    dashed,
  );
  l.computeLineDistances();
  g.add(l);

  const tick = 0.085;
  g.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x - tick, yTop, z),
        new THREE.Vector3(x + tick, yTop, z),
      ]),
      mat,
    ),
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x - tick, yBot, z),
        new THREE.Vector3(x + tick, yBot, z),
      ]),
      mat,
    ),
  );
  return g;
}

function createHorizontalBracket(x0: number, x1: number, y: number, z: number, color: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color });
  const tick = 0.08;
  g.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x0, y - tick, z),
        new THREE.Vector3(x0, y + tick, z),
        new THREE.Vector3(x0, y, z),
        new THREE.Vector3(x1, y, z),
        new THREE.Vector3(x1, y - tick, z),
        new THREE.Vector3(x1, y + tick, z),
      ]),
      mat,
    ),
  );
  return g;
}

export class TorricelliSceneController {
  private container: HTMLElement;
  private stopFraming!: () => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private rafId = 0;
  private disposed = false;

  private config: TorricelliConfig;
  private result: TorricelliResult;
  private options: TorricelliVisualOptions;

  private dynamicGroup = new THREE.Group();
  private flowGroup = new THREE.Group();
  private glassMat!: THREE.MeshPhysicalMaterial;
  private waterMat!: THREE.MeshPhysicalMaterial;
  private jetParticles: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  private lastTime = performance.now();

  private cameraLerp = {
    active: false,
    pos: CAMERA_PRESETS.textbook.pos.clone(),
    target: CAMERA_PRESETS.textbook.target.clone(),
  };

  private onLabels?: (labels: TorricelliProjectedLabel[]) => void;

  private readonly TANK_X = -1.65;
  private readonly TANK_R = 0.88;
  private readonly TANK_H_MAX = 3.85;
  private readonly SCALE = 1.0; // 1.0 m = 1.0 scene unit

  constructor(
    container: HTMLElement,
    initialConfig: TorricelliConfig,
    initialOptions: TorricelliVisualOptions,
    onLabels?: (labels: TorricelliProjectedLabel[]) => void,
  ) {
    this.container = container;
    this.config = { ...initialConfig };
    this.options = { ...initialOptions };
    this.result = computeTorricelli(initialConfig);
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
    this.scene.background = new THREE.Color('#FFF4D2');

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = this.pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();

    this.camera = new THREE.PerspectiveCamera(
      43,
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

    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: '#FFF4D2',
      roughness: 0.06,
      metalness: 0.0,
      transparent: true,
      opacity: 0.2,
      clearcoat: 1.0,
      ior: 1.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.waterMat = new THREE.MeshPhysicalMaterial({
      color: '#EE7022',
      roughness: 0.1,
      metalness: 0.0,
      transparent: true,
      opacity: 0.45,
      ior: 1.33,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2c5', 1.15));
    const key = new THREE.DirectionalLight('#ffffff', 1.4);
    key.position.set(4.5, 8.2, 8.0);
    this.scene.add(key);

    this.buildStaticTankShell();
    this.dynamicGroup.userData.part = 'head';
    this.scene.add(this.dynamicGroup);
    this.flowGroup.userData.part = 'jet';
    this.scene.add(this.flowGroup);

    this.initJetParticles();
    this.rebuildDynamic();

    this.stopFraming = frameApparatus(this.container, this.camera, this.renderer, 54);
    this.animate();
  }

  private buildStaticTankShell(): void {
    // Clean textbook ground reference datum line (y = 0)
    this.scene.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-3.3, 0, 0),
          new THREE.Vector3(4.5, 0, 0),
        ]),
        new THREE.LineBasicMaterial({ color: '#795232' }),
      ),
    );

    // Subtle ground range ruler tick marks along x from orifice
    const orificeX = this.TANK_X + this.TANK_R;
    for (let m = 0; m <= 4; m++) {
      const tx = orificeX + m * this.SCALE;
      this.scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(tx, -0.07, 0),
            new THREE.Vector3(tx, 0.07, 0),
          ]),
          new THREE.LineBasicMaterial({ color: '#916843' }),
        ),
      );
    }

    // Tall transparent cylindrical tank (open top!)
    const tankCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(this.TANK_R, this.TANK_R, this.TANK_H_MAX, 44, 1, true),
      this.glassMat,
    );
    tankCyl.position.set(this.TANK_X, this.TANK_H_MAX / 2, 0);
    tankCyl.renderOrder = 4;
    tankCyl.userData.part = 'tank';
    this.scene.add(tankCyl);

    // Crisp hairline edge lines for left/right tank walls + top/bottom rims
    const edgeMat = new THREE.LineBasicMaterial({ color: '#5B1A03' });
    [-this.TANK_R, this.TANK_R].forEach((ox) => {
      this.scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(this.TANK_X + ox, 0, 0),
            new THREE.Vector3(this.TANK_X + ox, this.TANK_H_MAX, 0),
          ]),
          edgeMat,
        ),
      );
    });
    const topRim = new THREE.Mesh(
      new THREE.TorusGeometry(this.TANK_R, 0.015, 10, 44),
      new THREE.MeshBasicMaterial({ color: '#5B1A03' }),
    );
    topRim.rotation.x = Math.PI / 2;
    topRim.position.set(this.TANK_X, this.TANK_H_MAX, 0);
    topRim.userData.part = 'tank';
    this.scene.add(topRim);

    const botFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(this.TANK_R, this.TANK_R, 0.05, 44),
      new THREE.MeshStandardMaterial({ color: '#DEC59D', roughness: 0.45 }),
    );
    botFloor.position.set(this.TANK_X, 0.025, 0);
    botFloor.userData.part = 'tank';
    this.scene.add(botFloor);
  }

  private initJetParticles(): void {
    const geo = new THREE.SphereGeometry(0.038, 10, 10);
    const mat = new THREE.MeshBasicMaterial({ color: '#FFEDBF', transparent: true, opacity: 0.9 });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(geo, mat);
      this.flowGroup.add(m);
      this.jetParticles.push({ mesh: m, phase: i / 24 });
    }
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

  private rebuildDynamic(): void {
    this.clearGroup(this.dynamicGroup);
    const h1 = this.result.h1M * this.SCALE;
    const h2 = this.result.h2M * this.SCALE;
    const orificeX = this.TANK_X + this.TANK_R;

    // 1. Water column inside tank filled to height h₁
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(this.TANK_R - 0.02, this.TANK_R - 0.02, h1, 40),
      this.waterMat,
    );
    water.position.set(this.TANK_X, h1 / 2, 0);
    water.renderOrder = 1;
    water.userData.part = 'liquid';
    this.dynamicGroup.add(water);

    const meniscus = new THREE.Mesh(
      new THREE.CircleGeometry(this.TANK_R - 0.015, 40),
      new THREE.MeshBasicMaterial({ color: '#FFE6AA', transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    meniscus.rotation.x = -Math.PI / 2;
    meniscus.position.set(this.TANK_X, h1, 0);
    meniscus.renderOrder = 2;
    meniscus.userData.part = 'surface';
    this.dynamicGroup.add(meniscus);

    // 2. Small circular orifice / nozzle at height h₂
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.14, 18),
      new THREE.MeshStandardMaterial({ color: '#795232', metalness: 0.8, roughness: 0.3 }),
    );
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(orificeX + 0.04, h2, 0);
    nozzle.userData.part = 'hole';
    this.dynamicGroup.add(nozzle);

    // 3. Exact parabolic water jet tube following x = v₂t, y = h₂ - ½gt²
    const curvePts = this.result.trajectory.map(
      (p) => new THREE.Vector3(orificeX + 0.06 + p.x * this.SCALE, p.y * this.SCALE, 0),
    );
    const jetCurve = new THREE.CatmullRomCurve3(curvePts);
    const jetMesh = new THREE.Mesh(
      new THREE.TubeGeometry(jetCurve, 44, 0.046, 12, false),
      new THREE.MeshPhysicalMaterial({ color: '#EE7022', transparent: true, opacity: 0.72, roughness: 0.08 }),
    );
    jetMesh.userData.part = 'jet';
    this.dynamicGroup.add(jetMesh);

    // Impact ring on ground showing exact range R
    const impactX = orificeX + 0.06 + this.result.rangeRM * this.SCALE;
    const impactDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 20),
      new THREE.MeshBasicMaterial({ color: '#5B1A03', transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
    );
    impactDot.rotation.x = -Math.PI / 2;
    impactDot.position.set(impactX, 0.008, 0);
    impactDot.userData.part = 'r';
    this.dynamicGroup.add(impactDot);

    // 4. Optional ghost symmetric orifice arc (h₂ ↔ h₁ - h₂ hits the exact same range R!)
    if (this.options.showSymmetricArc && Math.abs(this.result.symmetricHoleH2M - this.result.h2M) > 0.14) {
      const symPts = this.result.symTrajectory.map(
        (p) => new THREE.Vector3(orificeX + 0.06 + p.x * this.SCALE, p.y * this.SCALE, 0),
      );
      const symLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(symPts),
        new THREE.LineDashedMaterial({ color: 0xA44612, dashSize: 0.1, gapSize: 0.08 }),
      );
      symLine.computeLineDistances();
      symLine.userData.part = 'r';
      this.dynamicGroup.add(symLine);
    }

    // 5. Exact textbook double-headed dimension lines: h₁, h₂, (h₁ - h₂), and range R
    if (this.options.showVectors) {
      this.dynamicGroup.add(createVerticalBracket(this.TANK_X - this.TANK_R - 0.34, 0, h1, 0.05, 0x7c3512));
      this.dynamicGroup.add(createVerticalBracket(this.TANK_X - this.TANK_R - 0.72, h2, h1, 0.05, 0x5B1A03));
      this.dynamicGroup.add(createVerticalBracket(orificeX + 0.24, 0, h2, 0.05, 0x795232));
      this.dynamicGroup.add(createHorizontalBracket(orificeX + 0.06, impactX, -0.22, 0.05, 0xA44612));

      // Horizontal efflux velocity arrow v₂ at orifice
      const vLen = Math.min(1.45, 0.38 + this.result.effluxSpeedMs * 0.14);
      this.dynamicGroup.add(
        new THREE.ArrowHelper(
          new THREE.Vector3(1, 0, 0),
          new THREE.Vector3(orificeX + 0.08, h2 + 0.12, 0.12),
          vLen,
          0x9e1c1c,
          0.18,
          0.1,
        ),
      );
    }
  }

  public setCameraPreset(preset: TorricelliCameraPreset): void {
    const p = CAMERA_PRESETS[preset];
    this.cameraLerp.pos.copy(p.pos);
    this.cameraLerp.target.copy(p.target);
    this.cameraLerp.active = true;
  }

  public update(config: TorricelliConfig, options: TorricelliVisualOptions): void {
    const dirty =
      config.h1M !== this.config.h1M ||
      config.h2M !== this.config.h2M ||
      options.showVectors !== this.options.showVectors ||
      options.showSymmetricArc !== this.options.showSymmetricArc;
    this.config = { ...config };
    this.options = { ...options };
    this.result = computeTorricelli(config);
    if (dirty) this.rebuildDynamic();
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

    const orificeX = this.TANK_X + this.TANK_R + 0.06;
    const tFlight = Math.max(0.1, this.result.flightTimeS);
    const speedAnim = this.options.playing ? 0.65 + this.result.effluxSpeedMs * 0.09 : 0;

    for (const p of this.jetParticles) {
      p.phase = (p.phase + speedAnim * dt) % 1;
      const t = p.phase * tFlight;
      p.mesh.position.set(
        orificeX + this.result.effluxSpeedMs * t * this.SCALE,
        Math.max(0, this.result.h2M - 0.5 * 9.8 * t * t) * this.SCALE,
        0,
      );
    }

    if (!this.container.hasAttribute('data-video')) this.renderer.render(this.scene, this.camera);

    if (this.onLabels) {
      if (this.options.showLabels) {
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        const h1 = this.result.h1M * this.SCALE;
        const h2 = this.result.h2M * this.SCALE;
        const impactX = orificeX + this.result.rangeRM * this.SCALE;

        const anchors: Array<{
          id: string;
          label: string;
          pos: THREE.Vector3;
          tone: 'default' | 'force' | 'height' | 'packet' | 'energy';
        }> = [
          { id: 'v1', label: 'P₀, v₁ ≈ 0', pos: new THREE.Vector3(this.TANK_X, h1 + 0.24, 0.12), tone: 'default' },
          { id: 'h1', label: 'h₁', pos: new THREE.Vector3(this.TANK_X - this.TANK_R - 0.34, h1 * 0.5, 0.1), tone: 'height' },
          { id: 'hdepth', label: 'h = h₁−h₂', pos: new THREE.Vector3(this.TANK_X - this.TANK_R - 0.85, (h1 + h2) * 0.5, 0.1), tone: 'packet' },
          { id: 'h2', label: 'h₂', pos: new THREE.Vector3(orificeX + 0.36, h2 * 0.5, 0.1), tone: 'default' },
          { id: 'v2', label: 'v₂', pos: new THREE.Vector3(orificeX + 0.72, h2 + 0.28, 0.14), tone: 'force' },
          { id: 'r', label: `R = ${this.result.rangeRM.toFixed(2)} m`, pos: new THREE.Vector3((orificeX + impactX) * 0.5, -0.38, 0.12), tone: 'energy' },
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
    const { h1M, h2M, rangeRM } = this.result;
    const hole = this.TANK_X + this.TANK_R;
    const locations: Record<string, [number, number, number]> = {
      head: [this.TANK_X - this.TANK_R - .72, (h1M + h2M) / 2, .05],
      height: [hole + .24, h2M / 2, .05], jet: [hole + rangeRM / 2, .75 * h2M, 0],
      tank: [this.TANK_X - this.TANK_R, h1M / 2, 0],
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
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
