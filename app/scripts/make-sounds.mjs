// Builds the game's sound effects and world music as WAV files (Phase 4.5).
// Everything is synthesized here, so the sounds are our own and need no licence.
//
//   npm run sounds        (from app/) → assets/sounds/*.wav and assets/music/*.wav
//
// Change a recipe below and run it again to tweak a sound. Output is deterministic.
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------- building blocks ----------

const TAU = Math.PI * 2;
/** Frequency of a note name like "C5", "F#4", "Bb3". */
function hz(note) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(note);
  const semis = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]];
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 440 * 2 ** ((semis + acc + (Number(m[3]) - 4) * 12) / 12);
}

/** A buffer of `seconds` of silence. */
const buffer = (seconds) => new Float32Array(Math.ceil(seconds * RATE));

/**
 * Adds one note to `buf`. `wrap` makes tails that run past the end continue at the start, so a
 * music loop has no gap. Voices: bell (sine + soft overtones), pluck (warm, quick decay), soft
 * square (coin), sine (pads and bass).
 */
function note(
  buf,
  { at, freq, dur, gain = 0.5, voice = 'bell', attack = 0.004, wrap = false, bend = 0 },
) {
  const start = Math.round(at * RATE);
  const len = Math.round(dur * RATE);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    let idx = start + i;
    if (idx >= buf.length) {
      if (!wrap) break;
      idx %= buf.length;
    }
    const f = freq * (1 + bend * (t / dur));
    phase += (TAU * f) / RATE;
    let v;
    let env;
    switch (voice) {
      case 'bell':
        v = Math.sin(phase) + 0.3 * Math.sin(2 * phase) + 0.12 * Math.sin(3.01 * phase);
        env = Math.exp((-4.5 * t) / dur);
        break;
      case 'pluck':
        v =
          Math.sin(phase) +
          0.25 * Math.sin(2 * phase) * Math.exp(-8 * t) +
          0.1 * Math.sin(3 * phase) * Math.exp(-12 * t);
        env = Math.exp((-5 * t) / dur);
        break;
      case 'square':
        // A soft square: odd harmonics only, few of them.
        v = Math.sin(phase) + Math.sin(3 * phase) / 3 + Math.sin(5 * phase) / 5;
        env = t < dur * 0.6 ? 1 : Math.max(0, 1 - (t - dur * 0.6) / (dur * 0.4));
        break;
      case 'triangle':
        v = (2 / Math.PI) * Math.asin(Math.sin(phase));
        env = Math.exp((-3 * t) / dur);
        break;
      default: {
        // 'pad': slow swell in and out.
        v = Math.sin(phase) + 0.15 * Math.sin(2 * phase);
        const fade = Math.min(dur * 0.35, 0.8);
        env = Math.min(1, t / fade, (dur - t) / fade);
      }
    }
    const a = Math.min(1, t / attack);
    buf[idx] += v * env * a * gain;
  }
}

/** A soft echo, for a little space. With `wrap`, echoes of the end land at the start. */
function echo(buf, { delay, feedback = 0.3, mix = 0.25, wrap = false }) {
  const d = Math.round(delay * RATE);
  const out = Float32Array.from(buf);
  for (let tap = 1, g = mix; g > 0.01; tap++, g *= feedback) {
    for (let i = 0; i < buf.length; i++) {
      let j = i + d * tap;
      if (j >= buf.length) {
        if (!wrap) break;
        j %= buf.length;
      }
      out[j] += buf[i] * g;
    }
  }
  return out;
}

/** Scales to a peak level (0–1) and fades the last few ms so nothing clicks. */
function finish(buf, peak, { fadeOut = true } = {}) {
  let max = 0;
  for (const v of buf) max = Math.max(max, Math.abs(v));
  const k = max ? peak / max : 0;
  const fade = Math.round(0.01 * RATE);
  return buf.map(
    (v, i) => v * k * (fadeOut && i > buf.length - fade ? (buf.length - i) / fade : 1),
  );
}

function writeWav(file, samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) =>
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2),
  );
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVE', 8);
  head.write('fmt ', 12);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); // PCM
  head.writeUInt16LE(1, 22); // mono
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([head, data]));
  console.log(
    `${path.relative(APP, file)}  ${(samples.length / RATE).toFixed(2)} s, ${Math.round((44 + data.length) / 1024)} KB`,
  );
}

