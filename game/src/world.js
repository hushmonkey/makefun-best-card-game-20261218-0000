// Game state and logic for Elemental Clash.
// Handles turns, mana, cards, combat, effects, and win conditions.

import { FIELD, CARD, LAYOUT, START_LIFE, START_MANA, MAX_MANA, MANA_PER_TURN, HAND_SIZE, MAX_HAND, DECK_SIZE, STEP, ELEMENTS, CARD_TYPE, RARITY, SCREEN_TITLE, SCREEN_MULLIGAN, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_VICTORY, SCREEN_DEFEAT } from './config.js';
import { getCard, createCardInstance, isCreature, isSpell, isArtifact, getAdvantage, getElementColor, getElementGlow, getElementIcon, getRarityColor } from './cards.js';

export const EVENT_DAMAGE = 1;
export const EVENT_HEAL = 2;
export const EVENT_DRAW = 4;
export const EVENT_PLAY = 8;
export const EVENT_ATTACK = 16;
export const EVENT_DEATH = 32;
export const EVENT_TURN_START = 64;
export const EVENT_TURN_END = 128;
export const EVENT_GAME_OVER = 256;

const MAX_FIELD_CREATURES = 7;
const TURN_TIME_LIMIT = 90; // seconds

function shuffle(array, random) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function createDeck(random) {
  // Build a balanced deck with creatures and spells from all elements
  const creatureIds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
  const spellIds = [24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39];
  const artifactIds = [40, 41, 42];

  const deck = [];
  // 20 creatures (5 per element)
  for (const id of creatureIds) {
    const count = getCard(id).rarity <= 1 ? 2 : 1;
    for (let i = 0; i < count && deck.length < DECK_SIZE - 10; i++) deck.push(id);
  }
  // 8 spells
  for (const id of spellIds) {
    const count = getCard(id).rarity <= 1 ? 2 : 1;
    for (let i = 0; i < count && deck.length < DECK_SIZE - 2; i++) deck.push(id);
  }
  // 2 artifacts
  for (const id of artifactIds) {
    if (deck.length < DECK_SIZE) deck.push(id);
  }
  while (deck.length < DECK_SIZE) deck.push(creatureIds[Math.floor(random() * creatureIds.length)]);
  return shuffle(deck, random);
}

function createHero(element = -1) {
  return {
    life: START_LIFE,
    maxLife: START_LIFE,
    mana: START_MANA,
    maxMana: START_MANA,
    armor: 0,
    element,
    spellpower: { 0: 0, 1: 0, 2: 0, 3: 0 },
    spellDiscount: { 0: 0, 1: 0, 2: 0, 3: 0 },
    creatureDiscount: { 0: 0, 1: 0, 2: 0, 3: 0 },
    artifacts: [],
    frozen: false,
    silenced: false,
  };
}

