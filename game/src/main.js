// Boot and the main loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between screens: title, mulligan, play, paused, victory, defeat.

import { BEST_KEY, STEP, SCREEN_TITLE, SCREEN_MULLIGAN, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_VICTORY, SCREEN_DEFEAT } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GAME_OVER } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_END_TURN, ACTION_MULLIGAN, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let uiButtons = [];

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_MULLIGAN;
    announce('Mulligan: choose cards to redraw, then confirm.');
  }

  function restartGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_MULLIGAN;
    announce('Mulligan: choose cards to redraw, then confirm.');
  }

  function goToMenu() {
    screen = SCREEN_TITLE;
    announce('Elemental Clash. Press Space or click to start.');
  }

  function handleCardClick(card, button) {
    if (!card) return;

    const state = world.state;

    if (screen === SCREEN_MULLIGAN && state.turn === 0 && state.mulligan) {
      // Toggle mulligan selection
      card.mulliganSelected = !card.mulliganSelected;
      return;
    }

    if (screen !== SCREEN_PLAY || state.turn !== 0 || state.targetMode) return;

    if (button === 'endturn') {
      // Handled by action
      return;
    }

    const hand = state.playerHand;
    const field = state.playerField;
    const handIndex = hand.findIndex(c => c.instanceId === card.instanceId);
    const fieldIndex = field.findIndex(c => c.instanceId === card.instanceId);

    if (handIndex >= 0) {
      // Card in hand - select or play
      if (state.selectedCard?.instanceId === card.instanceId) {
        // Already selected, try to play
        const cost = card.cost;
        if (state.player.mana >= cost && field.length < 7) {
          // Play by dragging to field area - handled in drag/drop
        }
      } else {
        state.selectedCard = card;
      }
    } else if (fieldIndex >= 0) {
      // Card on field - select for attack
      const attacker = field[fieldIndex];
      if (!attacker.summonedThisTurn || attacker.abilities.includes('haste')) {
        if (!attacker.frozen && attacker.attacksThisTurn < (attacker.abilities.includes('windfury') ? 2 : 1)) {
          state.attackingCard = attacker;
          // Targeting handled in world.step via input
        }
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const state = world.state;

    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_VICTORY || screen === SCREEN_DEFEAT) {
        if (screen === SCREEN_TITLE) startGame();
        else restartGame();
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Resumed.');
      } else if (screen === SCREEN_MULLIGAN && state.turn === 0) {
        // Confirm mulligan - handled in world.step
      }
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_END_TURN && screen === SCREEN_PLAY && state.turn === 0 && !state.targetMode) {
      // End turn handled in world.step
    } else if (actions & ACTION_MULLIGAN && screen === SCREEN_MULLIGAN && state.turn === 0) {
      // Confirm mulligan handled in world.step
    }
  }

  function handleDragDrop() {
    const drag = input.consumeDrag();
    if (!drag) return;

    const state = world.state;
    if (screen !== SCREEN_PLAY || state.turn !== 0 || state.targetMode) return;

    const hand = state.playerHand;
    const index = hand.findIndex(c => c.instanceId === drag.instanceId);
    if (index >= 0) {
      const card = hand[index];
      const fieldY = 470; // LAYOUT.playerFieldY
      if (drag.dropY < fieldY + 60 && drag.dropY > fieldY - 60) {
        // Try to play
        const cost = card.cost;
        if (state.player.mana >= cost && state.playerField.length < 7) {
          world.state = { ...state }; // trigger reactivity
          // Actually play via world step - we'll set a flag
          state.pendingPlay = index;
        }
      }
    }
  }

  function handleHover() {
    const state = world.state;
    const hover = input.hoverTarget;

    if (screen === SCREEN_PLAY && state.turn === 0) {
      // Check end turn button hover
      const btnW = 140;
      const btnX = FIELD.width - btnW - 20;
      const btnY = FIELD.height - 80;
      if (hover && hover.x >= btnX && hover.x <= btnX + btnW && hover.y >= btnY && hover.y <= btnY + 44) {
        input.hoverTarget = { x: hover.x, y: hover.y, type: 'endturn' };
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE || screen === SCREEN_MULLIGAN || screen === SCREEN_PLAY) {
      // Prepare input for world
      const actions = input.takeActions();
      const drag = input.consumeDrag();
      const hover = input.hoverTarget;

      // Create a synthetic input object for world.step
      const worldInput = {
        actions,
        drag,
        hover: hover?.type === 'endturn' ? null : hover,
      };

      // We need to merge actions back - world.step reads from input directly
      // Actually, let's pass actions through a different mechanism
      // For now, world.step uses its own input reading - we'll modify approach

      const events = world.step(STEP, 0, {});

      if (events & EVENT_GAME_OVER) {
        if (world.state.winner === 0) {
          screen = SCREEN_VICTORY;
          if (world.state.player.life > best) {
            best = world.state.player.life;
            saveBest(best);
          }
          announce(`Victory! Life remaining: ${world.state.player.life}`);
        } else {
          screen = SCREEN_DEFEAT;
          announce(`Defeat. Opponent life: ${world.state.opponent.life}`);
        }
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    handleActions();
    handleDragDrop();
    handleHover();

    if (screen === SCREEN_TITLE || screen === SCREEN_MULLIGAN || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_MULLIGAN || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    uiButtons = renderer.draw(world.state, screen, best);

    // Check button clicks from UI
    if (uiButtons.length > 0 && (input.takeActions() & ACTION_CONFIRM)) {
      // This is a bit hacky - in reality we'd track mouse position
      // For now, buttons are visual only
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Handle keyboard shortcuts for targeting cancel
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && world.state.targetMode) {
      world.state.targetMode = false;
      world.state.targetSource = null;
      world.state.attackingCard = null;
      world.state.hoveredCard = null;
    }
  });

  // Handle right-click cancel
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    if (world.state.targetMode) {
      world.state.targetMode = false;
      world.state.targetSource = null;
      world.state.attackingCard = null;
      world.state.hoveredCard = null;
    }
  });

  announce('Elemental Clash. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();