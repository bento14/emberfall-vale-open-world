// input.js — keyboard + mouse mapped to named game actions, so the rest of
// the game never touches raw key codes.

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  Space: 'hop',
};

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, wheel: 0 };
    window.addEventListener('keydown', (e) => {
      if (KEYMAP[e.code]) { this.held.add(KEYMAP[e.code]); e.preventDefault(); }
      if (!e.repeat) this.pressed.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      if (KEYMAP[e.code]) this.held.delete(KEYMAP[e.code]);
    });
    canvas.addEventListener('mousemove', (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.clicked = true;
    });
    canvas.addEventListener('wheel', (e) => { this.mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
  }

  axis() {
    return {
      x: (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0),
      y: (this.held.has('down') ? 1 : 0) - (this.held.has('up') ? 1 : 0),
    };
  }

  get sprint() { return this.held.has('sprint'); }
  get hop() { return this.held.has('hop'); }

  consumePress(code) {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.mouse.wheel = 0;
  }
}
