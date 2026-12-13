// The interface over the water: day clock and coins up top, spot and bait choices along the
// bottom, the cast and tension meters in the action, and the title, catch card, catch log,
// shop and end-of-day panels. Everything here reads world state; nothing changes it.
import { BAITS, BUTTONS, DAY, FONT, SPOTS, UPGRADES, clockText } from './config.js';
import { RARITY_COLORS, RARITY_NAMES, SPECIES, drawFish } from './fish.js';
import { PHASE } from './world.js';

function panel(ctx, x, y, w, h, radius = 22) {
  ctx.fillStyle = 'rgba(13,32,48,0.88)';
  ctx.strokeStyle = 'rgba(255,217,138,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function button(ctx, rect, label, sub, selected, dimmed = false) {
  ctx.fillStyle = selected ? '#f2b84b' : 'rgba(16,44,64,0.88)';
  ctx.strokeStyle = selected ? '#ffe1a0' : 'rgba(180,220,240,0.45)';
  ctx.lineWidth = selected ? 3 : 2;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 13);
  ctx.fill();
  ctx.stroke();
  const ink = selected ? '#3a2a08' : dimmed ? '#7d94a8' : '#eaf6ff';
  text(ctx, label, rect.x + rect.w / 2, rect.y + (sub ? 18 : rect.h / 2), 15.5, ink, 'center', 800);
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + 38, 12.5, selected ? '#6b4e12' : '#a9c6d8', 'center', 600);
}

function drawTopBar(ctx, state) {
  panel(ctx, 18, 14, 668, 52, 16);
  text(ctx, `Day ${state.day}`, 42, 41, 23, '#ffe1a0', 'left', 900);
  text(ctx, clockText(state.minutes), 150, 41, 25, '#ffffff', 'left', 900);
  // Sun-path progress through the day.
  const t = Math.max(0, Math.min(1, (state.minutes - DAY.start) / (DAY.end - DAY.start)));
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(242, 34, 150, 13, 7);
  ctx.fill();
  ctx.fillStyle = '#ffb03a';
  ctx.beginPath();
  ctx.roundRect(242, 34, Math.max(13, 150 * t), 13, 7);
  ctx.fill();
  text(ctx, `● ${state.coins} coins`, 424, 41, 22, '#ffd94d', 'left', 900);
  text(ctx, `caught ${state.dayCatches}`, 552, 41, 18, '#cfe8f5', 'left', 700);
  button(ctx, BUTTONS.shop, 'Shop  S', null, state.panel === 'shop');
  button(ctx, BUTTONS.log, 'Log  L', null, state.panel === 'log');
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(9,26,40,0.72)';
  ctx.fillRect(0, 632, 1280, 88);
  SPOTS.forEach((spot, i) => {
    button(ctx, BUTTONS.spots[i], `${spot.key}  ${spot.name}`, spot.blurb, state.spot === i);
  });
  BAITS.forEach((bait, i) => {
    const stock = state.baitStock[i] === Infinity ? '∞ free' : `×${state.baitStock[i]}`;
    button(ctx, BUTTONS.baits[i], `${bait.key}  ${bait.name}`, stock,
      state.bait === i, state.baitStock[i] <= 0);
  });
  const hints = {
    [PHASE.IDLE]: 'Hold SPACE / mouse\nto charge the cast',
    [PHASE.CHARGE]: 'Release in the\ngold zone!',
    [PHASE.CASTING]: 'Away it goes…',
    [PHASE.WAITING]: 'Wait for the big splash…\nnibbles are a trap',
    [PHASE.BITE]: 'NOW! Strike!',
    [PHASE.REELING]: 'Hold to reel · ease off\nwhen it surges',
    [PHASE.CAUGHT]: 'SPACE to keep fishing',
    [PHASE.TITLE]: 'SPACE to start the day',
  };
  const hint = hints[state.phase] || '';
  hint.split('\n').forEach((line, i) => {
    text(ctx, line, 1128, 662 + i * 27, 19, i === 0 ? '#ffe1a0' : '#cfe8f5', 'center', 800);
  });
}

function meter(ctx, x, y, w, h, value, zones, marker) {
  ctx.fillStyle = 'rgba(10,28,42,0.9)';
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, w + 8, h + 8, 12);
  ctx.fill();
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + (w * from) / 100, y, (w * (to - from)) / 100, h);
  }
  const mx = x + (w * Math.max(0, Math.min(100, value))) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#20303e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx, y - 9);
  ctx.lineTo(mx + 9, y + h / 2);
  ctx.lineTo(mx, y + h + 9);
  ctx.lineTo(mx - 9, y + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (marker) text(ctx, marker, x + w / 2, y - 26, 19, '#ffffff', 'center', 900);
}

