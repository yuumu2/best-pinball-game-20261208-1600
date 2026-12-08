const relevant = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Enter', 'Space', 'KeyW', 'ShiftLeft', 'ShiftRight', 'Digit1', 'Digit2', 'Digit3', 'Tab', 'KeyR']);
export function bindInput(canvas, act, click) {
  const held = new Set();
  const buttons = new Set();
  function press(code) {
    if (!held.has(code)) act(code);
    held.add(code);
  }
  window.addEventListener('keydown', e => {
    if (!relevant.has(e.code)) return;
    if (e.code !== 'Tab' || (!e.repeat && act('Tab') === true)) e.preventDefault();
    if (e.code !== 'Tab') press(e.code);
  });
  window.addEventListener('keyup', e => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); buttons.clear(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    canvas.focus();
    canvas.setPointerCapture(e.pointerId);
    const box = canvas.getBoundingClientRect();
    if (!click((e.clientX - box.left) / box.width * 768, (e.clientY - box.top) / box.height * 480)) {
      buttons.add(e.button === 2 ? 2 : 0);
    }
  });
  window.addEventListener('pointerup', e => buttons.delete(e.button === 2 ? 2 : 0));
  canvas.addEventListener('pointercancel', () => buttons.clear());
  for (const button of document.querySelectorAll('[data-key]')) {
    const code = button.dataset.key;
    button.addEventListener('pointerdown', e => {
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      press(code);
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, () => held.delete(code));
  }
  return () => [held.has('KeyA') || held.has('ArrowLeft') || buttons.has(0),
    held.has('KeyD') || held.has('ArrowRight') || buttons.has(2)];
}
