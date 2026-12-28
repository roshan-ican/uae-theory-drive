// Chapters 2–8 & Road Signs: 33 Driving Scenarios (q13–q45, Question + Answer Modes)
// UAE Right-Hand Traffic (800 x 500 canvas, 444px scene + 56px HUD)

import {
  W, SCENE_H, clamp, lerp, easeInOut, easeOut, seg, quadBezier, roundRect,
  drawGrassBackground, drawFourWayRoad, drawVerticalRoad,
  drawZebraCrossing, drawGiveWayLine, drawStopLine,
  drawCar, drawPedestrian, drawTrafficLight, drawGiveWaySign,
  drawDashedArrow, drawBadge, drawHUD
} from '../primitives/topdown.js';

import {
  drawSkyAndClouds, drawFlatSideRoad, drawSideCar, drawSideTruck, drawDistanceBracket
} from '../primitives/sideview.js';

const YOU = { color: '#2563EB', roofColor: '#60A5FA', label: 'YOU' };
const GREEN = { color: '#10B981', roofColor: '#6EE7B7' };
const RED = { color: '#EF4444', roofColor: '#FCA5A5' };
const AMBER = { color: '#F59E0B', roofColor: '#FDE68A' };
const SLATE = { color: '#64748B', roofColor: '#CBD5E1' };

function blink(t, freq = 6) { return Math.floor(t * freq) % 2 === 0; }

// --- Reusable Extra Helpers ---

function drawRoundabout(ctx, cx = 400, cy = 222) {
  drawGrassBackground(ctx);
  const armW = 136;
  const outerR = 142;
  const innerR = 54;

  // Sidewalks
  ctx.fillStyle = '#E5DFD3';
  ctx.fillRect(cx - armW / 2 - 14, 0, armW + 28, SCENE_H);
  ctx.fillRect(0, cy - armW / 2 - 14, W, armW + 28);
  ctx.beginPath(); ctx.arc(cx, cy, outerR + 14, 0, Math.PI * 2); ctx.fill();

  // Asphalt
  ctx.fillStyle = '#47505B';
  ctx.fillRect(cx - armW / 2, 0, armW, SCENE_H);
  ctx.fillRect(0, cy - armW / 2, W, armW);
  ctx.beginPath(); ctx.arc(cx, cy, outerR, 0, Math.PI * 2); ctx.fill();

  // Dashed lane ring between outer & inner lanes
  ctx.save();
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath(); ctx.arc(cx, cy, (outerR + innerR) / 2, 0, Math.PI * 2); ctx.stroke();
  // Arm center lines
  ctx.beginPath();
  ctx.moveTo(cx, 0); ctx.lineTo(cx, cy - outerR + 4);
  ctx.moveTo(cx, cy + outerR - 4); ctx.lineTo(cx, SCENE_H);
  ctx.moveTo(0, cy); ctx.lineTo(cx - outerR + 4, cy);
  ctx.moveTo(cx + outerR - 4, cy); ctx.lineTo(W, cy);
  ctx.stroke();
  ctx.restore();

  // Center island
  ctx.fillStyle = '#E5DFD3';
  ctx.beginPath(); ctx.arc(cx, cy, innerR + 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#74B457';
  ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, Math.PI * 2); ctx.fill();

  // Give way line at bottom entry
  drawGiveWayLine(ctx, cx + 4, cy + outerR - 4, armW / 2 - 8, true);
  drawGiveWaySign(ctx, cx + armW / 2 + 32, cy + outerR + 14);
}

function drawNightSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, '#090D16');
  g.addColorStop(0.65, '#1E293B');
  g.addColorStop(1, '#334155');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SCENE_H);
  // Stars & moon
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath(); ctx.arc(680, 68, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath(); ctx.arc(690, 62, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (const [sx, sy] of [[90,55],[190,82],[310,45],[440,70],[540,48],[740,105]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawNightRoad(ctx, roadTop = 300, scroll = 0) {
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, roadTop, W, SCENE_H - roadTop);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, roadTop, W, 6);
  ctx.save();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 4;
  ctx.setLineDash([36, 30]);
  ctx.lineDashOffset = scroll;
  ctx.beginPath(); ctx.moveTo(0, roadTop + 68); ctx.lineTo(W, roadTop + 68); ctx.stroke();
  ctx.restore();
}

function drawBeam(ctx, x, y, highBeam = true, facingRight = true) {
  const dir = facingRight ? 1 : -1;
  const len = highBeam ? 320 : 155;
  const spreadTop = highBeam ? -68 : -8;
  const spreadBot = highBeam ? 24 : 26;
  const grad = ctx.createLinearGradient(x, y, x + dir * len, y);
  grad.addColorStop(0, highBeam ? 'rgba(254, 240, 138, 0.85)' : 'rgba(254, 249, 195, 0.65)');
  grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.lineTo(x + dir * len, y + spreadTop);
  ctx.lineTo(x + dir * len, y + spreadBot);
  ctx.lineTo(x, y + 6);
  ctx.closePath();
  ctx.fill();
}

function drawStopSign(ctx, x, y, r = 20) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STOP', 0, 1);
  ctx.restore();
}

function drawWarningTriangle(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -14); ctx.lineTo(15, 12); ctx.lineTo(-15, 12); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawCyclist(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // Bike frame
  ctx.fillStyle = '#1E293B';
  roundRect(ctx, -3, -18, 6, 36, 3); ctx.fill();
  // Handlebars
  ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(10, -10); ctx.stroke();
  // Rider
  ctx.fillStyle = '#F97316';
  roundRect(ctx, -9, -6, 18, 14, 6); ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath(); ctx.arc(0, -1, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCamel(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#C28E5C';
  // Legs
  ctx.fillRect(-26, -34, 7, 34);
  ctx.fillRect(-10, -34, 7, 34);
  ctx.fillRect(14, -34, 7, 34);
  ctx.fillRect(26, -34, 7, 34);
  // Body & hump
  ctx.beginPath();
  ctx.ellipse(2, -46, 34, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -64, 18, Math.PI, 0);
  ctx.fill();
  // Neck & head
  ctx.strokeStyle = '#C28E5C';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, -46);
  ctx.quadraticCurveTo(-44, -44, -46, -72);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-52, -74, 12, 7, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ================= CHAPTER 2 (q13–q20) =================

// Q13: Roundabout — Turning Right (First Exit)
function renderQ13(ctx, mode, t) {
  const cx = 400, cy = 222;
  drawRoundabout(ctx, cx, cy);
  const outerLaneR = 120;
  const entryX = cx + 48;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.85));
    const gAng = lerp(Math.PI * 0.95, Math.PI * 0.62, p);
    const gx = cx + Math.cos(gAng) * outerLaneR;
    const gy = cy + Math.sin(gAng) * outerLaneR;

    drawCar(ctx, { x: gx, y: gy, angle: gAng - Math.PI / 2, ...GREEN });
    drawCar(ctx, { x: entryX, y: lerp(420, 386, p), angle: -Math.PI / 2, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawDashedArrow(ctx, entryX, 350, 620, cy + 44, '#60A5FA', t, 520, 315);
    drawBadge(ctx, cx + 48, cy + 125, 'question', 1);
    drawHUD(ctx, { mode, title: '2.1.3 Roundabout — First Exit (Right)', subtitle: 'Green car is inside the roundabout. How should YOU enter and turn right?' });
  } else {
    // Wait for circulating green car to clear, then smoothly enter outer lane and exit right
    const gAng = lerp(Math.PI * 0.95, Math.PI * 0.12, easeInOut(seg(t, 0, 0.58)));
    const gx = cx + Math.cos(gAng) * outerLaneR;
    const gy = cy + Math.sin(gAng) * outerLaneR;
    const exitT = easeInOut(seg(t, 0.55, 1.0));
    let bx = entryX, by = 384, bang = -Math.PI / 2;
    if (t >= 0.55) {
      const pt = quadBezier({ x: entryX, y: 384 }, { x: 525, y: 320 }, { x: 690, y: cy + 42 }, exitT);
      bx = pt.x; by = pt.y; bang = pt.angle;
    }
    drawDashedArrow(ctx, entryX, 360, 690, cy + 42, '#22C55E', t, 525, 320);
    drawCar(ctx, { x: gx, y: gy, angle: gAng - Math.PI / 2, ...GREEN });
    drawCar(ctx, { x: bx, y: by, angle: bang, braking: t < 0.52, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawBadge(ctx, entryX + 62, 384, 'check', 1);
    drawHUD(ctx, { mode, title: 'Roundabout Right Turn (p. 38)', subtitle: 'Stay in the right lane, yield to roundabout traffic, signal right and exit.' });
  }
}

// Q14: Roundabout — Turning Left (Third Exit)
function renderQ14(ctx, mode, t) {
  const cx = 400, cy = 222;
  drawRoundabout(ctx, cx, cy);
  const innerR = 82;
  const leftEntryX = cx + 18;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.85));
    drawCar(ctx, { x: leftEntryX, y: lerp(420, 384, p), angle: -Math.PI / 2, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawDashedArrow(ctx, leftEntryX, 345, 175, cy - 38, '#60A5FA', t, 520, 90);
    drawBadge(ctx, cx, cy, 'question', 1);
    drawHUD(ctx, { mode, title: '2.1.3 Roundabout — Turning Left', subtitle: 'Which lane do you use to turn left at a 2-lane roundabout, and when do you signal right?' });
  } else {
    // Enter inner lane counter-clockwise, then signal right before taking left exit
    let bx, by, bang;
    if (t < 0.2) {
      const p = easeOut(seg(t, 0, 0.2));
      bx = leftEntryX; by = lerp(405, cy + innerR, p); bang = -Math.PI / 2;
    } else if (t < 0.78) {
      const p = easeInOut(seg(t, 0.2, 0.78));
      const ang = lerp(Math.PI * 0.45, -Math.PI * 0.92, p);
      bx = cx + Math.cos(ang) * innerR;
      by = cy + Math.sin(ang) * innerR;
      bang = ang - Math.PI / 2;
    } else {
      const p = easeInOut(seg(t, 0.78, 1.0));
      bx = lerp(cx - innerR, 110, p);
      by = lerp(cy - 20, cy - 36, p);
      bang = Math.PI;
    }
    const sig = t < 0.65 ? 'left' : 'right';
    drawCar(ctx, { x: bx, y: by, angle: bang, blinker: sig, blinkOn: blink(t), ...YOU });
    drawBadge(ctx, 215, cy - 82, 'check', 1);
    drawHUD(ctx, { mode, title: 'Roundabout Left Turn (p. 38)', subtitle: 'Use the left/inner lane around the island, then signal RIGHT before exiting.' });
  }
}

// Q15: One-Way Street — Left Turn Positioning
function renderQ15(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, cy = 222, rw = 160;
  drawFourWayRoad(ctx, cx, cy, rw);

  // One-way blue sign & painted UP arrows on both bottom lanes
  ctx.fillStyle = '#0284C7';
  roundRect(ctx, cx + rw / 2 + 24, 300, 38, 52, 6); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.moveTo(cx + rw / 2 + 43, 308); ctx.lineTo(cx + rw / 2 + 53, 324); ctx.lineTo(cx + rw / 2 + 47, 324); ctx.lineTo(cx + rw / 2 + 47, 344); ctx.lineTo(cx + rw / 2 + 39, 344); ctx.lineTo(cx + rw / 2 + 39, 324); ctx.lineTo(cx + rw / 2 + 33, 324); ctx.closePath(); ctx.fill();

  const leftEdgeX = cx - 42;
  const rightEdgeX = cx + 42;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    drawCar(ctx, { x: cx, y: lerp(410, 340, p), angle: -Math.PI / 2, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawDashedArrow(ctx, cx, 300, 170, cy - 36, '#60A5FA', t, cx, cy - 36);
    drawBadge(ctx, leftEdgeX, 330, 'question', 1);
    drawHUD(ctx, { mode, title: '2.1.2 One-Way Street — Turning Left', subtitle: 'Both lanes go ONE WAY ahead. Where should YOU position to turn left?' });
  } else {
    const moveLeft = easeInOut(seg(t, 0, 0.42));
    const turnT = easeInOut(seg(t, 0.45, 1.0));
    let bx = lerp(cx, leftEdgeX, moveLeft), by = lerp(410, 320, moveLeft), bang = -Math.PI / 2;
    if (t >= 0.45) {
      const pt = quadBezier({ x: leftEdgeX, y: 320 }, { x: leftEdgeX, y: cy - 36 }, { x: 140, y: cy - 36 }, turnT);
      bx = pt.x; by = pt.y; bang = pt.angle;
    }
    // Straight traffic passing smoothly on the right
    drawCar(ctx, { x: rightEdgeX, y: lerp(430, 50, easeInOut(t)), angle: -Math.PI / 2, ...GREEN });
    drawDashedArrow(ctx, leftEdgeX, 310, 145, cy - 36, '#22C55E', t, leftEdgeX, cy - 36);
    drawCar(ctx, { x: bx, y: by, angle: bang, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawBadge(ctx, leftEdgeX - 56, 320, 'check', 1);
    drawHUD(ctx, { mode, title: 'One-Way Street Positioning (p. 37)', subtitle: 'Keep as far to the LEFT edge as possible when turning left from a one-way street.' });
  }
}

// Q16: Blind Spot / Lane Change
function renderQ16(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, rw = 210;
  drawVerticalRoad(ctx, cx, rw, 2, true, t * 140);
  const leftX = cx - 52, rightX = cx + 52;

  if (mode === 'question') {
    // Blind spot red translucent wedge on left rear of blue car
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
    ctx.beginPath();
    ctx.moveTo(rightX - 18, 225);
    ctx.lineTo(leftX - 35, 295);
    ctx.lineTo(leftX - 35, 215);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawCar(ctx, { x: rightX, y: 215, angle: -Math.PI / 2, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: leftX, y: 265, angle: -Math.PI / 2, ...RED });
    drawDashedArrow(ctx, rightX - 12, 180, leftX, 115, '#FACC15', t, leftX, 175);
    drawBadge(ctx, leftX - 48, 265, 'question', 1);
    drawHUD(ctx, { mode, title: '2.3.2 Hidden Car in Your Blind Spot', subtitle: 'You signal to move left, but a red car sits in your blind spot. What must you do?' });
  } else {
    // Blue car holds lane until red car passes ahead, then changes lanes safely
    const redY = lerp(275, 45, easeInOut(seg(t, 0, 0.55)));
    const changeT = easeInOut(seg(t, 0.58, 0.96));
    const bx = lerp(rightX, leftX, changeT);
    const by = lerp(235, 165, changeT);
    const bang = -Math.PI / 2 - Math.sin(changeT * Math.PI) * 0.28;

    drawCar(ctx, { x: leftX, y: redY, angle: -Math.PI / 2, ...RED });
    drawCar(ctx, { x: bx, y: by, angle: bang, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawBadge(ctx, rightX + 64, 215, 'check', 1);
    drawHUD(ctx, { mode, title: 'Mirror · Signal · Blind Spot Check (p. 41)', subtitle: 'Glance over your shoulder, let the hidden car pass, then change lanes smoothly.' });
  }
}

// Q17: Safe U-Turn on Dual Carriageway
function renderQ17(ctx, mode, t) {
  drawGrassBackground(ctx);
  // Horizontal dual carriageway with central median + U-turn opening
  ctx.fillStyle = '#47505B';
  ctx.fillRect(0, 82, W, 280);
  // Median islands left and right of gap (x=340..470)
  ctx.fillStyle = '#E5DFD3';
  ctx.fillRect(0, 206, 330, 32);
  ctx.fillRect(480, 206, W - 480, 32);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 212, 324, 20);
  ctx.fillRect(486, 212, W - 486, 20);

  // Lane dashes
  ctx.save();
  ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 3; ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(0, 144); ctx.lineTo(W, 144);
  ctx.moveTo(0, 300); ctx.lineTo(W, 300);
  ctx.stroke();
  ctx.restore();

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    drawCar(ctx, { x: lerp(240, 345, p), y: 266, angle: 0, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: lerp(690, 520, p), y: 174, angle: Math.PI, ...GREEN });
    drawDashedArrow(ctx, 385, 266, 260, 174, '#60A5FA', t, 465, 220);
    drawBadge(ctx, 405, 222, 'question', 1);
    drawHUD(ctx, { mode, title: '2.5.3 Permitted U-Turn Opening', subtitle: 'You are in the left U-turn lane while oncoming traffic approaches. What do you do?' });
  } else {
    const greenX = lerp(700, 60, easeInOut(seg(t, 0, 0.52)));
    const uT = easeInOut(seg(t, 0.54, 1.0));
    let bx = 345, by = 266, bang = 0;
    if (t >= 0.54) {
      const ang = lerp(Math.PI / 2, -Math.PI / 2, uT);
      bx = 385 + Math.cos(ang) * 46;
      by = 220 + Math.sin(ang) * 46;
      bang = ang - Math.PI / 2;
      if (uT > 0.85) {
        bx = lerp(385, 230, (uT - 0.85) / 0.15);
        by = 174;
        bang = Math.PI;
      }
    }
    drawCar(ctx, { x: greenX, y: 174, angle: Math.PI, ...GREEN });
    drawCar(ctx, { x: bx, y: by, angle: bang, braking: t < 0.52, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawBadge(ctx, 345, 326, 'check', 1);
    drawHUD(ctx, { mode, title: 'Safe U-Turn Procedure (p. 47)', subtitle: 'Wait in the far-left lane until ALL oncoming lanes are clear, then turn smoothly.' });
  }
}

// Q18: Parking Distance (5m clear of Zebra Crossing & Junction)
function renderQ18(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, cy = 195, rw = 156;
  drawFourWayRoad(ctx, cx, cy, rw);
  drawZebraCrossing(ctx, cx - rw / 2 + 8, cy + rw / 2 + 12, rw - 16, 30, false);

  // 5m forbidden zone highlighted along right curb before zebra crossing
  const zoneY = cy + rw / 2 + 44;
  ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
  ctx.fillRect(cx + rw / 2 - 42, zoneY, 40, 68);
  ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
  ctx.strokeRect(cx + rw / 2 - 42, zoneY, 40, 68);
  ctx.setLineDash([]);

  // Legal parking bay further back
  ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
  ctx.fillRect(cx + rw / 2 - 42, zoneY + 76, 40, 78);
  ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 2;
  ctx.strokeRect(cx + rw / 2 - 42, zoneY + 76, 40, 78);

  if (mode === 'question') {
    drawCar(ctx, { x: cx + rw / 2 - 22, y: zoneY + 34, angle: -Math.PI / 2, ...RED, length: 58, width: 32 });
    drawPedestrian(ctx, cx + 10, cy + rw / 2 + 27, t);
    drawBadge(ctx, cx + rw / 2 + 34, zoneY + 34, 'question', 1);
    drawHUD(ctx, { mode, title: '2.5.2 Parking Near a Zebra Crossing', subtitle: 'Is it legal to park within 5 metres before a pedestrian crossing or corner?' });
  } else {
    drawBadge(ctx, cx + rw / 2 - 22, zoneY + 34, 'cross', 1);
    drawCar(ctx, { x: cx + rw / 2 - 22, y: zoneY + 115, angle: -Math.PI / 2, ...YOU, length: 58, width: 32 });
    drawBadge(ctx, cx + rw / 2 + 36, zoneY + 115, 'check', 1);
    drawPedestrian(ctx, lerp(cx + 55, cx - 55, easeInOut(t)), cy + rw / 2 + 27, t);
    drawHUD(ctx, { mode, title: 'Keep 5 Metres Clear (p. 45)', subtitle: 'Never park within 5 m of a crossing or junction — keep sightlines clear.' });
  }
}

// Q19: Children Near Parked Cars (Side-View)
function renderQ19(ctx, mode, t) {
  drawSkyAndClouds(ctx, t);
  const roadTop = 300;
  drawFlatSideRoad(ctx, roadTop, mode === 'question' ? t * 140 : t * 35);

  // Parked cars along curb
  drawSideCar(ctx, { x: 460, y: roadTop + 26, bodyColor: '#64748B', scale: 0.85 });
  drawSideCar(ctx, { x: 650, y: roadTop + 26, bodyColor: '#F59E0B', scale: 0.85 });

  // Bouncing red ball rolling out from between parked cars
  const ballX = lerp(555, 515, easeOut(seg(t, 0, 0.7)));
  const ballY = roadTop + 76 - Math.abs(Math.sin(t * Math.PI * 5)) * 18;
  ctx.fillStyle = '#EF4444';
  ctx.beginPath(); ctx.arc(ballX, ballY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.stroke();

  if (mode === 'question') {
    const youX = lerp(120, 290, easeOut(seg(t, 0, 0.85)));
    drawSideCar(ctx, { x: youX, y: roadTop + 86, bodyColor: '#2563EB', wheelPhase: t * 3, label: 'YOU' });
    drawBadge(ctx, 540, roadTop - 32, 'question', 1);
    drawHUD(ctx, { mode, title: '2.4.3 Ball Rolling Out Between Parked Cars', subtitle: 'A ball bounces into your residential street. What must you anticipate?' });
  } else {
    const youX = lerp(120, 340, easeOut(seg(t, 0, 0.45)));
    drawSideCar(ctx, { x: youX, y: roadTop + 86, bodyColor: '#2563EB', braking: t > 0.15, wheelPhase: (1 - seg(t, 0, 0.45)) * 2, label: 'YOU' });
    drawBadge(ctx, youX, roadTop - 18, 'check', 1);
    drawHUD(ctx, { mode, title: 'Expect Children — Brake Early (p. 44)', subtitle: 'Slow down immediately and prepare to stop — a child often runs out after a ball.' });
  }
}

// Q20: Passing a Cyclist Safely
function renderQ20(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, rw = 210;
  drawVerticalRoad(ctx, cx, rw, 2, true, t * 120);
  const cycX = cx + 76;

  if (mode === 'question') {
    drawCyclist(ctx, cycX, lerp(260, 200, t));
    drawCar(ctx, { x: cx + 42, y: lerp(410, 325, easeOut(seg(t, 0, 0.8))), angle: -Math.PI / 2, ...YOU });
    drawBadge(ctx, cx, 230, 'question', 1);
    drawHUD(ctx, { mode, title: '1.7.1 Approaching a Cyclist Ahead', subtitle: 'A cyclist is riding on the right edge of your lane. How should you pass?' });
  } else {
    const passT = easeInOut(seg(t, 0.1, 0.9));
    const bx = lerp(cx + 42, cx - 32, Math.sin(passT * Math.PI));
    const by = lerp(395, 75, passT);
    const cycY = lerp(270, 210, t);
    drawCyclist(ctx, cycX, cycY);
    drawCar(ctx, { x: bx, y: by, angle: -Math.PI / 2, blinker: passT < 0.45 ? 'left' : null, blinkOn: blink(t), ...YOU });
    // Safe clearance bracket
    if (passT > 0.3 && passT < 0.72) {
      drawDistanceBracket(ctx, bx + 20, cycX - 12, cycY, '1.5m+ SPACE', '#16A34A');
    }
    drawBadge(ctx, cx - 90, 220, 'check', 1);
    drawHUD(ctx, { mode, title: 'Leave Wide Clearance for Cyclists (p. 23)', subtitle: 'Slow down and pass with generous side space (1.5 m+) — cyclists can wobble.' });
  }
}

// ================= CHAPTER 3: MOTORWAYS & OUTSIDE CITY (q21–q27) =================

// Q21: Entering a Motorway via Acceleration Lane
function renderQ21(ctx, mode, t) {
  drawGrassBackground(ctx);
  // Horizontal 2-lane motorway (top) + acceleration lane merging from bottom-left
  ctx.fillStyle = '#47505B';
  ctx.fillRect(0, 96, W, 156);
  // Acceleration slip road
  ctx.beginPath();
  ctx.moveTo(0, 380); ctx.lineTo(260, 252); ctx.lineTo(560, 252);
  ctx.lineTo(560, 316); ctx.lineTo(290, 316); ctx.lineTo(0, 444);
  ctx.closePath(); ctx.fill();

  ctx.save();
  ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 3; ctx.setLineDash([18, 16]);
  ctx.lineDashOffset = -t * 180;
  ctx.beginPath();
  ctx.moveTo(0, 174); ctx.lineTo(W, 174);
  ctx.moveTo(260, 252); ctx.lineTo(560, 252);
  ctx.stroke();
  ctx.restore();

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.85));
    drawCar(ctx, { x: lerp(90, 310, p), y: lerp(382, 284, p), angle: lerp(-0.42, 0, p), blinker: 'left', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: lerp(80, 360, t), y: 214, angle: 0, ...GREEN });
    drawBadge(ctx, 430, 252, 'question', 1);
    drawHUD(ctx, { mode, title: '3.4.1 Motorway Acceleration Lane', subtitle: 'How should YOU join fast-moving motorway traffic from the slip road?' });
  } else {
    const greenX = lerp(90, 760, t);
    const mergeT = easeInOut(seg(t, 0.45, 0.92));
    const bx = lerp(180, 620, easeInOut(t));
    const by = lerp(284, 214, mergeT);
    const bang = -Math.sin(mergeT * Math.PI) * 0.22;
    drawDashedArrow(ctx, 250, 284, 640, 214, '#22C55E', t, 460, 284);
    drawCar(ctx, { x: greenX, y: 214, angle: 0, ...GREEN });
    drawCar(ctx, { x: bx, y: by, angle: bang, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawBadge(ctx, 480, 330, 'check', 1);
    drawHUD(ctx, { mode, title: 'Match Speed & Merge Smoothly (p. 67)', subtitle: 'Accelerate to highway speed on the ramp, signal left, and merge into a safe gap.' });
  }
}

// Q22: Avoid Hogging the Fast Lane
function renderQ22(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, rw = 260;
  drawVerticalRoad(ctx, cx, rw, 3, true, t * 180);
  const l1 = cx - 86, l2 = cx, l3 = cx + 86;

  if (mode === 'question') {
    drawCar(ctx, { x: l1, y: 175, angle: -Math.PI / 2, ...YOU });
    drawCar(ctx, { x: l1, y: lerp(375, 275, easeOut(seg(t, 0, 0.8))), angle: -Math.PI / 2, headlights: blink(t, 8), ...RED });
    drawBadge(ctx, l2, 175, 'question', 1);
    drawHUD(ctx, { mode, title: '3.4.3 Faster Car Behind You in Fast Lane', subtitle: 'Middle & right lanes are clear while a faster car approaches behind you.' });
  } else {
    const moveT = easeInOut(seg(t, 0.1, 0.55));
    const redPass = easeInOut(seg(t, 0.42, 1.0));
    const bx = lerp(l1, l2, moveT);
    const bang = -Math.PI / 2 + Math.sin(moveT * Math.PI) * 0.28;
    drawCar(ctx, { x: bx, y: 195, angle: bang, blinker: moveT < 0.9 ? 'right' : null, blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: l1, y: lerp(380, -30, redPass), angle: -Math.PI / 2, ...RED });
    drawBadge(ctx, l3, 195, 'check', 1);
    drawHUD(ctx, { mode, title: 'Keep Right — Don’t Hog the Fast Lane (p. 68)', subtitle: 'Signal right and move over so faster traffic can pass safely on the left.' });
  }
}

// Q23: Leaving a Motorway (Deceleration Lane)
function renderQ23(ctx, mode, t) {
  drawGrassBackground(ctx);
  ctx.fillStyle = '#47505B';
  ctx.fillRect(0, 96, W, 156);
  // Exit deceleration lane branching down-right
  ctx.beginPath();
  ctx.moveTo(280, 252); ctx.lineTo(560, 252); ctx.lineTo(800, 380);
  ctx.lineTo(800, 444); ctx.lineTo(520, 316); ctx.lineTo(280, 316);
  ctx.closePath(); ctx.fill();

  ctx.save();
  ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 3; ctx.setLineDash([18, 16]);
  ctx.lineDashOffset = -t * 160;
  ctx.beginPath();
  ctx.moveTo(0, 174); ctx.lineTo(W, 174);
  ctx.moveTo(280, 252); ctx.lineTo(560, 252);
  ctx.stroke();
  ctx.restore();

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.85));
    drawCar(ctx, { x: lerp(90, 260, p), y: 214, angle: 0, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: lerp(10, 140, p), y: 214, angle: 0, ...GREEN });
    drawDashedArrow(ctx, 290, 214, 650, 340, '#60A5FA', t, 490, 275);
    drawBadge(ctx, 410, 282, 'question', 1);
    drawHUD(ctx, { mode, title: '3.4.4 Exiting a Motorway', subtitle: 'When should YOU brake as you take the motorway exit?' });
  } else {
    const enterExit = easeInOut(seg(t, 0.15, 0.55));
    const exitCurve = easeInOut(seg(t, 0.55, 1.0));
    const bx = t < 0.55 ? lerp(120, 460, seg(t, 0, 0.55)) : lerp(460, 720, exitCurve);
    const by = t < 0.55 ? lerp(214, 284, enterExit) : lerp(284, 378, exitCurve);
    const bang = t < 0.55 ? Math.sin(enterExit * Math.PI) * 0.25 : 0.36;
    drawCar(ctx, { x: lerp(40, 700, t), y: 214, angle: 0, ...GREEN });
    drawCar(ctx, { x: bx, y: by, angle: bang, braking: t > 0.52, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawBadge(ctx, 480, 346, 'check', 1);
    drawHUD(ctx, { mode, title: 'Brake Inside the Deceleration Lane (p. 69)', subtitle: 'Move into the exit lane first at highway speed, THEN brake smoothly.' });
  }
}

// Q24: Overtaking Near a Blind Bend
function renderQ24(ctx, mode, t) {
  drawGrassBackground(ctx);
  // Curved road sweeping right near top
  ctx.strokeStyle = '#47505B';
  ctx.lineWidth = 148;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(310, 444);
  ctx.quadraticCurveTo(310, 150, 780, 130);
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(310, 444);
  ctx.quadraticCurveTo(310, 150, 780, 130);
  ctx.stroke();
  ctx.restore();

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    drawCar(ctx, { x: 348, y: lerp(380, 320, p), angle: -Math.PI / 2, ...YOU });
    drawCar(ctx, { x: 356, y: lerp(265, 225, p), angle: -1.35, ...AMBER, length: 92, width: 40 });
    drawBadge(ctx, 275, 250, 'question', 1);
    drawHUD(ctx, { mode, title: '3.3.2 Slow Vehicle Before a Blind Bend', subtitle: 'Your forward view is blocked by the bend. Should you overtake now?' });
  } else {
    // Oncoming red car suddenly appears around the bend! Blue car stays safely behind truck
    const inc = easeInOut(seg(t, 0.1, 0.9));
    const pt = quadBezier({ x: 740, y: 92 }, { x: 272, y: 112 }, { x: 272, y: 420 }, inc);
    drawCar(ctx, { x: pt.x, y: pt.y, angle: pt.angle, ...RED });
    drawCar(ctx, { x: 356, y: lerp(270, 210, t), angle: -1.32, ...AMBER, length: 92, width: 40 });
    drawCar(ctx, { x: 348, y: lerp(380, 345, easeOut(seg(t, 0, 0.5))), angle: -Math.PI / 2, braking: true, ...YOU });
    drawBadge(ctx, 415, 345, 'check', 1);
    drawHUD(ctx, { mode, title: 'Never Overtake on a Blind Bend (p. 61)', subtitle: 'Stay patiently behind until the road straightens and oncoming traffic is clear.' });
  }
}

// Q25: Road Works Lane Closure
function renderQ25(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, rw = 220;
  drawVerticalRoad(ctx, cx, rw, 2, true, t * 120);
  const leftX = cx - 55, rightX = cx + 55;

  // Orange cones closing right lane ahead
  for (let i = 0; i < 5; i++) {
    const cy = 65 + i * 32;
    const cxCone = cx + 10 + i * 16;
    ctx.fillStyle = '#F97316';
    ctx.beginPath(); ctx.arc(cxCone, cy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(cxCone, cy, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  // Orange temporary sign
  ctx.fillStyle = '#F97316';
  roundRect(ctx, cx + rw / 2 + 24, 215, 96, 36, 6); ctx.fill();
  ctx.fillStyle = '#0F172A'; ctx.font = '800 11px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('ROAD WORKS', cx + rw / 2 + 72, 237);

  if (mode === 'question') {
    drawCar(ctx, { x: rightX, y: lerp(410, 325, easeOut(seg(t, 0, 0.8))), angle: -Math.PI / 2, ...YOU });
    drawCar(ctx, { x: leftX, y: lerp(310, 175, t), angle: -Math.PI / 2, ...GREEN });
    drawBadge(ctx, cx, 260, 'question', 1);
    drawHUD(ctx, { mode, title: '3.2 Road Works Ahead — Right Lane Closed', subtitle: 'Orange cones close your lane ahead. How should you merge?' });
  } else {
    const mergeT = easeInOut(seg(t, 0.25, 0.72));
    const bx = lerp(rightX, leftX, mergeT);
    const by = lerp(400, 120, easeInOut(t));
    const bang = -Math.PI / 2 - Math.sin(mergeT * Math.PI) * 0.25;
    drawCar(ctx, { x: leftX, y: lerp(260, -30, easeInOut(seg(t, 0, 0.65))), angle: -Math.PI / 2, ...GREEN });
    drawCar(ctx, { x: bx, y: by, angle: bang, blinker: mergeT < 0.8 ? 'left' : null, blinkOn: blink(t), ...YOU });
    drawBadge(ctx, leftX - 65, 220, 'check', 1);
    drawHUD(ctx, { mode, title: 'Slow Down & Merge Early (p. 59)', subtitle: 'Obey temporary orange signs, reduce speed, and merge smoothly before the cones.' });
  }
}

// Q26: Motorway Breakdown — Hard Shoulder + Triangle
function renderQ26(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 370, rw = 220;
  drawVerticalRoad(ctx, cx, rw, 2, true, t * 140);
  // Hard shoulder on right
  ctx.fillStyle = '#64748B';
  ctx.fillRect(cx + rw / 2, 0, 76, SCENE_H);
  ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx + rw / 2, 0); ctx.lineTo(cx + rw / 2, SCENE_H); ctx.stroke();

  const shoulderX = cx + rw / 2 + 38;

  if (mode === 'question') {
    drawCar(ctx, { x: cx + 55, y: 235, angle: -Math.PI / 2, blinker: 'hazard', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: cx - 55, y: lerp(420, 40, t), angle: -Math.PI / 2, ...GREEN });
    drawBadge(ctx, shoulderX, 235, 'question', 1);
    drawHUD(ctx, { mode, title: '3.4 Engine Breakdown on a Motorway', subtitle: 'Your engine loses power on the motorway. Where should you stop and what should you set up?' });
  } else {
    const pull = easeInOut(seg(t, 0, 0.45));
    const bx = lerp(cx + 55, shoulderX, pull);
    const by = lerp(265, 190, pull);
    drawCar(ctx, { x: cx - 55, y: lerp(420, -20, t), angle: -Math.PI / 2, ...GREEN });
    drawCar(ctx, { x: bx, y: by, angle: -Math.PI / 2 + Math.sin(pull * Math.PI) * 0.25, blinker: 'hazard', blinkOn: blink(t), ...YOU });
    if (t > 0.48) {
      drawWarningTriangle(ctx, shoulderX, 340, 1.15);
      drawBadge(ctx, shoulderX + 54, 190, 'check', 1);
    }
    drawHUD(ctx, { mode, title: 'Hard Shoulder + Hazards + Triangle (p. 66)', subtitle: 'Pull fully onto the hard shoulder, turn on hazards, and place the warning triangle behind.' });
  }
}

// Q27: Turning Off a Fast Main Road
function renderQ27(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 330, rw = 160;
  drawVerticalRoad(ctx, cx, rw, 2, false, 0);
  // Side road to right
  ctx.fillStyle = '#47505B';
  ctx.fillRect(cx + rw / 2 - 4, 150, W - (cx + rw / 2) + 4, 100);
  const laneUpX = cx + 40;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    drawCar(ctx, { x: laneUpX, y: lerp(340, 260, p), angle: -Math.PI / 2, ...YOU });
    drawCar(ctx, { x: laneUpX, y: lerp(430, 355, p), angle: -Math.PI / 2, ...GREEN });
    drawDashedArrow(ctx, laneUpX, 225, 580, 200, '#60A5FA', t, laneUpX, 200);
    drawBadge(ctx, laneUpX + 75, 250, 'question', 1);
    drawHUD(ctx, { mode, title: '3.3.5 Turning Right Off a Fast Road', subtitle: 'Traffic is following behind you at speed. How should you prepare for the right turn?' });
  } else {
    const turnT = easeInOut(seg(t, 0.35, 0.95));
    let bx = laneUpX, by = lerp(370, 255, easeOut(seg(t, 0, 0.35))), bang = -Math.PI / 2;
    if (t >= 0.35) {
      const pt = quadBezier({ x: laneUpX, y: 255 }, { x: laneUpX, y: 205 }, { x: 650, y: 205 }, turnT);
      bx = pt.x; by = pt.y; bang = pt.angle;
    }
    drawCar(ctx, { x: laneUpX, y: lerp(440, 120, easeInOut(seg(t, 0.2, 1.0))), angle: -Math.PI / 2, braking: t < 0.5, ...GREEN });
    drawCar(ctx, { x: bx, y: by, angle: bang, braking: t > 0.12 && t < 0.65, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawBadge(ctx, laneUpX + 86, 260, 'check', 1);
    drawHUD(ctx, { mode, title: 'Mirror · Signal Early · Brake Smoothly (p. 64)', subtitle: 'Signal right well before the turn and decelerate smoothly so traffic behind reacts safely.' });
  }
}

// ================= CHAPTER 4: DIFFICULT CONDITIONS (q28–q33) =================

// Q28: Night Driving — Dipping Headlights for Oncoming Car
function renderQ28(ctx, mode, t) {
  drawNightSky(ctx);
  drawNightRoad(ctx, 300, t * 180);
  const y1 = 342, y2 = 382;

  if (mode === 'question') {
    drawBeam(ctx, 255, y2 - 20, true, true);
    drawBeam(ctx, 565, y1 - 20, false, false);
    drawSideCar(ctx, { x: 200, y: y2, bodyColor: '#2563EB', wheelPhase: t * 3, label: 'YOU' });
    drawSideCar(ctx, { x: lerp(690, 560, easeOut(seg(t, 0, 0.8))), y: y1, bodyColor: '#10B981', flip: true, scale: 0.9, wheelPhase: -t * 3 });
    drawBadge(ctx, 410, 235, 'question', 1);
    drawHUD(ctx, { mode, title: '4.2.4 Night Driving — Oncoming Vehicle', subtitle: 'Your HIGH BEAMS are on as an oncoming car appears. What must you do?' });
  } else {
    const dipped = t > 0.25;
    drawBeam(ctx, 255, y2 - 20, !dipped, true);
    drawBeam(ctx, lerp(680, 140, t) - 52, y1 - 20, false, false);
    drawSideCar(ctx, { x: 200, y: y2, bodyColor: '#2563EB', wheelPhase: t * 3, label: 'YOU' });
    drawSideCar(ctx, { x: lerp(680, 140, t), y: y1, bodyColor: '#10B981', flip: true, scale: 0.9, wheelPhase: -t * 3 });
    if (dipped) drawBadge(ctx, 330, 265, 'check', 1);
    drawHUD(ctx, { mode, title: 'Dip to Low Beam Early (p. 77)', subtitle: 'Switch to dipped headlights before dazzling the oncoming driver.' });
  }
}

// Q29: Night Driving — Being Overtaken
function renderQ29(ctx, mode, t) {
  drawNightSky(ctx);
  drawNightRoad(ctx, 300, t * 180);
  const y1 = 342, y2 = 382;

  if (mode === 'question') {
    const ovX = lerp(180, 440, easeInOut(seg(t, 0, 0.85)));
    drawBeam(ctx, 255, y2 - 20, true, true);
    drawSideCar(ctx, { x: ovX, y: y1, bodyColor: '#10B981', scale: 0.9, wheelPhase: t * 3.5 });
    drawSideCar(ctx, { x: 200, y: y2, bodyColor: '#2563EB', wheelPhase: t * 3, label: 'YOU' });
    drawBadge(ctx, 430, 240, 'question', 1);
    drawHUD(ctx, { mode, title: '4.2.6 Night Driving — Being Overtaken', subtitle: 'A car overtakes you at night while your high beams are on. What should you do?' });
  } else {
    const ovX = lerp(220, 620, easeInOut(t));
    const dipped = t > 0.3;
    drawBeam(ctx, 255, y2 - 20, !dipped, true);
    drawSideCar(ctx, { x: ovX, y: y1, bodyColor: '#10B981', scale: 0.9, wheelPhase: t * 3.5 });
    drawSideCar(ctx, { x: 200, y: y2, bodyColor: '#2563EB', wheelPhase: t * 2.6, label: 'YOU' });
    if (dipped) drawBadge(ctx, 330, 265, 'check', 1);
    drawHUD(ctx, { mode, title: 'Dip Headlights When Overtaken (p. 78)', subtitle: 'Switch to low beam as the overtaking car pulls ahead so you don’t glare in its mirrors.' });
  }
}

// Q30: Driving in Dense Fog
function renderQ30(ctx, mode, t) {
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 0, W, SCENE_H);
  drawFlatSideRoad(ctx, 300, t * (mode === 'question' ? 160 : 75));

  // Low beam / high beam visual
  if (mode === 'question') {
    drawBeam(ctx, 275, 344, true, true);
    drawSideCar(ctx, { x: 220, y: 360, bodyColor: '#2563EB', wheelPhase: t * 3, label: 'YOU' });
  } else {
    drawBeam(ctx, 275, 348, false, true);
    drawSideCar(ctx, { x: 220, y: 360, bodyColor: '#2563EB', wheelPhase: t * 1.6, label: 'YOU' });
    drawSideCar(ctx, { x: 640, y: 356, bodyColor: '#64748B', scale: 0.9, wheelPhase: t * 1.6 });
  }

  // Translucent drifting fog banks
  for (let i = 0; i < 4; i++) {
    const fx = ((i * 250 - t * 90) % (W + 240) + (W + 240)) % (W + 240) - 120;
    ctx.fillStyle = 'rgba(241, 245, 249, 0.58)';
    ctx.beginPath(); ctx.ellipse(fx, 210 + (i % 2) * 55, 190, 62, 0, 0, Math.PI * 2); ctx.fill();
  }

  if (mode === 'question') {
    drawBadge(ctx, 430, 220, 'question', 1);
    drawHUD(ctx, { mode, title: '4.3 Thick Morning Fog on Highway', subtitle: 'Visibility drops sharply in dense fog. Which lights and speed should you use?' });
  } else {
    drawDistanceBracket(ctx, 285, 580, 270, 'LOW BEAM + FOG LIGHTS · SLOW', '#16A34A');
    drawHUD(ctx, { mode, title: 'Dipped + Fog Lights, Never Hazards (p. 80)', subtitle: 'Use low beams + fog lights, slow down, and widen your following distance.' });
  }
}

// Q31: Rain Driving — Aquaplaning
function renderQ31(ctx, mode, t) {
  ctx.fillStyle = '#64748B';
  ctx.fillRect(0, 0, W, SCENE_H);
  drawFlatSideRoad(ctx, 300, t * 160);
  // Standing water sheen on road
  ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
  ctx.fillRect(280, 325, 360, 80);

  // Diagonal rain streaks
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const rx = ((i * 37 + t * 220) % W);
    const ry = ((i * 53 + t * 380) % SCENE_H);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 10, ry + 22); ctx.stroke();
  }

  if (mode === 'question') {
    const wobble = Math.sin(t * Math.PI * 8) * 0.04;
    drawSideCar(ctx, { x: lerp(260, 440, t), y: 364, angle: wobble, bodyColor: '#2563EB', wheelPhase: t * 4, label: 'YOU' });
    drawBadge(ctx, 440, 225, 'question', 1);
    drawHUD(ctx, { mode, title: '4.5.1 Sudden Aquaplaning in Heavy Rain', subtitle: 'Your steering suddenly feels light on a water film. What should you do?' });
  } else {
    const carX = lerp(240, 510, easeOut(t));
    drawSideCar(ctx, { x: carX, y: 364, angle: 0, bodyColor: '#2563EB', braking: false, wheelPhase: t * 2, label: 'YOU' });
    drawBadge(ctx, carX, 255, 'check', 1);
    drawHUD(ctx, { mode, title: 'Ease Off Gas & Hold Wheel Straight (p. 82)', subtitle: 'Lift gently off the accelerator — do NOT slam brakes or jerk the steering wheel.' });
  }
}

// Q32: Flooded Road — Slow Low Gear + Brake Test
function renderQ32(ctx, mode, t) {
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(0, 0, W, SCENE_H);
  drawFlatSideRoad(ctx, 300, 0);
  // Flood puddle
  ctx.fillStyle = 'rgba(14, 165, 233, 0.5)';
  ctx.beginPath(); ctx.ellipse(420, 368, 220, 44, 0, 0, Math.PI * 2); ctx.fill();

  if (mode === 'question') {
    drawSideCar(ctx, { x: lerp(120, 240, easeOut(seg(t, 0, 0.8))), y: 364, bodyColor: '#2563EB', wheelPhase: t * 2, label: 'YOU' });
    drawBadge(ctx, 420, 250, 'question', 1);
    drawHUD(ctx, { mode, title: '4.5.2 Shallow Flooded Road Ahead', subtitle: 'How should you drive through shallow standing water, and what should you do after?' });
  } else {
    const carX = lerp(180, 660, easeInOut(t));
    const brakingAfter = carX > 590;
    drawSideCar(ctx, { x: carX, y: 364, bodyColor: '#2563EB', braking: brakingAfter, wheelPhase: t * 1.6, label: 'YOU' });
    drawBadge(ctx, 640, 250, 'check', 1);
    drawHUD(ctx, { mode, title: 'Low Gear Slowly, Then Test Brakes (p. 83)', subtitle: 'Cross steadily in a low gear without splashing, then tap brakes lightly to dry them.' });
  }
}

// Q33: Strong Desert Crosswinds Passing a Truck
function renderQ33(ctx, mode, t) {
  // Sandy sky
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, '#FDE68A'); g.addColorStop(1, '#F59E0B');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, SCENE_H);
  drawFlatSideRoad(ctx, 300, t * 180);

  // Wind streaks
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const wy = 90 + i * 36;
    const wx = ((i * 150 + t * 360) % (W + 140)) - 140;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 95, wy + 12); ctx.stroke();
  }

  drawSideTruck(ctx, { x: 470, y: 336, scale: 0.9 });
  if (mode === 'question') {
    drawSideCar(ctx, { x: lerp(180, 350, easeOut(seg(t, 0, 0.8))), y: 382, bodyColor: '#2563EB', wheelPhase: t * 3, label: 'YOU' });
    drawBadge(ctx, 340, 220, 'question', 1);
    drawHUD(ctx, { mode, title: '4.4 High Crosswinds Passing a Truck', subtitle: 'Strong side winds blow across the highway as you pass a tall truck.' });
  } else {
    const cxCar = lerp(220, 620, easeInOut(t));
    drawSideCar(ctx, { x: cxCar, y: 382, bodyColor: '#2563EB', wheelPhase: t * 2.2, label: 'YOU' });
    drawBadge(ctx, cxCar, 275, 'check', 1);
    drawHUD(ctx, { mode, title: 'Both Hands Firmly · Reduce Speed (p. 81)', subtitle: 'Expect a sudden wind gust as you clear the truck — hold the wheel firmly.' });
  }
}

// ================= CHAPTERS 5 & 6 (q34–q37) =================

// Q34: Camels on Desert Road
function renderQ34(ctx, mode, t) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, '#BAE6FD'); g.addColorStop(0.65, '#FDE68A'); g.addColorStop(1, '#F59E0B');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, SCENE_H);
  // Desert dunes
  ctx.fillStyle = '#EAB308';
  ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(220, 220, 480, 285); ctx.quadraticCurveTo(660, 230, W, 300); ctx.closePath(); ctx.fill();
  drawFlatSideRoad(ctx, 300, mode === 'question' ? t * 140 : t * 25);

  drawCamel(ctx, 565, 336, 1.0);
  drawCamel(ctx, 670, 326, 0.8);

  if (mode === 'question') {
    drawSideCar(ctx, { x: lerp(110, 285, easeOut(seg(t, 0, 0.85))), y: 374, bodyColor: '#2563EB', wheelPhase: t * 3, label: 'YOU' });
    drawBadge(ctx, 430, 230, 'question', 1);
    drawHUD(ctx, { mode, title: '5.4 Camels Near a Desert Highway', subtitle: 'You spot camels near the road ahead. What is the safest reaction?' });
  } else {
    const carX = lerp(130, 345, easeOut(seg(t, 0, 0.55)));
    drawSideCar(ctx, { x: carX, y: 374, bodyColor: '#2563EB', braking: t > 0.15, wheelPhase: (1 - seg(t, 0, 0.55)) * 2, label: 'YOU' });
    drawBadge(ctx, carX, 265, 'check', 1);
    drawHUD(ctx, { mode, title: 'Slow Early · No Horn · Watch for More (p. 99)', subtitle: 'Brake early, avoid startling camels with the horn, and expect others to follow.' });
  }
}

