import type { PerspectiveCamera, WebGLRenderer } from 'three';

/** Keep the whole apparatus in frame as the side panel changes the available space. */
export function frameApparatus(
  host: HTMLElement,
  camera: PerspectiveCamera,
  renderer: WebGLRenderer,
  horizontalFov: number,
  topClearance = 0,
) {
  const halfHeight = Math.tan(camera.fov * Math.PI / 360);
  const halfWidth = Math.tan(horizontalFov * Math.PI / 360);

  function fit() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    // The full rig has 8% headroom. Reserve extra space for the toolbar on short screens.
    const inset = Math.max(0, topClearance - height * 0.08);
    const available = Math.max(1, height - inset);
    const vertical = Math.max(halfHeight * height / available, halfWidth / camera.aspect);
    camera.fov = Math.atan(vertical) * 360 / Math.PI;
    if (topClearance) camera.setViewOffset(width, height, 0, -inset / 2, width, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  fit();
  const sizing = new ResizeObserver(fit);
  sizing.observe(host);
  return () => sizing.disconnect();
}
