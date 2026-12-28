// Reusable Side-View 2D Flat-Vector Primitives
// Inspired by the clean Dribbble-style flat-vector aesthetic of the reference GIF

import { W, SCENE_H, roundRect } from './topdown.js';

// Sky gradient + softly drifting flat clouds
export function drawSkyAndClouds(ctx, t = 0) {
  const grad = ctx.createLinearGradient(0, 0, W, SCENE_H);
  grad.addColorStop(0, '#CCFBF1');
  grad.addColorStop(0.55, '#67E8F9');
  grad.addColorStop(1, '#38BDF8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SCENE_H);

  const drawCloud = (cx, cy, s) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(-28, 6, 18, 0, Math.PI * 2);
    ctx.arc(0, -6, 26, 0, Math.PI * 2);
    ctx.arc(30, 5, 19, 0, Math.PI * 2);
    ctx.fillRect(-28, 4, 58, 20);
    ctx.fill();
    ctx.restore();
  };

  drawCloud(((140 - t * 60) % (W + 160) + (W + 160)) % (W + 160) - 80, 74, 1.0);
  drawCloud(((470 - t * 40) % (W + 160) + (W + 160)) % (W + 160) - 80, 56, 0.72);
  drawCloud(((710 - t * 75) % (W + 160) + (W + 160)) % (W + 160) - 80, 108, 0.85);
}

// Flat city/highway road in side-view
export function drawFlatSideRoad(ctx, roadTopY = 305, scroll = 0) {
  // Distant rolling hills
  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.moveTo(0, roadTopY);
  ctx.quadraticCurveTo(180, roadTopY - 85, 390, roadTopY - 25);
  ctx.quadraticCurveTo(600, roadTopY - 95, W, roadTopY - 20);
  ctx.lineTo(W, roadTopY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.moveTo(0, roadTopY);
  ctx.quadraticCurveTo(240, roadTopY - 45, 520, roadTopY - 12);
  ctx.quadraticCurveTo(680, roadTopY - 50, W, roadTopY);
  ctx.closePath();
  ctx.fill();

  // Curb
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, roadTopY, W, 10);

  // Asphalt
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, roadTopY + 10, W, SCENE_H - roadTopY - 10);

  // Scrolling dashed center stripe
  ctx.save();
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 5;
  ctx.setLineDash([40, 32]);
  ctx.lineDashOffset = scroll;
  ctx.beginPath();
  ctx.moveTo(0, roadTopY + 72);
  ctx.lineTo(W, roadTopY + 72);
  ctx.stroke();
  ctx.restore();
}

// Curved hill road (inspired by reference GIF!)
// Returns { y, angle } for a given x along the crest
export function hillRoadY(x) {
  // Parabolic crest peaking near x = 390, y = 268
  const dx = (x - 390) / 420;
  return 268 + dx * dx * 135;
}

export function hillRoadAngle(x) {
  const dy = (2 * (x - 390) / (420 * 420)) * 135;
  return Math.atan2(dy, 1);
}

export function drawHillRoad(ctx, scroll = 0) {
  // Asphalt ribbon following parabola
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.moveTo(0, hillRoadY(0) - 18);
  for (let x = 0; x <= W; x += 20) {
    ctx.lineTo(x, hillRoadY(x) - 18);
  }
  ctx.lineTo(W, SCENE_H);
  ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  ctx.fill();

  // Center dashes along hill
  ctx.save();
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 4;
  ctx.setLineDash([28, 26]);
  ctx.lineDashOffset = scroll;
  ctx.beginPath();
  ctx.moveTo(0, hillRoadY(0) + 12);
  for (let x = 20; x <= W; x += 20) {
    ctx.lineTo(x, hillRoadY(x) + 12);
  }
  ctx.stroke();
  ctx.restore();

  // Foreground emerald hill mound
  const hillGrad = ctx.createLinearGradient(0, 290, 0, SCENE_H);
  hillGrad.addColorStop(0, '#2D9B83');
  hillGrad.addColorStop(1, '#1A5E56');
  ctx.fillStyle = hillGrad;
  ctx.beginPath();
  ctx.moveTo(0, hillRoadY(0) + 34);
  for (let x = 0; x <= W; x += 20) {
    ctx.lineTo(x, hillRoadY(x) + 34);
  }
  ctx.lineTo(W, SCENE_H);
  ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  ctx.fill();
}