// Q35: First Actions at a Traffic Accident
function renderQ35(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, rw = 220;
  drawVerticalRoad(ctx, cx, rw, 2, true, 0);
  // Crashed cars ahead
  drawCar(ctx, { x: cx - 35, y: 120, angle: -0.9, ...RED });
  drawCar(ctx, { x: cx + 25, y: 140, angle: -2.1, ...AMBER });

  if (mode === 'question') {
    drawCar(ctx, { x: cx + 55, y: lerp(400, 320, easeOut(seg(t, 0, 0.8))), angle: -Math.PI / 2, ...YOU });
    drawBadge(ctx, cx, 230, 'question', 1);
    drawHUD(ctx, { mode, title: '5.7.1 First at a Traffic Accident', subtitle: 'You arrive first at a crash scene. What is the correct order of actions?' });
  } else {
    // Pull over safely with hazards, place warning triangle, show 999 callout
    drawCar(ctx, { x: cx + 78, y: 270, angle: -Math.PI / 2, blinker: 'hazard', blinkOn: blink(t), ...YOU });
    if (t > 0.25) drawWarningTriangle(ctx, cx + 55, 370, 1.2);
    if (t > 0.5) {
      ctx.fillStyle = '#DC2626';
      roundRect(ctx, 560, 110, 155, 48, 12); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 18px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('CALL 999', 637, 140);
      drawBadge(ctx, 560, 110, 'check', 0.9);
    }
    drawHUD(ctx, { mode, title: '1. Secure Scene → 2. Call 999 → 3. Assist (p. 102)', subtitle: 'Turn on hazards, place warning triangle, call 999, then help safely.' });
  }
}

