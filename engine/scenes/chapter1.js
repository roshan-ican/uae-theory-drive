// Chapter 1: Regulating the Roads — 12 Driving Scenarios (Question + Answer Modes)
// UAE Right-Hand Traffic Geometry (800 x 500 canvas, top 444px scene + 56px HUD)

import {
  W, SCENE_H, clamp, lerp, easeInOut, easeOut, seg, quadBezier, roundRect,
  drawGrassBackground, drawFourWayRoad, drawTJunction, drawVerticalRoad,
  drawZebraCrossing, drawYellowBox, drawGiveWayLine, drawStopLine,
  drawCar, drawBus, drawAmbulance, drawPedestrian, drawTrafficLight,
  drawGiveWaySign, drawPoliceOfficer, drawDashedArrow, drawBadge, drawHUD
} from '../primitives/topdown.js';

import {
  drawSkyAndClouds, drawFlatSideRoad, drawHillRoad, hillRoadY, hillRoadAngle,
  drawSideCar, drawSideTruck, drawSidePedestrian, drawDistanceBracket
} from '../primitives/sideview.js';

const YOU = { color: '#2563EB', roofColor: '#60A5FA', label: 'YOU' };
const GREEN_CAR = { color: '#10B981', roofColor: '#6EE7B7' };
const RED_CAR = { color: '#EF4444', roofColor: '#FCA5A5' };
const AMBER_CAR = { color: '#F59E0B', roofColor: '#FDE68A' };
const SLATE_CAR = { color: '#64748B', roofColor: '#CBD5E1' };

function blink(t, freq = 6) {
  return Math.floor(t * freq) % 2 === 0;
}

// Q01: The Left Hand Rule (Sec 1.5.1, p. 20)
function renderQ01(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, cy = 222, rw = 156;
  drawFourWayRoad(ctx, cx, cy, rw);

  const laneUpX = cx + 39;
  const laneRightY = cy + 39;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    const blueY = lerp(410, 336, p);
    const greenX = lerp(110, 265, p);

    drawDashedArrow(ctx, laneUpX, blueY - 38, laneUpX, 240, '#60A5FA', t);
    drawDashedArrow(ctx, greenX + 38, laneRightY, 390, laneRightY, '#34D399', t);

    drawCar(ctx, { x: laneUpX, y: blueY, angle: -Math.PI / 2, ...YOU });
    drawCar(ctx, { x: greenX, y: laneRightY, angle: 0, ...GREEN_CAR });

    drawBadge(ctx, cx, cy, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);
    drawHUD(ctx, {
      mode,
      title: '1.5.1 Uncontrolled Crossroads',
      subtitle: 'No signs or lights. Green car approaches from your left — what should YOU do?'
    });
  } else {
    // Blue car brakes & waits until green car passes, then proceeds
    const blueApproach = easeOut(seg(t, 0, 0.28));
    const greenPass = easeInOut(seg(t, 0.15, 0.65));
    const blueGo = easeInOut(seg(t, 0.65, 1.0));

    const blueY = t < 0.65 ? lerp(405, 334, blueApproach) : lerp(334, 70, blueGo);
    const blueBraking = t >= 0.18 && t < 0.62;
    const greenX = lerp(140, 720, greenPass);

    if (t < 0.65) {
      drawDashedArrow(ctx, greenX + 36, laneRightY, Math.min(greenX + 160, 680), laneRightY, '#22C55E', t);
    } else {
      drawDashedArrow(ctx, laneUpX, blueY - 38, laneUpX, 40, '#22C55E', t);
    }

    drawCar(ctx, { x: laneUpX, y: blueY, angle: -Math.PI / 2, braking: blueBraking, ...YOU });
    drawCar(ctx, { x: greenX, y: laneRightY, angle: 0, ...GREEN_CAR });

    if (t > 0.25 && t < 0.72) {
      drawBadge(ctx, laneUpX + 54, 334, 'check', 1);
    } else if (t >= 0.72) {
      drawBadge(ctx, cx, cy, 'check', 1);
    }
    drawHUD(ctx, {
      mode,
      title: 'The Left Hand Rule (p. 20)',
      subtitle: 'Brake and give way to traffic from the left, then cross once clear.'
    });
  }
}

