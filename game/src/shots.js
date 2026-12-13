// The screenshot scenes behind ?shot=cover|start|catch|log. Each stages a real moment of the
// game through the world's own state — a surging Emberfin on the line at dusk for the cover,
// the title over the morning cove, a landed catch card, and the log beside the shop's worth —
// so every frame is the game itself, repeatable from the seed.
import { SPECIES, speciesById } from './fish.js';
import { PHASE } from './world.js';

function seedLog(state, entries) {
  for (const [id, count, bestKg] of entries) state.log[id] = { count, bestKg };
}

/** Stage `name` on a fresh world. Returns nothing; the caller paints and flags readiness. */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'start') {
    state.phase = PHASE.TITLE;
    state.minutes = 9 * 60 + 20;
    state.coins = 86;
    state.spot = 1;
    state.bait = 1;
    return;
  }
  if (name === 'catch') {
    state.minutes = 16 * 60 + 40;
    state.coins = 214;
    state.dayCoins = 386;
    state.dayCatches = 7;
    state.totalCatches = 19;
    state.spot = 1;
    seedLog(state, [['minnow', 4, 0.24], ['dace', 3, 0.61], ['perch', 2, 1.3], ['trout', 3, 2.1], ['carp', 1, 4.8]]);
    const species = speciesById('pike');
    state.lastCatch = { species, kg: 6.42, coins: 95, sizeRoll: 0.82 };
    state.isNewSpecies = true;
    state.log.pike = { count: 1, bestKg: 6.42 };
    state.phase = PHASE.CAUGHT;
    return;
  }
  if (name === 'log') {
    state.minutes = 19 * 60 + 5;
    state.coins = 342;
    state.dayCoins = 338;
    state.dayCatches = 11;
    state.totalCatches = 34;
    state.upgrades = { rod: 1, line: 1, lantern: 1 };
    state.baitStock = [Infinity, 7, 4];
    seedLog(state, [
      ['minnow', 6, 0.28], ['dace', 5, 0.74], ['perch', 4, 1.52], ['mudcat', 2, 3.1],
      ['trout', 5, 2.44], ['carp', 3, 6.1], ['eel', 2, 1.9], ['pike', 2, 7.6],
      ['sturgeon', 1, 11.8], ['lanternfish', 1, 1.2],
    ]);
    state.panel = 'log';
    state.phase = PHASE.PANEL;
    return;
  }
  // cover (default): dusk at the Deep Lantern, an Emberfin surging on a taut line.
  state.minutes = 18 * 60 + 35;
  state.coins = 268;
  state.dayCoins = 240;
  state.dayCatches = 9;
  state.totalCatches = 27;
  state.spot = 2;
  state.bait = 2;
  state.baitStock = [Infinity, 4, 2];
  state.upgrades = { rod: 1, line: 0, lantern: 1 };
  seedLog(state, [['minnow', 5, 0.26], ['perch', 3, 1.4], ['trout', 4, 2.3], ['carp', 2, 5.6], ['pike', 1, 6.42]]);
  state.castPower = 78;
  state.perfectCast = true;
  state.bobber.x = 1028;
  state.bobber.y = 318;
  const species = speciesById('emberfin');
  state.hooked = { species, kg: 5.87, coins: 220, sizeRoll: 0.78 };
  state.distance = 46;
  state.tension = 74;
  state.surge = 2;
  state.surgeTimer = 1.2;
  state.holding = true;
  state.fishPos.x = 742;
  state.fishPos.y = 468;
  state.phase = PHASE.REELING;
  for (let i = 0; i < 26; i += 1) world.splash(742 + (i % 5 - 2) * 26, 318, 2);
  state.ripples.push({ x: 742, y: 322, r: 54, life: 0.9 }, { x: 742, y: 322, r: 30, life: 1 });
  for (const p of state.particles) p.y -= 26;
  void SPECIES;
}
