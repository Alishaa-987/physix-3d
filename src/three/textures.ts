import * as THREE from 'three';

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

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finishTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Brushed satin brass albedo + roughness + directional bump */
export function createBrushedMetalMaps(
  baseRgb: [number, number, number],
  seed: number,
  verticalBrush = false,
): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const rand = mulberry32(seed);
  const [cCol, col] = makeCanvas(size, size);
  const [cRough, rough] = makeCanvas(size, size);
  const [cBump, bump] = makeCanvas(size, size);

  col.fillStyle = `rgb(${baseRgb[0]},${baseRgb[1]},${baseRgb[2]})`;
  col.fillRect(0, 0, size, size);
  rough.fillStyle = 'rgb(74,74,74)';
  rough.fillRect(0, 0, size, size);
  bump.fillStyle = 'rgb(128,128,128)';
  bump.fillRect(0, 0, size, size);

  // Subtle macro patina patches
  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 30 + rand() * 80;
    const d = Math.round((rand() - 0.5) * 18);
    const g = col.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${Math.max(0, baseRgb[0] + d)},${Math.max(0, baseRgb[1] + d)},${Math.max(0, baseRgb[2] + d - 4)},0.16)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    col.fillStyle = g;
    col.fillRect(x - r, y - r, r * 2, r * 2);

    const rv = Math.round(52 + rand() * 55);
    const gr = rough.createRadialGradient(x, y, 4, x, y, r);
    gr.addColorStop(0, `rgba(${rv},${rv},${rv},0.28)`);
    gr.addColorStop(1, 'rgba(74,74,74,0)');
    rough.fillStyle = gr;
    rough.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine lathe/brush striations
  const streaks = 900;
  for (let i = 0; i < streaks; i++) {
    const pos = rand() * size;
    const w = 1 + rand() * 1.4;
    const alpha = 0.03 + rand() * 0.08;
    const bright = rand() > 0.5;
    col.fillStyle = bright ? `rgba(255,248,225,${alpha})` : `rgba(40,28,12,${alpha * 1.1})`;
    const bv = Math.round(128 + (bright ? 1 : -1) * (12 + rand() * 28));
    bump.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    const rv = Math.round(bright ? 50 : 95);
    rough.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;

    if (verticalBrush) {
      col.fillRect(pos, 0, w, size);
      bump.fillRect(pos, 0, w, size);
      rough.fillRect(pos, 0, w, size);
    } else {
      col.fillRect(0, pos, size, w);
      bump.fillRect(0, pos, size, w);
      rough.fillRect(0, pos, size, w);
    }
  }

  // Tiny micro-scratches
  for (let i = 0; i < 45; i++) {
    const x1 = rand() * size;
    const y1 = rand() * size;
    const len = 18 + rand() * 55;
    const ang = (rand() - 0.5) * 0.5 + (verticalBrush ? Math.PI / 2 : 0);
    const x2 = x1 + Math.cos(ang) * len;
    const y2 = y1 + Math.sin(ang) * len;
    bump.strokeStyle = 'rgba(70,70,70,0.45)';
    bump.lineWidth = 0.7;
    bump.beginPath();
    bump.moveTo(x1, y1);
    bump.lineTo(x2, y2);
    bump.stroke();
    col.strokeStyle = 'rgba(255,250,235,0.12)';
    col.lineWidth = 0.7;
    col.beginPath();
    col.moveTo(x1, y1);
    col.lineTo(x2, y2);
    col.stroke();
  }

  return {
    map: finishTex(cCol, 1, 1, true),
    roughnessMap: finishTex(cRough, 1, 1, false),
    bumpMap: finishTex(cBump, 1, 1, false),
  };
}

/** Hammer-tone blackened cast iron maps for heavy ceiling brackets & dead weight */
export function createCastIronMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const rand = mulberry32(991);
  const [cCol, col] = makeCanvas(size, size);
  const [cBump, bump] = makeCanvas(size, size);
  const [cRough, rough] = makeCanvas(size, size);

  col.fillStyle = '#24272b';
  col.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);
  rough.fillStyle = '#9a9a9a';
  rough.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 8;
    const v = Math.round(92 + rand() * 72);
    const gb = bump.createRadialGradient(x, y, 0.5, x, y, r);
    gb.addColorStop(0, `rgb(${v},${v},${v})`);
    gb.addColorStop(1, 'rgba(128,128,128,0)');
    bump.fillStyle = gb;
    bump.beginPath();
    bump.arc(x, y, r, 0, Math.PI * 2);
    bump.fill();

    const cv = Math.round(30 + rand() * 18);
    col.fillStyle = `rgba(${cv},${cv + 2},${cv + 5},0.35)`;
    col.beginPath();
    col.arc(x, y, r, 0, Math.PI * 2);
    col.fill();

    const rv = Math.round(110 + rand() * 80);
    rough.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
    rough.beginPath();
    rough.arc(x, y, r, 0, Math.PI * 2);
    rough.fill();
  }

  return {
    map: finishTex(cCol, 2, 2, true),
    bumpMap: finishTex(cBump, 2, 2, false),
    roughnessMap: finishTex(cRough, 2, 2, false),
  };
}