// ---------- sound effects ----------

const effects = {
  // A light blip for buttons and picking a tile.
  tap() {
    const b = buffer(0.06);
    note(b, { at: 0, freq: 1100, dur: 0.05, voice: 'bell', bend: -0.25 });
    return finish(b, 0.35);
  },
  // Three rising bell notes.
  correct() {
    const b = buffer(0.8);
    ['C6', 'E6', 'G6'].forEach((n, i) =>
      note(b, { at: i * 0.085, freq: hz(n), dur: 0.5, gain: 0.5 }),
    );
    return finish(echo(b, { delay: 0.11, feedback: 0.25, mix: 0.2 }), 0.7);
  },
  // Two soft, falling notes: "not quite", never harsh.
  wrong() {
    const b = buffer(0.45);
    note(b, { at: 0, freq: hz('A4'), dur: 0.2, voice: 'triangle', attack: 0.02 });
    note(b, { at: 0.16, freq: hz('F4'), dur: 0.28, voice: 'triangle', attack: 0.02 });
    return finish(b, 0.45);
  },
  // The classic two-step coin.
  coin() {
    const b = buffer(0.35);
    note(b, { at: 0, freq: hz('B5'), dur: 0.07, voice: 'square', gain: 0.35 });
    note(b, { at: 0.07, freq: hz('E6'), dur: 0.26, voice: 'square', gain: 0.35 });
    return finish(b, 0.45);
  },
  // A rising arpeggio, then a ringing chord.
  levelup() {
    const b = buffer(1.6);
    ['C5', 'E5', 'G5', 'C6'].forEach((n, i) =>
      note(b, { at: i * 0.1, freq: hz(n), dur: 0.35, voice: 'pluck' }),
    );
    ['C6', 'E6', 'G6', 'C5'].forEach((n) =>
      note(b, { at: 0.42, freq: hz(n), dur: 1.1, gain: 0.4 }),
    );
    return finish(echo(b, { delay: 0.15, feedback: 0.3, mix: 0.2 }), 0.75);
  },
  // A quick sparkle up high, for badges, quests and new things.
  unlock() {
    const b = buffer(1.1);
    ['G6', 'A6', 'C7', 'D7', 'E7', 'G7'].forEach((n, i) =>
      note(b, { at: i * 0.055, freq: hz(n), dur: 0.5, gain: 0.35 }),
    );
    note(b, { at: 0.33, freq: hz('C6'), dur: 0.7, gain: 0.35 });
    return finish(echo(b, { delay: 0.09, feedback: 0.35, mix: 0.25 }), 0.65);
  },
};

// ---------- world music ----------

/** A small seeded random, so the tunes come out the same every time. */
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/**
 * A calm loop: a pad and a soft bass under a gentle melody over 8 bars (2 per chord), tails
 * wrapped so it loops without a seam. Melody notes favour the chord on the beat and move in steps.
 */
