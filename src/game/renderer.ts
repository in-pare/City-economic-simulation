import { CitySimulation, coastRadiusFn, isLandTile, mulberry32 } from './simulation';
import { BUILDINGS, BuildingCode, MapOverlayMode, ToolMode, colOf, rowOf } from './types';

export interface CameraState {
  x: number;
  y: number;
  z: number;
  targetX?: number;
  targetY?: number;
  targetZ?: number;
}

export interface RenderOptions {
  selectedCitizenId: number | null;
  selectedBuildingTile: number | null;
  hoverTile: number | null;
  tool: ToolMode;
  overlay: MapOverlayMode;
  isTitleScreen: boolean;
  followCitizenId: number | null;
  enableNightCycle: boolean;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, lw = 1.2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke?: string, lw = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1, sway = 0) {
  const sx = x + sway;
  circle(ctx, x + 2.5 * scale, y + 3.5 * scale, 6.2 * scale, 'rgba(18, 42, 26, 0.18)');
  circle(ctx, sx, y, 6 * scale, '#3f8a52');
  circle(ctx, sx - 1.5 * scale, y - 1.5 * scale, 4.2 * scale, '#54a664');
  circle(ctx, sx - 2.3 * scale, y - 2.5 * scale, 2 * scale, '#7fd18b');
}

function drawOfficeBlock(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, night: boolean, r = 4) {
  roundRect(ctx, x + 4, y + 5, w, h, r, 'rgba(15, 28, 46, 0.22)');
  roundRect(ctx, x, y, w, h, r, color, '#203147', 1.2);
  // Subtle roof edge highlight
  roundRect(ctx, x + 1.5, y + 1.5, w - 3, 3, 1.5, 'rgba(255,255,255,0.22)');
  for (let a = x + 5; a < x + w - 5; a += 9) {
    for (let b = y + 7; b < y + h - 6; b += 9) {
      const lit = night && (a + b) % 3 !== 0;
      roundRect(ctx, a, b, 5, 5, 1.5, lit ? '#ffe074' : '#cde8ff');
    }
  }
}