// Q02: Main Road / Priority Road Rule (Sec 1.5.2, p. 20)
function renderQ02(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, cy = 160, rw = 152;
  drawTJunction(ctx, cx, cy, rw);

  const laneUpX = cx + 38;
  const laneRightY = cy + 38;
  drawGiveWayLine(ctx, cx + 4, cy + rw / 2 + 4, rw / 2 - 8, true);
  drawGiveWaySign(ctx, cx + rw / 2 + 38, cy + rw / 2 + 46);

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.82));
    const blueY = lerp(410, 298, p);
    const greenX = lerp(90, 285, p);

    drawDashedArrow(ctx, laneUpX, blueY - 38, 560, laneRightY, '#60A5FA', t, laneUpX, laneRightY);
    drawDashedArrow(ctx, greenX + 38, laneRightY, 460, laneRightY, '#34D399', t);

    drawCar(ctx, { x: laneUpX, y: blueY, angle: -Math.PI / 2, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: greenX, y: laneRightY, angle: 0, ...GREEN_CAR });
    drawBadge(ctx, cx + 38, cy + 38, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);

    drawHUD(ctx, {
      mode,
      title: '1.5.2 Entering a Main Road (Give Way)',
      subtitle: 'You want to turn right onto the main road. Traffic approaches from the left.'
    });
  } else {
    const blueApproach = easeOut(seg(t, 0, 0.25));
    const greenPass = easeInOut(seg(t, 0.1, 0.62));
    const turnT = easeInOut(seg(t, 0.62, 1.0));

    const greenX = lerp(90, 860, greenPass);
    let bx = laneUpX, by = lerp(405, 286, blueApproach), bang = -Math.PI / 2;
    const braking = t >= 0.16 && t < 0.60;

    if (t >= 0.62) {
      const pt = quadBezier(
        { x: laneUpX, y: 286 },
        { x: laneUpX, y: laneRightY },
        { x: 650, y: laneRightY },
        turnT
      );
      bx = pt.x; by = pt.y; bang = pt.angle;
    }

    if (t < 0.60) {
      drawDashedArrow(ctx, greenX + 40, laneRightY, Math.min(greenX + 180, 720), laneRightY, '#22C55E', t);
    } else {
      drawDashedArrow(ctx, laneUpX, 270, 660, laneRightY, '#22C55E', t, laneUpX, laneRightY);
    }

    drawCar(ctx, { x: bx, y: by, angle: bang, braking, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: greenX, y: laneRightY, angle: 0, ...GREEN_CAR });
    drawBadge(ctx, laneUpX + 58, 286, 'check', 1);

    drawHUD(ctx, {
      mode,
      title: 'Main / Priority Road Rule (p. 20)',
      subtitle: 'Stop at the Give Way line, let main-road traffic pass, then turn safely.'
    });
  }
}

// Q03: Exit or Entering Rule (Sec 1.5.3, p. 20)
function renderQ03(ctx, mode, t) {
  drawGrassBackground(ctx);
  // Vertical main road on left + parking lot bay on right
  const roadCx = 270, rw = 160;
  drawVerticalRoad(ctx, roadCx, rw, 2, false, 0);

  // Parking lot concrete area on right
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(roadCx + rw / 2 + 18, 90, 380, 290);
  // Driveway exit connecting parking lot to main road
  ctx.fillStyle = '#64748B';
  ctx.fillRect(roadCx + rw / 2, 130, 120, 74);

  // Parked cars in angled bays
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const py = 232 + i * 48;
    ctx.beginPath(); ctx.moveTo(490, py); ctx.lineTo(620, py); ctx.stroke();
    drawCar(ctx, { x: 560, y: py + 24, angle: Math.PI, ...SLATE_CAR, length: 62, width: 32 });
  }
  ctx.fillStyle = '#334155';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.fillText('PARKING LOT EXIT', 495, 118);

  const laneUpX = roadCx + 40;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    const blueX = lerp(495, 425, p);
    const greenY = lerp(410, 260, p);

    drawDashedArrow(ctx, blueX - 36, 166, laneUpX, 85, '#60A5FA', t, laneUpX, 166);
    drawDashedArrow(ctx, laneUpX, greenY - 38, laneUpX, 110, '#34D399', t);

    drawCar(ctx, { x: blueX, y: 166, angle: Math.PI, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: laneUpX, y: greenY, angle: -Math.PI / 2, ...GREEN_CAR });
    drawBadge(ctx, laneUpX + 35, 166, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);

    drawHUD(ctx, {
      mode,
      title: '1.5.3 Exiting a Parking Lot',
      subtitle: 'You are exiting a parking area while a green car approaches on the main road.'
    });
  } else {
    const bluePull = easeOut(seg(t, 0, 0.22));
    const greenPass = easeInOut(seg(t, 0.05, 0.58));
    const blueExit = easeInOut(seg(t, 0.60, 1.0));

    const greenY = lerp(430, -70, greenPass);
    let bx = lerp(485, 418, bluePull), by = 166, bang = Math.PI;
    const braking = t >= 0.14 && t < 0.58;

    if (t >= 0.60) {
      const pt = quadBezier(
        { x: 418, y: 166 },
        { x: laneUpX, y: 166 },
        { x: laneUpX, y: 60 },
        blueExit
      );
      bx = pt.x; by = pt.y; bang = pt.angle;
    }

    drawCar(ctx, { x: bx, y: by, angle: bang, braking, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: laneUpX, y: greenY, angle: -Math.PI / 2, ...GREEN_CAR });
    drawBadge(ctx, 418, 214, 'check', 1);

    drawHUD(ctx, {
      mode,
      title: 'The Exit / Entering Rule (p. 20)',
      subtitle: 'Always give way to all traffic on the road when exiting a parking lot.'
    });
  }
}

