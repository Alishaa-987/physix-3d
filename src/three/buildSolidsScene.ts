import { clearAnchor, partAnchor, pickPart } from './pickPart';
import { frameApparatus } from './framing';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  type SolidClassId,
  type SolidsConfig,
  type SolidsResult,
  computeSolidState,
} from '../physics/solidsPhysics';

export type SolidsCameraPreset = 'textbook' | 'unitcell' | 'angle';

export interface SolidsProjectedLabel {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  tone?: 'default' | 'force' | 'height' | 'packet' | 'energy';
}

export interface SolidsVisualOptions {
  showLabels: boolean;
  showBonds: boolean;
  showUnitCell: boolean;
}

const CAMERA_PRESETS: Record<SolidsCameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  textbook: {
    pos: new THREE.Vector3(0.0, 0.35, 6.2),
    target: new THREE.Vector3(0.0, 0.0, 0.0),
  },
  unitcell: {
    pos: new THREE.Vector3(1.85, 1.35, 3.1),
    target: new THREE.Vector3(0.55, 0.45, 0.45),
  },
  angle: {
    pos: new THREE.Vector3(4.2, 2.8, 5.2),
    target: new THREE.Vector3(0.0, 0.0, 0.0),
  },
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface AtomNode {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  driftPhase: THREE.Vector3;
  driftFreq: THREE.Vector3;
}

export class SolidsSceneController {
  private container: HTMLElement;
  private stopFraming!: () => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private rafId = 0;
  private disposed = false;

  private config: SolidsConfig;
  private result: SolidsResult;
  private options: SolidsVisualOptions;

  private latticeGroup = new THREE.Group();
  private bondGroup = new THREE.Group();
  private unitCellGroup = new THREE.Group();

  private atoms: AtomNode[] = [];
  private polymerCurves: THREE.CatmullRomCurve3[] = [];
  private polymerMeshes: THREE.Mesh[] = [];
  private lastTime = performance.now();
  private elapsed = 0;

  private cameraLerp = {
    active: false,
    pos: CAMERA_PRESETS.textbook.pos.clone(),
    target: CAMERA_PRESETS.textbook.target.clone(),
  };

  private onLabels?: (labels: SolidsProjectedLabel[]) => void;

