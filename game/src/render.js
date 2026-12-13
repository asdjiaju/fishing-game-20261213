// Painting Lanternfin Cove: sky by the hour, layered hills and pines, the dock and angler,
// water with light in it, ambient fish, the line and bobber, and the hooked fish on the line.
// HUD panels live in hud.js; this file only paints the place and the action.
import { FIELD } from './config.js';
import { drawFish } from './fish.js';
import { PHASE } from './world.js';

const ROD_BASE = { x: 238, y: 252 };
const ROD_TIP = { x: 318, y: 196 };

/** Sky colours for an hour of the day: dawn gold, noon blue, dusk ember, in one blend. */
function skyAt(minutes) {
  const stops = [
    { at: 480, top: '#7fb6d9', mid: '#f6c98b', low: '#ffe3b3', sun: '#fff3c4' },
    { at: 780, top: '#4f9fd8', mid: '#9fd4e8', low: '#dff3f2', sun: '#fffbe8' },
    { at: 1020, top: '#5d7fc0', mid: '#e8a06b', low: '#ffc98a', sun: '#ffd9a0' },
    { at: 1200, top: '#2c3a6e', mid: '#b45a6e', low: '#ff9e64', sun: '#ffb03a' },
  ];
  let a = stops[0];
  let b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i += 1) {
    if (minutes >= stops[i].at && minutes <= stops[i + 1].at) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const t = Math.max(0, Math.min(1, (minutes - a.at) / Math.max(1, b.at - a.at)));
  const mix = (ca, cb) => {
    const pa = [1, 3, 5].map((i) => parseInt(ca.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map((i) => parseInt(cb.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
  };
  return { top: mix(a.top, b.top), mid: mix(a.mid, b.mid), low: mix(a.low, b.low), sun: mix(a.sun, b.sun) };
}

function pine(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - size * 0.035, y - size * 0.22, size * 0.07, size * 0.22);
  for (let i = 0; i < 3; i += 1) {
    const w = size * (0.52 - i * 0.13);
    const top = y - size * (0.28 + i * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + size * 0.34);
    ctx.lineTo(x, top);
    ctx.lineTo(x + w / 2, top + size * 0.34);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSky(ctx, state) {
  const sky = skyAt(state.minutes);
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.waterY);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.62, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.waterY);

  // Sun sinking toward the hills as the day runs out.
  const dayT = (state.minutes - 480) / 720;
  const sunX = 300 + dayT * 760;
  const sunY = 252 - Math.sin(Math.min(1, dayT) * Math.PI) * 168;
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,240,190,0.85)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 190, sunY - 190, 380, 380);
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Slow clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 317 + state.time * (4 + i)) % 1420) - 70;
    const cy = 52 + i * 34;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hills and pine shore, two depths.
  ctx.fillStyle = 'rgba(70,110,130,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY);
  ctx.quadraticCurveTo(240, 168, 520, 252);
  ctx.quadraticCurveTo(820, 150, 1080, 238);
  ctx.quadraticCurveTo(1200, 262, 1280, 240);
  ctx.lineTo(1280, FIELD.waterY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33566b';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY);
  ctx.quadraticCurveTo(180, 238, 430, 292);
  ctx.quadraticCurveTo(760, 224, 1030, 288);
  ctx.quadraticCurveTo(1180, 306, 1280, 292);
  ctx.lineTo(1280, FIELD.waterY);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 26; i += 1) {
    const x = 30 + i * 50 + Math.sin(i * 7.3) * 14;
    const y = FIELD.waterY - 4 - Math.abs(Math.sin(i * 2.1)) * 26;
    pine(ctx, x, y, 54 + (i % 4) * 13, i % 3 ? '#24475c' : '#2c5a4a');
  }
}

