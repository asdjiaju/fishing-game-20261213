// Lanternfin Cove: every tuning number, spot, bait and button in one place.
// The playfield is a fixed 1280x720 logical scene; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 720, waterY: 318 };
export const STEP = 1 / 60;
export const FONT = 'ui-rounded, system-ui, -apple-system, "Segoe UI", sans-serif';

/** Three places to fish. Depth and cover decide which species gather and how hard they fight. */
export const SPOTS = [
  {
    id: 'shallows', name: 'Reed Shallows', key: '1',
    blurb: 'Warm & weedy', depth: 0.34, biteSpeed: 1.25, rarity: 0,
    tint: '#2e8f86',
  },
  {
    id: 'arch', name: 'Sunken Arch', key: '2',
    blurb: 'Stone shade', depth: 0.62, biteSpeed: 1.0, rarity: 1,
    tint: '#2b6f9e',
  },
  {
    id: 'deep', name: 'Deep Lantern', key: '3',
    blurb: 'Dark & rare', depth: 0.92, biteSpeed: 0.82, rarity: 2,
    tint: '#274b8f',
  },
];

/** Bait changes the wait and the odds. Crumbs never run out; the good stuff is bought at the shop. */
export const BAITS = [
  { id: 'crumb', name: 'Dock Crumb', key: 'Q', price: 0, biteSpeed: 1.0, rarity: 0, color: '#e8c476' },
  { id: 'worm', name: 'Glow Worm', key: 'W', price: 8, biteSpeed: 1.35, rarity: 1, color: '#b8f26d' },
  { id: 'lure', name: 'Silver Lure', key: 'E', price: 18, biteSpeed: 1.15, rarity: 2, color: '#e8f4ff' },
];

/** Shop upgrades. Each level is bought once; prices rise with the level already owned. */
export const UPGRADES = [
  { id: 'rod', name: 'Willow Rod', blurb: 'Reels faster, wider safe tension', prices: [60, 140] },
  { id: 'line', name: 'Braided Line', blurb: 'Forgives a longer red-line surge', prices: [50, 120] },
  { id: 'lantern', name: 'Cove Lantern', blurb: 'Rare fish rise at dusk', prices: [70, 160] },
];

/** One day of fishing: 08:00 to 20:00. Every cast costs time; the goal is the day's earnings. */
export const DAY = { start: 8 * 60, end: 20 * 60, castMinutes: 52, goal: 560 };

/** Clickable rectangles in logical coordinates, shared by the HUD painter and the click handler. */
export const BUTTONS = {
  spots: SPOTS.map((_, i) => ({ x: 24 + i * 168, y: 648, w: 156, h: 52 })),
  baits: BAITS.map((_, i) => ({ x: 548 + i * 132, y: 648, w: 122, h: 52 })),
  shop: { x: 1052, y: 18, w: 96, h: 42 },
  log: { x: 1160, y: 18, w: 96, h: 42 },
  panelClose: { x: 1046, y: 96, w: 44, h: 44 },
  shopRows: [0, 1, 2, 3, 4].map((i) => ({ x: 812, y: 196 + i * 74, w: 250, h: 58 })),
};

export function insideButton(button, x, y) {
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
}

/** Format minutes-after-midnight as a clock the HUD can show. */
export function clockText(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