// Q04: The Turning Rule (Sec 1.5.4, p. 20)
function renderQ04(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, cy = 222, rw = 156;
  drawFourWayRoad(ctx, cx, cy, rw);

  // Zebra crossing on left arm where pedestrian crosses
  drawZebraCrossing(ctx, cx - rw / 2 - 42, cy - rw / 2 + 6, rw - 12, 30, true);

  const laneUpX = cx + 39;
  const laneDownX = cx - 39;
  const laneLeftY = cy - 39;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.85));
    const blueY = lerp(405, 326, p);
    const greenY = lerp(45, 135, p);
    const pedY = lerp(cy + 65, cy + 5, p);

    drawDashedArrow(ctx, laneUpX, blueY - 38, 175, laneLeftY, '#60A5FA', t, laneUpX, laneLeftY);
    drawDashedArrow(ctx, laneDownX, greenY + 38, laneDownX, 340, '#34D399', t);

    drawCar(ctx, { x: laneUpX, y: blueY, angle: -Math.PI / 2, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: laneDownX, y: greenY, angle: Math.PI / 2, ...GREEN_CAR });
    drawPedestrian(ctx, cx - rw / 2 - 27, pedY, t);
    drawBadge(ctx, cx, cy, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);

    drawHUD(ctx, {
      mode,
      title: '1.5.4 Turning Left at a Crossroads',
      subtitle: 'Oncoming green car goes straight AND a pedestrian crosses the left arm.'
    });
  } else {
    const blueWait = easeOut(seg(t, 0, 0.2));
    const greenPass = easeInOut(seg(t, 0.05, 0.50));
    const pedWalk = easeInOut(seg(t, 0.10, 0.65));
    const turnT = easeInOut(seg(t, 0.68, 1.0));

    const greenY = lerp(40, 420, greenPass);
    const pedY = lerp(cy + 68, cy - 92, pedWalk);

    let bx = laneUpX, by = lerp(400, 315, blueWait), bang = -Math.PI / 2;
    const braking = t >= 0.14 && t < 0.66;

    if (t >= 0.68) {
      const pt = quadBezier(
        { x: laneUpX, y: 315 },
        { x: laneUpX, y: laneLeftY },
        { x: 140, y: laneLeftY },
        turnT
      );
      bx = pt.x; by = pt.y; bang = pt.angle;
    }

    if (t >= 0.62) {
      drawDashedArrow(ctx, laneUpX, 290, 145, laneLeftY, '#22C55E', t, laneUpX, laneLeftY);
    }

    drawCar(ctx, { x: bx, y: by, angle: bang, braking, blinker: 'left', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: laneDownX, y: greenY, angle: Math.PI / 2, ...GREEN_CAR });
    drawPedestrian(ctx, cx - rw / 2 - 27, pedY, t);
    drawBadge(ctx, laneUpX + 54, 315, 'check', 1);

    drawHUD(ctx, {
      mode,
      title: 'The Turning Rule (p. 20)',
      subtitle: 'Yield to BOTH the oncoming car and the crossing pedestrian before turning left.'
    });
  }
}

