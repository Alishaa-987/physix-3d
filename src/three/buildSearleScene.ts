import { clearAnchor, partAnchor, pickPart } from './pickPart';
import { frameApparatus } from './framing';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  WIRE_MATERIALS,
  type WireMaterialId,
  computeBubbleOffset,
} from '../physics/searlePhysics';
import {
  createBrushedMetalMaps,
  createCastIronMaps,
  createCircularScaleTexture,
  createKnurlBumpMap,
  createMeterRuleTexture,
  createPitchScaleTexture,
  createWeightLabelTexture,
} from './textures';

export type CameraPresetId = 'full' | 'level' | 'micrometer' | 'weights';

export interface CalloutAnchor {
  id: string;
  label: string;
  sublabel?: string;
  worldPos: THREE.Vector3;
  align: 'left' | 'right';
}

export interface ProjectedCallout {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  visible: boolean;
  align: 'left' | 'right';
}

export interface SceneVisualState {
  materialId: WireMaterialId;
  wireDiameterMm: number;
  wireLengthM: number;
  slottedCount: number;
  micrometerMm: number;
  wireExtensionMm: number;
  jitterMm: number;
  stressRatio: number; // 0..1.2 relative to proportional/ultimate limit
  pastProportionalLimit: boolean;
  isSnapped: boolean;
  showVectors: boolean;
  showLabels: boolean;
  showStressHeatmap: boolean;
}

const CAMERA_PRESETS: Record<CameraPresetId, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  full: {
    pos: new THREE.Vector3(0.0, 0.45, 8.6),
    target: new THREE.Vector3(0.0, 0.25, 0.0),
  },
  level: {
    pos: new THREE.Vector3(-0.08, 0.56, 2.38),
    target: new THREE.Vector3(-0.05, 0.22, 0.16),
  },
  micrometer: {
    pos: new THREE.Vector3(1.42, -0.35, 1.98),
    target: new THREE.Vector3(0.68, -0.45, 0.12),
  },
  weights: {
    pos: new THREE.Vector3(2.1, -1.65, 3.65),
    target: new THREE.Vector3(0.62, -2.05, 0.0),
  },
};

function createChamferedBoxGeo(w: number, h: number, d: number, bevel = 0.028): THREE.ExtrudeGeometry {
  const hw = w / 2 - bevel;
  const hh = h / 2 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d - bevel * 2,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  return geo;
}

/** Realistic radially slotted brass weight disc matching FSc college labs */
function createSlottedWeightGeo(radius: number, thickness: number, slotW: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const halfSlot = slotW / 2;
  const slotAngle = Math.asin(halfSlot / radius);

  // Outer arc starting just past the right slot edge
  shape.absarc(0, 0, radius, slotAngle, Math.PI * 2 - slotAngle, false);
  // Go inward along bottom side of slot
  shape.lineTo(halfSlot * 0.4, -halfSlot);
  // Rounded inner bore around central hanger rod
  shape.absarc(0, 0, halfSlot, -Math.PI / 2, Math.PI / 2, true);
  // Back outward along top side of slot
  shape.lineTo(Math.cos(slotAngle) * radius, halfSlot);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.016,
    bevelThickness: 0.016,
    curveSegments: 40,
  });
  geo.rotateX(-Math.PI / 2); // Lie flat in XZ plane, thickness up +Y
  geo.translate(0, -thickness / 2, 0);
  return geo;
}

function createForgedHookGeo(radius = 0.085, tube = 0.021): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  pts.push(new THREE.Vector3(0, 0.14, 0));
  pts.push(new THREE.Vector3(0, 0.04, 0));
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 1.45;
    pts.push(new THREE.Vector3(Math.sin(a) * radius, -Math.cos(a) * radius - 0.03, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 24, tube, 10, false);
}

export class SearleSceneController {
  private container: HTMLElement;
  private stopFraming!: () => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private rafId = 0;
  private disposed = false;

  // Dynamic rig references
  private support = new THREE.Group();
  private refWire!: THREE.Mesh;
  private expWireTop!: THREE.Mesh;
  private expWireBot!: THREE.Mesh;
  private frameAGroup!: THREE.Group;
  private frameBGroup!: THREE.Group;
  private levelPivotGroup!: THREE.Group;
  private bubbleMesh!: THREE.Mesh;
  private microScrewGroup!: THREE.Group;
  private microDrumMesh!: THREE.Mesh;
  private microHitMesh!: THREE.Mesh;
  private hangerHitMesh!: THREE.Mesh;
  private slottedMeshes: THREE.Group[] = [];
  private slottedAnimY: number[] = [];
  private slottedVelY: number[] = [];
  private vectorGroup!: THREE.Group;
  private forceArrow!: THREE.ArrowHelper;
  private extArrow!: THREE.ArrowHelper;
  private pointerIndex!: THREE.Mesh;

  // Materials updated dynamically
  private wireMaterial!: THREE.MeshStandardMaterial;
  private expWireMat!: THREE.MeshStandardMaterial;

  // State & smoothing
  private state: SceneVisualState;
  private displayFrameADrop = 0;
  private frameADropVel = 0;
  private displayBubbleOffset = 0;
  private displayMicroMm = 0;
  private cameraLerp: { targetPos: THREE.Vector3; targetLook: THREE.Vector3; active: boolean } = {
    targetPos: CAMERA_PRESETS.full.pos.clone(),
    targetLook: CAMERA_PRESETS.full.target.clone(),
    active: false,
  };
  private lastTime = performance.now();
  private clockElapsed = 0;

  // Callout anchors
  private callouts: CalloutAnchor[] = [];
  private onCallouts?: (items: ProjectedCallout[]) => void;
  private onMicrometerDrag?: (deltaMm: number) => void;
  private onHangerTap?: () => void;