function drawBuilding(ctx: CanvasRenderingContext2D, code: BuildingCode, x: number, y: number, night: boolean, activeWork: boolean, nowMs: number) {
  if (code === 'R') {
    // Cozy cluster of 4 tiled houses
    const colors = ['#eb7c52', '#4f8fd4', '#ebb346', '#8d78c9'];
    for (let k = 0; k < 4; k++) {
      const a = x + 6 + (k % 2) * 36;
      const b = y + 6 + ((k / 2) | 0) * 36;
      const col = colors[(k + ((x / 96) | 0)) % colors.length];
      // Tiny lawn pad
      roundRect(ctx, a - 3, b - 3, 30, 29, 6, '#96c97a');
      // House shadow & roof
      roundRect(ctx, a + 3, b + 4, 24, 22, 5, 'rgba(20,32,48,0.22)');
      roundRect(ctx, a, b, 24, 22, 5, col, '#26384d', 1.1);
      // Roof ridge
      roundRect(ctx, a + 3, b + 9, 18, 2.2, 1, 'rgba(255,255,255,0.45)');
      // Door / window
      roundRect(ctx, a + 8.5, b + 14, 7, 8, 1.8, night ? '#ffe074' : '#fff5de', '#26384d', 0.8);
    }
    return;
  }

  if (code === 'N') {
    roundRect(ctx, x + 2, y + 2, 68, 68, 8, '#cfd6d9');
    drawOfficeBlock(ctx, x + 8, y + 6, 27, 60, '#5072a6', night, 5);
    drawOfficeBlock(ctx, x + 39, y + 14, 26, 52, '#cc7366', night, 5);
    return;
  }

  if (code === 'F') {
    roundRect(ctx, x + 2, y + 2, 68, 68, 8, '#d9be52', '#8f7e30', 1.2);
    // Irrigation channels
    roundRect(ctx, x + 2, y + 34, 68, 4, 1, '#5fb5cf');
    for (let b = y + 9; b < y + 64; b += 8.5) {
      if (b > y + 30 && b < y + 40) continue;
      for (let a = x + 8; a < x + 64; a += 7.5) {
        const wave = Math.sin(nowMs / 650 + b * 0.25 + a * 0.1) * 1.4;
        circle(ctx, a + wave, b, 2.2, '#7ba832');
      }
    }
    return;
  }

  if (code === 'V') {
    roundRect(ctx, x + 2, y + 2, 68, 68, 8, '#c8a77b', '#7a6346', 1.2);
    for (let k = 0; k < 4; k++) {
      const a = x + 7 + (k % 2) * 32;
      const b = y + 7 + ((k / 2) | 0) * 32;
      roundRect(ctx, a, b, 26, 26, 5, '#46a8cc', '#2c6880', 1);
      // Shimmer
      roundRect(ctx, a + 4, b + 4, 8, 2, 1, 'rgba(255,255,255,0.45)');
      const fx = a + 6 + ((nowMs / 110 + k * 9) % 14);
      const fy = b + 14 + Math.sin(nowMs / 400 + k) * 3;
      circle(ctx, fx, fy, 2.2, '#ff8e53');
    }
    return;
  }

  if (code === 'L') {
    roundRect(ctx, x + 2, y + 2, 68, 68, 8, '#cbb985', '#7e6f4a', 1.2);
    drawOfficeBlock(ctx, x + 7, y + 7, 32, 22, '#c85038', night, 5);
    // Wooden fence line
    roundRect(ctx, x + 7, y + 36, 58, 28, 5, '#9ec46d', '#735a3c', 1.5);
    for (let k = 0; k < 5; k++) {
      const ax = x + 15 + (k % 3) * 18 + Math.sin(nowMs / 900 + k * 1.3) * 2.8;
      const ay = y + 44 + ((k / 3) | 0) * 13;
      if (k < 2) {
        circle(ctx, ax, ay, 3.8, '#ffffff', '#2d3b4c', 0.8);
      } else {
        roundRect(ctx, ax - 5, ay - 3.5, 11, 7.5, 3, '#734a31', '#2d2018', 0.8);
      }
    }
    return;
  }

  if (code === 'M') {
    roundRect(ctx, x + 2, y + 2, 68, 68, 12, '#8fcc78', '#528742', 1.2);
    // Curved walking path
    roundRect(ctx, x + 28, y + 4, 16, 64, 6, '#e3d8be');
    circle(ctx, x + 47, y + 44, 13.5, '#4bb3d4', '#e3d8be', 2);
    circle(ctx, x + 47 + Math.sin(nowMs / 1000) * 2, y + 44, 5, 'rgba(255,255,255,0.3)');
    drawTree(ctx, x + 15, y + 16, 1.05);
    drawTree(ctx, x + 56, y + 17, 0.95);
    drawTree(ctx, x + 16, y + 54, 1);
    drawTree(ctx, x + 58, y + 60, 0.7);
    return;
  }

  if (code === 'W') {
    roundRect(ctx, x + 2, y + 2, 68, 68, 8, '#e6dcc5', '#877d66', 1.1);
    for (let k = 0; k < 6; k++) {
      const a = x + 7 + (k % 3) * 21;
      const b = y + 11 + ((k / 3) | 0) * 28;
      roundRect(ctx, a + 2, b + 3, 17, 19, 3, 'rgba(0,0,0,0.16)');
      roundRect(ctx, a, b, 17, 19, 3, '#fffdf7', '#2b3a55', 0.9);
      for (let m = 0; m < 3; m++) {
        roundRect(ctx, a + 1 + m * 5.2, b + 1, 4.6, 8, 1, m % 2 === 0 ? (k % 2 ? '#e05a65' : '#269487') : '#fff5e5');
      }
    }
    return;
  }

  if (code === 'P') {
    roundRect(ctx, x + 2, y + 2, 68, 68, 8, '#c5cbd1', '#687380', 1.1);
    drawOfficeBlock(ctx, x + 6, y + 26, 58, 38, '#8d99a8', night, 4);
    // Sawtooth roof strip
    roundRect(ctx, x + 8, y + 22, 34, 6, 2, '#6c7785', '#203147', 0.9);
    // Tall brick chimney
    roundRect(ctx, x + 46, y + 5, 13, 24, 3, '#c85038', '#203147', 1.1);
    roundRect(ctx, x + 44, y + 4, 17, 4, 1.5, '#963826');
    if (activeWork) {
      for (let k = 0; k < 3; k++) {
        const f = ((nowMs / 1700) + k / 3) % 1;
        circle(ctx, x + 52 + f * 14, y + 3 - f * 22, 3 + f * 6, `rgba(242,245,248,${(1 - f) * 0.8})`);
      }
    }
    return;
  }

  if (code === 'K') {
    roundRect(ctx, x + 2, y + 2, 68, 68, 8, '#cad4de', '#64768a', 1.1);
    drawOfficeBlock(ctx, x + 8, y + 6, 32, 58, '#3875c2', night, 5);
    drawOfficeBlock(ctx, x + 44, y + 26, 20, 38, '#7eaee6', night, 4);
    return;
  }

  // Citizen businesses (A, C, D, E, I)
  if ('ACDEI'.includes(code)) {
    roundRect(ctx, x + 4, y + 34, 64, 32, 6, '#d9d3c7', '#827c70', 1);
    drawOfficeBlock(ctx, x + 15, y + 12, 42, 34, BUILDINGS[code].color, night, 7);
    roundRect(ctx, x + 12, y + 34, 48, 11, 3.5, '#ffffff', '#26384d', 0.9);
    ctx.fillStyle = '#1b2c40';
    ctx.font = 'bold 8px "Plus Jakarta Sans", system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(BUILDINGS[code].name, x + 36, y + 42);
    drawTree(ctx, x + 10, y + 58, 0.85);
    return;
  }

  if (code === 'T') {
    // Paved asphalt terminal apron
    roundRect(ctx, x + 2, y + 2, 68, 68, 8, '#465463', '#23303d', 1.2);
    // Painted parking bays
    ctx.fillStyle = 'rgba(245, 224, 150, 0.55)';
    for (let k = 0; k < 3; k++) {
      ctx.fillRect(x + 9 + k * 20, y + 32, 2, 28);
    }
    ctx.fillRect(x + 9, y + 58, 54, 2);
    // Yellow bus parked in center bay (slight arrival bounce)
    const busBob = Math.sin(nowMs / 1400) * 1.2;
    roundRect(ctx, x + 15 + busBob, y + 36, 13, 21, 3, 'rgba(0,0,0,0.22)');
    roundRect(ctx, x + 14 + busBob, y + 34, 13, 21, 3, '#f5a623', '#1d2d3d', 1);
    roundRect(ctx, x + 16 + busBob, y + 36, 9, 4.5, 1, night ? '#ffe588' : '#b8e0f5');
    // Second parked bus on right bay
    roundRect(ctx, x + 46, y + 36, 13, 21, 3, 'rgba(0,0,0,0.22)');
    roundRect(ctx, x + 45, y + 34, 13, 21, 3, '#ffbe3b', '#1d2d3d', 1);
    roundRect(ctx, x + 47, y + 36, 9, 4.5, 1, night ? '#ffe588' : '#b8e0f5');
    // Curved shelter canopy
    roundRect(ctx, x + 7, y + 9, 58, 22, 6, 'rgba(15, 26, 38, 0.25)');
    roundRect(ctx, x + 6, y + 7, 58, 20, 6, '#1f3a56', '#0f1f30', 1.2);
    roundRect(ctx, x + 6, y + 22, 58, 5, 2, '#f5a623');
    // Tiny BUS badge on roof
    roundRect(ctx, x + 23, y + 10.5, 24, 9, 3, '#f8fafc');
    ctx.fillStyle = '#132232';
    ctx.font = 'bold 7.5px "Plus Jakarta Sans", system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('BUS', x + 35, y + 17.8);
    // Warm shelter lights at night
    if (night) {
      circle(ctx, x + 14, y + 27, 3.2, 'rgba(255, 224, 116, 0.7)');
      circle(ctx, x + 56, y + 27, 3.2, 'rgba(255, 224, 116, 0.7)');
    }
    return;
  }

  // Civic / Public buildings (S, U, H, B, G)
  roundRect(ctx, x + 2, y + 2, 68, 68, 8, '#dce2e6', '#768491', 1.1);
  drawOfficeBlock(ctx, x + 10, y + 15, 52, 47, BUILDINGS[code].color, night, 6);
  if (code === 'H') {
    roundRect(ctx, x + 32, y + 4, 8, 22, 2, '#e5484d');
    roundRect(ctx, x + 25, y + 11, 22, 8, 2, '#e5484d');
  } else if (code === 'U' || code === 'B') {
    circle(ctx, x + 36, y + 15, 10.5, '#fff5dc', '#26384d', 1.1);
    circle(ctx, x + 36, y + 15, 5, code === 'B' ? '#2bb3a3' : '#9b7ede');
  } else {
    // Flagpole for School / Town Hall
    roundRect(ctx, x + 35, y + 2, 2.2, 15, 1, '#203147');
    roundRect(ctx, x + 37, y + 3, 12, 7, 1, '#e5484d');
  }
  roundRect(ctx, x + 30, y + 48, 12, 14, 3, '#203147');
  drawTree(ctx, x + 8, y + 63, 0.72);
  drawTree(ctx, x + 64, y + 63, 0.72);
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sim: CitySimulation,
  cam: CameraState,
  opts: RenderOptions
) {
  const nowMs = Date.now();
  const W = sim.W;
  const phase = sim.day % 1;
  const allowNight = opts.enableNightCycle && (opts.isTitleScreen || sim.speed < 16);
  const night = allowNight && phase > 0.72;
  let nightAlpha = 0;
  if (allowNight) {
    if (phase > 0.7 && phase <= 0.8) nightAlpha = ((phase - 0.7) / 0.1) * 0.2;
    else if (phase > 0.8 && phase <= 0.92) nightAlpha = 0.2;
    else if (phase > 0.92) nightAlpha = ((1 - phase) / 0.08) * 0.2;
  }
  const activeWork = phase < 0.5;

  // Smooth camera follow / lerp
  if (opts.followCitizenId !== null && !opts.isTitleScreen) {
    const target = W.a.find((p) => p.id === opts.followCitizenId);
    if (target) {
      cam.targetX = target.x * 16 + 8 - width / (2 * cam.z);
      cam.targetY = target.y * 16 + 8 - height / (2 * cam.z);
    }
  }
  if (cam.targetX !== undefined && cam.targetY !== undefined) {
    cam.x += (cam.targetX - cam.x) * 0.14;
    cam.y += (cam.targetY - cam.y) * 0.14;
    if (Math.abs(cam.targetX - cam.x) < 0.5 && Math.abs(cam.targetY - cam.y) < 0.5) {
      cam.targetX = undefined;
      cam.targetY = undefined;
    }
  }
  if (cam.targetZ !== undefined) {
    const cx = cam.x + width / (2 * cam.z);
    const cy = cam.y + height / (2 * cam.z);
    cam.z += (cam.targetZ - cam.z) * 0.18;
    cam.x = cx - width / (2 * cam.z);
    cam.y = cy - height / (2 * cam.z);
    if (Math.abs(cam.targetZ - cam.z) < 0.005) {
      cam.z = cam.targetZ;
      cam.targetZ = undefined;
    }
  }

  // Clamp camera bounds dynamically to viewport
  cam.z = Math.max(0.42, Math.min(3.4, cam.z));
  const maxCamX = Math.max(-220, 2120 - width / cam.z);
  const maxCamY = Math.max(-200, 1520 - height / cam.z);
  cam.x = Math.max(-220, Math.min(maxCamX, cam.x));
  cam.y = Math.max(-200, Math.min(maxCamY, cam.y));

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Fill ocean base gradient (screen space for crisp depth)
  const dpr = ctx.canvas.width / Math.max(1, width);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const oceanGrad = ctx.createRadialGradient(width * 0.5, height * 0.45, width * 0.1, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
  oceanGrad.addColorStop(0, '#5bb9d6');
  oceanGrad.addColorStop(1, '#3388a8');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // World transform
  ctx.setTransform(cam.z * dpr, 0, 0, cam.z * dpr, -cam.x * cam.z * dpr, -cam.y * cam.z * dpr);

  // Animated sea glints
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  for (let i = 0; i < 140; i++) {
    const wx = ((i * 227 + nowMs / 85) % 2700) - 350;
    const wy = ((i * 151) % 2000) - 260;
    ctx.beginPath();
    ctx.roundRect(wx, wy, 16 + (i % 3) * 6, 2.5, 1.5);
    ctx.fill();
  }

  // Island shoreline with surf rings
  const radiusFn = coastRadiusFn(W.seed || 1);
  const drawIslandPath = () => {
    ctx.beginPath();
    for (let k = 0; k <= 240; k++) {
      const a = (k / 240) * Math.PI * 2 - Math.PI;
      const q = radiusFn(a);
      const px = 968 + Math.cos(a) * q * 1030;
      const py = 680 + Math.sin(a) * q * 730;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
  };

  const surfPulse = Math.sin(nowMs / 900) * 4;
  drawIslandPath();
  ctx.strokeStyle = 'rgba(155, 224, 238, 0.55)';
  ctx.lineWidth = 68 + surfPulse;
  ctx.stroke();

  drawIslandPath();
  ctx.strokeStyle = '#9fe0eb';
  ctx.lineWidth = 42;
  ctx.stroke();

  drawIslandPath();
  ctx.strokeStyle = '#f2dfa9';
  ctx.lineWidth = 22;
  ctx.stroke();

  drawIslandPath();
  ctx.fillStyle = '#aad18e';
  ctx.fill();

  // Subtle meadow grid when building
  const isBuildTool = opts.tool !== '' && opts.tool !== '+';
  if (isBuildTool && !opts.isTitleScreen) {
    ctx.strokeStyle = 'rgba(30, 56, 40, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 280; i++) {
      const tile = W.b[i];
      if (tile === '~') continue;
      const gx = colOf(i) * 16 + 4;
      const gy = rowOf(i) * 16 + 4;
      ctx.strokeRect(gx, gy, 72, 72);
    }
  }

  // Seamless roads around built tiles
  for (let i = 0; i < 280; i++) {
    const t = W.b[i];
    if (!t || t === '~') continue;
    const x = colOf(i) * 16 - 16;
    const y = rowOf(i) * 16 - 16;
    roundRect(ctx, x, y, 112, 16, 6, '#e7e1d1');
    roundRect(ctx, x, y + 96, 112, 16, 6, '#e7e1d1');
    roundRect(ctx, x, y, 16, 112, 6, '#e7e1d1');
    roundRect(ctx, x + 96, y, 16, 112, 6, '#e7e1d1');
  }

  // Subtle center lane dashes
  ctx.strokeStyle = 'rgba(130, 122, 102, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([6, 8]);
  for (let i = 0; i < 280; i++) {
    const t = W.b[i];
    if (!t || t === '~') continue;
    const x = colOf(i) * 16 - 16;
    const y = rowOf(i) * 16 - 16;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8);
    ctx.lineTo(x + 104, y + 8);
    ctx.moveTo(x + 8, y + 104);
    ctx.lineTo(x + 104, y + 104);
    ctx.moveTo(x + 8, y + 8);
    ctx.lineTo(x + 8, y + 104);
    ctx.moveTo(x + 104, y + 8);
    ctx.lineTo(x + 104, y + 104);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Render tiles (lakes, wild trees, buildings)
  for (let i = 0; i < 280; i++) {
    const t = W.b[i];
    const x = colOf(i) * 16 + 4;
    const y = rowOf(i) * 16 + 4;

    if (t === '~') {
      if (isLandTile(i, radiusFn)) {
        // Inland scenic pond
        ctx.fillStyle = '#e7d8a8';
        ctx.beginPath();
        ctx.ellipse(x + 36, y + 36, 36, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#53b1cf';
        ctx.beginPath();
        ctx.ellipse(x + 36, y + 36, 32, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(x + 28, y + 29, 9, 3, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      continue;
    }

    if (!t) {
      const q = mulberry32((W.seed || 1) + i);
      const count = q() < 0.36 ? 7 : 2;
      for (let k = 0; k < count; k++) {
        const tx = x + 8 + q() * 56;
        const ty = y + 8 + q() * 56;
        const sway = Math.sin(nowMs / 1300 + i + k) * 0.8;
        drawTree(ctx, tx, ty, 0.85 + q() * 0.3, sway);
      }
      continue;
    }

    drawBuilding(ctx, t, x, y, night, activeWork, nowMs);

    // Heatmap lenses: Kebahagiaan or Properti
    if (opts.overlay === 'bahagia') {
      const residents = W.a.filter((p) => (t === 'R' || t === 'N' ? p.home : p.work) === i);
      if (residents.length > 0) {
        const avgHap = residents.reduce((s, p) => s + p.hap, 0) / residents.length;
        const heatCol =
          avgHap >= 70
            ? 'rgba(45, 179, 122, 0.48)'
            : avgHap >= 48
            ? 'rgba(245, 176, 37, 0.48)'
            : 'rgba(232, 82, 111, 0.56)';
        roundRect(ctx, x + 2, y + 2, 68, 68, 8, heatCol);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px "Plus Jakarta Sans", system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(avgHap)}%`, x + 36, y + 41);
      }
    } else if (opts.overlay === 'properti' && (t === 'R' || t === 'N')) {
      const pr = W.props.find((p) => p.i === i);
      if (pr) {
        const isOwned = pr.ownerId !== null;
        roundRect(
          ctx,
          x + 2,
          y + 2,
          68,
          68,
          8,
          isOwned ? 'rgba(245, 176, 37, 0.42)' : 'rgba(56, 130, 196, 0.44)',
          isOwned ? '#f5b025' : '#6cb4ee',
          2
        );
        roundRect(ctx, x + 6, y + 23, 60, 26, 5, 'rgba(19, 34, 50, 0.88)');
        ctx.fillStyle = isOwned ? '#ffd166' : '#a6d8ff';
        ctx.font = 'bold 8.5px "Plus Jakarta Sans", system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(isOwned ? 'Warga' : 'Pemkot', x + 36, y + 34);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9.5px "Plus Jakarta Sans", system-ui';
        ctx.fillText(`${Math.round(pr.value)} jt`, x + 36, y + 45);
      }
    } else if (cam.z > 1.45 && !'ACDEIFLVMRN'.includes(t)) {
      roundRect(ctx, x + 6, y + 62, 60, 12, 5, 'rgba(19, 34, 50, 0.86)');
      ctx.fillStyle = '#f5f8fc';
      ctx.font = '600 7.5px "Plus Jakarta Sans", system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(BUILDINGS[t].name, x + 36, y + 70.5);
    }
  }

  // Build hover ghost preview
  if (!opts.isTitleScreen && opts.hoverTile !== null && opts.hoverTile >= 0 && opts.hoverTile < 280) {
    const hi = opts.hoverTile;
    const hx = colOf(hi) * 16 + 4;
    const hy = rowOf(hi) * 16 + 4;
    const existing = W.b[hi];

    if (opts.tool in BUILDINGS) {
      const code = opts.tool as BuildingCode;
      const def = BUILDINGS[code];
      const valid = existing === '' && W.kas >= def.cost;
      ctx.save();
      ctx.globalAlpha = 0.72;
      if (existing !== '~') {
        drawBuilding(ctx, code, hx, hy, night, false, nowMs);
      }
      ctx.globalAlpha = 1;
      roundRect(ctx, hx + 1, hy + 1, 70, 70, 8, valid ? 'rgba(45, 179, 122, 0.2)' : 'rgba(232, 82, 111, 0.28)', valid ? '#2db37a' : '#e8526f', 2.5);
      // Cost tag above ghost
      roundRect(ctx, hx + 4, hy - 18, 64, 15, 4, valid ? '#132232' : '#7a1c2d');
      ctx.fillStyle = valid ? '#f5b025' : '#ffccd5';
      ctx.font = 'bold 8.5px "Plus Jakarta Sans", system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(valid ? `Rp${def.cost} jt` : existing === '~' ? 'Air' : existing !== '' ? 'Terisi' : 'Kas kurang', hx + 36, hy - 7.5);
      ctx.restore();
    } else if (opts.tool === 'x' && existing && existing !== '~') {
      roundRect(ctx, hx + 1, hy + 1, 70, 70, 8, 'rgba(232, 82, 111, 0.28)', '#e8526f', 2.5);
      roundRect(ctx, hx + 12, hy - 18, 48, 15, 4, '#7a1c2d');
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 8.5px "Plus Jakarta Sans", system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Gusur', hx + 36, hy - 7.5);
    } else if (opts.tool === '' && existing && existing !== '~') {
      roundRect(ctx, hx + 1, hy + 1, 70, 70, 8, 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.75)', 2);
    }
  }

  // Selected building highlight ring
  if (opts.selectedBuildingTile !== null && !opts.isTitleScreen) {
    const sx = colOf(opts.selectedBuildingTile) * 16 + 2;
    const sy = rowOf(opts.selectedBuildingTile) * 16 + 2;
    const pulse = 0.75 + Math.sin(nowMs / 250) * 0.25;
    roundRect(ctx, sx, sy, 76, 76, 10, 'rgba(245, 176, 37, 0.08)', `rgba(245, 176, 37, ${pulse})`, 3);
  }

  // Citizens & vehicles
  for (const p of W.a) {
    const moving = p.path.length > 0 && !(p.wait && p.wait > 0);
    const x = p.x * 16 + 8;
    const y = p.y * 16 + 8;
    const scale = p.age < 15 ? 0.75 : 1;
    const mode = moving ? p.mode || 'jalan' : 'jalan';

    if (mode !== 'jalan') {
      const horiz = Math.abs((p.path[0]?.[0] ?? p.x) - p.x) > 0.05;
      const [vw, vh] = mode === 'bus' ? [22, 10] : mode === 'mobil' ? [15, 8.5] : [10, 4.5];
      const w = horiz ? vw : vh;
      const h = horiz ? vh : vw;
      const vColor =
        mode === 'bus'
          ? '#f5a623'
          : mode === 'mobil'
          ? ['#e63946', '#f8fafc', '#1d3557'][p.id % 3]
          : '#222b36';
      roundRect(ctx, x - w / 2 + 1, y - h / 2 + 1.5, w, h, 2, 'rgba(0,0,0,0.2)');
      roundRect(ctx, x - w / 2, y - h / 2, w, h, 2, vColor, '#132232', 0.8);
    }

    const dotCol =
      p.age < 22 && p.job < 0
        ? '#ffffff'
        : p.job < 0
        ? '#cbd5e1'
        : p.key?.endsWith('true')
        ? '#f04e75'
        : '#ffd13b';
    circle(ctx, x, y, 3.8 * scale, dotCol, '#132232', 1.1);

    const em = sim.emojis.get(p.id);
    if (em && em.end > nowMs) {
      const lift = (1 - (em.end - nowMs) / 2600) * 14;
      ctx.font = '14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(em.text, x, y - 9 - lift);
    }

    if (opts.selectedCitizenId === p.id && !opts.isTitleScreen) {
      circle(ctx, x, y, 10 + Math.sin(nowMs / 200) * 1.5, 'rgba(245, 176, 37, 0.16)', '#f5b025', 2.2);
    }
  }

  // Particles
  for (const pt of sim.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    circle(ctx, pt.x, pt.y, pt.size, pt.color);
  }
  ctx.globalAlpha = 1;

  // Soft drifting cloud shadows
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  for (let i = 0; i < 4; i++) {
    const cx = ((nowMs * 0.012 + i * 720) % 2800) - 400;
    const cy = 200 + (i % 3) * 340;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 110, 42, -0.1, 0, Math.PI * 2);
    ctx.ellipse(cx + 55, cy - 18, 70, 32, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flood rain overlay
  if (W.ev === 'banjir') {
    ctx.strokeStyle = 'rgba(200, 232, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 120; i++) {
      const rx = ((i * 197 + nowMs * 0.35) % 2400) - 200;
      const ry = ((i * 131 + nowMs * 0.95) % 1600) - 100;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 22);
    }
    ctx.stroke();
  }

  // Smooth gentle nighttime tint
  if (nightAlpha > 0.004) {
    ctx.fillStyle = `rgba(10, 22, 48, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(-500, -500, 3200, 2400);
  }

  ctx.restore();
}