// Q05: The Obstruction Rule — Yellow Box Junction (Sec 1.5.5, p. 21)
function renderQ05(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, cy = 222, rw = 160;
  drawFourWayRoad(ctx, cx, cy, rw);

  // Yellow box in center
  drawYellowBox(ctx, cx - rw / 2, cy - rw / 2, rw, rw);
  // Stop line & green traffic light for bottom approach
  drawStopLine(ctx, cx + 4, cy + rw / 2 + 10, rw / 2 - 8, true);
  drawTrafficLight(ctx, cx + rw / 2 + 32, cy + rw / 2 + 26, 'green', false);

  const laneUpX = cx + 40;
  // Traffic jam queued beyond the yellow box
  drawCar(ctx, { x: laneUpX, y: 42, angle: -Math.PI / 2, braking: true, ...AMBER_CAR });
  drawCar(ctx, { x: laneUpX, y: 118, angle: -Math.PI / 2, braking: true, ...GREEN_CAR });

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    const blueY = lerp(418, 355, p);

    drawDashedArrow(ctx, laneUpX, blueY - 38, laneUpX, 240, '#FACC15', t);
    drawCar(ctx, { x: laneUpX, y: blueY, angle: -Math.PI / 2, ...YOU });
    drawBadge(ctx, laneUpX, cy, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);

    drawHUD(ctx, {
      mode,
      title: '1.5.5 Yellow Box Junction (Green Light)',
      subtitle: 'Your light is GREEN, but traffic ahead is stopped. Should you enter the box?'
    });
  } else {
    // Blue car stops cleanly BEFORE the yellow box (check), while ghost/red-X shows illegal spot inside box
    const p = easeOut(seg(t, 0, 0.45));
    const blueY = lerp(418, 348, p);

    // Highlight illegal zone inside yellow box
    ctx.save();
    ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
    roundRect(ctx, laneUpX - 24, cy - 38, 48, 76, 10);
    ctx.fill();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.restore();
    drawBadge(ctx, laneUpX, cy, 'cross', 0.95);

    drawCar(ctx, { x: laneUpX, y: blueY, angle: -Math.PI / 2, braking: t > 0.25, ...YOU });
    drawBadge(ctx, laneUpX + 94, 348, 'check', 1);

    drawHUD(ctx, {
      mode,
      title: 'The Obstruction Rule (p. 21)',
      subtitle: 'Wait behind the stop line — never enter or block a yellow box even on green.'
    });
  }
}

// Q06: The Bus Rule (Sec 1.5.6, p. 21)
function renderQ06(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 385, rw = 180;
  drawVerticalRoad(ctx, cx, rw, 2, true, t * 80);

  // Bus bay cutout on right side
  ctx.fillStyle = '#47505B';
  ctx.fillRect(cx + rw / 2 - 4, 145, 58, 170);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(cx + rw / 2, 152, 48, 156);
  ctx.setLineDash([]);

  // Bus stop sign
  ctx.fillStyle = '#0284C7';
  roundRect(ctx, cx + rw / 2 + 66, 200, 62, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUS STOP', cx + rw / 2 + 97, 218);

  const rightLaneX = cx + 45;
  const busBayX = cx + rw / 2 + 24;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    const blueY = lerp(415, 330, p);

    drawDashedArrow(ctx, busBayX - 10, 175, rightLaneX, 110, '#F59E0B', t, rightLaneX, 165);
    drawBus(ctx, { x: busBayX, y: 230, angle: -Math.PI / 2, blinker: 'left', blinkOn: blink(t) });
    drawCar(ctx, { x: rightLaneX, y: blueY, angle: -Math.PI / 2, ...YOU });
    drawBadge(ctx, rightLaneX - 55, 255, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);

    drawHUD(ctx, {
      mode,
      title: '1.5.6 Bus Leaving a Bus Stop (City Limits)',
      subtitle: 'The city bus signals left to pull out into your lane. What should YOU do?'
    });
  } else {
    const blueSlow = easeOut(seg(t, 0, 0.35));
    const busMerge = easeInOut(seg(t, 0.22, 0.85));
    const blueFollow = easeInOut(seg(t, 0.72, 1.0));

    const blueY = t < 0.72 ? lerp(415, 345, blueSlow) : lerp(345, 260, blueFollow);
    const braking = t >= 0.15 && t < 0.70;

    const busPt = quadBezier(
      { x: busBayX, y: 230 },
      { x: busBayX, y: 155 },
      { x: rightLaneX, y: 60 },
      busMerge
    );

    drawDashedArrow(ctx, busBayX - 8, 170, rightLaneX, 55, '#22C55E', t, rightLaneX, 145);
    drawBus(ctx, { x: busPt.x, y: busPt.y, angle: busPt.angle, blinker: 'left', blinkOn: blink(t) });
    drawCar(ctx, { x: rightLaneX, y: blueY, angle: -Math.PI / 2, braking, ...YOU });
    drawBadge(ctx, rightLaneX - 56, 345, 'check', 1);

    drawHUD(ctx, {
      mode,
      title: 'The Bus Rule (p. 21)',
      subtitle: 'Inside city limits, buses leaving a bus stop have priority — slow down and yield.'
    });
  }
}

