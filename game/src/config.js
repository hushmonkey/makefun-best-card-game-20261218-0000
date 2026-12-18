// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Card dimensions. */
export const CARD = {
  width: 140,
  height: 200,
  cornerRadius: 12,
  hoverLift: 24,
  flipDuration: 0.35,
  slideDuration: 0.25,
};

/** Game layout constants. */
export const LAYOUT = {
  handY: 540,
  opponentHandY: 80,
  fieldCenterX: 640,
  fieldCenterY: 360,
  playerFieldY: 470,
  opponentFieldY: 250,
  deckX: 1080,
  deckY: 360,
  discardX: 200,
  discardY: 360,
  lifeX: 60,
  lifeY: 60,
  manaX: 60,
  manaY: 110,
};

/** Starting life and mana. */
export const START_LIFE = 20;
export const START_MANA = 3;
export const MAX_MANA = 10;
export const MANA_PER_TURN = 1;
export const HAND_SIZE = 7;
export const MAX_HAND = 9;
export const DECK_SIZE = 30;

/** Element types and their relationships. */
export const ELEMENTS = {
  FIRE: { id: 0, name: 'Fire', color: '#ff4444', glow: '#ff8888', icon: '🔥' },
  WATER: { id: 1, name: 'Water', color: '#4488ff', glow: '#88ccff', icon: '💧' },
  EARTH: { id: 2, name: 'Earth', color: '#88cc44', glow: '#ccee88', icon: '🌿' },
  AIR: { id: 3, name: 'Air', color: '#ffff44', glow: '#ffff88', icon: '💨' },
};

/** Element advantage matrix: attacker[defender] = multiplier. */
export const ELEMENT_ADVANTAGE = {
  0: { 0: 1.0, 1: 0.5, 2: 1.5, 3: 1.2 }, // Fire weak to Water, strong vs Earth, slight vs Air
  1: { 0: 1.5, 1: 1.0, 2: 0.5, 3: 1.2 }, // Water weak to Earth, strong vs Fire, slight vs Air
  2: { 0: 0.5, 1: 1.5, 2: 1.0, 3: 1.2 }, // Earth weak to Air, strong vs Water, slight vs Fire
  3: { 0: 1.2, 1: 0.5, 2: 1.5, 3: 1.0 }, // Air weak to Fire, strong vs Earth, slight vs Water
};

/** Card types. */
export const CARD_TYPE = {
  CREATURE: 0,
  SPELL: 1,
  ARTIFACT: 2,
};

/** Rarity tiers. */
export const RARITY = {
  COMMON: { id: 0, color: '#aaaaaa', name: 'Common' },
  UNCOMMON: { id: 1, color: '#44ff44', name: 'Uncommon' },
  RARE: { id: 2, color: '#4488ff', name: 'Rare' },
  EPIC: { id: 3, color: '#cc44ff', name: 'Epic' },
  LEGENDARY: { id: 4, color: '#ffcc00', name: 'Legendary' },
};

/** Screen identifiers. */
export const SCREEN_TITLE = 'title';
export const SCREEN_MULLIGAN = 'mulligan';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_DEFEAT = 'defeat';

/** Action flags for input. */
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_TURN = 4;
export const ACTION_MULLIGAN = 8;

/** UI colours. */
export const PALETTE = {
  backdrop: '#0d0f14',
  panel: '#1a1e2e',
  panelBorder: '#2a3048',
  text: '#eef1f5',
  muted: '#8b93a3',
  highlight: '#ffcc00',
  playerAccent: '#44aaff',
  opponentAccent: '#ff4466',
  manaBlue: '#4488ff',
  lifeRed: '#ff4444',
  cardBorder: '#3a4058',
  cardBg: '#1e2438',
  shadow: 'rgba(0,0,0,0.5)',
};

/** Font. */
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'elemental-clash.best';