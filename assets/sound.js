export function createSound() {
  const beat = .38;
  const chords = [[45, 52, 60, 64], [41, 48, 57, 60], [48, 55, 64, 67], [43, 50, 59, 62]];
  const melody = [76, null, 72, 69, null, 72, 74, null, 76, 79, null, 74, 71, null, 74, null];
  let context;
  let volume;
  let interval;
  let nextNote;
  let position;

  function note(pitch, time, duration, strength, type = 'sine') {
    const tone = context.createOscillator();
    const envelope = context.createGain();
    tone.type = type;
    tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(strength, time + .025);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    tone.connect(envelope).connect(volume);
    tone.start(time);
    tone.stop(time + duration + .01);
  }

  function schedule() {
    if (nextNote < context.currentTime) nextNote = context.currentTime + .025;
    while (nextNote < context.currentTime + .18) {
      const chord = chords[Math.floor(position / 8)];
      const step = position % 8;
      const lead = melody[position % melody.length];
      if (step === 0 || step === 4) note(chord[0], nextNote, .65, .15);
      note(chord[[1, 2, 3, 2][step % 4]], nextNote, .33, .07, 'triangle');
      if (lead !== null) note(lead, nextNote + .04, .32, .055);
      position = (position + 1) % 32;
      nextNote += beat;
    }
  }

  return {
    async toggle() {
      if (interval) {
        clearInterval(interval);
        interval = undefined;
        volume.gain.setTargetAtTime(0, context.currentTime, .025);
        return false;
      }
      if (!context) {
        context = new AudioContext();
        volume = context.createGain();
        volume.gain.value = 0;
        volume.connect(context.destination);
      }
      await context.resume();
      volume.gain.setTargetAtTime(.20, context.currentTime, .06);
      position = 0;
      nextNote = context.currentTime + .05;
      schedule();
      interval = setInterval(schedule, 90);
      return true;
    },
    cue() {
      if (!interval) return;
      note(81, context.currentTime, .12, .125, 'triangle');
      note(88, context.currentTime + .06, .16, .08);
    }
  };
}