// Q07: The Zipper Principle (Sec 1.5.7, p. 21)
function renderQ07(ctx, mode, t) {
  drawGrassBackground(ctx);
  // Vertical main road + right side road merging into it
  const cx = 330, rw = 160;
  drawVerticalRoad(ctx, cx, rw, 2, false, 0);

  // Side road from right
  const sy = 240, srw = 110;
  ctx.fillStyle = '#E5DFD3';
  ctx.fillRect(cx + rw / 2, sy - srw / 2 - 14, W - (cx + rw / 2), srw + 28);
  ctx.fillStyle = '#47505B';
  ctx.fillRect(cx + rw / 2 - 4, sy - srw / 2, W - (cx + rw / 2) + 4, srw);

  const mainLaneX = cx + 40;
  const sideLaneY = sy - 24;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    drawCar(ctx, { x: mainLaneX, y: lerp(385, 345, p), angle: -Math.PI / 2, ...YOU });
    drawCar(ctx, { x: mainLaneX, y: lerp(220, 175, p), angle: -Math.PI / 2, ...AMBER_CAR });
    drawCar(ctx, { x: lerp(540, 480, p), y: sideLaneY, angle: Math.PI, blinker: 'right', blinkOn: blink(t), ...GREEN_CAR });
    drawCar(ctx, { x: lerp(640, 580, p), y: sideLaneY, angle: Math.PI, ...RED_CAR });

    drawDashedArrow(ctx, 450, sideLaneY, mainLaneX, 165, '#34D399', t, mainLaneX, sideLaneY);
    drawBadge(ctx, mainLaneX + 62, 270, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);

    drawHUD(ctx, {
      mode,
      title: '1.5.7 Rush-Hour Merge at a T-Junction',
      subtitle: 'Heavy traffic on both roads. How should vehicles merge smoothly?'
    });
  } else {
    // 1. Amber car (main) moves ahead -> 2. Green car (side) merges in -> 3. YOU (blue) follows
    const amberY = lerp(215, 55, easeInOut(seg(t, 0, 0.55)));
    const greenMerge = easeInOut(seg(t, 0.2, 0.85));
    const gPt = quadBezier(
      { x: 495, y: sideLaneY },
      { x: mainLaneX, y: sideLaneY },
      { x: mainLaneX, y: 115 },
      greenMerge
    );
    const blueY = t < 0.58
      ? lerp(385, 340, easeOut(seg(t, 0, 0.3)))
      : lerp(340, 215, easeInOut(seg(t, 0.58, 1.0)));

    drawDashedArrow(ctx, 470, sideLaneY, mainLaneX, 115, '#22C55E', t, mainLaneX, sideLaneY);
    drawCar(ctx, { x: mainLaneX, y: amberY, angle: -Math.PI / 2, ...AMBER_CAR });
    drawCar(ctx, { x: gPt.x, y: gPt.y, angle: gPt.angle, blinker: 'right', blinkOn: blink(t), ...GREEN_CAR });
    drawCar(ctx, { x: mainLaneX, y: blueY, angle: -Math.PI / 2, braking: t > 0.18 && t < 0.56, ...YOU });
    drawCar(ctx, { x: lerp(600, 515, easeInOut(seg(t, 0.45, 0.95))), y: sideLaneY, angle: Math.PI, ...RED_CAR });

    // Sequence badges: 1, 2, 3
    drawBadge(ctx, mainLaneX + 56, 330, 'check', 1);
    drawHUD(ctx, {
      mode,
      title: 'The Zipper Principle (p. 21)',
      subtitle: 'Alternate 1-by-1: main road car, then side road car, then you.'
    });
  }
}