// Q36: Distracted Driving & Mobile Phone (67m blind)
function renderQ36(ctx, mode, t) {
  drawSkyAndClouds(ctx, t);
  drawFlatSideRoad(ctx, 300, mode === 'question' ? t * 220 : t * 40);

  if (mode === 'question') {
    drawSideCar(ctx, { x: 260, y: 364, bodyColor: '#2563EB', wheelPhase: t * 3.5, label: 'YOU (80 km/h)' });
    // Glowing phone notification bubble
    ctx.fillStyle = '#0F172A'; roundRect(ctx, 450, 110, 140, 86, 14); ctx.fill();
    ctx.fillStyle = '#38BDF8'; roundRect(ctx, 464, 126, 112, 26, 6); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '700 12px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('New Message!', 520, 143);
    ctx.fillStyle = '#94A3B8'; ctx.fillText('3 sec glance = ?', 520, 176);
    drawBadge(ctx, 390, 235, 'question', 1);
    drawHUD(ctx, { mode, title: '6.7 Text Message at 80 km/h', subtitle: 'A message arrives while you are driving. What must you do?' });
  } else {
    // Car pulls safely into side parking bay; phone crossed out while moving
    const stopX = lerp(180, 480, easeOut(seg(t, 0, 0.55)));
    drawSideCar(ctx, { x: stopX, y: 364, bodyColor: '#2563EB', braking: t < 0.6, wheelPhase: (1 - seg(t, 0, 0.55)) * 2, label: 'PARKED SAFELY' });
    drawDistanceBracket(ctx, 140, 480, 235, '3s AT 80 km/h = 67 m BLIND!', '#DC2626');
    drawBadge(ctx, stopX, 280, 'check', 1);
    drawHUD(ctx, { mode, title: 'Pull Over Safely Before Using Phone (p. 125)', subtitle: 'Never read or text while moving — pull into a legal parking spot first.' });
  }
}