  constructor(
    container: HTMLElement,
    initialConfig: SolidsConfig,
    initialOptions: SolidsVisualOptions,
    onLabels?: (labels: SolidsProjectedLabel[]) => void,
  ) {
    this.container = container;
    this.config = { ...initialConfig };
    this.options = { ...initialOptions };
    this.result = computeSolidState(initialConfig);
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

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = this.pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();

    this.camera = new THREE.PerspectiveCamera(
      41,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.08,
      80,
    );
    this.camera.position.copy(CAMERA_PRESETS.textbook.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.target.copy(CAMERA_PRESETS.textbook.target);
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 13.0;
    this.controls.addEventListener('start', () => {
      this.cameraLerp.active = false;
    });

    this.scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2c5', 1.15));
    const key = new THREE.DirectionalLight('#ffffff', 1.42);
    key.position.set(4.5, 7.5, 8.0);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#f4f1ec', 0.65);
    rim.position.set(-4.5, 3.0, 4.0);
    this.scene.add(rim);

    this.scene.add(this.latticeGroup);
    this.bondGroup.userData.part = 'bond';
    this.scene.add(this.bondGroup);
    this.scene.add(this.unitCellGroup);

    this.rebuildStructure(initialConfig.solidClass);
    this.stopFraming = frameApparatus(this.container, this.camera, this.renderer, 36);
    this.animate();
  }

  private clearGroup(grp: THREE.Group): void {
    while (grp.children.length > 0) {
      const ch = grp.children[0];
      grp.remove(ch);
      if (ch instanceof THREE.Mesh || ch instanceof THREE.Line || ch instanceof THREE.LineSegments) {
        ch.geometry?.dispose();
      }
    }
  }

  private rebuildStructure(kind: SolidClassId): void {
    this.latticeGroup.userData.part = kind === 'polymeric' ? 'chain' : 'dis';
    this.unitCellGroup.userData.part = kind === 'polymeric' ? 'crys' : 'uc';
    this.clearGroup(this.latticeGroup);
    this.clearGroup(this.bondGroup);
    this.clearGroup(this.unitCellGroup);
    this.atoms = [];
    this.polymerCurves = [];
    this.polymerMeshes = [];

    const rand = mulberry32(kind === 'crystalline' ? 11 : kind === 'amorphous' ? 77 : 99);
    const bondMat = new THREE.MeshStandardMaterial({ color: '#D19C5A', roughness: 0.45, metalness: 0.25 });

    if (kind === 'crystalline') {
      // Exact 4x4x4 NaCl-style cubic crystal lattice (long-range periodic order)
      const n = 4;
      const step = 0.72;
      const offset = ((n - 1) * step) / 2;
      const naMat = new THREE.MeshStandardMaterial({ color: '#37474f', roughness: 0.22, metalness: 0.35 });
      const clMat = new THREE.MeshStandardMaterial({ color: '#cfd8dc', roughness: 0.24, metalness: 0.28 });
      const naGeo = new THREE.SphereGeometry(0.145, 22, 22);
      const clGeo = new THREE.SphereGeometry(0.19, 22, 22);

      const grid: THREE.Vector3[][][] = [];
      for (let ix = 0; ix < n; ix++) {
        grid[ix] = [];
        for (let iy = 0; iy < n; iy++) {
          grid[ix][iy] = [];
          for (let iz = 0; iz < n; iz++) {
            const p = new THREE.Vector3(ix * step - offset, iy * step - offset, iz * step - offset);
            grid[ix][iy][iz] = p;
            const isNa = (ix + iy + iz) % 2 === 0;
            const mesh = new THREE.Mesh(isNa ? naGeo : clGeo, isNa ? naMat : clMat);
            mesh.position.copy(p);
            mesh.userData.part = isNa ? 'sodium' : 'chloride';
            this.latticeGroup.add(mesh);
            this.atoms.push({
              mesh,
              basePos: p.clone(),
              driftPhase: new THREE.Vector3(rand() * 6.28, rand() * 6.28, rand() * 6.28),
              driftFreq: new THREE.Vector3(1.2 + rand() * 0.8, 1.1 + rand() * 0.8, 1.3 + rand() * 0.8),
            });
          }
        }
      }

      // Bond rods along crystal axes
      const cylGeo = new THREE.CylinderGeometry(0.025, 0.025, step, 8);
      for (let ix = 0; ix < n; ix++) {
        for (let iy = 0; iy < n; iy++) {
          for (let iz = 0; iz < n; iz++) {
            const p = grid[ix][iy][iz];
            if (ix + 1 < n) {
              const b = new THREE.Mesh(cylGeo, bondMat);
              b.rotation.z = Math.PI / 2;
              b.position.copy(p).add(new THREE.Vector3(step / 2, 0, 0));
              this.bondGroup.add(b);
            }
            if (iy + 1 < n) {
              const b = new THREE.Mesh(cylGeo, bondMat);
              b.position.copy(p).add(new THREE.Vector3(0, step / 2, 0));
              this.bondGroup.add(b);
            }
            if (iz + 1 < n) {
              const b = new THREE.Mesh(cylGeo, bondMat);
              b.rotation.x = Math.PI / 2;
              b.position.copy(p).add(new THREE.Vector3(0, 0, step / 2));
              this.bondGroup.add(b);
            }
          }
        }
      }

      // Highlighted Unit Cell wireframe cube on upper-right corner
      const ucGeo = new THREE.BoxGeometry(step, step, step);
      const ucWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(ucGeo),
        new THREE.LineBasicMaterial({ color: '#90a4ae' }),
      );
      ucWire.position.set(offset - step / 2, offset - step / 2, offset - step / 2);
      this.unitCellGroup.add(ucWire);
    } else if (kind === 'amorphous') {
      // Disordered random glass network (no long-range order, short-range neighbors only)
      const count = 48;
      const pts: THREE.Vector3[] = [];
      let tries = 0;
      while (pts.length < count && tries < 2000) {
        tries++;
        const cand = new THREE.Vector3(
          (rand() - 0.5) * 2.75,
          (rand() - 0.5) * 2.55,
          (rand() - 0.5) * 2.4,
        );
        if (pts.every((q) => q.distanceTo(cand) > 0.58)) {
          pts.push(cand);
        }
      }

      const siMat = new THREE.MeshStandardMaterial({ color: '#9e1c1c', roughness: 0.25, metalness: 0.25 });
      const oMat = new THREE.MeshStandardMaterial({ color: '#795232', roughness: 0.3, metalness: 0.2 });
      const geoA = new THREE.SphereGeometry(0.16, 20, 20);
      const geoB = new THREE.SphereGeometry(0.13, 18, 18);

      pts.forEach((p, idx) => {
        const mesh = new THREE.Mesh(idx % 2 === 0 ? geoA : geoB, idx % 2 === 0 ? siMat : oMat);
        mesh.position.copy(p);
        this.latticeGroup.add(mesh);
        this.atoms.push({
          mesh,
          basePos: p.clone(),
          driftPhase: new THREE.Vector3(rand() * 6.28, rand() * 6.28, rand() * 6.28),
          driftFreq: new THREE.Vector3(1.1 + rand(), 1.0 + rand(), 1.2 + rand()),
        });
      });

      // Irregular nearest-neighbor bonds (short-range order!)
      const up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = pts[i].distanceTo(pts[j]);
          if (d < 0.94) {
            const b = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, d, 8), bondMat);
            b.position.copy(pts[i]).add(pts[j]).multiplyScalar(0.5);
            b.quaternion.setFromUnitVectors(up, pts[j].clone().sub(pts[i]).normalize());
            this.bondGroup.add(b);
          }
        }
      }
    } else {
      // Polymeric Solid: Long intertwined monomer chains with an ordered crystallite bundle + tangled amorphous coils
      const chainColors = ['#90a4ae', '#cfd8dc', '#90a4ae', '#37474f'];
      const beadGeo = new THREE.SphereGeometry(0.11, 16, 16);

      for (let c = 0; c < 4; c++) {
        const pts: THREE.Vector3[] = [];
        const yOff = (c - 1.5) * 0.42;
        const zOff = ((c % 2) - 0.5) * 0.55;
        for (let k = 0; k < 9; k++) {
          const x = -1.65 + (k / 8) * 3.3;
          // Middle section aligns neatly into a local crystallite; ends curl into tangled amorphous loops
          const inCrystallite = k >= 3 && k <= 5;
          const y = inCrystallite ? yOff * 0.65 : yOff + Math.sin(k * 1.4 + c * 1.7) * 0.52;
          const z = inCrystallite ? zOff * 0.65 : zOff + Math.cos(k * 1.2 + c * 2.1) * 0.52;
          pts.push(new THREE.Vector3(x, y, z));
        }

        const curve = new THREE.CatmullRomCurve3(pts);
        this.polymerCurves.push(curve);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: chainColors[c],
          roughness: 0.34,
          metalness: 0.15,
        });
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.048, 12, false), tubeMat);
        this.latticeGroup.add(tube);
        this.polymerMeshes.push(tube);

        // Monomer spheres along chain
        for (let m = 0; m <= 10; m++) {
          const p = curve.getPointAt(m / 10);
          const bead = new THREE.Mesh(beadGeo, tubeMat);
          bead.position.copy(p);
          this.latticeGroup.add(bead);
          this.atoms.push({
            mesh: bead,
            basePos: p.clone(),
            driftPhase: new THREE.Vector3(rand() * 6.28, rand() * 6.28, rand() * 6.28),
            driftFreq: new THREE.Vector3(0.9 + rand() * 0.6, 0.9 + rand() * 0.6, 0.9 + rand() * 0.6),
          });
        }
      }

      // Dashed frame highlighting the aligned "Crystallite Region" inside the polymer
      const crysBox = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.05, 1.35, 0.95)),
        new THREE.LineBasicMaterial({ color: '#90a4ae' }),
      );
      this.unitCellGroup.add(crysBox);
    }

    this.bondGroup.visible = this.options.showBonds;
    this.unitCellGroup.visible = this.options.showUnitCell;
  }

  public setCameraPreset(preset: SolidsCameraPreset): void {
    const p = CAMERA_PRESETS[preset];
    this.cameraLerp.pos.copy(p.pos);
    this.cameraLerp.target.copy(p.target);
    this.cameraLerp.active = true;
  }

  public update(config: SolidsConfig, options: SolidsVisualOptions): void {
    const classChanged = config.solidClass !== this.config.solidClass;
    this.config = { ...config };
    this.options = { ...options };
    this.result = computeSolidState(config);
    if (classChanged) {
      this.rebuildStructure(config.solidClass);
    } else {
      this.bondGroup.visible = options.showBonds && this.result.fluidity < 0.7;
      this.unitCellGroup.visible = options.showUnitCell && this.result.fluidity < 0.7;
    }
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    if (this.cameraLerp.active) {
      const k = 1 - Math.exp(-5.8 * dt);
      this.camera.position.lerp(this.cameraLerp.pos, k);
      this.controls.target.lerp(this.cameraLerp.target, k);
      if (this.camera.position.distanceTo(this.cameraLerp.pos) < 0.01) this.cameraLerp.active = false;
    }
    this.controls.update();

    // Animate thermal lattice vibrations + melting collapse when fluidity > 0
    const amp = this.result.vibrationAmp;
    const melt = this.result.fluidity;
    this.bondGroup.visible = this.options.showBonds && melt < 0.75;
    this.unitCellGroup.visible = this.options.showUnitCell && melt < 0.75;

    for (const a of this.atoms) {
      const vibX = Math.sin(this.elapsed * 18 * a.driftFreq.x + a.driftPhase.x) * amp * 0.35;
      const vibY = Math.cos(this.elapsed * 18 * a.driftFreq.y + a.driftPhase.y) * amp * 0.35;
      const vibZ = Math.sin(this.elapsed * 18 * a.driftFreq.z + a.driftPhase.z) * amp * 0.35;
      // When melted/softened, atoms drift away from fixed lattice sites!
      const driftX = Math.sin(this.elapsed * 1.4 * a.driftFreq.x + a.driftPhase.x) * melt * 0.75;
      const driftY = Math.cos(this.elapsed * 1.2 * a.driftFreq.y + a.driftPhase.y) * melt * 0.55 - melt * 0.35;
      const driftZ = Math.sin(this.elapsed * 1.3 * a.driftFreq.z + a.driftPhase.z) * melt * 0.65;
      a.mesh.position.set(
        a.basePos.x + vibX + driftX,
        a.basePos.y + vibY + driftY,
        a.basePos.z + vibZ + driftZ,
      );
    }

    if (!this.container.hasAttribute('data-video')) this.renderer.render(this.scene, this.camera);

    if (this.onLabels) {
      if (this.options.showLabels) {
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        const anchors: Array<{
          id: string;
          label: string;
          pos: THREE.Vector3;
          tone: 'default' | 'force' | 'height' | 'packet' | 'energy';
        }> = [];
        if (this.config.solidClass === 'crystalline') {
          anchors.push({ id: 'ord', label: 'Long-Range Order', pos: new THREE.Vector3(-0.85, 1.38, 0.2), tone: 'packet' });
          if (this.options.showUnitCell && melt < 0.75) {
            anchors.push({ id: 'uc', label: 'Unit Cell (a)', pos: new THREE.Vector3(0.85, 1.28, 0.85), tone: 'height' });
          }
        } else if (this.config.solidClass === 'amorphous') {
          anchors.push({ id: 'dis', label: 'No Long-Range Order', pos: new THREE.Vector3(0.0, 1.42, 0.2), tone: 'force' });
          anchors.push({ id: 'short', label: 'Short-Range Only', pos: new THREE.Vector3(-0.95, -1.15, 0.4), tone: 'default' });
        } else {
          anchors.push({ id: 'chain', label: 'Monomer Chain', pos: new THREE.Vector3(-1.35, 1.15, 0.2), tone: 'energy' });
          if (this.options.showUnitCell && melt < 0.75) {
            anchors.push({ id: 'crys', label: 'Crystallite Region', pos: new THREE.Vector3(0.0, 0.92, 0.48), tone: 'packet' });
          }
        }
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
    return partAnchor(this.scene, this.camera, key);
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
