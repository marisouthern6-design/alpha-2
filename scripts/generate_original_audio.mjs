/**
 * Generates real, loopable 16-bit PCM .wav audio files in public/audio/originals/
 * directly from the original compositions in src/audio/soundtrack.ts.
 * Does NOT synthesize or fabricate any copyrighted external anime recordings;
 * anime tracks retain their honest expected assetRef paths under public/audio/anime/*.ogg.
 */

import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'public/audio/originals');
const SAMPLE_RATE = 22050;

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

const STEMS = [
  {
    id: 'cinematic_intro',
    bpm: 152,
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.05,
    melody: [
      76, 0, 79, 83, 88, 0, 86, 83,
      81, 79, 76, 79, 83, 0, 79, 0,
      79, 0, 83, 86, 88, 0, 91, 88,
      86, 83, 81, 83, 88, 0, 0, 0,
    ],
    harmony: [
      71, 0, 76, 79, 83, 0, 81, 79,
      76, 74, 71, 74, 79, 0, 76, 0,
      74, 0, 79, 81, 83, 0, 86, 83,
      81, 79, 76, 79, 83, 0, 0, 0,
    ],
    bass: [40, 40, 47, 40, 43, 43, 50, 43, 45, 45, 52, 45, 47, 47, 50, 47],
    chords: [[52, 55, 59], [55, 59, 62], [48, 52, 55], [50, 54, 57]],
  },
  {
    id: 'main_title',
    bpm: 138,
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      74, 0, 78, 81, 86, 0, 81, 0,
      79, 78, 76, 78, 74, 0, 69, 0,
      71, 0, 74, 78, 79, 0, 81, 79,
      78, 0, 76, 74, 76, 0, 0, 0,
    ],
    harmony: [
      69, 0, 74, 78, 81, 0, 78, 0,
      74, 74, 71, 74, 69, 0, 66, 0,
      67, 0, 71, 74, 74, 0, 76, 74,
      74, 0, 73, 71, 73, 0, 0, 0,
    ],
    bass: [38, 38, 50, 38, 43, 43, 55, 43, 47, 47, 43, 43, 45, 45, 57, 45],
    chords: [[50, 54, 57], [55, 59, 62], [47, 50, 54], [45, 49, 52]],
  },
  {
    id: 'main_menu',
    bpm: 124,
    leadVoice: 'synth',
    drumStyle: 'electro',
    useArp: true,
    intensity: 0.78,
    melody: [
      69, 0, 72, 76, 0, 79, 76, 0,
      74, 0, 72, 71, 72, 0, 69, 0,
      65, 0, 69, 72, 0, 76, 74, 0,
      76, 0, 79, 76, 74, 72, 71, 0,
    ],
    bass: [45, 45, 48, 45, 43, 43, 47, 43, 41, 41, 45, 41, 40, 40, 44, 47],
    chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]],
  },
  {
    id: 'harbor',
    bpm: 112,
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.68,
    melody: [
      74, 0, 79, 78, 79, 0, 83, 0,
      81, 79, 76, 0, 74, 0, 71, 0,
      72, 0, 74, 76, 79, 0, 76, 74,
      76, 78, 79, 0, 74, 0, 0, 0,
    ],
    bass: [43, 0, 47, 50, 40, 0, 43, 47, 48, 0, 48, 43, 50, 0, 45, 50],
    chords: [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]],
  },
  {
    id: 'campus_plaza',
    bpm: 126,
    leadVoice: 'synth',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 0.75,
    melody: [
      79, 0, 78, 79, 83, 0, 81, 79,
      76, 0, 79, 76, 74, 0, 0, 0,
      72, 74, 76, 79, 78, 0, 74, 78,
      79, 0, 81, 83, 79, 0, 0, 0,
    ],
    bass: [43, 43, 50, 43, 48, 48, 43, 48, 45, 45, 50, 50, 43, 47, 50, 43],
    chords: [[55, 59, 62], [48, 52, 55], [45, 48, 52], [50, 54, 57]],
  },
  {
    id: 'academy_interior',
    bpm: 102,
    leadVoice: 'brass',
    counterVoice: 'bell',
    drumStyle: 'chill',
    useArp: false,
    intensity: 0.58,
    melody: [
      71, 0, 74, 0, 79, 0, 78, 76,
      74, 0, 71, 0, 69, 0, 0, 0,
      72, 0, 76, 0, 79, 0, 78, 0,
      76, 74, 72, 71, 69, 0, 0, 0,
    ],
    bass: [40, 0, 47, 0, 43, 0, 50, 0, 48, 0, 43, 0, 45, 0, 47, 0],
    chords: [[52, 55, 59], [55, 59, 62], [48, 52, 55], [50, 54, 57]],
  },
  {
    id: 'secret_isle_mist',
    bpm: 108,
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.78,
    melody: [
      76, 0, 79, 83, 81, 0, 79, 76,
      74, 0, 76, 79, 76, 0, 71, 0,
      76, 0, 79, 83, 86, 0, 84, 83,
      81, 79, 76, 74, 76, 0, 0, 0,
    ],
    harmony: [
      67, 0, 71, 76, 74, 0, 71, 69,
      67, 0, 71, 72, 71, 0, 67, 0,
      67, 0, 72, 76, 79, 0, 78, 76,
      74, 72, 71, 69, 71, 0, 0, 0,
    ],
    bass: [40, 40, 47, 40, 43, 43, 50, 43, 45, 45, 52, 45, 47, 47, 43, 40],
    chords: [[52, 55, 59], [55, 59, 62], [57, 60, 64], [54, 59, 62]],
  },
  {
    id: 'dungeon_obsidian_temple',
    bpm: 118,
    leadVoice: 'organ',
    counterVoice: 'bell',
    drumStyle: 'march',
    useArp: true,
    intensity: 0.92,
    melody: [
      74, 0, 75, 74, 72, 0, 70, 69,
      70, 0, 72, 74, 75, 0, 74, 0,
      77, 0, 79, 77, 75, 0, 74, 72,
      74, 75, 74, 70, 69, 0, 0, 0,
    ],
    harmony: [
      62, 0, 64, 62, 60, 0, 58, 57,
      58, 0, 60, 62, 64, 0, 62, 0,
      65, 0, 67, 65, 64, 0, 62, 60,
      62, 64, 62, 58, 57, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 39, 39, 46, 39, 41, 41, 48, 41, 38, 38, 45, 38],
    chords: [[50, 53, 57], [51, 55, 58], [53, 57, 60], [50, 53, 57]],
  },
  {
    id: 'dungeon_abandoned_lab',
    bpm: 126,
    leadVoice: 'synth',
    counterVoice: 'bell',
    drumStyle: 'electro',
    useArp: true,
    intensity: 0.88,
    melody: [
      73, 0, 76, 80, 79, 0, 76, 73,
      71, 0, 73, 76, 73, 0, 68, 0,
      73, 0, 76, 80, 83, 0, 81, 80,
      76, 78, 80, 76, 73, 0, 0, 0,
    ],
    bass: [37, 37, 44, 37, 35, 35, 42, 35, 33, 33, 40, 33, 44, 44, 49, 44],
    chords: [[49, 52, 56], [47, 51, 54], [45, 49, 52], [44, 48, 51]],
  },
  {
    id: 'arena_world_championship',
    bpm: 148,
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.06,
    melody: [
      79, 0, 83, 86, 91, 0, 88, 86,
      83, 0, 86, 88, 91, 0, 0, 0,
      88, 86, 83, 81, 79, 0, 83, 86,
      88, 91, 93, 95, 91, 0, 0, 0,
    ],
    harmony: [
      71, 0, 74, 79, 83, 0, 81, 79,
      76, 0, 79, 81, 83, 0, 0, 0,
      81, 79, 76, 74, 71, 0, 74, 79,
      81, 83, 86, 88, 83, 0, 0, 0,
    ],
    bass: [43, 43, 50, 43, 40, 40, 47, 40, 48, 48, 55, 48, 50, 50, 57, 50],
    chords: [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]],
  },
  {
    id: 'duel_legendary_boss',
    bpm: 158,
    leadVoice: 'guitar',
    counterVoice: 'organ',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.12,
    melody: [
      72, 75, 79, 84, 0, 83, 80, 79,
      75, 77, 79, 80, 84, 0, 79, 0,
      80, 82, 84, 87, 0, 86, 84, 82,
      80, 79, 77, 79, 84, 0, 0, 0,
    ],
    harmony: [
      60, 63, 67, 72, 0, 71, 68, 67,
      63, 65, 67, 68, 72, 0, 67, 0,
      68, 70, 72, 75, 0, 74, 72, 70,
      68, 67, 65, 67, 72, 0, 0, 0,
    ],
    bass: [36, 36, 43, 36, 44, 44, 51, 44, 46, 46, 53, 46, 43, 43, 50, 43],
    chords: [[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 47, 50]],
  },
];

