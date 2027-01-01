import { Raycaster, Vector2, Vector3, Box3, type Camera, type Scene, type Object3D } from 'three';

export interface Inspectable {
  clearAnchor(): void;
  partAnchor(key: string): { x: number; y: number } | undefined;
  pickPart(x: number, y: number): string | undefined;
  highlightPart?(partId: string, durationMs: number): void;
  focusPart?(partId: string, durationMs: number): void;
}

/** Coordinates are relative to the displayed canvas, independent of pixel ratio. */
export function pickPart(scene: Scene, camera: Camera, x: number, y: number) {
  const ray = new Raycaster();
  ray.params.Line.threshold = 0.045;
  ray.setFromCamera(new Vector2(2 * x - 1, 1 - 2 * y), camera);
  let glass: {id: string; node: Object3D; local: Vector3} | undefined;
  for (const hit of ray.intersectObjects(scene.children, true)) {
    let id: string | undefined;
    let visible = true;
    for (let node: Object3D | null = hit.object; node; node = node.parent) {
      visible &&= node.visible;
      id ??= node.userData.part;
    }
    if (!visible || !id) continue;
    const mark = { id, node: hit.object, local: hit.object.worldToLocal(hit.point.clone()) };
    // Glass walls and water must leave the immersed object selectable.
    if (id === 'tank' || id === 'liquid' || id === 'surface') {
      if (!glass || glass.id === 'tank') glass = mark;
      continue;
    }
    if (id === 'bernoulliPipe') mark.id = hit.point.x < -0.85 ? 'a1' : hit.point.x > .85 ? 'a2' : 'pipe';
    if (id === 'venturiTube') mark.id = Math.abs(hit.point.x) < 1.1 ? 'a2' : 'a1';
    picked.set(scene, mark);
    return mark.id;
  }
  if (glass) picked.set(scene, glass);
  return glass?.id;
}

/** Follow one part through camera motion. Pin the exact surface hit when possible. */
const picked = new WeakMap<Scene, { id: string; node: Object3D; local: Vector3 }>();
const marker = new Vector3();
const bounds = new Box3();
const target = new WeakMap<Scene, { key: string; node: Object3D; local: Vector3 }>();

export function clearAnchor(scene: Scene) {
  picked.delete(scene);
  target.delete(scene);
}

export function partAnchor(scene: Scene, camera: Camera, key: string, fallback?: [number, number, number]) {
  const hit = picked.get(scene);
  if (hit?.id === key) {
    hit.node.localToWorld(marker.copy(hit.local));
  } else if (fallback) {
    marker.set(...fallback);
  } else {
    let anchor = target.get(scene);
    if (anchor?.key !== key) {
      const wanted = key === 'ord' ? 'sodium' : key;
      let node: Object3D | undefined;
      scene.traverseVisible(child => {
        const part = child.userData.part;
        if (!node && part === wanted) node = child;
      });
      if (!node) return;
      bounds.setFromObject(node);
      if (bounds.isEmpty()) return;
      bounds.getCenter(marker);
      anchor = { key, node, local: node.worldToLocal(marker.clone()) };
      target.set(scene, anchor);
    }
    anchor.node.localToWorld(marker.copy(anchor.local));
  }
  marker.project(camera);
  if (Math.abs(marker.x)>1 || Math.abs(marker.y)>1 || Math.abs(marker.z)>1) return;
  return {x: (marker.x+1)/2, y: (1-marker.y)/2};
}
