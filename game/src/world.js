// The rules of Lanternfin Cove, with no drawing and no browser in it: choosing a spot and bait,
// charging the cast, reading nibbles from a real bite, and the hold-and-release fight on the line.
// step() advances one fixed step; press/release/key/click are the player's hands. Events are
// returned as names so the caller can play sounds without the world knowing about audio.
import { BAITS, BUTTONS, DAY, FIELD, SPOTS, UPGRADES, insideButton } from './config.js';
import { SPECIES, pickFish } from './fish.js';
import { range } from './random.js';

export const PHASE = {
  TITLE: 'title', IDLE: 'idle', CHARGE: 'charge', CASTING: 'casting', WAITING: 'waiting',
  BITE: 'bite', REELING: 'reeling', CAUGHT: 'caught', MESSAGE: 'message', PANEL: 'panel', DAY_END: 'dayEnd',
};

const ROD_TIP = { x: 318, y: 196 };

export function createWorld(random) {
  const state = {
    phase: PHASE.TITLE,
    time: 0,
    minutes: DAY.start,
    day: 1,
    coins: 40,
    dayCoins: 0,
    dayCatches: 0,
    totalCatches: 0,
    spot: 1,
    bait: 0,
    baitStock: [Infinity, 5, 3],
    upgrades: { rod: 0, line: 0, lantern: 0 },
    log: {}, // species id -> { count, bestKg }
    message: '',
    messageSub: '',
    messageTimer: 0,
    panel: null, // 'shop' | 'log'
    charge: 0,
    chargeDir: 1,
    bobber: { x: 0, y: 0, vx: 0, vy: 0, dip: 0 },
    castPower: 0,
    perfectCast: false,
    waitTimer: 0,
    nibbleTimer: 0,
    nibbling: 0,
    biteTimer: 0,
    hooked: null, // { species, kg, coins, sizeRoll }
    fishPos: { x: 0, y: 0 },
    distance: 0, // 100 = far out, 0 = at the dock
    tension: 0, // 0..100, red-line at the top
    redTimer: 0,
    surge: 0, // 0 calm, 1 telegraph, 2 pulling
    surgeTimer: 0,
    fightTimer: 0,
    holding: false,
    lastCatch: null,
    isNewSpecies: false,
    particles: [],
    ripples: [],
    ambient: [],
    events: [],
  };

  for (let i = 0; i < 11; i += 1) {
    state.ambient.push({
      species: SPECIES[Math.floor(random() * SPECIES.length)],
      x: range(random, 380, 1240),
      y: range(random, FIELD.waterY + 70, 610),
      speed: range(random, 14, 42) * (random() < 0.5 ? -1 : 1),
      size: range(random, 44, 96),
      phase: range(random, 0, 6.28),
    });
  }

  function emit(name) { state.events.push(name); }

  function splash(x, y, count, color = '#dff6ff') {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y, vx: range(random, -90, 90), vy: range(random, -190, -40),
        life: range(random, 0.35, 0.8), maxLife: 0.8, size: range(random, 2, 5), color,
      });
    }
    state.ripples.push({ x, y: FIELD.waterY + 4, r: 6, life: 1 });
  }

  function setMessage(title, sub, seconds = 2.2) {
    state.message = title;
    state.messageSub = sub;
    state.messageTimer = seconds;
    state.phase = PHASE.MESSAGE;
  }

  function luck() {
    const dusk = state.minutes > 17 * 60 ? 0.7 : 0;
    return SPOTS[state.spot].rarity * 0.45 + BAITS[state.bait].rarity * 0.5
      + (state.perfectCast ? 0.8 : 0) + state.upgrades.lantern * dusk;
  }

  function startCast() {
    if (state.baitStock[state.bait] <= 0) {
      setMessage('Out of that bait', 'Buy more at the shop (S), or pick Dock Crumb (Q).', 2.4);
      emit('deny');
      return;
    }
    state.phase = PHASE.CHARGE;
    state.charge = 0;
    state.chargeDir = 1;
  }

  function releaseCast() {
    const power = state.charge;
    state.castPower = power;
    state.perfectCast = power >= 62 && power <= 86;
    if (state.baitStock[state.bait] !== Infinity) state.baitStock[state.bait] -= 1;
    state.minutes += DAY.castMinutes;
    const spot = SPOTS[state.spot];
    const targetX = 470 + power * 7.4 + spot.depth * 60;
    state.bobber.x = ROD_TIP.x;
    state.bobber.y = ROD_TIP.y;
    const flight = 0.85;
    state.bobber.vx = (Math.min(1230, targetX) - ROD_TIP.x) / flight;
    state.bobber.vy = (FIELD.waterY - ROD_TIP.y) / flight - 0.5 * 620 * flight;
    state.phase = PHASE.CASTING;
    emit('cast');
  }

  function landBobber() {
    state.bobber.y = FIELD.waterY;
    state.bobber.dip = 0;
    splash(state.bobber.x, FIELD.waterY, state.perfectCast ? 26 : 14);
    if (state.perfectCast) {
      state.flash = 'Perfect cast! The rare ones noticed.';
      state.flashTimer = 1.8;
    }
    emit('splash');
    const speed = SPOTS[state.spot].biteSpeed * BAITS[state.bait].biteSpeed;
    state.waitTimer = range(random, 2.4, 5.2) / speed;
    state.nibbleTimer = range(random, 0.9, 1.8);
    state.nibbling = 0;
    state.phase = PHASE.WAITING;
  }

  function startBite() {
    state.hooked = pickFish(random, SPOTS[state.spot].id, luck());
    state.biteTimer = 0.95 + state.upgrades.rod * 0.18;
    state.bobber.dip = 16;
    splash(state.bobber.x, FIELD.waterY, 30);
    emit('bite');
    state.phase = PHASE.BITE;
  }

  function hookFish() {
    state.distance = 62 + state.castPower * 0.34;
    state.tension = 34;
    state.redTimer = 0;
    state.surge = 0;
    state.fightTimer = 0;
    state.surgeTimer = range(random, 1.1, 2.0);
    state.fishPos.x = state.bobber.x;
    state.fishPos.y = FIELD.waterY + 90 + SPOTS[state.spot].depth * 130;
    emit('hook');
    state.phase = PHASE.REELING;
  }

  function landCatch() {
    const caught = state.hooked;
    state.lastCatch = caught;
    state.isNewSpecies = !state.log[caught.species.id];
    const entry = state.log[caught.species.id] || { count: 0, bestKg: 0 };
    entry.count += 1;
    entry.bestKg = Math.max(entry.bestKg, caught.kg);
    state.log[caught.species.id] = entry;
    state.coins += caught.coins;
    state.dayCoins += caught.coins;
    state.dayCatches += 1;
    state.totalCatches += 1;
    splash(360, FIELD.waterY, 42, '#ffe9a8');
    emit('catch');
    state.phase = PHASE.CAUGHT;
  }

  function afterCatch() {
    state.hooked = null;
    if (state.minutes >= DAY.end) {
      state.phase = PHASE.DAY_END;
      emit('dayEnd');
    } else {
      state.phase = PHASE.IDLE;
    }
  }

  function loseFish(title, sub) {
    splash(state.fishPos.x, FIELD.waterY, 22);
    emit('lose');
    state.hooked = null;
    setMessage(title, sub, 2.4);
  }

  function buy(row) {
    // Shop rows: 0 glow worm x3, 1 silver lure x3, 2 rod, 3 line, 4 lantern.
    if (row === 0 || row === 1) {
      const bait = BAITS[row + 1];
      const price = bait.price * 3;
      if (state.coins < price) { emit('deny'); return; }
      state.coins -= price;
      state.baitStock[row + 1] += 3;
      emit('buy');
      return;
    }
    const upgrade = UPGRADES[row - 2];
    const level = state.upgrades[upgrade.id];
    if (level >= upgrade.prices.length || state.coins < upgrade.prices[level]) { emit('deny'); return; }
    state.coins -= upgrade.prices[level];
    state.upgrades[upgrade.id] += 1;
    emit('buy');
  }

  /** The player's main button went down (Space, Enter, or mouse). */
  function press() {
    state.holding = true;
    if (state.phase === PHASE.TITLE) { state.phase = PHASE.IDLE; emit('start'); }
    else if (state.phase === PHASE.IDLE) startCast();
    else if (state.phase === PHASE.WAITING) {
      if (state.nibbling > 0) {
        // Struck at a nibble: the fish bolts and the wait starts over, longer.
        state.nibbling = 0;
        state.waitTimer += range(random, 2.2, 3.6);
        splash(state.bobber.x, FIELD.waterY, 10);
        emit('scare');
        state.flash = 'Too soon — that was only a nibble!';
        state.flashTimer = 1.6;
      } else {
        state.phase = PHASE.IDLE;
        emit('reelIn');
      }
    } else if (state.phase === PHASE.BITE) hookFish();
    else if (state.phase === PHASE.CAUGHT) afterCatch();
    else if (state.phase === PHASE.MESSAGE) state.messageTimer = Math.min(state.messageTimer, 0.05);
    else if (state.phase === PHASE.DAY_END) nextDay();
  }

  function release() {
    state.holding = false;
    if (state.phase === PHASE.CHARGE) releaseCast();
  }

  function nextDay() {
    state.day += 1;
    state.minutes = DAY.start;
    state.dayCoins = 0;
    state.dayCatches = 0;
    state.phase = PHASE.IDLE;
    emit('start');
  }

  function key(code) {
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
      if (state.phase === PHASE.IDLE || state.phase === PHASE.TITLE) {
        state.spot = Number(code.slice(-1)) - 1;
        if (state.phase === PHASE.TITLE) state.phase = PHASE.IDLE;
        emit('select');
      }
    } else if (code === 'KeyQ' || code === 'KeyW' || code === 'KeyE') {
      if (state.phase === PHASE.IDLE || state.phase === PHASE.TITLE) {
        state.bait = ['KeyQ', 'KeyW', 'KeyE'].indexOf(code);
        if (state.phase === PHASE.TITLE) state.phase = PHASE.IDLE;
        emit('select');
      }
    } else if (code === 'KeyS') {
      if (state.phase === PHASE.IDLE || state.phase === PHASE.TITLE) { state.panel = 'shop'; state.phase = PHASE.PANEL; }
      else if (state.phase === PHASE.PANEL) { state.panel = null; state.phase = PHASE.IDLE; }
    } else if (code === 'KeyL') {
      if (state.phase === PHASE.IDLE || state.phase === PHASE.TITLE) { state.panel = 'log'; state.phase = PHASE.PANEL; }
      else if (state.phase === PHASE.PANEL) { state.panel = null; state.phase = PHASE.IDLE; }
    } else if (code === 'Escape' && state.phase === PHASE.PANEL) {
      state.panel = null;
      state.phase = PHASE.IDLE;
    } else if (code === 'KeyR' && state.phase === PHASE.DAY_END) {
      nextDay();
    }
  }

  function click(x, y) {
    if (state.phase === PHASE.PANEL) {
      if (insideButton(BUTTONS.panelClose, x, y)) { state.panel = null; state.phase = PHASE.IDLE; return true; }
      if (state.panel === 'shop') {
        for (let i = 0; i < BUTTONS.shopRows.length; i += 1) {
          if (insideButton(BUTTONS.shopRows[i], x, y)) { buy(i); return true; }
        }
      }
      return true;
    }
    if (state.phase === PHASE.IDLE || state.phase === PHASE.TITLE) {
      for (let i = 0; i < 3; i += 1) {
        if (insideButton(BUTTONS.spots[i], x, y)) { state.spot = i; state.phase = PHASE.IDLE; emit('select'); return true; }
        if (insideButton(BUTTONS.baits[i], x, y)) { state.bait = i; state.phase = PHASE.IDLE; emit('select'); return true; }
      }
      if (insideButton(BUTTONS.shop, x, y)) { state.panel = 'shop'; state.phase = PHASE.PANEL; return true; }
      if (insideButton(BUTTONS.log, x, y)) { state.panel = 'log'; state.phase = PHASE.PANEL; return true; }
    }
    return false;
  }

  function step(dt) {
    state.time += dt;
    if (state.flashTimer > 0) state.flashTimer -= dt;
    // Ambient fish always cruise, whatever the player is doing.
    for (const fish of state.ambient) {
      fish.x += fish.speed * dt;
      fish.y += Math.sin(state.time * 1.3 + fish.phase) * 7 * dt;
      if (fish.x < 340) fish.speed = Math.abs(fish.speed);
      if (fish.x > 1250) fish.speed = -Math.abs(fish.speed);
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.vy += 620 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
      const r = state.ripples[i];
      r.r += 46 * dt;
      r.life -= dt * 0.7;
      if (r.life <= 0) state.ripples.splice(i, 1);
    }

    if (state.phase === PHASE.CHARGE) {
      state.charge += state.chargeDir * dt * 105;
      if (state.charge >= 100) { state.charge = 100; state.chargeDir = -1; }
      if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
    } else if (state.phase === PHASE.CASTING) {
      state.bobber.vy += 620 * dt;
      state.bobber.x += state.bobber.vx * dt;
      state.bobber.y += state.bobber.vy * dt;
      if (state.bobber.y >= FIELD.waterY && state.bobber.vy > 0) landBobber();
    } else if (state.phase === PHASE.WAITING) {
      state.bobber.dip = state.nibbling > 0 ? 7 + Math.sin(state.time * 26) * 3 : Math.sin(state.time * 2.2) * 2.5;
      if (state.nibbling > 0) {
        state.nibbling -= dt;
      } else {
        state.nibbleTimer -= dt;
        if (state.nibbleTimer <= 0 && state.waitTimer > 0.7) {
          state.nibbling = range(random, 0.35, 0.6);
          state.nibbleTimer = range(random, 1.4, 2.8);
          state.ripples.push({ x: state.bobber.x, y: FIELD.waterY + 4, r: 5, life: 0.8 });
          emit('nibble');
        }
      }
      state.waitTimer -= dt;
      if (state.waitTimer <= 0) startBite();
    } else if (state.phase === PHASE.BITE) {
      state.bobber.dip = 15 + Math.sin(state.time * 30) * 4;
      state.biteTimer -= dt;
      if (state.biteTimer <= 0) {
        state.hooked = null;
        setMessage('It spat the hook!', 'Strike on the big splash and the “!” — not on a nibble.', 2.4);
        emit('lose');
      }
    } else if (state.phase === PHASE.REELING) {
      stepReeling(dt);
    } else if (state.phase === PHASE.MESSAGE) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) {
        if (state.minutes >= DAY.end) state.phase = PHASE.DAY_END;
        else state.phase = PHASE.IDLE;
      }
    }
  }

  function stepReeling(dt) {
    const fish = state.hooked;
    state.fightTimer += dt;
    // A long fight tires the fish: even a leviathan eventually comes to the dock or breaks off.
    const tired = Math.max(0.5, 1 - state.fightTimer * 0.014);
    const strength = fish.species.strength * (0.8 + fish.sizeRoll * 0.55) * tired;
    state.surgeTimer -= dt;
    if (state.surgeTimer <= 0) {
      if (state.surge === 0) { state.surge = 1; state.surgeTimer = 0.62; emit('telegraph'); }
      else if (state.surge === 1) { state.surge = 2; state.surgeTimer = range(random, 0.9, 1.5); emit('surge'); }
      else { state.surge = 0; state.surgeTimer = range(random, 1.2, 2.4) / strength; }
    }
    const reelRate = 12 + state.upgrades.rod * 3.2;
    if (state.holding) {
      state.distance -= reelRate * dt * (state.surge === 2 ? 0.34 : 1);
      const rise = (state.surge === 2 ? 52 : state.surge === 1 ? 27 : 16) * strength;
      state.tension += rise * dt;
      if (Math.floor(state.time * 9) !== Math.floor((state.time - dt) * 9)) emit('reelClick');
    } else {
      state.tension -= 34 * dt;
      state.distance += (state.surge === 2 ? 11 * strength : 2.6) * dt;
    }
    state.tension = Math.max(0, Math.min(112, state.tension));
    if (state.tension >= 100) {
      state.redTimer += dt;
      if (state.redTimer > 0.38 + state.upgrades.line * 0.3) {
        loseFish('The line snapped!', 'Ease off when it surges — let the tension fall out of the red.');
        return;
      }
    } else {
      state.redTimer = Math.max(0, state.redTimer - dt * 2);
    }
    if (state.distance >= 128) {
      loseFish('It shook free…', 'Keep some pressure on between surges so it cannot run.');
      return;
    }
    if (state.distance <= 0) {
      landCatch();
      return;
    }
    // The fish hangs on the line between the bobber point and the dock, thrashing as it tires.
    const t = state.distance / 100;
    state.fishPos.x = 372 + t * (state.bobber.x - 372) + Math.sin(state.time * 7) * 12;
    const depthY = FIELD.waterY + 70 + SPOTS[state.spot].depth * 150;
    state.fishPos.y = FIELD.waterY + 26 + t * (depthY - FIELD.waterY - 26) + Math.sin(state.time * 9.3) * 13;
    if (random() < dt * 7) splash(state.fishPos.x, FIELD.waterY, 3);
  }

  return { state, press, release, key, click, step, splash };
}