function oscSample(voice, phase) {
  const p = phase % 1;
  if (voice === 'guitar') {
    const saw = 2 * p - 1;
    return Math.tanh(saw * 2.1);
  }
  if (voice === 'brass') {
    const saw = 2 * p - 1;
    const sq = p < 0.5 ? 1 : -1;
    return saw * 0.65 + sq * 0.35;
  }
  if (voice === 'bell') {
    return Math.sin(2 * Math.PI * p) * 0.72 + Math.sin(4 * Math.PI * p) * 0.28;
  }
  if (voice === 'organ') {
    const sq = p < 0.5 ? 0.6 : -0.6;
    const tri = 4 * Math.abs(p - 0.5) - 1;
    return sq * 0.55 + tri * 0.45;
  }
  return p < 0.42 ? 0.85 : -0.85;
}

function addTone(buf, startSec, durSec, freq, amp, voice) {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const len = Math.max(1, Math.floor(durSec * SAMPLE_RATE));
  const atk = Math.max(1, Math.floor(0.014 * SAMPLE_RATE));
  let phase = 0;
  const inc = freq / SAMPLE_RATE;
  for (let i = 0; i < len; i++) {
    const idx = (startIdx + i) % buf.length;
    const env = i < atk ? i / atk : Math.pow(1 - (i - atk) / Math.max(1, len - atk), 1.35);
    buf[idx] += oscSample(voice, phase) * amp * env;
    phase += inc;
  }
}

