// The renderer: everything Gobble & Bolt draws, in flat canvas shapes —
// no images, no fonts beyond the system stack. It reads the world's state
// and paints a late-afternoon farm lane: sky, hills and barns scrolling
// past at parallax, a dirt track, and on it a turkey, a farmer, ovens,
// bales, knives and corn, all drawn from the same metre coordinates the
// simulation uses, so what you see is exactly what the rules did.
//
// Screens: the world says which one (title, play, caught, escaped) and
// this file draws the matching furniture — HUD for a run, panels for the
// title and the two endings.

import {
  BALE,
  COLOURS,
  CORN,
  ESCAPE_DISTANCE,
  FARMER_MAX_GAP,
  GROUND_HEIGHT,
  HINT_DISTANCE,
  KNIFE,
  OVEN,
  PIXELS_PER_METRE,
  START_FEATHERS,
  TURKEY_DUCK_HEIGHT,
  TURKEY_HEIGHT,
  TURKEY_SCREEN_X,
  TURKEY_WIDTH,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { hash01 } from './random.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const PPM = PIXELS_PER_METRE;
const GROUND_Y = VIEW_HEIGHT - GROUND_HEIGHT;
const HORIZON_Y = GROUND_Y - 168;

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Screen x of a world x (the turkey's rear sits at state.distance). */
function sx(state, worldX) {
  return TURKEY_SCREEN_X + (worldX - state.distance) * PPM;
}

/** Screen y of a height above the ground, in metres. */
function sy(heightMetres) {
  return GROUND_Y - heightMetres * PPM;
}

function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 40);
  grad.addColorStop(0, COLOURS.skyTop);
  grad.addColorStop(1, COLOURS.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, HORIZON_Y + 40);

  // The sun, low and smug about it.
  ctx.fillStyle = COLOURS.sun;
  ctx.beginPath();
  ctx.arc(1090, 108, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 223, 107, 0.25)';
  ctx.beginPath();
  ctx.arc(1090, 108, 66, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift at a whisper of the lane's speed.
  ctx.fillStyle = 'rgba(255, 250, 238, 0.92)';
  const camPx = state.distance * PPM;
  for (let i = 0; i < 7; i += 1) {
    const spacing = 460;
    const cx = ((i * spacing - camPx * 0.12) % (VIEW_WIDTH + spacing)) - 160;
    const cy = 52 + hash01(i * 3.7) * 96;
    const s = 0.7 + hash01(i * 9.1) * 0.7;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * s, cy + 4 * s, 36 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38 * s, cy + 5 * s, 30 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx, state) {
  const camPx = state.distance * PPM;
  // Far hills.
  ctx.fillStyle = COLOURS.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  for (let x = 0; x <= VIEW_WIDTH; x += 32) {
    const w = (x + camPx * 0.25) * 0.004;
    ctx.lineTo(x, HORIZON_Y - 34 - Math.sin(w) * 22 - Math.sin(w * 2.7) * 9);
  }
  ctx.lineTo(VIEW_WIDTH, HORIZON_Y);
  ctx.closePath();
  ctx.fill();
  // Near hills, with the odd barn and tree standing on them.
  ctx.fillStyle = COLOURS.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  for (let x = 0; x <= VIEW_WIDTH; x += 32) {
    const w = (x + camPx * 0.5) * 0.006;
    ctx.lineTo(x, HORIZON_Y - 10 - Math.sin(w + 2) * 13);
  }
  ctx.lineTo(VIEW_WIDTH, HORIZON_Y);
  ctx.closePath();
  ctx.fill();

  const seg = 260;
  const first = Math.floor((camPx * 0.5) / seg) - 1;
  for (let i = first; i < first + 8; i += 1) {
    const x = i * seg - camPx * 0.5 + hash01(i * 1.3) * 120;
    if (x < -80 || x > VIEW_WIDTH + 80) continue;
    const base = HORIZON_Y - 12 - Math.sin((x + camPx * 0.5) * 0.006 + 2) * 13;
    if (hash01(i * 5.9) < 0.4) {
      // A little red barn.
      ctx.fillStyle = COLOURS.barn;
      ctx.fillRect(x - 20, base - 24, 40, 24);
      ctx.fillStyle = COLOURS.barnRoof;
      ctx.beginPath();
      ctx.moveTo(x - 25, base - 24);
      ctx.lineTo(x, base - 38);
      ctx.lineTo(x + 25, base - 24);
      ctx.closePath();
      ctx.fill();
    } else {
      // A round-topped tree.
      ctx.fillStyle = COLOURS.dirtDark;
      ctx.fillRect(x - 2, base - 14, 4, 14);
      ctx.fillStyle = COLOURS.grassDark;
      ctx.beginPath();
      ctx.arc(x, base - 24, 13 + hash01(i) * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGround(ctx, state) {
  // The field, then the dirt lane the run happens on.
  ctx.fillStyle = COLOURS.grass;
  ctx.fillRect(0, HORIZON_Y, VIEW_WIDTH, VIEW_HEIGHT - HORIZON_Y);
  ctx.fillStyle = COLOURS.dirt;
  ctx.fillRect(0, GROUND_Y - 4, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y + 4);
  ctx.fillStyle = COLOURS.dirtDark;
  for (let i = 0; i < 26; i += 1) {
    const spacing = 64;
    const camPx = state.distance * PPM;
    const x = ((i * spacing - camPx) % (VIEW_WIDTH + spacing)) - 32;
    ctx.fillRect(x, GROUND_Y + 26 + hash01(i * 7.7) * 56, 20, 5);
  }
  // Grass fringe along the lane's top edge.
  ctx.fillStyle = COLOURS.grassDark;
  const camPx = state.distance * PPM;
  for (let i = 0; i < 46; i += 1) {
    const spacing = 34;
    const x = ((i * spacing - camPx) % (VIEW_WIDTH + spacing)) - 17;
    ctx.fillRect(x, GROUND_Y - 9, 3, 9);
    ctx.fillRect(x + 6, GROUND_Y - 6, 3, 6);
  }
  // The back fence, posts ticking past at full speed.
  ctx.strokeStyle = COLOURS.fence;
  ctx.lineWidth = 4;
  const railY = GROUND_Y - 58;
  ctx.beginPath();
  ctx.moveTo(0, railY);
  ctx.lineTo(VIEW_WIDTH, railY);
  ctx.moveTo(0, railY + 22);
  ctx.lineTo(VIEW_WIDTH, railY + 22);
  ctx.stroke();
  ctx.fillStyle = COLOURS.fence;
  const postSpacing = 3 * PPM;
  const firstPost = Math.floor(state.distance / 3) - 1;
  for (let i = firstPost; i < firstPost + 12; i += 1) {
    const x = sx(state, i * 3);
    if (x < -10 || x > VIEW_WIDTH + 10) continue;
    ctx.fillRect(x - 3, railY - 8, 6, 44);
  }
}

/** The Freedom Fence: a white gate with bunting, at the end of the lane. */
function drawFreedomFence(ctx, state) {
  const x = sx(state, ESCAPE_DISTANCE);
  if (x < -140 || x > VIEW_WIDTH + 40) return;
  ctx.fillStyle = '#fdfdf8';
  ctx.fillRect(x - 6, GROUND_Y - 168, 10, 168);
  ctx.fillRect(x + 64, GROUND_Y - 168, 10, 168);
  for (let r = 0; r < 3; r += 1) {
    ctx.fillRect(x - 6, GROUND_Y - 158 + r * 48, 84, 8);
  }
  // Bunting across the top.
  const flags = ['#e2572b', '#f2a03c', '#5d9242', '#3e6394', '#d23b2e'];
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = flags[i];
    ctx.beginPath();
    ctx.moveTo(x - 4 + i * 17, GROUND_Y - 168);
    ctx.lineTo(x + 13 + i * 17, GROUND_Y - 168);
    ctx.lineTo(x + 4 + i * 17, GROUND_Y - 148);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `700 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', x + 34, GROUND_Y - 178);
}

function drawOven(ctx, state, o) {
  const x = sx(state, o.x);
  const w = OVEN.width * PPM;
  const h = OVEN.height * PPM;
  const top = GROUND_Y - h;
  // Body and stovepipe.
  ctx.fillStyle = COLOURS.oven;
  ctx.fillRect(x, top, w, h);
  ctx.fillRect(x + w * 0.62, top - 20, 9, 22);
  // The fire door, glowing — the whole point of not being inside it.
  ctx.fillStyle = COLOURS.ovenGlow;
  ctx.fillRect(x + w * 0.2, top + h * 0.34, w * 0.6, h * 0.5);
  ctx.fillStyle = 'rgba(255, 190, 60, 0.85)';
  ctx.fillRect(x + w * 0.32, top + h * 0.52, w * 0.36, h * 0.32);
  ctx.fillStyle = '#57524e';
  ctx.fillRect(x, top, w, 6);
  // A wisp of smoke, swaying with time.
  ctx.fillStyle = 'rgba(240, 240, 240, 0.5)';
  const sway = Math.sin(state.time * 2.4 + o.x) * 4;
  ctx.beginPath();
  ctx.arc(x + w * 0.62 + 5 + sway, top - 32, 7, 0, Math.PI * 2);
  ctx.arc(x + w * 0.62 + 10 + sway * 1.6, top - 46, 10, 0, Math.PI * 2);
  ctx.fill();
}

function drawBale(ctx, state, o) {
  const x = sx(state, o.x);
  const w = BALE.width * PPM;
  const h = BALE.height * PPM;
  ctx.fillStyle = '#dcb84e';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, GROUND_Y - h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8933a';
  ctx.lineWidth = 3;
  for (const t of [0.3, 0.52, 0.74]) {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, GROUND_Y - h / 2, (w / 2) * t, (h / 2) * t, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawKnife(ctx, state, o) {
  const x = sx(state, o.x);
  const y = sy(o.y + KNIFE.height / 2);
  const w = KNIFE.width * PPM;
  // The blade points back the way it came; a slight spin sells the throw.
  const tilt = Math.sin(state.time * 9 + o.x * 2) * 0.14;
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.rotate(tilt);
  ctx.fillStyle = COLOURS.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(w * 0.18, -6);
  ctx.lineTo(w * 0.2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLOURS.knifeHandle;
  ctx.fillRect(w * 0.2, -4, w * 0.3, 8);
  ctx.restore();
}

function drawCorn(ctx, state, o) {
  if (o.hit) return;
  const x = sx(state, o.x) + CORN.width * PPM * 0.5;
  const y = sy(o.y + CORN.height / 2);
  const bob = Math.sin(state.time * 3 + o.x * 1.7) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(0.5);
  ctx.fillStyle = COLOURS.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-8, 6);
  ctx.quadraticCurveTo(0, 22, 9, 8);
  ctx.quadraticCurveTo(0, 13, -8, 6);
  ctx.fill();
  ctx.restore();
}

function drawObstacle(ctx, state, o) {
  if (o.x + o.width < state.distance - 4 || o.x > state.distance + VIEW_WIDTH / PPM + 2) return;
  if (o.kind === 'oven') drawOven(ctx, state, o);
  else if (o.kind === 'bale') drawBale(ctx, state, o);
  else if (o.kind === 'knife') drawKnife(ctx, state, o);
  else if (o.kind === 'corn') drawCorn(ctx, state, o);
}

/** The farmer, mid-chase: overalls, straw hat, and a grabbing arm. */
function drawFarmer(ctx, state) {
  const gap = state.farmerGap;
  const w = 0.62 * PPM;
  // He lurks at the left edge while the gap is wide — a sliver of farmer
  // is always in frame — and moves fully into view as he closes in.
  const x = Math.max(TURKEY_SCREEN_X - gap * PPM + 8, -w * 0.3);
  const running = state.screen === SCREEN_PLAY;
  const phase = state.distance * 2.6;
  const bob = running ? Math.abs(Math.sin(phase)) * 3 : Math.sin(state.time * 2) * 1.2;
  const base = GROUND_Y - bob;
  const legSwing = running ? Math.sin(phase) * 8 : 0;

  ctx.strokeStyle = COLOURS.farmerOveralls;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.4, base - 34);
  ctx.lineTo(x + w * 0.4 + legSwing, base - 2);
  ctx.moveTo(x + w * 0.6, base - 34);
  ctx.lineTo(x + w * 0.6 - legSwing, base - 2);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x + w * 0.4 + legSwing - 3, base - 5, 11, 5);
  ctx.fillRect(x + w * 0.6 - legSwing - 3, base - 5, 11, 5);
  // Overalls and shirt.
  ctx.fillStyle = COLOURS.farmerOveralls;
  ctx.fillRect(x + w * 0.22, base - 62, w * 0.56, 30);
  ctx.fillStyle = COLOURS.farmerShirt;
  ctx.fillRect(x + w * 0.22, base - 73, w * 0.56, 13);
  // Arms: one pumping, one reaching for the bird.
  ctx.strokeStyle = COLOURS.farmerShirt;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, base - 68);
  ctx.lineTo(x + w * 0.02, base - 48 + (running ? Math.sin(phase) * 5 : 0));
  ctx.moveTo(x + w * 0.74, base - 68);
  ctx.lineTo(x + w * 1.3, base - 56 + Math.sin(state.time * 3.1) * 2);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = COLOURS.farmerSkin;
  ctx.beginPath();
  ctx.arc(x + w * 0.5, base - 82, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.farmerHat;
  ctx.fillRect(x + w * 0.5 - 16, base - 90, 32, 5);
  ctx.fillRect(x + w * 0.5 - 8, base - 99, 16, 9);
  // A determined eye, fixed on dinner.
  ctx.fillStyle = COLOURS.ink;
  ctx.fillRect(x + w * 0.5 + 4, base - 84, 2.5, 2.5);
}

/** The turkey: tail fan, plump body, wattle, and legs going like pistons. */
export function drawTurkey(ctx, state, scale = 1, atX = null, atFeet = null) {
  const t = state.turkey;
  const ducking = t.ducking;
  const x = atX ?? TURKEY_SCREEN_X;
  const feet = atFeet ?? sy(t.y);
  const w = TURKEY_WIDTH * PPM * scale;
  const h = (ducking ? TURKEY_DUCK_HEIGHT : TURKEY_HEIGHT) * PPM * scale;
  const blink = state.invulnerable > 0 && state.screen === SCREEN_PLAY && Math.floor(state.time * 14) % 2 === 0;

  ctx.save();
  ctx.translate(x + w / 2, feet);
  if (state.stumble > 0 && state.screen === SCREEN_PLAY) {
    ctx.rotate(Math.sin(state.time * 30) * 0.05);
  }
  ctx.scale(scale, scale);
  ctx.translate(-w / 2 / scale, 0);
  if (blink) ctx.globalAlpha = 0.35;

  const bodyY = -h * 0.52;
  const bodyRx = (TURKEY_WIDTH * PPM) / 2;
  const bodyRy = h * 0.52;

  // Tail fan, at the back (left: the farmer's side).
  ctx.fillStyle = COLOURS.turkeyTail;
  for (let i = 0; i < 5; i += 1) {
    const a = -0.5 + i * 0.24 + (ducking ? 0.25 : 0);
    ctx.save();
    ctx.translate(bodyRx * 0.25, bodyY);
    ctx.rotate(a - Math.PI / 2 - 0.5);
    ctx.beginPath();
    ctx.ellipse(0, -bodyRy * 0.78, 7.5, bodyRy * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.turkeyTailTip;
    ctx.beginPath();
    ctx.ellipse(0, -bodyRy * 1.42, 6.4, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.turkeyTail;
    ctx.restore();
  }
  // Legs: pistons on the ground, tucked in the air.
  ctx.strokeStyle = COLOURS.beak;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const phase = t.runPhase;
  const legA = t.grounded ? Math.sin(phase) * 12 : 6;
  const legB = t.grounded ? Math.sin(phase + Math.PI) * 12 : 10;
  ctx.beginPath();
  ctx.moveTo(bodyRx * 0.8, -4);
  ctx.lineTo(bodyRx * 0.8 + legA, 0);
  ctx.moveTo(bodyRx * 1.15, -4);
  ctx.lineTo(bodyRx * 1.15 + legB, 0);
  ctx.stroke();
  // Body.
  ctx.fillStyle = COLOURS.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(bodyRx, bodyY, bodyRx, bodyRy, ducking ? 0.12 : -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.turkeyShade;
  ctx.beginPath();
  ctx.ellipse(bodyRx - 4, bodyY + bodyRy * 0.42, bodyRx * 0.8, bodyRy * 0.5, 0, 0, Math.PI);
  ctx.fill();
  // Wing, flapping when airborne.
  const flap = t.grounded ? 0 : Math.sin(state.time * 26) * 0.5;
  ctx.save();
  ctx.translate(bodyRx * 0.95, bodyY);
  ctx.rotate(-0.25 + flap);
  ctx.fillStyle = COLOURS.turkeyShade;
  ctx.beginPath();
  ctx.ellipse(0, 4, bodyRx * 0.52, bodyRy * 0.42, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Neck and head: stretched low when ducking, up and proud otherwise.
  const headX = ducking ? bodyRx * 1.98 : bodyRx * 1.78;
  const headY = ducking ? -h * 0.62 : -h * 1.06;
  ctx.strokeStyle = '#b9c8cc';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(bodyRx * 1.55, bodyY - bodyRy * 0.3);
  ctx.quadraticCurveTo(bodyRx * 1.8, (bodyY + headY) / 2, headX, headY + 6);
  ctx.stroke();
  ctx.fillStyle = '#cfdadd';
  ctx.beginPath();
  ctx.arc(headX, headY, 11.5, 0, Math.PI * 2);
  ctx.fill();
  // Wattle and beak.
  ctx.fillStyle = COLOURS.wattle;
  ctx.beginPath();
  ctx.ellipse(headX + 6, headY + 8, 4, 7.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.beak;
  ctx.beginPath();
  ctx.moveTo(headX + 9, headY - 3);
  ctx.lineTo(headX + 21, headY + 1);
  ctx.lineTo(headX + 9, headY + 5);
  ctx.closePath();
  ctx.fill();
  // The eye: on the farmer, always.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX + 2, headY - 3, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.ink;
  ctx.beginPath();
  ctx.arc(headX + 1, headY - 3, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** A little feather, for the lives counter. */
function drawFeather(ctx, x, y, lost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.6);
  ctx.globalAlpha = lost ? 0.22 : 1;
  ctx.fillStyle = COLOURS.turkeyTail;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.turkeyTailTip;
  ctx.beginPath();
  ctx.ellipse(0, -9, 5.6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, extras) {
  // Score and distance, top left.
  ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
  ctx.fillRect(18, 16, 252, 74);
  ctx.fillStyle = COLOURS.paper;
  ctx.textAlign = 'left';
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText(`SCORE ${String(Math.floor(state.score)).padStart(6, '0')}`, 32, 50);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText(`${Math.floor(state.distance)} m of ${ESCAPE_DISTANCE} m`, 32, 76);

  // The road to freedom, top centre: a progress track with both runners.
  const trackX = 330;
  const trackW = 560;
  const trackY = 40;
  ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
  ctx.fillRect(trackX - 12, 16, trackW + 24, 74);
  ctx.strokeStyle = COLOURS.paper;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(trackX, trackY);
  ctx.lineTo(trackX + trackW, trackY);
  ctx.stroke();
  const turkeyT = Math.min(1, state.distance / ESCAPE_DISTANCE);
  const farmerT = Math.max(0, (state.distance - state.farmerGap) / ESCAPE_DISTANCE);
  ctx.fillStyle = COLOURS.farmerShirt;
  ctx.beginPath();
  ctx.arc(trackX + farmerT * trackW, trackY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.paper;
  ctx.beginPath();
  ctx.arc(trackX + turkeyT * trackW, trackY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.sun;
  ctx.fillRect(trackX + trackW - 3, trackY - 14, 6, 28);
  // The farmer-gap meter: how much daylight is behind you.
  const gapT = Math.max(0, Math.min(1, state.farmerGap / FARMER_MAX_GAP));
  ctx.fillStyle = 'rgba(255, 246, 227, 0.3)';
  ctx.fillRect(trackX, 62, trackW, 10);
  ctx.fillStyle = state.farmerGap < 8 ? '#e23b2e' : '#8fce62';
  ctx.fillRect(trackX, 62, trackW * gapT, 10);
  ctx.fillStyle = COLOURS.paper;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('FARMER GAP — the daylight behind you', trackX, 86);

  // Feathers (lives) and corn, top right.
  for (let i = 0; i < START_FEATHERS; i += 1) {
    drawFeather(ctx, 1168 + i * 38, 46, i >= state.feathers);
  }
  ctx.fillStyle = COLOURS.paper;
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`🌽 ${state.corn}`, 1252, 84);

  if (extras.muted) {
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('MUTED (M)', 1252, 112);
  }
  // Early-run hint, gone once the lane has taught itself.
  if (state.distance < HINT_DISTANCE && state.screen === SCREEN_PLAY) {
    ctx.textAlign = 'center';
    ctx.font = `600 19px ${FONT}`;
    ctx.fillStyle = 'rgba(43, 26, 18, 0.75)';
    ctx.fillText('SPACE — jump · ↓ — duck the knives · reach the fence!', VIEW_WIDTH / 2, 132);
  }
}

function panel(ctx, w, h) {
  const x = (VIEW_WIDTH - w) / 2;
  const y = (VIEW_HEIGHT - h) / 2;
  ctx.fillStyle = 'rgba(30, 17, 10, 0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = COLOURS.paper;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = COLOURS.accent;
  ctx.lineWidth = 4;
  ctx.stroke();
  return { x, y, w, h };
}

function drawTitle(ctx, state, extras) {
  const p = panel(ctx, 700, 470);
  ctx.fillStyle = COLOURS.ink;
  ctx.textAlign = 'center';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('GOBBLE & BOLT', p.x + p.w / 2, p.y + 92);
  ctx.font = `600 21px ${FONT}`;
  ctx.fillStyle = COLOURS.accent;
  ctx.fillText('One turkey. One farmer. Twelve hundred metres to freedom.', p.x + p.w / 2, p.y + 130);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `500 19px ${FONT}`;
  const lines = [
    'The farmer wants you for Thanksgiving dinner. Disagree — at speed.',
    '',
    'SPACE / ↑ / click — jump (again mid-air for a hop)',
    '↓ / S — duck under the carving knives',
    'Hurdle the ovens · grab corn for 25 points',
    'Three crashes and he has you. The fence at 1,200 m is a pardon.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, p.x + p.w / 2, p.y + 182 + i * 30));
  if (extras.best > 0) {
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText(`Best score so far: ${Math.floor(extras.best)}`, p.x + p.w / 2, p.y + 392);
  }
  if (extras.still || Math.floor(state.time * 1.6) % 2 === 0) {
    ctx.font = `800 24px ${FONT}`;
    ctx.fillStyle = COLOURS.accent;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', p.x + p.w / 2, p.y + 436);
  }
}

function drawEnd(ctx, state, extras) {
  const escaped = state.screen === SCREEN_ESCAPED;
  const p = panel(ctx, 640, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#3f7d2c' : COLOURS.accent;
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText(escaped ? 'PARDONED!' : 'CAUGHT!', p.x + p.w / 2, p.y + 88);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText(
    escaped
      ? 'Over the Freedom Fence — no dinner table for you this year.'
      : 'The farmer finally got you. His Thanksgiving is saved.',
    p.x + p.w / 2,
    p.y + 128,
  );
  ctx.font = `500 21px ${FONT}`;
  const rows = [
    ['Final score', `${Math.floor(state.score)}`],
    ['Distance', `${Math.floor(state.distance)} m`],
    ['Corn grabbed', `${state.corn}`],
    ['Crashes', `${state.crashes}`],
  ];
  if (escaped) rows.push(['Escape bonus', `+${state.escapeBonus}`]);
  rows.push(['Best score', `${Math.floor(Math.max(extras.best, state.score))}`]);
  rows.forEach(([label, value], i) => {
    ctx.textAlign = 'left';
    ctx.fillText(label, p.x + 130, p.y + 186 + i * 36);
    ctx.textAlign = 'right';
    ctx.fillText(value, p.x + p.w - 130, p.y + 186 + i * 36);
  });
  if (extras.still || Math.floor(state.time * 1.6) % 2 === 0) {
    ctx.textAlign = 'center';
    ctx.font = `800 23px ${FONT}`;
    ctx.fillStyle = COLOURS.accent;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', p.x + p.w / 2, p.y + 396);
  }
}

/** Draw the whole frame for the world's current state. */
export function draw(ctx, world, extras = { best: 0, paused: false, muted: false, still: false }) {
  const state = world.state;
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawSky(ctx, state);
  drawHills(ctx, state);
  drawGround(ctx, state);
  drawFreedomFence(ctx, state);
  for (const o of state.obstacles) drawObstacle(ctx, state, o);
  drawFarmer(ctx, state);
  drawTurkey(ctx, state);
  if (state.screen === SCREEN_PLAY || extras.paused) drawHud(ctx, state, extras);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state, extras);
  if (state.screen === SCREEN_CAUGHT || state.screen === SCREEN_ESCAPED) drawEnd(ctx, state, extras);
  if (extras.paused) {
    ctx.fillStyle = 'rgba(30, 17, 10, 0.5)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = COLOURS.paper;
    ctx.textAlign = 'center';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText('PAUSED', VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText('P or ESC to keep running', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 38);
  }
}