// Q08: Emergency Vehicles (Sec 1.6.1, p. 22)
function renderQ08(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, rw = 220;
  drawVerticalRoad(ctx, cx, rw, 2, true, t * 140);

  const leftLaneX = cx - 55;
  const rightLaneX = cx + 55;

  if (mode === 'question') {
    const ambY = lerp(430, 310, easeOut(seg(t, 0, 0.85)));
    drawAmbulance(ctx, { x: leftLaneX, y: ambY, angle: -Math.PI / 2, sirenPhase: t });
    drawCar(ctx, { x: leftLaneX, y: 175, angle: -Math.PI / 2, ...YOU });
    drawCar(ctx, { x: rightLaneX, y: 245, angle: -Math.PI / 2, ...GREEN_CAR });
    drawDashedArrow(ctx, leftLaneX, ambY - 48, leftLaneX, 215, '#EF4444', t);
    drawBadge(ctx, leftLaneX + 60, 175, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);

    drawHUD(ctx, {
      mode,
      title: '1.6.1 Ambulance Approaching with Siren',
      subtitle: 'An emergency vehicle approaches rapidly behind you. What must YOU do?'
    });
  } else {
    // Blue car signals right and pulls over to right edge; green car also pulls right; ambulance shoots through left lane!
    const pull = easeInOut(seg(t, 0.05, 0.48));
    const ambPass = easeInOut(seg(t, 0.30, 1.0));

    const bx = lerp(leftLaneX, cx + 76, pull);
    const by = lerp(185, 165, pull);
    const bang = -Math.PI / 2 + Math.sin(pull * Math.PI) * 0.35;

    const gx = lerp(rightLaneX, cx + 76, easeInOut(seg(t, 0.05, 0.4)));
    const ambY = lerp(435, -35, ambPass);

    drawDashedArrow(ctx, leftLaneX, 410, leftLaneX, 30, '#22C55E', t);
    drawCar(ctx, { x: bx, y: by, angle: bang, braking: t > 0.35, blinker: 'right', blinkOn: blink(t), ...YOU });
    drawCar(ctx, { x: gx, y: 270, angle: -Math.PI / 2, braking: t > 0.3, ...GREEN_CAR });
    drawAmbulance(ctx, { x: leftLaneX, y: ambY, angle: -Math.PI / 2, sirenPhase: t });

    if (t > 0.45) drawBadge(ctx, cx + 140, 165, 'check', 1);
    drawHUD(ctx, {
      mode,
      title: 'Give Way to Emergency Vehicles (p. 22)',
      subtitle: 'Signal right, slow down, and pull over to clear an unobstructed corridor.'
    });
  }
}

// Q09: Order of Traffic Precedence — Police Officer vs Green Light (Sec 1.8, p. 24)
function renderQ09(ctx, mode, t) {
  drawGrassBackground(ctx);
  const cx = 400, cy = 222, rw = 156;
  drawFourWayRoad(ctx, cx, cy, rw);

  drawStopLine(ctx, cx + 4, cy + rw / 2 + 8, rw / 2 - 8, true);
  drawTrafficLight(ctx, cx + rw / 2 + 34, cy + rw / 2 + 24, 'green', false);
  drawPoliceOfficer(ctx, cx, cy, t);

  const laneUpX = cx + 39;

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.8));
    const blueY = lerp(418, 355, p);

    drawCar(ctx, { x: laneUpX, y: blueY, angle: -Math.PI / 2, ...YOU });
    drawBadge(ctx, laneUpX + 60, 355, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);

    drawHUD(ctx, {
      mode,
      title: '1.8 Green Light vs. Police Officer STOP',
      subtitle: 'The traffic light is GREEN, but the police officer signals STOP. Who do you obey?'
    });
  } else {
    const p = easeOut(seg(t, 0, 0.45));
    const blueY = lerp(418, 345, p);

    // Cross traffic allowed to pass while blue car obeys police STOP
    const crossX = lerp(80, 740, easeInOut(seg(t, 0.25, 0.95)));
    drawCar(ctx, { x: crossX, y: cy + 39, angle: 0, ...GREEN_CAR });
    drawCar(ctx, { x: laneUpX, y: blueY, angle: -Math.PI / 2, braking: t > 0.2, ...YOU });
    drawBadge(ctx, laneUpX + 94, 345, 'check', 1);

    drawHUD(ctx, {
      mode,
      title: 'Order of Traffic Precedence (p. 24)',
      subtitle: 'Police officer signals ALWAYS override green traffic lights and signs.'
    });
  }
}

