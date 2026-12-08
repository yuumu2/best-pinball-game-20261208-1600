const NOTES = {
  plunge: [95,140], shift: [560,860], bumper: [410,622], sling: [230,190],
  target: [587,784], spinner: [145,190], ramp: [392,659,784], snap: [180,91,53],
  drain: [221,160,90], post: [330,440], shutter: [152,117],
};
export function sound() {
  let audio;
  return {
    unlock() {
      try { audio ??= new AudioContext(); if (audio.state === 'suspended') void audio.resume(); } catch {}
    },
    tone(kind) {
      if (!audio || audio.state !== 'running') return;
      (NOTES[kind] || []).forEach((frequency,index) => {
        const start=audio.currentTime+index*.033;
        const oscillator=audio.createOscillator(), gain=audio.createGain();
        oscillator.type=kind==='snap' ? 'triangle' : 'sine';
        oscillator.frequency.setValueAtTime(frequency,start);
        gain.gain.setValueAtTime(.001,start);
        gain.gain.exponentialRampToValueAtTime(.06,start+.006);
        gain.gain.exponentialRampToValueAtTime(.001,start+.16);
        oscillator.connect(gain).connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start+.17);
      });
    },
  };
}
