// The twelve fish of Lanternfin Cove: what they are worth, how hard they fight,
// and how each species is painted (body, tail, fins, markings) at any size.
// Spots list species ids in the order they gather there, common first.

export const SPECIES = [
  { id: 'minnow', name: 'Pebble Minnow', spot: 'shallows', tier: 0, kg: [0.05, 0.3], coins: 4, strength: 0.55,
    body: '#b9c9c2', belly: '#eef3ec', fin: '#7fa393', mark: 'speckle', markColor: '#5d7a6e', shape: 0.32 },
  { id: 'dace', name: 'Sunspotted Dace', spot: 'shallows', tier: 0, kg: [0.2, 0.8], coins: 9, strength: 0.7,
    body: '#e9b44c', belly: '#fff0c2', fin: '#c47f2a', mark: 'spots', markColor: '#a55a1f', shape: 0.36 },
  { id: 'perch', name: 'Reed Perch', spot: 'shallows', tier: 1, kg: [0.5, 1.6], coins: 18, strength: 0.95,
    body: '#5f9e52', belly: '#dcebb8', fin: '#e2703a', mark: 'stripes', markColor: '#2f5d33', shape: 0.46 },
  { id: 'mudcat', name: 'Whisker Mudcat', spot: 'shallows', tier: 1, kg: [1.2, 3.4], coins: 30, strength: 1.15,
    body: '#6b5a73', belly: '#cbb8c9', fin: '#4a3d52', mark: 'whiskers', markColor: '#e8dff0', shape: 0.4 },
  { id: 'trout', name: 'Arch Trout', spot: 'arch', tier: 1, kg: [0.8, 2.6], coins: 34, strength: 1.2,
    body: '#7fb3c8', belly: '#f2e8e4', fin: '#d96f5a', mark: 'spots', markColor: '#31556b', shape: 0.34 },
  { id: 'carp', name: 'Copper Carp', spot: 'arch', tier: 2, kg: [2.0, 6.5], coins: 58, strength: 1.35,
    body: '#c97b3f', belly: '#f4d9ae', fin: '#8f4f22', mark: 'scales', markColor: '#8f4f22', shape: 0.5 },
  { id: 'eel', name: 'Glass Eel', spot: 'arch', tier: 2, kg: [0.7, 2.2], coins: 66, strength: 1.45,
    body: '#a8d8cf', belly: '#effff8', fin: '#5fae9f', mark: 'glowline', markColor: '#eaffb0', shape: 0.22 },
  { id: 'pike', name: 'Lantern Pike', spot: 'arch', tier: 3, kg: [3.0, 8.0], coins: 95, strength: 1.65,
    body: '#3f7d5c', belly: '#d8e8b0', fin: '#274d38', mark: 'stripes', markColor: '#f2d06b', shape: 0.3 },
  { id: 'sturgeon', name: 'Moon Sturgeon', spot: 'deep', tier: 2, kg: [5.0, 14.0], coins: 110, strength: 1.7,
    body: '#8d9bb5', belly: '#e6ebf5', fin: '#5a6a8a', mark: 'plates', markColor: '#4c5a78', shape: 0.38 },
  { id: 'lanternfish', name: 'Abyss Lanternfish', spot: 'deep', tier: 3, kg: [0.4, 1.4], coins: 130, strength: 1.5,
    body: '#2c3e70', belly: '#7d94c9', fin: '#1d2a4f', mark: 'lantern', markColor: '#ffe98a', shape: 0.52 },
  { id: 'emberfin', name: 'Emberfin', spot: 'deep', tier: 4, kg: [2.5, 7.0], coins: 220, strength: 2.0,
    body: '#d94f30', belly: '#ffd9a0', fin: '#8f2418', mark: 'flame', markColor: '#ffb03a', shape: 0.42 },
  { id: 'leviathan', name: 'Silver Leviathan', spot: 'deep', tier: 4, kg: [12.0, 30.0], coins: 340, strength: 2.35,
    body: '#c9d6e8', belly: '#ffffff', fin: '#7d94b5', mark: 'scales', markColor: '#8fa8c9', shape: 0.44 },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#b9c9c2', '#7ed491', '#5ab0e8', '#c792ea', '#ffb03a'];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

/**
 * Pick the fish that takes the bait. Spot decides the pool; bait, a perfect cast,
 * the lantern upgrade and dusk all push the roll toward the rarer end of the pool.
 * Returns the species plus this individual's weight and coin value.
 */
export function pickFish(random, spotId, luck) {
  const pool = SPECIES.filter((s) => s.spot === spotId);
  // Neighbouring water bleeds in a little: a shallows cast can still meet an arch fish.
  const adjacent = { shallows: ['arch'], arch: ['shallows', 'deep'], deep: ['arch'] }[spotId];
  const neighbours = SPECIES.filter((s) => adjacent.includes(s.spot) && s.tier <= 2);
  let species;
  if (random() < 0.1) {
    species = neighbours[Math.floor(random() * neighbours.length)];
  } else {
    // Weighted toward the common end; luck flattens the weights toward the rare end.
    const weights = pool.map((_, i) => Math.pow(0.42, i) * (1 + luck * i * 0.5));
    let roll = random() * weights.reduce((sum, w) => sum + w, 0);
    species = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) { species = pool[i]; break; }
    }
  }
  const sizeRoll = Math.pow(random(), 1.6);
  const kg = species.kg[0] + sizeRoll * (species.kg[1] - species.kg[0]);
  const coins = Math.round(species.coins * (0.7 + sizeRoll * 0.9));
  return { species, kg, coins, sizeRoll };
}

