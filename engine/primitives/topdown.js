// Reusable Top-Down 2D Vector Primitives for Driving Theory Animations
// Canvas coordinate system: 800 x 500

export const W = 800;
export const H = 500;
export const SCENE_H = 444; // Bottom 56px reserved for crisp HUD caption bar

export function clamp(v, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeInOut(t) {
  t = clamp(t);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function easeOut(t) {
  t = clamp(t);
  return 1 - Math.pow(1 - t, 3);
}

export function easeIn(t) {
  t = clamp(t);
  return t * t * t;
}

export function seg(t, t0, t1) {
  return clamp((t - t0) / (t1 - t0));
}

// Quadratic Bezier point & tangent angle
export function quadBezier(p0, p1, p2, t) {
  const u = 1 - t;
  const x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
  const y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
  const dx = 2 * u * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const dy = 2 * u * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  return { x, y, angle: Math.atan2(dy, dx) };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

// Draw grass background with subtle lawn stripes
export function drawGrassBackground(ctx) {
  ctx.fillStyle = '#82BD63';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = -H; i < W + H; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 24, 0);
    ctx.lineTo(i - H + 24, H);
    ctx.lineTo(i - H, H);
    ctx.closePath();
    ctx.fill();
  }
}

// Draw a 4-way crossroads centered at (cx, cy) with roadWidth rw
export function drawFourWayRoad(ctx, cx = 400, cy = 222, rw = 156) {
  const half = rw / 2;
  const sw = 16; // sidewalk width

  // Sidewalks
  ctx.fillStyle = '#E5DFD3';
  ctx.fillRect(cx - half - sw, 0, rw + sw * 2, SCENE_H);
  ctx.fillRect(0, cy - half - sw, W, rw + sw * 2);

  // Asphalt
  ctx.fillStyle = '#47505B';
  ctx.fillRect(cx - half, 0, rw, SCENE_H);
  ctx.fillRect(0, cy - half, W, rw);

  // Curb edge highlights
  ctx.strokeStyle = '#C9C1B3';
  ctx.lineWidth = 2;
  const corners = [
    [0, cy - half, cx - half, cy - half, cx - half, 0],
    [W, cy - half, cx + half, cy - half, cx + half, 0],
    [0, cy + half, cx - half, cy + half, cx - half, SCENE_H],
    [W, cy + half, cx + half, cy + half, cx + half, SCENE_H],
  ];
  for (const [x1, y1, x2, y2, x3, y3] of corners) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  }

  // Center dashed lane dividers
  ctx.save();
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  // Top arm
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, cy - half - 8); ctx.stroke();
  // Bottom arm
  ctx.beginPath(); ctx.moveTo(cx, cy + half + 8); ctx.lineTo(cx, SCENE_H); ctx.stroke();
  // Left arm
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(cx - half - 8, cy); ctx.stroke();
  // Right arm
  ctx.beginPath(); ctx.moveTo(cx + half + 8, cy); ctx.lineTo(W, cy); ctx.stroke();
  ctx.restore();
}

// Draw a T-junction: main horizontal road at cy, vertical side road going down from cy
export function drawTJunction(ctx, cx = 400, cy = 155, rw = 150) {
  const half = rw / 2;
  const sw = 16;

  // Sidewalks
  ctx.fillStyle = '#E5DFD3';
  ctx.fillRect(0, cy - half - sw, W, rw + sw * 2);
  ctx.fillRect(cx - half - sw, cy, rw + sw * 2, SCENE_H - cy);

  // Asphalt
  ctx.fillStyle = '#47505B';
  ctx.fillRect(0, cy - half, W, rw);
  ctx.fillRect(cx - half, cy, rw, SCENE_H - cy);

  // Center dashes
  ctx.save();
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy + half + 10); ctx.lineTo(cx, SCENE_H); ctx.stroke();
  ctx.restore();
}

// Draw vertical multi-lane road (e.g., 2 lanes going up, or 2-way)
export function drawVerticalRoad(ctx, cx = 400, rw = 220, lanes = 2, oneWay = true, dashOffset = 0) {
  const half = rw / 2;
  const sw = 18;
  ctx.fillStyle = '#E5DFD3';
  ctx.fillRect(cx - half - sw, 0, rw + sw * 2, SCENE_H);
  ctx.fillStyle = '#47505B';
  ctx.fillRect(cx - half, 0, rw, SCENE_H);

  // Edge solid lines
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - half + 6, 0); ctx.lineTo(cx - half + 6, SCENE_H);
  ctx.moveTo(cx + half - 6, 0); ctx.lineTo(cx + half - 6, SCENE_H);
  ctx.stroke();

  // Lane dividers
  ctx.save();
  ctx.strokeStyle = oneWay ? '#F8FAFC' : '#FBBF24';
  ctx.lineWidth = 3;
  if (oneWay) {
    ctx.setLineDash([18, 16]);
    ctx.lineDashOffset = -dashOffset;
  }
  const laneW = rw / lanes;
  for (let i = 1; i < lanes; i++) {
    const x = cx - half + laneW * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, SCENE_H);
    ctx.stroke();
  }
  ctx.restore();
}