function song({ bpm, chords, scale, melodyVoice, seed, melodyGain = 0.32 }) {
  const beat = 60 / bpm;
  const bars = chords.length * 2;
  const b = buffer(bars * 4 * beat);
  const rnd = random(seed);

  chords.forEach((chord, c) => {
    const at = c * 8 * beat;
    for (const n of chord)
      note(b, { at, freq: hz(n), dur: 8 * beat, voice: 'pad', gain: 0.08, wrap: true });
    // Bass: the root an octave down, on beats 1 and 3.
    const root = hz(chord[0]) / 2;
    for (let q = 0; q < 8; q += 2)
      note(b, {
        at: at + q * beat,
        freq: root,
        dur: 1.6 * beat,
        voice: 'pad',
        gain: 0.12,
        wrap: true,
      });
  });

  let pos = Math.floor(scale.length / 2);
  for (let bar = 0; bar < bars; bar++) {
    const chord = chords[Math.floor(bar / 2)];
    // Rest a little more in the second bar of each chord, so the tune breathes.
    for (let e = 0; e < 8; e++) {
      const onBeat = e % 2 === 0;
      const restChance = bar % 2 ? 0.55 : 0.35;
      if (rnd() < (onBeat ? restChance * 0.6 : restChance + 0.2)) continue;
      if (onBeat && e % 4 === 0) {
        // On beats 1 and 3: the nearest chord note.
        const tones = chord.map((n) => n.slice(0, -1));
        let best = pos;
        for (let d = 0; d < scale.length; d++) {
          for (const p of [pos - d, pos + d]) {
            if (p >= 0 && p < scale.length && tones.includes(scale[p].slice(0, -1))) {
              best = p;
              d = scale.length;
              break;
            }
          }
        }
        pos = best;
      } else {
        pos = Math.max(
          0,
          Math.min(scale.length - 1, pos + [-2, -1, -1, 1, 1, 2][Math.floor(rnd() * 6)]),
        );
      }
      const at = (bar * 4 + e / 2) * beat;
      note(b, {
        at,
        freq: hz(scale[pos]),
        dur: 1.4 * beat,
        voice: melodyVoice,
        gain: melodyGain,
        wrap: true,
      });
    }
  }
  return finish(echo(b, { delay: 0.75 * beat, feedback: 0.3, mix: 0.22, wrap: true }), 0.5, {
    fadeOut: false,
  });
}

const music = {
  // Numeria: crystal bells in C major pentatonic.
  numeria: () =>
    song({
      bpm: 92,
      seed: 7,
      melodyVoice: 'bell',
      chords: [
        ['C4', 'E4', 'G4'],
        ['A3', 'C4', 'E4'],
        ['F3', 'A3', 'C4'],
        ['G3', 'B3', 'D4'],
      ],
      scale: ['G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6'],
    }),
  // Letterwood: warm plucks in F major, a little slower.
  letterwood: () =>
    song({
      bpm: 84,
      seed: 21,
      melodyVoice: 'pluck',
      melodyGain: 0.36,
      chords: [
        ['F3', 'A3', 'C4'],
        ['D3', 'F3', 'A3'],
        ['Bb3', 'D4', 'F4'],
        ['C4', 'E4', 'G4'],
      ],
      scale: ['C4', 'D4', 'F4', 'G4', 'A4', 'C5', 'D5', 'F5'],
    }),
  // Sproutspire: bright, curious marimba-like triangles in G major.
  sproutspire: () =>
    song({
      bpm: 88,
      seed: 42,
      melodyVoice: 'triangle',
      melodyGain: 0.3,
      chords: [
        ['G3', 'B3', 'D4'],
        ['E3', 'G3', 'B3'],
        ['C4', 'E4', 'G4'],
        ['D4', 'F#4', 'A4'],
      ],
      scale: ['D4', 'E4', 'G4', 'A4', 'B4', 'D5', 'E5', 'G5'],
    }),
  // Atlas Isles: an easy-going sea song of bells in D major, rocking like a boat.
  'atlas-isles': () =>
    song({
      bpm: 80,
      seed: 63,
      melodyVoice: 'bell',
      melodyGain: 0.3,
      chords: [
        ['D3', 'F#3', 'A3'],
        ['G3', 'B3', 'D4'],
        ['B3', 'D4', 'F#4'],
        ['A3', 'C#4', 'E4'],
      ],
      scale: ['A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6'],
    }),
  // Hearthvale: a slow, cozy fireside tune of warm plucks in B-flat major.
  hearthvale: () =>
    song({
      bpm: 76,
      seed: 84,
      melodyVoice: 'pluck',
      melodyGain: 0.34,
      chords: [
        ['Bb3', 'D4', 'F4'],
        ['G3', 'Bb3', 'D4'],
        ['Eb3', 'G3', 'Bb3'],
        ['F3', 'A3', 'C4'],
      ],
      scale: ['F4', 'G4', 'Bb4', 'C5', 'D5', 'F5', 'G5', 'Bb5'],
    }),
};

for (const [name, make] of Object.entries(effects))
  writeWav(path.join(APP, 'assets/sounds', `${name}.wav`), make());
for (const [name, make] of Object.entries(music))
  writeWav(path.join(APP, 'assets/music', `${name}.wav`), make());
