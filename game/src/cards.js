// Card definitions and logic for Elemental Clash.
// Each card: id, name, type, element, cost, attack, health, rarity, text, abilities.

import { ELEMENTS, CARD_TYPE, RARITY } from './config.js';

/** All cards in the game, indexed by id. */
export const CARDS = [
  // Fire creatures
  { id: 0, name: 'Ember Sprite', type: CARD_TYPE.CREATURE, element: 0, cost: 1, attack: 2, health: 1, rarity: 0, text: 'Haste. Can attack the turn it is played.', abilities: ['haste'] },
  { id: 1, name: 'Flame Imp', type: CARD_TYPE.CREATURE, element: 0, cost: 2, attack: 3, health: 2, rarity: 0, text: 'When this attacks, deal 1 damage to opponent.', abilities: ['ping_on_attack'] },
  { id: 2, name: 'Lava Hound', type: CARD_TYPE.CREATURE, element: 0, cost: 3, attack: 4, health: 3, rarity: 1, text: 'Deathrattle: Deal 2 damage to all enemy creatures.', abilities: ['deathrattle_aoe'] },
  { id: 3, name: 'Pyromancer', type: CARD_TYPE.CREATURE, element: 0, cost: 4, attack: 3, health: 4, rarity: 1, text: 'Spellpower +1. Your Fire spells deal +1 damage.', abilities: ['spellpower_fire'] },
  { id: 4, name: 'Inferno Drake', type: CARD_TYPE.CREATURE, element: 0, cost: 5, attack: 6, health: 5, rarity: 2, text: 'Flying. Battlecry: Deal 3 damage to an enemy creature.', abilities: ['flying', 'battlecry_target_damage'] },
  { id: 5, name: 'Phoenix', type: CARD_TYPE.CREATURE, element: 0, cost: 7, attack: 5, health: 5, rarity: 4, text: 'Flying. Reborn: When this dies, return it to your hand with +1/+1.', abilities: ['flying', 'reborn'] },

  // Water creatures
  { id: 6, name: 'Droplet', type: CARD_TYPE.CREATURE, element: 1, cost: 1, attack: 1, health: 2, rarity: 0, text: 'Taunt. Protects your other creatures.', abilities: ['taunt'] },
  { id: 7, name: 'Tidecaller', type: CARD_TYPE.CREATURE, element: 1, cost: 2, attack: 2, health: 3, rarity: 0, text: 'Battlecry: Freeze an enemy creature for 1 turn.', abilities: ['battlecry_freeze'] },
  { id: 8, name: 'Coral Guardian', type: CARD_TYPE.CREATURE, element: 1, cost: 3, attack: 3, health: 5, rarity: 1, text: 'Taunt. Heal your hero for 2 at end of your turn.', abilities: ['taunt', 'heal_hero'] },
  { id: 9, name: 'Frost Mage', type: CARD_TYPE.CREATURE, element: 1, cost: 4, attack: 3, health: 3, rarity: 1, text: 'Spellpower +1. Your Water spells cost 1 less.', abilities: ['spellpower_water', 'spell_discount_water'] },
  { id: 10, name: 'Leviathan', type: CARD_TYPE.CREATURE, element: 1, cost: 6, attack: 7, health: 7, rarity: 3, text: 'Taunt. Battlecry: Return an enemy creature to hand.', abilities: ['taunt', 'battlecry_bounce'] },
  { id: 11, name: 'Abyssal Titan', type: CARD_TYPE.CREATURE, element: 1, cost: 8, attack: 8, health: 10, rarity: 4, text: 'Taunt. Cannot be targeted by spells. At end of turn, summon a 2/2 Droplet.', abilities: ['taunt', 'spell_immune', 'spawn_droplet'] },

  // Earth creatures
  { id: 12, name: 'Pebble Golem', type: CARD_TYPE.CREATURE, element: 2, cost: 1, attack: 1, health: 3, rarity: 0, text: 'Hardy. Takes 1 less damage.', abilities: ['damage_reduction'] },
  { id: 13, name: 'Root Warden', type: CARD_TYPE.CREATURE, element: 2, cost: 2, attack: 2, health: 4, rarity: 0, text: 'Taunt. Adjacent creatures gain +1 Health.', abilities: ['taunt', 'aura_health'] },
  { id: 14, name: 'Crystal Basilisk', type: CARD_TYPE.CREATURE, element: 2, cost: 3, attack: 4, health: 3, rarity: 1, text: 'Poisonous. Any creature damaged by this is destroyed.', abilities: ['poisonous'] },
  { id: 15, name: 'Geomancer', type: CARD_TYPE.CREATURE, element: 2, cost: 4, attack: 3, health: 4, rarity: 1, text: 'Spellpower +1. Your Earth creatures cost 1 less.', abilities: ['spellpower_earth', 'creature_discount_earth'] },
  { id: 16, name: 'Mountain Colossus', type: CARD_TYPE.CREATURE, element: 2, cost: 6, attack: 8, health: 8, rarity: 3, text: 'Taunt. Battlecry: Gain +2/+2 for each damaged friendly creature.', abilities: ['taunt', 'battlecry_scale_damaged'] },
  { id: 17, name: 'World Tree', type: CARD_TYPE.CREATURE, element: 2, cost: 9, attack: 6, health: 14, rarity: 4, text: 'Taunt. At end of turn, heal all friendly characters for 3.', abilities: ['taunt', 'heal_all'] },

  // Air creatures
  { id: 18, name: 'Wind Sprite', type: CARD_TYPE.CREATURE, element: 3, cost: 1, attack: 2, health: 1, rarity: 0, text: 'Flying. Can attack the turn it is played.', abilities: ['flying', 'haste'] },
  { id: 19, name: 'Sky Dancer', type: CARD_TYPE.CREATURE, element: 3, cost: 2, attack: 3, health: 2, rarity: 0, text: 'Flying. Battlecry: Draw a card.', abilities: ['flying', 'battlecry_draw'] },
  { id: 20, name: 'Storm Eagle', type: CARD_TYPE.CREATURE, element: 3, cost: 3, attack: 4, health: 3, rarity: 1, text: 'Flying. Windfury: Can attack twice per turn.', abilities: ['flying', 'windfury'] },
  { id: 21, name: 'Tempest Wizard', type: CARD_TYPE.CREATURE, element: 3, cost: 4, attack: 3, health: 3, rarity: 1, text: 'Spellpower +1. Your Air spells have Echo (cast twice).', abilities: ['spellpower_air', 'echo'] },
  { id: 22, name: 'Thunder Roc', type: CARD_TYPE.CREATURE, element: 3, cost: 5, attack: 6, health: 4, rarity: 2, text: 'Flying. Battlecry: Deal 4 damage to enemy hero.', abilities: ['flying', 'battlecry_face_damage'] },
  { id: 23, name: 'Storm Dragon', type: CARD_TYPE.CREATURE, element: 3, cost: 8, attack: 9, health: 7, rarity: 4, text: 'Flying, Windfury. Battlecry: Shuffle 3 Lightning Bolts into your deck.', abilities: ['flying', 'windfury', 'battlecry_shuffle_spells'] },

  // Fire spells
  { id: 24, name: 'Fireball', type: CARD_TYPE.SPELL, element: 0, cost: 2, attack: 0, health: 0, rarity: 0, text: 'Deal 4 damage to a target.', abilities: ['target_damage_4'] },
  { id: 25, name: 'Lava Burst', type: CARD_TYPE.SPELL, element: 0, cost: 3, attack: 0, health: 0, rarity: 1, text: 'Deal 3 damage to all enemy creatures.', abilities: ['aoe_damage_3'] },
  { id: 26, name: 'Combustion', type: CARD_TYPE.SPELL, element: 0, cost: 4, attack: 0, health: 0, rarity: 2, text: 'Deal 6 damage to a creature. If it dies, deal 3 to enemy hero.', abilities: ['target_damage_6_spill'] },
  { id: 27, name: 'Meteor Strike', type: CARD_TYPE.SPELL, element: 0, cost: 6, attack: 0, health: 0, rarity: 3, text: 'Deal 8 damage to enemy hero. Deal 4 to all enemy creatures.', abilities: ['face_8_aoe_4'] },

  // Water spells
  { id: 28, name: 'Frost Bolt', type: CARD_TYPE.SPELL, element: 1, cost: 1, attack: 0, health: 0, rarity: 0, text: 'Deal 2 damage. Freeze the target for 1 turn.', abilities: ['target_damage_2_freeze'] },
  { id: 29, name: 'Healing Wave', type: CARD_TYPE.SPELL, element: 1, cost: 2, attack: 0, health: 0, rarity: 0, text: 'Restore 6 health to a target.', abilities: ['target_heal_6'] },
  { id: 30, name: 'Tidal Surge', type: CARD_TYPE.SPELL, element: 1, cost: 3, attack: 0, health: 0, rarity: 1, text: 'Return an enemy creature to hand. Draw a card.', abilities: ['bounce_draw'] },
  { id: 31, name: 'Tsunami', type: CARD_TYPE.SPELL, element: 1, cost: 5, attack: 0, health: 0, rarity: 3, text: 'Return all enemy creatures to hand. They cost +2.', abilities: ['mass_bounce_cost'] },

  // Earth spells
  { id: 32, name: 'Stone Skin', type: CARD_TYPE.SPELL, element: 2, cost: 1, attack: 0, health: 0, rarity: 0, text: 'Give a creature +0/+4 and Taunt.', abilities: ['buff_health_taunt'] },
  { id: 33, name: 'Entangling Roots', type: CARD_TYPE.SPELL, element: 2, cost: 2, attack: 0, health: 0, rarity: 0, text: 'Silence and Freeze an enemy creature.', abilities: ['silence_freeze'] },
  { id: 34, name: 'Seismic Slam', type: CARD_TYPE.SPELL, element: 2, cost: 4, attack: 0, health: 0, rarity: 2, text: 'Deal 5 damage to all enemy creatures. Your creatures gain +1/+1.', abilities: ['aoe_5_buff_allies'] },
  { id: 35, name: 'Ancestral Blessing', type: CARD_TYPE.SPELL, element: 2, cost: 3, attack: 0, health: 0, rarity: 1, text: 'Give a creature +3/+3. If it has Taunt, heal hero for 3.', abilities: ['buff_3_taunt_heal'] },

  // Air spells
  { id: 36, name: 'Gust', type: CARD_TYPE.SPELL, element: 3, cost: 1, attack: 0, health: 0, rarity: 0, text: 'Deal 1 damage. Return a creature to hand.', abilities: ['damage_1_bounce'] },
  { id: 37, name: 'Lightning Bolt', type: CARD_TYPE.SPELL, element: 3, cost: 2, attack: 0, health: 0, rarity: 0, text: 'Deal 3 damage to a target.', abilities: ['target_damage_3'] },
  { id: 38, name: 'Wind Shear', type: CARD_TYPE.SPELL, element: 3, cost: 3, attack: 0, health: 0, rarity: 1, text: 'Deal 2 damage to all enemies. Silence them.', abilities: ['aoe_2_silence'] },
  { id: 39, name: 'Hurricane', type: CARD_TYPE.SPELL, element: 3, cost: 5, attack: 0, health: 0, rarity: 3, text: 'Deal 4 damage to all enemy creatures. Return them to hand.', abilities: ['aoe_4_bounce'] },

  // Artifacts (neutral)
  { id: 40, name: 'Elemental Focus', type: CARD_TYPE.ARTIFACT, element: -1, cost: 2, attack: 0, health: 0, rarity: 1, text: 'Your spells cost 1 less. (Max 1)', abilities: ['global_spell_discount'] },
  { id: 41, name: 'Mana Crystal', type: CARD_TYPE.ARTIFACT, element: -1, cost: 0, attack: 0, health: 0, rarity: 2, text: 'Start of game: Gain 1 empty mana crystal.', abilities: ['start_mana'] },
  { id: 42, name: 'Aegis Shield', type: CARD_TYPE.ARTIFACT, element: -1, cost: 3, attack: 0, health: 0, rarity: 2, text: 'Your hero has +2 Armor. Creatures you control have +1 Health.', abilities: ['armor_aura_health'] },
];