// Q37: Fatigue on Long Highway Drive
function renderQ37(ctx, mode, t) {
  drawNightSky(ctx);
  drawNightRoad(ctx, 300, mode === 'question' ? t * 180 : t * 50);

  // Rest Area blue sign
  ctx.fillStyle = '#0284C7'; roundRect(ctx, 560, 165, 130, 56, 8); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '800 14px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('REST AREA', 625, 190);
  ctx.font = '600 11px "Segoe UI", sans-serif'; ctx.fillText('EXIT ↗', 625, 208);

  if (mode === 'question') {
    const driftY = 368 + Math.sin(t * Math.PI * 4) * 14;
    drawSideCar(ctx, { x: 260, y: driftY, bodyColor: '#2563EB', wheelPhase: t * 3, label: 'TIRED' });
    drawBadge(ctx, 420, 240, 'question', 1);
    drawHUD(ctx, { mode, title: '6.6.1 Feeling Drowsy on a Long Drive', subtitle: 'Your eyelids feel heavy and your car drifts. What is the ONLY real cure?' });
  } else {
    const x = lerp(180, 610, easeOut(seg(t, 0, 0.65)));
    drawSideCar(ctx, { x, y: 366, bodyColor: '#2563EB', braking: t > 0.45, wheelPhase: (1 - seg(t, 0, 0.65)) * 2, label: 'STOP & REST' });
    drawBadge(ctx, 625, 135, 'check', 1);
    drawHUD(ctx, { mode, title: 'Stop at a Rest Area for a Break (p. 123)', subtitle: 'Loud music or open windows don’t stop microsleep — pull over and rest.' });
  }
}