function drawActionMeters(ctx, state) {
  if (state.phase === PHASE.CHARGE) {
    meter(ctx, 440, 566, 400, 26, state.charge,
      [[0, 62, '#3d7ea6'], [62, 86, '#f2b84b'], [86, 100, '#c2503c']], 'CAST POWER — release in the gold');
  }
  if (state.phase === PHASE.REELING && state.hooked) {
    const safeTop = 68 + state.upgrades.rod * 7;
    meter(ctx, 390, 552, 500, 28, state.tension,
      [[0, 34, '#57b06a'], [34, safeTop, '#f2d06b'], [safeTop, 100, '#e84a3c']],
      state.surge === 2 ? 'IT IS SURGING — EASE OFF!' : state.surge === 1 ? 'It is gathering…' : 'LINE TENSION');
    // Distance to the dock as a little fish swimming home.
    ctx.fillStyle = 'rgba(10,28,42,0.9)';
    ctx.beginPath();
    ctx.roundRect(386, 596, 508, 30, 12);
    ctx.fill();
    ctx.fillStyle = '#2b6f9e';
    ctx.beginPath();
    ctx.roundRect(394, 604, 492, 14, 7);
    ctx.fill();
    const fx = 394 + 492 * (1 - Math.max(0, Math.min(100, state.distance)) / 100);
    drawFish(ctx, state.hooked.species, fx, 611, 46, -1, state.time * 10, 1);
    text(ctx, 'dock', 410, 611, 14, '#dff2ff', 'left', 800);
    text(ctx, state.hooked.species.name, 872, 611, 15, '#ffe1a0', 'right', 800);
  }
  if (state.flashTimer > 0 && state.flash) {
    panel(ctx, 440, 96, 400, 48, 14);
    text(ctx, state.flash, 640, 121, 20, '#ffd9a0', 'center', 800);
  }
}

function drawTitle(ctx, state) {
  panel(ctx, 300, 92, 680, 300);
  text(ctx, 'LANTERNFIN COVE', 640, 152, 52, '#ffe9b0', 'center', 900);
  text(ctx, 'One dock, three waters, twelve fish — and dusk is coming.', 640, 196, 20, '#cfe8f5', 'center', 600);
  const lines = [
    'Spot 1-3 · bait Q/W/E · hold SPACE, release in the gold.',
    'Nibbles are a trap — strike on the splash and the “!”.',
    'Hold to reel, ease off when it surges, and mind the red tension.',
    `Earn ${DAY.goal} coins by 20:00 · shop (S) · log (L).`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 240 + i * 34, 19.5, '#eaf6ff', 'center', 600));
  text(ctx, 'Press SPACE or click to start', 640, 368, 23, '#ffd94d', 'center', 900);
}

