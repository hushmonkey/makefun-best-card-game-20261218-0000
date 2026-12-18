// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour.
import { FIELD, FONT, PALETTE, CARD, LAYOUT, ELEMENTS, RARITY, CARD_TYPE, START_LIFE, START_MANA, MAX_HAND, SCREEN_TITLE, SCREEN_MULLIGAN, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_VICTORY, SCREEN_DEFEAT } from './config.js';
import { isCreature, isSpell, isArtifact, getElementColor, getElementGlow, getElementIcon, getRarityColor } from './cards.js';

// Re-export screen constants for main.js
export { SCREEN_TITLE, SCREEN_MULLIGAN, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_VICTORY, SCREEN_DEFEAT };

const PANEL_WIDTH = 500;
const BUTTON_HEIGHT = 44;
const BUTTON_RADIUS = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  const lifeLabel = cachedLabel('Life: ');
  const manaLabel = cachedLabel('Mana: ');
  const turnLabel = cachedLabel('Turn ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', baseline = 'top') {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function drawCard(card, x, y, scale = 1, options = {}) {
    const {
      faceUp = true,
      hover = false,
      dragging = false,
      selected = false,
      targetable = false,
      exhausted = false,
      frozen = false,
      silenced = false,
      attackable = false,
      taunt = false,
    } = options;

    const w = CARD.width * scale;
    const h = CARD.height * scale;
    const r = CARD.cornerRadius * scale;
    const lift = (hover || dragging) && !options.faceDown ? CARD.hoverLift * scale : 0;
    const dy = dragging ? 0 : -lift;

    ctx.save();
    ctx.translate(x, y + dy);

    // Shadow
    if (hover || dragging || selected) {
      ctx.shadowColor = PALETTE.shadow;
      ctx.shadowBlur = (12 + (dragging ? 8 : 0)) * scale;
      ctx.shadowOffsetY = (4 + (dragging ? 4 : 0)) * scale;
    }

    // Card background
    roundRect(ctx, 0, 0, w, h, r);

    if (!faceUp) {
      // Card back
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1a1e3a');
      grad.addColorStop(0.5, '#2a2e4a');
      grad.addColorStop(1, '#1a1e3a');
      ctx.fillStyle = grad;
      ctx.fill();

      // Pattern
      ctx.strokeStyle = '#3a3e5a';
      ctx.lineWidth = 1 * scale;
      for (let i = -h; i < w + h; i += 30 * scale) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + h, h);
        ctx.stroke();
      }

      // Center symbol
      ctx.fillStyle = '#4a4e6a';
      ctx.font = `${24 * scale}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚔', w / 2, h / 2);
    } else {
      const element = card.element >= 0 ? card.element : 0;
      const elementColor = getElementColor(element);
      const elementGlow = getElementGlow(element);
      const rarityColor = getRarityColor(card.rarity);

      // Main card gradient
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, PALETTE.cardBg);
      grad.addColorStop(0.15, PALETTE.cardBg);
      grad.addColorStop(1, '#151828');
      ctx.fillStyle = grad;
      ctx.fill();

      // Element border glow
      ctx.strokeStyle = elementGlow;
      ctx.lineWidth = (selected ? 4 : 2) * scale;
      ctx.stroke();

      // Rarity gem at top
      ctx.fillStyle = rarityColor;
      ctx.beginPath();
      ctx.arc(w / 2, 14 * scale, 8 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Mana cost circle
      ctx.fillStyle = PALETTE.manaBlue;
      ctx.beginPath();
      ctx.arc(22 * scale, 22 * scale, 16 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${18 * scale}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.cost, 22 * scale, 22 * scale);

      // Card name
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold ${14 * scale}px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const nameMaxW = w - 60 * scale;
      let name = card.name;
      while (ctx.measureText(name).width > nameMaxW && name.length > 3) {
        name = name.slice(0, -1) + '…';
      }
      ctx.fillText(name, 16 * scale, 14 * scale);

      // Element icon
      ctx.font = `${18 * scale}px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(getElementIcon(element), w - 16 * scale, 14 * scale);

      // Type indicator
      const typeText = isCreature(card) ? 'Creature' : isSpell(card) ? 'Spell' : 'Artifact';
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `${11 * scale}px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(typeText, 16 * scale, 34 * scale);

      if (isCreature(card)) {
        // Attack/Health at bottom
        const atk = card.currentAttack !== undefined ? card.currentAttack : card.attack;
        const hp = card.currentHealth !== undefined ? card.currentHealth : card.health;
        const dmg = card.damage || 0;

        // Attack
        ctx.fillStyle = dmg > 0 ? '#ff6666' : (atk > card.attack ? '#66ff66' : '#ffcc44');
        ctx.beginPath();
        ctx.arc(28 * scale, h - 28 * scale, 18 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.font = `bold ${16 * scale}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(atk, 28 * scale, h - 28 * scale);

        // Health
        ctx.fillStyle = hp < (card.health || hp) ? '#ff4444' : (hp > (card.health || hp) ? '#44ff44' : '#44aaff');
        ctx.beginPath();
        ctx.arc(w - 28 * scale, h - 28 * scale, 18 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.fillText(hp, w - 28 * scale, h - 28 * scale);

        // Ability icons
        const abilities = card.abilities || [];
        let iconX = w / 2 - (abilities.length * 14 * scale) / 2;
        for (const ability of abilities.slice(0, 4)) {
          let icon = '';
          let color = PALETTE.muted;
          switch (ability) {
            case 'taunt': icon = '🛡'; color = '#ffcc00'; break;
            case 'flying': icon = '🕊'; color = '#88ccff'; break;
            case 'haste': icon = '⚡'; color = '#ffcc00'; break;
            case 'windfury': icon = '⚔⚔'; color = '#ff8844'; break;
            case 'poisonous': icon = '☠'; color = '#88ff88'; break;
            case 'spell_immune': icon = '✨'; color = '#cc88ff'; break;
            case 'charge': icon = '💨'; color = '#ffcc00'; break;
          }
          if (icon) {
            ctx.fillStyle = color;
            ctx.font = `${14 * scale}px ${FONT}`;
            ctx.textAlign = 'center';
            ctx.fillText(icon, iconX, h - 28 * scale);
            iconX += 28 * scale;
          }
        }

        // Exhausted overlay
        if (exhausted || card.summonedThisTurn || card.frozen) {
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          roundRect(ctx, 0, 0, w, h, r);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = `bold ${14 * scale}px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(card.frozen ? '❄ FROZEN' : 'ZZZ', w / 2, h / 2);
        }

        // Taunt indicator
        if (taunt && !exhausted) {
          ctx.strokeStyle = '#ffcc00';
          ctx.lineWidth = 3 * scale;
          ctx.stroke();
        }
      } else if (isSpell(card)) {
        // Spell description
        ctx.fillStyle = PALETTE.text;
        ctx.font = `${12 * scale}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lines = wrapText(ctx, card.text || '', w - 32 * scale);
        const lineH = 16 * scale;
        const startY = h / 2 - (lines.length * lineH) / 2;
        lines.forEach((line, i) => ctx.fillText(line, w / 2, startY + i * lineH));

        // Spell school indicator
        ctx.fillStyle = elementColor;
        ctx.font = `${20 * scale}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(getElementIcon(element), w / 2, h - 30 * scale);
      } else if (isArtifact(card)) {
        // Artifact display
        ctx.fillStyle = PALETTE.text;
        ctx.font = `${12 * scale}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lines = wrapText(ctx, card.text || '', w - 32 * scale);
        const lineH = 16 * scale;
        const startY = h / 2 - (lines.length * lineH) / 2;
        lines.forEach((line, i) => ctx.fillText(line, w / 2, startY + i * lineH));

        // Artifact icon
        ctx.font = `${24 * scale}px ${FONT}`;
        ctx.fillText('💎', w / 2, h - 30 * scale);
      }

      // Targeting highlight
      if (targetable) {
        ctx.strokeStyle = '#44ff44';
        ctx.lineWidth = 3 * scale;
        ctx.setLineDash([8 * scale, 4 * scale]);
        roundRect(ctx, 0, 0, w, h, r);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Attackable highlight
      if (attackable) {
        ctx.strokeStyle = '#ff4444';
        ctx.lineWidth = 3 * scale;
        ctx.setLineDash([8 * scale, 4 * scale]);
        roundRect(ctx, 0, 0, w, h, r);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore();
  }

  function wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current + (current ? ' ' : '') + word;
      if (ctx.measureText(test).width > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawHero(hero, x, y, isPlayer) {
    const w = 200;
    const h = 100;
    const r = 12;

    ctx.save();
    ctx.translate(x, y);

    // Background
    roundRect(ctx, 0, 0, w, h, r);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, PALETTE.panel);
    grad.addColorStop(1, '#151828');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = isPlayer ? PALETTE.playerAccent : PALETTE.opponentAccent;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Portrait area
    ctx.fillStyle = isPlayer ? '#2a3a5a' : '#5a2a3a';
    roundRect(ctx, 8, 8, 84, 84, 8);
    ctx.fill();

    // Class icon
    ctx.font = '48px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isPlayer ? '🧙' : '🤖', 50, 50);

    // Life
    ctx.fillStyle = PALETTE.lifeRed;
    ctx.beginPath();
    ctx.arc(w - 50, 30, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hero.life, w - 50, 30);

    // Max life
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    ctx.fillText('/' + hero.maxLife, w - 30, 30);

    // Mana
    ctx.fillStyle = PALETTE.manaBlue;
    ctx.beginPath();
    ctx.arc(w - 50, 68, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText(hero.mana, w - 50, 68);

    // Max mana
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    ctx.fillText('/' + hero.maxMana, w - 30, 68);

    // Armor
    if (hero.armor > 0) {
      ctx.fillStyle = '#cccccc';
      ctx.beginPath();
      ctx.arc(w - 50, 68, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText(hero.armor, w - 50, 78);
    }

    ctx.restore();
  }

  function drawButton(x, y, w, h, label, enabled, hover, primary = false) {
    const r = BUTTON_RADIUS;
    roundRect(ctx, x, y, w, h, r);

    if (primary) {
      ctx.fillStyle = enabled ? (hover ? '#4a90d9' : '#3a7bc8') : '#2a3a5a';
    } else {
      ctx.fillStyle = enabled ? (hover ? '#3a3e4e' : '#2a2e3e') : '#1a1e2e';
    }
    ctx.fill();

    ctx.strokeStyle = enabled ? (primary ? '#5aabf0' : '#4a4e5e') : '#2a2e3e';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = enabled ? (primary ? '#fff' : PALETTE.text) : PALETTE.muted;
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);

    return { x, y, w, h };
  }

  function drawPanel(x, y, w, h, title, lines, buttons = []) {
    const r = 12;
    roundRect(ctx, x, y, w, h, r);

    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, PALETTE.panel);
    grad.addColorStop(1, '#151828');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.highlight;
    ctx.font = 'bold 28px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(title, x + w / 2, y + 20);

    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px ' + FONT;
    ctx.textAlign = 'center';
    lines.forEach((line, i) => {
      ctx.fillText(line, x + w / 2, y + 65 + i * 26);
    });

    const buttonResults = [];
    buttons.forEach((btn, i) => {
      const bw = btn.primary ? 200 : 160;
      const bx = x + w / 2 - (buttons.length * (bw + 12) - 12) / 2 + i * (bw + 12);
      const by = y + h - 60;
      buttonResults.push({ ...drawButton(bx, by, bw, BUTTON_HEIGHT, btn.label, btn.enabled, btn.hover, btn.primary), action: btn.action });
    });

    return buttonResults;
  }

  const TITLE_LINES = [
    'Strategic card battle with four elements',
    'Fire • Water • Earth • Air',
    'Build combos, exploit weaknesses, claim victory',
  ];

  const MULLIGAN_LINES = [
    'Select cards to redraw (high cost recommended)',
    'Click cards to mark/unmark, then Confirm',
  ];

  const PAUSED_LINES = ['Game paused. Press P or Escape to resume.'];

  const VICTORY_LINES = ['You have mastered the elements!', 'Your strategy prevailed.'];
  const DEFEAT_LINES = ['The elements overwhelmed you...', 'Study the matchup and try again.'];

  function drawField(state, screen) {
    const p = state.player;
    const o = state.opponent;

    // Background
    const grad = ctx.createLinearGradient(0, 0, FIELD.width, FIELD.height);
    grad.addColorStop(0, '#0d1018');
    grad.addColorStop(0.5, '#101420');
    grad.addColorStop(1, '#0d1018');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Decorative element symbols in background
    ctx.font = '120px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔥', 200, 200);
    ctx.fillText('💧', 1080, 200);
    ctx.fillText('🌿', 200, 520);
    ctx.fillText('💨', 1080, 520);

    // Center dividing line
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height / 2);
    ctx.lineTo(FIELD.width, FIELD.height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Opponent hero (top left)
    drawHero(o, LAYOUT.lifeX, LAYOUT.lifeY, false);

    // Player hero (bottom left)
    drawHero(p, LAYOUT.lifeX, FIELD.height - 160, true);

    // Opponent hand (face down)
    const oppHand = state.opponentHand;
    const oppHandStartX = LAYOUT.fieldCenterX - (oppHand.length * (CARD.width * 0.6 + 8)) / 2;
    oppHand.forEach((card, i) => {
      drawCard(card, oppHandStartX + i * (CARD.width * 0.6 + 8), LAYOUT.opponentHandY, 0.6, { faceUp: false });
    });

    // Opponent field
    const oppField = state.opponentField;
    const oppFieldStartX = LAYOUT.fieldCenterX - (oppField.length * (CARD.width * 0.85 + 12)) / 2;
    oppField.forEach((card, i) => {
      const exhausted = card.summonedThisTurn || card.frozen || card.attacksThisTurn >= (card.abilities.includes('windfury') ? 2 : 1);
      drawCard(card, oppFieldStartX + i * (CARD.width * 0.85 + 12), LAYOUT.opponentFieldY, 0.85, {
        exhausted,
        frozen: card.frozen,
        silenced: card.silenced,
        taunt: card.abilities.includes('taunt') && !card.silenced,
      });
    });

    // Player field
    const playerField = state.playerField;
    const playerFieldStartX = LAYOUT.fieldCenterX - (playerField.length * (CARD.width * 0.85 + 12)) / 2;
    playerField.forEach((card, i) => {
      const exhausted = card.summonedThisTurn || card.frozen || card.attacksThisTurn >= (card.abilities.includes('windfury') ? 2 : 1);
      const selected = state.selectedCard?.instanceId === card.instanceId;
      const hover = state.hoveredCard?.instanceId === card.instanceId;
      const attackable = state.targetMode && state.targetSource?.type === 'attack' &&
        ((!state.targetSource.allowedTargets && (state.targetSource.targetType === 'any' || state.targetSource.targetType === 'creature')) ||
         (state.targetSource.allowedTargets && state.targetSource.allowedTargets.includes(card)));
      drawCard(card, playerFieldStartX + i * (CARD.width * 0.85 + 12), LAYOUT.playerFieldY, 0.85, {
        hover,
        selected,
        exhausted,
        frozen: card.frozen,
        silenced: card.silenced,
        taunt: card.abilities.includes('taunt') && !card.silenced,
        attackable,
      });
    });

    // Player hand
    const playerHand = state.playerHand;
    const handStartX = LAYOUT.fieldCenterX - (playerHand.length * (CARD.width * 0.9 + 8)) / 2;
    playerHand.forEach((card, i) => {
      const x = handStartX + i * (CARD.width * 0.9 + 8);
      const canPlay = state.turn === 0 && !state.mulligan && !state.targetMode && card.cost <= p.mana && playerField.length < 7;
      const selected = state.selectedCard?.instanceId === card.instanceId;
      const hover = state.hoveredCard?.instanceId === card.instanceId;
      const dragging = state.draggedCard?.instanceId === card.instanceId;
      drawCard(card, x, LAYOUT.handY, 0.9, {
        hover: hover || dragging,
        selected,
        dragging,
        faceDown: state.mulligan,
        targetable: state.targetMode && state.targetSource?.targetType === 'any' && canPlay,
      });
    });

    // Deck and discard
    // Player deck
    if (state.playerDeck.length > 0) {
      drawCard({ element: 0, cost: 0 }, LAYOUT.deckX - 50, LAYOUT.deckY, 0.7, { faceUp: false });
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 20px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.playerDeck.length, LAYOUT.deckX - 50, LAYOUT.deckY + CARD.height * 0.7 + 20);
    }

    // Player discard
    if (state.playerDiscard.length > 0) {
      const topDiscard = state.playerDiscard[state.playerDiscard.length - 1];
      drawCard(topDiscard, LAYOUT.discardX - 50, LAYOUT.discardY, 0.7);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(`${state.playerDiscard.length}`, LAYOUT.discardX - 50, LAYOUT.discardY + CARD.height * 0.7 + 18);
    }

    // Turn indicator
    if (state.turn === 0 && screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.playerAccent;
      ctx.font = 'bold 24px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('YOUR TURN', FIELD.width / 2, 40);
      // Turn timer bar
      const timerW = 300 * (state.turnTime / 90);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      roundRect(ctx, FIELD.width / 2 - 150, 70, 300, 8, 4);
      ctx.fill();
      ctx.fillStyle = state.turnTime > 15 ? PALETTE.playerAccent : '#ff4444';
      roundRect(ctx, FIELD.width / 2 - 150, 70, Math.max(0, timerW), 8, 4);
      ctx.fill();
    } else if (state.turn === 1 && screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.opponentAccent;
      ctx.font = 'bold 24px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText("OPPONENT'S TURN", FIELD.width / 2, 40);
    }

    // Turn number
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(turnLabel(state.turnNumber), FIELD.width / 2, FIELD.height - 20);

    // Battle log (compact)
    if (state.log.length > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      roundRect(ctx, FIELD.width - 320, FIELD.height - 160, 300, 140, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = '12px ' + FONT;
      ctx.textAlign = 'left';
      state.log.slice(0, 5).forEach((msg, i) => {
        ctx.fillText(msg, FIELD.width - 310, FIELD.height - 150 + i * 24);
      });
    }

    // Targeting instruction
    if (state.targetMode) {
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      roundRect(ctx, FIELD.width / 2 - 200, 100, 400, 50, 8);
      ctx.fill();
      ctx.fillStyle = '#44ff44';
      ctx.font = 'bold 18px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const src = state.targetSource;
      let msg = 'Select a target...';
      if (src?.type === 'attack') msg = 'Choose attack target';
      else if (src?.type === 'spell') msg = 'Choose spell target';
      else if (src?.type === 'battlecry') msg = 'Choose battlecry target';
      ctx.fillText(msg, FIELD.width / 2, 125);
      // Right click / ESC to cancel hint
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '12px ' + FONT;
      ctx.fillText('Right-click or ESC to cancel', FIELD.width / 2, 145);
    }
  }

  function drawScreen(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    if (screen === SCREEN_TITLE) {
      drawPanel(FIELD.width / 2 - PANEL_WIDTH / 2, FIELD.height / 2 - 180, PANEL_WIDTH, 360, 'ELEMENTAL CLASH', TITLE_LINES, [
        { label: 'PLAY', action: 'start', primary: true, enabled: true, hover: false },
        { label: 'HOW TO PLAY', action: 'help', primary: false, enabled: true, hover: false },
      ]);
      return { buttons: [] };
    }

    if (screen === SCREEN_MULLIGAN) {
      drawField(state, screen);
      drawPanel(FIELD.width / 2 - PANEL_WIDTH / 2, FIELD.height / 2 - 120, PANEL_WIDTH, 240, 'MULLIGAN', MULLIGAN_LINES, [
        { label: 'CONFIRM', action: 'confirm_mulligan', primary: true, enabled: true, hover: false },
      ]);
      return { buttons: [] };
    }

    if (screen === SCREEN_PLAY) {
      drawField(state, screen);
      // End turn button
      const btnW = 140;
      const btnX = FIELD.width - btnW - 20;
      const btnY = FIELD.height - 80;
      const hover = state.hoveredCard === 'endturn';
      drawButton(btnX, btnY, btnW, BUTTON_HEIGHT, 'END TURN (E)', state.turn === 0, hover, true);
      return { buttons: [{ x: btnX, y: btnY, w: btnW, h: BUTTON_HEIGHT, action: 'end_turn' }] };
    }

    if (screen === SCREEN_PAUSED) {
      drawField(state, screen);
      drawPanel(FIELD.width / 2 - PANEL_WIDTH / 2, FIELD.height / 2 - 100, PANEL_WIDTH, 200, 'PAUSED', PAUSED_LINES, [
        { label: 'RESUME', action: 'resume', primary: true, enabled: true, hover: false },
        { label: 'QUIT', action: 'quit', primary: false, enabled: true, hover: false },
      ]);
      return { buttons: [] };
    }

    if (screen === SCREEN_VICTORY) {
      drawPanel(FIELD.width / 2 - PANEL_WIDTH / 2, FIELD.height / 2 - 150, PANEL_WIDTH, 300, 'VICTORY!', VICTORY_LINES, [
        { label: 'PLAY AGAIN', action: 'restart', primary: true, enabled: true, hover: false },
        { label: 'MAIN MENU', action: 'menu', primary: false, enabled: true, hover: false },
      ]);
      return { buttons: [] };
    }

    if (screen === SCREEN_DEFEAT) {
      drawPanel(FIELD.width / 2 - PANEL_WIDTH / 2, FIELD.height / 2 - 150, PANEL_WIDTH, 300, 'DEFEAT', DEFEAT_LINES, [
        { label: 'TRY AGAIN', action: 'restart', primary: true, enabled: true, hover: false },
        { label: 'MAIN MENU', action: 'menu', primary: false, enabled: true, hover: false },
      ]);
      return { buttons: [] };
    }

    return { buttons: [] };
  }

  function draw(state, screen, best) {
    const result = drawScreen(state, screen, best);
    return result.buttons;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}