// ================= CHAPTERS 7 & 8 + SIGNS (q38–q45) =================

// Q38: Natural Laws — Speed & 4x Braking Distance
function renderQ38(ctx, mode, t) {
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, W, SCENE_H);

  // Two comparison lanes: 50 km/h (top) vs 100 km/h (bottom)
  ctx.fillStyle = '#475569';
  ctx.fillRect(40, 115, 720, 74);
  ctx.fillRect(40, 270, 720, 74);

  ctx.fillStyle = '#0F172A'; ctx.font = '800 15px "Segoe UI", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('50 km/h', 46, 102);
  ctx.fillText('100 km/h (2× Speed)', 46, 257);

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    drawSideCar(ctx, { x: lerp(110, 260, p), y: 175, bodyColor: '#10B981', scale: 0.72, braking: p > 0.2 });
    drawSideCar(ctx, { x: lerp(110, 320, p), y: 330, bodyColor: '#2563EB', scale: 0.72, braking: p > 0.2 });
    drawDistanceBracket(ctx, 110, 260, 88, '1× Braking', '#10B981');
    drawBadge(ctx, 500, 305, 'question', 1);
    drawHUD(ctx, { mode, title: '8.2.1 Doubling Speed (50 → 100 km/h)', subtitle: 'If you double your speed, how much longer does your braking distance become?' });
  } else {
    const p = easeOut(seg(t, 0, 0.75));
    const x50 = lerp(110, 250, p);
    const x100 = lerp(110, 670, p);
    // Distance bars
    ctx.fillStyle = 'rgba(16, 185, 129, 0.35)'; ctx.fillRect(110, 125, x50 - 110, 54);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)'; ctx.fillRect(110, 280, x100 - 110, 54);

    drawSideCar(ctx, { x: x50, y: 175, bodyColor: '#10B981', scale: 0.72, braking: true });
    drawSideCar(ctx, { x: x100, y: 330, bodyColor: '#2563EB', scale: 0.72, braking: true });
    drawDistanceBracket(ctx, 110, 250, 92, '1× Distance', '#16A34A');
    drawDistanceBracket(ctx, 110, 670, 248, '4× BRAKING DISTANCE!', '#DC2626');
    drawHUD(ctx, { mode, title: '2× Speed = 4× Braking Distance (p. 167)', subtitle: 'Braking distance grows with speed squared — leave much larger gaps on highways.' });
  }
}