/**
 * Paint one fish centred at (x, y), `length` pixels nose to tail, facing `dir` (1 right, -1 left).
 * `wiggle` bends the tail for swimming; `alpha` fades it into deep water.
 */
export function drawFish(ctx, species, x, y, length, dir, wiggle, alpha = 1) {
  const h = length * species.shape;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const bend = Math.sin(wiggle) * h * 0.16;

  // Tail fin, forked, swept by the swim wiggle.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.34, bend * 0.4);
  ctx.quadraticCurveTo(-length * 0.58, -h * 0.72 + bend, -length * 0.52, -h * 0.1 + bend);
  ctx.quadraticCurveTo(-length * 0.47, bend, -length * 0.52, h * 0.12 + bend);
  ctx.quadraticCurveTo(-length * 0.58, h * 0.72 + bend, -length * 0.34, bend * 0.4);
  ctx.fill();

  // Body: a plump teardrop, nose to the right.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.quadraticCurveTo(length * 0.28, -h * 0.58, -length * 0.05, -h * 0.5);
  ctx.quadraticCurveTo(-length * 0.38, -h * 0.34, -length * 0.4, bend * 0.3);
  ctx.quadraticCurveTo(-length * 0.38, h * 0.36, -length * 0.02, h * 0.5);
  ctx.quadraticCurveTo(length * 0.3, h * 0.56, length * 0.5, 0);
  ctx.fill();

  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.16, -h * 0.44);
  ctx.quadraticCurveTo(length * 0.02, -h * 0.86, length * 0.16, -h * 0.46);
  ctx.quadraticCurveTo(0, -h * 0.34, -length * 0.16, -h * 0.44);
  ctx.fill();
  ctx.save();
  ctx.translate(length * 0.1, h * 0.16);
  ctx.rotate(0.7 + Math.sin(wiggle * 1.7) * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, h * 0.18, length * 0.045, h * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawMarkings(ctx, species, length, h);

  // Gill curve, eye and mouth.
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.4, length * 0.012);
  ctx.beginPath();
  ctx.arc(length * 0.24, 0, h * 0.34, -1.15, 1.15);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(length * 0.36, -h * 0.14, Math.max(2.4, length * 0.027), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16222e';
  ctx.beginPath();
  ctx.arc(length * 0.375, -h * 0.14, Math.max(1.4, length * 0.02), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.beginPath();
  ctx.arc(length * 0.47, h * 0.08, length * 0.035, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

/** The pattern that makes each species read as itself at screenshot size. */
function drawMarkings(ctx, species, length, h) {
  ctx.save();
  if (species.mark !== 'lantern' && species.mark !== 'whiskers') {
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.quadraticCurveTo(length * 0.28, -h * 0.58, -length * 0.05, -h * 0.5);
  ctx.quadraticCurveTo(-length * 0.38, -h * 0.34, -length * 0.4, 0);
  ctx.quadraticCurveTo(-length * 0.38, h * 0.36, -length * 0.02, h * 0.5);
  ctx.quadraticCurveTo(length * 0.3, h * 0.56, length * 0.5, 0);
  ctx.clip();
  }
  ctx.fillStyle = species.markColor;
  ctx.strokeStyle = species.markColor;
  if (species.mark === 'stripes' || species.mark === 'flame') {
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 5; i += 1) {
      const x = length * (0.22 - i * 0.14);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.55);
      ctx.quadraticCurveTo(x - length * 0.07, 0, x, h * 0.55);
      ctx.lineTo(x - length * 0.055, h * 0.55);
      ctx.quadraticCurveTo(x - length * 0.12, 0, x - length * 0.055, -h * 0.55);
      ctx.fill();
    }
  } else if (species.mark === 'spots' || species.mark === 'speckle') {
    ctx.globalAlpha = 0.8;
    const dots = [[0.2, -0.22], [0.02, -0.3], [-0.16, -0.18], [0.1, 0.05], [-0.08, 0.12], [-0.26, 0.02], [0.28, 0.14]];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(length * dx, h * dy, length * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.mark === 'scales' || species.mark === 'plates') {
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1.2, length * 0.01);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        ctx.beginPath();
        ctx.arc(length * (0.3 - col * 0.12) + (row % 2) * length * 0.05, h * (-0.24 + row * 0.24), length * 0.055, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (species.mark === 'glowline') {
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = Math.max(2, length * 0.02);
    ctx.beginPath();
    ctx.moveTo(-length * 0.38, 0);
    ctx.quadraticCurveTo(0, -h * 0.12, length * 0.42, -h * 0.02);
    ctx.stroke();
  } else if (species.mark === 'lantern') {
    // A glowing lure on a stalk, the deep-water signature.
    ctx.globalAlpha = 1;
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(2, length * 0.018);
    ctx.beginPath();
    ctx.moveTo(length * 0.3, -h * 0.4);
    ctx.quadraticCurveTo(length * 0.52, -h * 0.85, length * 0.62, -h * 0.55);
    ctx.stroke();
    const glow = ctx.createRadialGradient(length * 0.62, -h * 0.5, 0, length * 0.62, -h * 0.5, length * 0.22);
    glow.addColorStop(0, 'rgba(255,233,138,0.95)');
    glow.addColorStop(1, 'rgba(255,233,138,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(length * 0.62, -h * 0.5, length * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = species.markColor;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(length * (0.18 - i * 0.16), h * 0.18, length * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.mark === 'whiskers') {
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = Math.max(1.6, length * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(length * 0.46, h * 0.08 * s);
      ctx.quadraticCurveTo(length * 0.66, h * 0.2 * s, length * 0.78, h * 0.34 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(length * 0.44, h * 0.14 * s);
      ctx.quadraticCurveTo(length * 0.6, h * 0.34 * s, length * 0.68, h * 0.52 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}