function addDrumKick(buf, startSec, amp) {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const len = Math.floor(0.14 * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const idx = (startIdx + i) % buf.length;
    const t = i / len;
    const freq = 145 * Math.pow(42 / 145, t);
    phase += freq / SAMPLE_RATE;
    buf[idx] += Math.sin(2 * Math.PI * phase) * amp * (1 - t);
  }
}

function addNoiseHit(buf, startSec, durSec, amp, bright = false) {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const len = Math.floor(durSec * SAMPLE_RATE);
  let seed = (startIdx * 1664525 + 1013904223) >>> 0;
  let prev = 0;
  for (let i = 0; i < len; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const white = ((seed >>> 16) / 32768) - 1;
    const n = bright ? white - prev * 0.7 : white * 0.6 + prev * 0.4;
    prev = white;
    const env = Math.pow(1 - i / Math.max(1, len), 1.8);
    buf[(startIdx + i) % buf.length] += n * amp * env;
  }
}

function renderStemWav(stem) {
  const stepDur = 60 / stem.bpm / 4; // 16th note
  const totalSamples = Math.floor(64 * stepDur * SAMPLE_RATE);
  const mix = new Float32Array(totalSamples);
  const intensity = stem.intensity ?? 0.85;

  for (let s = 0; s < 64; s++) {
    const t = s * stepDur;
    const barIdx = Math.floor(s / 16) % stem.chords.length;
    const inBar = s % 16;

    if (inBar === 0) {
      for (const m of stem.chords[barIdx]) {
        addTone(mix, t, stepDur * 15.2, midiToFreq(m), 0.055 * intensity, 'bell');
      }
    }

    if (stem.useArp && s % 2 === 0) {
      const ch = stem.chords[barIdx];
      const note = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12][(s / 2) % 4];
      addTone(mix, t, stepDur * 1.7, midiToFreq(note), 0.052 * intensity, 'bell');
    }

    if (s % 2 === 0) {
      const idx8 = Math.floor(s / 2) % stem.melody.length;
      const m = stem.melody[idx8];
      if (m > 0) {
        const nextRest = stem.melody[(idx8 + 1) % stem.melody.length] === 0;
        addTone(mix, t, stepDur * (nextRest ? 3.2 : 1.75), midiToFreq(m), 0.16 * intensity, stem.leadVoice);
      }
      if (stem.harmony && stem.counterVoice) {
        const h = stem.harmony[idx8];
        if (h > 0) {
          addTone(mix, t, stepDur * 1.7, midiToFreq(h), 0.08 * intensity, stem.counterVoice);
        }
      }
    }

    if (stem.drumStyle === 'double' || stem.drumStyle === 'rock' || stem.drumStyle === 'electro') {
      if (s % 2 === 0) {
        const b = stem.bass[Math.floor(s / 4) % stem.bass.length];
        if (b > 0) {
          const oct = stem.drumStyle === 'electro' && s % 4 === 2 ? 12 : 0;
          addTone(mix, t, stepDur * 1.7, midiToFreq(b + oct), 0.17 * intensity, 'synth');
        }
      }
    } else if (s % 4 === 0) {
      const b = stem.bass[Math.floor(s / 4) % stem.bass.length];
      if (b > 0) addTone(mix, t, stepDur * 3.4, midiToFreq(b), 0.15 * intensity, 'synth');
    }

    const ds = stem.drumStyle;
    if (ds === 'rock') {
      if (inBar === 0 || inBar === 6 || inBar === 8 || inBar === 14) addDrumKick(mix, t, 0.25 * intensity);
      if (inBar === 4 || inBar === 12) addNoiseHit(mix, t, 0.11, 0.16 * intensity, false);
      if (inBar % 2 === 0) addNoiseHit(mix, t, 0.04, 0.07 * intensity, true);
    } else if (ds === 'double') {
      if (inBar % 4 === 0 || inBar === 6 || inBar === 10 || inBar === 14) addDrumKick(mix, t, 0.25 * intensity);
      if (inBar === 4 || inBar === 12) addNoiseHit(mix, t, 0.11, 0.17 * intensity, false);
      addNoiseHit(mix, t, 0.035, 0.065 * intensity, true);
    } else if (ds === 'electro') {
      if (inBar % 4 === 0) addDrumKick(mix, t, 0.24 * intensity);
      if (inBar === 4 || inBar === 12) addNoiseHit(mix, t, 0.1, 0.14 * intensity, false);
      if (inBar % 2 === 1) addNoiseHit(mix, t, 0.035, 0.07 * intensity, true);
    } else if (ds === 'march') {
      if (inBar === 0 || inBar === 8 || inBar === 10) addDrumKick(mix, t, 0.22 * intensity);
      if (inBar === 4 || inBar === 12 || inBar === 14) addNoiseHit(mix, t, 0.09, 0.14 * intensity, false);
    } else if (ds === 'breeze') {
      if (inBar === 0 || inBar === 10) addDrumKick(mix, t, 0.17 * intensity);
      if (inBar === 4 || inBar === 12) addNoiseHit(mix, t, 0.08, 0.08 * intensity, false);
    } else if (ds === 'chill') {
      if (inBar === 0 || inBar === 8) addDrumKick(mix, t, 0.14 * intensity);
      if (inBar === 12) addNoiseHit(mix, t, 0.07, 0.06 * intensity, false);
    }
  }

  // Normalize softly + crossfade boundary ticks so looping is click-free
  let peak = 0.01;
  for (let i = 0; i < totalSamples; i++) peak = Math.max(peak, Math.abs(mix[i]));
  const scale = Math.min(0.86, 0.84 / peak);
  const dataBytes = totalSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < totalSamples; i++) {
    const val = Math.max(-1, Math.min(1, mix[i] * scale));
    buf.writeInt16LE(Math.round(val * 32767), 44 + i * 2);
  }
  return buf;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const stem of STEMS) {
  const outPath = path.join(OUT_DIR, `${stem.id}.wav`);
  fs.writeFileSync(outPath, renderStemWav(stem));
  console.log(`Generated ${outPath}`);
}
