// Keyboard and pointer input for a card game. Supports dragging cards, clicking to play/attack,
// keyboard shortcuts, and UI button interactions.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_TURN = 4;
export const ACTION_MULLIGAN = 8;

const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const END_TURN_KEYS = new Set(['KeyE', 'Tab']);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);

export function createInput(canvas, getUIState) {
  let actions = 0;
  let mouse = { x: 0, y: 0, down: false, downX: 0, downY: 0, dragThreshold: 8 };
  let draggedCard = null;
  let hoverTarget = null;

  function screenToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const offsetX = (rect.width - 1280 * scale) / 2;
    const offsetY = (rect.height - 720 * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = screenToLogical(event.clientX, event.clientY);
    mouse.x = pos.x;
    mouse.y = pos.y;
    if (mouse.down && draggedCard) {
      const dx = mouse.x - mouse.downX;
      const dy = mouse.y - mouse.downY;
      if (Math.abs(dx) > mouse.dragThreshold || Math.abs(dy) > mouse.dragThreshold) {
        draggedCard.dragging = true;
      }
    }
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    mouse.down = true;
    mouse.downX = mouse.x;
    mouse.downY = mouse.y;
    draggedCard = null;
  });

  canvas.addEventListener('mouseup', (event) => {
    if (event.button !== 0) return;
    mouse.down = false;
    if (draggedCard) {
      draggedCard.dropped = true;
      draggedCard.dropX = mouse.x;
      draggedCard.dropY = mouse.y;
    }
    draggedCard = null;
  });

  canvas.addEventListener('click', (event) => {
    const pos = screenToLogical(event.clientX, event.clientY);
    mouse.x = pos.x;
    mouse.y = pos.y;
    actions |= ACTION_CONFIRM;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (END_TURN_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_END_TURN;
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    }
  });

  window.addEventListener('blur', () => {
    mouse.down = false;
    if (draggedCard) draggedCard = null;
  });

  return {
    get mouse() { return { ...mouse }; },
    get draggedCard() { return draggedCard; },
    set draggedCard(v) { draggedCard = v; },
    get hoverTarget() { return hoverTarget; },
    set hoverTarget(v) { hoverTarget = v; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    consumeDrag() {
      if (draggedCard?.dropped) {
        const result = { ...draggedCard };
        draggedCard = null;
        return result;
      }
      return null;
    },
  };
}