// Q39: Child Safety Seats & Front Airbags
function renderQ39(ctx, mode, t) {
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, W, SCENE_H);

  // Stylized car cabin cross-section
  ctx.fillStyle = '#334155';
  roundRect(ctx, 110, 105, 580, 250, 42); ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  roundRect(ctx, 138, 128, 524, 200, 28); ctx.fill();

  // Rear seat (left) & Front passenger seat (right)
  ctx.fillStyle = '#64748B';
  roundRect(ctx, 190, 215, 100, 95, 14); ctx.fill(); // Rear seat
  roundRect(ctx, 430, 215, 100, 95, 14); ctx.fill(); // Front seat
  ctx.fillStyle = '#0F172A'; ctx.font = '800 13px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('REAR SEAT', 240, 326);
  ctx.fillText('FRONT SEAT + AIRBAG', 490, 326);

  // Child seat icon
  const drawChildSeat = (x, y) => {
    ctx.fillStyle = '#2563EB'; roundRect(ctx, x - 26, y - 40, 52, 56, 12); ctx.fill();
    ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.arc(x, y - 50, 15, 0, Math.PI * 2); ctx.fill();
  };

  if (mode === 'question') {
    drawChildSeat(240, 245);
    drawChildSeat(480, 245);
    drawBadge(ctx, 360, 200, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);
    drawHUD(ctx, { mode, title: '8.1.5 Child Under 10 / 145 cm', subtitle: 'Where must young children sit, and why is an active front airbag dangerous?' });
  } else {
    drawChildSeat(240, 245);
    drawBadge(ctx, 240, 148, 'check', 1.15);
    // Expanding airbag warning on front right
    const r = 24 + Math.sin(t * Math.PI * 4) * 6;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
    ctx.beginPath(); ctx.arc(575, 205, r + 14, 0, Math.PI * 2); ctx.fill();
    drawBadge(ctx, 480, 195, 'cross', 1.15);
    drawHUD(ctx, { mode, title: 'Back Seat in Child Restraint (p. 163)', subtitle: 'Children under 10 / 145 cm must sit in the back seat in an approved child seat.' });
  }
}

// Q40: Sudden Tyre Blowout
function renderQ40(ctx, mode, t) {
  drawSkyAndClouds(ctx, t);
  drawFlatSideRoad(ctx, 300, mode === 'question' ? t * 200 : t * 70);

  if (mode === 'question') {
    const shake = Math.sin(t * Math.PI * 14) * 3;
    drawSideCar(ctx, { x: 340, y: 364 + shake, angle: shake * 0.01, bodyColor: '#2563EB', wheelPhase: t * 4, label: 'BLOWOUT!' });
    // Burst star on front wheel
    ctx.fillStyle = '#EF4444';
    ctx.beginPath(); ctx.arc(374, 362, 12 + Math.sin(t * Math.PI * 8) * 3, 0, Math.PI * 2); ctx.fill();
    drawBadge(ctx, 480, 245, 'question', 1);
    drawHUD(ctx, { mode, title: '7.2.12 Sudden Tyre Blowout at Highway Speed', subtitle: 'A tyre bursts and the car pulls sideways. Should you slam the brakes?' });
  } else {
    const x = lerp(220, 560, easeOut(t));
    drawSideCar(ctx, { x, y: 366, bodyColor: '#2563EB', braking: false, wheelPhase: (1 - t) * 2.5, label: 'HOLD STRAIGHT' });
    drawBadge(ctx, x, 260, 'check', 1);
    drawHUD(ctx, { mode, title: 'Grip Wheel · Ease Off Gas · Coast (p. 147)', subtitle: 'Never slam brakes on a blowout — hold steering straight and coast to the shoulder.' });
  }
}

