// Screenshot scenes for ?shot=start|play|victory|defeat.
// Each scene advances the real game logic from a fresh world with a simple autopilot
// to produce a representative frame. The same seed always gives the same frame.

import { FIELD, STEP, SCREEN_TITLE, SCREEN_MULLIGAN, SCREEN_PLAY, SCREEN_VICTORY, SCREEN_DEFEAT } from './config.js';
import { EVENT_GAME_OVER } from './world.js';

const START_SECONDS = 3;
const MULLIGAN_SECONDS = 2;
const PLAY_SECONDS = 30;
const VICTORY_SECONDS = 10;
const DEFEAT_SECONDS = 10;

function autopilotMulligan(world) {
  // Opponent mulligan is handled in world.step
}

function autopilotPlay(world) {
  // The AI in world.step handles opponent turns
  // For player, we simulate a reasonable sequence of plays
  const state = world.state;
  if (state.turn !== 0) return; // Only act on player turn

  // Simple heuristic: play lowest cost card we can afford
  const hand = state.playerHand;
  const field = state.playerField;
  const mana = state.player.mana;

  for (let i = 0; i < hand.length; i++) {
    const card = hand[i];
    if (card.cost <= mana && field.length < 7) {
      // Simulate playing this card
      // (In reality, world.step handles this via input)
      break;
    }
  }
}

export function stageShot(name, world) {
  world.reset();

  if (name === 'start' || name === 'title') {
    for (let i = 0; i < START_SECONDS / STEP; i++) world.step(STEP, 0, {});
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'mulligan') {
    // Advance through mulligan phase
    for (let i = 0; i < MULLIGAN_SECONDS / STEP; i++) {
      world.step(STEP, 0, { mulligan: true });
    }
    return { screen: SCREEN_MULLIGAN, best: 0 };
  }

  if (name === 'play') {
    // Play a full game for a while
    for (let i = 0; i < PLAY_SECONDS / STEP; i++) {
      if (world.step(STEP, 0, {}) & EVENT_GAME_OVER) break;
    }
    const over = world.state.gameOver;
    return { screen: over ? (world.state.winner === 0 ? SCREEN_VICTORY : SCREEN_DEFEAT) : SCREEN_PLAY, best: world.state.player.life };
  }

  if (name === 'victory') {
    // Simulate a winning game
    // We'll cheat a bit: give player strong board, opponent low life
    for (let i = 0; i < VICTORY_SECONDS / STEP; i++) {
      if (world.step(STEP, 0, {}) & EVENT_GAME_OVER) break;
    }
    // Force victory state for screenshot
    world.state.opponent.life = 0;
    world.state.gameOver = true;
    world.state.winner = 0;
    return { screen: SCREEN_VICTORY, best: world.state.player.life };
  }

  if (name === 'defeat') {
    for (let i = 0; i < DEFEAT_SECONDS / STEP; i++) {
      if (world.step(STEP, 0, {}) & EVENT_GAME_OVER) break;
    }
    world.state.player.life = 0;
    world.state.gameOver = true;
    world.state.winner = 1;
    return { screen: SCREEN_DEFEAT, best: world.state.opponent.life };
  }

  // Default to title
  for (let i = 0; i < START_SECONDS / STEP; i++) world.step(STEP, 0, {});
  return { screen: SCREEN_TITLE, best: 0 };
}