// Q10: Tailgating — Increase Forward Safety Margin (Side-View, Sec 1.4.6, p. 19)
function renderQ10(ctx, mode, t) {
  drawSkyAndClouds(ctx, t);
  const roadTop = 300;
  drawFlatSideRoad(ctx, roadTop, t * 240);
  const carY = roadTop + 46;

  if (mode === 'question') {
    // Red car tailgating closely behind YOU (green dome car), blue car ahead
    const wobble = Math.sin(t * Math.PI * 4) * 6;
    const redX = 215 + wobble;
    const youX = 365;
    const aheadX = 560;

    drawSideCar(ctx, { x: redX, y: carY, bodyColor: '#EF4444', wheelPhase: t * 3, scale: 0.95 });
    drawSideCar(ctx, { x: youX, y: carY, bodyColor: '#2563EB', wheelPhase: t * 3, scale: 1.0, label: 'YOU' });
    drawSideCar(ctx, { x: aheadX, y: carY, bodyColor: '#10B981', wheelPhase: t * 3, scale: 0.95 });

    // Danger close indicator behind
    drawDistanceBracket(ctx, redX + 54, youX - 56, carY - 72, 'TOO CLOSE!', '#DC2626');
    drawBadge(ctx, (youX + aheadX) / 2, carY - 90, 'question', 1);

    drawHUD(ctx, {
      mode,
      title: '1.4.6 Vehicle Tailgating Behind You',
      subtitle: 'The red car is dangerously close behind you. What should YOU do?'
    });
  } else {
    // YOU ease off gently -> gap to car ahead widens smoothly so no sudden braking is needed
    const widen = easeInOut(seg(t, 0.15, 0.85));
    const aheadX = lerp(555, 675, widen);
    const youX = lerp(360, 345, widen);
    const redX = lerp(215, 175, widen);

    drawSideCar(ctx, { x: redX, y: carY, bodyColor: '#EF4444', wheelPhase: t * 2.5, scale: 0.95 });
    drawSideCar(ctx, { x: youX, y: carY, bodyColor: '#2563EB', wheelPhase: t * 2.5, scale: 1.0, label: 'YOU' });
    drawSideCar(ctx, { x: aheadX, y: carY, bodyColor: '#10B981', wheelPhase: t * 2.8, scale: 0.95 });

    drawDistanceBracket(ctx, youX + 58, aheadX - 54, carY - 82, 'LARGER SAFE GAP ✓', '#16A34A');
    drawHUD(ctx, {
      mode,
      title: 'Increase Your Forward Safety Margin (p. 19)',
      subtitle: 'Ease off gently to widen your gap ahead so you never have to brake abruptly.'
    });
  }
}

// Q11: Blind Hill Overtaking Hazard (Side-View Hill — Reference GIF Style! Sec 1.4.5, p. 19)
function renderQ11(ctx, mode, t) {
  drawSkyAndClouds(ctx, t);
  drawHillRoad(ctx, t * 140);

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.85));
    const youX = lerp(170, 290, p);
    const truckX = lerp(635, 555, p);
    const overX = lerp(700, 480, p);

    drawSideTruck(ctx, { x: truckX, y: hillRoadY(truckX) + 6, angle: hillRoadAngle(truckX), scale: 0.82, flip: true });
    drawSideCar(ctx, { x: overX, y: hillRoadY(overX) + 18, angle: hillRoadAngle(overX), bodyColor: '#EF4444', scale: 0.85, flip: true, wheelPhase: -t * 3 });
    drawSideCar(ctx, { x: youX, y: hillRoadY(youX) + 12, angle: hillRoadAngle(youX), bodyColor: '#2563EB', scale: 0.95, wheelPhase: t * 3, label: 'YOU' });

    drawBadge(ctx, 395, 195, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);
    drawHUD(ctx, {
      mode,
      title: '1.4.5 Oncoming Overtake Near Hill Crest',
      subtitle: 'An oncoming red car pulls out around a truck at the blind crest. What do you do?'
    });
  } else {
    // YOU slow down (brake light), flash headlights, and hug right; red car aborts and pulls back behind truck
    const slow = easeOut(seg(t, 0, 0.55));
    const abort = easeInOut(seg(t, 0.35, 0.95));

    const youX = lerp(175, 255, slow);
    const truckX = lerp(620, 520, easeInOut(t));
    const overX = t < 0.35 ? lerp(650, 485, seg(t, 0, 0.35)) : lerp(485, 625, abort);
    const flash = blink(t, 10) && t > 0.15 && t < 0.78;

    drawSideTruck(ctx, { x: truckX, y: hillRoadY(truckX) + 6, angle: hillRoadAngle(truckX), scale: 0.82, flip: true });
    drawSideCar(ctx, { x: overX, y: hillRoadY(overX) + 18, angle: hillRoadAngle(overX), bodyColor: '#EF4444', scale: 0.85, flip: true, braking: t > 0.32, wheelPhase: -t * 2 });
    drawSideCar(ctx, {
      x: youX,
      y: hillRoadY(youX) + 14,
      angle: hillRoadAngle(youX),
      bodyColor: '#2563EB',
      scale: 0.95,
      braking: t > 0.12,
      headlightFlash: flash,
      wheelPhase: t * 1.4,
      label: 'YOU'
    });

    if (t > 0.45) drawBadge(ctx, youX, hillRoadY(youX) - 102, 'check', 1);
    drawHUD(ctx, {
      mode,
      title: 'Slow Down, Flash Headlights, Keep Right (p. 19)',
      subtitle: 'Brake early, flash headlights to warn the overtaking driver, and keep right.'
    });
  }
}

