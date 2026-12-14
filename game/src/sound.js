// sound.js — tiny WebAudio bleeps composed in code; no audio files.
// A pluck for the cast, a blip for the bite, a rising chirp for a correct
// thrash read, a snap, and a little harbour-bell arpeggio for a landing.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export const isMuted = () => muted;

function ensure() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  cast() { tone(520, 0.22, "sine", 0.08, 180); },
  splash() { tone(240, 0.16, "triangle", 0.1, 90); },
  bite() { tone(880, 0.12, "square", 0.06); tone(1174, 0.14, "square", 0.06, null, 0.1); },
  tell() { tone(392, 0.14, "triangle", 0.07, 330); },
  surge() { tone(196, 0.3, "sawtooth", 0.05, 130); },
  read() { tone(659, 0.12, "sine", 0.09); tone(988, 0.16, "sine", 0.09, null, 0.08); },
  snap() { tone(1400, 0.08, "square", 0.1, 300); tone(160, 0.3, "triangle", 0.1, 70, 0.05); },
  landed() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "sine", 0.1, null, i * 0.11)); },
  coin() { tone(1318, 0.1, "square", 0.05); tone(1760, 0.18, "square", 0.05, null, 0.07); },
  click() { tone(740, 0.06, "sine", 0.05); },
};
