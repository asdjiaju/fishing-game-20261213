// Sound, all synthesized with WebAudio: no audio files. Casts whoosh, splashes hiss,
// the bite dings, the reel clicks under load, and a landed fish gets a little arpeggio.
// The context is created on the first player gesture, as browsers require.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, gain = 0.2, lowpass = 900, delay = 0) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(t0);
  }

  const sounds = {
    start: () => { tone(523, 0.16, 'triangle', 0.14); tone(784, 0.22, 'triangle', 0.14, null, 0.1); },
    select: () => tone(660, 0.07, 'triangle', 0.1),
    cast: () => noise(0.4, 0.12, 2400),
    splash: () => noise(0.32, 0.24, 1100),
    nibble: () => tone(880, 0.08, 'sine', 0.08),
    bite: () => { tone(1320, 0.3, 'sine', 0.22); tone(1760, 0.36, 'sine', 0.18, null, 0.07); noise(0.25, 0.2, 1400); },
    hook: () => tone(392, 0.18, 'triangle', 0.2, 587),
    scare: () => noise(0.2, 0.16, 900),
    reelIn: () => tone(440, 0.12, 'triangle', 0.1, 330),
    reelClick: () => tone(1500, 0.03, 'square', 0.035),
    telegraph: () => tone(220, 0.22, 'sawtooth', 0.07, 262),
    surge: () => { noise(0.5, 0.18, 700); tone(174, 0.45, 'sawtooth', 0.09, 130); },
    catch: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.17, null, i * 0.1)),
    lose: () => tone(330, 0.5, 'triangle', 0.16, 165),
    buy: () => { tone(988, 0.12, 'triangle', 0.15); tone(1319, 0.2, 'triangle', 0.15, null, 0.08); },
    deny: () => tone(196, 0.22, 'square', 0.08),
    dayEnd: () => [392, 523, 659].forEach((f, i) => tone(f, 0.5, 'sine', 0.13, null, i * 0.18)),
  };

  return {
    play(name) { if (sounds[name]) sounds[name](); },
    toggleMute() { muted = !muted; return muted; },
  };
}