// Draw zebra crossing (horizontal or vertical)
export function drawZebraCrossing(ctx, x, y, length, width, vertical = false) {
  ctx.fillStyle = '#F8FAFC';
  const stripe = 10;
  const gap = 9;
  if (!vertical) {
    for (let sx = x; sx < x + length - 4; sx += stripe + gap) {
      ctx.fillRect(sx, y, stripe, width);
    }
  } else {
    for (let sy = y; sy < y + length - 4; sy += stripe + gap) {
      ctx.fillRect(x, sy, width, stripe);
    }
  }
}

// Draw Yellow Box Junction crisscross
export function drawYellowBox(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  const step = 28;
  for (let d = -h; d < w + h; d += step) {
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d - h, y + h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d + h, y + h);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
}

// Draw stop line or give way triangles
export function drawGiveWayLine(ctx, x, y, length, horizontal = true) {
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  if (horizontal) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + length);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawStopLine(ctx, x, y, length, horizontal = true) {
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.beginPath();
  if (horizontal) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + length);
  }
  ctx.stroke();
}

// Draw a crisp top-down car pointing along +X (angle = 0 means facing right, -PI/2 means facing up)
export function drawCar(ctx, {
  x, y, angle = -Math.PI / 2,
  color = '#2563EB', roofColor = '#60A5FA',
  length = 68, width = 36,
  braking = false,
  blinker = null, // 'left' | 'right' | 'hazard' | null
  headlights = false,
  blinkOn = false,
  label = null,
}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Soft shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  roundRect(ctx, -length / 2 + 2, -width / 2 + 4, length, width, 10);
  ctx.fill();

  // Headlight cones
  if (headlights) {
    const grad = ctx.createLinearGradient(length / 2, 0, length / 2 + 58, 0);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(length / 2 - 2, -width / 2 + 4);
    ctx.lineTo(length / 2 + 58, -width / 2 - 14);
    ctx.lineTo(length / 2 + 58, width / 2 + 14);
    ctx.lineTo(length / 2 - 2, width / 2 - 4);
    ctx.closePath();
    ctx.fill();
  }

  // Car body
  ctx.fillStyle = color;
  roundRect(ctx, -length / 2, -width / 2, length, width, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Front windshield
  ctx.fillStyle = '#1E293B';
  roundRect(ctx, 4, -width / 2 + 4, 15, width - 8, 4);
  ctx.fill();

  // Rear window
  ctx.fillStyle = '#1E293B';
  roundRect(ctx, -length / 2 + 8, -width / 2 + 5, 10, width - 10, 3);
  ctx.fill();

  // Roof
  ctx.fillStyle = roofColor;
  roundRect(ctx, -length / 2 + 17, -width / 2 + 5, 22, width - 10, 5);
  ctx.fill();

  // Headlights
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(length / 2 - 4, -width / 2 + 4, 4, 7);
  ctx.fillRect(length / 2 - 4, width / 2 - 11, 4, 7);

  // Tail / Brake lights
  if (braking) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.beginPath();
    ctx.arc(-length / 2, -width / 2 + 7, 9, 0, Math.PI * 2);
    ctx.arc(-length / 2, width / 2 - 7, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF2D2D';
  } else {
    ctx.fillStyle = '#991B1B';
  }
  ctx.fillRect(-length / 2, -width / 2 + 4, 4, 7);
  ctx.fillRect(-length / 2, width / 2 - 11, 4, 7);

  // Blinkers (note: in local +X coords, -Y is LEFT of car, +Y is RIGHT of car)
  if (blinker && blinkOn) {
    const drawBlink = (by) => {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.beginPath();
      ctx.arc(length / 2 - 3, by, 8, 0, Math.PI * 2);
      ctx.arc(-length / 2 + 3, by, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(length / 2 - 3, by, 4, 0, Math.PI * 2);
      ctx.arc(-length / 2 + 3, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    };
    if (blinker === 'left' || blinker === 'hazard') drawBlink(-width / 2 + 2);
    if (blinker === 'right' || blinker === 'hazard') drawBlink(width / 2 - 2);
  }

  ctx.restore();

  // Optional upright pill label ("YOU")
  if (label) {
    ctx.save();
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 12;
    const lx = x - tw / 2;
    const ly = y - 10;
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, lx, ly, tw, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, ly + 9.5);
    ctx.restore();
  }
}

// Draw a city bus
export function drawBus(ctx, { x, y, angle = -Math.PI / 2, blinker = null, blinkOn = false }) {
  const length = 128;
  const width = 44;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  roundRect(ctx, -length / 2 + 3, -width / 2 + 4, length, width, 8);
  ctx.fill();

  // Body
  ctx.fillStyle = '#F59E0B';
  roundRect(ctx, -length / 2, -width / 2, length, width, 8);
  ctx.fill();
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Roof panel & AC units
  ctx.fillStyle = '#FCD34D';
  roundRect(ctx, -length / 2 + 10, -width / 2 + 5, length - 28, width - 10, 5);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  roundRect(ctx, -20, -11, 26, 22, 4); ctx.fill();
  roundRect(ctx, -50, -10, 18, 20, 4); ctx.fill();

  // Windshield
  ctx.fillStyle = '#1E293B';
  roundRect(ctx, length / 2 - 16, -width / 2 + 4, 11, width - 8, 3);
  ctx.fill();

  // Blinker
  if (blinker && blinkOn) {
    const by = blinker === 'left' ? -width / 2 + 2 : width / 2 - 2;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.beginPath();
    ctx.arc(length / 2 - 3, by, 10, 0, Math.PI * 2);
    ctx.arc(-length / 2 + 4, by, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(length / 2 - 3, by, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Draw an ambulance with alternating red/blue lightbar
export function drawAmbulance(ctx, { x, y, angle = -Math.PI / 2, sirenPhase = 0 }) {
  const length = 86;
  const width = 40;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  roundRect(ctx, -length / 2 + 2, -width / 2 + 4, length, width, 8);
  ctx.fill();

  // White body
  ctx.fillStyle = '#F8FAFC';
  roundRect(ctx, -length / 2, -width / 2, length, width, 8);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Red stripe & medical cross
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-length / 2 + 4, -width / 2 + 2, length - 28, 4);
  ctx.fillRect(-length / 2 + 4, width / 2 - 6, length - 28, 4);
  ctx.fillRect(-18, -3, 18, 6);
  ctx.fillRect(-12, -9, 6, 18);

  // Windshield
  ctx.fillStyle = '#1E293B';
  roundRect(ctx, length / 2 - 19, -width / 2 + 4, 12, width - 8, 3);
  ctx.fill();

  // Flashing lightbar
  const redOn = Math.floor(sirenPhase * 8) % 2 === 0;
  const glowR = ctx.createRadialGradient(14, -8, 2, 14, -8, 28);
  glowR.addColorStop(0, redOn ? 'rgba(239,68,68,0.85)' : 'rgba(59,130,246,0.85)');
  glowR.addColorStop(1, 'rgba(239,68,68,0)');
  ctx.fillStyle = glowR;
  ctx.beginPath(); ctx.arc(14, -8, 28, 0, Math.PI * 2); ctx.fill();

  const glowB = ctx.createRadialGradient(14, 8, 2, 14, 8, 28);
  glowB.addColorStop(0, redOn ? 'rgba(59,130,246,0.85)' : 'rgba(239,68,68,0.85)');
  glowB.addColorStop(1, 'rgba(59,130,246,0)');
  ctx.fillStyle = glowB;
  ctx.beginPath(); ctx.arc(14, 8, 28, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = redOn ? '#EF4444' : '#3B82F6';
  ctx.fillRect(11, -13, 6, 11);
  ctx.fillStyle = redOn ? '#3B82F6' : '#EF4444';
  ctx.fillRect(11, 2, 6, 11);

  ctx.restore();
}

// Draw a top-down walking pedestrian
export function drawPedestrian(ctx, x, y, phase = 0) {
  ctx.save();
  ctx.translate(x, y);
  const swing = Math.sin(phase * Math.PI * 6) * 4;
  // Shadow
  ctx.fillStyle = 'rgba(15,23,42,0.22)';
  ctx.beginPath(); ctx.arc(2, 3, 10, 0, Math.PI * 2); ctx.fill();
  // Shoulders
  ctx.fillStyle = '#EC4899';
  roundRect(ctx, -11, -6 + swing * 0.3, 22, 12, 6);
  ctx.fill();
  // Head
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1E293B';
  ctx.beginPath(); ctx.arc(0, -1, 5.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Draw a top-down traffic light box
export function drawTrafficLight(ctx, x, y, active = 'green', horizontal = false) {
  ctx.save();
  ctx.translate(x, y);
  if (horizontal) ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#1E293B';
  roundRect(ctx, -12, -26, 24, 52, 6);
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const lights = [
    { key: 'red', cy: -15, on: '#EF4444', off: '#450A0A' },
    { key: 'amber', cy: 0, on: '#F59E0B', off: '#451A03' },
    { key: 'green', cy: 15, on: '#22C55E', off: '#052E16' },
  ];
  for (const l of lights) {
    const isOn = active === l.key;
    if (isOn) {
      ctx.fillStyle = l.on + '55';
      ctx.beginPath(); ctx.arc(0, l.cy, 11, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = isOn ? l.on : l.off;
    ctx.beginPath(); ctx.arc(0, l.cy, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Draw Give Way triangular sign (UAE inverted red-white triangle)
export function drawGiveWaySign(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-18, -14);
  ctx.lineTo(18, -14);
  ctx.lineTo(0, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 7px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GIVE', 0, -4);
  ctx.fillText('WAY', 0, 4);
  ctx.restore();
}

// Draw Police Officer in center of intersection raising STOP hand
export function drawPoliceOfficer(ctx, x, y, pulse = 0) {
  ctx.save();
  ctx.translate(x, y);
  // Pulsing authority ring
  const r = 24 + Math.sin(pulse * Math.PI * 4) * 4;
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

  // High-vis vest shoulders
  ctx.fillStyle = '#A3E635';
  roundRect(ctx, -16, -9, 32, 18, 8);
  ctx.fill();
  ctx.strokeStyle = '#1E3A8A';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Raised STOP arm + palm
  ctx.fillStyle = '#1E3A8A';
  roundRect(ctx, 10, 4, 8, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(14, 21, 5.5, 0, Math.PI * 2); ctx.fill();

  // Officer cap
  ctx.fillStyle = '#1E3A8A';
  ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath(); ctx.arc(0, 3, 2, 0, Math.PI * 2); ctx.fill();

  // STOP badge next to officer
  ctx.fillStyle = '#DC2626';
  roundRect(ctx, 22, -13, 44, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STOP', 44, -2);
  ctx.restore();
}

// Animated dashed guide arrow along straight line or quad bezier
export function drawDashedArrow(ctx, x1, y1, x2, y2, color = '#FACC15', phase = 0, cx = null, cy = null) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -phase * 48;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  if (cx !== null && cy !== null) {
    ctx.quadraticCurveTo(cx, cy, x2, y2);
  } else {
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();

  // Arrowhead
  const ang = cx !== null ? Math.atan2(y2 - cy, x2 - cx) : Math.atan2(y2 - y1, x2 - x1);
  ctx.setLineDash([]);
  ctx.translate(x2, y2);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(-10, -7);
  ctx.lineTo(-10, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Green Checkmark or Red X floating badge
export function drawBadge(ctx, x, y, type = 'check', scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Drop shadow
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.beginPath(); ctx.arc(0, 3, 19, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = type === 'check' ? '#16A34A' : type === 'cross' ? '#DC2626' : '#F59E0B';
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'check') {
    ctx.beginPath();
    ctx.moveTo(-7, 1);
    ctx.lineTo(-2, 6);
    ctx.lineTo(8, -6);
    ctx.stroke();
  } else if (type === 'cross') {
    ctx.beginPath();
    ctx.moveTo(-6, -6); ctx.lineTo(6, 6);
    ctx.moveTo(6, -6); ctx.lineTo(-6, 6);
    ctx.stroke();
  } else {
    ctx.font = '800 20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 1);
  }
  ctx.restore();
}

// Crisp bottom HUD caption bar (56px tall)
export function drawHUD(ctx, { mode, title, subtitle }) {
  const y = SCENE_H;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, y, W, H - SCENE_H);

  // Top accent line
  ctx.fillStyle = mode === 'answer' ? '#22C55E' : '#F59E0B';
  ctx.fillRect(0, y, W, 3);

  // Pill badge
  const pillText = mode === 'answer' ? '✓ RIGHT MOVE' : '? SCENARIO';
  const pillColor = mode === 'answer' ? '#16A34A' : '#D97706';
  ctx.fillStyle = pillColor;
  roundRect(ctx, 18, y + 14, 118, 28, 14);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, 18 + 59, y + 28.5);

  // Title + Subtitle
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(title, 150, y + 22);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, 150, y + 41);
}