/** Get a card by ID. */
export function getCard(id) {
  return CARDS[id] ?? null;
}

/** Create a card instance with runtime state. */
export function createCardInstance(cardId, owner) {
  const base = getCard(cardId);
  if (!base) return null;
  return {
    id: cardId,
    instanceId: Math.random().toString(36).slice(2, 10),
    owner,
    ...base,
    currentAttack: base.attack,
    currentHealth: base.health,
    damage: 0,
    canAttack: false,
    attacksThisTurn: 0,
    frozen: false,
    silenced: false,
    hasAttacked: false,
    summonedThisTurn: true,
    enchantments: [],
  };
}

/** Check if a card is a creature. */
export function isCreature(card) {
  return card && card.type === CARD_TYPE.CREATURE;
}

/** Check if a card is a spell. */
export function isSpell(card) {
  return card && card.type === CARD_TYPE.SPELL;
}

/** Check if a card is an artifact. */
export function isArtifact(card) {
  return card && card.type === CARD_TYPE.ARTIFACT;
}

/** Get element advantage multiplier. */
export function getAdvantage(attackerElement, defenderElement) {
  if (attackerElement < 0 || defenderElement < 0) return 1.0;
  const row = ELEMENT_ADVANTAGE[attackerElement];
  return row ? (row[defenderElement] ?? 1.0) : 1.0;
}

/** Get card display color by element. */
export function getElementColor(element) {
  return ELEMENTS[element]?.color ?? '#888888';
}

/** Get card display glow color by element. */
export function getElementGlow(element) {
  return ELEMENTS[element]?.glow ?? '#aaaaaa';
}

/** Get element icon. */
export function getElementIcon(element) {
  return ELEMENTS[element]?.icon ?? '❓';
}

/** Get rarity color. */
export function getRarityColor(rarity) {
  return RARITY[rarity]?.color ?? '#aaaaaa';
}