  // Direct 3D drag state for rotating the micrometer wheel
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private draggingMicro = false;
  private lastDragY = 0;
  private pointerDownPos = { x: 0, y: 0 };

  // Fixed geometry coordinates
  private readonly WIRE_SPACING = 1.36;
  private readonly TOP_CHUCK_Y = 4.35;
  private readonly FRAME_BASE_Y = 0.25;
  private readonly FRAME_H = 2.15;
  private readonly BENCH_Y = -3.65;
  private readonly DISC_THICKNESS = 0.145;
  private readonly DISC_RADIUS = 0.34;
  private readonly PIVOT_X = -0.37; // Right side of Frame B
  private readonly PIVOT_Y = 0.22;
  private readonly EXP_TIP_X = 0.68; // Center of Frame A (micrometer tip)

  constructor(
    container: HTMLElement,
    initialState: SceneVisualState,
    callbacks?: {
      onCallouts?: (items: ProjectedCallout[]) => void;
      onMicrometerDrag?: (deltaMm: number) => void;
      onHangerTap?: () => void;
    },
  ) {
    this.container = container;
    this.state = { ...initialState };
    this.onCallouts = callbacks?.onCallouts;
    this.onMicrometerDrag = callbacks?.onMicrometerDrag;
    this.onHangerTap = callbacks?.onHangerTap;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // Clean bright textbook paper backdrop matching all experiments
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f4f1ec');

    // Studio HDRI reflections via PMREM RoomEnvironment (zero network fetch!)
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = this.pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      66,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.05,
      80,
    );
    this.camera.position.copy(CAMERA_PRESETS.full.pos);

    // Controls (smooth touch + mouse orbit)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.target.copy(CAMERA_PRESETS.full.target);
    this.controls.minDistance = 0.95;
    this.controls.maxDistance = 12.5;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.panSpeed = 0.7;
    this.controls.addEventListener('start', () => {
      this.cameraLerp.active = false;
    });