function stars(ctx, tier, x, y) {
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i <= tier ? RARITY_COLORS[tier] : 'rgba(255,255,255,0.25)';
    ctx.font = `26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', x + i * 30, y);
  }
}

function drawCatchCard(ctx, state) {
  const caught = state.lastCatch;
  if (!caught) return;
  panel(ctx, 360, 118, 560, 392);
  text(ctx, 'CAUGHT!', 640, 162, 40, '#ffe9b0', 'center', 900);
  if (state.isNewSpecies) {
    ctx.save();
    ctx.translate(812, 176);
    ctx.rotate(0.24);
    ctx.strokeStyle = '#7ed491';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-72, -24, 144, 48, 10);
    ctx.stroke();
    text(ctx, 'NEW FISH!', 0, 1, 24, '#7ed491', 'center', 900);
    ctx.restore();
  }
  drawFish(ctx, caught.species, 640, 286, 330 + caught.sizeRoll * 90, 1, state.time * 5, 1);
  text(ctx, caught.species.name, 640, 392, 38, '#ffffff', 'center', 900);
  stars(ctx, caught.species.tier, 580, 432);
  text(ctx, RARITY_NAMES[caught.species.tier], 770, 432, 21, RARITY_COLORS[caught.species.tier], 'left', 900);
  text(ctx, `${caught.kg.toFixed(2)} kg    +${caught.coins} coins    day total ${state.dayCoins} / ${DAY.goal}`,
    640, 472, 22, '#ffd94d', 'center', 800);
}

function drawMessage(ctx, state) {
  panel(ctx, 390, 150, 500, 150);
  text(ctx, state.message, 640, 202, 36, '#ffe9b0', 'center', 900);
  text(ctx, state.messageSub, 640, 252, 19.5, '#cfe8f5', 'center', 600);
}

function drawShop(ctx, state) {
  panel(ctx, 190, 78, 900, 500);
  text(ctx, 'COVE SHOP', 250, 126, 38, '#ffe9b0', 'left', 900);
  text(ctx, `● ${state.coins} coins`, 1010, 126, 26, '#ffd94d', 'right', 900);
  text(ctx, '✕', BUTTONS.panelClose.x + 22, BUTTONS.panelClose.y + 23, 26, '#ffffff', 'center', 900);
  const rows = [
    { name: 'Glow Worm ×3', sub: `Faster bites, rarer fish · you hold ${state.baitStock[1]}`, price: BAITS[1].price * 3 },
    { name: 'Silver Lure ×3', sub: `The rare-fish bait · you hold ${state.baitStock[2]}`, price: BAITS[2].price * 3 },
    ...UPGRADES.map((u) => {
      const level = state.upgrades[u.id];
      return {
        name: `${u.name} ${'●'.repeat(level)}${'○'.repeat(u.prices.length - level)}`,
        sub: u.blurb,
        price: level < u.prices.length ? u.prices[level] : null,
      };
    }),
  ];
  rows.forEach((row, i) => {
    const rect = BUTTONS.shopRows[i];
    text(ctx, row.name, 250, rect.y + 20, 25, '#ffffff', 'left', 900);
    text(ctx, row.sub, 250, rect.y + 48, 18, '#a9c6d8', 'left', 600);
    if (row.price === null) button(ctx, rect, 'MAXED', null, false, true);
    else button(ctx, rect, `Buy · ${row.price} coins`, null, state.coins >= row.price, state.coins < row.price);
  });
  text(ctx, 'Click a row to buy · S or ✕ to close', 640, 552, 18, '#a9c6d8', 'center', 600);
}

function drawLog(ctx, state) {
  panel(ctx, 150, 78, 980, 500);
  text(ctx, 'CATCH LOG', 210, 126, 38, '#ffe9b0', 'left', 900);
  const found = Object.keys(state.log).length;
  text(ctx, `${found} of ${SPECIES.length} species · ${state.totalCatches} fish all time`, 1010, 126, 21, '#cfe8f5', 'right', 700);
  text(ctx, '✕', BUTTONS.panelClose.x + 22, BUTTONS.panelClose.y + 23, 26, '#ffffff', 'center', 900);
  SPECIES.forEach((species, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 196 + col * 238;
    const y = 168 + row * 122;
    const entry = state.log[species.id];
    ctx.fillStyle = entry ? 'rgba(38,84,110,0.9)' : 'rgba(20,42,60,0.9)';
    ctx.strokeStyle = entry ? RARITY_COLORS[species.tier] : 'rgba(140,170,190,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, 222, 108, 14);
    ctx.fill();
    ctx.stroke();
    if (entry) {
      drawFish(ctx, species, x + 111, y + 40, 128, 1, state.time * 4 + i, 1);
      text(ctx, species.name, x + 111, y + 80, 17.5, '#ffffff', 'center', 800);
      text(ctx, `×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`, x + 111, y + 98, 14.5, '#ffd94d', 'center', 700);
    } else {
      drawFish(ctx, species, x + 111, y + 40, 128, 1, 0, 0.16);
      text(ctx, '???', x + 111, y + 80, 19, '#7d94a8', 'center', 900);
      text(ctx, RARITY_NAMES[species.tier], x + 111, y + 98, 14.5, RARITY_COLORS[species.tier], 'center', 700);
    }
  });
  text(ctx, 'L or ✕ to close', 640, 552, 18, '#a9c6d8', 'center', 600);
}

function drawDayEnd(ctx, state) {
  panel(ctx, 320, 96, 640, 430);
  text(ctx, `DAY ${state.day} AT THE COVE`, 640, 152, 40, '#ffe9b0', 'center', 900);
  const met = state.dayCoins >= DAY.goal;
  text(ctx, met ? 'The lanterns are lit and the bucket is heavy. Fine day!' : 'Dusk settles. The big ones are still out there.',
    640, 198, 20, '#cfe8f5', 'center', 600);
  const rows = [
    ['Fish caught today', `${state.dayCatches}`],
    ['Coins earned today', `${state.dayCoins} / ${DAY.goal} goal`],
    ['Species in the log', `${Object.keys(state.log).length} of ${SPECIES.length}`],
    ['Coins in your pocket', `${state.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 420, 258 + i * 48, 23, '#cfe8f5', 'left', 700);
    text(ctx, value, 860, 258 + i * 48, 25, '#ffd94d', 'right', 900);
  });
  text(ctx, 'Press SPACE for the next dawn', 640, 482, 24, '#ffd94d', 'center', 900);
}

/** Paint the whole interface for the current phase. */
export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawBottomBar(ctx, state);
  drawActionMeters(ctx, state);
  if (state.phase === PHASE.TITLE) drawTitle(ctx, state);
  else if (state.phase === PHASE.CAUGHT) drawCatchCard(ctx, state);
  else if (state.phase === PHASE.MESSAGE) drawMessage(ctx, state);
  else if (state.phase === PHASE.PANEL && state.panel === 'shop') drawShop(ctx, state);
  else if (state.phase === PHASE.PANEL && state.panel === 'log') drawLog(ctx, state);
  else if (state.phase === PHASE.DAY_END) drawDayEnd(ctx, state);
}