/** Diamond-knurled bump map for micrometer thumbwheel & thumbscrews */
export function createKnurlBumpMap(repeatX = 2, repeatY = 1): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  ctx.lineWidth = 4.2;
  for (let i = -size; i < size * 2; i += step) {
    ctx.strokeStyle = '#efefef';
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
  return finishTex(canvas, repeatX, repeatY, false);
}

/** Warm lab plaster wall texture with subtle aged grain */
export function createLabWallTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(42);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#efe9dc');
  grad.addColorStop(0.55, '#e8e0d0');
  grad.addColorStop(1, '#d8ceb9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const a = 0.015 + rand() * 0.025;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(110,95,72,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = finishTex(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Aged teak / oak physics lab benchtop woodgrain */
export function createWoodBenchMaps(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 512;
  const rand = mulberry32(303);
  const [cCol, col] = makeCanvas(w, h);
  const [cRough, rough] = makeCanvas(w, h);
  const [cBump, bump] = makeCanvas(w, h);

  col.fillStyle = '#6f4c30';
  col.fillRect(0, 0, w, h);
  rough.fillStyle = '#9a9a9a';
  rough.fillRect(0, 0, w, h);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 2) {
    const wave = Math.sin(y * 0.045) * 10 + Math.sin(y * 0.17) * 4;
    const tone = Math.round(wave + (rand() - 0.5) * 12);
    col.fillStyle = `rgb(${Math.max(40, 108 + tone)},${Math.max(28, 72 + Math.round(tone * 0.68))},${Math.max(18, 44 + Math.round(tone * 0.45))})`;
    col.fillRect(0, y, w, 2);
    const rv = Math.max(85, Math.min(200, 140 - tone * 2));
    rough.fillStyle = `rgb(${rv},${rv},${rv})`;
    rough.fillRect(0, y, w, 2);
    const bv = Math.max(80, Math.min(180, 128 + tone * 2));
    bump.fillStyle = `rgb(${bv},${bv},${bv})`;
    bump.fillRect(0, y, w, 2);
  }

  // Plank seams
  col.fillStyle = 'rgba(26,15,8,0.55)';
  bump.fillStyle = '#202020';
  for (let py = 128; py < h; py += 128) {
    col.fillRect(0, py, w, 2);
    bump.fillRect(0, py, w, 2);
  }

  return {
    map: finishTex(cCol, 2, 1, true),
    roughnessMap: finishTex(cRough, 2, 1, false),
    bumpMap: finishTex(cBump, 2, 1, false),
  };
}

/** Razor-sharp 4K engraved 10–0–10 mm vertical pitch scale on satin brass plate */
export function createPitchScaleTexture(): THREE.CanvasTexture {
  const w = 320;
  const h = 1024;
  const [canvas, ctx] = makeCanvas(w, h);

  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0, '#c6ab6d');
  bg.addColorStop(0.5, '#e6d39c');
  bg.addColorStop(1, '#bd9f60');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical brushed sheen
  const rand = mulberry32(77);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,240,0.06)' : 'rgba(60,42,15,0.05)';
    ctx.fillRect(rand() * w, 0, 1.5, h);
  }

  // Outer etched border
  ctx.strokeStyle = '#1b160e';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Vertical spine
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.42, 42);
  ctx.lineTo(w * 0.42, h - 42);
  ctx.stroke();

  // Ticks from +10 mm at top to -10 mm at bottom (21 major mm ticks)
  const topY = 72;
  const botY = h - 72;
  const spanY = botY - topY;
  ctx.fillStyle = '#14110b';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';

  for (let mm = -10; mm <= 10; mm++) {
    const t = (10 - mm) / 20; // +10 -> 0, -10 -> 1
    const y = topY + t * spanY;
    const isMajor5 = mm % 5 === 0;
    const isZero = mm === 0;
    const len = isZero ? 86 : isMajor5 ? 72 : 44;

    ctx.strokeStyle = isZero ? '#8b1e16' : '#14110b';
    ctx.lineWidth = isZero ? 5.5 : isMajor5 ? 4 : 2.6;
    ctx.beginPath();
    ctx.moveTo(w * 0.42, y);
    ctx.lineTo(w * 0.42 + len, y);
    ctx.stroke();

    if (isMajor5) {
      ctx.fillStyle = isZero ? '#8b1e16' : '#14110b';
      ctx.textAlign = 'left';
      ctx.fillText(Math.abs(mm).toString(), w * 0.42 + len + 12, y + 1);
    }
  }

  ctx.save();
  ctx.fillStyle = '#332917';
  ctx.font = 'bold 26px "Segoe UI Variable", "Avenir Next", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('mm', w * 0.24, topY + 26);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Razor-sharp 100-division circular drum scale wrapped cleanly around micrometer head */
