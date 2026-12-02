// All sound is synthesized with WebAudio: short oscillator blips and filtered
// noise, no audio files. The context is created on the first user gesture
// (browsers block sound before one), and every method is a no-op until then,
// so the screenshot scenes stay silent.
export function createSound() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  /** One oscillator note: frequency slides from `from` to `to` over `seconds`. */
  function tone(from, to, seconds, type, when = 0) {
    if (!ensure() || context === null || master === null) return;
    try {
      const start = context.currentTime + when;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
      gain.gain.setValueAtTime(0.9, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + seconds + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  /** A burst of filtered noise, for the shard hit and the game-over thud. */
  function noise(seconds, cutoff) {
    if (!ensure() || context === null || master === null) return;
    try {
      const start = context.currentTime;
      const length = Math.max(1, Math.floor(context.sampleRate * seconds));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.8, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(start);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    /** Call from any user gesture so later sounds are allowed to play. */
    unlock() {
      ensure();
    },
    click() {
      tone(660, 660, 0.06, 'square');
    },
    /** Catch: the pitch climbs with the combo, so a hot streak sounds hot. */
    caught(combo) {
      const base = 520 + Math.min(combo, 8) * 60;
      tone(base, base * 1.5, 0.12, 'sine');
      tone(base * 1.5, base * 2, 0.1, 'sine', 0.06);
    },
    comet() {
      tone(880, 1760, 0.25, 'triangle');
      tone(1320, 2640, 0.2, 'sine', 0.08);
    },
    miss() {
      tone(220, 160, 0.18, 'sine');
    },
    hit() {
      noise(0.25, 900);
      tone(180, 60, 0.3, 'sawtooth');
    },
    wave() {
      tone(523, 523, 0.1, 'triangle');
      tone(659, 659, 0.1, 'triangle', 0.09);
      tone(784, 784, 0.16, 'triangle', 0.18);
    },
    dash() {
      noise(0.12, 2400);
    },
    over() {
      tone(392, 392, 0.18, 'triangle');
      tone(311, 311, 0.18, 'triangle', 0.16);
      tone(233, 155, 0.4, 'triangle', 0.32);
      noise(0.4, 500);
    },
  };
}
