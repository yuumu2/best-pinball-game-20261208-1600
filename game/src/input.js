export function bindInput(canvas, action, wake) {
  const held = new Set();
  const presses = {
    Space: 'shift', Enter: 'enter', KeyW: 'nudge', ShiftLeft: 'nudge', ShiftRight: 'nudge',
    Digit1: 'mod0', Digit2: 'mod1', Digit3: 'mod2',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  };
  window.addEventListener('keydown', event => {
    const kind=presses[event.code];
    if (!kind) return;
    event.preventDefault();
    wake();
    held.add(event.code);
    if (!event.repeat) action(kind);
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('pointerdown', event => {
    wake();
    const r=canvas.getBoundingClientRect();
    const x=(event.clientX-r.left)*768/r.width, y=(event.clientY-r.top)*480/r.height;
    if (!action('point',x,y)) {
      held.add(event.button===2 ? 'MouseRight' : 'MouseLeft');
      canvas.setPointerCapture(event.pointerId);
    }
  });
  window.addEventListener('pointerup', event => held.delete(event.button===2 ? 'MouseRight' : 'MouseLeft'));
  canvas.addEventListener('pointercancel', () => held.clear());
  canvas.addEventListener('lostpointercapture', () => {
    held.delete('MouseLeft');
    held.delete('MouseRight');
  });
  return () => [
    held.has('KeyA') || held.has('ArrowLeft') || held.has('MouseLeft'),
    held.has('KeyD') || held.has('ArrowRight') || held.has('MouseRight'),
  ];
}