// Playful flat-vector side-view car (facing right by default; set flip=true for facing left)
export function drawSideCar(ctx, {
  x, y, angle = 0, scale = 1, flip = false,
  bodyColor = '#2EB898',
  windowColor = '#F1F5F9',
  braking = false,
  headlightFlash = false,
  wheelPhase = 0,
  label = null,
}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip ? -scale : scale, scale);

  // Subtle bounce
  const bounce = Math.sin(wheelPhase * 12) * 1.2;
  ctx.translate(0, bounce);

  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 62, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Headlight flash beam
  if (headlightFlash) {
    const grad = ctx.createLinearGradient(56, -16, 210, -16);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(54, -22);
    ctx.lineTo(210, -64);
    ctx.lineTo(210, 16);
    ctx.lineTo(54, -10);
    ctx.closePath();
    ctx.fill();
  }

  // Lower body
  ctx.fillStyle = bodyColor;
  roundRect(ctx, -58, -32, 116, 30, 12);
  ctx.fill();

  // Rounded cabin dome
  ctx.beginPath();
  ctx.moveTo(-42, -30);
  ctx.quadraticCurveTo(-24, -64, 6, -64);
  ctx.quadraticCurveTo(34, -64, 44, -30);
  ctx.closePath();
  ctx.fill();

  // Windows
  ctx.fillStyle = windowColor;
  ctx.beginPath();
  ctx.moveTo(-33, -32);
  ctx.quadraticCurveTo(-20, -56, 2, -56);
  ctx.lineTo(2, -32);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(8, -56);
  ctx.quadraticCurveTo(28, -56, 36, -32);
  ctx.lineTo(8, -32);
  ctx.closePath();
  ctx.fill();

  // Headlight
  ctx.fillStyle = headlightFlash ? '#FEF08A' : '#FFFFFF';
  ctx.beginPath(); ctx.arc(52, -20, 5.5, 0, Math.PI * 2); ctx.fill();

  // Brake light
  if (braking) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.beginPath(); ctx.arc(-56, -20, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF2D2D';
  } else {
    ctx.fillStyle = '#991B1B';
  }
  roundRect(ctx, -59, -25, 6, 10, 3);
  ctx.fill();

  // Wheels
  const drawWheel = (wx) => {
    ctx.save();
    ctx.translate(wx, -2);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.rotate(wheelPhase * 10);
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.stroke();
    ctx.restore();
  };
  drawWheel(-34);
  drawWheel(34);

  ctx.restore();

  if (label) {
    ctx.save();
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 16;
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, x - tw / 2, y - 86 * scale, tw, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y - 86 * scale + 11);
    ctx.restore();
  }
}

// Heavy truck in side-view
export function drawSideTruck(ctx, { x, y, angle = 0, scale = 1, flip = false }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip ? -scale : scale, scale);

  // Cargo box
  ctx.fillStyle = '#F8FAFC';
  roundRect(ctx, -84, -76, 116, 68, 6);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Stripe
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-82, -32, 112, 10);

  // Cab
  ctx.fillStyle = '#E11D48';
  roundRect(ctx, 34, -56, 44, 48, 8);
  ctx.fill();
  ctx.fillStyle = '#E0F2FE';
  roundRect(ctx, 48, -50, 24, 22, 4);
  ctx.fill();

  // Wheels
  for (const wx of [-56, -24, 56]) {
    ctx.fillStyle = '#1E293B';
    ctx.beginPath(); ctx.arc(wx, -4, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath(); ctx.arc(wx, -4, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Side-view walking pedestrian
export function drawSidePedestrian(ctx, x, y, phase = 0) {
  ctx.save();
  ctx.translate(x, y);
  const step = Math.sin(phase * Math.PI * 6) * 8;
  // Legs
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(step, 0);
  ctx.moveTo(0, -24); ctx.lineTo(-step, 0);
  ctx.stroke();
  // Torso
  ctx.fillStyle = '#EC4899';
  roundRect(ctx, -8, -52, 16, 30, 6);
  ctx.fill();
  // Head
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath(); ctx.arc(0, -61, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Animated distance bracket between x1 and x2 at height y
export function drawDistanceBracket(ctx, x1, x2, y, label, color = '#16A34A') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1, y - 8); ctx.lineTo(x1, y + 8);
  ctx.moveTo(x1, y); ctx.lineTo(x2, y);
  ctx.moveTo(x2, y - 8); ctx.lineTo(x2, y + 8);
  ctx.stroke();

  const mx = (x1 + x2) / 2;
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(label).width + 18;
  roundRect(ctx, mx - tw / 2, y - 28, tw, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, mx, y - 17);
  ctx.restore();
}
