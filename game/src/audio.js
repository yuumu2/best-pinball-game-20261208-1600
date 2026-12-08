const pitches = { shift: 640, bumper: 395, sling: 212, pluck: 165, target: 504, tooth: 286, vault: 870, snap: 84, drain: 110 };
export function makeSound() {
  let audio;
  let last = -1;
  return function sound(event) {
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      if (audio.currentTime - last < .036) return;
      last = audio.currentTime;
      const frequency = pitches[event] ?? 330;
      const notes = event === 'vault' ? [1, 1.5, 2.01] : [1, 2.03];
      for (const [i, ratio] of notes.entries()) {
        const osc = audio.createOscillator(), gain = audio.createGain();
        const at = audio.currentTime + i * .022;
        const end = at + (event === 'vault' ? .26 : .12);
        osc.type = i ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(frequency * ratio, at);
        osc.frequency.exponentialRampToValueAtTime(frequency * ratio * (event === 'shift' ? 1.6 : .7), end);
        gain.gain.setValueAtTime(.0001, at);
        const volume = event === 'tooth' ? .032 : .06;
        gain.gain.exponentialRampToValueAtTime(volume / (i + 1), at + .008);
        gain.gain.exponentialRampToValueAtTime(.0001, end);
        osc.connect(gain).connect(audio.destination);
        osc.start(at);
        osc.stop(end);
      }
    } catch {}
  };
}