// Q41: Red Dashboard Warning Light
function renderQ41(ctx, mode, t) {
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, W, SCENE_H);

  // Instrument cluster bezel
  ctx.fillStyle = '#1E293B';
  roundRect(ctx, 110, 75, 580, 290, 32); ctx.fill();
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 4; ctx.stroke();

  // Speedometer & Tachometer rings
  for (const gx of [255, 545]) {
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(gx, 220, 88, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
    // Needle
    const ang = mode === 'question' ? -0.4 : lerp(-0.4, 2.35, easeOut(seg(t, 0.2, 0.85)));
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(gx, 220); ctx.lineTo(gx + Math.cos(ang) * 65, 220 + Math.sin(ang) * 65); ctx.stroke();
  }

  // Glowing RED warning icon in center
  const pulse = 0.65 + Math.sin(t * Math.PI * 6) * 0.35;
  ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.35})`;
  ctx.beginPath(); ctx.arc(400, 195, 48, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#EF4444';
  ctx.beginPath(); ctx.arc(400, 195, 32, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '800 32px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('!', 400, 196);
  ctx.font = '700 13px "Segoe UI", sans-serif'; ctx.fillStyle = '#FCA5A5';
  ctx.fillText('BRAKE / OIL FAULT', 400, 260);

  if (mode === 'question') {
    drawBadge(ctx, 400, 315, 'question', 1);
    drawHUD(ctx, { mode, title: '7.2.9 Steady RED Warning Light', subtitle: 'A red warning indicator lights up while driving. What must you do?' });
  } else {
    drawBadge(ctx, 400, 315, 'check', 1);
    ctx.fillStyle = '#22C55E'; ctx.font = '800 15px "Segoe UI", sans-serif';
    ctx.fillText('PULL OVER & STOP SAFELY', 400, 118);
    drawHUD(ctx, { mode, title: 'RED = Stop Safely Immediately (p. 142)', subtitle: 'A steady red dashboard warning signals critical danger — pull over and switch off.' });
  }
}

// Q42: Continuous Solid Line vs Broken Line
function renderQ42(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, rw = 200;
  ctx.fillStyle = '#47505B';
  ctx.fillRect(cx - rw / 2, 0, rw, SCENE_H);

  // Double divider: left side broken, right side (YOUR side) SOLID continuous white line
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx + 5, 0); ctx.lineTo(cx + 5, SCENE_H); ctx.stroke();
  ctx.save();
  ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(cx - 5, 0); ctx.lineTo(cx - 5, SCENE_H); ctx.stroke();
  ctx.restore();

  const laneX = cx + 52;
  if (mode === 'question') {
    drawCar(ctx, { x: laneX, y: lerp(230, 170, t), angle: -Math.PI / 2, ...AMBER });
    drawCar(ctx, { x: laneX, y: lerp(340, 280, t), angle: -Math.PI / 2, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawDashedArrow(ctx, laneX - 10, 265, cx - 50, 165, '#FACC15', t, cx - 50, 250);
    drawBadge(ctx, cx, 215, 'question', 1);
    drawHUD(ctx, { mode, title: '1.3 Continuous Solid White Line', subtitle: 'A continuous solid line is on your side of the center divider. Can you overtake?' });
  } else {
    drawCar(ctx, { x: laneX, y: lerp(230, 130, t), angle: -Math.PI / 2, ...AMBER });
    drawCar(ctx, { x: laneX, y: lerp(340, 240, t), angle: -Math.PI / 2, ...YOU });
    drawBadge(ctx, cx - 52, 215, 'cross', 1);
    drawBadge(ctx, laneX + 68, 285, 'check', 1);
    drawHUD(ctx, { mode, title: 'Never Cross a Continuous Line (p. 16)', subtitle: 'Stay in your lane until a broken line appears on your side and the road is clear.' });
  }
}

// Q43: UAE Road Sign Shapes & Colours
function renderQ43(ctx, mode, t) {
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, W, SCENE_H);

  // 1. Red Warning Triangle (x=180)
  ctx.save(); ctx.translate(180, 180);
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(0, -68); ctx.lineTo(74, 56); ctx.lineTo(-74, 56); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0F172A'; ctx.font = '800 54px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 14);
  ctx.restore();

  // 2. Red Prohibitive Circle (x=400)
  ctx.save(); ctx.translate(400, 180);
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0F172A'; ctx.font = '800 34px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('80', 0, 2);
  ctx.restore();

  // 3. Blue Mandatory Circle (x=620)
  ctx.save(); ctx.translate(620, 180);
  ctx.fillStyle = '#2563EB';
  ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 32); ctx.lineTo(0, -28); ctx.moveTo(-22, -6); ctx.lineTo(0, -28); ctx.lineTo(22, -6); ctx.stroke();
  ctx.restore();

  if (mode === 'question') {
    for (const bx of [180, 400, 620]) drawBadge(ctx, bx, 315, 'question', 1);
    drawHUD(ctx, { mode, title: '1.2.1 UAE Traffic Sign Groups', subtitle: 'What do Red Triangle, Red Circle, and Blue Circle signs mean?' });
  } else {
    const labels = [
      { x: 180, t: 'WARNING', sub: 'Caution ahead', c: '#D97706' },
      { x: 400, t: 'PROHIBITIVE', sub: 'Do not / Limit', c: '#DC2626' },
      { x: 620, t: 'MANDATORY', sub: 'Must follow', c: '#2563EB' },
    ];
    labels.forEach((l, i) => {
      if (t > i * 0.22) {
        ctx.fillStyle = l.c; roundRect(ctx, l.x - 76, 285, 152, 34, 10); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.font = '800 13px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(l.t, l.x, 306);
        ctx.fillStyle = '#475569'; ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillText(l.sub, l.x, 342);
      }
    });
    drawHUD(ctx, { mode, title: 'Shape & Colour = Instant Meaning (p. 15)', subtitle: 'Red Triangle = Warning · Red Circle = Prohibitive · Blue Circle = Mandatory.' });
  }
}

// Q44: Flashing Amber Traffic Light + STOP Sign
function renderQ44(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, cy = 222, rw = 156;
  drawFourWayRoad(ctx, cx, cy, rw);
  drawStopLine(ctx, cx + 4, cy + rw / 2 + 8, rw / 2 - 8, true);

  // Flashing amber traffic light + red STOP sign right beneath it
  drawTrafficLight(ctx, cx + rw / 2 + 34, cy + rw / 2 + 12, blink(t, 6) ? 'amber' : 'none', false);
  drawStopSign(ctx, cx + rw / 2 + 34, cy + rw / 2 + 64, 20);

  const laneUpX = cx + 39;

  if (mode === 'question') {
    drawCar(ctx, { x: laneUpX, y: lerp(418, 355, easeOut(seg(t, 0, 0.8))), angle: -Math.PI / 2, ...YOU });
    drawCar(ctx, { x: lerp(120, 290, easeOut(seg(t, 0, 0.8))), y: cy + 39, angle: 0, ...GREEN });
    drawBadge(ctx, cx, cy, 'question', 1);
    drawHUD(ctx, { mode, title: '1.8 Flashing Amber Light + STOP Sign', subtitle: 'The signal is flashing amber continuously and a STOP sign is posted. What must you do?' });
  } else {
    const greenX = lerp(120, 740, easeInOut(seg(t, 0.1, 0.72)));
    const blueY = lerp(415, 346, easeOut(seg(t, 0, 0.4)));
    drawCar(ctx, { x: greenX, y: cy + 39, angle: 0, ...GREEN });
    drawCar(ctx, { x: laneUpX, y: blueY, angle: -Math.PI / 2, braking: true, ...YOU });
    drawBadge(ctx, laneUpX - 64, 346, 'check', 1);
    drawHUD(ctx, { mode, title: 'STOP Sign Overrides Flashing Amber (p. 24)', subtitle: 'A flashing amber light is a warning only — come to a complete STOP at the line.' });
  }
}

// Q45: Overhead Lane Control Signals (Red Cross vs Green Arrow)
function renderQ45(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, rw = 270;
  drawVerticalRoad(ctx, cx, rw, 3, true, t * 140);
  const l1 = cx - 90, l2 = cx, l3 = cx + 90;

  // Overhead gantry bar across road
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(cx - rw / 2 - 22, 74, rw + 44, 52);
  ctx.strokeStyle = '#64748B'; ctx.lineWidth = 3;
  ctx.strokeRect(cx - rw / 2 - 22, 74, rw + 44, 52);

  // Red X over left lane (l1), Green Down Arrows over l2 & l3
  ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(l1 - 14, 86); ctx.lineTo(l1 + 14, 114); ctx.moveTo(l1 + 14, 86); ctx.lineTo(l1 - 14, 114); ctx.stroke();

  for (const gx of [l2, l3]) {
    ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(gx, 84); ctx.lineTo(gx, 114); ctx.moveTo(gx - 12, 102); ctx.lineTo(gx, 114); ctx.lineTo(gx + 12, 102); ctx.stroke();
  }

  if (mode === 'question') {
    drawCar(ctx, { x: l1, y: lerp(400, 310, easeOut(seg(t, 0, 0.8))), angle: -Math.PI / 2, ...YOU });
    drawBadge(ctx, l1, 210, 'question', 1);
    drawHUD(ctx, { mode, title: '1.11 Overhead Red Cross (✕) Above Your Lane', subtitle: 'The gantry displays a red ✕ over your lane and green arrows over the right lanes.' });
  } else {
    const mergeT = easeInOut(seg(t, 0.15, 0.65));
    const bx = lerp(l1, l2, mergeT);
    const by = lerp(395, 190, easeInOut(t));
    const bang = -Math.PI / 2 + Math.sin(mergeT * Math.PI) * 0.28;
    drawDashedArrow(ctx, l1, 340, l2, 185, '#22C55E', t, l2, 310);
    drawCar(ctx, { x: bx, y: by, angle: bang, blinker: mergeT < 0.85 ? 'right' : null, blinkOn: blink(t), ...YOU });
    drawBadge(ctx, l2 + 58, 225, 'check', 1);
    drawHUD(ctx, { mode, title: 'Move Out of Closed Red-✕ Lane (p. 30)', subtitle: 'Red ✕ means lane closed — signal right and move smoothly into a green-arrow lane.' });
  }
}

export const CHAPTERS_2_TO_8 = {
  q13: renderQ13, q14: renderQ14, q15: renderQ15, q16: renderQ16,
  q17: renderQ17, q18: renderQ18, q19: renderQ19, q20: renderQ20,
  q21: renderQ21, q22: renderQ22, q23: renderQ23, q24: renderQ24,
  q25: renderQ25, q26: renderQ26, q27: renderQ27, q28: renderQ28,
  q29: renderQ29, q30: renderQ30, q31: renderQ31, q32: renderQ32,
  q33: renderQ33, q34: renderQ34, q35: renderQ35, q36: renderQ36,
  q37: renderQ37, q38: renderQ38, q39: renderQ39, q40: renderQ40,
  q41: renderQ41, q42: renderQ42, q43: renderQ43, q44: renderQ44,
  q45: renderQ45,
};
