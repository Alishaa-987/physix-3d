import { clearAnchor, partAnchor, pickPart } from './pickPart';
import { frameApparatus } from './framing';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ARCHIMEDES_FLUIDS,
  type ArchimedesConfig,
  type ArchimedesResult,
  computeArchimedes,
} from '../physics/archimedesPhysics';

export type ArchimedesCameraPreset = 'textbook' | 'object' | 'scale' | 'angle';

export interface ArchimedesProjectedLabel {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  tone?: 'default' | 'force' | 'height' | 'packet' | 'energy';
}

export interface ArchimedesVisualOptions {
  showLabels: boolean;
  showVectors: boolean;
}

const CAMERA_PRESETS: Record<ArchimedesCameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  textbook: {
    pos: new THREE.Vector3(0.45, 1.55, 7.6),
    target: new THREE.Vector3(0.45, 1.05, 0.0),
  },
  object: {
    pos: new THREE.Vector3(-0.9, 1.55, 4.15),
    target: new THREE.Vector3(-0.8, 1.25, 0.0),
  },
  scale: {
    pos: new THREE.Vector3(2.1, 0.95, 3.25),
    target: new THREE.Vector3(1.8, 0.55, 0.0),
  },
  angle: {
    pos: new THREE.Vector3(4.1, 2.9, 6.2),
    target: new THREE.Vector3(0.4, 1.0, 0.0),
  },
};

function getFluidColor(rho: number): string {
  const nearest = ARCHIMEDES_FLUIDS.reduce((best, f) =>
    Math.abs(f.densityKgM3 - rho) < Math.abs(best.densityKgM3 - rho) ? f : best,
  );
  return nearest.colorHex;
}

export class ArchimedesSceneController {
  private container: HTMLElement;
  private stopFraming!: () => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private rafId = 0;
  private disposed = false;

  private config: ArchimedesConfig;
  private result: ArchimedesResult;
  private options: ArchimedesVisualOptions;

  private objMesh!: THREE.Mesh;
  private objMat!: THREE.MeshStandardMaterial;
  private tankWaterMat!: THREE.MeshPhysicalMaterial;
  private beakerWaterMesh!: THREE.Mesh;
  private beakerWaterMat!: THREE.MeshPhysicalMaterial;
  private spillStreamMesh!: THREE.Mesh;
  private spillDrops: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  private scaleCanvas!: HTMLCanvasElement;
  private scaleCtx!: CanvasRenderingContext2D;
  private scaleTex!: THREE.CanvasTexture;
  private vectorGroup = new THREE.Group();

  private displayObjCenterY = 1.6;
  private objVelY = 0;
  private displayBeakerFill = 0;
  private spillIntensity = 0;
  private lastSpillTarget = 0;
  private lastDisplayedGrams = -1;
  private lastTime = performance.now();

  private cameraLerp = {
    active: false,
    pos: CAMERA_PRESETS.textbook.pos.clone(),
    target: CAMERA_PRESETS.textbook.target.clone(),
  };

  private onLabels?: (labels: ArchimedesProjectedLabel[]) => void;

  private readonly TANK_X = -0.8;
  private readonly TANK_W = 2.0;
  private readonly TANK_D = 1.5;
  private readonly TANK_H = 2.15;
  private readonly FLOOR_Y = 0.06;
  private readonly WATER_SURFACE_Y = 1.72;
  private readonly SPOUT_TIP_X = 0.92;
  private readonly BEAKER_X = 1.78;
  private readonly SCALE_TOP_Y = 0.28;

  constructor(
    container: HTMLElement,
    initialConfig: ArchimedesConfig,
    initialOptions: ArchimedesVisualOptions,
    onLabels?: (labels: ArchimedesProjectedLabel[]) => void,
  ) {
    this.container = container;
    this.config = { ...initialConfig };
    this.options = { ...initialOptions };
    this.result = computeArchimedes(initialConfig);
    this.onLabels = onLabels;
    this.displayBeakerFill = this.result.displacedVolumeLiters;
    this.lastSpillTarget = this.result.displacedVolumeLiters;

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
      35,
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
    this.controls.maxDistance = 13.5;
    this.controls.addEventListener('start', () => {
      this.cameraLerp.active = false;
    });

    this.setupLighting();
    this.buildEurekaRig();
    this.scene.add(this.vectorGroup);

    this.displayObjCenterY = this.computeTargetObjY();
    this.updateScaleLCD(this.result.displacedMassGrams);

    this.stopFraming = frameApparatus(this.container, this.camera, this.renderer, 41);
    this.animate();
  }