function drawWater(ctx, state) {
  const grad = ctx.createLinearGradient(0, FIELD.waterY, 0, FIELD.height);
  grad.addColorStop(0, '#3d9db8');
  grad.addColorStop(0.35, '#24708f');
  grad.addColorStop(1, '#123a5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, FIELD.waterY, FIELD.width, FIELD.height - FIELD.waterY);

  // Light shafts slanting into the deep.
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#fff6cf';
  for (let i = 0; i < 6; i += 1) {
    const x = 430 + i * 150 + Math.sin(state.time * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.waterY);
    ctx.lineTo(x + 56, FIELD.waterY);
    ctx.lineTo(x - 30, FIELD.height);
    ctx.lineTo(x - 120, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sunken arch and deep rocks: the spots made visible.
  ctx.fillStyle = 'rgba(24,52,74,0.85)';
  ctx.beginPath();
  ctx.arc(820, 560, 150, Math.PI, 0);
  ctx.arc(820, 560, 92, 0, Math.PI, true);
  ctx.closePath();
  ctx.fill();
  for (const [x, y, r] of [[520, 668, 70], [640, 692, 52], [1010, 676, 86], [1160, 640, 58], [430, 700, 64]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Weeds swaying in the shallows.
  ctx.strokeStyle = 'rgba(64,160,110,0.75)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i += 1) {
    const x = 380 + i * 42 + Math.sin(i * 3.7) * 12;
    const sway = Math.sin(state.time * 1.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.height);
    ctx.quadraticCurveTo(x + sway, 640, x + sway * 1.7, 596 - (i % 4) * 16);
    ctx.stroke();
  }

  // Ambient fish cruising under the surface.
  for (const fish of state.ambient) {
    drawFish(ctx, fish.species, fish.x, fish.y, fish.size, fish.speed > 0 ? 1 : -1,
      state.time * 6 + fish.phase, 0.5);
  }

  // Surface sparkle.
  ctx.fillStyle = 'rgba(255,246,207,0.75)';
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 173 + Math.sin(state.time * 1.8 + i * 2.4) * 26) % FIELD.width;
    const y = FIELD.waterY + 6 + (i % 7) * 9;
    ctx.fillRect(x, y, 16 + (i % 3) * 9, 2.4);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(0, FIELD.waterY - 2, FIELD.width, 3);

  for (const ripple of state.ripples) {
    ctx.strokeStyle = `rgba(230,250,255,${Math.max(0, ripple.life) * 0.8})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.r, ripple.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDockAndAngler(ctx, state) {
  // Rocky point and wooden dock on the left.
  ctx.fillStyle = '#4a5a52';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  ctx.lineTo(0, 330);
  ctx.quadraticCurveTo(150, 306, 300, 330);
  ctx.quadraticCurveTo(360, 420, 330, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d7263';
  ctx.beginPath();
  ctx.ellipse(120, 392, 130, 44, -0.16, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 9; i += 1) pine(ctx, 26 + i * 34, 336 - (i % 3) * 8, 62 + (i % 3) * 16, '#2c5a4a');

  // Dock planks reaching over the water.
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(150, 322, 238, 16);
  ctx.fillStyle = '#966f45';
  for (let i = 0; i < 8; i += 1) ctx.fillRect(154 + i * 30, 322, 26, 16);
  ctx.fillStyle = '#5f422a';
  ctx.fillRect(196, 338, 14, 92);
  ctx.fillRect(348, 338, 14, 118);

  // Lantern post: lit harder as dusk falls, brighter with the upgrade.
  const dusk = Math.max(0, (state.minutes - 960) / 240);
  const lampGlow = 0.25 + dusk * 0.75 + state.upgrades.lantern * 0.35;
  const glow = ctx.createRadialGradient(176, 268, 0, 176, 268, 130 * lampGlow + 30);
  glow.addColorStop(0, `rgba(255,205,110,${0.55 * lampGlow})`);
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(20, 120, 320, 300);
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(172, 268, 8, 58);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(176, 262, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 3;
  ctx.strokeRect(164, 248, 24, 28);

  // The angler: mustard coat, teal hat, seated patience.
  const bob = Math.sin(state.time * 1.7) * 2;
  const ax = 248;
  const ay = 322 + bob;
  ctx.fillStyle = '#33415e'; // legs
  ctx.fillRect(ax - 26, ay - 34, 20, 36);
  ctx.fillRect(ax + 8, ay - 34, 20, 36);
  ctx.fillStyle = '#2a2f3a'; // boots
  ctx.fillRect(ax - 30, ay - 4, 28, 10);
  ctx.fillRect(ax + 6, ay - 4, 28, 10);
  ctx.fillStyle = '#e0a83c'; // coat
  ctx.beginPath();
  ctx.moveTo(ax - 30, ay - 28);
  ctx.quadraticCurveTo(ax - 36, ay - 96, ax - 12, ay - 108);
  ctx.quadraticCurveTo(ax + 22, ay - 112, ax + 30, ay - 88);
  ctx.quadraticCurveTo(ax + 34, ay - 50, ax + 28, ay - 28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c98d2b';
  ctx.fillRect(ax - 30, ay - 44, 60, 9);
  ctx.fillStyle = '#f2c49b'; // head
  ctx.beginPath();
  ctx.arc(ax + 2, ay - 126, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20655e'; // hat
  ctx.beginPath();
  ctx.ellipse(ax + 2, ay - 140, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ax + 2, ay - 140, 20, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#16222e'; // eye, looking at the water
  ctx.beginPath();
  ctx.arc(ax + 14, ay - 126, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b97a4a'; // smile
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(ax + 10, ay - 116, 7, 0.2, 1.7);
  ctx.stroke();
  // Arm reaching to the rod grip.
  ctx.strokeStyle = '#e0a83c';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 18, ay - 92);
  ctx.quadraticCurveTo(ax + 44, ay - 80, ROD_BASE.x + 14, ROD_BASE.y + 16 + bob);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(ROD_BASE.x + 14, ROD_BASE.y + 16 + bob, 9, 0, Math.PI * 2);
  ctx.fill();

  // Tackle box and bucket of the day's catch beside the angler.
  ctx.fillStyle = '#b8503f';
  ctx.fillRect(150, 296, 58, 28);
  ctx.fillStyle = '#8f3a2e';
  ctx.fillRect(150, 296, 58, 8);
  ctx.fillStyle = '#7d94b5';
  ctx.beginPath();
  ctx.moveTo(316, 292);
  ctx.lineTo(356, 292);
  ctx.lineTo(350, 326);
  ctx.lineTo(322, 326);
  ctx.closePath();
  ctx.fill();
  if (state.dayCatches > 0) {
    drawFish(ctx, state.lastCatch ? state.lastCatch.species : state.ambient[0].species,
      336, 290, 52, -1, state.time * 8, 1);
  }
}

function rodTip(state) {
  const bend = state.phase === PHASE.REELING ? state.tension * 0.55
    : state.phase === PHASE.CHARGE ? state.charge * 0.3
    : state.phase === PHASE.BITE ? 26 : 6;
  return { x: ROD_TIP.x + bend * 0.55, y: ROD_TIP.y + bend };
}

function drawRodAndLine(ctx, state) {
  const tip = rodTip(state);
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x - 26, ROD_BASE.y + 34);
  ctx.quadraticCurveTo(ROD_BASE.x + 40, ROD_BASE.y - 6, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a4a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x - 26, ROD_BASE.y + 34);
  ctx.quadraticCurveTo(ROD_BASE.x + 40, ROD_BASE.y - 8, tip.x, tip.y);
  ctx.stroke();

  const inWater = [PHASE.WAITING, PHASE.BITE].includes(state.phase);
  const casting = state.phase === PHASE.CASTING;
  const reeling = state.phase === PHASE.REELING;
  if (!inWater && !casting && !reeling) return;

  const end = reeling ? state.fishPos
    : { x: state.bobber.x, y: state.bobber.y + (state.bobber.dip || 0) };
  const sag = reeling ? Math.max(4, 46 - state.tension * 0.45) : 34;
  ctx.strokeStyle = reeling && state.tension > 82 ? '#ff7a5c' : 'rgba(240,250,255,0.92)';
  ctx.lineWidth = reeling ? 2.6 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();

  if (inWater || casting) {
    // Red-and-white bobber.
    const bx = end.x;
    const by = end.y;
    ctx.fillStyle = '#e84a3c';
    ctx.beginPath();
    ctx.arc(bx, by, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(bx - 2, by - 22, 4, 12);
    if (state.phase === PHASE.BITE) {
      ctx.fillStyle = '#ffdf3d';
      ctx.strokeStyle = '#7a4a00';
      ctx.lineWidth = 3;
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const pop = 1 + Math.sin(state.time * 18) * 0.12;
      ctx.save();
      ctx.translate(bx, by - 58);
      ctx.scale(pop, pop);
      ctx.strokeText('!', 0, 0);
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  }

  if (reeling && state.hooked) {
    const fish = state.hooked;
    const length = 92 + fish.sizeRoll * 130;
    const thrash = state.surge === 2 ? 15 : 8;
    drawFish(ctx, fish.species, state.fishPos.x, state.fishPos.y, length, -1,
      state.time * thrash, 1);
    // Hook glint at the mouth.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(state.fishPos.x - length * 0.48, state.fishPos.y + 4, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Paint the whole cove scene (not the HUD) into the 1280x720 logical field. */
export function drawScene(ctx, state) {
  drawSky(ctx, state);
  drawWater(ctx, state);
  drawDockAndAngler(ctx, state);
  drawRodAndLine(ctx, state);
  drawParticles(ctx, state);
}