export function createWorld(random) {
  const player = createHero();
  const opponent = createHero();

  const playerDeck = createDeck(random);
  const opponentDeck = createDeck(random);

  const playerHand = [];
  const opponentHand = [];
  const playerField = [];
  const opponentField = [];
  const playerDiscard = [];
  const opponentDiscard = [];
  const playerSecrets = [];
  const opponentSecrets = [];

  const state = {
    player,
    opponent,
    playerDeck,
    opponentDeck,
    playerHand,
    opponentHand,
    playerField,
    opponentField,
    playerDiscard,
    opponentDiscard,
    playerSecrets,
    opponentSecrets,
    turn: 0, // 0 = player, 1 = opponent
    turnNumber: 1,
    turnTime: TURN_TIME_LIMIT,
    phase: 'draw', // draw, main, combat, end
    mulligan: true,
    mulliganDone: { 0: false, 1: false },
    gameOver: false,
    winner: null,
    log: [],
    selectedCard: null,
    attackingCard: null,
    targetMode: false,
    targetType: null, // 'creature', 'hero', 'any'
    targetSource: null,
    hoveredCard: null,
    draggedCard: null,
  };

  function addLog(message) {
    state.log.unshift(message);
    if (state.log.length > 50) state.log.pop();
  }

  function drawCards(heroHand, heroDeck, heroDiscard, count, owner) {
    let drawn = 0;
    for (let i = 0; i < count; i++) {
      if (heroHand.length >= MAX_HAND) break;
      if (heroDeck.length === 0) {
        if (heroDiscard.length === 0) break;
        shuffle(heroDiscard, random);
        heroDeck.push(...heroDiscard);
        heroDiscard.length = 0;
        addLog(`${owner === 0 ? 'You' : 'Opponent'} reshuffled discard into deck.`);
      }
      if (heroDeck.length > 0) {
        const cardId = heroDeck.pop();
        const instance = createCardInstance(cardId, owner);
        instance.summonedThisTurn = true; // Can't play immediately on mulligan/draw phase
        heroHand.push(instance);
        drawn++;
      }
    }
    return drawn;
  }

  function reset() {
    player.life = START_LIFE;
    player.maxLife = START_LIFE;
    player.mana = START_MANA;
    player.maxMana = START_MANA;
    player.armor = 0;
    player.spellpower = { 0: 0, 1: 0, 2: 0, 3: 0 };
    player.spellDiscount = { 0: 0, 1: 0, 2: 0, 3: 0 };
    player.creatureDiscount = { 0: 0, 1: 0, 2: 0, 3: 0 };
    player.artifacts = [];
    player.frozen = false;
    player.silenced = false;

    opponent.life = START_LIFE;
    opponent.maxLife = START_LIFE;
    opponent.mana = START_MANA;
    opponent.maxMana = START_MANA;
    opponent.armor = 0;
    opponent.spellpower = { 0: 0, 1: 0, 2: 0, 3: 0 };
    opponent.spellDiscount = { 0: 0, 1: 0, 2: 0, 3: 0 };
    opponent.creatureDiscount = { 0: 0, 1: 0, 2: 0, 3: 0 };
    opponent.artifacts = [];
    opponent.frozen = false;
    opponent.silenced = false;

    playerDeck.length = 0;
    opponentDeck.length = 0;
    playerHand.length = 0;
    opponentHand.length = 0;
    playerField.length = 0;
    opponentField.length = 0;
    playerDiscard.length = 0;
    opponentDiscard.length = 0;
    playerSecrets.length = 0;
    opponentSecrets.length = 0;

    const pDeck = createDeck(random);
    const oDeck = createDeck(random);
    playerDeck.push(...pDeck);
    opponentDeck.push(...oDeck);

    drawCards(playerHand, playerDeck, playerDiscard, HAND_SIZE, 0);
    drawCards(opponentHand, opponentDeck, opponentDiscard, HAND_SIZE, 1);

    state.turn = 0;
    state.turnNumber = 1;
    state.turnTime = TURN_TIME_LIMIT;
    state.phase = 'draw';
    state.mulligan = true;
    state.mulliganDone = { 0: false, 1: false };
    state.gameOver = false;
    state.winner = null;
    state.log = [];
    state.selectedCard = null;
    state.attackingCard = null;
    state.targetMode = false;
    state.targetType = null;
    state.targetSource = null;
    state.hoveredCard = null;
    state.draggedCard = null;

    addLog('Welcome to Elemental Clash! Choose cards to mulligan, then confirm.');
  }

  function getCurrentHero() { return state.turn === 0 ? player : opponent; }
  function getOpponentHero() { return state.turn === 0 ? opponent : player; }
  function getCurrentHand() { return state.turn === 0 ? playerHand : opponentHand; }
  function getOpponentHand() { return state.turn === 0 ? opponentHand : playerHand; }
  function getCurrentField() { return state.turn === 0 ? playerField : opponentField; }
  function getOpponentField() { return state.turn === 0 ? opponentField : playerField; }
  function getCurrentDiscard() { return state.turn === 0 ? playerDiscard : opponentDiscard; }
  function getOpponentDiscard() { return state.turn === 0 ? opponentDiscard : playerDiscard; }
  function getCurrentDeck() { return state.turn === 0 ? playerDeck : opponentDeck; }

  function getCardCost(card) {
    const hero = getCurrentHero();
    let cost = card.cost;
    if (isSpell(card)) {
      cost -= hero.spellDiscount[card.element] || 0;
    } else if (isCreature(card)) {
      cost -= hero.creatureDiscount[card.element] || 0;
    }
    return Math.max(0, cost);
  }

  function canPlayCard(card) {
    if (state.mulligan || state.phase === 'draw') return false;
    const cost = getCardCost(card);
    return getCurrentHero().mana >= cost && getCurrentField().length < MAX_FIELD_CREATURES;
  }

  function playCardFromHand(handIndex) {
    const hand = getCurrentHand();
    if (handIndex < 0 || handIndex >= hand.length) return false;
    const card = hand[handIndex];
    if (!canPlayCard(card)) return false;

    const cost = getCardCost(card);
    getCurrentHero().mana -= cost;

    if (isCreature(card)) {
      if (getCurrentField().length >= MAX_FIELD_CREATURES) return false;
      card.summonedThisTurn = true;
      getCurrentField().push(card);
      hand.splice(handIndex, 1);
      triggerBattlecry(card);
      addLog(`Played ${card.name} (${cost} mana).`);
      return true;
    } else if (isSpell(card)) {
      hand.splice(handIndex, 1);
      castSpell(card);
      addLog(`Cast ${card.name} (${cost} mana).`);
      return true;
    } else if (isArtifact(card)) {
      hand.splice(handIndex, 1);
      equipArtifact(card);
      addLog(`Equipped ${card.name} (${cost} mana).`);
      return true;
    }
    return false;
  }

  function triggerBattlecry(card) {
    // Handle battlecry effects
    if (card.abilities.includes('battlecry_draw')) {
      drawCards(getCurrentHand(), getCurrentDeck(), getCurrentDiscard(), 1, state.turn);
    } else if (card.abilities.includes('battlecry_target_damage')) {
      state.targetMode = true;
      state.targetType = 'creature';
      state.targetSource = { type: 'battlecry', card, damage: 3, element: card.element };
    } else if (card.abilities.includes('battlecry_freeze')) {
      state.targetMode = true;
      state.targetType = 'creature';
      state.targetSource = { type: 'battlecry', card, effect: 'freeze', duration: 1 };
    } else if (card.abilities.includes('battlecry_bounce')) {
      state.targetMode = true;
      state.targetType = 'creature';
      state.targetSource = { type: 'battlecry', card, effect: 'bounce' };
    } else if (card.abilities.includes('battlecry_face_damage')) {
      dealDamageToHero(getOpponentHero(), 4, card.element);
    } else if (card.abilities.includes('battlecry_scale_damaged')) {
      const field = getCurrentField();
      let bonus = 0;
      for (const c of field) if (c.damage > 0) bonus += 2;
      if (bonus > 0) {
        card.currentAttack += bonus;
        card.currentHealth += bonus;
      }
    } else if (card.abilities.includes('battlecry_shuffle_spells')) {
      for (let i = 0; i < 3; i++) {
        getCurrentDeck().push(37); // Lightning Bolt
      }
      shuffle(getCurrentDeck(), random);
    }
  }

  function castSpell(card) {
    const source = { type: 'spell', card };
    const power = (getCurrentHero().spellpower[card.element] || 0);

    if (card.abilities.includes('target_damage_4')) {
      state.targetMode = true;
      state.targetType = 'any';
      state.targetSource = { ...source, damage: 4 + power };
    } else if (card.abilities.includes('aoe_damage_3')) {
      dealAoeDamage(getOpponentField(), 3 + power, card.element);
    } else if (card.abilities.includes('target_damage_6_spill')) {
      state.targetMode = true;
      state.targetType = 'creature';
      state.targetSource = { ...source, damage: 6 + power, spill: 3 };
    } else if (card.abilities.includes('face_8_aoe_4')) {
      dealDamageToHero(getOpponentHero(), 8 + power, card.element);
      dealAoeDamage(getOpponentField(), 4 + power, card.element);
    } else if (card.abilities.includes('target_damage_2_freeze')) {
      state.targetMode = true;
      state.targetType = 'any';
      state.targetSource = { ...source, damage: 2 + power, freeze: 1 };
    } else if (card.abilities.includes('target_heal_6')) {
      state.targetMode = true;
      state.targetType = 'any';
      state.targetSource = { ...source, heal: 6 };
    } else if (card.abilities.includes('bounce_draw')) {
      state.targetMode = true;
      state.targetType = 'creature';
      state.targetSource = { ...source, effect: 'bounce_draw' };
    } else if (card.abilities.includes('mass_bounce_cost')) {
      massBounce(getOpponentField(), getOpponentHand(), getOpponentDeck());
    } else if (card.abilities.includes('buff_health_taunt')) {
      state.targetMode = true;
      state.targetType = 'creature';
      state.targetSource = { ...source, effect: 'buff_health_taunt', health: 4 };
    } else if (card.abilities.includes('silence_freeze')) {
      state.targetMode = true;
      state.targetType = 'creature';
      state.targetSource = { ...source, effect: 'silence_freeze' };
    } else if (card.abilities.includes('aoe_5_buff_allies')) {
      dealAoeDamage(getOpponentField(), 5 + power, card.element);
      buffField(getCurrentField(), 1, 1);
    } else if (card.abilities.includes('buff_3_taunt_heal')) {
      state.targetMode = true;
      state.targetType = 'creature';
      state.targetSource = { ...source, effect: 'buff_3_taunt_heal' };
    } else if (card.abilities.includes('damage_1_bounce')) {
      state.targetMode = true;
      state.targetType = 'any';
      state.targetSource = { ...source, damage: 1 + power, bounce: true };
    } else if (card.abilities.includes('target_damage_3')) {
      state.targetMode = true;
      state.targetType = 'any';
      state.targetSource = { ...source, damage: 3 + power };
    } else if (card.abilities.includes('aoe_2_silence')) {
      dealAoeDamage(getOpponentField(), 2 + power, card.element);
      silenceField(getOpponentField());
    } else if (card.abilities.includes('aoe_4_bounce')) {
      dealAoeDamage(getOpponentField(), 4 + power, card.element);
      massBounce(getOpponentField(), getOpponentHand(), getOpponentDeck());
    }
  }

  function equipArtifact(card) {
    const hero = getCurrentHero();
    hero.artifacts.push(card);
    if (card.abilities.includes('global_spell_discount')) {
      for (let e = 0; e < 4; e++) hero.spellDiscount[e] += 1;
    } else if (card.abilities.includes('start_mana')) {
      hero.maxMana += 1;
      hero.mana += 1;
    } else if (card.abilities.includes('armor_aura_health')) {
      hero.armor += 2;
      buffField(getCurrentField(), 0, 1);
    }
  }

  function dealDamageToHero(hero, amount, element = -1) {
    if (hero.armor > 0) {
      const absorbed = Math.min(hero.armor, amount);
      hero.armor -= absorbed;
      amount -= absorbed;
      if (amount <= 0) return;
    }
    hero.life -= amount;
    if (hero.life <= 0) {
      hero.life = 0;
      state.gameOver = true;
      state.winner = hero === player ? 1 : 0;
    }
  }

  function healHero(hero, amount) {
    hero.life = Math.min(hero.maxLife, hero.life + amount);
  }

  function dealAoeDamage(field, amount, element) {
    for (const card of field) {
      if (!card.silenced || true) { // Silence doesn't prevent damage
        const mult = getAdvantage(element, card.element);
        const finalDmg = Math.ceil(amount * mult);
        dealDamageToCreature(card, finalDmg, element);
      }
    }
  }

  function dealDamageToCreature(card, amount, element = -1) {
    const mult = getAdvantage(element, card.element);
    const finalDmg = Math.ceil(amount * mult);
    card.damage += finalDmg;
    card.currentHealth = Math.max(0, card.currentHealth - finalDmg);
    if (card.abilities.includes('damage_reduction') && !card.silenced) {
      card.damage = Math.max(0, card.damage - 1);
      card.currentHealth = Math.min(card.currentHealth + 1, card.health);
    }
    if (card.currentHealth <= 0) {
      killCreature(card);
    }
  }

  function healCreature(card, amount) {
    card.currentHealth = Math.min(card.health, card.currentHealth + amount);
    card.damage = Math.max(0, card.damage - amount);
  }

  function killCreature(card) {
    const field = card.owner === 0 ? playerField : opponentField;
    const index = field.indexOf(card);
    if (index >= 0) {
      field.splice(index, 1);
      const discard = card.owner === 0 ? playerDiscard : opponentDiscard;
      discard.push(card);
      // Deathrattle
      if (card.abilities.includes('deathrattle_aoe') && !card.silenced) {
        dealAoeDamage(card.owner === 0 ? opponentField : playerField, 2, card.element);
      }
      if (card.abilities.includes('reborn') && !card.silenced) {
        const newCard = createCardInstance(card.id, card.owner);
        newCard.currentAttack = Math.min(newCard.attack + 1, newCard.attack + 1);
        newCard.currentHealth = Math.min(newCard.health + 1, newCard.health + 1);
        newCard.attack += 1;
        newCard.health += 1;
        const hand = card.owner === 0 ? playerHand : opponentHand;
        if (hand.length < MAX_HAND) hand.push(newCard);
      }
    }
  }

  function buffField(field, atk, hp) {
    for (const card of field) {
      card.currentAttack += atk;
      card.currentHealth += hp;
      card.attack += atk;
      card.health += hp;
    }
  }

  function silenceField(field) {
    for (const card of field) card.silenced = true;
  }

  function massBounce(field, hand, deck) {
    const bounced = [...field];
    field.length = 0;
    for (const card of bounced) {
      card.summonedThisTurn = true;
      if (hand.length < MAX_HAND) {
        hand.push(card);
      } else {
        deck.unshift(card.id); // Shuffle back into deck if hand full
      }
      card.cost = Math.min(10, card.cost + 2); // Increase cost
    }
    shuffle(deck, random);
  }

  function startAttack(attackerIndex) {
    const field = getCurrentField();
    if (attackerIndex < 0 || attackerIndex >= field.length) return false;
    const attacker = field[attackerIndex];
    if (attacker.summonedThisTurn && !attacker.abilities.includes('haste') && !attacker.abilities.includes('charge')) return false;
    if (attacker.frozen) return false;
    if (attacker.attacksThisTurn >= (attacker.abilities.includes('windfury') ? 2 : 1)) return false;

    // Check for taunt
    const oppField = getOpponentField();
    const taunters = oppField.filter(c => c.abilities.includes('taunt') && !c.silenced);
    if (taunters.length > 0) {
      state.targetMode = true;
      state.targetType = 'creature';
      state.targetSource = { type: 'attack', attacker, allowedTargets: taunters };
    } else {
      state.targetMode = true;
      state.targetType = 'any';
      state.targetSource = { type: 'attack', attacker };
    }
    state.attackingCard = attacker;
    return true;
  }

  function resolveAttack(target) {
    const source = state.targetSource;
    if (!source || !state.attackingCard) return false;

    const attacker = state.attackingCard;
    if (source.type === 'attack') {
      if (isCreature(target)) {
        // Creature vs creature combat
        const mult = getAdvantage(attacker.element, target.element);
        const dmgToTarget = Math.ceil(attacker.currentAttack * mult);
        const dmgToAttacker = target.currentAttack;

        dealDamageToCreature(target, dmgToTarget, attacker.element);
        if (!target.abilities.includes('poisonous') || target.silenced) {
          dealDamageToCreature(attacker, dmgToAttacker, target.element);
        } else {
          killCreature(attacker);
        }

        attacker.attacksThisTurn++;
        if (attacker.abilities.includes('ping_on_attack') && !attacker.silenced) {
          dealDamageToHero(getOpponentHero(), 1, attacker.element);
        }
        if (target.abilities.includes('poisonous') && !target.silenced) {
          killCreature(attacker);
        }
      } else {
        // Attack hero
        dealDamageToHero(getOpponentHero(), attacker.currentAttack, attacker.element);
        attacker.attacksThisTurn++;
        if (attacker.abilities.includes('ping_on_attack') && !attacker.silenced) {
          dealDamageToHero(getOpponentHero(), 1, attacker.element);
        }
      }
    } else if (source.type === 'battlecry') {
      if (source.damage) {
        dealDamageToCreature(target, source.damage, source.element);
      }
      if (source.effect === 'freeze') {
        target.frozen = true;
        target.freezeTurns = source.duration;
      }
      if (source.effect === 'bounce') {
        bounceCreature(target);
      }
    } else if (source.type === 'spell') {
      if (source.damage) {
        const isHero = target === getCurrentHero() || target === getOpponentHero();
        if (isHero) {
          if (source.heal) healHero(target, source.heal);
          else dealDamageToHero(target, source.damage, source.element);
        } else {
          dealDamageToCreature(target, source.damage, source.element);
        }
        if (source.freeze) {
          target.frozen = true;
          target.freezeTurns = source.freeze;
        }
        if (source.spill && target.currentHealth <= 0) {
          dealDamageToHero(getOpponentHero(), source.spill, source.element);
        }
        if (source.bounce) bounceCreature(target);
      }
      if (source.heal && target !== getCurrentHero() && target !== getOpponentHero()) {
        healCreature(target, source.heal);
      }
      if (source.effect === 'buff_health_taunt') {
        target.currentHealth += source.health;
        target.health += source.health;
        if (!target.abilities.includes('taunt')) target.abilities.push('taunt');
      }
      if (source.effect === 'silence_freeze') {
        target.silenced = true;
        target.frozen = true;
        target.freezeTurns = 1;
      }
      if (source.effect === 'buff_3_taunt_heal') {
        target.currentAttack += 3;
        target.currentHealth += 3;
        target.attack += 3;
        target.health += 3;
        if (!target.abilities.includes('taunt')) target.abilities.push('taunt');
        else healHero(getCurrentHero(), 3);
      }
      if (source.effect === 'bounce_draw') {
        bounceCreature(target);
        drawCards(getCurrentHand(), getCurrentDeck(), getCurrentDiscard(), 1, state.turn);
      }
    }
    state.targetMode = false;
    state.targetSource = null;
    state.attackingCard = null;
    return true;
  }

  function bounceCreature(card) {
    const field = card.owner === 0 ? playerField : opponentField;
    const index = field.indexOf(card);
    if (index >= 0) {
      field.splice(index, 1);
      const hand = card.owner === 0 ? playerHand : opponentHand;
      card.summonedThisTurn = true;
      card.frozen = false;
      card.silenced = false;
      if (hand.length < MAX_HAND) hand.push(card);
    }
  }

  function endTurn() {
    const hero = getCurrentHero();
    // End of turn effects
    for (const card of getCurrentField()) {
      if (card.abilities.includes('heal_hero') && !card.silenced) {
        healHero(hero, 2);
      }
      if (card.abilities.includes('heal_all') && !card.silenced) {
        healHero(hero, 3);
        for (const c of getCurrentField()) healCreature(c, 3);
      }
      if (card.abilities.includes('spawn_droplet') && !card.silenced && getCurrentField().length < MAX_FIELD_CREATURES) {
        const droplet = createCardInstance(6, state.turn);
        getCurrentField().push(droplet);
      }
      // Decrement freeze
      if (card.frozen) {
        card.freezeTurns = (card.freezeTurns || 1) - 1;
        if (card.freezeTurns <= 0) card.frozen = false;
      }
    }

    // Switch turn
    state.turn = 1 - state.turn;
    state.turnNumber = state.turn === 0 ? state.turnNumber + 1 : state.turnNumber;
    state.turnTime = TURN_TIME_LIMIT;
    state.phase = 'draw';

    const newHero = getCurrentHero();
    newHero.maxMana = Math.min(MAX_MANA, newHero.maxMana + MANA_PER_TURN);
    newHero.mana = newHero.maxMana;
    newHero.armor = 0; // Armor doesn't persist

    // Reset attack counts
    for (const card of getCurrentField()) {
      card.summonedThisTurn = false;
      card.attacksThisTurn = 0;
    }

    // Draw card
    drawCards(getCurrentHand(), getCurrentDeck(), getCurrentDiscard(), 1, state.turn);

    addLog(`${state.turn === 0 ? 'Your' : "Opponent's"} turn. Mana: ${newHero.mana}/${newHero.maxMana}.`);
  }

  function confirmMulligan() {
    state.mulliganDone[state.turn] = true;
    if (state.mulliganDone[0] && state.mulliganDone[1]) {
      state.mulligan = false;
      state.turn = 0;
      state.phase = 'draw';
      addLog('Mulligan complete. Your turn begins.');
    } else {
      // Switch to other player for mulligan
      state.turn = 1 - state.turn;
    }
  }

  function mulliganReplace(handIndices) {
    const hand = getCurrentHand();
    const deck = getCurrentDeck();
    const discard = getCurrentDiscard();

    // Put selected cards back into deck
    const toReturn = handIndices.map(i => hand[i]).filter(Boolean).sort((a, b) => hand.indexOf(b) - hand.indexOf(a));
    for (const card of toReturn) {
      const idx = hand.indexOf(card);
      if (idx >= 0) {
        hand.splice(idx, 1);
        deck.push(card.id);
      }
    }
    shuffle(deck, random);
    drawCards(hand, deck, discard, toReturn.length, state.turn);
  }

  function step(dt, inputActions, inputDrag, inputHover) {
    if (state.gameOver) return EVENT_GAME_OVER;

    let events = 0;

    // Handle input actions
    if (inputActions & ACTION_PAUSE && (state.turn === 0)) {
      // Pause handled in main loop
    }
    if (inputActions & ACTION_END_TURN && state.turn === 0 && !state.mulligan && !state.targetMode) {
      endTurn();
      events |= EVENT_TURN_END;
    }
    if (inputActions & ACTION_MULLIGAN && state.mulligan && state.turn === 0) {
      confirmMulligan();
    }

    // Handle drag/drop for playing cards
    if (inputDrag && state.turn === 0 && !state.mulligan && !state.targetMode) {
      const card = inputDrag;
      if (card.dropped && card.owner === 0) {
        const hand = playerHand;
        const index = hand.findIndex(c => c.instanceId === card.instanceId);
        if (index >= 0) {
          const playedCard = hand[index];
          const fieldY = LAYOUT.playerFieldY;
          if (card.dropY < fieldY + 50 && card.dropY > fieldY - 50 && canPlayCard(playedCard)) {
            playCardFromHand(index);
            events |= EVENT_PLAY;
          }
        }
      }
    }

    // Handle hover for targeting
    if (state.targetMode && inputHover) {
      state.hoveredCard = inputHover;
    }

    // Handle click/tap for targeting
    if (state.targetMode && (inputActions & ACTION_CONFIRM) && state.hoveredCard) {
      const target = state.hoveredCard;
      const valid = validateTarget(target);
      if (valid) {
        resolveAttack(target);
        events |= EVENT_DAMAGE;
      }
    }

    // Opponent AI turn
    if (state.turn === 1 && !state.mulligan && !state.gameOver) {
      runOpponentAI();
    }

    // Mulligan AI for opponent
    if (state.mulligan && state.turn === 1 && !state.mulliganDone[1]) {
      const hand = opponentHand;
      const toReplace = [];
      for (let i = 0; i < hand.length; i++) {
        if (hand[i].cost > 3 && random() < 0.7) toReplace.push(i);
      }
      if (toReplace.length > 0) mulliganReplace(toReplace);
      confirmMulligan();
    }

    // Turn timer
    if (state.turn === 0) {
      state.turnTime -= dt;
      if (state.turnTime <= 0) {
        endTurn();
        events |= EVENT_TURN_END;
      }
    }

    return events;
  }

  function validateTarget(target) {
    if (!state.targetSource) return false;
    const source = state.targetSource;
    if (source.type === 'attack') {
      if (source.allowedTargets) return source.allowedTargets.includes(target);
      return source.targetType === 'any' || (source.targetType === 'creature' && isCreature(target));
    }
    return source.targetType === 'any' || (source.targetType === 'creature' && isCreature(target));
  }

  function runOpponentAI() {
    const hero = opponent;
    const hand = opponentHand;
    const field = opponentField;
    const playerField = playerField;

    // Play cards from hand
    const playable = hand.filter((c, i) => canPlayCardOpponent(c, i)).sort((a, b) => b.cost - a.cost);
    for (const card of playable) {
      const index = hand.indexOf(card);
      if (index >= 0 && canPlayCardOpponent(card, index)) {
        playCardFromHandOpponent(index);
      }
    }

    // Attack with creatures
    for (let i = 0; i < field.length; i++) {
      const attacker = field[i];
      if (attacker.summonedThisTurn && !attacker.abilities.includes('haste')) continue;
      if (attacker.frozen) continue;
      if (attacker.attacksThisTurn >= (attacker.abilities.includes('windfury') ? 2 : 1)) continue;

      // Find target
      const taunters = playerField.filter(c => c.abilities.includes('taunt') && !c.silenced);
      let target = null;
      if (taunters.length > 0) {
        // Attack weakest taunter
        target = taunters.reduce((a, b) => a.currentHealth < b.currentHealth ? a : b);
      } else if (playerField.length > 0) {
        // Attack weakest creature
        target = playerField.reduce((a, b) => a.currentHealth < b.currentHealth ? a : b);
      } else {
        // Attack hero
        target = player;
      }

      if (target) {
        simulateAttack(attacker, target);
      }
    }

    endTurn();
  }

  function canPlayCardOpponent(card, handIndex) {
    const cost = getCardCostOpponent(card);
    return opponent.mana >= cost && opponentField.length < MAX_FIELD_CREATURES;
  }

  function getCardCostOpponent(card) {
    let cost = card.cost;
    if (isSpell(card)) cost -= opponent.spellDiscount[card.element] || 0;
    else if (isCreature(card)) cost -= opponent.creatureDiscount[card.element] || 0;
    return Math.max(0, cost);
  }

  function playCardFromHandOpponent(handIndex) {
    const hand = opponentHand;
    if (handIndex < 0 || handIndex >= hand.length) return false;
    const card = hand[handIndex];
    if (!canPlayCardOpponent(card, handIndex)) return false;

    const cost = getCardCostOpponent(card);
    opponent.mana -= cost;

    if (isCreature(card)) {
      if (opponentField.length >= MAX_FIELD_CREATURES) return false;
      card.summonedThisTurn = true;
      opponentField.push(card);
      hand.splice(handIndex, 1);
      triggerBattlecryOpponent(card);
      return true;
    } else if (isSpell(card)) {
      hand.splice(handIndex, 1);
      castSpellOpponent(card);
      return true;
    } else if (isArtifact(card)) {
      hand.splice(handIndex, 1);
      equipArtifactOpponent(card);
      return true;
    }
    return false;
  }

  function triggerBattlecryOpponent(card) {
    if (card.abilities.includes('battlecry_draw')) {
      drawCards(opponentHand, opponentDeck, opponentDiscard, 1, 1);
    } else if (card.abilities.includes('battlecry_target_damage')) {
      // Target weakest player creature
      if (playerField.length > 0) {
        const target = playerField.reduce((a, b) => a.currentHealth < b.currentHealth ? a : b);
        dealDamageToCreature(target, 3, card.element);
      }
    } else if (card.abilities.includes('battlecry_freeze')) {
      if (playerField.length > 0) {
        const target = playerField.reduce((a, b) => a.currentAttack > b.currentAttack ? a : b);
        target.frozen = true;
        target.freezeTurns = 1;
      }
    } else if (card.abilities.includes('battlecry_bounce')) {
      if (playerField.length > 0) {
        const target = playerField.reduce((a, b) => a.currentAttack > b.currentAttack ? a : b);
        bounceCreature(target);
      }
    } else if (card.abilities.includes('battlecry_face_damage')) {
      dealDamageToHero(player, 4, card.element);
    } else if (card.abilities.includes('battlecry_scale_damaged')) {
      let bonus = 0;
      for (const c of opponentField) if (c.damage > 0) bonus += 2;
      if (bonus > 0) {
        card.currentAttack += bonus;
        card.currentHealth += bonus;
      }
    } else if (card.abilities.includes('battlecry_shuffle_spells')) {
      for (let i = 0; i < 3; i++) opponentDeck.push(37);
      shuffle(opponentDeck, random);
    }
  }

  function castSpellOpponent(card) {
    const power = opponent.spellpower[card.element] || 0;

    if (card.abilities.includes('target_damage_4')) {
      // Target: weakest creature or hero
      if (playerField.length > 0) {
        const target = playerField.reduce((a, b) => a.currentHealth < b.currentHealth ? a : b);
        dealDamageToCreature(target, 4 + power, card.element);
      } else {
        dealDamageToHero(player, 4 + power, card.element);
      }
    } else if (card.abilities.includes('aoe_damage_3')) {
      dealAoeDamage(playerField, 3 + power, card.element);
    } else if (card.abilities.includes('target_damage_6_spill')) {
      if (playerField.length > 0) {
        const target = playerField.reduce((a, b) => a.currentHealth < b.currentHealth ? a : b);
        dealDamageToCreature(target, 6 + power, card.element);
        if (target.currentHealth <= 0) dealDamageToHero(player, 3, card.element);
      }
    } else if (card.abilities.includes('face_8_aoe_4')) {
      dealDamageToHero(player, 8 + power, card.element);
      dealAoeDamage(playerField, 4 + power, card.element);
    } else if (card.abilities.includes('target_damage_2_freeze')) {
      if (playerField.length > 0) {
        const target = playerField.reduce((a, b) => a.currentAttack > b.currentAttack ? a : b);
        dealDamageToCreature(target, 2 + power, card.element);
        target.frozen = true;
        target.freezeTurns = 1;
      } else {
        dealDamageToHero(player, 2 + power, card.element);
      }
    } else if (card.abilities.includes('target_heal_6')) {
      if (opponent.life < opponent.maxLife - 3) healHero(opponent, 6);
      else if (opponentField.length > 0) {
        const target = opponentField.reduce((a, b) => a.damage > b.damage ? a : b);
        healCreature(target, 6);
      }
    } else if (card.abilities.includes('bounce_draw')) {
      if (playerField.length > 0) {
        const target = playerField.reduce((a, b) => a.currentAttack > b.currentAttack ? a : b);
        bounceCreature(target);
        drawCards(opponentHand, opponentDeck, opponentDiscard, 1, 1);
      }
    } else if (card.abilities.includes('mass_bounce_cost')) {
      massBounce(playerField, playerHand, playerDeck);
    } else if (card.abilities.includes('buff_health_taunt')) {
      if (opponentField.length > 0) {
        const target = opponentField.reduce((a, b) => a.currentHealth < b.currentHealth ? a : b);
        target.currentHealth += 4;
        target.health += 4;
        if (!target.abilities.includes('taunt')) target.abilities.push('taunt');
      }
    } else if (card.abilities.includes('silence_freeze')) {
      if (playerField.length > 0) {
        const target = playerField.reduce((a, b) => a.currentAttack > b.currentAttack ? a : b);
        target.silenced = true;
        target.frozen = true;
        target.freezeTurns = 1;
      }
    } else if (card.abilities.includes('aoe_5_buff_allies')) {
      dealAoeDamage(playerField, 5 + power, card.element);
      buffField(opponentField, 1, 1);
    } else if (card.abilities.includes('buff_3_taunt_heal')) {
      if (opponentField.length > 0) {
        const target = opponentField.reduce((a, b) => a.damage > b.damage ? a : b);
        target.currentAttack += 3;
        target.currentHealth += 3;
        target.attack += 3;
        target.health += 3;
        if (target.abilities.includes('taunt')) healHero(opponent, 3);
        else if (!target.abilities.includes('taunt')) target.abilities.push('taunt');
      }
    } else if (card.abilities.includes('damage_1_bounce')) {
      if (playerField.length > 0) {
        const target = playerField[0];
        dealDamageToCreature(target, 1 + power, card.element);
        bounceCreature(target);
      } else {
        dealDamageToHero(player, 1 + power, card.element);
      }
    } else if (card.abilities.includes('target_damage_3')) {
      if (playerField.length > 0) {
        const target = playerField.reduce((a, b) => a.currentHealth < b.currentHealth ? a : b);
        dealDamageToCreature(target, 3 + power, card.element);
      } else {
        dealDamageToHero(player, 3 + power, card.element);
      }
    } else if (card.abilities.includes('aoe_2_silence')) {
      dealAoeDamage(playerField, 2 + power, card.element);
      silenceField(playerField);
    } else if (card.abilities.includes('aoe_4_bounce')) {
      dealAoeDamage(playerField, 4 + power, card.element);
      massBounce(playerField, playerHand, playerDeck);
    }
  }

  function equipArtifactOpponent(card) {
    if (card.abilities.includes('global_spell_discount')) {
      for (let e = 0; e < 4; e++) opponent.spellDiscount[e] += 1;
    } else if (card.abilities.includes('start_mana')) {
      opponent.maxMana += 1;
      opponent.mana += 1;
    } else if (card.abilities.includes('armor_aura_health')) {
      opponent.armor += 2;
      buffField(opponentField, 0, 1);
    }
    opponent.artifacts.push(card);
  }

  function simulateAttack(attacker, target) {
    if (isCreature(target)) {
      const mult = getAdvantage(attacker.element, target.element);
      const dmgToTarget = Math.ceil(attacker.currentAttack * mult);
      const dmgToAttacker = target.currentAttack;

      dealDamageToCreature(target, dmgToTarget, attacker.element);
      if (!target.abilities.includes('poisonous') || target.silenced) {
        dealDamageToCreature(attacker, dmgToAttacker, target.element);
      } else {
        killCreature(attacker);
      }
      attacker.attacksThisTurn++;
      if (target.abilities.includes('poisonous') && !target.silenced) {
        killCreature(attacker);
      }
    } else {
      dealDamageToHero(target, attacker.currentAttack, attacker.element);
      attacker.attacksThisTurn++;
    }
  }

  reset();
  return { state, reset, step };
}