  private setupLighting(): void {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2c5', 1.15));
    const key = new THREE.DirectionalLight('#ffffff', 1.38);
    key.position.set(4.5, 8.2, 7.8);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#f4f1ec', 0.65);
    rim.position.set(-4.8, 3.8, 3.0);
    this.scene.add(rim);
  }

  private buildEurekaRig(): void {
    // Clean minimal reference table line (matches crisp textbook figure)
    const tableLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-3.6, 0.0, 0),
        new THREE.Vector3(3.6, 0.0, 0),
      ]),
      new THREE.LineBasicMaterial({ color: '#916843' }),
    );
    this.scene.add(tableLine);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#f4f1ec',
      roughness: 0.05,
      metalness: 0.0,
      transparent: true,
      opacity: 0.2,
      clearcoat: 1.0,
      ior: 1.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const fColor = getFluidColor(this.config.fluidDensityKgM3);
    this.tankWaterMat = new THREE.MeshPhysicalMaterial({
      color: fColor,
      roughness: 0.1,
      metalness: 0.0,
      transparent: true,
      opacity: 0.42,
      ior: 1.33,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.beakerWaterMat = new THREE.MeshPhysicalMaterial({
      color: fColor,
      roughness: 0.1,
      metalness: 0.0,
      transparent: true,
      opacity: 0.6,
      ior: 1.33,
    });

    // Clean thin glass base for Eureka tank
    const tankBase = new THREE.Mesh(
      new THREE.BoxGeometry(this.TANK_W + 0.04, this.FLOOR_Y, this.TANK_D + 0.04),
      new THREE.MeshStandardMaterial({ color: '#DEC59D', roughness: 0.45, metalness: 0.25 }),
    );
    tankBase.position.set(this.TANK_X, this.FLOOR_Y / 2, 0);
    tankBase.userData.part = 'tank';
    this.scene.add(tankBase);

    // Water volume inside Eureka tank filled up to the spout
    const waterH = this.WATER_SURFACE_Y - this.FLOOR_Y;
    const tankWater = new THREE.Mesh(
      new THREE.BoxGeometry(this.TANK_W - 0.04, waterH, this.TANK_D - 0.04),
      this.tankWaterMat,
    );
    tankWater.position.set(this.TANK_X, this.FLOOR_Y + waterH / 2, 0);
    tankWater.renderOrder = 1;
    tankWater.userData.part = 'liquid';
    this.scene.add(tankWater);

    // Water meniscus line
    const meniscus = new THREE.Mesh(
      new THREE.PlaneGeometry(this.TANK_W - 0.03, this.TANK_D - 0.03),
      new THREE.MeshBasicMaterial({ color: '#FFEDBF', transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    meniscus.rotation.x = -Math.PI / 2;
    meniscus.position.set(this.TANK_X, this.WATER_SURFACE_Y, 0);
    meniscus.renderOrder = 2;
    meniscus.userData.part = 'liquid';
    this.scene.add(meniscus);

    // Clean transparent Eureka tank glass walls with crisp hairline edges (no chunky black bars!)
    const tankGeo = new THREE.BoxGeometry(this.TANK_W, this.TANK_H, this.TANK_D);
    const tankEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(tankGeo),
      new THREE.LineBasicMaterial({ color: '#37474f' }),
    );
    tankEdges.position.set(this.TANK_X, this.FLOOR_Y + this.TANK_H / 2, 0);
    tankEdges.userData.part = 'tank';
    this.scene.add(tankEdges);

    const wallThick = 0.025;
    const front = new THREE.Mesh(new THREE.BoxGeometry(this.TANK_W, this.TANK_H, wallThick), glassMat);
    front.position.set(this.TANK_X, this.FLOOR_Y + this.TANK_H / 2, this.TANK_D / 2);
    front.renderOrder = 4;
    const back = front.clone();
    back.position.z = -this.TANK_D / 2;
    const left = new THREE.Mesh(new THREE.BoxGeometry(wallThick, this.TANK_H, this.TANK_D), glassMat);
    left.position.set(this.TANK_X - this.TANK_W / 2, this.FLOOR_Y + this.TANK_H / 2, 0);
    left.renderOrder = 4;
    const right = left.clone();
    right.position.x = this.TANK_X + this.TANK_W / 2;
    for (const wall of [front, back, left, right]) wall.userData.part = 'tank';
    this.scene.add(front, back, left, right);

    // Crisp glass overflow spout
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(this.TANK_X + this.TANK_W / 2 - 0.02, this.WATER_SURFACE_Y - 0.04, 0),
      new THREE.Vector3(this.TANK_X + this.TANK_W / 2 + 0.35, this.WATER_SURFACE_Y - 0.08, 0),
      new THREE.Vector3(this.SPOUT_TIP_X, this.WATER_SURFACE_Y - 0.24, 0),
    ]);
    const spoutMesh = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 20, 0.08, 16, false), glassMat);
    spoutMesh.renderOrder = 4;
    spoutMesh.userData.part = 'spout';
    this.scene.add(spoutMesh);

    // Animated spilling water arc + droplets
    const spillCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(this.SPOUT_TIP_X - 0.02, this.WATER_SURFACE_Y - 0.24, 0),
      new THREE.Vector3(this.SPOUT_TIP_X + 0.42, this.WATER_SURFACE_Y - 0.38, 0),
      new THREE.Vector3(this.BEAKER_X - 0.14, this.WATER_SURFACE_Y - 0.92, 0),
      new THREE.Vector3(this.BEAKER_X - 0.06, this.SCALE_TOP_Y + 0.25, 0),
    ]);
    this.spillStreamMesh = new THREE.Mesh(
      new THREE.TubeGeometry(spillCurve, 28, 0.044, 12, false),
      new THREE.MeshPhysicalMaterial({ color: fColor, transparent: true, opacity: 0.72, roughness: 0.08 }),
    );
    this.spillStreamMesh.visible = false;
    this.spillStreamMesh.userData.part = 'spout';
    this.scene.add(this.spillStreamMesh);

    const dropGeo = new THREE.SphereGeometry(0.042, 10, 10);
    const dropMat = new THREE.MeshBasicMaterial({ color: '#FFEDBF', transparent: true, opacity: 0.85 });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat);
      m.visible = false;
      this.scene.add(m);
      this.spillDrops.push({ mesh: m, phase: i / 8 });
    }

    // Object block with crisp textbook edge outline
    this.objMat = new THREE.MeshStandardMaterial({
      color: this.result.objectColorHex,
      roughness: 0.45,
      metalness: this.config.objectDensityKgM3 > 1900 ? 0.82 : 0.08,
    });
    const objGeo = new THREE.BoxGeometry(0.76, 0.76, 0.76);
    this.objMesh = new THREE.Mesh(objGeo, this.objMat);
    this.objMesh.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(objGeo),
        new THREE.LineBasicMaterial({ color: '#37474f', transparent: true, opacity: 0.5 }),
      ),
    );
    this.objMesh.position.set(this.TANK_X, this.WATER_SURFACE_Y, 0);
    this.objMesh.renderOrder = 3;
    this.objMesh.userData.part = 'block';
    this.scene.add(this.objMesh);

    // Clean sleek Digital Weighing Scale beneath overflow spout
    const scaleBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, this.SCALE_TOP_Y - 0.03, 1.32),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, metalness: 0.12 }),
    );
    scaleBody.position.set(this.BEAKER_X, (this.SCALE_TOP_Y - 0.03) / 2, 0);
    scaleBody.userData.part = 'scale';
    this.scene.add(scaleBody);

    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 0.036, 36),
      new THREE.MeshStandardMaterial({ color: '#DEC59D', metalness: 0.85, roughness: 0.25 }),
    );
    pan.position.set(this.BEAKER_X, this.SCALE_TOP_Y, 0);
    pan.userData.part = 'scale';
    this.scene.add(pan);

    this.scaleCanvas = document.createElement('canvas');
    this.scaleCanvas.width = 512;
    this.scaleCanvas.height = 160;
    this.scaleCtx = this.scaleCanvas.getContext('2d')!;
    this.scaleTex = new THREE.CanvasTexture(this.scaleCanvas);
    this.scaleTex.colorSpace = THREE.SRGBColorSpace;
    this.scaleTex.anisotropy = 8;

    const lcdBezel = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 0.18, 0.035),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }),
    );
    lcdBezel.position.set(this.BEAKER_X, 0.125, 0.66);
    lcdBezel.userData.part = 'scale';
    this.scene.add(lcdBezel);

    const lcdScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.14),
      new THREE.MeshBasicMaterial({ map: this.scaleTex }),
    );
    lcdScreen.position.set(this.BEAKER_X, 0.125, 0.68);
    lcdScreen.userData.part = 'scale';
    this.scene.add(lcdScreen);

    // Small glass catch beaker with crisp edge lines
    const beakerH = 1.05;
    const beakerR = 0.46;
    const beakerGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(beakerR, beakerR, beakerH, 36, 1, true),
      glassMat,
    );
    beakerGlass.position.set(this.BEAKER_X, this.SCALE_TOP_Y + 0.02 + beakerH / 2, 0);
    beakerGlass.renderOrder = 4;
    beakerGlass.userData.part = 'beaker';
    this.scene.add(beakerGlass);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(beakerR, 0.014, 10, 36), new THREE.MeshBasicMaterial({ color: '#795232' }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(this.BEAKER_X, this.SCALE_TOP_Y + 0.02 + beakerH, 0);
    rim.userData.part = 'beaker';
    this.scene.add(rim);

    this.beakerWaterMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(beakerR - 0.025, beakerR - 0.025, 1.0, 32),
      this.beakerWaterMat,
    );
    this.beakerWaterMesh.position.set(this.BEAKER_X, this.SCALE_TOP_Y + 0.025, 0);
    this.beakerWaterMesh.renderOrder = 2;
    this.beakerWaterMesh.userData.part = 'beaker';
    this.scene.add(this.beakerWaterMesh);
  }

  private updateScaleLCD(grams: number): void {
    const rounded = Math.round(grams);
    if (rounded === this.lastDisplayedGrams) return;
    this.lastDisplayedGrams = rounded;
    const ctx = this.scaleCtx;
    ctx.fillStyle = '#FFDC8F';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#865423';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 152);
    ctx.fillStyle = '#182112';
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DISPLACED', 24, 42);
    ctx.font = 'bold 74px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${rounded.toFixed(0)} g`, 484, 118);
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${((grams / 1000) * 9.8).toFixed(2)} N`, 24, 116);
    this.scaleTex.needsUpdate = true;
  }

  private getObjSide(): number {
    return 0.56 + Math.pow(this.config.objectVolumeLiters, 1 / 3) * 0.22;
  }

  private computeTargetObjY(): number {
    const side = this.getObjSide();
    if (this.result.state === 'sinks') return this.FLOOR_Y + side / 2;
    if (this.result.state === 'neutral') return Math.max(this.FLOOR_Y + side / 2 + 0.2, this.WATER_SURFACE_Y - side * 0.65);
    return this.WATER_SURFACE_Y + side / 2 - this.result.submergedFraction * side;
  }

  public setCameraPreset(preset: ArchimedesCameraPreset): void {
    const p = CAMERA_PRESETS[preset];
    this.cameraLerp.pos.copy(p.pos);
    this.cameraLerp.target.copy(p.target);
    this.cameraLerp.active = true;
  }

  public update(config: ArchimedesConfig, options: ArchimedesVisualOptions): void {
    this.config = { ...config };
    this.options = { ...options };
    this.result = computeArchimedes(config);
    const fCol = getFluidColor(config.fluidDensityKgM3);
    this.tankWaterMat.color.set(fCol);
    this.beakerWaterMat.color.set(fCol);
    (this.spillStreamMesh.material as THREE.MeshPhysicalMaterial).color.set(fCol);
    this.objMat.color.set(this.result.objectColorHex);
    this.objMat.metalness = config.objectDensityKgM3 > 1900 ? 0.82 : 0.08;
    if (this.result.displacedVolumeLiters > this.lastSpillTarget + 0.02) this.spillIntensity = 1.0;
    this.lastSpillTarget = this.result.displacedVolumeLiters;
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

    const side = this.getObjSide();
    this.objMesh.scale.set(side / 0.76, side / 0.76, side / 0.76);
    const targetY = this.computeTargetObjY();
    const accel = (targetY - this.displayObjCenterY) * 28 - this.objVelY * 4.5;
    this.objVelY += accel * dt;
    this.displayObjCenterY = Math.max(this.FLOOR_Y + side / 2, this.displayObjCenterY + this.objVelY * dt);
    this.objMesh.position.y = this.displayObjCenterY;
    this.objMesh.rotation.z = this.result.state === 'floats' ? Math.sin(now * 0.002) * 0.018 : 0;

    this.spillIntensity = Math.max(0, this.spillIntensity - dt * 0.52);
    const spilling = this.spillIntensity > 0.05 || Math.abs(this.displayBeakerFill - this.result.displacedVolumeLiters) > 0.03;
    this.spillStreamMesh.visible = spilling;
    this.spillDrops.forEach((d) => {
      d.mesh.visible = spilling;
      if (spilling) {
        d.phase = (d.phase + dt * 1.9) % 1;
        const p = d.phase;
        d.mesh.position.set(
          this.SPOUT_TIP_X + p * (this.BEAKER_X - 0.08 - this.SPOUT_TIP_X),
          this.WATER_SURFACE_Y - 0.24 - p * p * 1.15,
          0,
        );
      }
    });

    this.displayBeakerFill += (this.result.displacedVolumeLiters - this.displayBeakerFill) * (1 - Math.exp(-5.0 * dt));
    const fillH = Math.max(0.03, Math.min(0.92, (this.displayBeakerFill / 1.6) * 0.88));
    this.beakerWaterMesh.scale.set(1, fillH, 1);
    this.beakerWaterMesh.position.y = this.SCALE_TOP_Y + 0.025 + fillH / 2;
    this.updateScaleLCD(this.result.displacedMassGrams * (this.displayBeakerFill / Math.max(0.001, this.result.displacedVolumeLiters)));

    // Exact textbook center-of-gravity force arrows (W down, F? up)
    while (this.vectorGroup.children.length > 0) this.vectorGroup.remove(this.vectorGroup.children[0]);
    if (this.options.showVectors) {
      const s = 0.032;
      const wLen = Math.max(0.32, Math.min(1.4, this.result.weightN * s + 0.2));
      const fbLen = Math.max(0.32, Math.min(1.4, this.result.buoyantForceN * s + 0.2));
      const wArrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(this.TANK_X - 0.06, this.displayObjCenterY, 0.44),
        wLen,
        0xb91c1c,
        0.18,
        0.11,
      );
      const fbArrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(this.TANK_X + 0.06, this.displayObjCenterY, 0.44),
        fbLen,
        0x9E430E,
        0.18,
        0.11,
      );
      wArrow.userData.part = 'w';
      fbArrow.userData.part = 'fb';
      this.vectorGroup.add(wArrow, fbArrow);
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
        }> = [
          {
            id: 'w',
            label: 'W',
            pos: new THREE.Vector3(this.TANK_X - 0.28, this.displayObjCenterY - 0.52, 0.48),
            tone: 'force',
          },
          {
            id: 'fb',
            label: 'F?',
            pos: new THREE.Vector3(this.TANK_X + 0.28, this.displayObjCenterY + 0.56, 0.48),
            tone: 'energy',
          },
          {
            id: 'vdisp',
            label: 'V????',
            pos: new THREE.Vector3(this.BEAKER_X, this.SCALE_TOP_Y + 1.24, 0.14),
            tone: 'packet',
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
    this.scaleTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
