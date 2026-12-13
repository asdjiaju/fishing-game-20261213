// Boot and the one loop for Lanternfin Cove: fixed 1/60 s world steps, the cove scene and
// HUD painted each frame, world events turned into synthesized sound.
// ?seed=N fixes the cove's luck. ?shot=cover|start|catch|log stages that scene for a
// screenshot, paints it twice and sets window.__shotReady.
import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const world = createWorld(createRandom(seed));
const audio = createAudio();

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}
window.addEventListener('resize', resize);
resize();

function paint() {
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d2438';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  drawScene(ctx, world.state);
  drawHud(ctx, world.state);
}

if (shot) {
  stageShot(shot, world);
  let painted = 0;
  const paintShot = () => {
    paint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paintShot);
} else {
  createInput(canvas, world, audio);
  let accumulator = 0;
  let last = performance.now();
  let announced = '';
  function frame(now) {
    accumulator += Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    for (const event of world.state.events.splice(0)) audio.play(event);
    paint();
    const line = `${world.state.phase} day ${world.state.day} coins ${world.state.coins} caught ${world.state.dayCatches}`;
    if (line !== announced) {
      announced = line;
      status.textContent = line;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