// Q12: Never Overtake at a Pedestrian Crossing (Side-View, Sec 1.7.1, p. 23)
function renderQ12(ctx, mode, t) {
  drawSkyAndClouds(ctx, t);
  const roadTop = 296;
  drawFlatSideRoad(ctx, roadTop, mode === 'question' ? t * 160 : t * 40);

  // Zebra crossing stripes across road at x = 510..610
  ctx.fillStyle = '#F8FAFC';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(520, roadTop + 18 + i * 24, 78, 12);
  }

  // Crossing sign post
  ctx.fillStyle = '#475569';
  ctx.fillRect(622, roadTop - 75, 6, 80);
  ctx.fillStyle = '#2563EB';
  roundRect(ctx, 605, roadTop - 102, 40, 34, 5);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.moveTo(625, roadTop - 96); ctx.lineTo(612, roadTop - 74); ctx.lineTo(638, roadTop - 74); ctx.closePath(); ctx.fill();

  // Stopped green car in far lane
  drawSideCar(ctx, { x: 435, y: roadTop + 26, bodyColor: '#10B981', braking: true, scale: 0.82 });

  if (mode === 'question') {
    const p = easeOut(seg(t, 0, 0.85));
    const youX = lerp(120, 290, p);
    const pedY = lerp(roadTop + 8, roadTop + 34, p);

    drawSidePedestrian(ctx, 558, pedY, t);
    drawSideCar(ctx, { x: youX, y: roadTop + 88, bodyColor: '#2563EB', wheelPhase: t * 3, scale: 1.0, label: 'YOU' });
    drawBadge(ctx, 435, roadTop - 45, 'question', 1 + Math.sin(t * Math.PI * 4) * 0.08);

    drawHUD(ctx, {
      mode,
      title: '1.7.1 Vehicle Stopped at Pedestrian Crossing',
      subtitle: 'The green car has stopped at the zebra crossing. What must YOU do?'
    });
  } else {
    const stopP = easeOut(seg(t, 0, 0.45));
    const youX = lerp(130, 415, stopP);
    const pedWalk = easeInOut(seg(t, 0.15, 0.92));
    const pedY = lerp(roadTop + 10, roadTop + 128, pedWalk);

    drawSideCar(ctx, { x: youX, y: roadTop + 88, bodyColor: '#2563EB', braking: t > 0.18, wheelPhase: (1 - stopP) * 2, scale: 1.0, label: 'YOU' });
    drawSidePedestrian(ctx, 558, pedY, t);

    // Red X over overtaking zone in front of crossing
    if (t > 0.35) {
      drawBadge(ctx, 415, roadTop - 16, 'check', 1);
      drawBadge(ctx, 558, roadTop - 32, 'check', 0.85);
    }

    drawHUD(ctx, {
      mode,
      title: 'Stop — Never Overtake at a Crossing (p. 23)',
      subtitle: 'Always stop beside a vehicle stopped at a zebra crossing so pedestrians cross safely.'
    });
  }
}

export const SCENES = {
  q01: renderQ01,
  q02: renderQ02,
  q03: renderQ03,
  q04: renderQ04,
  q05: renderQ05,
  q06: renderQ06,
  q07: renderQ07,
  q08: renderQ08,
  q09: renderQ09,
  q10: renderQ10,
  q11: renderQ11,
  q12: renderQ12,
};

export const SCENE_IDS = Object.keys(SCENES);

export function renderScene(ctx, sceneId, mode, t) {
  const fn = SCENES[sceneId];
  if (!fn) throw new Error(`Unknown sceneId: ${sceneId}`);
  fn(ctx, mode, clamp(t));
}