    this.setupLighting();
    this.buildLabEnvironment();
    this.buildApparatus();
    this.setupCalloutAnchors();
    this.bindEvents();
    this.applyMaterial(initialState.materialId);
    this.animate();
  }

  private setupLighting(): void {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2c5', 1.15));
    const key = new THREE.DirectionalLight('#ffffff', 1.55);
    key.position.set(5.2, 7.6, 7.2);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#f4f1ec', 0.72);
    rim.position.set(-4.8, 2.2, 2.6);
    this.scene.add(rim);
  }

  private buildLabEnvironment(): void {
    // Clean minimal baseline rule line (no cluttered props or dark walls!)
    const floorLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-4.2, this.BENCH_Y, 0),
        new THREE.Vector3(4.2, this.BENCH_Y, 0),
      ]),
      new THREE.LineBasicMaterial({ color: '#916843' }),
    );
    this.scene.add(floorLine);

    // Vertical wooden Meter Rule mounted cleanly behind the wires for gauge length L
    const ruleTex = createMeterRuleTexture();
    const ruleMat = new THREE.MeshStandardMaterial({
      map: ruleTex,
      roughness: 0.56,
      metalness: 0.05,
    });
    const ruleSideMat = new THREE.MeshStandardMaterial({ color: '#a07c49', roughness: 0.65 });
    const rule = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.1, 0.045), [
      ruleSideMat,
      ruleSideMat,
      ruleSideMat,
      ruleSideMat,
      ruleMat,
      ruleSideMat,
    ]);
    rule.position.set(-1.72, 1.9, -0.45);
    rule.userData.part = 'rule';
    this.scene.add(rule);
  }

  private buildApparatus(): void {
    const brassMaps = createBrushedMetalMaps([214, 178, 96], 21, true);
    const brassMat = new THREE.MeshStandardMaterial({
      map: brassMaps.map,
      roughnessMap: brassMaps.roughnessMap,
      bumpMap: brassMaps.bumpMap,
      bumpScale: 0.009,
      metalness: 0.92,
      roughness: 0.26,
    });
    const brassDarkMat = new THREE.MeshStandardMaterial({
      map: brassMaps.map,
      color: '#c7a454',
      metalness: 0.9,
      roughness: 0.34,
    });
    const chromeMaps = createBrushedMetalMaps([225, 229, 234], 44, false);
    const chromeMat = new THREE.MeshStandardMaterial({
      map: chromeMaps.map,
      roughnessMap: chromeMaps.roughnessMap,
      bumpMap: chromeMaps.bumpMap,
      bumpScale: 0.006,
      metalness: 0.96,
      roughness: 0.18,
    });
    const ironMaps = createCastIronMaps();
    const ironMat = new THREE.MeshStandardMaterial({
      map: ironMaps.map,
      bumpMap: ironMaps.bumpMap,
      roughnessMap: ironMaps.roughnessMap,
      bumpScale: 0.024,
      metalness: 0.72,
      roughness: 0.56,
    });
    const knurlMat = new THREE.MeshStandardMaterial({
      color: '#c9a653',
      bumpMap: createKnurlBumpMap(5, 2),
      bumpScale: 0.035,
      metalness: 0.9,
      roughness: 0.38,
    });

    // -----------------------------------------------------------------------
    // 1. Overhead Rigid Cast-Iron Wall Bracket & Pin-Vice Wire Chucks
    // -----------------------------------------------------------------------
    const supportGroup = this.support;
    // Wall flange plate
    const flange = new THREE.Mesh(createChamferedBoxGeo(2.85, 0.42, 0.16, 0.025), ironMat);
    flange.position.set(0, this.TOP_CHUCK_Y + 0.32, -1.56);
    flange.castShadow = true;
    flange.receiveShadow = true;
    supportGroup.add(flange);

    // 4 hex anchor bolts on flange
    const boltGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.09, 6);
    boltGeo.rotateX(Math.PI / 2);
    [-1.18, -0.45, 0.45, 1.18].forEach((bx) => {
      const bolt = new THREE.Mesh(boltGeo, chromeMat);
      bolt.position.set(bx, this.TOP_CHUCK_Y + 0.32, -1.46);
      supportGroup.add(bolt);
    });

    // Twin cantilevered I-beam arm extending forward to z = 0
    [-0.78, 0.78].forEach((ax) => {
      const arm = new THREE.Mesh(createChamferedBoxGeo(0.22, 0.24, 1.82, 0.02), ironMat);
      arm.position.set(ax, this.TOP_CHUCK_Y + 0.32, -0.68);
      arm.castShadow = true;
      supportGroup.add(arm);

      // Angled gusset strut for realism
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.48), ironMat);
      strut.position.set(ax, this.TOP_CHUCK_Y - 0.12, -1.04);
      strut.rotation.x = -0.58;
      strut.castShadow = true;
      supportGroup.add(strut);
    });

    // Rigid horizontal brass crossbeam holding the two wire chucks
    const crossBeam = new THREE.Mesh(createChamferedBoxGeo(2.25, 0.22, 0.36, 0.025), ironMat);
    crossBeam.position.set(0, this.TOP_CHUCK_Y + 0.28, 0);
    crossBeam.castShadow = true;
    supportGroup.add(crossBeam);

    // Left & Right Brass Pin-Vice Wire Chucks
    [-this.WIRE_SPACING / 2, this.WIRE_SPACING / 2].forEach((cx) => {
      const chuckBody = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.36, 28), brassMat);
      chuckBody.position.set(cx, this.TOP_CHUCK_Y + 0.08, 0);
      chuckBody.castShadow = true;
      supportGroup.add(chuckBody);

      const chuckNut = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.11, 6), brassDarkMat);
      chuckNut.position.set(cx, this.TOP_CHUCK_Y + 0.2, 0);
      supportGroup.add(chuckNut);

      const thumbScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 20), knurlMat);
      thumbScrew.rotation.z = Math.PI / 2;
      thumbScrew.position.set(cx + (cx < 0 ? -0.14 : 0.14), this.TOP_CHUCK_Y + 0.02, 0);
      supportGroup.add(thumbScrew);
    });
    supportGroup.userData.part = 'support';
    this.scene.add(supportGroup);

    // -----------------------------------------------------------------------
    // 2. Parallel Metal Wires (Reference Wire RS & Experimental Wire PQ)
    // -----------------------------------------------------------------------
    const initMat = WIRE_MATERIALS[this.state.materialId];
    this.wireMaterial = new THREE.MeshStandardMaterial({
      color: initMat.colorHex,
      metalness: initMat.metalness,
      roughness: initMat.roughness,
    });
    this.expWireMat = this.wireMaterial.clone();

    const wireUnitGeo = new THREE.CylinderGeometry(1, 1, 1, 16);
    this.refWire = new THREE.Mesh(wireUnitGeo, this.wireMaterial);
    this.refWire.castShadow = true;
    this.refWire.userData.part = 'refwire';
    this.scene.add(this.refWire);

    this.expWireTop = new THREE.Mesh(wireUnitGeo, this.expWireMat);
    this.expWireTop.castShadow = true;
    this.expWireTop.userData.part = 'expwire';
    this.scene.add(this.expWireTop);

    this.expWireBot = new THREE.Mesh(wireUnitGeo, this.expWireMat);
    this.expWireBot.castShadow = true;
    this.expWireBot.userData.part = 'expwire';
    this.scene.add(this.expWireBot);

    // -----------------------------------------------------------------------
    // 3. Brass Frame B (Reference — Left) + 1.0 kg Dead Weight
    // -----------------------------------------------------------------------
    this.frameBGroup = this.createSingleBrassFrame(brassMat, brassDarkMat, chromeMat, knurlMat);
    this.frameBGroup.position.set(-this.WIRE_SPACING / 2, this.FRAME_BASE_Y, 0);
    this.frameBGroup.userData.part = 'frameb';
    this.scene.add(this.frameBGroup);

    // Dead Weight (1.0 kg) suspended from Frame B bottom hook
    const deadWtGroup = new THREE.Group();
    const deadHook = new THREE.Mesh(createForgedHookGeo(0.08, 0.02), brassMat);
    deadHook.position.set(0, -this.FRAME_H / 2 - 0.16, 0);
    deadWtGroup.add(deadHook);

    const deadLabel = createWeightLabelTexture('1.0 kg');
    const deadSideMat = new THREE.MeshStandardMaterial({
      map: ironMaps.map,
      bumpMap: ironMaps.bumpMap,
      bumpScale: 0.018,
      metalness: 0.78,
      roughness: 0.44,
    });
    const deadBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.68, 36), deadSideMat);
    deadBody.position.set(0, -this.FRAME_H / 2 - 0.62, 0);
    deadBody.castShadow = true;
    deadBody.receiveShadow = true;
    deadWtGroup.add(deadBody);

    const deadCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.04, 36),
      new THREE.MeshStandardMaterial({ map: deadLabel, metalness: 0.85, roughness: 0.3 }),
    );
    deadCap.position.set(0, -this.FRAME_H / 2 - 0.27, 0);
    deadWtGroup.add(deadCap);

    // Eye ring on top of dead weight
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 12, 24), brassMat);
    ring.position.set(0, -this.FRAME_H / 2 - 0.22, 0);
    deadWtGroup.add(ring);

    deadWtGroup.userData.part = 'deadwt';
    this.frameBGroup.add(deadWtGroup);

    // -----------------------------------------------------------------------
    // 4. Brass Frame A (Experimental — Right) + Micrometer Screw + Slotted Weights
    // -----------------------------------------------------------------------
    this.frameAGroup = this.createSingleBrassFrame(brassMat, brassDarkMat, chromeMat, knurlMat);
    this.frameAGroup.position.set(this.WIRE_SPACING / 2, this.FRAME_BASE_Y, 0);
    this.frameAGroup.userData.part = 'framea';
    this.scene.add(this.frameAGroup);

    // Horizontal loose stabilizing link bar behind frames (allows independent vertical slip)
    const linkBar = new THREE.Mesh(createChamferedBoxGeo(this.WIRE_SPACING + 0.04, 0.1, 0.06, 0.012), brassDarkMat);
    linkBar.position.set(0, this.FRAME_BASE_Y + 0.85, -0.2);
    linkBar.userData.part = 'level';
    this.scene.add(linkBar);

    // Knife-edge brass pivot bracket mounted on right face of Frame B
    const pivotBracket = new THREE.Mesh(createChamferedBoxGeo(0.18, 0.14, 0.24, 0.016), brassMat);
    pivotBracket.position.set(0.31, -0.03, 0.02);
    this.frameBGroup.add(pivotBracket);

    const pivotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 18), chromeMat);
    pivotPin.rotation.x = Math.PI / 2;
    pivotPin.position.set(0.34, -0.03, 0.02);
    this.frameBGroup.add(pivotPin);

    // -----------------------------------------------------------------------
    // 5. Micrometer Pitch Scale (10-0-10 mm) & Screw Assembly inside Frame A
    // -----------------------------------------------------------------------
    const pitchTex = createPitchScaleTexture();
    const pitchPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 1.08, 0.04),
      [
        brassDarkMat,
        brassDarkMat,
        brassDarkMat,
        brassDarkMat,
        new THREE.MeshStandardMaterial({ map: pitchTex, metalness: 0.72, roughness: 0.36 }),
        brassDarkMat,
      ],
    );
    // Placed right beside the rotating micrometer drum inside Frame A
    pitchPlate.position.set(-0.24, -0.18, 0.18);
    pitchPlate.castShadow = true;
    this.frameAGroup.add(pitchPlate);

    // Threaded brass nut bush fixed to Frame A bottom crossbar
    const nutBush = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 28), brassDarkMat);
    nutBush.position.set(0, -0.78, 0.02);
    this.frameAGroup.add(nutBush);

    // Moving micrometer screw assembly
    this.microScrewGroup = new THREE.Group();
    this.microScrewGroup.position.set(0, -0.45, 0.02);
    this.microScrewGroup.userData.part = 'micro';
    this.frameAGroup.add(this.microScrewGroup);

    // Externally threaded leadscrew shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.72, 24), brassMat);
    shaft.position.set(0, 0.24, 0);
    this.microScrewGroup.add(shaft);

    // Machined screw thread ridges for genuine close-up realism
    const threadGeo = new THREE.TorusGeometry(0.074, 0.011, 8, 24);
    threadGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 16; i++) {
      const tr = new THREE.Mesh(threadGeo, brassDarkMat);
      tr.position.set(0, -0.04 + i * 0.036, 0);
      this.microScrewGroup.add(tr);
    }

    // Hardened chrome hemispherical tip that supports the spirit level right arm
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 24, 16), chromeMat);
    tip.position.set(0, 0.62, 0);
    this.microScrewGroup.add(tip);

    // Silvered chrome 100-division Circular Scale Drum
    const circTex = createCircularScaleTexture();
    const drumSideMat = new THREE.MeshStandardMaterial({
      map: circTex,
      metalness: 0.78,
      roughness: 0.28,
    });
    const drumCapMat = new THREE.MeshStandardMaterial({
      color: '#cfd5dc',
      metalness: 0.9,
      roughness: 0.24,
    });
    this.microDrumMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 48), [
      drumSideMat,
      drumCapMat,
      drumCapMat,
    ]);
    this.microDrumMesh.position.set(0, -0.18, 0);
    this.microDrumMesh.castShadow = true;
    this.microScrewGroup.add(this.microDrumMesh);

    // Knurled brass thumbwheel beneath drum (rotate by dragging!)
    const knurlWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.22, 48), knurlMat);
    knurlWheel.position.set(0, -0.42, 0);
    knurlWheel.castShadow = true;
    this.microDrumMesh.add(knurlWheel);

    // Invisible slightly larger raycast target for easy mobile thumb dragging
    this.microHitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.78, 16),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.microHitMesh.position.set(0, -0.25, 0);
    this.microScrewGroup.add(this.microHitMesh);

    // Crisp fixed brass reference pointer reading circular drum & pitch edge
    this.pointerIndex = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 12), new THREE.MeshStandardMaterial({
      color: '#8f2419',
      metalness: 0.35,
      roughness: 0.4,
    }));
    this.pointerIndex.rotation.z = -Math.PI / 2;
    this.pointerIndex.position.set(-0.34, -0.62, 0.18);
    this.frameAGroup.add(this.pointerIndex);

    // -----------------------------------------------------------------------
    // 6. Hinged Borosilicate Glass Spirit Level with Floating Ethanol Bubble
    // -----------------------------------------------------------------------
    this.levelPivotGroup = new THREE.Group();
    this.levelPivotGroup.position.set(this.PIVOT_X, this.PIVOT_Y, 0.02);
    this.levelPivotGroup.userData.part = 'level';
    this.scene.add(this.levelPivotGroup);

    const cradleLen = this.EXP_TIP_X - this.PIVOT_X + 0.12;
    const cradleBase = new THREE.Mesh(createChamferedBoxGeo(cradleLen, 0.09, 0.24, 0.015), brassMat);
    cradleBase.position.set(cradleLen / 2 - 0.04, 0.0, 0);
    cradleBase.castShadow = true;
    this.levelPivotGroup.add(cradleBase);

    // Left & right brass end-caps gripping the glass vial
    const vialCenterX = (this.EXP_TIP_X - this.PIVOT_X) * 0.48;
    const vialLen = 0.76;
    const vialR = 0.092;
    [-vialLen / 2 - 0.03, vialLen / 2 + 0.03].forEach((ex) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(vialR + 0.018, vialR + 0.018, 0.09, 28), brassDarkMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(vialCenterX + ex, 0.115, 0);
      cap.castShadow = true;
      this.levelPivotGroup.add(cap);
    });

    // Inner fluorescent yellow-green ethanol spirit fluid
    const liquidGeo = new THREE.CylinderGeometry(vialR - 0.012, vialR - 0.012, vialLen, 28);
    liquidGeo.rotateZ(Math.PI / 2);
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: '#cfd8dc',
      roughness: 0.12,
      metalness: 0.0,
      transmission: 0.65,
      transparent: true,
      opacity: 0.88,
      ior: 1.36,
    });
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.position.set(vialCenterX, 0.115, 0);
    this.levelPivotGroup.add(liquidMesh);

    // Crisp glossy floating air bubble inside the glass vial
    const bubbleGeo = new THREE.CapsuleGeometry(0.048, 0.1, 14, 24);
    bubbleGeo.rotateZ(Math.PI / 2);
    const bubbleMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.05,
      metalness: 0.0,
      emissive: '#f4f1ec',
      emissiveIntensity: 0.55,
      clearcoat: 1.0,
    });
    this.bubbleMesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    this.bubbleMesh.position.set(vialCenterX, 0.155, 0.012);
    this.levelPivotGroup.add(this.bubbleMesh);

    // Outer borosilicate glass cylinder with realistic reflection
    const glassGeo = new THREE.CylinderGeometry(vialR, vialR, vialLen + 0.02, 32);
    glassGeo.rotateZ(Math.PI / 2);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#f2f9f2',
      roughness: 0.06,
      metalness: 0.0,
      transmission: 0.86,
      transparent: true,
      opacity: 0.42,
      ior: 1.48,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const glassVial = new THREE.Mesh(glassGeo, glassMat);
    glassVial.position.set(vialCenterX, 0.115, 0);
    this.levelPivotGroup.add(glassVial);

    // Two razor-sharp black reference null lines etched around center of glass vial
    const markGeo = new THREE.TorusGeometry(vialR + 0.003, 0.007, 10, 32);
    markGeo.rotateY(Math.PI / 2);
    const markMat = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.4 });
    [-0.105, 0.105].forEach((mx) => {
      const m = new THREE.Mesh(markGeo, markMat);
      m.position.set(vialCenterX + mx, 0.115, 0);
      this.levelPivotGroup.add(m);
    });

    // Subtle right contact foot touching micrometer hemispherical tip
    const contactFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.045, 20), chromeMat);
    contactFoot.position.set(this.EXP_TIP_X - this.PIVOT_X, -0.055, 0);
    this.levelPivotGroup.add(contactFoot);

    // -----------------------------------------------------------------------
    // 7. Experimental Weight Hanger (0.5 kg) + 12 Stackable Slotted Brass Discs
    // -----------------------------------------------------------------------
    const hangerGroup = new THREE.Group();
    const hangerHook = new THREE.Mesh(createForgedHookGeo(0.08, 0.02), brassMat);
    hangerHook.position.set(0, -this.FRAME_H / 2 - 0.16, 0);
    hangerGroup.add(hangerHook);

    // Vertical central steel rod
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.02, 20), chromeMat);
    rod.position.set(0, -this.FRAME_H / 2 - 1.24, 0);
    rod.castShadow = true;
    hangerGroup.add(rod);

    // Bottom hanger base disc (0.5 kg dead weight of hanger)
    const hangerBaseLabel = createWeightLabelTexture('0.5 kg');
    const hangerBase = new THREE.Mesh(new THREE.CylinderGeometry(this.DISC_RADIUS * 1.04, this.DISC_RADIUS * 1.06, 0.14, 36), [
      brassDarkMat,
      new THREE.MeshStandardMaterial({ map: hangerBaseLabel, metalness: 0.85, roughness: 0.28 }),
      brassDarkMat,
    ]);
    hangerBase.position.set(0, -this.FRAME_H / 2 - 2.24, 0);
    hangerBase.castShadow = true;
    hangerBase.receiveShadow = true;
    hangerGroup.add(hangerBase);

    // Invisible tap collider so clicking/tapping hanger adds a slotted weight
    this.hangerHitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 2.0, 14),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.hangerHitMesh.position.set(0, -this.FRAME_H / 2 - 1.4, 0);
    hangerGroup.add(this.hangerHitMesh);

    hangerGroup.userData.part = 'slotted';
    this.frameAGroup.add(hangerGroup);

    // Pre-build pool of 12 slotted 0.5 kg brass weights
    const slotGeo = createSlottedWeightGeo(this.DISC_RADIUS, this.DISC_THICKNESS, 0.115);
    const weightTopTex = createWeightLabelTexture('0.5 kg');
    const discFaceMat = new THREE.MeshStandardMaterial({
      map: weightTopTex,
      metalness: 0.88,
      roughness: 0.27,
    });
    for (let i = 0; i < 12; i++) {
      const grp = new THREE.Group();
      const mesh = new THREE.Mesh(slotGeo, [brassMat, discFaceMat]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Alternating slot angle slightly like real lab stacking
      grp.rotation.y = (i % 4) * 0.45 - 0.35;
      grp.add(mesh);
      grp.visible = i < this.state.slottedCount;
      const restY = -this.FRAME_H / 2 - 2.1 + i * (this.DISC_THICKNESS + 0.008);
      grp.position.set(0, restY, 0);
      this.slottedAnimY.push(restY);
      this.slottedVelY.push(0);
      grp.userData.part = 'slotted';
      this.slottedMeshes.push(grp);
      this.frameAGroup.add(grp);
    }

    // -----------------------------------------------------------------------
    // 8. Textbook Force & Extension Vector Arrows (Toggleable)
    // -----------------------------------------------------------------------
    this.vectorGroup = new THREE.Group();
    this.forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(this.WIRE_SPACING / 2 + 0.55, -2.1, 0.22),
      0.9,
      0xb91c1c,
      0.22,
      0.14,
    );
    this.extArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(this.WIRE_SPACING / 2 + 0.55, 0.2, 0.22),
      0.45,
      0x5B1A03,
      0.18,
      0.11,
    );
    this.vectorGroup.add(this.forceArrow);
    this.vectorGroup.add(this.extArrow);
    this.vectorGroup.visible = this.state.showVectors;
    this.vectorGroup.userData.part = 'expwire';
    this.scene.add(this.vectorGroup);
  }

  private createSingleBrassFrame(
    brassMat: THREE.Material,
    brassDarkMat: THREE.Material,
    chromeMat: THREE.Material,
    knurlMat: THREE.Material,
  ): THREE.Group {
    const g = new THREE.Group();
    const w = 0.68;
    const h = this.FRAME_H;
    const d = 0.36;

    // Top & bottom chamfered brass bars
    const topBar = new THREE.Mesh(createChamferedBoxGeo(w, 0.16, d, 0.022), brassMat);
    topBar.position.set(0, h / 2 - 0.08, 0);
    topBar.castShadow = true;
    topBar.receiveShadow = true;
    g.add(topBar);

    const botBar = new THREE.Mesh(createChamferedBoxGeo(w, 0.16, d, 0.022), brassMat);
    botBar.position.set(0, -h / 2 + 0.08, 0);
    botBar.castShadow = true;
    botBar.receiveShadow = true;
    g.add(botBar);

    // Twin turned side pillars with end collars
    [-w / 2 + 0.085, w / 2 - 0.085].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, h - 0.26, 24), brassMat);
      pillar.position.set(px, 0, 0);
      pillar.castShadow = true;
      g.add(pillar);

      [h / 2 - 0.2, -h / 2 + 0.2].forEach((cy) => {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.06, 24), brassDarkMat);
        collar.position.set(px, cy, 0);
        g.add(collar);
      });

      // Top & bottom hex lock nuts
      [h / 2 + 0.025, -h / 2 - 0.025].forEach((ny) => {
        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.05, 6), chromeMat);
        nut.position.set(px, ny, 0);
        g.add(nut);
      });
    });

    // Top wire chuck boss & clamping screw
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.088, 0.22, 24), brassDarkMat);
    boss.position.set(0, h / 2 + 0.1, 0);
    boss.castShadow = true;
    g.add(boss);

    const clampKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 18), knurlMat);
    clampKnob.rotation.z = Math.PI / 2;
    clampKnob.position.set(0.12, h / 2 + 0.12, 0);
    g.add(clampKnob);

    // Bottom eye loop
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.019, 12, 24), brassMat);
    eye.position.set(0, -h / 2 - 0.06, 0);
    g.add(eye);

    return g;
  }

  private setupCalloutAnchors(): void {
    this.callouts = [
      {
        id: 'support',
        label: 'Rigid Support',
        sublabel: 'Wall-mounted chucks',
        worldPos: new THREE.Vector3(0.0, this.TOP_CHUCK_Y + 0.35, 0.1),
        align: 'left',
      },
      {
        id: 'refwire',
        label: 'Reference Wire (RS)',
        sublabel: 'Thermal compensation',
        worldPos: new THREE.Vector3(-this.WIRE_SPACING / 2, 2.75, 0.05),
        align: 'left',
      },
      {
        id: 'expwire',
        label: 'Experimental Wire (PQ)',
        sublabel: 'Test wire of length L',
        worldPos: new THREE.Vector3(this.WIRE_SPACING / 2, 2.75, 0.05),
        align: 'right',
      },
      {
        id: 'rule',
        label: 'Meter Scale',
        sublabel: 'Measures length L',
        worldPos: new THREE.Vector3(-1.72, 1.85, -1.48),
        align: 'left',
      },
      {
        id: 'frameb',
        label: 'Brass Frame B',
        worldPos: new THREE.Vector3(-this.WIRE_SPACING / 2 - 0.42, 0.55, 0.1),
        align: 'left',
      },
      {
        id: 'framea',
        label: 'Brass Frame A',
        worldPos: new THREE.Vector3(this.WIRE_SPACING / 2 + 0.42, 0.55, 0.1),
        align: 'right',
      },
      {
        id: 'level',
        label: 'Spirit Level',
        sublabel: 'Null-point indicator',
        worldPos: new THREE.Vector3(0.06, 0.55, 0.15),
        align: 'left',
      },
      {
        id: 'micro',
        label: 'Micrometer Screw',
        sublabel: 'L.C. = 0.01 mm',
        worldPos: new THREE.Vector3(this.WIRE_SPACING / 2 + 0.32, -0.45, 0.25),
        align: 'right',
      },
      {
        id: 'deadwt',
        label: 'Dead Weight',
        sublabel: '1.0 kg constant load',
        worldPos: new THREE.Vector3(-this.WIRE_SPACING / 2 - 0.38, -1.45, 0.05),
        align: 'left',
      },
      {
        id: 'slotted',
        label: 'Slotted Weights',
        sublabel: '0.5 kg brass discs',
        worldPos: new THREE.Vector3(this.WIRE_SPACING / 2 + 0.42, -2.1, 0.05),
        align: 'right',
      },
    ];
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const getNdc = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    dom.addEventListener('pointerdown', (e) => {
      if (dom.closest('[data-mode="inspect"]')) return;
      getNdc(e);
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const microHits = this.raycaster.intersectObject(this.microHitMesh, false);
      if (microHits.length > 0 && this.onMicrometerDrag) {
        this.draggingMicro = true;
        this.lastDragY = e.clientY;
        this.controls.enabled = false;
        dom.setPointerCapture(e.pointerId);
        dom.style.cursor = 'ns-resize';
      }
    });

    dom.addEventListener('pointermove', (e) => {
      if (dom.closest('[data-mode="inspect"]')) return;
      if (this.draggingMicro && this.onMicrometerDrag) {
        const dy = this.lastDragY - e.clientY; // drag up = turn micrometer upward
        this.lastDragY = e.clientY;
        const deltaMm = dy * 0.004;
        if (Math.abs(deltaMm) > 0.0005) {
          this.onMicrometerDrag(deltaMm);
        }
        return;
      }
      // Hover cursor hint
      getNdc(e);
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      if (this.raycaster.intersectObject(this.microHitMesh, false).length > 0) {
        dom.style.cursor = 'ns-resize';
      } else if (this.raycaster.intersectObject(this.hangerHitMesh, false).length > 0) {
        dom.style.cursor = 'pointer';
      } else {
        dom.style.cursor = 'grab';
      }
    });

    dom.addEventListener('pointerup', (e) => {
      if (dom.closest('[data-mode="inspect"]')) return;
      if (this.draggingMicro) {
        this.draggingMicro = false;
        this.controls.enabled = true;
        dom.style.cursor = 'grab';
        try {
          dom.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        return;
      }
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 6 && this.onHangerTap) {
        getNdc(e);
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        if (this.raycaster.intersectObject(this.hangerHitMesh, false).length > 0) {
          this.onHangerTap();
        }
      }
    });

    this.stopFraming = frameApparatus(this.container, this.camera, this.renderer, 31, 58);
  }

  public setCameraPreset(preset: CameraPresetId): void {
    const p = CAMERA_PRESETS[preset];
    this.cameraLerp.targetPos.copy(p.pos);
    this.cameraLerp.targetLook.copy(p.target);
    this.cameraLerp.active = true;
  }

  private applyMaterial(id: WireMaterialId): void {
    const m = WIRE_MATERIALS[id];
    this.wireMaterial.color.set(m.colorHex);
    this.wireMaterial.roughness = m.roughness;
    this.wireMaterial.metalness = m.metalness;
    this.expWireMat.color.set(m.colorHex);
    this.expWireMat.roughness = m.roughness;
    this.expWireMat.metalness = m.metalness;
  }

  public updateState(next: SceneVisualState): void {
    const prevCount = this.state.slottedCount;
    if (next.materialId !== this.state.materialId) {
      this.applyMaterial(next.materialId);
    }

    // Trigger natural drop animation for newly added discs
    if (next.slottedCount > prevCount) {
      for (let i = prevCount; i < next.slottedCount; i++) {
        if (i >= 0 && i < this.slottedMeshes.length) {
          const restY = -this.FRAME_H / 2 - 2.1 + i * (this.DISC_THICKNESS + 0.008);
          this.slottedAnimY[i] = restY + 0.55;
          this.slottedVelY[i] = 0;
        }
      }
      // Subtle impact impulse on frame A
      this.frameADropVel += 0.35;
    }

    this.state = { ...next };
    this.vectorGroup.visible = next.showVectors && !next.isSnapped;
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.clockElapsed += dt;

    // Smooth camera preset transitions
    if (this.cameraLerp.active) {
      const k = 1 - Math.exp(-5.8 * dt);
      this.camera.position.lerp(this.cameraLerp.targetPos, k);
      this.controls.target.lerp(this.cameraLerp.targetLook, k);
      if (this.camera.position.distanceTo(this.cameraLerp.targetPos) < 0.01) {
        this.cameraLerp.active = false;
      }
    }
    this.controls.update();

    // Spring-damper physical stretch for Frame A (exaggerated gently so students actually see elongation!)
    const targetDrop = this.state.isSnapped
      ? 0.95
      : Math.min(0.42, this.state.wireExtensionMm * 0.14);
    const stiffness = this.state.isSnapped ? 18 : 65;
    const damping = this.state.isSnapped ? 6.5 : 8.2;
    const accel = (targetDrop - this.displayFrameADrop) * stiffness - this.frameADropVel * damping;
    this.frameADropVel += accel * dt;
    this.displayFrameADrop += this.frameADropVel * dt;

    // Frame A subtle micro-sway under heavy load
    const sway = this.state.isSnapped ? 0.04 : Math.sin(this.clockElapsed * 1.6) * 0.0012 * (1 + this.state.slottedCount * 0.1);
    this.frameAGroup.position.y = this.FRAME_BASE_Y - this.displayFrameADrop;
    this.frameAGroup.rotation.z = sway;

    // Update wires dynamically
    const wireR = 0.01 + (this.state.wireDiameterMm - 0.25) * 0.04;
    // Compress the length scale to keep the clamps and weights in the same camera view.
    const lift = (this.state.wireLengthM - 1.5) * 0.45;
    this.support.position.y = lift;
    const refTop = this.TOP_CHUCK_Y + lift;
    const refBot = this.FRAME_BASE_Y + this.FRAME_H / 2 + 0.14;
    const refLen = refTop - refBot;
    this.refWire.scale.set(wireR, refLen, wireR);
    this.refWire.position.set(-this.WIRE_SPACING / 2, refBot + refLen / 2, 0);

    const expBot = this.frameAGroup.position.y + this.FRAME_H / 2 + 0.14;
    if (!this.state.isSnapped) {
      const expLen = refTop - expBot;
      this.expWireTop.scale.set(wireR, expLen, wireR);
      this.expWireTop.position.set(this.WIRE_SPACING / 2, expBot + expLen / 2, 0);
      this.expWireBot.visible = false;
    } else {
      const stubLen = 1.45;
      this.expWireTop.scale.set(wireR, stubLen, wireR);
      this.expWireTop.position.set(this.WIRE_SPACING / 2, refTop - stubLen / 2, 0);
      this.expWireBot.visible = true;
      this.expWireBot.scale.set(wireR, 1.35, wireR);
      this.expWireBot.position.set(this.WIRE_SPACING / 2, expBot + 0.675, 0);
    }

    // Optional live tensile stress heatmap glow on Experimental Wire
    if (this.state.showStressHeatmap && !this.state.isSnapped) {
      const r = Math.min(1, Math.max(0, this.state.stressRatio));
      const color = new THREE.Color().setHSL(0.36 * (1 - r), 0.85, 0.52);
      this.expWireMat.emissive.copy(color);
      this.expWireMat.emissiveIntensity = 0.25 + r * 0.7;
    } else {
      this.expWireMat.emissive.setHex(0x000000);
      this.expWireMat.emissiveIntensity = 0;
    }

    // Smooth micrometer screw position & rotation (1 full turn = 1.00 mm)
    this.displayMicroMm += (this.state.micrometerMm - this.displayMicroMm) * (1 - Math.exp(-18 * dt));
    // Vertical pitch travel: rising micrometer lifts spirit level right arm
    this.microScrewGroup.position.y = -0.45 + this.displayMicroMm * 0.085;
    this.microDrumMesh.rotation.y = this.displayMicroMm * Math.PI * 2;
    this.pointerIndex.position.y = -0.62;

    // Spirit level tilt & ethanol bubble meniscus physics
    const { offset: targetBubbleOffset } = computeBubbleOffset(
      this.state.micrometerMm,
      this.state.wireExtensionMm,
      this.state.jitterMm,
    );
    this.displayBubbleOffset += (targetBubbleOffset - this.displayBubbleOffset) * (1 - Math.exp(-10 * dt));
    const bubbleTravel = 0.24;
    const vialCenterX = (this.EXP_TIP_X - this.PIVOT_X) * 0.48;
    // Bubble floats toward the higher end of the spirit level!
    this.bubbleMesh.position.x = vialCenterX + this.displayBubbleOffset * bubbleTravel;
    const visualTilt = Math.max(-0.22, Math.min(0.22, this.displayBubbleOffset * 0.14));
    this.levelPivotGroup.rotation.z = this.state.isSnapped ? -0.26 : visualTilt;

    // Animate stackable slotted brass discs dropping onto the hanger
    for (let i = 0; i < this.slottedMeshes.length; i++) {
      const grp = this.slottedMeshes[i];
      const active = i < this.state.slottedCount;
      grp.visible = active;
      if (active) {
        const restY = -this.FRAME_H / 2 - 2.1 + i * (this.DISC_THICKNESS + 0.008);
        if (this.slottedAnimY[i] > restY || Math.abs(this.slottedVelY[i]) > 0.005) {
          this.slottedVelY[i] -= 9.5 * dt;
          this.slottedAnimY[i] += this.slottedVelY[i] * dt;
          if (this.slottedAnimY[i] <= restY) {
            this.slottedAnimY[i] = restY;
            this.slottedVelY[i] = Math.abs(this.slottedVelY[i]) > 0.4 ? -this.slottedVelY[i] * 0.25 : 0;
          }
          grp.position.y = this.slottedAnimY[i];
        } else {
          grp.position.y = restY;
        }
      }
    }

    // Update textbook vectors (downward Force F = mg, Extension Δl)
    if (this.vectorGroup.visible) {
      const forceLen = 0.35 + (this.state.slottedCount / 12) * 1.15;
      this.forceArrow.setLength(forceLen, 0.22, 0.12);
      this.forceArrow.position.set(this.WIRE_SPACING / 2 + 0.56, this.frameAGroup.position.y - 1.5, 0.18);
      const extLen = Math.max(0.18, Math.min(0.85, 0.2 + this.state.wireExtensionMm * 0.22));
      this.extArrow.setLength(extLen, 0.16, 0.09);
      this.extArrow.position.set(this.WIRE_SPACING / 2 + 0.56, this.FRAME_BASE_Y + 0.6, 0.18);
    }

    if (!this.container.hasAttribute('data-video')) this.renderer.render(this.scene, this.camera);

    // Project 3D callout labels into screen space when enabled
    if (this.onCallouts) {
      if (this.state.showLabels) {
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        const projected: ProjectedCallout[] = this.callouts.map((c) => {
          const v = c.worldPos.clone();
          if (c.id === 'support') v.y += lift;
          if (c.id === 'refwire' || c.id === 'expwire') v.y += lift / 2;
          v.project(this.camera);
          const visible = v.z > -1 && v.z < 1 && v.x > -1.05 && v.x < 1.05 && v.y > -1.05 && v.y < 1.05;
          return {
            id: c.id,
            label: c.label,
            sublabel: c.sublabel,
            x: (v.x * 0.5 + 0.5) * w,
            y: (-v.y * 0.5 + 0.5) * h,
            visible,
            align: c.align,
          };
        });
        this.onCallouts(projected);
      } else {
        this.onCallouts([]);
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