export function createCircularScaleTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);

  // Brushed silvered chrome cylinder background
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#c8ced6');
  grad.addColorStop(0.5, '#edf1f5');
  grad.addColorStop(1, '#bcc3cc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(121);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(50,60,70,0.05)';
    ctx.fillRect(0, rand() * h, w, 1.5);
  }

  // Top & bottom beveled rim hairline borders
  ctx.strokeStyle = '#2c3138';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.lineTo(w, 32);
  ctx.moveTo(0, h - 32);
  ctx.lineTo(w, h - 32);
  ctx.stroke();

  // 100 crisp radial tick divisions
  ctx.fillStyle = '#12161b';
  ctx.font = 'bold 64px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 100; i++) {
    const x = (i / 100) * w;
    const isTen = i % 10 === 0;
    const isFive = i % 5 === 0;
    const tickLen = isTen ? 165 : isFive ? 115 : 70;

    ctx.strokeStyle = isTen ? '#8b1e16' : '#14181e';
    ctx.lineWidth = isTen ? 7 : isFive ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(x, h - 32);
    ctx.lineTo(x, h - 32 - tickLen);
    ctx.stroke();

    if (isTen) {
      ctx.fillStyle = i === 0 ? '#8b1e16' : '#12161b';
      ctx.fillText(i.toString(), x === 0 ? 40 : x, 195);
    }
  }
  // Draw duplicate "0" near right edge for seamless wrap
  ctx.fillStyle = '#8b1e16';
  ctx.fillText('0', w - 2, 195);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Wooden meter rule behind wires (0–100 cm) */
export function createMeterRuleTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 2048;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#e5cfa0';
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(55);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,246,220,0.12)' : 'rgba(130,90,42,0.08)';
    ctx.fillRect(rand() * w, 0, 2 + rand() * 3, h);
  }

  ctx.strokeStyle = '#3a2815';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = '#1f160c';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const pad = 48;
  const span = h - pad * 2;
  // 0 to 100 cm
  for (let cm = 0; cm <= 100; cm++) {
    const y = pad + (cm / 100) * span;
    const is10 = cm % 10 === 0;
    const is5 = cm % 5 === 0;
    ctx.strokeStyle = '#1f160c';
    ctx.lineWidth = is10 ? 4 : is5 ? 2.6 : 1.5;
    const len = is10 ? 74 : is5 ? 52 : 30;
    ctx.beginPath();
    ctx.moveTo(4, y);
    ctx.lineTo(4 + len, y);
    ctx.stroke();

    if (is10 && cm > 0 && cm < 100) {
      ctx.fillText(cm.toString(), 88, y + 1);
    }
  }
  ctx.font = 'bold 28px "Segoe UI Variable", "Avenir Next", sans-serif';
  ctx.fillText('cm', 175, pad + 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Stamped brass weight disc top face text */
export function createWeightLabelTexture(label: string): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#dfc174');
  grad.addColorStop(0.75, '#caa858');
  grad.addColorStop(1, '#9f813c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Turned lathe concentric circles
  ctx.strokeStyle = 'rgba(70,52,18,0.16)';
  ctx.lineWidth = 2;
  for (let r = 36; r < 245; r += 10) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(32,24,8,0.78)';
  ctx.font = 'bold 64px "Segoe UI Variable", "Avenir Next", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, size / 2, size * 0.76);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
